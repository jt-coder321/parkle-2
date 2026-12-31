'use strict';
// HUD words budget + Midnight Confetti (v5.38): words almost never appear
// during gameplay. Navy borderless pills (menu, level, streak flame, wave,
// relief Help) sit in the center island between the feeder
// roads; both queue corners stay clear. No coins or mood face chip during
// play. Goal/task chips were restored Dec 27 (J): the #obj/#req elements
// exist again, but only as icon+number pills inside the same capped row;
// full goal text lives in the pre-level splash, Menu and win.
const fs = require('fs');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

const head = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_head.html'), 'utf8');
ok(head.includes('class="chiprow"'), 'HUD chips share one chip row');
ok(/\.chiprow\{[^}]*max-height:34px/.test(head), 'chip row height capped at 34px');
ok(/\.hchip\{[^}]*height:30px[^}]*white-space:nowrap/.test(head),
  'chips are single-line 30px icon/number pills');
ok(!/#mast\{[^}]*white-space:normal/.test(head) &&
   !/#wave\{[^}]*white-space:normal/.test(head),
  'no gameplay pill may wrap into stacked sentences');
const hudMarkup = head.slice(head.indexOf('id="hud"'), head.indexOf('id="toast"'));
for (const gone of ['id="face"', 'id="shopBtn"', 'id="coins"', 'menulab']) {
  ok(!hudMarkup.includes(gone), `gameplay HUD has no ${gone} (Midnight Confetti)`);
}
for (const kept of ['id="btnPause"', 'id="lvl"', 'id="stk"', 'id="wave"', 'id="obj"', 'id="req"', 'id="mast"', 'id="reliefBtn"', 'class="dot"']) {
  ok(hudMarkup.includes(kept), `gameplay HUD keeps ${kept}`);
}
ok(hudMarkup.includes('class="confetti" aria-hidden="true"'), 'confetti dots are decorative (aria-hidden)');
ok(/\.confetti\{[^}]*pointer-events:none/.test(head), 'confetti dots never block taps');
ok(/#hud #btnPause\{[^}]*width:44px;height:44px[^}]*border:0[^}]*border-radius:50%/.test(head),
  'menu is a borderless navy circle with a 44px tap target');
ok(/#lvl\{[^}]*border:0[^}]*border-radius:999px/.test(head) &&
   /#hud \.hchip\{[^}]*border:0/.test(head),
  'level and chips are borderless navy pills, no outlines or rings');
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
  window.__p2.__els = els;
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
  const mast = G.masteryChipText();
  ok(/^⭐ \d+\/\d+$/.test(mast),
    `Lv ${n} par chip is star taps/par only (${JSON.stringify(mast)})`);
  // Goal/task systems run; their chips are icon+numbers only, full text
  // in the pre-level splash, Menu and win.
  ok(!!G.objRun && !!G.reqRun, `Lv ${n} goal/task systems still run without chips`);
  ok(G.objectiveHudText(G.objRun.obj).length > 16,
    `Lv ${n} objective full text retained for pause/win`);
  ok(G.reqHudText().length > 16,
    `Lv ${n} request full text retained for pause/win`);
}

// First-time splash: shows once per system, then never again.
S.seenSys = {}; S.max = 41; S.level = 41;
S.req = {parts: {}, done: {}, seen: {}, cur: null, seq: 0};
G.startLevel(41); G.maybeSysSplash(41);
ok(S.seenSys.goal && S.seenSys.req && S.seenSys.par && S.seenSys.route && S.seenSys.mom,
  'first 41+ level marks Goal/Task/Par/Route/Streak splash seen');
ok(G.maybeSysSplash(41) === false, 'chip splash never repeats');

// Par chip counts counted taps only (sends + turning flips via mastTap);
// blocked taps never move it. Relief Help replaces par so wave+relief+par
// can never exceed the 204px road-clear chip-row cap.
S.max = 110; S.level = 110;
S.req = {parts: {}, done: {}, seen: {}, cur: null, seq: 0};
S.seenSys = {goal:1,req:1,par:1,route:1,mom:1};
S.rel = {lv: {}, scenic: {}, bay: {}};
G.startLevel(110);
const par0 = G.mastRun.par;
ok(G.masteryChipText() === `⭐ 0/${par0}`, 'mastery taps/par text starts at 0 taps (pause/win detail)');
G.mastTap(); G.mastTap();
ok(G.masteryChipText() === `⭐ 2/${par0}` &&
   G.__els.mast.hidden === true && G.__els.mast.textContent === '',
  'counted taps still counted for mastery; the top-bar chip itself is gone (streak flame replaced it, Dec 29)');
G.mastBlocked(); G.objBlocked();
ok(G.masteryChipText() === `⭐ 2/${par0}`, 'blocked taps do not count toward par');
ok(G.__els.mast.hidden === true && G.__els.reliefBtn.hidden === true,
  'mastery chip stays out of the top bar when relief is not offered');
S.rel = {lv: {110: {f: 2, seq: 2, dseq: 0, oseq: 0}}, scenic: {}, bay: {}};
G.startLevel(110);
ok(G.reliefShowing() === true && G.__els.reliefBtn.hidden === false,
  'relief Help shows after two fails');
ok(G.__els.mast.hidden === true,
  'relief Help shows in the island; mastery chip remains out of the top bar');
G.mastTap();
ok(G.__els.mast.hidden === true && G.masteryChipText() === `⭐ 1/${G.mastRun.par}`,
  'taps still count while par is replaced by Help');
// Levels under 41: no par chip, HUD collapses to menu+level(+flame).
S.rel = {lv: {}, scenic: {}, bay: {}};
G.startLevel(20);
ok(G.mastRun === null && G.__els.mast.hidden === true, 'no mastery run or top-bar chip under level 41');

// Streak flame beside the level pill (Dec 29, 2026): shows the CURRENT
// streak in the boards' tier colors with the number inside the flame,
// hidden at 0. It replaced the mastery chip in the top bar's lineup;
// mastery tracking and its pause/win text are untouched (checked above).
const SB2 = G.sbTest();
S.stkCur = 105; SB2.updateStreakHud();
ok(G.__els.stk.hidden === false && G.__els.stk.innerHTML.includes('>105<') &&
   G.__els.stk.innerHTML.includes('url(#stkRB)'),
  'streak flame: rainbow tier with 105 inside at a 3-digit current streak');
S.stkCur = 7; SB2.updateStreakHud();
ok(G.__els.stk.hidden === false && G.__els.stk.innerHTML.includes('#ff8a1e') &&
   G.__els.stk.innerHTML.includes('>7<'),
  'streak flame colors by CURRENT streak (7 = orange tier), not best');
S.stkCur = 0; SB2.updateStreakHud();
ok(G.__els.stk.hidden === true, 'streak flame hidden at 0');
// Legibility on the cream lot (J, Dec 29): every tier carries a dark edge
// (stronger on white), plus the layered drop shadow in the #stk CSS.
ok(SB2.hudFlameSvg(95).includes('fill="#ffffff"') && SB2.hudFlameSvg(95).includes('stroke="#8fa2b8"'),
  'streak flame: white tier carries a dark edge against the cream lot');
ok(SB2.hudFlameSvg(35).includes('stroke="rgba(24,18,48,.38)"'),
  'streak flame: yellow tier carries the subtle dark edge');
ok(/#stk svg\{[^}]*drop-shadow\(0 1px 1px rgba\(11,16,48,\.55\)\)[^}]*drop-shadow\(0 3px 4px/.test(head),
  'streak flame: layered drop shadow in CSS');
// Pause menu: Ranks entry directly above Shop (Dec 29, 2026), same pmrow
// style; the Rewards entry below is untouched.
G.startLevel(50);
G.pauseMenu();
const pmHtml = G.mcard;
ok(pmHtml.includes('data-a="ranks"') && pmHtml.indexOf('data-a="ranks"') < pmHtml.indexOf('data-a="shop"'),
  'pause menu: Ranks entry directly above Shop');
ok(pmHtml.includes('data-a="rew"') && pmHtml.includes('Rewards'),
  'pause menu: Rewards entry intact below');

// Toast strings during play stay short: scan gameplay sources.
const src = ['p_game1.js', 'p_game2.js', 'p_game3.js', 'p_mech.js', 'p_3d.js', 'p_shop.js', 'p_route.js', 'p_endless.js']
  .map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n');
const toasts = [...src.matchAll(/toast\('([^']*)'/g)].map(m => m[1]);
const long = toasts.filter(t => t.length > 34);
ok(long.length === 0, `all literal toasts <=34 chars (${long.join(' | ') || 'none long'})`);
ok(!src.includes("'FINALE')+' · '+a.focus") && !src.includes('DISTRICT GATE\')'),
  'finale/gate banner is a short label, no focus sentence');

ok(src.includes("$('lvl').textContent=n;"), 'HUD level title is number only, no Twist/Hard/role word');
ok(!src.includes("$('face')") && !src.includes('setMood') && !src.includes("$('coins')"),
  'no mood-face or coin-chip writes remain in gameplay code');
ok(!src.includes('GATE') && !src.includes('FINALE'), 'finale/gate banner is icon only, no words');
ok(src.includes('<b>Next ${next.n}</b>'), 'win Next is number only, no role word');
// Endless frame: same center island, pills only, booster bar hidden.
S.level = 42; S.max = 42;
G.startEndless(20261223);
ok(G.__els.lvl.textContent === '∞' && G.__els.mast.textContent === '🚗 0 · ⭐ 0' && /→/.test(G.__els.wave.innerHTML),
  'Endless HUD (Jam Out): ∞ pill + Cars Out headline + points + next-car chip only, no words');
ok(G.__els.bar.style.display === 'none' && G.__els.reliefBtn.hidden === true,
  'Endless HUD: booster bar hidden, no relief chip');
ok(G.__els.toast.textContent === '∞ Endless' && G.save.level === 42,
  'Endless toast short, campaign level untouched');
console.log(fails ? `${fails} failed` : 'hud-budget all passed');
process.exit(fails ? 1 : 0);
