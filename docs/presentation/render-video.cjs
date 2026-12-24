// Render the deck frame by frame and pipe JPEGs into ffmpeg → MP4 (H.264, 1080p, 25 fps).
// Needs Playwright (Chromium) and ffmpeg/ffprobe on PATH.
//
//   node docs/presentation/render-video.cjs ar docs/video/hamesh-presentation-darija.mp4
//   node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4
//   node docs/presentation/render-video.cjs ar /tmp/prev preview          (a few still frames)
//
// With a voice-over: one audio file per slide, named slide-01.<ext> … slide-12.<ext>
// (mp3, wav, m4a, ogg…), all in one folder:
//
//   node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4 --audio docs/presentation/voice/en
//
// Each slide then lasts at least as long as its audio + a short pause (never shorter than the
// default), the audio starts 0.6 s after its slide appears, and the track is loudness-normalized.
//
// Background music (any audio file; looped if shorter than the video), with or without --audio:
//
//   … --audio docs/presentation/voice/en --music docs/presentation/music/bed.mp3 [--music-lufs -27]
//
// The music is levelled to --music-lufs (default -27, i.e. well under the -16 LUFS voice), fades
// in over 2 s and out over 3 s, and ducks automatically (sidechain) whenever the voice speaks.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const args = process.argv.slice(2);
const take = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args.splice(i, 2)[1] : null;
};
const audioDir = take('--audio');
const musicFile = take('--music');
const musicLufs = Number(take('--music-lufs') ?? -27);
const [lang = 'ar', out, mode] = args;
const preview = mode === 'preview';
const FPS = 25;
const LEAD = 0.6; // seconds between a slide appearing and its voice starting
const TAIL = 0.9; // pause after the voice before the next slide
if (!out) {
  console.error('usage: render-video.cjs <ar|en> <out.mp4> [preview] [--audio <dir>] [--music <file>] [--music-lufs <n>]');
  process.exit(1);
}

const run = (cmd, a) => execFileSync(cmd, a, { stdio: ['ignore', 'pipe', 'inherit'] }).toString();
const durationOf = (file) => Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).trim());

function audioFiles(dir, count) {
  const names = fs.readdirSync(dir);
  return Array.from({ length: count }, (_, i) => {
    const base = `slide-${String(i + 1).padStart(2, '0')}.`;
    const name = names.find((n) => n.startsWith(base));
    return name ? path.join(dir, name) : null;
  });
}

(async () => {
  const deck = 'file://' + path.join(__dirname, 'index.html');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  let query = `?frames&lang=${lang}`;
  let files = null;
  let durations = null;

  if (audioDir) {
    await p.goto(`${deck}${query}`);
    const base = await p.evaluate(() => window.BASE_DURATIONS);
    files = audioFiles(audioDir, base.length);
    const missing = files.map((f, i) => (f ? null : i + 1)).filter(Boolean);
    if (missing.length) console.warn(`no audio for slide(s) ${missing.join(', ')}: they stay silent`);
    durations = base.map((d, i) => (files[i] ? Math.max(d, Math.ceil((LEAD + durationOf(files[i]) + TAIL) * 10) / 10) : d));
    console.log('slide durations (s):', durations.join(', '));
    query += `&durations=${durations.join(',')}`;
  }

  await p.goto(`${deck}${query}`);
  await p.evaluate(() => window.deckReady);
  const total = await p.evaluate(() => window.TOTAL);

  if (preview) {
    for (const t of [4, 16, 27, 38, 50, 61, 66, 75, 86, 98, 111, 120, 129]) {
      if (t > total) break;
      await p.evaluate((x) => window.renderAt(x), t);
      await p.screenshot({ path: `${out}-${String(t).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 });
    }
    console.log('total', total);
    await b.close();
    return;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hamesh-video-'));
  const withSound = !!(audioDir || musicFile);
  const silent = withSound ? path.join(tmp, 'video.mp4') : out;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.round(total * FPS);
  for (let i = 0; i < frames; i++) {
    await p.evaluate((x) => window.renderAt(x), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 250 === 0) console.log(lang, i, '/', frames);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await b.close();

  if (withSound) {
    const fmt = ['-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le'];
    // Voice track: per slide, LEAD of silence, the voice, then silence up to the slide's end.
    // Without --audio it is just silence, so the music has a sidechain to follow.
    const voice = path.join(tmp, 'voice.wav');
    if (audioDir) {
      const list = [];
      durations.forEach((d, i) => {
        const seg = path.join(tmp, `seg-${i}.wav`);
        if (files[i]) {
          run('ffmpeg', ['-y', '-v', 'error', '-i', files[i], '-af', `adelay=${LEAD * 1000}|${LEAD * 1000},apad,atrim=0:${d}`, ...fmt, seg]);
        } else {
          run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(d), ...fmt, seg]);
        }
        list.push(`file '${seg}'`);
      });
      fs.writeFileSync(path.join(tmp, 'list.txt'), list.join('\n'));
      run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', ...fmt, voice]);
    } else {
      run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', String(total), ...fmt, voice]);
    }

    let track = voice;
    if (musicFile) {
      // Level the music on its own first (loop it to the video's length), then duck it under the voice.
      const bed = path.join(tmp, 'music.wav');
      const fadeOut = Math.max(0, total - 3);
      run('ffmpeg', ['-y', '-v', 'error', '-stream_loop', '-1', '-i', musicFile, '-t', String(total),
        '-af', `loudnorm=I=${musicLufs}:TP=-3:LRA=11,afade=t=in:st=0:d=2,afade=t=out:st=${fadeOut}:d=3`, ...fmt, bed]);
      track = path.join(tmp, 'mix.wav');
      run('ffmpeg', ['-y', '-v', 'error', '-i', voice, '-i', bed, '-filter_complex',
        '[0:a]asplit=2[v][key];' +
        '[1:a][key]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=600[ducked];' +
        `[v][ducked]amix=inputs=2:normalize=0:duration=first,alimiter=limit=${audioDir ? 0.84 : 0.7}[out]`,
        '-map', '[out]', ...fmt, track]);
    }
    run('ffmpeg', ['-y', '-v', 'error', '-i', silent, '-i', track, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('done', out, `${total.toFixed(1)}s`, [audioDir && 'voice-over', musicFile && 'music'].filter(Boolean).join(' + ') || 'silent');
})();
