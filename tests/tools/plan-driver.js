// Re-planning live driver for Parkle 2 (test harness only, not shipped).
// usage: W=412 H=760 node tests/tools/plan-driver.js <level> <default|market|signal|ferry|terminus> [game.js]
// Each time a tap is possible it rebuilds the puzzle from the LIVE board (lot via the drain model
// replayed over the real tap history, riders from the live loop/lines/drops/pending waves in their
// live order, bays from the live parked cars) and searches for a winning continuation; it taps the
// first live-tappable move of that plan. Stall metric (the bar): riders waiting, no tappable car that
// serves a waiting colour, and no parked car that can take a waiting rider.
const n=+process.argv[2],fk=process.argv[3]||'default',gp=process.argv[4]||require('path').join(__dirname,'..','game.js');
const W=+(process.env.W||412),H=+(process.env.H||760),V=+process.env.VERBOSE||0,TMAX=+(process.env.TMAX||600),LIM=+(process.env.LIM||25000);
const {G,step}=require(require('path').join(__dirname,'harness.js'))(gp,W,H);
const blockStart=n<11?1:11+Math.floor((n-11)/10)*10;
const FK={default:null,market:'harbor-market-dawn',signal:'signal-yards-dawn',ferry:'ferry-pier-dawn',terminus:'old-town-dawn'};
const fid=FK[fk]!==undefined?FK[fk]:fk;
G.save.fork.choices=G.save.fork.choices||{};
if(fid)G.save.fork.choices[blockStart]=fid;else delete G.save.fork.choices[blockStart];
G.save.max=Math.max(G.save.max||1,n);
for(const k of [1,2,3,4,5])G.genLevel(k);
G.startLevel(n);
const lv=G.lv,P=G.params(n),bs=G.buses,NB=bs.length,K=G.openSpots(lv);
const d=G.destinationForLevel(n);
const out={n,fork:fk,dest:d?d.id:null,W,H,buses:NB,waves:bs.filter(b=>b.st==='wave').length,riders:G.crowd,spots:K};
const hist=[];const LANES=process.env.NOLANES?0:1;const wB=b=>b.heavy?2:1;
function waiting(){const m={};for(const q of G.ring)if(q)m[q.c]=(m[q.c]||0)+1;for(const F of G.feeders)for(const q of F.q)m[q.c]=(m[q.c]||0)+1;for(const dd of G.DROPS)for(const q of dd.riders||[])m[q.c]=(m[q.c]||0)+1;return m}
function tappable(b){if(b.st!=='lot'&&b.st!=='belt')return false;if(b.bump||b.drv>0||b.drvT>0||b.dropWait)return false;
 if(b.lock>G.dep)return false;if(G.lv.split&&!G.partOpen&&b.part===2)return false;
 if(b.tan!==undefined&&G.buses[b.tan]&&G.buses[b.tan].st==='lot'){const r=G.tandemGo(b);return !!(r&&r.a)}
 return G.canTap(b)&&G.bayFree(b)}
const serves=(b,w)=>(w[b.color]||0)>0||(b.sc!==undefined&&(w[b.sc]||0)>0);
function parkedWants(w){for(const sl of G.slots){if(sl.bus<0)continue;const b=G.buses[sl.bus];if((b.st==='park'||b.st==='drive')&&G.wantsMore(b)&&serves(b,w))return true}return false}
// ---- model state from the live board ----
function liveModel(){
 const Q=[],LG=[],GP=[],WV=[],bd=[],LN=[];const NL=G.NLR||1;
 const push=(q,s,wv,ln)=>{LN.push(LANES?((ln??q.lane??0)%NL+NL)%NL:0);Q.push(q.c);LG.push(q.lug?1:0);GP.push(q.g!==undefined?q.g+1:0);WV.push(wv);bd.push(s)};
 const ringQ=G.ring.map((q,i)=>q&&{q,i}).filter(Boolean).sort((a,b)=>(a.q.seq||0)-(b.q.seq||0));ringQ.forEach(o=>push(o.q,2,-1,o.i%NL));
 const fq=[];G.feeders.forEach((F,fi)=>F.q.forEach((q,k)=>fq.push({q,fi,k})));
 fq.sort((a,b)=>(a.q.seq||0)-(b.q.seq||0)||a.fi-b.fi||a.k-b.k);fq.forEach(o=>push(o.q,0,-1));
 for(const dd of G.DROPS)for(const q of dd.riders||[])push(q,0,-1);
 for(const b of bs)if(b.st==='wave')for(let k=0;k<b.cap;k++)push({c:b.color},0,b.id,k);
 const bays=[];
 for(const b of bs){if(b.st!=='park'&&b.st!=='drive')continue;if(b.slot===undefined||b.slot<0)continue;
  const A=b.sc!==undefined?b.cap/2-((b.res||0)-(b.res2||0)):b.cap-(b.res||0),B2=b.sc!==undefined?b.cap/2-(b.res2||0):0;
  if(A>0||B2>0)bays.push({c:b.color,sc:b.sc,left:Math.max(0,A),left2:Math.max(0,B2),w:wB(b),id:b.id})}
 const fulls=bs.filter(b=>b.st==='leave'||b.st==='gone').length;
 return{Q,LG,GP,WV,LN,NL:LANES?NL:1,bd:Uint8Array.from(bd),bays,fulls,C:G.ring.length}}
function plan(lim){
 const M=liveModel(),{Q,LG,GP,WV,C,LN,NL}=M;const CL=Math.floor(C/NL);const gsz={};GP.forEach(g=>{if(g)gsz[g]=(gsz[g]||0)+1});
 const HASW=WV.some(x=>x>=0);
 const mk=seq=>{const D=G.drain(P,bs,lv.gars,lv.bars,lv.split,false);for(const id of seq)D.go(bs[id]);return D};
 const wIn=st=>{if(!HASW)return null;const D=mk(st.seq);return new Set([...D.on,...st.seq])};
 const bayOf=b=>({c:b.color,sc:b.sc,left:b.sc!==undefined?b.cap/2:b.cap,left2:b.sc!==undefined?b.cap/2:0,w:wB(b)});
 const roomOf=(x,c)=>x.c===c?x.left:x.sc!==undefined&&x.sc===c?x.left2:0;
 const takeOf=(x,c,k)=>{if(x.c===c)x.left-=k;else x.left2-=k};
 function absorb(st){const E=wIn(st);let prog=true;while(prog){prog=false;
   const rc=new Array(NL).fill(0);for(let i=st.qp;i<Q.length;i++)if(st.bd[i]===2)rc[LN[i]]++;const blk=new Array(NL).fill(0);
   for(let i=st.qp;i<Q.length;i++){const l=LN[i];if(st.bd[i]||blk[l])continue;if(rc[l]>=CL){blk[l]=1;if(blk.every(Boolean))break;continue}if(E&&WV[i]>=0&&!E.has(WV[i]))continue;st.bd[i]=2;rc[l]++}
   for(let i=st.qp;i<Q.length;i++){if(st.bd[i]!==2)continue;const c=Q[i];
    if(LG[i]&&!st.fulls)continue;
    if(GP[i]){const g=GP[i],idx=[];for(let j=st.qp;j<Q.length;j++)if(st.bd[j]===2&&GP[j]===g)idx.push(j);
     if(idx.length<gsz[g])continue;const b=st.bays.find(x=>roomOf(x,c)>=idx.length)||st.bays.find(x=>roomOf(x,c)>0);if(!b)continue;const k=Math.min(idx.length,roomOf(b,c));takeOf(b,c,k);idx.slice(0,k).forEach(j=>st.bd[j]=1);prog=true;continue}
    const b=st.bays.find(x=>roomOf(x,c)>0);if(b){takeOf(b,c,1);st.bd[i]=1;prog=true}}
   while(st.qp<Q.length&&st.bd[st.qp]===1)st.qp++;
   const before=st.bays.length;st.bays=st.bays.filter(x=>x.left>0||x.left2>0);st.fulls+=before-st.bays.length}}
 const seen=new Set();let nodes=0;const left=new Set(bs.filter(b=>b.st==='lot'||b.st==='belt'||b.st==='wave').map(b=>b.id));
 function done(st){return st.qp>=Q.length&&!st.bays.length&&[...left].every(id=>st.seq.includes(id))}
 function dfs(st,first){if(++nodes>lim)return null;
  absorb(st);
  if(done(st))return st.seq;
  const used=st.bays.reduce((a,b)=>a+b.w,0);if(used>=K)return false;
  const key=st.seq.slice().sort((a,b)=>a-b).join(',')+'|'+st.qp+'|'+Array.from(st.bd.slice(st.qp,st.qp+C+8)).join('')+'|'+st.bays.map(b=>b.c+':'+b.left+':'+(b.left2||0)).sort().join(',')+'|'+(st.fulls?1:0);
  if(seen.has(key))return false;seen.add(key);
  const D=mk(st.seq);
  const win={};for(let i=st.qp;i<Q.length;i++){if(st.bd[i]!==2)continue;win[Q[i]]=(win[Q[i]]||0)+1}
  for(const b of st.bays){win[b.c]=(win[b.c]||0)-b.left;if(b.sc!==undefined)win[b.sc]=(win[b.sc]||0)-b.left2}
  const can=(b,o)=>!D.locked(b)&&G.canGo(D.eff(b),o||D.o,P.cols,P.rows)>=0;
  const opts=[];for(const id of D.on){if(st.seq.includes(id))continue;const b=bs[id];if(!can(b))continue;
   if(b.tan!==undefined){const p=bs[b.tan];if(!D.on.has(p.id)||D.locked(p))continue;const o2=D.o.slice();G.cellsOf(b).forEach(([x,y])=>o2[y*P.cols+x]=-1);if(G.canGo(D.eff(p),o2,P.cols,P.rows)<0)continue;if(used+2>K)continue;opts.push([id,p.id]);continue}
   if(used+wB(b)>K)continue;opts.push([id])}
  if(first&&opts.some(o=>first.has(o[0]))){const keep=opts.filter(o=>first.has(o[0]));opts.length=0;opts.push(...keep)} // root: only cars the player can tap now
  const sc=o=>(win[bs[o[0]].color]||0)+(bs[o[0]].sc!==undefined?(win[bs[o[0]].sc]||0):0);
  if(first){const f=opts.filter(o=>first.has(o[0])),r=opts.filter(o=>!first.has(o[0]));f.sort((a,b)=>sc(b)-sc(a));r.sort((a,b)=>sc(b)-sc(a));opts.length=0;opts.push(...f,...r)}else opts.sort((a,b)=>sc(b)-sc(a));
  for(const o of opts){const s2={seq:[...st.seq,...o],bays:st.bays.map(x=>({...x})).concat(o.map(id=>bayOf(bs[id]))),bd:st.bd.slice(),qp:st.qp,fulls:st.fulls};
   const r=dfs(s2);if(r)return r;if(r===null)return null}
  return false}
 // live-tappable cars first at the root so the plan starts with something the player can tap now
 const liveT=new Set(bs.filter(tappable).map(b=>b.id));
 const r=dfs({seq:hist.slice(),bays:M.bays.map(x=>({...x})),bd:M.bd,qp:0,fulls:M.fulls},liveT);
 if(process.env.EXPLAIN&&r&&Math.abs(t-+process.env.EXPLAIN)<0.2){let st={seq:hist.slice(),bays:M.bays.map(x=>({...x})),bd:M.bd.slice(),qp:0,fulls:M.fulls};
  const show=lab=>{const rc={};for(let i=st.qp;i<Q.length;i++)if(st.bd[i]===2)rc[Q[i]]=(rc[Q[i]]||0)+1;console.log('  EX',lab,'loop',JSON.stringify(rc),'bays',st.bays.map(b=>b.c+':'+b.left).join(' '),'qp',st.qp)};
  absorb(st);show('root');for(const id of r.slice(hist.length)){st.seq.push(id);st.bays.push(bayOf(bs[id]));absorb(st);show('after '+id+':'+bs[id].color+'/'+bs[id].cap)}}
 return{r:r?r.slice(hist.length):r,nodes}}
// ---- main loop ----
let litRun=0,litMax=0,litAt=-1,t=0,lastTap=-9,stallRun=0,stallMax=0,stallAt=-1,taps=0,result='timeout',firstStall=null,planWins=0,planFails=0,planUnk=0,greedyTaps=0,plans=0;
let cur=null,curSig='';
const decs=[];let forceWait=0,waitSince=-1;const FORCE={};(process.env.FORCE||'').split(',').filter(Boolean).forEach(x=>{const[k,v]=x.split(':');FORCE[+k]=+v});
const sig=()=>hist.length+'|'+G.slots.map(s=>s.bus).join(',')+'|'+bs.filter(b=>b.st==='wave').length;
function snap(){const w=waiting();const lot=bs.filter(b=>b.st==='lot'||b.st==='belt').map(b=>`${b.id}:${b.color}${b.dropWait?'(DW)':''}${tappable(b)?'*':G.pathCheck(b).ok?'p':'x'}`);
 const bays=G.slots.map(sl=>sl.bus<0?(sl.open?'_':'#'):(()=>{const b=bs[sl.bus];return `${b.color}${b.load}/${b.cap}${b.st[0]}`})());
 return `t=${t.toFixed(1)} st=${G.state} dep=${G.dep} crowd=${G.crowd} wait=${JSON.stringify(w)} bays=[${bays.join(' ')}] lot=[${lot.join(' ')}] wave=[${bs.filter(b=>b.st==='wave').map(b=>b.id+':'+b.color+'@'+b.wt).join(' ')}] held=${bs.filter(b=>b.dropWait).length}`}
let nextLog=0;
// hidden-car checks (Jan 1): ghostF = frames where a wave car holds lot cells while still invisible
// (held or its drop-off bus not yet handed it over); ghostBlock = frames where such a car is the only
// thing stopping a lot car from leaving; incIdle = longest time an inbound car waited with its way in clear;
// heldMax = longest time a wave car stayed unseen after its drop-off bus handed it over (its riders are out).
let ghostF=0,ghostBlock=0,incIdle=0,heldMax=0;const heldT={};const incSince={};const occOf=b=>G.cellsOf(b).some(([x,y])=>G.occ[y*G.lv.cols+x]===b.id);
function ghostTick(){const gh=bs.filter(b=>b.st==="lot"&&b.wt!==undefined&&b.wt&&occOf(b)&&(b.dropWait||G.DROPS.some(d=>d.b===b&&!d.carPark)));if(!gh.length)return;ghostF++;const o2=G.occ.slice();for(const g of gh)G.cellsOf(g).forEach(([x,y])=>{if(o2[y*G.lv.cols+x]===g.id)o2[y*G.lv.cols+x]=-1});for(const b of bs){if(b.st!=="lot"||gh.includes(b)||b.dropWait)continue;if(G.canGo(b,G.occ,G.lv.cols,G.lv.rows)<0&&G.canGo(b,o2,G.lv.cols,G.lv.rows)>=0){ghostBlock++;break}}}
function incTick(){for(const b of bs){const h=b.inc&&b.dropWait&&!G.DROPS.some(d=>d.b===b&&!d.carPark);if(h){heldT[b.id]=(heldT[b.id]||0)+0.096;heldMax=Math.max(heldMax,heldT[b.id])}else delete heldT[b.id]}for(const b of bs){if(!b.inc){delete incSince[b.id];continue}const clear=G.canGo(b,G.occ,G.lv.cols,G.lv.rows)>=0&&!G.DROPS.some(d=>d.b===b&&!d.carPark)&&!bs.some(o=>o.st==="drive");if(clear){incSince[b.id]=incSince[b.id]??t;incIdle=Math.max(incIdle,t-incSince[b.id])}else delete incSince[b.id]}}
while(t<TMAX){
 if(G.state!=='play'){result=G.state;break}
 const w=waiting(),cands=bs.filter(tappable),serving=cands.filter(b=>serves(b,w));
 const tot=Object.values(w).reduce((a,x)=>a+x,0);
 const stalled=tot>0&&!serving.length&&!parkedWants(w);
 if(tot>0&&!serving.length){litRun+=0.096;if(litRun>litMax){litMax=litRun;litAt=t}}else litRun=0;
 if(stalled){stallRun+=0.096;if(stallRun>stallMax){stallMax=stallRun;stallAt=t}if(stallRun>10&&!firstStall)firstStall=snap()}else stallRun=0;
 if(cands.length&&t-lastTap>=0.35){
  const s=sig();if(s!==curSig||!cur){const p=plan(LIM);plans++;if(process.env.TRACE){const rc={};for(const q of G.ring)if(q)rc[q.c]=(rc[q.c]||0)+1;const M=liveModel();console.log('PLAN t='+t.toFixed(1),'ring',JSON.stringify(rc),'bays',JSON.stringify(M.bays.map(b=>b.c+':'+b.left)),'next20',M.Q.slice(M.bd.filter(x=>x===2).length,M.bd.filter(x=>x===2).length+30).join(''),'plan',p.r&&p.r.map(id=>id+':'+bs[id].color+'/'+bs[id].cap).join(' '))}curSig=s;cur=p.r;if(p.r)planWins++;else if(p.r===null)planUnk++;else planFails++}
  let pick=null;
  if(cur&&cur.length){const nx=bs[cur[0]];if(cands.includes(nx)){pick=nx;waitSince=-1}else{if(waitSince<0)waitSince=t;if(t-waitSince>1.5){curSig='';waitSince=-1;cur=null}}}
  if(!pick&&!cur){ // no plan found: greedy fallback (serving colour with most riders in the loop)
   const rc={};for(const q of G.ring)if(q)rc[q.c]=(rc[q.c]||0)+1;
   const sv=serving.slice().sort((a,b)=>((rc[b.color]||0)*3+(w[b.color]||0))-((rc[a.color]||0)*3+(w[a.color]||0)));
   pick=sv[0]||(!parkedWants(w)?cands[0]:null);if(pick)greedyTaps++}
  const di=decs.length;if(FORCE[di]!==undefined){const f=bs[FORCE[di]];if(cands.includes(f))pick=f;else if(t-forceWait<4){pick=null}else pick=pick}
  if(pick){decs.push([+t.toFixed(1),pick.id,cands.map(b=>b.id)]);forceWait=t;}
  if(pick){const before=G.dep;G.busTap(pick.id);if(G.dep>before||pick.st!=='lot'){hist.push(pick.id);if(pick.tan!==undefined&&bs[pick.tan]&&bs[pick.tan].st!=='lot'&&!hist.includes(pick.tan))hist.push(pick.tan);taps++;lastTap=t;cur=cur&&cur[0]===pick.id?cur.slice(pick.tan!==undefined?2:1):null;curSig=sig()}}}
 if(V&&t>=nextLog){console.log(snap());nextLog+=V}
 ghostTick();incTick();step(96);t+=0.096;
}
Object.assign(out,{heldMax:+heldMax.toFixed(1),ghostF,ghostBlock,incIdle:+incIdle.toFixed(2),incEnd:bs.filter(b=>b.inc).length,result,t:+t.toFixed(1),taps,stallMax:+stallMax.toFixed(1),stallAt:+stallAt.toFixed(1),litMax:+litMax.toFixed(1),litAt:+litAt.toFixed(1),left:G.crowd,wavesLeft:bs.filter(b=>b.st==='wave').length,held:bs.filter(b=>b.dropWait).length,plans,planWins,planFails,planUnk,greedyTaps,drop:G.DROP_STATS,decs:process.env.DECS?decs:undefined});
console.log(JSON.stringify(out));
if(firstStall)console.log('FIRST_STALL '+firstStall);
if(result!=='won')console.log('END '+snap());
if(process.env.DBG){const rc={};for(const q of G.ring)if(q)rc[q.c]=(rc[q.c]||0)+1;console.log('RING',G.ringN,'/',G.ring.length,JSON.stringify(rc));
 G.feeders.forEach((F,i)=>console.log('F'+i,F.q.slice(0,40).map(q=>q.c+(q.lug?'L':'')+(q.g!==undefined?'g':'')).join(' ')));
 console.log('hist',hist.join(','));}
