# Hamesh presentation deck

The animation behind the presentation videos in [`../video/`](../video/), in Darija (`?lang=ar`,
default) and English (`?lang=en`): 9 scenes, under 2 minutes. Numbers come from the app's example data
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

The videos are 2560×1440 at 60 frames per second, H.264. Frames are captured as PNG, so text stays
sharp until the final encode.

## Voice-over

The narration is in [`narration.json`](narration.json) (`en` and `ar`; numbers are
written out in words so text-to-speech reads them correctly).

1. Generate one audio file per entry into `voice/<lang>/`, named `slide-01.<ext>` … `slide-12.<ext>`
   (mp3, wav, m4a… all fine). For example with [edge-tts](https://pypi.org/project/edge-tts/):

   ```bash
   edge-tts --voice en-US-AndrewMultilingualNeural --text "…" --write-media docs/presentation/voice/en/slide-01.mp3
   ```

2. Render with `--audio`:

   ```bash
   node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4 --audio docs/presentation/voice/en
   ```

Each scene lasts as long as its audio plus a short pause, and the whole track is loudness-normalized. A
scene without an audio file stays silent. Entries 4, 6 and 10 have audio but no scene: the video was cut
to the essentials. If you record a clip again, update its moments in `C`.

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
