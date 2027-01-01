'use strict';
// Streak heads-up (Jan 1, 2027): players are told they are on a streak and
// that it can be lost. Two placements only, no new save fields, streak rules
// untouched.
//  1. Victory milestone banner: a frontier win landing stkCur exactly on a
//     multiple of 5 adds the milestone to THAT win's victory screen
//     (flame + count + "A lost level ends it"). Not on any other win, never
//     on replays. When the coin-bonus bar is also on the panel (the busiest
//     composition), the milestone rides as a compact chip inside the chips
//     row instead of its own full-width row — the extra row pushed the
//     footer buttons off a 412x760 screen (defect found in preview review).
//  2. Pause risk line: with stkCur > 0 the pause menu shows
//     "🔥 {n} · a lost level ends it"; absent at 0.
// Copy note (J, Jan 1): the warning copy speaks the fail-and-reset rule
// ("a lost level ends it"). The rule change shipped separately in PR #235
// and has landed on main; this PR changes no streak rules, and the last two
// checks below pin the landed rule: a loss alone and away time both leave
// the streak standing (only giving up a level that put it on the line ends it).
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++ };

function loadGame() {
  const noop = () => {};
  const ctxP = new Proxy({}, { get: (t, k) => k === 'measureText' ? (() => ({ width: 100 })) : (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true } });
  const els = {}, handlers = {};
  const el = id => ({ id, style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    setAttribute: noop, removeAttribute: noop, offsetWidth: 1, offsetTop: 0, addEventListener: (t, f) => { handlers[id + ':' + t] = f },
    appendChild: noop, querySelector: () => null, querySelectorAll: () => [], closest: () => null, remove: noop,
    hidden: true, textContent: '', innerHTML: '', dataset: {},
    getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0, focus: noop, click: noop });
  global.document = { getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'),
    addEventListener: noop, hidden: false, body: { appendChild: noop, style: {}, contains: () => false }, documentElement: { style: { setProperty: noop } },
    querySelector: () => null, querySelectorAll: () => [] };
  global.window = global; global.matchMedia = () => ({ matches: false });
  const store = {}; global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } };
  global.sessionStorage = { getItem: () => null, setItem: noop };
  global.innerWidth = 412; global.innerHeight = 760; global.devicePixelRatio = 2;
  global.addEventListener = noop;
  let raf = null, T = 0; const timers = [];
  global.requestAnimationFrame = f => { raf = f };
  global.performance = { now: () => T };
  Object.defineProperty(global, 'navigator', { value: {}, configurable: true });
  global.setTimeout = (f, ms) => { timers.push([T + ms, f]) };
  global.clearTimeout = noop; global.setInterval = () => 0; global.clearInterval = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  const step = ms => { for (let t = 0; t < ms; t += 16) { T += 16; const f = raf; raf = null; if (f) f(T); for (const x of timers.slice()) if (x[0] <= T) { timers.splice(timers.indexOf(x), 1); x[1]() } } };
  return { G: window.__p2, store, step };
}
const { G, store, step } = loadGame();
const SB = G.sbTest();
const setStk = n => { G.save.stkCur = n; G.save.stkAt = Date.now() };

// ---- milestone flag via trackBoardWin (unit) ----
SB.stkInit(); SB.trackBoardWin(true); // settle every streak/weekly field first
const shape0 = Object.keys(G.save).sort().join(',');
setStk(4); SB.trackBoardWin(true);
ok(G.save.stkCur === 5, 'frontier win 4 -> 5');
let mile = SB.streakMileHtml();
ok(mile.includes('winstreak') && mile.includes('<b>5</b>') && mile.includes('A lost level ends it'), 'milestone banner html at 5: flame + count + the one line');
SB.trackBoardWin(true);
ok(G.save.stkCur === 6 && SB.streakMileHtml() === '', 'no banner at 6');
setStk(8); SB.trackBoardWin(true); ok(G.save.stkCur === 9 && SB.streakMileHtml() === '', 'no banner at 9');
setStk(9); SB.trackBoardWin(true); ok(G.save.stkCur === 10 && SB.streakMileHtml().includes('<b>10</b>'), 'banner at 10');
SB.trackBoardWin(true); ok(G.save.stkCur === 11 && SB.streakMileHtml() === '', 'no banner at 11');
setStk(3); SB.trackBoardWin(true); ok(G.save.stkCur === 4 && SB.streakMileHtml() === '', 'no banner at 4');
setStk(14); SB.trackBoardWin(true); ok(G.save.stkCur === 15 && SB.streakMileHtml().includes('<b>15</b>'), 'banner at 15');
// replays never fire it, even sitting on a multiple of 5
setStk(5); SB.trackBoardWin(false);
ok(G.save.stkCur === 5 && SB.streakMileHtml() === '', 'replay win at stkCur 5: no banner, streak untouched');
setStk(10); SB.trackBoardWin(false);
ok(G.save.stkCur === 10 && SB.streakMileHtml() === '', 'replay win at stkCur 10: no banner');
ok(Object.keys(G.save).sort().join(',') === shape0, 'save shape unchanged by milestone tracking (no new keys)');

// ---- pause risk line (unit) ----
setStk(3);
ok(SB.streakRiskHtml().includes('🔥 3 · a lost level ends it'), 'risk line html at stkCur 3');
setStk(0);
ok(SB.streakRiskHtml() === '', 'risk line empty at stkCur 0');

// ---- victory screen integration ----
// Level 5 is a bonus level (n%10===5): the bonus bar is up, so the milestone
// rides as a chip inside the chips row — the full-width pill row is what
// pushed the busiest win's footer off a 412x760 screen.
G.save.won = { 1: 1, 2: 1, 3: 1, 4: 1 }; G.save.max = 5; setStk(4);
G.startLevel(5); step(300);
G.win(); step(1200);
ok(G.mcard.includes('winwrap'), 'win screen rendered for level 5');
ok(G.mcard.includes('bonusbar'), 'bonus bar is IN the level-5 victory screen');
ok(G.mcard.includes('streakchip') && G.mcard.includes('A lost level ends it'), 'milestone chip is IN the chips row at streak 5 (warning kept in its tap detail)');
ok(!G.mcard.includes('winstreak'), 'no full-width milestone pill next to the bonus bar');
const saved = JSON.parse(store['parkle2'] || '{}');
ok(saved.stkCur === 5 && !('stkMile' in saved), 'persisted save carries stkCur 5 and no transient milestone field');
G.claimBonus(2); // settle the offer so later wins render without the bar
G.startLevel(6); step(300);
ok(G.save.stkCur === 5, 'streak still 5 going into level 6');
G.win(); step(1200);
ok(G.save.stkCur === 6, 'frontier win on level 6 -> streak 6');
ok(!G.mcard.includes('winstreak') && !G.mcard.includes('streakchip'), 'no banner on the streak-6 victory screen');
// no bonus bar on level 7: a milestone there gets the full pill again
setStk(9);
G.startLevel(7); step(300);
G.win(); step(1200);
ok(G.save.stkCur === 10 && G.mcard.includes('winstreak') && !G.mcard.includes('streakchip'), 'milestone pill returns on a no-bonus win (streak 10)');
ok(!G.mcard.includes('bonusbar'), 'no bonus bar on the level-7 victory screen');

// ---- busiest composition: level 45 (bonus + six chips + milestone) ----
G.save.won = Object.assign({}, G.save.won, { 44: 1 }); G.save.max = 45; setStk(4);
G.startLevel(45); step(300);
{ // stage objective complete + mastery at par through the run hooks (as played)
  const mr = G.mastRun;
  if (mr) G.mastRun = Object.assign({}, mr, { taps: mr.par, boosters: 0, blocked: 0 });
  const or = G.objRun;
  if (or && or.obj) {
    const o = Object.assign({}, or), t = or.obj.target || 1;
    switch (or.obj.family) {
      case 'tidy': o.blocked = 0; break;
      case 'par': o.taps = 0; break;
      case 'noboost': o.boosters = 0; break;
      case 'cleanstart': o.cleanBlocked = 0; break;
      case 'chain': o.maxChain = t; break;
      case 'paint': o.paintedAt = 1; break;
      case 'split': o.splitAt = 1; break;
      case 'limo': o.limoAt = 1; break;
      case 'unlock': o.unlockAt = 1; break;
      case 'tandem': o.tandemAt = 1; break;
      case 'garage': o.garageDoneAt = 1; break;
      case 'heavy': o.heavyAt = 1; break;
      case 'barrier': o.barrierAt = 1; break;
      case 'lights': o.lightsAt = 1; break;
      case 'group': o.groupDone = 1; break;
      case 'ferry': o.ferryFull = 1; break;
      case 'luggage': o.luggage = t; o.luggageAt = 1; break;
      case 'duo': o.duo = t; o.duoAt = 1; break;
      case 'mystery': o.mystery = {}; for (let i = 0; i < t; i++) o.mystery['v' + i] = 1; break;
      case 'gates': o.gate = t; break;
      case 'scattered': o.scattered = t; o.scatteredAt = 1; break;
    }
    G.objRun = o;
  }
}
G.win(); step(1200);
ok(G.save.stkCur === 5, 'frontier win on level 45 -> streak 5');
ok(G.mcard.includes('bonusbar'), 'busiest win: bonus bar up');
ok(G.mcard.includes('streakchip') && !G.mcard.includes('winstreak'), 'busiest win: milestone is a chip in the row, not the full pill');
ok((G.mcard.match(/class="winchip /g) || []).length >= 6, 'busiest win: at least six chips on the panel');
G.claimBonus(2);

// ---- pause menu integration ----
G.startLevel(6); step(200); setStk(7);
G.pauseMenu();
ok(G.mcard.includes('pmstreakline') && G.mcard.includes('🔥 7 · a lost level ends it'), 'pause menu shows the risk line with the live count');
setStk(0); G.pauseMenu();
ok(!G.mcard.includes('pmstreakline') && !G.mcard.includes('a lost level ends it'), 'pause menu has no risk line at stkCur 0');
const stkKeys = Object.keys(G.save).filter(k => /stk|mile/i.test(k)).sort();
ok(!('stkMile' in G.save) && JSON.stringify(stkKeys) === JSON.stringify(['stkAt', 'stkBest', 'stkCur', 'stkRestore1', 'stkRisk', 'stkRuleSeen']),
  'win/pause flows persist no feature field (streak keys are the pre-existing stkAt/stkBest/stkCur plus stkRisk/stkRuleSeen from the rule PR and stkRestore1 from the streak restore)');

// ---- streak loss rules: as landed by the rule PR (#235) ----
// failing a level does NOT end the streak
G.startLevel(6); step(200); setStk(5);
G.lose(); step(100);
ok(G.save.stkCur === 5, 'failing a level keeps the streak');
// stepping away 10+ minutes does NOT end it any more (active tick first, so the away clock starts clean)
G.startLevel(6); step(100); SB.stkTick();
G.goHome();
G.save.stkCur = 5; G.save.stkAt = Date.now() - 700000;
SB.stkTick();
ok(G.save.stkCur === 5, 'away 10+ minutes leaves the streak standing (fail-and-reset rule)');

console.log(fails ? ('\n' + fails + ' FAILURES') : '\nALL PASS');
process.exit(fails ? 1 : 0);
