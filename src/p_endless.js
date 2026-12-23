// ===== ENDLESS (v5.56): Tetris-style arrivals on the real engine =====
// Ported from the Dec 22 prototype deltas only (never the old file):
// continuous arrivals, harder every 10 departed cars, 10-car refill at
// 5 lot cars, beige interior with both side lanes clear, cars drive
// around parked cars, riders file to the back of the line, 1 point per
// rider. No boosts, no VIP, no buy-spot, no belt, no next-car swap.
// Campaign progress is never touched: startLevel's endless opt skips
// save.level/analytics/objective/request/mastery/relief, and the only
// save write is save.endless.best/runs at game over (tuple merge).
const END={on:false,score:0,gone:0,lv:1,timer:7,next:[],grace:0,jam:0,palette:[],seen:new Set(),over:false,refill:0,refillT:0,refillArmed:true,refills:0,retry:0,prevTapSend:false,seed:0,rng:Math.random,opening:120};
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
  const key=[n.color,n.cap,a.color,a.cap,END.refill,sym?1:0].join(':');
  if(END.hudKey!==key){END.hudKey=key;w.hidden=false;
   w.innerHTML=chip(n.color,12,0)+' '+n.cap+' → '+chip(a.color,10,1)+' '+a.cap+(END.refill>0?' ×'+END.refill:'');
   w.setAttribute('aria-label','Next car '+n.cap+' riders, then '+a.cap+(END.refill>0?', refill '+END.refill+' cars coming':''))}
  const pct=Math.round(END.refill>0?(10-END.refill)*10:Math.max(0,Math.min(100,100*(1-END.timer/endInterval()))));
  if(END.hudPct!==pct){END.hudPct=pct;w.style.background='linear-gradient(90deg,rgba(255,210,43,.45) '+pct+'%,rgba(27,35,64,.92) '+pct+'%)'}}
 const o=$('obj');if(o)o.hidden=true;const rq=$('req');if(rq)rq.hidden=true;const rb=$('reliefBtn');if(rb)rb.hidden=true}
const endInterval=()=>END.lv<=10?Math.max(2.8,9-(END.lv-1)*.7):Math.max(.75,2.8-(END.lv-10)*.18); // past Lv11 arrivals keep speeding up: bay boarding throughput, not finger speed, ends the run
function endPlace(spec){
 const cols=lv.cols,rows=lv.rows,mask=shapeMask(lv.shape.k,cols,rows);
 const live=buses.filter(b=>b.st==='lot');
 const openBefore=new Set(live.filter(b=>canGo(b,occ,cols,rows)>=0).map(b=>b.id));
 const cands=[];
 for(let h=0;h<2;h++)for(const dir of(h?[1,3]:[0,2])){
  const[w,hh]=dims({len:spec.len,h});
  for(let y=0;y+hh<=rows;y++)for(let x=0;x+w<=cols;x++){
   const c={x,y,len:spec.len,h,dir,color:spec.color,cap:spec.cap,st:'lot',jit:0,jx:0,jy:0};
   if(!endParkOk(c))continue;
   if(!cellsOf(c).every(([cx,cy])=>mask[cy*cols+cx]&&occ[cy*cols+cx]===-1))continue;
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
 const maxDepth=END.lv<3?0:1;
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
function endDropRiders(b,px){
 // riders step off the drop-off bus at the blue pad and walk to the very
 // back of the shorter queue line
 const F=feeders.find(f=>f.side>0)||feeders[0],side=1; // right feeder back
 for(let k=0;k<b.cap;k++){
  const q={c:b.color,seq:++seqMax,j:END.rng(),x:px,y:L.laneY-9,mv:0,wk:0,
   wdel:k*.13,wstage:0,wem:motionStill()?1:0,
   wix:px,wiy:L.laneY-9,wox:px,woy:L.laneY-26,
   wx:side<0?16:384,wy:L.laneY-26,sx:px,sy:L.laneY-26};
  q.wpx=q.wix;q.wpy=q.wiy;F.q.push(q)}}
function endArrive(){
 const spec=END.next[0];const spot=endPlace(spec);
 if(!spot)return false;
 const b={...spot,id:buses.length,st:'lot',load:0,res:0,bump:null,sz:null,drv:1,drvT:0,jit:0,jx:0,jy:0,brk:0,hub:0,v:0};
 const[cx,cy]=busCenter(b);b.sz=boardSize(b);
 b.drvRt=spot.route||null;delete b.route; // reduced motion: no route, parks at once
 b.drvDur=b.drvRt?clamp(b.drvRt.tot/165,1.5,4.4):0;
 if(!b.drvRt)b.drv=0; // reduced motion: parked at once, no slide
 b.hd=-Math.PI/2;const p0=b.drvRt?arrivalPose(b):{x:cx,y:cy};b.px=p0.x;b.py=p0.y;
 buses.push(b);cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id);refreshLot();
 if(motionStill()||!b.drvRt){endDropRiders(b,343)}
 else{
  // Bus drop-off (J, Dec 23): a bus drives in from the right on the road
  // lane below the bays (never through parking spots), stops at the blue
  // pad, riders exit to the back of the queue, the bus exits left, and
  // only then does the car drive in and park (avoiding parked cars).
  // The parking spot is reserved now; the car waits off-board (dropWait).
  b.dropWait=1;
  (END.drops=END.drops||[]).push({b,t:0,phase:0,x:450,stopX:343,color:spec.color,cap:spec.cap})}
 END.next.shift();END.next.push(endSpec());END.timer=endInterval();END.grace=0;
 return true}
function endDropTick(dt){
 if(!END.drops||!END.drops.length)return;
 END.drops.forEach((d,i)=>{if(d.phase<2)d.stopX=343+72*END.drops.slice(0,i).filter(o=>o.phase<2).length});
 for(const d of END.drops){d.t+=dt;
  if(d.phase===0){d.x=Math.max(d.stopX,d.x-dt*260);
   if(d.x<=d.stopX+.5&&d.stopX<=343){d.phase=1;d.t=0;sfx('tap');endDropRiders(d.b,343)}}
  else if(d.phase===1){if(d.t>.3+d.cap*.015){d.phase=2;d.t=0;
    // bus starts exiting left: release the car to drive in and park
    d.b.dropWait=0;d.b.drv=1}}
  else{const k=Math.min(1,d.t/.6);d.x=343+(-60-343)*k*k;
   if(k>=1)d.phase=3}}
 END.drops=END.drops.filter(d=>d.phase<3)}
function endDrawDrops(){
 if(!END.on)return;
 // blue drop-off pad on the road lane below the bays, clear of spots/lot
 ctx.save();ctx.fillStyle='rgba(58,132,240,.85)';rr(305,L.laneY-7,76,24,7);ctx.fill();
 ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=2;ctx.setLineDash([6,5]);rr(309,L.laneY-3,68,16,5);ctx.stroke();ctx.setLineDash([]);
 for(const d of END.drops||[])drawVehicle({len:7,color:d.color,cap:d.cap},d.x,L.laneY+3,Math.PI,58,24,{});
 ctx.restore()}
const endLotCount=()=>buses.filter(b=>b.st==='lot').length;
function endGraceHold(){
 if(jumpers.length||anyBoardable())return true;
 if(buses.some(b=>b.st==='drive'||b.st==='back'||(b.st==='park'&&b.load>=b.cap)||(b.st==='leave'&&((slots[b.slot]&&slots[b.slot].bus===b.id)||(b.slot2!==undefined&&slots[b.slot2]&&slots[b.slot2].bus===b.id)))))return true;
 return sendableExists()&&!sendableExists(true)}
function endlessTick(dt){if(!END.on||END.over)return;endDropTick(dt);for(const b of buses)if(b.dropWait)b.drv=1;
 const tapSend=sendableExists(true);
 if(tapSend&&!END.prevTapSend&&END.grace>0)END.grace=Math.min(END.grace,1.5); // a newly tappable car always gets a reaction window
 END.prevTapSend=tapSend;
  for(const b of buses){if((b.st==='leave'||b.st==='gone')&&b.load>=b.cap&&!END.seen.has(b.id)){
  END.seen.add(b.id);END.gone++;END.score+=b.cap;
  END.timer+=END.lv<11?.4:Math.max(0,.4-(END.lv-10)*.08); // departure relief fades past Lv11
  const nl=1+Math.floor(END.gone/10);
  if(nl>END.lv){END.lv=nl;toast('∞ Lv '+nl,1200);sfx('full');END.timer=Math.max(END.timer,3)}}}
 const lot=endLotCount();
 if(END.refill<=0&&lot>5)END.refillArmed=true;
 if(END.refill<=0&&END.refillArmed&&lot<=5&&!END.over){
  END.refill=10;END.refillT=0;END.refillArmed=false;END.refills++;END.grace=0;
  toast('🚗×10',1100);sfx('full')}
 if(END.refill>0){
  END.refillT-=dt;
  if(END.refillT<=0){
   if(endArrive()){END.refill--;END.refillT=.5;END.grace=0;
    if(END.refill<=0)END.timer=endInterval()}
   else{END.refillT=.35;if(!endGraceHold())END.grace+=.35; // no clean spot yet: hold at gate, retry
    if(END.grace>2.5&&!END.over)endOver('Lot Full')}}}
 else{
  END.timer-=dt;
  if(END.timer<=0){END.retry=(END.retry||0)-dt;let arrived=false;
   if(END.retry<=0){END.retry=.35;arrived=endArrive()}
   if(arrived)END.grace=0;else{if(!endGraceHold())END.grace+=dt;END.timer=0;
    if(END.grace>2.5&&!END.over)endOver('Lot Full')}}}
 endHud()}
function endlessCheck(dt){if(!END.on||END.over)return;
 // Faster end detection (J, Dec 22): leaving car only blocks while it
 // still holds its bay; riders still filing from feeders into ring space
 // are not a jam; gridlock is called after 1s, not 3s.
 const busy=(END.drops&&END.drops.length>0)||buses.some(b=>b.dropWait||b.st==='drive'||b.st==='back'||(b.st==='leave'&&((slots[b.slot]&&slots[b.slot].bus===b.id)||(b.slot2!==undefined&&slots[b.slot2]&&slots[b.slot2].bus===b.id)))||(b.st==='park'&&b.load>=b.cap))||jumpers.length||feeders.some(F=>F.q.some(q=>q.wk!==undefined));
 const need=needColors(),filing=ringN<ring.length&&need.size&&feeders.some(F=>F.q.some(q=>q.wk===undefined&&need.has(q.c)));
 if(END.refill<=0&&!busy&&!filing&&!anyBoardable()&&!sendableExists()&&crowdLeft()){END.jam+=dt;if(END.jam>1&&!END.over)endOver('Gridlocked')}
 else END.jam=0}

function endOver(why){if(!END.on||END.over)return;END.over=true;state='lost';resetHold();sfx('lose');buzz('lose');
 const E=endInit(),prev=E.best;
 const best=END.score>prev.score||(END.score===prev.score&&(END.gone>prev.cars||(END.gone===prev.cars&&END.lv>prev.lv)))?{score:END.score,cars:END.gone,lv:END.lv}:prev;
 E.best=best;E.runs=endInt(E.runs)+1;E.lastAt=Date.now();persist();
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
 let a=routeDir(b.drvRt,d);if(u>.88)a+=wrapA(hAng(b)-a)*((u-.88)/.12);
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
