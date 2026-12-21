'use strict';
// Leaderboard name box: home only, never mid-level over the board.
const fs = require('fs');
const noop = () => {};
const ctxP = new Proxy({}, {
  get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
  set: (t, k, v) => { t[k] = v; return true; },
});
const handlers = {}, els = {};
function el(id) {
  return {id, style: {}, classList: {add: noop, remove: noop, toggle: noop},
    setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; },
    set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => ({focus: noop}), select: noop, focus: noop,
    hidden: true, textContent: '', innerHTML: '', dataset: {},
    getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0};
}
global.document = {getElementById: id => els[id] || (els[id] = el(id)),
  createElement: () => el('c'), addEventListener: noop, hidden: false,
  body: {appendChild: noop, style: {}}, documentElement: {style: {setProperty: noop}}};
global.window = global;
global.matchMedia = () => ({matches: false});
const store = {};
global.localStorage = {getItem: k => store[k] || null,
  setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; }};
global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
global.addEventListener = noop;
let raf = null, T = 0;
global.requestAnimationFrame = f => { raf = f; };
global.performance = {now: () => T};
Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
const timers = [];
global.setTimeout = (f, ms) => { timers.push([T + ms, f]); };
global.clearTimeout = noop;
global.PARKLE2_SB = {url: 'https://x.supabase.co', key: 'k'};
global.fetch = async () => ({ok: true, json: async () => ({})});
eval(fs.readFileSync(__dirname + '/game.js', 'utf8')
  .replace('window.PARKLE2_SB={', 'window.PARKLE2_SB_X={'));
const G = window.__p2, S = G.save;
let fail = 0;
const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fail++; };
function step(ms) {
  for (let t = 0; t < ms; t += 16) {
    T += 16; const f = raf; raf = null; if (f) f(T);
    for (const x of timers.splice(0)) if (x[0] <= T) x[1](); else timers.push(x);
  }
}
const press = a => handlers['mcard:click']({target: {closest: () => ({dataset: {a}, disabled: false})}});

// Eligible player: past level 3, no name, backup prompt already handled.
S.max = 100; S.level = 100; S.coins = 750; S.won = {1: 1}; S.bakPrompt = 1;
delete S.lbName;
step(2500); // nameChecked (1500ms) + boot timers

// Regression: starting a level must never pop the name box over the board.
document.getElementById('title').hidden = true;
document.getElementById('modal').hidden = true;
G.startLevel(100);
step(3000);
ok(G.state === 'play', 'level playing');
ok(document.getElementById('modal').hidden &&
   !/Join the leaderboard/.test(G.mcard), 'no name box mid-level');
ok(G.maybeAskName() === false, 'name prompt refuses during play');

// Home: shows once via goHome, stays on title, Later writes nothing.
handlers['btnPause:click']();
ok(G.maybeAskName() === false, 'no stacking over pause menu');
press('home');
ok(G.state === 'title', 'home state');
step(700); // goHome timer: backup handled, so name prompt shows
ok(/Join the leaderboard/.test(G.mcard) &&
   !document.getElementById('modal').hidden, 'name prompt shows at home');
ok(G.state === 'title', 'still on title, game not started behind home');
press('nmlater');
ok(document.getElementById('modal').hidden && G.state === 'title',
  'Later closes and stays home');
ok(S.max === 100 && S.coins === 750 && S.won[1] === 1 && !S.lbName,
  'progress untouched by Later');
ok(G.maybeAskName() === false, 'once per session');
ok(!fs.readFileSync(__dirname + '/../src/p_game1.js', 'utf8').includes('maybeAskName'),
  'no name prompt timer in level start');
console.log(fail ? fail + ' failed' : 'name-prompt all passed');
process.exit(fail ? 1 : 0);
