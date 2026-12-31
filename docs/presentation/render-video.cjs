// Render the deck frame by frame and pipe lossless PNGs into ffmpeg → MP4 (H.264, 1440p, 60 fps).
// Needs Playwright (Chromium) and ffmpeg/ffprobe on PATH. Frames identical to the one before are
// not drawn again, so still moments cost nothing.
//
//   node docs/presentation/render-video.cjs ar docs/video/hamesh-presentation-darija.mp4
//   node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4
//   node docs/presentation/render-video.cjs ar /tmp/prev preview          (a few still frames)
//
// With a voice-over: one audio file per narration entry, named slide-01.<ext> … slide-12.<ext>
// (mp3, wav, m4a, ogg…), all in one folder; deck.js says which clip each scene uses (VOICE):
//
//   node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4 --audio docs/presentation/voice/en
//
// Each scene then lasts exactly as long as its audio + a short pause, the audio starts shortly
// after the scene appears (LEAD in deck.js), and the track is loudness-normalized.
//
// Background music (any audio file; looped if shorter than the video), with or without --audio:
//
//   … --audio docs/presentation/voice/en --music docs/presentation/music/bed.mp3 [--music-lufs -27]
//
// The music is levelled to --music-lufs (default -27, i.e. well under the -16 LUFS voice), fades
// in over 2 s and out over 3 s, and ducks automatically (sidechain) whenever the voice speaks.
// If <music>.credit.txt exists next to it (e.g. bed.credit.txt), its text is shown on the last
// slide: licences such as CC BY require the credit to travel with the video.
//
// --remix keeps the images of the existing <out.mp4> and only rebuilds its sound (seconds instead
// of minutes), e.g. to try another --music-lufs. The voice files must be the same ones.
//
// --video problem | reel renders the other Darija videos (video-problem.js, video-reel.js; the reel is
// 1080×1920).
//
// Frames are rendered by several browser pages in parallel (--jobs n, default: up to 4).
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const args = process.argv.slice(2);
const remixIdx = args.indexOf('--remix');
const remix = remixIdx >= 0 && !!args.splice(remixIdx, 1);
const take = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args.splice(i, 2)[1] : null;
};
const audioDir = take('--audio');
const musicFile = take('--music');
const video = take('--video');
const musicLufs = Number(take('--music-lufs') ?? -27);
const jobs = Math.max(1, Number(take('--jobs')) || Math.min(4, Math.ceil(os.cpus().length / 2)));
const [lang = 'ar', out, mode] = args;
const preview = mode === 'preview';
const FPS = 60;
const SIZE = video === 'reel' ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
const SCALE = video === 'reel' ? 1 : 4 / 3; // 1920×1080 stage → 2560×1440 video; the reel stays 1080×1920
const VIEW = { viewport: SIZE, deviceScaleFactor: 1 }; // enlarged by the capture itself, which redraws text at full size
const TAIL = 0.6; // pause after the voice before the next scene
if (!out) {
  console.error('usage: render-video.cjs <ar|arb|fr|en> <out.mp4> [preview] [--audio <dir>] [--music <file>] [--music-lufs <n>] [--video problem|reel] [--jobs <n>] [--remix]');
  process.exit(1);
}

const run = (cmd, a) => execFileSync(cmd, a, { stdio: ['ignore', 'pipe', 'inherit'] }).toString();
const durationOf = (file) => Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).trim());

/** The deck loads the app's own modules, which browsers only allow over http. */
function serve(root) {
  const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
  const server = http.createServer((req, res) => {
    const file = path.join(root, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    fs.readFile(file, (err, data) => {
      if (err) return res.writeHead(404).end();
      res.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' }).end(data);
    });
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

function audioFiles(dir, voice) {
  const names = fs.readdirSync(dir);
  return voice.map((n) => {
    const base = `slide-${String(n).padStart(2, '0')}.`;
    const name = names.find((n) => n.startsWith(base));
    return name ? path.join(dir, name) : null;
  });
}

async function openDeck(b, url) {
  const page = await b.newPage(VIEW);
  await page.goto(url);
  await page.waitForFunction(() => window.deckReady);
  await page.evaluate(() => window.deckReady);
  return page;
}

/** Split the frames between pages; each writes its own part, then the parts are joined as is. */
async function renderFrames(b, url, frames, tmp, silent) {
  const size = Math.ceil(frames / jobs);
  let rendered = 0;
  let drawn = 0;
  const parts = await Promise.all(Array.from({ length: jobs }, async (_, j) => {
    const page = await openDeck(b, url);
    const cdp = await page.context().newCDPSession(page);
    const part = path.join(tmp, `part-${j}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-g', String(FPS * 2),
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', part], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((ok, fail) => ff.on('close', (code) => (code ? fail(new Error(`ffmpeg exited with ${code}`)) : ok())));
    let buf = null;
    for (let i = j * size; i < Math.min(frames, (j + 1) * size); i++) {
      const changed = await page.evaluate((x) => {
        window.renderAt(x);
        const state = [...document.querySelectorAll('.scene')].filter((s) => s.style.visibility === 'visible')
          .map((s) => s.outerHTML + [...s.querySelectorAll('input')].map((n) => n.value).join('|')).join('');
        const diff = state !== window.lastState;
        window.lastState = state;
        return diff;
      }, i / FPS);
      if (changed || !buf) {
        drawn++;
        buf = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, captureBeyondViewport: false, clip: { x: 0, y: 0, ...SIZE, scale: SCALE } })).data, 'base64');
      }
      if (!ff.stdin.write(buf)) await new Promise((ok) => ff.stdin.once('drain', ok));
      if (++rendered % 1000 === 0) console.log(lang, rendered, '/', frames, `(${drawn} drawn)`);
    }
    ff.stdin.end();
    await closed;
    await page.close();
    return part;
  }));
  await b.close();
  fs.writeFileSync(path.join(tmp, 'parts.txt'), parts.map((f) => `file '${f}'`).join('\n'));
  run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'parts.txt'), '-c', 'copy', '-movflags', '+faststart', silent]);
}

(async () => {
  const server = await serve(path.join(__dirname, '..', '..'));
  const deck = `http://127.0.0.1:${server.address().port}/docs/presentation/index.html`;
  const b = await chromium.launch();
  let query = `?frames&lang=${lang}${video ? `&video=${video}` : ''}`;
  const creditFile = musicFile && musicFile.replace(/\.[^.]+$/, '.credit.txt');
  if (creditFile && fs.existsSync(creditFile)) query += `&credit=${encodeURIComponent(fs.readFileSync(creditFile, 'utf8').trim())}`;
  let files = null;
  let durations = null;
  let lead = 0;

  if (audioDir) {
    const p = await openDeck(b, `${deck}${query}`);
    const voice = await p.evaluate(() => window.VOICE);
    const base = await p.evaluate(() => window.BASE_DURATIONS);
    lead = await p.evaluate(() => window.LEAD);
    files = audioFiles(audioDir, voice);
    const missing = files.map((f, i) => (f ? null : voice[i])).filter(Boolean);
    if (missing.length) console.warn(`no audio for slide(s) ${missing.join(', ')}: they stay silent`);
    durations = base.map((d, i) => (files[i] ? Math.ceil((lead + durationOf(files[i]) + TAIL) * 10) / 10 : d));
    durations[durations.length - 1] += await p.evaluate(() => window.HOLD); // leave time to read the address
    console.log('scene durations (s):', durations.join(', '));
    query += `&durations=${durations.join(',')}`;
  }

  const p = await openDeck(b, `${deck}${query}`);
  const total = await p.evaluate(() => window.TOTAL);

  if (preview) {
    for (let t = 2; t < total; t += 5) {
      await p.evaluate((x) => window.renderAt(x), t);
      await p.screenshot({ path: `${out}-${String(t).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 });
    }
    console.log('total', total);
    server.close();
    await b.close();
    return;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hamesh-video-'));
  const withSound = !!(audioDir || musicFile);
  const silent = withSound ? path.join(tmp, 'video.mp4') : out;
  const frames = Math.round(total * FPS);
  if (remix) {
    await b.close();
    if (!withSound) throw new Error('--remix needs --audio and/or --music');
    if (Math.abs(durationOf(out) - total) > 0.5) throw new Error(`--remix: ${out} lasts ${durationOf(out)}s but the slides need ${total.toFixed(1)}s; render it again without --remix`);
    run('ffmpeg', ['-y', '-v', 'error', '-i', out, '-map', '0:v', '-c', 'copy', silent]);
  } else {
    await renderFrames(b, `${deck}${query}`, frames, tmp, silent);
  }

  if (withSound) {
    const fmt = ['-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le'];
    // Voice track: per scene, the lead of silence, the voice, then silence up to the slide's end.
    // Without --audio it is just silence, so the music has a sidechain to follow.
    const voice = path.join(tmp, 'voice.wav');
    if (audioDir) {
      const list = [];
      durations.forEach((d, i) => {
        const seg = path.join(tmp, `seg-${i}.wav`);
        if (files[i]) {
          run('ffmpeg', ['-y', '-v', 'error', '-i', files[i], '-af', `adelay=${lead * 1000}|${lead * 1000},apad,atrim=0:${d}`, ...fmt, seg]);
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
        `[v][ducked]amix=inputs=2:normalize=0:duration=first,alimiter=limit=${audioDir ? 0.84 : 0.7}:level=disabled[out]`,
        '-map', '[out]', ...fmt, track]);
    }
    run('ffmpeg', ['-y', '-v', 'error', '-i', silent, '-i', track, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
  }
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('done', out, `${total.toFixed(1)}s`, [audioDir && 'voice-over', musicFile && 'music'].filter(Boolean).join(' + ') || 'silent');
})();
