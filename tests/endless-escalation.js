'use strict';
// Endless waves: generator + solver verification. The generator is a
// set-and-forget FORMULA (recipe table + column placement + solver
// slack verification); the seed randomizes each run's waves.
// Bars (J, Dec 23 2026): from wave 3 up a wave is ZERO SLACK — exactly
// one winning first move, every other first move deadlocks (verified
// by full first-move enumeration in the solver); waves 1-2 are the
// on-ramp (random-tap clear under 15%); random-tap clear under 5%
// from wave 3 up (200 trials); average blocking depth grows with N.
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

function loadGame(seedSave) {
  const noop = () => {};
  const ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? () => ({width: 100}) : (k in t ? t[k] : noop),
    set: (t, k, v) => { t[k] = v; return true; }});
  const els = {};
  const el = id => ({id, style: {}, dataset: {}, hidden: true, textContent: '', innerHTML: '', width: 0, height: 0,
    classList: {add: noop, remove: noop, toggle: noop, contains: () => false},
    setAttribute: noop, removeAttribute: noop, addEventListener: noop, appendChild: noop,
    querySelector: () => ({focus: noop, hidden: true, classList: {add: noop, toggle: noop}, setAttribute: noop, removeAttribute: noop}),
    querySelectorAll: () => [], getContext: () => ctxP, toDataURL: () => 'data:'});
  global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'),
    addEventListener: noop, hidden: false, body: {appendChild: noop, style: {}},
    documentElement: {style: {setProperty: noop}}, querySelectorAll: () => [], querySelector: () => null};
  global.window = global; global.matchMedia = () => ({matches: false});
  const store = {parkle2: JSON.stringify(seedSave)};
  global.localStorage = {getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k]};
  global.innerWidth = 390; global.innerHeight = 844; global.devicePixelRatio = 1;
  global.addEventListener = noop; global.requestAnimationFrame = noop; global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop; global.setInterval = () => 0; global.clearInterval = noop;
  delete global.__p2;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return {G: window.__p2, els, store};
}
const blankSave = {level: 1, max: 1, coins: 0, won: {}, ch: {}, endless: {best: {score: 0, cars: 0, lv: 0}, runs: 0}};
const lcg = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

// ---- Recipe table -------------------------------------------------
{
  const {G} = loadGame(blankSave);
  const W = G.END._wave;
  ok([1, 2, 3, 5, 10, 15].map(n => W.cars(n)).join(',') === '8,10,12,16,24,24',
    'cars per wave = 8 + 2(N-1) capped at 24: ' + [1, 2, 3, 5, 10, 15].map(n => W.cars(n)).join(','));
  ok(W.bonus(1) === 25 && W.bonus(10) === 250, 'wave-clear bonus = 25 x wave number (25 / 250)');
  ok(JSON.stringify(W.palette) === JSON.stringify(['#ff5a4e', '#ff9f2e', '#ffd23c', '#3ddc5f', '#2ec4b6',
    '#38b6ff', '#7a7aff', '#c86bff', '#ff6bc8', '#8dff57']), 'wave colour palette: 10 fixed colours');
  ok(W.color(1) === '#ff5a4e' && W.color(2) === '#ff9f2e' && W.color(10) === '#8dff57',
    'wave colour cycles by wave number');
  ok(W.color(11) === '#cc483e', 'wave 11 = wave 1 family, deeper shade (x0.8 per cycle): ' + W.color(11));
  ok(W.color(21) !== W.color(11) && W.color(21) !== W.color(1), 'cycle 3 shade differs from cycles 1 and 2');
  // Sky theme (variant E): the park tint target IS the palette colour
  // for the wave, cycle-darkening included; no other carrier remains.
  ok([1, 2, 5, 10, 11, 21].every(n => W.sky(n) === W.color(n)),
    'sky tint target per wave = palette colour (waves 1,2,5,10,11,21)');
  ok(W.sky(1) === '#ff5a4e' && W.sky(2) === '#ff9f2e' && W.sky(11) === '#cc483e',
    'sky tint targets: wave 1 red, wave 2 orange, wave 11 deepened red');
}

// ---- Per-wave generation, slack enumeration, random play ---------
const depthByWave = {};
for (const seed of [222, 3333]) {
  const {G} = loadGame(blankSave);
  G.startEndless(seed);
  const W = G.END._wave;
  for (const n of [1, 2, 3, 5, 10, 15]) {
    const def = W.gen(n);
    ok(!!def, 'seed ' + seed + ' wave ' + n + ': generated');
    if (!def) continue;
    ok(!def.relaxed, 'seed ' + seed + ' wave ' + n + ': shipped at full strictness (not relaxed)');
    ok(def.cars.length === W.cars(n), 'seed ' + seed + ' wave ' + n + ': ' + def.cars.length + ' cars');
    ok(def.cars.every(c => n >= 4 || c.len < 6) && def.cars.every(c => n >= 7 || c.len < 7),
      'seed ' + seed + ' wave ' + n + ': no coaches before wave 4, no double buses before wave 7');
    if (n >= 4) ok(def.cars.some(c => c.len === 6), 'seed ' + seed + ' wave ' + n + ': at least one coach');
    if (n >= 7) ok(def.cars.some(c => c.len === 7), 'seed ' + seed + ' wave ' + n + ': at least one double bus');
    const sol = W.solve(def.cars, def.queue);
    ok(sol.win && !sol.capped, 'seed ' + seed + ' wave ' + n + ': solver finds a perfect line (search uncapped)');
    const line = W.line(def.cars, def.queue);
    ok(Array.isArray(line) && line.length === def.cars.length, 'seed ' + seed + ' wave ' + n + ': perfect line covers all cars');
    if (n >= 3) {
      ok(sol.survivors.length === 1,
        'seed ' + seed + ' wave ' + n + ': ZERO SLACK — ' + sol.firstMoves.length + ' first moves enumerated, '
        + sol.survivors.length + ' survives, ' + (sol.firstMoves.length - sol.survivors.length) + ' deadlock');
    } else {
      ok(sol.survivors.length <= 2,
        'seed ' + seed + ' wave ' + n + ': on-ramp slack at most 2 winning first moves (' + sol.survivors.length + ')');
    }
    const rc = W.random(def.cars, def.queue, 200, lcg(1000 + n));
    ok(rc <= (n >= 3 ? 0.05 : 0.15),
      'seed ' + seed + ' wave ' + n + ': random-tap clear ' + (rc * 100).toFixed(1) + '% over 200 trials (bar '
      + (n >= 3 ? '5%' : '15%') + ')');
    (depthByWave[n] = depthByWave[n] || []).push(def.depth);
    console.log('     wave ' + n + ' seed ' + seed + ': depth ' + def.depth.toFixed(2)
      + ', first moves ' + sol.firstMoves.length + ', survivors ' + sol.survivors.length
      + ', random200 ' + (rc * 100).toFixed(1) + '%');
  }
}

// ---- Blocking depth grows with the wave number --------------------
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
const d1 = avg(depthByWave[1]), d5 = avg(depthByWave[5]), d10 = avg(depthByWave[10]), d15 = avg(depthByWave[15]);
console.log('     avg blocking depth: wave1 ' + d1.toFixed(2) + ', wave5 ' + d5.toFixed(2)
  + ', wave10 ' + d10.toFixed(2) + ', wave15 ' + d15.toFixed(2));
ok(d1 <= 1.45, 'wave 1 is the gentle on-ramp (avg depth ' + d1.toFixed(2) + ', most cars free or 1-deep)');
ok(d5 > d1 + 0.3, 'wave 5 chains clearly deeper than wave 1 (' + d5.toFixed(2) + ' vs ' + d1.toFixed(2) + ')');
ok(d10 > d1 + 0.4 && d10 >= 1.75, 'wave 10 chains in 3-4 deep territory (avg ' + d10.toFixed(2) + ')');
ok(d15 >= d10 - 0.01, 'wave 15 depth holds at the top (' + d15.toFixed(2) + ')');

// ---- Seed behaviour ------------------------------------------------
{
  const a = loadGame(blankSave); a.G.startEndless(4242);
  const b = loadGame(blankSave); b.G.startEndless(4242);
  const sig = G => JSON.stringify(G.END.waveDef.cars.map(c => [c.x, c.y, c.dir, c.len, c.color, c.cap]))
    + '|' + JSON.stringify(G.END.waveDef.order);
  ok(sig(a.G) === sig(b.G), 'same seed -> identical wave 1 (tests are reproducible)');
  const c = loadGame(blankSave); c.G.startEndless(777);
  ok(sig(c.G) !== sig(a.G), 'different seed -> different wave 1 (live runs randomize per run)');
}

console.log(fails ? fails + ' failed' : 'endless-escalation all passed');
process.exit(fails ? 1 : 0);
