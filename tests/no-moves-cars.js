// No-moves end + late spot (40), calmer cars, wave riders capped at car capacity and joining the very back of the queue.
// Usage: node tests/no-moves-cars.js   (run from repo root; needs tests/game.js built)
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
global.navigator={};global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));
const G=window.__p2;let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
// wave rider counts never exceed the car's seats, across sampled wave levels
let capBad=0,waveCars=0;
for(let n=100;n<=1000;n+=37){const lv=G.genLevel(n),cnt={};for(const q of lv.queue)if(q.wv!==undefined)cnt[q.wv]=(cnt[q.wv]||0)+1;
 for(const b of lv.buses)if(b.wt){waveCars++;if((cnt[b.id]||0)>b.cap)capBad++}}
ok(waveCars>0&&capBad===0,'wave riders <= car capacity ('+waveCars+' wave cars sampled, '+capBad+' over)');
// exiting riders append to the very back of their queue
G.startLevel(150);step(2500);
const wb=G.buses.find(b=>b.st==='wave');
ok(!!wb,'level 150 has a wave car');
if(wb){const before=G.feeders.map(F=>F.q.length),maxSeq=Math.max(0,...G.feeders.flatMap(F=>F.q.map(q=>q.seq)));
 wb.wt=0;for(const[x,y]of G.cellsOf(wb))G.occ[y*G.lv.cols+x]=-1;G.waveTick();
 const walkers=G.feeders.flatMap(F=>F.q.filter(q=>q.wk!==undefined));
 ok(wb.st==='lot'&&walkers.length>0&&walkers.length<=wb.cap,'wave car in, '+walkers.length+' riders out (cap '+wb.cap+')');
 ok(walkers.every(q=>q.seq>maxSeq),'exiting riders seq behind everyone already waiting');
 ok(G.feeders.every((F,i)=>F.q.slice(before[i]).every(q=>q.wk!==undefined)),'exiting riders are the last in their queue (very back)');
 ok(G.CAR_K<=1.15,'car drive pace calm (CAR_K='+G.CAR_K+')')}
// no crowd + vehicles left = level ends instead of idling
G.startLevel(1);step(2500);G.ring.fill(null);G.ringN=0;for(const F of G.feeders)F.q.length=0;
G.checkEnd(2);ok(G.state==='lost','no moves left ends the level (state='+G.state+')');
// faster end detection (v5.52): win does not wait for the last car to drive off
G.startLevel(1);step(2500);G.ring.fill(null);G.ringN=0;for(const F of G.feeders)F.q.length=0;
for(const b of G.buses){b.st='gone'}const last=G.buses[0];last.st='leave';last.slot=1;G.slots[1].bus=-1;
G.checkEnd(.1);ok(G.state==='play','win waits one short beat, not instant');
G.checkEnd(.2);ok(G.state==='won','win fires while last car still driving off (state='+G.state+')');
// no-crowd stuck ends in 0.35s, not 1s
G.startLevel(1);step(2500);G.ring.fill(null);G.ringN=0;for(const F of G.feeders)F.q.length=0;
G.checkEnd(.2);ok(G.state==='play','stuck not called before 0.35s');
G.checkEnd(.2);ok(G.state==='lost','stuck called at 0.35s (state='+G.state+')');
// late spot: exactly 40 coins, parked stay, inventory untouched, no double charge
G.startLevel(12);step(2500);const lockBefore=G.slots.filter(s=>s.k==='lock'&&!s.open).length;
G.coins=100;G.save.ch=G.save.ch||{};G.save.ch.spot=1;G.lose();step(2600);
ok(/No moves!/.test(els.mcard.innerHTML)&&/40/.test(els.mcard.innerHTML),'lose panel offers late spot at 40');
const parkedBefore=G.buses.filter(b=>b.st==='park').length;
ok(G.continueSpot()===true&&G.coins===60,'continueSpot charges exactly 40 (coins='+G.coins+')');
ok(G.state==='play'&&G.slots.filter(s=>s.k==='lock'&&!s.open).length===lockBefore-1,'spot opened, play resumes');
ok(G.buses.filter(b=>b.st==='park').length===parkedBefore&&G.save.ch.spot===1,'parked cars stay, Spot inventory untouched');
ok(G.continueSpot()===false&&G.coins===60,'second tap does not charge again');
// insufficient coins: no charge, stays lost
G.lose();step(2600);G.coins=10;const locks=G.slots.filter(s=>s.k==='lock'&&!s.open).length;
if(locks>0)ok(G.continueSpot()===false&&G.coins===10&&G.state==='lost','cannot afford late spot: no charge, stays lost');
console.log(fails?fails+' failing':'all no-moves/cars checks passed');process.exit(fails?1:0);
