// Crash-message reporting (J, Jan 1, 2027): error analytics rows carry a
// sanitized message after the class, as booster 'class|message', capped so
// the combined booster fits the PR #218 ingest RPC error rule (40 chars).
// The message renders ONLY on the owner-gated Data page player detail.
// Built on current main's crash architecture: anaError(label, rawMsg, lv),
// the fatal guard in p_game1.js (message rides the guard to the healthy
// page's report), and a best-effort js:boot report for non-fatal boot
// deaths via the parkle2.crash record's raw field + a crashRep watermark.
// Standalone: node tests/err-msg.js
const fs = require('fs'), vm = require('vm');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

const sound = fs.readFileSync('src/p_sound.js', 'utf8');
const mech = fs.readFileSync('src/p_mech.js', 'utf8');
const shop = fs.readFileSync('src/p_shop.js', 'utf8');
const g1 = fs.readFileSync('src/p_game1.js', 'utf8');
const g3 = fs.readFileSync('src/p_game3.js', 'utf8');

// ---------- Part A: sanitize + emit, from the real p_sound.js slice
function soundCtx(seedStore, win) {
  const store = Object.assign({}, seedStore || {});
  const ctx = {console, localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }}, window: win || {}, navigator: {}, setTimeout};
  vm.createContext(ctx);
  const a = sound.indexOf('let save='), b = sound.indexOf('// ===== sound');
  vm.runInContext(sound.slice(a, b) + ';this.save=save;this.anaError=anaError;this.sanitizeErrMsg=sanitizeErrMsg;this.errClass=errClass;this.__resetErr=()=>{errSeen={}};', ctx);
  return {ctx, store};
}
const {ctx} = soundCtx();
const S = ctx.sanitizeErrMsg;

// sanitize cases
ok(S('TypeError: x is not a function\n  at foo (bar.js:1:2)') === 'TypeError: x is not a function', 'sanitize: multiline cut to first line');
ok(S('Failed to fetch https://example.com/abc?x=1 now') === 'Failed to fetch now', 'sanitize: scheme URL stripped');
ok(S('see www.example.com/path broken') === 'see broken', 'sanitize: www URL stripped');
ok(S('id deadbeefdeadbeefdeadbeefdeadbeef failed') === 'id failed', 'sanitize: 32-char hex token stripped');
ok(S('tok abcdefghijklmnopqrstuvwxyz0123456789 end') === 'tok end', 'sanitize: 24+ base64-ish run stripped');
ok(S('a   b\t\tc') === 'a b c', 'sanitize: whitespace collapsed');
ok(S('') === '' && S(null) === '' && S(undefined) === '' && S('   ') === '', 'sanitize: empty/garbage -> empty string');
ok(S('https://only-a-url.example.com/x') === '', 'sanitize: URL-only message -> empty string');

// anaError booster shape (label, rawMsg, lv)
const Q = () => ctx.save.anaQ.filter(e => e.event === 'error');
ctx.__resetErr(); ctx.save.anaQ = [];
ctx.anaError('js:typeerror');
ok(Q().length === 1 && Q()[0].booster === 'js:typeerror' && Q()[0].level === 0, 'anaError: class only when no message');
ctx.anaError('js:typeerror', 'Cannot read properties of undefined');
ok(Q().length === 2 && Q()[1].booster.startsWith('js:typeerror|'), 'anaError: class|message when a message is present');
ok(Q().every(e => (e.booster || '').length <= 40), 'anaError: combined booster capped at 40 chars (PR #218 ingest error cap)');
ctx.anaError('js:typeerror', 'Cannot read properties of undefined');
ok(Q().length === 2, 'anaError: dedupe key is the full booster value');
ctx.anaError('js:typeerror', 'some other failure mode');
ok(Q().length === 3, 'anaError: same class, different message is a new row');
// back-compat: a numeric second argument is a level, never a message
ctx.__resetErr(); ctx.save.anaQ = [];
ctx.anaError('crash:onscreen', 264);
ok(Q().length === 1 && Q()[0].booster === 'crash:onscreen' && Q()[0].level === 264, 'anaError: numeric second argument still means level');
ctx.anaError('crash:startup', 'frame blew up', 12);
ok(Q().length === 2 && Q()[1].booster.startsWith('crash:startup|') && Q()[1].level === 12, 'anaError: message and level together');
// ERR_MAX still respected
ctx.__resetErr(); ctx.save.anaQ = [];
for (const l of ['js:typeerror', 'js:rangeerror', 'js:referenceerror', 'js:syntaxerror', 'js:other']) ctx.anaError(l, 'm ' + l);
ctx.anaError('promise:unhandled', 'one too many');
ok(Q().length === 5, 'anaError: ERR_MAX session cap still respected (5)');
// invalid label falls back, message survives sanitized
ctx.__resetErr(); ctx.save.anaQ = [];
ctx.anaError('<script>alert(1)</script>', 'oops https://evil.example.com/x happened');
ok(Q().length === 1 && Q()[0].booster === 'js:other|oops happened', 'anaError: bad label -> js:other, message sanitized');

// window listeners carry the real message
{
  const h = {};
  const w = {addEventListener: (t, f) => { h[t] = f; }};
  const c2 = soundCtx({}, w).ctx;
  h.error({message: 'bad thing happened', error: new TypeError('bad thing happened')});
  const rows = c2.save.anaQ.filter(e => e.event === 'error');
  ok(rows.length === 1 && rows[0].booster.startsWith('js:typeerror|') && rows[0].booster.includes('bad thing happened'), 'error listener: class from error, message from event');
  h.unhandledrejection({reason: new RangeError('too far')});
  const rows2 = c2.save.anaQ.filter(e => e.event === 'error');
  ok(rows2.length === 2 && rows2[1].booster.startsWith('promise:unhandled|') && rows2[1].booster.includes('too far'), 'unhandledrejection listener: promise:unhandled + reason message');
}

// ---------- Part B: boot-stage reports
// B1: js:boot emit from the p_sound boot block (non-fatal boot death)
{
  const crashRec = JSON.stringify({build: 'TESTB', at: 2000, n: 1, lv: 0, msg: 'js:error', raw: 'Boom at load https://x.example.com/y'});
  const w = {__p2prevBoot: {build: 'TESTB', at: 1000, ok: 0}, __p2build: 'TESTB', __p2fatalPending: () => false};
  const r = soundCtx({'parkle2.crash': crashRec}, w);
  const rows = r.ctx.save.anaQ.filter(e => e.event === 'error');
  ok(rows.length === 1 && rows[0].booster.startsWith('js:boot|') && rows[0].booster.includes('Boom at load') && !rows[0].booster.includes('http'), 'boot: unreported failed boot emits js:boot with the sanitized recorded message');
  ok(r.store['parkle2.crashRep'] === '2000', 'boot: parkle2.crashRep watermark set to the crash time');
  ok(!('crashRep' in r.ctx.save), 'boot: crashRep is a localStorage key, NOT a save field');
  const r2 = soundCtx({'parkle2.crash': crashRec, 'parkle2.crashRep': '2000'}, w);
  ok(r2.ctx.save.anaQ.filter(e => e.event === 'error').length === 0, 'boot: already-reported crash is not re-emitted');
  const wOk = {__p2prevBoot: {build: 'TESTB', at: 1000, ok: 1}, __p2build: 'TESTB', __p2fatalPending: () => false};
  ok(soundCtx({'parkle2.crash': crashRec}, wOk).ctx.save.anaQ.filter(e => e.event === 'error').length === 0, 'boot: a clean previous boot emits nothing');
  const wOld = {__p2prevBoot: {build: 'OLDB', at: 1000, ok: 0}, __p2build: 'TESTB', __p2fatalPending: () => false};
  ok(soundCtx({'parkle2.crash': crashRec}, wOld).ctx.save.anaQ.filter(e => e.event === 'error').length === 0, 'boot: a failed boot on a different build emits nothing');
  const wFatal = {__p2prevBoot: {build: 'TESTB', at: 1000, ok: 0}, __p2build: 'TESTB', __p2fatalPending: () => true};
  ok(soundCtx({'parkle2.crash': crashRec}, wFatal).ctx.save.anaQ.filter(e => e.event === 'error').length === 0, 'boot: a pending fatal-guard report suppresses js:boot (no double report)');
}
// B2: the fatal guard itself carries the message (real p_game1 boot script)
{
  const ls = {}, ss = {}, handlers = {};
  const el = () => ({style: {}, setAttribute() {}, appendChild() {}, addEventListener() {}, textContent: '', hidden: false, focus() {}});
  const bctx = {console, setTimeout: () => {}, location: {reload() {}},
    localStorage: {getItem: k => ls[k] ?? null, setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; }},
    sessionStorage: {getItem: k => ss[k] ?? null, setItem: (k, v) => { ss[k] = String(v); }, removeItem: k => { delete ss[k]; }},
    document: {createElement: el, getElementById: () => el(), body: {appendChild() {}}, documentElement: {appendChild() {}}},
    addEventListener: (t, f) => { handlers[t] = f; }};
  bctx.window = bctx;
  vm.createContext(bctx);
  const boot = g1.slice(g1.indexOf('const __P2_BUILD'), g1.indexOf('{\n// ===== helpers'));
  vm.runInContext(boot, bctx);
  handlers.error({target: vm.runInContext('window', bctx), message: 'script blew up'});
  const rec = JSON.parse(ls['parkle2.crash'] || 'null');
  ok(rec && rec.msg === 'js:error' && rec.raw === 'script blew up', 'fatal guard page: boot error listener records kind + raw message');
  bctx.__p2recoverCritical('startup', 'kaboom happened at frame');
  const guard = JSON.parse(ss['parkle2.fatalRetry'] || 'null');
  ok(guard && guard.stage === 'startup' && guard.msg === 'kaboom happened at frame', 'fatal guard: the message rides the guard across the restart');
  ok(bctx.__p2fatalPending() === true, 'fatal guard: report pending before the healthy home');
  const calls = [];
  bctx.__p2healthyHome((label, msg) => calls.push([label, msg]));
  ok(calls.length >= 2 && calls[0][0] === 'crash:startup' && calls[0][1] === 'kaboom happened at frame' && calls[1][0] === 'crash:home', 'fatal guard: healthy home reports crash:startup WITH the message');
  ok(bctx.__p2fatalPending() === false, 'fatal guard: report marked done after the healthy home');
  ok(g3.includes("window.__p2recoverCritical(stage,e&&(e.message||String(e)))"), 'fatal guard: criticalFrameFailure passes the error message in');
}

// ---------- Part C: Data page fold (anaAggregate) — class counts unchanged,
// errMsg tracks the latest message-bearing row
(async () => {
  const store = {};
  const fctx = {console, localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }}, window: {}, navigator: {}, setTimeout, fetch: null};
  fctx.playerKey = () => 'a'.repeat(32);
  fctx.ownerKey = () => 'f'.repeat(32);
  vm.createContext(fctx);
  vm.runInContext(sound.slice(sound.indexOf('let save='), sound.indexOf('// ===== sound')) + ';this.save=save;', fctx);
  const aggSrc = mech.slice(mech.indexOf('let anaBusy'), mech.indexOf("if(SB)setTimeout(()=>{nameChecked=true"));
  vm.runInContext(aggSrc + ';this.anaAggregate=anaAggregate;', fctx);
  fctx.SB = {url: 'https://example.invalid', key: 'k'};
  fctx.persistLocal = () => {};
  fctx.sbAuth = async () => ({token: 'tok-1', uid: 'u-1'});
  const PID = 'a'.repeat(32), PID2 = 'b'.repeat(32);
  const row = (o) => Object.assign({level: 0, event: 'error', booster: null, version: '5.57', moves: 0, sec: 0, count: 1, amount: 0, pid: PID, pname: 'Vi', created_at: '2026-12-29T00:00:00Z'}, o);
  fctx.fetch = async () => ({ok: true, status: 200, json: async () => [
    row({booster: 'js:rangeerror|too far gone', created_at: '2026-12-29T00:00:00Z'}),
    row({booster: 'js:typeerror', count: 2, created_at: '2026-12-30T00:00:00Z'}),
    row({booster: 'js:typeerror|Cannot read propert', created_at: '2026-12-31T00:00:00Z'}),
    row({pid: PID2, booster: 'js:other', count: 3, created_at: '2026-12-31T00:00:00Z'}),
  ]});
  const g = await fctx.anaAggregate();
  const P = g && g.players.find(p => p.pid === PID), P2 = g && g.players.find(p => p.pid === PID2);
  ok(!!P && P.err['js:typeerror'] === 3 && P.err['js:rangeerror'] === 1 && P.errN === 4, 'fold: class counts identical for old class-only and new message rows');
  ok(!!P && P.errLast === 'js:typeerror' && P.errMsg === 'Cannot read propert', 'fold: errMsg is the message of the latest error row');
  ok(!!P2 && P2.errN === 3 && !P2.errMsg, 'fold: class-only history leaves errMsg empty');

  // ---------- Part D: player detail render (real anaMenu from p_shop.js)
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
  const menuSrc = shop.slice(shop.indexOf('let anaTaps'), shop.indexOf('function setAct'));
  vm.runInContext(menuSrc + ';this.anaMenu=anaMenu;this.__setShared=g=>{anaShared=g};this.__setView=v=>{anaView=v};', dctx);
  const baseP = {boost: 0, spend: 0, earn: 0, spendBy: {}, earnBy: {}, starts: 0, wins: 0, last: 0, bal: null, balAt: '', days: {}, sessN: 0, sessSec: 0, sessDays: {}, err: {'js:typeerror': 3}, errN: 3, errLast: 'js:typeerror', errAt: '2026-12-31T00:00:00Z'};
  const withMsg = {...baseP, pid: 'p-msg', name: 'Msg', errMsg: 'Cannot read propert'};
  const noMsg = {...baseP, pid: 'p-none', name: 'None', errMsg: ''};
  const xssMsg = {...baseP, pid: 'p-xss', name: 'Xss', errMsg: '<svg onload=window.__xss=1>'};
  dctx.__setShared({rows: 9, lv: {}, earn: {}, spend: {}, earnN: {}, spendN: {}, ecoDays: {},
    players: [withMsg, noMsg, xssMsg], trails: [], quit: {}, sessDays: {},
    spin: {n: 0, amt: 0, jack: 0, seg: {}, pow: {}, ord: {}}, bonus: {offers: 0, offerAmt: 0, claims: 0, granted: 0, tapMs: 0, pos: 0, byMult: {}}, relief: {offers: 0, takes: {}}, shop: {open: 0, views: {}}, prof: {}});
  dctx.__setView({kind: 'player', pid: 'p-msg'}); dctx.anaMenu();
  ok(dctx.__cap.html.includes('Latest crash: Cannot read propert'), 'render: Latest crash line shows the message on player detail');
  dctx.__setView({kind: 'player', pid: 'p-none'}); dctx.anaMenu();
  ok(!dctx.__cap.html.includes('Latest crash'), 'render: no Latest crash line when errMsg is unset');
  dctx.__setView({kind: 'player', pid: 'p-xss'}); dctx.anaMenu();
  ok(!dctx.__cap.html.includes('<svg onload') && dctx.__cap.html.includes('Latest crash: svg onload=window.__xss=1'), 'render: a forged message renders as inert text');
  dctx.__setView({kind: 'home'}); dctx.anaMenu();
  ok(!dctx.__cap.html.includes('Latest crash'), 'render: overview does not show the crash message');

  // ---------- Part E: player-facing recovery copy is byte-unchanged
  ok(mech.includes("recoverOverlay('Parkle didn\\'t finish loading','Last time Parkle stopped while loading. Your progress is saved. Clearing the stale copy and restarting usually fixes it.'"), 'overlay: boot-failure title/body byte-unchanged');
  ok(mech.includes("recoverOverlay('This level looks stuck','The board stopped responding, but your progress is saved. Restart the level fresh, or head home.'"), 'overlay: stuck title/body byte-unchanged');
  ok(g1.includes("'Your last saved progress will be used when the game restarts.'") || g1.includes('Your last saved progress will be used when the game restarts.'), 'overlay: fatal fallback body byte-unchanged');
  ok(g1.includes("'Game needs to restart'") && g1.includes("'Restart game'"), 'overlay: fatal fallback title/button byte-unchanged');
  ok(!sound.includes('save.crashRep') && !mech.includes('save.crashRep') && !shop.includes('save.crashRep'), 'save shape: no save field added anywhere');

  console.log(fail ? fail + ' failed' : 'err-msg all passed');
  process.exit(fail ? 1 : 0);
})();
