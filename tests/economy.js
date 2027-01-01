// Economy cut (v3.9.7): aggressive coin reduction, no free boosters from
// levels/systems/daily sources, existing balances/inventory untouched.
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
function loadGame() {
  const noop = () => {}, ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; }});
  const handlers = {}, els = {};
  const el = id => ({id, style: {}, classList: {add: noop, remove: noop, toggle: noop}, setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; }, set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => null, hidden: true, textContent: '', innerHTML: '', dataset: {}, getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0});
  global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'), addEventListener: noop, hidden: false, body: {appendChild: noop}};
  global.window = global; global.matchMedia = () => ({matches: false});
  global.localStorage = {getItem: () => null, setItem: noop};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
  global.addEventListener = noop; global.requestAnimationFrame = noop; global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return window.__p2;
}
const G = loadGame(), S = G.save;
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const g1 = src('p_game1.js'), g2 = src('p_game2.js'), shop = src('p_shop.js'), sound = src('p_sound.js'), mech = src('p_mech.js');

// Base pay + replay anti-farm + starting coins.
ok(/frontier\?\(lv\.super\?15:lv\.hard\?10:5\):0/.test(g2), 'base win 5 / hard 10 / gate 15, replay 0');
ok(/coins:20/.test(sound), 'new player starts with 20 coins');
ok(S.coins === 20, 'fresh save balance is 20');

// No free booster per attempt, and no reward definition carries a booster.
ok(/free=\{\};warnT=-1/.test(g1) && !/free=\{lift:1/.test(g1), 'no free booster each attempt');
ok(!/boost:\[/.test(g2), 'no system reward grants a booster');
ok(!/save\.ch\[[^\]]+\]=\(save\.ch\[[^\]]+\]\|\|0\)\+1/.test(g2), 'daily/system code never increments booster inventory');
// Execute the real source function rather than requiring a historical comment.
const rewardBegin = g2.indexOf('function grantReward(');
const rewardEnd = g2.indexOf('function rewardText(', rewardBegin);
if (rewardBegin < 0 || rewardEnd < 0) throw new Error('grantReward source not found');
const rewardState = {coins: 20, ch: {lift: 3, spot: 4, pull: 5, mix: 6}};
const originalInventory = JSON.stringify(rewardState.ch);
const earned = [];
const rewardFn = new Function('save', 'anaEco', 'lv', g2.slice(rewardBegin, rewardEnd) + '\nreturn grantReward;')(
  rewardState, (...args) => earned.push(args), {n: 42});
const rewardResult = rewardFn({coins: 15, boost: ['lift', 'pull'], boosts: ['mix']}, 'goal');
ok(rewardState.coins === 35 && rewardResult.coins === 15 && rewardResult.boosts.length === 0 &&
  rewardResult.converted.length === 0 && JSON.stringify(rewardState.ch) === originalInventory,
  'grantReward adds only coins even with legacy booster fields');
ok(earned.length === 1 && earned[0].join('|') === '42|coin_earn|goal|15', 'coin reward tracks the exact earned amount once');
const noCoin = rewardFn({boost: ['spot']}, 'legacy');
ok(rewardState.coins === 35 && noCoin.coins === 0 && noCoin.boosts.length === 0 &&
  JSON.stringify(rewardState.ch) === originalInventory && earned.length === 1,
  'booster-only legacy reward grants neither coins nor inventory');

// Bonus rewards: exact new values, no booster field.
ok(G.objectiveSetReward(41).coins === 10 && G.objectiveSetReward(46).coins === 15 && !G.objectiveSetReward(41).boost, 'Goal set 10 / gate set 15, no booster');
ok(G.masterySetReward(41).coins === 15 && G.masterySetReward(46).coins === 25, 'Mastery set 15 / gate set 25');
ok([41, 43, 45].map(n => G.requestFor(n).reward.coins).join(',') === '10,15,20' && !G.requestFor(41).reward.boost, 'Task reward 10/15/20, no booster');
ok(G.routeRewardFor(45).coins === 10 && G.routeRewardFor(50).coins === 20 && !G.routeRewardFor(50).boost, 'Route checkpoint 10 / gate 20, no booster');
ok([1, 2, 3, 4, 5, 8, 12, 20].map(n => G.momNext(n - 1).coins).join(',') === '5,5,5,10,25,15,20,40', 'Streak milestones 5/5/5/10/25/15/20/40');
ok(G.momNext(20).at === 30 && G.momNext(20).coins === 30, 'recurring streak chest 30 every 10');

// Daily sources demoted to small coins only.
ok(/SUP_MS=6\*3600\*1000/.test(g2) && /save\.coins\+=15;persist\(\);sfx\('coin'\);barKey='';updateBar\(\);toast\('\+15 coins'/.test(g2) && /15 free coins/.test(g2) && !/Free supplies/.test(g2), 'free coins: 15 coins every 6 hours, no booster');
ok(/PRIZES=\[\{t:'100',c:100\},\{t:'2',c:2\},\{t:'10',c:10\},\{t:'4',c:4\},\{t:'10',c:10\},\{t:'2',c:2\},\{t:'20',c:20\},\{t:'4',c:4\},\{t:'10',c:10\},\{t:'2',c:2\},\{t:'10',c:10\},\{t:'2',c:2\}\]/.test(g2), 'daily spin is coins-only, max 100 (Dec 28 layout)');

// Prices scaled to the new payout (booster = about 2-5 normal wins).
ok(/cost:25/.test(g1) && /cost:15/.test(g1) && /cost:10/.test(g1), 'in-level booster prices Lift 25 / Pull 15 / Mix 10');
ok(/unlockCost\(\)\{return 20\+unlockCount\*10\}/.test(g2), 'extra spot 20, then +10 each');
ok(/lift:\{one:25,pack:60/.test(shop) && /spot:\{one:20,pack:50/.test(shop) && /pull:\{one:15,pack:35/.test(shop) && /mix:\{one:10,pack:25/.test(shop), 'shop booster prices scaled');
ok(/STARTER=\{price:50,worth:70\}/.test(shop), 'starter bundle 50');
// scoped to the LOOKS block: badge prices (400-600) are J's Dec 30, 2026
// flair-shop decision, not part of the v3.9.7 look-price cut
ok(!/p:(200|260|340|400|480|560|600)\}/.test(shop.slice(shop.indexOf('const LOOKS='), shop.indexOf('const THEMES='))), 'look prices scaled down');

// Existing balance/inventory untouched by the cut: merge keeps both.
const merged = G.mergeSave({max: 59, level: 59, coins: 4000, ch: {lift: 12, spot: 12, sort: 12, mix: 12}}, {max: 41, level: 41, coins: 20, ch: {}});
ok(merged.coins === 4000 && merged.ch.lift === 12 && merged.ch.mix === 12 && merged.ch.pull === 12 && merged.ch.sort === 0, 'existing coins preserved, 12 Sort became 12 Pull');

// Perfect-play model to level 59 (frontier wins only, every Goal/Task/Par
// completed, unbroken streak, no daily sources, no spending, no replays).
function baseSum(a, b, normal, hard, gate) {
  let sum = 0;
  for (let n = a; n <= b; n++) { const t = G.tierOf(n); sum += t === 'x' ? gate : t === 'h' ? hard : normal; }
  return sum;
}
const oldBase = baseSum(1, 59, 20, 40, 60), newBase = baseSum(1, 59, 5, 10, 15);
const oldBonus = 175 + 250 + 450 + 200 + 1045; // goal+mastery+task+route+streak
const newBonus = 35 + 55 + 135 + 40 + 215;
const oldTotal = 80 + oldBase + oldBonus, newTotal = 20 + newBase + newBonus;
console.log(`model to 59: base ${oldBase}->${newBase}, bonus ${oldBonus}->${newBonus}, total ${oldTotal}->${newTotal}`);
ok(newBase * 4 === oldBase, 'base pay cut exactly 75%');
ok(newTotal < oldTotal * 0.3, `perfect-play total to 59 cut over 70% (${oldTotal} -> ${newTotal})`);
// Steady-state decade (levels 61-70, all systems, one recurring streak chest).
const oldDecade = baseSum(61, 70, 20, 40, 60) + 125 + 175 + 250 + 150 + 150;
const newDecade = baseSum(61, 70, 5, 10, 15) + 25 + 40 + 75 + 30 + 30;
console.log(`model per 10 (61-70): ${oldDecade} -> ${newDecade}`);
ok(newDecade < oldDecade * 0.3, `per-10-level income cut over 70% (${oldDecade} -> ${newDecade})`);

const archive = fs.readFileSync(path.join(__dirname, '..', 'WHATS-NEW-ARCHIVE.md'), 'utf8');
ok(/## v3\.9\.7 /.test(archive) && /Leaner coins/.test(archive), "What's New v3.9.7 archived (silent by existing rule)");
console.log(fails ? fails + ' failed' : 'economy all passed');
process.exit(fails ? 1 : 0);
