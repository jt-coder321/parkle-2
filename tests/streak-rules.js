'use strict';
// Streak rule (Jan 1, 2027, J's call): fail and reset, rescue saves it.
// A streak is put on the line (save.stkRisk) by a dead end on a frontier
// level, is saved by clearing that level, and is lost only by giving the
// level up (restart, home, a different level, or closing the game on it).
// Time away never ends a streak. Part A exercises the save layer straight
// from src/p_sound.js (the savecompat pattern); Part B drives the real
// game flow through tests/game.js. Part C covers the one-time login
// splash in child processes (the tinfix pattern: the shown latch is page
// state); Part D checks the What's New entry in source.
const fs = require('fs'), path = require('path');
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
if (process.argv[2]) { runSplashScenario(process.argv[2]); return; }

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

// ---------- Part C: the one-time login splash (child processes) ----------
{
  const {execFileSync} = require('child_process');
  for (const s of ['splash-shows', 'splash-seen', 'splash-midlevel', 'splash-fresh']) {
    try { execFileSync(process.execPath, [__filename, s], {stdio: 'inherit'}); }
    catch (e) { fail++; console.log('FAIL splash scenario ' + s + ' exited nonzero'); }
  }
}

// ---------- Part D: What's New entry and chain wiring (source) ----------
{
  const mechSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_mech.js'), 'utf8');
  const ni = mechSrc.indexOf('const NOTES=[');
  const notesBlock = mechSrc.slice(ni, mechSrc.indexOf('];', ni));
  ok(notesBlock.includes("{version:'5.58'") && notesBlock.includes("title:'Streaks changed'")
    && notesBlock.includes("body:['Away time no longer ends a streak','A lost level ends the streak','Rescue or clear it to keep it']"),
    "What's New: the streak entry stands at v5.58 with the exact three lines (a newer entry may lead)");
  ok((notesBlock.match(/\{version:/g) || []).length === 5, "What's New keeps exactly five entries (oldest rotated out)");
  const arch = fs.readFileSync(path.join(__dirname, '..', 'WHATS-NEW-ARCHIVE.md'), 'utf8');
  ok(arch.includes('## v5.52 — Dec 22 — Faster level endings'), 'archive holds the rotated v5.52 entry');
  const g2src = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_game2.js'), 'utf8');
  ok((g2src.match(/maybeStkRule\(\)/g) || []).length >= 2, 'both title chains call maybeStkRule');
}

// ---------- Part C scenarios (run in child processes via argv) ----------
function runSplashScenario(SCEN) {
  let sfail = 0;
  const sok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + '[' + SCEN + '] ' + m); if (!c) sfail++; };
  const noop2 = () => {};
  const ctx2 = new Proxy({}, {
    get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop2),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const handlers = {}, els2 = {};
  function el2(id) {
    return {id, style: {}, classList: {add: noop2, remove: noop2, toggle: noop2, contains: () => false},
      setAttribute: noop2, removeAttribute: noop2, offsetWidth: 1, offsetTop: 0,
      addEventListener: (t, f) => { handlers[id + ':' + t] = f; },
      set onclick(f) { handlers[id + ':click'] = f; },
      querySelector: () => ({focus: noop2}), querySelectorAll: () => [], select: noop2, focus: noop2, click: noop2,
      hidden: true, textContent: '', innerHTML: '', dataset: {},
      getContext: () => ctx2, toDataURL: () => 'data:', width: 0, height: 0};
  }
  global.document = {getElementById: id => els2[id] || (els2[id] = el2(id)),
    createElement: () => el2('c'), addEventListener: noop2, hidden: false,
    body: {appendChild: noop2, style: {}}, documentElement: {style: {setProperty: noop2}}};
  global.window = global;
  global.matchMedia = () => ({matches: false});
  const store2 = {'parkle2.tinfix3': '1'};
  global.localStorage = {getItem: k => store2[k] ?? null,
    setItem: (k, v) => { store2[k] = String(v); }, removeItem: k => { delete store2[k]; }};
  global.sessionStorage = {getItem: () => null, setItem: noop2, removeItem: noop2};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2;
  global.addEventListener = noop2;
  let raf2 = null, T2 = 0;
  global.requestAnimationFrame = f => { raf2 = f; };
  global.performance = {now: () => T2};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  const timers2 = [];
  global.setTimeout = (f, ms) => { timers2.push([T2 + (+ms || 0), f]); return timers2.length; };
  global.clearTimeout = noop2; global.setInterval = () => 0; global.clearInterval = noop2;
  global.PARKLE2_SB = {url: 'https://x.supabase.co', key: 'k'};
  global.fetch = async () => ({ok: true, json: async () => ({})});
  global.__noPresim = true;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8')
    .replace('window.PARKLE2_SB={', 'window.PARKLE2_SB_X={'));
  const G = window.__p2, S = G.save;
  function step(ms) {
    for (let t = 0; t < ms; t += 16) {
      T2 += 16; const f = raf2; raf2 = null; if (f) f(T2);
      for (const x of timers2.splice(0)) if (x[0] <= T2) x[1](); else timers2.push(x);
    }
  }
  const press = a => handlers['mcard:click']({target: {closest: () => ({dataset: {a}, disabled: false})}});
  const modalEl = () => document.getElementById('modal');
  const titleEl = () => document.getElementById('title');
  const card = () => document.getElementById('mcard').innerHTML;
  titleEl().hidden = false; modalEl().hidden = true;
  S.bakPrompt = 1; // backup prompt handled; keeps the boot chain quiet

  if (SCEN === 'splash-shows') {
    S.lbName = 'Veteran'; S.max = 50; S.level = 50; S.stkCur = 5; S.stkBest = 9;
    step(2500); // the boot chain runs here and must open the splash itself
    sok(!modalEl().hidden && card().includes('Streaks changed'), 'splash opens on the title screen at first boot after the update');
    sok(card().includes('Away time no longer ends a streak') && card().includes('A lost level ends the streak')
      && card().includes('Rescue or clear it to keep it'), 'splash body is the three agreed lines');
    sok((card().match(/Got it/g) || []).length === 1, 'splash has exactly one Got it button');
    sok(G.state === 'title', 'splash lives on the title screen');
    press('stkruleok');
    sok(modalEl().hidden && !titleEl().hidden, 'one tap dismisses it and returns to the title');
    sok(S.stkRuleSeen === 1 && JSON.parse(store2['parkle2']).stkRuleSeen === 1, 'the seen flag is set and persisted');
    sok(G.maybeStkRule() === false, 'it does not show a second time');
    step(3000);
    sok(modalEl().hidden, 'it never comes back on later timers');
  } else if (SCEN === 'splash-seen') {
    S.lbName = 'Veteran'; S.max = 50; S.level = 50; S.stkRuleSeen = 1;
    step(2500);
    sok(modalEl().hidden && G.maybeStkRule() === false && !card().includes('Streaks changed'),
      'a player whose flag is already seen never gets the splash');
  } else if (SCEN === 'splash-midlevel') {
    S.lbName = 'Veteran'; S.max = 50; S.level = 50; S.coins = 9999;
    G.startLevel(50);
    sok(G.state === 'play' && G.maybeStkRule() === false && modalEl().hidden, 'the splash never appears mid-level');
  } else if (SCEN === 'splash-fresh') {
    step(2500);
    sok(!card().includes('Streaks changed'), 'a brand-new player is never shown the change splash');
    sok(S.stkRuleSeen === 1, 'a brand-new player is silently marked seen');
  } else {
    console.log('unknown scenario ' + SCEN); process.exit(2);
  }
  console.log(sfail ? ('\n' + sfail + ' FAILURES [' + SCEN + ']') : '\n[' + SCEN + '] passes');
  process.exit(sfail ? 1 : 0);
}

console.log(fail ? ('\n' + fail + ' FAILURES') : '\nall streak rule checks pass');
process.exit(fail ? 1 : 0);
