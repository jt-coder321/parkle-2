'use strict';
// Streak rule (Jan 1, 2027, J's call): fail and reset, rescue saves it.
// A streak is put on the line (save.stkRisk) by a dead end on a frontier
// level, is saved by clearing that level, and is lost only by giving the
// level up (restart, home, a different level, or closing the game on it).
// Time away never ends a streak. Part A exercises the save layer straight
// from src/p_sound.js (the savecompat pattern); Part B drives the real
// game flow through tests/game.js.
const fs = require('fs'), path = require('path');
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

// ---------- Part A: save layer (load resolution, defaults, merge) ----------
function bootSound(store) {
  const ls = {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }};
  const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_sound.js'), 'utf8');
  const a = code.indexOf('let save='), b = code.indexOf('let anaRun=');
  const fn = new Function('localStorage', 'window', 'navigator',
    code.slice(a, b) + '\nreturn {save,mergeSave};');
  return fn(ls, {}, {});
}
const NOW = Date.now();
// A1: a save that closed on a lost frontier level resolves to 0 at load
let r = bootSound({parkle2: JSON.stringify({level: 50, max: 50, coins: 10, stkCur: 7, stkBest: 9, stkRisk: 50, stkAt: NOW})});
ok(r.save.stkCur === 0 && r.save.stkRisk === 0 && r.save.stkBest === 9 && r.save.max === 50 && r.save.coins === 10,
  'load with stkRisk set: streak resolves to 0, best and progress kept');
// A2: an old save with no stkRisk field loads with the field defaulted
r = bootSound({parkle2: JSON.stringify({level: 50, max: 50, coins: 10, stkCur: 7, stkBest: 9, stkAt: NOW})});
ok(r.save.stkRisk === 0 && r.save.stkCur === 7 && r.save.max === 50 && r.save.coins === 10,
  'old save without stkRisk: defaults to 0, streak and progress intact');
// A3: time away no longer ends a streak at load (11 minutes, then a day)
r = bootSound({parkle2: JSON.stringify({level: 50, max: 50, coins: 10, stkCur: 7, stkBest: 9, stkAt: NOW - 11 * 60000})});
ok(r.save.stkCur === 7 && r.save.stkBest === 9, 'streak left 11 minutes survives load');
r = bootSound({parkle2: JSON.stringify({level: 50, max: 50, coins: 10, stkCur: 7, stkBest: 9, stkAt: NOW - 24 * 3600000})});
ok(r.save.stkCur === 7 && r.save.stkBest === 9, 'streak left a full day survives load');
// A4: merge — stkRisk travels with stkCur (the stkAt winner supplies both)
const mg = bootSound({}).mergeSave;
const mA = {max: 50, level: 50, stkAt: 1000, stkCur: 3, stkRisk: 9};
const mB = {max: 50, level: 50, stkAt: 2000, stkCur: 8, stkRisk: 12};
let m = mg(mA, mB);
ok(m.stkCur === 8 && m.stkRisk === 12, 'merge: later stkAt supplies streak and risk');
m = mg(mB, mA);
ok(m.stkCur === 8 && m.stkRisk === 12, 'merge: winner is by stkAt, not argument order');
const mC = {max: 50, level: 50, stkAt: 3000, stkCur: 2, stkRisk: 7};
m = mg(mB, mC);
ok(m.stkCur === 2 && m.stkRisk === 7, 'merge: newest streak supplies its own risk');

// ---------- Part B: game flow ----------
const noop = () => {};
const ctxP = new Proxy({}, {
  get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
  set: (t, k, v) => { t[k] = v; return true; },
});
const els = {};
const el = id => ({id, style: {}, classList: {add: noop, remove: noop, toggle: noop, contains: () => false},
  setAttribute: noop, removeAttribute: noop, offsetWidth: 1, offsetTop: 0,
  addEventListener: noop, appendChild: noop,
  querySelector: () => null, querySelectorAll: () => [], hidden: true, textContent: '', innerHTML: '', dataset: {},
  getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0, focus: noop, click: noop});
global.document = {getElementById: id => els[id] || (els[id] = el(id)),
  createElement: () => el('c'), addEventListener: noop, hidden: false,
  body: {appendChild: noop, style: {}}, documentElement: {style: {setProperty: noop}}};
global.window = global;
global.matchMedia = () => ({matches: false});
const store = {};
global.localStorage = {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }};
global.sessionStorage = {getItem: () => null, setItem: noop, removeItem: noop};
global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2;
global.addEventListener = noop;
let T = 0; const timers = [], timerErrs = [];
global.setTimeout = (f, ms) => { timers.push([T + (+ms || 0), f]); return timers.length; };
global.clearTimeout = noop; global.setInterval = () => 0; global.clearInterval = noop;
global.requestAnimationFrame = () => 0;
global.performance = {now: () => T};
Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
global.PARKLE2_SB = {url: 'https://x.supabase.co', key: 'k'};
global.fetch = async () => ({ok: true, json: async () => ({})});
global.__noPresim = true;
eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8')
  .replace('window.PARKLE2_SB={', 'window.PARKLE2_SB_X={'));
const G = window.__p2, SB = G.sbTest();
const tick = ms => { const end = T + ms;
  for (;;) { timers.sort((x, y) => x[0] - y[0]); const nx = timers[0];
    if (!nx || nx[0] > end) break; T = Math.max(T, nx[0]); timers.shift();
    try { nx[1](); } catch (e) { timerErrs.push(e); } }
  T = end; };
const S = () => G.save;
const mcard = () => els['mcard'] ? els['mcard'].innerHTML : '';
const toastTxt = () => els['toast'] ? els['toast'].textContent : '';
function forceLock() {
  if (G.slots.some(sl => sl.k === 'lock' && !sl.open)) return;
  const sl = G.slots.find(x => x.k === 'open' && x.bus < 0);
  if (sl) { sl.k = 'lock'; sl.open = false; }
}
function frontierSetup(cur) {
  const s = S(); s.max = 12; s.level = 12; s.won = {}; s.stkCur = cur; s.stkRisk = 0; s.coins = 9999;
  G.startLevel(12);
}

// B1: frontier dead end puts the streak on the line, streak intact, panel warns
frontierSetup(5);
ok(G.state === 'play', 'frontier level 12 starts in play');
G.lose();
ok(S().stkRisk === 12 && S().stkCur === 5, 'frontier dead end: stkRisk=12, streak still 5');
tick(2300);
ok(timerErrs.length === 0, 'lose panel renders without errors');
ok(mcard().includes('🔥 5 on the line') && mcard().includes('Rescue or clear it to keep your streak'),
  'lose panel shows the on-the-line warning');
// B2: rescue keeps the risk open and the streak alive
forceLock();
G.rescue();
ok(G.state === 'play' && S().stkRisk === 12 && S().stkCur === 5, 'rescue: attempt alive, risk still open, streak intact');
// B3: clearing the level saves the streak and increments it as normal
SB.trackBoardWin(true);
ok(S().stkCur === 6 && S().stkRisk === 0, 'clear after rescue: streak saved and incremented to 6');
// B4: a second dead end on the same level changes nothing
G.startLevel(12);
G.lose();
forceLock(); G.rescue();
G.lose();
ok(S().stkRisk === 12 && S().stkCur === 6, 'second dead end on the same level is a no-op');
// B5: the lose panel spot (continue) path also keeps the risk open
forceLock();
ok(G.continueSpot() === true && G.state === 'play' && S().stkRisk === 12 && S().stkCur === 6,
  'continue (paid spot): risk still open, streak intact');
// B6: Restart from the lose panel gives the level up — streak lost, toast fires
G.lose();
G.startLevel(12);
ok(S().stkCur === 0 && S().stkRisk === 0 && toastTxt() === 'Streak ended',
  'restart resolves the streak to 0 with the toast');
// B7: Home from the lose panel gives the level up
frontierSetup(4);
G.lose();
ok(S().stkRisk === 12 && S().stkCur === 4, 'risk set again for the home case');
G.goHome();
ok(S().stkCur === 0 && S().stkRisk === 0 && toastTxt() === 'Streak ended',
  'home resolves the streak to 0 with the toast');
// B8: starting a different level gives the level up
frontierSetup(3);
G.lose();
G.startLevel(13);
ok(S().stkCur === 0 && S().stkRisk === 0 && toastTxt() === 'Streak ended',
  'starting a different level resolves the streak to 0 with the toast');
// B9: a dead end on a replay level never touches the streak, and shows no line
{ const s = S(); s.max = 20; s.level = 12; s.won = {12: 1}; s.stkCur = 5; s.stkRisk = 0; s.coins = 9999; }
G.startLevel(12);
G.lose();
tick(2300);
ok(S().stkRisk === 0 && S().stkCur === 5, 'replay dead end: no risk, streak untouched');
ok(!mcard().includes('on the line'), 'replay lose panel shows no on-the-line line');
// B10: a frontier dead end with no active streak still sets the risk, but shows no line
{ const s = S(); s.max = 12; s.level = 12; s.won = {}; s.stkCur = 0; s.stkRisk = 0; s.coins = 9999; }
G.startLevel(12);
G.lose();
tick(2300);
ok(S().stkRisk === 12 && S().stkCur === 0, 'frontier dead end at streak 0: risk set');
ok(!mcard().includes('on the line'), 'no warning line when there is no streak to lose');
const toastBefore = toastTxt();
G.startLevel(12);
ok(S().stkRisk === 0 && S().stkCur === 0 && toastTxt() === toastBefore,
  'giving up an empty risk resolves silently (no toast)');
// B11: eleven minutes away mid-session no longer zeroes the streak
G.goHome();
{ const s = S(); s.stkCur = 6; s.stkRisk = 0; s.stkAt = Date.now() - 11 * 60000; }
SB.stkTick(); SB.stkTick();
ok(S().stkCur === 6, 'stkTick after 11 minutes away: streak untouched');

console.log(fail ? ('\n' + fail + ' FAILURES') : '\nall streak rule checks pass');
process.exit(fail ? 1 : 0);
