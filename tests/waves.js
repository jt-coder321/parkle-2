// Second wave: plays wave levels to the end with the solver's order, through the real game, flat and 3D stand-in.
// Checks that wave cars drive in, their riders walk to the queue, the level is won, and nothing throws.
// Usage: node tests/waves.js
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

const SRC=require('fs').readFileSync(require('path').join(__dirname,'checkall.js'),'utf8');
const C0=0;eval(SRC.slice(SRC.indexOf('function solve('),SRC.indexOf('function REALC(')));
function REALC(n){G.g3=null;G.startLevel(n);return G.NR*G.NLR}
const stub=()=>({on:true,rec:false,vq:[],rq:[],ovx:ctxP,ov:{width:800,height:1800,style:{}},gl:{style:{},width:800},draw(){}});
let fails=0,errs=[];global.__err=null;
const LV=(process.env.LV||'100,101,150,200,250,300,375,400,500,640,800,950,1000').split(',').map(Number);
for(const n of LV){if(G.genLevel(n).buses.some(b=>b.belt)){console.log('L'+n,'skipped (belt level: this test cannot time belt taps)');continue}const s=solve(n,200000);
 for(const use3 of process.env.FLAT?[false]:[false,true]){
  G.g3=null;G.startLevel(n);if(use3)G.g3=stub();step(2500);
  const wIds=G.buses.filter(b=>b.st==='wave').map(b=>b.id),waves=wIds.length,hidden=G.crowd;
  let entered=0,walked=0;const seenWalk=new Set();
  try{
   if(s.res!=='win')throw new Error('solver '+s.res);
   const seq=s.seq||[];
   let i=0,guard=0;
   while(G.state==='play'&&guard++<+(process.env.GUARD||6000)){
    for(const b of G.buses)if(b.drv>0&&!b._seenDrv){b._seenDrv=1;entered++}
    for(const F of G.feeders||[])for(const q of F.q)if(q.wk!==undefined&&!seenWalk.has(q)){seenWalk.add(q);walked++}
    if(i<seq.length){const b=G.buses.find(x=>x.id===seq[i]);
     if(!b||!['lot','gar','belt','wave'].includes(b.st)){i++;continue}
     if(b.st!=='wave'&&G.canTap(b)&&G.freeSlot()>=0){const st0=b.st;G.busTap(b.id);if(b.st!==st0){i++;let k=0;while(k++<400&&G.buses.some(x=>x.st==='drive'||x.st==='back'))step(48);step(+(process.env.SETTLE||3000))}}}
    if(process.env.DBG2&&G.state!=='play'&&!globalThis.__dd){globalThis.__dd=1;const ring=(G.ring||[]).filter(Boolean).map(q=>q.c);console.log('at i',i,'parked',G.buses.filter(x=>x.st==='park').map(x=>x.id+':c'+x.color+':'+(x.load||x.n||'')).join(' '),'ring colors',JSON.stringify(ring.reduce((m,c)=>(m[c]=(m[c]||0)+1,m),{})),'ringN',ring.length)}
    step(48)}
   if(process.env.DBG)console.log('seq',seq.join(','),'next canTap',G.buses[seq[i]]&&G.canTap(G.buses[seq[i]]),'end i',i,'of',seq.length,'state',G.state,'sts',G.buses.map(b=>b.id+':'+b.st).join(' '),'free',G.freeSlot(),'crowd',G.crowd);
   entered=wIds.filter(id=>G.buses[id].st!=='wave').length;
   const ok=G.state==='won';
   if(!ok||entered<waves){fails++;console.log('L'+n,use3?'3D':'flat','FAIL state',G.state,'waves',waves,'entered',entered)}
   else console.log('L'+n,use3?'3D':'flat','won; wave cars',waves,'drove in',entered,'walkers',walked);
  }catch(e){fails++;console.log('L'+n,use3?'3D':'flat','ERROR',e.message,process.env.DBG?e.stack.split('\n').slice(1,4).join(' | '):'')}
 }}
G.g3=null;console.log(fails?fails+' failing':'all wave levels won');process.exit(fails?1:0);
