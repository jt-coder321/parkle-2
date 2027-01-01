'use strict';
// Fill priority (J, Dec 30, 2026): when two parked cars share a color, that
// color's queue fills the FIRST-parked car completely before anyone boards
// the next same-color car. A color never splits across same-color cars
// while the earlier car still has room for the rider.
// Before the fix the boarding pass in updateCrowd iterated parking SLOTS,
// so a later arrival sitting in an earlier slot drained the queue first
// and both cars ended up part-filled.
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
const ROWT=11.4;
let seqCtr=0;
// Fresh level, empty crowd: only the cars and riders a scenario places.
function setup(){
 G.startLevel(29);
 G.ring.fill(null);G.ringN=0;for(const F of G.feeders)F.q.length=0;seqCtr=0;
}
function car(idx,color,cap,slot,pseq){
 const b=G.buses[idx];
 b.color=color;delete b.sc;delete b.slot2;b.cap=cap;b.res=0;b.res2=0;b.load=0;b.load2=0;
 b.boarded=[];b.hold=0;delete b.gNext;b.st='park';b.slot=slot;b.pseq=pseq;G.slots[slot].bus=b.id;
 return b;
}
function addRiders(color,n){
 for(let i=0;i<n;i++){const k=G.ring.indexOf(null);if(k<0)throw new Error('ring full');
  G.ring[k]={c:color,seq:seqCtr++,j:.5,x:0,y:0,mv:0,ox:0,oy:0,gx:0,gy:0,ds:0,dl:0};G.ringN++}
}
// Riders are held at the gate (this suite tests dispatch, not walking):
// every pass re-pins whoever is still waiting into the gate window.
function step(n){
 for(let t=0;t<n;t++){
  for(const q of G.ring)if(q){q.ds=G.L.sG+ROWT*2.9;q.dl=0;q.ent=0}
  G.updateCrowd(0.05);
 }
}

// (a) first car fills exactly, remainder go to the second car; the second
// arrival sits in the EARLIER slot (the old slot-order bug's home turf).
setup();
{
 const A=car(0,3,4,6,1),B=car(1,3,4,1,2),D=car(2,5,2,3,3);
 addRiders(3,6);addRiders(5,2);step(14);
 ok(A.res===4,'a: first-parked car filled completely ('+A.res+'/4)');
 ok(B.res===2,'a: remainder went to the second car only after ('+B.res+'/4)');
 ok(D.res===2,'a: a different color boards its own car unaffected ('+D.res+'/2)');
}
// (a2) exact total: both cars fill, in order.
setup();
{
 const A=car(0,3,4,6,1),B=car(1,3,4,1,2);
 addRiders(3,8);step(14);
 ok(A.res===4&&B.res===4,'a2: exact queue fills both cars ('+A.res+','+B.res+')');
}
// (b) queue shorter than the first car's seats: second car gets nobody.
setup();
{
 const A=car(0,3,4,6,1),B=car(1,3,4,1,2);
 addRiders(3,3);step(14);
 ok(A.res===3,'b: all riders went to the first car ('+A.res+'/4)');
 ok(B.res===0,'b: second car got nobody, no split ('+B.res+'/4)');
}
// (c) three same-color cars: the fill walks the arrival order.
setup();
{
 const A=car(0,3,3,6,1),B=car(1,3,3,2,2),C2=car(2,3,3,4,3);
 addRiders(3,7);step(16);
 ok(A.res===3&&B.res===3&&C2.res===1,'c: three cars fill in arrival order 3/3/1 (got '+A.res+'/'+B.res+'/'+C2.res+')');
}
// (d) first car departs mid-boarding: the queue consolidates onto the next
// car, and a car that parks after that never jumps the queue backwards.
setup();
{
 const A=car(0,3,4,6,1),B=car(1,3,4,1,2);
 addRiders(3,4);step(14);
 ok(A.res===4&&B.res===0,'d: first car filled, second still empty ('+A.res+','+B.res+')');
 A.load=4;A.st='leave';G.slots[6].bus=-1; // full car drives off, freeing its slot
 const C2=car(2,3,4,6,3); // a new same-color car parks in the freed slot
 addRiders(3,2);step(14);
 ok(B.res===2&&C2.res===0,'d: remaining queue consolidates on the next car, not the newcomer ('+B.res+','+C2.res+')');
 addRiders(3,3);step(14);
 ok(B.res===4&&C2.res===1,'d: second car fills before the newcomer gets anyone ('+B.res+','+C2.res+')');
}
// (e) L285 regression: an earlier-sequence rider in the soft priority
// band (18.24..27.36px) must not block a still-eligible rider about to
// leave the gate when the ordinary boarding cadence is not yet due.
setup();
{
 const A=car(0,3,4,6,1),B=car(1,3,4,1,2);
 addRiders(3,3);
 const [early,urgent,urgent2]=G.ring.filter(Boolean);
 early.ds=G.L.sG+ROWT*2.2;urgent.ds=G.L.sG+ROWT*3.2;urgent2.ds=G.L.sG+ROWT*3.2;
 A.gNext=1e6;B.gNext=1e6;
 G.updateCrowd(.02);
 ok(A.res===2&&G.ring.includes(early)&&!G.ring.includes(urgent)&&!G.ring.includes(urgent2),
  'e: two urgent riders board despite cooldown; earlier soft-priority rider waits');
 ok(B.res===0,'e: urgency never bypasses first-parked fill priority');
 A.gNext=undefined;
 early.ds=G.L.sG+ROWT*2.2;G.updateCrowd(.02);
 ok(A.res===3&&!G.ring.includes(early),'e: soft-priority rider boards normally when cadence is due');
}
setup();
{
 const A=car(0,3,16,6,1);A.sc=5;
 addRiders(3,2);addRiders(5,2);
 const [early,urgent,urgent2,urgent3]=G.ring.filter(Boolean);
 early.ds=G.L.sG+ROWT*2.2;
 for(const q of [urgent,urgent2,urgent3])q.ds=G.L.sG+ROWT*3.2;
 A.gNext=1e6;G.updateCrowd(.02);
 ok(A.res===3&&A.res2===2&&G.ring.includes(early)&&[urgent,urgent2,urgent3].every(q=>!G.ring.includes(q)),
  'e2: urgent riders on both halves of Split Car board, while nonurgent one waits');
}
// Unit checks on the claim itself.
setup();
{
 const A=car(0,3,4,6,1),B=car(1,3,4,1,2),order=[A,B],q={c:3};
 ok(G.fillClaimed(q,B,order)===true,'unit: rider is claimed while the earlier car has room');
 ok(G.fillClaimed(q,A,order)===false,'unit: the earliest car is never claimed against itself');
 A.res=4;
 ok(G.fillClaimed(q,B,order)===false,'unit: claim lifts once the earlier car is full');
 A.res=0;
 ok(G.fillClaimed({c:3,pull:B.id},B,order)===false,'unit: Pull (player override) is exempt from the claim');
 ok(G.fillClaimed({c:5},B,order)===false,'unit: a color the earlier car cannot take is never claimed');
}
console.log(fails?fails+' FAILURES':'all fill-priority tests passed');
process.exit(fails?1:0);
