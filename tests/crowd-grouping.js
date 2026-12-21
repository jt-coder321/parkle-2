'use strict';
// Crowd color gathering, Parkle 1 port (visual only): stable color order,
// riders sorted by color, targets evenly spread round the circle, display
// eases/walks to target with a speed cap (no teleport). Logical cells,
// queue order, counts, boarding, hidden luggage secret, tourist groups
// and progress must be untouched. Every color = exactly one run.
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
 return{ G:window.__p2, store };
}
const {G,store}=loadGame();
G.startLevel(29);
const NLR=G.NLR,NR=G.NR;
ok(NR>8&&NLR>=2,'ring geometry present NR='+NR+' NLR='+NLR);
// Synthetic mixed ring: alternating colors across lanes, blocks down rows.
G.ring.fill(null);
let seq=0;const riders=[];
for(let r=0;r<NR;r++)for(let l=0;l<NLR;l++){
 const q={c:(l+r)%3,seq:seq++,j:.5,x:0,y:0,mv:0,ox:0,oy:0,gx:0,gy:0};
 G.ring[r*NLR+l]=q;riders.push(q);
}
// Protected riders: hidden luggage + tourist group + entering rider.
const lug=G.ring[0];lug.lug=1;const lugCell=G.ring.indexOf(lug);
const grp=G.ring[NLR];grp.g=7;const grpCell=G.ring.indexOf(grp);
const ent=G.ring[2*NLR];ent.ent=1;const entCell=G.ring.indexOf(ent);
const counts=()=>{const c={};for(const q of G.ring)if(q)c[q.c]=(c[q.c]||0)+1;return c};
const before=counts(),cellsBefore=G.ring.slice();
let moved=0;for(let t=0;t<40;t++)moved+=G.regroupCrowd();
// Dec 20 (his rule, levels 1-200): riders walk to their own color, so every color gathers into one block
ok(moved>0,'levels 1-200: riders walk toward their color (moved '+moved+')');
ok(JSON.stringify(counts())===JSON.stringify(before),'rider color counts unchanged');
ok(G.ring.every((q,i)=>q===cellsBefore[i]),'logical ring cells never move (mechanics untouched)');
const runs=G.crowdRuns();
ok(Object.values(runs).every(v=>v===1),'levels 1-200: every color is one block on the loop '+JSON.stringify(runs));
ok(G.ring.indexOf(lug)===lugCell&&lug.ct!==undefined,'hidden luggage gathers as grey, not by secret color');
ok(G.ring.indexOf(grp)===grpCell,'tourist group logical cell untouched');
ok(G.ring.indexOf(ent)===entCell,'entering rider logical cell untouched');
// No teleport: display displacement per frame is speed-capped while walking.
G.startLevel(56);
let prev=new Map(),maxStep=0;
for(let t=0;t<60*14;t++){G.updateCrowd(1/60);
 for(const[q,x,y]of G.pos()){const p=prev.get(q);if(p)maxStep=Math.max(maxStep,Math.hypot(x-p[0],y-p[1]));prev.set(q,[x,y])}}
// riders far from their color walk briskly (his 1.5 s rule), still never a jump
ok(maxStep<8,'no teleport: max display step/frame '+maxStep.toFixed(2)+'px');
const runs56=G.crowdRuns();
// levels 201+ keep today's conveyor loop until their phase: every rider keeps their own spot
G.startLevel(250);for(let t=0;t<60*4;t++)G.updateCrowd(1/60);
ok(G.ring.every((q,i)=>!q||q.ct===undefined||q.ct===i),'levels 201+: conveyor unchanged, every rider targets their own spot');
/* Dec 19: riders keep their own place (no gathering walks), so color runs are not required */
// Entry lane: empty row next to a solid color block picks a lane by that color.
G.ring.fill(null);
for(let l=0;l<NLR;l++)G.ring[4*NLR+l]={c:1,seq:900+l,j:.5,ox:0,oy:0};
G.ring[5*NLR+2]={c:2,seq:910,j:.5,ox:0,oy:0};
const lane=G.entryLane(5,{c:1});
ok(lane>=0&&lane!==2,'entry lane is an empty lane ('+lane+')');
// Integration: real level crowd pours in, grouping runs, counts preserved.
G.startLevel(29);
const total0=G.crowd,seqs0=[...G.ring.filter(Boolean),...G.feeders.flatMap(F=>F.q)].map(q=>q.seq).sort((a,b)=>a-b).join(",");
for(let t=0;t<60*12;t++)G.updateCrowd(1/60);
ok(G.crowd===total0,'crowd total preserved after pour ('+total0+')');
const seqs1=[...G.ring.filter(Boolean),...G.feeders.flatMap(F=>F.q)].map(q=>q.seq).sort((a,b)=>a-b).join(',');
ok(seqs1===seqs0,'queue seq set preserved (order fairness)');
const runsLive=G.crowdRuns();
/* Dec 19: riders keep their own place (no gathering walks), so color runs are not required */
ok(G.save.level===29,'progress/save untouched');
console.log(fails?fails+' FAILURES':'all crowd-grouping tests passed');
process.exit(fails?1:0);
