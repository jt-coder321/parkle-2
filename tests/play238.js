// 412x760, saved Harbor Market route. Only player actions after start.
// bb504d: #22 and #24 stay hidden with 16 riders and empty bays.
const assert=require('node:assert/strict');
let seed=238;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=760;global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{if(t==='error')global.__err=f};
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
global.navigator={};global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
eval(require('fs').readFileSync(process.env.GAME||require('path').join(__dirname,'game.js'),'utf8'));
const G=window.__p2;
G.g3=null;G.forkInit().choices[231]='harbor-market-dawn';
G.save.max=238;G.coins=100000;G.startLevel(238);
for(let i=0;i<5;i++)G.boost(1);
assert.equal(G.crowd,504);assert.equal(G.buses.filter(b=>b.wt).length,4);
for(let k=0;k<2100&&G.state==='play';k++){
 G.update(.05);
 if(k%10)continue;
 const left=G.buses.filter(b=>!['gone','leave'].includes(b.st));
 for(const i of G.pullTargets())G.applyPull(i);
 const free=left.filter(b=>b.st==='lot'&&!b.drv&&!b.dropWait&&!b.bump&&(!b.part||b.part!==2||G.partOpen));
 let b=free.find(b=>G.canTap(b)&&G.planBay(b));
 if(b)G.busTap(b.id);
 else if(free.length&&G.slots[0].bus<0){G.boost(0);G.busTap(free[0].id)}
}
console.log(G.state,G.crowd,els.wave.textContent,G.DROP_STATS);
assert.equal(G.state,'won');assert.equal(G.crowd,0);
assert.equal(G.buses.reduce((n,b)=>n+b.load,0),504);
assert(!G.buses.some(b=>b.dropWait));
process.exit(0);
