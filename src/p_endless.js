// ===== ENDLESS (v5.56): Tetris-style arrivals on the real engine =====
// Ported from the Dec 22 prototype deltas only (never the old file):
// continuous arrivals, +1 level every 4 departed cars (each level
// speeds arrivals x0.97), a pressure floor that launches convoys the
// moment the lot drops sparse (cars never arrive one at a time after
// the opening), beige interior with both side lanes clear, cars drive
// around parked cars, riders file to the back of the line, 1 point per
// rider. No boosts, no VIP, no buy-spot, no belt, no next-car swap.
// Campaign progress is never touched: startLevel's endless opt skips
// save.level/analytics/objective/request/mastery/relief, and the only
// save write is save.endless.best/runs at game over (tuple merge).
const END={on:false,score:0,gone:0,lv:1,timer:7,next:[],grace:0,jam:0,palette:[],seen:new Set(),over:false,refill:0,refillT:0,refillArmed:true,refills:0,retry:0,prevTapSend:false,seed:0,rng:Math.random,opening:120,
 tier:1,tierF:1,tierCutT:0,lastTierAt:-999,sinceClear:0,runT:0,wave:null,waveT:0,waveGrace:0,stallT:0,stall:false,clearArm:false,walkMul:1,wavesFired:0,tierMaxFired:0,firstClearAt:0,tierAt:{},
 convoy:0,convoyT:0,dropCapped:0,lastDrop:null};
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
function endSpec(){const L=END.lv,r=END.rng;
 const lens=L<2?[4,4,5]:L<4?[4,5,5,6]:L<7?[4,5,6,6,7]:[5,6,6,7,7];
 const len=lens[Math.floor(r()*lens.length)];
 const nc=Math.min(END.palette.length,3+Math.floor((L-1)/2));
 const color=END.palette[Math.floor(r()*nc)];
 return{len,color,cap:capOf({len,color})}}
// Tier wave cars (Dec 23 escalation plan): bigger vehicles, colors drawn
// from fewer palette entries so same-color groups form and the bus drops
// genuinely more riders per car at each tier.
function endSpecTier(t){const r=END.rng;
 // HARDER retune: every tier wave car carries +50% riders vs the old
 // tier loads (bus drops more people at every tier); riders flow
 // through the same queue the caps always used, so its cap holds.
 if(t<=1){const s=endSpec();s.cap=Math.round(s.cap*1.5);return s}
 const lens=t===2?[5,6,6,7]:[6,7,7];
 const len=lens[Math.floor(r()*lens.length)];
 const nc=Math.min(END.palette.length,t===2?4:3);
 const color=END.palette[Math.floor(r()*nc)];
 return{len,color,cap:Math.round(capOf({len,color})*1.5)}}
function startEndless(seedOpt){ensureAudio();sfx('ui');
 const keepScene=END.on&&typeof scene!=='undefined'?{...scene}:null; // restart/Again keeps the same skin
 END.seed=(seedOpt!==undefined?seedOpt:(globalThis.__endSeed!==undefined?globalThis.__endSeed:(Date.now()^Math.floor(Math.random()*1e9))))>>>0;
 END.rng=mulberry32(hashStr('endless:'+END.seed));
 const base=genLevel(120); // J, Dec 23: opening board is Level 120
 let plain=base.buses.filter(b=>!b.belt&&b.gar===undefined&&!b.wt&&b.tan===undefined&&!b.heavy&&!b.lt&&b.pc===undefined&&b.sc===undefined&&!b.lock&&!b.hid&&!b.turn&&b.color!==LIMO&&!b.tilt);
 endApplyFit(base.cols,base.rows);
 plain=plain.filter(b=>endParkOk(b));
 if(plain.length<19&&typeof console!=='undefined')console.warn('Endless opening pool',plain.length,'< 19');
 // Opening-luck guard: reroll the shuffle (seeded, <=20 tries) until at
 // least 2 sendable opening cars match the queue-head colors.
 let opening=null,queue=null;
 for(let t=0;t<20;t++){
  const cand=shuffle(END.rng,plain.slice()).slice(0,19); // J approved 19: Level 120 plain+beige pool is exactly 19
  cand.forEach((b,i)=>{b.id=i;b.cap=capOf(b);delete b.wt;delete b.part;delete b.sc});
  const q=[];let acc=0;const tot=cand.reduce((a,x)=>a+x.cap,0);
  // no tourist-group tag (g) in endless: a group sized to a big car refuses a
  // smaller same-color car in the bay, so matching people stand still
  for(const b of shuffle(END.rng,cand.slice())){for(let k=0;k<b.cap;k++)q.push({c:b.color,f:(acc+k)<tot/2?0:1});acc+=b.cap}
  const lined=lineUp(q,2,120);
  const occ0=new Array(base.cols*base.rows).fill(-1);
  cand.forEach(b=>cellsOf(b).forEach(([x,y])=>occ0[y*base.cols+x]=b.id));
  const head=new Set(lined.slice(0,24).map(x=>x.c));
  const sendable=cand.filter(b=>head.has(b.color)&&canGo(b,occ0,base.cols,base.rows)>=0).length;
  opening=cand;queue=lined;
  if(sendable>=2||plain.length<19)break;
 }
 const clean={...base,n:120,buses:opening,gars:[],bars:[],split:false,arches:[],hard:false,super:false,tilt:false,beach:false,letter:null,
  feats:{gar:0,belt:0,hid:0,turn:0,bar:0,limo:0,split:false,tilt:false,lock:0,grp:0,lug:0,paint:0,tan:0,lt:0,heavy:0,ferry:0,gates:0},
  queue};
 END.palette=[...new Set(opening.map(b=>b.color))];
 for(let c=0;c<10&&END.palette.length<8;c++)if(!END.palette.includes(c))END.palette.push(c);
 END.on=true;END.score=0;END.gone=0;END.lv=1;END.timer=7;END.grace=0;END.jam=0;END.over=false;END.seen=new Set();END.refill=0;END.refillT=0;END.drops=[];END.refillArmed=true;END.refills=0;END.retry=0;END.prevTapSend=false;
 END.tier=1;END.tierF=1;END.tierCutT=0;END.lastTierAt=-999;END.sinceClear=0;END.runT=0;END.wave=null;END.waveT=0;END.waveGrace=0;END.stallT=0;END.stall=false;END.clearArm=false;END.walkMul=1;END.wavesFired=0;END.tierMaxFired=0;END.firstClearAt=0;END.tierAt={};
 END.convoy=0;END.convoyT=0;END.dropCapped=0;END.lastDrop=null;
 END.next=[endSpec(),endSpec()];
 started=true;$('title').hidden=true;closeModal();startLevel(120,{endless:1,board:clean});endClampJit();
 if(keepScene){scene=keepScene;nextScene=rollScene(scene);nextBg=null;bg=null;wxInit()}
 anaRun=null;objRun=null;reqRun=null;mastRun=null; // no campaign leakage from the borrowed board
 $('bar').style.display='none';$('hard').hidden=true;
 toast('∞ Endless',1400);endHud()}
function endHud(){if(!END.on)return;
 const hud=$('hud');if(hud&&hud.classList)hud.classList.add('endless');
 const lvlTxt='∞ Lv '+END.lv;
 if($('lvl').textContent!==lvlTxt){$('lvl').textContent=lvlTxt;$('lvl').setAttribute('aria-label','Endless level '+END.lv)}
 const m=$('mast'),mastTxt='⭐ '+END.score.toLocaleString();
 if(m.hidden||m.textContent!==mastTxt){m.hidden=false;m.textContent=mastTxt;m.setAttribute('aria-label','Endless score '+END.score)}
 const w=$('wave'),n=END.next[0],a=END.next[1];
 if(n&&a){const sym=typeof symOn==='function'&&symOn(),GLYPH=['●','■','▲','◆','★','✚','♥','⬢','☾','◎'];
  const chip=(c,px,op)=>'<span style="display:inline-block;width:'+px+'px;height:'+px+'px;border-radius:3px;background:'+COL[c].c+';vertical-align:-1px'+(op?';opacity:.65':'')+(sym?';color:#fff;font-size:8px;line-height:'+px+'px;text-align:center':'')+'">'+(sym?(GLYPH[c]||''):'')+'</span>';
  const wv=END.wave?END.wave.left+buses.filter(b=>b.endLate).length:0;
  const key=[n.color,n.cap,a.color,a.cap,END.refill,END.convoy,wv,sym?1:0].join(':');
  if(END.hudKey!==key){END.hudKey=key;w.hidden=false;
   w.innerHTML=chip(n.color,12,0)+' '+n.cap+' → '+chip(a.color,10,1)+' '+a.cap+(wv?' ×'+wv:END.convoy>0?' ×'+END.convoy:END.refill>0?' ×'+END.refill:'');
   w.setAttribute('aria-label','Next car '+n.cap+' riders, then '+a.cap+(wv?', wave '+wv+' cars coming':END.convoy>0?', convoy '+END.convoy+' cars coming':END.refill>0?', refill '+END.refill+' cars coming':''))}
  const pct=Math.round(END.convoy>0?(END_CONVOY_N()-END.convoy)/END_CONVOY_N()*100:END.refill>0?(10-END.refill)*10:Math.max(0,Math.min(100,100*(1-END.timer/endGap()))));
  if(END.hudPct!==pct){END.hudPct=pct;w.style.background='linear-gradient(90deg,rgba(255,210,43,.45) '+pct+'%,rgba(27,35,64,.92) '+pct+'%)'}}
 const o=$('obj');if(o)o.hidden=true;const rq=$('req');if(rq)rq.hidden=true;const rb=$('reliefBtn');if(rb)rb.hidden=true}
const endInterval=()=>END.lv<=10?Math.max(2.8,9-(END.lv-1)*.7):Math.max(.75,2.8-(END.lv-10)*.18); // past Lv11 arrivals keep speeding up: bay boarding throughput, not finger speed, ends the run
// Escalation gap (Dec 23 plan, HARDER retune, pressure-floor retune):
// base interval (plateau 2.0s, reached at Lv5) x LEVEL ramp (every 4
// departed cars = +1 level, each level multiplies the gap by 0.97,
// compounding) x TEMPORARY tier cut (tierF: x0.5 at tier 2, x0.375 at
// tier 3, lasts 60s of run time then reverts) x late creep (x0.93 per
// 30s past 5:00 of run time, the end guarantee).
// The 0.75s floor holds only in normal play: while a stall is detected
// or past 5:00 the floor is gone (0.12s hard min), so arrivals
// eventually beat the fixed 4-bay boarding throughput and runs end.
function endBaseInterval(){const l=END.lv;return l<=10?Math.max(2,9-(l-1)*1.75):Math.max(.5,2-(l-10)*.18)}
function endGap(){let f=endBaseInterval()*Math.pow(.97,END.lv-1)*END.tierF;
 if(END.runT>300)f*=Math.pow(.93,Math.floor((END.runT-300)/30));
 return Math.max(f,(END.stall||END.runT>300)?.12:.75)}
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
 const maxDepth=END.tier>=2?1:(END.lv<3?0:1); // deep park: tier 2+ may use blocked-in spots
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
  if(END.tier>=2){const ny=clamp((busCenter(c)[1]-L.boardTop)/Math.max(1,LH-L.boardTop),0,1);x.score-=x.depth*40+ny*36}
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
const END_QCAP=260; // queue visual cap: standing riders past index 260 in a feeder line are never drawn (p_game3 draw)
function dropRiderObjs(b,riders){
 // endless riders are minted here; campaign riders arrive pre-made with
 // their feeder (fi), group (g) and luggage tags intact
 if(riders)return riders;
 const fi=feeders.findIndex(f=>f.side>0);
 if(!END.on){const out=[];for(let k=0;k<b.cap;k++)out.push({c:b.color,fi,j:END.rng(),mv:0});return out}
 // Endless (J, Dec 23 late): every bus drop-off delivers FOUR cars'
 // worth of people, grouped by color so the groups can fill 4 cars:
 // the arriving car itself, the next queued spec, and two fresh specs.
 // The queue visual cap binds: a group is delivered whole only while
 // it fits under the cap (standing riders in the line plus riders
 // already riding in on earlier coaches); withheld riders are counted
 // in END.dropCapped, never silently dropped.
 const specs=[{color:b.color,cap:b.cap}];
 if(END.next[1])specs.push({color:END.next[1].color,cap:END.next[1].cap});
 while(specs.length<4){const s=endSpec();specs.push({color:s.color,cap:s.cap})}
 const F=feeders[fi];
 let room=END_QCAP-(F?F.q.filter(q=>q.wk===undefined).length:0);
 for(const d of DROPS)room-=(d.riders||[]).length;
 const out=[];let capped=0;
 for(const s of specs){
  if(s.cap<=room){room-=s.cap;for(let k=0;k<s.cap;k++)out.push({c:s.color,fi,j:END.rng(),mv:0})}
  else capped+=s.cap}
 END.dropCapped+=capped;
 END.lastDrop={groups:specs,total:out.length,capped};
 return out}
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
function endArrive(){return endArriveGo(null)}
function endArriveGo(specW){
 const spec=specW||END.next[0];const spot=endPlace(spec);
 if(!spot)return false;
 const b={...spot,id:buses.length,st:'lot',load:0,res:0,bump:null,sz:null,drv:1,drvT:0,jit:0,jx:0,jy:0,brk:0,hub:0,v:0};
 const[cx,cy]=busCenter(b);b.sz=boardSize(b);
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
 if(!specW){END.next.shift();END.next.push(endSpec())}
 END.timer=endGap();END.grace=0;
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
const endLotCount=()=>buses.filter(b=>b.st==='lot').length;
function endGraceHold(){
 if(jumpers.length||anyBoardable())return true;
 if(buses.some(b=>b.st==='drive'||b.st==='back'||(b.st==='park'&&b.load>=b.cap)||(b.st==='leave'&&((slots[b.slot]&&slots[b.slot].bus===b.id)||(b.slot2!==undefined&&slots[b.slot2]&&slots[b.slot2].bus===b.id)))))return true;
 return sendableExists()&&!sendableExists(true)}
const END_TIER_N=[0,8,14,20],END_TIER_PTS=[0,25,50,100];
// Pressure floor (J, Dec 23 late): the lot may never sit sparse. The
// floor is 10 cars at tier 1, +3 per tier (13 / 16). Below it a convoy
// launches immediately, with no interval wait; interval arrivals are
// convoys too (3 cars, 5 from tier 2, 0.35s stagger), so after the
// opening cars never arrive one at a time. The old refill-at-5 is
// subsumed: the floor always fires first (END.refill stays 0).
function END_FLOOR(){return 10+3*Math.max(0,END.tier-1)}
function END_CONVOY_N(){return END.tier>=2?5:3}
function endStartConvoy(dt){
 END.convoy=END_CONVOY_N();END.convoyT=.35;
 if(endArrive()){END.convoy--;if(END.convoy<=0)END.timer=endGap()}
 else if(!endGraceHold())END.grace+=Math.max(.35,dt||0)}
function endFireWave(tier,bonus,advance,soft){
 END.wave={tier,left:END_TIER_N[tier],soft:!!soft};END.waveT=0;END.waveGrace=0;END.wavesFired++;
 END.tierMaxFired=Math.max(END.tierMaxFired,tier);
 if(!END.tierAt[tier])END.tierAt[tier]=Math.round(END.runT*10)/10;
 if(bonus){END.score+=END_TIER_PTS[tier];
  fx.push({k:'pts',x:200,y:L.laneY-16,txt:'+'+END_TIER_PTS[tier],t:0,life:1.1});sfx('full')}
 if(advance){
  // TEMPORARY cut (tuning fix): 60s of run time, then gaps revert.
  // Tier 2 = x0.5, tier 3 = x0.375 (the stacked value, applied fresh).
  if(tier===2){END.tierF=.5;END.tierCutT=60}else if(tier>=3){END.tierF=.375;END.tierCutT=60}
  END.tier=Math.min(3,tier+1);END.lastTierAt=END.runT}
 END.walkMul=Math.max(END.walkMul,tier===2?1.25:tier>=3?1.5:1);
 END.clearArm=false;END.stallT=0;END.stall=false;END.sinceClear=0;
 toast(tier===1?'🚗×8':tier===2?'🚗×14':'🚗×20',1100)}
function endlessTick(dt){if(!END.on||END.over)return;endDropTick(dt);END.runT+=dt;END.sinceClear+=dt;
 if(END.tierCutT>0){END.tierCutT-=dt;if(END.tierCutT<=0){END.tierCutT=0;END.tierF=1}} // temporary tier cut expires
 for(const b of buses)if(b.dropWait)b.drv=1;
 const tapSend=sendableExists(true);
 if(tapSend&&!END.prevTapSend&&END.grace>0)END.grace=Math.min(END.grace,1.5); // a newly tappable car always gets a reaction window
 END.prevTapSend=tapSend;
  for(const b of buses){if((b.st==='leave'||b.st==='gone')&&b.load>=b.cap&&!END.seen.has(b.id)){
  END.seen.add(b.id);END.gone++;END.score+=b.cap;
  END.timer+=END.lv<11?.4:Math.max(0,.4-(END.lv-10)*.08); // departure relief fades past Lv11
  const nl=1+Math.floor(END.gone/4); // level ramp: +1 level every 4 departed cars
  if(nl>END.lv){END.lv=nl;toast('∞ Lv '+nl,1200);sfx('full');END.timer=Math.max(END.timer,3)}}}
 const lot=endLotCount();
 if(lot>0&&END.gone>0)END.clearArm=true;
 if(lot>8){END.stallT=0;END.stall=false}
 else if(!END.wave){END.stallT+=dt;if(END.stallT>5)END.stall=true} // stalled (lot <=8): gap floor removed until the lot refills (endGap)
 // One spawn authority (plan gotcha 1): while a tier wave is queued or
 // landing, convoys, the pressure floor and the interval are all
 // suppressed; the wave replaces them for its cycle.
 if(END.wave){
  END.waveT-=dt;
  if(END.waveT<=0){END.waveT=.35; // convoy stagger
   if(END.wave.left>0){
    if(endArriveGo(endSpecTier(END.wave.tier))){END.wave.left--;END.waveGrace=0}
    else{END.waveGrace+=.35;if(END.waveGrace>2.5&&!endGraceHold()&&!END.over){if(END.wave.soft)END.wave.left=0;else endOver('Lot Full')}}}}
  if(END.wave&&END.wave.left<=0&&!buses.some(b=>b.endLate))END.wave=null;
 }else if(END.clearArm&&lot===0&&END.gone>0&&!DROPS.length&&END.refill<=0){
  if(!END.firstClearAt)END.firstClearAt=Math.round(END.runT*10)/10;
  // Tier gate (tuning fix): at most one tier ADVANCE per 90s of run time.
  // A gated clear still lands the pending tier's wave with its bonus,
  // but the tier does not step up and no new cut is applied.
  endFireWave(END.tier,true,END.runT-END.lastTierAt>=90);
 }else if(END.stallT>=25||END.sinceClear>=60){
  endFireWave(END.tier,false,false,true); // anti-stall: <=8 cars for 25s, or no clear for 60s at any lot level, forces the pending wave; no bonus, no advance, soft landing
 }else if(END.convoy>0){
  // A convoy is landing: one car every 0.35s until it is done. A car
  // that cannot place holds the convoy at the gate on the same grace
  // rule as waves; the floor and the interval stay silent meanwhile
  // (one spawn authority).
  END.convoyT-=dt;
  if(END.convoyT<=0){
   if(endArrive()){END.convoy--;END.convoyT=.35;END.grace=0;if(END.convoy<=0)END.timer=endGap()}
   else{END.convoyT=.35;if(!endGraceHold())END.grace+=Math.max(.35,dt);
    if(END.grace>2.5&&!END.over)endOver('Lot Full')}}
 }else if(lot<END_FLOOR()){
  endStartConvoy(dt); // pressure floor: convoy now, no interval wait
 }else{
  END.timer-=dt;
  if(END.timer<=0)endStartConvoy(dt); // interval arrivals are convoys too, never single cars
 }
 endHud()}
function endlessCheck(dt){if(!END.on||END.over)return;
 // Faster end detection (J, Dec 22): leaving car only blocks while it
 // still holds its bay; riders still filing from feeders into ring space
 // are not a jam; gridlock is called after 1s, not 3s.
 const busy=DROPS.length>0||END.convoy>0||buses.some(b=>b.dropWait||b.st==='drive'||b.st==='back'||(b.st==='leave'&&((slots[b.slot]&&slots[b.slot].bus===b.id)||(b.slot2!==undefined&&slots[b.slot2]&&slots[b.slot2].bus===b.id)))||(b.st==='park'&&b.load>=b.cap))||jumpers.length||feeders.some(F=>F.q.some(q=>q.wk!==undefined));
 const need=needColors(),filing=ringN<ring.length&&need.size&&feeders.some(F=>F.q.some(q=>q.wk===undefined&&need.has(q.c)));
 if(END.refill<=0&&!busy&&!filing&&!anyBoardable()&&!sendableExists()&&crowdLeft()){END.jam+=dt;if(END.jam>1&&!END.over)endOver('Gridlocked')}
 else END.jam=0}

// New-rules best lives OUTSIDE the parkle2 save (its own localStorage
// key, like parkle2.boot): the save gains no fields, and Ranks can show
// a pre-escalation best with an Old rules label instead of mixing it
// silently with new-rules runs (plan: score comparability).
const ENDV_KEY='parkle2.endv2';
function endNewBest(){try{const v=JSON.parse(localStorage.getItem(ENDV_KEY)||'null');return v&&typeof v==='object'&&!Array.isArray(v)?endBestClean(v):null}catch(e){return null}}
function endNoteRun(){try{const prev=endNewBest()||{score:0,cars:0,lv:0},cand={score:END.score,cars:END.gone,lv:END.lv};
 const better=cand.score>prev.score||(cand.score===prev.score&&(cand.cars>prev.cars||(cand.cars===prev.cars&&cand.lv>prev.lv)));
 localStorage.setItem(ENDV_KEY,JSON.stringify(better?cand:prev))}catch(e){}}
function endOver(why){if(!END.on||END.over)return;END.over=true;state='lost';resetHold();sfx('lose');buzz('lose');
 const E=endInit(),prev=E.best;
 const best=END.score>prev.score||(END.score===prev.score&&(END.gone>prev.cars||(END.gone===prev.cars&&END.lv>prev.lv)))?{score:END.score,cars:END.gone,lv:END.lv}:prev;
 E.best=best;E.runs=endInt(E.runs)+1;E.lastAt=Date.now();persist();endNoteRun();
 modal(`<div class="pmhead"><h2>∞ ${why}</h2></div><p class="pmsub">⭐ ${END.score.toLocaleString()} · 🚗 ${END.gone} · Lv ${END.lv}</p><div class="pmbody"><div class="pmrows"><div class="pmrow you"><span class="pmrank">∞</span><span class="pmname">Your best</span><span class="pmlv">⭐ ${best.score.toLocaleString()} · 🚗 ${best.cars} · Lv ${best.lv}</span></div><div class="pmrow muted">Shared Endless ranks coming soon</div></div></div>${bbFoot('home','⌂ Home','again','↻ Again')}`,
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
