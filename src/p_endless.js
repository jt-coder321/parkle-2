// ===== ENDLESS (v5.57): PURE WAVES =====
// A run is a sequence of generated waves (formula + seed, no stored
// layouts; J, Dec 23-24). Wave N: one coach drops exactly the riders
// for the wave's cars (color-matched groups, no extra minting), the
// cars convoy in at a constant 0.35s stagger and park at generated
// spots. Clearing every wave car pays +25 x N points and a ~3s
// breather (quick pop on the Lv pill, no panel) before the next wave.
// No arrivals between waves except the anti-stall trickle (a wave
// uncleared after 75s takes one extra car every 15s, its riders
// joining the BACK of the queue). Level = wave number. A wave car
// that cannot be placed after the 2.5s grace ends the run (Lot
// Full). Difficulty is puzzle depth, never speed: dependency chains
// and color/bay traps grow with N, and EVERY wave — wave 1 included,
// no on-ramp — is solver-verified zero-slack under QUEUE rules
// (exactly one first move survives; any wrong boarding move
// dead-ends the wave; random play clears under 5%).
// QUEUE (J, Dec 24): riders stand in ONE line in drop order, split
// into one group per car. Only the front 4 groups in the line can
// board (one per bay): riders of later groups wait in the feeder
// line and never step onto the loop until their group reaches the
// front 4. The generator sets the queue order deliberately — the
// front groups usually belong to blocked payoff cars, so the bays
// must be spent on their unfillable blockers first. Cars per wave
// 8 + 2(N-1) capped at 24; coaches (24) join at wave 4, double
// buses (40) at wave 7; deep park from wave 4. Points only, no
// coins, no boosts/VIP/buy/belt/swap. Campaign progress is never
// touched: the only save writes are save.endless at game over
// (tuple merge); the queue-mode best lives in its own key
// (parkle2.endv4); endv3/endv2 bests show as Old rules in Ranks.
const END={on:false,score:0,gone:0,lv:1,next:[],grace:0,jam:0,palette:[],seen:new Set(),over:false,refill:0,seed:0,rng:Math.random,opening:120,
 phase:'idle',waveN:0,waveDef:null,nextDef:null,waveArr:[],arriveT:0,waveTarget:0,playT:0,trickleT:0,popT:0,waveGrace:0,qGroups:null,
 runT:0,walkMul:1,genMs:0,relaxed:false,drops:[],dropCapped:0,lastDrop:null,
 colFrom:'#ffd23c',colCur:'#ffd23c',colDraw:'#ffd23c',colT:1,hudKey:null,hudPct:null};
window.__end=END;
const END_SIDE_L=34,END_SIDE_R=366,END_PARK_X0=53,END_PARK_X1=347;
function endFitValues(cols,rows){
 const p=Math.min(12.57,(LH-L.boardTop-12)/Math.max(1,rows-6.35));
 const u=Math.min(9,p/1.32),sp=p/u;
 return{p,u,sp,cs:2*u,gx:200-cols*p/2,gy:L.boardTop-6.35*p};
}
function endApplyFit(cols,rows){
 const f=endFitValues(cols,rows);
 L.cs=f.cs;L.u=f.u;L.sp=f.sp;L.gx=f.gx;L.gy=f.gy;L.beltTop=-1;
 L.rx0=END_SIDE_L;L.rx1=END_SIDE_R;L.ry0=L.boardTop+16;L.ry1=LH-22;
 return f;
}
function endParkBox(b){
 const[cx0,cy0]=busCenter(b),cx=cx0+(b.jx||0),cy=cy0+(b.jy||0)-2;
 const[bl,bw]=vehDrawSize(b,...boardSize(b)),a=hAng(b)+(b.jit||0);
 const ex=Math.abs(Math.cos(a))*bl/2+Math.abs(Math.sin(a))*bw/2+5;
 const ey=Math.abs(Math.sin(a))*bl/2+Math.abs(Math.cos(a))*bw/2+5;
 return{x0:cx-ex,x1:cx+ex,y0:cy-ey,y1:cy+ey,cx,cy,bl,bw,a};
}
function endParkOk(b){
 const q=endParkBox(b);
 return q.x0>=END_PARK_X0&&q.x1<=END_PARK_X1&&q.y0>=L.boardTop+3&&q.y1<=LH-12;
}
function endClampJit(){for(const b of buses){if(b.st!=='lot')continue;const q=endParkBox(b);
 if(q.x0+(b.jx||0)<END_PARK_X0||q.x1+(b.jx||0)>END_PARK_X1)b.jx=0;
 if(q.y0+(b.jy||0)<L.boardTop+3||q.y1+(b.jy||0)>LH-12)b.jy=0}}
// ===== Wave formula, colors, generator and slack solver =====
// Set-and-forget FORMULA (J, Dec 23 11:58 PM): the recipe table,
// placement rules and solver slack verification below are fixed; the
// run seed (END.rng, seeded per run in startEndless) randomizes each
// run's actual waves. Generation is fully procedural at runtime; no
// wave layouts are stored anywhere.
// Wave color identity (J, Dec 24): a fixed 10-color palette cycles by
// wave number; cycle 2+ (wave 11+) repeats the family in a deeper
// shade. Applied ONLY to the park sky tint (variant E, J's pick) and
// the wave-clear pop float — car and rider colors are gameplay and
// are never touched.
const WAVE_COLORS=['#ff5a4e','#ff9f2e','#ffd23c','#3ddc5f','#2ec4b6','#38b6ff','#7a7aff','#c86bff','#ff6bc8','#8dff57'];
function waveColor(n){const base=WAVE_COLORS[((n-1)%10+10)%10],cyc=Math.floor((n-1)/10);
 if(cyc<=0)return base;
 const f=Math.max(.45,Math.pow(.8,cyc)),num=parseInt(base.slice(1),16);
 const r=Math.round(((num>>16)&255)*f),g=Math.round(((num>>8)&255)*f),b=Math.round((num&255)*f);
 return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
function mixHex(a,b,t){const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);
 const r=Math.round(((pa>>16)&255)+(((pb>>16)&255)-((pa>>16)&255))*t),g=Math.round(((pa>>8)&255)+(((pb>>8)&255)-((pa>>8)&255))*t),bl=Math.round((pa&255)+((pb&255)-(pa&255))*t);
 return '#'+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1)}
function waveCars(n){return n<=1?6:n<=2?8:Math.min(24,8+2*(n-1))}
function waveBonus(n){return 25*n}
function waveCoachP(n){return n<4?0:Math.min(.45,.12+.045*(n-4))}
function waveDblP(n){return n<7?0:Math.min(.28,.07+.03*(n-7))}
function waveSpecs(n,rng){
 const K=waveCars(n),cp=waveCoachP(n),dp=waveDblP(n);
 const nc=Math.min(END.palette.length,3+Math.floor(n/2));
 const specs=[];
 // SMALL EARLY WAVES (J, Dec 24): wave rider totals must stay on
 // the cars' scale — waves 1-2 are wagons only (cap 8), so wave 1
 // is 6 cars / 48 riders, not a 100+ rider crowd for 8 small cars.
 // Shuttles (16) join from wave 3, coaches wave 4, doubles wave 7.
 for(let i=0;i<K;i++){const r=rng();const len=n<=2?4:r<dp?7:r<dp+cp?6:(rng()<.5?4:5);
  specs.push({len,color:END.palette[Math.floor(rng()*nc)],cap:capOf({len,color:0})})}
 if(n>=4&&K>=6&&!specs.some(s=>s.len===6)){specs[K-1].len=6;specs[K-1].cap=24}
 if(n>=7&&K>=8&&!specs.some(s=>s.len===7)){specs[K-2].len=7;specs[K-2].cap=40}
 // PLACEMENT BUDGET: the lot's five stack columns hold a bounded
 // total vehicle length (span budget 37 a stack, start offsets and
 // gaps eat the rest). A coach/double-heavy draw past the budget
 // makes EVERY layout unplaceable and waveGen returns null (a live
 // run would end as Lot Full through no fault of the player — hit
 // on the seed-3333 stream at wave 15, Dec 24). Downgrade the
 // largest vehicles until the wave fits, always keeping one
 // double bus and one coach when the recipe drew them.
 const LEN_BUDGET=158;
 let tot=specs.reduce((a,s)=>a+s.len+1.3,0);
 while(tot>LEN_BUDGET){
  let bi=-1;
  for(let i=0;i<specs.length;i++){
   if(specs[i].len<=4)continue;
   if(specs[i].len===7&&specs.filter(s=>s.len===7).length<=1)continue;
   if(specs[i].len===6&&specs.filter(s=>s.len===6).length<=1)continue;
   if(bi<0||specs[i].len>specs[bi].len)bi=i}
  if(bi<0)break;
  specs[bi].len--;specs[bi].cap=capOf(specs[bi]);tot-=1}
 return specs}
function waveSpecOne(n){const s=waveSpecs(n,END.rng);return s[Math.floor(END.rng()*s.length)]}
// --- abstract solver: lot set (bitmask) + 4 single bays + the wave
// QUEUE as an ordered list of rider groups (one group per car, in
// drop order). QUEUE RULE (J, Dec 24): only the front 4 groups that
// still have riders can board — a bay car draws riders from the
// earliest active group of its color (riders are fungible by color,
// exactly like the live engine), and departs at cap. Boarding
// resolves deterministically to a fixpoint after every baying.
function waveRuns(queue){const runs=[];for(const c of queue){const l=runs[runs.length-1];if(l&&l.c===c)l.n++;else runs.push({c,n:1})}return runs}
// Queue groups in drop order: one group per car, EXCEPT split
// cars, whose riders form two clusters — the first half at the
// car's order position, the second half at the very back of the
// line. A split car bayed early fills only halfway and then clogs
// its bay until the whole line ahead of its second cluster has
// boarded: that is what makes a wrong early bay unrecoverable
// instead of self-healing as the window slides.
function waveGroupsOf(cars,order,splitSet){
 const groups=[],tail=[];
 for(const ci of order){
  const c=cars[ci];
  if(splitSet&&splitSet.has(ci)&&c.cap>=4){
   const first=Math.ceil(c.cap/2);
   groups.push({car:ci,c:c.color,n:first});tail.push({car:ci,c:c.color,n:c.cap-first})}
  else groups.push({car:ci,c:c.color,n:c.cap})}
 return groups.concat(tail)}
// Split candidates per layout: the payoffs and the lead segment's
// mid blockers split first (a bayed mid blocker that can only
// half-fill is the clog that kills deviations), then the other
// segments' deepest blockers too, then EVERY car split, then no
// splits. The all-split set is what makes the smallest waves
// (6 cars, 5+1 segments) reach zero slack at all: with every car
// split, any car bayed out of turn half-fills and clogs its bay
// until the whole line ahead of its second cluster has boarded —
// verified by exhaustive order/split search, Dec 24.
function waveSplitSets(segs,K){
 const payoffs=segs.map(s=>s[s.length-1]);
 let lead=segs[0];for(const s of segs)if(s.length>lead.length)lead=s;
 const leadMid=lead.slice(0,-2);
 const deepOthers=segs.filter(s=>s!==lead).map(s=>s[s.length-2]).filter(ci=>ci!==undefined);
 const all=new Set();for(let i=0;i<K;i++)all.add(i);
 return[new Set([...payoffs,...leadMid]),new Set([...payoffs,...leadMid,...deepOthers]),all,new Set()]}
function waveActiveIdx(groups,rem){const out=[];for(let g=0;g<groups.length&&out.length<4;g++)if(rem[g]>0)out.push(g);return out}
function waveOcc(cars,mask,cols,rows){const o=new Array(cols*rows).fill(-1);
 for(let i=0;i<cars.length;i++)if(mask&(1<<i))cellsOf(cars[i]).forEach(([x,y])=>{o[y*cols+x]=i});return o}
function waveExitable(ctx,cars,mask,cols,rows){
 const hit=ctx.cache.get(mask);if(hit)return hit;
 const o=waveOcc(cars,mask,cols,rows),out=[];
 for(let i=0;i<cars.length;i++)if((mask&(1<<i))&&canGo(cars[i],o,cols,rows)>=0)out.push(i);
 if(ctx.cache.size>6000)ctx.cache.clear();
 ctx.cache.set(mask,out);return out}
function waveResolve(cars,groups,st){
 for(;;){
  const act=waveActiveIdx(groups,st.rem);let moved=false;
  for(let s=0;s<4;s++){const bi=st.bays[s];if(bi<0)continue;const car=cars[bi];
   if(st.loads[bi]>=car.cap)continue;
   for(const g of act){
    if(groups[g].c!==car.color||st.rem[g]<=0)continue;
    const take=Math.min(car.cap-st.loads[bi],st.rem[g]);
    st.loads[bi]+=take;st.rem[g]-=take;
    if(st.loads[bi]>=car.cap)st.bays[s]=-1;
    moved=true;break}}
  if(!moved)return}}
function waveStateKey(st){return st.mask+'|'+st.bays.join(',')+'|'+st.bays.map(b=>b<0?0:st.loads[b]).join(',')+'|'+st.rem.join(',')}
function waveSolve(cars,groups,cap){
 const cols=lv.cols,rows=lv.rows,K=cars.length,FULL=(1<<K)-1;
 const ctx={cache:new Map()};
 let nodes=0;const CAP=cap||60000,dead=new Set();
 function dfs(st){
  if(st.mask===0&&st.bays[0]<0&&st.bays[1]<0&&st.bays[2]<0&&st.bays[3]<0)return true;
  if(++nodes>CAP)return false;
  const k=waveStateKey(st);if(dead.has(k))return false;
  const free=st.bays.indexOf(-1);let any=false;
  if(free>=0){
   for(const i of waveExitable(ctx,cars,st.mask,cols,rows)){
    const ch={mask:st.mask&~(1<<i),bays:st.bays.slice(),loads:st.loads.slice(),rem:st.rem.slice()};
    ch.bays[free]=i;ch.loads[i]=0;waveResolve(cars,groups,ch);
    if(dfs(ch)){any=true;break}}}
  if(!any)dead.add(k);
  return any}
 const firstMoves=waveExitable(ctx,cars,FULL,cols,rows),survivors=[];
 for(const i of firstMoves){
  const ch={mask:FULL&~(1<<i),bays:[-1,-1,-1,-1],loads:new Array(K).fill(0),rem:groups.map(g=>g.n)};
  ch.bays[0]=i;waveResolve(cars,groups,ch);
  if(dfs(ch))survivors.push(i);
  if(nodes>CAP)break}
 return{win:survivors.length>0,survivors,firstMoves,nodes,capped:nodes>CAP}}
function waveLine(cars,groups){
 const cols=lv.cols,rows=lv.rows,K=cars.length,FULL=(1<<K)-1;
 const ctx={cache:new Map()};
 let nodes=0;const CAP=120000,dead=new Set();
 function dfs(st,path){
  if(st.mask===0&&st.bays[0]<0&&st.bays[1]<0&&st.bays[2]<0&&st.bays[3]<0)return path;
  if(++nodes>CAP)return null;
  const k=waveStateKey(st);if(dead.has(k))return null;
  const free=st.bays.indexOf(-1);
  if(free>=0){
   for(const i of waveExitable(ctx,cars,st.mask,cols,rows)){
    const ch={mask:st.mask&~(1<<i),bays:st.bays.slice(),loads:st.loads.slice(),rem:st.rem.slice()};
    ch.bays[free]=i;ch.loads[i]=0;waveResolve(cars,groups,ch);
    const r=dfs(ch,path.concat(i));if(r)return r}}
  dead.add(k);return null}
 const root={mask:FULL,bays:[-1,-1,-1,-1],loads:new Array(K).fill(0),rem:groups.map(g=>g.n)};
 return dfs(root,[])}
function waveRandom(cars,groups,trials,rng){
 const cols=lv.cols,rows=lv.rows,K=cars.length,FULL=(1<<K)-1,ctx={cache:new Map()};
 let wins=0;
 for(let t=0;t<trials;t++){
  const st={mask:FULL,bays:[-1,-1,-1,-1],loads:new Array(K).fill(0),rem:groups.map(g=>g.n)};
  let won=false;
  for(let step=0;step<100;step++){
   if(st.mask===0&&st.bays.every(b=>b<0)){won=true;break}
   const free=st.bays.indexOf(-1);if(free<0)break;
   const ex=waveExitable(ctx,cars,st.mask,cols,rows);if(!ex.length)break;
   const i=ex[Math.floor(rng()*ex.length)];
   st.mask&=~(1<<i);st.bays[free]=i;st.loads[i]=0;waveResolve(cars,groups,st)}
  if(won)wins++}
 return wins/trials}
function wavePeelOrder(cars,rng){
 const cols=lv.cols,rows=lv.rows,ctx={cache:new Map()};
 let mask=(1<<cars.length)-1;const order=[];
 while(mask){const ex=waveExitable(ctx,cars,mask,cols,rows);if(!ex.length)return null;
  const i=ex[Math.floor(rng()*ex.length)];order.push(i);mask&=~(1<<i)}
 return order}
// Blocking structure via the solution order pi: a car's depth is 0
// if it exits with the full set parked, else 1 + the deepest car
// whose departure finally unblocks it. The critical blockers of a
// car are the pi-prefix cars whose individual return re-blocks it.
// Cars sharing one exit corridor are all critical, and a payoff car
// boxed behind an earlier segment's deep car chains through it —
// cross-segment dependence is what the queue trap order is built
// from (waveTrapOrder).
function waveBlockMap(cars,pi){
 const cols=lv.cols,rows=lv.rows,K=cars.length,FULL=(1<<K)-1;
 const depth=new Array(K).fill(0),blockers=Array.from({length:K},()=>new Set());
 const exitIn=(i,set)=>{const o=waveOcc(cars,set,cols,rows);return canGo(cars[i],o,cols,rows)>=0};
 for(let p=0;p<K;p++){
  const i=pi[p];
  if(exitIn(i,FULL))continue;
  // smallest pi-prefix whose removal makes i exitable
  let set=FULL;const pref=[];
  for(let q=0;q<p;q++){set&=~(1<<pi[q]);pref.push(pi[q]);if(exitIn(i,set))break}
  let d=1;
  for(const j of pref){
   const set2=set|(1<<j); // put j back: if i is blocked again, j was critical
   if(!exitIn(i,set2)){blockers[i].add(j);d=Math.max(d,depth[j]+1)}}
  depth[i]=d}
 return{depth,blockers}}
function waveChainDepth(cars,pi){
 const{depth}=waveBlockMap(cars,pi);
 let s=0;for(let i=0;i<depth.length;i++)s+=depth[i];return s/depth.length}
// Wave layout = chain segments (chunks of a column stack's peel
// order), placed under a corridor-protection rule: a new car may
// never make an earlier car un-exitable at its solution moment (the
// set present when it leaves: everything except its own
// predecessors). That keeps the segment order pi a valid exit order
// by construction, while later cars remain free to crowd earlier
// corridors and to be blocked by earlier cars themselves
// (cross-segment depth). A segment is a line of same-facing cars
// spaced a car-length apart in a column, so each blocks the next
// nose-to-tail (the engine's exit band reaches 3 cells ahead of the
// nose); the segment's LAST car in peel order is its payoff (X),
// the cars ahead of it are its blockers.
// QUEUE TRAP (front-4 rules): the queue leads with the segments'
// payoff groups — cars that cannot even reach a bay until their
// blockers are bayed — while the blockers' own groups sit beyond
// the front-4 window, unboardable. Freeing a payoff takes all 4
// bays at the peak (3 unfillable blockers + the payoff), so any
// other car bayed first clogs the bays and dead-ends the wave.
// waveGen tries several queue orders per layout (payoffs-first with
// blockers in segment order or reverse segment order, biggest
// segment first, and the per-segment cascade) and keeps the first
// order the solver verifies as zero-slack.
function waveGroups(K){
 if(K<=12){const groups=[];for(let s=0;s<K;){const sz=K-s===5?3:Math.min(4,K-s);groups.push(sz);s+=sz}return groups}
 const sizes=[4,4];let R=K-8;
 while(R>0){if(R===3||R>=6){sizes.push(3);R-=3}else if(R===4){sizes.push(4);R-=4}else if(R===5){sizes.push(3);R-=3}else{sizes.push(R);R=0}}
 return sizes}
function wavePlaceSegs(specs,rng){
 const cols=lv.cols,rows=lv.rows,mask=shapeMask(lv.shape.k,cols,rows);
 const occA=new Array(cols*rows).fill(-1),placed=new Array(specs.length).fill(null);
 const fits=(c)=>{if(!endParkOk(c))return false;
  return cellsOf(c).every(([px,py])=>px>=0&&py>=0&&px<cols&&py<rows&&mask[py*cols+px]&&occA[py*cols+px]===-1)};
 // Columns: vertical stacks of same-facing cars, pitch 6 (a car's
 // exit corridor reaches 1 cell past its 3-wide body, so columns 6
 // apart never interfere). Each column is one long nose-to-tail
 // chain — it peels strictly from the exit end — and segments are
 // consecutive chunks of a column's peel order. Fewer, longer
 // columns at higher waves: chains (and depth) grow with the wave.
 const totalLen=specs.reduce((a,sp)=>a+sp.len+1.3,0);
 const minCols=specs.length<=8?2:specs.length<=12?2:specs.length<=18?3:4;
 const nCols=Math.max(2,Math.min(5,Math.max(minCols,Math.ceil(totalLen/34))));
 // ladders are 4 apart (3 at five columns): a car's exit band is 6
 // cells wide, so a neighbour column's cars CAN sit in the band —
 // stacks lean on each other (cross-blocking) instead of standing
 // independent. Two independent stacks can each be solved first,
 // which is exactly the slack the queue trap must not allow.
 const colLadder={2:[10,14],3:[9,13,17],4:[9,13,17,21],5:[9,12,15,18,21]};
 const colX=colLadder[nCols];
 const order=specs.map((sp,i)=>i);
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));const t=order[i];order[i]=order[j];order[j]=t}
 // SUPER HARD EVERYWHERE (J, Dec 24): no loose cars at any wave —
 // every car is dealt into a stack chain, wave 1 included. There is
 // no on-ramp: the first wave is built to the same zero-slack bar
 // as every later wave.
 const looseN=0;
 const looseSpecs=order.slice(order.length-looseN),stackOrder=order.slice(0,order.length-looseN);
 const stacks=colX.map(x=>({x,dir:-1,cursor:0,cars:[],span:0}));
 // fill stacks toward a target car count that grows with the wave
 // (longer stacks = longer chains = deeper puzzles); the span budget
 // still caps a stack when the cars are big. Small waves fill the
 // fullest stack first (sequential fill): one long stack of 5 gives
 // the queue trap a segment that can saturate all 4 bays.
 const stackTarget=specs.length<=12?5:specs.length<=16?5:6;
 const seqFill=specs.length<=12;
 let dealN=0;
 for(const gi of stackOrder){
  const spec=specs[gi];
  const open=stacks.map((st,i)=>i).filter(i=>stacks[i].cars.length<stackTarget&&stacks[i].span+spec.len+1.3<=37);
  const byPref=(a,b)=>seqFill?stacks[b].cars.length-stacks[a].cars.length||stacks[a].span-stacks[b].span:stacks[a].span-stacks[b].span;
  const cand=(dealN<4&&stacks[0].span+spec.len+1.3<=37)?[0]:(open.length?open.sort(byPref):stacks.map((st,i)=>i).sort(byPref));
  dealN++;
  let done=false;
  for(const ci of cand){
   const st=stacks[ci];
   if(st.span+spec.len+1.3>37)continue;
   if(st.dir<0){st.dir=rng()<.5?0:2;const off=Math.floor(rng()*(specs.length>=20?3:5));st.cursor=st.dir===0?7+off:41-off}
   const ay=st.dir===0?st.cursor:st.cursor-spec.len;
   const c={x:st.x,y:ay,dir:st.dir,len:spec.len,h:0,color:spec.color,cap:spec.cap,st:'lot',jit:0,jx:0,jy:0};
   if(!fits(c))continue;
   cellsOf(c).forEach(([px,py])=>{occA[py*cols+px]=1});
   c.waveIdx=gi;placed[gi]=c;
   st.cars.push(gi);st.span+=spec.len+1.3;
   st.cursor=st.dir===0?ay+spec.len+1+(rng()<.2?1:0):ay-1-(rng()<.2?1:0);
   done=true;break}
  if(!done)return null}
 // loose cars: legal spots that neither block nor are blocked
 const bandOf=c=>{const cells=[];if(c.dir===0){for(let y=c.y-3;y<c.y;y++)for(let x=c.x-1;x<c.x+4;x++)cells.push([x,y])}
  else if(c.dir===2){for(let y=c.y+c.len;y<c.y+c.len+3;y++)for(let x=c.x-1;x<c.x+4;x++)cells.push([x,y])}
  else if(c.dir===1){for(let x=c.x+c.len;x<c.x+c.len+3;x++)for(let y=c.y-1;y<c.y+4;y++)cells.push([x,y])}
  else{for(let x=c.x-3;x<c.x;x++)for(let y=c.y-1;y<c.y+4;y++)cells.push([x,y])}return cells};
 const loosePlaced=[];
 for(const gi of looseSpecs){
  const spec=specs[gi];let done=false;
  for(let t=0;t<240&&!done;t++){
   const dir=Math.floor(rng()*4);
   const c={x:2+Math.floor(rng()*(cols-6)),y:2+Math.floor(rng()*(rows-6)),dir,len:spec.len,h:0,color:spec.color,cap:spec.cap,st:'lot',jit:0,jx:0,jy:0};
   if(!fits(c))continue;
   const myCells=new Set(cellsOf(c).map(([x,y])=>y*cols+x)),myBand=new Set(bandOf(c).map(([x,y])=>y*cols+x));
   let ok=true;
   for(const o of placed){if(!o)continue;const oc=cellsOf(o);if(oc.some(([x,y])=>myBand.has(y*cols+x))){ok=false;break}
    if(bandOf(o).some(([x,y])=>myCells.has(y*cols+x))){ok=false;break}}
   if(!ok)continue;
   cellsOf(c).forEach(([px,py])=>{occA[py*cols+px]=1});
   c.waveIdx=gi;placed[gi]=c;loosePlaced.push(gi);done=true}
  if(!done)return null}
 const segs=[];
 for(const st of stacks){
  if(!st.cars.length)continue;
  segs.push(...waveChunks(st.cars))}
 for(const gi of loosePlaced)segs.push([gi]);
 return{cars:placed,segs,pi:segs.flat()}}
// Split one stack's peel order into queue segments (a segment's
// last car is its payoff, the rest are its blockers). Prefer a
// segment of 5 first at every wave size: with the deepest blocker
// inside the front-4 window, the other 3 blockers bayed stuck +
// the payoff's bay saturate all 4 bays, so any foreign car bayed
// first makes the payoff unreachable. Never leave a remainder
// of 1.
function waveChunks(list){
 const out=[];let rest=list.slice();
 while(rest.length){const L=rest.length;
  const sz=L<=4?L:L===5?5:L===6?3:L-5===1?3:5;
  out.push(rest.slice(0,sz));rest=rest.slice(sz)}
 return out}
// Segment colors, assigned per queue order (frontCars = the first
// 4 groups of the order being scored): the front-4 cars get 4
// DISTINCT colors (hard rule — if a later car shared a front car's
// color, its riders could drain the front group and free a bay
// early, leaking the trap). Beyond that, colors are kept globally
// distinct whenever the 11-color pool covers the wave (waves 1-2
// always): with every car a unique color, no bayed car can ever
// drain another car's group. For bigger waves the fallbacks prefer,
// in order: globally fresh, non-front, segment-distinct — rider
// fungibility must not leak the trap.
function waveAssignColors(cars,segs,rng,frontCars){
 const pool=END.palette.slice(0,Math.min(END.palette.length,Math.max(8,cars.length)));
 const frontSet=new Set(frontCars||[]),frontColors=new Set(),usedAll=new Set();
 const take=banned=>{
  const opts=pool.filter(c=>!banned.has(c));
  if(!opts.length)return null;
  const c=opts[Math.floor(rng()*opts.length)];usedAll.add(c);return c};
 for(const ci of frontSet){
  const c=take(new Set([...usedAll,...frontColors]))??pool.find(c=>!frontColors.has(c))??pool[0];
  cars[ci].color=c;frontColors.add(c);usedAll.add(c)}
 const xColors=[];
 for(const seg of segs){
  const xcCar=waveSegX(seg);
  if(frontSet.has(xcCar)){xColors.push(cars[xcCar].color);continue}
  const xc=take(new Set([...usedAll,...frontColors]))??take(new Set([...xColors,...frontColors]))??take(new Set(xColors))??pool[0];
  cars[xcCar].color=xc;xColors.push(xc);usedAll.add(xc)}
 for(const seg of segs){
  const used=new Set([cars[waveSegX(seg)].color]);
  for(let i=0;i<seg.length-1;i++){
   const ci=seg[i];
   if(frontSet.has(ci)){used.add(cars[ci].color);continue}
   const c=take(new Set([...usedAll,...frontColors]))??take(new Set([...used,...frontColors]))??take(new Set(used))??pool.find(c=>c!==xColors[0])??pool[0];
   cars[ci].color=c;used.add(c);usedAll.add(c)}}}
// Queue orders (car indices in drop order = group order = arrival
// order). A segment's payoff X is its last car in peel order; its
// blockers are the cars ahead of it. Candidates tried per layout:
//  paySeg  — every payoff first (segment order), then each
//            segment's blockers in reverse peel order, segments in
//            order: the current segment's blockers cascade first
//            once its payoff departs.
//  payRev  — payoffs first, blockers in REVERSE segment order: the
//            first segment's blockers sit deepest in the line, so
//            its payoff's bay saturation is the tightest (the
//            two-segment case).
//  payBig  — payoffs first with the biggest segment leading.
//  segCat  — the per-segment cascade [X, blockers reversed] per
//            segment, concatenated (the pre-queue order; kept as
//            diversity for cross-blocked layouts).
function waveSegX(seg){return seg[seg.length-1]}
function waveSegBlockersRev(seg){const out=[];for(let i=seg.length-2;i>=0;i--)out.push(seg[i]);return out}
function waveOrderPay(segs,segOrder){
 const A=[];
 for(const si of segOrder)A.push(waveSegX(segs[si]));
 for(const si of segOrder)A.push(...waveSegBlockersRev(segs[si]));
 return A}
function waveQueueOrder(placed,segs){
 const A=[];
 for(const seg of segs){A.push(waveSegX(seg));A.push(...waveSegBlockersRev(seg))}
 return A}
function waveOrderCandidates(placed,wp){
 const segs=wp.segs,idx=segs.map((s,i)=>i),rev=idx.slice().reverse();
 const big=idx.slice().sort((a,b)=>segs[b].length-segs[a].length||a-b);
 const orders=[waveTrapOrder(placed,wp),waveOrderPay(segs,idx),waveOrderPay(segs,rev),waveOrderPay(segs,big),waveQueueOrder(placed,segs)];
 const seen=new Set(),out=[];
 for(const A of orders){const k=A.join(',');if(!seen.has(k)){seen.add(k);out.push(A)}}
 return out}
// Trap order, built from the layout's actual blocking DAG: the
// front of the queue is the lead payoff (the payoff with the most
// critical blockers), then the other payoffs by blocker count,
// then SHIELD cars — deep cars of other segments that are blocked
// by the lead segment's cars, so they cannot even reach a bay until
// the lead segment resolves. The front 4 groups therefore belong
// only to cars that are stuck behind the lead segment, while the
// lead blockers' groups sit beyond the window: freeing the lead
// payoff needs all 4 bays at once (its unfillable blockers + the
// payoff), and any foreign car bayed first makes that impossible.
// After the front: the lead blockers in reverse peel order (they
// cascade once the payoff departs), then each remaining segment's
// blockers in reverse peel order, segment by segment.
function waveTrapOrder(placed,wp){
 const segs=wp.segs,{depth,blockers}=waveBlockMap(placed,wp.pi);
 const pay=segs.map(s=>waveSegX(s));
 let lead=0;
 for(let s=1;s<segs.length;s++)if(blockers[pay[s]].size>blockers[pay[lead]].size)lead=s;
 const leadCars=new Set(segs[lead]),used=new Set(),A=[];
 const push=ci=>{if(!used.has(ci)){used.add(ci);A.push(ci)}};
 push(pay[lead]);
 const restPay=pay.filter((c,s)=>s!==lead).sort((a,b)=>blockers[b].size-blockers[a].size||depth[b]-depth[a]);
 for(const c of restPay){if(A.length>=4)break;push(c)}
 if(A.length<4){
  const shields=[];
  for(let i=0;i<placed.length;i++){
   if(used.has(i)||leadCars.has(i))continue;
   let hit=0;for(const j of blockers[i])if(leadCars.has(j))hit++;
   if(hit>0)shields.push(i)}
  shields.sort((a,b)=>depth[b]-depth[a]||blockers[b].size-blockers[a].size);
  for(const c of shields){if(A.length>=4)break;push(c)}}
 // a size-5+ lead segment NEEDS its deepest blocker inside the
 // window: it is the one blocker that fills to open the payoff's
 // bay (the other 3 sit stuck). Deviation-safe because a foreign
 // stuck car + the 3 stuck blockers fill all 4 bays before it can
 // ever be bayed.
 if(A.length<4&&segs[lead].length>=5)push(segs[lead][segs[lead].length-2]);
 if(A.length<4){
  const rest=placed.map((c,i)=>i).filter(i=>!used.has(i)&&!leadCars.has(i)).sort((a,b)=>depth[b]-depth[a]||blockers[b].size-blockers[a].size);
  for(const c of rest){if(A.length>=4)break;push(c)}}
 for(const ci of waveSegBlockersRev(segs[lead]))push(ci);
 for(let s=0;s<segs.length;s++){
  if(s===lead)continue;
  push(pay[s]);
  for(const ci of waveSegBlockersRev(segs[s]))push(ci)}
 for(const ci of wp.pi)push(ci);
 return A}
function waveMinDepth(n){return n<=1?0:n===2?0.9:n===3?1.0:n<=5?1.5:n<=7?1.6:n<=9?1.7:1.75}
// Generate one wave: candidate layouts x queue orders are scored
// with the solver under QUEUE rules. EVERY wave is ZERO SLACK
// (super hard everywhere, J Dec 24): a perfect line must exist,
// exactly one first move may survive (and at least two first moves
// must exist, so a wrong tap is always available to make), and
// random play must clear under 5%. A candidate that misses the bar
// is re-placed, never shipped loose; if every try misses, the
// tightest winnable candidate is used and flagged relaxed so tests
// can see it.
function waveGen(n){
 const t0=Date.now(),rng=END.rng,tries=n>=12?90:n>=8?60:n>=4?60:80;
 let fallback=null,fallbackRc=Infinity;
 // colors are assigned per order on a snapshot of the layout: the
 // front-4 distinctness rule depends on which order is being scored.
 // Each order is then scored under each split candidate; the
 // fewest-survivors scoring wins the order.
 const consider=(placed,wp,A)=>{
  const cars=placed.map(c=>({...c}));
  waveAssignColors(cars,wp.segs,rng,A.slice(0,4));
  let best=null;
  for(const ss of waveSplitSets(wp.segs,cars.length)){
   const groups=waveGroupsOf(cars,A,ss);
   const sol=waveSolve(cars,groups);
   if(sol.capped||!sol.win)continue;
   const queue=[];for(const g of groups)for(let k=0;k<g.n;k++)queue.push(g.c);
   const rec={n,cars,queue,groups,order:A.slice(),pi:wp.pi,depth:waveChainDepth(cars,wp.pi),survivors:sol.survivors.slice(),firstMoves:sol.firstMoves.slice(),nodes:sol.nodes,relaxed:false};
   if(!best||rec.survivors.length<best.survivors.length)best=rec;
   if(rec.survivors.length===1)break}
  return best};
 // score one order of one layout; returns the record when it
 // passes the full bar (caller returns it), else null. Fallback
 // tracking is a side effect. Random play is verified in two
 // stages on small waves (cheap prefilter, then a 2000-trial
 // confirmation): the generator scores many candidates, so a
 // single short measurement can be selection luck that an outside
 // re-measure exposes. lastSurv1 records whether the current
 // layout produced any one-survivor candidate at all.
 let lastSurv1=false;
 const score=(placed,wp,A)=>{
  const rec=consider(placed,wp,A);
  if(!rec)return null;
  const small=rec.cars.length<=12;
  if(rec.survivors.length===1&&rec.firstMoves.length>=2){
   lastSurv1=true;
   let rc=waveRandom(rec.cars,rec.groups,small?300:200,rng);
   if(small&&rc<=.045)rc=waveRandom(rec.cars,rec.groups,2000,rng);
   rec.random=rc;
   if(!fallback||rec.survivors.length<fallback.survivors.length||rc<fallbackRc){fallback=rec;fallbackRc=rc}
   if(rc>(small?.035:.04))return null;
   if(rec.depth<waveMinDepth(n))return null;
   return rec}
  if(!fallback||rec.survivors.length<fallback.survivors.length){fallback=rec;fallbackRc=Infinity}
  return null};
 let mutBudget=140;
 for(let t=0;t<tries;t++){
  const specs=waveSpecs(n,rng),wp=wavePlaceSegs(specs,rng);
  if(!wp)continue;
  const placed=wp.cars;
  const orders=waveOrderCandidates(placed,wp);
  let hit=null;lastSurv1=false;
  for(const A of orders){hit=score(placed,wp,A);if(hit)break}
  if(!hit&&(lastSurv1||placed.length>12)&&mutBudget>0){
   // the layout can be made one-survivor but the stock orders
   // leave random play too many lines (or, on big waves, no
   // one-survivor order was found yet): mutate the trap order
   // and rescore — queue order, not geometry, is what is missing
   const base=orders[0],cap=Math.min(40,mutBudget);
   for(let s=0;s<cap&&!hit;s++){
    mutBudget--;
    const A=base.slice(),sw=2+Math.floor(rng()*4);
    for(let k=0;k<sw;k++){const i=Math.floor(rng()*A.length),j=Math.floor(rng()*A.length);const tmp=A[i];A[i]=A[j];A[j]=tmp}
    hit=score(placed,wp,A)}}
  if(hit){END.genMs=Date.now()-t0;END.relaxed=false;return hit}}
 if(fallback){fallback.relaxed=true;END.genMs=Date.now()-t0;END.relaxed=true;return fallback}
 // last resort: the tightest winnable column layout found in 40
 // more tries, slack unchecked — a wave must always exist (the
 // run can never stall on generation)
 let lastBest=null;
 for(let t=0;t<40;t++){
  const specs=waveSpecs(n,rng),wp=wavePlaceSegs(specs,rng);
  if(!wp)continue;
  const placed=wp.cars;
  for(const A of waveOrderCandidates(placed,wp)){
   const rec=consider(placed,wp,A);
   if(!rec)continue;
   if(!lastBest||rec.survivors.length<lastBest.survivors.length)lastBest=rec}}
 if(lastBest){lastBest.relaxed=true;lastBest.lastResort=true;lastBest.tries=-1;
  END.genMs=Date.now()-t0;END.relaxed=true;return lastBest}
 return null}
function startEndless(seedOpt){ensureAudio();sfx('ui');
 const keepScene=scene;
 const keepEndlessLevel=save.level>=120;
 // the seed is injectable for tests; a live run draws a fresh random
 // seed unless one is passed (or a test hook pins one)
 END.seed=seedOpt!==undefined&&seedOpt!==null?seedOpt:(globalThis.__endSeed!==undefined?globalThis.__endSeed:(Date.now()^Math.floor(Math.random()*1e9))>>>0);
 END.rng=mulberry32(hashStr('endless:'+END.seed));
 // Board scaffold: Level 120's lot geometry ONLY (lanes, feeder,
 // shape). Its cars and queue are discarded — waves generate their own.
 const base=genLevel(120);
 endApplyFit(base.cols,base.rows);
 const clean={...base,n:120,buses:[],gars:[],bars:[],split:false,arches:[],hard:false,super:false,tilt:false,beach:false,letter:null,
  feats:{gar:0,belt:0,hid:0,turn:0,bar:0,limo:0,split:false,tilt:false,lock:0,grp:0,lug:0,paint:0,tan:0,lt:0,heavy:0,ferry:0,gates:0},
  queue:[]};
 END.palette=shuffle(END.rng,[0,1,2,3,4,5,6,7,8,9,10]);
 END.on=true;END.score=0;END.gone=0;END.lv=1;END.next=[];END.grace=0;END.over=false;END.seen=new Set();END.drops=[];
 END.phase='idle';END.waveN=0;END.waveDef=null;END.nextDef=null;END.waveArr=[];END.waveTarget=0;END.arriveT=0;END.playT=0;END.trickleT=0;END.popT=0;END.waveGrace=0;
 END.jam=0;END.refill=0;END.dropCapped=0;END.lastDrop=null;END.runT=0;END.walkMul=1;END.genMs=0;END.relaxed=false;END.qGroups=null;
 END.colFrom=END.colCur=END.colDraw=waveColor(1);END.colT=1;END.hudKey=null;END.hudPct=null;
 started=true;$('title').hidden=true;closeModal();startLevel(120,{endless:1,board:clean});endClampJit();
 if(keepScene){scene=keepScene;bg=null;wxInit()}
 anaRun=null;objRun=null;reqRun=null;mastRun=null; // no campaign leakage from the borrowed board
 // entering from a 120+ frontier can re-derive save.level from lv.n
 if(keepEndlessLevel&&save.level<120)save.level=120;
 $('bar').style.display='none';$('hard').hidden=true;
 startWave(1);
 toast('∞ Endless',1400);endHud()}
function endHud(){if(!END.on)return;
 const hud=$('hud');if(hud&&hud.classList)hud.classList.add('endless');
 const lvlTxt='∞ Lv '+END.waveN;
 if($('lvl').textContent!==lvlTxt){$('lvl').textContent=lvlTxt;$('lvl').setAttribute('aria-label','Endless wave '+END.waveN)}
 // wave color identity lives in the park sky tint (render) and the
 // wave-clear pop float; the pill itself stays plain — on a wave
 // clear it only pulses while the +bonus points float (quick pop)
 $('lvl').style.transform=(END.phase==='pop'&&END.popT>2.3)?'scale(1.13)':'';
 const m=$('mast'),mastTxt='⭐ '+END.score.toLocaleString();
 if(m.hidden||m.textContent!==mastTxt){m.hidden=false;m.textContent=mastTxt;m.setAttribute('aria-label','Endless score '+END.score)}
 const w=$('wave'),n=END.next[0],a=END.next[1];
 if(n&&a){const sym=typeof symOn==='function'&&symOn(),GLYPH=['●','■','▲','◆','★','✚','♥','⬢','☾','◎'];
  const chip=(c,px,op)=>'<span style="display:inline-block;width:'+px+'px;height:'+px+'px;border-radius:3px;background:'+COL[c].c+';vertical-align:-1px'+(op?';opacity:.65':'')+(sym?';color:#fff;font-size:8px;line-height:'+px+'px;text-align:center':'')+'">'+(sym?(GLYPH[c]||''):'')+'</span>';
  const holds=END.waveArr.filter(x=>x.state==='hold').length;
  const wv=holds>0?holds:(END.phase==='pop'&&END.nextDef?END.nextDef.cars.length:0);
  const key=[n.color,n.cap,a.color,a.cap,wv,sym?1:0].join(':');
  if(END.hudKey!==key){END.hudKey=key;w.hidden=false;
   w.innerHTML=chip(n.color,12,0)+' '+n.cap+' → '+chip(a.color,10,1)+' '+a.cap+(wv?' ×'+wv:'');
   w.setAttribute('aria-label','Next car '+n.cap+' riders, then '+a.cap+(wv?', '+wv+' cars coming':''))}
  const total=END.waveDef?END.waveDef.cars.length:0;
  const pct=END.phase==='arrive'&&total?Math.round((total-holds)/total*100):END.phase==='pop'?Math.round((1-END.popT/3)*100):END.phase==='play'&&total?Math.round(clamp((END.gone-(END.waveBase||0))/total,0,1)*100):0;
  if(END.hudPct!==pct){END.hudPct=pct;w.style.background='linear-gradient(90deg,rgba(255,255,255,.28) '+pct+'%,rgba(27,35,64,.92) '+pct+'%)'}}
 const o=$('obj');if(o)o.hidden=true;const rq=$('req');if(rq)rq.hidden=true;const rb=$('reliefBtn');if(rb)rb.hidden=true}
function endPlace(spec){
 const cols=lv.cols,rows=lv.rows,mask=shapeMask(lv.shape.k,cols,rows);
 const live=buses.filter(b=>b.st==='lot');
 const lateCells=new Set(); // wave cars waiting on their bus: spot held for placement, never written to occ
 for(const b of live)if(b.endLate)cellsOf(b).forEach(([x,y])=>lateCells.add(y*cols+x));
 const openBefore=new Set(live.filter(b=>!b.endLate&&canGo(b,occ,cols,rows)>=0).map(b=>b.id));
 const cands=[];
 for(let h=0;h<2;h++)for(const dir of(h?[1,3]:[0,2])){
  const[w,hh]=dims({len:spec.len,h});
  for(let y=0;y+hh<=rows;y++)for(let x=0;x+w<=cols;x++){
   const c={x,y,len:spec.len,h,dir,color:spec.color,cap:spec.cap,st:'lot',jit:0,jx:0,jy:0};
   if(!endParkOk(c))continue;
   if(!cellsOf(c).every(([cx,cy])=>mask[cy*cols+cx]&&occ[cy*cols+cx]===-1&&!lateCells.has(cy*cols+cx)))continue;
   const occ2=occ.slice();cellsOf(c).forEach(([cx,cy])=>occ2[cy*cols+cx]=9999);
   let blocks=false;for(const b of live)if(openBefore.has(b.id)&&canGo(b,occ2,cols,rows)<0){blocks=true;break}
   if(blocks)continue;
   // drain check: every lot car + candidate can still exit in some order
   const clones=live.map((b,i)=>({...b,id:i}));const cand={...c,id:clones.length};clones.push(cand);
   const occ3=new Array(cols*rows).fill(-1);clones.forEach(b=>cellsOf(b).forEach(([cx,cy])=>occ3[cy*cols+cx]=b.id));
   const saved=TB;TB=clones;const on=new Set(clones.map(b=>b.id));let prog=true;
   while(prog){prog=false;for(const id of[...on]){const b=clones[id];if(canGo(b,occ3,cols,rows)>=0){on.delete(id);cellsOf(b).forEach(([cx,cy])=>occ3[cy*cols+cx]=-1);prog=true}}}
   TB=saved;if(on.size)continue;
   const depth=canGo(c,occ2,cols,rows)>=0?0:1;
   cands.push({c,depth})}}
 if(!cands.length)return null;
 const maxDepth=END.waveN>=3?1:0; // deep park: tier 2+ may use blocked-in spots
 const pool=cands.filter(x=>x.depth<=maxDepth);
 const tries=pool.length?pool:cands; // depth cap: shallow spots win when they exist
 for(const x of tries){
  const c=x.c,[w,hh]=dims(c);let empty=0,total=0;
  for(let k=1;k<=7;k++)for(let i=0;i<(c.h?hh:w);i++){
   const cx=c.dir===1?c.x-k:c.dir===3?c.x+w-1+k:c.x+i;
   const cy=c.dir===0?c.y+hh-1+k:c.dir===2?c.y-k:c.y+i;
   if(cx<0||cy<0||cx>=cols||cy>=rows)continue;
   total++;if(occ[cy*cols+cx]===-1)empty++;
  }
  const[cxp]=busCenter(c);
  x.score=x.depth*25-(total?empty/total:0)*42+Math.min(Math.abs(cxp-END_SIDE_L),Math.abs(cxp-END_SIDE_R))*.12+END.rng()*64;
  // Deep park (tier 2+): prefer the back rows, far from the bays at the
  // top of the board, and spots that are blocked in, so every exit path
  // is longer and passes more parked cars. Endless placement only.
  if(END.waveN>=4){const ny=clamp((busCenter(c)[1]-L.boardTop)/Math.max(1,LH-L.boardTop),0,1);x.score-=x.depth*40+ny*Math.min(54,18+3*END.waveN)}
 }
 tries.sort((a,b)=>a.score-b.score);
 if(motionStill()){const x=tries.find(x=>x.depth<=maxDepth)||tries[0];if(x){x.c.route=null;return x.c}return null}
 const obs=endObstacles(null,false);
 for(const x of tries.slice(0,40)){
  const route=endArrivalRoute(x.c,undefined,undefined,{obs,astar:false});
  if(route){x.c.route=route;return x.c}
 }
 for(const x of tries.slice(0,10)){
  const route=endArrivalRoute(x.c,undefined,undefined,{obs,astar:true});
  if(route){x.c.route=route;return x.c}
 }
 return null}
// ===== Bus drop-off (J, Dec 23): campaign waves + Endless arrivals =====
// Presentation only: generation, wave timing (wt), rider counts/colors/
// groups, feeder assignment and queue order are exactly as before; no
// level RNG is consumed and nothing is saved. A long coach drives in
// from the right along the south lane below the bays (its body never
// crosses a bay, a parking spot, a parked car, the queue or the crowd),
// stops at the painted BUS LANE marking, riders step off and walk to the very back of
// their queue line, the coach exits left along the same lane, and only
// then does the arrival car drive in and park on a route that avoids
// every parked car / garage / barrier (campArrivalRoute). If a wave
// spot is truly enclosed by parked cars so no avoiding route exists,
// the car pops into its spot in place (never driving over anything)
// and DROP_STATS.fallback counts it; riders/queue logic is identical.
let DROPS=[];const DROP_STATS={routed:0,fallback:0,buses:0};
const DROP_X=343;
const LANE_X=175.5; // campaign bus stop: fixed BUS LANE anchor under the open bays, same spot on every level
function dropRiderObjs(b,riders){
 // endless riders are minted here; campaign riders arrive pre-made with
 // their feeder (fi), group (g) and luggage tags intact
 if(riders)return riders;
 const fi=feeders.findIndex(f=>f.side>0);
 if(!END.on){const out=[];for(let k=0;k<b.cap;k++)out.push({c:b.color,fi,j:END.rng(),mv:0});return out}
 // Endless wave mode: a drop carries exactly the car's own riders
 // — one color group, no extra minting. (The wave coach pre-makes
 // the whole wave's riders and passes them in, returned untouched
 // above; an anti-stall trickle car mints just its own group here,
 // tagged with the group endArriveGo appended at the queue's back.)
 const out=[];for(let k=0;k<b.cap;k++){const o={c:b.color,fi,j:END.rng(),mv:0};if(b.wgGroup!==undefined)o.wg=b.wgGroup;out.push(o)}return out}
function spawnDropRiders(d){
 const rid=d.riders||[];
 for(const F of feeders)for(const o of F.q)if(o.seq>seqMax)seqMax=o.seq;
 for(const o of ring)if(o&&o.seq>seqMax)seqMax=o.seq;
 rid.forEach((q,k)=>{
  const F=feeders[q.fi]||feeders[feeders.length-1]||feeders[0];
  const px=(d.stopX===undefined?DROP_X:d.stopX)-18+(k%5)*9; // spread along the coach door side
  q.seq=++seqMax;q.wk=0;q.wdel=k*.13;q.wstage=0;
  q.wx=384;q.wy=L.laneY-26;q.sx=px;q.sy=L.laneY-9;
  q.wpx=px;q.wpy=L.laneY-9;q.x=px;q.y=L.laneY-9;
  F.q.push(q)}); // very back of the line, original order preserved
 d.riders=[]}
function endDropRiders(b,px){spawnDropRiders({b,riders:dropRiderObjs(b,null)})}
function dropQueue(b,riders,preRouted){
 b.dropWait=1;b.drv=1;
 const d={b,riders:dropRiderObjs(b,riders),preRouted:!!preRouted,t:0,phase:-1,x:452,stopX:END.on?DROP_X:LANE_X,
  color:b.color,cap:b.cap,wait:0,
  veh:{len:7,color:b.color,cap:b.cap,dropBus:1,st:'drive',v:0,hub:0,brk:0}};
 DROPS.push(d);END.drops=DROPS;DROP_STATS.buses++;
 return d}
function endArrive(){return endArriveGo(waveSpecOne(END.waveN))}
function endArriveGo(specW){
 const spec=specW||END.next[0];const spot=endPlace(spec);
 if(!spot)return false;
 const b={...spot,id:buses.length,st:'lot',load:0,res:0,bump:null,sz:null,drv:1,drvT:0,jit:0,jx:0,jy:0,brk:0,hub:0,v:0};
 const[cx,cy]=busCenter(b);b.sz=boardSize(b);
 // anti-stall trickle: the car joins with its riders as a NEW group
 // at the very back of the wave queue
 if(END.qGroups){b.wgGroup=END.qGroups.length;END.qGroups.push({c:spec.color,left:spec.cap})}
 b.drvRt=spot.route||null;delete b.route; // reduced motion: no route, parks at once
 b.drvDur=b.drvRt?clamp(b.drvRt.tot/165,1.5,4.4):0;
 if(!b.drvRt)b.drv=0; // reduced motion: parked at once, no slide
 b.hd=-Math.PI/2;const p0=b.drvRt?arrivalPose(b):{x:cx,y:cy};b.px=p0.x;b.py=p0.y;
 buses.push(b);
 if(specW&&b.drvRt&&!motionStill()){
  // Wave car: its spot is held in endPlace's late set but NOT written to
  // occ until the bus releases it, so it can never invisibly block a tap
  // (plan gotcha 3). It drives in the moment the bus lets it go.
  b.endLate=1;dropQueue(b,null,true);
 }else{
  cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id);refreshLot();
  if(motionStill()||!b.drvRt){endDropRiders(b,343)}
  else dropQueue(b,null,true); // spot reserved; car waits off-board (dropWait)
 }
 END.grace=0;
 return true}

function dropLaneClear(d){
 // one coach at a time, and never head-on with a departing car in the
 // south lane or a tapped car crossing it into a bay
 for(const o of DROPS)if(o!==d&&o.phase>=0&&o.phase<3)return false;
 for(const o of DROPS)if(o!==d&&o.carPark&&o.b.drv>0&&o.b.py!==undefined&&o.b.py<L.boardTop+16)return false;
 for(const o of buses){
  if(o.st==='leave'&&o.px>-90&&o.py>L.laneY-34)return false;
  if(o.st==='drive'&&!o.lift&&o.py!==undefined&&o.py<L.boardTop+6&&o.px>270)return false}
 return true}
function endLateReady(b){
 // a wave car's held spot: free by construction (nothing else writes it);
 // just wait until no moving car is passing through it
 const q=endParkBox(b);
 for(const o of buses){if(o===b||o.st==='lot'||o.st==='park'||o.st==='gone'||o.px===undefined)continue;
  const[bl,bw]=vehDrawSize(o,...boardSize(o));
  if(Math.abs(o.px-q.cx)<(q.x1-q.x0)/2+bl/2&&Math.abs(o.py-q.cy)<(q.y1-q.y0)/2+bw/2)return false}
 return true}
function dropReleaseCar(d){
 const b=d.b;b.dropWait=0;d.carPark=1;
 if(b.endLate){b.endLate=0;
  if(buses.includes(b)){cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id);refreshLot()}}
 if(d.preRouted){b.drv=1;if(b.drvRt)DROP_STATS.routed++;return}
 const rt=motionStill()?null:campArrivalRoute(b);
 if(rt){b.drvRt=rt;b.drvDur=clamp(rt.tot/205,1.15,3.4);b.drv=1;b.hd=Math.PI;
  const p0=arrivalPose(b);b.px=p0.x;b.py=p0.y;DROP_STATS.routed++}
 else{ // enclosed spot: pop in place, drive over nothing, logic intact
  b.drvRt=null;b.drv=0;b.pop=0;b.hd=hAng(b);DROP_STATS.fallback++;
  const[cx,cy]=busCenter(b);b.px=cx;b.py=cy;
  fx.push({k:'ring',x:cx,y:cy,t:0,life:.45,c:'#7db4ff'})}
 refreshLot()}
function dropTick(dt){
 if(!DROPS.length)return;
 for(const d of DROPS){
  if(d.phase===-1){d.wait+=dt;
   if(dropLaneClear(d)){d.phase=0;d.t=0;d.veh.v=340}else continue}
  if(d.phase===0){const travel=(d.x-d.stopX)/340;
   d.veh.hub+=dt*340;
   if(dt>=travel){d.x=d.stopX;d.phase=1;d.t=dt-travel;d.veh.v=0;d.veh.brk=.7;
    sfx('tap');spawnDropRiders(d)}
   else{d.x-=dt*340;continue}}
  if(d.phase===1){d.veh.brk=Math.max(0,d.veh.brk-dt*3);
   if(d.t>.3+d.cap*.015){if(d.b.endLate&&!endLateReady(d.b)){d.t+=dt;continue} // coach holds a beat until the held spot is clear to enter
    d.t-=.3+d.cap*.015;d.phase=2;d.veh.brk=0;dropReleaseCar(d)}
   else{d.t+=dt;continue}}
  if(d.phase===2){d.t+=dt;const k=Math.min(1,d.t/.6);
   d.x=d.stopX+(-70-d.stopX)*k*k;d.veh.v=340*k;d.veh.hub+=dt*d.veh.v;
   if(k>=1)d.phase=3}}
 DROPS=DROPS.filter(d=>d.phase<3);END.drops=DROPS}
function endDropTick(dt){dropTick(dt)}
function busLanePaint(cx,cy,w,h,bright){
 ctx.save();
 const a=bright?1:.55,x=cx-w/2,y=cy-h/2;
 ctx.lineWidth=2;
 // worn white border: short perimeter segments with deterministic per-segment alpha
 const seg=9,gap=1.5,step=seg+gap,edges=[[x,y,x+w,y],[x+w,y,x+w,y+h],[x+w,y+h,x,y+h],[x,y+h,x,y]];
 let d0=0;
 for(const[x0,y0,x1,y1]of edges){
  const len=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/len,uy=(y1-y0)/len;
  for(let d=0;d<len;d+=step){
   const e=Math.min(seg,len-d);if(e<=0)continue;
   const v=Math.sin((d0+d)*127.1)*43758.5453,frac=v-Math.floor(v);
   ctx.strokeStyle=`rgba(246,247,242,${a*(.45+.55*Math.abs(frac))})`;
   ctx.beginPath();ctx.moveTo(x0+ux*d,y0+uy*d);ctx.lineTo(x0+ux*(d+e),y0+uy*(d+e));ctx.stroke()}
  d0+=len}
 // yellow curb line along the bottom inside edge
 ctx.strokeStyle=`rgba(255,196,44,${a})`;ctx.lineWidth=2.5;
 ctx.beginPath();ctx.moveTo(x+4,y+h-3.5);ctx.lineTo(x+w-4,y+h-3.5);ctx.stroke();
 ctx.fillStyle=`rgba(246,247,242,${a*.92})`;ctx.font='700 11px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('BUS LANE',cx,cy-1);
 ctx.restore()}
function dropPaint(){
 if(!END.on&&!lv)return;
 const bright=DROPS.some(d=>d.phase>=0);
 if(END.on)busLanePaint(DROP_X,L.laneY+5,76,24,bright);
 else busLanePaint(LANE_X,L.laneY+.5,88,23,bright)}
function dropDraw(){
 if(!DROPS.length)return;
 ctx.save();
 for(const d of DROPS)if(d.phase>=0)drawVehicle(d.veh,d.x,L.laneY+3,Math.PI,54,21,{});
 ctx.restore()}
function endDrawDrops(){dropDraw()}
// ---- avoiding route for a campaign arrival car ----
// Obstacles: every parked lot car (incl. other reserved wave spots),
// garage boxes and closed barriers. Bay cars / queue / crowd are kept
// out by the pose bound: the body top never rises above the south lane.
function dropObstacles(self){
 const obs=[];
 for(const o of buses){
  if(o===self)continue;
  if(o.st==='lot'||o.st==='belt'){
   const[cx,cy]=busCenter(o),[bl,bw]=vehDrawSize(o,...boardSize(o));
   obs.push({x:cx+(o.jx||0),y:cy+(o.jy||0)-2,a:hAng(o)+(o.jit||0),hl:bl/2,hw:bw/2})}
  else if(o.st==='park'){
   const[cx,cy]=parkCenter(o),[bl,bw]=vehDrawSize(o,...(o.sz||parkSize(o)));
   obs.push({x:cx+(o.slide||0),y:cy-3,a:PARK_A,hl:bl/2,hw:bw/2})}}
 for(const g of gars){const u=L.u;
  obs.push({x:gpx(g.x+g.w/2),y:gpy(g.y+g.h/2)-2,a:0,hl:g.w*u/2,hw:g.h*u/2})}
 for(const br of bars){if(br.open)continue;
  const xs=br.cells.map(c=>c[0]),ys=br.cells.map(c=>c[1]);
  const[x0,y0,x1,y1]=cellBox(Math.min(...xs),Math.min(...ys),Math.max(...xs)+1,Math.max(...ys)+1);
  obs.push({x:(x0+x1)/2,y:(y0+y1)/2-2,a:0,hl:(x1-x0)/2,hw:(y1-y0)/2})}
 for(const o of obs)o.r=Math.hypot(o.hl,o.hw);
 return obs}
function dropPoseHit(x,y,a,bl,bw,obs,pad){
 const ey=Math.abs(Math.sin(a))*bl/2+Math.abs(Math.cos(a))*bw/2;
 if(y-ey<L.laneY-12)return true; // never over bays / badges / queue / crowd
 if(y>LH+86)return true;
 const A={c:[x,y],a,hl:bl/2+(pad||0),hw:bw/2+(pad||0)},rr=Math.hypot(A.hl,A.hw);
 for(const o of obs){const dx=x-o.x,dy=y-o.y;
  if(dx*dx+dy*dy>(rr+o.r)*(rr+o.r))continue;
  if(obbHit(A,{c:[o.x,o.y],a:o.a,hl:o.hl,hw:o.hw}))return true}
 return false}
function dropPathClear(pts,bl,bw,obs,pad,revIdx,revA){
 for(let i=0;i<pts.length-1;i++){
  const[x0,y0]=pts[i],[x1,y1]=pts[i+1],d=Math.hypot(x1-x0,y1-y0);
  if(d<.01)continue;
  const a=i===revIdx?revA:Math.atan2(y1-y0,x1-x0),n=Math.max(1,Math.ceil(d/3));
  for(let k=0;k<=n;k++){const t=k/n;
   if(dropPoseHit(x0+(x1-x0)*t,y0+(y1-y0)*t,a,bl,bw,obs,pad))return false}}
 return true}
function campArrivalRoute(b){
 if(motionStill())return null;
 const[cx0,cy0]=busCenter(b),cx=cx0+(b.jx||0),cy=cy0+(b.jy||0)-2;
 const endA=hAng(b)+(b.jit||0),[bl,bw]=vehDrawSize(b,...boardSize(b));
 const obs=dropObstacles(b);
 if(dropPoseHit(cx,cy,endA,bl,bw,obs,-.5))return null; // spot itself enclosed/overlapped
 const fx=Math.cos(endA),fy=Math.sin(endA);
 const starts=[[438,L.laneY+3,Math.PI],[28,LH+46,-Math.PI/2],[372,LH+46,-Math.PI/2],[200,LH+46,-Math.PI/2]];
 const finish=(pts,revIdx)=>{
  if(!pts||pts.length<2)return null;
  if(!dropPathClear(pts,bl,bw,obs,.5,revIdx,endA))return null;
  const rt=makeRoute(pts);
  if(revIdx!==undefined&&revIdx>=0)rt.revFrom=rt.len[revIdx];
  return rt};
 // cheap first: direct Dubins from each entry, and straight-in /
 // reverse-in staging along the car's own axis
 for(const[sx,sy,sa]of starts){
  if(dropPoseHit(sx,sy,sa,bl,bw,obs,.5))continue;
  for(const R of[28,40])for(const c of dubinsAll(sx,sy,sa,cx,cy,endA,R).slice(0,3)){
   const rt=finish(c.pts);if(rt)return rt}
  for(const dist of[52,78,108])for(const sgn of[-1,1]){
   const gx=cx+sgn*fx*dist,gy=cy+sgn*fy*dist;
   if(gx<14||gx>386||gy<L.laneY-2||gy>LH+40)continue;
   if(dropPoseHit(gx,gy,endA,bl,bw,obs,.5))continue;
   for(const R of[28,40])for(const c of dubinsAll(sx,sy,sa,gx,gy,endA,R).slice(0,2)){
    const pts=[...c.pts,[cx,cy]];
    const rt=finish(pts,sgn>0?pts.length-2:-1);if(rt)return rt}}}
 // A* over (x,y,heading) with car-like arcs, multi-start from the south
 // lane and the bottom/side grass; weaves through genuinely empty lanes
 const open=[],seen=new Map();
 const key=n=>Math.round(n.x/6)+','+Math.round(n.y/6)+','+(((Math.round(n.a/(Math.PI/8))%16)+16)%16);
 const push=n=>{open.push(n);let i=open.length-1;
  while(i>0){const p=(i-1)>>1;if(open[p].f<=open[i].f)break;
   [open[p],open[i]]=[open[i],open[p]];i=p}};
 const pop=()=>{const top=open[0],last=open.pop();
  if(open.length){open[0]=last;let i=0;
   for(;;){let m=i;const l=2*i+1,r=l+1;
    if(l<open.length&&open[l].f<open[m].f)m=l;
    if(r<open.length&&open[r].f<open[m].f)m=r;
    if(m===i)break;[open[m],open[i]]=[open[i],open[m]];i=m}}
  return top};
 for(const[x,y,a]of starts){
  if(dropPoseHit(x,y,a,bl,bw,obs,.5))continue;
  const n={x,y,a,g:0,parent:null};
  n.f=Math.hypot(cx-x,cy-y);push(n);seen.set(key(n),0)}
 let exp=0;
 const goalTry=n=>{
  const pts=[];for(let q=n;q;q=q.parent)pts.push([q.x,q.y]);pts.reverse();
  for(const R of[26,38])for(const c of dubinsAll(n.x,n.y,n.a,cx,cy,endA,R).slice(0,3)){
   const rt=finish([...pts,...c.pts.slice(1)]);if(rt)return rt}
  for(const dist of[46,72])for(const sgn of[-1,1]){
   const gx=cx+sgn*fx*dist,gy=cy+sgn*fy*dist;
   if(gx<14||gx>386||gy<L.laneY-2||gy>LH+40)continue;
   if(dropPoseHit(gx,gy,endA,bl,bw,obs,.5))continue;
   for(const R of[26,38])for(const c of dubinsAll(n.x,n.y,n.a,gx,gy,endA,R).slice(0,2)){
    const full=[...pts,...c.pts.slice(1),[cx,cy]];
    const rt=finish(full,sgn>0?full.length-2:-1);if(rt)return rt}}
  return null};
 while(open.length&&exp<3600){
  const n=pop();exp++;
  const dg=Math.hypot(cx-n.x,cy-n.y),da=Math.abs(wrapA(endA-n.a));
  if(dg<88&&(da<1.25||dg<55)&&(exp%3===0||dg<40)){const rt=goalTry(n);if(rt)return rt}
  for(const k of[-1/26,-1/44,0,1/44,1/26]){
   const step=10,a2=n.a+k*step;
   const mx=n.x+Math.cos(n.a+k*step/2)*step/2,my=n.y+Math.sin(n.a+k*step/2)*step/2;
   const x2=n.x+Math.cos(n.a+k*step/2)*step,y2=n.y+Math.sin(n.a+k*step/2)*step;
   if(x2<10||x2>445||y2<L.laneY-2||y2>LH+52)continue;
   if(y2>L.boardTop&&x2>402)continue;
   if(dropPoseHit(mx,my,n.a+k*step/4,bl,bw,obs,.5))continue;
   if(dropPoseHit(x2,y2,a2,bl,bw,obs,.5))continue;
   const node={x:x2,y:y2,a:wrapA(a2),g:n.g+step+Math.abs(k)*step*20,parent:n};
   node.f=node.g+Math.hypot(cx-x2,cy-y2)+Math.abs(wrapA(endA-node.a))*12;
   const kk=key(node);
   if(seen.has(kk)&&seen.get(kk)<=node.g)continue;
   seen.set(kk,node.g);push(node)}}
 return null}
// ===== Wave QUEUE gate (live engine) =====
// END.qGroups mirrors the generated queue: one entry per car in
// drop order, left = riders of that group not yet boarded. A group
// is ACTIVE while it sits among the first 4 groups with riders
// left. Riders of inactive groups never step from the feeder line
// onto the loop (the gate sits in updateCrowd's entry pick), so
// they can never board early; a group, once active, stays active
// until it is exhausted (the window only slides forward).
function endGroupActive(gi){
 const Q=END.qGroups;
 if(!Q||gi===undefined||gi<0||gi>=Q.length)return true;
 if(Q[gi].left<=0)return true;
 let before=0;
 for(let g=0;g<gi;g++)if(Q[g].left>0)before++;
 return before<4}
function endNoteBoard(q){
 if(END.qGroups&&q.wg!==undefined&&END.qGroups[q.wg]&&END.qGroups[q.wg].left>0)END.qGroups[q.wg].left--}
const endLotCount=()=>buses.filter(b=>b.st==='lot').length;
function endGraceHold(){
 if(jumpers.length||anyBoardable())return true;
 if(buses.some(b=>b.st==='drive'||b.st==='back'||(b.st==='park'&&b.load>=b.cap)||(b.st==='leave'&&((slots[b.slot]&&slots[b.slot].bus===b.id)||(b.slot2!==undefined&&slots[b.slot2]&&slots[b.slot2].bus===b.id)))))return true;
 return sendableExists()&&!sendableExists(true)}
const WAVE_STAGGER=.35; // convoy stagger: constant at every wave (difficulty is solvability, never speed)
function endWaveNext(){
 const specs=[],push=s=>{if(s&&specs.length<2)specs.push({color:s.color,cap:s.cap})};
 for(const a of END.waveArr)if(a.state==='hold')push(a.b);
 if(specs.length<2&&END.nextDef)for(const ci of END.nextDef.order)push(END.nextDef.cars[ci]);
 if(specs.length<2&&END.waveDef)for(const ci of END.waveDef.order)push(END.waveDef.cars[ci]);
 while(specs.length<2)specs.push({color:0,cap:8});
 END.next=specs}
function waveRelease(a){
 const b=a.b;b.endLate=0;b.dropWait=0;
 cellsOf(b).forEach(([x,y])=>{occ[y*lv.cols+x]=b.id});refreshLot();
 const rt=motionStill()?null:endArrivalRoute(b);
 if(rt){b.drvRt=rt;b.drvDur=clamp(rt.tot/165,1.5,4.4);b.drv=1;b.hd=-Math.PI/2;const p0=arrivalPose(b);b.px=p0.x;b.py=p0.y;DROP_STATS.routed++}
 else{b.drv=0;const cc=busCenter(b);b.px=cc[0];b.py=cc[1];b.hd=hAng(b);DROP_STATS.fallback++}
 a.state='in'}
function startWave(n){
 END.waveN=n;END.lv=n;
 END.colFrom=END.colDraw;END.colCur=waveColor(n);END.colT=0;
 const def=END.nextDef&&END.nextDef.n===n?END.nextDef:waveGen(n);
 END.nextDef=null;END.waveDef=def;END.relaxed=!!(def&&def.relaxed);
 END.phase='arrive';END.playT=0;END.trickleT=0;END.arriveT=.2;END.waveGrace=0;
 END.waveBase=END.gone;END.waveTarget=END.gone+(def?def.cars.length:0);
 if(!def){endOver('Lot Full');return}
 // the live QUEUE: one group per car in drop order; each rider is
 // tagged with its group (wg) so the feeder gate can hold back every
 // group past the front 4 (see endGroupActive / updateCrowd)
 END.qGroups=def.groups.map(g=>({c:g.c,left:g.n}));
 const fi=feeders.findIndex(f=>f.side>0),riders=[];
 def.groups.forEach((g,gi)=>{for(let k=0;k<g.n;k++)riders.push({c:g.c,fi,j:END.rng(),mv:0,wg:gi})});
 END.waveArr=def.order.map(ci=>{
  const c=def.cars[ci];
  const b={x:c.x,y:c.y,dir:c.dir,len:c.len,h:c.h,color:c.color,cap:c.cap,id:buses.length,st:'lot',load:0,res:0,bump:null,sz:null,drv:0,drvT:0,brk:0,hub:0,v:0,jit:0,jx:c.jx||0,jy:c.jy||0,endLate:1,dropWait:1,waveCar:1};
  const cc=busCenter(b);b.sz=boardSize(b);b.px=cc[0];b.py=cc[1];b.hd=hAng(b);
  buses.push(b);return{b,state:'hold',grace:0}});
 // one coach delivers the whole wave's riders, in wave order; the
 // pseudo-carrier is never a bus (dropReleaseCar just parks it)
 const fc=def.cars[def.order[0]];
 dropQueue({cap:fc.cap,color:fc.color,st:'drive',drv:0,dropWait:0},riders,true);
 endWaveNext();endHud()}
function endlessTick(dt){if(!END.on||END.over)return;endDropTick(dt);END.runT+=dt;
 if(END.colT<1){END.colT=Math.min(1,END.colT+dt/.6);END.colDraw=mixHex(END.colFrom,END.colCur,END.colT)}
 for(const b of buses)if((b.st==='leave'||b.st==='gone')&&b.load>=b.cap&&!END.seen.has(b.id)){END.seen.add(b.id);END.gone++;END.score+=b.cap}
 if(END.phase==='arrive'){
  END.arriveT-=dt;
  const pending=END.waveArr.find(a=>a.state==='hold');
  if(pending&&END.arriveT<=0){
   const blocked=cellsOf(pending.b).some(([x,y])=>occ[y*lv.cols+x]!==-1);
   if(blocked||!endLateReady(pending.b)){pending.grace+=dt;
    if(pending.grace>2.5&&!endGraceHold()&&!END.over){endOver('Lot Full');return}}
   else{waveRelease(pending);END.arriveT=WAVE_STAGGER;endWaveNext()}}
  if(!pending){END.phase='play';END.playT=0;END.trickleT=0}
 }else if(END.phase==='play'){
  END.playT+=dt;
  // anti-stall trickle: a wave not cleared within 75s takes one extra
  // car every 15s until it is cleared (prevents camping)
  if(END.playT>=75){END.trickleT-=dt;
   if(END.trickleT<=0){END.trickleT=15;if(endArriveGo(waveSpecOne(END.waveN)))END.waveTarget++}}
  if(END.gone>=END.waveTarget){
   // wave clear: quick pop (points float in the wave color + the Lv
   // pill pulses), ~3s breather total, then the next wave — no panel
   const bonus=waveBonus(END.waveN);END.score+=bonus;
   fx.push({k:'pts',x:200,y:L.laneY-16,txt:'+'+bonus,t:0,life:1.1,c:END.colCur});sfx('full');
   END.phase='pop';END.popT=3;END.nextDef=waveGen(END.waveN+1);endWaveNext()}
 }else if(END.phase==='pop'){
  END.popT-=dt;if(END.popT<=0)startWave(END.waveN+1)}
 endHud()}
function endlessCheck(dt){if(!END.on||END.over)return;
 // Faster end detection (J, Dec 22): leaving car only blocks while it
 // still holds its bay; riders still filing from feeders into ring space
 // are not a jam; gridlock is called after 1s, not 3s.
 const busy=DROPS.length>0||END.phase==='arrive'||buses.some(b=>b.dropWait||b.st==='drive'||b.st==='back'||(b.st==='leave'&&((slots[b.slot]&&slots[b.slot].bus===b.id)||(b.slot2!==undefined&&slots[b.slot2]&&slots[b.slot2].bus===b.id)))||(b.st==='park'&&b.load>=b.cap))||jumpers.length||feeders.some(F=>F.q.some(q=>q.wk!==undefined));
 // filing counts only riders who may actually board: a feeder rider
 // of an inactive queue group is parked by rule, not on its way in
 const need=needColors(),filing=ringN<ring.length&&need.size&&feeders.some(F=>F.q.some(q=>q.wk===undefined&&need.has(q.c)&&(q.wg===undefined||endGroupActive(q.wg))));
 if(END.refill<=0&&!busy&&!filing&&!anyBoardable()&&!sendableExists()&&crowdLeft()){END.jam+=dt;if(END.jam>1&&!END.over)endOver('Gridlocked')}
 else END.jam=0}

// New-rules best lives OUTSIDE the parkle2 save (its own localStorage
// key, like parkle2.boot): the save gains no fields, and Ranks can show
// a pre-escalation best with an Old rules label instead of mixing it
// silently with new-rules runs (plan: score comparability).
const ENDV_KEY='parkle2.endv4';
const ENDV3_KEY='parkle2.endv3';
const ENDV2_KEY='parkle2.endv2';
function endSideBest(key){try{const v=JSON.parse(localStorage.getItem(key)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?endBestClean(v):null}catch(e){return null}}
function endNewBest(){return endSideBest(ENDV_KEY)}
// previous-rules bests (pre-queue waves in endv3, pre-waves in
// endv2): the better whole tuple of the two, shown as Old rules
function endPrevBest(){const cands=[endSideBest(ENDV2_KEY),endSideBest(ENDV3_KEY)].filter(Boolean);
 return cands.reduce((a,b)=>!a||b.score>a.score||(b.score===a.score&&(b.cars>a.cars||(b.cars===a.cars&&b.lv>a.lv)))?b:a,null)}
function endNoteRun(){try{const prev=endNewBest()||{score:0,cars:0,lv:0},cand={score:END.score,cars:END.gone,lv:END.lv};
 const better=cand.score>prev.score||(cand.score===prev.score&&(cand.cars>prev.cars||(cand.cars===prev.cars&&cand.lv>prev.lv)));
 localStorage.setItem(ENDV_KEY,JSON.stringify(better?cand:prev))}catch(e){}}
function endOver(why){if(!END.on||END.over)return;END.over=true;state='lost';resetHold();sfx('lose');buzz('lose');
 const E=endInit(),prev=E.best;
 const best=END.score>prev.score||(END.score===prev.score&&(END.gone>prev.cars||(END.gone===prev.cars&&END.lv>prev.lv)))?{score:END.score,cars:END.gone,lv:END.lv}:prev;
 E.best=best;E.runs=endInt(E.runs)+1;E.lastAt=Date.now();persist();endNoteRun();
 modal(`<div class="pmhead"><h2>∞ ${why}</h2></div><p class="pmsub">⭐ ${END.score.toLocaleString()} · 🚗 ${END.gone} · Lv ${END.lv}</p><div class="pmbody"><div class="pmrows"><div class=\"pmrow you best\"><span class=\"pmrank\">∞</span><span class=\"pmname\">Your best</span><span class=\"pmlv pmstats\"><span>⭐ ${best.score.toLocaleString()}</span><span>🚗 ${best.cars}</span><span>Lv ${best.lv}</span></span></div><div class="pmrow muted">Shared Endless ranks coming soon</div></div></div>${bbFoot('home','⌂ Home','again','↻ Again')}`,
  a=>{closeModal();if(a==='again')startEndless();else goHome()},'pmc')}

// Endless driving: parked cars stay in the beige interior, side lanes
// clear; a moving car may use a side lane and overlap another moving
// car, but its body never passes through a parked car.
function endObstacles(self,includeBays){
 const obs=[];
 for(const o of buses){
  if(o===self)continue;
  if(o.st==='lot'&&!(o.drv>0)){
   const[cx,cy]=busCenter(o),[bl,bw]=vehDrawSize(o,...boardSize(o));
   obs.push({x:cx+(o.jx||0),y:cy+(o.jy||0)-2,a:hAng(o)+(o.jit||0),hl:bl/2,hw:bw/2});
  }else if(includeBays&&o.st==='park'){
   const[cx,cy]=parkCenter(o),[bl,bw]=vehDrawSize(o,...(o.sz||parkSize(o)));
   obs.push({x:cx+(o.slide||0),y:cy-3,a:PARK_A,hl:bl/2,hw:bw/2});
  }
 }
 for(const o of obs)o.r=Math.hypot(o.hl,o.hw);
 return obs;
}
function endPoseHit(x,y,a,bl,bw,obs,pad){
 const A={c:[x,y],a,hl:bl/2+(pad||0),hw:bw/2+(pad||0)},rr=Math.hypot(A.hl,A.hw);
 for(const o of obs){
  const dx=x-o.x,dy=y-o.y;
  if(dx*dx+dy*dy>(rr+o.r)*(rr+o.r))continue;
  if(obbHit(A,{c:[o.x,o.y],a:o.a,hl:o.hl,hw:o.hw}))return true;
 }
 return false;
}
function endPathClear(pts,bl,bw,obs,pad){
 for(let i=0;i<pts.length-1;i++){
  const[x0,y0]=pts[i],[x1,y1]=pts[i+1],d=Math.hypot(x1-x0,y1-y0);
  if(d<.01)continue;
  const a=Math.atan2(y1-y0,x1-x0),n=Math.max(1,Math.ceil(d/3));
  for(let k=0;k<=n;k++){
   const t=k/n;
   if(endPoseHit(x0+(x1-x0)*t,y0+(y1-y0)*t,a,bl,bw,obs,pad))return false;
  }
 }
 return true;
}
function endArrivalRoute(b,cxArg,cyArg,opts){
 if(motionStill())return null;
 const[cx,cy0]=cxArg!==undefined?[cxArg,cyArg]:busCenter(b),cy=cy0-2,endA=hAng(b);
 const[bl,bw]=vehDrawSize(b,...boardSize(b)),obs=(opts&&opts.obs)||endObstacles(b,false);
 if(endPoseHit(cx,cy,endA,bl,bw,obs,0))return null;
 const sides=cx<200?[END_SIDE_L,END_SIDE_R]:[END_SIDE_R,END_SIDE_L];
 for(let si=0;si<(opts&&opts.astar?sides.length:1);si++){
  const sideX=sides[si];let best=null;
  const consider=(pts,extra)=>{
   if(!pts||pts.length<2)return;
   if(!pts.every(([x,y])=>x>=8&&x<=392&&y>=L.boardTop+2&&y<=LH+54))return;
   if(!endPathClear(pts,bl,bw,obs,1))return;
   const rt=makeRoute(pts),score=rt.tot+(extra||0);
   if(!best||score<best.score)best={score,rt};
  };
  // Drive up the clear side lane, stage behind the spot, then straight in.
  for(const dist of[64,88,116]){
   const sx=cx-Math.cos(endA)*dist,sy=cy-Math.sin(endA)*dist;
   if(sx<22||sx>378||sy<L.boardTop+14||sy>LH-8)continue;
   if(endPoseHit(sx,sy,endA,bl,bw,obs,1))continue;
   if(!endPathClear([[sx,sy],[cx,cy]],bl,bw,obs,1))continue;
   const wayY=clamp(sy+76,L.boardTop+34,LH-18);
   for(const R of[28,38]){
    for(const c of dubinsAll(sideX,wayY,-Math.PI/2,sx,sy,endA,R).slice(0,3)){
     consider([[sideX,LH+52],[sideX,wayY],...c.pts.slice(1),[cx,cy]],dist*.15);
    }
   }
  }
  // Direct Dubins from the side lane into the spot (other approach angles).
  for(const off of[-92,-58,58,92]){
   const wayY=clamp(cy+off,L.boardTop+34,LH-18);
   for(const R of[28,38]){
    for(const c of dubinsAll(sideX,wayY,-Math.PI/2,cx,cy,endA,R).slice(0,3)){
     consider([[sideX,LH+52],[sideX,wayY],...c.pts.slice(1)],Math.abs(off)*.1);
    }
   }
  }
  if(best)return best.rt;
 }
 if(opts&&opts.astar)return endArrivalAstar(b,cx,cy,endA,bl,bw,obs,sides);
 return null;
}
// A* over (x,y,heading) with car-like arc primitives: weaves through gaps
// around parked cars when no simple side-lane staging route is clear.
function endArrivalAstar(b,cx,cy,endA,bl,bw,obs,sides){
 const startY=LH+42;
 for(const sideX of sides){
  const start={x:sideX,y:startY,a:-Math.PI/2,g:0,f:Math.hypot(cx-sideX,cy-startY),parent:null};
  const open=[start],seen=new Map();
  const key=n=>Math.round(n.x/6)+','+Math.round(n.y/6)+','+((Math.round(n.a/(Math.PI/8))%16)+16)%16;
  seen.set(key(start),0);
  let expansions=0;
  while(open.length&&expansions<5200){
   let bi=0;for(let i=1;i<open.length;i++)if(open[i].f<open[bi].f)bi=i;
   const n=open[bi];open[bi]=open[open.length-1];open.pop();expansions++;
   const dg=Math.hypot(cx-n.x,cy-n.y),da=Math.abs(wrapA(endA-n.a));
   if(dg<18&&da<.55){
    for(const R of[28,38]){
     for(const c of dubinsAll(n.x,n.y,n.a,cx,cy,endA,R).slice(0,3)){
      const pts=[];for(let q=n;q;q=q.parent)pts.push([q.x,q.y]);pts.reverse();
      const full=[...pts,...c.pts.slice(1)];
      if(full.every(([x,y])=>x>=8&&x<=392&&y>=L.boardTop+2&&y<=LH+54)&&endPathClear(full,bl,bw,obs,1))return makeRoute(full);
     }
    }
   }
   for(const k of[-1/28,-1/45,0,1/45,1/28]){
    const step=10,a2=n.a+k*step;
    const mx=n.x+Math.cos(n.a+k*step/2)*step/2,my=n.y+Math.sin(n.a+k*step/2)*step/2;
    const x2=n.x+Math.cos(n.a+k*step/2)*step,y2=n.y+Math.sin(n.a+k*step/2)*step;
    if(x2<12||x2>388||y2<L.boardTop+8||y2>LH+46)continue;
    if(endPoseHit(mx,my,n.a+k*step/4,bl,bw,obs,1))continue;
    if(endPoseHit(x2,y2,a2,bl,bw,obs,1))continue;
    let cost=step+Math.abs(k)*step*22;
    if(x2>52&&x2<348&&Math.abs(y2-cy)>72)cost+=7; // prefer the clear side lanes until near the spot row
    const node={x:x2,y:y2,a:wrapA(a2),g:n.g+cost,parent:n};
    node.f=node.g+Math.hypot(cx-x2,cy-y2)+Math.abs(wrapA(endA-node.a))*14;
    const kk=key(node);
    if(seen.has(kk)&&seen.get(kk)<=node.g)continue;
    seen.set(kk,node.g);open.push(node);
   }
  }
 }
 return null;
}
function endDispatchRoute(b,si){
 const[cx0,cy0]=busCenter(b),cx=cx0+(b.jx||0),cy=cy0+(b.jy||0)-2;
 const[bl,bw]=vehDrawSize(b,...boardSize(b)),obs=endObstacles(b,true);
 const[sx,sy]=b.slot===si?parkCenter(b):slotCenter(si);
 const clear=rt=>!!rt&&endPathClear(rt.pts,bl,bw,obs,1.2);
 const existing=ringRoute(b,si);
 if(clear(existing))return existing;
 const a=hAng(b)+(b.jit||0),fx=Math.cos(a),fy=Math.sin(a);
 const sides=cx<200?[END_SIDE_L,END_SIDE_R]:[END_SIDE_R,END_SIDE_L];
 let best=null;
 const consider=(pts,extra)=>{
  if(!pts||pts.length<2)return;
  if(!pts.every(([x,y])=>x>=6&&x<=394&&y>=sy-8&&y<=LH+20))return;
  if(!endPathClear(pts,bl,bw,obs,1.2))return;
  const rt=makeRoute(pts),score=rt.tot+(extra||0);
  if(!best||score<best.score)best={score,rt};
 };
 for(let sidx=0;sidx<sides.length;sidx++){
  const sideX=sides[sidx];
  // Straight out along the arrow to the side lane / clear of the lot, up the
  // side lane, then a Dubins curve into the bay.
  let ex=cx,ey=cy,exitA=a;
  if(Math.abs(fx)>.7){ex=sideX;ey=cy+(sideX-cx)*fy/fx}
  else if(fy<-.7){ex=cx+(L.boardTop-48-cy)*fx/fy;ey=L.boardTop-48}
  else if(fy>.7){ex=cx+(LH-22-cy)*fx/fy;ey=LH-22}
  const starts=[[ex,ey,exitA]];
  if(Math.abs(fx)>.7||fy>.7)starts.push([sideX,L.laneY,-Math.PI/2]);
  for(const[px,py,pa]of starts){
   const head=pa===exitA&&px===ex&&py===ey?[[cx,cy],[ex,ey]]:[[cx,cy],[ex,ey],[sideX,ey],[sideX,L.laneY]];
   if(!endPathClear(head,bl,bw,obs,1.2))continue;
   for(const R of[24,32,42]){
    for(const c of dubinsAll(px,py,pa,sx,sy,PARK_A,R).slice(0,3)){
     consider([...head,...c.pts.slice(1)],sidx*70);
    }
   }
  }
 }
 return best?best.rt:null;
}

function arrivalPose(b){
 const u=clamp(1-(b.drv||0),0,1),e=u*u*(3-2*u),d=b.drvRt.tot*e,p=routeAt(b.drvRt,d);
 const finA=hAng(b)+(b.jit||0);
 let a=b.drvRt.revFrom!==undefined&&d>b.drvRt.revFrom?finA:routeDir(b.drvRt,d);
 if(u>.88)a+=wrapA(finA-a)*((u-.88)/.12);
 return{x:p.x,y:p.y,a,d,u,
  v:b.drvRt.tot*6*u*(1-u)/Math.max(.1,b.drvDur||1.6)};
}
function doorExit(b,cx,cy,side,k,cap){
 const[bl,bw]=vehDrawSize(b,...boardSize(b)),a=hAng(b),fx=Math.cos(a),fy=Math.sin(a);
 let nx=-fy,ny=fx; // one side normal
 if(Math.abs(nx)>.3){if(Math.sign(nx)!==side){nx=-nx;ny=-ny}}
 else if(ny<0){nx=-nx;ny=-ny} // horizontal car: viewer-side door
 const along=cap>1?(k/(cap-1)-.5)*bl*.52:0;
 const dx=cx+fx*along,dy=cy+fy*along;
 return{ix:dx+nx*(bw/2-7),iy:dy+ny*(bw/2-7),ox:dx+nx*(bw/2+8),oy:dy+ny*(bw/2+8)};
}
// ===== Endless crowd draw plan (J, Dec 24) =====
// Waiting riders must read as a QUEUE, never a packed corner blob:
// at most 48 waiting riders are drawn, spread single file along
// their feeder road at even spacing. When the logical queue is
// larger, the drawn 48 are sampled proportionally across the whole
// line (stride sampling in queue order), so every group's share of
// the line — and the group/color order — still reads correctly.
// Logical counts, boarding and points are untouched; this is draw
// only. Returns a Map rider -> [x, y] for drawn waiting riders.
const END_DRAW_WAIT=48,END_DRAW_DPD=22;
function endDrawPlan(){
 const plan=new Map();
 const wait=[];
 for(const F of feeders)for(const q of F.q)if(q.wk===undefined)wait.push([F,q]);
 wait.sort((a,b)=>a[1].seq-b[1].seq);
 const N=wait.length,CAP=END_DRAW_WAIT,rank={};
 for(let i=0;i<N;i++){
  if(N>CAP&&i>0&&Math.floor(i*CAP/N)===Math.floor((i-1)*CAP/N))continue; // proportional stride sample
  const[F,q]=wait[i],side=F.side<0?0:1,r=rank[side]||0;
  rank[side]=r+1;
  const pa=feedPath(F),p=pathAt(pa,HW+2+r*END_DRAW_DPD);
  plan.set(q,[p.x,p.y])}
 return plan}
END._wave={gen:waveGen,solve:waveSolve,line:waveLine,random:waveRandom,depth:waveChainDepth,place:wavePlaceSegs,specs:waveSpecs,queueOrder:waveQueueOrder,orders:waveOrderCandidates,groupsOf:waveGroupsOf,active:endGroupActive,color:waveColor,sky:waveColor,cars:waveCars,bonus:waveBonus,peel:wavePeelOrder,runs:waveRuns,resolve:waveResolve,
 exitable:(cars,mask)=>waveExitable({cache:new Map()},cars,mask,lv.cols,lv.rows),palette:WAVE_COLORS,assign:waveAssignColors,blockMap:waveBlockMap,drawPlan:endDrawPlan};
