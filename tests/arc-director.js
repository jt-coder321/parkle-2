'use strict';
// Arc Director + win-screen preview + local loop telemetry.
// Levels 41-60: label-only arcs over unchanged hand-set boards (hash-proven).
// Levels 61+: Discover/Play/Twist/Relief/Finale authored generator arcs.
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let fail = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fail++; };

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
  global.innerWidth = 412;
  global.innerHeight = 915;
  global.devicePixelRatio = 2.6;
  global.addEventListener = noop;
  global.requestAnimationFrame = noop;
  global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0;
  global.clearTimeout = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return window.__p2;
}

const G = loadGame();

// Hand-set era: generator arc starts at 61; labels start at 41.
ok(G.arcFor(60) === null && G.arcFor(61).role === 'discover', 'generator arc starts at level 61');
ok(G.arcLabelFor(40) === null && G.arcLabelFor(41).role === 'discover', 'arc labels start at level 41');
ok(G.tierOf(60) === 'x' && G.feats(60).gar === 2 && G.feats(60).lt === 3, 'level 60 hand config unchanged');
ok(G.previewFor(41).focus === 'Scattered Lost & Found' && G.previewFor(41).beat === 'New arc begins',
  'level 40 win preview names level 41 arc focus');
ok(G.previewFor(61).focus === 'Market Morning', 'level 60 win preview names level 61 focus');

// Levels 41-60 labels are honest to hand tier: stop 4 is Build-Up, never Relief.
const handExpected = [
  [41,'discover','e','Scattered Lost & Found','Harbor Market'],[42,'play','e','Paint & Locks','Harbor Market'],
  [43,'twist','m','Heavy Ferry','Harbor Market'],[44,'buildup','m','Tour Gate','Harbor Market'],
  [45,'finale','h','Split Garage Rush','Harbor Market'],[46,'discover','m','Limo Tour Scatter','Signal Yards'],
  [47,'play','m','Tandem Lights','Signal Yards'],[48,'twist','e','Split Lost & Found','Signal Yards'],
  [49,'buildup','h','Heavy Paint Garage','Signal Yards'],[50,'gate','x','Locked Garage Gate','Signal Yards'],
  [51,'discover','e','Ferry Tour Gate','Ferry Yards'],[52,'play','e','Locked Scatter','Ferry Yards'],
  [53,'twist','m','Split Lights','Ferry Yards'],[54,'buildup','m','Heavy Tandem','Ferry Yards'],
  [55,'finale','h','Paint Garages','Ferry Yards'],[56,'discover','e','Ferry Lost & Found','Grand Terminus'],
  [57,'play','m','Mystery Limo Scatter','Grand Terminus'],[58,'twist','e','Split Tandem Lights','Grand Terminus'],
  [59,'buildup','h','Heavy Split Barriers','Grand Terminus'],[60,'gate','x','Grand Garage Gate','Grand Terminus'],
];
for (const [n, role, tier, focus, district] of handExpected) {
  const a = G.arcLabelFor(n), p = G.previewFor(n);
  ok(G.arcFor(n) === null && a.hand && a.role === role && a.tier === tier && a.focus === focus &&
     a.district === district && a.pos === ((n - 41) % 5) + 1, `level ${n} label ${role} · ${focus}`);
  ok(p.role === role && p.focus === focus && p.district === district && p.pos === a.pos,
    `level ${n} preview matches hand arc label`);
}
// Freeze the currently shipped hand board geometry/params (arc metadata excluded).
// The old a57d80c hashes predated approved Split Cars and subsequent placement/rider changes.
// The recovery patch does not alter p_game1.js or board generation.
function canonical(v) {
  if (typeof v === 'number') return Number.isInteger(v) ? v : +v.toFixed(6);
  if (Array.isArray(v)) return v.map(canonical);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]));
  return v;
}
const boardHash = n => {
  const lv = G.genLevel(n), p = G.params(n);
  const {arc, ...params} = p; const {arc: la, ...level} = lv;
  return crypto.createHash('sha256').update(JSON.stringify(canonical({level, params}))).digest('hex').slice(0, 16);
};
const handHashes = {"41":"c430dd88ac245acc","42":"7fb2ecec63ff2232","43":"c0485d9ff4271c9f","44":"94570bfb701b70ab","45":"4d9b9bca3c5920f5","46":"75ae29bcaff13adb","47":"4db6003f52ce86f2","48":"9aca5464ad2efff6","49":"52368e1b9516cd7b","50":"ab5e9ce56c11d5c8","51":"5158cb6fed00d4c7","52":"702e82b5033d8ab8","53":"433040637d1eccfb","54":"58a1ae7d92581446","55":"513f9dbc27d90696","56":"8d41aa6a9617cac9","57":"fa957626e20d76ae","58":"f57ff68c6f458a81","59":"ef14cf0255561264","60":"66c2aeddf8c597f1"}; // Verified current main 40ef4dad, after approved Split Car and placement updates.
if (process.env.PRINT_HASHES) { const o = {}; for (let n = 41; n <= 60; n++) o[n] = boardHash(n); console.log(JSON.stringify(o)); }
for (let n = 41; n <= 60; n++) {
  ok(!G.genLevel(n).buses.some(b => b.belt), `level ${n} never resurrects obsolete belt cars`);
  ok(boardHash(n) === handHashes[n], `level ${n} hand board/params match pinned shipped baseline`);
}

// Research prototype 61-80: roles, gates, named combos.
const expected = [
  [61,'discover','Market Morning'],[62,'play','Tour Group'],[63,'twist','Paint Party'],
  [64,'relief','Chain Lane'],[65,'finale','Market Rush'],[66,'discover','Split Cars'],
  [67,'play','Locked Split'],[68,'twist','Split Shift'],[69,'relief','Limo Parade'],
  [70,'gate','Splitworks Gate'],[71,'discover','Ferry Dock'],[72,'play','Mystery Pier'],
  [73,'twist','Tandem Pier'],[74,'relief','Heavy Haul'],[75,'finale','Pier Finale'],
  [76,'discover','Lost & Found'],[77,'play','Smooth Turns'],[78,'twist','Scattered Streets'],
  [79,'relief','Bonus Breather'],[80,'gate','Old Town Gate'],
];
for (const [n, role, focus] of expected) {
  const a = G.arcFor(n), p = G.previewFor(n), params = G.params(n), feats = G.feats(n);
  ok(a.role === role && a.focus === focus, `level ${n} ${role} · ${focus}`);
  ok(p.role === role && p.focus === focus && p.district === a.district, `level ${n} preview matches director`);
  // from level 50 difficulty rises every 2 levels, so colors and vehicle targets start at the director's and grow from there
  ok(params.arc && params.arc.focus === focus && params.nc >= a.nc && params.nc <= 8 && params.minBus >= a.minBus,
    `level ${n} params come from director`);
  for (const [k, v] of Object.entries(a.feats)) {
    ok(feats[k] === v, `level ${n} feature ${k}=${v}`);
  }
}

// Difficulty sawtooth targets and generous relief/discover constraints.
ok(G.arcFor(64).target > G.arcFor(63).target && G.arcFor(63).target > G.arcFor(65).target,
  'relief target easier than twist easier than finale');
ok(G.params(64).minBus < G.params(65).minBus && G.params(64).K === 4 && G.params(65).K === 4,
  'relief is smaller; open spots are never the difficulty lever in levels 1-100');
ok(G.arcFor(70).tier === 'x' && G.arcFor(75).tier === 'h' && G.arcFor(80).tier === 'x',
  'gates are super-hard, arc finale is hard');

// Anti-repeat: no identical role+combo+focus back to back, families rotate.
let antiRepeat = true;
for (let n = 62; n <= 240; n++) {
  const a = G.arcFor(n - 1), b = G.arcFor(n);
  const key = x => [x.role, x.focus, JSON.stringify(x.feats)].join('|');
  if (key(a) === key(b)) antiRepeat = false;
}
ok(antiRepeat, 'no identical role+combo+focus in consecutive levels 61-240');
ok(G.arcFor(61).district === 'Market' && G.arcFor(66).district === 'Splitworks' &&
   G.arcFor(71).district === 'Ferry Pier' && G.arcFor(76).district === 'Old Town',
  'combo families rotate every arc');

// Generated levels carry the authored focus features that the generator can guarantee.
// (Paint/tandem/heavy can be dropped by the solver fallback, so assert the board-level
// structures that must exist: garages, Split Cars, split, ferry slot feature, tilt.)
for (const n of [61, 62, 65, 66, 67, 68, 70, 71, 72, 75, 78]) {
  const lv = G.genLevel(n);
  ok(lv.arc && lv.arc.focus === G.arcFor(n).focus, `generated level ${n} carries arc metadata`);
}
ok(G.genLevel(61).gars.length >= 1, 'level 61 generated with garage');
// Market Rush keeps garage+paint+tourists; gar:2 made the no-booster solver fail L65.
ok(G.genLevel(66).buses.some(b => b.sc !== undefined) && !G.genLevel(66).buses.some(b => b.belt), 'level 66 generated with Split Cars, no belt');
ok(!!G.genLevel(68).split, 'level 68 generated split');
ok(G.genLevel(71).feats.ferry === 1 && G.genLevel(71).beach, 'level 71 ferry pier beach');
ok(G.genLevel(78).tilt, 'level 78 generated tilted/scattered');

// Local loop telemetry: counting, buckets, quit inference, merge safety.
function loadSound(store) {
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_sound.js'), 'utf8');
  const a = src.indexOf('let save='), b = src.indexOf('// ===== sound');
  const ctx = {
    console,
    localStorage: {
      getItem: k => store[k] ?? null,
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; },
    },
    window: {}, navigator: {}, setTimeout,
  };
  vm.createContext(ctx);
  vm.runInContext(src.slice(a, b) +
    ';this.save=save;this.mergeSave=mergeSave;this.anaStart=anaStart;this.anaEnd=anaEnd;' +
    'this.loopWin=loopWin;this.loopNext=loopNext;this.loopExport=loopExport;this.anaExport=anaExport;', ctx);
  return ctx;
}

const store = {};
let ctx = loadSound(store);
ctx.anaStart(44);            // hand-arc build-up start
ctx.anaStart(63);            // twist start
ctx.anaStart(63);            // restart after moves? moves=0, so just another start
ctx.anaEnd('win', 42);
ctx.loopWin(63);
let loop = ctx.loopExport();
ok(loop.wins === 1 && loop.pending && loop.pending.level === 63 && loop.pending.role === 'twist',
  'win creates pending open loop');
ok(loop.roles.twist.starts === 2 && loop.roles.twist.wins === 1, 'role starts/wins counted');
ok(loop.roles.buildup.starts === 1, 'hand-arc build-up role counted from level 41');
ctx.loopNext(3200);
loop = ctx.loopExport();
ok(loop.next === 1 && loop.winToNext === 1 && loop.nextTapBuckets['2to5'] === 1 && !loop.pending,
  'Next tap converts and buckets timing');
ok(ctx.anaExport().loop.winToNext === 1, 'analytics export includes loop summary');

// Quit-after-win inferred once on next boot, never double-counted.
ctx.loopWin(64);
store.parkle2 = JSON.stringify(ctx.save);
ctx = loadSound(store);
loop = ctx.loopExport();
ok(loop.quitAfterWin === 1 && !loop.pending, 'pending win on boot counts quit-after-win once');
store.parkle2 = JSON.stringify(ctx.save);
ctx = loadSound(store);
ok(ctx.loopExport().quitAfterWin === 1, 'quit-after-win is not double-counted');

// Merge: larger counts survive; a copy that tapped Next prevents false quit.
const a = JSON.parse(JSON.stringify(ctx.save));
const b = JSON.parse(JSON.stringify(ctx.save));
b.loop.wins = 9; b.loop.next = 8; b.loop.winSeq = 9; b.loop.nextSeq = 9; b.loop.quitSeq = 0;
const merged = ctx.mergeSave(a, b);
ok(merged.loop.wins === 9 && merged.loop.next === 8 && merged.loop.winSeq === 9,
  'merge keeps larger loop counts');
store.parkle2 = JSON.stringify(merged);
ctx = loadSound(store);
ok(ctx.loopExport().quitAfterWin === 1, 'merged Next sequence prevents false quit');

console.log(fail ? `${fail} failed` : 'arc director all passed');
process.exit(fail ? 1 : 0);
