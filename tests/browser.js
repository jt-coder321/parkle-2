'use strict';
// Phone-viewport browser smoke + visual regression.
// External services are stubbed/blocked, Math.random is seeded, and requestAnimationFrame
// is stepped manually so canvas screenshots are deterministic enough for CI.
// Google Fonts is replaced with pinned Fontsource Fredoka/Nunito files (the same families
// production loads) so text layout/rasterization does not depend on OS fallback fonts,
// which differed between local machines and GitHub's Ubuntu runners.
const fs = require('fs');
const http = require('http');
const path = require('path');
const {chromium} = require('playwright');
const {createCanvas, loadImage} = require('@napi-rs/canvas');

const root = path.resolve(__dirname, '..');
const artifactDir = process.env.BROWSER_ARTIFACTS || path.join(__dirname, 'artifacts');
const baselineDir = path.join(__dirname, 'visual-baselines');
const updateVisual = process.argv.includes('--update-visual') || process.env.UPDATE_VISUAL === '1';
const VIEWPORT = {width: 390, height: 844};
const BASELINE_SIZE = {width: 195, height: 422};
const MAX_MEAN_DIFF = 6;
const MAX_CHANGED_PCT = 5;

function fontFaceCss() {
  const face = (family, pkg, file, weights) => {
    const data = fs.readFileSync(require.resolve(`${pkg}/files/${file}`)).toString('base64');
    return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${data}) ` +
      `format('woff2-variations');font-weight:${weights};font-display:swap}`;
  };
  return [
    face('Fredoka', '@fontsource-variable/fredoka', 'fredoka-latin-wght-normal.woff2', '300 700'),
    face('Nunito', '@fontsource-variable/nunito', 'nunito-latin-wght-normal.woff2', '200 1000'),
  ].join('\n');
}
const FONT_CSS = fontFaceCss();

let fail = 0;
function ok(cond, msg) {
  console.log((cond ? 'ok   ' : 'FAIL ') + msg);
  if (!cond) fail++;
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function latestNotesVersion() {
  const mech = fs.readFileSync(path.join(root, 'src', 'p_mech.js'), 'utf8');
  const m = mech.match(/const NOTES=\[\s*\{version:'([^']+)'/);
  return m ? m[1] : '0';
}

function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function saveFixture() {
  const won = {};
  for (let i = 1; i < 29; i++) won[i] = 1;
  return {
    v: 1, pid: 'a'.repeat(32), level: 29, max: 29, coins: 1500, won,
    sound: false, music: false, vib: false, fx: false, wx: false, g3: false, goalsSplash: false,
    ch: {lift: 5, spot: 5, pull: 4, mix: 4},
    own: {style: ['classic'], hat: ['none'], theme: ['meadow']},
    eq: {style: 'classic', hat: 'none', theme: 'meadow'},
    seenVer: '3.9.4', stkRuleSeen: true, lbName: 'FixturePlayer', seenSys: {goal:1,req:1,par:1,route:1,mom:1}, bakPrompt: 1,
    lbSent: {l: 28, n: 'FixturePlayer', sb: 1},
    deal: {day: dayKey(), t: 'pack', k: 'lift', sold: 1},
    sup: Date.now(), spin: dayKey(), trip: 2,
    ana: {lv: {}}, anaQ: [],
  };
}

function startServer() {
  const files = {
    '/': ['index.html', 'text/html; charset=utf-8'],
    '/index.html': ['index.html', 'text/html; charset=utf-8'],
    '/version.json': ['version.json', 'application/json'],
    '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'],
    '/icon-192.png': ['icon-192.png', 'image/png'],
    '/icon-512.png': ['icon-512.png', 'image/png'],
    '/icon-maskable.svg': ['icon-maskable.svg', 'image/svg+xml'],
    '/sw.js': ['sw.js', 'text/javascript'],
    '/murals.js': ['murals.js', 'text/javascript'],
    '/favicon.ico': ['icon-192.png', 'image/png'],
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const entry = files[url.pathname];
    if (!entry) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, {'content-type': entry[1], 'cache-control': 'no-store'});
    fs.createReadStream(path.join(root, entry[0])).pipe(res);
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function downscale(buffer) {
  const img = await loadImage(buffer);
  const canvas = createCanvas(BASELINE_SIZE.width, BASELINE_SIZE.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, BASELINE_SIZE.width, BASELINE_SIZE.height);
  return canvas;
}

async function compareVisual(name, png) {
  fs.mkdirSync(artifactDir, {recursive: true});
  fs.writeFileSync(path.join(artifactDir, `${name}.png`), png);
  const canvas = await downscale(png);
  const baselinePath = path.join(baselineDir, `${name}.jpg.b64`);
  if (updateVisual) {
    fs.mkdirSync(baselineDir, {recursive: true});
    const jpeg = canvas.toBuffer('image/jpeg', 72);
    const wrapped = jpeg.toString('base64').replace(/.{1,76}/g, '$&\n');
    fs.writeFileSync(baselinePath, wrapped);
    console.log(`ok   visual ${name} baseline updated (${jpeg.length} bytes)`);
    return;
  }
  if (!fs.existsSync(baselinePath)) {
    ok(false, `visual ${name} baseline missing; run node tests/browser.js --update-visual`);
    return;
  }
  const baselineJpeg = Buffer.from(fs.readFileSync(baselinePath, 'utf8').replace(/\s/g, ''), 'base64');
  const baselineCanvas = await downscale(baselineJpeg);
  // Put the current screenshot through the same lossy step as the baseline so JPEG
  // artifacts do not dominate the diff.
  const normalizedCanvas = await downscale(canvas.toBuffer('image/jpeg', 72));
  const a = normalizedCanvas.getContext('2d').getImageData(0, 0, BASELINE_SIZE.width, BASELINE_SIZE.height).data;
  const b = baselineCanvas.getContext('2d').getImageData(0, 0, BASELINE_SIZE.width, BASELINE_SIZE.height).data;
  let total = 0, changed = 0;
  const pixels = BASELINE_SIZE.width * BASELINE_SIZE.height;
  for (let i = 0; i < a.length; i += 4) {
    const dr = Math.abs(a[i] - b[i]), dg = Math.abs(a[i + 1] - b[i + 1]), db = Math.abs(a[i + 2] - b[i + 2]);
    total += dr + dg + db;
    if (Math.max(dr, dg, db) > 32) changed++;
  }
  const mean = total / (pixels * 3);
  const changedPct = changed / pixels * 100;
  const metrics = {name, meanDiff: +mean.toFixed(3), changedPct: +changedPct.toFixed(3),
    maxMeanDiff: MAX_MEAN_DIFF, maxChangedPct: MAX_CHANGED_PCT};
  fs.appendFileSync(path.join(artifactDir, 'visual-metrics.jsonl'), JSON.stringify(metrics) + '\n');
  ok(mean <= MAX_MEAN_DIFF && changedPct <= MAX_CHANGED_PCT,
    `visual ${name} mean diff ${mean.toFixed(2)}, changed ${changedPct.toFixed(2)}%`);
}

async function screenshot(page, name) {
  await page.evaluate(() => {
    const v = document.getElementById('titleLoop');
    if (v && !document.getElementById('title').hidden) {
      v.pause();
      try { v.currentTime = 0; } catch (_) {}
    }
  });
  const png = await page.screenshot({animations: 'disabled', caret: 'hide'});
  await compareVisual(name, png);
}

async function assertNoHorizontalOverflow(page, label) {
  const sizes = await page.evaluate(() => ({
    inner: window.innerWidth,
    doc: document.documentElement.scrollWidth,
    body: document.body ? document.body.scrollWidth : 0,
  }));
  ok(Math.max(sizes.doc, sizes.body) <= sizes.inner + 1,
    `${label} has no horizontal overflow (${JSON.stringify(sizes)})`);
}

async function assertVisible(page, selector, label) {
  const loc = page.locator(selector).first();
  await loc.waitFor({state: 'visible', timeout: 10000});
  const box = await loc.boundingBox();
  ok(!!box && box.width > 0 && box.height > 0 &&
     box.x >= -1 && box.y >= -1 &&
     box.x + box.width <= VIEWPORT.width + 1 && box.y + box.height <= VIEWPORT.height + 1,
    `${label} visible inside phone viewport`);
  return loc;
}

async function runFrames(page, frames, stepMs = 16.666) {
  await page.evaluate(([n, step]) => window.__runFrames(n, step), [frames, stepMs]);
}

(async () => {
  fs.mkdirSync(artifactDir, {recursive: true});
  fs.rmSync(path.join(artifactDir, 'visual-metrics.jsonl'), {force: true});
  const server = await startServer();
  const port = server.address().port;
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox']});
  const pageErrors = [];
  const consoleErrors = [];
  const unexpectedExternal = [];
  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
      locale: 'en-US',
      timezoneId: 'America/Los_Angeles',
    });
    const page = await context.newPage();
    page.on('pageerror', err => pageErrors.push(String(err && err.stack || err)));
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.hostname === '127.0.0.1') return route.continue();
      if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
        return route.fulfill({status: 200, contentType: 'text/css', body: FONT_CSS});
      }
      if (url.hostname.endsWith('.supabase.co')) {
        if (url.pathname.includes('/auth/v1/signup')) {
          return route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({
            access_token: 'test-token', refresh_token: 'test-refresh', expires_in: 3600,
            user: {id: 'test-user'},
          })});
        }
        if (url.pathname.includes('/rest/v1/parkle2_leaders')) {
          if (route.request().method() === 'POST') {
            return route.fulfill({status: 201, contentType: 'application/json', body: '[]'});
          }
          const select = url.searchParams.get('select') || '';
          const rows = select === 'level'
            ? [{level: 28}]
            : [
                {id: 'test-user', pid: 'a'.repeat(32), name: 'FixturePlayer', level: 28, updated_at: '2026-12-18T00:00:00Z'},
                {id: 'test-rival', name: 'FixtureRival', level: 21, updated_at: '2026-12-18T00:00:00Z'},
                {id: 'test-third', name: 'FixtureThird', level: 17, updated_at: '2026-12-18T00:00:00Z'},
              ];
          return route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify(rows)});
        }
        if (url.pathname.includes('/rest/v1/rpc/parkle2_')) {
          // one-row-per-player submit and player-code cloud save (Dec 20): answer like the live functions
          const fn = url.pathname.split('/').pop();
          const params = route.request().postDataJSON() || {};
          const body = JSON.stringify(fn === 'parkle2_security_version' ? 42 :
            fn === 'parkle2_submit' ? params.p_level : fn === 'parkle2_cloud_put' ? 'ABCD2345EFGH6789' :
            fn === 'parkle2_v4_claim_pending' ? false : fn.startsWith('parkle2_set_') ? true : null);
          return route.fulfill({status: 200, contentType: 'application/json', body});
        }
        if (url.pathname.includes('/rest/v1/parkle2_analytics')) {
          return route.fulfill({status: route.request().method() === 'POST' ? 201 : 200,
            contentType: 'application/json', body: '[]'});
        }
      }
      unexpectedExternal.push(route.request().url());
      return route.abort();
    });

    await page.addInitScript(save => {
      localStorage.setItem('parkle2', JSON.stringify(save));
      sessionStorage.setItem('parkle2.lastWin', JSON.stringify({d: 0, p: 0}));
      let seed = 987654321;
      Math.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      let queue = [], frameTime = 0, perf = 0;
      window.requestAnimationFrame = cb => { queue.push(cb); return queue.length; };
      window.cancelAnimationFrame = () => {};
      Object.defineProperty(window.performance, 'now', {value: () => ++perf, configurable: true});
      window.__runFrames = (frames, stepMs = 16.666) => {
        for (let i = 0; i < frames; i++) {
          frameTime += stepMs;
          const callbacks = queue;
          queue = [];
          for (const cb of callbacks) cb(frameTime);
        }
      };
    }, saveFixture());

    await page.goto(`http://127.0.0.1:${port}/`, {waitUntil: 'domcontentloaded', timeout: 30000});
    await page.waitForFunction(() => window.__p2 && document.getElementById('btnPlay'), null, {polling: 100});
    const fontsLoaded = await page.evaluate(async () => {
      await Promise.all([
        document.fonts.load('600 20px Fredoka'),
        document.fonts.load('800 16px Nunito'),
      ]);
      await document.fonts.ready;
      return document.fonts.check('600 20px Fredoka') && document.fonts.check('800 16px Nunito');
    });
    ok(fontsLoaded, 'pinned Fredoka/Nunito test fonts loaded (no OS fallback text)');
    await page.addStyleTag({content: '*{animation:none!important;transition:none!important;caret-color:transparent!important}'});
    await page.evaluate(async () => {
      const v = document.getElementById('titleLoop');
      if (v) {
        v.pause();
        if (v.readyState < 2) await new Promise(resolve => {
          v.addEventListener('loadeddata', resolve, {once: true});
          setTimeout(resolve, 3000);
        });
        try { v.currentTime = 0; } catch (_) {}
        v.pause();
      }
    });
    await runFrames(page, 3);
    // Silent update: returning player with unread What's new must land on
    // home with only a NEW badge, even after the old 900ms auto-open delay.
    await page.waitForTimeout(1200);
    ok(await page.evaluate(() => document.getElementById('modal').hidden &&
      !document.getElementById('title').hidden),
      'unread update does not auto-open What\'s new on load');
    ok(await page.evaluate(() => {
      const b = document.querySelector('#btnSet2 .newsdot');
      return !!b && !b.hidden && b.textContent === 'NEW' && window.__p2.newsUnread();
    }), 'home gear shows NEW dot while unread');
    await page.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(300);
    ok(await page.evaluate(() => document.getElementById('modal').hidden &&
      !document.getElementById('title').hidden),
      'returning to the tab does not auto-open What\'s new');
    ok(await page.evaluate(() => {
      const G = window.__p2;
      return G.holdSpeedFor(0) === 2 && G.holdSpeedFor(800) === 3 &&
        G.holdSpeedFor(1600) === 4 && G.holdSpeedFor(99999) === 4 &&
        G.holdSpeedFor(99999, true) === 2 && G.holdSpeed() === 1;
    }), 'hold fast-forward ramps 2x to capped 4x, reduced-motion caps 2x');
    ok((await page.locator('#btnPlay').innerText()).includes('Play level 29'), 'home shows seeded Play level 29');
    await assertVisible(page, '#btnPlay', 'Play button');
    await assertNoHorizontalOverflow(page, 'home');
    await screenshot(page, 'home');

    // Level Browser from home: grouped, search/jump, locked preview.
    await assertVisible(page, '#btnLevels', 'home Levels entry');
    await page.locator('#btnLevels').click();
    await assertVisible(page, '#mcard h2', 'Level Browser heading');
    ok((await page.locator('#mcard h2').innerText()).includes('Levels'), 'Levels page heading');
    ok(await page.locator('.pmtile').count()===10 && await page.locator('.pmtile.cur').count()===1, 'current district shows ten tiles and current frontier');
    await page.locator('#mcard button[data-a="lvfind"]').click();
    ok(await page.evaluate(() =>
      document.querySelectorAll('.levelgroup').length === 100 &&
      document.querySelectorAll('.levelrow').length === 10 &&
      !!document.querySelector('.levelrow.cur')),
      'all 100 district groups, only current group rows rendered');
    await assertNoHorizontalOverflow(page, 'level browser');
    await screenshot(page, 'levels');
    await page.locator('#levelSearch').fill('56');
    await page.locator('#levelSearchForm button[type="submit"]').click();
    await assertVisible(page, '.levelpreview', 'locked level preview');
    ok((await page.locator('.levelpreview').innerText()).includes('Level 56'),
      'numeric search jumps to locked Level 56 preview');
    await screenshot(page, 'levels-locked');
    await page.locator('#mcard button[data-a="lvback"]').click();
    await assertVisible(page, '#btnPlay', 'home after levels back');

    // Home: Free Rewards (not How to Play); How to Play lives in Settings.
    ok(await page.locator('#btnHow').count() === 0, 'no How to Play button on home');
    await page.locator('#btnGift').click();
    await assertVisible(page, '#mcard h2', 'Rewards heading from home');
    await page.locator('#mcard .bbexit').click();
    await assertVisible(page, '#btnPlay', 'home after Rewards close');
    await page.locator('#btnSet2').click();
    ok(await page.locator('#mcard button[data-a="sback"]').count() === 0,
      'Settings has no redundant Back row');
    ok(await page.locator('#mcard button[data-a="shome"]').count() === 0,
      'Settings from home has no redundant Home row');
    await page.locator('#mcard button[data-a="show"]').click();
    await assertVisible(page, '#mcard h2', 'How to Play heading from Settings');
    await page.locator('#mcard details summary').click();
    const howText = await page.locator('#mcard').innerText();
    ok(['Goal 0/5','Task 0/2','12/44','Route 0/10','Momentum'].every(t => howText.includes(t)),
      `How to Play explains chips (${howText.replace(/\n/g, ' | ')})`);
    await assertNoHorizontalOverflow(page, 'how to play');
    await screenshot(page, 'how-to-play');
    await page.locator('#mcard button[data-a="hback"]').click();
    await page.locator('#mcard button[data-a="show"]').scrollIntoViewIfNeeded();
    await assertVisible(page, '#mcard button[data-a="show"]', 'back to Settings after How to Play');
    await page.locator('#mcard button[data-a="sdone"]').click();
    await assertVisible(page, '#btnPlay', 'home after Settings back');
    ok((await page.locator('#btnRoute').innerText()).includes('District Route'),
      'home slim chip shows district route');
    ok(await page.evaluate(() => !!document.querySelector('#btnEndless') &&
      document.querySelector('#btnEndless').disabled &&
      document.querySelector('#btnEndless').textContent.includes('Endless')),
      'home Endless deliberately locked, coming soon');
    await page.locator('#btnRoute').click();
    await assertVisible(page, '.routec h2', 'District Route heading');
    const routeText = await page.locator('.routec').innerText();
    ok(routeText.includes('Harbor Market') && routeText.includes('of 5 built') && routeText.includes('build the next piece'),
      'route page shows district stops and next landmark piece');
    ok(await page.evaluate(() => document.getElementById('modal').classList.contains('page')),
      'route is a full page');
    ok(await page.evaluate(() => !!document.querySelector('.landmarksvg') &&
      document.querySelectorAll('.routedotsrow .rd i').length === 5),
      'route landmark is a layered scene with piece chips');
    ok(await page.evaluate(() => window.__p2.districtStyleFor(43).k === 'market' &&
      window.__p2.districtStyleFor(53).k === 'ferry' &&
      window.__p2.chainNext(1, 10, 12) === 2 && window.__p2.chainNext(2, 10, 13) === 1),
      'district mapping and chain window live in browser');
    await assertNoHorizontalOverflow(page, 'route');
    await screenshot(page, 'route');
    await page.locator('.routec button[data-a="rback"]').click();
    await assertVisible(page, '#btnPlay', 'home after route back');

    await page.locator('#btnShop2').click();
    await assertVisible(page, '#mcard h2', 'Shop heading');
    ok((await page.locator('#mcard').innerText()).includes("Today's deal"), 'shop shows offers');
    await assertNoHorizontalOverflow(page, 'shop');
    await screenshot(page, 'shop');
    await page.locator('#mcard .bbexit').first().click();
    await assertVisible(page, '#btnPlay', 'home after shop back');

    await page.locator('#btnSet2').click();
    await assertVisible(page, '#mcard h2', 'Settings heading');
    ok((await page.locator('#mcard').innerText()).includes('Back up progress'), 'settings shows backup row');
    ok((await page.locator('#mcard').innerText()).includes('Color symbols'), 'settings shows Color symbols toggle');
    const switchTarget = await page.locator('#mcard button.sw').first().evaluate(el => {
      const r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
      return r.width>=44 && [-21.5,0,21.5].every(d => {
        const hit=document.elementFromPoint(x,y+d);return hit && hit.closest('button.sw')===el;
      });
    });
    ok(switchTarget, 'settings switch actual pointer hit target >= 44px');
    await assertNoHorizontalOverflow(page, 'settings');
    await screenshot(page, 'settings');
    await page.locator('#mcard button[data-a="sdone"]').click();
    await assertVisible(page, '#btnPlay', 'home after settings back');

    await page.locator('#btnLead').click();
    await page.waitForFunction(() => document.getElementById('ldList') &&
      document.getElementById('ldList').textContent.includes('FixtureRival'), null, {polling: 100});
    ok((await page.locator('#ldList .pmrow.you .pmname').innerText()).includes('FixturePlayer'),
      'leaderboard renders stubbed rows and current player');
    ok(await page.evaluate(() => document.getElementById('modal').classList.contains('bb') && document.getElementById('title').hidden),
      'leaderboard uses full-height bottom-bar menu (no gameplay bleed)');
    const leadBoxes = await page.evaluate(() => {
      const h = document.querySelector('.pmhead h2').getBoundingClientRect();
      const c = document.querySelector('.pmtabs').getBoundingClientRect();
      return {hBottom:h.bottom,tabTop:c.top};
    });
    ok(leadBoxes.hBottom <= leadBoxes.tabTop + 1, 'leaderboard heading and tabs do not overlap');
    await assertNoHorizontalOverflow(page, 'leaderboard');
    await screenshot(page, 'leaderboard');
    await page.locator('#mcard button[data-a="ldback"]').click();
    await assertVisible(page, '#btnPlay', 'home after leaderboard back');

    await page.locator('#btnSet2').click();
    await page.locator('#mcard button[data-a="snews"]').click();
    await assertVisible(page, '#mcard h2', "What's new heading");
    ok((await page.locator('#mcard').innerText()).includes('NEW'), "What's new shows latest badge");
    ok((await page.locator('#mcard .newscard').count()) === 5,
      "What's new shows only the last 5 updates");
    await assertNoHorizontalOverflow(page, "What's new");
    await page.locator('#mcard button[data-a="nback"]').last().click();
    await assertVisible(page, '#mcard button[data-a="sdone"]', "Settings after What's new back");
    await page.locator('#mcard button[data-a="sdone"]').click();
    await assertVisible(page, '#btnPlay', "home after What's new back");
    ok(await page.evaluate(() => {
      const b = document.querySelector('#btnSet2 .newsdot');
      return !!b && b.hidden && !window.__p2.newsUnread();
    }), 'opening What\'s new clears the NEW badge');

    await page.evaluate(() => { window.__p2.save.goalsSplash=true });
    await page.locator('#btnPlay').click();
    await assertVisible(page,'#mcard button[data-a="play"]','pre-level Goals Play');
    ok((await page.locator('#mcard').innerText()).includes('Clean Win'),'upfront Goals sheet shows clean-win condition');
    await page.evaluate(() => { window.__p2.save.goalsSplash=false });
    await page.locator('#mcard button[data-a="play"]').click();
    await page.waitForFunction(() => window.__p2.state === 'play' && window.__p2.lv.n === 29, null, {polling: 100});
    await runFrames(page, 30);
    ok(await page.evaluate(() => window.__p2.crowd > 0 && window.__p2.buses.length > 0),
      'gameplay starts level 29 with crowd and vehicles');
    await assertVisible(page, '#btnPause', 'pause button');
    await assertNoHorizontalOverflow(page, 'gameplay');
    await screenshot(page, 'gameplay');

    await page.locator('#btnPause').click();
    await assertVisible(page, '#mcard button[data-a="restart"]', 'restart button');
    await page.locator('#mcard button[data-a="ranks"]').click();
    await assertVisible(page, '#mcard h2', 'Ranks from pause');
    await page.locator('#mcard button[data-a="ldback"]').click();
    await assertVisible(page, '#mcard button[data-a="restart"]', 'pause after Ranks back');
    await page.locator('#mcard button[data-a="restart"]').click();
    await page.waitForFunction(() => window.__p2.state === 'play' && window.__p2.lv.n === 29, null, {polling: 100});
    await runFrames(page, 10);
    ok(true, 'restart returns to level 29 play state');
    ok((await page.locator('#btnPause').innerText()).trim() === '' &&
      (await page.locator('#btnPause').getAttribute('aria-label')) === 'Menu',
      'in-game menu is icon-only with Menu aria label (Midnight Confetti)');
    ok(await page.evaluate(() => {
      const r = document.getElementById('btnPause').getBoundingClientRect();
      return r.width >= 44 && r.height >= 44;
    }), 'menu tap target at least 44px');
    ok(await page.evaluate(() =>
      !document.querySelector('#face,#shopBtn,#coins') && document.getElementById('obj').hidden && document.getElementById('req').hidden),
      'no coins/face/goal/task in gameplay HUD');
    await page.locator('#btnPause').click();
    await assertVisible(page, '#mcard button[data-a="home"]', 'pause Home button');
    ok(await page.locator('#mcard button[data-a="how"]').count() === 0, 'no How to Play in pause menu');
    ok(await page.locator('#lvgrid').count() === 0, 'no embedded level grid in pause menu');
    await page.locator('#mcard button[data-a="home"]').click();
    await assertVisible(page, '#btnPlay', 'home after pause Home');
    await page.locator('#btnPlay').click();
    await page.waitForFunction(() => window.__p2.state === 'play' && window.__p2.lv.n === 29, null, {polling: 100});
    ok(true, 'Play resumes after going Home');

    const victory = await page.evaluate(() => {
      const G = window.__p2;
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(1);
      window.__runFrames(6, 16.666);
      let guard = 0;
      while (G.state === 'play' && guard++ < 900) {
        const cnt = {};
        for (const q of G.ring) if (q) cnt[q.c] = (cnt[q.c] || 0) + 1;
        const need = {};
        for (const b of G.buses) {
          if (b.st === 'park' || b.st === 'drive') need[b.color] = (need[b.color] || 0) + b.cap - b.res;
        }
        const free = G.buses.filter(b => G.canTap(b))
          .map(b => [b, (cnt[b.color] || 0) - (need[b.color] || 0) - b.cap])
          .sort((a, b) => b[1] - a[1]);
        const moving = G.buses.some(b => b.st === 'drive');
        if (free.length && !moving && G.freeSlot() >= 0 &&
            (free[0][1] > -8 || G.slots.filter(s => s.bus >= 0).length < 2)) {
          G.busTap(free[0][0].id);
        }
        window.__runFrames(5, 50);
      }
      return {state: G.state, crowd: G.crowd, guard,
        gone: G.buses.filter(b => b.st === 'gone').length, buses: G.buses.length};
    });
    ok(victory.state === 'won', `bot wins level 1 in browser (${JSON.stringify(victory)})`);
    await assertVisible(page, '.winwrap', 'victory artwork');
    await assertVisible(page, '.winwrap button[data-a="next"]', 'victory Next button');
    const preview = await page.evaluate(() => ({
      text: document.querySelector('.nextprev')?.innerText || '',
      arc43: window.__p2.arcLabelFor(43),
      preview44: window.__p2.previewFor(44),
      arc63: window.__p2.arcFor(63),
      preview64: window.__p2.previewFor(64),
      loop: window.__p2.save.loop,
    }));
    ok(preview.text.includes('Next 2'), 'win sheet previews specific next level, 1-2 word label');
    const progressText = await page.locator('.winchips').innerText();
    ok(progressText.includes('🚌 2') && progressText.includes('Route 🗺️'),
      `win sheet chips one-word labels (${progressText.replace(/\n/g, ' | ')})`);
    ok(await page.locator('#windetail').isHidden(), 'win detail hidden until chip tap');
    ok(await page.evaluate(() => { const p = document.querySelector('.winpanel');
      return p.scrollHeight <= p.clientHeight + 1 &&
        document.querySelector('.pmfoot').getBoundingClientRect().bottom <= innerHeight; }),
      'victory fits one screen, no panel scroll, footer on screen');
    await page.locator('.winchip.routewin').click();
    ok((await page.locator('#windetail').innerText()).includes('District Route opens at Level 41'),
      'tap chip expands full route detail');
    ok(preview.arc43.role === 'twist' && preview.preview44.role === 'buildup' && preview.preview44.focus === 'Tour Gate',
      'browser hand-arc labels from level 41 match preview');
    ok(preview.arc63.role === 'twist' && preview.preview64.focus === 'Chain Lane',
      'browser arc config matches preview');
    ok(preview.loop && preview.loop.wins >= 1 && preview.loop.pendingLevel === 1,
      'win records local open-loop telemetry');

    await assertNoHorizontalOverflow(page, 'victory');
    await screenshot(page, 'victory');

    await page.locator('.winwrap button[data-a="next"]').click();
    await runFrames(page, 180);
    await page.waitForFunction(() => window.__p2.state === 'play' && window.__p2.lv.n === 2, null, {polling: 100});
    ok(true, 'victory Next transitions to level 2');
    ok(await page.evaluate(() => window.__p2.save.loop.next >= 1 && !window.__p2.save.loop.pendingLevel),
      'Next tap records win-to-next conversion');

    // Named Objectives: compact goal/task chips in HUD, full details in Menu/win, complete/
    // near-miss win sheets, route set progress.
    await page.evaluate(() => { document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; window.__p2.startLevel(43); window.__runFrames(30, 16.666); });
    await page.waitForFunction(() => window.__p2.lv.n === 43 && !!window.__p2.objRun,
      null, {polling: 100});
    ok(await page.evaluate(() =>
      !document.querySelector('#face,#shopBtn,#coins') && ['obj','req'].every(id=>{const e=document.getElementById(id);return !e.hidden&&e.textContent.length<=16&&e.getAttribute('aria-label').length>20}) && document.getElementById('mast').hidden && !!window.__p2.mastRun),
      'goal/task chips compact with accessible full detail; mastery stays tracked but hidden');
    await assertNoHorizontalOverflow(page, 'objective HUD');
    await screenshot(page, 'objective-hud');

    await page.evaluate(() => {
      const G = window.__p2;
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(41);
      G.objRun.scattered = 3; G.objRun.scatteredAt = 3;
      G.mastRun.taps = G.mastRun.par;
      G.win(41);
    });
    await assertVisible(page, '.objwin.done', 'objective complete win card');
    await assertVisible(page, '.winwrap button[data-a="next"]', 'objective win Next button');
    const objWinText = await page.locator('.objwin').innerText();
    ok(objWinText.startsWith('Goal ') && objWinText.includes('⭐') && objWinText.includes('1/5'),
      `complete win chip Goal label (${objWinText})`);
    ok((await page.locator('.objwin').getAttribute('aria-label')).includes('Objective complete'),
      'objective chip aria label carries full detail');
    ok((await page.locator('.nextprev').innerText()).includes('Next 42') &&
      (await page.locator('.nextprev').getAttribute('aria-label')).includes('Pure Parking'),
      'win sheet previews next level short, objective in aria/detail');
    await assertNoHorizontalOverflow(page, 'objective complete win');
    await screenshot(page, 'objective-win');

    await page.evaluate(() => {
      const G = window.__p2;
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(42);
      if(G.objRun.obj.family!=='noboost')throw Error('Level 42 fixture no longer Pure Parking');
      G.objRun.boosters = 1;
      if(!G.objectiveEvaluate().near)throw Error('Expected a real near miss before showing the win');
      G.mastRun.taps = G.mastRun.par + 1;
      G.win(42);
    });
    await assertVisible(page, '.objwin.near', 'objective near-miss win card');
    const nearText = await page.locator('.objwin').innerText();
    ok(nearText.startsWith('Goal ') && nearText.includes('🌟') &&
      (await page.locator('.objwin').getAttribute('aria-label')).includes('So close!'),
      `near-miss win chip Goal label, positive detail in aria (${nearText})`);
    await assertVisible(page, '.winwrap button[data-a="next"]', 'near-miss Next button');
    await assertNoHorizontalOverflow(page, 'objective near-miss win');
    await screenshot(page, 'objective-near');

    await page.evaluate(() => {
      const G = window.__p2;
      G.save.max = 45; G.save.level = 45;
      G.objInit();
      G.save.obj.stamps = {41: 1, 42: 1, 43: 1, 44: 1};
      G.routeMenu();
    });
    await assertVisible(page, '.routec h2', 'District Route objective set progress');
    const routeObjText = await page.locator('.routec').innerText();
    ok(routeObjText.includes('Levels 41–50') && await page.evaluate(()=>window.__p2.objectiveSetState(45).stamps===4),
      'route page shows objective set progress');
    await assertNoHorizontalOverflow(page, 'objective route');
    await screenshot(page, 'objective-route');


    // Relief + Mastery: HUD par/best, offer/dismiss, hint, scenic/mastery wins.
    await page.locator('.routec button[data-a="rback"]').click();
    await assertVisible(page, '#btnPlay', 'home after objective route');
    await page.evaluate(() => {
      const G = window.__p2;
      G.save.mast = {best: {43: {taps: 13, blocked: 0}}, star: {43: 1}, sets: {}};
      G.save.rel = {lv: {43: {f: 2, seq: 2, dseq: 0, oseq: 0}}, scenic: {}, bay: {}};
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(43);
      window.__runFrames(30, 16.666);
    });
    await page.waitForFunction(() => window.__p2.lv.n === 43 &&
      window.__p2.mastRun && document.getElementById('mast').hidden, null, {polling: 100}); // par follows the level's vehicle count
    const mastHud = await page.locator('#mast').innerText();
    ok(mastHud.trim()==='' && await page.evaluate(()=>window.__p2.mastRun.par>0), 'mastery stays hidden in compact HUD; par is tracked');
    await assertVisible(page, '#reliefBtn', 'relief button after two fails');
    await assertNoHorizontalOverflow(page, 'mastery HUD');
    await screenshot(page, 'mastery-hud');

    await page.evaluate(() => { window.__p2.losePanel(); });
    await assertVisible(page, '.reliefcard h2', 'relief offer heading');
    const offerText = await page.locator('.reliefcard').innerText();
    ok(offerText.includes('Free extra bay') && offerText.includes('Free solver hint') &&
       offerText.includes('Scenic version') && offerText.includes('full progress'),
      'relief offer names bay, hint, scenic and full credit');
    await assertNoHorizontalOverflow(page, 'relief offer');
    await screenshot(page, 'relief-offer');
    await page.locator('.reliefcard button[data-a="relief-dismiss"]').click();
    await assertVisible(page, '.card.oos h2', 'dismiss returns to normal lose panel');
    ok(await page.evaluate(() => window.__p2.save.rel.lv[43].dseq === 2),
      'dismiss is recorded for this fail, no nag loop');

    await page.locator('.card.oos button[data-a="restart"]').click();
    await page.waitForFunction(() => window.__p2.state === 'play' && window.__p2.lv.n === 43,
      null, {polling: 100});
    await runFrames(page, 30);
    await assertVisible(page, '#reliefBtn', 'relief stays reachable after dismiss');
    await page.locator('#reliefBtn').click();
    await assertVisible(page, '.reliefcard button[data-a="relief-hint"]', 'relief menu hint choice');
    await page.locator('.reliefcard button[data-a="relief-hint"]').click();
    await page.waitForFunction(() => window.__p2.reliefRun.hintUsed &&
      window.__p2.reliefRun.hintId >= 0, null, {polling: 100});
    ok(true, 'solver hint highlights a safe vehicle in browser');
    await runFrames(page, 10);
    await assertNoHorizontalOverflow(page, 'relief hint');
    await screenshot(page, 'relief-hint');

    await page.evaluate(() => {
      const G = window.__p2;
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(45, {relief: 'scenic'});
      G.mastRun.taps = G.mastRun.par;
      G.win();
    });
    // Level 45 is a coin-bonus level (45 % 10 === 5): TAP first, then Next.
    await assertVisible(page, '.winwrap #bonusbar', 'coin bonus bar on level 45 win');
    ok((await page.locator('#winh').innerText()) === 'Coin bonus multiplier',
      'bonus heading is Coin bonus multiplier');
    ok(await page.evaluate(() => { const p = document.querySelector('.winpanel');
      return p.scrollHeight <= p.clientHeight + 1 &&
        document.querySelector('.pmfoot').getBoundingClientRect().bottom <= innerHeight; }),
      'coin bonus fits one screen, no panel scroll, footer on screen');
    await page.evaluate(() => document.querySelector('.winwrap button[data-a="bonus"]').click());
    await assertVisible(page, '.winwrap button[data-a="next"]', 'scenic win Next button after bonus tap');
    ok(await page.evaluate(() => window.__p2.save.bonus.doneSeq === window.__p2.save.bonus.seq),
      'bonus claimed once in browser');
    const scenicText = await page.locator('.winchips').innerText();
    ok(scenicText.includes('🌅') && (await page.locator('.mastwin').getAttribute('aria-label')).includes('Scenic'),
      `scenic win chip marked, detail in aria (${scenicText.replace(/\n/g, ' | ')})`);
    ok(await page.evaluate(() => window.__p2.save.rel.scenic[45] === 1 &&
      window.__p2.save.rel.lv[45].f === 0),
      'scenic win records mark and resets fails');
    await assertNoHorizontalOverflow(page, 'scenic win');
    await screenshot(page, 'scenic-win');

    await page.evaluate(() => {
      const G = window.__p2;
      G.save.mast = {best: {}, star: {}, sets: {}};
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(41);
      G.objRun.scattered = 3; G.objRun.scatteredAt = 3;
      G.mastRun.taps = G.mastRun.par; G.mastRun.blocked = 0; G.mastRun.boosters = 0;
      G.win();
    });
    await page.waitForFunction(() =>
      document.querySelector('.mastwin')?.getAttribute('aria-label').includes('Mastery star earned'),
      null, {polling: 100});
    await assertVisible(page, '.winwrap button[data-a="next"]', 'mastery win Next button');
    const masteryText = await page.locator('.winchips').innerText();
    ok(masteryText.includes('Par ') && masteryText.includes('⭐') &&
      (await page.locator('.mastwin').getAttribute('aria-label')).includes('personal best'),
      `mastery win chip Par label, best in aria (${masteryText.replace(/\n/g, ' | ')})`);
    await assertNoHorizontalOverflow(page, 'mastery win');
    await screenshot(page, 'mastery-win');

    await page.evaluate(() => {
      const G = window.__p2;
      G.save.max = 45; G.save.level = 45;
      G.routeMenu();
    });
    await assertVisible(page, '.routec h2', 'District Route mastery progress');
    const routeMastText = await page.locator('.routec').innerText();
    ok(routeMastText.includes('of 5 built') && await page.evaluate(()=>window.__p2.masterySetState(45).stars>=1),
      'route page shows mastery set and personal best');
    await assertNoHorizontalOverflow(page, 'mastery route');
    await screenshot(page, 'mastery-route');

    // Character Requests: route bus-stop card, home progress, part wins.
    await page.evaluate(() => {
      const G = window.__p2;
      G.save.max = 45; G.save.level = 45;
      G.save.req = {parts: {41: 1, 42: 1, 43: 1}, done: {41: 1}, seen: {41: 1, 43: 1},
        cur: {start: 43, part: 2}, seq: 9};
      G.routeMenu();
    });
    await assertVisible(page, '.routereq', 'character request route card');
    const reqRouteText = await page.locator('.routereq').innerText();
    ok(reqRouteText.includes('needs a ride') && reqRouteText.includes('Sticker') && await page.evaluate(()=>window.__p2.save.req.cur.part===2),
      `route bus stop shows character, progress, exact level, stickers (${reqRouteText.replace(/\n/g, ' | ')})`);
    ok(await page.evaluate(() => !!document.querySelector('.routereq svg') && document.querySelector('.routestickers').textContent.includes('1')),
      'route request card has vector avatar and sticker shelf');
    await assertNoHorizontalOverflow(page, 'character request route');
    await screenshot(page, 'request-route');

    await page.evaluate(() => {
      document.getElementById('modal').hidden = true;
      document.getElementById('title').hidden = false;
      window.__p2.updateHomeProgress();
    });
    await assertVisible(page, '#btnRoute', 'home route card with request');
    const homeReqText = await page.locator('#btnRoute').innerText();
    ok(homeReqText.includes('/10'),
      `home slim chip shows district progress (${homeReqText.replace(/\n/g, ' | ')})`);
    await assertNoHorizontalOverflow(page, 'character request home');
    await screenshot(page, 'request-home');

    await page.evaluate(() => {
      const G = window.__p2;
      document.getElementById('title').hidden = true;
      G.save.max = 41; G.save.level = 41;
      delete G.save.won[41]; delete G.save.won[42]; // independent frontier fixture, not a replay
      G.save.req = {parts: {}, done: {}, seen: {}, cur: null, seq: 0};
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(41);
      window.__runFrames(30, 16.666);
    });
    await page.waitForFunction(() => window.__p2.lv.n === 41 && !!window.__p2.reqRun,
      null, {polling: 100});
    ok(await page.evaluate(() => !document.getElementById('req').hidden && document.getElementById('req').textContent.length<=16 && document.getElementById('req').getAttribute('aria-label').includes('Character request')) ,
      'request system displays a compact task chip with full accessible detail');
    await page.evaluate(() => {
      const G = window.__p2;
      G.reqRun.boarded = G.reqRun.task.target;
      G.objRun.scattered = 3; G.objRun.scatteredAt = 3;
      G.mastRun.taps = G.mastRun.par;
      G.win();
    });
    await assertVisible(page, '.reqwin.done', 'request part 1 win card');
    const partWinText = await page.locator('.reqwin').innerText();
    ok(/^Task /.test(partWinText) && partWinText.includes('1/2 ✓') &&
      (await page.locator('.reqwin').getAttribute('aria-label')).includes('Part 2 waits on Level 42'),
      `part 1 win chip Task label, part 2 in aria (${partWinText})`);
    await assertVisible(page, '.winwrap button[data-a="next"]', 'request win Next button');
    await assertNoHorizontalOverflow(page, 'character request part win');
    await screenshot(page, 'request-win');

    await page.evaluate(() => {
      const G = window.__p2;
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(42);
      G.reqRun.firstSend = 1;
      G.win();
    });
    await page.waitForFunction(() =>
      document.querySelector('.reqwin')?.getAttribute('aria-label').includes('sticker'), null, {polling: 100});
    const completeText = await page.locator('.reqwin').innerText();
    ok(/^Task /.test(completeText) && completeText.includes('✓') &&
       (await page.locator('.reqwin').getAttribute('aria-label')).includes('waits at Level 43'),
      `completion win chip Task label, sticker/next in aria (${completeText})`);
    await assertVisible(page, '.winwrap button[data-a="next"]', 'request complete Next button');
    await assertNoHorizontalOverflow(page, 'character request complete');
    await screenshot(page, 'request-complete');

    // HUD words budget (emergency hotfix): Level 56 stacked pills regression.
    await page.evaluate(() => {
      const G = window.__p2;
      G.save.max = 56; G.save.level = 56;
      G.save.req = {parts: {}, done: {}, seen: {}, cur: null, seq: 0};
      document.getElementById('modal').hidden = true;
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(56);
      window.__runFrames(30, 16.666);
    });
    await page.waitForFunction(() => window.__p2.lv.n === 56 &&
      document.getElementById('mast').hidden, null, {polling: 100});
    const hudBudget = await page.evaluate(() => {
      const hud = document.getElementById('hud').getBoundingClientRect();
      const chips = ['obj', 'req', 'mast', 'wave', 'reliefBtn'].map(id => {
        const el = document.getElementById(id), r = el.getBoundingClientRect();
        return {id, text: el.textContent, hidden: el.hidden, h: r.height, top: r.top, bottom: r.bottom};
      });
      return {hudH: hud.height, lvl: document.getElementById('lvl').textContent,
        lvlH: document.getElementById('lvl').getBoundingClientRect().height, chips,
        streak: (()=>{const e=document.getElementById('stk'),r=e.getBoundingClientRect();return {text:e.textContent,hidden:e.hidden,h:r.height,bottom:r.bottom}})(),
        vh: innerHeight};
    });
    ok(hudBudget.hudH <= 112, `Level 56 HUD height within budget (${JSON.stringify(hudBudget)})`);
    ok(hudBudget.lvlH <= 44 && /^\d+$/.test(hudBudget.lvl),
      `level/role is one short line (${hudBudget.lvl})`);
    ok(hudBudget.chips.every(c => c.hidden || (c.h <= 34 && c.text.length <= 16 &&
      !/^(Goal|Task|Par) /.test(c.text))),
      `all gameplay chips icon/numbers only (${JSON.stringify(hudBudget.chips)})`);
    const chipTops = hudBudget.chips.filter(c => !c.hidden).map(c => Math.round(c.top));
    ok(new Set(chipTops).size <= 1, `chips share one row, never stacked (${chipTops})`);
    ok(hudBudget.streak.hidden||(hudBudget.streak.h<=44&&/^\d+$/.test(hudBudget.streak.text)&&hudBudget.streak.bottom<=Math.min(...chipTops)), 'streak flame is a separate compact top-row status, never over the goal/task chips');
    await assertNoHorizontalOverflow(page, 'Level 56 compact HUD');
    await screenshot(page, 'hud-56');
    await page.locator('#btnPause').click();
    await assertVisible(page, '.huddetail', 'pause shows full objective/request/mastery detail');
    const detailText = await page.locator('.huddetail').innerText();
    ok(detailText.length > 40, `full detail moved to pause (${detailText.replace(/\n/g, ' | ')})`);
    await page.locator('#mcard button[data-a="resume"]').click();
    await page.waitForFunction(() => window.__p2.state === 'play', null, {polling: 100});

    // First-time chip splash: short, dismissible, never repeats.
    await page.evaluate(() => {
      const G = window.__p2;
      G.save.seenSys = {};
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(56);
      window.__runFrames(10, 16.666);
    });
    await assertVisible(page, '#mcard button[data-a="ok"]', 'first-time chip splash');
    const splashText = await page.locator('#mcard').innerText();
    ok(splashText.includes('Goal') && splashText.includes('Task 0/2') && splashText.includes('Par') &&
       splashText.includes('Route') && splashText.includes('Momentum'),
      `splash explains chips briefly (${splashText.replace(/\n/g, ' | ')})`);
    await screenshot(page, 'chip-splash');
    await page.locator('#mcard button[data-a="ok"]').click();
    await page.waitForFunction(() => window.__p2.state === 'play', null, {polling: 100});
    ok(await page.evaluate(() => window.__p2.maybeSysSplash(56) === false),
      'chip splash never repeats');

    // New-mechanic splash: once before its first level, dismissible, no repeat.
    await page.evaluate(() => {
      const G = window.__p2;
      G.save.max = 19; G.save.seenMech = {};
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(19);
      window.__runFrames(10, 16.666);
    });
    await assertVisible(page, '#mcard button[data-a="ok"]', 'new-mechanic splash');
    const mechText = await page.locator('#mcard').innerText();
    ok(mechText.includes('New!') && mechText.includes('Tour group') &&
       mechText.includes('Boards together'),
      `mechanic splash icon + one line (${mechText.replace(/\n/g, ' | ')})`);
    await screenshot(page, 'mech-splash');
    await page.locator('#mcard button[data-a="ok"]').click();
    await page.waitForFunction(() => window.__p2.state === 'play', null, {polling: 100});
    ok(await page.evaluate(() => window.__p2.maybeMechSplash(19) === false),
      'mechanic splash never repeats');



    // Route Fork: destination choice only on win/home, never gameplay HUD.
    await page.evaluate(() => {
      const G = window.__p2;
      G.save.max = 51; G.save.level = 51;
      G.save.fork = {v: 1, seeded: 1, queue: 4, seq: 0, carry: null,
        pending: {after: 50, a: 'sunny-farms-dawn', b: 'snowcap-village-dawn'},
        choices: {}, visited: {}};
      G.forkMenu('title');
      window.__runFrames(10, 16.666);
    });
    await assertVisible(page, '.forkcard[data-a="fork:sunny-farms-dawn"]', 'fork destination card');
    const forkText = await page.locator('#mcard').innerText();
    ok(forkText.includes('Where next?') && forkText.includes('Pick your next destination') &&
       forkText.includes('Same rewards either way'),
      `fork copy clear (${forkText.replace(/\n/g, ' | ')})`);
    await assertNoHorizontalOverflow(page, 'route fork');
    await screenshot(page, 'route-fork');
    await page.locator('.forkcard[data-a="fork:snowcap-village-dawn"]').click();
    ok(await page.evaluate(() =>
      window.__p2.save.fork.choices[51] === 'snowcap-village-dawn' &&
      window.__p2.save.fork.carry === 'sunny-farms-dawn' &&
      window.__p2.destinationForLevel(55).label === 'Snowcap Village Dawn'),
      'fork choice locks destination and carries unchosen');

    // Second wave: from level 100 new cars drive in after some leave; the chip stays in the top row and
    // never makes the HUD taller or covers the crowd, queue, cars or spots.
    const hud0 = await page.evaluate(() => {
      const G = window.__p2;G.save.max = Math.max(G.save.max, 100);
      for (const id of ['title', 'modal']) { const e = document.getElementById(id); if (e) e.hidden = true; }
      document.getElementById('modal').hidden = true; document.getElementById('title').hidden = true; G.startLevel(100);window.__runFrames(150, 16.666);
      return document.getElementById('hud').getBoundingClientRect().height;
    });
    const wave = await page.evaluate(() => {
      const G = window.__p2, first = G.buses.filter(b => b.st === 'wave').length;let taps = 0, free0 = -9, slot0 = -9;
      const mc = document.querySelector('#mcard button[data-a="ok"]');if (mc && !document.getElementById('modal').hidden) mc.click();
      for (let k = 0; k < 400 && G.state === 'play' && G.buses.filter(b => b.st === 'wave').length === first; k++) {
        const fr = G.buses.filter(x => x.st === 'lot' && G.canTap(x) && G.pathCheck(x).ok);if (k === 0) {free0 = fr.length;slot0 = G.freeSlot();}
        // hint is honestly unknown while a wave is pending, so play the
        // strongest color showing: most riders of that color on the loop
        const counts = {};for (const q of G.ring) if (q) counts[q.c] = (counts[q.c] || 0) + 1;
        const pick = fr.slice().sort((a, b) =>
          ((counts[b.color] || 0) - Math.max(0, b.cap - (counts[b.color] || 0))) -
          ((counts[a.color] || 0) - Math.max(0, a.cap - (counts[a.color] || 0))))[0] || null;
        if (pick && G.canTap(pick) && G.freeSlot() >= 0 && !G.buses.some(x => x.st === 'drive')) {G.busTap(pick.id);taps++;}
        window.__runFrames(90, 16.666);
      }
      window.__runFrames(12, 16.666);
      const chip = document.getElementById('wave');
      return {first, taps, free0, slot0, n: G.lv.n, dep: G.dep, left: G.buses.filter(b => b.st === 'wave').length, state: G.state,
        walkers: G.feeders.reduce((a, F) => a + F.q.filter(q => q.wk !== undefined).length, 0),
        chipShown: !chip.hidden, chipText: chip.textContent,
        hud: document.getElementById('hud').getBoundingClientRect().height,
        row: (() => { const r = document.querySelector('.chiprow').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; })(),
        chips: [...document.querySelectorAll('.chiprow > *')].filter(e => !e.hidden).map(e => { const r = e.getBoundingClientRect(); return e.id + ':' + Math.round(r.left) + '-' + Math.round(r.right); })};
    });
    ok(wave.first > 0 && wave.left < wave.first && wave.state === 'play',
      `second-wave cars drove in (${JSON.stringify(wave)})`);
    ok(wave.chipShown && (() => { const m = wave.chips.find(c => c.startsWith('wave:')); if (!m) return false; const [l, r] = m.split(':')[1].split('-').map(Number); return l >= wave.row[0] - 1 && r <= wave.row[1] + 1; })(),
      `wave chip fully on screen in the top row (${wave.chips.join(' ')} row ${wave.row})`);
    ok(wave.chips.every(c => { const [l, r] = c.split(':')[1].split('-').map(Number); return l >= wave.row[0] - 1 && r <= wave.row[1] + 1; }) &&
      wave.row[1] - wave.row[0] <= 205,
      `wave+par (+relief replaces par) stay inside the center cap (${wave.chips.join(' ')} row ${wave.row})`);
    ok(Math.abs(wave.hud - hud0) <= 1, `wave chip keeps the HUD height (${hud0} -> ${wave.hud}, chip ${wave.chipText || 'hidden'})`);
    await assertNoHorizontalOverflow(page, 'second wave');
    await screenshot(page, 'second-wave');

    // Loading screen: Sunny first paint with progress bar, no design flash.
    await page.evaluate(() => window.__p2boot.show(62, 'Loading town…'));
    await assertVisible(page, '#bootLoad .bootCard', 'loading screen card');
    ok(await page.evaluate(() =>
      document.getElementById('bootBar').getAttribute('aria-valuenow') === '62' &&
      document.getElementById('bootFill').style.width === '62%'),
      'loading progress bar shows boot stage');
    await assertNoHorizontalOverflow(page, 'loading screen');
    await screenshot(page, 'loading');
    await page.evaluate(() => window.__p2boot.finish(true));
    await page.waitForFunction(() => document.getElementById('bootLoad').hidden,
      null, {polling: 100});
    ok(pageErrors.length === 0, `no page errors${pageErrors.length ? ': ' + pageErrors.join(' | ') : ''}`);
    ok(consoleErrors.length === 0, `no console errors${consoleErrors.length ? ': ' + consoleErrors.join(' | ') : ''}`);
    ok(unexpectedExternal.length === 0,
      `no unexpected external requests${unexpectedExternal.length ? ': ' + unexpectedExternal.join(' | ') : ''}`);
  } catch (err) {
    fail++;
    console.error('FAIL browser smoke:', err && err.stack || err);
    try {
      const pages = browser.contexts().flatMap(c => c.pages());
      if (pages[0]) await pages[0].screenshot({path: path.join(artifactDir, 'failure.png')});
    } catch (_) {}
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
  console.log(fail ? `${fail} failed` : 'browser smoke/visual all passed');
  process.exit(fail ? 1 : 0);
})();
