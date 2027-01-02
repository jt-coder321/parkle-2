// Real floor source, controlled decode order and backing-store lifetime.
// No network, save mutation, or gameplay simulation is needed by this cache.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const src = fs.readFileSync('src/p_floor.js','utf8');
const murals = fs.readFileSync('src/p_murals.js','utf8');
const rng = fs.readFileSync('src/p_game1.js','utf8').match(/^function mulberry32.*$/m)[0];
const images = [], canvases = [], timers = new Map(); let timerId = 0, peak = 0;
const noop = () => {};
function bytes(){return canvases.reduce((n,c)=>n+c.width*c.height*4,0)}
class Canvas {
 constructor(){this.w=0;this.h=0;canvases.push(this)}
 get width(){return this.w} set width(v){this.w=v;peak=Math.max(peak,bytes())}
 get height(){return this.h} set height(v){this.h=v;peak=Math.max(peak,bytes())}
 getContext(){return new Proxy({}, {get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>(t[k]=v,true)})}
}
class Image {
 constructor(){images.push(this)}
 set src(v){this.url=v}
}
const ctx = vm.createContext({Image,document:{createElement:t=>{assert.equal(t,'canvas');return new Canvas()}},
 setTimeout:f=>{timers.set(++timerId,f);return timerId},clearTimeout:id=>timers.delete(id),
 lv:null,bg:{},nextBg:{},console,L:{rx0:12,rx1:388,ry0:300,ry1:870,boardBot:830},LH:950,s:1,$:()=>({getBoundingClientRect:()=>({height:108})})});
vm.runInContext(rng+'\n'+murals+'\n'+src+'\nthis.F={floorPrepare,floorArtwork,floorMuralFor,floorMuralSvg,floorGraffitiFor,floorPaintBg,info:()=>({target:floorTarget,pending:!!floorPending,ready:FLOOR_READY,subjects:Object.keys(FLOOR_PAINTS),murals:Object.keys(FLOOR_MURAL_PAINTS),wanted:[...floorWanted.keys()]}),paint:(a)=>a.cache[a.key]};',ctx);
const F=ctx.F, bound=3*720*720*4+3*1200*1800*4;
function pending(){const a=images.filter(i=>i.onload||i.onerror);assert.ok(a.length<=1,'one decoder at most');return a[0]}
function finish(ok=true){const i=pending();assert.ok(i);(ok?i.onload:i.onerror)()}
function drain(){let n=0;while(pending()){finish();assert.ok(++n<=6)}assert.ok(F.info().ready);assert.ok(bytes()<=bound);assert.equal(timers.size,0)}
function prepare(n){ctx.lv={n};ctx.bg={};ctx.nextBg={};F.floorPrepare(n)}
function check(n){
 const info=F.info();
 assert.equal(info.target,n);
 for(const k of info.subjects)assert.ok(info.wanted.includes('s:'+k));
 for(const k of info.murals)assert.ok(info.wanted.includes('m:'+k));
 assert.ok(info.subjects.length<=3&&info.murals.length<=3);
 for(const a of F.floorArtwork(n))assert.ok(F.paint(a),'current-level artwork ready');
}
// All approved scenes must be reachable, not just the first 300 levels.
const seen=new Set();
for(let n=1;n<=1000;n++){
 const lo=Math.floor((n-1)/10)*10+1,key=lo===81?'splitworks':'mural-'+lo+'-'+(lo+9);
 assert.equal(F.floorMuralFor(n),key,'level '+n+' retains its approved mural');
 if(!seen.has(key)){seen.add(key);const m=F.floorMuralSvg(key);assert.ok(m.graffiti,'approved graffiti strip '+key);assert.ok(m.svg.startsWith('<svg'),'valid asset '+key);const e=F.floorGraffitiFor(key);assert.ok(e.fit[2]>e.fit[0]&&e.fit[3]>e.fit[1]);}
}
assert.equal(seen.size,100,'one original mural per ten levels');
assert.equal(F.floorMuralFor(1001),null);
const offline=vm.createContext({console});
vm.runInContext(rng+'\n'+src+'\nthis.check=()=>({m:floorMuralFor(307),a:floorArtwork(307).map(v=>v.id)})',offline);
assert.equal(offline.check().m,null,'missing module is safe');
assert.ok(offline.check().a.every(id=>id.startsWith('s:')),'missing module keeps subject fallback');
assert.equal(images.length,0,'no eager decode');
prepare(1);assert.equal(images.length,1);assert.equal(F.info().wanted[0].slice(0,2),'m:');
finish();assert.equal(ctx.bg,null,'current art invalidates old background');drain();check(1);
const mural=F.paint(F.floorArtwork(1)[0]);prepare(2);drain();check(2);assert.equal(F.paint(F.floorArtwork(2)[0]),mural,'same mural reused');
prepare(29);const stale=pending();const count=canvases.length;prepare(238);assert.equal(pending(),stale);finish();assert.equal(canvases.length,count,'obsolete result never paints');drain();check(238);
assert.equal(mural.width,0,'evicted backing store released');assert.equal(mural.height,0);
for(const n of [285,299,300,301,501,999,1000,1]){prepare(n);drain();check(n)}
prepare(50);finish(false);drain();assert.ok(F.paint(F.floorArtwork(50)[1]),'subject fallback survives mural failure');
prepare(301);const expired=pending();const late=expired.onload;const timeout=[...timers.values()][0];timeout();late();drain();assert.ok(!expired.onload&&!expired.onerror,'timed-out decoder detached');assert.ok(F.info().ready);
prepare(1);drain();check(1);
// Simulate every block boundary and the user's level 307. Check actual paint
// uses the loaded mural, approved opacity/contain fit, and the booster clamp.
for(const n of [...Array.from({length:100},(_,i)=>10*i+1),307,1000]){
 prepare(n);drain();check(n);
 const calls=[];const g=new Proxy({},{get:(t,k)=>k==='drawImage'?((...args)=>calls.push({args,alpha:t.globalAlpha})):k==='rect'?((...args)=>calls.push({rect:args})):t[k]??noop,set:(t,k,v)=>(t[k]=v,true)});
 F.floorPaintBg(g);
 const draw=calls.find(c=>c.args);assert.ok(draw,'real paint draw on L'+n);
 assert.equal(draw.args[0],F.paint(F.floorArtwork(n)[0]),'mural not fallback on L'+n);
 assert.equal(draw.alpha,.45,'approved graffiti opacity L'+n);
 assert.deepEqual(calls.find(c=>c.rect).rect,[12,300,376,530]);
 const [cv,dx,dy,dw,dh]=draw.args,fit=F.floorGraffitiFor(F.floorMuralFor(n)).fit;
 assert.ok(Math.abs(dw/cv.width-dh/cv.height)<1e-9,'no stretching');
 assert.ok(dx+fit[0]*dw/cv.width>=12&&dy+fit[1]*dh/cv.height>=300);
 assert.ok(dx+(fit[2]+1)*dw/cv.width<=388+.001&&dy+(fit[3]+1)*dh/cv.height<=830+.001,'main subject fits inside lot');
}
assert.ok(peak<=bound,'peak artwork backing store bound');
console.log('100 murals mapped across 1000 levels; original graffiti paint and cache lifecycle passed; peak '+(peak/1048576).toFixed(2)+' MiB');
