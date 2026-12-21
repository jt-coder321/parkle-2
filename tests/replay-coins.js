'use strict';
// Coin bonus multiplier mini-game (v5.3): frontier wins on 5/15/25...
// Arrow sweep tap zones outside 3x / middle 2x / center 5x. Frontier
// only (no replay farm), pending offer survives in save.bonus, claim
// once, merge tombstone cannot resurrect or block the next offer.
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
function loadGame() {
  const noop = () => {}, ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; }});
  const handlers = {}, els = {};
  const el = id => ({id, style: {}, classList: {add: noop, remove: noop, toggle: noop}, setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; }, set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => null, hidden: true, textContent: '', innerHTML: '', dataset: {}, getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0});
  global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'), addEventListener: noop, hidden: false, body: {appendChild: noop}};
  global.window = global; global.matchMedia = () => ({matches: false});
  global.localStorage = {getItem: () => null, setItem: noop};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
  global.addEventListener = noop; global.requestAnimationFrame = noop; global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return window.__p2;
}
const G = loadGame(), S = G.save;

// Dec 20 hot fix (his rule): replaying a level you already won pays no coins
// and never shows the bonus multiplier. New levels still pay as before.
function playWin(n) { G.startLevel(n); const before = S.coins; G.win(); return S.coins - before; }
function freshSave(max) { S.max = max; S.level = max; S.won = {}; for (let i = 1; i < max; i++) S.won[i] = 1; S.coins = 500; delete S.bonus; }

for (const n of [5, 15, 41, 45, 50, 100, 120]) {
  freshSave(n + 1);
  const got = playWin(n);
  ok(got === 0, 'replay of level ' + n + ' pays no coins (got ' + got + ')');
  ok(!G.bonusPending() || (S.bonus && S.bonus.lv !== n), 'replay of level ' + n + ' starts no bonus multiplier');
}

// A bonus left from an earlier new level does not show on a replay, and stays saved.
freshSave(26); S.bonus = {lv: 25, amt: 20, seq: 3, doneSeq: 2};
ok(G.bonusOffer(15, false, 0) === null, 'saved bonus is not shown on a replay');
ok(G.bonusPending() && G.bonusPending().amt === 20, 'saved bonus is kept for the next new level');
ok(G.bonusOffer(26, true, 5) && G.bonusOffer(26, true, 0).amt >= 20, 'saved bonus shows on the next new level');

// Replay award helpers pay nothing; new wins still can.
freshSave(46);
ok(G.awardRequest(45, false) === null, 'character request does not complete on a replay');
const c0 = S.coins;
G.awardObjective(45, false); G.awardMastery(45, false);
ok(S.coins === c0, 'objective and mastery set rewards pay nothing on a replay');

// Frontier wins still pay.
freshSave(5);
ok(playWin(5) > 0, 'a new level still pays coins');
ok(G.bonusPending() && S.bonus.lv === 5, 'a new level 5 still offers the bonus multiplier');

console.log(fails ? fails + ' failed' : 'replay coins all passed');
process.exit(fails ? 1 : 0);
