// Parked-car immutability gate (Dec 23, 2026): once a car is parked in the lot, its cell and
// drawn pose (x, y, dir, jit, jx, jy) must NEVER change when other cars depart, barriers lift,
// the Split back lot opens, the window resizes, or new cars arrive. Only the tapped car's own
// movement may move it, traffic-light (lt) cars may flip themselves (dir/jit only, never x/y),
// and a tapped turn car may flip ITSELF around when its way is blocked (busTap -> flip(b),
// p_game2.js): that is the turn mechanic working on the tapped car, not a re-pose by others.
// Regression for the Level 128 bug: leaveLot/checkPart/resize used to re-run resettleAllJit(),
// which re-posed every remaining car against the new board.
// Usage: node tests/position-immutability.js            levels 1-500, all three orders
//        A=100 B=200 node tests/position-immutability.js
//        ORDERS=solver node tests/position-immutability.js
// Exits 1 on any violation.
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
// solver from checkall.js (same extraction waves.js uses)
const SRC=require('fs').readFileSync(require('path').join(__dirname,'checkall.js'),'utf8');
eval(SRC.slice(SRC.indexOf('function solve('),SRC.indexOf('function REALC(')));
function REALC(n){G.g3=null;G.startLevel(n);return G.NR*G.NLR}
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pose=b=>[b.x,b.y,b.dir,b.jit,b.jx,b.jy];
function check(base,viol,n,order,when,targetId){
 for(const b of G.buses){
  if(b.st!=='lot')continue;
  const p=pose(b),q=base.get(b.id);
  if(!q){base.set(b.id,p);continue} // entrant (wave/garage/bus arrival): joins the baseline as it parks
  if(p[0]!==q[0]||p[1]!==q[1]){viol.push('L'+n+' '+order+' '+when+': car '+b.id+' cell '+q[0]+','+q[1]+' -> '+p[0]+','+p[1]);continue}
  if(b.id===targetId&&b.turn){base.set(b.id,p);continue} // tapped turn car flipped ITSELF (its own mechanic): re-baseline, cell already checked above
  if(b.lt)continue; // traffic-light cars flip themselves by design: dir/jit may change, cell may not
  if(p[2]!==q[2]||p[3]!==q[3]||p[4]!==q[4]||p[5]!==q[5])
   viol.push('L'+n+' '+order+' '+when+': car '+b.id+' pose dir/jit/jx/jy ['+q.slice(2)+'] -> ['+p.slice(2)+']');
 }
}
function playOrder(n,order,seq){
 G.g3=null;G.startLevel(n);step(300);
 const base=new Map(),viol=[],rng=mulberry(n*7919+order.length*131);
 for(const b of G.buses)if(b.st==='lot')base.set(b.id,pose(b));
 let si=0,taps=0,guard=0,idle=0,stall=0;
 while(G.state==='play'&&guard++<3000&&viol.length<=20){
  let target=null;
  if(G.freeSlot()>=0){
   if(order==='solver'&&seq.length){
    while(si<seq.length){const b=G.buses[seq[si]];if(!b||!['lot','gar','wave','belt'].includes(b.st)){si++;continue}break}
    if(si<seq.length){const b=G.buses[seq[si]];if(b.st!=='wave'&&G.canTap(b))target=b}
   }else if(order==='solver'){ // solver gave up on this level: greedy ascending id still exercises every departure path
    const f=G.buses.filter(b=>G.canTap(b));if(f.length)target=f[0];
   }else{
    const f=G.buses.filter(b=>G.canTap(b));
    if(f.length)target=order==='reverse'?f[f.length-1]:f[Math.floor(rng()*f.length)];
   }
  }
  if(!target){step(240);if(++idle>14)break;continue}
  idle=0;const st0=target.st;G.busTap(target.id);
  check(base,viol,n,order,'tap'+(taps+1)+' immediate',target.id);
  if(target.st!==st0){
   taps++;stall=0;
   step(340); // garage rollouts, wave/bus arrivals and the split-open all fire within this window
   check(base,viol,n,order,'tap'+taps+' settled',target.id);
   if(order==='solver')si++;
  }else{step(160);if(++stall>10)break} // bumped or no bay: let boarding clear, but do not spin
 }
 return {taps,viol:viol.slice(0,5),state:G.state};
}
function checkLevel(n,orders){
 const out={n,viol:[],taps:0};
 let seq=[];
 if(orders.includes('solver')){const s=solve(n,60000);seq=s.seq||[];out.solver=s.res}
 for(const order of orders){
  try{const r=playOrder(n,order,seq);out.taps+=r.taps;out.viol.push(...r.viol)}
  catch(e){out.viol.push('L'+n+' '+order+' ERROR '+e.message)}
  if(out.viol.length>10){out.viol.length=10;break}
 }
 return out;
}
process.on('message',m=>{if(m.go){for(const n of m.levels){let r;try{r=checkLevel(n,m.orders)}catch(e){r={n,viol:['crash '+e.message]}}process.send({r})}process.send({done:1})}});
}else{
 const A=+(process.env.A||1),B=+(process.env.B||500);
 const orders=(process.env.ORDERS||'solver,random,reverse').split(',');
 const levels=[];for(let n=A;n<=B;n++)levels.push(n);
 const N=Math.max(1,Math.min(+(process.env.JOBS||os.cpus().length),levels.length));
 const t0=Date.now(),res=[];let left=N;
 for(let w=0;w<N;w++){const mine=levels.filter((_,i)=>i%N===w);const c=fork(__filename,[],{env:{...process.env,CHECK_WORKER:'1'}});
  c.on('message',m=>{if(m.r){res.push(m.r);if(res.length%25===0)console.log('checked',res.length,'of',levels.length)}if(m.done){c.kill();if(--left===0)report()}});c.send({go:1,levels:mine,orders})}
 function report(){res.sort((a,b)=>a.n-b.n);const bad=res.filter(r=>r.viol.length);
  console.log('position-immutability: levels',res.length,'orders',orders.join('/'),'violations',bad.reduce((a,r)=>a+r.viol.length,0),'levels failing',bad.length,'taps',res.reduce((a,r)=>a+r.taps,0),'time',((Date.now()-t0)/1000).toFixed(0)+'s');
  for(const r of bad.slice(0,20))for(const v of r.viol.slice(0,3))console.log('FAIL',v);
  process.exit(bad.length?1:0)}
}
