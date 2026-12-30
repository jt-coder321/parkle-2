'use strict';
// Equip must update in place (Dec 30, 2026): tapping Use/Using on a
// badge or color card used to call shopMenu(), which rebuilt the whole
// shop panel through modal() — #mcard's innerHTML was replaced, the
// panel's slide-in animation replayed and the scroll snapped, reading
// as a page reload (J's screen recording). The fix swaps only the two
// affected card nodes. This test pins that: after an equip tap, the
// panel root, the scroll container, its scrollTop and every untouched
// card node are the very same DOM nodes as before the tap.
const fs = require('fs');
const http = require('http');
const path = require('path');
const {chromium} = require('playwright');

const root = path.resolve(__dirname, '..');
let fail = 0;
function ok(cond, msg) { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fail++; }

function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function saveFixture() {
  const won = {}; for (let i = 1; i <= 29; i++) won[i] = 1;
  return {
    v: 1, level: 29, max: 29, coins: 1500, won,
    sound: false, music: false, vib: false, fx: false, wx: false, g3: false,
    ch: {lift: 5, spot: 5, pull: 4, mix: 4},
    own: {style: ['classic'], hat: ['none'], theme: ['meadow']},
    eq: {style: 'classic', hat: 'none', theme: 'meadow'},
    flair: {badges: ['bus', 'cup', 'star'], badgeEq: 'bus', colors: ['crimson', 'teal'], colorEq: 'crimson'},
    seenVer: '3.9.4', lbName: 'Jonathan', seenSys: {goal: 1, req: 1, par: 1, route: 1, mom: 1}, bakPrompt: 1,
    lbSent: {l: 28, n: 'Jonathan', sb: 1},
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

(async () => {
  const server = await startServer();
  const port = server.address().port;
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({viewport: {width: 412, height: 915}, locale: 'en-US', timezoneId: 'America/Los_Angeles'});
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', err => pageErrors.push(String(err && err.stack || err)));
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.hostname === '127.0.0.1') return route.continue();
      if (url.hostname.endsWith('.supabase.co')) {
        if (url.pathname.includes('/auth/v1/')) {
          return route.fulfill({status: 200, contentType: 'application/json', body: JSON.stringify({
            access_token: 'test-token', refresh_token: 'test-refresh', expires_in: 3600,
            user: {id: 'test-user'}})});
        }
        return route.fulfill({status: route.request().method() === 'POST' ? 201 : 200,
          contentType: 'application/json', body: '[]'});
      }
      return route.abort();
    });
    await page.addInitScript(save => {
      localStorage.setItem('parkle2', JSON.stringify(save));
    }, saveFixture());
    await page.goto(`http://127.0.0.1:${port}/index.html`, {waitUntil: 'commit', timeout: 30000});
    await page.waitForFunction(() => window.__p2 && window.__p2.save, null, {timeout: 150000, polling: 200});

    // Open the shop on the Flair tab (badges are the default flair cat).
    await page.evaluate(() => { window.__p2.openShop('title'); window.__p2.shopAct('tab:flair'); });
    await page.waitForSelector('button[data-a="beq:cup"]', {state: 'attached', timeout: 15000});

    // --- badge equip: bus -> cup -------------------------------------
    const before = await page.evaluate(async () => {
      const shop = document.querySelector('#mcard .shop');
      shop.scrollTop = 260;
      // wait for a genuinely stable scroll position (fonts/layout settle
      // on a throttled box can drift for a second or more): poll until
      // three samples in a row agree
      let last = -1, stable = 0;
      for (let i = 0; i < 24 && stable < 3; i++) {
        await new Promise(r => setTimeout(r, 250));
        if (shop.scrollTop === last) stable++; else { stable = 0; last = shop.scrollTop; }
      }
      const cardOf = a => document.querySelector(`button[data-a="${a}"]`).closest('.bdcard');
      window.__eqT = {
        mcard: document.getElementById('mcard'),
        shop,
        other: cardOf('beq:star'),
        cup: cardOf('beq:cup'),
        bus: cardOf('beq:bus'),
      };
      return {scrollTop: shop.scrollTop, canScroll: shop.scrollHeight > shop.clientHeight};
    });
    ok(before.canScroll && before.scrollTop > 0, 'badge grid scrolls (scrollTop ' + before.scrollTop + ' before the tap)');
    await page.evaluate(() => document.querySelector('button[data-a="beq:cup"]').dispatchEvent(new MouseEvent('click', {bubbles: true})));
    const afterBadge = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 300));
      const t = window.__eqT;
      const cardOf = a => document.querySelector(`button[data-a="${a}"]`).closest('.bdcard');
      return {
        eq: window.__p2.save.flair.badgeEq,
        sameRoot: document.getElementById('mcard') === t.mcard,
        sameShop: document.querySelector('#mcard .shop') === t.shop,
        scrollTop: t.shop.scrollTop,
        otherSame: cardOf('beq:star') === t.other,
        cupSame: cardOf('beq:cup') === t.cup,
        busSame: cardOf('beq:bus') === t.bus,
        cupOn: cardOf('beq:cup').classList.contains('on'),
        cupBtn: document.querySelector('button[data-a="beq:cup"]').textContent,
        busBtn: document.querySelector('button[data-a="beq:bus"]').textContent,
        busOff: !cardOf('beq:bus').classList.contains('on'),
      };
    });
    ok(afterBadge.eq === 'cup', 'badge equip still applies (badgeEq=cup)');
    ok(afterBadge.sameRoot, 'equip does not replace the panel DOM root (#mcard)');
    ok(afterBadge.sameShop, 'equip does not replace the shop scroll container');
    ok(afterBadge.scrollTop === before.scrollTop, 'equip does not move the shop scroll position (' + afterBadge.scrollTop + ' vs ' + before.scrollTop + ')');
    ok(afterBadge.otherSame, 'equip leaves untouched card nodes in place');
    ok(afterBadge.cupSame && afterBadge.busSame && afterBadge.cupOn && afterBadge.cupBtn === 'Using', 'equipped card updates in place (same node, highlight + Using)');
    ok(afterBadge.busBtn === 'Use' && afterBadge.busOff, 'previously equipped card updates in place (back to Use)');

    // --- badge unequip: cup off --------------------------------------
    await page.evaluate(() => document.querySelector('button[data-a="beq:cup"]').dispatchEvent(new MouseEvent('click', {bubbles: true})));
    const afterOff = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); return {
      eq: window.__p2.save.flair.badgeEq,
      btn: document.querySelector('button[data-a="beq:cup"]').textContent,
      scrollTop: window.__eqT.shop.scrollTop,
    }; });
    ok(afterOff.eq === null && afterOff.btn === 'Use', 'unequip applies in place (badgeEq=null, button back to Use)');
    ok(afterOff.scrollTop === before.scrollTop, 'unequip keeps the scroll position too');

    // --- color equip: crimson -> teal --------------------------------
    await page.evaluate(() => window.__p2.shopAct('fcat:colors'));
    await page.waitForSelector('button[data-a="ceq:teal"]', {state: 'attached', timeout: 15000});
    const cBefore = await page.evaluate(async () => {
      const shop = document.querySelector('#mcard .shop');
      shop.scrollTop = 200;
      let last = -1, stable = 0;
      for (let i = 0; i < 24 && stable < 3; i++) {
        await new Promise(r => setTimeout(r, 250));
        if (shop.scrollTop === last) stable++; else { stable = 0; last = shop.scrollTop; }
      }
      // an unowned color's buy card stands in as the untouched bystander
      const other = document.querySelector('button[data-a="color:royal"]').closest('.bdcard');
      window.__eqC = {shop, other};
      return {scrollTop: shop.scrollTop, canScroll: shop.scrollHeight > shop.clientHeight};
    });
    ok(cBefore.canScroll && cBefore.scrollTop > 0, 'color grid scrolls (scrollTop ' + cBefore.scrollTop + ' before the tap)');
    await page.evaluate(() => document.querySelector('button[data-a="ceq:teal"]').dispatchEvent(new MouseEvent('click', {bubbles: true})));
    const afterColor = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 300));
      const t = window.__eqC;
      return {
        eq: window.__p2.save.flair.colorEq,
        sameShop: document.querySelector('#mcard .shop') === t.shop,
        scrollTop: t.shop.scrollTop,
        otherSame: document.querySelector('button[data-a="color:royal"]').closest('.bdcard') === t.other,
        tealBtn: document.querySelector('button[data-a="ceq:teal"]').textContent,
        crimsonBtn: document.querySelector('button[data-a="ceq:crimson"]').textContent,
      };
    });
    ok(afterColor.eq === 'teal', 'color equip still applies (colorEq=teal)');
    ok(afterColor.sameShop && afterColor.scrollTop === cBefore.scrollTop, 'color equip keeps the panel and scroll position');
    ok(afterColor.otherSame, 'color equip leaves untouched card nodes in place');
    ok(afterColor.tealBtn === 'Using' && afterColor.crimsonBtn === 'Use', 'color cards swap Use/Using in place');

    ok(pageErrors.length === 0, 'no page errors' + (pageErrors.length ? ': ' + pageErrors[0] : ''));
  } finally {
    await browser.close();
    server.close();
  }
  console.log('fail', fail);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
