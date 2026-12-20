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
let cars=0,tilted=0,bad=0,lie=[],blockMis=0;
for(let n=A;n<=B;n+=STEP){G.startLevel(n);step(64);
 for(const b of G.buses){if(b.st!=='lot'||b.tilt||b.belt)continue;cars++;if(b.jit===undefined){bad++;lie.push(n+':'+b.id+' unsettled');continue}
  if(Math.abs(b.jit)>.02)tilted++;
  const[cx,cy]=X.busCenter(b),A0=X.hAng(b),want=X.laneChain(b),shown=X.sweepHits(b,cx+(b.jx||0),cy+(b.jy||0),A0+(b.jit||0));
  if(shown!==want){if(b.jok){bad++;if(lie.length<8)lie.push(n+':'+b.id)}else blockMis++}}}
console.log('cars '+cars+', keep a tilt '+(100*tilted/Math.max(1,cars)).toFixed(0)+'%, arrows showing a different path '+bad+(lie.length?' ('+lie.join(' ')+')':'')+', cars left straight because no tilt or slide matches their lane '+blockMis);
console.log(bad?'FAIL arrows':'arrows all passed');process.exit(bad?1:0)
