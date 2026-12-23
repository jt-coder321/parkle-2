// BUS LANE marking (Dec 23, his call): the campaign drop-off coach no
// longer stops at a floating blue pad on the right. It stops at a fixed
// painted BUS LANE marking anchored at x175.5 on the south lane, under
// the open bays, in exactly the same spot on every level 1-500. The
// marking is road paint, not a pad: worn white segmented border, yellow
// curb line, BUS LANE lettering, painted under the crowd (dropPaint runs
// before the crowd draw; the coaches themselves are still drawn later
// by dropDraw). Endless keeps its own stop at DROP_X=343 with its own
// pad geometry. No blue pad anywhere: no rgba(58,132,240 in p_endless.
const fs=require('fs');
const end=fs.readFileSync('src/p_endless.js','utf8');
const game3=fs.readFileSync('src/p_game3.js','utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
// slice one top-level function's body out of a source file
const bodyOf=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';
 const j=src.indexOf('\nfunction ',i+sig.length);return src.slice(i,j<0?src.length:j)};
// --- anchors and stop selection (src/p_endless.js) ---
ok(/const LANE_X=175\.5;/.test(end),'campaign bus stop anchor: const LANE_X=175.5;');
ok(/const DROP_X=343;/.test(end),'endless stop stays: const DROP_X=343;');
ok(end.includes('stopX:END.on?DROP_X:LANE_X'),'dropQueue stopX is END.on?DROP_X:LANE_X (endless DROP_X, campaign LANE_X)');
// --- busLanePaint: the marking itself ---
const blp=bodyOf(end,'busLanePaint(cx,cy,w,h,bright)');
ok(!!blp,'busLanePaint(cx,cy,w,h,bright) is defined');
ok(/246,247,242/.test(blp)&&blp.includes('127.1'),'busLanePaint draws a worn white segmented border');
ok(blp.includes('rgba(255,196,44,'),'busLanePaint draws the yellow curb line rgba(255,196,44,...)');
ok(blp.includes('BUS LANE'),'busLanePaint paints the BUS LANE lettering');
ok(blp.includes('bright'),'busLanePaint takes the bright phase flag');
// --- dropPaint: which marking, where, how bright ---
const dp=bodyOf(end,'dropPaint()');
ok(!!dp,'dropPaint() is defined');
ok(dp.includes('busLanePaint(DROP_X,L.laneY+5,76,24,bright)'),'dropPaint paints the endless pad: busLanePaint(DROP_X,L.laneY+5,76,24,bright)');
ok(dp.includes('busLanePaint(LANE_X,L.laneY+.5,88,23,bright)'),'dropPaint paints the campaign marking: busLanePaint(LANE_X,L.laneY+.5,88,23,bright)');
ok(dp.includes('phase>=0'),'dropPaint bright = a drop coach phase>=0');
// --- dropDraw: coaches only, no pad, no paint ---
const dd=bodyOf(end,'function dropDraw()');
ok(!!dd,'dropDraw() is defined');
ok(!dd.includes('busLanePaint'),'dropDraw body contains no busLanePaint');
ok(!dd.includes('58,132,240'),'dropDraw body contains no 58,132,240');
ok(!dd.includes('setLineDash'),'dropDraw body has no setLineDash (dashed blue pad gone)');
ok(dd.includes('drawVehicle'),'dropDraw still draws the coaches themselves');
ok(!end.includes('rgba(58,132,240'),'no rgba(58,132,240 anywhere in src/p_endless.js (blue pad gone)');
// --- layering in src/p_game3.js: paint under people, coaches later ---
ok(game3.indexOf('dropPaint();')>=0&&game3.indexOf('dropPaint();')<game3.indexOf('the crowd: everyone on the loop'),
 'p_game3 calls dropPaint(); before the crowd draw section (paint under people)');
ok(game3.indexOf('dropDraw();')>game3.indexOf('the crowd: everyone on the loop'),
 'coaches still drawn by dropDraw() later in the scene (after the crowd)');
// --- riders and exit follow the coach's own stop ---
const spawn=bodyOf(end,'function spawnDropRiders(d)');
ok(spawn.includes('stopX')&&spawn.includes('-18+(k%5)*9'),'spawnDropRiders spreads riders at (d.stopX-18+(k%5)*9)');
const dtick=bodyOf(end,'function dropTick(dt)');
ok(dtick.includes('d.x=d.stopX'),'dropTick exit uses d.stopX');
// --- DOM-stub harness (same pattern as tests/wave-arrival.js) ---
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
// --- anchor census, ALL levels 1-500: the campaign marking box
// (x 131.5..219.5 = LANE_X +- 44, y laneY-11..laneY+12 for the 88x23
// marking at laneY+.5) must sit under the open bays on every level,
// clear of the badges above it and the strip bottom below it, and the
// whole strip layout must sit at identical relative offsets everywhere
let slotBad=0,geoBad=0;const slotBadLv=[],geoBadLv=[],offs=new Set();
for(let n=1;n<=500;n++){
 G.startLevel(n);
 const L=G.L,slots=G.slots;
 const x0=131.5,x1=219.5,y0=L.laneY-11,y1=L.laneY+12;
 if(!(slots.length===8&&slots[0]&&slots[0].k==='vip'&&[1,2,3,4].every(i=>slots[i]&&slots[i].k==='open'))){
  slotBad++;if(slotBadLv.length<5)slotBadLv.push(n)}
 if(!(x0===131.5&&x1===219.5&&y0>=L.badgeY+10.5&&y1<=L.stripBot-1&&y0>=L.slotY+50)){
  geoBad++;if(geoBadLv.length<5)geoBadLv.push(n)}
 offs.add([L.laneY-L.stripTop,L.slotY-L.stripTop,L.badgeY-L.stripTop,L.stripBot-L.stripTop].join(','))}
ok(slotBad===0,'census 1-500: slots.length===8, slots[0] vip, slots[1..4] open on every level ('+slotBad+' bad'+(slotBadLv.length?' e.g. L'+slotBadLv.join(',L'):'')+')');
ok(geoBad===0,'census 1-500: BUS LANE box 131.5..219.5 x laneY-11..laneY+12 clears badges (top >= badgeY+10.5), strip bottom (bottom <= stripBot-1) and bays (top >= slotY+50) on every level ('+geoBad+' bad'+(geoBadLv.length?' e.g. L'+geoBadLv.join(',L'):'')+')');
ok(offs.size===1,'census 1-500: relative offsets (laneY, slotY, badgeY, stripBot vs stripTop) identical across all 500 levels (set size '+offs.size+')');
// --- behavioral: force a wave arrival on L100 and drive the bus by hand
G.startLevel(100);
const wave=G.buses.filter(b=>b.st==='wave').sort((a,b)=>a.wt-b.wt)[0];
ok(!!wave,'L100 has a wave car');
wave.wt=0;
// clear whatever sits in its spot (as departures would have)
for(const[x,y]of G.cellsOf(wave)){const id=G.occ[y*G.lv.cols+x];
 if(id>=0&&id<10000){const o=G.buses[id];if(o&&o.st==='lot'){G.cellsOf(o).forEach(([a,c])=>{if(G.occ[c*G.lv.cols+a]===o.id)G.occ[c*G.lv.cols+a]=-1});o.st='gone'}}}
G.waveTick();
for(let i=0;i<30&&G.DROPS.length&&G.DROPS[0].phase<1;i++)G.dropTick(0.1); // coach drives 452->175.5, longer than the old 343 run
ok(G.DROPS.length===1&&G.DROPS[0].stopX===175.5,'campaign drop coach stopX===175.5 (LANE_X, not DROP_X)');
ok(G.DROPS[0]&&G.DROPS[0].phase===1&&Math.abs(G.DROPS[0].x-175.5)<2,'bus stops at campaign BUS LANE anchor x175.5 on south lane (phase 1)');
console.log(fail?fail+' failed':'all passed');process.exit(fail?1:0);
