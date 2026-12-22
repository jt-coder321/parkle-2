'use strict';
// Deterministic level-structure snapshots. This does not prove winnability (checkall does);
// it catches accidental generation/layout/count/feature drift on selected levels.
// Intentional update: node tests/level-snapshots.js --update
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const LEVELS = [1, 4, 9, 18, 29, 60, 130, 300, 301, 310, 400, 500, 501, 700, 1000];
const SNAPSHOT_PATH = path.join(__dirname, 'level-snapshots.json');
const update = process.argv.includes('--update');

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

function canonical(value) {
  if (typeof value === 'number') return Number.isInteger(value) ? value : +value.toFixed(6);
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  }
  return value;
}

function hash(value) {
  return crypto.createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
}

function counts(values) {
  const out = {};
  for (const v of values) out[v] = (out[v] || 0) + 1;
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => String(a).localeCompare(String(b), undefined, {numeric: true})));
}

function snapshotLevel(G, n) {
  const lv = G.genLevel(n);
  const again = G.genLevel(n);
  const params = G.params(n);
  const structureHash = hash({level: lv, params});
  if (structureHash !== hash({level: again, params: G.params(n)})) {
    throw new Error(`level ${n} generation is not deterministic`);
  }
  const queueRuns = [];
  for (const q of lv.queue) {
    const last = queueRuns[queueRuns.length - 1];
    if (last && last.c === q.c && last.f === (q.f || 0) && last.g === (q.g || 0) && last.lug === !!q.lug) last.n++;
    else queueRuns.push({c: q.c, f: q.f || 0, g: q.g || 0, lug: !!q.lug, n: 1});
  }
  return {
    level: n,
    hash: structureHash,
    tier: lv.tier,
    hard: !!lv.hard,
    super: !!lv.super,
    shape: lv.shape && lv.shape.k || null,
    cols: lv.cols,
    rows: lv.rows,
    colors: params.nc,
    openSpots: G.openSpots(lv),
    params: {
      density: +params.dens.toFixed(4),
      minBlocked: +params.minBlocked.toFixed(4),
      minBus: params.minBus,
      riderMin: params.rmin,
      riderMax: params.rmax,
      feeders: params.nf,
      lanes: params.nl,
      style: params.style || null,
      tilt: !!params.tilt,
      beach: !!params.beach,
    },
    vehicles: lv.buses.length,
    riders: lv.queue.length,
    capacity: lv.buses.reduce((sum, b) => sum + b.cap, 0),
    vehicleColors: counts(lv.buses.map(b => b.color)),
    vehicleLengths: counts(lv.buses.map(b => b.len)),
    riderColors: counts(lv.queue.map(q => q.c)),
    queueRuns: queueRuns.length,
    garages: lv.gars.length,
    barriers: lv.bars.length,
    split: !!lv.split,
    features: canonical(lv.feats),
  };
}

const G = loadGame();
const actual = {
  version: 1,
  note: 'Update only for intentional generation/layout/mechanic changes: node tests/level-snapshots.js --update',
  levels: LEVELS.map(n => snapshotLevel(G, n)),
};

if (update) {
  fs.writeFileSync(SNAPSHOT_PATH, JSON.stringify(actual, null, 2) + '\n');
  console.log(`updated ${path.relative(process.cwd(), SNAPSHOT_PATH)} (${LEVELS.length} levels)`);
  process.exit(0);
}

if (!fs.existsSync(SNAPSHOT_PATH)) {
  console.error('FAIL level snapshot file missing; run node tests/level-snapshots.js --update');
  process.exit(1);
}
const expected = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
let fail = 0;
for (const level of actual.levels) {
  const exp = expected.levels && expected.levels.find(x => x.level === level.level);
  if (exp && JSON.stringify(exp) === JSON.stringify(level)) {
    console.log(`ok   level ${level.level} snapshot ${level.hash.slice(0, 12)} (${level.vehicles} vehicles, ${level.riders} riders)`);
  } else {
    fail++;
    console.error(`FAIL level ${level.level} snapshot drift`);
    console.error('  expected:', JSON.stringify(exp));
    console.error('  actual:  ', JSON.stringify(level));
  }
}
if (!expected.levels || expected.levels.length !== LEVELS.length) {
  fail++;
  console.error('FAIL level snapshot count changed');
}
console.log(fail ? `${fail} failed` : 'level snapshots all passed');
process.exit(fail ? 1 : 0);
