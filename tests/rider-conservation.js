// Riders are never deleted (Jan 1, 2027). On level 264 a player's loop shrank
// when the game screen changed size mid-level, and remapRing threw away every
// rider who no longer fit, so parked cars waited for riders that no longer
// existed. This test plays real levels while it resizes the screen, uses every
// booster and buys Continue, and checks after every step that, for every color,
// the riders still in the game (loop, lines, walking to a car, waves still to
// come) equal the seats still empty in the vehicles that have not left.
// It also checks that the rider safety net stays silent when nothing is lost.
// Usage: node tests/rider-conservation.js
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,offsetWidth:1,addEventListener:noop,set onclick(f){},querySelector:()=>({focus:noop}),querySelectorAll:()=>[],hidden:false,innerHTML:'',textContent:'',appendChild:noop,remove:noop,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop,style:{}},documentElement:{style:{setProperty:noop}},querySelectorAll:()=>[],querySelector:()=>null};
global.window=global;global.matchMedia=()=>({matches:false});const LS={};global.localStorage={getItem:k=>LS[k]??null,setItem:(k,v)=>{LS[k]=String(v)},removeItem:k=>{delete LS[k]}};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{if(t==='error')global.__err=f};
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};
global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+(ms||0),f]);return timers.length};global.clearTimeout=noop;global.setInterval=()=>0;global.clearInterval=noop;
global.fetch=()=>Promise.reject(new Error('offline'));
let seed=12345;Math.random=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
(0,eval)(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);try{x[1]()}catch(e){}}}}
let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)bad++};

// Riders still in the game and seats still empty, per color. Only checked
// while no wave car is still to arrive (wave riders are keyed by car).
function ledger(){
 if(G.buses.some(b=>b.st==='wave')||(G.DROPS&&G.DROPS.length))return null;
 const R={},S={},add=(m,c,k)=>{m[c]=(m[c]||0)+k};
 for(const q of G.ring)if(q)add(R,q.c,1);
 for(const F of G.feeders)for(const q of F.q)add(R,q.c,1);
 for(const j of G.jumpers)if(!j.done)add(R,j.c,1);
 for(const b of G.buses){if(b.st==='gone'||b.st==='leave')continue;
  if(b.sc!==undefined){add(S,b.color,b.cap/2-((b.load||0)-(b.load2||0)));add(S,b.sc,b.cap/2-(b.load2||0))}
  else add(S,b.color,b.cap-(b.load||0))}
 const diff=[];for(const c of new Set([...Object.keys(R),...Object.keys(S)]))if((R[c]||0)!==(S[c]||0))diff.push(c+': '+(S[c]||0)+' seats, '+(R[c]||0)+' riders');
 return diff}

const SIZES=[[960,412],[412,500],[1000,600],[360,640],[832,750]];
function resize(w,h){global.innerWidth=w;global.innerHeight=h;globalThis.layout()}
const tapOK=b=>(b.st==='lot'||b.st==='belt')&&!b.bump&&!(b.drv>0)&&!(b.drvT>0)&&!b.dropWait&&G.canTap(b)&&(b.tan!==undefined?!!(G.tandemGo(b)||{}).a:G.bayFree(b));

function play(n,fork,s,opts){
 seed=1000+s*7919;G.save.coins=99999;G.save.max=Math.max(G.save.max||1,n);
 G.save.fork.choices={};if(fork&&n>10)G.save.fork.choices[11+Math.floor((n-11)/10)*10]=fork;
 G.save.anaQ=[];G.startLevel(n);step(2000);
 let rs=s*31337;const rnd=()=>{rs=(rs*1103515245+12345)&0x7fffffff;return rs/0x7fffffff};
 let first=null,conts=0,resizes=0;
 for(let t=0;t<2400;t++){
  if(G.state==='lost'&&opts.cont&&conts<2){conts++;step(3000);G.continueSpot()}
  if(G.state!=='play')break;
  if(opts.resize&&t%40===15){const [w,h]=SIZES[(t/40|0)%SIZES.length];resize(w,h);resizes++}
  if(opts.resize&&t%40===25)resize(412,915);
  step(100);
  const d=ledger();if(d&&d.length&&!first)first='t='+(t/10).toFixed(1)+'s '+d.join('; ');
  if(t%3===0){const c=G.buses.filter(tapOK),r=rnd();
   if(opts.boost&&r<0.05){const k=Math.floor(rnd()*4);
    if(k===0){globalThis.slotTap(0);const c2=G.buses.filter(b=>b.st==='lot'&&!b.bump&&!(b.drv>0)&&G.canTap(b));if(c2.length)G.busTap(c2[Math.floor(rnd()*c2.length)].id)}
    else if(k===2){const tg=G.pullTargets();if(tg.length)G.applyPull(tg[0])}
    else G.boost(k)}
   else if(c.length&&r<0.5)G.busTap(c[Math.floor(rnd()*c.length)].id)}}
 const fixes=(G.save.anaQ||[]).filter(e=>e.event==='rider_fix').length;
 resize(412,915);
 return{first,fixes,state:G.state,resizes}}

// A: the Jan 1 bug itself. A full loop on level 264 keeps every rider when the
// screen turns sideways and back.
{seed=1;G.save.max=264;G.save.fork.choices={261:'ferry-pier-dawn'};G.startLevel(264);step(4000);
 const total=()=>G.ring.filter(Boolean).length+G.feeders.reduce((a,F)=>a+F.q.length,0);
 const before=total(),full=G.ring.filter(Boolean).length;
 resize(960,412);step(300);const mid=total();resize(412,915);step(300);
 ok(full>=G.ring.length-2,'level 264 loop is full before the resize ('+full+'/'+G.ring.length+')');
 ok(mid===before,'turning the screen sideways keeps all '+before+' riders (now '+mid+')');
 ok(total()===before,'turning it back keeps all '+before+' riders (now '+total()+')');
 const d=ledger();ok(d&&!d.length,'riders still match empty seats for every color'+(d&&d.length?' ('+d.join('; ')+')':''))}

// B: resize storms, every booster and Continue across boards with waves,
// heavy buses, split cars and tandems. Riders must match seats at every step,
// and the safety net must never need to act.
const CASES=[[264,'ferry-pier-dawn'],[264,null],[263,'signal-yards-dawn'],[265,'old-town-dawn'],[240,null],[228,'ferry-pier-dawn'],[160,null],[438,null]];
for(const [n,fork] of CASES)for(const s of [1,2]){
 const r=play(n,fork,s,{resize:true,boost:true,cont:true});
 ok(!r.first,'level '+n+' '+(fork||'default')+' run '+s+': riders match seats through '+r.resizes+' resizes, boosters and Continue ('+r.state+')'+(r.first?' first gap '+r.first:''));
 ok(r.fixes===0,'level '+n+' '+(fork||'default')+' run '+s+': safety net stays silent');}

console.log(bad?bad+' failed':'all passed');process.exit(bad?1:0);
