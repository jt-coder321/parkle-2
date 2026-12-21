'use strict';
// Transparent Relief + Personal Mastery: fail threshold/offer/dismiss,
// extra bay/scenic credit and objective eligibility, solver-valid hint
// (safe/dead/unknown/busy), par/best/star/replay/set anti-farm, merge
// safety (fail sequence + best minimum), local telemetry, What's New v3.8.
const fs = require('fs');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

function loadGame() {
  const noop = () => {};
  const ctxP = new Proxy({}, {
    get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const handlers = {}, els = {};
  const el = id => ({
    id, style: {}, classList: {add: noop, remove: noop, toggle: noop},
    setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; },
    set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => ({focus: noop}), hidden: true, textContent: '',
    innerHTML: '', dataset: {}, getContext: () => ctxP, toDataURL: () => 'data:',
    width: 0, height: 0,
  });
  global.document = {
    getElementById: id => els[id] || (els[id] = el(id)),
    createElement: () => el('c'), addEventListener: noop, hidden: false,
    body: {appendChild: noop},
  };
  global.window = global;
  global.matchMedia = () => ({matches: false});
  global.localStorage = {getItem: () => null, setItem: noop};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
  global.addEventListener = noop; global.requestAnimationFrame = noop;
  global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return window.__p2;
}
const G = loadGame();
const S = G.save;
const openCount = () => G.slots.filter(s => s.open && s.k !== 'vip').length;

// --- par derived from board, solver sequence at/under par ---
for (const n of [41, 45, 50, 60, 65, 80]) {
  G.startLevel(n);
  const m = G.masteryFor(n, G.lv);
  ok(m && m.par > m.minTaps && m.par <= m.minTaps + 4,
    `level ${n} par ${m.par} = min taps ${m.minTaps} + role allowance`);
  const hint = G.solveReliefHint(null, {limit: 250000, ms: 5000});
  ok(hint.status === 'safe' && hint.sequence.length <= m.par,
    `level ${n} solver proves a clear in ${hint.sequence ? hint.sequence.length : '?'} taps (par ${m.par}, ${hint.nodes} nodes)`);
  ok(G.buses[hint.id] && ['lot', 'gar', 'belt'].includes(G.buses[hint.id].st),
    `level ${n} hint highlights a reachable vehicle`);
}

// wave levels: solver must not claim a proven clear while a wave is pending
G.startLevel(100);
ok(G.buses.some(b => b.st === 'wave') && G.solveReliefHint().status === 'unknown',
  'level 100 wave pending: hint unknown, never a false proof');

// --- fail threshold, offer, dismiss, reset ---
S.rel = {lv: {}, scenic: {}, bay: {}};
G.startLevel(43);
ok(!G.reliefEligible(43) && !G.reliefOfferDue(43), 'no relief before any fail');
G.reliefRecordFail(43);
ok(G.reliefFails(43) === 1 && !G.reliefOfferDue(43), 'one fail does not offer relief');
G.reliefRecordFail(43);
ok(G.reliefFails(43) === 2 && G.reliefEligible(43) && G.reliefOfferDue(43),
  'two consecutive fails offer relief');
G.reliefDismiss(43);
ok(G.reliefEligible(43) && !G.reliefOfferDue(43),
  'dismissed offer does not nag, relief stays reachable');
G.reliefRecordFail(43);
ok(G.reliefOfferDue(43), 'next fail offers relief again');
G.reliefRecordWin(43, 'normal', false);
ok(G.reliefFails(43) === 0 && !G.reliefEligible(43), 'win resets consecutive fails');

// --- extra bay continues current attempt, once, free ---
G.startLevel(43);
const beforeOpen = openCount(), coinsBefore = S.coins;
ok(G.applyReliefBay() === true && G.reliefRun.mode === 'bay' &&
   openCount() === beforeOpen + 1 && S.coins === coinsBefore,
  'free extra bay opens exactly one locked bay, no coins');
ok(G.applyReliefBay() === false && openCount() === beforeOpen + 1,
  'extra bay cannot stack in the same attempt');

// --- scenic restart: same level, +1 bay, honest mode ---
G.startLevel(45);
const scenicBefore = openCount();
G.startLevel(45, {relief: 'scenic'});
ok(G.reliefRun.mode === 'scenic' && openCount() === scenicBefore + 1 &&
   G.slots.some(s => s.relief),
  'scenic is the same level with exactly one free bay');

// --- objective eligibility: stamp stays, No Boosters pauses ---
G.startLevel(43, {relief: 'scenic'});
G.objRun.obj = {...G.objRun.obj, family: 'tidy', target: 99};
G.objRun.blocked = 0;
let award = G.awardObjective(43);
ok(award.complete && S.obj.stamps[43] === 1,
  'scenic clear keeps objective stamp eligibility');
G.startLevel(44, {relief: 'scenic'});
G.objRun.obj = {...G.objRun.obj, family: 'noboost'};
G.objRun.boosters = 0;
award = G.awardObjective(44);
ok(!award.complete && award.reliefPaused && !S.obj.stamps[44],
  'No Boosters stamp pauses on a relief clear, stated honestly');

// --- hint: safe once per attempt, dead/unknown/busy never waste it ---
G.startLevel(43);
let hint = G.requestReliefHint();
ok(hint.status === 'safe' && G.reliefRun.hintUsed && G.reliefRun.hintId === hint.id,
  'free hint highlights a solver-proven safe vehicle');
ok(G.requestReliefHint().status === 'used', 'one free hint per attempt');

G.startLevel(43);
const unknown = G.solveReliefHint(null, {limit: 1, ms: 1});
ok(unknown.status === 'unknown' && !G.reliefRun.hintUsed,
  'unproven hint is reported unknown and not wasted');

G.startLevel(43);
G.buses[0].st = 'drive';
ok(G.solveReliefHint().status === 'busy' && !G.reliefRun.hintUsed,
  'moving board reports busy, hint not wasted');

G.startLevel(43);
// Fill every open bay with parked vehicles whose riders are not coming,
// leaving lot vehicles with nowhere to go: a proven dead end.
const parked = G.buses.filter(b => b.st === 'lot').slice(0, openCount());
parked.forEach((b, i) => {
  b.st = 'park'; b.slot = i + 1; b.res = 0; b.load = 0; b.color = 9;
  G.slots[i + 1].bus = b.id;
});
G.ring.fill(null);
G.feeders.forEach(F => { F.q = F.q.map(q => ({...q, c: 0, g: undefined, lug: 0})); });
const dead = G.solveReliefHint(null, {limit: 250000, ms: 5000});
ok(dead.status === 'dead' && /dead-ended/.test(dead.reason) && !G.reliefRun.hintUsed,
  'dead-ended board is named, hint not wasted');

// --- mastery: best/star, replay improves, booster/relief pause, set anti-farm ---
S.mast = {best: {}, star: {}, sets: {}};
S.coins = 1000;
G.startLevel(41);
ok(G.masteryBest(41) === null, 'past clear without tap data shows no best');
G.mastRun.taps = G.mastRun.par; G.mastRun.blocked = 1; G.mastRun.boosters = 0;
let mast = G.awardMastery(41);
ok(mast.star && mast.newStar && mast.newBest && G.masteryBest(41).taps === mast.par,
  'par clear earns mastery star and personal best');
G.startLevel(41);
G.mastRun.taps = mast.par + 3; G.mastRun.blocked = 0; G.mastRun.boosters = 0;
mast = G.awardMastery(41);
ok(!mast.newBest && G.masteryBest(41).taps === mast.par,
  'worse replay does not replace personal best');
G.startLevel(41);
G.mastRun.taps = mast.par - 1; G.mastRun.blocked = 2; G.mastRun.boosters = 0;
mast = G.awardMastery(41);
ok(mast.newBest && G.masteryBest(41).taps === mast.par - 1,
  'replay can improve personal best');
G.startLevel(42);
G.mastRun.taps = 1; G.mastRun.boosters = 1;
mast = G.awardMastery(42);
ok(!mast.star && G.masteryBest(42) === null,
  'booster clear earns no star or best');
G.startLevel(42, {relief: 'scenic'});
G.mastRun.taps = 1; G.mastRun.boosters = 0;
mast = G.awardMastery(42);
ok(!mast.star && G.masteryBest(42) === null && /Scenic clear/.test(mast.headline),
  'scenic clear is marked honestly, mastery paused');

S.mast.star = {41: 1, 42: 1, 43: 1, 44: 1};
S.mast.sets = {};
const coinsAtSet = S.coins;
G.startLevel(45);
G.mastRun.taps = G.mastRun.par; G.mastRun.boosters = 0;
mast = G.awardMastery(45);
ok(mast.set.complete && mast.setGrant && S.coins > coinsAtSet,
  'fifth mastery star completes the set with a claim-once reward');
const coinsAfterSet = S.coins;
mast = G.awardMastery(45);
ok(!mast.setGrant && S.coins === coinsAfterSet, 'mastery set reward cannot be farmed');

// --- merge: fail sequence wins whole, best is a minimum, marks union ---
const merged = G.mergeSave(
  {max: 50, level: 50, coins: 10,
   rel: {lv: {43: {f: 0, seq: 9, dseq: 0, oseq: 0}}, scenic: {45: 1}, bay: {}},
   mast: {best: {41: {taps: 12, blocked: 2}}, star: {41: 1}, sets: {}}},
  {max: 50, level: 50, coins: 20,
   rel: {lv: {43: {f: 3, seq: 4, dseq: 4, oseq: 4}}, scenic: {}, bay: {43: 1}},
   mast: {best: {41: {taps: 15, blocked: 0}, 42: {taps: 9, blocked: 1}}, star: {42: 1}, sets: {41: 1}}});
ok(merged.rel.lv[43].f === 0 && merged.rel.lv[43].seq === 9,
  'merge keeps later fail sequence (win reset not resurrected)');
ok(merged.rel.scenic[45] === 1 && merged.rel.bay[43] === 1,
  'merge unions scenic and relief clear marks');
ok(merged.mast.best[41].taps === 12 && merged.mast.best[42].taps === 9 &&
   merged.mast.star[41] === 1 && merged.mast.star[42] === 1 && merged.mast.sets[41] === 1,
  'merge keeps fewest-tap best and unions stars/sets');
ok(merged.coins === 20 && merged.max === 50, 'merge keeps existing progress');

// --- local telemetry + What's New ---
const loop = G.anaExport().loop;
ok(loop.relief && loop.relief.bay >= 1 && loop.relief.hint >= 1 &&
   loop.mastery && loop.mastery.roles,
  'local aggregate relief/mastery telemetry recorded');
const mech = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_mech.js'), 'utf8');
const archive = fs.readFileSync(path.join(__dirname, '..', 'WHATS-NEW-ARCHIVE.md'), 'utf8');
ok(/## v3\.8 /.test(archive) && /Relief and Mastery/.test(archive),
  "What's New v3.8 archived");
const head = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_head.html'), 'utf8');
ok(head.includes('id="mast"') && head.includes('id="reliefBtn"'),
  'HUD has mastery pill and relief button');

console.log(fails ? `${fails} failed` : 'relief/mastery all passed');
process.exit(fails ? 1 : 0);
