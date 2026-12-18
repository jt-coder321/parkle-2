const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const [,,W_,H_,LV,MODE]=process.argv;
const noop=()=>{};const handlers={},els={};
function el(id){const o={id,style:{},setAttribute:noop,offsetWidth:1,classList:{add:noop,remove:noop,toggle:noop},addEventListener:(t,f)=>{handlers[id+':'+t]=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{}};
 Object.defineProperty(o,'onclick',{set(f){handlers[id+':click']=f}});return o}
let cvs=createCanvas(10,10);const cvEl=el('cv');
Object.defineProperty(cvEl,'width',{get:()=>cvs.width,set:v=>{cvs.width=v}});Object.defineProperty(cvEl,'height',{get:()=>cvs.height,set:v=>{cvs.height=v}});
cvEl.getContext=()=>cvs.getContext('2d');els.cv=cvEl;
global.document={body:{appendChild:(d)=>console.log('ERRBAR',d.textContent)},getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>createCanvas(10,10),addEventListener:noop,hidden:false};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=+W_;global.innerHeight=+H_;global.devicePixelRatio=2;global.addEventListener=(t,f)=>{};
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};
global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;
eval(fs.readFileSync(process.env.GJ||'game.js','utf8'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}

G.startLevel(+LV);const last=new Map();let big=0,acc=0,n=0,maxAcc=0,fillT=-1,stops=0;
for(let f=0;f<60*16;f++){step(16);const P=G.pos();const cap=G.NR*G.NLR;if(fillT<0&&G.ringN>=cap*.9)fillT=f/60;
 for(const[q,x,y]of P){const L0=last.get(q);if(L0){const vx=x-L0[0],vy=y-L0[1],sp=Math.hypot(vx,vy);if(sp>4)big++;if(L0[2]!==undefined){const a=Math.hypot(vx-L0[2],vy-L0[3]);acc+=a;n++;if(a>maxAcc)maxAcc=a;if(a>1.2)stops++}last.set(q,[x,y,vx,vy])}else last.set(q,[x,y])}}
console.log('fill90%',fillT.toFixed(1)+'s','jumps>4/frame',big,'mean accel',(acc/n).toFixed(3),'jerky frames',stops,'max accel',maxAcc.toFixed(2));
