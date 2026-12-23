// Readability PR: color symbols, blocked-tap ghost, full-page leaderboard,
// contrast/target pass, locked bay + locked booster affordances.
const fs = require('fs');
const read = f => fs.readFileSync(f, 'utf8');
const head = read('src/p_head.html'), veh = read('src/p_veh.js'), g1 = read('src/p_game1.js'),
  g2 = read('src/p_game2.js'), g3 = read('src/p_game3.js'), shop = read('src/p_shop.js'), mech = read('src/p_mech.js');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

// --- symbols: one unique shape per rider color (10 colors + limo, which has its top hat) ---
const sym = (veh.match(/const SYM=\[([^\]]+)\]/) || [])[1].split(',').map(s => s.replace(/['\s]/g, ''));
ok(sym.length === 10 && new Set(sym).size === 10, '10 unique color symbols: ' + sym.join(' '));
ok(/drawSym\(ctx,ci,bx,-W2-1/.test(veh), 'vehicle roof-sign symbol drawn (two on Split Cars)');
ok(/drawSym\(g,ci,0,-R\*\.42/.test(g1), 'rider chest symbol in sprite');
ok(/drawSym\(o,ci,x,y-8\*kk/.test(g3), '3D rider overlay symbol');
ok(/drawSym\(ctx,a\.c,cx,cy/.test(g3), 'paint arch symbol');
ok(/save\.sym===true/.test(veh) && /'t:sym'/.test(shop) && /a==='t:sym'/.test(shop) && /symSeq/.test(shop), 'symbols default off (opt-in), Settings toggle wired with sequence');

// --- blocked tap ghost ---
ok(/fx\.push\(\{k:'blk'/.test(g2), 'blocked tap queues ghost fx');
ok(/f\.k==='blk'/.test(g3) && /setLineDash\(\[7,6\]\)/.test(g3), 'ghost path + blocker ring rendered');
ok(/still=reduced\|\|save\.fx===false/.test(g3), 'ghost respects Motion/reduced-motion (static, no pulse)');

// --- leaderboard full page + cone clear of title ---
ok(/\(shopc\|newsc\|leadc\|routec|levelsc\)/.test(g2), 'leaderboard opens as a full page');
ok(/#modal\.page \.card\.leadc\{[^}]*height:100%/.test(head), 'leaderboard page fills the screen (no gameplay bleed)');
ok(/\.card\.leadc \.leadhead\{[^}]*padding:[^}]*74px/.test(head), 'leaderboard title padded clear of the cone');

// --- contrast: white text on Play / Next / Back / green prices ---
function lum(h) {
  const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = h => 1.05 / (lum(h) + 0.05);
function stops(re, label, min) {
  const m = head.match(re);
  ok(!!m, label + ' rule present');
  if (!m) return;
  const hexes = m[0].match(/#[0-9a-f]{6}/gi) || [];
  for (const h of hexes) ok(ratio(h) >= min, `${label} white on ${h} = ${ratio(h).toFixed(2)}:1 (>= ${min})`);
}
stops(/#btnPlay\{[^}]*background:linear-gradient\([^)]+\)/, 'Play', 3);        // 28-36px bold = large text
stops(/\.big\.orange\{[^}]*background:linear-gradient\([^)]+\)/, 'Next', 3);    // 23px bold = large text
stops(/\.card\.leadc \.btns \.big\{[^}]*background:linear-gradient\([^)]+\)/, 'Leaderboard Back', 3);
stops(/button\.pk\{[^}]*background:linear-gradient\([^)]+\)/, 'green price', 4.4);
stops(/\.lcard button\.eqd\{background:#[0-9a-f]{6}/, 'Using green', 4.4);
stops(/\.bst \.tg\.pl\{[^}]*background:#[0-9a-f]{6}/, 'booster plus badge', 4.4);

// --- targets + badge inset ---
const sw = head.match(/\.card\.setc \.sw\{width:(\d+)px;height:(\d+)px/);
ok(sw && +sw[2] >= 44 && +sw[1] >= 44, `settings switch hit area ${sw && sw[1]}x${sw && sw[2]} (>= 44px)`);
ok(/\.bst \.tg\.ct\{top:-8px;right:2px/.test(head) && /\.bst \.tg\.pl\{top:-8px;right:2px/.test(head),
  'booster count/plus badges inset, no right-edge clip');
ok(/closest\('\.setr'\)/.test(g2), 'whole settings row toggles its switch');

// --- locked affordances ---
ok(/sl\.k==='lock'/.test(g3) && /unlockCost\(\)/.test(g3.split("sl.k==='lock'")[1].slice(0, 900)),
  'locked bay draws padlock + coin cost');
ok(!/shadowColor='rgba\(63,217,107/.test(g3), 'locked bay no longer glows available-green');
ok(/bo\.short/.test(g1) && /unlocks at level/.test(g1), 'locked booster shows name, purpose, unlock level');
ok(/## v3\.5 /.test(fs.readFileSync(__dirname + '/../WHATS-NEW-ARCHIVE.md', 'utf8')), "What's new v3.5 archived");

// --- runtime: locked bar, blocked ghost, symbol toggle, save merge ---
const noop = () => {};
const ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
  set: (t, k, v) => { t[k] = v; return true; }});
const handlers = {}, els = {};
function el(id) {
  return {id, style: {}, classList: {add: noop, remove: noop, toggle: noop}, setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; }, set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => ({focus: noop}), hidden: true, textContent: '', innerHTML: '', dataset: {},
    getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0};
}
global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'),
  addEventListener: noop, hidden: false, body: {appendChild: noop}};
global.window = global; global.matchMedia = () => ({matches: false});
global.localStorage = {getItem: () => null, setItem: noop, removeItem: noop};
global.innerWidth = 390; global.innerHeight = 844; global.devicePixelRatio = 2;
global.addEventListener = (t, f) => { if (t === 'error') global.__err = f; };
let raf = null; global.requestAnimationFrame = f => { raf = f; };
let T = 0; global.performance = {now: () => T};
global.navigator = {}; const timers = [];
global.setTimeout = (f, ms) => { timers.push([T + ms, f]); }; global.clearTimeout = noop;
eval(read('tests/game.js'));
const G = window.__p2;
function step(ms) {
  for (let t = 0; t < ms; t += 16) {
    T += 16; const f = raf; raf = null; if (f) f(T);
    for (const x of timers.slice()) if (x[0] <= T) { timers.splice(timers.indexOf(x), 1); x[1](); }
  }
}
ok(G.SYM.length === 10 && G.symOn() === false && G.save.sym === false && G.save.symSeq >= 1, 'symbols OFF by default for new saves (v3.9.1 hotfix)');
ok(G.save.wx === false && G.save.wxSeq >= 1, 'weather OFF by default for new saves (v3.9.3 hotfix)');
G.startLevel(1); step(200); G.barKey = ''; G.updateBar();
ok(G.scene.w === 'none', 'weather off scene has no overlay');
for (const [i, name, lv] of [[0, 'Lift', 4], [1, 'Spot', 6], [2, 'Pull', 8], [3, 'Mix', 13]]) {
  const html = els['b' + i].innerHTML;
  ok(html.includes(name) && html.includes('Lv ' + lv) && /<svg/.test(html),
    `locked booster ${name} shows art + name + Lv ${lv}`);
}
let ghost = null;
for (let n = 2; n <= 40 && !ghost; n++) {
  G.startLevel(n); step(120);
  const b = G.buses.find(b => b.st === 'lot' && !b.turn && !(b.lock > G.dep) &&
    !(G.lv.split && !G.partOpen && b.part === 2) && (() => { const pc = G.pathCheck(b); return !pc.ok && pc.blocker >= 0; })());
  if (b) { G.busTap(b.id); ghost = G.fx.find(f => f.k === 'blk'); }
}
ok(!!ghost && ghost.blk >= 0 && ghost.dist > 0, 'tapping a blocked vehicle creates the ghost path fx');
G.save.sym = true; G.save.symSeq = 2; G.buildSprites();
ok(G.symOn() === true, 'symbols opt-in on rebuilds rider sprites without error');
G.save.sym = false; G.save.symSeq = 3; G.buildSprites();
ok(G.symOn() === false, 'symbols toggle off rebuilds rider sprites without error');
// hotfix merge rules: old pre-hotfix ON (no seq) never resurrects symbols
const merged = G.mergeSave({max: 5, level: 5, coins: 500, sym: false, symSeq: 1}, {max: 9, level: 9, coins: 90, sym: true});
ok(merged.max === 9 && merged.coins === 500 && merged.sym === false && merged.symSeq === 1,
  'merge: migrated OFF beats old pre-hotfix ON, progress/coins preserved');
const mergedOld = G.mergeSave({max: 9, level: 9, coins: 90, sym: true}, {max: 5, level: 5, coins: 500, sym: true});
ok(mergedOld.sym === false && mergedOld.symSeq === 1 && mergedOld.max === 9,
  'merge: two pre-hotfix copies migrate to symbols OFF once');
const mergedOptIn = G.mergeSave({max: 9, level: 9, coins: 90, sym: false, symSeq: 1}, {max: 5, level: 5, coins: 500, sym: true, symSeq: 2});
ok(mergedOptIn.sym === true && mergedOptIn.symSeq === 2,
  'merge: later explicit opt-in ON persists over migrated OFF');
const mergedOptOut = G.mergeSave({max: 9, level: 9, coins: 90, sym: true, symSeq: 2}, {max: 5, level: 5, coins: 500, sym: false, symSeq: 3});
ok(mergedOptOut.sym === false && mergedOptOut.symSeq === 3,
  'merge: later explicit opt-out OFF persists over opt-in ON');
// weather hotfix merge rules mirror symbols
const wxMerged = G.mergeSave({max: 5, level: 5, coins: 500, wx: false, wxSeq: 1}, {max: 9, level: 9, coins: 90, wx: true});
ok(wxMerged.max === 9 && wxMerged.coins === 500 && wxMerged.wx === false && wxMerged.wxSeq === 1,
  'merge: migrated weather OFF beats old pre-hotfix ON, progress/coins preserved');
const wxMergedOld = G.mergeSave({max: 9, level: 9, coins: 90}, {max: 5, level: 5, coins: 500, wx: true});
ok(wxMergedOld.wx === false && wxMergedOld.wxSeq === 1 && wxMergedOld.max === 9,
  'merge: two pre-hotfix copies migrate to weather OFF once');
const wxMergedOptIn = G.mergeSave({max: 9, level: 9, coins: 90, wx: false, wxSeq: 1}, {max: 5, level: 5, coins: 500, wx: true, wxSeq: 2});
ok(wxMergedOptIn.wx === true && wxMergedOptIn.wxSeq === 2,
  'merge: later explicit weather opt-in ON persists over migrated OFF');
const wxMergedOptOut = G.mergeSave({max: 9, level: 9, coins: 90, wx: true, wxSeq: 2}, {max: 5, level: 5, coins: 500, wx: false, wxSeq: 3});
ok(wxMergedOptOut.wx === false && wxMergedOptOut.wxSeq === 3,
  'merge: later explicit weather opt-out OFF persists over opt-in ON');

console.log(fail ? fail + ' failed' : 'readability all passed');
process.exit(fail ? 1 : 0);
