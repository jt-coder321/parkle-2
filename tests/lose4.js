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
console.log('NR',G.NR,'cells',G.NR*4);
G.startLevel(12);step(6000);
// force a jam: every rider still waiting becomes one color that no vehicle on the lot uses... then fill the bays
const used=new Set(G.buses.map(b=>b.color));const odd=[0,1,2,3,4,5].find(c=>!used.has(c));
for(const q of G.ring)if(q)q.c=odd;for(const F of G.feeders)for(const q of F.q)q.c=odd;
let g=0;while(G.state==='play'&&g++<60){if(G.freeSlot()<0&&!G.buses.some(b=>b.st==='drive')&&G.slots[0].bus<0){G.boost(0);const f=G.buses.find(b=>b.st==='lot');if(f)G.busTap(f.id)}const free=G.buses.filter(b=>b.st==='lot'&&G.pathCheck(b).ok);if(free.length&&G.freeSlot()>=0&&!G.buses.some(b=>b.st==='drive'))G.busTap(free[0].id);step(400)}
console.log('state',G.state,'parked',G.buses.filter(b=>b.st==='park').length,'freeSlot',G.freeSlot());
step(800);console.log('t+0.8s banner hidden',els.banner.hidden,'banner top',els.banner.style.top);
step(1700);console.log('t+2.5s banner hidden',els.banner.hidden,'modal hidden',els.modal.hidden,'Out of Spots',/Out of Spots/.test(els.mcard.innerHTML),'img',/<img/.test(els.mcard.innerHTML),'peek hidden',els.peek.hidden,'coins chip hidden',els.ovCoins.hidden);
console.log(els.mcard.innerHTML.replace(/src="[^"]*"/,'src=..').slice(0,600));
G.coins=500;const before=G.crowd;G.rescue();console.log('right after rescue: state',G.state,'back',G.buses.filter(b=>b.st==='back').length);step(3000);
console.log('after rescue state',G.state,'crowd',before,'->',G.crowd,'lot',G.buses.filter(b=>b.st==='lot').length,'park',G.buses.filter(b=>b.st==='park').length,'open slots',G.slots.filter(s=>s.open).length,'coins',G.coins);
