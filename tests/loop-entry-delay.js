// His rule (Dec 21, levels 1-200): "there should be no delay" before riders go into the loop when there is room.
// Every rider who reaches the front of a road that may send riders (on two roads the left one goes first, his rule)
// is timed from reaching the front until it steps onto the loop, counting only time while an empty loop spot is coming up right next to it (within NEAR px).
// Fails when any rider waits longer than MAXWAIT seconds (the loop needs a moment to bring an empty spot round).
// Usage: node tests/loop-entry-delay.js   (LV=3,12,23,43,77,157 SECS=30 MAXWAIT=1.2 NEAR=40; live today waits up to about 1.1-1.5 s by this measure)
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:noop,set onclick(f){},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const els={};global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};global.navigator={};const timers=[];
global.setTimeout=(f,ms)=>{timers.push([T+(ms||0),f])};global.clearTimeout=noop;
let seed=12345;Math.random=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));const G=window.__p2;
function tick(){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);try{x[1]()}catch(e){}}}

const E=k=>process.env[k],LV=(E('LV')||'3,12,23,43,77,157').split(',').map(Number),SECS=+(E('SECS')||30),MAXWAIT=+(E('MAXWAIT')||1.2),NEAR=+(E('NEAR')||40);
let bad=0;
for(const n of LV){G.startLevel(n);let tap=0,t=0,worst=0,worstAt=0,n0=0;const wait=new Map(),prevD=new Map();
 for(let f=0;f<SECS*60&&G.state==='play';f++){tick();t+=1/60;
  if((tap+=16)>=1500){tap=0;const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b&&G.freeSlot()>=0)G.busTap(b.id)}
  if(G.ring.some(q=>q&&q.iw))continue; // the opening march onto the loop
  const room=G.ring.filter(q=>!q).length>=2*G.NLR; /* the loop has at least a couple of free rows, so it is not jammed full */const fs=G.feeders;
  for(let k=0;k<fs.length;k++){const F=fs[k];if(!F.q.length)continue;
   // the right road waits while the left road still has earlier riders (his rule): not a delay
   if(k>0&&fs[0].q.some(q=>q.seq<F.q[0].seq))continue;
   for(const q of F.q){if(q.pd===undefined||q.pd>G.laneMax()+11)continue; // at the very end of the road, where the game lets a rider step on
    // room right where it would step on: an empty spot on the loop within NEAR px of the rider
    let near=false;if(room)for(let i=0;i<G.ring.length;i++){const c=G.cellPos(i),d=Math.hypot(c[0]-q.x,c[1]-q.y),key=q.seq+':'+i,pd0=prevD.get(key);prevD.set(key,d);if(!G.ring[i]&&d<=NEAR&&pd0!==undefined&&d<pd0)near=true} // an empty spot coming toward the rider, not one already gone past
    if(near)wait.set(q,(wait.get(q)||0)+1/60)}}
  for(const [q,w] of wait){if(G.ring.includes(q)){if(w>worst){worst=w;worstAt=t}n0++;wait.delete(q)}}}
 for(const [,w] of wait)if(w>worst){worst=w;worstAt=SECS}
 const ok=worst<=MAXWAIT;if(!ok)bad++;
 console.log((ok?'ok   ':'FAIL ')+'L'+n+': longest wait at the front of a road with room on the loop '+worst.toFixed(2)+' s (at '+worstAt.toFixed(1)+' s), '+n0+' riders stepped on')}
console.log(bad?bad+' level(s) where riders wait at the road with room on the loop':'no delay stepping onto the loop');process.exit(bad?1:0);
