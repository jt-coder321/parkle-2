'use strict';
// Endless bot simulation (manual/verification tool, not an enforced suite).
//   node tests/endless-sim.js <skill> <start> <count> <outfile> [seedBase] [capSecs]
// skill: casual | fast | elite. Bot taps sendable lot cars whose color is
// queued, at a skill reaction interval, stepping the REAL engine update()
// (no render). Appends one JSON line per run to <outfile>.
const fs = require('fs'), path = require('path');
const [skill, startS, countS, outfile, seedBaseS, capS] = process.argv.slice(2);
const start = +startS || 0, count = +countS || 1, seedBase = +(seedBaseS || 1000);
const CAP = +(capS || process.env.CAP || 1500);
const SKILLS = {
  casual: {react: 0.95, err: 0.15, taps: 1},
  fast: {react: 0.45, err: 0.05, taps: 1},
  elite: {react: 0.18, err: 0.0, taps: 1},
};
const SK = SKILLS[skill];
if (!SK) { console.error('bad skill'); process.exit(2); }
const BOT_MODE = process.env.BOT || 'ring';

const noop = () => {};
const ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? () => ({width: 100}) : (k in t ? t[k] : noop),
  set: (t, k, v) => { t[k] = v; return true; }});
const els = {};
const el = id => ({id, style: {}, dataset: {}, hidden: true, textContent: '', innerHTML: '', width: 0, height: 0,
  classList: {add: noop, remove: noop, toggle: noop, contains: () => false},
  setAttribute: noop, removeAttribute: noop, addEventListener: noop, appendChild: noop,
  querySelector: () => ({focus: noop, hidden: true, classList: {add: noop, toggle: noop}, setAttribute: noop, removeAttribute: noop}),
  querySelectorAll: () => [], getContext: () => ctxP, toDataURL: () => 'data:'});
global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'),
  addEventListener: noop, hidden: false, body: {appendChild: noop, style: {}},
  documentElement: {style: {setProperty: noop}}, querySelectorAll: () => [], querySelector: () => null};
global.window = global; global.matchMedia = () => ({matches: false});
const store = {};
global.localStorage = {getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k]};
global.innerWidth = 390; global.innerHeight = 844; global.devicePixelRatio = 1;
global.addEventListener = noop; global.requestAnimationFrame = noop; global.performance = {now: () => 0};
Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
global.setTimeout = () => 0; global.clearTimeout = noop; global.setInterval = () => 0; global.clearInterval = noop;
delete global.__p2;
eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
const G = window.__p2;

function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function runOnce(seed, rng) {
  G.startEndless(seed);
  const E = G.END, cols = G.lv.cols;
  const DT = 0.04;
  let t = 0, sinceTap = 0, stuck = 0, sampleT = 0, tapCool = 0;
  let maxQueue = 0, maxLot = 0, maxLv = 1, lateViol = 0, lateWaits = 0, preBlockMax = 0, minLot = 99;
  const lateSince = new Map();
  const fb0 = G.DROP_STATS ? null : null;
  const fall0 = (() => { try { return G.DROP_STATS.fallback; } catch (e) { return 0; } })();
  while (t < CAP && !E.over) {
    G.update(DT);
    t += DT; sinceTap += DT; tapCool -= DT;
    if (t > 2.5 && sinceTap >= SK.react && tapCool <= 0) { // watch the board settle first, like a human
      sinceTap = 0;
      let tapped = 0;
      for (let k = 0; k < SK.taps; k++) {
        if (G.freeSlot() < 0) break;
        // Availability: riders of a color that can actually reach a bay
        // soon = on the ring (x2) or at the front of a feeder line.
        // Competent play never parks a car whose riders are unavailable.
        const ringC = new Map(), frontC = new Map(), feedC = new Map(), committed = new Map();
        for (const q of G.ring) if (q) ringC.set(q.c, (ringC.get(q.c) || 0) + 1);
        for (const F of G.feeders) { let n = 0; for (const q of F.q) { if (q.wk !== undefined) continue; feedC.set(q.c, (feedC.get(q.c) || 0) + 1); if (n++ < 6) frontC.set(q.c, (frontC.get(q.c) || 0) + 1); } }
        for (const b of G.buses) if (b.st === 'park' || b.st === 'drive' || b.st === 'back') committed.set(b.color, (committed.get(b.color) || 0) + (b.cap - (b.load || 0)));
        // riders of a color still unclaimed by cars already in bays
        const unclaimed = c => (ringC.get(c) || 0) + (feedC.get(c) || 0) - (committed.get(c) || 0);
        const send = G.buses.filter(b => b.st === 'lot' && !b.dropWait && G.canTap(b) && G.pathCheck(b).ok);
        if (!send.length) break;
        const av = b => (ringC.get(b.color) || 0) * 2 + (frontC.get(b.color) || 0);
        const ranked = send.slice().sort((a, b) => av(b) - av(a) || b.cap - a.cap);
        let pick = null;
        const lotN = G.buses.filter(b => b.st === 'lot').length;
        const errRoll = rng() < SK.err;
        if (BOT_MODE === 'ring' && !errRoll) {
          // Competent play, block order: the queue files in color
          // blocks, so park cars whose block is live (riders on the
          // ring + at the feeder fronts) enough to fill the car;
          // keep the last bay for the ring-majority color.
          const freeBays = G.slots.filter(s => s.k === 'open' && s.open && !(s.bus >= 0)).length;
          const rc = b => ringC.get(b.color) || 0, fc = b => frontC.get(b.color) || 0;
          const comb = b => rc(b) + fc(b);
          const byComb = send.slice().sort((a, b) => comb(b) - comb(a) || b.cap - a.cap);
          // Fill-from-the-ring rule: a car is only parked when the
          // riders already circulating can fill it whole (net of
          // same-color cars already committed in bays). Anything else
          // clogs a bay with a car that can never finish.
          const strong = byComb.filter(b => rc(b) - (committed.get(b.color) || 0) >= b.cap);
          if (lotN <= 7) pick = ranked[0]; // drain mode: chase the clear, tap anything sendable
          else if (strong.length) pick = skill === 'casual' ? strong[Math.floor(rng() * strong.length)] : strong[0];
          else if (lotN >= 16 && stuck > 3) pick = ranked[0]; // congestion relief
          else if (stuck > 6 && av(ranked[0]) >= 4) pick = ranked[0];
        }
        else if (errRoll) pick = send[Math.floor(rng() * send.length)];
        else if (av(ranked[0]) >= 4) {
          if (skill === 'casual') { const top = ranked.filter(b => av(b) >= 4); pick = top[Math.floor(rng() * top.length)]; }
          else pick = ranked[0];
        } else if (lotN >= 18 || stuck > 3) pick = ranked[0];
        if (pick) { G.busTap(pick.id); tapped++; stuck = 0; tapCool = 0.3; } else break;
      }
      if (!tapped) stuck += SK.react; else stuck = 0;
    }
    if (process.env.DEBUG && Math.abs(t % 10) < DT) console.log('  t', t.toFixed(0), 'gone', E.gone, 'score', E.score, 'lot', G.buses.filter(b => b.st === 'lot').length, 'park', G.buses.filter(b => b.st === 'park').map(b => b.load + '/' + b.cap).join(','), 'crowd', G.crowd, 'jam', E.jam.toFixed(2), 'timer', E.timer.toFixed(1), 'refill', E.refill);
    sampleT += DT;
    if (sampleT >= 1) {
      sampleT = 0;
      maxQueue = Math.max(maxQueue, G.crowd);
      const lot = G.buses.filter(b => b.st === 'lot');
      maxLot = Math.max(maxLot, lot.length);
      if (t > 20) minLot = Math.min(minLot, lot.length);
      maxLv = Math.max(maxLv, E.lv);
      let pre = 0;
      for (const b of G.buses) {
        if (b.endLate) {
          if (!lateSince.has(b.id)) lateSince.set(b.id, t);
          else if (t - lateSince.get(b.id) > 1 && !b._wcounted) { b._wcounted = 1; lateWaits++; }
          for (const [x, y] of G.cellsOf(b)) if (G.occ[y * cols + x] === b.id) lateViol++;
        }
      }
      for (const c of lot) {
        if (c.dropWait || G.canTap(c)) continue;
        const pc = G.pathCheck(c);
        if (pc && pc.blocker !== undefined && pc.blocker >= 0) {
          const bb = G.buses[pc.blocker];
          if (bb && bb.dropWait && !bb.endLate) pre++;
          if (bb && bb.endLate) lateViol += 1000; // a late car blocking a tap: hard violation
        }
      }
      preBlockMax = Math.max(preBlockMax, pre);
    }
  }
  const fall1 = (() => { try { return G.DROP_STATS.fallback; } catch (e) { return 0; } })();
  const mc = (els.mcard && els.mcard.innerHTML) || '';
  const why = /Gridlocked/.test(mc) ? 'Gridlocked' : /Lot Full/.test(mc) ? 'Lot Full' : (E.over ? 'other' : '');
  return {skill, bot: BOT_MODE, seed, secs: Math.round(t * 10) / 10, survived: E.over ? 0 : 1, why,
    score: E.score, gone: E.gone, maxLv, tier: E.tierMaxFired || 0, waves: E.wavesFired || 0,
    maxQueue, maxLot, minLot, lateViol, lateWaits, preBlockMax, fallback: fall1 - fall0,
    tierAt: E.tierAt || {}, firstClear: E.firstClearAt || null};
}

const out = [];
for (let i = start; i < start + count; i++) {
  const seed = seedBase + i * 7919;
  const rng = mulberry(seed ^ 0x9e3779b9);
  const r = runOnce(seed, rng);
  if (process.env.DEBUG && r.secs < 60 && r.survived === 0) {
    const E = G.END;
    console.log('  EARLY DEATH', JSON.stringify({why: r.why, secs: r.secs, gone: r.gone, lot: G.buses.filter(b => b.st === 'lot').length,
      park: G.buses.filter(b => b.st === 'park').map(b => b.load + '/' + b.cap), ringN: G.ringN, crowd: G.crowd,
      sendable: G.buses.filter(b => b.st === 'lot' && G.canTap(b)).length, jam: E.jam, grace: E.grace, drops: G.DROPS.length}));
  }
  out.push(JSON.stringify(r));
  console.log(r.skill, 'run', i, 'secs', r.secs, 'score', r.score, 'gone', r.gone, 'tier', r.tier, 'maxQ', r.maxQueue);
}
fs.appendFileSync(outfile, out.join('\n') + '\n');
console.log('chunk done', skill, start, count);
