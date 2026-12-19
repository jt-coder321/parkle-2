'use strict';
// Instructions rethink (v3.9.8): no teaching during gameplay. A new
// mechanic gets one small dismissible splash before its first level,
// then never again. Existing players get no splash spam. Detail is
// tap-only in How to Play / pause.
const fs = require('fs');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

const g1 = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_game1.js'), 'utf8');
ok(!/\btip\('/.test(g1), 'no in-game teaching tips at level start');
ok(!g1.includes('Groups board together') && !g1.includes('Garage rolls out'),
  'old teaching tip strings gone');
const g2 = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_game2.js'), 'utf8');
ok(g2.includes('MECH_INTRO.map'), 'How to Play lists mechanics (tap-only detail)');
ok(!g2.includes('toast(result.reason'), 'no sentence toasts during play');

function loadGame() {
  const noop = () => {};
  const ctxP = new Proxy({}, {
    get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const els = {};
  const el = id => ({
    id, style: {}, classList: {add: noop, remove: noop, toggle: noop},
    setAttribute: noop, offsetWidth: 1, addEventListener: noop,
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

// Splash copy budget: icon + name (<=2 words) + one short line.
for (const m of G.MECH_INTRO) {
  ok(m.name.split(' ').length <= 2 && m.line.length <= 28,
    `splash ${m.k} short (${m.icon} ${m.name} · ${m.line})`);
}
const introLevels = [...new Set(G.MECH_INTRO.map(m => m.lv))];
ok(introLevels.length >= 15, `splashes cover ${introLevels.length} intro levels`);

// New player at first intro level: splash once, dismissible, never repeats.
S.max = 4; S.level = 4; S.seenMech = {}; S.seenLock = 0;
S.seenSys = {goal:1,req:1,par:1,route:1,mom:1};
G.startLevel(4);
ok(G.mechIntroFor(4).map(m => m.k).join() === 'lift,bay',
  'level 4 introduces Lift + Extra spot');
ok(G.maybeMechSplash(4) === true, 'splash shows before first mechanic level');
ok(G.state === 'paused', 'splash pauses before play');
ok(G.mcard.includes('New!') && G.mcard.includes('Got it') &&
   G.mcard.includes('Lift') && G.mcard.includes('Extra spot'),
  'splash is small, icon + one line each, dismissible');
ok(S.seenMech.lift && S.seenMech.bay, 'splash marked seen');
ok(G.maybeMechSplash(4) === false, 'splash never repeats');

// Non-intro level: nothing.
S.max = 7; S.level = 7;
G.startLevel(7);
ok(G.mechIntroFor(7).length === 0 && G.maybeMechSplash(7) === false,
  'no splash on non-intro level');

// Existing player: past intros marked seen silently, no spam.
S.max = 59; S.level = 59; S.seenMech = {};
G.mechSeenInit();
ok(G.MECH_INTRO.every(m => S.seenMech[m.k]),
  'existing player past all intros: all seen silently');
ok(G.mechIntroFor(19).length === 0, 'replaying old intro level: no splash');

// Legacy seenLock migrates.
S.max = 17; S.seenMech = {}; S.seenLock = 1;
ok(G.mechIntroFor(17).length === 0, 'legacy seenLock respected');

// Merge unions seen marks (old copy cannot resurrect a splash).
const merged = G.mergeSave(
  {max: 20, seenMech: {grp: 1}, symSeq: 1, wxSeq: 1},
  {max: 20, seenMech: {lug: 1}, symSeq: 1, wxSeq: 1});
ok(merged.seenMech.grp && merged.seenMech.lug, 'seenMech merges by union');

console.log(fails ? `${fails} failed` : 'instructions all passed');
process.exit(fails ? 1 : 0);
