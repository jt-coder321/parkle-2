// Analytics expansion harness (Dec 29, 2026 build): a seeded session emits
// the new economy/identity/session events with correct amounts and keys,
// aggregation folds them per the rules (pid in the key, amounts summed,
// session amount = last balance), and a failed flush keeps the queue.
// Standalone: node tests/analytics-eco.js
const fs = require('fs'), vm = require('vm'), path = require('path');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

// ---------- Part A: queue + aggregation + flush, from the real sources
const sound = fs.readFileSync('src/p_sound.js', 'utf8');
const mech = fs.readFileSync('src/p_mech.js', 'utf8');
const store = {};
const ctx = {console, localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }}, window: {}, navigator: {}, setTimeout, fetch: null};
ctx.playerKey = () => 'a'.repeat(32);
ctx.ownerKey = () => 'f'.repeat(32);
vm.createContext(ctx);
const a = sound.indexOf('let save='), b = sound.indexOf('// ===== sound');
vm.runInContext(sound.slice(a, b) + ';this.save=save;this.anaQueue=anaQueue;this.anaEco=anaEco;this.anaStart=anaStart;this.anaMove=anaMove;this.anaBoost=anaBoost;this.anaEnd=anaEnd;this.anaRescue=anaRescue;this.anaUnlock=anaUnlock;this.anaError=anaError;this.envParseUA=envParseUA;this.envSrcOf=envSrcOf;this.envProbe=envProbe;', ctx);
ctx.save.lbName = 'Tester'; ctx.save.coins = 500;
// aggregation + flush, lifted verbatim from p_mech.js
const aggSrc = mech.slice(mech.indexOf('let anaBusy'), mech.indexOf("if(SB)setTimeout(()=>{nameChecked=true"));
vm.runInContext(aggSrc + ';this.anaAggregateQueue=anaAggregateQueue;this.anaFlush=anaFlush;this.anaAggregate=anaAggregate;this.__resetFlush=()=>{anaNextTry=0;anaBackoff=0};', ctx);
ctx.SB = {url: 'https://example.invalid', key: 'k'};
ctx.persistLocal = () => {};
ctx.writeSave = () => ({main: true, native: null});
ctx.sbAuth = async () => ({token: 'tok-1', uid: 'u-1'});
const Q = () => ctx.save.anaQ;

// economy emit: amount, source key, pid + pname
ctx.anaEco(45, 'coin_earn', 'route', 20);
let e = Q().find(x => x.event === 'coin_earn');
ok(e && e.amount === 20 && e.booster === 'route' && e.pid === 'a'.repeat(32) && e.pname === 'Tester', 'coin_earn carries amount, source key, pid and pname');
// difficulty events: pid yes, pname no
ctx.anaStart(7); ctx.anaMove(); ctx.anaBoost('lift'); ctx.anaEnd('win', 30);
const st = Q().find(x => x.event === 'start'), wn = Q().find(x => x.event === 'win'), bo = Q().find(x => x.event === 'booster');
ok(st && st.pid && !('pname' in st), 'start event: pid attached, no pname');
ok(wn && wn.pid && !('pname' in wn), 'win event: pid attached, no pname');
ok(bo && bo.pid && bo.pname === 'Tester', 'booster event: pid + pname');
// first_clear: level 7 had no prior fails/restarts in this save
ok(Q().some(x => x.event === 'first_clear' && x.level === 7), 'first_clear emitted on a clean first win');
// ...but not when the level already has a fail on record
ctx.anaStart(8); ctx.anaEnd('dead', 10); ctx.anaStart(8); ctx.anaEnd('win', 20);
ok(!Q().some(x => x.event === 'first_clear' && x.level === 8), 'no first_clear after a prior fail');
// rescue / unlock count events now queue
ctx.anaStart(9); ctx.anaRescue(); ctx.anaUnlock();
ok(Q().some(x => x.event === 'rescue' && x.level === 9) && Q().some(x => x.event === 'unlock' && x.level === 9), 'rescue and unlock events queue');
// session event shape (sessEmit's call, replicated): level=wins, moves=starts, sec=duration, amount=balance
ctx.anaQueue(2, 'session', '2026-12-29', 4, 600, {amt: 321, id: 1});
const se = Q().find(x => x.event === 'session');
ok(se && se.level === 2 && se.moves === 4 && se.sec === 600 && se.amount === 321 && se.pname === 'Tester', 'session event: wins/starts/duration/balance + identity');

// ---------- error capture (Dec 30, 2026): shape, cap, dedupe, charset.
// Labels are a client-side enum constrained to the live booster
// charset; the raw message is never queued. Max 5 per sitting.
const errQ = () => Q().filter(x => x.event === 'error');
ctx.anaError('js:typeerror');
let ee = errQ()[0];
ok(ee && ee.booster === 'js:typeerror' && ee.level === 0 && !('pname' in ee) && !('amount' in ee), 'error event: label only, no pname, no amount');
ctx.anaError('js:typeerror');
ok(errQ().length === 1, 'error dedupe: the same label folds to one queued event per sitting');
ctx.anaError('<script>alert(1)</script>');
ok(errQ().some(x => x.booster === 'js:other') && !errQ().some(x => /</.test(x.booster || '')), 'error label: an unclassifiable label becomes js:other, never raw text');
for (const l of ['js:rangeerror', 'js:referenceerror', 'js:syntaxerror']) ctx.anaError(l);
ok(errQ().length === 5, 'error cap: five distinct labels queued');
ctx.anaError('promise:unhandled');
ok(errQ().length === 5 && !errQ().some(x => x.booster === 'promise:unhandled'), 'error cap: a sixth distinct label is dropped for the sitting');
ok(errQ().every(x => /^[a-z0-9_+:-]{1,40}$/.test(x.booster)), 'error labels: every queued label matches the live booster charset');

// ---------- env probe fixtures: classic UA parse + referrer class.
// Samsung Internet on Android, iOS Safari, desktop Chrome (reduced
// UA: no model token -> null, never a guess), Firefox on Android.
const ua1 = ctx.envParseUA('Mozilla/5.0 (Linux; Android 15; SM-F966U Build/AP3A.240905.015) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/131.0.6778.260 Mobile Safari/537.36');
ok(ua1.model === 'SM-F966U' && ua1.os === 'Android 15' && ua1.browser === 'Samsung Internet 27.0', 'ua fixture: Samsung Android model/os/browser extracted');
const ua2 = ctx.envParseUA('Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1');
ok(ua2.model === 'iPhone' && ua2.os === 'iOS 17.2' && ua2.browser === 'Safari 17.2', 'ua fixture: iOS Safari extracted');
const ua3 = ctx.envParseUA('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
ok(ua3.model === null && ua3.os === 'Linux' && ua3.browser === 'Chrome 131.0.0.0', 'ua fixture: reduced desktop UA degrades model to null');
const ua4 = ctx.envParseUA('Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0');
ok(ua4.model === null && ua4.os === 'Android 14' && ua4.browser === 'Firefox 133.0', 'ua fixture: Firefox Android, no model token -> null');
const ua0 = ctx.envParseUA('');
ok(ua0.model === null && ua0.os === null && ua0.browser === null, 'ua fixture: empty UA -> all null');
const probe = ctx.envProbe();
ok(probe && probe.src === 'direct' && probe.model === null && probe.app === false, 'env probe: bare harness environment degrades to nulls + direct, no throw');
ok(ctx.envSrcOf('').src === 'direct' && ctx.envSrcOf(null).src === 'direct', 'referrer: empty -> direct');
const rs1 = ctx.envSrcOf('https://www.google.com/search?q=bus+game');
ok(rs1.src === 'search' && rs1.host === 'google.com', 'referrer: google -> search, host only');
const rs2 = ctx.envSrcOf('https://www.instagram.com/p/abc/');
ok(rs2.src === 'social' && rs2.host === 'instagram.com', 'referrer: instagram -> social');
const rs3 = ctx.envSrcOf('https://news.example.com/story');
ok(rs3.src === 'other' && rs3.host === 'news.example.com', 'referrer: unknown host -> other with host');
ok(ctx.envSrcOf('not a url').src === 'other', 'referrer: unparseable -> other, no host');

// aggregation rules
const rows = ctx.anaAggregateQueue([
  {level: 45, event: 'coin_earn', booster: 'route', version: '5.56', moves: 0, sec: 0, amount: 20, pid: 'p1', pname: 'A'},
  {level: 45, event: 'coin_earn', booster: 'route', version: '5.56', moves: 0, sec: 0, amount: 10, pid: 'p1', pname: 'A'},
  {level: 45, event: 'coin_earn', booster: 'route', version: '5.56', moves: 0, sec: 0, amount: 7, pid: 'p2', pname: 'B'},
  {level: 2, event: 'session', booster: '2026-12-29', version: '5.56', moves: 4, sec: 600, amount: 100, pid: 'p1', pname: 'A'},
  {level: 1, event: 'session', booster: '2026-12-29', version: '5.56', moves: 2, sec: 300, amount: 150, pid: 'p1', pname: 'A'},
]);
const r1 = rows.filter(r => r.event === 'coin_earn' && r.pid === 'p1'), r2 = rows.filter(r => r.event === 'coin_earn' && r.pid === 'p2'), rs = rows.filter(r => r.event === 'session');
ok(r1.length === 1 && r1[0].amount === 30 && r1[0].count === 2, 'aggregation: same-player coin rows fold, amounts sum');
ok(r2.length === 1 && r2[0].amount === 7, 'aggregation: pid is in the key (no cross-player fold)');
ok(rs.length === 1 && rs[0].amount === 150 && rs[0].sec === 900 && rs[0].count === 2, 'aggregation: session amount is the LAST balance, seconds sum');

// ---------- Part D: data-page rendering escapes forged analytics rows.
// Analytics INSERT is open to anyone with the public key, so earn/spend
// keys, relief/shop-view keys, session day keys and pids are attacker
// strings. Render the real anaMenu (lifted from p_shop.js) against a
// hand-built aggregate carrying markup payloads and drive its own
// action callback through Overview, Economist, Item Detail, Players,
// Player Detail and Sessions: payloads must come out as inert text.
const shopSrc = fs.readFileSync('src/p_shop.js', 'utf8');
const dstore = {};
const dctx = {console, window: {}, navigator: {}, setTimeout,
  localStorage: {getItem: k => dstore[k] ?? null, setItem: (k, v) => { dstore[k] = String(v); }, removeItem: k => { delete dstore[k]; }}};
dctx.save = {anaQ: [], coins: 0};
dctx.anaExport = () => ({levels: {}, loop: null});
dctx.settingsMenu = () => {};
dctx.toast = () => {};
dctx.$ = () => null;
dctx.bbFoot = () => '<div class="pmfoot"></div>';
dctx.__cap = {};
dctx.modal = (html, cb) => { dctx.__cap.html = html; dctx.__cap.cb = cb; };
vm.createContext(dctx);
const menuSrc = shopSrc.slice(shopSrc.indexOf('let anaTaps'), shopSrc.indexOf('function setAct'));
vm.runInContext(menuSrc + ';this.anaMenu=anaMenu;this.__setShared=g=>{anaShared=g};this.__setView=v=>{anaView=v};', dctx);
const XSS = '<svg onload=window.__xss=1>', XPID = '"><svg onload=window.__xss=1>';
const xPlayer = {pid: XPID, name: 'Tester', boost: 1, spend: 25, earn: 50, spendBy: {[XSS]: 25}, earnBy: {[XSS]: 50}, starts: 3, wins: 2, last: 5, bal: 100, balAt: '2026-12-29T00:00:00Z', days: {'2026-12-29': 1}, sessN: 1, sessSec: 60};
dctx.__setShared({rows: 10,
  lv: {5: {starts: 5, wins: 2, dead: 1, restarts: 0, boosters: 0, clean: 2, boostWins: 0, fc: 0, reliefOff: 0, reliefTake: 0, rescues: 0, unlocks: 0, restartMoves: 0, winMoves: 20, winSec: 80}},
  earn: {[XSS]: 50}, spend: {[XSS]: 25}, earnN: {[XSS]: 1}, spendN: {[XSS]: 1},
  ecoDays: {'2026-12-29': {earn: 50, spend: 25}},
  players: [xPlayer], trails: [{pid: XPID, last: 5, starts: 3, wins: 2, dead: 0}], quit: {5: 1},
  sessDays: {[XSS]: {n: 1, sec: 60, starts: 2, wins: 1}},
  spin: {n: 0, amt: 0, jack: 0, seg: {}, pow: {}, ord: {}},
  bonus: {offers: 0, offerAmt: 0, claims: 0, granted: 0, tapMs: 0, pos: 0, byMult: {}},
  relief: {offers: 1, takes: {[XSS]: 1}}, shop: {open: 1, views: {[XSS]: 2}}});
const dHtml = () => dctx.__cap.html;
const dAct = (a) => dctx.__cap.cb(a);
const dFind = (re) => { const m = dHtml().match(re); return m && m[1]; };
const xssClean = (where) => {
  ok(!dHtml().includes('<svg onload'), 'xss: no live payload markup in ' + where);
  ok(!dHtml().includes('"><svg'), 'xss: no attribute breakout in ' + where);
};
dctx.anaMenu();
xssClean('Overview');
ok(dHtml().includes('svg onload=window.__xss=1'), 'xss: forged earn key renders as inert text on Overview');
dAct('aview:economist');
xssClean('Economist');
ok(dHtml().includes('svg onload=window.__xss=1'), 'xss: forged keys render as inert text on Economist');
const itm = dFind(/data-a="(aitm:spend:[^"]*)"/);
ok(!!itm, 'xss: item action survives as one attribute value');
dAct(itm);
xssClean('Item Detail');
ok(dHtml().includes('<h2>svg onload=window.__xss=1</h2>'), 'xss: item title is the inert key text');
dAct('ahome'); dAct('aview:players');
xssClean('Players');
const plr = dFind(/data-a="(aplr:[^"]*)"/);
ok(plr === 'aplr:svg onload=window.__xss=1', 'xss: forged pid stays inside the aplr attribute');
dctx.__setView({kind: 'player', pid: XPID}); dctx.anaMenu();
xssClean('Player Detail');
ok(dHtml().includes('svg onload=window.__xss=1'), 'xss: forged keys render as inert text on Player Detail');
dAct('ahome'); dAct('aview:sess');
xssClean('Sessions');
ok(dctx.__xss === undefined && dctx.window.__xss === undefined, 'xss: payload never executed');

// ---------- Part D2: This Device view shows the owner key (setup line).
// The key is device-local: rendered here behind the PIN gate so the
// owner can read it for the server-side list, and nowhere else.
dctx.ownerKey = () => 'e'.repeat(32);
dctx.anaExport = () => ({levels: {}, loop: {winToNext: 0, next: 0, wins: 0, quitAfterWin: 0, route: {opens: 0, landmarkWins: 0}, momentum: {count: 0, paused: false, pauses: 0}}});
dctx.__setView({kind: 'device'}); dctx.anaMenu();
ok(dHtml().includes('Owner key') && dHtml().includes('e'.repeat(32)), 'owner key: This Device view shows this device owner key');
ok(!JSON.stringify(dctx.save).includes('e'.repeat(32)), 'owner key: the key never enters the save object');

// ---------- Part D3: the LOCKED menu itself (the Dec 30 setup flaw).
// On a locked device the home view used to render ONLY the locked
// note, so This Device — and the Owner key on it — was unreachable
// and the owner could never read the key the server list needs.
// Drive anaMenu at the home view with a locked shared state and
// navigate through the menu's own action callback, never __setView.
dctx.__setShared({locked: 1});
dctx.__setView({kind: 'home'}); dctx.anaMenu();
ok(dHtml().includes('Owner sign-in required — this device is not on the owner list'), 'locked menu: locked note renders on the home view');
ok(dHtml().includes('Owner key') && dHtml().includes('e'.repeat(32)), 'locked menu: owner key row renders on the locked screen with this device key');
ok(!dHtml().includes('Data · Overview') && !dHtml().includes('PLAYERS'), 'locked menu: no chart data renders behind the locked note');
ok(dHtml().includes('aview:device'), 'locked menu: a This Device row is offered on the locked screen');
dAct('aview:device');
ok(dHtml().includes('This device') && dHtml().includes('Owner key') && dHtml().includes('e'.repeat(32)), 'locked menu: This Device opens from the locked screen and shows the key');
dAct('aback');
ok(dHtml().includes('Owner sign-in required — this device is not on the owner list') && dHtml().includes('e'.repeat(32)), 'locked menu: back returns to the locked screen with the key row');

// ---------- Part D4: player profile expansion (Dec 30, 2026).
// Three fixture players against the real anaMenu: a full profile row,
// a pre-expansion player (analytics history, no parkle2_players row),
// and a profile-row player with no sittings and most env fields null.
// Absent fields are OMITTED, never zero-filled; env strings are
// device-controlled input and must render escaped.
dctx.sessDay = ts => { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const todayK = dctx.sessDay(Date.now());
const baseP = {boost: 0, spend: 0, earn: 0, spendBy: {}, earnBy: {}, starts: 0, wins: 0, last: 0, bal: null, balAt: '', err: {}, errN: 0, errLast: '', errAt: ''};
const fullP = {...baseP, pid: 'p-full', name: 'Full', boost: 3, spend: 40, earn: 90, bal: 120, balAt: '2026-12-30T00:00:00Z', days: {[todayK]: 1}, sessN: 4, sessSec: 3600, sessDays: {[todayK]: 2}, err: {'js:typeerror': 2}, errN: 2, errLast: 'js:typeerror', errAt: '2026-12-30T01:00:00Z'};
const preP = {...baseP, pid: 'p-pre', name: 'Pre', days: {'2026-12-29': 1}, sessN: 1, sessSec: 300, sessDays: {'2026-12-29': 1}};
const nosP = {...baseP, pid: 'p-nos', name: 'Nos', days: {}, sessN: 0, sessSec: 0, sessDays: {}};
dctx.__setShared({rows: 30, lv: {}, earn: {}, spend: {}, earnN: {}, spendN: {}, ecoDays: {},
  players: [fullP, preP, nosP],
  trails: [{pid: 'p-full', last: 42, starts: 10, wins: 6, dead: 2, lv: {41: {starts: 2, wins: 2, winSec: 100}, 42: {starts: 4, wins: 1, winSec: 120}}}],
  quit: {}, sessDays: {}, spin: {n: 0, amt: 0, jack: 0, seg: {}, pow: {}, ord: {}}, bonus: {offers: 0, offerAmt: 0, claims: 0, granted: 0, tapMs: 0, pos: 0, byMult: {}}, relief: {offers: 0, takes: {}}, shop: {open: 0, views: {}},
  prof: {'p-full': {pid: 'p-full', first_seen: '2026-12-28T10:00:00Z', last_active: '2026-12-30T18:00:00Z', model: XSS, os: 'Android 15', browser: 'Samsung Internet 27.0', app: true, lang: 'en-US', tz: 'America/Los_Angeles', src: 'other', ref_host: XPID, screen: '412x915@2.6 vp390x844'},
         'p-nos': {pid: 'p-nos', first_seen: '2026-12-30T09:00:00Z', last_active: '2026-12-30T09:05:00Z', model: null, os: 'Android 14', browser: null, app: false, lang: null, tz: null, src: 'direct', ref_host: null, screen: null}}});
dctx.__setView({kind: 'player', pid: 'p-full'}); dctx.anaMenu();
xssClean('Player profile (full, env strings)');
ok(dHtml().includes('svg onload=window.__xss=1'), 'profile full: forged model renders as inert text');
ok(dHtml().includes('SITTINGS') && dHtml().includes('PLAY TIME') && dHtml().includes('2 this week'), 'profile full: Sittings + Play time tiles with the per-week sub-line');
ok(dHtml().includes('Play pattern') && dHtml().includes('Stopped at 42') && dHtml().includes('Level detail'), 'profile full: Play pattern with quit level + Level detail drill-down');
ok(dHtml().includes('About this player') && dHtml().includes('Android 15') && dHtml().includes('Samsung Internet 27.0') && dHtml().includes('America/Los_Angeles') && dHtml().includes('First seen') && dHtml().includes('Last active'), 'profile full: About rows render the reported fields');
ok(dHtml().includes('How they arrived') && dHtml().includes('Another site'), 'profile full: arrival section renders');
ok(dHtml().includes('Errors: 2'), 'profile full: Errors section shows the count');
dAct('alvp:p-full');
ok(dHtml().includes('Level 42') && dHtml().includes('avg win 120s') && dHtml().includes('Level 41'), 'level detail: per-level attempts/wins/avg win time');
dAct('aback'); dAct('aerr:p-full');
ok(dHtml().includes('js:typeerror') && dHtml().includes('<h2>Errors</h2>'), 'error detail: counts by label');
dctx.__setView({kind: 'player', pid: 'p-pre'}); dctx.anaMenu();
ok(dHtml().includes('Device details start collecting the next time this player opens the updated game.'), 'profile pre-expansion: the honest note card replaces About');
ok(!dHtml().includes('About this player') && !dHtml().includes('How they arrived'), 'profile pre-expansion: no fabricated About/arrival sections');
ok(dHtml().includes('Play pattern') && dHtml().includes('SITTINGS'), 'profile pre-expansion: play pattern + tiles still render from analytics');
ok(!dHtml().includes('<h3>Errors</h3>'), 'profile pre-expansion: zero errors = no Errors section');
dctx.__setView({kind: 'player', pid: 'p-nos'}); dctx.anaMenu();
ok(dHtml().includes('About this player') && dHtml().includes('<b>System</b>') && dHtml().includes('Android 14'), 'profile sparse: reported fields render');
ok(!dHtml().includes('<b>Device</b>') && !dHtml().includes('<b>Browser</b>') && !dHtml().includes('<b>Timezone</b>') && !dHtml().includes('<b>Screen</b>'), 'profile sparse: unreported fields are omitted, not zero-filled');
ok(dHtml().includes('<small>Web</small>') && dHtml().includes('A link or typed address'), 'profile sparse: web play + direct arrival render in plain words');

// flush failure keeps the queue; success drains exactly what was sent
(async () => {
  // Jan 1, 2027: uploads go to the parkle2_ana_ingest RPC with the live session only.
  store['parkle2.sb'] = JSON.stringify({token: 'tok-1', refresh: 'r', exp: Math.floor(Date.now() / 1000) + 3600, uid: 'u-1'});
  ctx.save.anaQ = [{level: 1, event: 'win', booster: null, version: '5.56', moves: 3, sec: 9, pid: 'a'.repeat(32), u: 'p0-flush-fixture'}];
  ctx.fetch = async () => ({ok: false, status: 500});
  await ctx.anaFlush();
  ok(ctx.save.anaQ.length === 0 && typeof ctx.save.anaB === 'string', 'flush failure: events kept in the saved pending batch');
  ctx.__resetFlush();
  let sent = null;
  ctx.fetch = async (u, o) => { sent = {u, o}; return {ok: true, status: 200, json: async () => ({ok: true, accepted: 1})}; };
  await ctx.anaFlush();
  ok(ctx.save.anaQ.length === 0 && !ctx.save.anaB, 'flush success: sent events leave the queue');
  ok(sent && /\/rest\/v1\/rpc\/parkle2_ana_ingest$/.test(sent.u) && sent.o.headers.Authorization === 'Bearer tok-1', 'flush: protected RPC with the session token, never the open table');
  delete store['parkle2.sb'];

  // ---------- read path: the owner-gate RPC (parkle2_ana_read)
  const anaCalls = [];
  const arow = (o) => Object.assign({level: 1, event: 'start', booster: null, moves: 0, sec: 0, count: 1, amount: 0, pid: 'p1', pname: null, created_at: '2026-12-29T00:00:00Z'}, o);
  ctx.fetch = async (u, o) => {
    anaCalls.push({u, o});
    const b = JSON.parse(o.body);
    if (b.p_offset === 0) return {ok: true, status: 200, json: async () => Array.from({length: 1000}, () => arow({}))};
    return {ok: true, status: 200, json: async () => [
      arow({event: 'coin_earn', booster: 'route', amount: 40, pid: 'a'.repeat(32), pname: 'Tester', created_at: '2026-12-29T01:00:00Z'}),
      arow({level: 2, event: 'session', booster: '2026-12-29', moves: 4, sec: 600, amount: 321, pid: 'a'.repeat(32), pname: 'Tester', created_at: '2026-12-29T01:05:00Z'}),
    ]};
  };
  const g = await ctx.anaAggregate();
  ok(g && !g.locked && g.rows === 1002, 'owner read: RPC pages fold into the aggregate (1002 rows)');
  ok(anaCalls.length === 2 && anaCalls.every(c => /\/rest\/v1\/rpc\/parkle2_ana_read$/.test(c.u)), 'owner read: reads go to the parkle2_ana_read RPC, not the table');
  const b0 = JSON.parse(anaCalls[0].o.body), b1 = JSON.parse(anaCalls[1].o.body);
  ok(b0.p_pid === 'f'.repeat(32) && b0.p_limit === 1000 && b0.p_offset === 0 && b1.p_offset === 1000, 'owner read: body carries the owner key + limit/offset paging');
  ok(b0.p_pid !== 'a'.repeat(32), 'owner read: the RPC credential is the owner key, never the pid');
  ok(anaCalls[0].o.headers.Authorization === 'Bearer tok-1' && anaCalls[0].o.headers.apikey === 'k', 'owner read: anon-auth Bearer token + apikey headers');
  ok(g.earn.route === 40, 'owner read: economy rows aggregate (earn route 40)');
  const pl1 = g.players.find(p => p.pid === 'a'.repeat(32));
  ok(pl1 && pl1.bal === 321 && pl1.name === 'Tester', 'owner read: session balance + name land on the player');
  for (const st of [403, 401, 404]) {
    ctx.fetch = async () => ({ok: false, status: st});
    const r = await ctx.anaAggregate();
    ok(r && r.locked === 1, 'owner read: RPC ' + st + ' returns the locked sentinel');
  }
  ctx.fetch = async () => ({ok: false, status: 500});
  ok((await ctx.anaAggregate()) === null, 'owner read: RPC 500 stays a plain failure (null), not locked');

  // ---------- Part B: full game, seeded save (session boot-close + bonus + shop)
  const noop = () => {}, ctxP = new Proxy({}, {get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; }});
  const handlers = {}, els = {};
  const el = id => ({id, style: {}, classList: {add: noop, remove: noop, toggle: noop}, setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; }, set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => null, querySelectorAll: () => [], hidden: true, textContent: '', innerHTML: '', dataset: {}, getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0});
  const seed = {v: 1, level: 20, max: 20, coins: 321, won: {}, sound: false, music: false, vib: false, fx: false, wx: false, g3: false,
    lbName: 'Tester', pid: 'b'.repeat(32), ana: {lv: {}}, anaQ: [], sess: {sec: 600, starts: 4, wins: 2, day: '2026-12-29'}, bakPrompt: 1};
  const ls = {}; ls['parkle2'] = JSON.stringify(seed);
  global.document = {getElementById: id => els[id] || (els[id] = el(id)), createElement: () => el('c'), addEventListener: noop, hidden: false, body: {appendChild: noop, style: {}}, querySelector: () => null};
  global.window = global; global.matchMedia = () => ({matches: false});
  global.localStorage = {getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; }};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
  global.addEventListener = noop; global.requestAnimationFrame = noop; global.performance = {now: () => 1000};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop; global.setInterval = () => 0; global.clearInterval = noop; global.fetch = async () => ({ok: true, json: async () => []});
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  const G = window.__p2, S = G.save;
  const q2 = () => S.anaQ || [];
  const sev = q2().find(x => x.event === 'session');
  ok(sev && sev.level === 2 && sev.moves === 4 && sev.sec === 600 && sev.booster === '2026-12-29' && sev.amount === 321 && sev.pid === 'b'.repeat(32) && sev.pname === 'Tester',
    'boot closes the previous sitting: session event with wins/starts/duration/balance/identity');
  ok(S.sess && S.sess.sec === 0 && S.sess.starts === 0, 'a fresh sitting starts at boot');
  // bonus offer + claim
  const p = G.bonusOffer(15, true, 50);
  ok(p && q2().some(x => x.event === 'bonus_offer' && x.amount === 50 && x.pname === 'Tester'), 'bonus_offer emitted with amount + identity');
  const before = S.coins, extra = G.claimBonus(5);
  const bc = q2().find(x => x.event === 'bonus_claim');
  ok(extra === 200 && S.coins === before + 200 && bc && bc.booster === 'x5' && bc.amount === 200, 'bonus_claim emitted: x5, extra 200, coins paid');
  ok(q2().some(x => x.event === 'coin_earn' && x.booster === 'bonus_mult' && x.amount === 200), 'coin_earn bonus_mult emitted');
  // shop purchase
  S.coins = 500;
  try { G.openShop('hud'); G.shopAct('one:lift'); } catch (e) { console.log('  (shop drive note:', e.message + ')'); }
  const sp = q2().find(x => x.event === 'coin_spend');
  ok(sp && sp.booster === 'shop:one:lift' && sp.amount === 25 && sp.pname === 'Tester', 'shop purchase emits coin_spend shop:one:lift 25 + identity');
  const so = q2().find(x => x.event === 'shop_open');
  ok(!!so, 'shop_open emitted');

  // ---------- Part C: data page rendering against the owner-gate RPC.
  // Fresh full-game boots with PARKLE2_SB set: an allowed RPC answer
  // renders the views; a refused one renders the locked note instead.
  const tick = async (n) => { for (let i = 0; i < (n || 300); i++) await Promise.resolve(); };
  const bootAna = (fetchImpl) => {
    const els2 = {};
    const el2 = id => ({id, style: {}, classList: {add: noop, remove: noop, toggle: noop}, setAttribute: noop, offsetWidth: 1,
      addEventListener: noop, set onclick(f) {}, querySelector: () => null, querySelectorAll: () => [], hidden: true, textContent: '', innerHTML: '', dataset: {}, getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0});
    const ls2 = {}; ls2['parkle2'] = JSON.stringify(seed);
    global.document = {getElementById: id => els2[id] || (els2[id] = el2(id)), createElement: () => el2('c'), addEventListener: noop, hidden: false, body: {appendChild: noop, style: {}}, querySelector: () => null};
    global.localStorage = {getItem: k => (k in ls2 ? ls2[k] : null), setItem: (k, v) => { ls2[k] = String(v); }, removeItem: k => { delete ls2[k]; }};
    global.PARKLE2_SB = {url: 'https://example.invalid', key: 'k'};
    global.fetch = fetchImpl;
    eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8').replace('window.PARKLE2_SB={', 'window.PARKLE2_SB_X={'));
    return window.__p2;
  };
  const authOk = {ok: true, status: 200, json: async () => ({access_token: 'tok', refresh_token: 'r', expires_in: 3600, user: {id: 'u-1'}})};
  const ANA_ROWS = [
    {level: 5, event: 'start', booster: null, moves: 0, sec: 0, count: 3, amount: 0, pid: 'b'.repeat(32), pname: null, created_at: '2026-12-29T00:00:00Z'},
    {level: 5, event: 'win', booster: null, moves: 12, sec: 40, count: 2, amount: 0, pid: 'b'.repeat(32), pname: null, created_at: '2026-12-29T00:01:00Z'},
    {level: 0, event: 'coin_earn', booster: 'win_base', moves: 0, sec: 0, count: 2, amount: 40, pid: 'b'.repeat(32), pname: 'Tester', created_at: '2026-12-29T00:02:00Z'},
    {level: 2, event: 'session', booster: '2026-12-29', moves: 4, sec: 600, count: 1, amount: 321, pid: 'b'.repeat(32), pname: 'Tester', created_at: '2026-12-29T00:03:00Z'},
  ];
  const rpcCalls = [];
  const fetchOk = async (u, o) => {
    if (/\/auth\/v1\//.test(u)) return authOk;
    if (/rpc\/parkle2_ana_read/.test(u)) { rpcCalls.push(JSON.parse(o.body)); return {ok: true, status: 200, json: async () => ANA_ROWS}; }
    return {ok: true, status: 200, json: async () => []};
  };
  const GA = bootAna(fetchOk);
  GA.anaMenu();
  await tick();
  const htmlA = GA.mcard;
  ok(htmlA.includes('Data · Overview'), 'owner gate: allowed device renders the data Overview');
  ok(htmlA.includes('EARNED') && htmlA.includes('<b>40</b>'), 'owner gate: overview shows the folded RPC economy data');
  const ownA = global.localStorage.getItem('parkle2.own');
  ok(/^[0-9a-f]{32}$/.test(ownA || '') && ownA !== 'b'.repeat(32), 'owner gate: a device owner key was generated outside the save');
  ok(!(global.localStorage.getItem('parkle2') || '').includes(ownA), 'owner gate: the owner key is not inside the stored save');
  ok(rpcCalls.length >= 1 && rpcCalls[0].p_pid === ownA && rpcCalls[0].p_pid !== 'b'.repeat(32) && rpcCalls[0].p_limit === 1000 && rpcCalls[0].p_offset === 0, 'owner gate: the page asked the RPC with this device owner key, not the pid');
  const fetchDenied = async (u, o) => {
    if (/\/auth\/v1\//.test(u)) return authOk;
    if (/rpc\/parkle2_ana_read/.test(u)) return {ok: false, status: 403, json: async () => ({})};
    return {ok: true, status: 200, json: async () => []};
  };
  const GD = bootAna(fetchDenied);
  GD.anaMenu();
  await tick();
  const htmlD = GD.mcard;
  ok(htmlD.includes('Owner sign-in required — this device is not on the owner list'), 'owner gate: refused device sees the locked note');
  ok(!htmlD.includes('Data · Overview') && !htmlD.includes('PLAYERS'), 'owner gate: no charts render behind the locked note');
  const ownD = global.localStorage.getItem('parkle2.own');
  ok(/^[0-9a-f]{32}$/.test(ownD || '') && htmlD.includes('Owner key') && htmlD.includes(ownD), 'locked menu: the locked screen itself shows this device owner key row');
  ok(htmlD.includes('aview:device'), 'locked menu: This Device is reachable from the locked screen');
  ok(GD.save && GD.save.lbName === 'Tester' && typeof GD.startLevel === 'function', 'owner gate: the rest of the game is untouched');

  // ---------- Part E: owner key separation + pid-free cloud backups.
  // Lifted verbatim from p_mech.js (playerKey..sbList) into a fresh
  // context with its own storage: the owner key must live only in
  // 'parkle2.own', the cloud upload must carry no pid inside p_save,
  // and an old-style backup (pid embedded in the JSON) must still
  // restore the identity from the returned pid column.
  const store2 = {};
  const ctx2 = {console, window: {}, navigator: {}, setTimeout, clearTimeout, fetch: null,
    localStorage: {getItem: k => store2[k] ?? null, setItem: (k, v) => { store2[k] = String(v); }, removeItem: k => { delete store2[k]; }}};
  vm.createContext(ctx2);
  vm.runInContext(sound.slice(sound.indexOf('const endInt='),sound.indexOf('function endInit'))+sound.slice(sound.indexOf('const EXHAUST_STYLES='), sound.indexOf('function readJSON')) + ';this.mergeSave=mergeSave;', ctx2);
  vm.runInContext(mech.slice(mech.indexOf('function playerKey'), mech.indexOf('let anaBusy')) + ';this.ownerKey=ownerKey;this.playerCloudPut=playerCloudPut;this.playerCloudFind=playerCloudFind;this.adoptFound=adoptFound;', ctx2);
  ctx2.SB = {url: 'https://example.invalid', key: 'k'};
  ctx2.sbAuth = async () => ({token: 'tok-1', uid: 'u-1'});
  ctx2.persistLocal = () => {}; ctx2.persist = () => {}; ctx2.submitLeader = () => {}; ctx2.writeSave = () => ({main: true, native: null});
  ctx2.save = {v: 1, max: 5, level: 5, coins: 10, pid: 'c'.repeat(32), lbName: 'Tester', anaQ: []};
  const k1 = ctx2.ownerKey();
  ok(/^[0-9a-f]{32}$/.test(k1) && store2['parkle2.own'] === k1 && ctx2.ownerKey() === k1, 'owner key: generated once, stored only under parkle2.own');
  ok(!JSON.stringify(ctx2.save).includes(k1), 'owner key: not in the save object');
  const upCalls = [];
  ctx2.fetch = async (u, o) => { upCalls.push({u, o});
    if (/parkle2_security_version$/.test(u)) return {ok: true, status: 200, json: async () => 42};
    if (/parkle2_recover$/.test(u)) return {ok: true, status: 200, json: async () => {
      const b=JSON.parse(o.body); return b.p_pid==='d'.repeat(32)&&b.p_code==='ABCD2345EFGH6789'&&o.headers.Authorization==='Bearer tok-1';
    }};
    if (/parkle2_cloud_put/.test(u)) return {ok: true, status: 200, json: async () => 'ABCD2345EFGH6789'};
    if (/parkle2_cloud_get/.test(u)) return {ok: true, status: 200, json: async () => [{pid: 'd'.repeat(32), max_level: 9, save: JSON.stringify({v: 1, max: 9, level: 9, coins: 77, pid: 'd'.repeat(32), lbName: 'Old'})}]};
    return {ok: true, status: 200, json: async () => []}; };
  await ctx2.playerCloudPut();
  const putCall = upCalls.find(c => /parkle2_cloud_put/.test(c.u));
  const putBody = putCall && JSON.parse(putCall.o.body);
  ok(putBody && putBody.p_pid === 'c'.repeat(32), 'cloud upload: pid still carried as the p_pid parameter');
  const upSave = putBody && JSON.parse(putBody.p_save);
  ok(upSave && !('pid' in upSave) && !putBody.p_save.includes('c'.repeat(32)), 'cloud upload: no pid anywhere inside p_save');
  ok(upSave && upSave.coins === 10 && upSave.lbName === 'Tester', 'cloud upload: the rest of the save is intact');
  ok(putBody && !putBody.p_save.includes(k1), 'cloud upload: the owner key is not in the backup either');
  ok(ctx2.save.pcode === 'ABCD2345EFGH6789', 'cloud upload: the returned backup code still lands on the save');
  const f = await ctx2.playerCloudFind('ABCD2345EFGH6789');
  ok(f && f.pid === 'd'.repeat(32) && f.save && f.save.pid === 'd'.repeat(32), 'old backup: find returns the column pid and the embedded-pid JSON');
  ok(await ctx2.adoptFound(f), 'old backup: recovery RPC verifies code before adopting');
  ok(ctx2.save.pid === 'd'.repeat(32) && ctx2.save.coins === 77, 'old backup: restore still adopts the identity from the column pid');
  ok(ctx2.ownerKey() === k1 && store2['parkle2.own'] === k1, 'old backup: restore does not touch the owner key');

  // ---------- Part G: crash marker lifecycle + player touch/read.
  // Fresh context: the session block lifted from p_mech.js over the
  // real sound slice. The marker is a side key ('parkle2.open'),
  // never a save field; a boot over an open marker queues exactly
  // one crash:reload, a clean close queues none.
  const store3 = {};
  const ctx3 = {console, localStorage: {getItem: k => store3[k] ?? null, setItem: (k, v) => { store3[k] = String(v); }, removeItem: k => { delete store3[k]; }}, window: {}, navigator: {}, setTimeout, fetch: null};
  vm.createContext(ctx3);
  vm.runInContext(sound.slice(a, b) + ';this.save=save;this.anaQueue=anaQueue;this.crashTouch=crashTouch;this.crashPlanned=crashPlanned;this.crashRead=crashRead;this.anaStart=anaStart;this.__errReset=()=>{errSeen={}};', ctx3);
  vm.runInContext(mech.slice(mech.indexOf('// ===== sessions'), mech.indexOf('// ===== in-game streak flame')) + ';this.sessBoot=sessBoot;this.sessClose=sessClose;', ctx3);
  ctx3.persistLocal = () => {};
  ctx3.save.sess = null;
  const err3 = () => ctx3.save.anaQ.filter(x => x.event === 'error');
  const mk = () => { try { return JSON.parse(store3['parkle2.open']); } catch (e) { return null; } };
  ctx3.sessBoot();
  ok(mk() && mk().st === 'fg' && err3().length === 0, 'crash marker: first boot marks the sitting open on screen, no crash event');
  ctx3.sessBoot(); // the previous sitting ended while on screen (real crash or kill)
  ok(err3().length === 1 && err3()[0].booster === 'crash:onscreen' && !('pname' in err3()[0]), 'crash marker: a boot over an on-screen marker queues exactly one crash:onscreen');
  ok(mk() && mk().st === 'fg', 'crash marker: the new sitting is marked open');
  ctx3.sessClose();
  ok(store3['parkle2.open'] === undefined, 'crash marker: a clean session close clears it');
  ctx3.sessBoot();
  ok(err3().length === 1, 'crash marker: after a clean close the next boot queues no crash event');
  // backgrounded, then swiped away or closed by Android (no pagehide): a normal close
  ctx3.document = {hidden: true}; ctx3.crashTouch();
  ok(mk() && mk().st === 'bg', 'crash marker: going to the background marks the sitting bg');
  ctx3.document = {hidden: false};
  const errBefore = err3().length;
  ctx3.__errReset(); ctx3.sessBoot();
  ok(err3().length === errBefore, 'crash marker: a close from the background is not reported as a crash');
  // old-build marker '1' (unknown state) is not reported
  store3['parkle2.open'] = '1'; ctx3.__errReset(); ctx3.sessBoot();
  ok(err3().length === errBefore, 'crash marker: an old-build marker is not reported as a crash');
  // a reload the game asked for is not a crash
  ctx3.crashPlanned(); ctx3.__errReset(); ctx3.sessBoot();
  ok(err3().length === errBefore, 'crash marker: a planned reload is not reported as a crash');
  // a crash mid-level keeps the level it happened on
  ctx3.anaStart(57); ctx3.__errReset(); ctx3.sessBoot();
  const last = err3()[err3().length - 1];
  ok(err3().length === errBefore + 1 && last.booster === 'crash:onscreen' && last.level === 57, 'crash marker: an on-screen crash mid-level is reported with its level');
  ok(!ctx3.crashRead() || ctx3.crashRead().st !== 'old', 'crash marker: the new marker is readable');
  // a fatal error that reports itself after the guarded restart is not counted twice
  const errBefore2 = err3().length;
  ctx3.window.__p2fatalPending = () => true; ctx3.__errReset(); ctx3.sessBoot();
  ok(err3().length === errBefore2, 'crash marker: a guarded fatal restart is not double-counted as crash:onscreen');
  delete ctx3.window.__p2fatalPending;
  ok(!('open' in ctx3.save), 'crash marker: the marker never enters the save object');
  // touch + read doors, lifted with the playerKey..anaBusy range
  vm.runInContext(mech.slice(mech.indexOf('function playerKey'), mech.indexOf('let anaBusy')) + ';this.playerTouch=playerTouch;this.anaPlayerRead=anaPlayerRead;this.ownerKey=ownerKey;', ctx3);
  ctx3.SB = {url: 'https://example.invalid', key: 'k'};
  ctx3.sbAuth = async () => ({token: 'tok-1', uid: 'u-1'});
  ctx3.save.pid = 'c'.repeat(32);
  const touchCalls = [];
  ctx3.fetch = async (u, o) => { touchCalls.push({u, o}); return {ok: true, status: 200, json: async () => /parkle2_security_version$/.test(u) ? 42 : true}; };
  await ctx3.playerTouch();
  const tc = touchCalls.find(c => /parkle2_player_touch/.test(c.u));
  ok(!!tc && tc.o.headers.Authorization === 'Bearer tok-1', 'player touch: one authed POST to parkle2_player_touch');
  const tb = tc && JSON.parse(tc.o.body);
  ok(tb && tb.p_pid === 'c'.repeat(32) && 'p_model' in tb && 'p_os' in tb && 'p_browser' in tb && 'p_app' in tb && 'p_lang' in tb && 'p_tz' in tb && tb.p_src === 'direct' && 'p_ref_host' in tb && 'p_screen' in tb, 'player touch: body carries the pid + all nine env fields');
  const ownK = ctx3.ownerKey();
  ok(/^[0-9a-f]{32}$/.test(ownK) && ownK !== 'c'.repeat(32), 'player read: the credential is the owner key, not the pid');
  ctx3.fetch = async (u, o) => { const bd = JSON.parse(o.body); if (bd.p_pid !== ownK) return {ok: false, status: 403, json: async () => ({})};
    return {ok: true, status: 200, json: async () => [{pid: 'c'.repeat(32), model: 'SM-F966U', first_seen: '2026-12-30T00:00:00Z', last_active: '2026-12-30T01:00:00Z'}]}; };
  const prow = await ctx3.anaPlayerRead();
  ok(Array.isArray(prow) && prow.length === 1 && prow[0].model === 'SM-F966U', 'player read: owner key pages the profile rows');
  ctx3.fetch = async () => ({ok: false, status: 403, json: async () => ({})});
  ok((await ctx3.anaPlayerRead()) === null, 'player read: a refusal returns null — the profile just has no About data');

  console.log(fail ? fail + ' failed' : 'analytics-eco all passed');
  process.exit(fail ? 1 : 0);
})();
