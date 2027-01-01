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
// Match the actual boarding window in updateCrowd: -1.6 to +3.4 rows.
// A car that first parks after the rider has already left that window cannot
// possibly have boarded them on this pass. Preserve the before-frame car
// identity and require an eligible seat at the moment the gate closes.
const ROWT=11.4, GATE_IN=-ROWT*1.6, GATE_OUT=ROWT*3.4;
function crossedGate(p,d){return p>GATE_IN&&p<GATE_OUT&&d>=GATE_OUT&&d-p<60}
function parkedFor(q){const order=G.buses.filter(b=>b.st==='park').sort((a,b)=>(a.pseq||0)-(b.pseq||0)||a.slot-b.slot);return order.filter(b=>G.wantsMore(b)&&G.canBoard(q,b)&&!G.fillClaimed(q,b,order))}
function missedPass(p,d,before,after){return crossedGate(p,d)&&before.some(b=>after.includes(b))}
// Regression controls: the original level-150 false positive parked at +43.56,
// already beyond +38.76; a continuously eligible car MUST still be flagged.
const A={},B={};if(missedPass(43.56,44.40,[A],[A])||missedPass(38,40,[],[A])||missedPass(38,40,[A],[B])||!missedPass(38,40,[A],[A]))throw Error('boarding gate oracle controls failed');
const LV=(process.env.LV||'10,13,29,43,77,150').split(',').map(Number);let allB=0,allM=0,allMax=0;
for(const n of LV){G.startLevel(n);globalThis.__ph=undefined;let tap=0,boarded=0,missed=0,mx=0,hist={};const L=G.L,missByRider=new Map();
 for(let f=0;f<60*120&&G.state==='play';f++){
  const before=new Map();for(const q of G.ring)if(q&&q.ds!==undefined&&!q.ent){const p=G.wrapArc(q.ds-L.sG);before.set(q,{p,eligible:p>GATE_IN&&p<GATE_OUT?parkedFor(q):[]})}
  const ready=G.buses.filter(b=>b.st==='park'&&b.res+(b.hold||0)<b.cap);
  step(16);
  if((tap+=16)>=1200){tap=0;const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b&&G.freeSlot()>=0)G.busTap(b.id)}
  {const ph=G.phi;if(globalThis.__ph!==undefined){let d=ph-globalThis.__ph;if(d<-G.RT/2)d+=G.RT;for(const b of ready)b._laps=(b._laps||0)+d/G.RT}globalThis.__ph=ph}
  for(const b of G.buses)if(b.st==='leave'&&b._ready!==2&&b._laps!==undefined){b._ready=2;(globalThis.__cl=globalThis.__cl||[]).push(b._laps)}
  const inRing=new Set(G.ring.filter(Boolean));
  for(const [q,{p,eligible}] of before){if(!inRing.has(q)){boarded++;const m=missByRider.get(q)||0;hist[m]=(hist[m]||0)+1;continue}
   const d=G.wrapArc(q.ds-L.sG);if(crossedGate(p,d)&&missedPass(p,d,eligible,parkedFor(q))){const m=(missByRider.get(q)||0)+1;missByRider.set(q,m);missed++;mx=Math.max(mx,m);console.log('missed gate',n,q.seq,q.c,p.toFixed(2),d.toFixed(2))}}}
 allB+=boarded;allM+=missed;allMax=Math.max(allMax,mx);
 console.log('L'+n+': boarded '+boarded+', laps passed the opening before boarding '+JSON.stringify(hist)+', missed opportunities '+missed+', worst '+mx)}
{const c=globalThis.__cl||[];c.sort((a,b)=>a-b);console.log('loop laps while a car waited: cars '+c.length+', typical '+(c[c.length>>1]||0).toFixed(2)+', 1 in 10 '+(c[Math.floor(c.length*.9)]||0).toFixed(2)+', worst '+(c[c.length-1]||0).toFixed(2)+', over 1 lap '+c.filter(x=>x>1).length+', over 2 laps '+c.filter(x=>x>2).length)}
console.log((allM?'FAIL':'first pass all passed')+': '+allB+' riders boarded, '+allM+' actual eligible gate misses, worst '+allMax);
process.exit(allM>0?1:0)
