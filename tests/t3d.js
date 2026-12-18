const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0,after:noop}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.self=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{};
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
global.navigator={};global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
require('../vendor/three.classic.js');const TH=window.THREE;
let renders=0,lastScene=null;
class FakeR{constructor(o){this.domElement=o.canvas;this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>4}}getContext(){return{}}setClearColor(){}setPixelRatio(p){this.pr=p}setSize(w,h){this.w=w;this.h=h}
 render(sc,cam){renders++;lastScene=sc;sc.updateMatrixWorld();cam.updateMatrixWorld()}}
class FakePM{fromScene(){return{texture:new TH.Texture()}}dispose(){}}
window.THREE=Object.assign({},TH,{WebGLRenderer:FakeR,PMREMGenerator:FakePM});
eval(require('fs').readFileSync('game.js','utf8'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
G.startLevel(+(process.env.LV||3));step(6000);
for(let k=0;k<3;k++){const free=G.buses.filter(b=>b.st==='lot'&&G.pathCheck(b).ok);if(free[0])G.busTap(free[0].id);step(900)}
step(3000);
let veh=0,rid=0;lastScene.traverse(o=>{if(o.isGroup&&o.children.length&&o.parent===lastScene)veh++;if(o.isInstancedMesh)rid=Math.max(rid,o.count)});
console.log('renders',renders,'vehicle groups',veh,'riders',rid,'err',window.__lastErr||'none');
