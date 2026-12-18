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
eval(require('fs').readFileSync('game.js','utf8'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
const out=[];
for(const lv of (process.env.LV||'3').split(',').map(Number)){G.startLevel(lv);step(6000);
 for(let k=0;k<(+process.env.N||5);k++){const fr=G.buses.filter(b=>b.st==='lot'&&G.pathCheck(b).ok);if(!fr.length)break;const b=fr[k%fr.length];G.busTap(b.id);const tr=[];
  for(let i=0;i<1500;i++){step(16);if(['drive','leave','back'].includes(b.st))tr.push([+b.px.toFixed(1),+b.py.toFixed(1),+b.hd.toFixed(3),b.st]);if(b.st==='gone')break}
  out.push({lv,id:b.id,tr})}}
require('fs').writeFileSync(process.env.OUT||'trace.json',JSON.stringify(out));
let worst=0;for(const o of out)for(let i=1;i<o.tr.length;i++){if(o.tr[i][3]!==o.tr[i-1][3])continue;const d=Math.abs(((o.tr[i][2]-o.tr[i-1][2]+Math.PI*3)%(Math.PI*2))-Math.PI)*57.3;worst=Math.max(worst,d)}
// also: angle between heading and actual motion direction (crabbing)
let crab=0;for(const o of out)for(let i=1;i<o.tr.length;i++){const a=o.tr[i-1],b=o.tr[i];if(a[3]!==b[3])continue;const mv=Math.hypot(b[0]-a[0],b[1]-a[1]);if(mv<.8)continue;let m=Math.atan2(b[1]-a[1],b[0]-a[0]);let d=Math.abs(((m-b[2]+Math.PI*3)%(Math.PI*2))-Math.PI);d=Math.min(d,Math.PI-d)*57.3;crab=Math.max(crab,d)}
console.log('trips',out.length,'max turn deg/frame',worst.toFixed(1),'max slide (heading vs motion) deg',crab.toFixed(1));
