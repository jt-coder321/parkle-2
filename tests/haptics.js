'use strict';
// Web haptics: stronger named patterns, wired to tap/blocked/park/chain/
// booster/win/lose, Settings toggle respected, no-vibrate browsers safe.
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

const g2 = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_game2.js'), 'utf8');
const shop = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_shop.js'), 'utf8');
for (const kind of ['tap', 'blocked', 'park', 'booster', 'win', 'lose'])
  ok(g2.includes(`buzz('${kind}')`), `game wires buzz('${kind}')`);
ok(g2.includes("buzz(chainN>=3?'chainBig':'chain')"), 'game wires chain/chainBig buzz');
ok(!/buzz\((8|14|18|30)\)/.test(g2), 'old weak 8-30ms pulses gone from gameplay');
ok(shop.includes("buzz('toggle')"), 'settings toggle test-buzzes');
ok(shop.includes('save.vib!==false'), 'vibration ON by default');

function loadGame(withVibrate) {
  const noop = () => {}, calls = [];
  const ctxP = new Proxy({}, { get: (t, k) => k === 'measureText' ? (() => ({ width: 100 })) : (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
  const els = {};
  const el = id => ({ id, style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    setAttribute: noop, removeAttribute: noop, offsetWidth: 1, offsetTop: 0, addEventListener: noop, appendChild: noop,
    querySelector: () => null, querySelectorAll: () => [], hidden: true, textContent: '', innerHTML: '', dataset: {},
    getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0, focus: noop, click: noop });
  global.document = { getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'),
    addEventListener: noop, hidden: false, body: { appendChild: noop, style: {} },
    documentElement: { style: { setProperty: noop } } };
  global.window = global; global.matchMedia = () => ({ matches: false });
  const store = {}; global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  global.sessionStorage = { getItem: () => null, setItem: noop };
  global.innerWidth = 390; global.innerHeight = 844; global.devicePixelRatio = 2;
  global.addEventListener = noop; global.requestAnimationFrame = noop; global.performance = { now: () => 0 };
  Object.defineProperty(global, 'navigator', {
    value: withVibrate ? { vibrate: ms => { calls.push(ms); return true; } } : {},
    configurable: true });
  global.setTimeout = () => 0; global.clearTimeout = noop; global.setInterval = () => 0; global.clearInterval = noop;
  global.rush = false;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return { G: window.__p2, calls };
}

const { G, calls } = loadGame(true);
ok(G.HAPTICS && G.HAPTICS.tap >= 25 && G.HAPTICS.park >= 25, 'tap/park patterns at least 25ms');
for (const kind of ['tap', 'blocked', 'park', 'chain', 'chainBig', 'booster', 'win', 'lose', 'toggle']) G.buzz(kind);
ok(calls.length === 9, 'every named pattern reaches navigator.vibrate (' + calls.length + '/9)');
ok(JSON.stringify(calls[6]) === JSON.stringify(G.HAPTICS.win), 'win pattern passed through');
const total = p => Array.isArray(p) ? p.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0) : p;
ok(total(G.HAPTICS.win) >= 150, 'win buzz is strong (' + total(G.HAPTICS.win) + 'ms on)');
G.save.vib = false; G.buzz('win');
ok(calls.length === 9, 'vib:false suppresses buzz');
G.save.vib = true; G.buzz('tap');
ok(calls.length === 10, 'vib back on buzzes again');
G.buzz('nope');
ok(calls.length === 10, 'unknown pattern is a no-op');

const noVib = loadGame(false); // iPhone Safari: no navigator.vibrate
let threw = false; try { noVib.G.buzz('win'); } catch (e) { threw = true; }
ok(!threw, 'no-vibrate browser (iPhone Safari) is a safe no-op');

console.log(fails ? fails + ' FAILURES' : 'all haptics tests passed');
process.exit(fails ? 1 : 0);
