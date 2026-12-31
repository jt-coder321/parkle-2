// Force update for stale web clients (J, Dec 30 2026): a stale copy checks
// version.json at load, on return after >=3 min away, and on a 30-min backstop;
// when a newer build is proven it reloads SILENTLY (no overlay, no keep-playing),
// clearing caches + unregistering the service worker, deferring mid-level to the
// next home return, with session loop guards (10 min per build, max 3/session).
// The save is never written by the reload itself (persist only re-stamps the
// game's own updatedAt; with time frozen the bytes must be identical).
const fs = require('fs');
const mech = fs.readFileSync('src/p_mech.js', 'utf8');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

// --- source-level shape ---
const fuBody = mech.slice(mech.indexOf('function forceUpdate'), mech.indexOf('function checkUpdate'));
ok(!/recoverOverlay/.test(fuBody) && !/Keep playing/.test(fuBody), 'force update: no overlay, no keep-playing choice');
ok(/parkle2\.updTry/.test(fuBody) && /clearStaleCache\(\)/.test(fuBody), 'force update: session guard in sessionStorage, caches cleared');
ok(/UPD_AWAY_MIN=3\*60\*1000/.test(mech), 'return check: only after >=3 min away');
ok(/setInterval\(\(\)=>checkUpdate\('tick'\),30\*60\*1000\)/.test(mech), 'backstop: 30-minute tick while open');

// --- behavioral harness: eval the real update block from src in a sandbox ---
const rStart = mech.indexOf('const BUILD=');
const onl = mech.indexOf("addEventListener('online'");
const region = mech.slice(rStart, mech.indexOf('\n', onl) + 1).replace('@BUILDCODE@', 'aaa111');

function boot(opts) {
  const nowRef = opts.nowRef, server = opts.server;
  const ssStore = opts.ssStore || {};
  const lsStore = {};
  const sessionStorage = { getItem: k => (k in ssStore ? ssStore[k] : null), setItem: (k, v) => { ssStore[k] = String(v); }, removeItem: k => { delete ssStore[k]; } };
  const localStorage = { getItem: k => (k in lsStore ? lsStore[k] : null), setItem: (k, v) => { lsStore[k] = String(v); }, removeItem: k => { delete lsStore[k]; } };
  const save = { max: 5, level: 5, coins: 100, rec: { crashes: 0, staleReloads: 0, recoveries: 0, saveRecovered: 0 } };
  const seed = JSON.stringify(Object.assign({}, save, { updatedAt: nowRef.v }));
  lsStore['parkle2'] = seed;
  const persist = () => { save.updatedAt = nowRef.v; localStorage.setItem('parkle2', JSON.stringify(save)); };
  const replaces = [], cacheDeleted = [], fetchCalls = [], timeouts = [], intervals = [], docH = {}, winH = {};
  let unreg = 0;
  const document = { hidden: false, addEventListener: (t, f) => { docH[t] = f; } };
  const location = { protocol: 'https:', pathname: '/parkle-2/', replace: u => { replaces.push(u); }, reload: () => { replaces.push('RELOAD'); } };
  const navigator = { onLine: true, serviceWorker: { getRegistrations: () => Promise.resolve([{ unregister: () => { unreg++; return Promise.resolve(true); } }]) } };
  const caches = { keys: () => Promise.resolve(['parkle2-v5']), delete: k => { cacheDeleted.push(k); return Promise.resolve(true); } };
  const fetch = (url, o) => { fetchCalls.push({ url, opts: o || {} }); return Promise.resolve({ ok: true, json: () => Promise.resolve({ build: server.build }) }); };
  const fn = new Function('window', 'document', 'navigator', 'location', 'fetch', 'sessionStorage', 'localStorage', 'caches',
    'setTimeout', 'setInterval', 'addEventListener', 'persist', 'save', 'refreshPlayLabel', 'Date',
    'let state=' + JSON.stringify(opts.state || 'title') + ';\n' + region +
    '\nreturn {checkUpdate,forceUpdate,staleDecision,get state(){return state},set state(v){state=v},get newBuild(){return newBuild}};');
  const api = fn({ caches }, document, navigator, location, fetch, sessionStorage, localStorage, caches,
    (f, ms) => { timeouts.push({ f, ms }); return timeouts.length; },
    (f, ms) => { intervals.push({ f, ms }); return 1; },
    (t, f) => { winH[t] = f; },
    persist, save, () => {}, { now: () => nowRef.v });
  return { api, replaces, cacheDeleted, fetchCalls, timeouts, intervals, docH, winH, document, localStorage, sessionStorage, ssStore, seed, get unreg() { return unreg; } };
}
const flush = async () => { for (let i = 0; i < 8; i++) await new Promise(r => setImmediate(r)); };

(async () => {
  // S1: stale build proven at load, on the home screen -> exactly one silent forced reload
  {
    const nowRef = { v: 1000000000 }, server = { build: 'zzz999' };
    const b = boot({ nowRef, server, state: 'title' });
    await flush();
    ok(b.replaces.length === 1 && b.replaces[0].includes('?v=zzz999-'), 'S1 stale at load: exactly one forced reload to the new build');
    ok(b.cacheDeleted.includes('parkle2-v5') && b.unreg === 1, 'S1: caches deleted and service worker unregistered');
    ok(b.fetchCalls.length >= 1 && b.fetchCalls[0].opts.cache === 'no-store' && /version\.json\?t=/.test(b.fetchCalls[0].url), 'S1: version fetch bypasses cache');
    const g = JSON.parse(b.ssStore['parkle2.updTry'] || 'null');
    ok(g && g.build === 'zzz999' && g.n === 1, 'S1: attempt recorded in sessionStorage only');
    ok(b.localStorage.getItem('parkle2') === b.seed, 'S1: save bytes identical before and after the forced reload');
  }
  // S2: current build -> never reloads
  {
    const nowRef = { v: 1000000000 }, server = { build: 'aaa111' };
    const b = boot({ nowRef, server, state: 'title' });
    await flush();
    ok(b.replaces.length === 0 && b.cacheDeleted.length === 0 && !('parkle2.updTry' in b.ssStore), 'S2 current build: no reload, no cache clear, no attempt recorded');
  }
  // S3: stale found mid-level -> queued, forced the moment the player is back home
  {
    const nowRef = { v: 1000000000 }, server = { build: 'zzz999' };
    const b = boot({ nowRef, server, state: 'play' });
    await flush();
    ok(b.replaces.length === 0 && b.api.newBuild === 'zzz999', 'S3 mid-level: stale build queued, screen never yanked during play');
    b.api.state = 'title'; b.api.checkUpdate('open');
    await flush();
    ok(b.replaces.length === 1, 'S3: forced reload fires on return to home');
  }
  // S4: loop guards across reloads (shared sessionStorage = same browser session)
  {
    const nowRef = { v: 1000000000 }, server = { build: 'zzz999' }, ssStore = {};
    const b1 = boot({ nowRef, server, state: 'title', ssStore }); await flush();
    ok(b1.replaces.length === 1, 'S4: first stale boot forces one reload');
    const b2 = boot({ nowRef, server, state: 'title', ssStore }); await flush();
    ok(b2.replaces.length === 0, 'S4: still stale <10 min after a forced reload: no second reload');
    nowRef.v += 11 * 60 * 1000; b2.api.checkUpdate('tick'); await flush();
    ok(b2.replaces.length === 1, 'S4: after 10 minutes a retry is allowed');
    nowRef.v += 11 * 60 * 1000;
    const b3 = boot({ nowRef, server, state: 'title', ssStore }); await flush();
    ok(b3.replaces.length === 1, 'S4: third forced reload of the session still allowed');
    nowRef.v += 11 * 60 * 1000;
    const b4 = boot({ nowRef, server, state: 'title', ssStore }); await flush();
    ok(b4.replaces.length === 0, 'S4: never more than 3 forced reloads in a session');
  }
  // S5: return check fires only after a real absence (>=3 min hidden)
  {
    const nowRef = { v: 1000000000 }, server = { build: 'aaa111' };
    const b = boot({ nowRef, server, state: 'title' });
    await flush();
    const fetchesAtBoot = b.fetchCalls.length;
    server.build = 'zzz999'; // a new build ships while the player is away
    b.document.hidden = true; b.docH['visibilitychange']();
    nowRef.v += 60 * 1000; b.document.hidden = false; b.docH['visibilitychange']();
    await flush();
    ok(b.fetchCalls.length === fetchesAtBoot && b.replaces.length === 0, 'S5: a 1-minute tab switch does not re-check or force');
    b.document.hidden = true; b.docH['visibilitychange']();
    nowRef.v += 5 * 60 * 1000; b.document.hidden = false; b.docH['visibilitychange']();
    await flush();
    ok(b.fetchCalls.length > fetchesAtBoot && b.replaces.length === 1, 'S5: return after 5 minutes away re-checks and force-updates');
  }
  // S6: backstop interval is 30 minutes
  {
    const nowRef = { v: 1000000000 }, server = { build: 'aaa111' };
    const b = boot({ nowRef, server, state: 'title' });
    ok(b.intervals.length === 1 && b.intervals[0].ms === 30 * 60 * 1000, 'S6: periodic backstop runs every 30 minutes');
  }
  console.log(fail ? fail + ' failed' : 'force-update all passed');
  process.exitCode = fail ? 1 : 0;
})().catch(e => { console.error('FAIL harness error: ' + (e && e.stack || e)); process.exitCode = 1; });
