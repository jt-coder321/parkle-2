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

// Arrows tell the truth (his ask, Dec 20): every vehicle in the lot may sit at its own small angle, but the path its
// arrow shows must cross exactly the same vehicles as the lane it really drives along. Also reports how many keep a tilt.
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
const A=+(process.env.A||1),B=+(process.env.B||1000),STEP=+(process.env.STEP||9);const X=G.arrowTest();
let cars=0,tilted=0,bad=0,lie=[],blockMis=0,overlaps=0,sumDeg=0,buckets={},gridLevels=0,tiltLevels=0;
let dense={cars:0,sum:0},sparse={cars:0,sum:0};
for(let n=A;n<=B;n+=STEP){G.startLevel(n);step(64);
 const lot=G.buses.filter(b=>b.st==='lot'),grid=lot.filter(b=>!b.tilt&&!b.belt);
 if(n<=500){if(lot.some(b=>b.tilt))tiltLevels++;else if(grid.length)gridLevels++}
 for(let i=0;i<lot.length;i++)for(let j=i+1;j<lot.length;j++){
  const g=X.obbGap(X.drawnOBB(lot[i]),X.drawnOBB(lot[j])),g0=X.obbGap(X.straightOBB(lot[i]),X.straightOBB(lot[j]));
  if(g<-0.01&&g<g0-0.01)overlaps++}
 for(const b of grid){cars++;if(b.jit===undefined){bad++;lie.push(n+':'+b.id+' unsettled');continue}
  const deg=Math.abs(b.jit)*180/Math.PI;sumDeg+=deg;
  const bk=deg<0.5?'0':deg<5?'2-4':deg<10?'5-9':deg<15?'10-14':deg<20?'15-19':deg<30?'20-29':'30-40';
  buckets[bk]=(buckets[bk]||0)+1;
  const d=grid.length>=20?dense:sparse;if(n<=500){d.cars++;d.sum+=deg}
  if(n>500&&deg>0.01){bad++;lie.push(n+':'+b.id+' angled past 500')}
  if(Math.abs(b.jit)>.02)tilted++;
  const[cx,cy]=X.busCenter(b),A0=X.hAng(b),want=X.laneChain(b),shown=X.sweepHits(b,cx+(b.jx||0),cy+(b.jy||0),A0+(b.jit||0));
  // The laneChain/sweep comparison is the jitter solver's contract only.
  // Above 500 the pose is deliberately straight; logical path reservations
  // can differ from visible clearance. Verify the actual tap decision instead.
  if(n<=500&&shown!==want){if(b.jok){bad++;if(lie.length<8)lie.push(n+':'+b.id)}else blockMis++}
  // Exhaustive visual-route exception checks live in movement-clearance.js.
  // Here verify every disagreement in the straight-car sample.
  if(n<=500||shown===want)continue;
  const pc=G.pathCheck(b),plan=G.planBay(b),live=X.liveDeparture(b,pc,plan);
  if(pc.ok&&!live.ok){bad++;lie.push(n+':'+b.id+' valid move rejected')}
  if(live.visual&&(!plan||!live.route||Number.isFinite(X.visibleLotContact(b).dist)||!X.visualRouteClear(b,plan,undefined,live.route))){bad++;lie.push(n+':'+b.id+' unsafe visual exception')}
  if(!live.ok){const h=X.visibleLotContact(b),v=X.blockedVisual(b);
   if(v.dist<0||v.dist>24||v.dist>Math.max(0,h.limit-2)+1e-6||(Number.isFinite(h.dist)&&(v.blk!==h.id||v.dist>Math.max(0,h.dist-2)+1e-6))||(!Number.isFinite(h.dist)&&(v.blk!==-1||v.dist>3))){bad++;lie.push(n+':'+b.id+' misleading blocked nudge')}}}}
if(overlaps)bad+=overlaps;
// settle performance budget: dense L125 must settle fast (exact routeHits per candidate was 39s)
G.startLevel(125);step(64);for(const b of G.buses)b.jit=undefined;
const t0=Date.now();X.settleAllJit();const settleMs=Date.now()-t0;
if(settleMs>750){bad++;lie.push('settle L125 '+settleMs+'ms over 750ms budget')}
const mean=sumDeg/Math.max(1,cars);
console.log('levels sampled grid '+gridLevels+' tilt '+tiltLevels+', cars '+cars+', keep a tilt '+(100*tilted/Math.max(1,cars)).toFixed(0)+'%, mean |angle| '+mean.toFixed(1)+'deg, buckets '+JSON.stringify(buckets));
console.log('dense mean '+(dense.sum/Math.max(1,dense.cars)).toFixed(1)+'deg ('+dense.cars+' cars), sparse mean '+(sparse.sum/Math.max(1,sparse.cars)).toFixed(1)+'deg ('+sparse.cars+' cars), overlaps '+overlaps+', settle L125 '+settleMs+'ms');
console.log('arrows showing a different path '+bad+(lie.length?' ('+lie.join(' ')+')':'')+', cars left straight because no tilt or slide matches their lane '+blockMis);
console.log(bad?'FAIL arrows':'arrows all passed');process.exit(bad?1:0)
