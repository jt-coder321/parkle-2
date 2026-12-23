// Beatability gate/search for levels 1-500 (Dec 22, 2026): every non-teaching level must be
// solver-winnable without boosters AND random tapping must win at least 5% (200 seeded games),
// so no level is practically unbeatable even though a winning line exists. Tier bands for random
// tapping: Easy 50-70%, Medium 30-50%, Hard 15-30%, Super 5-15% (reported; the hard gate is the
// 5% floor plus solver win, because band misses above the floor are tuning, not unbeatable).
// Usage: node tests/beatability.js                 gate, levels 11-500, TRIALS=200
//        ONLY=125,435 TRIALS=200 node tests/beatability.js
//        SEARCH=40 ONLY=125 TRIALS=40 node tests/beatability.js   try rider-plan salts 0..39, keep best
//        SEARCHL=20 ONLY=125 TRIALS=40 node tests/beatability.js  try layout salts 0..19, keep best
// Exits 1 if any checked level is not solver-winnable or random wins are under the floor.
const {fork}=require('child_process'),os=require('os');
if(process.env.CHECK_WORKER){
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
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
// ---- one worker: checks every level it is given, generating each level once and reusing it for every check ----
const C0=0;
function solve(n,limit0){let limit=limit0;
 const lv=G.genLevel(n),P=G.params(n),bs=lv.buses,N=bs.length;
 const LF=+(process.env.LOOPFR||0),RC0=REALC(n),RC=LF?0:RC0,FR=LF||+(process.env.FRAC||0),C=RC?RC:FR?Math.max(16,Math.round(lv.queue.length*FR)):(C0||(lv.beach?200:lv.nf>1?100:140));
 const Q=lv.queue.map(q=>q.c),LG=lv.queue.map(q=>q.lug?1:0),GP=lv.queue.map(q=>q.g||0);
 const gsz={};GP.forEach(g=>{if(g)gsz[g]=(gsz[g]||0)+1});
 // second-wave riders only join the queue once their car has driven into the lot
 const WV=lv.queue.map(q=>q.wv===undefined?-1:q.wv),HASW=WV.some(x=>x>=0),wcache=new Map();
 const wIn=st=>{if(!HASW)return null;const k=st.seq.join(',');let E=wcache.get(k);if(!E){const D=G.drain(P,bs,lv.gars,lv.bars,lv.split,false);for(const id of st.seq)D.go(bs[id]);E=new Set([...D.on,...st.seq]);if(wcache.size>20000)wcache.clear();wcache.set(k,E)}return E};
 const mk=seq=>{const D=G.drain(P,bs,lv.gars,lv.bars,lv.split,false);for(const id of seq)D.go(bs[id]);return D};
 const w=b=>b.heavy?2:1;
 // Split Car bay: left=A half, left2=B half (sc); frees only when both are 0
 const bayOf=b=>({c:b.color,sc:b.sc,left:b.sc!==undefined?b.cap/2:b.cap,left2:b.sc!==undefined?b.cap/2:0,w:w(b)});
 const roomOf=(x,c)=>x.c===c?x.left:x.sc!==undefined&&x.sc===c?x.left2:0;
 const takeOf=(x,c,n)=>{if(x.c===c)x.left-=n;else x.left2-=n};
 // riders: boarded flags; absorb within a window of the first C riders still waiting
 // a lost-luggage rider waits until one vehicle has filled; a tour group boards all together into one vehicle
 function absorb(st){const E=wIn(st);let prog=true;while(prog){prog=false;
   // the middle loop: riders join it in queue order while it has room (second-wave riders only once their car is in);
   // st.bd: 0 waiting outside, 2 in the loop, 1 boarded
   let rc=0;for(let i=st.qp;i<Q.length;i++)if(st.bd[i]===2)rc++;
   for(let i=st.qp;i<Q.length&&rc<C;i++){if(st.bd[i]||E&&WV[i]>=0&&!E.has(WV[i]))continue;st.bd[i]=2;rc++}
   for(let i=st.qp;i<Q.length;i++){if(st.bd[i]!==2)continue;const c=Q[i];
    if(LG[i]&&!st.fulls)continue;
    if(GP[i]){const g=GP[i],idx=[];for(let j=st.qp;j<Q.length;j++)if(st.bd[j]===2&&GP[j]===g)idx.push(j);
     if(idx.length<gsz[g])continue;const b=st.bays.find(x=>roomOf(x,c)>=idx.length);if(!b)continue;takeOf(b,c,idx.length);idx.forEach(j=>st.bd[j]=1);prog=true;continue}
    const b=st.bays.find(x=>roomOf(x,c)>0);if(b){takeOf(b,c,1);st.bd[i]=1;prog=true}}
   while(st.qp<Q.length&&st.bd[st.qp]===1)st.qp++;
   const before=st.bays.length;st.bays=st.bays.filter(x=>x.left>0||x.left2>0);st.fulls+=before-st.bays.length}}
 const seen=new Set();let nodes=0;
 function dfs(st){if(++nodes>limit)return null;
  absorb(st);
  if(st.seq.length===N&&!st.bays.length&&st.qp>=Q.length)return st.seq;
  const used=st.bays.reduce((a,b)=>a+b.w,0);if(used>=K)return false;
  let ah=0;if(HASW)for(let i=st.qp;i<Q.length;i++)if(st.bd[i]===2)ah=(ah*31+i)|0;
  const key=st.seq.slice().sort((a,b)=>a-b).join(',')+'|'+ah+'|'+st.bays.map(b=>b.c+':'+b.left+':'+(b.left2||0)).sort().join(',')+'|'+(st.fulls?1:0);
  if(seen.has(key))return false;seen.add(key);
  const D=mk(st.seq);
  const win={};for(let i=st.qp;i<Q.length;i++){if(st.bd[i]!==2)continue;win[Q[i]]=(win[Q[i]]||0)+1}
  for(const b of st.bays){win[b.c]=(win[b.c]||0)-b.left;if(b.sc!==undefined)win[b.sc]=(win[b.sc]||0)-b.left2}
  const can=(b,o)=>!D.locked(b)&&G.canGo(D.eff(b),o||D.o,P.cols,P.rows)>=0;
  const opts=[];for(const id of D.on){const b=bs[id];if(!can(b))continue;
   if(b.tan!==undefined){const p=bs[b.tan];if(!D.on.has(p.id)||D.locked(p))continue;const o2=D.o.slice();G.cellsOf(b).forEach(([x,y])=>o2[y*P.cols+x]=-1);if(G.canGo(D.eff(p),o2,P.cols,P.rows)<0)continue;if(used+2>K)continue;opts.push([id,p.id]);continue}
   if(used+w(b)>K)continue;opts.push([id])}
  opts.sort((a,b)=>((win[bs[b[0]].color]||0)+(bs[b[0]].sc!==undefined?(win[bs[b[0]].sc]||0):0))-((win[bs[a[0]].color]||0)+(bs[a[0]].sc!==undefined?(win[bs[a[0]].sc]||0):0)));
  if(!opts.length)return false;
  for(const o of opts){const s2={seq:[...st.seq,...o],bays:st.bays.map(x=>({...x})).concat(o.map(id=>bayOf(bs[id]))),bd:st.bd.slice(),qp:st.qp,fulls:st.fulls};
   const r=dfs(s2);if(r)return r;if(r===null)return null}
  return false}
 const K0=G.openSpots(lv);let K=K0,r=null;const TT=process.env.TIGHT||'';
 if(TT.includes(lv.tier)&&n>=40){for(let k=2;k<=K0;k++){K=k;seen.clear();nodes=0;r=dfs({seq:[],bays:[],bd:new Uint8Array(Q.length),qp:0,fulls:0});if(r)break}}
 else if(process.env.SCREEN){r=['screen']}
 else{seen.clear();nodes=0;r=dfs({seq:[],bays:[],bd:new Uint8Array(Q.length),qp:0,fulls:0})}
 // strategy: how many different first moves still lead to a win, and how often tapping any open vehicle at random wins
 let ways=0,firsts=0,rnd=null,npre=0,ways3=0,greedy=null,gbig=null,delay=null,nDelay=0;
 if(process.env.STRAT&&r){const init=()=>({seq:[],bays:[],bd:new Uint8Array(Q.length),qp:0,fulls:0});
  const optsOf=st=>{const used=st.bays.reduce((a,b)=>a+b.w,0);const D=mk(st.seq);const can=(b,o)=>!D.locked(b)&&G.canGo(D.eff(b),o||D.o,P.cols,P.rows)>=0;const opts=[];
   for(const id of D.on){const b=bs[id];if(!can(b))continue;if(b.tan!==undefined){const p=bs[b.tan];if(!D.on.has(p.id)||D.locked(p))continue;const o2=D.o.slice();G.cellsOf(b).forEach(([x,y])=>o2[y*P.cols+x]=-1);if(G.canGo(D.eff(p),o2,P.cols,P.rows)<0)continue;if(used+2>K)continue;opts.push([id,p.id]);continue}if(used+w(b)>K)continue;opts.push([id])}return opts};
  const apply=(st,o)=>({seq:[...st.seq,...o],bays:st.bays.map(x=>({...x})).concat(o.map(id=>bayOf(bs[id]))),bd:st.bd.slice(),qp:st.qp,fulls:st.fulls});
  // ways: distinct opening pairs of moves (first two vehicles) from which a win can still be found
  const s0=init();absorb(s0);const o1=optsOf(s0);firsts=o1.length;const lim2=+(process.env.WAYLIM||4000);
  // a "way" is a different order for the first three vehicles that still wins (a forced first move can still leave choices after it)
  npre=0;ways=null;ways3=null;
  const T=+(process.env.TRIALS||40);
  const winCnt=st=>{const wc={};for(let i=st.qp;i<Q.length;i++){if(st.bd[i]!==2)continue;wc[Q[i]]=(wc[Q[i]]||0)+1}for(const b of st.bays){wc[b.c]=(wc[b.c]||0)-b.left;if(b.sc!==undefined)wc[b.sc]=(wc[b.sc]||0)-b.left2}return wc};
  const play1=pick=>{let st=init();const hist=[];for(let g=0;g<400;g++){absorb(st);if(st.seq.length===N&&!st.bays.length&&st.qp>=Q.length)return{win:1,hist};
    if(st.bays.reduce((a,b)=>a+b.w,0)>=K)return{win:0,hist};const op=optsOf(st);if(!op.length)return{win:0,hist};hist.push(st);st=apply(st,pick(st,op))}return{win:0,hist}};
  const rndPick=(st,op)=>op[Math.floor(Math.random()*op.length)];
  const greedyPick=(st,op)=>{const wc=winCnt(st);let best=-1e9,bo=[];for(const o of op){const v=o.reduce((a,id)=>a+(wc[bs[id].color]||0),0);if(v>best){best=v;bo=[o]}else if(v===best)bo.push(o)}return bo[Math.floor(Math.random()*bo.length)]};
  const greedyBig=(st,op)=>{const wc=winCnt(st);let best=-1e9,bo=[];for(const o of op){const v=o.reduce((a,id)=>a+(wc[bs[id].color]||0),0)*1000+o.reduce((a,id)=>a+bs[id].cap,0);if(v>best){best=v;bo=[o]}else if(v===best)bo.push(o)}return bo[Math.floor(Math.random()*bo.length)]};
  let seed=(n*2654435761)>>>0;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  let wins=0;for(let t=0;t<T;t++)if(play1(rndPick).win)wins++;
  rnd=wins/T;greedy=null;gbig=null;delay=null;nDelay=0}
 const f=lv.feats,ex=['grp','lug','paint','tan','lt','heavy','ferry','gates'].filter(k=>f[k]).join('+');
 return{n,N,riders:Q.length,res:r?(r[0]==='screen'?'screen':'win'):r===null?'unknown':'NOWIN',nodes,hard:lv.hard,f,ex,ways,firsts,rnd,npre,ways3,greedy,gbig,K,K0,delay,nDelay,C}
}

const _rc={};function REALC(n){if(_rc[n])return _rc[n];G.g3=null;G.startLevel(n);return _rc[n]=G.NR*G.NLR}
const stub=()=>({on:true,rec:false,vq:[],rq:[],ovx:ctxP,ov:{width:800,height:1800,style:{}},gl:{style:{},width:800},draw(){}});
function play(n,use3,full){G.g3=null;G.startLevel(n);if(use3)G.g3=stub();step(2500);const lim=full?4000:120;
 for(let i=0;i<lim&&G.state==='play';i++){if(i%15===0){const f=G.buses.filter(b=>G.canTap(b));if(f.length&&G.freeSlot()>=0)G.busTap(f[i%f.length].id);
   const L=G.L,{s,ox}=G.view;handlers['cv:pointerdown']({clientX:(L.gx+Math.random()*(G.lv.cols*L.u))*s+ox,clientY:(L.gy+Math.random()*(G.lv.rows*L.u))*s})}step(16)}
 G.g3=null;return G.state}
function hitsOf(n){G.startLevel(n);step(300);const out=[];for(const b of G.buses){if(!G.canTap(b)||b.st!=='lot'||!G.pathCheck(b).ok)continue;const r=G.routeHits(b.id,2);if(r.worst>3)out.push(b.id+':'+r.hits.join('+'))}return out}
function checkLevel(n,o){const r={n};const t0=Date.now();
 const SEARCHN=+(process.env.SEARCH||process.env.SEARCHL||0);
 if(o.solve&&SEARCHN&&n>=+(process.env.SEARCHMIN||11)&&(process.env.SEARCHT||'emhx').includes(G.params(n).tier)){let best=null,bs=null;const setK=process.env.SEARCHL?G.setLSalt:G.setSalt;for(let k=0;k<SEARCHN;k++){setK(n,k);const s=solve(n,o.lim);if(s.res!=='win'&&s.res!=='screen')continue;const tr=G.params(n).tier;
  const R={e:[.5,.7],m:[.3,.5],h:[.15,.3],x:[.05,.15]}[tr]||[0,1],lo=R[0],hi=R[1],mid=(lo+hi)/2;
  // unbeatable first: under the 5% floor is worst, then below tier band, then above band; prefer band middle
  const sc=(s.rnd<.05?100+(.05-s.rnd)*100:s.rnd<lo?10+(lo-s.rnd)*10:s.rnd>hi?(s.rnd-hi)*10:0)+Math.abs(s.rnd-mid)*.1;
  if(!best||sc<bs){best=s;bs=sc;best.salt=k;best.lsalt=process.env.SEARCHL?k:null}}setK(n,0);
  if(best){r.solve=best.res;r.veh=best.N;r.riders=best.riders;r.tier=G.params(n).tier;for(const k of['ways','rnd','firsts','npre','ways3','greedy','gbig','delay','nDelay','C','K','K0','salt','lsalt'])r[k]=best[k];r.q=best.riders;r.ms=Date.now()-t0;return r}}
 if(o.solve){const s=solve(n,o.lim);r.solve=s.res;r.veh=s.N;r.riders=s.riders;r.tier=G.lv?G.lv.tier:'';if(process.env.STRAT){r.ways=s.ways;r.rnd=s.rnd;r.firsts=s.firsts;r.npre=s.npre;r.ways3=s.ways3;r.greedy=s.greedy;r.gbig=s.gbig;r.K=s.K;r.K0=s.K0;r.delay=s.delay;r.nDelay=s.nDelay;r.C=s.C;r.q=s.riders}}
 if(o.play){for(const use3 of[false,true]){try{r[use3?'p3':'p2']=play(n,use3,o.full&&n<=o.full)}catch(e){r.err=(r.err||[]).concat((use3?'3D ':'flat ')+e.message)}}}
 if(o.hits){try{const h=hitsOf(n);if(h.length)r.hits=h}catch(e){r.err=(r.err||[]).concat('hits '+e.message)}}
 if(o.cap){r.share=+(G.NR*G.NLR/G.lv.queue.length).toFixed(2)}
 r.cs=G.L&&G.L.cs;r.sp=G.L&&G.L.sp;r.traps=(globalThis.__trapL||[]).filter(s=>s.startsWith(n+':')).length;r.ms=Date.now()-t0;return r}
function fixLevel(n){const set=process.env.LAYOUT?G.setLSalt:G.setSalt;for(let s=1;s<=+(process.env.SMAX||12);s++){set(n,s);const r=solve(n,200000);if(r.res==='win'&&r.ways>=2)return{n,salt:s,ways:r.ways,rnd:r.rnd}}set(n,0);return{n,salt:0}}
process.on('message',m=>{if(m.fix){for(const n of m.levels)process.send({fx:fixLevel(n)});process.send({done:1});return}if(m.go){for(const n of m.levels){let r;try{r=checkLevel(n,m.o)}catch(e){r={n,err:['crash '+e.message]}}process.send({r})}process.send({done:1})}});

}else{
 const A=+(process.env.A||11),B=+(process.env.B||500),quick=!!process.env.QUICK;if(!process.env.TRIALS)process.env.TRIALS='200';if(!process.env.STRAT)process.env.STRAT='1';
 const levels=[];if(process.env.ONLY)levels.push(...process.env.ONLY.split(',').map(Number));else for(let n=A;n<=B;n++)if(!quick||n<=60||n%10===0)levels.push(n);
 const N=Math.max(1,Math.min(+(process.env.JOBS||os.cpus().length),levels.length));
 const o={solve:!process.env.NOSOLVE,play:!!process.env.PLAY,hits:!!process.env.HITS,cap:true,lim:+(process.env.LIM||200000),full:+(process.env.FULL||0)};
 const t0=Date.now(),res=[];let left=N;
 if(process.env.FIX){// find another rider plan for the given levels (LV=12,34) until each has 2+ ways to win; prints the SALT table
  const L=process.env.FIX.split(',').map(Number),M=Math.min(N,L.length),out={};let lf=M;
  for(let w=0;w<M;w++){const c=fork(__filename,[],{env:{...process.env,CHECK_WORKER:'1',STRAT:'1'}});c.on('message',m=>{if(m.fx){out[m.fx.n]=m.fx.salt;console.log('L'+m.fx.n,m.fx.salt?'use plan '+m.fx.salt+', ways '+m.fx.ways:'no plan found')}if(m.done){c.kill();if(--lf===0){console.log('SALT',JSON.stringify(out));process.exit(0)}}});c.send({fix:1,levels:L.filter((_,i)=>i%M===w)})}
  return}
 for(let w=0;w<N;w++){const mine=levels.filter((_,i)=>i%N===w);const c=fork(__filename,[],{env:{...process.env,CHECK_WORKER:'1'}});
  c.on('message',m=>{if(m.r){res.push(m.r);if(res.length%100===0)console.log('checked',res.length,'of',levels.length)}if(m.done){c.kill();if(--left===0)report()}});c.send({go:1,levels:mine,o})}
 function report(){res.sort((a,b)=>a.n-b.n);const FLOOR=+(process.env.FLOOR||.05),BAND={e:[.5,.7],m:[.3,.5],h:[.15,.3],x:[.05,.15]};
  const fail=r=>(o.solve&&r.solve!=='win')||r.err||r.hits||(r.n>10&&r.rnd!=null&&r.rnd<FLOOR);const bad=res.filter(fail);
  const under=res.filter(r=>r.n>10&&r.rnd!=null&&r.rnd<FLOOR),zero=res.filter(r=>r.rnd===0);
  const inBand=res.filter(r=>r.n>10&&BAND[r.tier]&&r.rnd>=BAND[r.tier][0]&&r.rnd<=BAND[r.tier][1]);
  console.log('beatability: checked',res.length,'under-floor',under.length,'zero',zero.length,'in-band',inBand.length+'/'+res.filter(r=>r.n>10).length);
  if(under.length)console.log('under floor:',under.map(r=>r.n+'('+r.tier+' '+Math.round(r.rnd*1000)/10+'%)').join(' '));
  const sh=res.map(r=>r.share).filter(x=>x).sort((a,b)=>a-b);const tiers={};for(const r of res){if(!r.tier)continue;(tiers[r.tier]=tiers[r.tier]||[]).push(r.veh)}
  console.log('levels',res.length,'failing',bad.length,'time',((Date.now()-t0)/1000).toFixed(0)+'s on',N,'cores');
  if(sh.length)console.log('middle loop holds',Math.round(sh[0]*100)+'% to',Math.round(sh[sh.length-1]*100)+'% of riders, median',Math.round(sh[sh.length>>1]*100)+'%');
  for(const k of['e','m','h','x'])if(tiers[k])console.log('tier',k,'levels',tiers[k].length,'vehicles avg',(tiers[k].reduce((a,b)=>a+b,0)/tiers[k].length).toFixed(1));
  if(process.env.STRAT){for(const k of['e','m','h','x']){const rs=res.filter(r=>r.tier===k&&r.rnd!=null);if(!rs.length)continue;const av=rs.reduce((a,r)=>a+r.rnd,0)/rs.length;
   console.log('tier',k,'random tapping wins',Math.round(av*100)+'% on average;','levels with under 2 ways to win:',rs.filter(r=>r.ways<2).length,'of',rs.length)}}
  for(const r of bad.slice(0,40))console.log('FAIL L'+r.n,r.solve&&r.solve!=='win'?'solver:'+r.solve:'',r.err?'errors:'+r.err.join(' | '):'',r.hits?'drives over:'+r.hits.join(','):'');
  require('fs').writeFileSync(process.env.OUT||require('path').join(__dirname,'beatability.last.json'),JSON.stringify(res));
  process.exit(bad.length?1:0)}
}
