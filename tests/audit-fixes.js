'use strict';
// Audit top-risk fixes: multi-tab save merge-on-write + gated spare,
// reserve-first bay planning (heavy/tandem all-or-nothing), Rescue
// identity/occupancy/no-charge, dead-end useful-action check, hint honesty.
const fs = require('fs');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// ---------- save: boot the real p_sound save code ----------
const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_sound.js'), 'utf8');
const saveCode = code.slice(code.indexOf('let save='), code.indexOf('let anaRun='));
function bootSave(store) {
  const handlers = {};
  const ls = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; },
  };
  const win = {addEventListener: (t, f) => { handlers[t] = f; }};
  const fn = new Function('localStorage', 'window', 'navigator',
    saveCode + '\nreturn {get save(){return save}, persist, writeSave, mergeSave};');
  const api = fn(ls, win, {});
  api.handlers = handlers;
  return api;
}
const J = o => JSON.stringify(o);

// stale tab: stored main advanced after boot; persist must merge, not clobber
{
  const store = {parkle2: J({v: 1, level: 50, max: 50, coins: 100, won: {49: 1}, updatedAt: 1000})};
  const a = bootSave(store);
  store.parkle2 = J({v: 1, level: 60, max: 60, coins: 90, won: {49: 1, 59: 1}, updatedAt: 2000});
  a.save.coins = 95; // stale tab spent 5
  a.persist();
  const out = JSON.parse(store.parkle2);
  ok(out.max === 60 && out.won[59] === 1 && out.won[49] === 1,
    'stale tab persist merges newer progress instead of overwriting it');
}
// spend not resurrected by spare: prev is the prior state, main is newer
{
  const store = {
    parkle2: J({v: 1, level: 12, max: 12, coins: 10, won: {11: 1}, updatedAt: 2000}),
    'parkle2.prev': J({v: 1, level: 12, max: 12, coins: 100, won: {11: 1}, updatedAt: 1000}),
  };
  const a = bootSave(store);
  ok(a.save.coins === 10, 'spare merge is gated: a coin spend is not refunded on reload');
}
// further spare recovered: main readable but behind prev (stale overwrite)
{
  const store = {
    parkle2: J({v: 1, level: 40, max: 40, coins: 50, won: {39: 1}, updatedAt: 3000}),
    'parkle2.prev': J({v: 1, level: 55, max: 55, coins: 40, won: {39: 1, 54: 1}, updatedAt: 2000}),
  };
  const a = bootSave(store);
  ok(a.save.max === 55 && a.save.won[54] === 1,
    'further spare copy is merged on load even when main is readable');
}
// storage event merges live
{
  const store = {parkle2: J({v: 1, level: 20, max: 20, coins: 30, won: {}, updatedAt: 1000})};
  const a = bootSave(store);
  a.handlers.storage({key: 'parkle2',
    newValue: J({v: 1, level: 25, max: 25, coins: 20, won: {24: 1}, updatedAt: 2000})});
  ok(a.save.max === 25 && a.save.won[24] === 1, 'storage event merges the other tab live');
}
// import consumed only after a durable write
{
  const store = {
    parkle2: J({v: 1, level: 5, max: 5, coins: 10, won: {}, updatedAt: 1000}),
    'parkle2.import': J({v: 1, level: 30, max: 30, coins: 10, won: {29: 1}, updatedAt: 900}),
  };
  const a = bootSave(store);
  ok(a.save.max === 30 && 'parkle2.import' in store,
    'import merges at boot but is not consumed before a durable write');
  a.persist();
  ok(!('parkle2.import' in store) && JSON.parse(store.parkle2).max === 30,
    'import is consumed after the merged save is written');
}

// ---------- game ----------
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
  global.localStorage = {getItem: () => null, setItem: noop, removeItem: noop};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
  global.addEventListener = noop; global.requestAnimationFrame = noop;
  global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return window.__p2;
}
const G = loadGame();

// heavy with 2 free grey bays that cannot be made adjacent: no plan, no send,
// zero mutation (the old code cleared the lot cells and counted a departure)
{
  G.startLevel(50);
  const b = G.buses.find(x => x.st === 'lot');
  b.heavy = true;
  const parked = G.buses.filter(x => x !== b && x.st === 'lot').slice(0, 5);
  G.slots.forEach((sl, i) => { sl.open = true; sl.k = i === 0 ? 'vip' : 'open'; sl.bus = -1; });
  [2, 4, 5, 6, 7].forEach((si, k) => {
    const v = parked[k]; v.st = 'park'; v.slot = si; v.slot2 = 90 + si; // unslideable
    G.slots[si].bus = v.id;
  });
  const dep0 = G.dep, occ0 = G.occ.slice();
  ok(G.planBay(b) === null && !G.bayFree(b),
    'heavy: 2 free bays that cannot pair = no bay (shared predicate)');
  ok(G.sendOff(b, 0) === false && b.st === 'lot' && G.dep === dep0 &&
     G.occ.every((v, i) => v === occ0[i]),
    'failed send is a true no-op: vehicle, cells and departure count untouched');
}
// tandem plans both reservations or neither
{
  G.startLevel(28);
  const a = G.buses.find(x => x.st === 'lot' && G.pathCheck(x).ok);
  const c = G.buses.find(x => x !== a && x.st === 'lot');
  a.tan = c.id; c.tan = a.id; a.heavy = true; c.heavy = true;
  G.slots.forEach((sl, i) => { sl.open = true; sl.k = i === 0 ? 'vip' : 'open'; sl.bus = -1; });
  const others = G.buses.filter(x => x !== a && x !== c && x.st === 'lot').slice(0, 4);
  [2, 4, 6, 7].forEach((si, k) => {
    const v = others[k]; if (!v) return;
    v.st = 'park'; v.slot = si; v.slot2 = 90 + si; G.slots[si].bus = v.id;
  });
  const r = G.tandemGo(a);
  ok(!r || !r.a, 'tandem heavy+heavy without two pairs does not half-send');
  ok(a.st === 'lot' && c.st === 'lot', 'both tandem vehicles stay in the lot');
}
// Rescue: exact riders back, no unlock charge when no locked bay exists
{
  G.startLevel(43);
  const b = G.buses.find(x => x.st === 'lot');
  G.slots.forEach((sl, i) => { sl.open = true; sl.k = i === 0 ? 'vip' : 'open'; sl.bus = -1; });
  G.occ.forEach((v, i) => { if (v === b.id) G.occ[i] = -1; }); // leaveLot cleared its cells
  b.st = 'park'; b.slot = 3; delete b.slot2; G.slots[3].bus = b.id;
  b.load = 2; b.res = 2;
  b.boarded = [{c: b.color, g: 7, j: 0.5}, {c: b.color, lug: 1, j: 0.6}];
  G.coins = 500;
  const coins0 = G.coins;
  G.lose();
  G.rescue();
  const front = G.feeders[0].q.slice(0, 2);
  ok(front.length === 2 && front.some(q => q.g === 7) && front.some(q => q.lug === 1),
    'Rescue returns the exact boarded riders (group + luggage identity kept)');
  ok(G.coins < coins0 && G.slots.every(sl => sl.open),
    'Rescue with no locked bay still rescues (charge is for the clear)');
  const coins1 = G.coins;
  G.lose();
  G.rescue(); // nothing parked, no locked bay: must not charge
  ok(G.coins === coins1, 'Rescue with nothing to do does not charge');
}
// dead end: free bay but no useful move must lose, not soft-lock forever
{
  G.save.rel = {lv: {}, scenic: {}, bay: {}};
  G.startLevel(44);
  G.save.coins = 0; G.save.ch = {};
  G.buses.forEach(x => { x.st = 'gone'; });
  const b = G.buses[0]; b.st = 'lot'; b.lock = 999; // cannot move
  G.slots.forEach((sl, i) => { sl.open = true; sl.k = i === 0 ? 'vip' : 'open'; sl.bus = -1; });
  G.feeders.forEach(F => { F.q = []; });
  G.ring.fill(null); G.ring[0] = {c: 0, seq: 1, j: 0.5}; G.ringN = 1;
  G.checkEnd(0.6); G.checkEnd(0.6);
  ok(G.state === 'lost', 'free bay + no useful move = dead end, not a soft-lock');
}
// hint honesty on wave levels
{
  G.startLevel(100);
  ok(G.solveReliefHint().status === 'unknown',
    'wave pending: hint reports unknown instead of a false proof');
}

console.log(fails ? `\naudit-fixes: ${fails} FAIL` : '\naudit-fixes: all passed');
process.exit(fails ? 1 : 0);
