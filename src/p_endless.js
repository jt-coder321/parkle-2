// ===== ENDLESS: JAM OUT (J, Dec 24, 2026) =====
// One lot refills one car per departure and tangles until deadlock
// (all 4 bays hold cars that cannot fill, no lot car can usefully
// move). Nothing arrives while you think; no timer, ever. Score is
// Cars Out, points break ties. The line is primary: rider groups
// are appended ahead of their cars, a car enters only when 100% of
// its riders exist in the line, boarding is one FIFO line, front at
// the bays. Generation is verified per incoming car with ONE
// bounded abstract solve (shared 5,000-node budget) plus a
// blocking-depth score. Hard budgets (tests enforce): drawn+animated
// riders <= 120, drawn waiting <= 48, logical riders <= 160, lot
// cars <= 16. Difficulty is the tangle ramp, never speed. Pull does
// not exist in Endless v1. Campaign progress is never touched: bests
// live in a NEW side key (parkle2.endv5); endv4/3/2 stay readable as
// Old rules; save.endless only gains a run count.
const END={on:false,score:0,gone:0,lv:1,next:[],grace:0,jam:0,palette:[],seen:new Set(),over:false,refill:0,seed:0,rng:Math.random,opening:120,
 phase:'idle',qGroups:null,
 runT:0,walkMul:1,genMs:0,relaxed:false,drops:[],dropCapped:0,lastDrop:null,
 colFrom:'#ffd23c',colCur:'#ffd23c',colDraw:'#ffd23c',colT:1,hudKey:null,hudPct:null,
 jamOut:false,jq:[],pendingTail:[],fi:1,streak:0,bestStreak:0,perfects:0,depSeq:0,rescues:2,rescueMode:false,deadT:0,deadSig:'',deadAt:0,deadWin:true,deadSince:-1,
 coinsEarned:0,ridersOut:0,genPending:0,genAt:0,genState:null,phaseIdx:0,pulse:null,stuckSet:new Set(),lowMoves:0,lastWork:0,jamSym:false,seenBay:new Set(),entryT:0};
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
 if(q.x0+(b.jx||0)<L.rx0||q.x1+(b.jx||0)>L.rx1)b.jx=0;
 if(q.y0+(b.jy||0)<L.ry0||q.y1+(b.jy||0)>L.ry1)b.jy=0}}

const WAVE_COLORS=['#ff5a4e','#ff9f2e','#ffd23c','#3ddc5f','#2ec4b6','#38b6ff','#7a7aff','#c86bff','#ff6bc8','#8dff57'];
function waveColor(n){const base=WAVE_COLORS[((n-1)%10+10)%10],cyc=Math.floor((n-1)/10);
 if(cyc<=0)return base;
 const f=Math.max(.45,Math.pow(.8,cyc)),num=parseInt(base.slice(1),16);
 const r=Math.round(((num>>16)&255)*f),g=Math.round(((num>>8)&255)*f),b=Math.round((num&255)*f);
 return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)}
function mixHex(a,b,t){const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);
 const r=Math.round(((pa>>16)&255)+(((pb>>16)&255)-((pa>>16)&255))*t),g=Math.round(((pa>>8)&255)+(((pb>>8)&255)-((pa>>8)&255))*t),bl=Math.round((pa&255)+((pb&255)-(pa&255))*t);
 return '#'+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1)}

// ===== Jam Out: phases (difficulty = tangle, never speed) =====
// By Cars Out: colors in play, blocking-depth band, coach/double
// share, split share, workable-move floor and target band.
const JAM_PHASES=[
 {colors:4,d0:1,d1:2,coach:.10,dbl:0,split:0,floor:3,w0:5,w1:7,sky:'#ffd23c'},
 {colors:5,d0:2,d1:2,coach:.15,dbl:.05,split:.10,floor:2,w0:3,w1:5,sky:'#ffab4a'},
 {colors:6,d0:2,d1:3,coach:.20,dbl:.08,split:.15,floor:2,w0:3,w1:4,sky:'#ff7e5e'},
 {colors:7,d0:3,d1:3,coach:.22,dbl:.12,split:.20,floor:2,w0:2,w1:3,sky:'#d96fd0'},
 {colors:8,d0:3,d1:4,coach:.25,dbl:.15,split:.20,floor:1,w0:2,w1:3,sky:'#6f7dff'}];
const JAM_RING_CAP=56;   // feeder->ring gate: ring holds at most this many
// the solver MUST use this exact cap: a larger window invents a
// conveyor (free slots cycle fresh riders past a jammed ring)
// The ring is the buffer that rescues careless play: a big ring
// holds ~4 groups, so almost any bayed car finds its color. The
// live cap shrinks phase over phase — late rings hold barely a
// group and a half, so off-color bayings clog hard and together.
const JAM_RING_CAPS=[28,24,20,16,14];
function jamRingCap(){return END.jamOut?JAM_RING_CAPS[Math.min(END.phaseIdx||0,JAM_RING_CAPS.length-1)]:JAM_RING_CAP}
// that the live gate does not have — verified by replica test
const JAM_ALIVE=158;     // logical riders alive hard ceiling (spec: 160)
const JAM_LOT=9;         // lot cars held constant (spec cap: 16)
const JAM_LOOK=2;        // lookahead groups generated ahead of entry
const JAM_MILES={10:{name:'Rolling',coins:10},20:{name:'Good Run',coins:15},30:{name:'Great Run',coins:25},45:{name:'Elite Run',coins:40},60:{name:'Legendary Run',coins:60}};
function jamPhaseIdx(gone){return gone<10?0:gone<20?1:gone<35?2:gone<55?3:4}
function jamPhase(){return JAM_PHASES[END.phaseIdx]}
function jamFi(){return END.fi>=0?END.fi:1}

// ===== Jam Out: abstract solver =====
// State mirrors the live boarding model: lot cars exit in peel
// order; a bayed car draws colors FIFO from a ring window; a filled
// bay car departs and frees its bay. Split cars need cap/2 of EACH
// color. The solver answers: can play reach `goal` more departures,
// and which first bayings survive? One shared node budget per call.
// Workable moves are FULL-DRAIN survivors (see jamGenStep); on the
// biggest late boards generation degrades to a 3-departure
// certification instead of starving.
function jamOcc(cars,mask,cols,rows){const o=new Array(cols*rows).fill(-1);
 for(let i=0;i<cars.length;i++)if(mask&(1<<i))cellsOf(cars[i]).forEach(([x,y])=>{o[y*cols+x]=i});return o}
function jamExitable(ctx,cars,mask,cols,rows){
 const hit=ctx.cache.get(mask);if(hit)return hit;
 // pathCheck compares occ cell values against b.id, and jamOcc
 // writes ARRAY INDICES — so every abstract car must carry
 // id === its index (the wave solver's synthetic cars did; live
 // bus objects and spec objects do not). Normalize per call.
 const cs=cars.map((c,i)=>c.id===i?c:{...c,id:i});
 const o=jamOcc(cs,mask,cols,rows),out=[];
 for(let i=0;i<cs.length;i++)if((mask&(1<<i))&&canGo(cs[i],o,cols,rows)>=0)out.push(i);
 if(ctx.cache.size>6000)ctx.cache.clear();
 ctx.cache.set(mask,out);return out}
function jamResolve(st,snap){
 const cars=snap.cars;
 for(;;){let changed=false;
  while(st.ringN<snap.ringCap&&st.linePos<snap.line.length){const c=snap.line[st.linePos++];st.ring.set(c,(st.ring.get(c)||0)+1);st.ringN++;changed=true}
  for(let s=0;s<4;s++){const by=st.bays[s];if(!by)continue;const car=cars[by.ci];let moved=true;
   while(moved){moved=false;
    if(by.needA>0){const n=st.ring.get(car.color)||0;if(n>0){const t=Math.min(n,by.needA);st.ring.set(car.color,n-t);st.ringN-=t;by.needA-=t;moved=true;changed=true}}
    if(car.sc!==undefined&&by.needB>0){const n=st.ring.get(car.sc)||0;if(n>0){const t=Math.min(n,by.needB);st.ring.set(car.sc,n-t);st.ringN-=t;by.needB-=t;moved=true;changed=true}}}
   if(by.needA<=0&&by.needB<=0){st.bays[s]=null;st.dep++;changed=true}}
  if(!changed)return st}}
function jamSolve(snap,o){
 o=o||{};const goal=o.goal==='all'?snap.cars.length:(o.goal||1),budget=o.budget||{left:o.cap||5000};
 const cars=snap.cars,cols=lv.cols,rows=lv.rows,ctx={cache:new Map()},dead=new Set();
 const geoIdx=[];cars.forEach((c,i)=>{if(c.loc==='lot')geoIdx.push(i)});
 const geo=geoIdx.map(i=>cars[i]);
 function key(st){let k=[...st.lot].sort((a,b)=>a-b).join(',');
  for(let s=0;s<4;s++){const by=st.bays[s];k+='|'+(by?by.ci+':'+by.needA+':'+by.needB:'-')}
  k+='|'+st.linePos+'|'+st.dep+'|';
  const re=[...st.ring.entries()].filter(e=>e[1]>0).sort((a,b)=>a[0]-b[0]);for(const e of re)k+=e[0]+'x'+e[1]+',';
  return k}
 function clone(st){return{lot:new Set(st.lot),bays:st.bays.map(by=>by?{ci:by.ci,needA:by.needA,needB:by.needB}:null),linePos:st.linePos,ring:new Map(st.ring),ringN:st.ringN,dep:st.dep}}
 // move ordering: bay the cars that can fill soonest first —
 // drains are usually found down that path, which keeps the
 // full-drain search inside its node budget on big boards
 function fillScore(st,ci){const car=cars[ci],nA=car.sc!==undefined?car.cap/2:car.cap;
  let s=Math.min(nA,st.ring.get(car.color)||0)/Math.max(1,nA);
  if(car.sc!==undefined)s+=Math.min(car.cap/2,st.ring.get(car.sc)||0)/Math.max(1,car.cap/2);
  return s}
 function moves(st){let mask=0;for(const gi of st.lot)mask|=1<<gi;
  const ex=jamExitable(ctx,geo,mask,cols,rows);
  ex.sort((a,b)=>fillScore(st,geoIdx[b])-fillScore(st,geoIdx[a]));return ex}
 function dfs(st){if(st.dep>=goal)return true;if(budget.left--<=0)return false;
  const k=key(st);if(dead.has(k))return false;
  const free=st.bays.indexOf(null);let any=false;
  if(free>=0&&st.lot.size){
   for(const gi of moves(st)){const ci=geoIdx[gi],car=cars[ci];
    const ch=clone(st);ch.lot.delete(gi);
    ch.bays[free]={ci,needA:car.sc!==undefined?car.cap/2:car.cap,needB:car.sc!==undefined?car.cap/2:0};
    jamResolve(ch,snap);if(dfs(ch)){any=true;break}}}
  if(!any)dead.add(k);return any}
 const root={lot:new Set(geo.map((g,i)=>i)),bays:[null,null,null,null],linePos:0,ring:new Map(snap.ring0),ringN:0,dep:0};
 for(const e of root.ring.values())root.ringN+=e;
 cars.forEach((c,i)=>{if(c.loc==='bay')root.bays[c.slotPos]={ci:i,needA:c.needA,needB:c.needB}});
 jamResolve(root,snap);
 const survivors=[];let win=root.dep>=goal;
 if(!win&&root.bays.indexOf(null)>=0&&root.lot.size){
  for(const gi of moves(root)){const ci=geoIdx[gi],car=cars[ci];
   const ch=clone(root);ch.lot.delete(gi);const free=ch.bays.indexOf(null);
   ch.bays[free]={ci,needA:car.sc!==undefined?car.cap/2:car.cap,needB:car.sc!==undefined?car.cap/2:0};
   jamResolve(ch,snap);if(dfs(ch))survivors.push(ci);if(budget.left<=0)break}
  win=survivors.length>0}
 else if(win){let mask=0;for(const gi of root.lot)mask|=1<<gi;
  if(root.bays.indexOf(null)>=0)for(const gi of jamExitable(ctx,geo,mask,cols,rows))survivors.push(geoIdx[gi])}
 return{win,survivors,dep:root.dep,nodes:(o.cap||5000)-budget.left,capped:budget.left<=0}}
// random-tap sample on the abstract model (gates only; the runtime
// generation budget allows at most 200 trials and Jam Out uses 0)
function jamRandom(snap,trials,rng,goal){
 goal=goal==='all'?snap.cars.length:(goal||3);const cars=snap.cars,cols=lv.cols,rows=lv.rows,ctx={cache:new Map()};const deps=[];
 for(let t=0;t<trials;t++){
  const geoIdx=[];cars.forEach((c,i)=>{if(c.loc==='lot')geoIdx.push(i)});const geo=geoIdx.map(i=>cars[i]);
  const st={lot:new Set(geo.map((g,i)=>i)),bays:[null,null,null,null],linePos:0,ring:new Map(snap.ring0),ringN:0,dep:0};
  for(const e of st.ring.values())st.ringN+=e;
  cars.forEach((c,i)=>{if(c.loc==='bay')st.bays[c.slotPos]={ci:i,needA:c.needA,needB:c.needB}});
  jamResolve(st,snap);
  for(let step=0;step<200&&st.dep<goal;step++){
   const free=st.bays.indexOf(null);if(free<0||!st.lot.size)break;
   let mask=0;for(const gi of st.lot)mask|=1<<gi;
   const ex=jamExitable(ctx,geo,mask,cols,rows);if(!ex.length)break;
   const gi=ex[Math.floor(rng()*ex.length)],ci=geoIdx[gi],car=cars[ci];
   st.lot.delete(gi);st.bays[free]={ci,needA:car.sc!==undefined?car.cap/2:car.cap,needB:car.sc!==undefined?car.cap/2:0};
   jamResolve(st,snap)}
  deps.push(st.dep)}
 deps.sort((a,b)=>a-b);
 return{deps,median:deps[Math.floor(deps.length/2)]||0,reachGoal:deps.filter(d=>d>=goal).length/trials}}

// ===== Jam Out: snapshots of the live board =====
function jamSnapCars(list){return list.map(b=>({b,x:b.x,y:b.y,dir:b.dir,len:b.len,h:b.h||0,color:b.color,sc:b.sc,cap:b.cap,loc:'lot',slotPos:-1,needA:0,needB:0}))}
function jamSnapshot(extraLine){
 const openIdx=[];slots.forEach((s,i)=>{if(i>0&&s.k==='open')openIdx.push(i)});
 const cars=[];
 for(const b of buses){
  if(b.st==='lot'&&!b.dropWait)cars.push({b,x:b.x,y:b.y,dir:b.dir,len:b.len,h:b.h||0,color:b.color,sc:b.sc,cap:b.cap,loc:'lot',slotPos:-1,needA:0,needB:0});
  else if((b.st==='park'||b.st==='drive')&&b.slot!==undefined&&openIdx.includes(b.slot)){
   const resA=(b.res||0)-(b.res2||0),resB=b.res2||0;
   cars.push({b,x:b.x,y:b.y,dir:b.dir,len:b.len,h:b.h||0,color:b.color,sc:b.sc,cap:b.cap,loc:'bay',slotPos:openIdx.indexOf(b.slot),
    needA:(b.sc!==undefined?b.cap/2:b.cap)-resA,needB:b.sc!==undefined?b.cap/2-resB:0})}}
 const ring0=new Map();
 for(const q of ring)if(q)ring0.set(q.c,(ring0.get(q.c)||0)+1);
 const fr=[];for(const F of feeders)for(const q of F.q)fr.push(q);
 fr.sort((a,b)=>a.seq-b.seq);const line=fr.map(q=>q.c);
 for(const d of DROPS)if(d.riders)for(const q of d.riders)line.push(q.c);
 if(END.pool)for(const p of END.pool)line.push(p.c); // in-transit riders are the line's tail, as with the old drops
 if(extraLine)for(const c of extraLine)line.push(c);
 return{cars,line,ring0,ringCap:jamRingCap()}}
function jamSnapFromCars(carObjs,line){
 return{cars:jamSnapCars(carObjs),line:line.slice(),ring0:new Map(),ringCap:jamRingCap()}}
function jamSpecColors(spec){const out=[];
 if(spec.sc!==undefined){for(let i=0;i<spec.cap/2;i++)out.push(spec.color);for(let i=0;i<spec.cap/2;i++)out.push(spec.sc)}
 else for(let i=0;i<spec.cap;i++)out.push(spec.color);
 return out}
// a split car's riders form TWO blocks: the first half at the
// group's line position, the second half at the very back of the
// line. A split car bayed early fills halfway and then clogs its
// bay until the whole line ahead of its second block has boarded —
// that clog is the split difficulty lever.
function jamBlock1(spec){return spec.sc!==undefined?jamSpecColors(spec).slice(0,spec.cap/2):jamSpecColors(spec)}
function jamBlock2(spec){return spec.sc!==undefined?jamSpecColors(spec).slice(spec.cap/2):[]}
// Rider arrivals are PACED, worm-free (J, Dec 24): minted riders
// wait in an off-screen pool and are released into the back of the
// line a few per second — the delivery pace the old coach-walker
// stream produced, without anyone walking up the screen edge.
// The lag is load-bearing: it is what lets the lot stay full long
// enough to tangle (measured Dec 24: instant supply lets a strong
// bot drain the lot to empty and the run never deadlocks). Pool
// riders are never drawn and never counted as waiting; they join
// the line on the feeder road, campaign-style, when released.
const JAM_DRIP_IV=0.06; // seconds per released rider (~9/s)
function jamMintBlock(gi,colors){
 if(!colors.length)return;
 if(!END.pool)END.pool=[];
 for(const c of colors)END.pool.push({c,wg:gi,j:END.rng()})}
function jamReleasePool(){
 const F=feeders[jamFi()];if(!F||!END.pool||!END.pool.length)return;
 const p=END.pool.shift();
 const q={c:p.c,fi:jamFi(),j:p.j,mv:0,wg:p.wg};
 q.seq=++seqMax;
 const cnt=new Array(NLR).fill(0);
 for(const o of F.q)if(o.lane!==undefined&&o.lane<NLR)cnt[o.lane]++;
 let lane=0;for(let l=1;l<NLR;l++)if(cnt[l]<cnt[lane])lane=l;
 q.lane=lane;q.ln=lane-(NLR-1)/2;q.pd=HW+2+cnt[lane]*ROWT+q.j*1.5;q.v=0;
 F.q.push(q);fPlace(F,q)}
function jamDrip(dt){
 if(!END.pool||!END.pool.length){END.poolT=0;return}
 END.poolT=(END.poolT||0)+dt;
 while(END.poolT>=JAM_DRIP_IV&&END.pool.length){END.poolT-=JAM_DRIP_IV;jamReleasePool()}}
function jamFlushTail(gi){
 const i=END.pendingTail.findIndex(t=>t.gi===gi);
 if(i>=0){const t=END.pendingTail.splice(i,1)[0];jamMintBlock(t.gi,t.colors)}}
function jamDemand(){let n=jumpers.length;for(const g of END.jq)n+=g.left;return n}

// ===== Jam Out: vehicle picker (phase mix, budget-aware) =====
function jamPickSpec(rng,forceColor){
 const P=jamPhase(),gone=END.gone;let len;const r=rng();
 if(gone>=8&&r<P.dbl)len=7;else if(r<P.dbl+P.coach)len=6;else len=rng()<.5?4:5;
 const color=forceColor!==undefined?forceColor:END.palette[Math.floor(rng()*P.colors)%P.colors];
 let sc;
 if(len<=5&&gone>=6&&rng()<P.split){const c2=END.palette[Math.floor(rng()*P.colors)%P.colors];if(c2!==color)sc=c2}
 const spec={len,color};if(sc!==undefined)spec.sc=sc;spec.cap=capOf(spec);return spec}
function jamShrink(spec,demand){
 let s=spec;
 while(demand+s.cap>JAM_ALIVE&&s.len>4){const s2={len:s.len-1,color:s.color};if(s.sc!==undefined)s2.sc=s.sc;s2.cap=capOf(s2);s=s2}
 return s}

// ===== Jam Out: placement (peel-depth targeted, drain-verified) =====
const JAM_EXT={};
function jamParkOk(c){
 // endParkBox with cached extents: the heading depends only on
 // dir, so the box half-extents depend only on (len,dir,color,cap)
 const key=c.len+'|'+c.dir+'|'+c.color+'|'+c.cap;let e=JAM_EXT[key];
 if(!e){const probe={...c,x:0,y:0},q=endParkBox(probe),[pcx,pcy]=busCenter(probe);
  e=[(q.x1-q.x0)/2,(q.y1-q.y0)/2,q.cx-pcx,q.cy-pcy];JAM_EXT[key]=e}
 const[cx,cy]=busCenter(c);
 // Jam Out cars park inside the campaign road rect, like any level car
 return cx+e[2]-e[0]>=L.rx0&&cx+e[2]+e[0]<=L.rx1&&cy+e[3]-e[1]>=L.ry0&&cy+e[3]+e[1]<=L.ry1}
const JAM_EXIT_T=[5,4,3,3,2]; // target exitable-car count after a placement, by phase
function jamPlace(spec,target,exitTarget){
 const rng=END.rng,cand={color:spec.color,len:spec.len,cap:spec.cap};if(spec.sc!==undefined)cand.sc=spec.sc;
 const lotCars=buses.filter(b=>b.st==='lot');
 const cheap=[],W=VW;
 outer:
 for(const h of[0,1])for(const dir of[0,2,1,3]){
  const fw=h?spec.len:W,fh=h?W:spec.len,dx=[0,1,0,-1][dir],dy=[-1,0,1,0][dir];
  for(let y=0;y<lv.rows;y++)for(let x=0;x<lv.cols;x++){
   if(cheap.length>=400)break outer;
   const c={...cand,x,y,dir,h};
   if(!jamParkOk(c))continue;
   let bad=false;
   for(let j=0;j<fh&&!bad;j++)for(let i=0;i<fw;i++){const cx=x+i,cy=y+j;
    if(cx<0||cy<0||cx>=lv.cols||cy>=lv.rows||occ[cy*lv.cols+cx]>=0){bad=true;break}}
   if(bad)continue;
   // depth proxy: distinct lot cars swept by the straight exit path
   const blk=new Set();
   for(let s2=1;s2<Math.max(lv.cols,lv.rows);s2++){let done=true;
    for(let j=0;j<fh;j++)for(let i=0;i<fw;i++){const nx=x+i+dx*s2,ny=y+j+dy*s2;
     if(nx<0||ny<0||nx>=lv.cols||ny>=lv.rows)continue;done=false;
     const id=occ[ny*lv.cols+nx];if(id>=0)blk.add(id)}
    if(done)break}
   let open=0;
   for(let j=0;j<fh;j++)for(let i=0;i<fw;i++){const cx=x+i,cy=y+j;
    if(cx+1<lv.cols&&occ[cy*lv.cols+cx+1]<0)open++;if(cx>0&&occ[cy*lv.cols+cx-1]<0)open++;
    if(cy+1<lv.rows&&occ[(cy+1)*lv.cols+cx]<0)open++;if(cy>0&&occ[(cy-1)*lv.cols+cx]<0)open++}
   cheap.push({c,proxy:blk.size,open})}}
 if(!cheap.length)return null;
 cheap.sort((a,b)=>(Math.abs(a.proxy-target)-Math.abs(b.proxy-target))||(b.open-a.open)||(rng()-.5));
 let best=null;
 for(const cand2 of cheap.slice(0,10)){
  const all=lotCars.concat([cand2.c]),n=all.length,ciOf=n-1,ctx={cache:new Map()};
  let mask=(1<<n)-1,depth=-1,round=0,drained=false,rootExit=-1;
  while(mask){const ex=jamExitable(ctx,all,mask,lv.cols,lv.rows);if(!ex.length)break;
   if(round===0)rootExit=ex.length;
   if(depth<0&&ex.includes(ciOf))depth=round;
   for(const i of ex)mask&=~(1<<i);round++;if(!mask)drained=true}
  if(!drained||depth<0)continue;
  // tangle steering: prefer placements that leave the whole lot
  // with about the phase's exitable-car count — that count, not
  // speed, is what tightens as the run goes on
  const score=-Math.abs(depth-target)*30+cand2.open*2+rng()*6-(exitTarget!==undefined&&rootExit>=0?Math.abs(rootExit-exitTarget)*10:0);
  if(!best||score>best.score)best={car:cand2.c,score,depth}}
 return best?best.car:null}


// ===== Jam Out: groups (the line is primary) =====
// A group is one car's riders, appended to the line as a block.
// The line always holds every lot car's group plus JAM_LOOK
// lookahead groups; a car enters the lot only after its group
// exists in full (the doc's 100% rule holds by construction, and
// the entering car comes from the front of the line, so the 60%
// within-24 rule holds for every entry too).
function jamLookahead(){let n=0;for(const g of END.jq)if(!g.car&&g.left>0)n++;return n}
function jamAppendGroup(spec){
 // pending split tails join the back of the line before the new
 // group, so a tail always lands behind everything already lined up
 for(const t of END.pendingTail.splice(0))jamMintBlock(t.gi,t.colors);
 const gi=END.jq.length,g={spec,left:spec.cap,car:null,entered:false};
 END.jq.push(g);
 jamMintBlock(gi,jamBlock1(spec));
 const b2=jamBlock2(spec);
 if(b2.length)END.pendingTail.push({gi,colors:b2});
 return g}
function jamEnterNext(){
 const g=END.jq.find(g2=>!g2.car&&g2.left>0);if(!g)return false;
 jamFlushTail(END.jq.indexOf(g)); // 100% rule: both split blocks exist before the car appears
 const P=jamPhase(),target=P.d0+Math.floor(END.rng()*(P.d1-P.d0+1));
 // entry certification: the placement generation approved was
 // tentative; the REAL entry re-verifies the live board and, of
 // up to 4 placements, takes the one leaving the most workable
 // moves (before Car 40 it must leave at least 2 when any
 // placement can) — this is what keeps the doc's low-move rule
 // true in live play, not just at generation time
 let placed=null,bestSurv=-1;
 const want=END.gone<40?2:1;
 for(let t=0;t<4;t++){
  const cand=jamPlace(g.spec,target,JAM_EXIT_T[END.phaseIdx]);
  if(!cand)break;
  if(t===0)placed=cand;
  const base=jamSnapshot();
  base.cars.push({b:null,x:cand.x,y:cand.y,dir:cand.dir,len:cand.len,h:cand.h||0,color:g.spec.color,sc:g.spec.sc,cap:g.spec.cap,loc:'lot',slotPos:-1,needA:0,needB:0});
  const sol=jamSolve(base,{goal:'all',cap:1500});
  if(sol.survivors.length>bestSurv){bestSurv=sol.survivors.length;placed=cand}
  if(sol.win&&sol.survivors.length>=want)break}
 if(!placed)return false;
 const b={...placed,id:buses.length,st:'lot',load:0,res:0,res2:0,load2:0,bump:null,waveCar:0,endLate:0,dropWait:0,jamGroup:END.jq.indexOf(g)};
 b.sz=boardSize(b);
 buses.push(b);cellsOf(b).forEach(([x,y])=>{occ[y*lv.cols+x]=b.id});
 g.car=b;g.entered=true;
 // visual drive-in from the park edge when a route exists
 try{const rt=endArrivalRoute(b);if(rt&&rt.pts&&rt.pts.length>1){b.drv=1;b.drvRt=rt;b.drvT=0;b.drvDur=clamp(rt.tot/165,1.5,4.4);
  const ap=arrivalPose(b,rt);b.px=ap[0];b.py=ap[1];b.ph=ap[2]}}catch(e){}
 fx.push({k:'ring',x:200,y:L.boardTop+8,t:0,life:.45,c:'#ffffff'});
 return true}
function jamPeelGroups(carObjs,groups){
 // fallback line order: groups sorted by their car's peel round
 const n=carObjs.length,ctx={cache:new Map()};let mask=(1<<n)-1;const roundOf=new Array(n).fill(99);let round=0;
 while(mask){const ex=jamExitable(ctx,carObjs,mask,lv.cols,lv.rows);if(!ex.length)break;
  for(const i of ex){roundOf[i]=round;mask&=~(1<<i)}round++}
 return groups.slice().sort((a,b)=>{
  const ra=a.car?roundOf[carObjs.indexOf(a.car)]:90,rb=b.car?roundOf[carObjs.indexOf(b.car)]:90;
  return ra-rb})}
function jamBuildInitial(){
 const rng=END.rng;END.phaseIdx=0;END.lv=1;
 // exactly JAM_LOT+JAM_LOOK groups inside the opening budget:
 // pick the natural mix first, then downgrade the largest
 // vehicles until the total fits (never drop a group)
 const specs=[];
 for(let i=0;i<JAM_LOT+JAM_LOOK;i++)specs.push(jamPickSpec(rng));
 let demand=specs.reduce((n,s)=>n+s.cap,0);
 while(demand>124){let bi=-1;
  for(let i=0;i<specs.length;i++)if(specs[i].len>4&&(bi<0||specs[i].len>specs[bi].len))bi=i;
  if(bi<0)break;
  const s=specs[bi],s2={len:s.len-1,color:s.color};if(s.sc!==undefined)s2.sc=s.sc;s2.cap=capOf(s2);
  demand-=s.cap-s2.cap;specs[bi]=s2}
 const occSave=occ.slice();
 const placeAll=targets=>{const out=[];
  for(let i=0;i<Math.min(JAM_LOT,specs.length);i++){
   const c=jamPlace(specs[i],targets[i%targets.length],5);if(!c)break;
   const b={...c,id:buses.length,st:'lot',load:0,res:0,res2:0,load2:0,bump:null,waveCar:0,endLate:0,dropWait:0};
   b.sz=boardSize(b);buses.push(b);cellsOf(b).forEach(([x,y])=>{occ[y*lv.cols+x]=b.id});out.push(b)}
  return out};
 let placed=placeAll([0,0,1,0,1,0,2,1,0]);
 // the phase-1 screen needs at least 4 tappable cars; if this
 // placement came out deep, scrap it and re-place shallow
 if(placed.length>=7&&jamExitable({cache:new Map()},placed,(1<<placed.length)-1,lv.cols,lv.rows).length<4){
  for(const b of placed){const ix=buses.indexOf(b);if(ix>=0)buses.splice(ix,1)}
  for(let i=0;i<occ.length;i++)occ[i]=occSave[i];buses.forEach((b,i)=>b.id=i);
  placed=placeAll([0,0,0,1,0,1,0,1,0])}
 const groups=specs.map((s,i)=>({spec:s,left:s.cap,car:i<placed.length?placed[i]:null,entered:i<placed.length}));
 // solver-chosen line order: workable first moves inside the
 // phase-1 band (5-7) with at least 5 departures reachable
 // exitable count is a property of the placement alone (same for
 // every line order): the phase-1 screen wants 4-6 tappable cars
 const exit0=placed.length?jamExitable({cache:new Map()},placed,(1<<placed.length)-1,lv.cols,lv.rows).length:0;
 END.openExit=exit0;
 // line order is the opening's trap structure: groups of DEEP
 // lot cars go first (their riders reach the ring early), groups
 // of shallow, tappable cars go last — so a tappable car bayed
 // carelessly clogs its bay for a long while, and the ring can
 // jam with front colors whose cars are still blocked in the
 // lot. Orders are scored by full-drain winnability and the
 // phase-1 workable band; random orders compete too.
 const peelR={};{const ctx={cache:new Map()};let mask=(1<<placed.length)-1,round=0;
  while(mask){const ex=jamExitable(ctx,placed,mask,lv.cols,lv.rows);if(!ex.length)break;
   for(const i of ex){peelR[i]=round;mask&=~(1<<i)}round++}}
 const depthOf=g=>g.car?peelR[placed.indexOf(g.car)]:50;
 const revPeel=groups.slice().sort((a,b)=>depthOf(b)-depthOf(a));
 let bestOrder=null,bestScore=-1e9;
 for(let t=0;t<12;t++){
  let ord;
  if(t===0)ord=revPeel;
  else if(t<5){ord=revPeel.slice(); // adjacent-swap variants of reverse peel
   for(let s2=0;s2<3;s2++){const i=Math.floor(rng()*(ord.length-1));const tmp=ord[i];ord[i]=ord[i+1];ord[i+1]=tmp}}
  else ord=shuffle(rng,groups.slice());
  const line=[];for(const g of ord)line.push(...jamBlock1(g.spec));
  for(const g of ord)line.push(...jamBlock2(g.spec));
  const sol2=jamSolve(jamSnapFromCars(placed,line),{goal:'all',cap:1800});
  const surv2=sol2.survivors.length;
  const sc=sol2.win?(surv2>=4&&surv2<=7?1000+surv2:500-Math.abs(surv2-5)*30):surv2*10;
  if(sc>bestScore){bestScore=sc;bestOrder=ord}
  if(sol2.win&&surv2>=4&&surv2<=7)break}
 if(!bestOrder||bestScore<500)bestOrder=jamPeelGroups(placed,groups);
 END.jq=bestOrder;END.qGroups=END.jq;
 END.jq.forEach((g,gi)=>{if(g.car)g.car.jamGroup=gi});
 // opening riders join the line directly (campaign-style feeder
 // queue, see jamMintBlock); the march-in presim in startEndless
 // then walks them down the road and into the loop before GO
 END.jq.forEach((g,gi)=>jamMintBlock(gi,jamBlock1(g.spec)));
 END.jq.forEach((g,gi)=>{const b2=jamBlock2(g.spec);if(b2.length)END.pendingTail.push({gi,colors:b2})});
 for(const t2 of END.pendingTail.splice(0))jamMintBlock(t2.gi,t2.colors)}

// ===== Jam Out: verified generation (one bounded solve per car) =====
// Generation runs SLICED (doc budget): one candidate per step,
// steps spread across ticks during play, one shared 5,000-node
// budget per incoming car. jamGenStep does a single candidate;
// jamGenGroup loops steps synchronously (tests/tools only).
function jamGenState(){return END.genState||null}
function jamGenStep(){
 if(jamLookahead()>=JAM_LOOK){END.genState=null;return true}
 let gs=END.genState;
 if(!gs){
  // early rescue ONLY (doc): before Car 15, if all four bays are
  // stuck, the next group is forced toward a stuck bay car's color.
  // After Car 15 generation never rescues — a starved bay car is
  // the player's mistake to live with (or tow).
  const needCols=[];let bayCars=0,boardCars=0;
  for(const b of buses){if(b.st==='park')bayCars++;if(b.st==='lot'||b.st==='park'||b.st==='drive')boardCars++}
  if(END.gone<15&&bayCars>=4&&END.stuckSet.size>=4){
   for(const id of END.stuckSet){const b=buses[id];if(!b||b.st!=='park')continue;
    const resA=(b.res||0)-(b.res2||0);
    if((b.sc!==undefined?b.cap/2:b.cap)-resA>0)needCols.push(b.color);
    if(b.sc!==undefined&&b.cap/2-(b.res2||0)>0)needCols.push(b.sc)}}
  const P=jamPhase();
  // the workable floor can never demand more moves than the board
  // has cars: on a thin board a floor of 2 makes generation
  // impossible and the lot starves (the lowMoves ratchet included)
  const floorEff=Math.min(Math.max(P.floor,END.lowMoves>=2?2:0),Math.max(1,boardCars+1));
  gs=END.genState={tries:0,best:null,budget:{left:5000},needCols,floorEff,boardCars,P}}
 const t=gs.tries++;
 const force=t<4&&gs.needCols.length?gs.needCols[t%gs.needCols.length]:undefined;
 let spec=jamPickSpec(END.rng,force);spec=jamShrink(spec,jamDemand());
 let done=false;
 if(jamDemand()+spec.cap<=JAM_ALIVE){
  const extra=jamBlock1(spec);for(const tt of END.pendingTail)extra.push(...tt.colors);extra.push(...jamBlock2(spec));
  // the check is "after this car ENTERS with its riders, does the
  // whole board stay drainable?" — so the candidate car itself
  // (tentatively placed) belongs in the snapshot; without it a
  // thinning board can never approve a group again
  const snap=jamSnapshot(extra);
  const placedC=jamPlace(spec,gs.P.d0+Math.floor(END.rng()*(gs.P.d1-gs.P.d0+1)),JAM_EXIT_T[END.phaseIdx]);
  if(placedC)snap.cars.push({b:null,x:placedC.x,y:placedC.y,dir:placedC.dir,len:placedC.len,h:placedC.h||0,color:spec.color,sc:spec.sc,cap:spec.cap,loc:'lot',slotPos:-1,needA:0,needB:0});
  // certification is FULL DRAIN of the board (every car departs):
  // a first baying is workable only if the whole board stays
  // drainable after it, so the band [w0,w1] guarantees real traps
  // among the exitable cars — that is what kills random tapping.
  // On the biggest late boards the search can cap out; then the
  // candidate falls back to a 3-departure certification rather
  // than starving generation (noted in the gate report).
  let sol=jamSolve(snap,{goal:'all',cap:2600,budget:gs.budget});
  if(sol.capped&&!sol.win)sol=jamSolve(snap,{goal:Math.min(3,snap.cars.length),cap:1200,budget:{left:1200}});
  const surv=sol.survivors.length;
  if(sol.win&&surv>=gs.floorEff&&surv>=gs.P.w0&&surv<=gs.P.w1){jamAppendGroup(spec);jamNoteWork(surv,gs.boardCars,sol.capped);END.genState=null;return true}
  if(sol.win&&surv>=gs.floorEff){const d=Math.abs(surv-Math.min(gs.P.w1,Math.max(gs.P.w0,surv)));
   if(!gs.best||d<gs.best.d)gs.best={spec,surv,d,capped:sol.capped}}}
 if(t+1>=6||gs.budget.left<=0)done=true;
 if(done){END.genState=null;
  if(gs.best){jamAppendGroup(gs.best.spec);jamNoteWork(gs.best.surv,gs.boardCars,gs.best.capped);return true}
  return false}
 return false}
function jamGenGroup(){let guard=0;
 while(jamLookahead()<JAM_LOOK&&guard++<8){if(jamGenStep())return true;if(!END.genState)return false}
 return jamLookahead()>=JAM_LOOK}
function jamNoteWork(surv,boardCars,capped){END.lastWork=surv;
 // the low-move streak only counts boards rich enough to offer
 // moves; a 1-2 car board is thin, not badly played. A capped
 // solve undercounts survivors, so it never feeds the streak.
 if(boardCars>=4&&!capped){if(surv<=1)END.lowMoves++;else END.lowMoves=0}}

// ===== Jam Out: run start / HUD =====
function startEndless(seedOpt){ensureAudio();sfx('ui');
 const keepScene=scene;
 const keepEndlessLevel=save.level>=120;
 END.seed=seedOpt!==undefined&&seedOpt!==null?seedOpt:(globalThis.__endSeed!==undefined?globalThis.__endSeed:(Date.now()^Math.floor(Math.random()*1e9))>>>0);
 END.rng=mulberry32(hashStr('endless:'+END.seed));
 const base=genLevel(120);
 // the board is the campaign board, unmodified (J, Dec 24): the lot
 // fit is campaign fitLot and the loop is sized by ovalTarget from
 // the scaffold level's real queue length, so both match the single
 // player level this board comes from. The clean board below keeps
 // queue:[] (Jam Out mints its own line), so the count is carried
 // on END for fitOval to read.
 END.scaffoldQ=base.queue.length;
 // hard stays the scaffold's own (J, Dec 24): it selects the loop's
 // arch curve in loopPt, so clearing it changed the loop's shape.
 // The arch mechanic itself stays off — arches:[] below is its data.
 const clean={...base,n:120,buses:[],gars:[],bars:[],split:false,arches:[],super:false,tilt:false,beach:false,letter:null,
  feats:{gar:0,belt:0,hid:0,turn:0,bar:0,limo:0,split:false,tilt:false,lock:0,grp:0,lug:0,paint:0,tan:0,lt:0,heavy:0,ferry:0,gates:0},
  queue:[]};
 END.palette=shuffle(END.rng,[0,1,2,3,4,5,6,7,8,9,10]);
 END.on=true;END.jamOut=true;END.score=0;END.gone=0;END.lv=1;END.next=[];END.grace=0;END.over=false;END.seen=new Set();END.seenBay=new Set();END.drops=[];
 END.phase='play';
 END.jam=0;END.refill=0;END.dropCapped=0;END.lastDrop=null;END.runT=0;END.walkMul=1;END.genMs=0;END.relaxed=false;END.qGroups=null;
 END.jq=[];END.pendingTail=[];END.pool=[];END.poolT=0;END.streak=0;END.bestStreak=0;END.perfects=0;END.depSeq=0;END.rescues=2;END.rescueMode=false;END.deadT=0;END.deadSig='';END.deadAt=0;END.deadWin=true;END.deadSince=-1;
 END.coinsEarned=0;END.ridersOut=0;END.genPending=0;END.genAt=0;END.genState=null;END.phaseIdx=0;END.pulse=null;END.stuckSet=new Set();END.lowMoves=0;END.lastWork=0;END.jamSym=false;END.entryT=0;
 END.colFrom=END.colCur=END.colDraw=JAM_PHASES[0].sky;END.colT=1;END.hudKey=null;END.hudPct=null;
 started=true;$('title').hidden=true;closeModal();startLevel(120,{endless:1,board:clean});endClampJit();
 END.fi=feeders.findIndex(f=>f.side>0);if(END.fi<0)END.fi=feeders.length-1;
 if(keepScene){scene=keepScene;bg=null;wxInit()}
 anaRun=null;objRun=null;reqRun=null;mastRun=null;
 if(keepEndlessLevel&&save.level<120)save.level=120;
 $('bar').style.display='none';
 jamBuildInitial();
 // open formed, like a campaign level: fast-forward the march-in
 // off screen (the same presim startLevel runs for its queue), so
 // at GO the line already stands inside the loop instead of
 // streaming in from the road while the player watches
 if(!globalThis.__noPresim){const st=state;state='presim';let t=0,lastN=-1,quiet=0;const PD=1/15;
  while(t<60&&quiet<3){jamDrip(PD);updateCrowd(PD);t+=PD;if(ringN!==lastN){lastN=ringN;quiet=0}else quiet+=PD}
  state=st;crowdGather(0)}
 toast('∞ Endless',1400);endHud()}
function endHud(){if(!END.on)return;
 const hud=$('hud');if(hud&&hud.classList)hud.classList.add('endless');
 if($('lvl').textContent!=='∞'){$('lvl').textContent='∞';$('lvl').setAttribute('aria-label','Endless, Jam Out')}
 $('lvl').style.transform='';
 const best=endJamBest();
 const nx=END.jq.find(g=>!g.car&&g.left>0);
 const key=[END.gone,END.score,END.streak,best?best.cars:0,nx?END.jq.indexOf(nx):-1,END.stuckSet.size,END.rescueMode?1:0].join(':');
 if(END.hudKey!==key){END.hudKey=key;
  const m=$('mast');
  const mastTxt='🚗 '+END.gone+' · ⭐ '+END.score.toLocaleString()+(END.streak>=2?' · 🔥 '+END.streak:'')+(best&&best.cars>END.gone?' · 🎯 '+best.cars:'');
  m.hidden=false;m.textContent=mastTxt;m.setAttribute('aria-label','Cars out '+END.gone+', score '+END.score);
  const w=$('wave');
  if(nx){const sym=symOn(),GLYPH=['●','■','▲','◆','★','✚','♥','⬢','☾','◎'];
   const chip=(c,px,op)=>'<span style="display:inline-block;width:'+px+'px;height:'+px+'px;border-radius:3px;background:'+COL[c].c+';vertical-align:-1px'+(op?';opacity:.65':'')+(sym?';color:#fff;font-size:8px;line-height:'+px+'px;text-align:center':'')+'">'+(sym?(GLYPH[c]||''):'')+'</span>';
   w.hidden=false;w.innerHTML=chip(nx.spec.color,12,0)+(nx.spec.sc!==undefined?chip(nx.spec.sc,12,0):'')+' '+nx.spec.cap+' →';
   w.setAttribute('aria-label','Next car '+nx.spec.cap+' riders');w.style.background=''}
  else w.hidden=true;
  const pips=$('pips');
  if(pips&&pips.children){pips.style.display='flex';const stuckN=END.stuckSet.size;
   for(let i=0;i<pips.children.length;i++){const on=i<stuckN;pips.children[i].className=on?(END.rescueMode?'on rescue':'on'):''}}}
 const o=$('obj');if(o)o.hidden=true;const rq=$('req');if(rq)rq.hidden=true;const rb=$('reliefBtn');if(rb)rb.hidden=true}

// ===== Jam Out: departures, tick, deadlock =====
function jamAfterDeparture(towed){
 // entry itself runs only through the tick's lot-count retry:
 // a departure-time entry plus the retry entry would compensate
 // the same baying twice and push the lot past JAM_LOT
 if(jamLookahead()<JAM_LOOK){END.genPending=Math.min(2,END.genPending+1);END.genAt=END.runT+0.4}
 if(!towed){const snap=jamSnapshot(),sol=jamSolve(snap,{goal:'all',cap:1500});
  END.lastWork=sol.survivors.length;
  // the low-move streak counts DECISION boards: the refilled lot
  // the player is actually looking at. A post-departure board
  // with a hole (entry still driving in) is transient, a thin
  // board is not badly played, and a capped solve undercounts
  // survivors — none of those feed the streak.
  const lotN=snap.cars.reduce((n,c)=>n+(c.loc==='lot'?1:0),0);
  if(lotN>=JAM_LOT&&!sol.capped){if(sol.survivors.length<=1)END.lowMoves++;else END.lowMoves=0}}}
function jamDepartureScan(){
 for(const b of buses)if(b.st==='park'&&!END.seenBay.has(b.id)){END.seenBay.add(b.id);b.jamWaited=false}
 for(const b of buses){
  if(END.seen.has(b.id))continue;
  if(!((b.st==='leave'||b.st==='gone')&&b.load>=b.cap))continue;
  END.seen.add(b.id);
  if(b.towed){jamAfterDeparture(true);continue}
  END.gone++;END.depSeq++;END.ridersOut+=b.cap;END.score+=25;
  if(!b.jamWaited){END.perfects++;END.streak++;if(END.streak>END.bestStreak)END.bestStreak=END.streak;
   END.score+=100+5*b.cap+Math.min(100,20*END.streak);END.coinsEarned+=2}
  else END.streak=0;
  for(const o of buses)if(o.st==='park'&&o.id!==b.id)o.jamWaited=true;
  const M=JAM_MILES[END.gone];
  if(M){END.coinsEarned+=M.coins;fx.push({k:'bigtext',txt:M.name,x:200,y:150,t:0,life:1.4,big:1})}
  const pi=jamPhaseIdx(END.gone);
  if(pi!==END.phaseIdx){END.phaseIdx=pi;END.lv=pi+1;END.colFrom=END.colDraw;END.colCur=JAM_PHASES[pi].sky;END.colT=0}
  jamAfterDeparture(false)}
 endHud()}
function jamRefreshStuck(){
 // reachable supply: the ring plus only as much of the line as
 // can still enter the ring — a bay car whose riders sit deeper
 // than that behind an undrainable ring can no longer fill
 const supply={};
 for(const q of ring)if(q)supply[q.c]=(supply[q.c]||0)+1;
 const fr=[];for(const F of feeders)for(const q of F.q)fr.push(q);
 fr.sort((a,b)=>a.seq-b.seq);
 const room=Math.max(0,jamRingCap()-ringN);let added=0;
 for(const q of fr){if(added>=room)break;supply[q.c]=(supply[q.c]||0)+1;added++}
 if(added<room)for(const d of DROPS)if(d.riders)for(const q of d.riders){if(added>=room)break;supply[q.c]=(supply[q.c]||0)+1;added++}
 const stuck=new Set();
 for(const b of buses){if(b.st!=='park')continue;
  const resA=(b.res||0)-(b.res2||0),resB=b.res2||0;
  const needA=(b.sc!==undefined?b.cap/2:b.cap)-resA,needB=b.sc!==undefined?b.cap/2-resB:0;
  if(needA>(supply[b.color]||0)||(b.sc!==undefined&&needB>(supply[b.sc]||0)))stuck.add(b.id)}
 END.stuckSet=stuck}
function jamQuiet(){
 for(const d of DROPS)if(d.phase>=0||(d.riders&&d.riders.length))return false;
 if(jumpers.length)return false;
 for(const b of buses){
  if(b.st==='drive'||b.st==='back'||b.st==='leave')return false;
  if(b.st==='park'&&b.load>=b.cap)return false}
 for(const F of feeders)for(const q of F.q)if(q.wk!==undefined)return false;
 if(END.pool&&END.pool.length)return false; // riders still arriving: not quiet (the walker rule, pool form)
 return true}
function jamSig(){
 const lot=[],bay=[];
 for(const b of buses){
  if(b.st==='lot')lot.push(b.id);
  else if(b.st==='park')bay.push(b.id+':'+((b.res||0)-(b.res2||0))+':'+(b.res2||0))}
 let s=lot.sort((a,b)=>a-b).join(',')+'|'+bay.sort().join(',');
 for(const g of END.jq)s+='|'+g.left;
 return s}
function endlessTick(dt){if(!END.on||END.over)return;END.runT+=dt;
 if(END.colT<1){END.colT=Math.min(1,END.colT+dt/6);END.colDraw=mixHex(END.colFrom,END.colCur,END.colT)}
 dropTick(dt);
 jamDrip(dt);
 jamDepartureScan();
 if(END.genPending>0&&END.runT>=END.genAt){
  const t0=typeof performance!=='undefined'&&performance.now?performance.now():0;
  if(jamGenStep())END.genPending--;
  const ms=(typeof performance!=='undefined'&&performance.now?performance.now():0)-t0;
  if(ms>END.genMs)END.genMs=ms;
  // one candidate per step, steps a breath apart; a finished
  // failure (no state left) backs off before the next sweep
  END.genAt=END.runT+(END.genState?0.05:1.2)}
 if(jamLookahead()<JAM_LOOK&&END.genPending===0){END.genPending=1;END.genAt=END.runT+0.2}
 END.entryT+=dt;
 if(END.entryT>0.3){END.entryT=0;
  let lotN=0;for(const b of buses)if(b.st==='lot')lotN++;
  if(lotN<JAM_LOT)jamEnterNext()}
 jamRefreshStuck();
 if(END.pulse&&END.runT>END.pulse.until)END.pulse=null;
 endHud()}
function endlessCheck(){if(!END.on||END.over||END.phase!=='play')return;
 if(END.rescueMode)return;
 if(!jamQuiet()){END.deadT=0;END.deadSig='';END.deadSince=-1;return}
 const sig=jamSig();
 if(sig!==END.deadSig||END.runT-END.deadAt>0.5){
  END.deadSig=sig;END.deadAt=END.runT;
  END.deadWin=jamSolve(jamSnapshot(),{goal:1,cap:5000}).win}
 // the doc's deadlock is exact: ALL FOUR bays hold cars. With a
 // bay free the player can still act (bay a lot car, free lot
 // space, take an entry) — a solver-dead board is not over yet.
 let baysFull=true,bayCars=0;
 for(let i=1;i<slots.length;i++){if(slots[i].k!=='open')continue;
  if(slots[i].bus>=0)bayCars++;else baysFull=false}
 if(!END.deadWin&&baysFull&&bayCars>=4){
  if(END.deadSince<0)END.deadSince=END.runT;
  if(END.runT-END.deadSince>1){
   if(END.rescues>0){END.rescueMode=true;END.deadSince=-1;sfx('blocked');buzz('blocked');endHud()}
   else endOver('Run Over')}}
 else END.deadSince=-1}

// ===== Jam Out: deadlock presentation (visual only, no words) =====
function endJamOverlay(){if(!END.on||!END.jamOut||END.over||typeof ctx==='undefined'||!ctx)return;
 const t=time;
 for(const id of END.stuckSet){const b=buses[id];if(!b||b.st!=='park')continue;
  const[cx,cy]=parkCenter(b);const[bl,bw]=vehDrawSize(b,...boardSize(b));
  const pulse=END.rescueMode?.65+.35*Math.sin(t*6):1;
  ctx.save();ctx.globalAlpha=.28*pulse;ctx.fillStyle='#14161f';rr(cx-bl/2-3,cy-bw/2-3,bl+6,bw+6,8);ctx.fill();
  ctx.globalAlpha=.9;ctx.lineWidth=3;ctx.strokeStyle='#14161f';rr(cx-bl/2-3,cy-bw/2-3,bl+6,bw+6,8);ctx.stroke();ctx.restore()}
 if(END.pulse&&END.runT<=END.pulse.until){const b=buses[END.pulse.carId];
  const on=Math.sin((END.runT-END.pulse.t0)*Math.PI*4)>0;
  if(on&&b&&b.st==='lot'){const[cx,cy]=busCenter(b);const[bl,bw]=vehDrawSize(b,...boardSize(b));
   ctx.save();ctx.globalAlpha=.45;ctx.fillStyle='#14161f';rr(cx-bl/2-3,cy-bw/2-3,bl+6,bw+6,8);ctx.fill();ctx.restore()}
  const fi=slots.findIndex((s,i)=>i>0&&s.k==='open'&&s.bus<0);
  if(on&&fi>0){const[cx,cy]=slotCenter(fi);
   ctx.save();ctx.globalAlpha=.55;ctx.strokeStyle='#14161f';ctx.lineWidth=3;rr(cx-24,cy-30,48,60,8);ctx.stroke();ctx.restore()}}}

// ===== Jam Out: tap hooks (called from busTap / pointer handler) =====
// Layer 3: with 3 bays stuck, a tap that would stick the 4th bay
// pulses the car and the last bay dark twice; a second tap on the
// same car inside the window confirms the move.
function jamWarnTap(b){
 if(!END.on||!END.jamOut||END.over||END.rescueMode)return false;
 if(END.stuckSet.size<3)return false;
 if(END.pulse&&END.pulse.carId===b.id&&END.runT<=END.pulse.until)return false;
 const snap=jamSnapshot();
 const ci=snap.cars.findIndex(c=>c.b===b);if(ci<0||snap.cars[ci].loc!=='lot')return false;
 const freePos=[0,1,2,3].find(p=>!snap.cars.some(c=>c.loc==='bay'&&c.slotPos===p));
 if(freePos===undefined)return false;
 snap.cars[ci].loc='bay';snap.cars[ci].slotPos=freePos;
 snap.cars[ci].needA=b.sc!==undefined?b.cap/2:b.cap;snap.cars[ci].needB=b.sc!==undefined?b.cap/2:0;
 if(jamSolve(snap,{goal:1,cap:2000}).win)return false;
 END.pulse={carId:b.id,t0:END.runT,until:END.runT+1.6};
 sfx('blocked');buzz('blocked');return true}
// Rescue: with a confirmed deadlock and rescues left, tapping a
// stuck bay car tows it (departs unfilled, no credit) and frees
// its bay. Returns true when the tap was consumed.
function jamTowTap(b){
 if(!END.on||!END.jamOut||END.over||!END.rescueMode)return false;
 if(!b||b.st!=='park')return false;
 if(END.stuckSet.size&&!END.stuckSet.has(b.id))return false;
 if(b.slot!==undefined&&slots[b.slot]&&slots[b.slot].bus===b.id)slots[b.slot].bus=-1;
 if(b.slot2!==undefined&&slots[b.slot2]&&slots[b.slot2].bus===b.id)slots[b.slot2].bus=-1;
 b.towed=1;b.load=b.cap;b.res=b.cap;
 if(b.sc!==undefined){b.load2=b.cap/2;b.res2=b.cap/2}
 b.wait=0;END.rescues--;END.rescueMode=false;END.deadSince=-1;END.deadSig='';
 sfx('lift');buzz('tap');endHud();return true}
// END.on tap gate for the ring: Jam Out feeds the ring FIFO from
// the single line, capped so the drawn+animated budget holds.
function endGroupActive(gi){return ringN<jamRingCap()}
function endNoteBoard(q){if(!END.on||!END.jamOut||q.wg===undefined)return;
 const g=END.jq[q.wg];if(g&&g.left>0)g.left--;
 END.score+=10}

// ===== Bus drop-off (J, Dec 23): campaign waves + Endless arrivals =====
// Presentation only: generation, wave timing (wt), rider counts/colors/
// groups, feeder assignment and queue order are exactly as before; no
// level RNG is consumed and nothing is saved. A long coach drives in
// from the right along the south lane below the bays (its body never
// crosses a bay, a parking spot, a parked car, the queue or the crowd),
// their queue line, the coach exits left along the same lane, and only
// then does the arrival car drive in and park on a route that avoids
// every parked car / garage / barrier (campArrivalRoute). If no
// avoiding route exists when the coach leaves, the car waits
// off-board (dropWaitTick) and drives in once one opens; it never
// pops into its spot during play. Only motion-off players get the
// in-place pop (DROP_STATS.fallback): no drive-in exists for them.
let DROPS=[];const DROP_STATS={routed:0,fallback:0,buses:0,held:0};
// Cars held off-board until a route opens. A held car keeps
// dropWait=1: undrawn, untappable, spot cells reserved, checkEnd
// busy — exactly as during the coach ride, only longer.
let DROP_WAIT=[];let dropWaitBeat=0;
const DROP_X=343;
const LANE_X=175.5; 
function dropRiderObjs(b,riders){
 // endless riders are minted here; campaign riders arrive pre-made with
 // their feeder (fi), group (g) and luggage tags intact
 if(riders)return riders;
 const fi=feeders.findIndex(f=>f.side>0);
 if(!END.on){const out=[];for(let k=0;k<b.cap;k++)out.push({c:b.color,fi,j:END.rng(),mv:0});return out}
 // Jam Out: a drop always carries its group's riders pre-made
 // (passed in above, returned untouched). This fallback mints one
 // plain color group and is unreachable in Jam Out.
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
function routeInCar(b,rt){b.dropWait=0;b.drvRt=rt;b.drvDur=clamp(rt.tot/205,1.15,3.4);b.drv=1;b.hd=Math.PI;
 const p0=arrivalPose(b);b.px=p0.x;b.py=p0.y;DROP_STATS.routed++}
function dropPopIn(b){ // motion-off placement only: no drive-in exists to wait for
 b.dropWait=0;b.drvRt=null;b.drv=0;b.pop=0;b.hd=hAng(b);DROP_STATS.fallback++;
 const[cx,cy]=busCenter(b);b.px=cx;b.py=cy;
 fx.push({k:'ring',x:cx,y:cy,t:0,life:.45,c:'#7db4ff'});refreshLot()}
function dropReleaseCar(d){
 const b=d.b;d.carPark=1;
 if(b.endLate){b.endLate=0;
  if(buses.includes(b)){cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id);refreshLot()}}
 if(d.preRouted){b.dropWait=0;b.drv=1;if(b.drvRt)DROP_STATS.routed++;return}
 const rt=motionStill()?null:campArrivalRoute(b);
 if(rt)routeInCar(b,rt);
 else if(motionStill())dropPopIn(b);
 else{ // no route yet: hold off-board and drive in when one opens
  b.dropWait=1;b.drv=1;DROP_STATS.held++;
  if(!DROP_WAIT.some(w=>w.b===b))DROP_WAIT.push({b,st:null})}
 refreshLot()}
// Held cars retry on a slow beat, one per beat round-robin, with a
// deeper A* sliced across beats so play never hitches. A search
// snapshot is kept until it resolves or the board's obstacle count
// changes (a departure/arrival), and any route found is
// re-validated against the live board before release.
const DROP_BEAT=.35,DEEP_CAP=30000,DEEP_SLICE=800,DEEP_TRIES=6;
function dropWaitTick(dt){
 if(!DROP_WAIT.length)return;
 DROP_WAIT=DROP_WAIT.filter(w=>buses.includes(w.b)&&w.b.st==='lot'&&w.b.dropWait);
 if(!DROP_WAIT.length)return;
 dropWaitBeat-=dt;
 if(dropWaitBeat>0)return;
 dropWaitBeat=DROP_BEAT;
 const w=DROP_WAIT[0],b=w.b,shift=()=>{DROP_WAIT.push(DROP_WAIT.shift())};
 if(motionStill()){DROP_WAIT.shift();dropPopIn(b);return} // motion turned off mid-wait
 if(w.st&&dropObstacles(b).length!==w.st.ctx.obs.length)w.st=null; // board changed under the search
 if(!w.st){
  const ctx=campRouteCtx(b);
  if(!ctx){shift();return} // spot pose blocked right now; cheap recheck next round
  ctx.deep=1;
  const rt=campDubinsTry(ctx,DROP_STARTS());
  if(rt){DROP_WAIT.shift();routeInCar(b,rt);refreshLot();return}
  w.st=campAstarInit(ctx,DROP_STARTS().concat([[110,LH+46,-Math.PI/2],[290,LH+46,-Math.PI/2]]),DEEP_CAP)}
 const r=campAstarStep(w.st,DEEP_SLICE,DEEP_TRIES);
 if(r){ // found against the snapshot: prove it against the live board
  const c=w.st.ctx,obsNow=dropObstacles(b),ri=r.revFrom!==undefined?r.len.indexOf(r.revFrom):-1;
  const ok=!dropPoseHit(c.cx,c.cy,c.endA,c.bl,c.bw,obsNow,-.5)&&dropPathClear(r.pts,c.bl,c.bw,obsNow,.5,ri>=0?ri:undefined,c.endA);
  DROP_WAIT.shift();
  if(ok){routeInCar(b,r);refreshLot()}
  return}
 if(r===null)w.st=null; // exhausted on that board; fresh retry next round
 shift()}
function dropTick(dt){
 dropWaitTick(dt);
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
const DROP_STARTS=()=>[[438,L.laneY+3,Math.PI],[28,LH+46,-Math.PI/2],[372,LH+46,-Math.PI/2],[200,LH+46,-Math.PI/2]];
function campRouteCtx(b){
 if(motionStill())return null;
 const[cx0,cy0]=busCenter(b),cx=cx0+(b.jx||0),cy=cy0+(b.jy||0)-2;
 const endA=hAng(b)+(b.jit||0),[bl,bw]=vehDrawSize(b,...boardSize(b));
 const obs=dropObstacles(b);
 if(dropPoseHit(cx,cy,endA,bl,bw,obs,-.5))return null; // spot itself enclosed/overlapped
 return{b,cx,cy,endA,bl,bw,obs,fx:Math.cos(endA),fy:Math.sin(endA)}}
function campFinish(ctx,pts,revIdx){
 if(!pts||pts.length<2)return null;
 if(!dropPathClear(pts,ctx.bl,ctx.bw,ctx.obs,.5,revIdx,ctx.endA))return null;
 const rt=makeRoute(pts);
 if(revIdx!==undefined&&revIdx>=0)rt.revFrom=rt.len[revIdx];
 return rt}
// cheap first: direct Dubins from each entry, and straight-in /
// reverse-in staging along the car's own axis
function campDubinsTry(ctx,starts){
 const{cx,cy,endA,bl,bw,obs,fx,fy}=ctx;
 for(const[sx,sy,sa]of starts){
  if(dropPoseHit(sx,sy,sa,bl,bw,obs,.5))continue;
  for(const R of[28,40])for(const c of dubinsAll(sx,sy,sa,cx,cy,endA,R).slice(0,3)){
   const rt=campFinish(ctx,c.pts);if(rt)return rt}
  for(const dist of[52,78,108])for(const sgn of[-1,1]){
   const gx=cx+sgn*fx*dist,gy=cy+sgn*fy*dist;
   if(gx<14||gx>386||gy<L.laneY-2||gy>LH+40)continue;
   if(dropPoseHit(gx,gy,endA,bl,bw,obs,.5))continue;
   for(const R of[28,40])for(const c of dubinsAll(sx,sy,sa,gx,gy,endA,R).slice(0,2)){
    const pts=[...c.pts,[cx,cy]];
    const rt=campFinish(ctx,pts,sgn>0?pts.length-2:-1);if(rt)return rt}}}
 return null}
 // A* over (x,y,heading) with car-like arcs, multi-start from the south
 // lane and the bottom/side grass; weaves through genuinely empty lanes.
 // Stateful so dropWaitTick can slice it across beats: campAstarStep
 // returns a route, null (exhausted) or undefined (more slices needed).
 // campArrivalRoute runs it to the standard cap in one call, as before.
function campAstarKey(n){return Math.round(n.x/6)+','+Math.round(n.y/6)+','+(((Math.round(n.a/(Math.PI/8))%16)+16)%16)}
function campAstarInit(ctx,starts,cap){
 const st={ctx,open:[],seen:new Map(),exp:0,cap};
 st.push=n=>{st.open.push(n);let i=st.open.length-1;
  while(i>0){const p=(i-1)>>1;if(st.open[p].f<=st.open[i].f)break;
   [st.open[p],st.open[i]]=[st.open[i],st.open[p]];i=p}};
 for(const[x,y,a]of starts){
  if(dropPoseHit(x,y,a,ctx.bl,ctx.bw,ctx.obs,.5))continue;
  const n={x,y,a,g:0,parent:null};
  n.f=Math.hypot(ctx.cx-x,ctx.cy-y);st.push(n);st.seen.set(campAstarKey(n),0)}
 return st}
function campGoalTry(st,n){
 const{ctx}=st,{cx,cy,endA,bl,bw,obs,fx,fy}=ctx;
 const pts=[];for(let q=n;q;q=q.parent)pts.push([q.x,q.y]);pts.reverse();
 for(const R of[26,38])for(const c of dubinsAll(n.x,n.y,n.a,cx,cy,endA,R).slice(0,3)){
  const rt=campFinish(ctx,[...pts,...c.pts.slice(1)]);if(rt)return rt}
 for(const dist of(ctx.deep?[46,72,108]:[46,72]))for(const sgn of[-1,1]){
  const gx=cx+sgn*fx*dist,gy=cy+sgn*fy*dist;
  if(gx<14||gx>386||gy<L.laneY-2||gy>LH+40)continue;
  if(dropPoseHit(gx,gy,endA,bl,bw,obs,.5))continue;
  for(const R of[26,38])for(const c of dubinsAll(n.x,n.y,n.a,gx,gy,endA,R).slice(0,2)){
   const full=[...pts,...c.pts.slice(1),[cx,cy]];
   const rt=campFinish(ctx,full,sgn>0?full.length-2:-1);if(rt)return rt}}
 return null}
function campAstarStep(st,budget,tries){
 const{ctx}=st,{cx,cy,endA,bl,bw,obs}=ctx,open=st.open;
 const pop=()=>{const top=open[0],last=open.pop();
  if(open.length){open[0]=last;let i=0;
   for(;;){let m=i;const l=2*i+1,r=l+1;
    if(l<open.length&&open[l].f<open[m].f)m=l;
    if(r<open.length&&open[r].f<open[m].f)m=r;
    if(m===i)break;[open[m],open[i]]=[open[i],open[m]];i=m}}
  return top};
 let used=0,gt=0;
 while(open.length&&st.exp<st.cap){
  if(used>=budget||gt>=(tries||Infinity))return undefined;
  const n=pop();st.exp++;used++;
  const dg=Math.hypot(cx-n.x,cy-n.y),da=Math.abs(wrapA(endA-n.a));
  if(dg<88&&(da<1.25||dg<55)&&(st.exp%(ctx.deep?2:3)===0||dg<40)){gt++;const rt=campGoalTry(st,n);if(rt)return rt}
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
   const kk=campAstarKey(node);
   if(st.seen.has(kk)&&st.seen.get(kk)<=node.g)continue;
   st.seen.set(kk,node.g);st.push(node)}}
 return null}
function campArrivalRoute(b){
 const ctx=campRouteCtx(b);if(!ctx)return null;
 const starts=DROP_STARTS();
 const rt=campDubinsTry(ctx,starts);if(rt)return rt;
 return campAstarStep(campAstarInit(ctx,starts,3600),Infinity)||null}

// ===== Jam Out bests: NEW side key parkle2.endv5 =====
// Whole tuple from the best-Cars-Out run (never mixed across
// runs). endv4 (queue waves), endv3 and endv2 stay readable and
// surface as Old rules in Ranks; save.endless.best is old rules
// too and Jam Out never writes it.
const ENDV_KEY='parkle2.endv5';
const ENDV4_KEY='parkle2.endv4';
const ENDV3_KEY='parkle2.endv3';
const ENDV2_KEY='parkle2.endv2';
function endJamBestClean(v){return{cars:endInt(v.cars),score:endInt(v.score),pct:Math.min(100,endInt(v.pct)),streak:endInt(v.streak),phase:Math.max(1,endInt(v.phase)||1)}}
function endSideBest(key){try{const v=JSON.parse(localStorage.getItem(key)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?(key===ENDV_KEY?endJamBestClean(v):endBestClean(v)):null}catch(e){return null}}
function endJamBest(){return endSideBest(ENDV_KEY)}
function endNewBest(){return endJamBest()}
// previous-rules bests (queue waves in endv4, earlier in
// endv3/endv2): the better whole tuple, shown as Old rules
function endPrevBest(){const cands=[endSideBest(ENDV2_KEY),endSideBest(ENDV3_KEY),endSideBest(ENDV4_KEY)].filter(Boolean);
 return cands.reduce((a,b)=>!a||b.score>a.score||(b.score===a.score&&(b.cars>a.cars||(b.cars===a.cars&&b.lv>a.lv)))?b:a,null)}
function endDisplayBest(){const j=endJamBest();if(j&&(j.cars||j.score))return{score:j.score,cars:j.cars,lv:j.phase};
 const p=endPrevBest();if(p&&(p.cars||p.score))return p;return endInit().best}
function endNoteRun(){try{const prev=endJamBest()||{cars:0,score:0,pct:0,streak:0,phase:1},
 cand={cars:END.gone,score:END.score,pct:END.gone?Math.round(100*END.perfects/END.gone):0,streak:END.bestStreak,phase:END.lv};
 const better=cand.cars>prev.cars||(cand.cars===prev.cars&&(cand.score>prev.score||(cand.score===prev.score&&cand.pct>prev.pct)));
 localStorage.setItem(ENDV_KEY,JSON.stringify(better?cand:prev))}catch(e){}}
function endOver(why){if(!END.on||END.over)return;END.over=true;END.rescueMode=false;END.pulse=null;state='lost';resetHold();sfx('lose');buzz('lose');
 const E=endInit();E.runs=endInt(E.runs)+1;E.lastAt=Date.now(); // run count only; the old-rules best tuple stays untouched
 save.coins+=END.coinsEarned+Math.floor(END.ridersOut/15);persist();endNoteRun();
 const best=endJamBest()||{cars:0,score:0,pct:0,streak:0,phase:1};
 const pct=END.gone?Math.round(100*END.perfects/END.gone):0;
 modal(`<div class="pmhead"><h2>${why}</h2></div><div class="pmbody"><div class="pmrows"><div class="pmrow"><span class="pmname">🚗 Cars</span><span class="pmlv">${END.gone}</span></div><div class="pmrow"><span class="pmname">⭐ Score</span><span class="pmlv">${END.score.toLocaleString()}</span></div><div class="pmrow"><span class="pmname">✨ Perfect</span><span class="pmlv">${pct}%</span></div><div class="pmrow"><span class="pmname">🔥 Streak</span><span class="pmlv">${END.bestStreak}</span></div><div class="pmrow you best"><span class="pmrank">∞</span><span class="pmname">Your best</span><span class="pmlv pmstats"><span>🚗 ${best.cars}</span><span>⭐ ${best.score.toLocaleString()}</span><span>🌈 ${JAM_PHASES[best.phase-1].colors}</span></span></div></div></div>${bbFoot('home','⌂ Home','again','↻ Again')}`,
  a=>{closeModal();if(a==='again')startEndless();else goHome()},'pmc')}

// ===== Jam Out crowd draw plan =====
// Waiting riders draw where they stand: ring spots, or the feeder
// road at their line position (the back of the line is off-screen).
// Only the FRONT 48 waiting riders draw; ring riders all draw (the
// ring is capped), so drawn+animated stays <= 48 + 28 + jumpers.
function endDrawPlan(){
 const plan=new Map();
 const F=feeders[jamFi()];if(!F)return plan;
 const wait=F.q.filter(q=>q.wk===undefined&&q.pd!==undefined);
 wait.sort((a,b)=>a.seq-b.seq);
 const n=Math.min(48,wait.length);
 for(let r=0;r<n;r++){const q=wait[r];
  plan.set(q,[q.x,q.y])}
 return plan}
END._jam={phases:JAM_PHASES,phaseIdx:jamPhaseIdx,solve:jamSolve,random:jamRandom,snapshot:jamSnapshot,snapFromCars:jamSnapFromCars,
 place:jamPlace,pickSpec:jamPickSpec,specColors:jamSpecColors,genGroup:jamGenGroup,enterNext:jamEnterNext,demand:jamDemand,
 lookahead:jamLookahead,quiet:jamQuiet,stuck:()=>END.stuckSet,tow:jamTowTap,warn:jamWarnTap,best:endJamBest,displayBest:endDisplayBest,
 constants:{RING_CAP:JAM_RING_CAP,ALIVE:JAM_ALIVE,LOT:JAM_LOT,LOOK:JAM_LOOK}};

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
