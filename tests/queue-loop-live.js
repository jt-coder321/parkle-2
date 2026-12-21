// Queue and loop while a level plays (Jonathan, Dec 21). Plays each level for SECS seconds, tapping a free vehicle
// every 1.5 s, and checks every 16 ms frame:
//  1. left first: with two roads, no rider from the right road steps onto the loop while the left road still has
//     riders waiting (second-wave riders, who arrive later in a car, are left out). Counts the opening fill too.
//  2. reaching their color (his rule, Dec 21: no fixed time, riders walk briskly; the speed cap is in loop-motion.js):
//     every rider who steps onto the loop reaches its color group, meaning it stands within ADJ x the spot spacing of a
//     rider of its own queue color group (see BYGROUP below), whenever 2+ of that group are on the loop. Fails on a rider who never gets there before it
//     boards (unless it boards while still stepping on, or within one 0.5 s check of finishing: straight to the car), or who is still not there when the run ends GRACE s after it stepped on. Once there, it is checked again
//     every 0.5 s for as long as it stays on the loop (up to ISOLATE of those checks may find it alone mid-step).
//  3. loop islands: among riders who have reached their group (riders still stepping on are left out), each queue color
//     group forms one connected block (two blocks of one color are fine when they came from different groups). Reports the worst
//     number of extra blocks; fails above ISLANDS (default 1).
//  4. his crowd rules: riders never shrink (the crowd is drawn at scale 1), stay inside the lane, never step backwards on the
//     loop, and never pass the rider ahead in a road line.
// Usage: node tests/queue-loop-live.js   (LV=3,9,12,15,23,29,43,77,100,150,157 SECS=30 GRACE=6 ADJ=1.6 ISLANDS=1 ISOLATE=0.02)
// ISOLATE is the share of rider checks (2. above) allowed to find a rider alone, for riders caught mid-step.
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
// riders never shrink: the crowd draw call must still draw every rider at full size (scale 1)
const SRC=require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'),drawCall=SRC.match(/drawRider\(x\+sw,y\+3\+swy,[^;]*?,(\w+|[\d.]+),bob/);
const shrinkMsg=!drawCall?'crowd draw call not found (check by eye that riders are drawn at full size)':drawCall[1]!=='1'?'crowd riders drawn at scale '+drawCall[1]+', not 1':'';
const CHECK_GAP=.5; // the loop is checked every 0.5 s
const LV=(process.env.LV||'3,9,12,15,23,29,43,77,100,150,157').split(',').map(Number);
const LOOPGROUP=process.env.LOOPGROUP==='1'; // his pick (Dec 21, "No waiting"): riders stay where they step on, so color blocks on the loop are reported, not required (LOOPGROUP=1 requires them)
const QUICKT=+(process.env.QUICKT||1); // a rider that boards within this many seconds of settling on the loop needs no group
const ORDER=process.env.ORDER!=='0'; // count color blocks by line order (default) or by distance (ORDER=0)
const WALKOK=process.env.WALKOK==='1'; // riders walking up to their spot (a gap closing ahead) are in transit, like riders stepping on
const SECS=+(process.env.SECS||30),GRACE=+(process.env.GRACE||6),ADJ=+(process.env.ADJ||1.6),ISL=+(process.env.ISLANDS||1),ISO=+(process.env.ISOLATE||.02);
const key=q=>q.lug&&!(G.lv&&G.lv.feats&&q.__shown)?'grey:'+(q.lug?1:0)+':'+q.c:q.c; // hidden luggage looks grey; grouping by its shown look
const look=q=>q.lug?'grey':q.c;
// his pick (Dec 21, 12:31 AM): a color that came far apart in the line may briefly sit in two loop blocks rather than walk
// across the crowd. So riders are grouped by their queue color group: a run of one color in the line-up order (lv.queue).
// A newcomer has reached its group when it stands next to riders of that same run; a block only counts as extra when one
// run is split. GROUPS=0 groups by plain color instead (stricter).
const BYGROUP=process.env.GROUPS!=='0';let gidOf=[];
const gkey=q=>BYGROUP&&q.seq!==undefined&&gidOf[q.seq]!==undefined?'g'+gidOf[q.seq]:'c'+look(q);
let bad=0;
for(const n of LV){G.g3=null;G.startLevel(n);
 gidOf=[];{let g=-1,prev=null;G.lv.queue.forEach((q,i)=>{const k=q.lug?'grey':q.c;if(k!==prev){g++;prev=k}gidOf[i]=g})}
 const F=G.feeders,two=F.length===2,left=two?F[0]:null,right=two?F[1]:null;
 const waitingLeft=()=>left.q.some(q=>q.fi===undefined); // second-wave riders carry fi
 // opening fill: riders already on the loop that came down the right road while the left road still has riders
 let openRight=0,openLeft=0;if(two){for(const q of G.ring)if(q){if(q.fF===right)openRight++;else openLeft++}}
 const openViol=two&&waitingLeft()?openRight:0;
 // spot spacing from the loop's own geometry
 const NLR=G.NLR,p0=G.cellPos(0),pl=NLR>1?G.cellPos(1):null,pr=G.cellPos(NLR);
 const sp=Math.max(pl?Math.hypot(pl[0]-p0[0],pl[1]-p0[1]):0,Math.hypot(pr[0]-p0[0],pr[1]-p0[1])),R=sp*ADJ;
 let rightEarly=0,checks=0,alone=0,worstIsl=0,worstIslT=0,back=0,outLane=0,pass=0,frames=0,tap=0,clock=0,nextCheck=0;
 const seen=new Set(G.ring.filter(Boolean)),onAt=new Map(),lastDs=new Map(),reached=new Map(),newR=new Set(),wasEnt=new Map(),settledAt=new Map();let quick=0;let never=0,reachT=[];let introDone=false;
 for(const q of seen)onAt.set(q,null); // opening riders: timed from the moment the march-in ends
 for(let f=0;f<SECS*60&&G.state==='play';f++){step(16);clock+=.016;frames++;
  if((tap+=16)>=1500){tap=0;const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b&&G.freeSlot()>=0)G.busTap(b.id)}
  const ring=G.ring.filter(Boolean),inR=new Set(ring);
  if(!introDone&&!ring.some(q=>q.iw)){introDone=true;for(const[q,v]of onAt)if(v===null)onAt.set(q,clock)}
  // 1. newcomers to the loop, and which road they came from
  for(const q of ring)if(!seen.has(q)){seen.add(q);newR.add(q);onAt.set(q,clock);if(two&&q.fF===right&&waitingLeft())rightEarly++}
  for(const q of ring){wasEnt.set(q,!!q.ent);if(!q.ent&&!settledAt.has(q))settledAt.set(q,clock)} // a rider who boards while still stepping on went straight from the road to the car
  for(const q of [...onAt.keys()])if(!inR.has(q)){if(newR.has(q)&&!reached.has(q)&&!q.__solo&&!wasEnt.get(q)){const sett=settledAt.get(q);if(sett!==undefined&&clock-sett<Math.max(CHECK_GAP+.02,QUICKT))quick++; /* boarded while still walking up to its group: nothing to reach */else{never++;if(process.env.DBG)console.log('  never: L'+n+' color '+look(q)+' on at '+onAt.get(q).toFixed(2)+' settled '+(sett===undefined?'-':sett.toFixed(2))+' left loop '+clock.toFixed(2))}}onAt.delete(q);lastDs.delete(q)}
  // 4. crowd rules
  {const m=G.laneMax()+.5;for(const q of ring){if(q.ent||q.iw||q.dx===undefined)continue;if(Math.abs(G.arcProject(q.dx,q.dy)[1])>m)outLane++;
    if(q.ds!==undefined){const p=lastDs.get(q);if(p!==undefined&&q.ds<p-.3)back++;lastDs.set(q,q.ds)}}}
  for(const Fd of F){const last={};for(const q of Fd.q){if(q.wk!==undefined||q.pd===undefined)continue;const l=q.lane;if(last[l]!==undefined&&q.pd<last[l]-1)pass++;last[l]=q.pd}}
  // 2 and 3. color grouping on the loop, every 0.5 s once the march-in is done
  if(introDone&&clock>=nextCheck){nextCheck=clock+CHECK_GAP;
   const pts=ring.filter(q=>q.dx!==undefined).map(q=>({q,x:q.dx,y:q.dy,k:gkey(q),age:onAt.get(q)==null?-1:clock-onAt.get(q)}));
   const cnt={};for(const p of pts)cnt[p.k]=(cnt[p.k]||0)+1;
   for(const p of pts){const near=pts.some(o=>o!==p&&o.k===p.k&&Math.hypot(o.x-p.x,o.y-p.y)<=R);
    p.q.__solo=cnt[p.k]<2&&!reached.has(p.q); // the only one of its color: nothing to reach
    if(p.q.ent)continue; // still stepping onto the loop: neither reached nor counted until it has finished stepping on
    if(!reached.has(p.q)){if(near||cnt[p.k]<2){reached.set(p.q,clock);if(newR.has(p.q)&&near)reachT.push(clock-onAt.get(p.q))}continue}
    if(cnt[p.k]<2)continue;checks++;if(!near)alone++}
   const st=pts.filter(p=>reached.has(p.q)&&!p.q.ent&&!(WALKOK&&p.q.walk)),par=st.map((_,i)=>i),fd=i=>par[i]===i?i:(par[i]=fd(par[i]));
   for(let i=0;i<st.length;i++)for(let j=i+1;j<st.length;j++)if(st[i].k===st[j].k&&Math.hypot(st[i].x-st[j].x,st[i].y-st[j].y)<=R)par[fd(i)]=fd(j);
   let comps=new Set(st.map((_,i)=>fd(i))).size,cols=new Set(st.map(p=>p.k)).size,extra=comps-cols;
   if(ORDER){ // blocks counted by line order (another group standing between two members splits them), not by distance:
    // a gap or a rider still walking up to the back of the line is not a mix of colors
    const NLR2=G.NLR,NR2=G.ring.length/NLR2,rows=[];for(let r=0;r<NR2;r++){const ks=new Set();for(let l=0;l<NLR2;l++){const q=G.ring[r*NLR2+l];if(q&&reached.has(q)&&!q.ent){const pp=st.find(o=>o.q===q);if(pp)ks.add(pp.k)}}rows.push(ks)}
    let st0=0,bestGap=-1;for(let r=0;r<NR2;r++){if(rows[r].size)continue;let g=0;while(g<NR2&&!rows[(r+g)%NR2].size)g++;if(g>bestGap){bestGap=g;st0=(r+g)%NR2}}
    const seqK=[];let last=null;for(let k=0;k<NR2;k++){const ks=rows[(st0+k)%NR2];if(!ks.size)continue;const arr=[...ks];arr.sort((a,b)=>(a===last?-1:0)-(b===last?-1:0));for(const x of arr){if(x!==last)seqK.push(x);last=x}}
    if(seqK.length>1&&seqK[0]===seqK[seqK.length-1])seqK.pop();extra=seqK.length-new Set(seqK).size}if(extra>worstIsl){worstIsl=extra;worstIslT=clock}}}
 for(const q of newR)if(onAt.has(q)&&!reached.has(q)&&clock-onAt.get(q)>=GRACE)never++;
 reachT.sort((a,b)=>a-b);const share=checks?alone/checks:0;
 const fails=[];if(rightEarly||openViol)fails.push('right road went before the left road finished ('+openViol+' in the opening fill, '+rightEarly+' during play)');
 if(never&&LOOPGROUP)fails.push(never+' new rider(s) never reached their color group');
 if(share>ISO&&LOOPGROUP)fails.push('riders alone again after reaching their color: '+alone+' of '+checks+' checks ('+(share*100).toFixed(1)+'%)');
 if(worstIsl>ISL&&LOOPGROUP)fails.push('loop split into '+worstIsl+' extra blocks'+(BYGROUP?' of one queue color group':' of one color')+' (at '+worstIslT.toFixed(1)+' s)');
 if(back)fails.push('backward steps on the loop '+back);if(outLane)fails.push('outside the lane '+outLane);if(pass)fails.push('passes in a road line '+pass);if(shrinkMsg&&shrinkMsg.indexOf('not 1')>0)fails.push(shrinkMsg);
 if(fails.length)bad++;
 console.log((fails.length?'FAIL ':'ok   ')+'L'+n+(two?'':' (one road)')+': '+(fails.length?fails.join('; '):'left first, color-grouped ('+alone+'/'+checks+' alone, extra blocks '+worstIsl+')')+(reachT.length?' | reached their color in '+reachT[reachT.length>>1].toFixed(2)+' s typical, '+reachT[reachT.length-1].toFixed(2)+' s slowest':'')+' ['+(frames*.016).toFixed(0)+' s played]')}
if(shrinkMsg)console.log('note: '+shrinkMsg);
console.log(bad?'FAIL: '+bad+' level(s) break the queue and loop rules':'queue and loop all passed');process.exit(bad?1:0);
