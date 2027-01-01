'use strict';
// Tin streak restore prompt: one player (pid match), one time, home only.
// Each scenario runs in its own process (the once-only latch is page state);
// with no argument this file runs all scenarios as child processes.
const fs = require('fs');
const SCEN = process.argv[2];
if (!SCEN) {
  const {execFileSync} = require('child_process');
  let fail = 0;
  for (const s of ['other', 'suppressed', 'flagged', 'nothanks', 'continue']) {
    try { execFileSync(process.execPath, [__filename, s], {stdio: 'inherit'}); }
    catch (e) { fail++; }
  }
  console.log(fail ? fail + ' tinfix scenario(s) failed' : 'tinfix all passed');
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
const store = {'parkle2.tinfix3': '1'}; // Isolate the original offer from the later 10-streak prompt.
if (SCEN === 'flagged') store['parkle2.tinfix1'] = '1'; // flag already spent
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
S.stkRuleSeen = 1;            // streak-rule splash already seen; same reason
S.lbName = 'Tin';             // named player; keeps the name prompt quiet
S.max = 238; S.level = 238; S.stkBest = 12; S.stkAt = Date.now();

if (SCEN === 'other') {
  S.pid = '0123456789abcdef0123456789abcdef'; S.stkCur = 0;
  step(2500); // boot prompt chain runs here
  ok(modalEl().hidden && !/Your streak/.test(G.mcard), 'no prompt for another player at boot');
  ok(G.tinFixDue() === false && G.maybeTinFix() === false, 'not due for another pid');
  const before = JSON.stringify(store);
  G.maybeTinFix(); step(700);
  ok(JSON.stringify(store) === before, 'another player\u2019s stored data completely untouched');
  ok(S.stkCur === 0 && S.stkBest === 12, 'another player\u2019s streak fields untouched');
} else if (SCEN === 'suppressed') {
  S.pid = TIN; S.stkCur = 5;
  step(2500);
  ok(modalEl().hidden && G.maybeTinFix() === false, 'suppressed when stkCur is already 5');
  S.stkCur = 9;
  ok(G.maybeTinFix() === false && modalEl().hidden, 'suppressed when stkCur is above 5');
  ok(store['parkle2.tinfix1'] === undefined, 'flag not spent by a suppressed check');
} else if (SCEN === 'flagged') {
  S.pid = TIN; S.stkCur = 0;
  step(2500);
  ok(modalEl().hidden && G.maybeTinFix() === false, 'never shows again once the flag is spent');
} else if (SCEN === 'nothanks') {
  S.pid = TIN; S.stkCur = 0; S.coins = 1234;
  step(2500); // boot chain: the prompt itself must open it
  ok(!modalEl().hidden && /Your streak/.test(G.mcard) && /Continue streak/.test(G.mcard)
     && /No thanks/.test(G.mcard), 'prompt shows at boot for Tin');
  ok(G.state === 'title', 'prompt lives on the home screen');
  const before = store['parkle2'];
  press('tinno');
  ok(modalEl().hidden, 'No thanks closes the prompt');
  ok(store['parkle2.tinfix1'] === '1', 'No thanks spends the flag');
  ok(store['parkle2'] === before, 'No thanks leaves the save byte-identical');
  ok(S.stkCur === 0, 'No thanks does not restore the streak');
  ok(G.maybeTinFix() === false, 'shows once only after No thanks');
  step(3000);
  ok(modalEl().hidden, 'prompt never comes back on later timers');
} else if (SCEN === 'continue') {
  S.pid = TIN; S.stkCur = 2; S.coins = 4321;
  step(2500);
  ok(!modalEl().hidden && /Your streak/.test(G.mcard), 'prompt shows for Tin below 5');
  // Snapshot at press time: boot settling before this point is not the tap's doing.
  const restBefore = JSON.stringify(Object.assign({}, S,
    {stkCur: 0, stkAt: 0, updatedAt: 0, lbSent: null}));
  const t0 = Date.now();
  press('tinkeep');
  ok(modalEl().hidden, 'Continue closes the prompt');
  ok(store['parkle2.tinfix1'] === '1', 'Continue spends the flag');
  ok(S.stkCur === 5, 'Continue sets stkCur to exactly 5');
  ok(S.stkAt >= t0 && S.stkAt <= Date.now(), 'Continue restarts the streak clock (stkAt = now)');
  ok(S.stkBest === 12, 'stkBest (12) untouched');
  const restAfter = JSON.stringify(Object.assign({}, S,
    {stkCur: 0, stkAt: 0, updatedAt: 0, lbSent: null}));
  ok(restAfter === restBefore, 'no save field other than stkCur/stkAt changed');
  const persisted = JSON.parse(store['parkle2']);
  ok(persisted.stkCur === 5 && persisted.stkAt === S.stkAt, 'restored streak persisted to storage');
  ok(G.maybeTinFix() === false, 'shows once only after Continue');
}
console.log(fail ? fail + ' failed [' + SCEN + ']' : 'tinfix ' + SCEN + ' passed');
process.exit(fail ? 1 : 0);
