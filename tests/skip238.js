'use strict';
if(!process.argv[2])for(const n of [237,239])require("child_process").execFileSync(process.execPath,[__filename,n],{stdio:"inherit"});
const fs = require('fs');
const TIN = '444f9fff0de436af29cc20b9eae5d63e';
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
const assert=require("node:assert/strict");
const n=Number(process.argv[2]||238),tin=process.argv[3]==="tin";
const counters={stkCur:7,stkAt:Date.now(),wkKey:"2026-12-28",wkN:12};
store.parkle2=JSON.stringify({level:n,max:n,coins:900,pid:tin?TIN:"a".repeat(32),won:tin?{238:1}:{236:1},...counters});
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
  .replace('const SKIP_LEVELS={238:false}', 'const SKIP_LEVELS={238:true}')
  .replace('window.PARKLE2_SB={', 'window.PARKLE2_SB_X={'));
const G = window.__p2, S = G.save;
if(tin){
 assert.equal(S.coins,900);assert.equal(G.tinSkipApply(),false);
 assert(G.tinCodeGrant());assert.equal(S.coins,1200);assert(!G.tinCodeGrant());
}else{
 assert(!G.tinCodeGrant());
 if(n!==238){assert.equal(S.max,n);assert.equal(S.coins,900);assert(!G.tinSkipApply())}
 if(n===237){S.max=238;G.goHome()}
 if(n!==239){
  assert.equal(S.max,239);assert.equal(S.level,239);
  assert.equal(S.won[236],1);assert.equal(S.won[238],1);
  assert.equal(S.clean[238],1);assert.equal(S.mast.star[238],1);
  assert.equal(S.mast.best[238].blocked,0);
  const b=G.genLevel(238);assert.equal(S.coins,900+(b.super?15:b.hard?10:5));
  const saved=JSON.parse(store.parkle2);assert.equal(saved.max,239);assert(saved.won[238]);
  for(const k in counters)assert.equal(saved[k],counters[k],k);
  S.max=S.level=238;assert(!G.tinSkipApply());assert.equal(S.coins,saved.coins);
 }
}
console.log("completed",n);process.exit(0)
