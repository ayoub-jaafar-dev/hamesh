# Hamesh presentation deck

The slides behind the presentation videos in [`../video/`](../video/), in Darija (`?lang=ar`,
default) and English (`?lang=en`). Every number comes from the app's example data
(`src/sample.js`), and the screenshots in `img/` are taken from the app itself.

- **Watch it live**: open `index.html?lang=ar` (or `?lang=en`) through any static server, e.g.
  `npm start` at the repo root, then <http://localhost:8080/docs/presentation/?lang=ar>. It plays
  by itself (about 2 minutes) and loops.
- **Edit the text**: `deck.js` (`T` holds the Darija and English strings; `SLIDES` the layout and
  timing in seconds).
- **Refresh the screenshots** after a UI change (serve the repo on port 8080 first):
  `node docs/presentation/capture-screenshots.cjs`
- **Render the videos** (needs Playwright with Chromium, and ffmpeg):

  ```bash
  node docs/presentation/render-video.cjs ar docs/video/hamesh-presentation-darija.mp4
  node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4
  ```

Fonts: Noto Sans Arabic and Inter (SIL Open Font License 1.1, see `fonts/LICENSE-*.txt`), used only
by this deck; the app itself loads no web fonts.

## Voice-over

The narration for every slide is in [`narration.json`](narration.json) (`en` and `ar`; numbers are
written out in words so text-to-speech reads them correctly).

1. Generate one audio file per slide into `voice/<lang>/`, named `slide-01.<ext>` … `slide-12.<ext>`
   (mp3, wav, m4a… all fine). For example with [edge-tts](https://pypi.org/project/edge-tts/):

   ```bash
   edge-tts --voice en-US-AndrewMultilingualNeural --text "…" --write-media docs/presentation/voice/en/slide-01.mp3
   ```

2. Render with `--audio`:

   ```bash
   node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4 --audio docs/presentation/voice/en
   ```

Each slide is stretched to fit its audio (never shortened), the voice starts 0.6 s after the slide
appears, and the whole track is loudness-normalized. A slide without an audio file stays silent.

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
`bed.credit.txt`: the renderer shows it on the last slide.
