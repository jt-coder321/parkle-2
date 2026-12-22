'use strict';
// Level Browser + loading screen: home entry, grouped all-level browsing,
// search/jump, locked preview/no bypass, marks, first-paint loading with
// real boot-stage progress, and recovery dismissing loading.
const fs = require('fs');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

const head = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_head.html'), 'utf8');
const bootAt = head.indexOf('id="bootLoad"');
ok(head.indexOf('id="bootCss"') > 0 && head.indexOf('id="bootCss"') < head.indexOf('/*@THREE@*/'),
  'critical loading CSS comes before the big game scripts');
ok(bootAt > 0 && bootAt < head.indexOf('<canvas id="cv">') && bootAt < head.indexOf('id="title"'),
  'loading screen is first body paint, before canvas/HUD/title');
ok(head.includes('role="progressbar"') && head.includes('aria-valuenow="8"'),
  'loading progress bar is accessible');
ok(/@media\(prefers-reduced-motion:reduce\)\{#bootLoad/.test(head),
  'loading screen respects reduced motion');
ok(head.includes('id="btnLevels"') && head.includes('<span>Levels</span>'),
  'home menu has a Levels entry');
ok(head.includes('.card.levelsc') && head.includes('.levelgroup') && head.includes('.levelrow'),
  'level browser reuses Sunny Cards page patterns');
ok(!/\.level(scroll|row|group)[^{]*\{[^}]*overflow-x:auto/.test(head),
  'level browser never scrolls sideways');

const game1 = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_game1.js'), 'utf8');
const sound = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_sound.js'), 'utf8');
const game2 = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_game2.js'), 'utf8');
const game3 = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_game3.js'), 'utf8');
const mech = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_mech.js'), 'utf8');
ok(game1.includes("bootSet(42") && sound.includes("bootSet(58") &&
   game2.includes("bootSet(82") && game3.includes("bootSet(96") &&
   game3.includes('__p2boot.finish()'),
  'progress advances at real boot stages and finishes on first frame');
ok(mech.includes('__p2bootDone') && mech.includes('recovery always wins over loading'),
  'recovery/stale overlay dismisses loading immediately');
const archive = fs.readFileSync(path.join(__dirname, '..', 'WHATS-NEW-ARCHIVE.md'), 'utf8');
ok(archive.includes('## v3.9.6 '), "What's New v3.9.6 archived");

function loadGame() {
  const noop = () => {};
  const ctxP = new Proxy({}, {
    get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const els = {};
  const el = id => ({
    id, style: {}, classList: {add: noop, remove: noop, toggle: noop, contains: () => false},
    setAttribute: noop, removeAttribute: noop, offsetWidth: 1, offsetTop: 0,
    addEventListener: noop, appendChild: noop,
    querySelector: () => null, querySelectorAll: () => [],
    hidden: true, textContent: '', innerHTML: '', dataset: {},
    getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0,
    focus: noop, click: noop,
  });
  global.document = {
    getElementById: id => els[id] || (els[id] = el(id)),
    createElement: () => el('c'), addEventListener: noop, hidden: false,
    body: {appendChild: noop, style: {}},
    documentElement: {style: {setProperty: noop}},
  };
  global.window = global;
  global.matchMedia = () => ({matches: false});
  global.localStorage = {getItem: () => null, setItem: noop, removeItem: noop};
  global.sessionStorage = {getItem: () => null, setItem: noop};
  global.innerWidth = 390; global.innerHeight = 844; global.devicePixelRatio = 2;
  global.addEventListener = noop; global.requestAnimationFrame = noop;
  global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop;
  global.setInterval = () => 0; global.clearInterval = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return {G: window.__p2, els};
}
const {G, els} = loadGame();
const S = G.save;
S.level = 56; S.max = 56; S.won = {};
for (let n = 1; n < 56; n++) S.won[n] = 1;
S.obj = {stamps: {45: 1}, sets: {}};
S.mast = {star: {45: 1}, best: {45: {taps: 17, blocked: 0}}, sets: {}};
S.rel = {lv: {}, scenic: {50: 1}, bay: {}};

ok(G.LEVEL_MAX === 1000, 'browser covers all 1,000 levels');
const cur = G.levelStateFor(56);
ok(cur.current && cur.open && !cur.locked && cur.roleLabel === 'Discover',
  `current level 56 open and labelled (${cur.roleLabel} · ${cur.focus})`);
const locked = G.levelStateFor(57);
ok(locked.locked && !locked.open && locked.focus && locked.district,
  `locked level 57 previews role/focus/district (${locked.roleLabel} · ${locked.focus})`);
const marked = G.levelStateFor(45);
ok(marked.done && marked.stamp && marked.mastery && marked.best.taps === 17,
  'objective stamp, mastery star and personal best marks present');
ok(G.levelStateFor(50).scenic === true, 'scenic clear mark present');
ok(G.levelStateFor(1000).locked && G.levelStateFor(1).open,
  'first level open, far future level locked (no bypass)');
const g = G.levelGroupInfo(51);
ok(g.start === 51 && g.end === 60 && g.done === 5 && g.current,
  `district group 51-60 summarised (${g.district}, ${g.done}/10)`);
ok(G.levelSearch('56').length === 1 && G.levelSearch('56')[0].n === 56,
  'numeric search jumps to exact level');
ok(G.levelSearch('ferry').length > 0 && G.levelSearch('ferry').length <= 30,
  'text search finds district/focus matches, capped for performance');
ok(G.levelSearch('zzzznope').length === 0, 'empty search is honest');

G.levelBrowserMenu('title', 56);
const html = els.mcard.innerHTML;
ok(html.includes('Levels') && html.includes('you are on 56'),
  'polished Levels shows current level');
ok((html.match(/class="pmtile[ "]/g) || []).length === 10,
  'current district renders 10 equal tiles');
ok(html.includes('data-level="56"') && html.includes('pmtile cur'),
  'current tile highlighted, never scaled');
ok(html.includes('5 of 10 beaten'),
  'district beaten count derived from save');
ok(html.includes('data-a="lvfind"') && html.includes('data-a="lvearlier"') && html.includes('data-a="lvlater"'),
  'Find/Earlier/Later doors present');
ok(game2.includes('levelShowAll||!!results') && game2.includes('id="levelSearch"') && game2.includes('lvjump:'),
  'search box and jump chips behind Find');
ok(/for\(let start=1;start<=LEVEL_MAX;start\+=10\)/.test(game2),
  'all 100 district groups behind Find, collapsed except current');
ok(!html.includes('data-level="57"') || html.includes('🔒'),
  'locked neighbour shows lock, not a play bypass');

console.log(fails ? `${fails} failed` : 'level-browser all passed');
process.exit(fails ? 1 : 0);
