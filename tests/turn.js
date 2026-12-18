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
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
function run(lv){G.startLevel(lv);step(6000);let worst=0,turns=[],n=0;
 for(let k=0;k<4;k++){const fr=G.buses.filter(b=>b.st==='lot'&&G.pathCheck(b).ok);if(!fr.length)break;const b=fr[0];G.busTap(b.id);let ph=b.hd,ps='';
  for(let i=0;i<1200;i++){step(16);if(['drive','leave','back'].includes(b.st)){if(ps===b.st){let d=Math.abs(((b.hd-ph+Math.PI*3)%(Math.PI*2))-Math.PI)*57.3;worst=Math.max(worst,d);turns.push(d);if(d>6&&lv==3)console.log(" big",b.st,Math.round(b.d),Math.round(b.rt.tot),Math.round(b.v),(b.hd*57.3).toFixed(0))}ph=b.hd;ps=b.st;n++}else ps='';if(b.st==='gone')break}}
 turns.sort((a,b)=>b-a);console.log('L'+lv,'frames',n,'max deg/frame',worst.toFixed(1),'top5',turns.slice(0,5).map(x=>x.toFixed(1)).join(' '))}
for(const l of (process.env.LV||'3,9,26').split(','))run(+l);
