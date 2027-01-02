'use strict';
// Current v5 prototype phase and solver contract (formerly fixed waves).
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const ok=(c,m)=>{assert.ok(c,m);console.log('ok   '+m)};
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

global.__noPresim=true;
const blank={level:1,max:1,coins:0,won:{},ch:{}};
const {G}=loadGame(blank);
const run=seed=>{G.startEndless(seed);const E=G.END,J=E._jam, snap=J.snapshot();
 const seen=new Set();
 for(const b of G.buses){ok(G.endParkOk(b),'legal parked body seed '+seed+' car '+b.id);
  for(const [x,y] of G.cellsOf(b)){const k=y*G.lv.cols+x;assert.ok(!seen.has(k),'no cell overlap');seen.add(k);assert.equal(G.occ[k],b.id)}}
 ok(E.jq.every(g=>J.specColors(g.spec).length===g.spec.cap),'spec color census');
 const demand=E.jq.reduce((n,g)=>n+g.spec.cap,0);
 ok(snap.line.length+[...snap.ring0.values()].reduce((a,b)=>a+b,0)===demand,'solver sees complete rider census');
 ok(demand<=124&&E.jq.length===J.constants.LOT+J.constants.LOOK,'initial demand and lookahead bounded');
 const sol=J.solve(snap,{goal:1,cap:5000});ok(sol.win&&sol.survivors.length>0,'solver can find a real departure');
 return JSON.stringify([G.buses.map(b=>[b.x,b.y,b.dir,b.len,b.color,b.sc,b.cap]),E.jq.map(g=>g.spec),snap.line])};
const a=run(4242),b=run(4242),c=run(777);
ok(a===b,'same seed produces same board and rider order');ok(a!==c,'different seed varies board');
const J=G.END._jam;
ok([0,9,10,19,20,34,35,54,55,100].map(J.phaseIdx).join(',')==='0,0,1,1,2,2,3,3,4,4','phase escalation milestones');
ok(J.phases.map(p=>p.colors).join(',')==='4,5,6,7,8','colors escalate across five phases');
for(let i=0;i<5;i++){G.END.phaseIdx=i;ok(J.snapshot().ringCap===[28,24,20,16,14][i],'phase '+(i+1)+' ring cap')}
console.log('endless-escalation all passed');
