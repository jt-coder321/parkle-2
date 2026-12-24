// District Juice: district visual mapping, retroactive landmark states,
// departure chain timing + motion-off behaviour, and role trim. Visual only:
// boards, mechanics and saves must be untouched.
const fs=require('fs'),path=require('path');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
function loadGame(){
 const noop=()=>{},ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
 const handlers={},els={};
 const el=id=>({id,style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,
  addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},
  querySelector:()=>null,hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0});
 global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,
  body:{appendChild:noop},documentElement:{style:{setProperty:noop}}};
 global.window=global;global.matchMedia=()=>({matches:false});
 global.localStorage={getItem:()=>null,setItem:noop};
 global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;
 global.addEventListener=noop;global.requestAnimationFrame=noop;global.performance={now:()=>0};
 Object.defineProperty(global,'navigator',{value:{},configurable:true});
 global.setTimeout=()=>0;global.clearTimeout=noop;
 eval(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 return window.__p2;
}
const G=loadGame(),S=G.save;

// --- district mapping: every 10 levels from 41, aligned to Arc districts ---
ok(G.districtStyleFor(40)===null,'no district dressing before level 41');
ok(G.districtStyleFor(41).k==='market'&&G.districtStyleFor(45).k==='market','41-45 Harbor Market dressing');
ok(G.districtStyleFor(46).k==='signal'&&G.districtStyleFor(50).k==='signal','46-50 Signal Yards dressing');
ok(G.districtStyleFor(51).k==='ferry'&&G.districtStyleFor(55).k==='ferry','51-55 Ferry Yards dressing');
ok(G.districtStyleFor(56).k==='terminus'&&G.districtStyleFor(60).k==='terminus','56-60 Grand Terminus dressing');
ok(G.districtStyleFor(61).k==='market'&&G.districtStyleFor(66).k==='signal','61+ authored families map Market/Splitworks');
ok(G.districtStyleFor(71).k==='ferry'&&G.districtStyleFor(76).k==='terminus','71+ Ferry Pier/Old Town map');
ok(G.districtStyleFor(101).k===G.districtStyleFor(61).k,'district family repeats with the cycle');
const keys=[41,46,51,56].map(n=>G.districtStyleFor(n));
ok(new Set(keys.map(d=>d.accent)).size===4,'four districts have distinct accents');
ok(keys.every(d=>d.lot&&d.edge&&d.bay&&d.sign),'every district has lot/edge/bay/sign dressing');
// dressing must not change the board: same level, same buses either way
const b1=JSON.stringify(G.genLevel(43).buses.map(b=>[b.x,b.y,b.len,b.color]));
ok(b1===JSON.stringify(G.genLevel(43).buses.map(b=>[b.x,b.y,b.len,b.color])),'level 43 board unchanged by dressing');

// --- role trim: one accent per Arc role, consistent with Arc config ---
const roles=['discover','play','twist','buildup','relief','finale','gate'];
ok(new Set(roles.map(G.roleTrim)).size===7,'seven roles have distinct trim colors');
ok(G.arcLabelFor(45).role==='finale'&&G.arcLabelFor(50).role==='gate','hand arc finale/gate roles intact');
ok(G.previewFor(65).role==='finale'&&G.previewFor(70).role==='gate','authored finale/gate roles intact');

// --- landmark states: retroactive from progress, no replay, no save field ---
S.max=53;S.level=53;S.won={};for(let n=41;n<=52;n++)S.won[n]=1;S.route={claims:{}};
let st=G.routeState(41);
ok(st.pieces===5,'existing player past district sees landmark 5/5 retroactively');
let svg=G.landmarkSvg(st);
ok(svg.includes('5 of 5 pieces built')&&svg.includes('lm4 built'),'complete landmark renders gate layer built');
S.max=44;S.won={41:1,42:1,43:1};
st=G.routeState(41);
ok(st.pieces===1&&st.winsToLandmark===1,'3 stops done = Base built, Walls next in 1 win');
svg=G.landmarkSvg(st);
ok(svg.includes('1 of 5 pieces built: Base')&&svg.includes('lm0 built')&&svg.includes('lm1 todo')&&svg.includes('lm4 todo'),
 'partial landmark shows built Base, soft ghost silhouettes for every unbuilt piece (A2: no dashed placeholders, nothing hidden)');
const html=G.landmarkHtml(st);
ok(html.includes('landmarksvg')&&!html.includes('lmchip'),
 'landmark html is the scene only, piece chips removed (A2)');
S.max=41;S.won={};
st=G.routeState(41);
ok(st.pieces===0&&G.landmarkSvg(st).includes('not started'),'fresh district landmark not started');
ok(!('landmark' in S)&&!('juice' in S),'landmark state needs no new save field');
// each district family gets its own landmark sign
for(const[start,k]of[[41,'market'],[51,'ferry'],[61,'market'],[76,'terminus']]){
 S.max=start;S.won={};const s2=G.routeState(start);
 ok(G.districtStyleFor(start).k===k&&G.landmarkSvg(s2).includes('<svg'),`landmark scene renders for ${k} at ${start}`);
}

// --- chain timing: window, reset, motion-off ---
ok(G.CHAIN_WINDOW===2.5,'chain window is 2.5s');
ok(G.chainNext(0,-99,10)===1,'first departure starts at chain 1');
ok(G.chainNext(1,10,12.5)===2,'departure at window edge chains to x2');
ok(G.chainNext(2,10,12.6)===1,'departure after window resets to 1');
ok(G.chainNext(3,10,11)===4,'quick departures keep climbing x4');
G.startLevel(43);
S.fx=false; // Motion effects off
ok(G.motionStill()===true,'motion-off detected from settings');
G.resetChain();G.departureJuice({color:0},200,200);G.departureJuice({color:0},200,200);
const chainFx=G.fx.filter(f=>f.k==='chain');
ok(G.chainN===2&&chainFx.length===1&&chainFx[0].n===2,'second quick departure shows Chain x2');
ok(chainFx[0].still===true,'motion-off chain label is static');
ok(G.fx.every(f=>f.k!=='conf'),'motion-off chain spawns no confetti burst');
ok(G.fx.every(f=>f.k!=='bayring'),'no under-car circle/ring on chain (motion-off)');
S.fx=true;
G.resetChain();G.departureJuice({color:0},200,200);G.departureJuice({color:0},200,200);
ok(G.fx.some(f=>f.k==='conf'),'motion-on chain bursts confetti');
ok(G.fx.some(f=>f.k==='chain'&&!f.still),'motion-on chain label animates');
ok(G.fx.every(f=>f.k!=='bayring'),'no under-car circle/ring on chain (motion-on)');

// --- finale/gate dressing key: bg cache distinguishes finale levels ---
ok(G.bgKey(44)!==G.bgKey(45),'bg cache key changes for Finale dressing');
ok(G.bgKey(49)!==G.bgKey(50),'bg cache key changes for Gate dressing');
ok(G.bgKey(41)!==G.bgKey(46),'bg cache key changes across districts');

console.log(fails?`\n${fails} FAILURES`:'\nall district-juice checks passed');
process.exit(fails?1:0);
