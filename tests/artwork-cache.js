// Real floor source, controlled decode order and backing-store lifetime.
// No network, save mutation, or gameplay simulation is needed by this cache.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const src = fs.readFileSync('src/p_floor.js','utf8');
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
 lv:null,bg:{},nextBg:{},console});
vm.runInContext(rng+'\n'+src+'\nthis.F={floorPrepare,floorArtwork,info:()=>({target:floorTarget,pending:!!floorPending,ready:FLOOR_READY,subjects:Object.keys(FLOOR_PAINTS),murals:Object.keys(FLOOR_MURAL_PAINTS),wanted:[...floorWanted.keys()]}),paint:(a)=>a.cache[a.key]};',ctx);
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
assert.ok(peak<=bound,'peak artwork backing store bound');
console.log('artwork cache passed: serial decode, lookahead, reuse, eviction, stale results, failure/timeout, invalidation; peak '+(peak/1048576).toFixed(2)+' MiB');
