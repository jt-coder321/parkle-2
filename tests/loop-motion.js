// Loop motion (Dec 21, his "smooth, not chaotic" rule). Plays each level for SECS seconds, tapping a free vehicle every
// 1.5 s, with seeded randomness, and fails on:
//  1. speed (his rule, Dec 21): no rider ever walks faster than a brisk walk, 1.5x the 150 px/s road pace = 225 px/s (MAXV),
//     measured against what the rider stands on (ground, the loop, or its moving spot while stepping on; riding the loop
//     at his 3x boarding pace is not walking). Separately, any drawn move over SNAP (12) px in one frame is a jump.
//  2. standing still: a settled loop rider who moves less than STILLK of the loop's own travel over a STILLT-second window
//     while the loop turns at least STILLMIN px in that window (fails above STILLMAX share of rider-windows)
//  3. bunching (port of /mnt/project-files/parkle2/clips/tools/bunch.js): every 6 frames, each settled loop rider's nearest
//     neighbour; squeezed if nearer than SQ px, spread if farther than SP px. Fails above SQMAX / SPMAX share of samples.
// Usage: node tests/loop-motion.js   (LV=12,23,43,100,157 SECS=18 MAXV=225 SNAP=12 SQ=6 SP=24 SQMAX=3 SPMAX=2 STILLT=.5 STILLK=.15 STILLMIN=12 STILLMAX=1)
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:noop,set onclick(f){},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const els={};global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2;global.addEventListener=noop;
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+(ms||0),f])};global.clearTimeout=noop;global.fetch=()=>Promise.reject(0);
let seed=12345;Math.random=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));const G=window.__p2;const DT=1000/60;
function tick(){T+=DT;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);try{x[1]()}catch(e){}}}
const E=k=>+process.env[k],LV=(process.env.LV||'12,23,43,100,157').split(',').map(Number),SECS=E('SECS')||18,
 MAXV=E('MAXV')||1.5*150,SNAP=E('SNAP')||12,OUTER=E('OUTER')||1.3,SQ=E('SQ')||6,SP=E('SP')||24,SQMAX=E('SQMAX')||3,SPMAX=E('SPMAX')||2,STILLT=E('STILLT')||.5,STILLK=E('STILLK')||.15,STILLMIN=E('STILLMIN')||12,STILLMAX=E('STILLMAX')||1;
let bad=0;
for(const n of LV){G.g3=null;G.startLevel(n);let tap=0;
 const prev=new Map();let jumps=0,vmax=0,jumpAt=null,snaps=0,snapMax=0,snapAt=null,jumpRiders=new Set(),jumpKind={};
 let sq=0,sp=0,samples=0,worstSq={t:0,c:0};
 const W=Math.round(STILLT*60),hist=[];let stillN=0,stillTot=0,stillAt=null,lastPhi=G.phi,travel=[];
 for(let f=0;f<SECS*60&&G.state==='play';f++){tick();const t=(f+1)/60;
  if((tap+=DT)>=1500){tap=0;const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b&&G.freeSlot()>=0)G.busTap(b.id)}
  // loop travel this frame = change in phi, wrapped
  const RT=G.RT;let dphi=G.phi-lastPhi;if(dphi<-RT/2)dphi+=RT;if(dphi>RT/2)dphi-=RT;lastPhi=G.phi;travel.push(Math.max(0,dphi));
  // 1. speed. Walking speed is measured against what the rider stands on: road riders and riders marching in against
  //    the ground; a settled loop rider against the loop (its own move along the track and across the lane, minus the
  //    loop's own travel, so riding the loop at his 3x boarding pace is not walking); a rider stepping onto the loop
  //    against its moving spot (the change in its offset from the spot). Any rider whose drawn position moves more than
  //    SNAP px in one frame is a jump, whatever it stands on.
  const now=new Map();for(const q of G.ring)if(q&&q.dx!==undefined)now.set(q,{x:q.dx,y:q.dy,k:q.iw?'marching in':q.ent?'stepping onto the loop':'on the loop',ds:q.ds,dl:q.dl,ox:q.ox,oy:q.oy});
  for(const F of G.feeders)for(const q of F.q)if(q.y>-16)now.set(q,{x:q.x,y:q.y,k:'in a road line'});
  for(const[q,c]of now){const p=prev.get(q);if(!p)continue;const ground=Math.hypot(c.x-p.x,c.y-p.y);
   if(ground>SNAP){snaps++;snapMax=Math.max(snapMax,ground*60);if(!snapAt)snapAt=t.toFixed(2)}
   if(p.k!==c.k)continue;let v;
   if(c.k==='on the loop'){if(c.ds===undefined||p.ds===undefined)continue;let d=c.ds-p.ds-dphi;if(d<-RT/2)d+=RT;if(d>RT/2)d-=RT;v=Math.hypot(d,(c.dl||0)-(p.dl||0))*60}
   else if(c.k==='stepping onto the loop')v=Math.max(0,ground-Math.abs(dphi)*OUTER)*60; // its spot moves with the loop: count only what it moves beyond the loop's own pace (outer lanes on a curve run up to OUTER x the track speed)
   else v=ground*60;
   if(v>vmax)vmax=v;if(v>MAXV){jumps++;jumpRiders.add(q);jumpKind[c.k]=(jumpKind[c.k]||0)+1;if(!jumpAt)jumpAt=t.toFixed(2)}}
  prev.clear();for(const[q,c]of now)prev.set(q,c);
  // 2. standing still while the loop turns
  const snap=new Map();for(const q of G.ring)if(q&&!q.ent&&!q.iw&&q.dx!==undefined)snap.set(q,[q.dx,q.dy]);hist.push(snap);
  if(hist.length>W){const old=hist.shift(),tr=travel.slice(-W).reduce((a,b)=>a+b,0);travel.length>W*2&&travel.splice(0,travel.length-W);
   if(tr>=STILLMIN&&f%6===0)for(const[q,[x,y]]of snap){const o=old.get(q);if(!o)continue;stillTot++;if(Math.hypot(x-o[0],y-o[1])<tr*STILLK){stillN++;if(!stillAt)stillAt=t.toFixed(1)}}}
  // 3. bunching, every 6 frames
  if(f%6===0){const P=[...snap.values()];const nn=P.map(([x,y],i)=>{let m=1e9;for(let j=0;j<P.length;j++)if(j!==i){const d=Math.hypot(P[j][0]-x,P[j][1]-y);if(d<m)m=d}return m});
   const c1=nn.filter(d=>d<SQ).length,c2=nn.filter(d=>d>SP&&d<1e8).length;sq+=c1;sp+=c2;samples+=nn.length;if(c1>worstSq.c)worstSq={t:t.toFixed(1),c:c1}}}
 const sqP=100*sq/Math.max(1,samples),spP=100*sp/Math.max(1,samples),stP=100*stillN/Math.max(1,stillTot),fails=[];
 if(snaps)fails.push(snaps+' jump(s) over '+SNAP+' px in one frame (up to '+Math.round(snapMax)+' px/s on screen, first at '+snapAt+' s)');
 if(jumps)fails.push(jumpRiders.size+' rider(s) walking faster than a brisk walk ('+Math.round(MAXV)+' px/s) in '+jumps+' frames, '+Object.entries(jumpKind).map(([k,v])=>v+' '+k).join(', ')+' (first at '+jumpAt+' s)');
 if(stP>STILLMAX)fails.push('riders standing still while the loop turns: '+stP.toFixed(1)+'% (first at '+stillAt+' s)');
 if(sqP>SQMAX)fails.push('bunched (<'+SQ+' px) '+sqP.toFixed(1)+'%');if(spP>SPMAX)fails.push('spread out (>'+SP+' px) '+spP.toFixed(1)+'%');
 if(fails.length)bad++;
 console.log((fails.length?'FAIL ':'ok   ')+'L'+n+': '+(fails.length?fails.join('; ')+' | ':'')+'top walking speed '+Math.round(vmax)+' px/s, still '+stP.toFixed(1)+'%, bunched '+sqP.toFixed(1)+'% (worst '+worstSq.c+' at '+worstSq.t+' s), spread '+spP.toFixed(1)+'%')}
console.log(bad?'FAIL: '+bad+' level(s) with riders faster than a brisk walk, frozen riders or bunching on the loop':'loop motion all passed');process.exit(bad?1:0);
