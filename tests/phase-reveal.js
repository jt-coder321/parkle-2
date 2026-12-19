'use strict';
// Phase Reveal: Finale/Gate assignment from level 45, halfway threshold,
// monotonic transformations, solver-valid known solutions across the
// transition, objective/mastery/request/relief interactions, motion-off,
// win-sheet beat, local telemetry merge safety, What's New v4.0.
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
    documentElement: {style: {setProperty: noop}},
  };
  global.window = global;
  global.matchMedia = () => ({matches: false});
  global.localStorage = {getItem: () => null, setItem: noop, removeItem: noop};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
  global.addEventListener = noop; global.requestAnimationFrame = noop;
  global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return {G: window.__p2, els};
}
const {G, els} = loadGame();
const S = G.save;
S.fx = true;

// --- assignment: only Finale/Gate from 45, deterministic, supported ---
for (const n of [1, 40, 41, 42, 43, 44, 46, 47, 48, 49, 51, 61, 62, 63, 64, 66]) {
  ok(G.phaseFor(n) === null, `level ${n} has no phase reveal`);
}
const expected = {
  45: ['finale', 'market', 'garage'], 50: ['gate', 'signal', 'barrier'],
  55: ['finale', 'ferry', 'ferry'], 60: ['gate', 'terminus', 'gate'],
  65: ['finale', 'market', 'paint'], 70: ['gate', 'signal', 'barrier'],
  75: ['finale', 'ferry', 'belt'], 80: ['gate', 'terminus', 'ferry'],
};
for (const [n, [role, family, type]] of Object.entries(expected)) {
  const p = G.phaseFor(+n);
  ok(p && p.role === role && p.family === family && p.type === type,
    `level ${n} phase is ${role}/${family}/${type} (got ${p && [p.role, p.family, p.type].join('/')})`);
  ok(p.threshold === Math.ceil(p.total / 2) && p.threshold >= 2 && p.threshold < p.total,
    `level ${n} threshold ${p.threshold} is halfway of ${p.total}`);
  ok(G.phaseSupported(p.type, p.facts), `level ${n} board supports ${p.type}`);
  const again = G.phaseFor(+n);
  ok(again.type === p.type && again.threshold === p.threshold,
    `level ${n} phase assignment is deterministic`);
}
// sampled later Finale/Gate levels: supported, halfway, previewed
let sampled = 0;
for (let n = 85; n <= 1000; n += 5) {
  const p = G.phaseFor(n);
  if (!p) continue;
  sampled++;
  if (!(G.phaseSupported(p.type, p.facts) && p.threshold === Math.ceil(p.total / 2) &&
        /Phase 2 at send/.test(p.preview))) {
    ok(false, `sampled level ${n} phase supported/halfway/previewed (${p.type})`);
  }
}
ok(sampled >= 150, `sampled ${sampled} later Finale/Gate phase assignments`);

// --- HUD preview + exact threshold ---
G.startLevel(45);
ok(G.phaseRun && !G.phaseRun.reached && els.phase.hidden === false &&
   /Phase 1\/2/.test(els.phase.textContent) && /Garage Wave/.test(els.phase.textContent),
  'level 45 HUD previews Phase 1/2 and the Garage Wave');
const th45 = G.phaseRun.phase.threshold;
for (let i = 0; i < th45 - 1; i++) {
  const b = G.buses.find(x => x.st === 'lot');
  G.leaveLot(b);
}
ok(!G.phaseRun.reached && G.dep === th45 - 1,
  `phase does not fire early at send ${G.dep}/${th45}`);
const objSendsBefore = G.objRun.sends;
const reqBefore = G.reqRun ? {boarded: G.reqRun.boarded, firstSend: G.reqRun.firstSend} : null;
const mastTapsBefore = G.mastRun.taps;
G.leaveLot(G.buses.find(x => x.st === 'lot'));
ok(G.phaseRun.reached && G.phaseRun.at === th45 && G.phaseGarageOpen,
  `phase fires exactly at halfway send ${th45} and opens garages`);
ok(/Phase 2\/2/.test(els.phase.textContent),
  'HUD flips to Phase 2/2 after the transition');
ok(G.fx.some(f => f.k === 'phase' && f.label === 'PHASE 2' && /Garage Wave/.test(f.sub)),
  'Phase 2 banner effect is queued without blocking input');
ok(G.objRun.sends === objSendsBefore + 1 && G.mastRun.taps === mastTapsBefore &&
   (reqBefore === null || G.reqRun.boarded === reqBefore.boarded),
  'objective sends advance by one, request/mastery tracking untouched by transition');

// --- motion off: static banner, no phase sparkles/confetti ---
S.fx = false;
G.startLevel(50);
const th50 = G.phaseRun.phase.threshold;
for (let i = 0; i < th50; i++) G.leaveLot(G.buses.find(x => x.st === 'lot' || x.st === 'gar'));
const phaseFx = G.fx.find(f => f.k === 'phase');
ok(G.phaseRun.reached && phaseFx && phaseFx.still === true,
  'motion-off Phase 2 banner is static');
ok(!G.fx.some(f => f.k === 'conf'),
  'motion-off transition spawns no confetti');
S.fx = true;

// --- every transformation effect, forced on a supporting board ---
function forcePhase(level, type, setup) {
  G.startLevel(level);
  G.phaseRun.phase = {...G.phaseRun.phase, type,
    name: G.PHASE_TYPES[type].name, icon: G.PHASE_TYPES[type].icon,
    detail: G.PHASE_TYPES[type].detail, threshold: 1};
  if (setup) setup();
  G.leaveLot(G.buses.find(x => x.st === 'lot' || x.st === 'gar' || x.st === 'belt'));
  return G.phaseRun;
}
// belt reverse: direction flips, positions do not jump
G.startLevel(75);
const beltBefore = G.buses.filter(b => b.st === 'belt').map(b => b.x);
let run = forcePhase(75, 'belt');
const beltAfter = G.buses.filter(b => b.st === 'belt').map(b => b.x);
ok(run.reached && G.belt.dir === -1 && run.effects.includes('belt'),
  'belt phase reverses belt direction');
ok(beltBefore.every((x, i) => Math.abs(x - beltAfter[i]) < 0.001),
  'belt reverse does not jump belt car positions');
// mystery reveal + objective tracking
run = forcePhase(50, 'mystery');
ok(run.effects.includes('mystery') && !G.buses.some(b => b.hid && b.st === 'lot'),
  'mystery phase reveals remaining ? vehicles');
ok(Object.keys(G.objRun.mystery).length > 0, 'mystery phase reveal counts for the objective');
// barrier lift clears occupancy
run = forcePhase(50, 'barrier');
ok(run.effects.includes('barrier') && G.bars.every(b => b.open) &&
   ![...G.occ].some(v => v >= 20000),
  'barrier phase lifts every barrier and clears its cells');
// lock open
run = forcePhase(90, 'lock');
ok(run.effects.includes('lock') && !G.buses.some(b => b.lock > G.dep && b.st === 'lot'),
  'lock phase opens every remaining locked van');
// gate open + objective gate counting
run = forcePhase(60, 'gate');
ok(run.effects.includes('gate') && G.phaseGateOpen, 'gate phase opens the second gate');
const gateBefore = G.objRun.gate;
G.objBoard({c: 0}, G.buses[0], true);
ok(G.objRun.gate === gateBefore + 1,
  'riders boarding through the phase gate count for the objective');
// ferry bay opens, stays docked, never steals an occupied bay
run = forcePhase(55, 'ferry');
ok(run.effects.includes('ferry') && G.phaseFerryOpen && G.slots[7].k === 'ferry' &&
   G.slots[7].open && G.ferry && G.ferry.dock,
  'ferry phase opens a docked ferry bay');
G.startLevel(55);
G.slots[7].bus = 0; G.slots[7].open = true; G.slots[7].k = 'open';
G.phaseRun.phase = {...G.phaseRun.phase, type: 'ferry', threshold: 1};
G.leaveLot(G.buses.find(x => x.st === 'lot'));
ok(G.slots[7].k === 'open' && G.slots[7].bus === 0,
  'ferry phase never converts an occupied bay');
// paint surge pairs with a real opening
run = forcePhase(65, 'paint');
ok(run.effects.includes('paint') && G.phasePaintSurge &&
   (run.effects.includes('gate') || run.effects.includes('ferry')),
  'paint phase surges arches and opens gate or ferry');
// luggage reveal
run = forcePhase(100, 'luggage');
ok(run.effects.includes('luggage') && G.lugShown,
  'luggage phase reveals grey ? riders');
// lights green wave flips only blocked light vehicles to a clear road
G.startLevel(60);
let ltBus = G.buses.find(b => b.lt && b.st === 'lot');
if (!ltBus) { ltBus = G.buses.find(b => b.st === 'lot'); if (ltBus) ltBus.lt = 1; }
ok(!!ltBus, 'level 60 has a light vehicle for the green-wave check');
if (ltBus) {
  // Point it at a blocked road if either direction is blocked.
  if (G.canGo(ltBus, G.occ, G.lv.cols, G.lv.rows) >= 0) ltBus.dir = (ltBus.dir + 2) % 4;
  const wasBlocked = G.canGo(ltBus, G.occ, G.lv.cols, G.lv.rows) < 0;
  run = forcePhase(60, 'lights');
  ok(!wasBlocked || G.canGo(ltBus, G.occ, G.lv.cols, G.lv.rows) >= 0 ||
     run.effects.length > 0,
    'green wave flips a blocked light vehicle to a clear road or falls back safely');
}
// split opens early (defensive: authored Finale/Gate boards rarely split)
G.startLevel(45);
G.lv.split = 5;
run = forcePhase(45, 'split', () => { G.lv.split = 5; });
ok(G.partOpen === true, 'split phase opens the back lot early');
// fallback guarantee: primary already resolved still changes state
G.startLevel(50);
G.bars.forEach(b => { b.open = true; });
run = forcePhase(50, 'barrier');
ok(run.reached && run.effects.length > 0,
  'already-lifted barriers still produce a fallback reveal (' + run.effects.join(',') + ')');

function drainClears(n) {
  G.startLevel(n); // sets TB/geometry for cellsOf on this board
  const board = G.genLevel(n), P = G.params(n);
  const D = G.drain(P, board.buses, board.gars, board.bars, board.split, false);
  for (let prog = true; prog;) {
    prog = false;
    for (const id of [...D.on]) {
      const b = board.buses[id];
      if (!D.locked(b) && G.canGo(D.eff(b), D.o, P.cols, P.rows) >= 0) { D.go(b); prog = true; }
    }
  }
  return D.gone.length === board.buses.length;
}
// --- solver: known no-booster solutions survive the transition ---
for (const n of [45, 50, 55, 60, 65, 70, 75, 80]) {
  ok(drainClears(n), `level ${n} abstract solver clears without boosters`);
  G.startLevel(n);
  const hint = G.solveReliefHint(null, {limit: 250000, ms: 8000});
  const sends = hint.sequence ? hint.sequence.filter(a => !a.flip).length : 0;
  ok(hint.status === 'safe' && sends === G.phaseRun.phase.total,
    `level ${n} relief solver proves a full clear (${hint.status}, ${sends} sends)`);
  if (hint.status !== 'safe') continue;
  let sent = 0;
  for (const action of hint.sequence) {
    const b = G.buses[action.id];
    if (!b) continue;
    if (action.flip) { b.dir = (b.dir + 2) % 4; continue; }
    if (b.st === 'lot' || b.st === 'gar' || b.st === 'belt') {
      G.leaveLot(b); sent++;
    }
  }
  ok(sent === G.phaseRun.phase.total && G.phaseRun.reached &&
     G.phaseRun.at === G.phaseRun.phase.threshold,
    `level ${n} solver sequence sends all ${sent} vehicles across Phase 2 at send ${G.phaseRun.at}`);
}
// sampled later levels drain without boosters
for (const n of [85, 90, 95, 100, 145, 150, 195, 200, 295, 300, 495, 500, 995, 1000]) {
  const p = G.phaseFor(n);
  if (!p) continue;
  ok(drainClears(n), `sampled level ${n} (${p.type}) drains without boosters`);
}

// --- relief interactions: scenic + extra bay keep phase, hint after phase ---
G.startLevel(45, {relief: 'scenic'});
ok(G.reliefRun.mode === 'scenic' && G.phaseRun && !G.phaseRun.reached,
  'scenic relief keeps the phase preview');
const thScenic = G.phaseRun.phase.threshold;
for (let i = 0; i < thScenic; i++) G.leaveLot(G.buses.find(x => x.st === 'lot'));
ok(G.phaseRun.reached && G.reliefRun.mode === 'scenic',
  'phase transition does not disturb scenic relief mode');
const hintAfter = G.solveReliefHint(null, {limit: 250000, ms: 8000});
ok(['safe', 'dead', 'unknown', 'busy'].includes(hintAfter.status),
  'relief hint solver still answers after Phase 2 (' + hintAfter.status + ')');

// --- win sheet beat + next-level phase preview ---
G.startLevel(45);
for (let i = 0; i < G.phaseRun.phase.threshold; i++) {
  G.leaveLot(G.buses.find(x => x.st === 'lot'));
}
ok(/Phase 2 reached/.test(G.phaseWinHtml()) && /Garage Wave/.test(G.phaseWinHtml()),
  'win sheet phase beat names the reveal and send');
G.startLevel(44);
ok(G.phaseRun === null && els.phase.hidden === true,
  'non-Finale level 44 hides the phase pill');
G.win();
const winHtml = els.mcard.innerHTML || '';
// win() renders through a timeout in the browser; in this harness the modal
// may not have fired, so assert the preview data path directly too.
const nextPhase = G.phaseFor(45);
ok(nextPhase && /Garage Wave/.test(nextPhase.name),
  'next-level preview can name level 45 Phase 2 (Garage Wave)');
if (winHtml) {
  ok(/Phase 2:/.test(winHtml), 'win sheet previews next level Phase 2');
}

// --- local telemetry + merge safety ---
const loop = G.anaExport().loop;
ok(loop.phase && loop.phase.starts >= 1 && loop.phase.reach >= 1 &&
   loop.phase.types && loop.phase.types.garage,
  'local phase telemetry records starts/reach by type');
const merged = G.mergeSave(
  {max: 50, level: 50, coins: 10,
   loop: {phase: {starts: 3, reach: 2, wins: 1, types: {garage: {starts: 3, reach: 2, wins: 1}}}}},
  {max: 50, level: 50, coins: 20,
   loop: {phase: {starts: 1, reach: 1, fails: 2, types: {ferry: {starts: 1, reach: 1, fails: 2}}}}});
ok(merged.coins === 20 && merged.loop.phase.starts === 3 &&
   merged.loop.phase.fails === 2 && merged.loop.phase.types.garage &&
   merged.loop.phase.types.ferry,
  'merge keeps phase telemetry counts by max and unions types, progress intact');

// --- What's New + HUD DOM ---
const mech = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_mech.js'), 'utf8');
ok(/version:'4\.0'/.test(mech) && /Phase Reveal/.test(mech),
  "What's New v4.0 Phase Reveal present");
const head = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_head.html'), 'utf8');
ok(head.includes('id="phase"'), 'HUD has phase pill');

console.log(fails ? `${fails} failed` : 'phase reveal all passed');
process.exit(fails ? 1 : 0);
