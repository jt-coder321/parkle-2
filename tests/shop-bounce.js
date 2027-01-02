'use strict';
// Shop > Looks bounce regression (Jan 1, 2027 report): tapping a style or
// attire preview rebuilt the sheet, the new scroller started at scrollTop 0,
// and the scroll restore animated back because .shop has
// scroll-behavior:smooth — the whole sheet visibly slid on every tap. The
// hero preview image also had no reserved height, so the panel collapsed
// (143 -> 68px) until the freshly generated preview decoded. This suite pins
// the fixed behavior: after any preview tap, at every sampled instant,
// scrollTop, scrollHeight and the hero panel height never move.
const fs = require('fs'), path = require('path'), http = require('http'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const root = path.resolve(__dirname, '..'), server = http.createServer((req, res) => { const url = new URL(req.url, 'http://localhost'), f = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { res.statusCode = 404; return res.end(); } res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'application/javascript' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream'); fs.createReadStream(f).pipe(res); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 412, height: 760 }, isMobile: true, hasTouch: true });
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.route('**/*', r => new URL(r.request().url()).hostname === '127.0.0.1' ? r.continue() : r.abort());
    await page.addInitScript(() => { if (!localStorage.getItem('parkle2')) localStorage.setItem('parkle2', JSON.stringify({ v: 1, level: 313, max: 313, coins: 2040, lbName: 'Bounce Test', pid: 'b'.repeat(32), sound: false, music: false, vib: false, fx: false, wx: false, g3: false, sym: false, goalsSplash: false, bakPrompt: 1, seenSys: { goal: 1, req: 1, par: 1, route: 1, mom: 1 }, anaQ: [], own: { style: ['classic', 'stripes', 'gold'], hat: ['none', 'cap', 'crown', 'tophat'] }, eq: { style: 'classic', hat: 'none' } })); localStorage.setItem('parkle2.tinfix1', '1'); localStorage.setItem('parkle2.tinfix3', '1'); window.__noPresim = true; });
    await page.goto('http://127.0.0.1:' + server.address().port + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__p2 && window.__p2.floorReady());
    const tapSeries = (sel) => page.evaluate(async (sel) => {
      const btn = document.querySelector(sel); if (!btn) return null;
      const snap = () => { const s = document.querySelector('.shop'), h = document.querySelector('.attireHero'), im = h && h.querySelector('img'); return { st: Math.round(s.scrollTop), sh: s.scrollHeight, hero: h ? h.offsetHeight : -1, img: im ? Math.round(im.getBoundingClientRect().height) : -1 }; };
      const pre = snap(); btn.click(); const out = [snap()];
      for (const wait of [50, 130, 170, 350]) { await new Promise(r => setTimeout(r, wait)); out.push(snap()); }
      return { pre, post: out };
    }, sel);
    const checkStable = (series, name) => {
      assert.ok(series, name + ': preview button missing');
      for (const s of series.post) {
        assert.equal(s.st, series.pre.st, name + ': scrollTop moved ' + series.pre.st + ' -> ' + s.st);
        assert.equal(s.sh, series.pre.sh, name + ': scrollHeight moved ' + series.pre.sh + ' -> ' + s.sh);
        assert.equal(s.hero, series.pre.hero, name + ': hero height moved ' + series.pre.hero + ' -> ' + s.hero);
        assert.equal(s.img, series.pre.img, name + ': hero image height moved ' + series.pre.img + ' -> ' + s.img);
      }
    };
    // Styles: scroll down, then tap six previews like the reported video.
    await page.evaluate(() => { document.getElementById('title').hidden = true; window.__p2.openShop('title', 'looks'); });
    await page.waitForFunction(() => document.querySelectorAll('.styleGrid .attireArt').length >= 10);
    await page.waitForTimeout(600);
    await page.evaluate(() => { document.querySelector('.shop').scrollTop = 240; });
    await page.waitForTimeout(700);
    for (const k of ['stripes', 'dots', 'diagonal', 'copper', 'chrome', 'classic']) checkStable(await tapSeries('[data-a="style-preview:' + k + '"]'), 'style ' + k);
    // Attire hero (riders preview) holds the same guarantee.
    await page.evaluate(() => { document.querySelector('[data-a="cat:hat"]').click(); });
    await page.waitForFunction(() => document.querySelectorAll('.attireGrid .attireArt').length >= 5);
    await page.waitForTimeout(600);
    await page.evaluate(() => { document.querySelector('.shop').scrollTop = 200; });
    await page.waitForTimeout(700);
    for (const k of ['cap', 'crown', 'tophat']) checkStable(await tapSeries('[data-a="attire-preview:' + k + '"]'), 'attire ' + k);
    assert.deepEqual(errors, [], 'page errors: ' + errors.join(' | '));
    console.log('PASS shop-bounce: 9 preview taps, scrollTop/scrollHeight/hero height constant at every sample');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error('FAIL shop-bounce', e); process.exit(1); });
