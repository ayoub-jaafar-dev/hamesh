# Hamesh presentation deck

The animation behind the presentation videos in [`../video/`](../video/), in Darija (`?lang=ar`,
default), Standard Arabic (`arb`), French (`fr`) and English (`en`): 9 scenes, about 2 minutes. Numbers come from the app's example data
(`src/sample.js`) through its own calculations, and the form, result and diagnosis on screen are the
app's real components with its real stylesheet. After a design change, render again; there are no
screenshots to refresh.

- **Watch it live**: serve the repo root (`npm start`), then open
  <http://localhost:8080/docs/presentation/?lang=ar>. It plays by itself and loops. It does not run
  from `file://`, because it loads the app's modules.
- **Edit it**: `deck.js`. `T` holds the words, `C` the moments in each voice clip when something
  should appear, `SCENES` the scenes and which clip each one uses.
- **Render the videos** (needs Playwright with Chromium, and ffmpeg; about a minute and a half each):

  ```bash
  node docs/presentation/render-video.cjs ar docs/video/hamesh-presentation-darija.mp4 --audio docs/presentation/voice/ar --music docs/presentation/music/bed.mp3
  ```

  ```bash
  node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4 --audio docs/presentation/voice/en --music docs/presentation/music/bed.mp3
  ```

  The same for `fr` and `arb`, with the files `…-french.mp4` and `…-arabic.mp4`. The Standard
  Arabic reel is not made yet: its layout and vowelled text are ready, but the clip in `voice/arb-reel`
  was judged badly pronounced and must be recorded again, with its moments in `cues.js`.

  Two more videos, in the four languages, use the same parts and numbers: `--video problem` starts with the
  problem (`video-problem.js`, 65 to 83 seconds), and `--video reel` is an Instagram reel (`video-reel.js`,
  under 30 seconds; Instagram buttons and texts cover the edges, so keep words inside its safe box).

  ```bash
  node docs/presentation/render-video.cjs ar docs/video/hamesh-problem-first-darija.mp4 --video problem --audio docs/presentation/voice/ar-problem --music docs/presentation/music/bed.mp3
  ```

  ```bash
  node docs/presentation/render-video.cjs ar docs/video/hamesh-reel-darija.mp4 --video reel --audio docs/presentation/voice/ar-reel --music docs/presentation/music/bed.mp3
  ```

  For another language, change `ar` and the clips' folder: `… en docs/video/hamesh-reel-english.mp4
  --video reel --audio docs/presentation/voice/en-reel …`.

  To watch them live, add `&video=problem` or `&video=reel` to the address above.

The videos are 2560×1440 (the reel 1080×1920) at 60 frames per second, H.264. Frames are captured as PNG, so text stays
sharp until the final encode.

## Voice-over

The narration is in [`narration.json`](narration.json), one text per scene; numbers are
written out in words so text-to-speech reads them correctly.

**French, and the two newer English videos** are made in one step. It writes the clips
to `voice/<set>/` and the moments when things appear on screen to `cues.js`:

```bash
pip install edge-tts
python3 docs/presentation/make-voice.py fr fr-problem fr-reel
```

In their texts, `|` marks the word on which something appears. Change a text, run it again for that set,
then render. It refuses any other set. The first English video, the Darija ones and the Standard Arabic
ones are older or recorded elsewhere, as follows.

1. Get one audio file per entry into `voice/<lang>/`, named `slide-01.<ext>` … `slide-12.<ext>`
   (mp3, wav, m4a… all fine). The voices and settings are in `_tts`.

   **English**, with [edge-tts](https://pypi.org/project/edge-tts/), one file per entry:

   ```bash
   edge-tts --voice en-US-AndrewMultilingualNeural --rate=-8% --text "…" --write-media docs/presentation/voice/en/slide-01.mp3
   ```

   **Darija**, with Gemini (`gemini-3.8-flash-tts`, voice Sadachbia), all scenes in one request, so
   the voice does not change between them:

   - Join the entries the video uses, in playing order (1, 2, 3, 5, 8, 7, 9, 11, 12), with a line
     `<long pause>` between them. Copy them exactly, vowel marks and `<short pause>` included.
   - Send the style in its own field, not in the text (put your key in `GEMINI_API_KEY`):

     ```bash
     curl https://generativelanguage.googleapis.com/v1beta/interactions \
       -H "x-goog-api-key: $GEMINI_API_KEY" -H "Content-Type: application/json" -d '{
         "model": "gemini-3.8-flash-tts",
         "input": [{"type": "user_input", "content": [{"type": "text", "text": "…",
           "annotations": [{"type": "speech_metadata", "style": "energetic, friendly, clear, steady pace"}]}]}],
         "response_format": {"type": "audio"},
         "generation_config": {"speech_config": [{"voice": "Sadachbia"}]}
       }'
     ```

     The answer holds a 24 kHz WAV in base64 (`steps[].content[].data`). Keep it unchanged and work on a copy.
   - Listen to all of it: numbers, missing words, the edges of each scene. Slow only the rushed phrases,
     by up to 15% (ffmpeg `atempo`, which keeps the pitch).
   - Cut it at the long pauses, never inside a word, bring the clips to the same loudness with small gains
     (1.5 dB at most), and save them as 160 kbit/s mp3.

   **Standard Arabic**, the same way, with the same voice and style: `arb` (same playing order) and
   `arb-problem`. Remove the `|` marks before sending, and change no word or vowel mark: the texts are
   approved. Then measure when each word after a `|` is said and write it in `cues.js` by hand.

2. Render with `--audio`:

   ```bash
   node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4 --audio docs/presentation/voice/en
   ```

Each scene lasts as long as its audio plus a short pause, and the whole track is loudness-normalized. A
scene without an audio file stays silent. Entries 4, 6 and 10 have audio but no scene: the video was cut
to the essentials. If you record a clip again, update its moments in `C`.

The Darija texts of the two other videos are in `ar-problem` and `ar-reel`, and their clips in
`voice/ar-problem/` and `voice/ar-reel/`; their moments are in `video-problem.js` (`DARIJA_CUES`) and
`video-reel.js` (`DARIJA`). In both, 21.9 appears only when the voice says it: before that the screen
shows "؟".

## Background music

Add `--music <file>` (any audio file; it loops if shorter than the video), with or without
`--audio`:

```bash
node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4 \
  --audio docs/presentation/voice/en --music docs/presentation/music/bed.mp3
```

The music is levelled to -27 LUFS (change with `--music-lufs -24` for louder, `-30` for quieter),
fades in over 2 s and out over 3 s, and ducks automatically under the voice. Add `--remix` to rebuild
only the sound of an existing video in seconds, e.g. to try another music level. Keep the music's
source and licence in `docs/presentation/music/SOURCE.md`, and the credit line in
`bed.credit.txt`: the renderer shows it on the last scene.
