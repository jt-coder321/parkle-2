// Crash-message reporting (Jan 1, 2027): error analytics rows now carry a
// sanitized message after the class, as booster 'class|message', capped so
// the combined booster fits the PR #218 ingest RPC error rule (40 chars).
// The message renders ONLY on the owner-gated Data page player detail.
// Standalone: node tests/err-msg.js
const fs = require('fs'), vm = require('vm');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

const sound = fs.readFileSync('src/p_sound.js', 'utf8');
const mech = fs.readFileSync('src/p_mech.js', 'utf8');
const shop = fs.readFileSync('src/p_shop.js', 'utf8');

// ---------- Part A: sanitize + emit, from the real p_sound.js slice
function soundCtx(seedStore, win) {
  const store = Object.assign({}, seedStore || {});
  const handlers = {};
  const ctx = {console, localStorage: {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }}, window: win || {}, navigator: {}, setTimeout};
  if (ctx.window.addEventListener) { /* caller supplied */ }
  else if (win && win.__handlers) ctx.window.addEventListener = (t, f) => { handlers[t] = f; };
  vm.createContext(ctx);
  const a = sound.indexOf('let save='), b = sound.indexOf('// ===== sound');
  vm.runInContext(sound.slice(a, b) + ';this.save=save;this.anaError=anaError;this.sanitizeErrMsg=sanitizeErrMsg;this.errClass=errClass;this.__resetErr=()=>{errSeen={}};', ctx);
  return {ctx, store, handlers};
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

// anaError booster shape
const Q = () => ctx.save.anaQ.filter(e => e.event === 'error');
ctx.__resetErr(); ctx.save.anaQ = [];
ctx.anaError('js:typeerror');
ok(Q().length === 1 && Q()[0].booster === 'js:typeerror', 'anaError: class only when no message');
ctx.anaError('js:typeerror', 'Cannot read properties of undefined');
ok(Q().length === 2 && Q()[1].booster.startsWith('js:typeerror|'), 'anaError: class|message when a message is present');
ok(Q().every(e => (e.booster || '').length <= 40), 'anaError: combined booster capped at 40 chars (PR #218 ingest error cap)');
ctx.anaError('js:typeerror', 'Cannot read properties of undefined');
ok(Q().length === 2, 'anaError: dedupe key is the full booster value');
ctx.anaError('js:typeerror', 'some other failure mode');
ok(Q().length === 3, 'anaError: same class, different message is a new row');
ctx.__resetErr(); ctx.save.anaQ = [];
for (const l of ['js:typeerror', 'js:rangeerror', 'js:referenceerror', 'js:syntaxerror', 'js:other']) ctx.anaError(l, 'm ' + l);
ctx.anaError('promise:unhandled', 'one too many');
ok(Q().length === 5, 'anaError: ERR_MAX session cap still respected (5)');
// invalid label still falls back, message survives sanitized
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

// ---------- Part B: boot-stage report (best-effort, next launch)
{
  const crashRec = JSON.stringify({build: 'TESTB', at: 2000, n: 1, lv: 0, msg: 'Boom at load https://x.example.com/y'});
  const w = {__p2prevBoot: {build: 'TESTB', at: 1000, ok: 0}, __p2build: 'TESTB'};
  const r = soundCtx({'parkle2.crash': crashRec}, w);
  const rows = r.ctx.save.anaQ.filter(e => e.event === 'error');
  ok(rows.length === 1 && rows[0].booster.startsWith('js:boot|') && rows[0].booster.includes('Boom at load') && !rows[0].booster.includes('http'), 'boot: unreported failed boot emits js:boot with sanitized message');
  ok(r.store['parkle2.crashRep'] === '2000', 'boot: parkle2.crashRep watermark set to the crash time');
  ok(!('crashRep' in r.ctx.save), 'boot: crashRep is a localStorage key, NOT a save field');
  const r2 = soundCtx({'parkle2.crash': crashRec, 'parkle2.crashRep': '2000'}, w);
  ok(r2.ctx.save.anaQ.filter(e => e.event === 'error').length === 0, 'boot: already-reported crash is not re-emitted');
  const wOk = {__p2prevBoot: {build: 'TESTB', at: 1000, ok: 1}, __p2build: 'TESTB'};
  const r3 = soundCtx({'parkle2.crash': crashRec}, wOk);
  ok(r3.ctx.save.anaQ.filter(e => e.event === 'error').length === 0, 'boot: a clean previous boot emits nothing');
  const wOld = {__p2prevBoot: {build: 'OLDB', at: 1000, ok: 0}, __p2build: 'TESTB'};
  const r4 = soundCtx({'parkle2.crash': crashRec}, wOld);
  ok(r4.ctx.save.anaQ.filter(e => e.event === 'error').length === 0, 'boot: a failed boot on a different build emits nothing');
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
  // the message appears in NO other view: overview + players list stay clean
  dctx.__setView({kind: 'home'}); dctx.anaMenu();
  ok(!dctx.__cap.html.includes('Latest crash'), 'render: overview does not show the crash message');

  // ---------- Part E: player-facing recovery copy is byte-unchanged
  ok(mech.includes("recoverOverlay('Parkle hit a snag','Something crashed, but your progress is saved. Restarting usually fixes it.'"), 'overlay: snag title/body byte-unchanged');
  ok(mech.includes("recoverOverlay('Parkle didn\\'t finish loading','Last time Parkle stopped while loading. Your progress is saved. Clearing the stale copy and restarting usually fixes it.'"), 'overlay: boot-failure title/body byte-unchanged');
  ok(mech.includes("recoverOverlay('This level looks stuck','The board stopped responding, but your progress is saved. Restart the level fresh, or head home.'"), 'overlay: stuck title/body byte-unchanged');
  ok(!sound.includes('save.crashRep') && !mech.includes('save.crashRep') && !shop.includes('save.crashRep'), 'save shape: no save field added anywhere');

  console.log(fail ? fail + ' failed' : 'err-msg all passed');
  process.exit(fail ? 1 : 0);
})();
