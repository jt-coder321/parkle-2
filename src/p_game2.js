// ===== input =====
// tap and hold anywhere on the board: fast-forward ramps 2x -> 4x the longer
// you hold; release (or win/fail/level change) returns to normal instantly.
let hold3=false,holdTm=0,holdStart=0;const PPL_K=1.2,BOARD_K=1.25,CAR_K=1.15; // boarding +25%; cars drive in calmly (Dec 21: coming in was way too fast)
let rush=false;
function holdSpeedFor(ms,reducedMotion){if(!(ms>=0))return 1;const cap=reducedMotion?2:4;return Math.min(cap,2+2*Math.min(1,ms/1600))}
function holdSpeed(){return hold3&&state==='play'?holdSpeedFor(Date.now()-holdStart,typeof reduced!=='undefined'&&reduced):1}
function resetHold(){clearTimeout(holdTm);hold3=false;holdStart=0}
cv.addEventListener('pointerdown',()=>{clearTimeout(holdTm);holdTm=setTimeout(()=>{if(state==='play'){hold3=true;holdStart=Date.now();sfx('ui')}},260)});
for(const ev of['pointerup','pointercancel','pointerleave'])cv.addEventListener(ev,resetHold);
if(typeof window!=='undefined'){window.addEventListener('pointerup',resetHold);window.addEventListener('pointercancel',resetHold);window.addEventListener('blur',resetHold)}
cv.addEventListener('pointerdown',e=>{ensureAudio();if(state!=='play')return;
 const x=(e.clientX-ox)/s,y=e.clientY/s;
 if(y>L.stripTop&&y<L.stripBot){for(let i=0;i<slots.length;i++){if(Math.abs(x-SLOT_X(i))<23&&Math.abs(y-L.slotY)<36&&!(END.on&&slots[i].k!=='open')){slotTap(i);return}}}
 if(END.on&&END.rescueMode){for(const b of buses){if(b.st!=='park')continue;const[cx,cy]=parkCenter(b);if(Math.abs(x-cx)<34&&Math.abs(y-cy)<40){jamTowTap(b);return}}}
 // tap what you see: the drawn (angled) body wins first, then the logic cell, then a near miss
 let id=-1,bz=-1e9; // frontmost drawn car wins ties (lot draws top rows first, so larger cy is in front)
 for(const b of buses){if(b.st!=='lot'||b.drv>0||b.drvT>0||b.lock>dep||(lv.split&&!partOpen&&b.part===2))continue;
  const[cx,cy]=busCenter(b);const[bl,bw]=vehDrawSize(b,...boardSize(b));const A=hAng(b)+(b.jit||0),ca=Math.cos(A),sa=Math.sin(A),dx=x-cx-(b.jx||0),dy=y-cy+2-(b.jy||0),lx=Math.abs(dx*ca+dy*sa)/(bl/2),ly=Math.abs(-dx*sa+dy*ca)/(bw/2),d=Math.max(lx,ly);
  if(d<=1&&cy>bz){bz=cy;id=b.id}}
 if(id<0){const gx=Math.floor((x-L.gx)/(L.u*(L.sp||1))),gy=Math.floor((y-L.gy)/(L.u*(L.sp||1)));
  id=(gx>=0&&gy>=0&&gx<lv.cols&&gy<lv.rows)?occ[gy*lv.cols+gx]:-1;
  if(id>=0&&!(buses[id]&&buses[id].st==='lot'))id=-1} // a garage or barrier cell holds 10000+ or 20000+, not a vehicle
 if(id<0){let nd=Math.max(L.cs*.45,16); // vehicles are small now, so a near miss still counts
for(const b of buses){if(b.st==='lot'&&(b.drv>0||b.drvT>0||b.lock>dep||(lv.split&&!partOpen&&b.part===2)))continue;if(b.st!=='lot'&&!(b.st==='belt'&&beltVis(b)))continue;const[cx,cy]=busCenter(b);const[bl,bw]=vehDrawSize(b,...boardSize(b));const A=hAng(b)+(b.jit||0),ca=Math.cos(A),sa=Math.sin(A),dx=x-cx-(b.jx||0),dy=y-cy+2-(b.jy||0),lx=Math.abs(dx*ca+dy*sa)-bl/2,ly=Math.abs(-dx*sa+dy*ca)-bw/2,d=Math.max(lx,ly,0);if(d<nd){nd=d;id=b.id}}}
 if(id>=0)busTap(buses[id]);else if(pick||pullPick){pick=false;pullPick=false;updateBar()}
});
function slotTap(i){if(END.on)return;const sl=slots[i];
 if(pullPick){const b=sl.bus>=0?buses[sl.bus]:null;
  if(b&&b.st==='park'&&wantsMore(b)&&pullCandidates(b).length)applyPull(i);
  else{pullPick=false;updateBar()}return}
 if(sl.k==='vip'){if(lv.n<BOOST[0].lv){toast('VIP opens Lv '+BOOST[0].lv);return}if(sl.bus>=0)return;if(!pick&&!canPay('lift',BOOST[0].cost)){toast('Lift · '+BOOST[0].cost+' coins');return}pullPick=false;pick=!pick;sfx('ui');if(pick)toast('→ VIP',1400);updateBar();return}
 if(sl.k==='lock'&&!sl.open){if(lv.n>=BOOST[1].lv&&(free.spot||(save.ch.spot||0)>0)){pay('spot',0);openSpot(i)}else unlockAsk(i)}}
function unlockCost(){return 20+unlockCount*10}
function unlockAsk(i){if(END.on)return;const c=unlockCost(),can=save.coins>=c;state='paused';
 modal(`<div class="pmhead"><h2>Open a spot</h2></div><div class="pmbody"><p class="pmsub">${can?`Open this extra spot for the rest of this level for ${c} coins.`:`You need ${c} coins. Win levels to earn more.`}</p></div>${bbFoot('close',can?'Not now':'\u2039 Back','buy','Buy \u00b7 '+c,'gold',!can)}`,
 a=>{closeModal();state='play';if(a==='buy')doUnlock(i);updateBar()},'pmc')}
function doUnlock(i){if(END.on)return;const c=unlockCost();if(save.coins<c)return;save.coins-=c;anaUnlock();persist();buzz('booster');openSpot(i)}
function openSpot(i){if(END.on)return;unlockCount++;slots[i].open=true;slots[i].k='open';sfx('coin');stuckT=0;warnT=-1;
 for(let k=0;k<10;k++)fx.push({k:'spark',x:SLOT_X(i),y:L.slotY,vx:(Math.random()-.5)*160,vy:(Math.random()-.5)*160,t:0,life:.5,c:'#f5b82e'});updateBar()}
function pay(k,cost){if(END.on)return'';const r=pay0(k,cost);if(r){if(reliefRun.hintId>=0)clearReliefHint();objBooster();boostFx(k);anaBoost(k);buzz('booster')}return r}
function pay0(k,cost){if(END.on)return'';if(free[k]){free[k]=0;barKey='';return 'free'}if((save.ch[k]||0)>0){save.ch[k]--;persist();return 'ch'}if(save.coins>=cost){save.coins-=cost;persist();return 'coin'}return ''}
function canPay(k,cost){if(END.on)return false;return !!(free[k]||(save.ch[k]||0)>0||save.coins>=cost)}
function busTap(b){
 if(pullPick){pullPick=false;updateBar();return} // tapping the lot cancels Pull, never sends a car by accident
 if((b.st!=='lot'&&b.st!=='belt')||b.bump||b.drv>0||b.drvT>0)return;tapped=true;lastAct=lvT; // a wave car still driving in can't be tapped until it stops
 if(reliefRun.hintId>=0&&b.id!==reliefRun.hintId)clearReliefHint();
 if(lv.split&&!partOpen&&b.part===2){objBlocked();b.bump={t:0,dist:3,blk:-1};sfx('bump');buzz('blocked');toast('Clear front first');return}
 if(b.lock>dep){objBlocked();b.bump={t:0,dist:3,blk:-1};sfx('bump');buzz('blocked');const k=b.lock-dep;toast('🔒 '+k+' more');return}
 if(b.st==='belt'){const xs=clamp(Math.round(b.x),0,lv.cols-VW);if(!beltVis(b))return;
  if(pick){b.x=xs;b.st='lot';liftToVip(b);return}
  if(beltCol(occ,lv.cols,lv.rows,xs)<0){objBlocked();b.bump={t:0,dist:4,blk:-1};sfx('bump');buzz('blocked');toast('Lane blocked ↑');return}
  const plan=planBay(b);
  if(!plan){objBlocked();b.bump={t:0,dist:4,blk:-1};sfx('bump');buzz('blocked');toast('No spots free');return}
  b.x=xs;b.y=lv.rows+1;objTap();sfx('tap');buzz('tap');
  if(sendOff(b,0,plan))b.hd=dirAng(0);return}
 if(pick){liftToVip(b);return}
 if(b.tan!==undefined&&buses[b.tan]&&buses[b.tan].st==='lot'){const r=tandemGo(b);
  if(r&&r.a){objTap();objTandem();sfx('tap');buzz('tap');sendOff(r.a,0,r.plans[0]);sendOff(r.c,.28,r.plans[1]);return}
  objBlocked();b.bump={t:0,dist:4,blk:-1};sfx('bump');buzz('blocked');toast(r&&r.why==='spots'?'Needs 2 spots':'Both roads blocked');return}
 const pc=pathCheck(b,occ,lv.cols,lv.rows);
 if(!pc.ok&&b.turn){objTap();flip(b);sfx('ui');buzz('tap');return}
 if(!pc.ok){objBlocked();const sp=L.sp||1,o=pc.blocker>=0?buses[pc.blocker]:null;
  let bd=pc.steps*L.u*sp+(sp-1)*(boardSize(b)[0]/2+(o?boardSize(o)[0]/2:0))+4;
  if(o&&o.st==='lot'){const[cx,cy]=busCenter(b),[ox,oy]=busCenter(o),a=hAng(b)+(b.jit||0);
   bd=Math.max(4,(ox+(o.jx||0)-cx-(b.jx||0))*Math.cos(a)+(oy+(o.jy||0)-cy-(b.jy||0))*Math.sin(a)-boardSize(b)[0]/2-boardSize(o)[0]/2+4)}
  b.bump={t:0,dist:bd,blk:pc.blocker};fx.push({k:'blk',b:b.id,blk:pc.blocker,dist:b.bump.dist,t:0,life:.95});sfx('bump');buzz('blocked');moodTmp='😮';moodUntil=time+1.1;return}
 if(!bayFree(b)){objBlocked();b.bump={t:0,dist:4,blk:-1};sfx('bump');buzz('blocked');toast(b.heavy?'Needs 2 spots':!END.on&&slots[0].bus<0&&lv.n>=BOOST[0].lv?'No spots · Lift?':'No spots');return}
 if(END.on&&jamWarnTap(b))return;
 objTap();sfx('tap');buzz('tap');sendOff(b,0);
}
// a vehicle pulls out: count it, lift barriers, roll the next one out of its garage, flip the turning vehicles, open the back lot
function leaveLot(b){anaMove();objReveal(b);if(!b.belt)cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=-1);b.sz=boardSize(b);b.sz0=b.sz.slice();if(hintBus===b.id)hintBus=-1;if(reliefRun.hintId===b.id)clearReliefHint();b.hid=false;b.spin=0;if(!b.sent){b.sent=1;dep++;objSend(b);lightsOnLeave()}
 if(b.pc!==undefined){b.pc=undefined;b.painted=1}
 if(b.gar!==undefined){const g=gars[b.gar];if(g.qi<g.q.length)g.cool=.32}
 for(const br of bars)if(!br.open&&dep>=br.n){br.open=true;objBarrier();br.cells.forEach(([x,y])=>{const i=y*lv.cols+x;if(occ[i]===20000+br.id)occ[i]=-1});sfx('lift');
  const[cx,cy]=barCenter(br);for(let k=0;k<10;k++)fx.push({k:'spark',x:cx,y:cy,vx:(Math.random()-.5)*160,vy:(Math.random()-.5)*160,t:0,life:.5,c:'#ffd02b'})} // barrier gone: parked cars keep the pose they settled with at level start; a freed neighbour never re-poses them
 // turning vehicles no longer flip round each time something else leaves (it looked like spinning in circles); tapping one that is blocked still turns it round
 checkPart();
 for(const o of buses)if(o.lock&&o.lock===dep&&o.st==='lot'){o.pop=0;sfx('lift');const[cx,cy]=busCenter(o);for(let k=0;k<12;k++)fx.push({k:'spark',x:cx,y:cy,vx:(Math.random()-.5)*170,vy:(Math.random()-.5)*170,t:0,life:.55,c:COL[o.color].c})}
 refreshLot()}
function checkPart(){if(lv&&!partOpen&&!buses.some(o=>o.part===1&&(o.st==='lot'||o.st==='gar'))){partOpen=true;objSplitOpen();toast('Back open!',1400);sfx('lift');refreshLot()}}
function flip(o){o.jitFrom=o.jit||0;o.jxFrom=o.jx||0;o.jyFrom=o.jy||0;o.dir=(o.dir+2)%4;o.spin=1;if(o.st==='lot')settleJit(o);if(reliefRun.hintId===o.id)clearReliefHint()}
function barCenter(br){const xs=br.cells.map(c=>c[0]),ys=br.cells.map(c=>c[1]);return[gpx((Math.min(...xs)+Math.max(...xs)+1)/2),gpy((Math.min(...ys)+Math.max(...ys)+1)/2)]}
// hidden vehicles show their color once their road is clear
function refreshLot(){if(!lv)return;for(const o of buses)if(o.st==='lot'&&o.hid&&!(lv.split&&!partOpen&&o.part===2)&&canGo(o,occ,lv.cols,lv.rows)>=0){objReveal(o);o.hid=false;o.pop=0;const[cx,cy]=busCenter(o);
 for(let k=0;k<10;k++)fx.push({k:'spark',x:cx,y:cy,vx:(Math.random()-.5)*150,vy:(Math.random()-.5)*150,t:0,life:.5,c:COL[o.color].c})}}
function liftToVip(b){if(END.on)return;if(slots[0].bus>=0){pick=false;toast('VIP full');updateBar();return}
 if(!pay('lift',BOOST[0].cost)){pick=false;toast('Lift · '+BOOST[0].cost+' coins');updateBar();return}
 pick=false;objTap();leaveLot(b);let[cx,cy]=busCenter(b);cx+=(b.jx||0);cy+=(b.jy||0);b.slot=0;slots[0].bus=b.id;b.st='drive';b.brk=0;b.rv=0;b.lift=true;b.rt=makeRoute([[cx,cy],slotCenter(0)]);b.d=0;b.v=0;b.hd=hAng(b)+(b.jit||0);sfx('lift');warnT=-1;updateBar()}
function boost(i){if(END.on)return;const bo=BOOST[i];ensureAudio();if(state!=='play'||!lv||lv.n<bo.lv)return;
 if(bo.k==='lift'){slotTap(0);return}
 const c=costOf(bo);if(!canPay(bo.k,c)){toast(bo.name+' · '+c+' coins');return}
 if(bo.k==='spot'){const li=slots.findIndex(x=>!x.open);if(li<0){toast('All spots open');return}pay('spot',c);openSpot(li);updateBar();return}
 if(bo.k==='pull'){if(pullPick){pullPick=false;updateBar();return}
  const tg=pullTargets();
  if(!tg.length){toast(slots.some(sl=>sl.bus>=0&&buses[sl.bus].st==='park'&&wantsMore(buses[sl.bus]))?'No riders yet':'Park first');return}
  if(tg.length===1){applyPull(tg[0]);return}
  pick=false;pullPick=true;sfx('ui');toast('🧲 Tap a car',1600);updateBar();return}
 if(bo.k==='mix'){if(!mixLot()){toast('Nothing to mix');return}pay('mix',c);sfx('lift');toast('🎨 Mixed!');updateBar()}}
// Mix: shuffle colors among lot and garage vehicles with the same seat count, so every rider still has a ride
function mixLot(){if(END.on)return false;const grp={};for(const b of buses)if((b.st==='lot'||b.st==='gar'||b.st==='belt')&&b.color!==LIMO&&b.pc===undefined&&b.sc===undefined)(grp[b.cap]=grp[b.cap]||[]).push(b);
 let ch=false;const r=Math.random;
 for(const k in grp){const g=grp[k];if(g.length<2)continue;const cs=g.map(b=>b.color);for(let t=0;t<6;t++){shuffle(r,cs);if(cs.some((c,i)=>c!==g[i].color))break}
  g.forEach((b,i)=>{if(b.color!==cs[i]){b.color=cs[i];ch=true;if(b.st==='lot'){b.pop=0;const[cx,cy]=busCenter(b);for(let q=0;q<6;q++)fx.push({k:'spark',x:cx,y:cy,vx:(Math.random()-.5)*140,vy:(Math.random()-.5)*140,t:0,life:.45,c:COL[b.color].c})}}})}
 return ch}
// Pull (replaces Sort, v5.54): tap Pull, then tap a parked bay car (auto
// when only one can take riders). That car's matching riders jump to the
// front of the line and board it first. Sort only moved ring cells, and
// the line re-packed by arrival order, so it felt like it did nothing;
// Pull changes the order itself (seq) and marks the riders for that car.
function needColors(){const n=new Set();for(const sl of slots){if(sl.bus<0)continue;const b=buses[sl.bus];if(b.st==='park'&&wantsMore(b)){if(sideRoom(b,b.color)>0)n.add(b.color);if(b.sc!==undefined&&sideRoom(b,b.sc)>0)n.add(b.sc)}}return n}
function pullCandidates(b){const out=[];
 for(const q of ring)if(q&&canBoard(q,b))out.push(q);
 for(const F of feeders)for(const q of F.q)if(canBoard(q,b))out.push(q);
 return out.sort((x,y)=>x.seq-y.seq)}
function clearStalePull(){const live=q=>{if(q.pull===undefined)return;const b=buses[q.pull];
  if(!b||b.st!=='park'||!wantsMore(b))delete q.pull};
 for(const q of ring)if(q)live(q);for(const F of feeders)for(const q of F.q)live(q)}
function pullTargets(){clearStalePull();const out=[],seen=new Set();
 slots.forEach((sl,i)=>{if(sl.bus<0||seen.has(sl.bus))return;const b=buses[sl.bus];
  if(b.st==='park'&&wantsMore(b)&&pullCandidates(b).length){seen.add(sl.bus);out.push(i)}});
 return out}
function applyPull(i){if(END.on)return false;const sl=slots[i],b=sl&&sl.bus>=0?buses[sl.bus]:null;
 if(!b||b.st!=='park'||!wantsMore(b)){pullPick=false;updateBar();return false}
 const cand=[];{let ra=sideRoom(b,b.color),rb=b.sc!==undefined?sideRoom(b,b.sc):0;for(const q of pullCandidates(b)){if(q.c===b.color&&ra>0){cand.push(q);ra--}else if(b.sc!==undefined&&q.c===b.sc&&rb>0){cand.push(q);rb--}}}
 if(!cand.length){pullPick=false;toast('No riders yet');updateBar();return false}
 if(!pay('pull',BOOST[2].cost)){pullPick=false;toast('Pull · '+BOOST[2].cost+' coins');updateBar();return false}
 pullPick=false;
 seqMin-=cand.length;cand.forEach((q,k)=>{q.seq=seqMin+k;q.pull=b.id}); // front of the whole line, in order
 // the magnet takes them now: out of the loop or the road line, walking
 // the usual route through the opening to the car (no teleport)
 for(const q of cand){const ri=ring.indexOf(q);
  if(ri>=0){ring[ri]=null;ringN--}
  else for(const F of feeders){const fi=F.q.indexOf(q);if(fi>=0)F.q.splice(fi,1)}
  onBoard(q,b);release(q,q.dx??q.x,q.dy??q.y,b);delete q.pull}
 sfx('coin');toast('🧲 Pulled!');updateBar();return true}
$('b0').onclick=()=>boost(0);$('b1').onclick=()=>boost(1);$('b2').onclick=()=>boost(2);$('b3').onclick=()=>boost(3);

// ===== the crowd loop =====
function rowPos(){const a=[];for(let r=0;r<NR;r++){const p=ringAt(r*ROWR+phi);a.push([p.x,p.y,-Math.sin(p.a),Math.cos(p.a)])}return a}
function cellXY(rp,r,l){const p=rp[r],o=(l-(NLR-1)/2)*LANE;return[p[0]+p[2]*o,p[1]+p[3]*o]}
const crossed=(a0,a1,S)=>Math.floor((a1-S)/RT)!==Math.floor((a0-S)/RT);
function targetFor(c){for(const sl of slots){if(sl.bus<0)continue;const b=buses[sl.bus];if(b.st==='park'&&sideRoom(b,c)>0)return b}return null}
function myTurn(F){const sq=F.q[0].seq;for(const G of feeders)if(G!==F&&G.q.length&&G.q[0].seq<sq)return false;return true}
let RP=[];
let crowdK=1,crowdKt,pourDone=false;
// Crowd color gathering, ported from Parkle 1 (drawRingQueue): display only.
// Each color keeps a stable place in the order (assigned when it first
// appears on the loop, dropped when it leaves), riders sort by that color
// order then queue seq, targets spread evenly round the circle, and each
// rider's display position eases toward its target every frame
// (kRing=min(1,dt*2.2)), so same colors walk together in one solid block
// with no stragglers. Logical ring cells never move, so queue order, rider
// counts, gate timing, boarding, mechanics and people design are unchanged.
// Entering and tourist-group riders gather too (a group shares one color and
// consecutive seq, so it stays together). Hidden luggage gathers as its own
// grey block, never by its secret color.
const crowdKey=q=>!q?-1:(q.lug&&fulls<1)?99:q.c;
const CONVEYOR=true;const GROUP_MAX=200,grouped=()=>!!(lv&&lv.n<=GROUP_MAX)&&globalThis.__qOff!==true;let crowdOrd={},crowdOrdSeq=0,crowdOrdLv=null;
function crowdScore(i,c){if(c<0||!NR)return 0;const r=Math.floor(i/NLR),l=i%NLR;let n=0;
 for(const[rr,ll,w]of[[r,l-1,3],[r,l+1,3],[(r+NR-1)%NR,l,1],[(r+1)%NR,l,1]]){if(ll<0||ll>=NLR)continue;const q=ring[rr*NLR+ll];if(q&&crowdKey(q)===c)n+=w}
 return n}
function crowdAdjacency(){let same=0,tot=0;for(let i=0;i<ring.length;i++){const q=ring[i];if(!q)continue;const r=Math.floor(i/NLR),l=i%NLR;
  for(const j of[l+1<NLR?i+1:-1,((r+1)%NR)*NLR+l]){if(j<0)continue;const o=ring[j];if(!o)continue;tot++;if(crowdKey(q)>=0&&crowdKey(q)===crowdKey(o))same++}}
 return{same,tot}}
// levels 1-200: people step onto the loop only at the back of the line (the tail row or the free row right behind it),
// so nobody has to walk round the loop to their place
function tailOk(r){if(!grouped()||state!=='play'||globalThis.__kf===undefined)return true; // his rule (Dec 21): no delay, a rider steps on as soon as there is room
let n=0,best=-1,bd=1e9;for(let i=0;i<ring.length;i++)if(ring[i]){n++;}
 if(n<1)return true;const occ=new Array(NR).fill(0);for(let i=0;i<ring.length;i++)if(ring[i]&&!ring[i].ent)occ[Math.floor(i/NLR)]++; // someone still stepping on is not the back of the line
 // the tail row: an occupied row whose row behind is empty (the line runs head-first toward higher rows)
 for(let rr=0;rr<NR;rr++)if(occ[rr]&&!occ[(rr-1+NR)%NR]){const d=((rr-r)%NR+NR)%NR;if(d<bd){bd=d;best=rr}}
 if(best<0)return true;const K=Math.max(1,Math.floor(NR*(globalThis.__kf??.45))),d=((best-r)%NR+NR)%NR;return d<=K}
function entryLane(r,q){if(!tailOk(r)){if(globalThis.__entryRefuse)globalThis.__entryRefuse++;return -1}let best=-1,bs=-1;const cl=grouped()?new Set(ring.filter(o=>o&&o.ent&&o.ec!==undefined).map(o=>o.ec)):null;for(let l=0;l<NLR;l++){const i=r*NLR+l;if(ring[i]||(cl&&cl.has(i)))continue; // levels 1-200: a spot someone is still stepping onto is taken
  const sc=crowdScore(i,crowdKey(q));if(sc>bs){bs=sc;best=l}}return best}
function crowdGather(dt){if(!NR)return 0;const rp=RP.length===NR?RP:rowPos();
 if(crowdOrdLv!==lv){crowdOrdLv=lv;crowdOrd={};crowdOrdSeq=0}
 const list=[],here=new Set();
 for(let i=0;i<ring.length;i++){const q=ring[i];if(!q)continue;const c=crowdKey(q);
  here.add(c);if(crowdOrd[c]==null)crowdOrd[c]=++crowdOrdSeq;list.push({q,i,c})}
 for(const c in crowdOrd)if(!here.has(+c))delete crowdOrd[c];
 // within a color the longest-waiting rider is at the front (the end that reaches the exit first), newcomers at the back
 list.sort((a,b)=>crowdOrd[a.c]-crowdOrd[b.c]||b.q.seq-a.q.seq);
 // Parkle 1 target: AO[floor(k*AO.length/list.length)], slots in ring order
 const total=ring.length;let moved=0;
 // packed like a real line: the k-th rider stands in spot k, so when someone boards or joins, the riders behind step
 // up or back by one spot instead of everyone sliding round the loop
 // conveyor (how the reference bus game moves its crowd): every rider keeps the spot they stepped into and the whole
 // loop turns as one piece. Color blocks come from the order people stand in on the road; nobody re-sorts on the loop,
 // so nobody walks across the crowd. Riders of a parked car's color peel off as they pass the opening.
 if(CONVEYOR){for(const e of list){e.q.ct=e.i;e.q.rk=0;const[tx,ty]=cellXY(rp,Math.floor(e.i/NLR),e.i%NLR);e.q.tx=tx;e.q.ty=ty}return 0}
 const last={};list.forEach((e,k)=>{last[e.c]=k});
 list.forEach((e,k)=>{const tgt=k;e.q.ct=tgt;e.q.rk=last[e.c]-k; // rk: place in its color line counted from the front
  const[cx,cy]=cellXY(rp,Math.floor(e.i/NLR),e.i%NLR),[tx,ty]=cellXY(rp,Math.floor(tgt/NLR),tgt%NLR);
  e.q.tx=tx;e.q.ty=ty;if(tgt!==e.i)moved++});
 return moved}
const regroupCrowd=()=>crowdGather(1/60);
// Display movement stays on the loop track: a rider is an arc distance (ds)
// plus a lane offset (dl), never a straight chord across the island. The
// loop carries ds forward with phi; gathering walks ds the short way round
// the oval to the color-block target. Boarding exits walk the same arc to
// the designated opening at the bottom (L.sG / gateX,gateY), then the
// footpath to the bay. Only rush (every remaining vehicle parked, no car
// left to select) may cut straight to the vehicle.
const wrapArc=d=>((d%RT)+RT*1.5)%RT-RT/2;const cs0=g=>g>ROWT*2.4;
// the furthest a rider's centre may sit from the middle of the lane: their whole body always stays between the
// lane's edges, never over the island or the grass outside
const laneMax=()=>HW-RIDER_R-1;let crowdClock=0;const WALK_V=globalThis.__walkV??218,walkCap=()=>WALK_V/(PPL_K*holdSpeed()); // his pick (Dec 20): a brisk walk, about 1.5x the 150 px/s riders walk down the road, the fastest a rider ever moves while joining their color
// +1 when a positive lane offset points toward the island at this spot on the loop, -1 when it points outward
function inSide(ds){const p=ringAt(ds);return(-Math.sin(p.a)*(L.ocx-p.x)+Math.cos(p.a)*(L.ocy-p.y))>0?1:-1}
function arcXY(ds,dl){const p=ringAt(ds);return[p.x-Math.sin(p.a)*dl,p.y+Math.cos(p.a)*dl]}
function arcProject(x,y){let bi=0,bd=1e18;for(let i=0;i<RG.pts.length;i+=2){const dx=RG.pts[i][0]-x,dy=RG.pts[i][1]-y,d=dx*dx+dy*dy;if(d<bd){bd=d;bi=i}}
 for(let i=Math.max(0,bi-2);i<Math.min(RG.pts.length,bi+3);i++){const dx=RG.pts[i][0]-x,dy=RG.pts[i][1]-y,d=dx*dx+dy*dy;if(d<bd){bd=d;bi=i}}
 const ds=RG.len[bi],p=ringAt(ds);return[ds,(x-p.x)*-Math.sin(p.a)+(y-p.y)*Math.cos(p.a)]}
function exitRoutePts(q,x,y,b){
 const sx=parkCenter(b)[0];
 if(rush&&!grouped()){const top=y<L.ocy; // levels 1-200: even when every car is parked, riders follow the loop to the opening
  return(top?[[x,y],[L.ocx,L.ocy-L.ory*.45],[L.ocx,L.ocy+L.ory*.55],[lerp(L.ocx,sx,.5),lerp(L.ocy+L.ory,T+6,.6)],[sx,T+6],[sx,L.slotY-4]]:[[x,y],[lerp(x,sx,.55),lerp(y,T+6,.7)],[sx,T+6],[sx,L.slotY-4]])}
 const[ds0,dl0]=(q&&q.ds!==undefined&&q.dl!==undefined)?[q.ds,q.dl]:arcProject(x,y);
 const delta=wrapArc(L.sG-ds0),dlG=-laneMax(),n=Math.max(1,Math.ceil(Math.abs(delta)/9)),pts=[[x,y]];
 for(let i=1;i<=n;i++){const u=i/n;pts.push(arcXY(ds0+delta*u,lerp(dl0,dlG,u)))}
 pts.push([L.gateX,L.gateY],[L.gateX,L.gateY+7],[lerp(L.gateX,sx,.5),lerp(L.gateY+7,T+6,.65)],[sx,T+6],[sx,L.slotY-4]);
 return pts.filter((p,i,a)=>i===0||Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1])>.5)}
// color runs in gathered (target) order: every color must be exactly 1 run
function crowdRuns(){const list=ring.filter(Boolean).slice()
  .sort((a,b)=>(a.ct??0)-(b.ct??0)||a.seq-b.seq);const runs={};let prev=null;
 for(const q of list){const c=crowdKey(q);if(c!==prev){runs[c]=(runs[c]||0)+1;prev=c}}
 // the loop is a circle: a block that runs past the last spot into the first is still one block
 if(list.length>1){const a=crowdKey(list[0]);if(a===crowdKey(list[list.length-1])&&runs[a]>1)runs[a]--}
 return runs}
// March in: the riders who start on the loop walk down their road in a calm column and along the inside edge of the
// loop to their own spot in their color line. The loop stays still until the parade is done. Which riders are on
// the loop, and in what order they joined, is exactly the opening fill as always: only the walk is shown.
let introT=0;
function walkPath(q,F,pd0,lane){const pa=feedPath(F),o=(lane-(NLR-1)/2)*LANE,pts=[];
 for(let d=pd0;d>HW;d-=4){const p=pathAt(pa,d);pts.push([p.x-Math.sin(p.a)*o,p.y+Math.cos(p.a)*o])}
 const pe=pathAt(pa,HW);const e0=[pe.x-Math.sin(pe.a)*o,pe.y+Math.cos(pe.a)*o];pts.push(e0);
 const[ds0,dl0]=arcProject(e0[0],e0[1]),delta=wrapArc(q.ds-ds0),n=Math.max(2,Math.ceil(Math.abs(delta)/5)),walk=CONVEYOR?q.dl:inSide(ds0)*laneMax();
 for(let k=1;k<=n;k++){const u=k/n,s=ds0+delta*u,rem=Math.abs(delta)*(1-u),toW=Math.min(1,Math.abs(delta)*u/18),toS=rem<ROWR*1.4?1-rem/(ROWR*1.4):0;
  const dl=lerp(lerp(dl0,walk,toW),q.dl,toS*toS*(3-2*toS));pts.push(arcXY(s,dl))}
 const len=[0];for(let k=1;k<pts.length;k++)len.push(len[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));
 return{pts,len,tot:len[len.length-1],s:0,v:0}}
// Bigger starting color blocks (levels 1-100, like the reference clip): the same riders start on the loop in the
// same cells, each road's starting group just stands grouped by color. Who is on the loop is unchanged, so how the
// level plays is unchanged; only the look is calmer.
const START_BLOCKS_MAX=200; // released 100 levels at a time
function startBlocks(){if(!lv||lv.n>START_BLOCKS_MAX)return;
 // cells in order round the loop; each keeps the road that filled it, so each road still sends the same number of people
 const cells=[],rs=[],road=[];for(let i=0;i<ring.length;i++){const q=ring[i];if(q){cells.push(i);rs.push(q);road.push(q.fF)}}
 if(rs.length<2)return;const first={};rs.forEach((q,k)=>{const key=crowdKey(q);if(first[key]===undefined)first[key]=k});
 const sorted=rs.slice().sort((a,b)=>first[crowdKey(a)]-first[crowdKey(b)]||a.seq-b.seq);
 cells.forEach((c,k)=>{const q=sorted[k];ring[c]=q;q.ct=c;q.fF=road[k]})}
function marchIn(){const W=[];for(const q of ring){if(!q)continue;const tg=q.ct??ring.indexOf(q);q.ent=0;q.ox=q.oy=0;q.gx=q.gy=0;
  q.ds=((Math.floor(tg/NLR)*ROWR+phi)%RT+RT)%RT;q.dl=(tg%NLR-(NLR-1)/2)*LANE;q.vs=q.vl=0;W.push(q)}
 if(globalThis.__noMarch){for(const q of W){[q.dx,q.dy]=arcXY(q.ds,q.dl);q.x=q.dx;q.y=q.dy}return}
 let maxL=0;
 for(const F of feeders){const mine=W.filter(q=>(q.fF||feeders[0])===F),pe=pathAt(feedPath(F),HW),[dsF]=arcProject(pe.x,pe.y);
  // the riders going furthest lead the column, so nobody walks past a rider who has already reached their spot
  mine.sort((a,b)=>Math.abs(wrapArc(b.ds-dsF))-Math.abs(wrapArc(a.ds-dsF)));
  mine.forEach((q,k)=>{q.iw=walkPath(q,F,HW+8+Math.floor(k/NLR)*ROWT,k%NLR);maxL=Math.max(maxL,q.iw.tot)});
  const rows=Math.ceil(mine.length/NLR);for(const q of F.q){q.pd+=rows*ROWT+8;fPlace(F,q)}}
 const V=Math.max(110,Math.min(230,maxL/2.3));for(const q of W){q.iw.V=V;const p=q.iw.pts[0];q.dx=q.x=p[0];q.dy=q.y=p[1]}
 introT=W.length?maxL/V+.6:0}
function introStep(q,dt){const w=q.iw;const rem=w.tot-w.s;let vt=w.V;if(rem<26)vt=Math.max(18,w.V*rem/26);w.v+=(vt-w.v)*Math.min(1,dt*5);w.s=Math.min(w.tot,w.s+w.v*dt);
 let lo=0,hi=w.len.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(w.len[m]<=w.s)lo=m;else hi=m}
 const a=w.pts[lo],b=w.pts[hi],u=(w.s-w.len[lo])/Math.max(1e-6,w.len[hi]-w.len[lo]);q.dx=q.x=a[0]+(b[0]-a[0])*u;q.dy=q.y=a[1]+(b[1]-a[1])*u;
 if(w.s>=w.tot-.05){q.iw=null;[q.dx,q.dy]=arcXY(q.ds,q.dl);q.x=q.dx;q.y=q.dy}}
// Dec 20 (his rule, levels 1-200 first): a rider who steps onto the loop beside another color walks along the lane to
// the near end of their own color's block, and the riders in between each step one spot toward where they came in.
// Riders already in place never move otherwise, so the loop stays in color blocks with no reshuffling. Walking back
// against the loop is slow (at most standing still while it turns), so going back is only for a block a few rows behind.
let crowdShift={};const joiners=[],JOIN_BACK_ROWS=3,HEAL=globalThis.__heal===true;let healT=0;
// Dec 21 (levels 1-200): the loop is one line in the order people arrived. When someone boards, the people behind them
// step up one spot to close the gap, so the empty spots are always at the back of the line and newcomers join right
// behind the last arrival. The lines arrive in color groups, so the loop stays in color blocks with nobody walking across.
function packLine(first){const N=ring.length;if(!N)return;const rs=[];for(let i=0;i<N;i++)if(ring[i])rs.push(ring[i]);if(rs.length<2)return;
 // the line keeps the order people arrived in: the first arrival stays put at the front, everyone else stands right
 // behind the person who arrived before them, so newcomers join the back and a gap closes by the riders behind stepping up
 // a newcomer whose color is already on the loop walks up to that color's block (the people behind step back one spot)
 const f0={};for(const q of rs){const k=crowdKey(q);if(f0[k]===undefined||q.seq<f0[k])f0[k]=q.seq}
 // his pick (Dec 21): nobody steps back to let a newcomer in; a newcomer joins the back of the line (the queue already
 // comes in color groups), so a color that came far apart in the line may briefly stand in two blocks
 if(globalThis.__f0===true)rs.sort((a,b)=>f0[crowdKey(a)]-f0[crowdKey(b)]||a.seq-b.seq);else rs.sort((a,b)=>a.seq-b.seq);const head=ring.indexOf(rs[0]),was=new Map();for(let i=0;i<N;i++)if(ring[i])was.set(ring[i],i);for(let i=0;i<N;i++)ring[i]=null;
 // everyone keeps the lane they stand in: the next person in line stands beside the one ahead if that side is free,
 // otherwise one row further back in their own lane (a step up is always straight forward, never across)
 if(globalThis.__laneKeep!==false){const pos=[];let r=Math.floor(head/NLR),taken=new Set(),ok=true,rows=1,spare=N-rs.length;
  for(let k=0;k<rs.length;k++){const q=rs[k];let w=k===0?head%NLR:was.get(q)%NLR;
   if(k>0&&taken.has(w)){ // their side of this row is taken: leave a gap there if the loop has room, else step beside
    if(spare>0||taken.size>=NLR){if(taken.size<NLR)spare-=NLR-taken.size;r=(r-1+NR)%NR;taken=new Set();rows++;if(rows>NR){ok=false;break}}
    else if(!first&&globalThis.__spareSwitch===false){ok=false;break}else{for(let l=0;l<NLR;l++)if(!taken.has(l)){w=l;break}}}
   taken.add(w);pos.push(r*NLR+w)}
  if(ok){rs.forEach((q,k)=>{ring[pos[k]]=q});return}
  if(!first&&globalThis.__spareSwitch===false){ // the people standing stay put; anyone still stepping on heads for the first free spot behind the back of the line
   let back=-1;for(const q of rs)if(!q.ent){ring[was.get(q)]=q;back=was.get(q)}
   let c=back<0?head:back;for(const q of rs){if(!q.ent)continue;let k=0;do{c=((c-1)%N+N)%N;k++}while(ring[c]&&k<=N);if(k>N){ring[was.get(q)]=q;continue}ring[c]=q}
   for(const q of rs)if(!ring.includes(q))ring[was.get(q)]=q;return}} // no room to close up without someone changing lanes: everyone stays where they stand
 // within each row people keep the lane they stand in where they can, so a step up moves them forward, not across
 const byRow=new Map();rs.forEach((q,k)=>{const t=((head-k)%N+N)%N,r=Math.floor(t/NLR);if(!byRow.has(r))byRow.set(r,{cells:[],qs:[]});const o=byRow.get(r);o.cells.push(t);o.qs.push(q)});
 for(const{cells,qs}of byRow.values()){const free=new Set(cells),left=[];for(const q of qs){const want=Math.floor(cells[0]/NLR)*NLR+was.get(q)%NLR;if(free.has(want)){ring[want]=q;free.delete(want)}else left.push(q)}
  const rest=[...free];left.forEach((q,k)=>{ring[rest[k]]=q})}}
// color runs round the loop, in spot order (empty spots skipped): [{k,cells:[...]}]
function loopRuns(){const occ=[];for(let i=0;i<ring.length;i++)if(ring[i])occ.push(i);const runs=[];
 for(const i of occ){const k=crowdKey(ring[i]),r=runs[runs.length-1];if(r&&r.k===k)r.cells.push(i);else runs.push({k,cells:[i]})}
 if(runs.length>1&&runs[0].k===runs[runs.length-1].k){const l=runs.pop();runs[0].cells=l.cells.concat(runs[0].cells)}
 return runs}
// move rider q to spot T: the riders (and gaps) in between each step one spot toward where q stood
// a rider still stepping onto the loop is never shifted (their step would jump): the move waits a moment instead
function segBusy(X,T,fwd){const N=ring.length,m=k=>((k%N)+N)%N;for(let k=X;m(k)!==m(T);k+=fwd?1:-1){const o=ring[m(fwd?k+1:k-1)];if(o&&o.ent)return true}return false}
function shiftTo(X,T,fwd){const N=ring.length,m=k=>((k%N)+N)%N,q=ring[X];
 if(fwd){for(let k=X;m(k)!==m(T);k++)ring[m(k)]=ring[m(k+1)]}else{for(let k=X;m(k)!==m(T);k--)ring[m(k)]=ring[m(k-1)]}ring[m(T)]=q}
// Dec 20 (his rule, levels 1-200 first): a rider who is not with their color walks along the lane to the near end of
// their color's biggest block (a new color goes to the nearest edge between two blocks), and the riders in between each
// step one spot. Riders already with their color never move. Going back against the loop is slow (at most standing
// still while it turns), so a rider only goes back to a block a few rows behind.
function joinColor(q){const N=ring.length,X=ring.indexOf(q);if(X<0||!N)return false;const c=crowdKey(q),runs=loopRuns();
 const fd=i=>((i-X)%N+N)%N,bd=i=>((X-i)%N+N)%N;const mine=runs.find(r=>r.cells.includes(X));
 const same=runs.filter(r=>r.k===c&&r!==mine),big=same.reduce((m,r)=>!m||r.cells.length>m.cells.length?r:m,null);
 if(big&&mine&&mine.k===c&&mine.cells.length>=big.cells.length)return false; // already in its color's biggest block
 if(big){const first=big.cells[0],last=big.cells[big.cells.length-1],f=fd(first),bk=bd(last);
  if(bk<=NLR*JOIN_BACK_ROWS&&bk<=f){const T=(last+1)%N;if(segBusy(X,T,false))return null;shiftTo(X,T,false);return true}
  {const T=(first-1+N)%N;if(segBusy(X,T,true))return null;shiftTo(X,T,true);return true}}
 // first of its color: if it stands inside another color's block, it walks forward to that block's end
 if(mine&&mine.k!==c){const last=mine.cells[mine.cells.length-1];if(last!==X){if(segBusy(X,last,true))return null;shiftTo(X,last,true);return true}}
 return false}
function updateCrowd(dt){
 if(introT>0){introT-=dt;for(const q of ring)if(q&&q.iw)introStep(q,dt);if(ring.some(q=>q&&q.iw))return updateLinesOnly(dt);introT=0}
 // the loop walks faster while it has room to fill: much faster as a level starts, a bit faster whenever gaps open.
 // Every change in pace is eased, so nobody lurches and every step still animates.
 const cap=ring.length||1,fill=ringN/cap,waiting=feeders.some(F=>F.q.length);if(!pourDone&&(fill>.9||!waiting))pourDone=true;
 // while a parked vehicle is waiting for riders, everyone on the loop walks 3x their pace so its color reaches the opening sooner
 const boarding=state==='play'&&slots.some(sl=>{const b=sl.bus>=0&&buses[sl.bus];return b&&b.st==='park'&&wantsMore(b)&&(ring.some(q=>q&&canBoard(q,b))||(ringN<ring.length&&feeders.some(F=>F.q.slice(0,NLR).some(q=>canBoard(q,b)))))});/* Dec 20: also full pace while its riders wait at the front of a road line, so empty spots reach the roads fast and they step straight in *//* Dec 20 (his rule): 3x only while a parked car has matching riders on the loop; otherwise the loop strolls 30% slower so he sees there's nothing to wait for */
 // no parked car matches anyone yet: the loop strolls 30% slower; a matching car parks: everyone walks 3x until it fills.
 // Every change in pace eases in and out (smoothed twice, so there is no sudden start or stop of the slow-down).
 const tgtK=rush?3:boarding?+(globalThis.__boostK||(grouped()?2:3)):/* levels 1-200 (his pick, Dec 21): 2x while matching riders wait, calmer */(!waiting?1:!pourDone?1.85:fill<.85?1.4:1)*(pourDone?.7:1);
 crowdKt=(crowdKt??crowdK)+(tgtK-(crowdKt??crowdK))*Math.min(1,dt*2.4);crowdK+=(crowdKt-crowdK)*Math.min(1,dt*2.4);
 ringV+=(RSPD*crowdK-ringV)*Math.min(1,dt*3);const p0=phi,phiDelta=ringV*dt;phi+=phiDelta;RP=rowPos();
 for(let r=0;r<NR;r++){const a0=r*ROWR+p0,a1=r*ROWR+phi;
  for(const F of feeders){if(!F.q.length||!crossed(a0,a1,feedPath(F).sv))continue;
   for(let n=0;n<NLR;n++){const q=frontPick(F);if(!q)break;
    if(END.on&&q.wg!==undefined&&!endGroupActive(q.wg))break; // Endless queue rule: a group past the front 4 waits in the line; nobody behind it can pass
    const l=entryLane(r,q);if(l<0)break;const i=r*NLR+l;
    F.q.splice(F.q.indexOf(q),1);const[cx,cy]=cellXY(RP,r,l);q.ox=q.x-cx;q.oy=q.y-cy;q.gx=q.gy=0;q.dx=q.x;q.dy=q.y;q.ds=q.dl=undefined;q.ent=1;q.ec=i;q.sx=q.x;q.sy=q.y;q.et=-q.j*.18;q.fF=F;ring[i]=q;ringN++}}
 }
 phi=((phi%RT)+RT)%RT;
 // boarding: each parked vehicle pulls riders of its color off the bottom of the loop, about 25 a second, in its own file
 if(state==='play'){let win=null;
  for(const sl of slots){if(sl.bus<0)continue;const b=buses[sl.bus];if(b.st!=='park'||!wantsMore(b)||(b.slot2!==undefined&&sl===slots[b.slot2]))continue;
   if(b.slot===7&&ferry&&!ferry.dock)continue;
   if(b.gNext===undefined||b.gNext<time-.1)b.gNext=time;
   const sx=parkCenter(b)[0];
   for(let guard=0;guard<64&&wantsMore(b);guard++){const due=b.gNext<=time;
    if(!win){win=[];const yb=L.ocy+L.ory*.3,yt=L.ocy-L.ory*.3;for(let r=0;r<NR;r++)if(rush||RP[r][1]>yb||(lv.feats.gates&&RP[r][1]<yt))win.push(r)}
    // first in, first out: of this color's riders standing at the exit end of the loop, the one who has waited longest boards
    let bi=-1,bs=1e18,nAt=0,bg=0;const yb2=L.ocy+L.ory*.3,yt2=L.ocy-L.ory*.3;
    for(let k=0;k<ring.length;k++){const q=ring[k];if(!q||!canBoard(q,b))continue;const qy=q.dy??RP[Math.floor(k/NLR)][1];
     // riders stay in line and only step out at the opening lane at the bottom of the loop (or the top gate on gate levels)
     // Dec 20 first pass: the opening reaches a little past the exit too, and a rider about to slip past steps out first
     // a rider still stepping onto the loop counts by the spot it is heading for, so a fresh row is not carried past the exit
     const cs=q.ent?arcProject(...cellXY(RP,Math.floor(k/NLR),k%NLR))[0]:q.ds;
     const gd=cs!==undefined?wrapArc(cs-L.sG):0,atGate=cs!==undefined?gd>-ROWT*1.6&&gd<ROWT*3.4:qy>yb2;
     const pulled=q.pull===b.id&&!q.ent;
     if(!(rush||pulled||atGate||(lv.feats.gates&&qy<yt2)))continue;nAt++;const key=pulled?q.seq-2e15:gd>ROWT*1.6?q.seq-1e15:q.seq;if(key<bs){bs=key;bi=k;bg=gd}}
    if(bi<0){if(due)b.gNext=time+.05/BOARD_K;break}
    // a rider about to slip past the exit never waits for the boarding beat: no one rides another lap
    if(!due&&!(cs0(bg)))break;
    const q=ring[bi],[x,y]=cellXY(RP,Math.floor(bi/NLR),bi%NLR);ring[bi]=null;ringN--;onBoard(q,b);if(END.on)endNoteBoard(q);release(q,q.dx??x+(q.ox||0),q.dy??y+(q.oy||0),b);b.gNext+=(rush?.03:.05)/BOARD_K/Math.max(1,nAt)}}}
 crowdGather(dt);
 // grouped()/laneMax() cannot change during the rest of this call (nothing below re-enters the entry
 // pickers that toggle __qOff, and HW only moves in layout()), so they are read once here instead of
 // per rider per step: the opening presim runs this loop hundreds of times per level load
 const GRP=grouped(),LM=laneMax();
 // riders walking more than a spot or two use a clear path along the inside edge, and the riders they pass
 // step sideways (whole lanes shift, no squeezing or shrinking) to make room, so nobody walks through the crowd
 crowdClock+=dt;const walkDs=[];{const tw={},tn={};for(const w of ring){if(!w)continue;const k=crowdKey(w);tn[k]=(tn[k]||0)+1;if(w.walk)tw[k]=(tw[k]||0)+1}crowdShift={};for(const k in tn)crowdShift[k]=(tw[k]||0)/tn[k]}
 // a rider walking past others uses the inside edge and the nearest people half-step aside; when most of a color moves
 // together (stepping up after boardings) the block keeps its shape instead
 for(const w of ring)if(w&&w.walk&&w.ds!==undefined&&!(GRP&&(crowdShift[crowdKey(w)]||0)>=.5))walkDs.push(w.ds);
 const kRing=Math.min(1,dt*2.2);for(let i=0;i<ring.length;i++){const q=ring[i];if(!q)continue;
  // a rider stepping onto the loop eases from where they stood into their moving spot: starts at rest, no snap
  // (it eases straight to its color-block spot, so there is no second move once it is on)
  if(q.ent&&GRP){ // levels 1-200: the step onto the loop is a walk toward the moving spot, never faster than a brisk walk
   /* it steps onto the spot it came to at the road's end (never straight across the loop); the line then carries it along the lane to its place */
   const e0=q.ec??i,[cx,cy]=cellXY(RP,Math.floor(e0/NLR),e0%NLR);if(q.ev===undefined){q.ev=0;q.dx=q.dx??q.sx;q.dy=q.dy??q.sy}
   const ddx=cx-q.dx,ddy=cy-q.dy,d=Math.hypot(ddx,ddy),A=420;q.ev=Math.min(walkCap()+Math.max(0,ringV),q.ev+A*dt,Math.sqrt(2*A*d)+Math.max(0,ringV));const st=Math.min(d,q.ev*dt);
   if(d>1e-6){q.dx+=ddx/d*st;q.dy+=ddy/d*st}q.ox=q.dx-cx;q.oy=q.dy-cy;
   if(d-st<.4){q.ent=0;q.ev=undefined;q.ox=q.oy=0;q.dx=cx;q.dy=cy;[q.ds,q.dl]=arcProject(q.dx,q.dy);q.vs=q.vl=0;if(HEAL)joiners.push(q)}continue}
  if(q.ent){q.et+=dt;const u=Math.max(0,Math.min(1,q.et/(.95/Math.min(1.25,Math.sqrt(crowdK))))),e=u*u*(3-2*u),[cx,cy]=cellXY(RP,Math.floor(i/NLR),i%NLR);q.ox=(q.sx-cx)*(1-e);q.oy=(q.sy-cy)*(1-e);q.dx=cx+q.ox;q.dy=cy+q.oy;
   if(u>=1){q.ent=0;q.ox=q.oy=0;[q.ds,q.dl]=arcProject(q.dx,q.dy);q.vs=q.vl=0}continue}
  if(q.ox||q.oy){const d=Math.hypot(q.ox,q.oy),st=d*kRing;q.ox-=q.ox/d*st;q.oy-=q.oy/d*st;if(Math.abs(q.ox)+Math.abs(q.oy)<.05)q.ox=q.oy=0}
  // Parkle 1 gather, on the track: the loop carries the rider forward with
  // phi, and gathering walks the arc (short way round the oval) toward the
  // color-block target, speed-capped. No chord across the island, no flying.
  if(q.ds===undefined||q.dl===undefined){
   if(q.dx!==undefined&&q.dy!==undefined){[q.ds,q.dl]=arcProject(q.dx,q.dy);q.vs=q.vl=0}
   else{q.ds=Math.floor(i/NLR)*ROWR+phi;q.dl=(i%NLR-(NLR-1)/2)*LANE}}
  else q.ds+=phiDelta;
  // Parkle 1 feel: no hard speed caps (they start and stop riders abruptly). Each rider follows its spot with a
  // critically damped spring on the track, so it speeds up gently, slows down gently and never overshoots.
  // the line steps up like real people: when the spot ahead opens, each person moves a beat after the one in front
  if(q.ct!==q.ctN){q.ctN=q.ct;q.ctAt=crowdClock+(q.ctU===undefined||GRP?0:Math.min(.32,.045*(q.rk||0))+q.j*.06)} // levels 1-200: a block steps up together, so it keeps its even spacing
  if(q.ctU===undefined||crowdClock>=q.ctAt)q.ctU=q.ctN;
  const tgt=q.ctU??q.ct??i,ts=Math.floor(tgt/NLR)*ROWR+phi,delta=(d=>GRP&&d<-ROWR*2.5?d+RT:d)(wrapArc(ts-q.ds)), /* levels 1-200: walk on round to the back of the line, never back through it */far=GRP&&Math.abs(delta)>ROWR*1.6,W=(far?3.6:2.4)*(GRP?1:.88+.24*q.j),AM=far?600:300,ins=inSide(q.ds);let tdl=(tgt%NLR-(NLR-1)/2)*LANE;
  const dlm=LM;q.walk=Math.abs(delta)>ROWR*1.6;
  q.edge=!!(q.walk&&!GRP&&globalThis.__edgeG!==true||q.walk&&GRP&&globalThis.__edgeG===true&&(crowdShift[crowdKey(q)]||0)<.5); /* levels 1-200: the line keeps its order, so nobody walks past anyone and nobody steps aside */if(q.edge)tdl=ins*dlm; // walking past the line: along the inside edge, still fully inside the lane (levels 1-200: nobody passes anyone, so everyone keeps their lane)
  else if(ins*tdl>0&&!(GRP&&globalThis.__edgeG!==true)){ // only the one or two people on the inside near a passer-by half-step aside, then step back
   let push=0;for(const w of walkDs){const d=Math.abs(wrapArc(w-q.ds));if(d<ROWR*1.5){const f=1-d/(ROWR*1.5);push=Math.max(push,f*f*(3-2*f))}}
   if(push>0)tdl-=ins*push*LANE*.5}
  tdl=Math.max(-dlm,Math.min(dlm,tdl));
  let as=W*W*delta-2*W*(q.vs||0);as=Math.max(-AM,Math.min(AM,as));{const VM=GRP?(far?walkCap():90):90; /* a brisk walk measured against the moving crowd */q.vs=Math.max(-VM,Math.min(VM,(q.vs||0)+as*dt))}if(q.vs<-ringV){q.vs=-ringV}q.ds+=q.vs*dt; // never walk backwards: a rider ahead of its spot just waits for it
  const WL=W;let al=WL*WL*(tdl-q.dl)-2*WL*(q.vl||0);al=Math.max(-AM,Math.min(AM,al)); {const LV=GRP?(globalThis.__latV??12):60; /* levels 1-200: the rare sideways shuffle in a packed loop is a slow sidestep, never a dash across */q.vl=Math.max(-LV,Math.min(LV,(q.vl||0)+al*dt))}q.dl+=q.vl*dt;{const m=LM;if(q.dl>m){q.dl=m;q.vl=Math.min(0,q.vl)}else if(q.dl<-m){q.dl=-m;q.vl=Math.max(0,q.vl)}}
  const[ax,ay]=arcXY(q.ds,q.dl);q.dx=ax;q.dy=ay}
 if(grouped()&&state==='play'&&globalThis.__pack===true)packLine(); /* his pick (Dec 21, "No waiting"): riders stay where they step onto the loop, like live; __pack=true lines them up by color instead */
 {const again=[];for(const q of joiners)if(ring.includes(q)&&joinColor(q)===null)again.push(q);joiners.length=0;joiners.push(...again)}
 // every so often, the smallest stray patch of a color walks over to its color's block, one rider at a time
 if(grouped()&&HEAL&&state==='play'&&(healT-=dt)<=0){healT=.15;const runs=loopRuns(),small={};for(const r of runs){const o=small[r.k];if(!o)small[r.k]={r,n:1};else{o.n++;if(r.cells.length<o.r.cells.length)o.r=r}}
  for(const k in small){if(small[k].n<2)continue;const cells=small[k].r.cells;const q=ring[cells[cells.length-1]];if(q&&!q.ent&&!q.walk&&!joiners.includes(q))joinColor(q)}}
 updateLinesOnly(dt)}
function updateLinesOnly(dt){
 // waiting lines: each rider walks down its road to its place in line
 // grouped()/walkCap() are read once per call, not per rider: neither can change while this runs
 // (during the opening presim holdSpeed() is pinned at 1, so WC is exact there too)
 const GRP=grouped(),WC=walkCap();
 for(const F of feeders){const cnt=new Array(NLR).fill(0),lastPd={},aheadGo={};for(let i=0;i<F.q.length;i++){const q=F.q[i];
  if(q.lane===undefined||q.lane>=NLR){let m=0;for(let l=1;l<NLR;l++)if(cnt[l]<cnt[m])m=l;q.lane=m}
  const tpd=HW+2+(cnt[q.lane]++)*ROWT+q.j*1.5,tl=q.lane-(NLR-1)/2;
  if(q.pd===undefined){q.pd=tpd;q.ln=tl;q.v=0}
  const gap=q.pd-tpd;let mvd=0;
  const ahd=q.wk===undefined?lastPd[q.lane]:undefined,room=ahd===undefined?1e9:Math.max(0,q.pd-(ahd+ROWT*.8));
  // the line steps up like people do: each person starts a beat after the person in front of them gets going
  const front=q.wk!==undefined||aheadGo[q.lane]===undefined,canGo=front||aheadGo[q.lane]||room>ROWT*.6;
  if(gap>.05&&(q.v||0)<2){q.st=canGo?(q.st||0)+dt:0}else if(gap<=.05)q.st=0;
  const beat=front?0:.05+q.j*.04,held=gap>.05&&(q.v||0)<2&&(q.st||0)<beat;
  if(q.wk===undefined)aheadGo[q.lane]=(q.v||0)>8&&!held;
  if(held){mvd=0}
  else if(gap>.05){const wk=GRP?Math.max(1.3,Math.min(crowdK,1.45)):Math.min(crowdK,1.3),top=Math.min(GRP?WC*.75:1e9,Math.min(150,70+gap*1.4)*(.9+q.j*.2)*wk); /* levels 1-200: one road sends at a time, so its line steps up briskly */q.v=Math.min(top,(q.v||0)+320*wk*dt,Math.sqrt(2*360*wk*gap)+8,Math.sqrt(2*300*room)+(ahd!==undefined?30:0));const st=Math.min(gap,q.v*dt);q.pd-=st;mvd=1}
  else if(gap<-.05){q.pd+=(tpd-q.pd)*Math.min(1,dt*3);q.v=0;mvd=1} // someone joined ahead (a second-wave walker): step back gently, never jump
  else{q.pd=tpd;q.v=0}
  // single file: nobody walks past the person ahead of them in their lane (Parkle 1 keeps the line in order)
  if(q.wk===undefined){const ah=lastPd[q.lane];if(ah!==undefined&&q.pd<ah+ROWT*.8){q.pd=ah+ROWT*.8;q.v=Math.min(q.v||0,40)}lastPd[q.lane]=q.pd}
  if(Math.abs(q.ln-tl)>.01){q.ln+=(tl-q.ln)*Math.min(1,dt*8);mvd=1}else q.ln=tl;
  if(q.wk!==undefined&&q.lx!==undefined){q.x=q.lx;q.y=q.ly} // the line spot is kept apart from where a walker is drawn
  if(q.pd<600||mvd||q.wk!==undefined)fPlace(F,q);
  if(q.wk!==undefined){q.lx=q.x;q.ly=q.y;mvd=1; // a wave rider walking from their car to the line, at a calm walking pace
   if(q.wdel>0)q.wdel-=dt;else{let tx,ty;
    if(q.wstage===0){tx=q.wx;ty=q.wy}else if(q.wstage===1){tx=q.wx;ty=q.ly}else{tx=q.lx;ty=q.ly}
    const dx=tx-q.wpx,dy=ty-q.wpy,d=Math.hypot(dx,dy);
    if(d<2.5){if(q.wstage<2)q.wstage++;else{delete q.wk;delete q.wdel;delete q.wstage;delete q.wx;delete q.wy;delete q.wpx;delete q.wpy;q.x=q.lx;q.y=q.ly;delete q.lx;delete q.ly}}
    else{const v=(100+q.j*20)*(END.on?(END.walkMul||1):1)*(q.wstage===2?clamp(d/30,.35,1):1),st=Math.min(d,v*dt);q.wpx+=dx/d*st;q.wpy+=dy/d*st}}
   if(q.wk!==undefined){q.x=q.wpx;q.y=q.wpy}}
  q.mv+=(mvd-q.mv)*Math.min(1,dt*6)}}
}
// the next rider to step onto the loop from this road: the earliest one standing at the front of a lane
function frontPick(F){if(globalThis.__noLeft)return frontPick0(F);
 return frontPick0b(F)}
function frontPick0(F){const g=globalThis.__qOff;globalThis.__qOff=true;try{return frontPick0b(F)}finally{globalThis.__qOff=g}}
function frontPick0b(F){const other=feeders.reduce((m,G)=>G===F?m:Math.min(m,G.q.length?G.q[0].seq:1e9),1e9);
 // Dec 20 (his rule, levels 1-200 first): with two roads the left line empties first; the right line waits until no earlier rider is left on it
 if(grouped()&&feeders.length>1&&F!==feeders[0]&&feeders[0].q.some(q=>q.seq<(F.q[0]?F.q[0].seq:1e9)))return null;let best=null;const seen=new Array(NLR).fill(0);let n=0;
 for(const q of F.q){if(seen[q.lane])continue;seen[q.lane]=1;n++;if(q.wk!==undefined)continue; // a wave rider still walking to the back of the line never steps straight onto the loop
  if(q.pd<=HW+8+q.j*1.5&&(!best||q.seq<best.seq))best=q;if(n>=NLR)break}
 return best&&best.seq<=other+NLR*3?best:null}
function release(q,x,y,b){const top=y<L.ocy;objBoard(q,b,top);b.res++;if(b.sc!==undefined&&q.c===b.sc)b.res2=(b.res2||0)+1;
 (b.boarded=b.boarded||[]).push({c:q.c,g:q.g,lug:q.lug,j:q.j}); // Rescue returns these exact riders
 // walk the loop track to the designated opening at the bottom, then the
 // footpath to the bay; only rush (no car left to select) cuts straight
 const pts=exitRoutePts(q,x,y,b);
 jumpers.push({c:q.c,j:q.j,b,rt:makeRoute(roundPts(pts,5)),d:0,del:0,x,y,gate:!rush})}

// ===== update =====
// ===== departure chain juice (cosmetic only; never blocks input) =====
// A chain counts full departures completed within CHAIN_WINDOW seconds of
// each other. Motion-off players get a static label and ring, no burst.
const CHAIN_WINDOW=2.5;
let chainN=0,chainLast=-99,cheerStage=0;
function resetChain(){chainN=0;chainLast=-99;cheerStage=0}
const chainNext=(prev,last,now)=>now-last<=CHAIN_WINDOW?prev+1:1;
const motionStill=()=>reduced||save.fx===false;
// Smoke (Dec 21, his pick): every vehicle rolls one of four styles and keeps it
// for the whole level: 0 Soft Exhaust, 1 Dusty Tires, 2 Turbo Vapor, 3 Real
// Puffs. The limo always gets 4, gold smoke with sparkles. Smaller and
// skinnier than the old white circles, gone 40% sooner (lifetimes below are
// the preview lifetimes x0.60). Draw-only: no save field, no level RNG.
const SMOKE_LIFE=[[.69,.99],[.48,.75],[.45,.66],[.81,1.14],[.6,.9]];
const SMOKE_CAP=180;
function smokeStyle(b){if(b.smoke===undefined)b.smoke=b.color===LIMO?4:(Math.random()*4|0);return b.smoke}
function puffRoom(){let n=0;for(const f of fx)if(f.k==='puff')n++;return n<SMOKE_CAP}
function goldSpark(x,y,ca,sa){fx.push({k:'spark',gold:1,x:x+(Math.random()-.5)*9,y:y+(Math.random()-.5)*9,vx:-(ca||0)*14+(Math.random()-.5)*28,vy:-14-Math.random()*24,t:0,life:.35+Math.random()*.3,c:Math.random()<.5?'#ffd02b':'#fff3b0',r:2+Math.random()*2})}
function spawnPuff(b,sty,x,y,ang){if(!puffRoom())return;const ca=Math.cos(ang),sa=Math.sin(ang),[lo,hi]=SMOKE_LIFE[sty],back=sty===1?8:22;
 fx.push({k:'puff',sty,x,y,ang,vx:-ca*back+(Math.random()-.5)*10,vy:-sa*back+(sty===1?3:-7)+(Math.random()-.5)*6,t:0,life:lo+Math.random()*(hi-lo),r:(sty===1?2.8:2.3)+Math.random()*1.3,seed:Math.random()*7});
 if(sty===4&&Math.random()<.6)goldSpark(x,y,ca,sa)}
function emitSmoke(b,dv){if(motionStill()||b.lift||b.v<25)return;const sty=smokeStyle(b),gap=sty===2?11:14;
 b.smokeAcc=Math.min(gap,(b.smokeAcc||0)+b.v*dv);
 while(b.smokeAcc>=gap){b.smokeAcc-=gap;const ca=Math.cos(b.hd),sa=Math.sin(b.hd),[bl,bw]=b.sz;
  const lat=sty===1?(b.smokeSide=-(b.smokeSide||1))*bw*.36:bw*.26; // dusty tires puff at the wheels, the rest at the exhaust
  spawnPuff(b,sty,b.px-ca*bl/2-sa*lat+(Math.random()-.5)*2,b.py-3-sa*bl/2+ca*lat+(Math.random()-.5)*2,b.hd)}}
function burstSmoke(b,x,y,n){if(motionStill())return;const sty=b?smokeStyle(b):(Math.random()*4|0);
 for(let i=0;i<n;i++)spawnPuff(b,sty,x+(Math.random()-.5)*22,y+Math.random()*8,-Math.PI/2)}
function departureJuice(b,sx,sy){
 chainN=chainNext(chainN,chainLast,time);chainLast=time;objFullDeparture(b);
 const still=motionStill(),dst=lv?districtStyleFor(lv.n):null;
 if(chainN>=2){
  // Dec 21 (his pick): the Chain label sits in the grass island inside the loop, so it covers no riders, lines, cars or
  // spots, and a new one replaces the last so two never stack
  for(let k=fx.length-1;k>=0;k--)if(fx[k].k==='chain')fx.splice(k,1);
  fx.push({k:'chain',n:chainN,x:L.ocx,y:L.ocy,isl:1,t:0,life:1.15,still,c:dst?dst.accent:'#e8572a'});
  if(!still){
   const cols=dst?[dst.accent,dst.accent2,'#ffd02b','#ffffff']:['#ffd02b','#ffffff','#ff7aa8'];
   for(let k=0;k<14+chainN*6;k++)fx.push({k:'conf',x:sx+(Math.random()-.5)*22,y:sy-14,vx:(Math.random()-.5)*300,vy:-140-Math.random()*240,g:560,t:0,life:.8+Math.random()*.5,c:cols[k%cols.length],r:Math.random()*6});
   burstSmoke(b,sx,sy+12,5);
  }
  buzz(chainN>=3?'chainBig':'chain');
 }
 // crowd cheer as the lot nears clear: once at 3 vehicles left, once at 1
 const left=buses.filter(x=>x.st!=='gone'&&x.st!=='leave').length;
 const stage=left<=1?2:left<=3?1:0;
 if(stage>cheerStage){
  cheerStage=stage;
  const marks=still?['⭐']:['🎉','⭐','👏','✨','🎉','⭐'];
  marks.forEach((e,i)=>fx.push({k:'emo',m:e,x:L.ocx+(i-(marks.length-1)/2)*34,y:L.ocy-L.ory-6,t:-i*.07,life:1.3,still}));
 }
}
// small chip for the next wave: how many cars drive in, and after how many more vehicles leave
let waveChipTxt=null;
function waveChip(){if(END.on)return;const el=$('wave');if(!el)return;let nx=null;for(const b of buses)if(b.st==='wave'&&(nx===null||b.wt<nx))nx=b.wt;
 let txt='',lab='';
 if(state==='play'&&DROPS.length){txt='🚌 +'+DROPS.length;lab=DROPS.length+' drop-off '+(DROPS.length>1?'buses':'bus')+' arriving'}
 else if(state==='play'&&nx!==null){const k=buses.filter(b=>b.st==='wave'&&b.wt===nx).length,left=Math.max(0,nx-dep);
  txt=left?'🚗 +'+k+'·'+left:'🚗 +'+k;lab=left?k+' more '+(k>1?'cars drive':'car drives')+' in after '+left+' more '+(left>1?'vehicles leave':'vehicle leaves'):k+' more '+(k>1?'cars':'car')+' waiting for a free spot'}
 if(txt===waveChipTxt)return;waveChipTxt=txt;el.style.background='';el.hidden=!txt;el.textContent=txt;el.setAttribute('aria-label',lab);el.title=lab}
let waveNextAt=0;
function waveTick(){for(const b of buses){if(b.st!=='wave'||dep<b.wt||!cellsOf(b).every(([x,y])=>occ[y*lv.cols+x]===-1&&!gars.some(g=>g.lane.some(([a,c])=>a===x&&c===y))))continue; // never park in a garage's exit lane
  // Bus drop-off (J, Dec 23): spot reserved now, coach brings the riders
  // in along the south lane, then the car parks on an avoiding route
  // (or pops in place if its spot is enclosed). Riders are hard-capped
  // at capacity and join the very back of their own queue line.
  b.st='lot';b.drv=1;b.drvT=0;b.sz=boardSize(b);b.bump=null;b.hd=hAng(b);cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id);b.jit=undefined;settleJit(b);
  const rid=(waveRid[b.id]||[]).slice(0,b.cap);delete waveRid[b.id];
  if(motionStill()){b.drv=0;b.pop=0;spawnDropRiders({b,riders:rid})}
  else dropQueue(b,rid,false);
  refreshLot()}}
function update(dt){const sp=holdSpeed(),steps=Math.max(1,Math.ceil(sp));for(let i=0;i<steps;i++)updateStep(dt*sp/steps,dt/steps)}
function updateStep(dt,realDt){time+=dt;
 if(state==='play')lvT+=realDt; // level clock stays real-time: fast-forward never inflates analytics
 rush=state==='play'&&buses.some(b=>b.st==='park')&&!buses.some(b=>b.st==='lot'||b.st==='belt'||b.st==='gar'||b.st==='drive'||b.st==='back');
 const pk=holdSpeed()*PPL_K;updateCrowd(dt*pk);if(state==='play'){checkPart();ferryTick(dt);lightsSettle();lugReveal()}if(state==='play'||state==='lost')beltPos(dt);
 // garages: the next vehicle rolls out once the one in front has gone
 for(const g of gars){if(g.cool<0)continue;g.cool-=dt;if(g.cool>0)continue;if(g.qi>=g.q.length){g.cool=-1;continue}const b=buses[g.q[g.qi]];
  if(cellsOf(b).every(([x,y])=>occ[y*lv.cols+x]<0)){g.qi++;g.cool=-1;b.st='lot';b.roll=1;b.pop=.4;b.bump=null;b.hd=hAng(b);cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id);b.jit=undefined;settleJit(b);sfx('tap');refreshLot()}else g.cool=.2}
 for(const br of bars)if(br.open&&br.ot<1)br.ot=Math.min(1,br.ot+dt/.45);
 waveChip();if(state==='play'&&!END.on){waveTick();dropTick(dt)}
 for(const b of buses){
  if(b.bump){b.bump.t+=dt/.3;if(b.bump.t>=1)b.bump=null;else if(b.bump.t>.45&&b.bump.blk>=0&&!b.bump.hit){b.bump.hit=1;const o=buses[b.bump.blk];if(o)o.shake=.25}}
  if(b.shake)b.shake=Math.max(0,b.shake-dt);if(b.spin)b.spin=Math.max(0,b.spin-dt/.35);if(b.roll)b.roll=Math.max(0,b.roll-dt/.35);if(b.drvT>0){b.drvT-=dt;if(b.drvT<=0){b.drvT=0;sfx('tap')}}else if(b.drv)b.drv=Math.max(0,b.drv-dt/(b.drvDur||.7));if(b.pop!==undefined&&b.pop<1)b.pop=Math.min(1,b.pop+dt/.32);if(b.squ)b.squ=Math.max(0,b.squ-dt*6);
  if(b.slide){b.slide*=Math.exp(-dt*9);if(Math.abs(b.slide)<.3)b.slide=0}
  if(b.st!=='drive'&&b.st!=='leave'&&b.st!=='back'){if(b.brk)b.brk=Math.max(0,b.brk-dt*3);b.rv=0}
  if(b.st==='drive'&&b.dly>0){b.dly-=dt;const p=routeAt(b.rt,0);b.px=p.x;b.py=p.y;continue}
  if(b.st==='drive'||b.st==='leave'||b.st==='back'){const dv=dt*CAR_K*holdSpeed(); // vehicles run a little quicker than real time, along exactly the same curves
   // driving feels like a real car: it brakes and eases into its spot, and a full vehicle backs out slowly,
   // turning toward the exit, stops for a moment, then pulls away along the lane
   const rev=b.st==='leave'&&b.d<b.revD,rem=b.rt.tot-b.d;let max=b.lift?380:b.st==='drive'?300:rev?110:b.st==='back'?240:380; // parking approach is calmer, so coming into the spot reads clearly
   // slow down for bends: look a little way ahead and ease off the more the road turns
   if(!b.lift&&!rev){const ang=(u,w)=>Math.abs(wrapA(w-u));for(let la=0;la<=160;la+=8){const dd=b.d+la;if(dd>b.rt.tot)break;const kk=ang(routeAt(b.rt,dd).a,routeAt(b.rt,dd+8).a)/8,vb=kk>1e-4?Math.max(90,5/kk):9e3;max=Math.min(max,Math.sqrt(vb*vb+2*1400*la))}}const acc=rev?420:b.st==='leave'?700:b.st==='drive'?650:900;
   if(b.st==='drive')max=Math.min(max,Math.sqrt(2*380*Math.max(0,rem))+8); // ease right down as it reaches the spot
   else if(b.st==='back')max=Math.min(max,Math.sqrt(2*950*Math.max(0,rem))+16);
   if(rev)max=Math.min(max,Math.sqrt(2*700*Math.max(0,b.revD-b.d))+12);
   if(b.st==='leave'&&!rev){if(b.pz===undefined)b.pz=.16;if(b.pz>0){b.pz-=dv;max=0}}
   const pv=b.v;b.v=b.v<max?Math.min(max,b.v+acc*dv):max===0?0:Math.max(max,b.v-2200*dv);
   // never turn faster than a real car can: if this step would swing the nose more than ~4.6 degrees, take a shorter step
   if(!b.lift&&b.v>0){const d1=b.d+b.v*dv,dh=Math.abs(wrapA(routeDir(b.rt,d1)-routeDir(b.rt,b.d))),lim=5*dv;if(dh>lim)b.v*=Math.max(.25,lim/dh)}
   b.d+=b.v*dv;
   // lights (Dec 21, his pick #3): brake flare follows real deceleration (and the
   // stop before pulling away), white lamp while reversing, hub dot rolls with
   // distance. Transient only: never saved, never fed back into the drive math.
   const acc2=dv>0?(b.v-pv)/dv:0,brkT=b.lift?0:(b.pz>0&&b.st==='leave')?.6:acc2<-260?Math.min(1,Math.max(.45,-acc2/900)):0;
   b.brk=reduced?brkT:(b.brk||0)+(brkT-(b.brk||0))*Math.min(1,dv*(brkT>(b.brk||0)?14:7));
   b.rv=!b.lift&&(rev||b.st==='back')?1:0;
   b.hub=(b.hub||0)+((rev||b.st==='back')?-1:1)*b.v*dv;
   const p=routeAt(b.rt,b.d);b.px=p.x;b.py=p.y;
   const sm=x=>x*x*(3-2*x),lerpA=(a,c,k)=>a+(wrapA(c-a))*k;
   // the body always points along the road it is on (or straight back along it when reversing)
   let ta;if(b.st==='drive'&&b.lift)ta=PARK_A;else if(b.st==='drive')ta=lerpA(routeDir(b.rt,b.d),PARK_A,sm(clamp(1-rem/6,0,1)));else if(b.st==='back')ta=routeDir(b.rt,b.d)+Math.PI;else if(rev)ta=routeDir(b.rt,Math.min(b.d,b.revD-4))+Math.PI;else ta=routeDir(b.rt,Math.max(b.d,b.revD+4));
   let da=wrapA(ta-b.hd);if(b.lift)b.hd+=da*Math.min(1,dv*6);else{const mx=.16;b.hd+=Math.max(-mx,Math.min(mx,da))}b.hd=wrapA(b.hd);
   const f=clamp(b.d/(b.rt.tot*.5),0,1),ps=b.st==='back'?boardSize(b):parkSize(b);
   if(b.st!=='leave')b.sz=[lerp(b.sz0[0],ps[0],f),lerp(b.sz0[1],ps[1],f)];
   emitSmoke(b,dv);
   if(b.st==='leave'&&b.d>22){if(slots[b.slot].bus===b.id)slots[b.slot].bus=-1;if(b.slot2!==undefined&&slots[b.slot2].bus===b.id)slots[b.slot2].bus=-1}
   if(b.d>=b.rt.tot){if(b.st==='drive'){b.st='park';objParked(b);b.hd=PARK_A;b.sz=parkSize(b);b.lift=false;b.pop=0;sfx('park');{const[px_,py_]=parkCenter(b);burstSmoke(b,px_,py_+16,7)}buzz('park');const[sx,sy]=parkCenter(b);fx.push({k:'ring',x:sx,y:sy+4,t:0,life:.4,c:'#fff'})}
    else if(b.st==='back'){if(b.toBelt){b.toBelt=false;b.st='belt'}else if(b.toGar){b.toGar=false;b.st='gar';const g=gars[b.gar];g.q=g.q.filter(i=>i!==b.id);g.qi--;g.q.splice(g.qi,0,b.id);if(g.cool<0)g.cool=.3}else{b.st='lot';b.hd=hAng(b);b.sz=boardSize(b);b.pop=0;settleJit(b)}refreshLot()}else{b.st='gone'}}
  }
  if(b.st==='park'&&b.load>=b.cap&&b.res>=b.cap){b.wait=(b.wait||0)+dt;if(b.wait>.18){b.st='leave';fulls++;sfx('full');const[sx,sy]=parkCenter(b);departureJuice(b,sx,sy);const ex=-70; // full vehicles always drive off to the left along the lane
 // back out along a curve: the nose swings from the parked angle round to face left, then it drives off forward
 {const n=24,hs=[],raw=[[0,0]];let dy=0;for(let k=0;k<n;k++){const t=(k+.5)/n,h=PARK_A+(-Math.PI-PARK_A)*t*t*(3-2*t),m=h+Math.PI;hs.push(m);dy+=Math.sin(m)}const ds=Math.max(4,L.laneY-sy)/Math.max(.5,dy);let x=sx,y=sy;const pts=[[sx,sy]];for(const m of hs){x+=Math.cos(m)*ds;y+=Math.sin(m)*ds;pts.push([x,y])}pts.push([ex,y]);b.rt=makeRoute(pts);b.revD=ds*n}b.d=0;b.v=0;b.pz=undefined;b.hd=PARK_A;
    if(!reduced)for(let k=0;k<26;k++)fx.push({k:'conf',x:sx+(Math.random()-.5)*14,y:sy-8,vx:(Math.random()-.5)*240,vy:-110-Math.random()*220,g:560,t:0,life:.8+Math.random()*.5,c:k%3?COL[b.color].c:['#ffd02b','#ffffff','#ff7aa8'][k%3?0:Math.floor(Math.random()*3)],r:Math.random()*6})}}
 }
 for(const j of jumpers){if(j.del>0){j.del-=dt*pk*BOARD_K;continue}j.d+=(grouped()?WALK_V:250*BOARD_K*pk*(rush?1.8:1))*(END.on?(END.walkMul||1):1)*dt; /* levels 1-200 (his pick, Dec 21): riders walk to their car at a brisk walk; Endless tiers 2-3 walk faster so bigger buses board by volume, not by walker speed (plan gotcha 2) */if(j.d>=j.rt.tot&&!j.done){j.done=1;j.b.load++;if(j.b.sc!==undefined&&j.c===j.b.sc)j.b.load2=(j.b.load2||0)+1;j.b.squ=1;sfx('board',boardNote(j.c))}}
 jumpers=jumpers.filter(j=>!j.done);
 for(const f of fx){f.t+=dt;if(f.k==='puff'){const dr=Math.exp(-2.4*dt);f.vx*=dr;f.vy=f.vy*dr-(f.sty===1?2:9)*dt;f.x+=Math.sin(f.seed+f.t*5)*7*dt}if(f.vx!==undefined){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=(f.g||0)*dt}}fx=fx.filter(f=>f.t<f.life);
 if(state==='play'){checkEnd(dt);if(END.on)endlessTick(dt)}
}
function crowdLeft(){let w=0;for(const k in waveRid)w+=waveRid[k].length;for(const d of DROPS)w+=(d.riders||[]).length;return ringN+feeders.reduce((a,F)=>a+F.q.length,0)+w}
// Is there a move that can actually change the board right now? A free bay
// alone is not a move (nothing may be able to reach it), and an undocked
// ferry is not a move unless someone is waiting to board it. Affordable
// Lift/Spot/relief are player actions with a short grace, not a soft-lock.
function sendableExists(tappable){
 for(const b of buses){
  if(b.st!=='lot'&&b.st!=='belt')continue;
  if(tappable&&(b.drv>0||b.drvT>0))continue;
  if(b.lock>dep||(lv.split&&!partOpen&&b.part===2))continue;
  if(b.tan!==undefined&&buses[b.tan]&&buses[b.tan].st==='lot'){
   const r=tandemGo(b);if(r&&r.a)return true;continue}
  if(b.st==='belt'){if(beltCol(occ,lv.cols,lv.rows)>=0&&bayFree(b))return true;continue}
  if((pathCheck(b,occ,lv.cols,lv.rows).ok||(b.turn&&pathCheck(b,occ,lv.cols,lv.rows,(b.dir+2)%4).ok))&&bayFree(b))return true}
 return false}
function checkEnd(dt){if(END.on){endlessCheck(dt);return}
 // Faster end detection (J, Dec 22): a leaving car cannot change the
 // outcome once its bay is freed, so it only counts as busy while it still
 // holds its slot. Win no longer waits for the last car to drive off.
 const busy=DROPS.length>0||buses.some(b=>b.st==='drive'||b.st==='back'||b.drv>0||b.dropWait||(b.st==='leave'&&((slots[b.slot]&&slots[b.slot].bus===b.id)||(b.slot2!==undefined&&slots[b.slot2]&&slots[b.slot2].bus===b.id)))||(b.st==='park'&&b.load>=b.cap))||jumpers.length||feeders.some(F=>F.q.some(q=>q.wk!==undefined))||gars.some(g=>g.cool>=0&&g.qi<g.q.length&&cellsOf(buses[g.q[g.qi]]).every(([x,y])=>occ[y*lv.cols+x]<0));
 // win once the last full car has started leaving (its departure credit
 // fires then), without waiting for it to drive off the board
 if(!crowdLeft()&&!jumpers.length&&!buses.some(b=>b.st==='lot'||b.st==='gar'||b.st==='belt'||b.st==='wave'||b.st==='drive'||b.st==='back'||(b.st==='park'&&b.load>=b.cap&&b.res>=b.cap))){endT+=dt;if(endT>.22)win();return}
 if(!crowdLeft()&&!busy&&buses.some(b=>b.st!=='gone'&&b.st!=='leave')){stuckT+=dt;if(stuckT>.35)lose();return}
 if(busy||!crowdLeft()){stuckT=0;warnT=-1;return}
 if(anyBoardable()){stuckT=0;warnT=-1;return}
 const need=needColors();if(ringN<ring.length&&need.size&&feeders.some(F=>F.q.some(q=>q.wk===undefined&&need.has(q.c)))){stuckT=0;warnT=-1;return} // riders a parked car wants are still filing in: not stuck
 if(buses.some(b=>b.st==='wave'&&dep>=b.wt&&cellsOf(b).every(([x,y])=>occ[y*lv.cols+x]===-1&&!gars.some(g=>g.lane.some(([a,c])=>a===x&&c===y))))){stuckT=0;warnT=-1;return}
 const sendable=sendableExists();
 if(sendable){stuckT=0;warnT=-1;return}
 if(ferry&&!ferry.dock){const v=slots[7].bus>=0?buses[slots[7].bus]:null;
  if(v&&v.st==='park'&&wantsMore(v)){stuckT=0;warnT=-1;return}
  // empty ferry bay sails back within ~4.5s and can unblock a path-clear
  // car: not a jam yet, even with the shorter grace below
  if(slots[7].bus<0&&buses.some(b=>(b.st==='lot'||b.st==='belt')&&!(b.lock>dep)&&!(lv.split&&!partOpen&&b.part===2)&&(b.st==='belt'||pathCheck(b,occ,lv.cols,lv.rows).ok||(b.turn&&pathCheck(b,occ,lv.cols,lv.rows,(b.dir+2)%4).ok)))){stuckT=0;warnT=-1;return}}
 const lotBelt=buses.some(b=>(b.st==='lot'||b.st==='belt')&&!(b.lock>dep)&&!(lv.split&&!partOpen&&b.part===2));
 const grace=(slots[0].bus<0&&lv.n>=BOOST[0].lv&&lotBelt&&canPay('lift',BOOST[0].cost))||
  (typeof reliefOfferDue==='function'&&reliefOfferDue(lv.n)); // no spot grace: no moves ends, then a late spot costs double
 if(grace){if(warnT<0){warnT=lvT;toast('Full!',1600)}if(lvT-warnT<2.5)return}
 stuckT+=dt;if(stuckT>.35)lose();
}

// ===== named objectives: tracking, stamps and 5-level set rewards =====
// save.obj is additive only: stamps[level]=1 and sets[setStart]=1 merge by
// union, so replay can earn a missed stamp later and a set reward can never
// be farmed. Past levels are not auto-stamped.
let objRun=null;
function objInit(){
 save.obj=save.obj&&typeof save.obj==='object'&&!Array.isArray(save.obj)?save.obj:{};
 save.obj.stamps=save.obj.stamps&&typeof save.obj.stamps==='object'&&!Array.isArray(save.obj.stamps)?save.obj.stamps:{};
 save.obj.sets=save.obj.sets&&typeof save.obj.sets==='object'&&!Array.isArray(save.obj.sets)?save.obj.sets:{};
 return save.obj;
}
function objectiveSetState(n){
 const O=objInit(),start=objectiveSetStart(n),levels=[0,1,2,3,4].map(i=>start+i);
 const stamps=levels.filter(level=>O.stamps[level]).length;
 return{start,end:start+4,levels,stamps,complete:stamps===5,claimed:!!O.sets[start]};
}
function objectiveSetReward(start){
 const gateSet=(start+4)%10===0;
 return{coins:gateSet?15:10,label:'Goal set: +'+(gateSet?15:10)+' coins'};
}
function objectiveHudText(obj){
 if(!obj)return'';
 const set=objectiveSetState(obj.level),stamped=!!objInit().stamps[obj.level];
 return obj.icon+' '+obj.name+' · '+obj.text+' · Set '+set.stamps+'/5'+(stamped?' · ⭐ earned':'');
}
function objectiveChipText(){ // icon + numbers only during play; full text in pause/win
 if(!objRun||!objRun.obj)return'';
 const set=objectiveSetState(objRun.obj.level),stamped=!!objInit().stamps[objRun.obj.level];
 return objRun.obj.icon+' '+(stamped?'⭐':set.stamps+'/5');
}
function updateObjectiveHud(){if(END.on){try{const el=$('obj');if(el)el.hidden=true}catch(e){}return}
 try{const el=$('obj');if(!el)return;
  if(!objRun||!objRun.obj){el.hidden=true;el.textContent='';return}
  el.hidden=false;el.textContent=objectiveChipText();
  el.setAttribute('aria-label','Optional objective. '+objRun.obj.name+'. '+objRun.obj.text+'. Tap for details. Failing it never blocks progress.');
 }catch(e){}
}
function objStart(board){if(END.on){objRun=null;updateObjectiveHud();return null}
 const obj=board&&board.n>=41?objectiveFor(board.n,board):null;
 objRun=obj?{obj,blocked:0,taps:0,sends:0,boosters:0,maxChain:0,
  painted:0,paintedAt:0,groupDone:0,groupBest:0,groups:{},splitAt:0,limoAt:0,
  ferryParked:0,ferryFull:0,luggage:0,luggageAt:0,duo:0,duoAt:0,unlockAt:0,
  tandemAt:0,mystery:{},garageSent:{},garageDoneAt:0,heavyAt:0,barrierAt:0,lightsAt:0,gate:0,scattered:0,scatteredAt:0,
  cleanBlocked:0}:null;
 if(obj){
  for(const q of board.queue||[])if(q.g!==undefined){
   const g=objRun.groups[q.g]=objRun.groups[q.g]||{size:0,byBus:{},boarded:0};g.size++;
  }
  loopObjective(obj,'start');
 }
 updateObjectiveHud();
 return obj;
}
function objBlocked(){mastBlocked();if(!objRun)return;objRun.blocked++;if(objRun.sends<objRun.obj.target&&objRun.obj.family==='cleanstart')objRun.cleanBlocked++;updateObjectiveHud()}
function objTap(){mastTap();if(objRun)objRun.taps++}
function objBooster(){mastBooster();if(objRun)objRun.boosters++;cleanRun.boosters++}
function objReveal(b){if(objRun&&b&&b.hid)objRun.mystery[b.id]=dep}
function objSend(b){
 reqSend(b);
 if(!objRun||!b)return;
 const at=Math.max(1,dep);objRun.sends=at;
 if(b.pc!==undefined){objRun.painted++;if(!objRun.paintedAt)objRun.paintedAt=at}
 if(b.color===LIMO&&!objRun.limoAt)objRun.limoAt=at;
 if(b.sc!==undefined){objRun.duo++;if(objRun.duo>=objRun.obj.target&&!objRun.duoAt)objRun.duoAt=at}
 if(b.lock&&!objRun.unlockAt)objRun.unlockAt=at;
 if(b.heavy&&!objRun.heavyAt)objRun.heavyAt=at;
 if(b.lt&&!objRun.lightsAt)objRun.lightsAt=at;
 if(b.tilt){objRun.scattered++;if(objRun.scattered>=3&&!objRun.scatteredAt)objRun.scatteredAt=at}
 if(b.gar!==undefined&&lv&&lv.gars[b.gar]){
  objRun.garageSent[b.gar]=(objRun.garageSent[b.gar]||0)+1;
  if(objRun.garageSent[b.gar]>=lv.gars[b.gar].q.length&&!objRun.garageDoneAt)objRun.garageDoneAt=at;
 }
}
function objTandem(){if(objRun&&!objRun.tandemAt)objRun.tandemAt=dep+2}
function objSplitOpen(){if(objRun&&!objRun.splitAt)objRun.splitAt=Math.max(1,dep)}
function objBarrier(){if(objRun&&!objRun.barrierAt)objRun.barrierAt=Math.max(1,dep)}
function objBoard(q,b,top){
 reqBoard(q);
 if(!objRun||!q||!b)return;
 if(top&&lv&&lv.feats&&lv.feats.gates)objRun.gate++;
 if(q.lug){objRun.luggage++;if(objRun.luggage>=objRun.obj.target&&!objRun.luggageAt)objRun.luggageAt=Math.max(1,dep)}
 if(q.g!==undefined){
  const g=objRun.groups[q.g];if(!g)return;
  g.boarded++;g.byBus[b.id]=(g.byBus[b.id]||0)+1;
  objRun.groupBest=Math.max(objRun.groupBest,g.byBus[b.id]/Math.max(1,g.size));
  if(g.byBus[b.id]>=g.size)objRun.groupDone++;
 }
}
function objParked(b){if(objRun&&b&&b.slot===7)objRun.ferryParked++}
function objFullDeparture(b){
 if(!objRun)return;
 objRun.maxChain=Math.max(objRun.maxChain,chainN);
 if(b&&b.slot===7)objRun.ferryFull++;
}
function objectiveEvaluate(run){
 run=run||objRun;if(!run||!run.obj)return null;
 const o=run.obj,byDeadline=at=>!!at&&(!o.deadline||at<=o.deadline);
 const nearDeadline=at=>!!at&&o.deadline&&at>o.deadline&&at<=o.deadline+3;
 let complete=false,near=false,progress='';
 switch(o.family){
  case 'tidy':complete=run.blocked<=o.target;near=!complete&&run.blocked===o.target+1;
   progress=run.blocked+' blocked tap'+(run.blocked===1?'':'s');break;
  case 'par':complete=run.taps<=o.target;near=!complete&&run.taps<=o.target+2;
   progress=run.taps+' vehicle taps · par '+o.target;break;
  case 'noboost':complete=run.boosters===0;near=run.boosters===1;
   progress=run.boosters===0?'No boosters used':run.boosters+' booster'+(run.boosters===1?'':'s')+' used';break;
  case 'cleanstart':complete=run.cleanBlocked===0;near=run.cleanBlocked===1;
   progress=run.cleanBlocked===0?'Clean opening':'1 blocked tap in the opening';break;
  case 'chain':complete=run.maxChain>=o.target;near=!complete&&run.maxChain===1;
   progress='Best chain ×'+Math.max(1,run.maxChain);break;
  case 'paint':complete=byDeadline(run.paintedAt);near=nearDeadline(run.paintedAt);
   progress=run.paintedAt?'Painted on send '+run.paintedAt:'No paint arch used';break;
  case 'group':complete=run.groupDone>=1;near=!complete&&run.groupBest>=.5;
   progress=complete?'A flag group rode together':'Best group together '+Math.round(run.groupBest*100)+'%';break;
  case 'split':complete=byDeadline(run.splitAt);near=nearDeadline(run.splitAt);
   progress=run.splitAt?'Back lot opened on send '+run.splitAt:'Back lot stayed closed';break;
  case 'limo':complete=byDeadline(run.limoAt);near=nearDeadline(run.limoAt);
   progress=run.limoAt?'Limo sent on send '+run.limoAt:'Limo not sent';break;
  case 'ferry':complete=run.ferryFull>=1;near=!complete&&run.ferryParked>=1;
   progress=complete?'Ferry vehicle filled':run.ferryParked?'Parked on the ferry':'Ferry bay unused';break;
  case 'luggage':complete=run.luggage>=o.target&&byDeadline(run.luggageAt||dep);
   near=!complete&&run.luggage>=o.target-1;
   progress=run.luggage+' of '+o.target+' luggage riders aboard';break;
  case 'duo':complete=run.duo>=o.target&&byDeadline(run.duoAt||dep);
   near=!complete&&run.duo>=o.target-1;
   progress=run.duo+' of '+o.target+' Split Cars sent';break;
  case 'unlock':complete=byDeadline(run.unlockAt);near=nearDeadline(run.unlockAt);
   progress=run.unlockAt?'Locked van sent on send '+run.unlockAt:'Locked van not sent';break;
  case 'tandem':complete=byDeadline(run.tandemAt);near=nearDeadline(run.tandemAt);
   progress=run.tandemAt?'Pair sent together':'Pair not sent together';break;
  case 'mystery':{const revealed=Object.keys(run.mystery).length;
   const lastAt=revealed?Math.max(...Object.values(run.mystery)):0;
   complete=revealed>=o.target&&byDeadline(lastAt||Math.max(1,dep));
   near=!complete&&revealed>=o.target-1;
   progress=revealed+' of '+o.target+' mystery vehicles revealed';break}
  case 'garage':complete=byDeadline(run.garageDoneAt);near=nearDeadline(run.garageDoneAt);
   progress=run.garageDoneAt?'Garage emptied on send '+run.garageDoneAt:'Garage not emptied';break;
  case 'heavy':complete=byDeadline(run.heavyAt);near=nearDeadline(run.heavyAt);
   progress=run.heavyAt?'Heavy bus sent on send '+run.heavyAt:'Heavy bus not sent';break;
  case 'barrier':complete=byDeadline(run.barrierAt);near=nearDeadline(run.barrierAt);
   progress=run.barrierAt?'Barrier lifted on send '+run.barrierAt:'Barrier stayed down';break;
  case 'lights':complete=byDeadline(run.lightsAt);near=nearDeadline(run.lightsAt);
   progress=run.lightsAt?'Light vehicle sent on send '+run.lightsAt:'Light vehicle not sent';break;
  case 'gates':complete=run.gate>=o.target;near=!complete&&run.gate>=o.target-1&&run.gate>0;
   progress=run.gate+' riders through the top gate';break;
  case 'scattered':complete=run.scattered>=o.target&&byDeadline(run.scatteredAt||dep);
   near=!complete&&run.scattered>=o.target-1;
   progress=run.scattered+' scattered vehicles sent';break;
 }
 return{obj:o,complete,near:!!near&&!complete,progress,
  headline:complete?'⭐ Objective complete!':near?'🌟 So close!':'🎯 Objective missed',
  detail:complete?o.name+' stamp earned':near?'Near miss · '+progress:'Replay anytime to earn the stamp · '+progress};
}
function awardObjective(n,frontier=true){if(END.on)return null;
 let result=objectiveEvaluate();if(!result||result.obj.level!==n)return null;
 if(reliefRun.mode!=='normal'&&result.obj.family==='noboost'){
  result={...result,complete:false,near:false,reliefPaused:true,
   headline:'🎯 Objective paused by relief',
   detail:'No Boosters stamp needs a normal clear · replay anytime'};
 }
 const O=objInit(),already=!!O.stamps[n];
 loopObjective(result.obj,'win');
 if(result.complete)loopObjective(result.obj,'complete');
 else if(result.near)loopObjective(result.obj,'near');
 let newly=false,setGrant=null,setReward=null;
 if(result.complete&&!already){O.stamps[n]=1;newly=true}
 const set=objectiveSetState(n);
 if(frontier&&set.complete&&!O.sets[set.start]){ // replays pay no coins (his rule, Dec 20)
  O.sets[set.start]=1;setReward=objectiveSetReward(set.start);
  setGrant=grantReward(setReward);loopObjective(result.obj,'set');
 }
 return{...result,already,newly,set:objectiveSetState(n),setGrant,setReward,
  setText:setGrant?'🎁 Objective set complete · '+rewardText(setReward,setGrant):''};
}
function winChip(cls,label,detail){const esc=t=>String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 return '<button type="button" class="winchip '+cls+'" data-a="windetail" aria-label="'+esc(detail)+'" data-detail="'+esc(detail)+'">'+label+'</button>'}
function objectiveWinHtml(award){
 if(!award)return'';
 const o=award.obj,set=award.set;
 const status=award.reliefPaused?'Relief clear · No Boosters stamp paused · replay normally for the stamp'
  :award.complete?(award.newly?'Stamp earned for Level '+o.level:'Stamp already earned')
  :award.near?'Near miss · replay anytime for the stamp':'Missed this time · replay anytime for the stamp';
 const detail=award.headline+' '+o.icon+' '+o.name+' · '+o.text+' · '+award.progress+' · '+status+' · Set '+set.start+'-'+set.end+': '+set.stamps+'/5'+(award.setText?' · '+award.setText:'');
 const label='Goal '+o.icon+' '+(award.complete?'⭐':award.near?'🌟':'☆')+' '+set.stamps+'/5'+(award.setText?' 🎁':'');
 return winChip('objwin '+(award.complete?'done':award.near?'near':'miss'),label,detail);
}



// ===== character requests: two-level micro-requests at the bus stop =====
// One named regular waits at each district's bus stop landmark and asks for
// help across two levels: part 1 on the request's first level, part 2 on the
// next. Requests anchor to the player's frontier pair (41-42, 43-44, ...),
// so existing players start at their current pair with no retroactive missed
// requests and no backlog. A missed part never expires and never blocks
// progress: it stays open and is finished on a later NEW level (award is
// frontier-only; a replay never completes it, the task re-targets the new
// level's board colors). Completion
// pays a claim-once sticker plus coins; stickers live on the route
// page. No expiry, guilt, lives, ads or paid anything.
const REQ_CHARS={
 market:{name:'Ana',role:'market stall keeper',icon:'🧺',skin:'#f2b183',hair:'#5a3421',hat:'#e8572a',top:'#0e7c7b',
  stickers:[['🧺','Market Stall'],['🌸','Flower Cart'],['🍞','Bread Basket'],['🏮','Lantern String'],['🍎','Fruit Crates']],
  lines:['Help me open the stall — first, {task}.','Almost open! Now {task}.','The stall is open. Thank you!']},
 signal:{name:'Theo',role:'signal keeper',icon:'🚦',skin:'#c68642',hair:'#22283a',hat:'#d98a00',top:'#14666b',
  stickers:[['🚦','Signal Lantern'],['🔔','Crossing Bell'],['🕐','Timetable Board'],['🗝️','Brass Key'],['🌙','Night Signal']],
  lines:['Signals ready? First, {task}.','One more green light: {task}.','All signals green. Lovely work!']},
 ferry:{name:'Maya',role:'ferry captain',icon:'⛴️',skin:'#8d5524',hair:'#14100c',hat:'#1673b8',top:'#e23b3b',
  stickers:[['🚩','Ferry Flag'],['🛟','Life Ring'],['🧢','Captain Cap'],['🌊','Tide Chart'],['⚓','Harbor Anchor']],
  lines:['The ferry sails soon — first, {task}.','Tide is turning! Now {task}.','We sail on time. Thank you, friend!']},
 terminus:{name:'Bram',role:'station master',icon:'🕰️',skin:'#ffdbac',hair:'#8a8f9e',hat:'#7a3b8f',top:'#c98a12',
  stickers:[['🕰️','Clock Hands'],['🪧','Platform Sign'],['🎟️','Old Ticket'],['🏮','Station Lamp'],['🏰','Grand Arch']],
  lines:['Mind the clock — first, {task}.','Nearly departure time: {task}.','Right on time. Splendid!']}};
const REQ_COLORS=['red','blue','yellow','green','purple','orange','pink','teal','brown','navy'];
const reqPairStart=n=>41+2*Math.floor((Math.max(41,n)-41)/2);
function requestFor(start){
 start=reqPairStart(start);
 const dst=districtStyleFor(start),family=dst?dst.k:'market',char=REQ_CHARS[family];
 const idx=Math.floor((start-41)/2),slot=((start-41)%10)/2,cycle=Math.floor((start-41)/40);
 const sticker=char.stickers[slot];
 return{start,end:start+1,idx,family,char,district:dst?dst.district:'Harbor Market',
  stickerIcon:sticker[0],stickerName:sticker[1]+(cycle?' '+(cycle+1):''),
  reward:{coins:10+(idx%3)*5,
   label:'+'+(10+(idx%3)*5)+' coins'},
  colorPref:hashStr('req:'+start)%8};
}
function reqStateOf(cur){
 const req=requestFor(cur.start),R=reqInit();
 return{...req,part:cur.part,progress:cur.part-1,nextLevel:cur.start+cur.part-1,
  stickers:Object.keys(R.done).length};
}
function ensureRequest(){
 const R=reqInit();
 if(R.cur&&!R.done[R.cur.start])return reqStateOf(R.cur);
 const frontier=reqPairStart(save.max||1);
 let start=R.cur?Math.max(frontier,R.cur.start+2):frontier;
 while(R.done[start])start+=2;
 R.cur={start,part:R.parts[start]?2:1};R.seq++;
 const st=reqStateOf(R.cur);
 if(!R.seen[start]){R.seen[start]=1;loopRequest('starts',st.family)}
 return st;
}
function requestTaskFor(req,part,board){
 const bs=(board&&board.buses)||[],q=(board&&board.queue)||[];
 const riders={},vehicles={};
 for(const r of q)if(r.c!==LIMO)riders[r.c]=(riders[r.c]||0)+1;
 for(const b of bs)if(b.color!==LIMO)vehicles[b.color]=(vehicles[b.color]||0)+1;
 const pick=counts=>{
  const colors=Object.keys(counts).map(Number).filter(c=>counts[c]>0);
  if(!colors.length)return -1;
  return colors.sort((a,b)=>counts[b]-counts[a]||
   Math.abs(a-req.colorPref)-Math.abs(b-req.colorPref)||a-b)[0];
 };
 const total=Math.max(1,bs.length);
 let kind=part===1?'riders':'send',color=pick(kind==='riders'?riders:vehicles);
 if(color<0){kind=kind==='riders'?'send':'riders';color=pick(kind==='riders'?riders:vehicles)}
 if(color<0)return null;
 const colorName=REQ_COLORS[color]||'colorful';
 if(kind==='riders'){
  const target=Math.max(1,Math.min(8,Math.ceil(riders[color]/3)));
  const deadline=Math.max(3,Math.ceil(total*.75));
  return{kind,color,colorName,target,deadline,total,
   text:'board '+target+' '+colorName+' riders by send '+deadline};
 }
 const deadline=Math.max(3,Math.ceil(total*.75));
 return{kind,color,colorName,target:1,deadline,total,
  text:'send a '+colorName+' vehicle by send '+deadline};
}
let reqRun=null;
function reqHudText(){
 if(!reqRun)return'';
 const st=reqRun.state,task=reqRun.task;
 if(!reqRun.eligible)return st.char.icon+' '+st.char.name+' waits at Level '+st.nextLevel+' · Request '+st.progress+'/2';
 const prog=task.kind==='riders'?' · '+Math.min(reqRun.boarded,task.target)+'/'+task.target:'';
 return st.char.icon+' '+st.char.name+' '+st.progress+'/2 · '+task.text[0].toUpperCase()+task.text.slice(1)+prog;
}
function reqChipText(){ // icon + numbers only during play; full text in pause/win
 if(!reqRun)return'';
 const st=reqRun.state,task=reqRun.task;
 if(!reqRun.eligible)return st.char.icon+' Lv'+st.nextLevel;
 return st.char.icon+' '+st.progress+'/2';
}
function updateReqHud(){if(END.on){try{const el=$('req');if(el)el.hidden=true}catch(e){}return}
 try{const el=$('req');if(!el)return;
  if(!reqRun){el.hidden=true;el.textContent='';return}
  el.hidden=false;el.textContent=reqChipText();
  el.setAttribute('aria-label','Character request. '+reqHudText()+'. Tap for details. Optional, never expires, never blocks progress.');
 }catch(e){}
}
function reqStart(n){if(END.on){reqRun=null;updateReqHud();return null}
 if(n<41){reqRun=null;updateReqHud();return null}
 const st=ensureRequest();
 const queue=[];for(const F of feeders)for(const q of F.q)queue.push(q);
 const task=requestTaskFor(st,st.part,{buses,queue});
 reqRun=task?{state:st,level:n,task,boarded:0,firstSend:0,eligible:n>=st.start}:null;
 updateReqHud();
 return reqRun;
}
function reqBoard(q){
 if(!reqRun||!reqRun.eligible||reqRun.task.kind!=='riders'||!q)return;
 if(q.c===reqRun.task.color&&dep<=reqRun.task.deadline){reqRun.boarded++;updateReqHud()}
}
function reqSend(b){
 if(!reqRun||!reqRun.eligible||reqRun.task.kind!=='send'||!b)return;
 if(b.color===reqRun.task.color&&!reqRun.firstSend)reqRun.firstSend=Math.max(1,dep);
}
function requestEvaluate(run){
 run=run||reqRun;if(!run)return null;
 const t=run.task;
 const complete=run.eligible&&(t.kind==='riders'?run.boarded>=t.target
  :!!run.firstSend&&run.firstSend<=t.deadline);
 const progress=t.kind==='riders'
  ?Math.min(run.boarded,t.target)+' of '+t.target+' '+t.colorName+' riders boarded in time'
  :run.firstSend?'First '+t.colorName+' vehicle sent on send '+run.firstSend+' of '+t.deadline
  :'No '+t.colorName+' vehicle sent';
 return{complete,progress};
}
function awardRequest(n,frontier=true){if(END.on)return null;
 if(!frontier)return null; // replays pay no coins (his rule, Dec 20): an open request stays open for the next new level
 if(n<41||!reqRun||reqRun.level!==n||!reqRun.eligible)return null;
 const R=reqInit(),st=reqRun.state;
 if(!R.cur||R.cur.start!==st.start||R.cur.part!==st.part||R.done[st.start])return null;
 const ev=requestEvaluate();
 if(!ev.complete){loopRequest('missed',st.family);
  return{state:st,task:reqRun.task,complete:false,progress:ev.progress}}
 R.parts[st.start+st.part-1]=1;
 loopRequest(st.part===1?'part1':'part2',st.family);
 if(st.part===1){
  R.cur={start:st.start,part:2};R.seq++;
  return{state:st,task:reqRun.task,complete:true,progress:ev.progress,next:reqStateOf(R.cur)};
 }
 R.done[st.start]=1;R.cur=null;R.seq++;
 const grant=grantReward(st.reward);
 loopRequest('complete',st.family);
 const next=ensureRequest();
 return{state:st,task:reqRun.task,complete:true,progress:ev.progress,
  grant,rewardText:rewardText(st.reward,grant),next};
}
function reqWinHtml(award){
 if(!award)return'';
 const st=award.state,char=st.char;
 if(!award.complete)return winChip('reqwin miss','Task '+char.icon+' '+st.progress+'/2',
  char.icon+' '+char.name+' · Request '+st.progress+'/2 still open · '+award.progress+' · No rush: finish it on your next new level. It never expires.');
 if(st.part===1)return winChip('reqwin done','Task '+char.icon+' 1/2 ✓',
  char.icon+' '+char.name+' · Request 1/2 done! '+char.lines[1].replace('{task}','the next part')+' Part 2 waits on Level '+(st.start+1)+'.');
 return winChip('reqwin done','Task '+st.stickerIcon+' ✓',
  '🎉 '+char.name+'\'s request complete! '+st.stickerIcon+' '+st.stickerName+' sticker · '+char.lines[2]+' Reward: '+award.rewardText+' · '+award.next.char.icon+' '+award.next.char.name+' waits at Level '+award.next.nextLevel+' · Stickers '+award.next.stickers);
}
function charAvatarSvg(char){
 const hat=char===REQ_CHARS.market
  ?'<path d="M13 23h38l-4 7H17z" fill="'+char.hat+'"/><path d="M22 23l-2 7M32 23v7M42 23l2 7" stroke="#fff" stroke-width="3"/>'
  :char===REQ_CHARS.signal
  ?'<path d="M16 25a16 12 0 0 1 32 0z" fill="'+char.hat+'"/><circle cx="24" cy="21" r="3" fill="#ff5a4e"/><circle cx="32" cy="18" r="3" fill="#ffd21f"/><circle cx="40" cy="21" r="3" fill="#3fd94b"/>'
  :char===REQ_CHARS.ferry
  ?'<path d="M15 25a17 12 0 0 1 34 0z" fill="#fff"/><rect x="13" y="24" width="38" height="5" rx="2" fill="'+char.hat+'"/><circle cx="32" cy="18" r="3.5" fill="'+char.top+'"/>'
  :'<rect x="20" y="10" width="24" height="18" rx="3" fill="'+char.hat+'"/><rect x="12" y="27" width="40" height="5" rx="2" fill="'+char.hat+'"/><circle cx="32" cy="19" r="5" fill="#fff8e6"/><path d="M32 19v-3M32 19l2 2" stroke="#2b3556" stroke-width="1.6" stroke-linecap="round"/>';
 return '<svg class="charavatar" viewBox="0 0 64 64" role="img" aria-label="'+char.name+', '+char.role+'">'+
  '<circle cx="32" cy="32" r="30" fill="#dff2fb"/><path d="M8 64a24 18 0 0 1 48 0z" fill="'+char.top+'"/>'+
  '<circle cx="32" cy="34" r="15" fill="'+char.skin+'"/><path d="M17 32a15 15 0 0 1 30 0l-3-9a16 12 0 0 0-24 0z" fill="'+char.hair+'"/>'+hat+
  '<circle cx="26" cy="35" r="2" fill="#22283a"/><circle cx="38" cy="35" r="2" fill="#22283a"/>'+
  '<path d="M26 42q6 5 12 0" fill="none" stroke="#22283a" stroke-width="2.4" stroke-linecap="round"/>'+
  '<circle cx="21" cy="40" r="3" fill="rgba(255,120,140,.55)"/><circle cx="43" cy="40" r="3" fill="rgba(255,120,140,.55)"/></svg>';
}
function reqCardHtml(){
 const st=ensureRequest(),char=st.char;
 return '<section class="routereq">'+charAvatarSvg(char)+
  '<div class="reqmain"><div class="reqt1">'+char.name+' needs a ride</div>'+
  '<div class="reqt2">Finish '+char.name+'’s ride · '+st.stickerIcon+' Sticker + <span class="coin" aria-hidden="true"></span> '+st.reward.coins+' coins</div></div></section>';
}

// ===== transparent relief + personal mastery =====
// Relief is offered, never imposed, after 2 consecutive fails on a level.
// Extra bay continues this attempt with one locked bay opened free; Scenic
// restarts the same generated level with +1 bay. Both give full progress,
// route and Momentum credit and are marked honestly. The objective stamp
// stays eligible except No Boosters, which needs a normal clear. Mastery
// stars and personal bests need a normal, no-booster clear; one free solver
// hint per attempt keeps eligibility. No ads, coins, lives or paid relief.
let reliefRun={mode:'normal',hintUsed:false,hintId:-1,hintAction:'',hintText:''};
let mastRun=null;
// ===== Clean Win: the one goal on every level (Dec 27) =====
// Win the attempt with no boosters used. Tracked on ALL levels: the
// per-attempt counter below is the single source (mastRun/objRun only
// exist from 41). A relief clear voids it, mirroring the mastery star
// and the No Boosters stamp. save.clean is additive only: clean[level]=1
// merges by union, so a clean win can never be lost or farmed twice.
let cleanRun={level:0,boosters:0};
function cleanInit(){
 save.clean=save.clean&&typeof save.clean==='object'&&!Array.isArray(save.clean)?save.clean:{};
 return save.clean;
}
function masteryFor(n,board){
 if(n<41)return null;
 const b=board||genLevel(n),arc=arcLabelFor(n),role=arc?arc.role:'play';
 const tandemPairs=b.buses.filter(x=>x.tan!==undefined).length/2;
 const minTaps=Math.max(1,b.buses.length-tandemPairs);
 const allowance=role==='discover'?4:role==='play'?3:2;
 return{level:n,role,total:b.buses.length,minTaps,par:minTaps+allowance,
  setStart:objectiveSetStart(n),setPos:((n-41)%5)+1};
}
function masteryBest(n){const b=mastInit().best[n];
 return b&&isFinite(+b.taps)&&+b.taps>0?{taps:+b.taps,blocked:Math.max(0,+b.blocked||0)}:null}
function masterySetState(n){
 const M=mastInit(),start=objectiveSetStart(n),levels=[0,1,2,3,4].map(i=>start+i);
 const stars=levels.filter(level=>M.star[level]).length;
 return{start,end:start+4,levels,stars,complete:stars===5,claimed:!!M.sets[start]};
}
function masterySetReward(start){
 const gateSet=(start+4)%10===0;
 return{coins:gateSet?25:15,label:'Mastery set: +'+(gateSet?25:15)+' coins'};
}
function reliefFails(n){return relRecord(n,false).f}
function reliefEligible(n){return reliefFails(n)>=2}
function reliefModeLabel(mode){return mode==='scenic'?'🌅 Scenic':mode==='bay'?'🛟 Relief bay':'Normal'}
function masteryHudText(){
 if(!mastRun)return'';
 const best=masteryBest(mastRun.level),set=masterySetState(mastRun.level);
 const star=mastInit().star[mastRun.level]?'⭐ earned':'☆ at par';
 const mode=reliefRun.mode==='normal'?'':' · '+reliefModeLabel(reliefRun.mode);
 return '⛳ Taps '+(mastRun.taps||0)+'/'+mastRun.par+' · '+(best?'Best '+best.taps:'No best')+' · '+star+' · Set '+set.stars+'/5'+mode;
}
function masteryChipText(){ // star + taps/par only during play; full text in pause/win
 if(!mastRun)return'';
 const mode=reliefRun.mode==='scenic'?' 🌅':reliefRun.mode==='bay'?' 🛟':'';
 return '⭐ '+(mastRun.taps||0)+'/'+mastRun.par+mode;
}
function reliefShowing(){return !END.on&&!!lv&&state==='play'&&reliefEligible(lv.n)}
function updateMasteryHud(){if(END.on)return; // endless score pill owns #mast (endHud)
 try{const el=$('mast');if(!el)return;
  if(!mastRun){el.hidden=true;el.textContent='';return}
  el.hidden=reliefShowing();el.textContent=masteryChipText(); // Help replaces par; never clip or reach the roads
  el.setAttribute('aria-label','Personal mastery. '+masteryHudText()+'. Tap for details.');
 }catch(e){}
}
function updateReliefBtn(){
 try{const el=$('reliefBtn');if(!el)return;
  const show=reliefShowing();
  el.hidden=!show;updateMasteryHud();
  if(show){el.textContent='Help 🛟';el.setAttribute('aria-label',reliefRun.hintUsed?'Relief options':'Relief options, free hint available')}
 }catch(e){}
}
function reliefStart(board,opt){if(END.on){mastRun=null;cleanRun={level:0,boosters:0};reliefRun={mode:'normal',hintUsed:false,hintId:-1,hintAction:'',hintText:''};updateMasteryHud();updateReliefBtn();return reliefRun}
 const mode=opt&&opt.relief==='scenic'?'scenic':'normal';
 reliefRun={mode,hintUsed:false,hintId:-1,hintAction:'',hintText:''};
 cleanRun={level:board?board.n:0,boosters:0};
 mastRun=board&&board.n>=41?{...masteryFor(board.n,board),taps:0,blocked:0,boosters:0}:null;
 if(mastRun)loopMastery(board.n,'starts');
 updateMasteryHud();updateReliefBtn();
 if(mode==='scenic')setTimeout(()=>toast('🌅 Scenic +1 bay',2000),350);
 return reliefRun;
}
function mastTap(){if(mastRun){mastRun.taps=(mastRun.taps||0)+1;updateMasteryHud()}} // counted taps only: sends + turning flips; blocked taps never reach here
function mastBlocked(){if(mastRun)mastRun.blocked=(mastRun.blocked||0)+1}
function mastBooster(){if(mastRun)mastRun.boosters=(mastRun.boosters||0)+1}
function reliefRecordFail(n){if(END.on)return{f:0,seq:0,dseq:0,oseq:0};
 const r=relRecord(n,true);r.f++;r.seq++;persist();return r;
}
function reliefRecordWin(n,mode,hintUsed){if(END.on)return;
 const r=relRecord(n,true);r.f=0;r.seq++;r.dseq=0;r.oseq=0;
 const R=relInit();
 if(mode==='scenic'){R.scenic[n]=1;loopRelief('winsScenic')}
 if(mode==='bay'){R.bay[n]=1;loopRelief('winsBay')}
 if(hintUsed)loopRelief('winsHint');
 persist();return r;
}
function reliefDismiss(n){if(END.on)return;
 const r=relRecord(n,true);
 if(r.dseq!==r.seq){r.dseq=r.seq;loopRelief('dismiss');persist()}
}
function reliefOfferDue(n){if(END.on)return false;
 const r=relRecord(n,false);
 return r.f>=2&&r.dseq!==r.seq;
}
function reliefCountOffer(n){if(END.on)return;
 const r=relRecord(n,true);
 if(r.oseq!==r.seq){r.oseq=r.seq;loopRelief('offer',n,r.seq);persist()}
}
function awardMastery(n,frontier=true){if(END.on)return null;
 if(n<41||!mastRun||mastRun.level!==n)return null;
 const taps=mastRun.taps||0,blocked=mastRun.blocked||0,boosters=mastRun.boosters||0;
 const before=masteryBest(n),setBefore=masterySetState(n);
 const eligible=reliefRun.mode==='normal'&&boosters===0&&taps>0;
 const star=eligible&&taps<=mastRun.par;
 const M=mastInit(),alreadyStar=!!M.star[n];
 let newBest=false,newStar=false,setGrant=null,setReward=null;
 loopMastery(n,'wins');
 if(eligible&&(!before||taps<before.taps||(taps===before.taps&&blocked<before.blocked))){
  M.best[n]={taps,blocked};newBest=true;loopMastery(n,'best');
 }
 if(star&&!alreadyStar){M.star[n]=1;newStar=true;loopMastery(n,'stars')}
 const set=masterySetState(n);
 if(frontier&&set.complete&&!M.sets[set.start]){ // replays pay no coins (his rule, Dec 20)
  M.sets[set.start]=1;setReward=masterySetReward(set.start);
  setGrant=grantReward(setReward);loopMastery(n,'set');
 }
 const best=masteryBest(n);
 let headline,detail;
 if(reliefRun.mode!=='normal'){
  headline=reliefModeLabel(reliefRun.mode)+' clear · full progress credit';
  detail=taps+' taps · Par '+mastRun.par+' · Mastery star needs a normal clear · replay anytime';
 }else if(boosters>0){
  headline='⛳ '+taps+' taps · Par '+mastRun.par;
  detail='Booster clear · personal best and mastery star need a no-booster clear';
 }else if(star){
  headline=(newStar?'⭐ Mastery star earned!':'⭐ Mastery star kept')+' · '+taps+' taps';
  detail='Par '+mastRun.par+' · '+(newBest?'New personal best '+best.taps:'Best '+best.taps)+' · Set '+set.stars+'/5';
 }else{
  headline='⛳ '+taps+' taps · Par '+mastRun.par;
  detail=(newBest?'New personal best '+best.taps:'Best '+(best?best.taps:'—'))+' · '+(taps-mastRun.par)+' over par · Set '+set.stars+'/5';
 }
 if(reliefRun.hintUsed&&reliefRun.mode==='normal')detail+=' · Free hint used';
 return{level:n,taps,blocked,boosters,par:mastRun.par,best,before,newBest,star,alreadyStar,newStar,
  eligible,set,setBefore,setGrant,setReward,headline,detail,
  setText:setGrant?'🎁 Mastery set complete · '+rewardText(setReward,setGrant):''};
}
function masteryWinHtml(award){
 if(!award)return'';
 const scenic=typeof reliefRun!=='undefined'&&reliefRun.mode!=='normal';
 const label='Par '+(scenic?'🌅':award.star?'⭐':'⛳')+' '+award.taps+'/'+award.par+(award.setText?' 🎁':'');
 return winChip('mastwin'+(scenic?' scenic':''),label,award.headline+' · '+award.detail+(award.setText?' · '+award.setText:''));
}
function awardClean(n){if(END.on)return null;
 const C=cleanInit(),already=!!C[n];
 const used=cleanRun&&cleanRun.level===n?(cleanRun.boosters||0):0;
 const relief=reliefRun.mode!=='normal';
 const clean=!relief&&used===0;
 let newly=false;
 if(clean&&!already){C[n]=1;newly=true}
 return{clean,relief,used,already,newly,count:Object.keys(C).length};
}
function cleanWinHtml(award){
 if(!award)return'';
 const detail=award.clean
  ?'Clean Win · No boosters used'+(award.newly?' · Earned!':' · Already earned')+' · '+award.count+' clean win'+(award.count===1?'':'s')+' total'
  :award.relief?'Clean Win · Relief clear · Win normally with no boosters to earn it'
  :'Clean Win · '+award.used+' booster'+(award.used===1?'':'s')+' used · Win with no boosters to earn it';
 return winChip('cleanwin'+(award.clean?' done':''),'Clean Win '+(award.clean?'✓':'✗'),detail);
}

// --- solver-valid hint from the current reachable state ---
// The search proves a full no-booster clear sequence under the same bay,
// queue-window, group, luggage, garage, barrier, lock, split, Split Car, tandem,
// heavy, ferry-slot, paint-color and traffic-light rules the game uses.
// It never guesses: busy, unknown (search budget) and proven-dead are
// reported separately, and only a proven sequence highlights a vehicle.
function reliefSnapshot(){
 if(!lv)return null;
 const busy=DROPS.length>0||buses.some(b=>['drive','back','leave'].includes(b.st)||b.drv>0||b.dropWait)||jumpers.length||gars.some(g=>g.cool>=0);
 const remaining=buses.filter(b=>['lot','gar','belt'].includes(b.st));
 const parked=buses.filter(b=>b.st==='park');
 // riders already in the middle loop come first; the rest join in queue order (second-wave walkers included)
 const bySeq=(a,b)=>(a.seq??0)-(b.seq??0);
 const queue=[...ring.filter(Boolean).sort(bySeq),...feeders.flatMap(F=>F.q).sort(bySeq)]
  .map(q=>({c:q.c,g:q.g,lug:q.lug?1:0}));
 return{busy,remaining,parked,queue,fulls,dep,
  slots:slots.map(sl=>({k:sl.k,open:!!sl.open,bus:sl.bus}))};
}
function solveReliefHint(snap,opt){
 snap=snap||reliefSnapshot();opt=opt||{};
 if(!snap||!lv)return{status:'unknown',reason:'No level is loaded.'};
 if(snap.busy)return{status:'busy',reason:'Vehicles are still moving. Try the hint again in a moment.'};
 // Second-wave vehicles/riders are not in the solver model: never claim a
 // proven clear while a wave is still to arrive.
 if(buses.some(b=>b.st==='wave')||Object.keys(waveRid).some(k=>waveRid[k]&&waveRid[k].length))
  return{status:'unknown',reason:'More vehicles are still coming, so no hint was used.'};
 const P=params(lv.n),remaining=snap.remaining,N=remaining.length;
 const byId=new Map(remaining.map(b=>[b.id,b]));
 const clones=remaining.map(b=>({...b}));
 const cloneById=new Map(clones.map(b=>[b.id,b]));
 const gars2=gars.map(g=>{
  const q=g.q.filter(id=>byId.has(id));
  return{...g,q,box:g.box,lane:g.lane};
 }).filter(g=>g.q.length);
 const garIndex=new Map(gars2.map((g,i)=>[g.id,i]));
 clones.forEach(b=>{if(b.gar!==undefined)b.gar=garIndex.get(b.gar)});
 const bars2=bars.filter(br=>!br.open).map(br=>({...br,open:false}));
 const split2=partOpen?null:lv.split;
 const Q=snap.queue,C=Math.max(1,NR*NLR);
 const groupSizes={},groupOwner={};
 Q.forEach(q=>{if(q.g!==undefined)groupSizes[q.g]=(groupSizes[q.g]||0)+1});
 for(const g in grpOwner)if(buses[grpOwner[g]]&&buses[grpOwner[g]].st==='park')groupOwner[g]=grpOwner[g];
 const bayOf=(b,slot,slot2)=>({id:b.id,c:b.color,sc:b.sc,
  left:b.sc!==undefined?Math.max(0,b.cap/2-((b.res||0)-(b.res2||0))):Math.max(0,b.cap-(b.res||0)),
  left2:b.sc!==undefined?Math.max(0,b.cap/2-(b.res2||0)):0,
  w:b.heavy?2:1,slot,slot2});
 const roomOf=(x,c)=>x.c===c?x.left:x.sc!==undefined&&x.sc===c?x.left2:0;
 const takeOf=(x,c,n)=>{if(x.c===c)x.left-=n;else x.left2-=n};
 const initialBays=snap.parked.map(b=>bayOf(b,b.slot,b.slot2));
 const slotKind=snap.slots.map(sl=>({k:sl.k,open:sl.open}));
 const limit=opt.limit||140000,deadline=Date.now()+(opt.ms||900);
 let nodes=0,unknown=false;
 const savedTB=TB;
 function absorb(st){
  let prog=true;
  while(prog){
   prog=false;
   let seen=0;
   for(let i=st.qp;i<Q.length&&seen<C;i++){
    if(st.bd[i])continue;
    seen++;
    const q=Q[i];
    if(q.lug&&!st.fulls)continue;
    if(q.g!==undefined){
     const owner=groupOwner[q.g];
     const idx=[];let cnt=0;
     for(let j=st.qp;j<Q.length&&cnt<C;j++){
      if(st.bd[j])continue;
      cnt++;if(Q[j].g===q.g)idx.push(j);
     }
     const remainingGroup=Q.reduce((a,x,j)=>a+(x.g===q.g&&!st.bd[j]?1:0),0);
     const fitsSomewhere=st.bays.some(x=>roomOf(x,q.c)>=remainingGroup)||
      clones.some(b=>!st.seq.includes(b.id)&&(b.color===q.c?(b.sc!==undefined?b.cap/2:b.cap):b.sc===q.c?b.cap/2:0)>=remainingGroup);
     if(owner!==undefined){
      const bay=st.bays.find(x=>x.id===owner);
      if(!bay||idx.length<remainingGroup)continue;
      if(roomOf(bay,q.c)<idx.length)continue;
      takeOf(bay,q.c,idx.length);idx.forEach(j=>st.bd[j]=1);prog=true;continue;
     }
     if(fitsSomewhere){
      if(idx.length<remainingGroup)continue;
      const bay=st.bays.find(x=>roomOf(x,q.c)>=idx.length);
      if(!bay)continue;
      takeOf(bay,q.c,idx.length);idx.forEach(j=>st.bd[j]=1);prog=true;continue;
     }
     // A group too big for every remaining vehicle may split, as in canBoard.
    }
    const bay=st.bays.find(x=>roomOf(x,q.c)>0&&
     (q.g===undefined||groupOwner[q.g]===undefined||groupOwner[q.g]===x.id));
    if(bay){takeOf(bay,q.c,1);st.bd[i]=1;prog=true}
   }
   while(st.qp<Q.length&&st.bd[st.qp])st.qp++;
   const before=st.bays.length;
   st.bays=st.bays.filter(x=>x.left>0||x.left2>0); // Split Car frees its bay only when both halves fill
   st.fulls+=before-st.bays.length;
  }
 }
 function occupiedSlots(st){
  const occ=new Array(8).fill(-1);
  for(const bay of st.bays){if(bay.slot!==undefined)occ[bay.slot]=bay.id;
   if(bay.slot2!==undefined)occ[bay.slot2]=bay.id}
  return occ;
 }
 function claimSlot(st,b){
  const occ=occupiedSlots(st);
  const grey=i=>slotKind[i]&&slotKind[i].open&&slotKind[i].k==='open';
  const free=i=>slotKind[i]&&slotKind[i].open&&occ[i]<0;
  if(b.heavy){
   for(let i=1;i<7;i++)if(grey(i)&&grey(i+1)&&occ[i]<0&&occ[i+1]<0)return{slot:i,slot2:i+1,bays:st.bays};
   const freeGrey=[1,2,3,4,5,6,7].filter(i=>grey(i)&&occ[i]<0);
   if(freeGrey.length<2)return null;
   // Mirror makePair: slide one parked single so two grey bays touch.
   for(const f of freeGrey)for(const n of[f+1,f-1]){
    if(!grey(n))continue;
    const bay=st.bays.find(x=>x.slot===n&&x.slot2===undefined);
    if(!bay)continue;
    const g=freeGrey.find(i=>i!==f&&i!==n);
    if(g===undefined)continue;
    const bays=st.bays.map(x=>x===bay?{...x,slot:g}:x);
    const occ2=new Array(8).fill(-1);
    for(const x of bays){occ2[x.slot]=x.id;if(x.slot2!==undefined)occ2[x.slot2]=x.id}
    for(let i=1;i<7;i++)if(grey(i)&&grey(i+1)&&occ2[i]<0&&occ2[i+1]<0)
     return{slot:i,slot2:i+1,bays};
   }
   return null;
  }
  for(let i=1;i<8;i++)if(free(i))return{slot:i,bays:st.bays};
  return null;
 }
 function makeDrain(actions){
  const flipped=new Set(actions.filter(a=>a.flip).map(a=>a.id));
  const bs=clones.map(b=>flipped.has(b.id)?{...b,dir:(b.dir+2)%4}:b);
  TB=bs;
  const D=drain(P,bs,gars2,bars2,split2,false,{dep:snap.dep,lf:0});
  for(const a of actions)if(!a.flip)D.go(bs.find(b=>b.id===a.id));
  return{D,bs};
 }
 function options(st){
  const{D,bs}=makeDrain(st.actions);
  const sent=new Set(st.seq),opts=[];
  const canSend=b=>{
   if(!D.on.has(b.id)||D.locked(b))return false;
   if(b.belt)return beltCol(D.o,P.cols,P.rows)>=0;
   const eff=D.eff(b);
   return pathCheck(eff,D.o,P.cols,P.rows).ok;
  };
  for(const b of bs){
   if(sent.has(b.id)||!D.on.has(b.id)||D.locked(b))continue;
   if(b.tan!==undefined){
    const p=bs.find(x=>x.id===b.tan);
    if(!p||sent.has(p.id)||!D.on.has(p.id)||D.locked(p))continue;
    if(b.id>p.id)continue;
    const pairOk=[[b,p],[p,b]].some(([a,c])=>{
     if(!canSend(a))return false;
     const o2=D.o.slice();
     if(!a.belt)cellsOf(a).forEach(([x,y])=>o2[y*P.cols+x]=-1);
     return c.belt?beltCol(o2,P.cols,P.rows)>=0:pathCheck(D.eff(c),o2,P.cols,P.rows).ok;
    });
    if(!pairOk)continue;
    const first=claimSlot(st,b);
    if(!first)continue;
    const st2={...st,bays:first.bays.concat([bayOf({...b,res:0,res2:0},first.slot,first.slot2)])};
    const second=claimSlot(st2,p);
    if(!second)continue;
    opts.push({ids:[b.id,p.id],claims:[first,second]});
    continue;
   }
   if(canSend(b)){
    const claim=claimSlot(st,b);
    if(claim)opts.push({ids:[b.id],claims:[claim]});
   }else if(b.turn&&!st.flipped.has(b.id)){
    // A blocked turning vehicle flips on tap. Only offer the flip when the
    // reverse road is clear now, so the next tap is the proven send.
    const rev={...D.eff(b),dir:(D.eff(b).dir+2)%4};
    if(pathCheck(rev,D.o,P.cols,P.rows).ok&&claimSlot(st,b))
     opts.push({ids:[b.id],flip:true,claims:[]});
   }
  }
  const win={};let cnt=0;
  for(let i=st.qp;i<Q.length&&cnt<C;i++){
   if(st.bd[i])continue;
   cnt++;win[Q[i].c]=(win[Q[i].c]||0)+1;
  }
  for(const bay of st.bays){win[bay.c]=(win[bay.c]||0)-bay.left;if(bay.sc!==undefined)win[bay.sc]=(win[bay.sc]||0)-bay.left2}
  const score=o=>o.ids.reduce((a,id)=>{
   const b=byId.get(id);
   return a+(win[b.color]||0)+(b.sc!==undefined?(win[b.sc]||0):0)-b.cap+(b.gar!==undefined?4:0)+(b.lock?2:0);
  },o.flip?-20:0);
  opts.sort((a,b)=>score(b)-score(a));
  return opts;
 }
 const seen=new Set();
 function dfs(st){
  if(++nodes>limit||Date.now()>deadline){unknown=true;return null}
  absorb(st);
  if(st.seq.length===N){
   return !st.bays.length&&st.qp>=Q.length?st.actions:false;
  }
  const key=st.seq.slice().sort((a,b)=>a-b).join(',')+'|'+
   [...st.flipped].sort((a,b)=>a-b).join(',')+'|'+
   st.bays.map(b=>b.id+':'+b.left+':'+(b.left2||0)+':'+b.slot+':'+(b.slot2??'')).sort().join(',')+'|'+
   st.qp+'|'+st.bd.join('')+'|'+(st.fulls?1:0);
  if(seen.has(key))return false;
  seen.add(key);
  for(const o of options(st)){
   let bays=st.bays;
   if(!o.flip){
    o.ids.forEach((id,i)=>{
     const b=byId.get(id),claim=o.claims[i];
     bays=claim.bays.concat([bayOf({...b,res:0,res2:0},claim.slot,claim.slot2)]);
    });
   }
   const next={actions:st.actions.concat(o.flip?[{id:o.ids[0],flip:true}]:o.ids.map(id=>({id}))),
    seq:o.flip?st.seq.slice():st.seq.concat(o.ids),
    flipped:o.flip?new Set([...st.flipped,o.ids[0]]):st.flipped,
    bays:bays.map(x=>({...x})),bd:st.bd.slice(),qp:st.qp,fulls:st.fulls};
   const r=dfs(next);
   if(r)return r;
   if(unknown)return null;
  }
  return false;
 }
 try{
  const init={actions:[],seq:[],flipped:new Set(),
   bays:initialBays.map(x=>({...x})),bd:new Uint8Array(Q.length),qp:0,fulls:snap.fulls};
  const actions=dfs(init);
  if(actions){
   const first=actions[0];
   return{status:'safe',id:first.id,action:first.flip?'flip':'send',
    sequence:actions,nodes,
    reason:first.flip?'Tap the highlighted turning vehicle to flip it, then tap it again to send it.':
     'Tap the highlighted vehicle. The solver proved a full clear from here.'};
  }
  if(unknown)return{status:'unknown',nodes,
   reason:'I could not prove a safe move from here, so no hint was used. Try undoing a choice by restarting, or use a relief bay.'};
  return{status:'dead',nodes,
   reason:'This board is dead-ended: no safe vehicle can finish the level from here. Restart or use relief instead of wasting a hint.'};
 }finally{TB=savedTB}
}
function clearReliefHint(){reliefRun.hintId=-1;reliefRun.hintAction='';reliefRun.hintText='';if(hintBus>=0&&lv&&lv.n!==1)hintBus=-1}
function showReliefHint(result){
 reliefRun.hintUsed=true;reliefRun.hintId=result.id;
 reliefRun.hintAction=result.action;reliefRun.hintText=result.reason;
 hintBus=result.id;tapped=false;
 loopRelief('hint');persist();updateReliefBtn();
 toast('💡 Safe vehicle',1800);
}
function requestReliefHint(){if(END.on)return{status:'busy'};
 if(reliefRun.hintUsed){toast('Hint used');return{status:'used'}}
 const result=solveReliefHint();
 if(result.status==='safe')showReliefHint(result);
 else if(result.status==='dead'){loopRelief('hintDead');persist()}
 else if(result.status==='unknown'){loopRelief('hintUnknown');persist()}
 return result;
}
function reliefObjectiveNote(){
 const obj=objRun&&objRun.obj;
 if(!obj)return'Full progress, route and Momentum credit.';
 if(obj.family==='noboost')return'Full progress, route and Momentum credit. No Boosters stamp pauses for this clear; replay normally for it.';
 return'Full progress, route, Momentum and '+obj.name+' stamp credit stay eligible.';
}
function reliefChoiceHtml(context){
 const lockI=slots.findIndex(sl=>sl.k==='lock'&&!sl.open);
 const bayDisabled=reliefRun.mode!=='normal'||lockI<0;
 const bayWhy=reliefRun.mode!=='normal'?'Already using relief this attempt':
  lockI<0?'Every bay is already open':'Open 1 locked bay free and keep playing this attempt';
 const hintDisabled=reliefRun.hintUsed;
 return '<div class="reliefchoices">'+
  '<button class="reliefchoice" data-a="relief-bay" '+(bayDisabled?'disabled':'')+'>🛟 Free extra bay<small>'+bayWhy+'. '+reliefObjectiveNote()+' Mastery star pauses.</small></button>'+
  '<button class="reliefchoice" data-a="relief-hint" '+(hintDisabled?'disabled':'')+'>💡 Free solver hint<small>'+(hintDisabled?'Already used this attempt':context==='lose'?'Restart with a solver-proven safe first vehicle highlighted':'Highlight a solver-proven safe next vehicle from this exact board')+'. Objective and mastery stay eligible.</small></button>'+
  '<button class="reliefchoice" data-a="relief-scenic">🌅 Scenic version<small>Same level, +1 free bay, full progress credit. Honestly marked Scenic. '+reliefObjectiveNote()+' Mastery star pauses.</small></button>'+
  '</div>';
}
function applyReliefBay(){if(END.on)return false;
 const lockI=slots.findIndex(sl=>sl.k==='lock'&&!sl.open);
 if(reliefRun.mode!=='normal'||lockI<0)return false;
 slots[lockI].open=true;slots[lockI].k='open';slots[lockI].relief=true;
 reliefRun.mode='bay';clearReliefHint();
 if(anaRun)anaRun.done=false;
 state='play';stuckT=0;warnT=-1;loseTok++;
 loopRelief('bay');persist();sfx('lift');updateBar();updateMasteryHud();updateReliefBtn();
 toast('🛟 +1 bay',1800);
 return true;
}
function startScenic(){if(END.on){startEndless();return}
 loopRelief('scenic');persist();
 coinShow=null;breakTrip();startLevel(lv.n,{relief:'scenic'});
}
function startHintRetry(){if(END.on){startEndless();return}
 const n=lv.n;
 coinShow=null;breakTrip();startLevel(n);
 const result=requestReliefHint();
 if(result.status!=='safe')toast(result.status==='dead'?'Dead end':result.status==='busy'?'Wait…':'No hint',1800);
 return result;
}
function reliefMenu(){if(END.on)return;
 if(!lv||state!=='play')return;
 state='paused';
 modal('<h2>🛟 Relief options</h2><p class="reliefwhy">Two tough attempts on Level '+lv.n+'. Pick help only if you want it. Nothing here costs coins.</p>'+
  reliefChoiceHtml('play')+
  '<div class="btns"><button class="big plain" data-a="relief-dismiss">Not now</button></div>',
 a=>{
  if(a==='relief-bay'){closeModal();if(!applyReliefBay()){state='play';toast('No bay to open')}return}
  if(a==='relief-scenic'){closeModal();startScenic();return}
  if(a==='relief-hint'){
   const result=requestReliefHint();
   if(result.status==='safe'){closeModal();state='play';return}
   modal('<h2>'+(result.status==='dead'?'🧭 Dead end':'💡 Hint not proven')+'</h2><p class="reliefwhy">'+result.reason+'</p>'+
    reliefChoiceHtml('play')+
    '<div class="btns"><button class="big blue" data-a="relief-restart">Restart level</button><button class="big plain" data-a="relief-dismiss">Keep playing</button></div>',
    a2=>reliefMenuAction(a2),'reliefcard');
   return;
  }
  reliefMenuAction(a);
 },'reliefcard');
}
function reliefMenuAction(a){if(END.on)return;
 if(a==='relief-bay'){closeModal();if(!applyReliefBay()){state='play';toast('No bay to open')}return}
 if(a==='relief-scenic'){closeModal();startScenic();return}
 if(a==='relief-hint'){
  const result=requestReliefHint();
  closeModal();state='play';
  if(result.status!=='safe')toast(result.status==='dead'?'Dead end':result.status==='busy'?'Wait…':'No hint',1800);
  return;
 }
 closeModal();
 if(a==='relief-restart'){loopRelief('restart');persist();coinShow=null;breakTrip();startLevel(lv.n);return}
 reliefDismiss(lv.n);state='play';updateReliefBtn();
}

// ===== District Route + Forgiving Momentum =====
// Route districts are 10 stops from level 41 (41-50, 51-60, ...). A landmark
// piece builds every 2 stops, a checkpoint pays at stop 5, and the district
// gate pays at stop 10. Visual state is derived from furthest progress, so
// existing players see it retroactively; rewards claim once and replays
// cannot farm them. Momentum counts frontier (first-clear) wins only and
// pauses on fail/restart instead of resetting.
let rewNow=20;
const MOM_MILESTONES=[
 {at:1,coins:5,label:'+5 coins'},
 {at:2,coins:5,label:'+5 coins'},
 {at:3,coins:5,label:'+5 coins'},
 {at:4,coins:10,label:'+10 coins'},
 {at:5,coins:25,label:'chest: +25 coins'},
 {at:8,coins:15,label:'+15 coins'},
 {at:12,coins:20,label:'+20 coins'},
 {at:20,coins:40,label:'grand chest: +40 coins'}];
function momNext(count){const c=count===undefined?momInit().count:count;
 const m=MOM_MILESTONES.find(x=>x.at>c);if(m)return m;
 const at=20+Math.ceil((c-19)/10)*10;
 return{at,coins:30,label:'chest: +30 coins'}}
// Economy rule (v3.9.7): level/system rewards never grant boosters.
// Existing inventory is untouched; boosters come from the shop only.
function grantReward(r){let coins=0;
 if(r.coins){save.coins+=r.coins;coins+=r.coins}
 return{coins,boosts:[],converted:[]}}
function rewardText(r,g){const parts=[];if(g&&g.coins)parts.push('+'+g.coins+' coins');
 return parts.join(' · ')||r.label}
function pauseMomentum(){const M=momInit();if(M.count>0&&!M.paused){M.paused=1;M.pauseSeq++;loopEvent('momentumPauses');persist();toast('⏸ Momentum paused',1600);updateHomeProgress()}return M}
function breakTrip(){return pauseMomentum()} // old call sites now pause, never reset
function awardMomentum(frontier){
 const M=momInit();
 if(!frontier)return{count:M.count,paused:!!M.paused,next:momNext(M.count),coins:0,frontier:false,
  text:'Momentum '+M.count+' · Frontier wins climb · Next at '+momNext(M.count).at+': '+momNext(M.count).label};
 M.count++;M.total=Math.max(M.total,M.count);M.paused=0;M.pauseSeq++;save.trip=M.count%5;loopEvent('momentumWins');
 const m=MOM_MILESTONES.find(x=>x.at===M.count)||(M.count>20&&M.count%10===0?momNext(M.count-1):null);
 let grant={coins:0,boosts:[],converted:[]},choiceAt=0;
 if(m&&M.count>M.paidThrough){
  if(m.choice){M.pending[m.at]=1;choiceAt=m.at}
  else grant=grantReward(m);
  M.paidThrough=Math.max(M.paidThrough,M.count);
 }
 const next=momNext(M.count);
 return{count:M.count,paused:false,next,coins:grant.coins,grant,milestone:m,choiceAt,frontier:true,
  text:m?(choiceAt?'Momentum '+M.count+' · Choose your reward':'Momentum '+M.count+' · '+rewardText(m,grant))
        :'Momentum '+M.count+' · Next at '+next.at+': '+next.label};
}
function claimMomentumChoice(at,kind){const M=momInit();at=+at;
 if(!M.pending[at])return null;delete M.pending[at];
 save.coins+=10;const grant={coins:10,boosts:[],converted:[]};
 loopEvent('choiceClaims');persist();updateHomeProgress();return grant}
function momLadderHtml(){const M=momInit(),next=momNext(M.count);
 return '<div class="momladder" aria-label="Momentum '+M.count+', next milestone '+next.at+'">'+
  MOM_MILESTONES.map(m=>`<i class="${M.count>=m.at?'on':next.at===m.at?'next':''}">${m.at}</i>`).join('')+'</div>'}
function routeStartFor(n){return 41+Math.floor((Math.max(41,n||41)-41)/10)*10}
function routeDistrict(start){const a=previewFor(start),b=previewFor(start+5);
 return{name:a.district===b.district?a.district:a.district+' → '+b.district,first:a.district,second:b.district}}
function routeDone(level){return !!((save.won||{})[level]||level<(save.max||1))}
function routeRewardFor(level){if(level<45)return null;
 if(level%10===5)return{kind:'checkpoint',coins:10,label:'Checkpoint: +10 coins'};
 if(level%10===0)return{kind:'gate',coins:20,label:'District gate: +20 coins'};
 return null}
function routeState(start){
 start=start||routeStartFor(save.max||1);const district=routeDistrict(start),stops=[];
 for(let i=0;i<10;i++){const level=start+i,p=previewFor(level),done=routeDone(level),reward=routeRewardFor(level);
  stops.push({level,stop:i+1,done,current:level===(save.max||1),role:p.roleLabel,focus:p.focus,district:p.district,
   landmark:(i+1)%2===0,checkpoint:i===4,gate:i===9,reward,
   claimable:!!(done&&reward&&!(save.route.claims||{})[level])})}
 const doneCount=stops.filter(s=>s.done).length,pieces=Math.floor(doneCount/2);
 const nextLandmarkStop=pieces<5?(pieces+1)*2:0;
 return{start,end:start+9,district:district.name,first:district.first,second:district.second,stops,doneCount,pieces,
  nextLandmarkStop,winsToLandmark:nextLandmarkStop?nextLandmarkStop-doneCount:0,
  claimable:stops.filter(s=>s.claimable),currentStop:clamp((save.max||1)-start+1,1,10)}}
function claimRouteReward(level){momInit();const r=routeRewardFor(level);
 if(!r||!routeDone(level)||save.route.claims[level])return null;
 save.route.claims[level]=1;const grant=grantReward(r);
 loopEvent(r.kind==='gate'?'gateClaims':'checkpointClaims');persist();updateHomeProgress();
 return{reward:r,grant,text:rewardText(r,grant)}}
function routeBeatFor(level){if(level<41)return null;const st=routeState(routeStartFor(level)),stop=level-st.start+1;
 return{...st,stop,landmarkBuilt:stop%2===0,checkpoint:stop===5,gate:stop===10}}
const LANDMARK_PIECES=['Base','Walls','Roof','Lights','Gate'];
// Layered vector landmark: one scene, five build states, district palette and
// sign. State derives from route progress only, so existing players see their
// pieces retroactively and no save field is needed.
function landmarkSvg(st,mini){
 const dst=districtStyleFor(st.start)||DISTRICT_STYLES.market,p=st.pieces;
 const A=dst.accent,B=dst.accent2,fam=dst.k;
 const shade=(c,x)=>mix(c,'#000000',x),tint=(c,x)=>mix(c,'#ffffff',x);
 const GH='fill="url(#lmGhost)" stroke="rgba(255,255,255,.55)" stroke-width="1"';
 const layer=(i,built,ghost)=>`<g class="lm${i} ${i<p?'built':'todo'}">${i<p?built:ghost}</g>`; // built solid, unbuilt soft ghost silhouette
 const defs=`<defs>
  <linearGradient id="lmSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#79c6f7"/><stop offset=".45" stop-color="#b9e6fb"/><stop offset=".78" stop-color="#ffe9c2"/><stop offset="1" stop-color="#ffd9a8"/></linearGradient>
  <radialGradient id="lmSunGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffdf6b" stop-opacity=".85"/><stop offset=".55" stop-color="#ffdf6b" stop-opacity=".32"/><stop offset="1" stop-color="#ffdf6b" stop-opacity="0"/></radialGradient>
  <radialGradient id="lmSunCore" cx=".42" cy=".4" r=".65"><stop offset="0" stop-color="#fffbe8"/><stop offset=".7" stop-color="#fff3ae"/><stop offset="1" stop-color="#ffd964"/></radialGradient>
  <linearGradient id="lmHillB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9de90"/><stop offset="1" stop-color="#79c25e"/></linearGradient>
  <linearGradient id="lmHillF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#79bf5c"/><stop offset="1" stop-color="#478f31"/></linearGradient>
  <linearGradient id="lmGhost" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f9ff" stop-opacity=".78"/><stop offset="1" stop-color="#bcd9f6" stop-opacity=".42"/></linearGradient>
  <linearGradient id="lmWoodTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4d194"/><stop offset="1" stop-color="#e2a95c"/></linearGradient>
  <linearGradient id="lmWoodFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c68a45"/><stop offset="1" stop-color="#9c652b"/></linearGradient>
  <radialGradient id="lmBalHi" cx=".35" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <clipPath id="lmBal1"><path d="M54,12 C71,12 79,25 79,38 C79,51 67,59 61,65 L47,65 C41,59 29,51 29,38 C29,25 37,12 54,12 Z"/></clipPath>
  <clipPath id="lmBal2"><path d="M288,8 C300,8 306,17 306,26 C306,35 298,41 294,45 L282,45 C278,41 270,35 270,26 C270,17 276,8 288,8 Z"/></clipPath>
  <filter id="lmSoft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="1.6"/></filter>
  <filter id="lmSoft4" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="4"/></filter>
 </defs>`;
 const sky=`<rect width="322" height="240" fill="url(#lmSky)"/><circle cx="248" cy="128" r="46" fill="url(#lmSunGlow)"/><circle cx="248" cy="128" r="19" fill="url(#lmSunCore)"/>
  <g fill="#ffffff" opacity=".88"><ellipse cx="42" cy="30" rx="24" ry="9"/><ellipse cx="60" cy="24" rx="17" ry="8"/><ellipse cx="150" cy="16" rx="19" ry="7" opacity=".75"/><ellipse cx="300" cy="86" rx="20" ry="7" opacity=".6"/></g>
  <g clip-path="url(#lmBal1)"><rect x="29" y="12" width="50" height="53" fill="${A}"/><path d="M47,12 h14 v53 h-14 z" fill="${B}"/><path d="M29,12 h9 v53 h-9 z M70,12 h9 v53 h-9 z" fill="${shade(A,.22)}"/><rect x="29" y="12" width="50" height="53" fill="url(#lmBalHi)"/></g>
  <path d="M47,65 L50,71 M61,65 L58,71" stroke="#8a5a24" stroke-width="1.6"/><rect x="48" y="71" width="12" height="9" rx="1.5" fill="#a0662c"/><rect x="48" y="71" width="12" height="3" fill="#c08347"/>
  <g opacity=".92"><g clip-path="url(#lmBal2)"><rect x="270" y="8" width="36" height="37" fill="${B}"/><path d="M282,8 h12 v37 h-12 z" fill="${A}"/><path d="M270,8 h7 v37 h-7 z M299,8 h7 v37 h-7 z" fill="${shade(B,.22)}"/><rect x="270" y="8" width="36" height="37" fill="url(#lmBalHi)"/></g>
  <path d="M282,45 L284,49 M294,45 L292,49" stroke="#8a5a24" stroke-width="1.2"/><rect x="283" y="49" width="10" height="7" rx="1.2" fill="#a0662c"/></g>
  <path d="M0,158 C60,138 110,147 170,140 C230,133 280,147 322,139 L322,240 0,240 Z" fill="url(#lmHillB)"/>`;
 // Walls: posts + back panel + arched door, family sign medallion under the roof.
 const sign=fam==='market'?`<path d="M149 100h24l-3.5 8h-17z" fill="${A}"/><path d="M155 100l-1.5 8M161 100v8M167 100l1.5 8" stroke="#fff" stroke-width="2.4"/>`
  :fam==='signal'?`<rect x="152" y="94" width="18" height="26" rx="5" fill="#2b3556"/><circle cx="161" cy="101" r="3" fill="#ff5a4e"/><circle cx="161" cy="108" r="3" fill="#ffd21f"/><circle cx="161" cy="115" r="3" fill="#3fd94b"/>`
  :fam==='ferry'?`<circle cx="161" cy="107" r="11" fill="#fff" stroke="${B}" stroke-width="5"/><path d="M161 98v6M161 110v6M152 107h6M164 107h6" stroke="${A}" stroke-width="4"/>`
  :`<circle cx="161" cy="107" r="11.5" fill="#fff8e6" stroke="${B}" stroke-width="3.5"/><path d="M161 107v-7M161 107l5 3.5" stroke="#2b3556" stroke-width="2.6" stroke-linecap="round"/>`;
 const wallsB=`<rect x="110" y="121" width="17" height="53" rx="3" fill="#b57e3e"/><rect x="110" y="121" width="6" height="53" fill="#96622a"/>
  <rect x="195" y="121" width="17" height="53" rx="3" fill="#b57e3e"/><rect x="195" y="121" width="6" height="53" fill="#96622a"/>
  <rect x="127" y="128" width="68" height="46" fill="#fff3da" stroke="rgba(20,24,40,.15)" stroke-width="1.5"/>
  <path d="M138,174 v-15 a23,15 0 0 1 46,0 v15 z" fill="${B}"/><path d="M143,174 v-13 a18,11.5 0 0 1 36,0 v13 z" fill="${tint(B,.35)}"/>
  <circle cx="161" cy="107" r="17" fill="#fff8e6" stroke="${shade(B,.05)}" stroke-width="2"/><circle cx="161" cy="107" r="17" fill="none" stroke="rgba(20,24,40,.10)"/>${sign}`;
 const wallsG=`<g ${GH}><rect x="110" y="121" width="17" height="53" rx="3"/><rect x="195" y="121" width="17" height="53" rx="3"/><rect x="127" y="128" width="68" height="46"/><path d="M138,174 v-15 a23,15 0 0 1 46,0 v15 z" fill-opacity=".5" stroke="none"/><circle cx="161" cy="107" r="17"/></g>`;
 // Roof: family shape, scalloped festival valance (flat signal bar instead).
 const valance=`<path d="M104,121 l7.5,9 7.5,-9 7.5,9 7.5,-9 7.5,9 7.5,-9 7.5,9 7.5,-9 7.5,9 7.5,-9 7.5,9 7.5,-9 7.5,9 7.5,-9 7.5,9 7.5,-9 z" fill="${tint(A,.45)}"/>`;
 const roofShape=fam==='signal'?{b:`<rect x="98" y="104" width="124" height="15" rx="7" fill="${B}"/><circle cx="118" cy="111.5" r="4" fill="#ffd21f"/><circle cx="161" cy="111.5" r="4" fill="#3fd94b"/><circle cx="204" cy="111.5" r="4" fill="#ff5a4e"/>`,g:`<rect x="98" y="104" width="124" height="15" rx="7" ${GH}/>`}
  :fam==='ferry'?{b:`<path d="M98,121 Q161,84 224,121 L212,129 H110 Z" fill="${A}"/><path d="M98,121 Q161,84 224,121" fill="none" stroke="${shade(A,.25)}" stroke-width="2"/><rect x="155" y="66" width="11" height="17" rx="3" fill="${B}"/>${valance}`,g:`<path d="M98,121 Q161,84 224,121 L212,129 H110 Z" ${GH}/>`}
  :fam==='terminus'?{b:`<path d="M104,121 L161,74 L218,121 Z" fill="${A}"/><path d="M104,121 L161,74 L218,121" fill="none" stroke="${shade(A,.25)}" stroke-width="2" stroke-linejoin="round"/><circle cx="161" cy="70" r="6.5" fill="${B}" stroke="#fff" stroke-width="2"/>${valance}`,g:`<path d="M104,121 L161,74 L218,121 Z" ${GH}/>`}
  :{b:`<path d="M100,121 L222,121 L161,80 Z" fill="${A}"/><path d="M122,110 L161,90 L200,110" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>${valance}`,g:`<path d="M100,121 L222,121 L161,80 Z" ${GH}/>`};
 const roofB=roofShape.b+(fam==='market'?`<path d="M161,80 v-9" stroke="#8a5a24" stroke-width="2"/><path d="M161,71 L176,74.5 L161,78 Z" fill="${B}"/>`:fam==='ferry'?`<path d="M166,68 L179,71 L166,75 Z" fill="${B}"/>`:'');
 const roofG=roofShape.g;
 // Lights: one swag of glowing bulbs across the pavilion front.
 const bulbCols=['#ffd21f','#ff8ac2','#5fd4c4','#ffb24a','#ff5a4e'],bulbXY=[[127,135],[143,139.5],[161,141],[179,139.5],[195,135]];
 const lightsB=`<path d="M114,129 Q161,154 208,129" fill="none" stroke="rgba(20,24,40,.45)" stroke-width="1.8"/>`+bulbXY.map((q,i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="5.5" fill="${bulbCols[i]}" opacity=".45"/><circle cx="${q[0]}" cy="${q[1]}" r="2.8" fill="${bulbCols[i]}" stroke="#fff6c8" stroke-width="1"/>`).join('');
 const lightsG=`<path d="M114,129 Q161,154 208,129" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.6"/>`+bulbXY.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="5" fill="#ffe98a" opacity=".35"/><circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="#fff6c8"/>`).join('');
 // Base: isometric wooden festival platform, steps and sparkles (mockup build).
 const baseB=`<polygon points="34,190 52,172 52,189 34,207" fill="#96622a"/><polygon points="270,172 288,190 288,207 270,189" fill="#b57e3e"/>
  <polygon points="34,190 288,190 288,207 34,207" fill="url(#lmWoodFront)"/>
  <g stroke="#8a5a24" stroke-width="1.4" opacity=".5"><path d="M66,190 v17 M98,190 v17 M130,190 v17 M162,190 v17 M194,190 v17 M226,190 v17 M258,190 v17"/></g>
  <polygon points="52,172 270,172 288,190 34,190" fill="url(#lmWoodTop)"/>
  <g stroke="#c68a45" stroke-width="1.3" opacity=".65"><path d="M92,172 L78,190 M132,172 L122,190 M172,172 L168,190 M212,172 L214,190 M252,172 L258,190"/></g>
  <polygon points="52,172 160,172 150,190 34,190" fill="#ffffff" opacity=".14"/>
  <rect x="34" y="188.4" width="254" height="3" fill="${B}"/><rect x="34" y="188.4" width="254" height="1.2" fill="#fff3c4"/>
  <rect x="145" y="207" width="32" height="6" rx="1.5" fill="#e2a95c"/><rect x="145" y="207" width="32" height="2" fill="#f4d194"/>
  <rect x="141" y="213" width="40" height="6" rx="1.5" fill="#c08347"/><rect x="141" y="213" width="40" height="2" fill="#e2a95c"/>
  <g fill="#ffffff"><path d="M52,196 l1.8,4.6 4.6,1.8 -4.6,1.8 -1.8,4.6 -1.8,-4.6 -4.6,-1.8 4.6,-1.8 z" opacity=".9"/><path d="M272,182 l1.4,3.6 3.6,1.4 -3.6,1.4 -1.4,3.6 -1.4,-3.6 -3.6,-1.4 3.6,-1.4 z" opacity=".75"/></g>
  <path d="M96,160 l1.3,3.3 3.3,1.3 -3.3,1.3 -1.3,3.3 -1.3,-3.3 -3.3,-1.3 3.3,-1.3 z" fill="#ffd23a" opacity=".85"/>`;
 const baseG=`<g ${GH}><polygon points="52,172 270,172 288,190 34,190"/><polygon points="34,190 288,190 288,207 34,207"/><rect x="141" y="207" width="40" height="12" rx="2"/></g>`;
 // Entrance dressing: two gold-finial posts, bunting swag and a hanging medallion.
 const flagCols=[A,'#ffb52e',B,'#19b8a6','#ff7a2e','#c86bff'],flagXY=[[84,148,12],[113,154,7],[141,156,2],[169,157,-3],[197,155,-8],[226,151,-13]];
 const gateB=`<rect x="56.4" y="140" width="3.6" height="37" fill="#8a5a24"/><rect x="56.4" y="140" width="1.4" height="37" fill="#b57e3e"/>
  <rect x="262" y="140" width="3.6" height="37" fill="#8a5a24"/><rect x="262" y="140" width="1.4" height="37" fill="#b57e3e"/>
  <circle cx="58" cy="137" r="3.6" fill="#ffd34d" stroke="#d98a00" stroke-width="1"/><circle cx="264" cy="137" r="3.6" fill="#ffd34d" stroke="#d98a00" stroke-width="1"/>
  <path d="M60,142 Q161,172 262,142" fill="none" stroke="#7a4a1a" stroke-width="1.6"/>
  ${flagXY.map((f,i)=>`<g transform="translate(${f[0]},${f[1]}) rotate(${f[2]})"><polygon points="-5.5,0 5.5,0 0,11" fill="${flagCols[i]}"/></g>`).join('')}
  <path d="M161,158 v5" stroke="#7a4a1a" stroke-width="1.4"/><circle cx="161" cy="169" r="6.5" fill="${B}" stroke="#fff" stroke-width="2"/><circle cx="161" cy="169" r="2.4" fill="#fff" opacity=".9"/>`;
 const gateG=`<g ${GH}><rect x="56.4" y="140" width="3.6" height="37"/><rect x="262" y="140" width="3.6" height="37"/><path d="M60,142 Q161,172 262,142" fill="none" stroke="rgba(255,255,255,.6)" stroke-width="1.6"/>${flagXY.map(f=>`<g transform="translate(${f[0]},${f[1]}) rotate(${f[2]})"><polygon points="-5.5,0 5.5,0 0,11"/></g>`).join('')}<circle cx="161" cy="169" r="6.5"/></g>`;
 const ground=`<path d="M0,184 C70,169 150,179 220,171 C270,166 300,173 322,169 L322,240 0,240 Z" fill="url(#lmHillF)"/>
  <path d="M0,184 C70,169 150,179 220,171 C270,166 300,173 322,169" fill="none" stroke="#c2ef9f" stroke-width="2" opacity=".55"/>
  <path d="M147,214 L175,214 L194,240 L128,240 Z" fill="#eed49b"/><path d="M155,214 L167,214 L178,240 L144,240 Z" fill="#f6e2ae" opacity=".8"/>
  <ellipse cx="161" cy="207" rx="120" ry="11" fill="#1d3a12" opacity=".20" filter="url(#lmSoft)"/>
  <g><circle cx="24" cy="228" r="2.6" fill="#ff8fb5"/><circle cx="34" cy="233" r="2.2" fill="#ffffff"/><circle cx="298" cy="230" r="2.6" fill="#ffd23a"/><circle cx="288" cy="235" r="2.2" fill="#ff8fb5"/></g>`;
 const halo=`<ellipse cx="161" cy="126" rx="82" ry="54" fill="#ffffff" opacity=".16" filter="url(#lmSoft4)"/>`;
 return `<svg class="landmarksvg${mini?' mini':''}" viewBox="0 0 322 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${st.first} landmark, ${p} of 5 pieces built: ${LANDMARK_PIECES.slice(0,p).join(', ')||'not started'}">${defs}${sky}${halo}${layer(1,wallsB,wallsG)}${layer(2,roofB,roofG)}${layer(3,lightsB,lightsG)}${ground}${layer(0,baseB,baseG)}${layer(4,gateB,gateG)}</svg>`;
}
function landmarkHtml(st){
 return `<div class="landmark">${landmarkSvg(st)}</div>`;
}
function routeSummaryText(){const M=momInit(),next=momNext(M.count);
 if((save.max||1)<41)return{title:'🗺️ District Route opens at Level 41',
  sub:'Momentum '+M.count+(M.paused?' paused':'')+' · Next at '+next.at+': '+next.label,claim:0,
  chip:'District Route',count:'Lv 41',pct:Math.round((save.max||1)/41*100)};
 const st=routeState(),claim=st.claimable.length;
 const nextPiece=st.pieces<5?LANDMARK_PIECES[st.pieces]+' in '+st.winsToLandmark+' win'+(st.winsToLandmark===1?'':'s'):'Landmark complete';
 const rq=ensureRequest();
 return{title:'🗺️ '+st.first+' '+st.currentStop+'/10',
  sub:'Landmark '+st.pieces+'/5 · '+nextPiece+' · Momentum '+M.count+(M.paused?' paused':'')+'→'+next.at+' · Objectives '+objectiveSetState(save.max||41).stamps+'/5 · Mastery '+masterySetState(save.max||41).stars+'/5 · '+rq.char.icon+' '+rq.char.name+' '+rq.progress+'/2',claim,
  chip:st.first,count:st.currentStop+'/10',pct:st.currentStop*10}}
function updateHomeProgress(){try{const t=$('routeHomeTitle'),s=$('routeHomeSub'),b=$('btnRoute');if(!t||!s||!b)return;
 const pending=forkInit().pending,r=routeSummaryText(),bar=$('routeHomeBar');
 if(pending){t.textContent='Where next?';s.textContent='';if(bar)bar.style.width='100%';b.setAttribute('aria-label','Where next? Pick your next destination')}
 else{t.textContent=r.chip||r.title;s.textContent=r.count||'';if(bar)bar.style.width=(r.pct||0)+'%';b.setAttribute('aria-label','Open district route')}
 let dot=b.querySelector('.claimdot');
 if(pending||r.claim||Object.keys(momInit().pending).length){if(!dot){dot=document.createElement('span');dot.className='claimdot';b.appendChild(dot)}dot.textContent=pending?'Choose':'Reward'}
 else if(dot)dot.remove()}catch(e){}}
let routeBack='title',routeStart=null;
function routeMenu(back,start){if(back)routeBack=back;const cur=routeStartFor(save.max||1);
 routeStart=clamp(start||routeStart||cur,41,cur);loopEvent('routeOpens');persist();
 const st=routeState(routeStart),M=momInit(),pending=Object.keys(M.pending).map(Number);
 const rq=ensureRequest(),stickers=rq.stickers;
 const dots=LANDMARK_PIECES.map((_,i)=>`<i class="${i<st.pieces?'done':i===st.pieces?'next':''}"></i>`).join('');
 const flagSvg='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21 V4" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M5 4.8 C8 3 10.5 6.4 14 4.6 L14 10.6 C10.5 12.4 8 9 5 10.8 Z" fill="#fff"/></svg>';
 const checkSvg='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5 L9.8 17.5 L19.5 6.5" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const nextLine=st.pieces<5
  ?`<div class="routenext"><span class="ic">${flagSvg}</span><p>Win <b>${st.winsToLandmark} more level${st.winsToLandmark===1?'':'s'}</b> to build the next piece</p></div>`
  :`<div class="routenext done"><span class="ic">${checkSvg}</span><p><b>Landmark complete</b> · all 5 pieces built</p></div>`;
 const claims=st.claimable.map(s=>`<div class="routeclaim"><span class="ci" aria-hidden="true">${s.gate?'🏰':'⭐'}</span><p><b>${s.gate?'Gate reward ready':'Checkpoint reward ready'}</b> · +${s.reward.coins} coins</p><button data-a="claim:${s.level}">Claim</button></div>`).join('');
 const choice=pending.length?`<div class="routeclaim"><span class="ci" aria-hidden="true">🎁</span><p><b>Momentum choice ready</b></p><button data-a="choice:${pending[0]}:coins">+10 coins</button></div>`:'';
 const crowded=!!(st.claimable.length||pending.length);
 const playLabel=routeBack==='pause'||routeBack==='menu'?'\u25B6 Resume':'\u25B6 Play level '+frontierLevel();
 const burgerSvg='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';
 const chevL='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#173a5e" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4.5L7 12l7.5 7.5"/></svg>';
 const chevR='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#173a5e" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 4.5L17 12l-7.5 7.5"/></svg>';
 modal(`<div class="routewrap${crowded?' crowded':''}" style="background-image:url(${WIN_BG[4]})"><div class="routedim" aria-hidden="true"></div>
 <div class="routetop"><button class="routeburger" data-a="rback" aria-label="Back">${burgerSvg}</button><span class="cchip"><span class="coin" aria-hidden="true"></span>${save.coins}</span></div>
 <div class="routehead2"><button class="routearrow" data-a="rprev" ${routeStart<=41?'disabled':''} aria-label="Previous district">${chevL}</button><div class="routetitlewrap"><h2 class="routetitle">${st.district}</h2><span class="routesubchip"><span class="st" aria-hidden="true">★</span>Levels ${st.start}–${st.end}</span></div><button class="routearrow" data-a="rnext" ${routeStart>=cur?'disabled':''} aria-label="Next district">${chevR}</button></div>
 <div class="routepanel">
  <div class="routescene2">${landmarkHtml(st)}</div>
  <div class="routedotsrow"><span class="arcdotsw rd" aria-hidden="true">${dots}</span><span class="routebuilt">${st.pieces} of 5 built</span></div>
  ${nextLine}${claims}${choice}
  <div class="routediv" aria-hidden="true"></div>
  ${reqCardHtml()}
  <div class="routestickers"><span class="rticket" aria-hidden="true"><i></i></span>Stickers so far: <b>${stickers}</b></div>
  <button class="routeplay" data-a="rplay">${playLabel}</button>
 </div></div>`,
 a=>{if(a.startsWith('claim:')){const got=claimRouteReward(+a.slice(6));if(got)toast(got.text,2400);routeMenu(routeBack,routeStart);return}
  if(a.startsWith('choice:')){const[,at,kind]=a.split(':');const got=claimMomentumChoice(at,kind);if(got)toast('+10 coins',2000);routeMenu(routeBack,routeStart);return}
  if(a==='rprev'){routeMenu(routeBack,routeStart-10);return}
  if(a==='rnext'){routeMenu(routeBack,routeStart+10);return}
  closeModal();
  if(a==='rplay'){if(routeBack==='title'||routeBack==='rewards-title'){begin()}else state='play';return}
  if(routeBack==='pause')pauseMenu();else if(routeBack==='menu')rewardsMenu('menu');else if(routeBack==='rewards-title')rewardsMenu('title');
  else if(routeBack==='title'){$('title').hidden=false;updateHomeProgress()}
  else if(lv)state='play'},'routec')}
// ===== Route Fork UI: win/home only, never gameplay HUD =====
const DEST_BG='/*@DESTBG@*/';
function forkCardHtml(d,start){
 const pos=d.variantIndex*25;
 return `<button type="button" class="forkcard" data-a="fork:${d.id}" style="--fork:${d.accent};--fork2:${d.accent2}" aria-label="Go ${d.label}, levels ${start} to ${start+9}, ${d.bias.join(', ')}, same rewards either way">
  <span class="forkart" style="background-image:url(${DEST_BG[d.townIndex]});background-position:${pos}% 50%"></span>
  <b>${d.name}</b><small>${d.variantName} · Levels ${start}–${start+9}</small>
  <span class="forkchips"><i>${d.bias[0]}</i><i>${d.bias[1]}</i></span>
  <span class="forkgo">Go ${d.name} →</span></button>`;
}
function forkMenu(back,afterChoose){
 const p=forkInit().pending;if(!p)return false;
 const a=FORK_BY_ID[p.a],b=FORK_BY_ID[p.b],start=p.after+1;
 modal(`<div class="forkhead"><h2>Where next?</h2><p>Pick your next destination</p></div>
  <div class="forkcards">${forkCardHtml(a,start)}${forkCardHtml(b,start)}</div>
  <p class="forkfoot">Same rewards either way</p>
  <div class="btns"><button class="big plain" data-a="forklater">Later</button></div>`,
  act=>{
   if(act.startsWith('fork:')){
    const d=chooseFork(act.slice(5));if(!d)return;
    try{OBJ_CHOICE_CACHE.length=0}catch(e){}
    try{LVCACHE.clear()}catch(e){}
    closeModal();updateHomeProgress();sfx('win');
    if(afterChoose)afterChoose(d);
    else if(back==='title'){$('title').hidden=false;updateHomeProgress()}
    return;
   }
   closeModal();
   if(back==='title'){$('title').hidden=false;updateHomeProgress()}
   else if(lv)state='play';
  },'forkc');
 return true;
}
const WIN_BG='/*@WINBG@*/';
const WIN_PHRASES=['Victory!','Nailed it!','All aboard!','Champion!','Woohoo!','Perfect!','Cleared!','Superb!','Bravo!','Great job!']; // victory words rule: 1-2 words tops
const WIN_DESIGNS=[
 {k:'cone',hero:null,scene:'🎆 ✨ 🎇',label:'Parky fireworks'},
 {k:'trophy',hero:'🏆',scene:'✨ 🏅 ✨',label:'Gold trophy'},
 {k:'bus',hero:'🚌',scene:'🎉 🚏 🎊',label:'Party bus'},
 {k:'star',hero:'⭐',scene:'🌙 ✨ 💫',label:'Star night'},
 {k:'party',hero:'🎉',scene:'🎈 🥳 🎈',label:'Balloon party'},
 {k:'medal',hero:'🥇',scene:'🏁 👏 🏁',label:'Podium medal'},
 {k:'rocket',hero:'🚀',scene:'🪐 ✨ 🌟',label:'Rocket route'},
 {k:'crown',hero:'👑',scene:'💎 ✨ 💎',label:'Royal crown'},
 {k:'beach',hero:'🏖️',scene:'🌴 ☀️ 🌊',label:'Beach day'},
 {k:'rainbow',hero:'🌈',scene:'☁️ 🚌 ☁️',label:'Rainbow riders'}];
let lastWinDesign=-1,lastWinPhrase=-1;
try{const lw=JSON.parse(sessionStorage.getItem('parkle2.lastWin')||'null');if(lw){lastWinDesign=lw.d;lastWinPhrase=lw.p}}catch(e){}
function pickWin(){const pick=(len,last)=>{let i=Math.floor(Math.random()*len);if(len>1&&i===last)i=(i+1+Math.floor(Math.random()*(len-1)))%len;return i};
 const d=pick(WIN_DESIGNS.length,lastWinDesign),p=pick(WIN_PHRASES.length,lastWinPhrase);lastWinDesign=d;lastWinPhrase=p;
 try{sessionStorage.setItem('parkle2.lastWin',JSON.stringify({d,p}))}catch(e){}
 return{design:WIN_DESIGNS[d],designIndex:d,phrase:WIN_PHRASES[p],phraseIndex:p}}
let winShownAt=0;
function arcDots(cur,next){if(!next||!next.pos)return'';let h='<span class="arcdotsw" aria-label="Arc stop '+next.pos+' of 5">';for(let i=1;i<=5;i++)h+='<i class="'+(i<next.pos?'done':i===next.pos?'next':'')+'"></i>';return h+'</span>'}
// Coin bonus multiplier mini-game (v5.8): frontier wins on levels 5, 15,
// 25... offer a timing bar on the victory sheet. Arrow sweeps left-right;
// tap to stop it: outside zones 3x, middle zones 2x, center 5x jackpot.
// Multiplies the coins that win just paid. Frontier only, so replays can
// never farm it. The offer is saved as save.bonus (additive field, seq /
// doneSeq merge tombstone) so closing the app before tapping never loses
// it and an old save copy can never claim it twice.
function bonusMultAt(p){p=Math.max(0,Math.min(1,p));return p<.22||p>=.78?3:(p<.44||p>=.56)?2:5}
function bonusPending(){const b=save.bonus;return b&&b.amt>0&&(b.seq||0)>(b.doneSeq||0)?b:null}
function bonusOffer(n,frontier,amt){if(frontier&&n%10===5&&amt>0){const p=bonusPending();
  if(p)p.amt+=amt;else save.bonus={lv:n,amt,seq:((save.bonus&&save.bonus.seq)||0)+1,doneSeq:(save.bonus&&save.bonus.doneSeq)||0}}
 return frontier?bonusPending():null} // replays never show the multiplier (his rule, Dec 20); a saved one waits for the next new level
function claimBonus(m){const p=bonusPending();if(!p)return 0;const extra=p.amt*(m-1);
 save.coins+=extra;save.bonus.doneSeq=save.bonus.seq;persist();return extra}
let bonusPos=0,bonusRaf=0;
function bonusBarHtml(){const z=(m,c,w)=>`<span class="bzone ${c}" style="flex:${w}"><b>${m}</b><i>x</i></span>`;
 return `<div class="bonusbar" id="bonusbar" role="img" aria-label="Coin bonus multiplier bar: outside 3x, middle 2x, center 5x jackpot">${z(3,'bz3',22)}${z(2,'bz2',22)}${z(5,'bz5',12)}${z(2,'bz2',22)}${z(3,'bz3',22)}<span class="barrow" id="barrow">▼</span></div>`}
function bonusConfetti(wrap,n){if(!wrap||reduced)return;const cols=['#ffd23a','#ff6f9a','#5fd4ff','#8be36a','#ff9a3a','#b79cff'];
 for(let i=0;i<n;i++){const c=document.createElement('i');c.className='bconf';
  c.style.left=(Math.random()*96)+'%';c.style.background=cols[i%cols.length];
  c.style.animationDelay=(Math.random()*.9)+'s';c.style.animationDuration=(1.6+Math.random()*1.4)+'s';
  c.style.transform='rotate('+(Math.random()*360)+'deg)';wrap.appendChild(c);setTimeout(()=>c.remove(),3600)}
 for(let i=0;i<8;i++){const c=document.createElement('span');c.className='bspark';c.textContent='✨';
  c.style.left=(4+Math.random()*90)+'%';c.style.top=(4+Math.random()*40)+'%';
  c.style.animationDelay=(Math.random()*1.2)+'s';wrap.appendChild(c);setTimeout(()=>c.remove(),3600)}}
function bonusStart(){const bar=document.getElementById('bonusbar'),ar=document.getElementById('barrow');
 if(!bar||!ar)return;bonusConfetti(bar.closest('.winwrap'),36);
 const t0=performance.now(),per=reduced?2880:1200; // caret sweep 25% faster (J, Dec 22): one-way 1500->1200ms
 const step=t=>{if(!document.body.contains(bar)){bonusRaf=0;return}
  const ph=((t-t0)%(per*2))/per;bonusPos=ph<1?ph:2-ph;
  ar.style.left='calc('+(bonusPos*100)+'% - 11px)';bonusRaf=requestAnimationFrame(step)};
 bonusRaf=requestAnimationFrame(step)}
function win(){resetHold();if(END.on)return;anaEnd('win',lvT);state='won';const n=lv.n,old=save.coins;loopWin(n);
 const frontier=!((save.won||{})[n]||n<(save.max||1));
 const base=frontier?(lv.super?15:lv.hard?10:5):0;save.coins+=base; // replay pays 0: no coin farming
 const mom=awardMomentum(frontier);
 save.max=Math.max(save.max,n+1);save.won=save.won||{};save.won[n]=1;save.level=n+1;
 let routeClaim=null;if(frontier&&n>=41&&(n%10===5||n%10===0))routeClaim=claimRouteReward(n);
 const objAward=n>=41?awardObjective(n,frontier):null;
 const mastAward=n>=41?awardMastery(n,frontier):null;
 const reqAward=n>=41?awardRequest(n,frontier):null;
 const cleanAward=awardClean(n);
 reliefRecordWin(n,reliefRun.mode,reliefRun.hintUsed);
 const forkPending=forkPendingForWin(n,frontier);
 const beat=routeBeatFor(n);if(frontier&&beat&&beat.landmarkBuilt)loopEvent('landmarkWins');
 rewNow=save.coins-old;const bonus=bonusOffer(n,frontier,rewNow);persist();try{checkUpdate('win')}catch(e){}coinShow=old;sfx('win');buzz('win');updateBar();updateHomeProgress();updateMasteryHud();updateReliefBtn();
 const routeLine=beat?`${beat.district} · Stop ${beat.stop}/10 · Landmark ${beat.pieces}/5${beat.landmarkBuilt?' · Piece built!':beat.winsToLandmark?' · Next piece in '+beat.winsToLandmark+' win'+(beat.winsToLandmark===1?'':'s'):''}${routeClaim?' · '+routeClaim.text:''}`
  :(n+1===41?'District Route opens next level · Landmark every 2 stops':'District Route opens at Level 41');
 const momChip=winChip('momwin','🚌 '+mom.count+(mom.paused?' ⏸':''),'🚌 Momentum · '+mom.text); // icon+number chip; word in tap detail
 const routeChip=winChip('routewin','Route 🗺️ '+(beat?beat.stop+'/10 🏗️ '+beat.pieces+'/5':'41'),'🗺️ Route · '+routeLine);
 const progressHtml='<div class="winchips">'+cleanWinHtml(cleanAward)+reqWinHtml(reqAward)+objectiveWinHtml(objAward)+momChip+masteryWinHtml(mastAward)+routeChip+'</div><div class="windetail" id="windetail" hidden></div>';
 const choiceHtml=mom.choiceAt?`<div class="choiceRow"><button data-a="choice:${mom.choiceAt}:coins" aria-label="Choose 10 coins">+10 🪙</button></div>`:'';
 const wp=pickWin(),wd=wp.design,next=previewFor(n+1);
 let nextObj=null,nextMast=null;try{nextObj=n+1>=41?objectiveFor(n+1):null;nextMast=n+1>=41?masteryFor(n+1):null}catch(e){}
 const nextBest=nextMast?masteryBest(n+1):null;
 const nextDetail=`Next · Level ${next.n} · ${next.focus} · ${next.district} · ${next.beat}${nextObj?` · ${nextObj.icon} ${nextObj.name}`:''}${nextMast?` · ⛳ Par ${nextMast.par} · ${nextBest?'Best '+nextBest.taps:'No best'}${mastInit().star[n+1]?' ⭐':''}`:''}`;
 const nextHtml=`<button type="button" class="nextprev" data-a="windetail" aria-label="${nextDetail.replace(/"/g,'&quot;')}" data-detail="${nextDetail.replace(/"/g,'&quot;')}">${arcDots(lv.arc,next)}<b>Next ${next.n}</b>${nextObj?`<span>${nextObj.icon}</span>`:''}${nextMast?`<span>Par ${nextMast.par}</span>`:''}</button>`;
 const renderWinPanel=()=>{if(state!=='won'||!lv||lv.n!==n)return;if(!$('modal').hidden&&document.querySelector('.winwrap'))return;winShownAt=Date.now();modal(`<div class="winwrap win-${wd.k}" data-design="${wp.designIndex}" data-phrase="${wp.phraseIndex}" role="img" aria-label="${wd.label}" style="background-image:url(${WIN_BG[wp.designIndex]})"><div class="fw" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="winpanel"><div class="winhead"><h2 class="gj${bonus?' bonus-h':''}" id="winh">${bonus?'Coin bonus multiplier':wp.phrase}</h2><div class="pile" id="pile"><span class="stack"><span class="coin"></span><span class="coin"></span><span class="coin"></span></span><b id="pileN">+${bonus?bonus.amt:rewNow}</b></div></div>${bonus?bonusBarHtml():''}${progressHtml}${choiceHtml}<div class="winnextrow">${nextHtml}<button class="replay" data-a="replay">\u{1F501} Replay</button></div><div class="pmfoot"><button class="bbexit" data-a="winhome">\u2302 Home</button>${bonus?'<button class="bbprim gold bonustap" data-a="bonus">TAP!</button>':'<button class="bbprim" data-a="next">Next \u25B6</button>'}</div></div></div>`,
  (a,btn)=>{if(a==='windetail'){const d=document.getElementById('windetail');if(d){const show=d.hidden||d.textContent!==btn.dataset.detail;d.textContent=btn.dataset.detail;d.hidden=!show}return}
   if(a.startsWith('choice:')){const[,at,kind]=a.split(':');const got=claimMomentumChoice(at,kind);
    if(got){btn.parentElement.querySelectorAll('button').forEach(x=>x.disabled=true);btn.textContent=kind==='coins'?'+60 ✓':'Lift ✓';coinShow=null;updateBar()}return}
   if(a==='bonus'){if(btn.disabled)return;btn.disabled=true;if(bonusRaf)cancelAnimationFrame(bonusRaf);
    const m=bonusMultAt(bonusPos),amt=bonus?bonus.amt:0,extra=claimBonus(m);
    const h=document.getElementById('winh');if(h)h.textContent=m===5?'5x JACKPOT!':m+'x';
    const pn=document.getElementById('pileN'),bar=document.getElementById('bonusbar');
    if(bar){bar.classList.add('hit');bonusConfetti(bar.closest('.winwrap'),m===5?70:36)}
    if(pn&&amt){const t0=performance.now(),tick=t=>{const k=Math.min(1,(t-t0)/600);
      pn.textContent='+'+Math.round(amt+(amt*m-amt)*k);if(k<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
    try{sfx('coin');buzz(m===5?[40,60,40,60,90]:35)}catch(e){}
    coinShow=old;updateBar();
    setTimeout(()=>{btn.disabled=false;btn.dataset.a='next';btn.className='bbprim';btn.textContent='Next \u25B6'},650);
    return}
   if(a==='winhome'){coinShow=null;goHome();return}
   if(a==='replay'){coinShow=null;closeModal();breakTrip();startLevel(n);return}
   if(a!=='next'||btn.disabled)return;if(typeof newBuild!=='undefined'&&newBuild){persist();try{checkUpdate('win')}catch(e){}if(typeof recoverShown!=='undefined'&&recoverShown&&(typeof updStandDownFor==='undefined'||updStandDownFor!==newBuild))return}btn.disabled=true;loopNext(Date.now()-(winShownAt||Date.now()));persist();collect(()=>{closeModal();
    if(forkPending&&forkInit().pending&&forkInit().pending.after===n)forkMenu('win',()=>transition(n+1));
    else transition(n+1)})},'win');if(bonus)bonusStart()};
 try{pendingWinRender=renderWinPanel}catch(e){}
 setTimeout(()=>{if(state!=='won'||!lv||lv.n!==n)return;
  if(typeof newBuild!=='undefined'&&newBuild&&(typeof updStandDownFor==='undefined'||updStandDownFor!==newBuild)){try{checkUpdate('win')}catch(e){}if(typeof recoverShown!=='undefined'&&recoverShown)return}
  renderWinPanel()},800)}
// coins fly from the pile to the counter, which counts up as they land
function collect(done){const from=$('pile'),to=$('ovCoins');let fr,tr;try{fr=from.getBoundingClientRect();tr=to.getBoundingClientRect()}catch(e){}
 const N=10,start=coinShow??save.coins,end=save.coins;let landed=0;
 const land=()=>{landed++;coinShow=Math.min(end,start+Math.round((end-start)*landed/N));sfx('coin');updateBar();if(landed>=N){coinShow=null;updateBar();setTimeout(done,260)}};
 if(!fr||!tr||reduced||!document.body.animate){coinShow=null;updateBar();done();return}
 const x0=fr.left+fr.width/2-11,y0=fr.top+fr.height/2-11,x1=tr.left+14,y1=tr.top+tr.height/2-11;
 for(let i=0;i<N;i++){const c=document.createElement('span');c.className='coin fly';c.style.left=x0+'px';c.style.top=y0+'px';document.body.appendChild(c);
  const jx=(Math.random()-.5)*60,mx=(x1-x0)*.35+jx,my=Math.min(y1-y0,0)*.5-90-Math.random()*40;
  const an=c.animate([{transform:'translate(0,0) scale(1)'},{transform:`translate(${mx}px,${my}px) scale(1.25)`,offset:.45},{transform:`translate(${x1-x0}px,${y1-y0}px) scale(.8)`}],{duration:700,delay:i*55,easing:'cubic-bezier(.5,0,.6,1)',fill:'forwards'});
  an.onfinish=()=>{c.remove();land()}}}
// between levels: pan up into the sky, swap levels while the plane flies by, then come back down
function transition(n){if(END.on)return;trans={t:0,n,swapped:false};state='trans';$('col').classList.add('trans');sfx('lift')}
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function updateTrans(dt){const tr=trans;tr.t+=dt;const t=tr.t;
 if(t<.75)camY=LH*ease(t/.75);
 else if(t<1.65){camY=LH;if(!tr.swapped&&t>1){tr.swapped=true;startLevel(tr.n,{trans:1})}}
 else{const k=Math.min(1,(t-1.65)/1.1);camY=LH*(1-(1-Math.pow(1-k,3)));
  if(state==='trans'&&k>.6){state='play';$('col').classList.remove('trans');goFx();sfx('lift');if(typeof started!=='undefined'&&started)try{entrySplashes(tr.n)}catch(e){}}
  if(k>=1){camY=0;trans=null}}}
// lose flow: the full strip, a sliding banner, then the rescue panel
function lose(){resetHold();if(END.on)return;anaEnd('dead',lvT);state='lost';reliefRecordFail(lv.n);pauseMomentum();shk=.5;sfx('lose');buzz('lose');updateBar();updateReliefBtn();const tk=++loseTok;
 setTimeout(()=>{if(tk!==loseTok)return;const b=$('banner');b.style.top=Math.round((L.boardTop+18)*s)+'px';b.hidden=false},700);
 setTimeout(()=>{if(tk!==loseTok)return;$('banner').hidden=true;losePanel()},2200)}
function snapshot(){try{const y0=Math.max(0,L.ocy-L.ory-HW-14),y1=L.boardTop+24,sw=400*s*dpr,sh=(y1-y0)*s*dpr,c=document.createElement('canvas');c.width=480;c.height=Math.round(480*sh/sw);
 const g_=c.getContext('2d');g_.drawImage(cv,ox*dpr,y0*s*dpr,sw,sh,0,0,c.width,c.height);if(G3&&G3.on){G3.R.render(G3.scene,G3.cam);const r=G3.gl.width/W;g_.drawImage(G3.gl,ox*r,y0*s*r,400*s*r,(y1-y0)*s*r,0,0,c.width,c.height);g_.drawImage(G3.ov,ox*dpr,y0*s*dpr,sw,sh,0,0,c.width,c.height)}return c.toDataURL('image/jpeg',.82)}catch(e){return''}}
function losePanel(){if(END.on)return;
 const n=lv.n;
 if(reliefOfferDue(n)){
  reliefCountOffer(n);
  const img=snapshot();
  modal('<h2>🛟 Relief options</h2>'+(img?'<img class="prev" src="'+img+'" alt="Every parking spot is full">':'')+
   '<p class="reliefwhy">That was '+reliefFails(n)+' tough attempts on Level '+n+'. Pick free help only if you want it. Progress credit stays full.</p>'+
   reliefChoiceHtml('lose')+
   '<div class="btns"><button class="big blue" data-a="relief-restart">Restart normally</button><button class="lnk" data-a="relief-dismiss">Not now</button></div>',
   a=>{
    if(a==='relief-bay'){closeModal();if(!applyReliefBay())losePanel();return}
    if(a==='relief-scenic'){closeModal();startScenic();return}
    if(a==='relief-hint'){closeModal();startHintRetry();return}
    if(a==='relief-restart'){closeModal();loopRelief('restart');persist();breakTrip();startLevel(n);return}
    reliefDismiss(n);losePanel();
   },'reliefcard');
  return;
 }
 const lockI=slots.findIndex(sl=>sl.k==='lock'&&!sl.open),img=snapshot();
 if(lockI>=0){const c=unlockCost()*2,can=save.coins>=c; // late spot: double the planned price (20 -> 40)
  modal(`<div class="pmhead"><h2>No moves!</h2></div><div class="pmbody">${img?`<img class="prev" src="${img}" alt="Every parking spot is full">`:''}<p class="offer">+1 spot to keep going</p><p>Late price · ${unlockCost()} → ${c}${can?'':` · Need ${c}, have ${save.coins}`}</p></div><div class="pmsecond"><button class="pmbtn gold" data-a="spot" ${can?'':'disabled'} aria-label="Buy one extra parking spot for ${c} coins and continue">🅿️ +1 Spot · <span class="coin"></span>${c}</button></div>${bbFoot('losehome','\u2302 Home','restart','\u{1F501} Restart')}`,
  a=>{if(a==='losehome'){goHome();return}closeModal();if(a==='spot')continueSpot();else{breakTrip();startLevel(lv.n)}},'pmc oos');return}
 const c=unlockCost(),can=save.coins>=c;
 modal(`<div class="pmhead"><h2>No moves!</h2></div><div class="pmbody">${img?`<img class="prev" src="${img}" alt="Every parking spot is full">`:''}<p class="offer"><b>Clear</b> all parked vehicles and send their riders back to the crowd!</p>${can?'':`<p>You need ${c} coins. You have ${save.coins}.</p>`}</div><div class="pmsecond"><button class="pmbtn gold" data-a="rescue" ${can?'':'disabled'} aria-label="Clear parked vehicles for ${c} coins and continue">Clear · <span class="coin"></span>${c}</button></div>${bbFoot('losehome','\u2302 Home','restart','\u{1F501} Restart')}`,
 a=>{if(a==='losehome'){goHome();return}closeModal();if(a==='rescue')rescue();else{breakTrip();startLevel(lv.n)}},'pmc oos')}
function continueSpot(){if(END.on)return false;const lockI=slots.findIndex(sl=>sl.k==='lock'&&!sl.open),c=unlockCost()*2;
 if(state!=='lost'||lockI<0||save.coins<c)return false; // no charge if it cannot happen
 save.coins-=c;anaUnlock();if(anaRun)anaRun.done=false;objBooster();persist();
 state='play';openSpot(lockI);stuckT=0;warnT=-1;updateBar();return true}
function rescue(){if(END.on)return;const c=unlockCost();if(state!=='lost'||save.coins<c)return;
 // Plan first, charge last (audit fix): decide every parked vehicle's
 // return against a simulated occupancy grid, so Rescue never overwrites
 // another vehicle's cells, never charges for an unlock that does not
 // happen, and returns the exact riders who boarded (group/luggage intact).
 const lockI=slots.findIndex(sl=>sl.k==='lock'&&!sl.open);
 const planOcc=occ.slice(),plan=[];
 for(const sl of slots){if(sl.bus<0)continue;const b=buses[sl.bus];if(b.st!=='park')continue;
  let dest=null;
  if(b.belt)dest='belt';
  else if(cellsOf(b).every(([x,y])=>planOcc[y*lv.cols+x]<0)){
   dest='lot';cellsOf(b).forEach(([x,y])=>planOcc[y*lv.cols+x]=b.id)}
  else if(b.gar!==undefined)dest='gar';
  if(dest)plan.push({b,sl,dest})}
 if(!plan.length&&lockI<0)return; // nothing Rescue can do: no charge
 save.coins-=c;if(lockI>=0)unlockCount++;anaRescue();if(anaRun)anaRun.done=false;persist();
 const back=[],beltBack=[];
 for(const{b,sl,dest}of plan){
  for(const g in grpOwner)if(grpOwner[g]===b.id)delete grpOwner[g];b.hold=0;
  if(b.slot2!==undefined){slots[b.slot2].bus=-1;delete b.slot2}
  const riders=(b.boarded&&b.boarded.length)?b.boarded.slice():
   b.sc!==undefined?[...Array.from({length:Math.max(0,b.load-(b.load2||0))},()=>({c:b.color})),
    ...Array.from({length:b.load2||0},()=>({c:b.sc}))]:
   Array.from({length:b.load},()=>({c:b.color}));
  for(const q of riders)back.push({c:q.c,g:q.g,lug:q.lug,j:q.j,
   x:SLOT_X(b.slot)+(Math.random()-.5)*10,y:L.slotY+(Math.random()-.5)*10});
  const rt=ringRoute(b,b.slot);b.rt=makeRoute(rt.pts.slice().reverse());b.st='back';b.brk=0;b.rv=1;b.d=0;b.v=0;b.sz0=parkSize(b);
  b.load=0;b.res=0;b.load2=0;b.res2=0;b.boarded=[];b.wait=0;b.lift=false;
  if(dest==='belt'){b.toBelt=true;beltBack.push(b)}
  else if(dest==='gar')b.toGar=true;
  else cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id);
  sl.bus=-1}
 // riders still walking to a rescued vehicle are in back[] already
 jumpers=jumpers.filter(j=>!plan.some(pl=>pl.b===j.b));
 // belt returnees rejoin spaced out, never stacked at one phase
 if(belt&&beltBack.length){const onBelt=buses.filter(x=>x.st==='belt');
  let base=onBelt.length?Math.min(...onBelt.map(x=>x.bo))-belt.gap:0;
  beltBack.forEach((b,i)=>{b.bo=base-i*belt.gap})}
 // riders that had boarded go back to the front of the crowd, ahead of everyone still waiting
 const F=feeders[0],s0=seqMin-back.length;seqMin=s0;back.forEach((q,i)=>{q.seq=s0+i;q.j=q.j??Math.random();q.mv=1});F.q.unshift(...back);
 if(lockI>=0){slots[lockI].open=true;slots[lockI].k='open'}
 state='play';stuckT=0;warnT=-1;sfx('coin');updateBar()}

// ===== modal =====
// ===== menu button system: one fixed color + icon per button, everywhere =====
// 28 buttons, 28 unique colors, no repeats. Visual only; handlers, save,
// progress and HUD are untouched. decorateButtons tags known menu buttons
// with data-mb (CSS paints the unique color) and the fixed icon.
const MB={play:['▶️','#22b84a'],levels:['🗺️','#2f7df6'],shop:['🛍️','#f58220'],leaderboard:['🏆','#eab308'],settings:['⚙️','#8b5cf6'],how:['❓','#06b6c4'],news:['✨','#ec4899'],daily:['🎁','#ef4444'],route:['🧭','#ff7a59'],album:['📖','#6366f1'],home:['🏠','#9a6a3f'],pause:['⏸️','#64748b'],resume:['▶️','#84cc16'],restart:['🔁','#f59e0b'],back:['⬅️','#94a3b8'],close:['❌','#b91c1c'],next:['➡️','#059669'],sound:['🔊','#38bdf8'],music:['🎵','#7c3aed'],vibration:['📳','#f472b6'],lift:['🏗️','#60a5fa'],spot:['🅿️','#facc15'],pull:['🧲','#2dd4bf'],mix:['🎨','#d946ef'],backup:['🛡️','#0d9488'],restore:['♻️','#2563eb'],share:['📤','#fb923c'],coins:['🪙','#ca8a04']};
const MB_ID={btnPlay:'play',btnLevels:'levels',btnShop2:'shop',btnLead:'leaderboard',btnGift:'daily',btnSet2:'settings',btnRoute:'route',btnPause:'pause'};
const MB_A={resume:'resume',restart:'restart','relief-restart':'restart',route:'route',levels:'levels',shop:'shop',set:'settings',leaders:'leaderboard',slead:'leaderboard',news:'news',snews:'news',how:'how',show:'how',home:'home',hhome:'home',shome:'home',gift:'daily',close:'close',back:'back',hback:'back',ldback:'back',nback:'back',rback:'back',lvback:'back',sback:'back',sdone:'back',aback:'back',no:'back',next:'next',rplay:'play',copy:'backup',sbak:'backup',sres:'restore',ok:'next',yes:'coins',buy:'coins',rescue:'coins',spot:'spot'};
function mbKeyFor(b){
 if(MB_ID[b.id])return MB_ID[b.id];
 const a=b.dataset&&b.dataset.a;if(a&&MB_A[a])return MB_A[a];
 const t=(b.textContent||'').replace(/[^A-Za-z' ]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
 if(/^play( level)?/.test(t))return'play';if(t==='levels'||t==='all levels')return'levels';
 if(t==='shop')return'shop';if(t==='leaderboard'||t==='ranks')return'leaderboard';if(t==='settings')return'settings';
 if(t==='how to play')return'how';if(t==="what's new")return'news';
 if(/free rewards|daily|^rewards$/.test(t))return'daily';if(/district route|^route$/.test(t))return'route';
 if(t==='album')return'album';if(t==='home')return'home';if(t==='menu'||t==='pause')return'pause';
 if(t==='resume'||t==='keep playing')return'resume';if(/^restart/.test(t))return'restart';
 if(t==='back')return'back';if(t==='close'||t==='not now')return'close';if(/^next/.test(t))return'next';
 if(/^sound/.test(t))return'sound';if(t==='music')return'music';if(t==='vibration')return'vibration';
 if(t==='lift')return'lift';if(t==='spot')return'spot';if(t==='pull')return'pull';if(t==='mix')return'mix';
 if(/back up|copy code/.test(t))return'backup';if(/^restore/.test(t))return'restore';
 if(t==='share')return'share';if(/coins/.test(t))return'coins';return null}
function decorateButtons(root){
 const scope=root&&root.querySelectorAll?root:(typeof document!=='undefined'?document:null);
 if(!scope||!scope.querySelectorAll)return;
 scope.querySelectorAll('button.big,.sgrp.links button,.x.back,.newsx,.routenav button,.levelsearch button,.routecard,#btnPause').forEach(b=>{
  const k=mbKeyFor(b);if(!k||!MB[k]||!b.classList||!b.dataset)return;
  b.classList.add('mb');b.dataset.mb=k;
  if(b.id==='btnPlay'||b.id==='btnPause')return; // icon already in place
  if(['btnSet2','btnRoute','btnLevels','btnShop2','btnLead','btnGift','btnEndless'].includes(b.id))return; // VP home dock/gear/chip keep their own icons
  if(b.classList.contains('x')||b.classList.contains('newsx'))return; // back arrow svg/chevron
  if(b.classList.contains('routecard')){const h=b.querySelector('b');if(h)h.textContent=h.textContent.replace(/^[^A-Za-z]+/,MB[k][0]+' ');return}
  if(b.querySelector('.mbico'))return;
  for(const n of b.childNodes){if(n.nodeType===3){n.textContent=n.textContent.replace(/^[^A-Za-z0-9+]+/,'');break}}
  const s=document.createElement('span');s.className='mbico';s.setAttribute('aria-hidden','true');s.textContent=MB[k][0];
  b.insertBefore(s,b.firstChild)})}
// Bottom-bar footer: exit bottom-left, primary bottom-right, same spot and
// size on every menu (one-handed system, J-approved). Labels stay truthful:
// Back normally, Home on Pause/Win. No top back, X, or Close anywhere.
function bbFoot(exitA,exitLabel,primA,primLabel,primCls,primDis){return '<div class="pmfoot"><button class="bbexit" data-a="'+exitA+'">'+exitLabel+'</button><button class="bbprim'+(primCls?' '+primCls:'')+'" data-a="'+primA+'"'+(primDis?' disabled':'')+'>'+primLabel+'</button></div>'}
let mcb=null;function modal(html,cb,cls){if(document.body.style)document.body.style.touchAction='pan-y';const c=$('mcard');c.className='card'+(cls?' '+cls:'');c.innerHTML=html;$('modal').hidden=false;mcb=cb;const oos=cls==='oos';$('ovCoins').hidden=!(oos||cls==='win');$('modal').classList.toggle('dim',cls==='win');$('modal').classList.toggle('page',!!cls&&/(shopc|newsc|leadc|routec|levelsc)/.test(cls));$('modal').classList.toggle('bb',!!cls&&/(pmc|shopc|newsc)/.test(cls));$('modal').classList.toggle('winbb',cls==='win');$('peek').hidden=!oos;$('modal').classList.remove('peek');updateBar();decorateButtons(c)}
function closeModal(){$('modal').classList.remove('page','bb','winbb');if(document.body.style)document.body.style.touchAction='';$('modal').hidden=true;$('modal').classList.remove('dim');$('modal').classList.remove('peek');mcb=null}
$('mcard').addEventListener('click',e=>{let b=e.target.closest('button[data-a]');
 if(!b){const row=e.target.closest&&e.target.closest('.setr');if(row)b=row.querySelector('button.sw[data-a]')} // a settings row toggles, not just its switch
 if(!b||b.disabled)return;sfx('ui');const cb=mcb;cb&&cb(b.dataset.a,b)});
{const pk=$('peek'),on=e=>{e.preventDefault&&e.preventDefault();$('modal').classList.add('peek')},off=()=>$('modal').classList.remove('peek');
 pk.addEventListener('pointerdown',on);pk.addEventListener('pointerup',off);pk.addEventListener('pointercancel',off);pk.addEventListener('pointerleave',off);pk.addEventListener('contextmenu',e=>e.preventDefault&&e.preventDefault())}

$('btnPause').onclick=()=>{ensureAudio();if(state!=='play')return;sfx('ui');state='paused';pauseMenu()};
$('reliefBtn').onclick=()=>{ensureAudio();if(state!=='play')return;sfx('ui');reliefMenu()};
{const el=$('mast');if(el)el.onclick=()=>{ensureAudio();if(state!=='play')return;sfx('ui');state='paused';pauseMenu()}}
{const el=$('obj');if(el)el.onclick=()=>{ensureAudio();if(state!=='play')return;sfx('ui');state='paused';pauseMenu()}}
{const el=$('req');if(el)el.onclick=()=>{ensureAudio();if(state!=='play')return;sfx('ui');state='paused';pauseMenu()}}


// ===== Instructions rethink (v3.9.8) =====
// Mechanics are self-explanatory: no teaching during gameplay. A new
// mechanic gets ONE small dismissible splash before its first level
// (icon + one short line), then never again. Detail stays tap-only in
// How to Play / pause. Existing players past an intro level are marked
// seen silently, so nobody gets splash spam on update.
const MECH_INTRO=[
 {k:'lift',lv:4,icon:'⬆️',name:'Lift',line:'Any vehicle → VIP.'},
 {k:'bay',lv:4,icon:'➕',name:'Extra spot',line:'Tap + to open.'},
 {k:'hid',lv:5,icon:'❓',name:'Mystery',line:'Color hidden. Reveals later.'},
 {k:'gar',lv:6,icon:'🏠',name:'Garage',line:'Next rolls out.'},
 {k:'spot',lv:6,icon:'🅿️',name:'Spot',line:'+1 bay.'},
 {k:'turn',lv:8,icon:'↩️',name:'Turning',line:'Tap blocked to flip.'},
 {k:'pull',lv:8,icon:'🧲',name:'Pull',line:'Tap a bay car.'},
 {k:'bar',lv:9,icon:'🚧',name:'Barriers',line:'Lift later.'},
 {k:'splitcar',lv:11,icon:'◐',name:'Split Car',line:'Both halves fill.'},
 {k:'limo',lv:12,icon:'🎩',name:'Limo',line:'VIP riders.'},
 {k:'mix',lv:13,icon:'🎨',name:'Mix',line:'Shuffle colors.'},
 {k:'split',lv:14,icon:'🧱',name:'Split lot',line:'Clear front first.'},
 {k:'tilt',lv:16,icon:'🌀',name:'Scattered',line:'Same rules.'},
 {k:'lock',lv:17,icon:'🔒',name:'Locked van',line:'Opens at 0.'},
 {k:'grp',lv:19,icon:'🚩',name:'Tour group',line:'Boards together.'},
 {k:'lug',lv:22,icon:'🧳',name:'Lost luggage',line:'? riders reveal later.'},
 {k:'paint',lv:26,icon:'🌈',name:'Paint arch',line:'Repaints vehicle.'},
 {k:'tan',lv:28,icon:'⛓️',name:'Tandem pair',line:'Needs 2 spots.'},
 {k:'lt',lv:31,icon:'🚦',name:'Traffic light',line:'Turns every 3.'},
 {k:'heavy',lv:33,icon:'🚌',name:'Heavy bus',line:'Needs 2 spots.'},
 {k:'ferry',lv:37,icon:'⛴️',name:'Ferry',line:'Boards when docked.'},
 {k:'gates',lv:39,icon:'🚪',name:'Second gate',line:'Cross to board.'}];
function mechSeenInit(){
 save.seenMech=save.seenMech&&typeof save.seenMech==='object'&&!Array.isArray(save.seenMech)?save.seenMech:{};
 if(save.seenLock)save.seenMech.lock=1; // legacy marker
 // Existing players: anything introduced before their furthest level is
 // already known. Mark seen silently, no splash spam after updating.
 const max=save.max||1;
 for(const m of MECH_INTRO)if(m.lv<max)save.seenMech[m.k]=1;
 return save.seenMech}
function mechIntroFor(n){
 const seen=mechSeenInit();
 return MECH_INTRO.filter(m=>m.lv===n&&!seen[m.k])}
function maybeMechSplash(n,next){
 if(state!=='play'||!lv||lv.n!==n)return false;
 const rows=mechIntroFor(n);
 if(!rows.length)return false;
 for(const m of rows)save.seenMech[m.k]=1;
 persist();
 state='paused';
 modal('<h2>New!</h2><div class="huddetail">'+rows.map(m=>'<div><b>'+m.icon+' '+m.name+'</b> · '+m.line+'</div>').join('')+'</div><div class="mbtns"><button class="big wide" data-a="ok">Got it</button></div>',
  ()=>{closeModal();state='play';if(next)next()});
 return true}

// First-time chip splash: one short card the first time each 41+ system
// appears, so Goal/Name/Par/Route/Momentum chips are never a mystery.
// Dismissible, never repeats, detail stays in pause/win chip taps.
function maybeSysSplash(n,next){
 if(n<41||state!=='play')return false;
 save.seenSys=save.seenSys&&typeof save.seenSys==='object'?save.seenSys:{};
 const rows=[];
 if(!save.seenSys.goal)rows.push(['goal','🚩 Goal','Optional. In Menu.']);
 if(!save.seenSys.req)rows.push(['req','🧑 Task 0/2','Help them. In Menu.']);
 if(!save.seenSys.par)rows.push(['par','⭐ Taps/Par','Few taps. Star.']);
 if(!save.seenSys.route)rows.push(['route','🗺️ Route','Landmark every 2.']);
 if(!save.seenSys.mom)rows.push(['mom','🚌 Momentum','Wins climb. Never resets.']);
 if(!rows.length)return false;
 for(const[k]of rows)save.seenSys[k]=1;persist();
 state='paused';
 modal('<h2>New chips</h2><div class="huddetail">'+rows.map(r=>'<div><b>'+r[1]+'</b> · '+r[2]+'</div>').join('')+'</div><div class="mbtns"><button class="big wide" data-a="ok">Got it</button></div>',
  ()=>{closeModal();state='play';if(next)next()});
 return true}

// ===== Goals splash (Dec 27): the level's goals BEFORE the first tap =====
// One row builder, two homes: this pre-level splash (live=false) and the
// Pause panel (live=true, real evaluator progress layered in). Clean Win
// leads on every level; the 41+ systems follow where they exist. The
// splash shows on every entry and leaves nothing over the board.
function cleanIconHtml(){
 return '<span class="bt k-lift" aria-hidden="true">'+ART.lift+'</span><svg class="no" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" fill="none" stroke="#e23b3b" stroke-width="5.5"/><path d="M11 37L37 11" stroke="#e23b3b" stroke-width="5.5" stroke-linecap="round"/></svg>';
}
function goalRowsHtml(live){
 const rows=[];
 const used=cleanRun?(cleanRun.boosters||0):0;
 let cleanPill='';
 if(live){
  if(reliefRun.mode!=='normal')cleanPill='<span class="gpill lost">Relief clear</span>';
  else if(used>0)cleanPill='<span class="gpill lost">✗ Lost · '+used+' used</span>';
  else cleanPill='<span class="gpill ok">✓ Still clean</span>';
 }
 rows.push('<div class="grow clean"><span class="gic cleanic">'+cleanIconHtml()+'</span><span class="gt"><b>Clean Win</b><span>No boosters</span></span>'+cleanPill+'</div>');
 if(lv&&lv.n>=41){
  if(objRun&&objRun.obj){
   const o=objRun.obj,set=objectiveSetState(o.level);
   let sub=o.text;
   if(live){const ev=objectiveEvaluate();if(ev)sub+=' · '+ev.progress}
   rows.push('<div class="grow"><span class="gic" aria-hidden="true">'+o.icon+'</span><span class="gt"><b>'+o.name+'</b><span>'+sub+'</span></span><span class="gpill">Set '+set.stamps+'/5</span></div>');
  }
  if(mastRun){
   const set=masterySetState(mastRun.level);
   const pill=live?'<span class="gpill">Taps '+(mastRun.taps||0)+'/'+mastRun.par+'</span>':'<span class="gpill">Stars '+set.stars+'/5</span>';
   rows.push('<div class="grow"><span class="gic" aria-hidden="true">⭐</span><span class="gt"><b>Par '+mastRun.par+'</b><span>Star at '+mastRun.par+' taps or fewer</span></span>'+pill+'</div>');
  }
  if(reqRun){
   const st=reqRun.state;
   if(!reqRun.eligible){
    rows.push('<div class="grow"><span class="gic">'+charAvatarSvg(st.char)+'</span><span class="gt"><b>'+st.char.name+' · Part '+st.part+'</b><span>'+st.char.name+' waits at Level '+st.nextLevel+'</span></span><span class="gpill">'+st.progress+'/2</span></div>');
   }else{
    const t=reqRun.task;
    let sub=t.text.charAt(0).toUpperCase()+t.text.slice(1);
    if(live){const ev=requestEvaluate();if(ev)sub+=' · '+ev.progress}
    else sub+=' · '+st.stickerIcon+' '+st.stickerName+' · +'+st.reward.coins+' coins';
    rows.push('<div class="grow"><span class="gic">'+charAvatarSvg(st.char)+'</span><span class="gt"><b>'+st.char.name+' · Part '+st.part+'</b><span>'+sub+'</span></span><span class="gpill">'+st.progress+'/2</span></div>');
   }
  }
 }
 return rows.join('');
}
// "Show every level" (Dec 27): the goals splash is ON unless the player
// turns it off, in this splash or in Settings (same save.goalsSplash field,
// default ON like Music/Vibration: absent or not false means show it).
// OFF skips only this splash; Pause keeps the full goals either way.
function goalsSplashOn(){return save.goalsSplash!==false}
function goalSplashHtml(n){
 const p=previewFor(n);
 return '<div class="pmhead"><h2><span class="hi" aria-hidden="true">🎯</span>Goals</h2></div><p class="pmsub">Level '+n+' · '+p.district+'</p><div class="pmbody"><div class="goalrows">'+goalRowsHtml(false)+'</div><div class="gsetr">'+swRow('t:goals','🎯','Show every level','',goalsSplashOn(),'goals')+'</div></div><div class="pmfoot"><button class="bbprim" data-a="play">▶ Play</button></div>';
}
function maybeGoalSplash(n){
 if(END.on||state!=='play'||!lv||lv.n!==n)return false;
 if(!goalsSplashOn())return false;
 state='paused';
 const show=()=>modal(goalSplashHtml(n),a=>{
  if(a==='t:goals'){save.goalsSplash=save.goalsSplash===false;persist();show();return}
  closeModal();state='play'},'pmc');
 show();
 return true;
}
// Entry splash order on every level entry: a due new-mechanic splash
// first, then the one-time chip splash, then this level's goals.
function entrySplashes(n){
 if(maybeMechSplash(n,()=>maybeGoalSplash(n)))return true;
 if(maybeSysSplash(n,()=>maybeGoalSplash(n)))return true;
 return maybeGoalSplash(n);
}

function goHome(){const wasEnd=END.on;DROPS.length=0;END.on=false;END.over=false;END.rescueMode=false;END.pulse=null;{const pp=$('pips');if(pp)pp.style.display='none'}$('bar').style.display='';waveChipTxt=null;END.hudKey='';
 {const w=$('wave');w.style.background='';w.hidden=true;w.textContent='';const m=$('mast');m.hidden=true;m.textContent='';const h=$('hud');if(h&&h.classList)h.classList.remove('endless')}
 if(!wasEnd)persist(); // endless exit never writes campaign save (best saved at endOver)
 closeModal();started=false;state='title';
 $('title').hidden=false;refreshPlayLabel();
 updateHomeProgress();updateGift();try{checkUpdate('open')}catch(e){}setTimeout(()=>{try{if(!maybeBackupPrompt())maybeAskName()}catch(e){}},600)}
function howToMenu(back){
 modal('<div class="pmhead"><h2>How to Play</h2></div><p class="pmsub">Tap \u00b7 Park \u00b7 Clear</p><div class="pmbody"><div class="pmstack">'
  +'<div class="pmcard pmstep"><span class="pmic s1" aria-hidden="true">1</span><span class="pmgrow"><span class="pmt">Tap a vehicle</span><span class="pmd">It drives where its arrow points, if the road is clear.</span></span><span class="art" aria-hidden="true">\u{1F697}</span></div>'
  +'<div class="pmcard pmstep"><span class="pmic s2" aria-hidden="true">2</span><span class="pmgrow"><span class="pmt">It parks, they board</span><span class="pmd">Riders of its color hop off the circling crowd.</span></span><span class="art" aria-hidden="true">\u{1F9D1}\u200D\u{1F91D}\u200D\u{1F9D1}</span></div>'
  +'<div class="pmcard pmstep"><span class="pmic s3" aria-hidden="true">3</span><span class="pmgrow"><span class="pmt">Full? It drives away</span><span class="pmd">Board every rider before the spots run out.</span></span><span class="art" aria-hidden="true">\u{1F68C}</span></div></div>'
  +'<div class="pmsec">Boosters</div><div class="pmminis">'
  +'<div class="pmmini"><span class="pmic lift" aria-hidden="true">\u2191</span><span class="pmgrow"><span class="pmt">Lift</span><span class="pmd">To VIP spot</span></span></div>'
  +'<div class="pmmini"><span class="pmic spot" aria-hidden="true">P</span><span class="pmgrow"><span class="pmt">Spot</span><span class="pmd">+1 bay</span></span></div>'
  +'<div class="pmmini"><span class="pmic pull" aria-hidden="true">\u{1F9F2}</span><span class="pmgrow"><span class="pmt">Pull</span><span class="pmd">Tap a bay car</span></span></div>'
  +'<div class="pmmini"><span class="pmic mix" aria-hidden="true">\u21C4</span><span class="pmgrow"><span class="pmt">Mix</span><span class="pmd">Shuffle colors</span></span></div></div>'
  +'<details class="pmmore"><summary>More rules &amp; boosters \u203A</summary>'
  +'<div class="huddetail">'
  +'<div><b>\u{1F6A9} Goal 0/5</b> \u00b7 Optional stamp. In Menu.</div>'
  +'<div><b>\u{1F9D1} Task 0/2</b> \u00b7 Help a regular. In Menu. Never expires.</div>'
  +'<div><b>\u2B50 12/44</b> \u00b7 Taps/par. Few taps earns a star.</div>'
  +'<div><b>\u{1F5FA}\uFE0F Route 0/10</b> \u00b7 Landmark every 2 wins.</div>'
  +'<div><b>\u{1F68C} Momentum</b> \u00b7 Wins climb. Never resets.</div></div>'
  +'<div class="huddetail mechlist">'+MECH_INTRO.map(m=>'<div><b>'+m.icon+' '+m.name+'</b> \u00b7 '+m.line+'</div>').join('')+'</div></details>'
  +'</div>'+bbFoot(back==='pause'||back==='settings'?'hhome':'hback','\u2302 Home','hback','Got it'),
  a=>{if(a==='hhome'){goHome();return}
   if(back==='pause')pauseMenu();
   else if(back==='settings')settingsMenu();
   else goHome()},'pmc')}
function pauseMenu(){
 if(END.on){const best=endDisplayBest();
  modal(`<div class="pmhead"><h2>\u221E Endless</h2></div><p class="pmsub">\u2B50 ${END.score.toLocaleString()} \u00b7 \u{1F697} ${END.gone} \u00b7 Phase ${END.lv}${best.score?' \u00b7 Best \u2B50 '+best.score.toLocaleString():''}</p><div class="pmbody"><div class="pmsecond pause2"><button class="pmbtn ghost" data-a="restart">\u{1F501} Restart run</button><button class="pmbtn ghost" data-a="set">\u2699\uFE0F Settings${newsUnread()?' \u00b7 NEW':''}</button><button class="pmbtn ghost" data-a="leaders">\u{1F3C6} Ranks</button></div></div>${bbFoot('home','\u2302 Home','resume','\u25B6 Resume')}`,
  a=>{if(a==='set'){settingsMenu('pause');return}if(a==='leaders'){leaderMenu('pause');return}if(a==='home'){goHome();return}closeModal();if(a==='resume')state='play';else if(a==='restart')startEndless()},'pmc');return}
 const arcL=arcLabelFor(lv.n);
 modal(`<div class="pmhead"><h2>Paused \u00b7 Level ${lv.n}</h2></div><div class="pmbody"><div class="huddetail goalbox">${arcL?'<div class="garc">\u{1F5FA}\uFE0F '+arcL.focus+' \u00b7 Arc '+arcL.pos+'/5</div>':''}<div class="goalrows">${goalRowsHtml(true)}</div></div><div class="pmlist"><button class="pmrow" data-a="shop"><span class="pmic ana" style="width:44px;height:44px;border-radius:14px;font-size:22px" aria-hidden="true">\u{1F6CD}\uFE0F</span><span class="pmname">Shop</span><span class="pmpill">\u{1FA99} ${save.coins}</span><span class="pmchev" aria-hidden="true">\u203A</span></button></div></div><div class="pmsecond pause2"><button class="pmbtn ghost" data-a="restart">\u{1F501} Restart</button><button class="pmbtn ghost" data-a="set">\u2699\uFE0F Settings${newsUnread()?' \u00b7 NEW':''}</button><button class="pmbtn ghost" data-a="how">\u2753 How to Play</button></div>${bbFoot('home','\u2302 Home','resume','\u25B6 Resume')}`,
 a=>{if(a==='how'){howToMenu('pause');return}if(a==='set'){settingsMenu('pause');return}if(a==='shop'){openShop('pause');return}if(a==='home'){goHome();return}closeModal();if(a==='resume')state='play';else if(a==='restart'){coinShow=null;breakTrip();startLevel(lv.n)}},'pmc');
}
// ===== Level Browser: every level from home, grouped by district =====
// Menu detail only; gameplay HUD stays compact icons/numbers. Groups render
// as 100 collapsed district cards and only the open group renders its 10
// level rows, so browsing all 1,000 levels stays light on a phone.
const LEVEL_MAX=1000;
function levelCurrent(){return clamp(Math.floor((lv&&lv.n)||frontierLevel()),1,LEVEL_MAX)}
function levelStateFor(n){
 n=clamp(Math.floor(+n||1),1,LEVEL_MAX);
 const won=save.won||{},done=!!won[n],current=n===levelCurrent();
 const open=n===1||done||!!won[n-1]||n<=(save.max||1)||current;
 const p=previewFor(n);
 const obj=n>=41?OBJ_FAMILIES[objectiveChoiceFor(n)]:null;
 return{n,done,current,open,locked:!open,role:p.role,roleLabel:p.roleLabel,
  focus:p.focus,district:p.district,gate:!!p.gate,
  objective:obj?{name:obj.name,icon:obj.icon}:null,
  stamp:!!objInit().stamps[n],mastery:!!mastInit().star[n],
  best:masteryBest(n),scenic:!!relInit().scenic[n],relief:!!relInit().bay[n]};
}
function levelGroupFor(n){const start=1+Math.floor((clamp(n,1,LEVEL_MAX)-1)/10)*10;return{start,end:start+9}}
function levelGroupInfo(start){
 const a=previewFor(start),b=previewFor(start+5);
 const districts=[...new Set([a.district,b.district])];
 let done=0;for(let n=start;n<=start+9;n++)if((save.won||{})[n])done++;
 return{start,end:start+9,district:districts.join(' · '),done,
  current:levelCurrent()>=start&&levelCurrent()<=start+9};
}
function levelSearch(q){
 q=String(q||'').trim().toLowerCase();if(!q)return[];
 const exact=/^\d+$/.test(q)?clamp(+q,1,LEVEL_MAX):0,out=[];
 for(let n=1;n<=LEVEL_MAX&&out.length<30;n++){
  if(exact){if(n===exact)out.push(levelStateFor(n));continue}
  const p=previewFor(n),hay=(n+' '+p.district+' '+p.roleLabel+' '+p.focus).toLowerCase();
  if(hay.includes(q))out.push(levelStateFor(n));
 }
 return out;
}
let levelBack='title',levelOpenStart=null,levelFocus=null,levelQuery='',levelPreview=null,levelShowAll=false;
let lvBusy=0,lvPend=null;
// Picking a level that has never been generated used to freeze the game for the whole
// generation (measured ~0.4-0.5s on heavy levels): start it through the existing chunked
// generator behind the open browser instead, and enter the moment it is cached.
// Returns true when the level is already cached and the caller should start it now.
function lvStartWhenReady(n,go){
 if(LVCACHE.has(n))return true;
 pregen(n);
 if(lvPend)lvPend.dead=true;
 const tk={dead:false};lvPend=tk;lvBusy=n;let frames=0;
 const pump=()=>{if(tk.dead)return;
  pregenTick(14);frames++;
  if(LVCACHE.has(n)||!preGen||frames>480){if(lvPend===tk){lvPend=null;lvBusy=0}go();return}
  requestAnimationFrame(pump)};
 requestAnimationFrame(pump);
 return false}
function lvCancelPending(){if(lvPend)lvPend.dead=true;lvPend=null;lvBusy=0}
function levelRowHtml(s){
 const marks=[s.done?'✓':'',s.stamp?'🎯':'',s.mastery?'⭐':'',s.scenic?'🌅':s.relief?'🛟':''].filter(Boolean).join(' ');
 const detail=[s.focus,s.district,s.objective?s.objective.icon+' '+s.objective.name:'',
  s.best?'Best '+s.best.taps:''].filter(Boolean).join(' · ');
 const status=s.current?'Current':s.done?'Beaten':s.open?'Up next':'Locked';
 return `<button type="button" class="levelrow ${s.done?'done':''} ${s.current?'cur':''} ${s.locked?'lock':''} ${levelFocus===s.n?'focus':''} ${lvBusy===s.n?'busy':''}" data-a="lvpick:${s.n}" data-level="${s.n}" aria-label="Level ${s.n}, ${status}, ${detail}${s.stamp?', objective stamp earned':''}${s.mastery?', mastery star earned':''}${s.scenic?', scenic clear':''}">
  <span class="num">${s.done?'✓':s.n}</span>
  <span class="ltext"><b>Level ${s.n}</b><small>${detail}</small></span>
  ${marks?`<span class="marks" aria-hidden="true">${marks}</span>`:''}
  <span class="go">${s.locked?'🔒':s.done?'Replay':'Play'}</span></button>`;
}
function levelBrowserMenu(back,focus){
 if(back)levelBack=back;
 const cur=levelCurrent();
 if(focus)levelFocus=clamp(Math.floor(focus),1,LEVEL_MAX);
 if(!levelOpenStart)levelOpenStart=levelGroupFor(levelFocus||cur).start;
 const beat=Object.keys(save.won||{}).length;
 const results=levelQuery?levelSearch(levelQuery):null;
 const preview=levelPreview?levelStateFor(levelPreview):null;
 const previewHtml=preview?`<div class="levelpreview" role="status"><b>\u{1F512} Level ${preview.n}</b><span>${preview.focus} \u00b7 ${preview.district}${preview.objective?' \u00b7 '+preview.objective.icon+' '+preview.objective.name:''} \u00b7 Beat Level ${preview.n-1} first</span></div>`:'';
 const g=levelGroupInfo(levelOpenStart);
 const tiles=Array.from({length:10},(_,i)=>{const st=levelStateFor(levelOpenStart+i);
  return `<button type="button" class="pmtile ${st.current?'cur':st.locked?'lock':''}${lvBusy===st.n?' busy':''}" data-a="lvpick:${st.n}" data-level="${st.n}" aria-label="Level ${st.n}, ${st.current?'current':st.done?'beaten':st.locked?'locked':'open'}">${st.n}<small>${lvBusy===st.n?'\u2026':st.current?'\u25B6':st.done?'\u2713':st.locked?'\u{1F512}':'\u00b7'}</small></button>`}).join('');
 const curGroup=levelGroupFor(cur).start;
 const earlier=curGroup>1?`<button class="pmrow" data-a="lvearlier"><span class="pmic route" style="width:48px;height:48px;font-size:24px" aria-hidden="true">\u{1F3D8}\uFE0F</span><span class="pmgrow"><span class="pmt">Earlier districts</span><span class="pmd nowrap">Levels 1\u2013${curGroup-1}</span></span><span class="pmchev" aria-hidden="true">\u203A</span></button>`:'';
 const later=curGroup<LEVEL_MAX-9?`<button class="pmrow" data-a="lvlater"><span class="pmic spin" style="width:48px;height:48px;font-size:24px" aria-hidden="true">\u{1F306}</span><span class="pmgrow"><span class="pmt">Later districts</span><span class="pmd nowrap">Levels ${curGroup+10}\u2013${LEVEL_MAX}</span></span><span class="pmchev" aria-hidden="true">\u203A</span></button>`:'';
 let body='';
 if(results){
  body=results.length?`<div class="levellist" style="padding:0">${results.map(levelRowHtml).join('')}</div>`
   :'<div class="levelempty">No levels found</div>';
 }else{
  const groups=[];
  for(let start=1;start<=LEVEL_MAX;start+=10){
   const gg=levelGroupInfo(start),open=start===levelOpenStart;
   groups.push(`<section class="levelgroup ${open?'open':''}">
    <button type="button" data-a="lvgroup:${start}" aria-expanded="${open}">
     <span class="gnum">${gg.start}-${gg.end}</span>
     <span class="gtext"><b>${gg.district}</b><small>${gg.done}/10 beaten${gg.current?' \u00b7 Current district':''}</small></span>
     <span class="chev" aria-hidden="true">${open?'\u25BE':'\u203A'}</span></button>
    ${open?`<div class="levellist">${Array.from({length:10},(_,i)=>levelRowHtml(levelStateFor(start+i))).join('')}</div>`:''}
   </section>`);
  }
  body=groups.join('');
 }
 const jumps=[['Current',cur],['1',1],['41',41],['101',101],['501',501],['1000',1000]].filter(([label,n],i)=>i===0||n!==cur)
  .map(([label,n])=>`<button type="button" data-a="lvjump:${n}" class="${levelFocus===n?'on':''}">${label}</button>`).join('');
 const showAll=levelShowAll||!!results;
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">\u{1F4CD}</span>Levels</h2></div><p class="pmsub">${beat} beaten \u00b7 you are on ${cur}</p>
  <div class="pmbody"><div class="pmstack"><div class="pmcard flat"><div style="display:flex;align-items:center;gap:12px"><span class="pmt" style="flex:1;min-width:0">${g.district}</span><span class="pmpill" style="height:34px">${g.start}\u2013${g.end}</span></div><div class="pmbar"><i style="width:${g.done*10}%"></i></div><p class="pmd" style="margin-top:8px">${g.done} of 10 beaten${g.start>=41?' \u00b7 gate at '+g.end:''}</p></div></div>
  <div class="pmtiles">${tiles}</div>
  ${previewHtml}
  <div class="pmlist" style="margin-top:14px"><button class="pmrow" data-a="lvfind" aria-expanded="${showAll}"><span style="font-size:24px;width:48px;text-align:center" aria-hidden="true">\u{1F50E}</span><span class="pmname" style="color:#68798f;font-size:17px">Find a level or district</span><span class="pmchev" aria-hidden="true">${showAll?'\u25BE':'\u203A'}</span></button>${earlier}${later}</div>
  ${showAll?`<div class="leveltools" style="margin-top:14px">
   <form class="levelsearch" id="levelSearchForm">
    <input id="levelSearch" type="search" inputmode="search" autocomplete="off" placeholder="Level, district or focus" value="${levelQuery.replace(/"/g,'&quot;')}" aria-label="Search levels">
    <button type="submit">Go</button>
   </form>
   <div class="leveljumps">${jumps}${levelQuery?'<button type="button" data-a="lvclear">Clear</button>':''}</div>
  </div>
  <div class="levelscroll" id="levelScroll">${body}</div>`:''}</div>
  ${bbFoot('lvback','\u2039 Back',levelBack==='pause'?'lvresume':'lvplay',levelBack==='pause'?'\u25B6 Resume':'\u25B6 Play level '+frontierLevel())}`,
 a=>{
  if(lvBusy&&a!=='lvpick:'+lvBusy)lvCancelPending(); // any other tap abandons a pending chunked start
  if(a==='lvfind'){levelShowAll=!levelShowAll;levelBrowserMenu(levelBack);return}
  if(a==='lvearlier'){levelShowAll=true;levelOpenStart=Math.max(1,curGroup-10);levelBrowserMenu(levelBack);return}
  if(a==='lvlater'){levelShowAll=true;levelOpenStart=Math.min(LEVEL_MAX-9,curGroup+10);levelBrowserMenu(levelBack);return}
  if(a==='lvplay'){closeModal();$('title').hidden=true;started=true;breakTrip();startLevel(frontierLevel());try{ensureAudio();sfx('ui')}catch(e){}return}
  if(a==='lvresume'){closeModal();state='play';return}
  if(a.startsWith('lvgroup:')){const start=+a.slice(8);
   levelOpenStart=levelOpenStart===start?0:start;levelPreview=null;levelBrowserMenu(levelBack);return}
  if(a.startsWith('lvjump:')){const n=+a.slice(7);levelQuery='';levelPreview=null;
   levelOpenStart=levelGroupFor(n).start;levelBrowserMenu(levelBack,n);return}
  if(a==='lvclear'){levelQuery='';levelPreview=null;levelBrowserMenu(levelBack,cur);return}
  if(a.startsWith('lvpick:')){
   const n=+a.slice(7),st=levelStateFor(n);
   if(st.locked){levelPreview=n;levelFocus=n;levelBrowserMenu(levelBack,n);return}
   levelPreview=null;
   const go=()=>{closeModal();$('title').hidden=true;started=true;breakTrip();startLevel(n);try{ensureAudio();sfx('ui')}catch(e){}};
   if(lvStartWhenReady(n,go))go();else levelBrowserMenu(levelBack,n); // uncached: generate in slices behind the browser, tile shows busy
   return}
  closeModal();
  if(levelBack==='pause')pauseMenu();
  else{$('title').hidden=false;updateHomeProgress()}
 },'pmc');
 const form=$('levelSearchForm'),input=$('levelSearch');
 if(form&&form.addEventListener)form.addEventListener('submit',e=>{
  e.preventDefault();if(lvBusy)lvCancelPending();const q=input?input.value.trim():'';
  if(/^\d+$/.test(q)){const n=clamp(+q,1,LEVEL_MAX);levelQuery='';
   levelOpenStart=levelGroupFor(n).start;levelPreview=levelStateFor(n).locked?n:null;
   levelBrowserMenu(levelBack,n);return}
  levelQuery=q;levelPreview=null;levelBrowserMenu(levelBack);
 });
 const scroll=$('levelScroll');
 if(scroll&&scroll.querySelector){
  const target=scroll.querySelector('.levelrow.focus')||scroll.querySelector('.levelrow.cur');
  if(target&&target.offsetTop!==undefined)
   scroll.scrollTop=Math.max(0,target.offsetTop-scroll.offsetTop-70);
 }
}
const SUP_MS=6*3600*1000,unlockedBoosts=()=>BOOST.filter(b=>save.max>=b.lv).map(b=>b.k);
const dayKey=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const supReady=()=>Date.now()-(save.sup||0)>=SUP_MS,spinReady=()=>save.spin!==dayKey();
const giftReady=()=>supReady()||spinReady(); // Rewards is open from level 1 everywhere (v5.51)
function updateGift(){const r=giftReady(),d=$('btnPause').querySelector('.dot');if(d)d.hidden=!r;const g=$('giftReadyDot');if(g)g.hidden=!r;const b=$('btnGift');if(b)b.setAttribute('aria-label',r?'Rewards, ready':'Rewards')}
let started=false;function begin(){if(started&&!END.on)return;DROPS.length=0;END.on=false;END.over=false;$('bar').style.display='';waveChipTxt=null;END.hudKey='';
 {const w=$('wave');w.style.background='';w.hidden=true;w.textContent='';const m=$('mast');m.hidden=true;m.textContent='';const h=$('hud');if(h&&h.classList)h.classList.remove('endless')}started=false;
 try{if(freshAsk(()=>{$('title').hidden=false;begin()}))return}catch(e){}
 const pending=forkInit().pending;
 if(pending&&frontierLevel()===pending.after+1){$('title').hidden=true;forkMenu('title',()=>{started=true;startLevel(frontierLevel());try{ensureAudio();sfx('ui')}catch(e){}});return}
 started=true;$('title').hidden=true;closeModal();startLevel(frontierLevel());try{ensureAudio();sfx('ui')}catch(e){}}
// Animated home backdrop: pause whenever the title is hidden or the tab is away.
(function(){const v=$('titleLoop');if(!v||!v.play||!v.pause)return;const sync=()=>{const show=!$('title').hidden&&!document.hidden&&!reduced;if(show){const p=v.play();if(p&&p.catch)p.catch(()=>{})}else v.pause()};if(reduced){v.removeAttribute('autoplay');v.pause()}if(typeof MutationObserver!=='undefined')new MutationObserver(sync).observe($('title'),{attributes:true,attributeFilter:['hidden']});if(document.addEventListener)document.addEventListener('visibilitychange',sync);sync()})();
$('btnPlay').onclick=begin;$('btnEndless').addEventListener('click',e=>{e.stopPropagation();if($('btnEndless').disabled)return;startEndless()}); // hot fix Dec 24: Endless down, button disabled = Coming Soon$('title').addEventListener('pointerup',e=>{if(e.target.closest&&e.target.closest('#btnLead,#btnSet2,#btnShop2,#btnRoute,#btnLevels,#btnGift,#btnEndless,.dock,.tbtns'))return;begin()});
$('btnLevels').addEventListener('click',e=>{e.stopPropagation();ensureAudio();sfx('ui');$('title').hidden=true;levelQuery='';levelPreview=null;levelOpenStart=null;levelShowAll=false;levelBrowserMenu('title',levelCurrent())});
$('btnGift').addEventListener('click',e=>{e.stopPropagation();ensureAudio();sfx('ui');$('title').hidden=true;rewardsMenu('title')});
$('btnRoute').addEventListener('click',e=>{e.stopPropagation();ensureAudio();sfx('ui');$('title').hidden=true;if(forkInit().pending)forkMenu('title');else routeMenu('title')});
$('btnShop2').addEventListener('click',e=>{e.stopPropagation();ensureAudio();sfx('ui');$('title').hidden=true;openShop('title')});
$('btnSet2').addEventListener('click',e=>{e.stopPropagation();ensureAudio();sfx('ui');$('title').hidden=true;settingsMenu('title')});
$('btnLead').addEventListener('click',e=>{e.stopPropagation();ensureAudio();sfx('ui');$('title').hidden=true;leaderMenu('title')});
refreshPlayLabel();decorateButtons(document);updateHomeProgress();updateGift();bootSet(82,'Loading town…');
setTimeout(()=>{try{if(!maybeBackupPrompt())maybeAskName()}catch(e){}},2000);
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('modal').hidden&&state==='paused'){closeModal();state='play'}else if(state==='play'){state='paused';pauseMenu()}}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play'){state='paused';pauseMenu()}});
// Mood face removed (v5.38 Midnight Confetti): no face in the gameplay HUD.

// ===== rewards: free coins every 6 hours, a daily spin, District Route, and Momentum =====
function fmtLeft(ms){const h=Math.floor(ms/3600000),m=Math.ceil(ms%3600000/60000);return h?`${h}h ${m}m`:`${m}m`}
function spinNextText(){const now=new Date(),mid=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);return 'Next spin at midnight, in '+fmtLeft(mid-now)}
let rwBack='';function rewardsMenu(back){if(back!==undefined)rwBack=back;const sr=supReady(),pr=spinReady(),M=momInit(),next=momNext(M.count),rs=routeSummaryText();
 const routeSub=(save.max||1)<41?'Opens at Level 41':rs.chip+' \u00b7 '+rs.count+(rs.claim?' \u00b7 reward ready':'');
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">\u{1F381}</span>Rewards</h2></div><p class="pmsub">Free stuff, every day \u00b7 \u{1FA99} ${save.coins}</p><div class="pmbody"><div class="pmstack">
 <div class="pmcard${sr?' ring':''}"><span class="pmic coin" aria-hidden="true">\u{1FA99}</span><span class="pmgrow"><span class="pmt">15 free coins</span><span class="pmd nowrap">${sr?'Ready now \u00b7 6h':'Again in '+fmtLeft(SUP_MS-(Date.now()-(save.sup||0)))}</span></span></div>
 <div class="pmcard${pr?' ring':''}"><span class="pmic spin" aria-hidden="true">\u{1F3A1}</span><span class="pmgrow"><span class="pmt">Daily spin</span><span class="pmd nowrap">${pr?'Free today':spinNextText()}</span></span><button class="pmbtn sm gold" data-a="spin" ${pr?'':'disabled'}>Spin</button></div>
 <div class="pmcard flat"><div style="display:flex;align-items:center;gap:12px"><span class="pmic mom" aria-hidden="true">\u{1F68C}</span><span class="pmgrow"><span class="pmt">Momentum ${M.count}${M.paused?' \u00b7 Paused':''}</span><span class="pmd">${M.paused?'Win a new level to resume. It never resets.':'Win to climb \u00b7 next '+next.label} \u00b7 Failing pauses it, never resets.</span></span></div>${momLadderHtml()}</div>
 <button class="pmcard" data-a="route"><span class="pmic route" aria-hidden="true">\u{1F5FA}\uFE0F</span><span class="pmgrow"><span class="pmt">District Route</span><span class="pmd nowrap">${routeSub}</span></span><span class="pmchev" aria-hidden="true">\u203A</span></button>
 </div></div>${bbFoot('close','\u2039 Back','sup','Collect 15 \u2605','gold',!sr)}`,
 a=>{if(a==='sup'){collectSup();return}if(a==='spin'){spinMenu();return}if(a==='route'){routeMenu(rwBack==='title'?'rewards-title':'menu');return}closeModal();updateGift();if(rwBack==='menu')pauseMenu();else if(rwBack==='title'){$('title').hidden=false;updateHomeProgress()}else state=lv?'play':state},'pmc')}
function boostName(k){return BOOST.find(b=>b.k===k).name}
function collectSup(){if(!supReady())return;
 save.sup=Date.now();save.coins+=15;persist();sfx('coin');barKey='';updateBar();toast('+15 coins',2200);rewardsMenu()}
const PRIZES=[{t:'100',c:100},{t:'2',c:2},{t:'10',c:10},{t:'4',c:4},{t:'10',c:10},{t:'2',c:2},{t:'20',c:20},{t:'4',c:4},{t:'10',c:10},{t:'2',c:2},{t:'10',c:10},{t:'2',c:2}];
const PCOL=['#ff3b4f','#2aa6ff','#ffb321','#3fd94b','#9d52ff','#16bfae','#ff8a3d','#ff47b6','#ff6f4f','#00b8d9','#a06bff','#8bd450'];
// ===== Daily spin feel: J's tuning knobs — change these, nothing else =====
// Press and HOLD the gold button: the wheel turns and the charge fill climbs.
// RELEASE to throw: the wheel flies at the charged power and coasts to a stop;
// the segment under the pointer at rest is the prize (nothing is pre-picked).
const SPIN_TUNE={
 chargeMs:900,    // hold time to reach 100% charge
 minPower:0.18,   // throw power of a quick tap (fraction of max) — a tap still spins, never a dead button
 maxVel:1900,     // throw speed at 100% power, degrees/sec
 holdVel:380,     // wheel speed while holding at full charge, degrees/sec
 decel:640,       // coast slowdown, degrees/sec^2 — higher stops sooner
 decelVar:0.3     // each spin's decel is randomized by up to ±30%, so no memorized hold time can guarantee a segment
};
function spinMenu(){if(!spinReady())return;const n=PRIZES.length,seg=360/n;
 const grad=PRIZES.map((_,i)=>`${PCOL[i]} ${i*seg}deg ${(i+1)*seg-1.6}deg,#fff ${(i+1)*seg-1.6}deg ${(i+1)*seg}deg`).join(',');
 const labels=PRIZES.map((p,i)=>`<span class="wlab${p.c===100?' jlab':''}" style="--a:${i*seg+seg/2}deg"><span class="coin"></span>${p.t}${p.c===100?'<span class="jstar">★</span>':''}</span>`).join('');
 const pegs=PRIZES.map((_,i)=>`<span class="peg" style="--a:${i*seg}deg"></span>`).join('');
 const bulbs=Array.from({length:16},(_,i)=>`<span class="bulb" style="--a:${i*22.5}deg;--i:${i}"></span>`).join('');
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">🎡</span>Daily spin</h2></div><p class="pmsub" id="spinsub">One free spin</p><div class="pmbody"><div class="wheel${n>8?' dense':''}" id="wheel"><div class="stand"></div><div class="rim"></div>${bulbs}<div class="disc" id="disc" style="background:conic-gradient(${grad})">${labels}${pegs}</div><div class="hub">★</div><div class="ptr" id="sptr"></div></div></div>${bbFoot('back','‹ Back','go','Hold to spin!','gold spinbtn')}`,
 (a,btn)=>{if(a==='back'){cancelAnimationFrame(raf);rewardsMenu();return}
  if(a!=='go')return;
  if(phase!=='idle'||performance.now()-threwAt<700)return; // the click trailing a hold-release, or a spin already running
  startHold();releaseHold(0.55)},'pmc'); // plain click (keyboard/assistive): a fixed mid-power throw
 const btn=$('mcard').querySelector('button[data-a="go"]'),d=$('disc'),w=$('wheel'),ptr=$('sptr'),sub=$('spinsub');
 let phase='idle',charge=0,ang=0,vel=0,raf=0,lastT=0,holdStart=0,threwAt=0,dec=SPIN_TUNE.decel;
 const draw=()=>{if(d&&d.isConnected)d.style.transform=`rotate(${ang}deg)`;
  if(ptr&&ptr.isConnected&&!reduced){const s=Math.min(1,Math.abs(vel)/900);ptr.style.transform=`rotate(${Math.sin(ang*Math.PI/(seg/2))*10*s}deg)`}};
 const finish=()=>{phase='done';const pa=(((-ang)%360)+360)%360,p=PRIZES[Math.floor(pa/seg)%n];
  save.spin=dayKey();
  save.coins+=p.c;persist();
  if(w)w.classList.remove('spinning');if(ptr&&!reduced){ptr.style.transform='';ptr.classList.add('settle')}
  sfx('coin');try{buzz(p.c===100?'win':35)}catch(e){}barKey='';updateBar();toast(`You won ${p.c} coins!`,2200);
  if(sub)sub.textContent='One free spin';
  if(btn){btn.innerHTML=`<span class="coin"></span>+${p.c} Nice!`;btn.disabled=false;btn.dataset.a='back'}
  if(w&&!reduced){if(p.c===100){const j=document.createElement('div');j.className='jack';j.textContent='JACKPOT!';w.appendChild(j)}
   for(let k=0;k<70;k++){const c=document.createElement('span');c.className='sconf';c.style.left=(4+Math.random()*92)+'%';c.style.background=PCOL[k%PCOL.length];c.style.animationDuration=(1.1+Math.random()*.9)+'s';c.style.animationDelay=(Math.random()*.25)+'s';w.appendChild(c);setTimeout(()=>c.remove(),2400)}
   for(let k=0;k<10;k++){const c=document.createElement('span');c.className='coin scoin';const a2=k/10*Math.PI*2;c.style.setProperty('--dx',Math.cos(a2)*120+'px');c.style.setProperty('--dy',(Math.sin(a2)*120-30)+'px');w.appendChild(c);setTimeout(()=>c.remove(),1100)}}};
 const step=t=>{const dt=Math.min(.05,Math.max(0,(t-lastT)/1000));lastT=t;
  if(phase==='hold'){charge=Math.min(1,(t-holdStart)/SPIN_TUNE.chargeMs);vel=SPIN_TUNE.holdVel*(0.25+0.75*charge);ang+=vel*dt;draw();
   const f=btn&&btn.querySelector('.hfill');if(f)f.style.width=(charge*100)+'%';
   if(sub)sub.textContent='⚡ '+Math.round(charge*100)+'%';
   raf=requestAnimationFrame(step)}
  else if(phase==='coast'){vel-=dec*dt;ang+=vel*dt;draw();
   if(vel<=0){vel=0;finish();return}
   raf=requestAnimationFrame(step)}};
 function startHold(){if(phase!=='idle'||!spinReady()||!btn||btn.disabled)return;phase='hold';charge=0;vel=0;holdStart=performance.now();lastT=holdStart;
  btn.innerHTML='<span class="hfill"></span><span class="hlabel">Release!</span>';
  if(w)w.classList.add('spinning');sfx('lift');raf=requestAnimationFrame(step)}
 function releaseHold(forced){if(phase!=='hold')return;const power=forced!==undefined?forced:SPIN_TUNE.minPower+(1-SPIN_TUNE.minPower)*charge;
  phase='coast';threwAt=performance.now();dec=SPIN_TUNE.decel*(1+(Math.random()*2-1)*SPIN_TUNE.decelVar);
  vel=SPIN_TUNE.maxVel*power;if(btn)btn.disabled=true;
  if(reduced){const dt=1/60;let g=0;while(vel>0&&g++<60*20){vel-=dec*dt;ang+=vel*dt}vel=0;draw();finish();return}
  lastT=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(step)}
 if(btn){btn.addEventListener('pointerdown',e=>{e.preventDefault();try{btn.setPointerCapture(e.pointerId)}catch(err){}startHold()});
  btn.addEventListener('pointerup',()=>releaseHold());
  btn.addEventListener('pointercancel',()=>releaseHold());
  btn.addEventListener('lostpointercapture',()=>releaseHold());
  btn.addEventListener('contextmenu',e=>e.preventDefault())}}

/*@SHOP@*/
/*@MECH@*/
