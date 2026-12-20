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
const LV=(process.env.LV||'10,13,29,43,77,150').split(',').map(Number);let allB=0,allM=0,allMax=0;
for(const n of LV){G.startLevel(n);globalThis.__ph=undefined;let tap=0,boarded=0,missed=0,mx=0,hist={};const L=G.L;
 for(let f=0;f<60*120&&G.state==='play';f++){
  const before=new Map();for(const q of G.ring)if(q&&q.ds!==undefined&&!q.ent)before.set(q,(((q.ds-L.sG)%G.RT)+G.RT*1.5)%G.RT-G.RT/2);
  const ready=G.buses.filter(b=>b.st==='park'&&b.res+(b.hold||0)<b.cap);
  step(16);
  if((tap+=16)>=1200){tap=0;const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b&&G.freeSlot()>=0)G.busTap(b.id)}
  {const ph=G.phi;if(globalThis.__ph!==undefined){let d=ph-globalThis.__ph;if(d<-G.RT/2)d+=G.RT;for(const b of ready)b._laps=(b._laps||0)+d/G.RT}globalThis.__ph=ph}
  for(const b of G.buses)if(b.st==='leave'&&b._ready!==2&&b._laps!==undefined){b._ready=2;(globalThis.__cl=globalThis.__cl||[]).push(b._laps)}
  const inRing=new Set(G.ring.filter(Boolean));
  for(const [q,p] of before){if(!inRing.has(q)){if(q._ready){boarded++;const m=q._miss||0;hist[m]=(hist[m]||0)+1;mx=Math.max(mx,m)}continue}
   const d=(((q.ds-L.sG)%G.RT)+G.RT*1.5)%G.RT-G.RT/2;if(d>-25&&d<20&&G.buses.some(b=>b.st==='park'&&canBoard(q,b)))q._seen=1;const want=ready.some(b=>b.st==='park'&&canBoard(q,b));if(want)q._ready=1;
   if(want&&q._seen&&p<44&&d>=44&&d-p<60&&G.buses.some(b=>b.st==='park'&&canBoard(q,b))){q._miss=(q._miss||0)+1;missed++}if(p<44&&d>=44&&d-p<60)q._seen=0;}}
 allB+=boarded;allM+=Object.entries(hist).filter(([k])=>+k>0).reduce((s,[,v])=>s+v,0);allMax=Math.max(allMax,mx);
 console.log('L'+n+': boarded '+boarded+', laps passed the opening before boarding '+JSON.stringify(hist)+', worst '+mx)}
{const c=globalThis.__cl||[];c.sort((a,b)=>a-b);console.log('loop laps while a car waited: cars '+c.length+', typical '+(c[c.length>>1]||0).toFixed(2)+', 1 in 10 '+(c[Math.floor(c.length*.9)]||0).toFixed(2)+', worst '+(c[c.length-1]||0).toFixed(2)+', over 1 lap '+c.filter(x=>x>1).length+', over 2 laps '+c.filter(x=>x>2).length)}
console.log((allM?'FAIL':'first pass all passed')+': '+allB+' riders, '+allM+' missed at least one pass ('+(100*allM/Math.max(1,allB)).toFixed(0)+'%), worst '+allMax);
process.exit(allM>0?1:0)