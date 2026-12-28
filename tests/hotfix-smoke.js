'use strict';
// Hotfix smoke: the critical player flows on a VIRTUAL clock, for the fast
// hotfix lane (see HOTFIX.md). The Dec 25, 2026 post-level freeze took ~49
// minutes report-to-live mostly because verification played levels in real
// time; this script steps animation frames and timers manually (the same
// trick tests/browser.js uses) so a full win -> Next cycle costs seconds.
//
// Covered flows (fresh save at level 1, phone viewport, reduced motion):
//   A  boot to title; win -> win panel -> Next -> next level, twice in a row;
//      win -> Home -> Play; save spot check (a win advances the saved level
//      by exactly one and records exactly that win).
//   C2 version-mismatch trap, win-time encounter: the update check turns
//      hostile mid-level (restart guard pre-seeded "blocked"); at the win the
//      player must get the win panel, directly or via "Keep playing".
//   C1 version-mismatch trap, full gauntlet: mismatched version.json from
//      boot -> "Updating Parkle 2" -> auto hard-restart -> "Update is stuck"
//      -> "Keep playing" -> play -> win -> panel -> Next. This is the exact
//      Dec 25 freeze: pre-fix builds strand the game in state 'won' with no
//      panel and no Next button, and this script FAILS there.
//
// Usage: node tests/hotfix-smoke.js [buildDir]
//   buildDir defaults to the repo root (the committed build). Point it at a
//   reconstructed older build to prove the smoke catches that build's bug.
// Exit code 0 = every flow passed, 1 = at least one failed (loudly).
// HTTPS with a throwaway self-signed cert is required: on plain http the
// game's hardRestart() deliberately leaves for the production origin.

const fs = require('fs');
const http2 = require('https');
const os = require('os');
const path = require('path');
const {execFileSync} = require('child_process');
const {chromium} = require('playwright');

const FOREIGN = 'zzzz99'; // a build code that is never the served game's own
const VIEWPORT = {width: 390, height: 844};
const buildDir = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const mode = {mismatch: false}; // flipped live by scenario C2

let failures = 0;
function ok(cond, msg) {
  console.log((cond ? 'ok   ' : 'FAIL ') + msg);
  if (!cond) failures++;
}
function section(name) { console.log(`\n=== ${name} ===`); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------------------------------------------------------------- fixtures
function dayKey() {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}
function saveFresh1() {
  return {v: 1, level: 1, max: 1, coins: 100, won: {}, sound: false, music: false, vib: false, fx: false, wx: false, g3: false,
    seenVer: '3.9.4', lbName: 'Jonathan', seenSys: {goal: 1, req: 1, par: 1, route: 1, mom: 1}, bakPrompt: 1,
    ana: {lv: {}}, anaQ: []};
}

// ------------------------------------------------------------- page clock
// Installed before any game script: seeded Math.random, a manual rAF queue,
// virtual setTimeout/setInterval driven by the same virtual clock, and a
// performance.now that tracks the virtual clock (capped per frame so it
// stays monotonic). __runFrames(n, stepMs) advances time synchronously.
function initScript({save, guard}) {
  try { localStorage.setItem('parkle2', JSON.stringify(save)); } catch (e) {}
  if (guard) {
    try { sessionStorage.setItem('parkle2.restartTry', JSON.stringify(guard)); } catch (e) {}
  }
  try {
    const b = +(sessionStorage.getItem('smoke.boots') || 0) + 1;
    sessionStorage.setItem('smoke.boots', String(b));
  } catch (e) {}
  let seed = 987654321;
  Math.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let vnow = 0, rafQ = [], timers = new Map(), nextId = 1, perfCtr = 0;
  function sched(fn, ms, interval, args) {
    const id = nextId++;
    timers.set(id, {fn, due: vnow + Math.max(0, ms | 0), interval: interval ? Math.max(1, ms | 0) : 0, args});
    return id;
  }
  window.setTimeout = (fn, ms, ...args) => (typeof fn === 'function' ? sched(fn, ms, false, args) : 0);
  window.setInterval = (fn, ms, ...args) => (typeof fn === 'function' ? sched(fn, ms, true, args) : 0);
  window.clearTimeout = id => timers.delete(id);
  window.clearInterval = id => timers.delete(id);
  window.requestAnimationFrame = cb => { rafQ.push(cb); return rafQ.length; };
  window.cancelAnimationFrame = () => {};
  Object.defineProperty(window.performance, 'now', {
    value: () => vnow + Math.min(16, ++perfCtr), configurable: true,
  });
  function fireTimers() {
    let guardN = 0;
    for (;;) {
      let dueId = -1, dueT = null;
      for (const [id, t] of timers) {
        if (t.due <= vnow && (!dueT || t.due < dueT.due)) { dueId = id; dueT = t; }
      }
      if (!dueT || guardN++ > 5000) return;
      if (dueT.interval) dueT.due = vnow + dueT.interval; else timers.delete(dueId);
      try { dueT.fn(...dueT.args); } catch (e) {
        (window.__timerErrs = window.__timerErrs || []).push(String(e && e.message || e));
      }
    }
  }
  window.__runFrames = (frames, stepMs = 50) => {
    for (let i = 0; i < frames; i++) {
      vnow += stepMs; perfCtr = 0;
      fireTimers();
      const cbs = rafQ; rafQ = [];
      for (const cb of cbs) {
        try { cb(vnow); } catch (e) {
          (window.__frameErrs = window.__frameErrs || []).push(String(e && e.message || e));
        }
      }
    }
  };
  window.__vnow = () => vnow;
}

// ---------------------------------------------------------------- server
function ensureCert() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'parkle-smoke-'));
  const key = path.join(dir, 'key.pem'), cert = path.join(dir, 'cert.pem');
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
      '-keyout', key, '-out', cert, '-days', '2', '-subj', '/CN=127.0.0.1',
      '-addext', 'subjectAltName=IP:127.0.0.1,DNS:localhost'], {stdio: 'pipe'});
    return {key: fs.readFileSync(key), cert: fs.readFileSync(cert)};
  } catch (e) {
    // Fallback: the freeze-bisect scratch certs, if still around.
    const alt = path.join(os.homedir(), 'workspace', 'freeze-bisect');
    if (fs.existsSync(path.join(alt, 'key.pem')) && fs.existsSync(path.join(alt, 'cert.pem'))) {
      return {key: fs.readFileSync(path.join(alt, 'key.pem')), cert: fs.readFileSync(path.join(alt, 'cert.pem'))};
    }
    throw new Error('openssl could not mint a throwaway cert and no fallback cert exists: ' + e.message);
  }
}
const MIME = {'.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json'};
function startServer() {
  const tls = ensureCert();
  const server = http2.createServer(tls, (req, res) => {
    const u = new URL(req.url, 'https://x');
    const p = u.pathname === '/' ? '/index.html' : u.pathname;
    if (p === '/version.json' && mode.mismatch) {
      res.writeHead(200, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
      return res.end(JSON.stringify({build: FOREIGN}));
    }
    const f = path.join(buildDir, p);
    if (!f.startsWith(buildDir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404); return res.end('nf');
    }
    res.writeHead(200, {'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

// ---------------------------------------------------------------- driver
const PROBE = () => {
  const G = window.__p2;
  const modal = document.getElementById('modal');
  const mtxt = modal && !modal.hidden ? (modal.innerText || '') : '';
  return {
    has: !!G,
    state: G ? G.state : null,
    n: G && G.lv ? G.lv.n : null,
    modalHidden: modal ? modal.hidden : null,
    modalText: mtxt.slice(0, 160),
    winPanel: !!(modal && !modal.hidden && document.querySelector('.winwrap')),
    bootBlocking: (() => { const b = document.getElementById('bootLoad');
      return !!b && !b.hidden && !b.classList.contains('done'); })(),
    stuckOverlay: /update is stuck/i.test(mtxt),
    updatingOverlay: /updating parkle 2/i.test(mtxt),
    boots: (() => { try { return +(sessionStorage.getItem('smoke.boots') || 0); } catch (e) { return -1; } })(),
    frameErrs: (window.__frameErrs || []).slice(0, 3),
    timerErrs: (window.__timerErrs || []).slice(0, 3),
  };
};
async function probe(page) {
  try { return await page.evaluate(PROBE); } catch (e) { return {evalError: String(e.message || e).slice(0, 160)}; }
}
// Advance virtual time; yields to the real event loop between chunks so
// fetches (the update check) can resolve. Tolerates mid-navigation errors.
async function advance(page, virtualMs, stepMs = 50) {
  let left = virtualMs;
  while (left > 0) {
    const chunk = Math.min(left, 500);
    try { await page.evaluate(([ms, st]) => window.__runFrames(Math.ceil(ms / st), st), [chunk, stepMs]); }
    catch (e) { return; } // navigation in flight; caller re-probes
    left -= chunk;
    await sleep(15);
  }
}
async function until(page, pred, label, realMs = 60000) {
  const t0 = Date.now();
  let s = await probe(page);
  while (!pred(s)) {
    if (Date.now() - t0 > realMs) {
      throw new Error(`TIMEOUT waiting for ${label} after ${realMs}ms; last state: ${JSON.stringify(s)}`);
    }
    await advance(page, 500);
    s = await probe(page);
  }
  return s;
}
// The greedy bot from tests/browser.js: plays the open level inside one
// evaluate, stepping frames manually, until the level is won or lost.
const BOTWIN = () => {
  const G = window.__p2;
  let guard = 0;
  while (G.state === 'play' && guard++ < 4000) {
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
  return {state: G.state, guard, n: G.lv ? G.lv.n : null};
};
async function botWin(page, level) {
  const r = await page.evaluate(BOTWIN);
  if (r.state !== 'won') throw new Error(`bot did not win level ${level}: ${JSON.stringify(r)}`);
  return r;
}
async function clickOverlayButton(page, re) {
  return page.evaluate(rx => {
    const b = [...document.querySelectorAll('#modal button')]
      .find(x => new RegExp(rx, 'i').test(x.textContent || ''));
    if (b) { b.click(); return true; }
    return false;
  }, re.source).catch(() => false);
}
async function readSave(page) {
  return page.evaluate(() => {
    const raw = localStorage.getItem('parkle2');
    let s = null, parseErr = null;
    try { s = JSON.parse(raw); } catch (e) { parseErr = String(e.message || e); }
    return {parseErr, level: s ? s.level : null, max: s ? s.max : null,
      wonKeys: s ? Object.keys(s.won || {}).sort() : null, v: s ? s.v : null};
  });
}
// After a win, the player must end up with a usable win panel: rendered
// directly, or recovered by dismissing the update overlay with
// "Keep playing". Anything else is the Dec 25 dead end.
async function acquireWinPanel(page, level) {
  await advance(page, 2000); // win timer (800ms) + any update-check fetch settle
  let s = await probe(page);
  if (s.winPanel) return s;
  if (s.stuckOverlay) {
    const clicked = await clickOverlayButton(page, /keep playing/i);
    if (!clicked) throw new Error(`level ${level}: update overlay has no Keep playing button: ${JSON.stringify(s)}`);
    await advance(page, 600);
    s = await probe(page);
    if (s.winPanel) return s;
    throw new Error(`level ${level}: STUCK after Keep playing — no win panel, state=${s.state} (the Dec 25 freeze)`);
  }
  throw new Error(`level ${level}: no win panel and no update overlay after win: ${JSON.stringify(s)}`);
}
// A level that introduces a mechanic opens with a small "Got it" splash
// (state 'paused'); a player taps through it, and so does the smoke. Since
// Dec 27 every level entry also opens with the pre-level goals splash,
// dismissed by its Play button; a player taps it, so the smoke does too.
async function confirmIntroIfShown(page) {
  const s = await probe(page);
  if (s.modalHidden === false && !s.winPanel && !s.stuckOverlay && !s.updatingOverlay) {
    const clicked = await clickOverlayButton(page, /got it/i);
    if (clicked) { console.log('note: confirmed a new-mechanic intro splash'); await advance(page, 300); return true; }
    const goal = await page.evaluate(() => {
      const b = document.querySelector('#mcard button[data-a="play"]');
      if (b) { b.click(); return true; }
      return false;
    }).catch(() => false);
    if (goal) { console.log('note: confirmed the pre-level goals splash'); await advance(page, 300); return true; }
  }
  return false;
}
// Wait for a level to reach state 'play', tapping through any entry
// splashes (mechanic intro first, then the goals splash) on the way.
async function untilPlaying(page, n, label) {
  const t0 = Date.now();
  for (;;) {
    const s = await probe(page);
    if (s.state === 'play' && s.n === n) return s;
    if (Date.now() - t0 > 60000) {
      throw new Error(`TIMEOUT waiting for ${label} after 60000ms; last state: ${JSON.stringify(s)}`);
    }
    if (!(await confirmIntroIfShown(page))) await advance(page, 300);
  }
}
async function dismissStrayTitleModal(page) {
  const s = await probe(page);
  if (s.state === 'title' && s.modalHidden === false && !s.stuckOverlay && !s.updatingOverlay) {
    const clicked = await clickOverlayButton(page, /later|not now|dismiss|close/i);
    if (clicked) { console.log(`note: dismissed a title modal ("${s.modalText.replace(/\n/g, ' ').slice(0, 60)}...")`); await advance(page, 300); }
  }
}
async function checkClean(page, label, pageErrors) {
  const s = await probe(page);
  ok(!s.frameErrs || !s.frameErrs.length, `${label}: no frame-callback errors ${JSON.stringify(s.frameErrs || [])}`);
  ok(!s.timerErrs || !s.timerErrs.length, `${label}: no timer-callback errors ${JSON.stringify(s.timerErrs || [])}`);
  ok(pageErrors.length === 0, `${label}: no page errors ${JSON.stringify(pageErrors.slice(0, 3))}`);
}

async function newGamePage(browser, port, {save, guard}) {
  const ctx = await browser.newContext({
    viewport: VIEWPORT, ignoreHTTPSErrors: true, serviceWorkers: 'block',
    reducedMotion: 'reduce', isMobile: true, hasTouch: true, locale: 'en-US',
  });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e.message || e).slice(0, 200)));
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(`https://127.0.0.1:${port}/`)) return route.continue();
    return route.abort();
  });
  await page.addInitScript(initScript, {save, guard});
  await page.goto(`https://127.0.0.1:${port}/`, {waitUntil: 'domcontentloaded', timeout: 60000});
  await until(page, s => s.has && s.state === 'title', 'boot to title');
  // The boot loader fades on (virtual) timers; it must stop intercepting
  // taps before any real click is attempted.
  await until(page, s => !s.bootBlocking, 'boot loader dismissed', 30000);
  await page.addStyleTag({content: '*{animation:none!important;transition:none!important;caret-color:transparent!important}'})
    .catch(() => {});
  await page.evaluate(() => { document.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} }); })
    .catch(() => {});
  return {ctx, page, pageErrors};
}

// -------------------------------------------------------------- scenarios
async function scenarioA(browser, port) {
  section('A: boot, win -> Next twice, win -> Home -> Play, save spot check');
  mode.mismatch = false;
  const {ctx, page, pageErrors} = await newGamePage(browser, port, {save: saveFresh1(), guard: null});
  try {
    let s = await probe(page);
    ok(s.state === 'title' && s.modalHidden, `A: boots to a free title screen (state=${s.state})`);
    const before = await readSave(page);
    ok(!before.parseErr && before.level === 1 && (before.wonKeys || []).length === 0,
      `A: fresh save parses, level 1, no wins yet (${JSON.stringify(before)})`);
    await dismissStrayTitleModal(page);
    await page.locator('#btnPlay').click({timeout: 15000});
    await untilPlaying(page, 1, 'level 1 playing');
    ok(true, 'A: Play starts level 1');

    await botWin(page, 1);
    s = await acquireWinPanel(page, 1);
    ok(s.winPanel, 'A: win panel renders after level 1');
    const after1 = await readSave(page);
    ok(!after1.parseErr && after1.level === 2 && JSON.stringify(after1.wonKeys) === '["1"]',
      `A: save after win 1 is valid, level advanced exactly +1, exactly win {1} recorded (${JSON.stringify(after1)})`);
    await page.locator('.winwrap button[data-a="next"]').click({timeout: 15000});
    await untilPlaying(page, 2, 'level 2 playing after Next');
    ok(true, 'A: Next -> level 2 playing');

    await botWin(page, 2);
    s = await acquireWinPanel(page, 2);
    ok(s.winPanel, 'A: win panel renders after level 2');
    const after2 = await readSave(page);
    ok(!after2.parseErr && after2.level === 3 && JSON.stringify(after2.wonKeys) === '["1","2"]',
      `A: save after win 2 is valid, level 3, wins {1,2} (${JSON.stringify(after2)})`);
    await page.locator('.winwrap button[data-a="next"]').click({timeout: 15000});
    await untilPlaying(page, 3, 'level 3 playing after Next');
    ok(true, 'A: Next -> level 3 playing (second win -> Next in a row)');

    await botWin(page, 3);
    s = await acquireWinPanel(page, 3);
    ok(s.winPanel, 'A: win panel renders after level 3');
    await page.locator('.winwrap button[data-a="winhome"]').click({timeout: 15000});
    await until(page, x => x.state === 'title', 'title after win-panel Home');
    ok(true, 'A: win panel Home returns to title');
    await dismissStrayTitleModal(page);
    await page.locator('#btnPlay').click({timeout: 15000});
    for (let i = 0; i < 12; i++) {
      const s = await probe(page);
      if (s.state === 'play' && s.n === 4) break;
      if (!(await confirmIntroIfShown(page))) await advance(page, 300);
    }
    await untilPlaying(page, 4, 'level 4 playing after Home -> Play');
    ok(true, 'A: Home -> Play resumes at the new frontier (level 4)');
    await checkClean(page, 'A', pageErrors);
  } finally { await ctx.close(); }
}

async function scenarioC2(browser, port) {
  section('C2: mismatch trap at the win (guard pre-blocked, update turns hostile mid-level)');
  mode.mismatch = false;
  const guard = {build: FOREIGN, at: Date.now(), n: 1};
  const {ctx, page, pageErrors} = await newGamePage(browser, port, {save: saveFresh1(), guard});
  try {
    await page.locator('#btnPlay').click({timeout: 15000});
    await untilPlaying(page, 1, 'level 1 playing (matched boot)');
    mode.mismatch = true; // version.json now disagrees with the running build
    await advance(page, 70000, 250); // the 60s update tick fires and queues the new build
    await botWin(page, 1);
    const s = await acquireWinPanel(page, 1);
    ok(s.winPanel, 'C2: win panel reached despite the pending update (directly or via Keep playing)');
    await page.locator('.winwrap button[data-a="next"]').click({timeout: 15000});
    await untilPlaying(page, 2, 'level 2 playing after Next');
    ok(true, 'C2: Next works after the trap');
    await checkClean(page, 'C2', pageErrors);
  } finally { mode.mismatch = false; await ctx.close(); }
}

async function scenarioC1(browser, port) {
  section('C1: mismatch trap from boot (Updating -> auto-restart -> Update is stuck -> Keep playing)');
  mode.mismatch = true;
  const {ctx, page, pageErrors} = await newGamePage(browser, port, {save: saveFresh1(), guard: null});
  try {
    // The boot check finds the foreign build and offers the forced restart.
    await until(page, s => s.updatingOverlay || s.stuckOverlay, 'update overlay at boot', 60000);
    ok(true, 'C1: update overlay appears at boot on a mismatched build');
    // The 3s auto-restart fires (virtual) and the page reloads onto the same
    // old build; the restart guard then flips the decision to blocked.
    await until(page, s => s.boots >= 2 && s.stuckOverlay, 'auto-restart then Update is stuck', 90000);
    ok(true, 'C1: auto-restart happened and the stuck-update overlay followed');
    const clicked = await clickOverlayButton(page, /keep playing/i);
    ok(clicked, 'C1: Keep playing exists on the stuck overlay');
    await advance(page, 600);
    let s = await probe(page);
    ok(s.state === 'title' && s.modalHidden, `C1: title is free after Keep playing (state=${s.state})`);
    await page.locator('#btnPlay').click({timeout: 15000});
    await untilPlaying(page, 1, 'level 1 playing after the gauntlet');
    await botWin(page, 1);
    s = await acquireWinPanel(page, 1);
    ok(s.winPanel, 'C1: win panel renders at the win even after the gauntlet');
    await page.locator('.winwrap button[data-a="next"]').click({timeout: 15000});
    await untilPlaying(page, 2, 'level 2 playing after Next');
    ok(true, 'C1: Next works — no post-level freeze');
    await checkClean(page, 'C1', pageErrors);
  } finally { mode.mismatch = false; await ctx.close(); }
}

// ------------------------------------------------------------------ main
(async () => {
  const t0 = Date.now();
  console.log(`hotfix smoke: buildDir=${buildDir}`);
  const server = await startServer();
  const port = server.address().port;
  const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
  const results = [];
  for (const [name, fn] of [['A', scenarioA], ['C2', scenarioC2], ['C1', scenarioC1]]) {
    const before = failures, st = Date.now();
    try { await fn(browser, port); }
    catch (e) {
      failures++;
      console.log(`FAIL scenario ${name} aborted: ${String(e.message || e).slice(0, 400)}`);
    }
    results.push(`${name}:${failures === before ? 'PASS' : 'FAIL'}(${((Date.now() - st) / 1000).toFixed(0)}s)`);
  }
  await browser.close();
  server.close();
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`\nhotfix smoke: ${results.join(' ')} — ${failures} failure(s), ${secs}s wall clock`);
  if (failures) {
    console.log('HOTFIX SMOKE FAILED');
    process.exit(1);
  }
  console.log('HOTFIX SMOKE PASSED');
  process.exit(0);
})().catch(e => { console.error('HOTFIX SMOKE ERROR: ' + (e.stack || e)); process.exit(1); });
