'use strict';
// Endless PURE WAVES + QUEUE: a run is a sequence of waves. Wave N
// arrives as one convoy (0.35s stagger, constant), the bus drops
// exactly the riders for those cars, clear every car -> +25 x N
// bonus -> ~3s breather (quick pop) -> next wave. No arrivals
// between waves except the 75s anti-stall trickle (its riders join
// the BACK of the queue). Riders stand in ONE queue in drop order,
// one group per car; only the front 4 groups can board. Difficulty
// is solvability (zero-slack solver-verified layouts under queue
// rules, every wave including wave 1), never speed. Queue-mode best
// lives in the parkle2.endv4 side key (endv3/endv2 are Old rules);
// the main save key parkle2 is unchanged and campaign progress stays
// byte-identical throughout.
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const head = read('src/p_head.html'), g2 = read('src/p_game2.js'), mech = read('src/p_mech.js'), end = read('src/p_endless.js');

ok(/id="btnEndless" type="button" aria-label="Endless"><span aria-hidden="true">∞<\/span>Endless<\/button>/.test(head)
  && !/COMING SOON/.test(head), 'home Endless live, no Coming Soon badge');
ok(/\$\('btnEndless'\)\.addEventListener\('click'[\s\S]{0,80}startEndless/.test(g2), 'home Endless handler starts a run');
ok(!/swapCd|next\.reverse|parkle2proto/.test(end), 'no next-car swap, no prototype save key');
ok(/genLevel\(120\)/.test(end) && /startLevel\(120,\{endless:1,board:clean\}\)/.test(end), 'board scaffold is Level 120');
ok(/ENDV_KEY='parkle2\.endv4'/.test(end) && /parkle2\.endv3/.test(end) && /parkle2\.endv2/.test(end),
  'queue-mode best in endv4 side key, old-rules bests read from endv3 + endv2');
ok(/function endGroupActive/.test(end) && /q\.wg!==undefined&&!endGroupActive\(q\.wg\)/.test(read('src/p_game2.js')),
  'queue gate: feeder entry refuses riders whose group is past the front 4');
ok(!/END_FLOOR|endFireWave|endSpecTier|END\.convoy|endInterval|tierF/.test(end), 'PR #118 pressure-floor/tier system fully removed');
ok(/WAVE_STAGGER=\.35/.test(end) && !/WAVE_STAGGER.*waveN|stagger.*0\.15/.test(end), 'convoy stagger constant 0.35s at every wave');
ok(/walkMul:1/.test(end) && !/walkMul\s*=\s*1\s*\+/.test(end), 'rider walk pace constant (no per-wave speed scaling)');
ok(/Your best/.test(mech) && /Shared Endless ranks coming soon/.test(mech) && /Old rules/.test(mech),
  'Ranks Endless = honest local best + Old rules row + shared soon');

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
const {G, els, store} = loadGame(seed);
const campaign = () => JSON.stringify({level: G.save.level, max: G.save.max, coins: G.save.coins, won: G.save.won,
  ch: G.save.ch, obj: G.save.obj, req: G.save.req, mast: G.save.mast, rel: G.save.rel, ana: G.save.ana, anaQ: G.save.anaQ});
const before = campaign();
const W = G.END._wave;
const lotCars = () => G.buses.filter(b => b.waveCar && b.st === 'lot');
const qTotal = () => G.feeders.reduce((a, F) => a + F.q.length, 0) + G.ring.filter(Boolean).length;
const toPlay = () => { let g = 0; while (G.END.phase !== 'play' && g++ < 900) G.update(0.1); };

// ---- Wave 1 flow -------------------------------------------------
G.startEndless(4242);
ok(G.state === 'play' && G.lv.n === 120 && G.END.on, 'Endless opens on the Level 120 scaffold');
ok(G.END.phase === 'arrive' && G.END.waveDef && G.END.waveDef.cars.length === 8, 'wave 1 generated: 8 cars, convoy arriving');
toPlay();
ok(G.END.phase === 'play' && lotCars().length === 8, 'wave 1 convoy parked: 8 wave cars in the lot');
ok(qTotal() === G.END.waveDef.cars.reduce((a, c) => a + c.cap, 0),
  'crowd is exactly the wave cars riders (' + qTotal() + '), no extra minting');
// Live QUEUE state: one group per car in drop order, front 4 active.
const def0 = G.END.waveDef;
ok(Array.isArray(G.END.qGroups) && G.END.qGroups.length === def0.groups.length
  && G.END.qGroups.reduce((a, g) => a + g.left, 0) === def0.cars.reduce((a, c) => a + c.cap, 0),
  'live queue mirrors the generated groups (drop order, splits included)');
ok(def0.order.join(',') === [...new Set(def0.groups.map(g => g.car))].join(',')
  && def0.cars.every((c, ci) => def0.groups.filter(g => g.car === ci).reduce((a, g) => a + g.n, 0) === c.cap),
  'arrival order = queue (group) order; split groups sum to each car cap');
ok(W.active(0) === true && (def0.groups.length < 5 || W.active(4) === false),
  'front-4 window at wave start: group 1 active, group 5 not active');
ok(G.slots.filter(s => s.k === 'open' && s.open).length === 4, 'exactly 4 open bays');
ok(els.bar.style.display === 'none', 'booster bar hidden');
ok(els.lvl.textContent === '∞ Lv 1' && els.mast.textContent === '⭐ 0' && /→/.test(els.wave.innerHTML),
  'top HUD pills: ∞ Lv 1, ⭐ score, next → following');
ok(els.toast.textContent === '∞ Endless', 'toast is icon+word only');
ok(G.buses.filter(b => b.st === 'lot').every(b => G.endParkOk(b)), 'every parked body inside beige, lanes clear');
ok(G.objRun === null && G.reqRun === null && G.mastRun === null, 'obj/req/mast runs null in Endless');
ok(G.END.walkMul === 1, 'walk pace at base for wave 1');
ok(campaign() === before && G.save.level === 42, 'campaign byte-identical at run start');

// Wave colour identity (sky theme E): the park tint target is
// palette[wave-1] and the drawn tint settles on it (~0.6s lerp); the
// Lv pill carries NO accent ring any more.
for (let i = 0; i < 10; i++) G.update(0.1);
ok(G.END.colCur === '#ff5a4e' && G.END.colDraw === '#ff5a4e',
  'wave 1 sky tint target + settled tint are palette red #ff5a4e');
ok(!/#ff5a4e/.test(els.lvl.style.boxShadow || ''), 'wave 1: no wave-colour ring on the Lv pill');
// Queue discipline in the live engine: the loop only ever carries
// riders whose group is in the front 4, and the feeder line keeps
// drop order (nobody from a later group stands ahead of an earlier).
ok(G.ring.filter(Boolean).every(q => q.wg === undefined || W.active(q.wg)),
  'loop carries only riders of active (front-4) groups');
const fwg = G.feeders.flatMap(F => F.q.map(q => q.wg)).filter(w => w !== undefined);
ok(fwg.length > 0 && fwg.every((w, i) => i === 0 || w >= fwg[i - 1]),
  'feeder line stands in drop order (group indices non-decreasing, front = earliest group)');

// Guards: boosts / VIP / buy / pay / win / lose / relief all inert.
G.boost(0); G.boost(1); G.slotTap(0); G.slotTap(5);
ok(G.pay('lift', 25) === '' && G.canPay('lift', 25) === false && G.save.coins === 777, 'pay/canPay inert, coins untouched');
G.win(); G.lose();
ok(G.state === 'play' && campaign() === before, 'win/lose guards: no campaign payout or fail record');
ok(G.reliefOfferDue(120) === false, 'relief never offered in Endless');
G.pauseMenu();
ok(/Restart run/.test(els.mcard.innerHTML) && /Ranks/.test(els.mcard.innerHTML) && !/Shop/.test(els.mcard.innerHTML),
  'pause: Resume/Restart run/Settings/Ranks/Home, no Shop');

// Zero arrivals between waves: board and crowd frozen during play.
const nb0 = G.buses.length, nq0 = qTotal();
for (let i = 0; i < 200; i++) G.update(0.1);
ok(G.buses.length === nb0 && qTotal() === nq0 && !G.END.over && G.END.phase === 'play',
  'zero arrivals during 20s of wave-1 play (no trickle before 75s)');

// Perfect line clears the wave -> quick pop with +25 in wave colour.
// Under the queue rule a bayed car may have to WAIT in its bay until
// the window reaches a group of its color, so the line is played by
// sending each car in solver order whenever a bay is free, then
// letting boarding run — not by waiting for each car to depart.
const def1 = G.END.waveDef, caps1 = def1.cars.reduce((a, c) => a + c.cap, 0);
const line = W.line(def1.cars, def1.groups);
ok(Array.isArray(line) && line.length === def1.cars.length, 'solver line (queue rules) covers every wave car');
const findCar = ci => { const dc = def1.cars[ci];
  return G.buses.findIndex(b => b.waveCar && b.x === dc.x && b.y === dc.y && b.len === dc.len && b.color === dc.color); };
const tapped = new Set();
let guard = 0;
while (tapped.size < line.length && guard++ < 9000) {
  for (const ci of line) {
    if (tapped.has(ci)) continue;
    const id = findCar(ci);
    if (id < 0 || G.buses[id].st !== 'lot') { tapped.add(ci); continue; }
    if (G.freeSlot() < 0) continue;
    G.busTap(id);
    if (G.buses[id].st !== 'lot') tapped.add(ci);
  }
  G.update(0.1);
}
ok(tapped.size === line.length, 'perfect line: every wave car sent to a bay in solver order');
let pg = 0;
while (G.END.phase !== 'pop' && pg++ < 9000) G.update(0.1);
for (let i = 0; i < 5; i++) G.update(0.1);
ok(G.END.phase === 'pop', 'wave clear goes to the quick pop, not a panel');
ok(G.END.score === caps1 + 25, 'score = riders + wave bonus 25x1 (' + G.END.score + ')');
const fxPts = G.fx.filter(f => f.k === 'pts');
ok(fxPts.length === 1 && fxPts[0].txt === '+25' && fxPts[0].c === '#ff5a4e', 'pop floats +25 in the wave colour');

// Breather (~3s incl. pop) -> wave 2 arrives, colour advances.
let g2w = 0;
while (!(G.END.lv === 2 && G.END.phase === 'play') && g2w++ < 900) G.update(0.1);
ok(G.END.lv === 2 && lotCars().length === 10, 'wave 2 arrives after the breather with 10 cars');
ok(els.lvl.textContent === '∞ Lv 2', 'pill shows the wave number: ∞ Lv 2');
for (let i = 0; i < 10; i++) G.update(0.1);
ok(G.END.colCur === '#ff9f2e' && G.END.colDraw === '#ff9f2e' && !/#ff9f2e/.test(els.lvl.style.boxShadow || ''),
  'wave 2 sky tint is palette orange #ff9f2e (changed from wave 1), still no pill ring');
ok(G.END.walkMul === 1, 'walk pace still base at wave 2 (difficulty is solvability)');

// Anti-stall trickle: nothing before 75s, then one car per 15s.
const tgt0 = G.END.waveTarget, lot0 = G.buses.filter(b => b.st === 'lot').length;
const qg0 = G.END.qGroups.length;
G.endlessTick(80);
for (let i = 0; i < 300; i++) G.update(0.1);
ok(G.END.waveTarget === tgt0 + 2, 'trickle fired at 75s and again 15s later (target ' + tgt0 + ' -> ' + G.END.waveTarget + ')');
ok(G.buses.filter(b => b.st === 'lot').length === lot0 + 2, 'trickle cars parked in the lot');
ok(G.END.qGroups.length === qg0 + 2, 'trickle cars join as new groups at the BACK of the queue (' + qg0 + ' -> ' + G.END.qGroups.length + ')');
ok(G.buses.some(b => b.wgGroup === qg0) && G.buses.some(b => b.wgGroup === qg0 + 1),
  'trickle cars carry the back-group tags ' + qg0 + ' and ' + (qg0 + 1));
ok(W.active(qg0) === false, 'a fresh trickle group at the back is NOT in the front 4');
G.endlessTick(16);
for (let i = 0; i < 300; i++) G.update(0.1);
ok(G.END.waveTarget >= tgt0 + 3 && !G.END.over, 'trickle keeps coming every 15s until the wave clears (target now ' + G.END.waveTarget + ')');

// Gridlocked after 1.0s of true jam, not before.
G.startEndless(31337);
toPlay();
// Craft a true jam: every bay filled with an unfilled car, and the
// only waiting rider matches none of them.
G.buses.forEach(b => { if (b.st === 'lot') { b.st = 'park'; b.load = 0; b.color = 0; } });
G.slots.forEach(s => s.bus = -1);
G.feeders.forEach(F => F.q.length = 0);
G.ring.fill(null);
G.feeders[0].q.push({c: 1});
G.endlessCheck(0.5);
ok(!G.END.over && G.state === 'play', 'gridlock: not over at 0.5s');
G.endlessCheck(0.6);
ok(G.END.over && G.state === 'lost' && /Gridlocked/.test(els.mcard.innerHTML), 'gridlock: over by 1.1s');
ok(G.save.endless.runs === 3, 'game over saves runs+1');
ok(/Your best/.test(els.mcard.innerHTML) && /pmstats/.test(els.mcard.innerHTML)
  && /Shared Endless ranks coming soon/.test(els.mcard.innerHTML),
  'game-over panel: Your best row (one-line stats) + shared soon');
const endv4 = JSON.parse(store['parkle2.endv4'] || 'null');
ok(endv4 && typeof endv4.score === 'number' && typeof endv4.cars === 'number' && typeof endv4.lv === 'number',
  'queue-mode best written to parkle2.endv4 side key');
ok(campaign() === before, 'campaign byte-identical after game over');

// Lot Full only after the 2.5s grace when a wave car cannot place.
G.startEndless(4242);
G.occ.fill(9999);
for (let i = 0; i < 5; i++) G.endlessTick(0.5);
ok(!G.END.over, 'lot full: grace holds through 2.5s');
G.endlessTick(0.5);
ok(G.END.over && /Lot Full/.test(els.mcard.innerHTML), 'lot full: over after 2.5s grace');

// Old-rules best in Ranks: the Endless tab handler (not reachable
// from this harness) merges save best with endPrevBest() and labels
// the pre-waves tuple "Old rules" — asserted at source level, the
// same pattern polished-menus uses for this panel.
ok(/prevB=\[best,typeof endPrevBest/.test(mech) && mech.includes('Old rules') && /tup\(prevB\)/.test(mech),
  'Ranks Endless tab: previous best from parkle2.endv3/endv2, labeled "Old rules"');

// Tuple merge: whole best from one copy, runs/lastAt by max, no mixing.
const m = G.mergeSave(
  {max: 42, endless: {best: {score: 500, cars: 30, lv: 4}, runs: 3, lastAt: 10}},
  {max: 42, endless: {best: {score: 400, cars: 99, lv: 9}, runs: 7, lastAt: 5}});
ok(m.endless.best.score === 500 && m.endless.best.cars === 30 && m.endless.best.lv === 4
  && m.endless.runs === 7 && m.endless.lastAt === 10, 'tuple merge: best whole, runs/lastAt max, no Franken-best');
const m2 = G.mergeSave({max: 1, endless: {best: {score: 'x', cars: -2}, runs: 'y'}}, {max: 1});
ok(m2.endless.best.score === 0 && m2.endless.runs === 0, 'garbage endless fields sanitize to 0');
const mInf = G.mergeSave({max: 1, endless: {best: {score: Infinity, cars: 1e20, lv: 3}, runs: Infinity}},
  {max: 1, endless: {best: {score: 10, cars: 2, lv: 1}, runs: 2}});
ok(isFinite(mInf.endless.best.score) && mInf.endless.best.score <= 1e9 && isFinite(mInf.endless.runs),
  'Infinity/huge endless fields clamp finite');

// endOver without a live run is inert; tick/check after over are inert.
G.startEndless(555);
toPlay();
G.endOver('Gridlocked');
const runsAfterOver = G.save.endless.runs, scoreAfterOver = G.END.score;
G.endlessTick(1); G.endlessCheck(1);
ok(G.END.score === scoreAfterOver && G.save.endless.runs === runsAfterOver, 'same-frame tick/check after endOver inert');
G.goHome();
G.endOver('Gridlocked');
ok(G.save.endless.runs === runsAfterOver, 'endOver with no live run inert');

// Home exit writes nothing campaign-side; Play then opens frontier 42.
ok(!G.END.on && els.bar.style.display === '' && G.save.level === 42 && campaign() === before,
  'goHome: bar restored, campaign untouched');
G.begin();
ok(!G.END.on && G.lv.n === 42, 'Play after Endless opens frontier 42');

console.log(fails ? fails + ' failed' : 'endless all passed');
process.exit(fails ? 1 : 0);
