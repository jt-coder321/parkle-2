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
let wins=0,losses=0;const lvls=(process.env.LV||'1,2,3,4,6,9,12,15,20').split(',').map(Number);
console.log('NR',G.NR,'cells',G.NR*5);
for(const n of lvls){
 G.startLevel(n);step(100);let guard=0,t0=T;const tot=G.crowd;const L_=G.lv;
 while(G.state==='play'&&guard++<900){
  const cnt={};for(const q of G.ring)if(q)cnt[q.c]=(cnt[q.c]||0)+1;
  const need={};for(const b of G.buses)if(b.st==='park'||b.st==='drive')need[b.color]=(need[b.color]||0)+b.cap-b.res;
  const free=G.buses.filter(b=>G.canTap(b)).map(b=>[b,(cnt[b.color]||0)-(need[b.color]||0)-b.cap]).sort((a,b)=>b[1]-a[1]);
  const moving=G.buses.some(b=>b.st==='drive');
  if(free.length&&!moving&&G.freeSlot()>=0&&(free[0][1]>-8||G.slots.filter(s=>s.bus>=0).length<2))G.busTap(free[0][0].id);
  step(250);
 }
 step(1500);
 console.log('level',n,'riders',tot,'state',G.state,'left',G.crowd,'gone',G.buses.filter(b=>b.st==='gone').length+'/'+G.buses.length,'feat',JSON.stringify(L_.feats),'hard',L_.hard,'time',((T-t0)/1000).toFixed(0)+'s');
 if(G.state==='won')wins++;else losses++;
}
console.log('wins',wins,'losses',losses);
