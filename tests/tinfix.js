'use strict';
// Retired individualized browser grants: synthetic accounts only, no real identifiers.
const fs=require('fs');
const SCEN=process.argv[2];
if (!SCEN) {
 const {execFileSync}=require('child_process');
 for(const name of ['no-receipt','receipt','old-flags']) execFileSync(process.execPath,[__filename,name],{stdio:'inherit'});
 console.log('legacy repair retirement: all scenarios passed');process.exit(0);
}
const noop = () => {};
const ctxP = new Proxy({}, {
  get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
  set: (t, k, v) => { t[k] = v; return true; },
});
const handlers = {}, els = {};
function el(id) {
  return {id, style: {}, classList: {add: noop, remove: noop, toggle: noop},
    setAttribute: noop, offsetWidth: 1,
    addEventListener: (t, f) => { handlers[id + ':' + t] = f; },
    set onclick(f) { handlers[id + ':click'] = f; },
    querySelector: () => ({focus: noop}), select: noop, focus: noop,
    hidden: true, textContent: '', innerHTML: '', dataset: {},
    getContext: () => ctxP, toDataURL: () => 'data:', width: 0, height: 0};
}
global.document = {getElementById: id => els[id] || (els[id] = el(id)),
  createElement: () => el('c'), addEventListener: noop, hidden: false,
  body: {appendChild: noop, style: {}}, documentElement: {style: {setProperty: noop}}};
global.window = global;
global.matchMedia = () => ({matches: false});
const store = {};
if (SCEN === 'old-flags') { store['parkle2.tinfix1']='1'; store['parkle2.tinfix3']='1'; store['parkle2.tin10']='1'; }
global.localStorage = {getItem: k => store[k] || null,
  setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; }};
global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
global.addEventListener = noop;
let raf = null, T = 0;
global.requestAnimationFrame = f => { raf = f; };
global.performance = {now: () => T};
Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
const timers = [];
global.setTimeout = (f, ms) => { timers.push([T + ms, f]); };
global.clearTimeout = noop;
global.PARKLE2_SB = {url: 'https://x.supabase.co', key: 'k'};
global.fetch = async () => ({ok: true, json: async () => ({})});
eval(fs.readFileSync(__dirname + '/game.js', 'utf8')
  .replace('window.PARKLE2_SB={', 'window.PARKLE2_SB_X={'));
const G = window.__p2, S = G.save;
let fail = 0;
const ok = (c, m) => { console.log((c ? 'ok' : 'FAIL') + ' [' + SCEN + ']', m); if (!c) fail++; };
function step(ms) {
  for (let t = 0; t < ms; t += 16) {
    T += 16; const f = raf; raf = null; if (f) f(T);
    for (const x of timers.splice(0)) if (x[0] <= T) x[1](); else timers.push(x);
  }
}
const press = a => handlers['mcard:click']({target: {closest: () => ({dataset: {a}, disabled: false})}});
const modalEl = () => document.getElementById('modal');
const titleEl = () => document.getElementById('title');


titleEl().hidden=false;modalEl().hidden=true;
S.pid='a'.repeat(32); S.lbName='Synthetic QA'; S.bakPrompt=1;S.stkRuleSeen=1;
S.max=307;S.level=307;S.stkCur=3;S.stkBest=9;S.stkAt=Date.now();
S.stkRestore1=SCEN==='receipt'?1:0;S.coins=812;S.ch={lift:2,pull:4,mix:3,spot:1};
const data=()=>({max:S.max,level:S.level,cur:S.stkCur,best:S.stkBest,at:S.stkAt,receipt:S.stkRestore1,coins:S.coins,ch:{...S.ch},won:JSON.stringify(S.won||{})});
const before=data();
step(2500);
ok(modalEl().hidden && !/Your streak/.test(G.mcard),'no individualized repair prompt or automatic grant');
ok(JSON.stringify(data())===JSON.stringify(before),'home boot leaves levels, streak, receipt, balance, inventory and wins unchanged');
const merged=G.mergeSave({...S,stkRestore1:1},{...S,stkRestore1:0});
ok(merged.stkRestore1===1,'existing durable receipt survives stale save merge');
ok(merged.stkBest===S.stkBest&&merged.coins===S.coins,'normal merge preserves streak best and balance');
ok(typeof G.maybeTinFix==='undefined'&&typeof G.tinCodeGrant==='undefined','legacy client grant functions absent');
const sb=G.sbTest();
ok(typeof sb.STK_RESTORE1==='undefined'&&typeof sb.applyStreakRestore==='undefined','no debug export of individualized map or restore handler');
handlers['btnSet2:click']({stopPropagation:noop});
document.getElementById('setCode').value='UNRECOGNIZED';
press('sredeem');
ok(/Code not recognized/.test(document.getElementById('codeMsg').textContent),'unrecognized code cannot grant compensation');
ok(JSON.stringify(data())===JSON.stringify(before),'settings redemption rejection makes no economy or progress changes');
process.exit(fail?1:0);
