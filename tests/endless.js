'use strict';
// Endless real game (v5.56): Level 120 opening, Tetris arrivals,
// pressure-floor convoys, escalation, beige/lanes, no
// boosts/VIP/buy/belt/swap, honest local
// best, and Priority #1: campaign progress byte-identical throughout.
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const head = read('src/p_head.html'), g2 = read('src/p_game2.js'), mech = read('src/p_mech.js'), end = read('src/p_endless.js');

ok(/id="btnEndless" type="button" aria-label="Endless"><span aria-hidden="true">∞<\/span>Endless<\/button>/.test(head)
  && !/COMING SOON/.test(head), 'home Endless live, no Coming Soon badge');
ok(/\$\('btnEndless'\)\.addEventListener\('click'[\s\S]{0,80}startEndless/.test(g2), 'home Endless handler starts a run');
ok(!/swapCd|next\.reverse|parkle2proto/.test(end), 'no next-car swap, no prototype save key');
ok(/genLevel\(120\)/.test(end) && /startLevel\(120,\{endless:1,board:clean\}\)/.test(end), 'opening board is Level 120');
ok(/Your best/.test(mech) && /Shared Endless ranks coming soon/.test(mech) && !/Endless<span class="pmsoon">SOON/.test(mech),
  'Ranks Endless = honest local best + shared soon, no SOON tab');
ok(/version:'5\.56'[\s\S]{0,120}Endless is here/.test(mech), "What's New v5.56 Endless (major new mode)");

function loadGame(seedSave) {
  const noop = () => {};
  const ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? () => ({width: 100}) : (k in t ? t[k] : noop),
    set: (t, k, v) => { t[k] = v; return true; }});
  const els = {};
  const el = id => ({id, style: {}, dataset: {}, hidden: true, textContent: '', innerHTML: '', width: 0, height: 0,
    classList: {add: noop, remove: noop, toggle: noop, contains: () => false},
    setAttribute: noop, removeAttribute: noop, addEventListener: noop, appendChild: noop,
    querySelector: () => ({focus: noop, hidden: true, classList: {add: noop, toggle: noop}, setAttribute: noop, removeAttribute: noop}),
    querySelectorAll: () => [], getContext: () => ctxP, toDataURL: () => 'data:'});
  global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'),
    addEventListener: noop, hidden: false, body: {appendChild: noop, style: {}},
    documentElement: {style: {setProperty: noop}}, querySelectorAll: () => [], querySelector: () => null};
  global.window = global; global.matchMedia = () => ({matches: false});
  const store = {parkle2: JSON.stringify(seedSave)};
  global.localStorage = {getItem: k => store[k] ?? null, setItem: (k, v) => store[k] = String(v), removeItem: k => delete store[k]};
  global.innerWidth = 390; global.innerHeight = 844; global.devicePixelRatio = 1;
  global.addEventListener = noop; global.requestAnimationFrame = noop; global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop; global.setInterval = () => 0; global.clearInterval = noop;
  delete global.__p2;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return {G: window.__p2, els, store};
}
const seed = {level: 42, max: 42, coins: 777, won: {41: 1}, ch: {lift: 2, pull: 3}, lbName: 'J', seenVer: '5.56',
  obj: {stamps: {41: 1}, sets: {}}, req: {parts: {}, done: {}, seen: {}, cur: null, seq: 0},
  mast: {best: {41: {taps: 9, blocked: 1}}, star: {}, sets: {}}, rel: {lv: {}, scenic: {}, bay: {}},
  ana: {lv: {42: {starts: 1}}}, anaQ: [], endless: {best: {score: 100, cars: 5, lv: 1}, runs: 2, lastAt: 1}};
const {G, els} = loadGame(seed);
const campaign = () => JSON.stringify({level: G.save.level, max: G.save.max, coins: G.save.coins, won: G.save.won,
  ch: G.save.ch, obj: G.save.obj, req: G.save.req, mast: G.save.mast, rel: G.save.rel, ana: G.save.ana, anaQ: G.save.anaQ});
const before = campaign();

G.startEndless(12345);
ok(G.state === 'play' && G.lv.n === 120 && G.END.on, 'Endless opens Level 120 board');
ok(G.buses.filter(b => b.st === 'lot').length === 19, 'opening has 19 plain cars (full Level 120 beige pool)');
ok(G.buses.every(b => !b.belt && b.sc === undefined && b.color !== 10), 'opening: no belt, no Split, no limo');
ok(G.slots.filter(s => s.k === 'open' && s.open).length === 4, 'exactly 4 open bays');
ok(els.bar.style.display === 'none', 'booster bar hidden');
ok(els.lvl.textContent === '∞ Lv 1' && els.mast.textContent === '⭐ 0' && /→/.test(els.wave.innerHTML),
  'top HUD pills: ∞ Lv, ⭐ score, next → following');
ok(els.toast.textContent === '∞ Endless', 'toast is icon+word only');
ok(G.buses.filter(b => b.st === 'lot').every(b => G.endParkOk(b)), 'every parked body inside beige x53-347, lanes clear');
ok(G.objRun === null && G.reqRun === null && G.mastRun === null, 'obj/req/mast runs null in Endless');
ok(campaign() === before && G.save.level === 42, 'seed 42 stays 42: campaign byte-identical at start');

// Guards: boosts / VIP / buy / pay / win / lose / relief all inert.
G.boost(0); G.boost(1); G.slotTap(0); G.slotTap(5);
ok(G.pay('lift', 25) === '' && G.canPay('lift', 25) === false && G.save.coins === 777, 'pay/canPay inert, coins untouched');
G.win(); G.lose();
ok(G.state === 'play' && campaign() === before, 'win/lose guards: no campaign payout or fail record');
ok(G.reliefOfferDue(120) === false, 'relief never offered in Endless');
G.startLevel(42);
ok(G.END.on && G.lv.n === 120 && G.save.level === 42, 'startLevel funnel restarts Endless, never campaign 42/120');
G.pauseMenu();
ok(/Restart run/.test(els.mcard.innerHTML) && /Ranks/.test(els.mcard.innerHTML) && !/Shop/.test(els.mcard.innerHTML),
  'pause: Resume/Restart run/Settings/Ranks/Home, no Shop');

// Escalation formula + 1pt/rider + level every 10 departed.
for (const [lv, want] of [[1, 9], [10, 2.8], [11, 2.62], [20, 1.0], [30, 0.75]]) {
  G.END.lv = lv; ok(Math.abs(G.endInterval() - want) < 1e-9, `interval Lv${lv} = ${want}s`);
}
G.startEndless(777);
for (let i = 0; i < 10; i++) G.buses.push({id: 900 + i, st: 'gone', load: 8, cap: 8, color: 0, len: 4});
G.END.timer = 999; G.endlessTick(0.01);
ok(G.END.gone === 10 && G.END.score === 80 && G.END.lv === 3, '10 departed x 8 riders = 80pts, Lv3 (level every 4 departed, 1pt/rider)');

// Pressure floor: below 10 lot cars convoys of 3 launch immediately
// until the lot is back at the floor; the old refill-at-5 is subsumed
// (END.refill stays 0), and arrivals never come one at a time.
G.startEndless(999);
const cutTo5 = () => { const lot = G.buses.filter(b => b.st === 'lot');
  lot.slice(5).forEach(b => { G.cellsOf(b).forEach(([x, y]) => G.occ[y * G.lv.cols + x] = -1); b.st = 'gone'; b.load = 0; }); };
cutTo5(); G.END.timer = 999;
let arrivals = 0, lastLot = 5;
for (let t = 0; t < 8; t += 0.1) { G.endlessTick(0.1);
  const lot = G.buses.filter(b => b.st === 'lot').length;
  if (lot > lastLot) arrivals += lot - lastLot; lastLot = lot; }
ok(arrivals === 6 && lastLot === 11 && G.END.refill === 0, 'pressure floor: 5 -> two convoys of 3 -> 11, no refill, no singles');
ok(G.buses.filter(b => b.st === 'lot').every(b => G.endParkOk(b)), 'floor cars beige-only, lanes clear');
G.END.timer = 999;
for (let t = 0; t < 3; t += 0.1) G.endlessTick(0.1);
ok(G.buses.filter(b => b.st === 'lot').length === 11, 'no chain convoy while lot >= floor');
cutTo5(); G.END.timer = 999;
for (let t = 0; t < 8; t += 0.1) G.endlessTick(0.1);
ok(G.buses.filter(b => b.st === 'lot').length === 11, 'second dip below the floor refires convoys');
ok(campaign() === before, 'campaign still byte-identical after floor convoys');

// Gridlocked after 1.0s of true jam, not before.
G.startEndless(31337);
G.buses.forEach(b => { if (b.st === 'lot') { b.st = 'park'; b.load = 0; } });
G.slots.forEach(s => s.bus = -1);
G.endlessCheck(0.5);
ok(!G.END.over && G.state === 'play', 'gridlock: not over at 0.5s');
G.endlessCheck(0.6);
ok(G.END.over && G.state === 'lost' && /Gridlocked/.test(els.mcard.innerHTML), 'gridlock: over by 1.1s');
ok(G.save.endless.runs === 3 && G.save.endless.best.score === 100, 'game over saves runs+1, best tuple kept');
ok(/Your best/.test(els.mcard.innerHTML) && /Shared Endless ranks coming soon/.test(els.mcard.innerHTML),
  'game-over modal: honest local best + shared soon');
ok(campaign() === before, 'campaign byte-identical after game over');

// Lot Full only after 2.5s grace when nothing can place.
G.startEndless(4242);
G.occ.fill(9999); G.END.timer = 0; G.END.retry = 0;
for (let i = 0; i < 5; i++) G.endlessTick(0.5);
ok(!G.END.over, 'lot full: grace holds through 2.5s');
G.endlessTick(0.5);
ok(G.END.over && /Lot Full/.test(els.mcard.innerHTML), 'lot full: over after 2.5s grace');

// Tuple merge: whole best from one copy, runs/lastAt by max, no mixing.
const m = G.mergeSave(
  {max: 42, endless: {best: {score: 500, cars: 30, lv: 4}, runs: 3, lastAt: 10}},
  {max: 42, endless: {best: {score: 400, cars: 99, lv: 9}, runs: 7, lastAt: 5}});
ok(m.endless.best.score === 500 && m.endless.best.cars === 30 && m.endless.best.lv === 4
  && m.endless.runs === 7 && m.endless.lastAt === 10, 'tuple merge: best whole, runs/lastAt max, no Franken-best');
const m2 = G.mergeSave({max: 1, endless: {best: {score: 'x', cars: -2}, runs: 'y'}}, {max: 1});
ok(m2.endless.best.score === 0 && m2.endless.runs === 0, 'garbage endless fields sanitize to 0');

// Audit fixes: relief hint/retry/menu inert, tick after over inert,
// endOver without a run inert, Infinity clamps, HUD cache + refill pill.
G.startEndless(555);
ok(G.requestReliefHint().status === 'busy', 'relief hint inert in Endless');
G.reliefMenuAction('relief-bay');
ok(G.slots.filter(x => x.k === 'open').length === 4, 'relief menu action opens no bay in Endless');
G.END.refill = 7; G.endHud();
ok(/×7/.test(els.wave.innerHTML) && !/🚗×/.test(els.wave.innerHTML), 'refill pill short ×N (no chip clipping)');
const html1 = els.wave.innerHTML; G.endHud(); G.endHud();
ok(els.wave.innerHTML === html1, 'endHud caches next-pill innerHTML per frame');
ok(/linear-gradient/.test(els.wave.style.background), 'next pill timer/refill fill present in Endless');
G.END.score = 40; G.endOver('Gridlocked');
const runsAfterOver = G.save.endless.runs;
G.endlessTick(1); G.endlessCheck(1);
ok(G.END.score === 40 && G.save.endless.runs === runsAfterOver, 'same-frame tick/check after endOver inert');
G.goHome();
ok(els.wave.style.background === '' && els.wave.hidden && els.mast.hidden && els.mast.textContent === '',
  'goHome clears wave gradient + mast (no campaign leak)');
G.endOver('Gridlocked');
ok(G.save.endless.runs === runsAfterOver, 'endOver with no live run inert');
const mInf = G.mergeSave({max: 1, endless: {best: {score: Infinity, cars: 1e20, lv: 3}, runs: Infinity}},
  {max: 1, endless: {best: {score: 10, cars: 2, lv: 1}, runs: 2}});
ok(isFinite(mInf.endless.best.score) && mInf.endless.best.score <= 1e9 && isFinite(mInf.endless.runs),
  'Infinity/huge endless fields clamp finite');

// Bus drop-off: bus in from right -> blue pad -> riders to back of queue
// -> bus exits left -> car released to park. Spot reserved, car hidden.
G.startEndless(777);
const qBefore = G.feeders.reduce((a, F) => a + F.q.length, 0);
ok(G.endArrive() === true, 'drop-off arrival accepted');
ok(G.END.drops.length === 1 && G.END.drops[0].x > 400, 'drop bus enters from the right');
const dropCar = G.END.drops[0].b;
ok(dropCar.dropWait === 1, 'car waits off-board during drop-off');
G.endlessTick(0.6);
ok(G.END.drops[0].phase === 1 && Math.abs(G.END.drops[0].x - 343) < 2, 'bus stops at blue pad (x343 right strip, below bays)');
const qAfter = G.feeders.reduce((a, F) => a + F.q.length, 0);
ok(qAfter - qBefore === G.END.lastDrop.total && G.END.lastDrop.groups.length === 4 && G.END.lastDrop.groups[0].cap === dropCar.cap,
  'bus drops 4 cars worth of riders at pad to back of queue (' + G.END.lastDrop.total + ', first group = the car itself)');
for (let i = 0; i < 40 && G.END.drops.length; i++) G.endlessTick(0.1);
ok(G.END.drops.length === 0 && !dropCar.dropWait, 'bus exits left, car released to park');

// Home exit writes nothing campaign-side; Play then opens frontier 42.
G.goHome();
ok(!G.END.on && els.bar.style.display === '' && G.save.level === 42 && campaign() === before,
  'goHome: bar restored, campaign untouched');
G.begin();
ok(!G.END.on && G.lv.n === 42, 'Play after Endless opens frontier 42');

console.log(fails ? fails + ' failed' : 'endless all passed');
process.exit(fails ? 1 : 0);
