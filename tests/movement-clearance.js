'use strict';
// Exercise the real campaign tap handler and route, without network or saves.
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=+(process.env.W||412);global.innerHeight=+(process.env.H||915);global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{if(t==='error')global.__err=f};
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
Object.defineProperty(global,'navigator',{value:{},configurable:true,writable:true});global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));
const G=window.__p2;


const assert=require('assert/strict'),X=G.arrowTest();
let checks=0;
const ok=(v,m)=>{assert.ok(v,m);checks++};
const eq=(a,b,m)=>{assert.equal(a,b,m);checks++};
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
function checkBump(b){const h=X.visibleLotContact(b),v=X.blockedVisual(b);
 ok(Number.isFinite(v.dist)&&v.dist>=0&&v.dist<=24,'bounded nudge');
 ok(v.dist<=Math.max(0,h.limit-2)+1e-6,'cannot drive out of lot');
 if(Number.isFinite(h.dist)){eq(v.blk,h.id,'actual visible blocker, not a distant logical vehicle');ok(v.dist<=Math.max(0,h.dist-2)+1e-6,'no penetration')}
 else {eq(v.blk,-1,'no fake highlighted vehicle');ok(v.dist<=3,'no runaway animation')}
}
function assertClearSend(b,tag){
 const base=G.pathCheck(b),plan=G.planBay(b),live=X.liveDeparture(b);
 ok(!base.ok,tag+' reproduces legacy rejection');ok(plan,tag+' free parking bay');
 ok(live.ok&&live.visual&&live.route,tag+' clear departure accepted');
 ok(X.visualRouteClear(b,plan,undefined,live.route),tag+' chosen entire route passes rendered collision check');
 const oldDep=G.dep,oldCoins=G.coins,oldOther=G.buses.filter(o=>o!==b&&o.st==='lot').map(o=>[o,o.x,o.y,o.dir,o.jit,o.jx,o.jy]);
 G.busTap(b.id);
 eq(b.st,'drive',tag+' actual tap sends car');eq(G.dep,oldDep+1,tag+' leaves exactly once');
 eq(G.slots[plan.slot].bus,b.id,tag+' correct reserved bay');eq(G.coins,oldCoins,tag+' no booster or coins spent');
 ok(b.rt.tot>0&&X.visualRouteClear(b,plan,undefined,b.rt),tag+' actual committed route matches clearance');
 for(const [o,x,y,d,j,jx,jy]of oldOther)ok(o.x===x&&o.y===y&&o.dir===d&&o.jit===j&&o.jx===jx&&o.jy===jy,tag+' other parked cars never change pose')
}
function sparse285(){G.startLevel(285);step(64);const b=G.buses[30],o=G.buses[21];
 for(const v of G.buses)if(v!==b&&v!==o)v.st='gone';
 for(const br of G.bars)br.open=true;
 for(let i=0;i<G.occ.length;i++)if(G.occ[i]!==b.id&&G.occ[i]!==o.id)G.occ[i]=-1;
 return{b,o}
}
// Independent SAT fixtures: front/side, perpendicular and diagonal. Distance
// is computed from both actual oriented rectangles, including their widths.
const box=(x,y,a,l,w)=>({c:[x,y],a,hl:l,hw:w});
eq(X.visualContact(box(0,0,0,20,10),box(70,0,Math.PI/2,20,10),200),40,'front contact with perpendicular bus');
eq(X.visualContact(box(0,0,0,20,10),box(70,41,Math.PI/2,20,10),200),Infinity,'sideways vehicle is not a blocker');
eq(X.visualContact(box(0,0,0,20,10),box(-70,0,0,20,10),200),Infinity,'rear vehicle ignored');
eq(X.visualContact(box(0,0,0,20,10),box(70,0,0,20,10),20),Infinity,'contact beyond movement boundary ignored');
// The original tilted level 238 has the same phantom-blocker pattern as the clip.
G.startLevel(238);step(64);
const ghost=G.buses[5],real=G.buses[15];
ok(G.pathCheck(ghost).blocker===14,'L238 legacy phantom blocker');checkBump(ghost);
ok(!G.pathCheck(real).ok,'L238 genuine blocker exists');ok(!X.liveDeparture(real).ok,'genuine blocker remains blocked');checkBump(real);
assertClearSend(ghost,'L238');
// The recording shows a later/sparse lot. Keep the same actual two vehicle
// positions and angles from level 285, remove departed vehicles/opened gate.
let {b,o}=sparse285();eq(G.pathCheck(b).blocker,o.id,'L285 logical blocker remains');checkBump(b);
assertClearSend(b,'L285 sparse');
// Real special gate remains authoritative even if a gap looks clear.
G.startLevel(285);step(64);b=G.buses[30];
ok(G.pathCheck(b).blocker>=20000,'L285 closed gate');ok(!X.liveDeparture(b).ok,'closed gate cannot be bypassed');
checkBump(b);G.busTap(b.id);eq(b.st,'lot','closed gate prevents real tap');
// Verify the behavior is shared, not a level-number exception, across layouts,
// both grid and truly tilted levels, and across the former 500 cutoff.
let tested=0,legals=0,blocked=0,extra=0;
for(const n of [1,8,19,39,125,201,238,260,285,328,499,501,600,800,1000]){
 G.startLevel(n);step(64);
 for(const v of G.buses){if(v.st!=='lot')continue;tested++;const p=G.pathCheck(v),live=X.liveDeparture(v);
  if(p.ok){legals++;ok(live.ok,'original legal departure never removed L'+n)}
  else{blocked++;checkBump(v);if(live.visual){extra++;ok(X.visualRouteClear(v,G.planBay(v),undefined,live.route),'extra departure physically clear L'+n)}}
 }
}
ok(tested>100&&legals>0&&blocked>0,'broad sample includes legal and blocked vehicles');
console.log('PASS movement clearance: '+checks+' assertions; '+tested+' cars, '+legals+' legacy legal, '+blocked+' legacy blocked, '+extra+' added physically clear moves across 15 levels (plus sparse L285)');
process.exit(0);
