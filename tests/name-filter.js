'use strict';
// Name profanity filter: vulgar names and their respellings are refused at
// entry; ordinary names, including the ones already on the board and known
// innocent collisions, stay allowed.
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
const G = window.__p2;
let fail = 0;
const ok = (c, m) => { console.log(c ? 'ok' : 'FAIL', m); if (!c) fail++; };
const bad = G.sbTest().badName;
ok(typeof bad === 'function', 'badName is exported for the filter checks');
const BLOCKED = ['fuck', 'Fuck', 'FUCK', 'F U C K', 'fuuuck', '5h1t', 'sh1t', 'shit',
  '4ss', 'ass', 'A S S', 'bitch', 'b1tch', 'Biatch', 'motherfucker', 'xFuckx',
  'Dick Head', 'kunt', 'phuck', 'fvck', 'Fuk U', 'nigger', 'cunt', 'whore',
  'Porn Star', 'shyt', 'retard', 'piss', 'Piss Off', 'arsehole', 'shitface',
  'admin', '4dmin', 'Moderator', 'nigga', 'faggot', 'slut', 'jizz', 'wankjob',
  'shithead', 'dickhead', 'bigcock', 'cocksucker', 'shitstorm'];
const ALLOWED = ['Tin', 'Jonathan', 'ViVi', 'Glolunasky', 'Crazy Carl', 'Elaine',
  'RageChill', 'Classy', 'Bass', 'Assassin', 'Grass', 'Shiitake', 'Essex',
  'Peacock', 'Hancock', 'Hello', 'Maddox', 'Felix', 'Grace', 'Emma', 'Liam',
  'Sophia', 'Player 2', 'xXShadowXx', 'Noah', 'Ava', 'Mason', 'Lucas',
  'Parker', 'Sunny Day', 'Cookie', 'Banana', 'Tiger', 'Moonlight',
  'Dickens', 'Falcon', 'Bobby', 'Arsenal', 'Analog', 'Raccoon', 'Scunthorpe'];
for (const n of BLOCKED) ok(bad(n) === true, 'blocked: ' + JSON.stringify(n));
for (const n of ALLOWED) ok(bad(n) === false, 'allowed: ' + JSON.stringify(n));
console.log(fail ? fail + ' failed' : 'name-filter all passed');
process.exit(fail ? 1 : 0);
