'use strict';
// Streak restore (Jan 1, 2027): PR #235 changed the streak rule, but the
// old one-sitting rule had already zeroed live runs that would still be
// going under the new rule. A one-time, silent, max-only repair lifts
// four players to the floor a replay of their recorded clears gives
// under the new rule:
//   Tin 68/68, Jonathan 33/50, Glolunasky 28/28, ViVi 2/5.
// Guarantees pinned here: values only ever rise; a player already past
// the floor is untouched; an unlisted pid is untouched; the pass fires
// once per save (additive field stkRestore1) and a second application
// is a no-op; stkRisk and every other field are never modified; an old
// save with no stkRestore1 field loads and is treated as not applied.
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
const { G, store } = loadGame();
const SB = G.sbTest();
const TIN = '444f9fff0de436af29cc20b9eae5d63e', JON = '3699e86dc7a96367d706970444f778c1',
      GLO = '2e5375c9cb71c881ef4fd1ccc6d1767d', VIV = '7926e3edd7ed8ddae09911c40edfd7fe';

// ---- the table itself is pinned: exactly these four pids, these floors ----
const T = SB.STK_RESTORE1;
ok(T && Object.keys(T).length === 4, 'restore table holds exactly four players');
ok(T[TIN].cur === 68 && T[TIN].best === 68, 'Tin floor 68/68');
ok(T[JON].cur === 33 && T[JON].best === 50, 'Jonathan floor 33/50');
ok(T[GLO].cur === 28 && T[GLO].best === 28, 'Glolunasky floor 28/28');
ok(T[VIV].cur === 2 && T[VIV].best === 5, 'ViVi floor 2/5');

// ---- seed helper: a settled save for pid with the given streak state ----
function seed(pid, cur, best, extra) {
  const s = G.save;
  s.pid = pid; s.stkRestore1 = 0; s.stkCur = cur; s.stkBest = best; s.stkRisk = 0;
  s.coins = 777; s.max = 120; s.level = 120; s.wkN = 9; s.stkRuleSeen = 1;
  if (extra) Object.assign(s, extra);
  SB.stkInit();
  return s;
}

// ---- each listed pid lifts to exactly max(current, floor), both fields ----
let s = seed(TIN, 11, 41);
ok(SB.streakRestoreDue() === true, 'Tin: restore due at 11/41');
ok(SB.applyStreakRestore() === true, 'Tin: pass reports a lift');
ok(s.stkCur === 68 && s.stkBest === 68, 'Tin: 11/41 lifts to 68/68 (the run lands as his CURRENT streak)');
ok(s.stkRestore1 === 1, 'Tin: flag set by the pass');
const saved = JSON.parse(store['parkle2']);
ok(saved.stkCur === 68 && saved.stkBest === 68 && saved.stkRestore1 === 1, 'Tin: lift and flag are in the persisted save');

s = seed(JON, 0, 20);
SB.applyStreakRestore();
ok(s.stkCur === 33 && s.stkBest === 50, 'Jonathan: 0/20 lifts to 33/50');

s = seed(JON, 10, 50);
SB.applyStreakRestore();
ok(s.stkCur === 33 && s.stkBest === 50, 'Jonathan: best already at the floor stays 50, current lifts to 33');

s = seed(GLO, 3, 21);
SB.applyStreakRestore();
ok(s.stkCur === 28 && s.stkBest === 28, 'Glolunasky: 3/21 lifts to 28/28');

s = seed(VIV, 0, 5);
SB.applyStreakRestore();
ok(s.stkCur === 2 && s.stkBest === 5, 'ViVi: 0/5 lifts to 2/5 (best already at floor, unchanged)');

// ---- a save already above the floors is numerically unchanged ----
s = seed(TIN, 80, 90);
ok(SB.applyStreakRestore() === false, 'above floors: pass reports no lift');
ok(s.stkCur === 80 && s.stkBest === 90, 'above floors: 80/90 unchanged (max-only, never down)');

// ---- an unlisted pid is untouched ----
s = seed('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 7, 9);
ok(SB.streakRestoreDue() === false, 'unlisted pid: never due');
SB.applyStreakRestore();
ok(s.stkCur === 7 && s.stkBest === 9, 'unlisted pid: 7/9 unchanged');

// ---- no pid yet: the pass defers and does not burn the flag ----
delete G.save.pid; G.save.stkRestore1 = 0; G.save.stkCur = 1; G.save.stkBest = 1;
ok(SB.applyStreakRestore() === false && G.save.stkRestore1 === 0, 'no pid: no apply, flag left unset for a later identity');

// ---- second application is a no-op ----
s = seed(TIN, 11, 41);
SB.applyStreakRestore();
const at1 = s.stkAt;
ok(SB.streakRestoreDue() === false, 'after the pass: no longer due');
ok(SB.applyStreakRestore() === false, 'second application returns no-op');
ok(s.stkCur === 68 && s.stkBest === 68 && s.stkAt === at1, 'second application changes nothing, not even the clock');

// ---- stkRisk and all other fields are never touched ----
s = seed(GLO, 3, 21, { stkRisk: 4 });
const before = { coins: s.coins, max: s.max, level: s.level, wkN: s.wkN, stkRuleSeen: s.stkRuleSeen };
SB.applyStreakRestore();
ok(s.stkRisk === 4, 'stkRisk untouched by the restore');
ok(s.coins === before.coins && s.max === before.max && s.level === before.level && s.wkN === before.wkN && s.stkRuleSeen === before.stkRuleSeen,
   'coins/max/level/weekly/rule-flag all untouched');

// ---- an old save without the flag field loads as not applied ----
s = seed(VIV, 0, 5);
delete s.stkRestore1;
SB.stkInit();
ok(s.stkRestore1 === 0, 'old save: missing field normalizes to not applied');
ok(SB.streakRestoreDue() === true, 'old save: restore is due');
SB.applyStreakRestore();
ok(s.stkCur === 2 && s.stkBest === 5 && s.stkRestore1 === 1, 'old save: restore applies cleanly');

console.log(fails ? ('\n' + fails + ' FAILURES') : '\nall streak-restore checks passed');
process.exit(fails ? 1 : 0);
