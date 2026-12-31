// No-progress breaker (Dec 30, 2026). Four proofs:
//  A. Level 238's sealed-ring soft-lock, reproduced by following the
//     solver's winning order live (13, 11, 16, 1 park; 13 and 1 fill and
//     depart; the ring seals 48/48 in colors {3,4,8} while the parked
//     buses 11 (color 0) and 16 (color 5) can only be served from the
//     feeder lines): the breaker must fire on its own after its window
//     and the level must then play through to a win.
//  B. A normal level played cleanly with the game's own hint solver:
//     the breaker must never fire, and its escalation never arms.
//  C. A mathematically dead board (crowd waiting, bays empty, only
//     lot cars whose color no waiting rider has — Tin's bb504d
//     screenshot state): idled, it must end in the designed loss via
//     the breaker's escalation, never freeze in play forever.
//  D. An idle board whose crowd CAN be served: after two windows the
//     breaker auto-sends the best matching car and play resumes.
// Usage: node tests/breaker.js
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{if(t==='error')global.__err=f};
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
global.navigator={};global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8').replace('const SKIP_LEVELS={238:true}', 'const SKIP_LEVELS={}'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
let bad=0;const ok=(c,m)=>{console.log((c?'ok  ':'FAIL')+' '+m);if(!c)bad++};

// ---------- A: level 238 sealed ring ----------
G.g3=null;G.startLevel(238);
const order=[13,11,16,1,8,17,14,5,12,3,9,6,2,10,18,7,0,4,15];
let oi=0,frozen=0,lastCrowd=-1,sameN=0;
for(let s=0;s<300&&frozen<1;s+=.25){step(250);
 if(oi<4){const b=G.buses[order[oi]];if(b&&G.canTap(b)){G.busTap(b.id);oi++}}
 const c=G.crowd;
 if(c===lastCrowd&&G.ringN===G.ring.length)sameN++;else sameN=0;
 lastCrowd=c;if(sameN>=16)frozen=1}
ok(frozen===1,'238 reaches the frozen state (crowd '+lastCrowd+', ring '+G.ringN+'/'+G.ring.length+')');
ok(G.state==='play','level still in play (no win, no loss) while frozen');
const parked=G.slots.filter(sl=>sl.bus>=0).map(sl=>G.buses[sl.bus]).filter(b=>b&&b.st==='park');
ok(parked.length>=2,'two cars parked in the frozen state ('+parked.map(b=>b.id+':'+b.load+'/'+b.cap).join(', ')+')');
let ringCanBoard=0;for(const b of parked)for(const q of G.ring)if(q&&G.canBoard(q,b))ringCanBoard++;
ok(ringCanBoard===0,'no ring rider can board a parked car (sealed ring)');
const fires0=G.brkTest().fires;
for(let s=0;s<40&&G.brkTest().fires===fires0;s+=.25)step(250);
ok(G.brkTest().fires>fires0,'breaker fired on its own after the no-progress window');
const ringColors=new Set(G.ring.filter(Boolean).map(q=>q.c));
ok(parked.some(b=>ringColors.has(b.color)),'after the fire, the ring holds a color a parked car wants ('+[...ringColors].join(',')+')');
// play it out the way the repro's escape proof does: prefer sending the
// lot car whose color is standing on the ring, then solver order; a
// bumped tap is retried later, never blacklisted
let won=0;
for(let s=0;s<1500;s+=.5){step(500);if(G.state==='won'){won=1;break}if(G.state!=='play')break;
 const freeBay=G.slots.some((sl,i)=>i>0&&sl.open&&sl.bus<0);
 if(!freeBay)continue;
 const ringCount={};for(const q of G.ring)if(q)ringCount[q.c]=(ringCount[q.c]||0)+1;
 let pick=-1,best=-1;for(const b of G.buses)if(b&&b.st==='lot'&&G.canTap(b)&&(ringCount[b.color]||0)>best){best=ringCount[b.color]||0;pick=b.id}
 if(pick<0||best===0){pick=-1;for(const id of order){const b=G.buses[id];if(b&&b.st==='lot'&&G.canTap(b)){pick=id;break}}}
 if(pick>=0)G.busTap(pick)}
ok(won===1,'238 plays through to a win after the breaker (state '+G.state+', crowd '+G.crowd+')');

// ---------- B: a clean level never trips it ----------
const firesA=G.brkTest().fires;
G.startLevel(3);
let wonB=0;
for(let s=0;s<900;s+=.25){step(250);if(G.state==='won'){wonB=1;break}if(G.state!=='play')break;
 if(s%1===0){let acted=0;try{const h=G.solveReliefHint();if(h&&h.status==='safe'&&G.buses[h.id]&&G.canTap(G.buses[h.id])){G.busTap(h.id);acted=1}}catch(e){}
  if(!acted)for(const b of G.buses)if(b&&G.canTap(b)){G.busTap(b.id);break}}}
ok(wonB===1,'level 3 played clean to a win (state '+G.state+')');
ok(G.brkTest().fires===firesA,'breaker never fired on the clean level');
ok(G.brkTest().stage===0,'breaker escalation never armed on the clean level');

// ---------- C: a dead board ends as a loss, never an eternal freeze ----------
// The direct color check must end impossible boards before escalation.
G.startLevel(238);
const usedC=new Set();for(const q of G.ring)if(q)usedC.add(q.c);for(const F of G.feeders)for(const q of F.q)usedC.add(q.c);
let ncC=0;while(usedC.has(ncC))ncC++;
for(const b of G.buses)if(b)b.color=ncC;
ok(G.state==='play'&&G.crowd>0,'dead board sits in play with the crowd waiting (crowd '+G.crowd+')');
step(5000);
ok(G.state==='lost'&&G.brkTest().sends===0,'no remaining color: normal loss within five seconds');

// Keep the 75s gate independent. A permanently locked matching bus
// defeats the color proof but cannot be sent, even by the breaker.
G.startLevel(238);
const real=G.buses[0].color,colors=new Set(G.buses.map(b=>b.color));
let absent=0;while(colors.has(absent))absent++;
for(const b of G.buses)b.color=absent;
G.buses[0].color=real;G.buses[0].lock=999;
let lostAt=-1;
for(let s=0;s<280;s+=1){step(1000);if(G.state==='lost'){lostAt=s;break}if(G.state!=='play')break}
ok(lostAt>=40,'dead board ends in the designed loss instead of freezing (lost after '+(lostAt+1)+' s of idling; a quick checkEnd loss would land in ~3 s)');
ok(G.brkTest().sends===0,'no auto-send was possible on the dead board (only matching car locked)');

// ---------- D: an idle board with a usable car gets an auto-send ----------
G.startLevel(3);
let sentAt=-1;
for(let s=0;s<150;s+=1){step(1000);if(G.brkTest().sends>0){sentAt=s;break}if(G.state!=='play')break}
ok(sentAt>=25,'idle level 3: the breaker auto-sent a car the crowd can board (after '+(sentAt+1)+' s, never before two full windows)');
ok(G.state==='play','idle level 3 still in play after the auto-send');
let boarded=false;
for(let s=0;s<60;s+=1){step(1000);if(G.buses.some(b=>b&&(b.load||0)>0)){boarded=true;break}}
ok(boarded,'after the auto-send, riders board (the level is moving again)');
console.log(bad?bad+' FAILURE(S)':'BREAKER OK');
process.exit(bad?1:0);
