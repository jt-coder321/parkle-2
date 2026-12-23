'use strict';
// Coin bonus multiplier mini-game (v5.3): frontier wins on 5/15/25...
// Arrow sweep tap zones outside 3x / middle 2x / center 5x. Frontier
// only (no replay farm), pending offer survives in save.bonus, claim
// once, merge tombstone cannot resurrect or block the next offer.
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
const g2 = src('p_game2.js'), head = src('p_head.html');

// Zones: outside 3, middle 2, center 5, symmetric.
ok(G.bonusMultAt(0) === 3 && G.bonusMultAt(.21) === 3 && G.bonusMultAt(.79) === 3 && G.bonusMultAt(1) === 3, 'outside zones 3x');
ok(G.bonusMultAt(.22) === 2 && G.bonusMultAt(.43) === 2 && G.bonusMultAt(.57) === 2 && G.bonusMultAt(.77) === 2, 'middle zones 2x');
ok(G.bonusMultAt(.44) === 5 && G.bonusMultAt(.5) === 5 && G.bonusMultAt(.55) === 5, 'center 5x jackpot');

// Offer rules: frontier 5/15/25 only, never replay, never other levels.
delete S.bonus;
ok(!G.bonusOffer(5, false, 15) && !S.bonus, 'replay win offers nothing (no farm)');
ok(!G.bonusOffer(6, true, 15) && !G.bonusOffer(10, true, 15) && !G.bonusOffer(14, true, 15), 'non-5 levels offer nothing');
const p = G.bonusOffer(5, true, 15);
ok(p && p.amt === 15 && p.lv === 5, 'frontier level 5 offers bonus on 15 coins');
ok(G.bonusOffer(15, true, 10).amt === 25, 'unclaimed offer carries and adds, never lost');

// Claim once: 5x on 25 pays +100 extra, second claim pays 0.
const before = S.coins;
ok(G.claimBonus(5) === 100 && S.coins === before + 100, '5x claim pays amt*(5-1) extra');
ok(G.claimBonus(5) === 0 && !G.bonusPending(), 'claim once only, pending cleared');

// Next offer after claim works; merge with old pending copy cannot
// resurrect the claimed bonus or block the new one.
const oldPending = {max: 16, level: 16, coins: 0, bonus: {lv: 15, amt: 25, seq: 1, doneSeq: 0}};
const claimed = {max: 16, level: 16, coins: 100, bonus: {lv: 15, amt: 25, seq: 1, doneSeq: 1}};
const m1 = G.mergeSave(JSON.parse(JSON.stringify(claimed)), JSON.parse(JSON.stringify(oldPending)));
ok(m1.bonus.seq <= m1.bonus.doneSeq, 'merge: claimed bonus stays claimed');
S.bonus = {lv: 15, amt: 25, seq: 1, doneSeq: 1};
const p2 = G.bonusOffer(25, true, 20);
ok(p2 && p2.amt === 20 && p2.seq === 2, 'level 25 offers fresh bonus after claim');
const m2 = G.mergeSave({max: 26, level: 26, coins: 0, bonus: JSON.parse(JSON.stringify(S.bonus))},
  {max: 16, level: 16, coins: 0, bonus: {lv: 15, amt: 25, seq: 1, doneSeq: 1}});
ok(m2.bonus.seq > m2.bonus.doneSeq && m2.bonus.amt === 20, 'merge: new pending survives old tombstone');
const before2 = S.coins;
ok(G.claimBonus(3) === 40 && S.coins === before2 + 40, '3x claim pays amt*2 extra');
ok(G.claimBonus(2) === 0, 'no double claim at 2x');

// Sheet wiring + copy + in-screen layout.
ok(/Coin bonus multiplier/.test(g2), 'heading is Coin bonus multiplier');
ok(/5x JACKPOT!/.test(g2), 'jackpot label 5x side by side');
ok(/data-a="bonus">TAP!/.test(g2) && /btn\.dataset\.a='next'/.test(g2), 'TAP button becomes Next after claim');
ok(/bonusOffer\(n,frontier,rewNow\)/.test(g2), 'win() offers from frontier + coins paid');
ok(/\.bonusbar\{[^}]*width:min\(340px,100%\)/.test(head), 'bar fits screen width');
ok(/\.winwrap \.btns\{width:min\(260px,100%\)\}/.test(head), 'buttons stay within screen');
ok(/bconf-fall/.test(head) && /bspark/.test(head), 'confetti + sparkles while waiting');
ok(/prefers-reduced-motion:reduce\)\{\.bz5/.test(head), 'reduced motion calms mini-game');
ok(/<b>\$\{m\}<\/b><i>x<\/i>/.test(g2), 'zone multiplier x below number');
ok(/per=reduced\?2880:1200/.test(g2), 'caret sweep 25% faster: one-way 1500->1200ms (reduced 3600->2880)');

console.log(fails ? fails + ' failed' : 'bonus-minigame all passed');
process.exit(fails ? 1 : 0);
