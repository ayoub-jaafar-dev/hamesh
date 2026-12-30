// Capture the app screenshots used by the deck (img/{ar,en}-{overview,diagnosis,cash}.png).
// 1) serve the repo root:  python3 -m http.server 8080   2) node docs/presentation/capture-screenshots.cjs
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
const { chromium } = require('playwright');
const path = require('path');
const URL = process.env.HAMESH_URL || 'http://localhost:8080/';
const OUT = path.join(__dirname, 'img');
(async () => {
  const b = await chromium.launch();
  for (const lang of ['ar', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 2600 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    await p.goto(URL);
    if (lang === 'en') await p.click('button.lang-btn[data-lang="en"]');
    await p.click('#empty [data-action="example"]');
    await p.waitForTimeout(1500);
    await p.addStyleTag({ content: '.app-header,.demo-bar,.toast-region{display:none!important}' });
    const shot = async (sel, name) => {
      const el = await p.$(sel);
      await el.scrollIntoViewIfNeeded();
      await p.waitForTimeout(200);
      const bb = await el.boundingBox();
      const pad = 18;
      const x = Math.max(0, bb.x - pad);
      await p.screenshot({ path: path.join(OUT, `${lang}-${name}.png`), clip: { x, y: Math.max(0, bb.y - 6), width: Math.min(1280 - x, bb.width + 2 * pad), height: bb.height + 12 } });
    };
    await shot('#overview', 'overview');
    await shot('#diagnosis', 'diagnosis');
    await p.evaluate(() => document.querySelector('.tab[data-view="details"]').click());
    await shot('.cash-latest', 'cash');
    await ctx.close();
  }
  await b.close();
})();
