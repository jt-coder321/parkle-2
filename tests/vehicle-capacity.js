'use strict';
// One design per capacity: wagon 8, shuttle 16, coach 24, double bus 40
// (12 black roof dots, dots only there), limo 6. Campaign levels keep 4 open
// spots on every tier, and every generated vehicle matches its design size.
const fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const assert=(c,m)=>{if(!c)throw new Error(m)};
const g1=read('src/p_game1.js'),veh=read('src/p_veh.js'),d3=read('src/p_3d.js');
assert(g1.includes('b.len>=7?40:b.len===6?24:b.len===5?16:8'),'capacity must follow vehicle length 7/6/5/4 = 40/24/16/8');
assert(!/capOf.*\[20,24\]|\[4,8,12,16/.test(g1),'random same-body capacities must be gone');
assert(g1.includes('const openSpots=l=>4'),'all campaign levels must keep 4 open spots');
assert(/else if\(cap>=40\)[\s\S]*?for\(let i=0;i<6;i\+\+\)for\(const sy of\[-1,1\]\)\{ctx.beginPath\(\);ctx.arc/.test(veh)&&/else if\(kind>=40\)[\s\S]*?for\(let i=0;i<6;i\+\+\)for\(const sz of\[-1,1\]\)mk\(dg,black/.test(d3),'double bus keeps its 12 black roof dots in 2D and 3D');
assert(veh.includes('Math.min(len*.22,wid*.5)'),'arrow stays small so roof designs show');
// generated boards: capacity always matches length, riders match seats
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
const els={},handlers={};
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;
global.requestAnimationFrame=noop;Object.defineProperty(global,'navigator',{value:{},configurable:true});global.setTimeout=noop;global.clearTimeout=noop;
eval(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
const G=window.__p2,seen=new Set();
for(const n of[1,5,12,29,40,56,70,85,100,301,310,400,401,500,501,510,650,750,900,1000]){
 const lv=G.genLevel(n);
 assert(G.openSpots(lv)===4,'level '+n+' must open 4 spots');
 assert(G.params(n).K===4,'level '+n+' rider plan must use 4 spots');
 let seats=0;
 for(const b of lv.buses){seen.add(b.cap);seats+=b.cap;
  const want=b.color===10?6:b.len>=7?40:b.len===6?24:b.len===5?16:8;
  assert(b.cap===want,'level '+n+' vehicle len '+b.len+' cap '+b.cap+' want '+want)}
 assert(seats===lv.queue.length,'level '+n+' seats '+seats+' must equal riders '+lv.queue.length);
}
for(const c of[8,16,24,40])assert(seen.has(c),'capacity '+c+' must appear in sampled levels');

console.log('vehicle-capacity: 8/16/24/40 + limo 6, 4 open spots, seats match riders');

process.exit(0);
