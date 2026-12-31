#!/usr/bin/env python3
"""English and French voice clips and their on-screen moments, for the texts of narration.json with "|" marks.

    pip install edge-tts
    python3 docs/presentation/make-voice.py fr fr-problem fr-reel     (or another set of SETS; none = all)
    python3 docs/presentation/make-voice.py --missing                 (only the clips not made yet)

Each "|" marks the word on which something appears on screen. The voice reports when it says each
word, so the moments are exact: they are written to cues.js, next to the clips in voice/<set>/.
Needs ffmpeg. If a proxy re-signs HTTPS, set SSL_CERT_FILE to its CA file.
"""
import asyncio, json, os, pathlib, re, subprocess, sys
if os.environ.get("SSL_CERT_FILE"):
    import certifi
    certifi.where = lambda: os.environ["SSL_CERT_FILE"]
import edge_tts

HERE = pathlib.Path(__file__).parent
DATA = json.loads((HERE / "narration.json").read_text())
SETS = ["en-problem", "en-reel", "fr", "fr-problem", "fr-reel"]
# Any other set is recorded elsewhere (Darija and Standard Arabic with Gemini, see README.md): this
# script must never write over those clips or their moments in cues.js.
NAMES = [a for a in sys.argv[1:] if a != "--missing"] or SETS
if refused := [name for name in NAMES if name not in SETS]:
    raise SystemExit(f"not made by this script: {', '.join(refused)}. Only: {', '.join(SETS)}")
PAD = 0.05  # silence kept before the first word


def settings(name):
    tts = DATA["_tts"].get(name) or DATA["_tts"].get(name.split("-")[0])
    if name.startswith("en-"):
        tts = DATA["_tts"]["en-problem, en-reel"]
    return tts, (tts["rate-reel"] if name.endswith("-reel") else tts["rate"])


async def speak(text, voice, rate, out):
    for attempt in range(15):
        try:
            words, audio = [], b""
            async with asyncio.timeout(20):  # it can also go silent
                async for part in edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary").stream():
                    if part["type"] == "audio":
                        audio += part["data"]
                    else:
                        words.append((part["offset"] / 1e7, part["duration"] / 1e7, part["text"]))
            # The service can stop early without an error: the last word must be there.
            if not words or words[-1][2] not in text[-len(words[-1][2]) - 6:]:
                raise ConnectionError("the voice stopped before the end")
            out.write_bytes(audio)
            return words
        except Exception as error:  # the free service drops a connection now and then
            print("  retry:", type(error).__name__, str(error)[-40:].strip() if "Audio" not in type(error).__name__ else "", flush=True)
            await asyncio.sleep(min(2 + 2 * attempt, 12))
    raise SystemExit(f"no voice for: {text[:40]}")


async def clip(name, index, marked):
    tts, rate = settings(name)
    for word, said in tts.get("say", {}).items():
        marked = marked.replace(word, said)
    text, marks = "", []
    for char in marked:
        if char == "|":
            marks.append(len(text))
        else:
            text += char
    folder = HERE / "voice" / name
    folder.mkdir(parents=True, exist_ok=True)
    raw = folder / f"raw-{index:02}.mp3"
    words = await speak(text, tts["voice"], rate, raw)
    # Where each spoken word sits in the text, then the first word at or after each mark.
    spots, at = [], 0
    for start, length, word in words:
        found = text.find(word, at)
        if found < 0:
            raise SystemExit(f"{name} {index}: cannot place the word {word!r}")
        spots.append((found, start, start + length))
        at = found + len(word)
    # Keep the words, shorten the long pauses the voice makes between sentences.
    pause = 0.28 if name.endswith("-reel") else 0.6
    pieces, begin = [], max(0, spots[0][1] - PAD)
    for (_, _, end), (_, start, _) in zip(spots, spots[1:]):
        if start - end > pause:
            pieces.append((begin, end + pause * 0.6))
            begin = start - pause * 0.4
    pieces.append((begin, spots[-1][2] + 0.25))
    moved, total = [], 0  # (from, to, new start)
    for a, b in pieces:
        moved.append((a, b, total))
        total += b - a
    when = lambda t: next(new + t - a for a, b, new in moved if a - 1e-6 <= t <= b)
    cues = [round(when(next(s for pos, s, _ in spots if pos >= mark)), 2) for mark in marks]
    cut = "".join(f"[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS[p{i}];" for i, (a, b) in enumerate(pieces))
    joined = "".join(f"[p{i}]" for i in range(len(pieces)))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-filter_complex",
                    f"{cut}{joined}concat=n={len(pieces)}:v=0:a=1,asetpts=N/SR/TB,afade=t=out:st={total - 0.08:.3f}:d=0.08[out]",
                    "-map", "[out]", "-b:a", "160k", folder / f"slide-{index:02}.mp3"], check=True)
    raw.unlink()
    print(f"{name} {index}: {total:.1f} s", cues, flush=True)
    return cues


async def main():
    file = HERE / "cues.js"
    old = json.loads(re.search(r"= (\{.*\});", file.read_text(), re.S).group(1)) if file.exists() else {}
    missing = "--missing" in sys.argv
    for name in NAMES:
        old.setdefault(name, {})
        for i, text in enumerate(DATA[name], 1):
            if not text or (missing and str(i) in old[name]):
                continue
            old[name][str(i)] = await clip(name, i, text)
            # Saved after every clip, so a lost connection loses nothing.
            body = json.dumps(old)  # every set, also those this script does not make
            body = re.sub(r'("[a-z]+(?:-[a-z]+)?"): \{', r"\n  \1: {", body)
            file.write_text("// Seconds into each voice clip when a marked word is said. Written by make-voice.py, except the\n"
                            "// Standard Arabic sets (arb…): measured from the recorded voice; measure again if it is recorded again.\n"
                            f"export const CUES = {body[:-1]}\n}};\n")

asyncio.run(main())
