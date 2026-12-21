'use strict';
// People exit through the designated opening at the bottom: ring display
// movement follows the oval track (arc + lane, never a chord across the
// island), and a boarding rider walks the track to the bottom gate, then
// the footpath to the bay. Only rush (every remaining vehicle parked, no
// car left to select) may cut straight to the vehicle. Mechanics, counts,
// queue order, grouping, people design, HUD and progress are untouched.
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
 global.rush=false;
 eval(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 return window.__p2;
}
const G=loadGame();
G.startLevel(56);
const L=G.L,RT=G.NR*11.4; // approx; exact arc checks use arcProject below
ok(L.gateY>L.ocy,'bottom gate is below loop centre gateY='+L.gateY.toFixed(1)+' ocy='+L.ocy.toFixed(1));
// Pour the crowd in and gather: display stays on the track band, no chord
// across the island, no teleport step.
let prev=new Map(),maxStep=0,offTrack=0,checked=0;
for(let t=0;t<60*14;t++){G.updateCrowd(1/60);
 for(const q of G.ring){if(!q||q.ent||q.iw||q.dx===undefined)continue; // q.iw: still marching down the road at the level start
  const[,dl]=G.arcProject(q.dx,q.dy);checked++;
  if(Math.abs(dl)>34)offTrack++;
  const p=prev.get(q);if(p)maxStep=Math.max(maxStep,Math.hypot(q.dx-p[0],q.dy-p[1]));prev.set(q,[q.dx,q.dy])}}
ok(checked>1000,'display positions checked ('+checked+')');
ok(offTrack===0,'ring display always on track band, never across island (off='+offTrack+')');
ok(maxStep<6,'no teleport: max display step/frame '+maxStep.toFixed(2)+'px');
const runs=G.crowdRuns();
// conveyor (Dec 20): color blocks come from road order, riders are not re-sorted, so a color may show in several blocks
ok(G.ring.every((q,i)=>!q||q.ct===undefined||q.ct===i),'conveyor: riders keep their own spot '+JSON.stringify(runs));
// Exit route from the top of the loop: must walk the arc to the bottom
// gate before heading to the bay.
const bus={slot:2,res:0,load:0,cap:8,color:0,id:999};
for(const frac of[0,.25,.5,.75]){
 const ds=L.sG+frac*RT,dl=0,[x,y]=G.arcXY(ds,dl);
 const q={c:0,j:.5,ds,dl,dx:x,dy:y};
 G.rush=false;
 const pts=G.exitRoutePts(q,x,y,bus);
 const gi=pts.findIndex(p=>Math.hypot(p[0]-L.gateX,p[1]-L.gateY)<1.5);
 ok(gi>0,'exit from arc frac '+frac+' passes bottom gate (point '+gi+'/'+pts.length+')');
 ok(gi<pts.length-2,'gate comes before bay approach frac '+frac);
 let band=true;for(let i=0;i<gi;i++){const[,pdl]=G.arcProject(pts[i][0],pts[i][1]);if(Math.abs(pdl)>34)band=false}
 ok(band,'exit arc stays on track band frac '+frac);
 const inside=pts.slice(0,gi).some(p=>Math.hypot(p[0]-L.ocx,(p[1]-L.ocy)*1.8)<L.ory-20);
 ok(!inside,'exit never crosses island frac '+frac);
}
// release() integration: jumper route goes through the gate, flagged gate.
G.rush=false;
const[x0,y0]=G.arcXY(L.sG+RT/2,0);
G.release({c:0,j:.5,ds:L.sG+RT/2,dl:0,dx:x0,dy:y0},x0,y0,bus);
const j=G.jumpers[G.jumpers.length-1];
ok(j&&j.gate===true,'release jumper uses bottom gate');
const gd=Math.min(...j.rt.pts.map(p=>Math.hypot(p[0]-L.gateX,p[1]-L.gateY)));ok(gd<2,'jumper route includes bottom gate point (closest '+gd.toFixed(2)+'px)');
// Rush exception: no car left to select may cut straight to the vehicle.
G.rush=true;
const ptsR=G.exitRoutePts({c:0,j:.5,ds:L.sG+RT/2,dl:0},x0,y0,bus);
const skips=!ptsR.some(p=>Math.hypot(p[0]-L.gateX,p[1]-L.gateY)<1.5);
if(G.lv.n<=200)ok(!skips,'levels 1-200 keep the gate even in a rush (no cut across the island)');else ok(skips,'rush exception may skip gate');
G.rush=false;
ok(G.save.level===56,'progress/save untouched');
console.log(fails?fails+' FAILURES':'all people-exit tests passed');
process.exit(fails?1:0);
