'use strict';
// Tin compensation package (J's order, Dec 30, 2026): the TIN10 code
// (Tin's pid only, once, +300 coins and +3 charges of every booster) and
// the level-238 skip (a perfect win's per-level records, frontier to
// 239, streak/weekly untouched, streak prompt still fires).
// Each scenario runs in its own process (the once-only latches are page
// state); with no argument this file runs all scenarios as children.
const fs = require('fs');
const SCEN = process.argv[2];
if (!SCEN) {
  const {execFileSync} = require('child_process');
  let fail = 0;
  for (const s of ['code-other', 'code-tin', 'code-freeuse', 'skip-tin', 'skip-other', 'skip-done', 'skip-flagged']) {
    try { execFileSync(process.execPath, [__filename, s], {stdio: 'inherit'}); }
    catch (e) { fail++; }
  }
  console.log(fail ? fail + ' tinpack scenario(s) failed' : 'tinpack all passed');
  process.exit(fail ? 1 : 0);
}
const TIN = '444f9fff0de436af29cc20b9eae5d63e';
const noop = () => {};
const ctxP = new Proxy({}, {
  get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
  set: (t, k, v) => { t[k] = v; return true; },
});
const handlers = {}, els = {};
function el(id) {
  return {id, style: {}, classList: {add: noop, remove: noop, toggle: noop},
    setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; },
    set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => ({focus: noop}), select: noop, focus: noop,
    hidden: true, textContent: '', innerHTML: '', dataset: {},
    getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0};
}
global.document = {getElementById: id => els[id] || (els[id] = el(id)),
  createElement: () => el('c'), addEventListener: noop, hidden: false,
  body: {appendChild: noop, style: {}}, documentElement: {style: {setProperty: noop}}};
global.window = global;
global.matchMedia = () => ({matches: false});
const store = {};
if (SCEN === 'skip-flagged') store['parkle2.tinfix2'] = '1'; // skip flag already spent
global.localStorage = {getItem: k => store[k] || null,
  setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; }};
global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
global.addEventListener = noop;
let raf = null, T = 0;
global.requestAnimationFrame = f => { raf = f; };
global.performance = {now: () => T};
Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
const timers = [];
global.setTimeout = (f, ms) => { timers.push([T + ms, f]); };
global.clearTimeout = noop;
global.PARKLE2_SB = {url: 'https://x.supabase.co', key: 'k'};
global.fetch = async () => ({ok: true, json: async () => ({})});
eval(fs.readFileSync(__dirname + '/game.js', 'utf8')
  .replace('window.PARKLE2_SB={', 'window.PARKLE2_SB_X={'));
const G = window.__p2, S = G.save;
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok' : 'FAIL') + ' [' + SCEN + ']', m); if (!c) fail++; };
function step(ms) {
  for (let t = 0; t < ms; t += 16) {
    T += 16; const f = raf; raf = null; if (f) f(T);
    for (const x of timers.splice(0)) if (x[0] <= T) x[1](); else timers.push(x);
  }
}
const press = a => handlers['mcard:click']({target: {closest: () => ({dataset: {a}, disabled: false})}});
const modalEl = () => document.getElementById('modal');
const titleEl = () => document.getElementById('title');

// Real first paint: title visible, modal hidden (p_head.html).
titleEl().hidden = false; modalEl().hidden = true;
S.bakPrompt = 1;              // backup prompt already handled; keeps the boot chain quiet
S.lbName = 'Tin';             // named player; keeps the name prompt quiet

function openSettings() {
  handlers['btnSet2:click']({stopPropagation: noop});
  step(100);
}
function redeemViaUi(code) {
  document.getElementById('setCode').value = code;
  press('sredeem');
  step(100);
}

if (SCEN === 'code-other') {
  S.pid = '0123456789abcdef0123456789abcdef'; S.max = 100; S.level = 100;
  S.stkCur = 5; S.coins = 777; S.ch = {lift: 1, spot: 0, pull: 0, mix: 0};
  step(2500); // boot chain runs here; the skip must not fire either
  ok(G.tinCodeState() === 'no', 'code gate says no for another pid');
  ok(G.tinCodeGrant() === false, 'grant refuses another pid');
  openSettings();
  redeemViaUi('TIN10');
  ok(document.getElementById('codeMsg').textContent === 'Code not recognized. Check it and try again.',
     'another pid gets the normal invalid-code answer');
  ok(S.coins === 777 && S.ch.lift === 1 && S.ch.pull === 0, 'another pid granted nothing');
  ok(store['parkle2.tin10'] === undefined, 'spent flag not set for another pid');
  ok(!((S.won || {})[238]), 'skip did not fire for another pid');
} else if (SCEN === 'code-tin') {
  S.pid = TIN; S.max = 100; S.level = 100; S.stkCur = 5; // frontier elsewhere: skip stays out of the way
  S.coins = 100; S.ch = {lift: 1, spot: 0, pull: 2, mix: 0};
  step(2500);
  ok(G.tinCodeState() === 'ok', 'code gate open for Tin');
  openSettings();
  redeemViaUi('tin10'); // lowercase on purpose: the handler normalizes case
  ok(/This code gives you/.test(G.mcard) && /300/.test(G.mcard), 'confirm menu shows the TIN10 grant');
  press('kconfirm');
  step(100);
  ok(S.coins === 400, 'exactly +300 coins');
  ok(S.ch.lift === 4 && S.ch.spot === 3 && S.ch.pull === 5 && S.ch.mix === 3,
     'exactly +3 charges of each booster');
  ok(store['parkle2.tin10'] === '1', 'spent flag set by the grant');
  const persisted = JSON.parse(store['parkle2']);
  ok(persisted.coins === 400 && persisted.ch.mix === 3, 'grant persisted to storage');
  ok(G.tinCodeState() === 'used' && G.tinCodeGrant() === false, 'second grant refused');
  redeemViaUi('TIN10'); // settings menu is showing again after the confirm
  ok(document.getElementById('codeMsg').textContent === 'This code was already redeemed.',
     'second redemption gets the already-redeemed answer');
  ok(S.coins === 400 && S.ch.lift === 4, 'second redemption grants nothing');
} else if (SCEN === 'code-freeuse') {
  S.pid = TIN; S.max = 100; S.level = 100; S.stkCur = 5;
  S.coins = 0; S.ch = {lift: 0, spot: 0, pull: 3, mix: 0};
  G.startLevel(13); step(2000); // level 13: every booster unlocked
  ok(G.state === 'play', 'level 13 in play');
  ok(G.pay('pull', 15) === 'ch', 'free Pull use spends a charge, not coins');
  ok(S.ch.pull === 2 && S.coins === 0, 'charge decremented, coins untouched');
  S.ch.pull = 0; S.coins = 20;
  ok(G.pay('pull', 15) === 'coin' && S.coins === 5, 'with no charges the same use charges coins');
  S.coins = 0;
  ok(G.pay('pull', 15) === '' && S.ch.pull === 0, 'no charge and no coins means no use');
} else if (SCEN === 'skip-tin') {
  S.pid = TIN; S.max = 238; S.level = 238;
  S.stkCur = 2; S.stkBest = 12; S.stkAt = Date.now(); S.wkKey = '2026-12-28'; S.wkN = 7;
  S.coins = 1000; S.won = {100: 1}; S.mast = {best: {}, star: {}, sets: {}}; S.clean = {};
  ok(G.tinSkipDue() === true, 'skip due for Tin at frontier 238');
  step(2500); // boot chain: skip applies, then the streak prompt must still fire
  ok(store['parkle2.tinfix2'] === '1', 'skip spent flag set');
  ok(S.won[238] === 1 && S.won[100] === 1, 'level 238 recorded won, earlier wins kept');
  ok(S.max === 239 && S.level === 239, 'frontier advanced to 239');
  ok(S.coins === 1010, 'win_base for a Hard level paid exactly (+10), no set grant (set incomplete)');
  ok(S.mast.star[238] === 1, 'mastery star recorded for 238');
  ok(S.mast.best[238] && S.mast.best[238].taps === 19 && S.mast.best[238].blocked === 0,
     'perfect best recorded (minTaps 19, 0 blocked)');
  ok(S.clean[238] === 1, 'clean-win record written');
  ok(G.reliefFails(238) === 0, 'relief record shows a win (no fails)');
  ok(S.stkCur === 2 && S.stkBest === 12, 'streak fields untouched by the skip');
  ok(S.wkN === 7 && S.wkKey === '2026-12-28', 'weekly fields untouched by the skip');
  const persisted = JSON.parse(store['parkle2']);
  ok(persisted.won[238] === 1 && persisted.max === 239 && persisted.mast.star[238] === 1,
     'skip persisted to storage');
  ok(G.tinSkipApply() === false && S.coins === 1010, 'skip never runs twice');
  ok(!modalEl().hidden && /Your streak/.test(G.mcard), 'streak prompt still fires on the same home load');
  press('tinkeep');
  ok(S.stkCur === 5 && S.stkBest === 12, 'streak prompt still restores to 5 after the skip');
} else if (SCEN === 'skip-other') {
  S.pid = '0123456789abcdef0123456789abcdef';
  S.max = 238; S.level = 238; S.stkCur = 0; S.stkBest = 3; S.coins = 1000; S.won = {};
  ok(G.tinSkipDue() === false, 'skip not due for another pid');
  step(2500);
  ok(!((S.won || {})[238]) && S.max === 238 && S.level === 238, 'another pid not advanced');
  ok(S.coins === 1000 && store['parkle2.tinfix2'] === undefined, 'another pid granted nothing, flag unset');
  ok(modalEl().hidden, 'no prompt of any kind for another pid');
} else if (SCEN === 'skip-done') {
  S.pid = TIN; S.max = 239; S.level = 239; S.won = {238: 1};
  S.stkCur = 9; S.coins = 500;
  ok(G.tinSkipDue() === false, 'skip not due once 238 is already won');
  step(2500);
  ok(S.coins === 500 && S.max === 239 && G.tinSkipApply() === false, 'nothing changes past the frontier');
} else if (SCEN === 'skip-flagged') {
  S.pid = TIN; S.max = 238; S.level = 238; S.stkCur = 2; S.coins = 1000; S.won = {};
  step(2500);
  ok(!((S.won || {})[238]) && S.max === 238 && S.coins === 1000, 'spent flag blocks the skip forever');
}
console.log(fail ? fail + ' failed [' + SCEN + ']' : 'tinpack ' + SCEN + ' passed');
process.exit(fail ? 1 : 0);
