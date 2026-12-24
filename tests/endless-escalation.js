'use strict';
// Endless escalation (Dec 23 plan + HARDER retune): clear tiers
// 1/2/3 with TEMPORARY gap cuts (60s), tier advance gated to one step
// per 90s, run-time ramp x0.96 per 10s, anti-stall at <=8 cars (25s)
// or no clear for 60s, no-floor late guarantee, one spawn authority,
// wave cars never invisibly blocking (late occ write), old-rules best.
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const end = read('src/p_endless.js'), mech = read('src/p_mech.js');

ok(/END\.runT\+=dt/.test(end) && !/Date\.now\(\)[^;]{0,40}tierF/.test(end), 'run clock advances only on play ticks (pause freezes creep)');
ok(/parkle2\.endv2/.test(end) && /Old rules/.test(mech), 'old-rules best: side key + Ranks label wired');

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
const seed = {level: 42, max: 42, coins: 777, won: {41: 1}, ch: {lift: 2, pull: 3}, lbName: 'J', seenVer: '5.56',
  obj: {stamps: {41: 1}, sets: {}}, req: {parts: {}, done: {}, seen: {}, cur: null, seq: 0},
  mast: {best: {41: {taps: 9, blocked: 1}}, star: {}, sets: {}}, rel: {lv: {}, scenic: {}, bay: {}},
  ana: {lv: {42: {starts: 1}}}, anaQ: [], endless: {best: {score: 100, cars: 5, lv: 1}, runs: 2, lastAt: 1}};
const {G, store} = loadGame(seed);
const E = G.END;
const clearLot = keep => { const lot = G.buses.filter(b => b.st === 'lot');
  lot.slice(keep || 0).forEach(b => { G.cellsOf(b).forEach(([x, y]) => G.occ[y * G.lv.cols + x] = -1); b.st = 'gone'; b.load = 0; }); };

// --- gap math: run-time ramp, temporary tier cuts, late creep, floors ---
G.startEndless(111);
E.lv = 1; E.gone = 0; E.tierF = 1; E.runT = 0; E.stall = false;
ok(Math.abs(G.endGap() - 9) < 1e-9, 'gap at start = 9s base');
E.runT = 10; ok(Math.abs(G.endGap() - 9 * 0.96) < 1e-9, 'ramp: 10s run time = x0.96 (4%)');
E.runT = 20; ok(Math.abs(G.endGap() - 9 * 0.96 * 0.96) < 1e-9, 'ramp stacks per 10s of run time');
E.gone = 500; ok(Math.abs(G.endGap() - 9 * 0.96 * 0.96) < 1e-9, 'ramp ignores departure count');
E.tierF = 0.5; ok(Math.abs(G.endGap() - 9 * 0.96 * 0.96 * 0.5) < 1e-9, 'tier cut stacks with ramp');
E.runT = 510; ok(Math.abs(G.endGap() - 9 * Math.pow(0.96, 51) * 0.5 * Math.pow(0.93, 7)) < 1e-9, 'late creep: x0.93 per 30s past 5:00');
E.lv = 5; E.tierF = 1; E.runT = 0; ok(Math.abs(G.endGap() - 2.2) < 1e-9, 'base gap plateau = 2.2s at Lv5');
E.lv = 30; E.tierF = 0.01; E.runT = 0; E.stall = false;
ok(G.endGap() === 0.75, 'normal play floor = 0.75s');
E.stall = true; ok(G.endGap() === 0.12, 'stall removes the floor (hard min 0.12s)');
E.stall = false; E.runT = 900; ok(G.endGap() === 0.12, 'past 5:00 the floor is gone for everyone');

// --- tier specs: bigger vehicles, grouped colors ---
G.startEndless(222);
let t2 = true, t3 = true;
for (let i = 0; i < 40; i++) { const s = G.endSpecTier(2); if (![24, 36, 60].includes(s.cap)) t2 = false; }
for (let i = 0; i < 40; i++) { const s = G.endSpecTier(3); if (![36, 60].includes(s.cap)) t3 = false; }
ok(t2 && t3, 'tier specs: T2 caps 24/36/60, T3 caps 36/60 (+50% riders, fuller bus)');

// --- tier cuts (temporary) + walker pace + bonuses via endFireWave ---
G.startEndless(333);
G.endFireWave(2, true, true);
ok(E.tierF === 0.5 && E.tierCutT === 60 && E.walkMul === 1.25 && E.score === 50 && E.tier === 3, 'tier 2 wave: gap x0.5 for 60s, walkers x1.25, +50pts, advances');
G.endFireWave(3, true, true);
ok(Math.abs(E.tierF - 0.375) < 1e-9 && E.tierCutT === 60 && E.walkMul === 1.5 && E.score === 150 && E.tier === 3, 'tier 3 wave: gaps at 37.5% for 60s, walkers x1.5, +100pts, tier stays 3');
// temporary: the cut expires on run time, gaps revert to ramp-only
G.startEndless(334);
G.endFireWave(2, true, true);
E.tierCutT = 0.05; G.endlessTick(0.1);
ok(E.tierF === 1 && E.tierCutT === 0, 'tier cut expires after 60s of run time (temporary, not permanent)');
// gated: a wave fired without advance applies no cut and does not step up
G.startEndless(335);
G.endFireWave(1, true, false);
ok(E.tierF === 1 && E.tier === 1 && E.score === 25, 'gated wave: bonus paid, no cut, tier does not advance');

// --- a real clear fires the tier 1 wave, bonus paid, spawns land late ---
G.startEndless(444);
E.gone = 5; E.timer = 999; G.endlessTick(0.05); // arm the clear detector
clearLot(0);
const scoreBefore = E.score;
G.endlessTick(0.05);
ok(E.wave && E.wave.tier === 1 && E.wave.left === 8, 'clear fires tier 1 wave of 8');
ok(E.score === scoreBefore + 25, 'tier 1 clear bonus = +25 points (no coins touched)');
ok(E.tier === 2 && E.firstClearAt > 0 && E.tierAt[1] > 0, 'tier advances to 2, clear timed');
ok(G.save.coins === 777, 'coins untouched by Endless bonus');
let viol = 0, landed = 0;
for (let t = 0; t < 40 && (E.wave || G.buses.some(b => b.endLate)); t += 0.1) {
  G.endlessTick(0.1);
  for (const b of G.buses) if (b.endLate) for (const [x, y] of G.cellsOf(b)) if (G.occ[y * G.lv.cols + x] === b.id) viol++;
  for (const c of G.buses) { if (c.st !== 'lot' || c.dropWait || G.canTap(c)) continue;
    const pc = G.pathCheck(c); if (pc && pc.blocker >= 0 && G.buses[pc.blocker] && G.buses[pc.blocker].endLate) viol += 100; }
  if (E.refill !== 0) viol += 10000; // refill must stay suppressed during the wave
}
landed = G.buses.filter(b => b.st === 'lot').length;
ok(viol === 0, 'wave cars: zero invisible blockers, zero refill stacking');
ok(landed === 8 && !E.wave, 'tier 1 convoy fully landed (8 cars), wave closed');
ok(G.buses.filter(b => b.st === 'lot').every(b => G.cellsOf(b).every(([x, y]) => G.occ[y * G.lv.cols + x] === b.id)), 'landed wave cars own their occ cells');

// --- tier gate: a clear within 90s of the last advance does not step up ---
G.startEndless(446);
E.gone = 5; E.timer = 999; E.runT = 30; E.lastTierAt = 0; // advanced 30s ago
G.endlessTick(0.05); // arm the clear detector
clearLot(0);
const gScore = E.score;
G.endlessTick(0.05);
ok(E.wave && E.wave.tier === 1 && E.tier === 1, 'gated clear: wave lands but tier does not advance inside 90s');
ok(E.score === gScore + 25 && E.tierF === 1, 'gated clear: bonus paid, no new cut applied');

// --- anti-stall: 25s at <=8 cars forces the pending wave, no bonus ---
G.startEndless(555);
E.gone = 3; E.timer = 999; clearLot(6);
ok(G.buses.filter(b => b.st === 'lot').length === 6, 'stall setup: exactly 6 lot cars');
E.stallT = 24.9; const sc0 = E.score;
G.endlessTick(0.2);
ok(E.wave && E.wave.tier === 1 && E.score === sc0, 'stall at 25s forces tier wave, no bonus points');
ok(E.stall === false && E.stallT === 0, 'stall state resets when the wave fires');

// --- anti-stall: no clear for 60s forces a soft wave at ANY lot level ---
G.startEndless(556);
E.timer = 999;
ok(G.buses.filter(b => b.st === 'lot').length > 8, 'no-clear setup: lot above the stall threshold');
E.sinceClear = 59.9; const sc1 = E.score;
G.endlessTick(0.2);
ok(E.wave && E.wave.soft === true && E.score === sc1 && E.tier === 1, 'no clear for 60s: soft wave fires, no bonus, no advance');

// --- old-rules best: side key only, save gains no fields ---
ok(!('parkle2.endv2' in store), 'no side best before any new-rules run ends');
G.startEndless(666); E.score = 50; G.endOver('Gridlocked');
const nb = JSON.parse(store['parkle2.endv2'] || 'null');
ok(nb && nb.score === 50 && nb.cars === 0 && nb.lv === 1, 'new-rules best recorded in side key at game over');
ok(G.save.endless.best.score === 100, 'old-rules save best (100) kept whole, not mixed');
ok(JSON.stringify(Object.keys(G.save.endless).sort()) === '["best","lastAt","runs"]', 'save.endless fields unchanged: best/lastAt/runs only');
ok(G.endNewBest() && G.endNewBest().score === 50, 'endNewBest reads the side best for Ranks');

console.log(fails ? fails + ' failed' : 'endless-escalation all passed');
process.exit(fails ? 1 : 0);
