// Pull replaces Sort (v5.54): inventory converts 1-for-1, tap Pull then
// tap a bay car, matching riders board that car first, payment only on use.
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
function loadGame(store) {
  const noop = () => {}, ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; }});
  const handlers = {}, els = {};
  const el = id => ({id, style: {}, classList: {add: noop, remove: noop, toggle: noop}, setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; }, set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => null, hidden: true, textContent: '', innerHTML: '', dataset: {}, getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0});
  global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'), addEventListener: noop, hidden: false, body: {appendChild: noop}};
  global.window = global; global.matchMedia = () => ({matches: false});
  global.localStorage = {getItem: k => (store && store[k]) || null, setItem: (k, v) => { if (store) store[k] = String(v); }, removeItem: noop};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
  global.addEventListener = noop; let raf = null; global.requestAnimationFrame = f => { raf = f; };
  let T = 0; global.performance = {now: () => T};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  const timers = []; global.setTimeout = (f, ms) => { timers.push([T + ms, f]); return timers.length; }; global.clearTimeout = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  const step = ms => { for (let t = 0; t < ms; t += 16) { T += 16; const f = raf; raf = null; if (f) f(T);
    for (const x of timers.slice()) if (x[0] <= T) { timers.splice(timers.indexOf(x), 1); x[1](); } } };
  return {G: window.__p2, els, step};
}

// 1. a pre-Pull save: 8 Sort becomes 8 Pull, nothing else moves
{
  const store = {parkle2: JSON.stringify({level: 30, max: 30, coins: 777, ch: {sort: 8, lift: 2},
    deal: {day: '2026-12-22', t: 'pack', k: 'sort', sold: 0}})};
  const {G} = loadGame(store), S = G.save;
  ok(S.ch.pull === 8 && S.ch.sort === 0 && S.ch.lift === 2 && S.coins === 777 && S.max === 30,
    '8 Sort became 8 Pull, coins/level/other boosters kept');
  ok(S.deal.k === 'pull', 'saved Sort daily deal became a Pull deal');
  const m = G.mergeSave({max: 30, ch: {pull: 5, sort: 0}, pullSeq: 1}, {max: 31, ch: {sort: 8}});
  ok(m.ch.pull === 8 && m.ch.sort === 0, 'old copy merges Sort as Pull without double-counting');
}

// 2. in a level: no bay car yet, no charge; one bay car, Pull applies
{
  const {G, els, step} = loadGame(null), S = G.save;
  S.max = 30; S.coins = 100; S.ch.pull = 2;
  G.startLevel(29); step(2000);
  G.boost(2);
  ok(S.ch.pull === 2 && S.coins === 100, 'Pull with nothing parked charges nothing');
  const b = G.buses.find(x => x.st === 'lot' && G.canTap(x));
  ok(!!b, 'found a sendable car');
  G.busTap(b.id);
  for (let t = 0; t < 200 && b.st !== 'park'; t++) step(100);
  ok(b.st === 'park', 'car parked in a bay');
  const before = b.res;
  G.boost(2); // one eligible bay car: applies right away
  ok(S.ch.pull === 1 && S.coins === 100, 'Pull spent one saved Pull, no coins');
  ok(b.res > before, 'matching riders pulled to that car (' + before + ' -> ' + b.res + ')');
  for (let t = 0; t < 300 && b.load <= before; t++) step(100);
  ok(b.load > before, 'pulled riders walk to and board the car (load ' + b.load + ')');
  G.barKey = ''; G.updateBar();
  ok(/Pull/.test(els.b2.innerHTML) && !/Sort/.test(els.b2.innerHTML), 'booster bar shows Pull, not Sort');
}

// 3. several bay cars: Pull waits for the tap, cancel is free
{
  const {G, step} = loadGame(null), S = G.save;
  S.max = 30; S.coins = 100; S.ch.pull = 3;
  G.startLevel(29); step(2000);
  const parked = [];
  for (let n = 0; n < 2; n++) {
    const b = G.buses.find(x => x.st === 'lot' && G.canTap(x) && !parked.includes(x));
    if (!b) break;
    G.busTap(b.id); parked.push(b);
  }
  for (let t = 0; t < 200 && parked.some(b => b.st === 'drive'); t++) step(100);
  const inBays = G.slots.filter(sl => sl.bus >= 0 && G.buses[sl.bus].st === 'park');
  if (inBays.length >= 2 && G.pullTargets().length >= 2) {
    G.boost(2);
    ok(G.pullPick === true && S.ch.pull === 3, 'several bay cars: Pull waits for a tap, no charge yet');
    G.boost(2);
    ok(G.pullPick === false && S.ch.pull === 3, 'tapping Pull again cancels free');
    G.boost(2);
    const target = G.pullTargets()[0], tb = G.buses[G.slots[target].bus];
    ok(G.applyPull(target) === true && S.ch.pull === 2, 'tapping a bay car applies Pull to that car');
    ok(tb.res > 0, 'that car\'s riders were pulled (res ' + tb.res + ')');
  } else {
    console.log('skip multi-bay pick (only ' + inBays.length + ' parked)');
  }
}

console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
