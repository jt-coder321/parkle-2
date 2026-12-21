'use strict';
// HUD words budget (emergency hotfix, Dec 19): words almost never appear
// during gameplay. Objective/request/mastery/arc are icon/number chips in
// one row; full text lives in pause/win and aria-labels. This suite fails
// if stacked sentence pills come back.
const fs = require('fs');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

const head = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_head.html'), 'utf8');
ok(head.includes('class="chiprow"'), 'HUD chips share one chip row');
ok(/\.chiprow\{[^}]*max-height:34px/.test(head), 'chip row height capped at 34px');
ok(/\.hchip\{[^}]*height:30px[^}]*white-space:nowrap/.test(head),
  'chips are single-line 30px icon/number pills');
ok(!/#obj\{[^}]*white-space:normal/.test(head) &&
   !/#req\{[^}]*white-space:normal/.test(head) &&
   !/#mast\{[^}]*white-space:normal/.test(head),
  'no gameplay pill may wrap into stacked sentences');
ok(/\.chiprow\{[^}]*max-width:min\(204px,54vw\)/.test(head), 'chip row capped clear of both feeder roads');
ok(/\.chiprow #reliefBtn\{order:-2\}/.test(head), 'relief chip never clipped by road-clear cap');
ok(/#toast\{[^}]*max-height:44px/.test(head), 'toast height capped');
ok(/#lvl\{[^}]*white-space:nowrap/.test(head), 'level/role never wraps to two lines');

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
const labelled = t => !/^(Goal|Task|Par) /.test(t || '') && /\d/.test(t || '');

for (const n of [41, 45, 50, 56, 60, 65, 70, 80]) {
  S.max = Math.max(S.max || 1, n); S.level = n;
  S.req = {parts: {}, done: {}, seen: {}, cur: null, seq: 0};
  S.seenSys = {goal:1,req:1,par:1,route:1,mom:1};
  G.startLevel(n);
  const chips = {
    obj: G.objectiveChipText(), req: G.reqChipText(), mast: G.masteryChipText(),
  };
  for (const [k, t] of Object.entries(chips)) {
    ok(t.length > 0 && [...t].length <= 16 && labelled(t),
      `Lv ${n} ${k} chip icon/numbers only, no word (${JSON.stringify(t)})`);
  }
  // Full detail still exists for pause/win/aria.
  ok(G.objectiveHudText(G.objRun.obj).length > chips.obj.length,
    `Lv ${n} objective full text retained for pause/win`);
  ok(G.reqHudText().length > chips.req.length,
    `Lv ${n} request full text retained for pause/win`);
}

// First-time splash: shows once per system, then never again.
S.seenSys = {}; S.max = 41; S.level = 41;
S.req = {parts: {}, done: {}, seen: {}, cur: null, seq: 0};
G.startLevel(41); G.maybeSysSplash(41);
ok(S.seenSys.goal && S.seenSys.req && S.seenSys.par && S.seenSys.route && S.seenSys.mom,
  'first 41+ level marks Goal/Task/Par/Route/Streak splash seen');
ok(G.maybeSysSplash(41) === false, 'chip splash never repeats');

// Toast strings during play stay short: scan gameplay sources.
const src = ['p_game1.js', 'p_game2.js', 'p_game3.js', 'p_mech.js', 'p_3d.js', 'p_shop.js', 'p_route.js']
  .map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
const toasts = [...src.matchAll(/toast\('([^']*)'/g)].map(m => m[1]);
const long = toasts.filter(t => t.length > 34);
ok(long.length === 0, `all literal toasts <=34 chars (${long.join(' | ') || 'none long'})`);
ok(!src.includes("'FINALE')+' · '+a.focus") && !src.includes('DISTRICT GATE\')'),
  'finale/gate banner is a short label, no focus sentence');

ok(src.includes("$('lvl').textContent=n;"), 'HUD level title is number only, no Twist/Hard/role word');
ok(!src.includes('GATE') && !src.includes('FINALE'), 'finale/gate banner is icon only, no words');
ok(src.includes('<b>Next ${next.n}</b>'), 'win Next is number only, no role word');
console.log(fails ? `${fails} failed` : 'hud-budget all passed');
process.exit(fails ? 1 : 0);
