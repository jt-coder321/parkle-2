// First-pass boarding (his rule, Dec 20): a rider who could board a parked car as they reach the opening
// steps out on that pass, never riding another lap. Plays several levels with steady taps and fails if any
// rider rides past the opening while a car that takes them is parked.
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=+(process.env.W||412);global.innerHeight=+(process.env.H||915);global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{if(t==='error')global.__err=f};
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
global.navigator={};global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));
const G=window.__p2;

function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
// The physical exit window is fixed by the game's ROWT (11.4). Test
// positions on both sides of the actual cutoff, not an artificial +/-44 px
// crossing. A different bus arriving after the rider already left this
// window cannot retroactively make the previous pass a boarding opportunity.
const GATE_START=-11.4*1.6,GATE_END=11.4*3.4;
function missedPass(p,d,before,after,rt){
 return p>GATE_START&&p<GATE_END&&d>=GATE_END&&d-p>0&&d-p<rt/2&&
  before.some(id=>after.includes(id));
}
// These assertions protect against both false positives and false negatives:
// continuously eligible rider passes the gate = fail; the reported L150
// pattern (old bus full, new bus parks at +43.56) = no failure.
const assert=require('node:assert/strict');
assert.equal(missedPass(37,40,[4],[4],500),true);
assert.equal(missedPass(37,40,[4],[],500),false);
assert.equal(missedPass(37,40,[],[20],500),false);
assert.equal(missedPass(37,40,[4],[20],500),false);
assert.equal(missedPass(43.56,44.40,[20],[20],500),false);
assert.equal(missedPass(38,-242,[4],[4],500),false);
assert.equal(missedPass(-16,39,[4],[4],500),true);
assert.equal(missedPass(37,38,[4],[4],500),false);

function parked(){return G.buses.filter(b=>b.st==='park').sort((a,b)=>(a.pseq||0)-(b.pseq||0)||a.slot-b.slot)}
function available(q,order){return order.filter(b=>G.wantsMore(b)&&G.canBoard(q,b)&&!G.fillClaimed(q,b,order)).map(b=>b.id)}
const LV=(process.env.LV||'10,13,29,43,77,150').split(',').map(Number);
const MAX_FRAMES=60*(+(process.env.SECS||120));
let allB=0,allM=0,allCrossings=0,allMax=0;
for(const n of LV){
 G.startLevel(n);globalThis.__ph=undefined;let tap=0,boarded=0,missed=0,crossings=0,mx=0,hist={};const L=G.L;
 const misses=new Map();
 for(let f=0;f<MAX_FRAMES&&G.state==='play';f++){
  const before=new Map(),ready=parked();
  for(const q of G.ring)if(q&&q.ds!==undefined&&!q.ent&&!q.iw){
   const d=G.wrapArc(q.ds-L.sG);
   // Only this window is eligible for ordinary boarding. Do not count
   // residents of the entry animation, who are not at their displayed ds.
   before.set(q,{d,eligible:d>GATE_START&&d<GATE_END?available(q,ready):[]});
  }
  const wasReady=ready.filter(b=>G.wantsMore(b));
  step(16);
  if((tap+=16)>=1200){tap=0;const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b&&G.freeSlot()>=0)G.busTap(b.id)}
  {const ph=G.phi;if(globalThis.__ph!==undefined){let d=ph-globalThis.__ph;if(d<-G.RT/2)d+=G.RT;for(const b of wasReady)b._laps=(b._laps||0)+d/G.RT}globalThis.__ph=ph}
  for(const b of G.buses)if(b.st==='leave'&&b._ready!==2&&b._laps!==undefined){b._ready=2;(globalThis.__cl=globalThis.__cl||[]).push(b._laps)}
  const inRing=new Set(G.ring.filter(Boolean)),after=parked();
  for(const [q,{d:p,eligible}] of before){
   if(!inRing.has(q)){boarded++;const m=misses.get(q)||0;hist[m]=(hist[m]||0)+1;mx=Math.max(mx,m);continue}
   if(q.ds===undefined||q.ent||q.iw)continue;
   const d=G.wrapArc(q.ds-L.sG);
   if(p>GATE_START&&p<GATE_END&&d>=GATE_END&&d-p>0&&d-p<G.RT/2){
    crossings++;
    if(eligible.length&&missedPass(p,d,eligible,available(q,after),G.RT)){
     misses.set(q,(misses.get(q)||0)+1);missed++;
     console.log('MISS L'+n+' rider '+q.seq+' at frame '+f+' ('+p.toFixed(2)+' -> '+d.toFixed(2)+'), matching bus '+eligible.join(','));
    }
   }
  }
 }
 allB+=boarded;allM+=missed;allCrossings+=crossings;allMax=Math.max(allMax,mx);
 console.log('L'+n+': boarded '+boarded+', gate crossings '+crossings+', genuinely missed passes '+missed+', boarding histogram '+JSON.stringify(hist));
}
{const c=globalThis.__cl||[];c.sort((a,b)=>a-b);console.log('loop laps while a car waited: cars '+c.length+', typical '+(c[c.length>>1]||0).toFixed(2)+', 1 in 10 '+(c[Math.floor(c.length*.9)]||0).toFixed(2)+', worst '+(c[c.length-1]||0).toFixed(2)+', over 1 lap '+c.filter(x=>x>1).length+', over 2 laps '+c.filter(x=>x>2).length)}
// Fail even if the missed rider never subsequently boards (e.g. a dead board).
assert.ok(allB>0&&allCrossings>0,'simulation must exercise boarding and crossings');
console.log((allM?'FAIL':'first pass all passed')+': '+allB+' riders boarded, '+allCrossings+' gate crossings, '+allM+' genuine missed passes');
process.exit(allM>0?1:0)
