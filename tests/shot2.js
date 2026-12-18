const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const [,,W_,H_,LV,MODE]=process.argv;
const noop=()=>{};const handlers={},els={};
function el(id){const o={id,style:{},setAttribute:noop,offsetWidth:1,classList:{add:noop,remove:noop,toggle:noop},addEventListener:(t,f)=>{handlers[id+':'+t]=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{}};
 Object.defineProperty(o,'onclick',{set(f){handlers[id+':click']=f}});return o}
let cvs=createCanvas(10,10);const cvEl=el('cv');
Object.defineProperty(cvEl,'width',{get:()=>cvs.width,set:v=>{cvs.width=v}});Object.defineProperty(cvEl,'height',{get:()=>cvs.height,set:v=>{cvs.height=v}});
cvEl.getContext=()=>cvs.getContext('2d');els.cv=cvEl;
global.document={body:{appendChild:(d)=>console.log('ERRBAR',d.textContent)},getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>createCanvas(10,10),addEventListener:noop,hidden:false};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>process.env.SAVE||null,setItem:noop};
global.innerWidth=+W_;global.innerHeight=+H_;global.devicePixelRatio=2;global.addEventListener=(t,f)=>{};
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};
global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;
eval(fs.readFileSync('game.js','utf8'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
G.startLevel(+LV);step(300);
if(MODE==='mid'){for(let k=0;k<3;k++){const free=G.buses.filter(b=>b.st==='lot'&&G.pathCheck(b).ok);if(free[k])G.busTap(free[k].id);step(120)}step(500)}
if(MODE==='late'){for(let k=0;k<(+process.env.NT||4);k++){const free=G.buses.filter(b=>b.st==='lot'&&G.pathCheck(b).ok);if(free[0])G.busTap(free[0].id);step(+process.env.ST||1400)}step(100)}
if(MODE==='pour')step(+process.env.ST||1300);
if(MODE==='board'){step(6000);for(let k=0;k<4;k++){const free=G.buses.filter(b=>b.st==='lot'&&G.pathCheck(b).ok);if(free[0])G.busTap(free[0].id);step(250)}step(+process.env.ST||700)}
if(MODE==='drive'){step(5000);const free=G.buses.filter(b=>b.st==='lot'&&G.pathCheck(b).ok);G.busTap(free[0].id);step(+process.env.ST||200)}
if(MODE==='sky'){G.transition(+LV+1);step(+process.env.ST||1100)}
console.log("cap",G.NR*(G.lv.beach?6:4),"NR",G.NR);fs.writeFileSync(`shot_${W_}x${H_}_${LV}_${MODE}.png`,cvs.toBuffer('image/png'));
