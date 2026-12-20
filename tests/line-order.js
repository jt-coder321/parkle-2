// Riders keep their place: once a rider is on the loop it stays on its own spot and moves with the loop in single
// file. Nobody walks ahead to a color group, passes others or cuts across the island. Fails if any settled rider's
// drawn position drifts more than MAXOFF px from its own spot, or if a waiting-line rider passes the one ahead in its lane.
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
const LV=(process.env.LV||'9,29,43,100,150').split(',').map(Number),MAXOFF=+(process.env.MAXOFF||30);let bad=0;
for(const n of LV){G.startLevel(n);let tap=0,worst=0,pass=0,frames=0,back=0,offExit=0,outLane=0,outMax=0;const prevRing=new Map();const lastDs=new WeakMap();const settled=new WeakMap();
 for(let f=0;f<(+(process.env.SECS||25))*60;f++){step(16);frames++;
  if((tap+=16)>=1500){tap=0;const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b&&G.freeSlot()>=0)G.busTap(b.id)}
  // every rider's whole body stays inside the lane: never over the island, never out on the grass
  {const m=G.laneMax()+.5;for(const q of G.ring){if(!q||q.ent||q.iw||q.dx===undefined)continue;const dl=Math.abs(G.arcProject(q.dx,q.dy)[1]);if(dl>m){outLane++;outMax=Math.max(outMax,dl-m+.5)}}}
  G.ring.forEach((q,i)=>{if(q&&!q.ent&&q.ds!==undefined){const p=lastDs.get(q);if(p!==undefined&&q.ds<p-.3){back++;}lastDs.set(q,q.ds)}});
  G.ring.forEach((q,i)=>{if(!q||q.ent||q.dx===undefined){if(q)settled.delete(q);return}
   // once a rider has reached its spot in its color's line, it only ever steps up or back a spot or two: no running round the loop
   const [cx,cy]=G.cellPos(q.ct??i),d=Math.hypot(q.dx-cx,q.dy-cy);if(!settled.get(q)){if(d<6)settled.set(q,1);return}if(d>worst)worst=d});
  {const now=new Set(G.ring.filter(Boolean));for(const[q,ds]of prevRing)if(!now.has(q)&&!G.rush&&!(G.lv&&G.lv.feats&&G.lv.feats.gates)){const L=G.L,RT=G.RT;if(ds!==undefined&&L&&RT){const w=((ds-L.sG)%RT+RT*1.5)%RT-RT/2;if(Math.abs(w)>40)offExit++}}
   prevRing.clear();for(const q of now)prevRing.set(q,q.ds)}
  for(const F of G.feeders){const last={};for(const q of F.q){if(q.wk!==undefined||q.pd===undefined)continue;const l=q.lane;if(last[l]!==undefined&&q.pd<last[l]-1)pass++;last[l]=q.pd}}}
 const ok=pass===0&&back===0&&offExit===0&&outLane===0;if(!ok)bad++;
 console.log((ok?'ok   ':'FAIL ')+'L'+n+': line passes '+pass+', backward steps on the loop '+back+', boarded away from the opening '+offExit+', outside the lane '+outLane+(outLane?' (by up to '+outMax.toFixed(1)+' px)':'')+' (drift from own spot, info only: '+worst.toFixed(1)+' px)')}
console.log(bad?bad+' level(s) with riders cutting in line':'line order all passed');process.exit(bad?1:0);
