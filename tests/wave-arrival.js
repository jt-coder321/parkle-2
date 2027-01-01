// Wave arrivals + bus drop-off (Dec 23, his call): a long coach brings
// wave riders in along the south lane to the blue pad, riders join the
// very back of their own queue line (never more than the car holds,
// never straight onto the loop while walking), the coach exits left,
// then the car parks on a route avoiding parked cars/bays/queue/crowd
// or pops in place if its spot is enclosed. Presentation only:
// generation, wt, rider cap/color/group/feeder and queue order unchanged.
const fs=require('fs');
const g2=fs.readFileSync('src/p_game2.js','utf8');
const end=fs.readFileSync('src/p_endless.js','utf8');
const veh=fs.readFileSync('src/p_veh.js','utf8');
const d3=fs.readFileSync('src/p_3d.js','utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
ok(/dropQueue\(b,rid,false\)/.test(g2),'campaign wave arrival queues a drop-off bus');
ok(g2.includes('slice(0,b.cap)'),'riders out of a wave car are hard-capped at its capacity');
ok(end.includes('F.q.push(q)'),'drop riders join the very back of the line');
ok(!g2.includes('F.q.splice(i,0,q)'),'wave riders are no longer inserted mid-line by old seq');
const frontPickBody=g2.slice(g2.indexOf('function frontPick0b('),g2.indexOf('function release('));
ok(/if\(q\.wk!==undefined\)continue;/.test(frontPickBody)&&frontPickBody.indexOf('if(q.wk!==undefined)continue;')<frontPickBody.indexOf('best=q'), 'front picker excludes walking wave riders before selecting a rider; comment text is not the contract');
ok(/phase===-1/.test(end)&&/dropLaneClear/.test(end),'bus waits for a clear south lane (no head-on with departures)');
ok(/const LANE_X=175\.5/.test(end)&&end.includes('stopX:END.on?DROP_X:LANE_X'),'campaign BUS LANE anchor x175.5: dropQueue stopX is END.on?DROP_X:LANE_X');
ok(/const DROP_X=343/.test(end)&&end.includes('busLanePaint(DROP_X,L.laneY+5,76,24,bright)'),'endless pad stays at DROP_X=343: busLanePaint(DROP_X,L.laneY+5,76,24,bright)');
ok(end.includes('busLanePaint(LANE_X,L.laneY+.5,88,23,bright)')&&!end.includes('rgba(58,132,240'),'campaign BUS LANE marking painted at the anchor, blue pad gone');
ok(/campArrivalRoute/.test(end)&&/DROP_STATS\.fallback\+\+/.test(end),'car parks via avoiding route, enclosed spot pops in place (counted)');
ok(/y-ey<L\.laneY-12/.test(end),'arrival route body never rises over bays/queue/crowd');
ok(/b\.dropBus/.test(veh)&&/window row/.test(veh)&&/cream roof/.test(veh)&&/double door/.test(veh),
 'flat coach: bold window row, cream roof, double door (unmistakably a bus)');
ok(/kind===99/.test(d3)&&/drop-off coach/.test(d3),'3D coach mesh: long slab, window row, roof pod, double door');
ok(!veh.slice(veh.indexOf('if(b.dropBus)'),veh.indexOf('if(cap>=40)')).includes('fillText'),'no words on the bus');
ok(/DROPS\.length>0\|\|buses\.some\(b=>b\.st==='drive'\|\|b\.st==='back'\|\|b\.drv>0\|\|b\.dropWait/.test(g2),
 'checkEnd busy while a bus is arriving');
ok(/const busy=DROPS\.length>0/.test(g2),'relief hint guard: busy during drop-off');
ok(/🚌 \+'\+DROPS\.length/.test(g2),'reuses #wave pill for bus count, no new HUD');
ok(!/save\.[a-zA-Z]*[Dd]rop|save\.bus/.test(end+g2),'no new save field for the bus');
// generation census 100-500: every wave car's rider count equals its
// capacity exactly, colors match the car, wt present
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,offsetWidth:1,addEventListener:noop,set onclick(f){},querySelector:()=>({focus:noop}),querySelectorAll:()=>[],hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop,style:{}},documentElement:{style:{setProperty:noop}},querySelectorAll:()=>[],querySelector:()=>null};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop,removeItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;
global.requestAnimationFrame=()=>{};global.performance={now:()=>0};global.navigator={};global.setTimeout=()=>0;global.clearTimeout=noop;global.setInterval=()=>0;global.clearInterval=noop;
global.__noPresim=true;
eval(fs.readFileSync('tests/game.js','utf8'));
const G=window.__p2;
let censusCars=0,censusBad=0;
for(let n=100;n<=500;n+=10){const lv=G.genLevel(n),cnt={},colOk={}; // sampled census: full 401-level gen exceeds quick-suite budget
 for(const q of lv.queue)if(q.wv!==undefined){cnt[q.wv]=(cnt[q.wv]||0)+1;
  const car=lv.buses.find(b=>b.id===q.wv);if(!car||q.c!==car.color)colOk[q.wv]=false}
 for(const b of lv.buses.filter(x=>x.wt)){censusCars++;
  if((cnt[b.id]||0)!==b.cap||colOk[b.id]===false||!(b.wt>0))censusBad++}}
ok(censusCars>0&&censusBad===0,'census sampled 100-500 step10: '+censusCars+' wave cars, riders=cap, color matches, wt set ('+censusBad+' bad)');
// behavioral: force a wave arrival on L100 and drive the bus by hand
G.startLevel(100);
const wave=G.buses.filter(b=>b.st==='wave').sort((a,b)=>a.wt-b.wt)[0];
ok(!!wave,'L100 has a wave car');
wave.wt=0;
// clear whatever sits in its spot (as departures would have)
for(const[x,y]of G.cellsOf(wave)){const id=G.occ[y*G.lv.cols+x];
 if(id>=0&&id<10000){const o=G.buses[id];if(o&&o.st==='lot'){G.cellsOf(o).forEach(([a,c])=>{if(G.occ[c*G.lv.cols+a]===o.id)G.occ[c*G.lv.cols+a]=-1});o.st='gone'}}}
const qBefore=G.feeders.reduce((a,F)=>a+F.q.length,0);
const crowdBefore=G.crowd;
G.waveTick();
ok(G.DROPS.length===1&&wave.dropWait===1&&wave.st==='lot','wave spot reserved, car waits off-board for the bus');
ok(G.crowd===crowdBefore,'riders still counted in crowd while bus arrives');
ok(G.solveReliefHint().status==='busy','hint guard busy during bus arrival');
for(let i=0;i<30&&G.DROPS.length&&G.DROPS[0].phase<1;i++)G.dropTick(0.1); // coach drives 452->175.5, longer than the old 343 run
ok(G.DROPS[0].phase===1&&Math.abs(G.DROPS[0].x-175.5)<2,'bus stops at campaign BUS LANE anchor x175.5 on south lane');
const qAfter=G.feeders.reduce((a,F)=>a+F.q.length,0);
ok(qAfter-qBefore===wave.cap,'riders exit at pad: exactly cap ('+wave.cap+') to back of queue');
const walkers=G.feeders.flatMap(F=>F.q).filter(q=>q.wk!==undefined);
ok(walkers.length===wave.cap&&walkers.every(q=>q.c===wave.color),'walkers are the car color, walking to line back');
const seqs=walkers.map(q=>q.seq);
ok(seqs.every((v,i)=>i===0||v>seqs[i-1]),'rider queue order preserved (seq increasing)');
for(let i=0;i<30&&G.DROPS.length;i++)G.dropTick(0.1);
ok(G.DROPS.length===0&&!wave.dropWait,'bus exits left, car released to park');
if(wave.drvRt){
 const[bl,bw]=G.vehDrawSize(wave,...G.arrowTest().boardSize(wave));
 const obs=G.dropObstacles(wave);
 const revIdx=wave.drvRt.revFrom!==undefined?wave.drvRt.len.findIndex(v=>v>=wave.drvRt.revFrom):-1;
 ok(G.dropPathClear(wave.drvRt.pts,bl,bw,obs,0.5,revIdx,G.arrowTest().hAng(wave)+(wave.jit||0)),
  'car route clear of parked cars/garages/barriers and below south lane');
 ok(G.DROP_STATS.routed>=1,'routed arrival counted');
}else{
 ok(wave.drv===0&&G.DROP_STATS.fallback>=1,'enclosed spot: pop-in fallback counted, no driving over cars');
}
ok(G.state==='play','still playing after drop-off');
console.log(fail?fail+' failed':'all passed');process.exit(fail?1:0);
