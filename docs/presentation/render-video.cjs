// Render the deck frame by frame and pipe JPEGs into ffmpeg → MP4 (H.264, 1080p, 25 fps).
// Usage: node docs/presentation/render-video.cjs ar docs/video/hamesh-presentation-darija.mp4
//        node docs/presentation/render-video.cjs en docs/video/hamesh-presentation-english.mp4
//        node docs/presentation/render-video.cjs ar /tmp/prev preview   (a few still frames)
// Needs Playwright (Chromium) and ffmpeg.
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const lang = process.argv[2] || 'ar';
const out = process.argv[3];
const preview = process.argv[4] === 'preview';
const FPS = 25;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.goto('file://' + path.join(__dirname, 'index.html') + '?frames&lang=' + lang);
  await p.evaluate(() => window.deckReady);
  const total = await p.evaluate(() => window.TOTAL);
  if (preview) {
    for (const t of [4, 16, 27, 38, 50, 61, 66, 75, 86, 98, 111, 120, 129]) {
      await p.evaluate((t) => window.renderAt(t), t);
      await p.screenshot({ path: `${out}-${String(t).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 });
    }
    console.log('total', total); await b.close(); return;
  }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.round(total * FPS);
  for (let i = 0; i < frames; i++) {
    await p.evaluate((t) => window.renderAt(t), i / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 250 === 0) console.log(lang, i, '/', frames);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('done', out, total + 's');
  await b.close();
})();
