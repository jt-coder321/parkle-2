// Loop lanes (his rule, Dec 21: "people cutting across diagonally in the loop"). Plays each level, tapping a free
// vehicle every 1.5 s, and follows every settled rider on the loop. A rider may change lane only while walking past
// others to its color (inside edge) or while stepping onto the loop; otherwise it must keep its lane, so a sideways
// move of more than LANEK x the lane width within WIN seconds counts as cutting across. Fails above MAXCUT per level.
// Also fails if any rider on or stepping onto the loop is drawn inside the grass island, or a rider's route from the loop
// to a car crosses it (a shortcut across the loop).
// Usage: node tests/loop-lanes.js   (LV=12,23,43,157 SECS=25 LANEK=.6 WIN=.5 MAXCUT=0)
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:noop,set onclick(f){},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const els={};global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};global.navigator={};const timers=[];
global.setTimeout=(f,ms)=>{timers.push([T+(ms||0),f])};global.clearTimeout=noop;
let seed=12345;Math.random=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));const G=window.__p2;
function tick(){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);try{x[1]()}catch(e){}}}
const E=k=>process.env[k],LV=(E('LV')||'12,23,43,157').split(',').map(Number),SECS=+(E('SECS')||60),LANEK=+(E('LANEK')||.6),WIN=+(E('WIN')||.5),MAXCUT=+(E('MAXCUT')||0);
let bad=0;
// inside the grass island: the loop's inner edge is an oval laneMax+5 px inside the loop's centre line
const inIsland=(x,y)=>{const L=G.L,h=G.laneMax()+5,ax=L.orx-h,ay=L.ory-h;if(ax<=0||ay<=0)return false;const u=(x-L.ocx)/ax,v=(y-L.ocy)/ay;return u*u+v*v<.92};
for(const n of LV){G.startLevel(n);let tap=0,cuts=0,across=0;const acrossWho=new Set();const hist=new Map(),W=Math.round(WIN*60),lane=11.6,who=new Set();
 for(let f=0;f<SECS*60&&G.state==='play';f++){tick();if((tap+=16)>=1500){tap=0;const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b&&G.freeSlot()>=0)G.busTap(b.id)}
  for(const q of G.ring){if(q&&q.dx!==undefined&&!q.iw&&inIsland(q.dx,q.dy)){across++;acrossWho.add(q)}}
  // riders walking from the loop to a car: their whole route must stay off the grass island
  for(const j of G.jumpers){if(j.__chk)continue;j.__chk=1;const P=j.rt.pts;
   // and it leaves the loop only through the opening at the bottom (no straight line over the grass to the car)
   if(!(G.lv.feats&&G.lv.feats.gates)&&!P.some(p=>Math.hypot(p[0]-G.L.gateX,p[1]-G.L.gateY)<2)){across++;acrossWho.add(j);continue}for(let k=1;k<P.length;k++){let hit=false;for(let u=0;u<=1;u+=.1){const x=P[k-1][0]+(P[k][0]-P[k-1][0])*u,y=P[k-1][1]+(P[k][1]-P[k-1][1])*u;if(inIsland(x,y)){hit=true;break}}if(hit){across++;acrossWho.add(j);break}}}
  for(const q of G.ring){if(!q)continue;let h=hist.get(q);if(!h){h=[];hist.set(q,h)}
   if(q.ent||q.iw||q.dl===undefined||q.edge||(q.walk&&q.edge===undefined)){h.length=0;continue} // the walker passing others on the inside edge is the one allowed lane change
   h.push(q.dl);if(h.length>W)h.shift();const mn=Math.min(...h),mx=Math.max(...h);if(mx-mn>lane*LANEK){cuts++;who.add(q);h.length=0}}}
 const ok=who.size<=MAXCUT&&acrossWho.size===0;if(!ok)bad++;
 console.log((ok?'ok   ':'FAIL ')+'L'+n+': riders who cut across lanes (other than a walker passing on the inside edge): '+who.size+' ('+cuts+' times); riders crossing the grass or leaving the loop away from the opening: '+acrossWho.size);}
console.log(bad?bad+' level(s) with riders cutting across lanes':'loop lanes all passed');process.exit(bad?1:0);
