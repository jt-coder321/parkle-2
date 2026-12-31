'use strict';
// Tin streak restore prompt: one player (pid match), one time, home only.
// The f3-* scenarios cover fixup 3 (Dec 30, 2026 evening): passage past
// the frontier level he is stuck on (239-280, a perfect win's records)
// plus his streak continued at 10, one Continue tap, flag parkle2.tinfix3.
// Each scenario runs in its own process (the once-only latch is page state);
// with no argument this file runs all scenarios as child processes.
const fs = require('fs');
const SCEN = process.argv[2];
if (!SCEN) {
  const {execFileSync} = require('child_process');
  let fail = 0;
  for (const s of ['other', 'suppressed', 'flagged', 'nothanks', 'continue',
                   'f3-other', 'f3-flagged', 'f3-nothanks', 'f3-continue',
                   'f3-streakonly', 'f3-highstreak', 'f3-stale']) {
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
const store = {};
if (SCEN === 'flagged') store['parkle2.tinfix1'] = '1'; // flag already spent
if (['other', 'suppressed', 'flagged', 'nothanks', 'continue'].includes(SCEN))
  store['parkle2.tinfix3'] = '1'; // fixup 3 spent; the legacy scenarios isolate fixup 1
if (SCEN.startsWith('f3-')) store['parkle2.tinfix1'] = '1'; // fixup 1 spent; isolate fixup 3
if (SCEN === 'f3-flagged') store['parkle2.tinfix3'] = '1'; // fixup 3 flag already spent
if (SCEN === 'f3-stale') store['parkle2'] = JSON.stringify({ // a real save through the load path
  pid: TIN, stkCur: 0, stkBest: 12, stkAt: Date.now() - 3 * 3600 * 1000,
  level: 250, max: 250, lbName: 'Tin', bakPrompt: 1, coins: 1000,
  won: {}, mast: {best: {}, star: {}, sets: {}}, clean: {}});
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

if (SCEN === 'f3-stale') { // the seeded save must survive the load path as-is
  ok(S.pid === TIN, 'load path adopted the seeded save (pid is Tin)');
  ok(S.stkCur === 0 && Date.now() - S.stkAt > 3 * 3600 * 1000 - 60000,
     'seeded streak is stale: 0 with a last-play stamp hours old');
  ok(S.max === 250 && S.level === 250, 'seeded frontier is 250');
}
// Real first paint: title visible, modal hidden (p_head.html).
titleEl().hidden = false; modalEl().hidden = true;
S.bakPrompt = 1;              // backup prompt already handled; keeps the boot chain quiet
S.lbName = 'Tin';             // named player; keeps the name prompt quiet
if (SCEN !== 'f3-stale') { S.max = 238; S.level = 238; S.stkBest = 12; S.stkAt = Date.now(); }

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
} else if (SCEN === 'f3-other') {
  S.pid = '0123456789abcdef0123456789abcdef'; S.max = 250; S.level = 250; S.stkCur = 0; S.coins = 1000; S.won = {};
  step(2500);
  ok(modalEl().hidden && G.tinFix3Due() === false && G.maybeTinFix3() === false, 'fixup 3 never offered to another player');
  const before = JSON.stringify(store);
  G.maybeTinFix3(); step(700);
  ok(JSON.stringify(store) === before, 'another player\u2019s stored data completely untouched');
  ok(!((S.won || {})[250]) && S.max === 250 && S.stkCur === 0 && S.coins === 1000, 'another player\u2019s save untouched');
} else if (SCEN === 'f3-flagged') {
  S.pid = TIN; S.max = 250; S.level = 250; S.stkCur = 0; S.coins = 1000; S.won = {};
  step(2500);
  ok(modalEl().hidden && G.tinFix3Due() === false && G.maybeTinFix3() === false, 'spent tinfix3 flag blocks the offer forever');
  ok(!((S.won || {})[250]) && S.max === 250 && S.stkCur === 0 && S.coins === 1000, 'nothing applied behind the spent flag');
} else if (SCEN === 'f3-nothanks') {
  S.pid = TIN; S.max = 250; S.level = 250; S.stkCur = 3; S.coins = 1000; S.won = {};
  step(2500); // boot chain: the prompt itself must open it
  ok(!modalEl().hidden && /Your streak/.test(G.mcard) && /skip this level/.test(G.mcard), 'fixup 3 prompt shows for Tin at frontier 250');
  const before = store['parkle2'];
  press('tin3no');
  ok(modalEl().hidden, 'No thanks closes the prompt');
  ok(store['parkle2.tinfix3'] === '1', 'No thanks spends the tinfix3 flag');
  ok(store['parkle2'] === before, 'No thanks leaves the save byte-identical');
  ok(!((S.won || {})[250]) && S.max === 250 && S.stkCur === 3 && S.coins === 1000, 'No thanks applies neither part');
  ok(G.maybeTinFix3() === false, 'shows once only after No thanks');
} else if (SCEN === 'f3-continue') {
  S.pid = TIN; S.max = 250; S.level = 250; S.stkCur = 3; S.stkBest = 12; S.stkAt = Date.now();
  S.wkKey = '2026-12-28'; S.wkN = 28; S.coins = 1000; S.won = {100: 1};
  S.mast = {best: {}, star: {}, sets: {}}; S.clean = {};
  const board = G.genLevel(250), base = board.super ? 15 : board.hard ? 10 : 5;
  const minTaps = G.masteryFor(250, board).minTaps;
  ok(G.tinFix3Due() === true && G.tinFix3Frontier() === 250, 'fixup 3 due, passage aimed at frontier 250');
  step(2500);
  ok(!modalEl().hidden && /Your streak/.test(G.mcard) && /A bug in these levels broke your run/.test(G.mcard)
     && /skip this level/.test(G.mcard) && /back up at 10/.test(G.mcard)
     && /Continue streak/.test(G.mcard) && /No thanks/.test(G.mcard), 'prompt offers passage plus streak at 10');
  ok(G.state === 'title', 'prompt lives on the home screen');
  const t0 = Date.now();
  press('tin3keep');
  ok(modalEl().hidden, 'Continue closes the prompt');
  ok(store['parkle2.tinfix3'] === '1', 'Continue spends the tinfix3 flag');
  ok(S.won[250] === 1 && S.won[100] === 1, 'level 250 recorded won, earlier wins kept');
  ok(S.max === 251 && S.level === 251, 'frontier advanced to 251');
  ok(S.coins === 1000 + base, 'win_base for the level paid exactly (+' + base + '), no set grant (set incomplete)');
  ok(S.mast.star[250] === 1, 'mastery star recorded for 250');
  ok(S.mast.best[250] && S.mast.best[250].taps === minTaps && S.mast.best[250].blocked === 0,
     'perfect best recorded (minTaps ' + minTaps + ', 0 blocked)');
  ok(S.clean[250] === 1, 'clean-win record written');
  ok(G.reliefFails(250) === 0, 'relief record shows a win (no fails)');
  ok(S.stkCur === 10, 'streak continued at exactly 10');
  ok(S.stkAt >= t0 && S.stkAt <= Date.now(), 'streak clock restarted at the tap (stkAt = now)');
  ok(S.stkBest === 12, 'stkBest (12) untouched');
  ok(S.wkN === 28 && S.wkKey === '2026-12-28', 'weekly fields untouched by the passage');
  const persisted = JSON.parse(store['parkle2']);
  ok(persisted.won[250] === 1 && persisted.max === 251 && persisted.stkCur === 10,
     'passage and streak persisted to storage');
  ok(G.maybeTinFix3() === false, 'shows once only after Continue');
} else if (SCEN === 'f3-streakonly') {
  S.pid = TIN; S.max = 300; S.level = 300; S.stkCur = 4; S.coins = 1000; S.won = {};
  ok(G.tinFix3Frontier() === 0 && G.tinFix3Due() === true, 'frontier 300 out of range: streak part only');
  step(2500);
  ok(!modalEl().hidden && /A bug broke your streak/.test(G.mcard) && !/skip this level/.test(G.mcard),
     'streak-only wording when no passage applies');
  press('tin3keep');
  ok(S.stkCur === 10 && S.stkBest === 12, 'streak continued at 10, best untouched');
  ok(!((S.won || {})[300]) && S.max === 300 && S.level === 300 && S.coins === 1000, 'no passage applied out of range');
  ok(store['parkle2.tinfix3'] === '1', 'flag spent');
} else if (SCEN === 'f3-highstreak') {
  S.pid = TIN; S.max = 250; S.level = 250; S.stkCur = 14; S.stkBest = 14; S.coins = 1000; S.won = {};
  S.mast = {best: {}, star: {}, sets: {}}; S.clean = {};
  step(2500);
  ok(!modalEl().hidden && /skip this level/.test(G.mcard), 'prompt still offers passage when the streak needs nothing');
  press('tin3keep');
  ok(S.won[250] === 1 && S.max === 251 && S.level === 251, 'passage applied');
  ok(S.stkCur === 14 && S.stkBest === 14, 'a higher live streak is never lowered');
} else if (SCEN === 'f3-stale') {
  // The save arrived through the real load path (seeded before eval):
  // stkCur 0, stkAt three hours old, frontier 250.
  step(2500); // boot chain fires the offer on the home screen
  ok(!modalEl().hidden && /Your streak/.test(G.mcard) && /skip this level/.test(G.mcard),
     'offer fires after a stale load');
  const t0 = Date.now();
  press('tin3keep');
  ok(S.stkCur === 10, 'streak continued at 10 after the stale load');
  ok(S.stkAt >= t0 && S.stkAt <= Date.now(), 'streak clock restarted at the tap, not left stale');
  ok(S.won[250] === 1 && S.max === 251 && S.level === 251, 'passage applied for 250');
  ok(S.stkBest === 12, 'stkBest (12) untouched');
  const sb = G.sbTest();
  sb.stkTick();
  ok(S.stkCur === 10, 'an immediate home-screen tick does not wipe the restored streak');
  G.startLevel(251); step(2000);
  ok(G.state === 'play', 'next level is playing');
  sb.stkTick(); step(500); sb.stkTick();
  ok(S.stkCur === 10, 'streak stays 10 while he keeps playing');
}
console.log(fail ? fail + ' failed [' + SCEN + ']' : 'tinfix ' + SCEN + ' passed');
process.exit(fail ? 1 : 0);
