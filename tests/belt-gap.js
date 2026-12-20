'use strict';
// Belt gap-close: belt speed unchanged, cars behind a departed car close
// the empty gap smoothly, never overtake, wrap-around safe.
const fs=require('fs'),path=require('path');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
function loadGame(){
 const noop=()=>{};
 const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
 const els={};
 const el=id=>({id,style:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},
  setAttribute:noop,removeAttribute:noop,offsetWidth:1,offsetTop:0,addEventListener:noop,appendChild:noop,
  querySelector:()=>null,querySelectorAll:()=>[],hidden:true,textContent:'',innerHTML:'',dataset:{},
  getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0,focus:noop,click:noop});
 global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),
  addEventListener:noop,hidden:false,body:{appendChild:noop,style:{}},
  documentElement:{style:{setProperty:noop}}};
 global.window=global;global.matchMedia=()=>({matches:false});
 const store={};global.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
 global.sessionStorage={getItem:()=>null,setItem:noop};
 global.innerWidth=390;global.innerHeight=844;global.devicePixelRatio=2;
 global.addEventListener=noop;global.requestAnimationFrame=noop;global.performance={now:()=>0};
 Object.defineProperty(global,'navigator',{value:{},configurable:true});
 global.setTimeout=()=>0;global.clearTimeout=noop;global.setInterval=()=>0;global.clearInterval=noop;
 eval(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 return window.__p2;
}
const G=loadGame();
G.startLevel(11); // belt8
const belt=G.belt,cars=()=>G.buses.filter(b=>b.st==='belt');
ok(belt&&cars().length===8,'level 11 has 8 belt cars');
ok(belt.spd===1.5,'belt speed 1.5 unchanged');
const phase=b=>((b.bo+belt.t*belt.spd)%belt.loop+belt.loop)%belt.loop;
const gaps=()=>{const p=cars().map(phase).sort((a,b)=>a-b);return p.map((v,i)=>(p[(i+1)%p.length]-v+belt.loop)%belt.loop)};
const step=s=>{for(let t=0;t<s;t+=1/60)G.beltPos(1/60)};
// No gap: spacing stays put (only belt motion).
const bo0=cars().map(b=>b.bo);step(2);
ok(cars().every((b,i)=>Math.abs(b.bo-bo0[i])<1e-9),'no gap, no catch-up movement');
// Remove a middle car: gap behind front cluster must close.
const sorted=cars().slice().sort((a,b)=>phase(a)-phase(b));
sorted[4].st='gone';
const before=Math.max(...gaps());
step(3);
const after=gaps().sort((a,b)=>a-b),small=after.slice(0,-1); // largest gap is the tunnel stretch
ok(before>belt.gap*1.9,'departed car left a double gap ('+before.toFixed(2)+')');
ok(small.every(g=>Math.abs(g-belt.gap)<0.05),'gap closed to normal spacing '+small.map(g=>g.toFixed(2)).join(','));
ok(belt.spd===1.5,'belt speed still 1.5 after closing');
// Remove several incl. wrap-adjacent, ensure no overlap/overtake.
cars().slice(0,3).forEach(b=>b.st='gone');step(5);
const g2=gaps().sort((a,b)=>a-b).slice(0,-1);
ok(g2.every(g=>g>belt.gap-0.05),'no overlap/overtake after multi-remove '+g2.map(g=>g.toFixed(2)).join(','));
ok(cars().length===4,'remaining belt cars intact');
// Progress untouched by belt motion.
ok(G.save.level===11,'progress/save untouched');
console.log(fails?fails+' FAILURES':'all belt-gap tests passed');
process.exit(fails?1:0);
