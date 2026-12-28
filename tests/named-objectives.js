'use strict';
// Named Objectives: assignment validity/no-repeat, tracking for every family,
// near-miss, stamp/set reward/anti-farm/replay, merge safety, local telemetry,
// and solver evidence that assigned objectives are achievable without boosters
// for levels 41-80 plus sampled later levels. Ferry-slot and chain-timing
// objectives are mechanic-present + tracking-tested; the abstract bay solver
// has no slot identity or boarding clock, so those two are reported as
// tracking-only rather than claimed as solver-proven.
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

// --- family catalogue / rotating groups ---
const families = Object.keys(G.OBJ_FAMILIES);
ok(families.length >= 8, `at least 8 objective families (${families.length})`);
const grouped = G.OBJ_GROUPS.flat();
ok(new Set(grouped).size === grouped.length, 'objective groups are disjoint (no repeat within 3 by construction)');
ok(G.OBJ_GROUPS.every(g => g.some(f => G.OBJ_FAMILIES[f].generic)),
  'every rotating group has a guaranteed generic fallback');
ok(G.objectiveFor(40, {n: 40, buses: [], queue: [], gars: [], bars: [], feats: {}}) === null,
  'no objective before level 41');

// --- solver: find a no-booster winning send sequence that also completes ---
function solveObjective(n, lv, obj) {
  if (obj.family === 'ferry' || obj.family === 'chain' || obj.family === 'gates') return {status: 'tracking-only', nodes: 0};
  const P = G.params(n), bs = lv.buses, N = bs.length;
  G.startLevel(n);
  const C = G.NR * G.NLR;
  const Q = lv.queue.map(q => q.c), LG = lv.queue.map(q => q.lug ? 1 : 0), GP = lv.queue.map(q => q.g || 0);
  const gsz = {}; GP.forEach(g => { if (g) gsz[g] = (gsz[g] || 0) + 1; });
  const mk = seq => { const D = G.drain(P, bs, lv.gars, lv.bars, lv.split, false); for (const id of seq) D.go(bs[id]); return D; };
  const w = b => b.heavy ? 2 : 1, K = G.openSpots(lv);
  const bayOf = b => ({c: b.color, sc: b.sc, left: b.sc !== undefined ? b.cap / 2 : b.cap, left2: b.sc !== undefined ? b.cap / 2 : 0, w: w(b)});
  const roomOf = (x, c) => x.c === c ? x.left : x.sc !== undefined && x.sc === c ? x.left2 : 0;
  const takeOf = (x, c, n) => { if (x.c === c) x.left -= n; else x.left2 -= n; };
  const hiddenIds = bs.filter(b => b.hid).map(b => b.id);
  const garageOf = id => bs[id].gar;

  function absorb(st) {
    let prog = true;
    while (prog) {
      prog = false;
      let seen = 0;
      for (let i = st.qp; i < Q.length && seen < C; i++) {
        if (st.bd[i]) continue;
        seen++;
        const c = Q[i];
        if (LG[i] && !st.fulls) continue;
        if (GP[i]) {
          const g = GP[i], idx = []; let cnt = 0;
          for (let j = st.qp; j < Q.length && cnt < C; j++) {
            if (st.bd[j]) continue;
            cnt++; if (GP[j] === g) idx.push(j);
          }
          if (idx.length < gsz[g]) continue;
          const b = st.bays.find(x => roomOf(x, c) >= idx.length);
          if (!b) continue;
          takeOf(b, c, idx.length);
          idx.forEach(j => { st.bd[j] = 1; if (LG[j]) st.luggage++; });
          st.groupDone++; prog = true; continue;
        }
        const b = st.bays.find(x => roomOf(x, c) > 0);
        if (b) { takeOf(b, c, 1); st.bd[i] = 1; if (LG[i]) st.luggage++; prog = true; }
      }
      while (st.qp < Q.length && st.bd[st.qp]) st.qp++;
      const before = st.bays.length;
      st.bays = st.bays.filter(x => x.left > 0 || x.left2 > 0);
      st.fulls += before - st.bays.length;
    }
    if (obj.family === 'luggage' && st.luggage >= obj.target && !st.eventAt) st.eventAt = st.seq.length;
    if (obj.family === 'group' && st.groupDone >= 1 && !st.eventAt) st.eventAt = st.seq.length;
  }

  function markSends(st, ids) {
    for (const id of ids) {
      const b = bs[id], at = st.seq.length; // seq already includes this send
      if (obj.family === 'paint' && b.pc !== undefined && !st.eventAt) st.eventAt = at;
      if (obj.family === 'limo' && b.color === 10 && !st.eventAt) st.eventAt = at;
      if (obj.family === 'unlock' && b.lock && !st.eventAt) st.eventAt = at;
      if (obj.family === 'heavy' && b.heavy && !st.eventAt) st.eventAt = at;
      if (obj.family === 'lights' && b.lt && !st.eventAt) st.eventAt = at;
      if (obj.family === 'tandem' && b.tan !== undefined && !st.eventAt) st.eventAt = at;
      if (obj.family === 'duo' && b.sc !== undefined) { st.belt++; if (st.belt >= obj.target && !st.eventAt) st.eventAt = at; }
      if (obj.family === 'scattered' && b.tilt) { st.scattered++; if (st.scattered >= obj.target && !st.eventAt) st.eventAt = at; }
      if (b.hid) st.mystery.add(id);
      if (garageOf(id) !== undefined) {
        const g = garageOf(id);
        st.garage[g] = (st.garage[g] || 0) + 1;
        if (obj.family === 'garage' && st.garage[g] >= lv.gars[g].q.length && !st.eventAt) st.eventAt = at;
      }
    }
    if (obj.family === 'split' && !st.eventAt && bs.every(b => b.part !== 1 || st.seq.includes(b.id))) {
      st.eventAt = st.seq.length;
    }
    if (obj.family === 'barrier' && !st.eventAt && lv.bars.length &&
        st.seq.length >= Math.min(...lv.bars.map(b => b.n))) {
      st.eventAt = Math.min(...lv.bars.map(b => b.n));
    }
    if (obj.family === 'mystery') {
      const D = mk(st.seq);
      for (const id of hiddenIds) {
        if (st.seq.includes(id)) st.mystery.add(id);
        else if (D.on.has(id) && !D.locked(bs[id]) && G.canGo(D.eff(bs[id]), D.o, P.cols, P.rows) >= 0) {
          st.mystery.add(id);
        }
      }
      if (st.mystery.size >= obj.target && !st.eventAt) st.eventAt = st.seq.length;
    }
  }

  function objectiveDone(st) {
    switch (obj.family) {
      case 'tidy': case 'cleanstart': case 'noboost': return true; // solver taps only successful sends, no boosters
      case 'par': return st.taps <= obj.target;
      case 'group': return st.groupDone >= 1;
      case 'luggage': return st.luggage >= obj.target && (!obj.deadline || (st.eventAt && st.eventAt <= obj.deadline));
      case 'duo': return st.belt >= obj.target && (!obj.deadline || (st.eventAt && st.eventAt <= obj.deadline));
      case 'scattered': return st.scattered >= obj.target && (!obj.deadline || (st.eventAt && st.eventAt <= obj.deadline));
      case 'mystery': return st.mystery.size >= obj.target && (!obj.deadline || (st.eventAt && st.eventAt <= obj.deadline));
      default: return !!st.eventAt && (!obj.deadline || st.eventAt <= obj.deadline);
    }
  }
  function pruned(st) {
    if (!obj.deadline || st.seq.length <= obj.deadline) return false;
    return !objectiveDone(st);
  }
  function relevance(id) {
    const b = bs[id];
    switch (obj.family) {
      case 'paint': return b.pc !== undefined ? 100 : 0;
      case 'limo': return b.color === 10 ? 100 : 0;
      case 'unlock': return b.lock ? 100 : 0;
      case 'heavy': return b.heavy ? 100 : 0;
      case 'lights': return b.lt ? 100 : 0;
      case 'tandem': return b.tan !== undefined ? 100 : 0;
      case 'duo': return b.sc !== undefined ? 100 : 0;
      case 'scattered': return b.tilt ? 100 : 0;
      case 'garage': return b.gar !== undefined ? 60 : 0;
      case 'split': return b.part === 1 ? 100 : 0;
      case 'mystery': return b.hid ? 80 : 20;
      case 'group': return lv.queue.some(q => q.g !== undefined && q.c === b.color) ? 60 : 0;
      case 'luggage': return lv.queue.some(q => q.lug && q.c === b.color) ? 60 : 0;
      default: return 0;
    }
  }

  const seen = new Set();
  let nodes = 0;
  const LIMIT = +(process.env.OBJ_LIMIT || 1500000);
  function dfs(st) {
    if (++nodes > LIMIT) return null;
    absorb(st);
    if (pruned(st)) return false;
    if (st.seq.length === N && !st.bays.length && st.qp >= Q.length) {
      return objectiveDone(st) ? st.seq : false;
    }
    const used = st.bays.reduce((a, b) => a + b.w, 0);
    if (used >= K) return false;
    const key = st.seq.slice().sort((a, b) => a - b).join(',') + '|' +
      st.bays.map(b => b.c + ':' + b.left + ':' + (b.left2 || 0)).sort().join(',') + '|' + (st.fulls ? 1 : 0) + '|' +
      (st.eventAt ? 1 : 0) + '|' + Math.min(st.luggage, obj.target || 1) + '|' +
      Math.min(st.belt, obj.target || 1) + '|' + st.mystery.size + '|' + st.taps;
    if (seen.has(key)) return false;
    seen.add(key);
    const D = mk(st.seq);
    const win = {}; let cnt = 0;
    for (let i = st.qp; i < Q.length && cnt < C; i++) {
      if (st.bd[i]) continue;
      cnt++; win[Q[i]] = (win[Q[i]] || 0) + 1;
    }
    for (const b of st.bays) { win[b.c] = (win[b.c] || 0) - b.left; if (b.sc !== undefined) win[b.sc] = (win[b.sc] || 0) - b.left2; }
    const can = b => !D.locked(b) && G.canGo(D.eff(b), D.o, P.cols, P.rows) >= 0;
    const opts = [];
    for (const id of D.on) {
      const b = bs[id];
      if (!can(b)) continue;
      if (b.tan !== undefined) {
        const p = bs[b.tan];
        if (!D.on.has(p.id) || D.locked(p)) continue;
        const o2 = D.o.slice();
        G.cellsOf(b).forEach(([x, y]) => o2[y * P.cols + x] = -1);
        if (G.canGo(D.eff(p), o2, P.cols, P.rows) < 0) continue;
        if (used + 2 > K) continue;
        opts.push([id, p.id]); continue;
      }
      if (used + w(b) > K) continue;
      opts.push([id]);
    }
    opts.sort((a, b) =>
      (relevance(b[0]) + (win[bs[b[0]].color] || 0)) -
      (relevance(a[0]) + (win[bs[a[0]].color] || 0)));
    for (const o of opts) {
      const s2 = {
        seq: [...st.seq, ...o],
        bays: st.bays.map(x => ({...x})).concat(o.map(id => bayOf(bs[id]))),
        bd: st.bd.slice(), qp: st.qp, fulls: st.fulls, taps: st.taps + 1,
        eventAt: st.eventAt, groupDone: st.groupDone, luggage: st.luggage,
        belt: st.belt, mystery: new Set(st.mystery), garage: {...st.garage}, scattered: st.scattered,
      };
      markSends(s2, o);
      const r = dfs(s2);
      if (r) return r;
      if (r === null) return null;
    }
    return false;
  }

  const init = {seq: [], bays: [], bd: new Uint8Array(Q.length), qp: 0, fulls: 0,
    taps: 0, eventAt: 0, groupDone: 0, luggage: 0, belt: 0, mystery: new Set(), garage: {}, scattered: 0};
  if (obj.family === 'mystery') markSends(init, []);
  const r = dfs(init);
  return {status: r ? 'proven' : r === null ? 'unknown' : 'not-found', nodes, seq: r || null};
}

// --- assignment validity + solver evidence 41-80 and sampled later ---
const levels = [];
for (let n = 41; n <= 80; n++) levels.push(n);
levels.push(85, 90, 95, 100, 110, 125, 150, 200);
const assigned = [];
let proven = 0, trackingOnly = 0;
for (const n of levels) {
  const lv = G.genLevel(n);
  const obj = G.objectiveFor(n, lv);
  assigned.push(obj);
  ok(!!obj && obj.level === n && obj.name && obj.text.length <= 64,
    `level ${n} objective readable: ${obj ? obj.name + ' · ' + obj.text : 'none'}`);
  ok(G.objectiveAvailable(obj.family, obj.facts),
    `level ${n} ${obj.family} mechanic/state actually present`);
  const fallback = G.OBJ_GROUPS[n % 4].find(f => G.OBJ_FAMILIES[f].generic);
  ok(obj.family === G.objectiveChoiceFor(n) || obj.family === fallback,
    `level ${n} ${obj.family} is deterministic choice or rotating generic fallback`);
  if (obj.role === 'discover') {
    ok(!obj.deadline || ['split', 'unlock', 'barrier', 'lights'].includes(obj.family),
      `level ${n} Discover objective is simple (no spicy deadline)`);
  }
  if (obj.role === 'relief') {
    ok(G.OBJ_FAMILIES[obj.family].generic,
      `level ${n} Relief objective is mastery-focused (${obj.family})`);
  }
  const solved = solveObjective(n, lv, obj);
  if (solved.status === 'proven') proven++;
  else if (solved.status === 'tracking-only') trackingOnly++;
  ok(solved.status === 'proven' || solved.status === 'tracking-only',
    `level ${n} ${obj.family} achievable without boosters (${solved.status}, ${solved.nodes} nodes)`);
}
for (let i = 0; i < assigned.length; i++) {
  for (let j = i + 1; j <= Math.min(i + 3, assigned.length - 1); j++) {
    if (assigned[j].level - assigned[i].level <= 3) {
      ok(assigned[i].family !== assigned[j].family,
        `no family repeat within 3 levels (${assigned[i].level} ${assigned[i].family} vs ${assigned[j].level} ${assigned[j].family})`);
    }
  }
}
console.log(`solver evidence: ${proven} proven, ${trackingOnly} tracking-only (ferry/chain/gates), ${assigned.length} assigned`);
const usedFamilies = new Set(assigned.map(o => o.family));
ok(usedFamilies.size >= 8, `assigned objectives use at least 8 families (${[...usedFamilies].join(', ')})`);

// --- tracking for every family + near-miss ---
function makeRun(family, over = {}) {
  const obj = {level: 41, family, name: G.OBJ_FAMILIES[family].name,
    icon: G.OBJ_FAMILIES[family].icon, role: 'play', district: 'Test',
    setStart: 41, setPos: 1, total: 10, target: 1, deadline: 0, text: 'test', ...over};
  G.objRun = {obj, blocked: 0, taps: 0, sends: 0, boosters: 0, maxChain: 0,
    painted: 0, paintedAt: 0, groupDone: 0, groupBest: 0, groups: {}, splitAt: 0,
    limoAt: 0, ferryParked: 0, ferryFull: 0, luggage: 0, luggageAt: 0, duo: 0,
    duoAt: 0, unlockAt: 0, tandemAt: 0, mystery: {}, garageSent: {},
    garageDoneAt: 0, heavyAt: 0, barrierAt: 0, lightsAt: 0, gate: 0, scattered: 0,
    scatteredAt: 0, cleanBlocked: 0};
  return G.objRun;
}
const bus = over => ({id: 1, color: 1, cap: 8, ...over});

// tidy / par / noboost / cleanstart / chain
let run = makeRun('tidy', {target: 1}); G.objBlocked();
ok(G.objectiveEvaluate(run).complete, 'tidy completes at target blocked taps');
G.objBlocked();
ok(G.objectiveEvaluate(run).near, 'tidy near-miss at target+1');
run = makeRun('par', {target: 12}); for (let i = 0; i < 12; i++) G.objTap();
ok(G.objectiveEvaluate(run).complete, 'par completes at target taps');
G.objTap(); G.objTap();
ok(G.objectiveEvaluate(run).near, 'par near-miss within 2 taps');
run = makeRun('noboost');
ok(G.objectiveEvaluate(run).complete, 'noboost completes with no boosters');
G.objBooster();
ok(G.objectiveEvaluate(run).near, 'noboost near-miss with exactly 1 booster');
run = makeRun('cleanstart', {target: 5});
ok(G.objectiveEvaluate(run).complete, 'cleanstart completes with clean opening');
run.cleanBlocked = 1;
ok(G.objectiveEvaluate(run).near, 'cleanstart near-miss with 1 opening blocked tap');
run = makeRun('chain', {target: 2}); run.maxChain = 1;
ok(G.objectiveEvaluate(run).near, 'chain near-miss at Chain x1');
run.maxChain = 2;
ok(G.objectiveEvaluate(run).complete, 'chain completes at Chain x2');

// mechanic sends
run = makeRun('paint'); G.objSend(bus({pc: 2}));
ok(run.painted === 1 && G.objectiveEvaluate(run).complete, 'paint tracks painted send');
run = makeRun('limo'); G.objSend(bus({color: 10}));
ok(G.objectiveEvaluate(run).complete, 'limo tracks limo send');
run = makeRun('unlock', {deadline: 99}); G.objSend(bus({lock: 3}));
ok(G.objectiveEvaluate(run).complete, 'unlock tracks locked-van send');
run = makeRun('heavy'); G.objSend(bus({heavy: 1}));
ok(G.objectiveEvaluate(run).complete, 'heavy tracks heavy send');
run = makeRun('lights', {deadline: 99}); G.objSend(bus({lt: 1}));
ok(G.objectiveEvaluate(run).complete, 'lights tracks light-vehicle send');
run = makeRun('duo', {target: 2}); G.objSend(bus({sc: 3}));
ok(G.objectiveEvaluate(run).near, 'Split Car near-miss one short');
G.objSend(bus({id: 2, sc: 4}));
ok(G.objectiveEvaluate(run).complete, 'Split Car completes at target Split Cars');
run = makeRun('tandem'); G.objTandem();
ok(G.objectiveEvaluate(run).complete, 'tandem tracks pair send');
run = makeRun('split', {deadline: 99}); G.objSplitOpen();
ok(G.objectiveEvaluate(run).complete, 'split tracks back-lot opening');
run = makeRun('barrier', {deadline: 99}); G.objBarrier();
ok(G.objectiveEvaluate(run).complete, 'barrier tracks barrier lift');
run = makeRun('mystery', {target: 2}); G.objReveal(bus({id: 7, hid: true}));
ok(G.objectiveEvaluate(run).near, 'mystery near-miss one reveal short');
G.objReveal(bus({id: 8, hid: true}));
ok(G.objectiveEvaluate(run).complete, 'mystery completes when all revealed');
run = makeRun('ferry'); G.objParked(bus({slot: 7}));
ok(G.objectiveEvaluate(run).near, 'ferry near-miss when parked on ferry');
run.ferryFull = 1;
ok(G.objectiveEvaluate(run).complete, 'ferry completes on ferry full departure');
run = makeRun('gates', {target: 2}); run.gate = 1;
ok(G.objectiveEvaluate(run).near, 'gates near-miss one rider short');
run.gate = 2;
ok(G.objectiveEvaluate(run).complete, 'gates completes at top-gate rider target');
run = makeRun('scattered', {target: 3});
G.objSend(bus({tilt: true})); G.objSend(bus({id: 2, tilt: true}));
ok(G.objectiveEvaluate(run).near, 'scattered near-miss one vehicle short');
G.objSend(bus({id: 3, tilt: true}));
ok(G.objectiveEvaluate(run).complete, 'scattered completes at 3 scattered sends');

// boarding: group + luggage
run = makeRun('group');
run.groups = {1: {size: 2, byBus: {}, boarded: 0}};
G.objBoard({g: 1, c: 1}, bus({id: 3}));
ok(G.objectiveEvaluate(run).near, 'group near-miss when most of group together');
G.objBoard({g: 1, c: 1}, bus({id: 3}));
ok(G.objectiveEvaluate(run).complete, 'group completes when flag group boards together');
run = makeRun('luggage', {target: 2});
G.objBoard({lug: 1, c: 1}, bus({id: 4}));
ok(G.objectiveEvaluate(run).near, 'luggage near-miss one rider short');
G.objBoard({lug: 1, c: 1}, bus({id: 4}));
ok(G.objectiveEvaluate(run).complete, 'luggage completes when all luggage aboard');

// garage: needs a live lv with gars; use a generated garage level if present
{
  const garageLevel = assigned.find(o => o.facts.garage > 0);
  ok(!!garageLevel, 'sample includes a garage board for garage tracking');
  if (garageLevel) {
    G.startLevel(garageLevel.level);
    const lv = G.lv, g = lv.gars[0];
    run = makeRun('garage');
    for (const id of g.q) G.objSend({id, color: 1, gar: 0});
    ok(G.objectiveEvaluate(run).complete, 'garage completes when a garage is emptied');
  }
}

// deadline near-miss wording is positive
run = makeRun('heavy', {deadline: 5}); run.heavyAt = 7;
{
  const r = G.objectiveEvaluate(run);
  ok(r.near && /So close/.test(r.headline), 'deadline near-miss uses positive wording');
}

// --- stamps, set reward, anti-farm, replay ---
S.obj = {stamps: {41: 1, 42: 1, 43: 1, 44: 1}, sets: {}};
S.coins = 100; S.ch = {};
run = makeRun('tidy', {target: 1}); run.obj.level = 45;
let award = G.awardObjective(45);
ok(award.complete && award.newly && S.obj.stamps[45] === 1, 'completion earns stamp once');
ok(award.set.complete && award.setGrant && S.coins === 110 && !S.ch.pull,
  '5-stamp set grants claim-once +10 coins, no booster');
const coinsAfterSet = S.coins;
award = G.awardObjective(45);
ok(award.already && !award.newly && !award.setGrant && S.coins === coinsAfterSet,
  'replay cannot farm stamp or set reward');
delete S.obj.stamps[45]; delete S.obj.sets[41];
run = makeRun('tidy', {target: 0}); run.blocked = 3; run.obj.level = 45;
award = G.awardObjective(45);
ok(!award.complete && !S.obj.stamps[45], 'missed objective earns no stamp and blocks nothing');
run = makeRun('tidy', {target: 1}); run.obj.level = 45;
award = G.awardObjective(45);
ok(award.complete && award.newly && S.obj.stamps[45] === 1,
  'replay can earn a missed objective stamp later');

// retroactive: past progress does not auto-grant stamps
S.obj = {stamps: {}, sets: {}}; S.max = 80; S.won = {}; for (let n = 41; n < 80; n++) S.won[n] = 1;
ok(G.objectiveSetState(41).stamps === 0, 'past levels are not auto-stamped retroactively');

// --- merge safety: stamps/sets union, existing fields preserved ---
{
  const a = {max: 60, level: 60, coins: 10, sym: false, won: {59: 1},
    mom: {count: 5, total: 5, paidThrough: 5, paused: 1, pauseSeq: 3, pending: {}},
    route: {claims: {45: 1}}, obj: {stamps: {41: 1, 42: 1}, sets: {41: 1}},
    loop: {objectives: {families: {tidy: {starts: 3, wins: 2, complete: 1, near: 1}}, roles: {}, setRewards: 1}}};
  const b = {max: 58, level: 58, coins: 25, sym: true, won: {57: 1},
    mom: {count: 4, total: 4, paidThrough: 4, paused: 0, pauseSeq: 2, pending: {}},
    route: {claims: {50: 1}}, obj: {stamps: {43: 1}, sets: {46: 1}},
    loop: {objectives: {families: {tidy: {starts: 5, wins: 1, complete: 2, near: 0}}, roles: {}, setRewards: 0}}};
  const m = G.mergeSave(a, b);
  ok(m.obj.stamps[41] && m.obj.stamps[42] && m.obj.stamps[43], 'merge unions objective stamps');
  ok(m.obj.sets[41] && m.obj.sets[46], 'merge unions objective set claims');
  ok(m.max === 60 && m.coins === 25 && m.won[59] && m.won[57], 'merge preserves progress/coins/wins');
  ok(m.route.claims[45] && m.route.claims[50], 'merge preserves route claims');
  ok(m.mom.count === 5 && m.mom.paused === 1, 'merge preserves momentum pause sequence');
  ok(m.loop.objectives.families.tidy.starts === 5 &&
     m.loop.objectives.families.tidy.complete === 2 &&
     m.loop.objectives.setRewards === 1,
    'merge keeps max objective telemetry counts');
}

// --- local telemetry by family/role, no Supabase schema change ---
{
  const beforeAnaQ = (S.anaQ || []).length;
  S.loop = {};
  run = makeRun('paint'); run.obj.role = 'twist';
  // loopObjective is exercised through objStart/awardObjective paths
  const lv = G.genLevel(41);
  G.objStart(lv);
  const started = G.objRun.obj;
  award = G.awardObjective(41);
  const exported = G.anaExport();
  ok(exported.loop.objectives.families[started.family].starts >= 1,
    'local telemetry counts objective starts by family');
  ok(exported.loop.objectives.roles[started.role].wins >= 1,
    'local telemetry counts objective wins by role');
  ok((S.anaQ || []).length === beforeAnaQ,
    'objective telemetry does not add Supabase analytics events');
}

// --- copy / HUD / win html ---
{
  const lv = G.genLevel(43), obj = G.objectiveFor(43, lv);
  ok(G.objectiveHudText(obj).includes(obj.name) && G.objectiveHudText(obj).includes('Set '),
    'HUD text names objective and set progress');
  run = makeRun(obj.family, {target: obj.target, deadline: obj.deadline});
  run.obj = obj;
  const html = G.objectiveWinHtml(G.awardObjective(43));
  ok(html.includes('Objective') && html.includes('Set 41-45'),
    'win html shows objective result and set progress');
  const mech = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_mech.js'), 'utf8');
  const archive = fs.readFileSync(path.join(__dirname, '..', 'WHATS-NEW-ARCHIVE.md'), 'utf8');
  ok(/## v3\.7 /.test(archive) && /Named Objectives/.test(archive), "What's New v3.7 archived");
  const head = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_head.html'), 'utf8');
  ok(head.includes('id="obj"') && head.includes('.objwin'),
    'goal chip element restored in gameplay HUD (Dec 27, icon+numbers only); win card markup/CSS present');
}

console.log(fails ? fails + ' failed' : 'named objectives all passed');
process.exit(fails ? 1 : 0);
