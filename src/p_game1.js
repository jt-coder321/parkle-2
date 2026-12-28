<script>
// Crash/boot markers run before anything else, so a build that dies while loading
// is noticed on the next open and routed to recovery instead of a frozen page.
const __P2_BUILD='@BUILDCODE@';window.__p2build=__P2_BUILD;
(function(){let prev=null;try{prev=JSON.parse(localStorage.getItem('parkle2.boot')||'null')}catch(e){}
 window.__p2prevBoot=prev;
 try{localStorage.setItem('parkle2.boot',JSON.stringify({build:__P2_BUILD,at:Date.now(),ok:0}))}catch(e){}
 const note=msg=>{try{let c=null;try{c=JSON.parse(localStorage.getItem('parkle2.crash')||'null')}catch(e){}
  const lv=(window.__p2&&window.__p2.lv)?window.__p2.lv.n:0;
  if(!c||c.build!==__P2_BUILD||Date.now()-c.at>864e5)c={build:__P2_BUILD,at:Date.now(),n:0,lv:0};
  c.n++;c.at=Date.now();c.lv=lv;c.msg=String(msg||'').slice(0,120);
  localStorage.setItem('parkle2.crash',JSON.stringify(c));window.__p2crash=c}catch(e){}
  if(window.__p2recover)try{window.__p2recover(msg)}catch(e){}};
 addEventListener('error',e=>note(e.message||e));
 addEventListener('unhandledrejection',e=>note((e.reason&&e.reason.message)||e.reason||'promise'))})();
{
// ===== helpers =====
const $=id=>document.getElementById(id);
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const ri=(r,a,b)=>a+Math.floor(r()*(b-a+1));
function shuffle(r,a){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const DX=[0,1,0,-1],DY=[-1,0,1,0];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const bootSet=(p,l)=>{try{if(window.__p2boot)window.__p2boot.set(p,l)}catch(e){}};
bootSet(42,'Loading town…');

// Parkle palette (rider colors) carried over from the original game
const COL=[{c:'#ff3b4f',d:'#c21d33'},{c:'#2aa6ff',d:'#1468c2'},{c:'#ffd21f',d:'#c99400'},{c:'#3fd94b',d:'#1f962c'},{c:'#9d52ff',d:'#6524c4'},{c:'#ff8a1d',d:'#c45800'},{c:'#ff47b6',d:'#b81c7c'},{c:'#16bfae',d:'#0b8578'},{c:'#a8693a',d:'#6f4220'},{c:'#3346c9',d:'#1f2b85'},{c:'#2c2c38',d:'#121218'}];
const LIGHT=COL.map(k=>mix(k.c,'#ffffff',.32));
function mix(a,b,t){const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));const A=p(a),B=p(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],t)).toString(16).padStart(2,'0')).join('')}

/*@SOUND@*/
/*@FORK@*/
// ===== level generator (original layouts on a half-cell grid, seeded per level) =====
const SUB=2,LIMO=10;
// difficulty rhythm, from Parkle 1: each block of 10 levels goes easy, easy, medium, medium, HARD, medium, medium,
// a breather, HARD, then a SUPER HARD finale on every 10th. Levels 1-10 keep their hand-made teaching order, and a level
// that introduces something new is always easy.
const RHY=['x','e','e','m','m','h','m','m','e','h'];
function tierOf(n){const a=arcFor(n);if(a)return a.tier;const h=HAND[n]?handOf(n):null;if(h&&(n<=10||h.tier==='e'))return h.tier;return RHY[n%10]}
const HARD=n=>{const t=tierOf(n);return t==='h'||t==='x'};
const HARD_SHAPES=[['fan','The Fan'],['crown','The Crown'],['tree','The Tree'],['pinwheel','The Pinwheel'],['arch','The Arch'],['diamond','The Diamond'],['twin','Twin Towers'],['wedge','The Wedge']];
function shapeFor(n){if(HARD(n)){const h=HARD_SHAPES[Math.floor(n/5)%HARD_SHAPES.length];return{k:h[0],name:h[1]}}
 if(n<4||(handOf(n)||{}).tier==='e')return{k:'blob'};const r=mulberry32(hashStr('shape:'+n));return{k:['blob','blob','fan','wedge','diamond','twin','blob','pinwheel'][Math.floor(r()*8)]}}
function shapeMask(k,cols,rows){const m=new Array(cols*rows).fill(1);if(k==='blob')return m;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const u=(x+.5)/cols*2-1,v=(y+.5)/rows*2-1,au=Math.abs(u);let ok=true;
  if(k==='fan')ok=au<lerp(1.02,.42,(v+1)/2);
  else if(k==='wedge')ok=au<lerp(.42,1.02,(v+1)/2);
  else if(k==='diamond')ok=au*.95+Math.abs(v)*.85<1.08;
  else if(k==='twin')ok=au>.2;
  else if(k==='pinwheel')ok=au<.42||Math.abs(v)<.36;
  else if(k==='crown')ok=v>-.25||[-.72,0,.72].some(c=>Math.abs(u-c)<.24);
  else if(k==='tree')ok=v<.5?au<(v+1.1)*.62:au<.26;
  else if(k==='arch'){const d=Math.hypot(u,(v-1)*.92);ok=d>.5&&d<1.12}
  m[y*cols+x]=ok?1:0}
 return m}
// ===== levels 1 to 60 are set by hand; later levels come from the builder =====
// each entry: colors, tier (e easy, m medium, h hard, x super hard), extras; tilt means a slanted board
const HAND={1:'2e',2:'2e',3:'3e',4:'3m',5:'3m hid2',6:'3m gar1',7:'4m hid2',8:'4m turn2',9:'4m bar1',10:'5h hid2 gar1',
 11:'4e belt8',12:'4m limo1',13:'5m turn1 hid2',14:'5m split',15:'6h gar2 bar1 hid2',16:'5m tilt hid2',17:'5m lock1',18:'5m belt9 turn1',19:'5e grp',20:'6h gar1 turn2 hid3',
 21:'6m tilt hid2',22:'6e lug',23:'6m grp hid2 limo1',24:'6m lock1 belt8',25:'7x gar2 turn2 hid3 bar1',26:'6e paint2',27:'6m lug turn1',28:'6e tan1',29:'7m tilt hid3 limo1',30:'7h gar1 bar2 turn2 hid2',
 31:'6e lt3',32:'7m grp lug hid2',33:'6e heavy1',34:'7m tilt hid3 lock1',35:'8h gar2 hid3 paint1 turn1',36:'7m tan1 bar1 lt3',37:'7e ferry',38:'7m heavy1 grp belt8',39:'7e gates',40:'8h gar1 lt3 tan1 hid3',
 41:'7m tilt hid3 lug',42:'8m paint2 lock1 turn1',43:'8m heavy1 ferry hid2',44:'8m grp gates bar2',45:'9h gar2 turn2 hid3 belt8',46:'8m tilt hid3 limo1 grp',47:'8m tan2 lt3',48:'8m split hid3 lug',49:'9m heavy1 paint2 gar1',50:'9x gar2 bar2 turn2 hid4 lock1',
 51:'8e ferry gates grp',52:'9m tilt hid3 lock1',53:'9m belt10 lt3 turn1',54:'9m tan1 heavy1 hid3',55:'10h gar2 paint2 hid3 bar1',56:'9e grp lug ferry',57:'9m tilt hid4 limo1',58:'10m split tan1 lt3 gar1',59:'10m heavy1 belt9 bar2 hid3',60:'10x gar2 turn3 hid4 lock1 paint1 lt3'};
function handOf(n){const s=HAND[n];if(!s)return null;const[a,...rest]=s.split(' '),o={nc:parseInt(a),tier:a.slice(-1)};for(const t of rest){const m=t.match(/^([a-z]+)(\d*)$/);o[m[1]]=m[2]?+m[2]:1}return o}

// ===== Arc Director: labels from level 41, authored generator arcs from 61 =====
// Levels 41-60 keep their exact hand-set boards/mechanics/difficulty; they only gain
// honest role/focus labels derived from HAND + actual tier (Discover/Play/Twist/
// Build-Up/Finale-or-Gate, since hand-set stop 4 is not a relief level).
// Levels 61+: Discover -> Play -> Twist -> Relief -> Finale, every 10th a district
// Gate. The director only selects existing mechanic combos and difficulty
// parameters; vehicle placement/layout algorithms are unchanged. Targets are
// design targets, not measured win rates.
const ARC_ROLES=[
 {k:'discover',label:'Discover',tier:'e',target:90,nc:5,dens:.72,minBlocked:.35,minBus:18,K:4},
 {k:'play',label:'Play',tier:'m',target:82,nc:6,dens:.80,minBlocked:.48,minBus:22,K:3},
 {k:'twist',label:'Twist',tier:'m',target:72,nc:7,dens:.84,minBlocked:.56,minBus:24,K:3},
 {k:'relief',label:'Relief',tier:'e',target:95,nc:5,dens:.66,minBlocked:.25,minBus:16,K:4},
 {k:'finale',label:'Finale',tier:'h',target:55,nc:7,dens:.88,minBlocked:.64,minBus:28,K:3}];
const ARC_FAMILIES=[
 {district:'Market',levels:[
  {name:'Market Morning',feats:{gar:1}},
  {name:'Tour Group',feats:{gar:1,grp:1}},
  {name:'Paint Party',feats:{gar:1,paint:1}},
  {name:'Chain Lane',feats:{limo:1}},
  {name:'Market Rush',feats:{gar:1,paint:1,grp:1}}]},
 {district:'Splitworks',levels:[
  {name:'Split Cars',feats:{belt:8}},
  {name:'Locked Split',feats:{belt:8,lock:1}},
  {name:'Split Shift',feats:{split:true,hid:1}},
  {name:'Limo Parade',feats:{limo:2}},
  {name:'Splitworks Gate',feats:{belt:9,gar:1,lock:1,bar:1}}]},
 {district:'Ferry Pier',beach:true,levels:[
  {name:'Ferry Dock',feats:{ferry:1}},
  {name:'Mystery Pier',feats:{ferry:1,hid:3}},
  {name:'Tandem Pier',feats:{tan:1,bar:1}},
  {name:'Heavy Haul',feats:{heavy:1}},
  {name:'Pier Finale',feats:{belt:8,gates:1}}]},
 {district:'Old Town',levels:[
  {name:'Lost & Found',feats:{lug:1}},
  {name:'Smooth Turns',feats:{lug:1,turn:2}},
  {name:'Scattered Streets',feats:{tilt:true,hid:2,lug:1}},
  {name:'Bonus Breather',feats:{grp:1}},
  {name:'Old Town Gate',feats:{lug:1,gates:1,heavy:1}}]}];
function arcFor(n){
 if(n<61)return null;
 const slot=n-61,pos=slot%5,arcIndex=Math.floor(slot/5),dest=destinationForLevel(n);
 const family=dest?ARC_FAMILIES[{market:0,signal:1,ferry:2,terminus:3}[dest.family]]:ARC_FAMILIES[arcIndex%ARC_FAMILIES.length];
 const gate=n%10===0;let role=gate?{k:'gate',label:'Gate',tier:'x',target:45,nc:8,dens:.90,minBlocked:.68,minBus:32,K:3}:ARC_ROLES[pos];
 if(role.k==='twist'&&arcIndex%2===1)role={...role,tier:'h',target:55,dens:.88,minBlocked:.64,minBus:28}; // 3 hard levels in every 10: the second Twist is hard
 const cycle=Math.floor(arcIndex/ARC_FAMILIES.length),spec=family.levels[pos];
 // from level 101, non-breather levels mix in the next district's mechanic for the same stop
 let ft={...spec.feats};if(arcIndex>=8&&role.k!=='relief'&&role.k!=='discover'){const o=ARC_FAMILIES[(arcIndex+1)%ARC_FAMILIES.length].levels[pos].feats;for(const k in o){const v=o[k];ft[k]=typeof v==='number'?Math.max(ft[k]||0,v):(ft[k]||v)}}
 return{n,arcIndex,pos:pos+1,district:dest?dest.label:family.district+(cycle?' '+(cycle+1):''),destination:dest||null,beach:dest?dest.family==='ferry':!!family.beach,
  role:role.k,roleLabel:role.label,tier:role.tier,target:role.target,focus:spec.name,feats:ft,
  nc:role.nc,dens:role.dens,minBlocked:role.minBlocked,minBus:role.minBus,K:role.K,gate};
}
const HAND_ARCS=[
 {district:'Harbor Market',focus:['Scattered Lost & Found','Paint & Locks','Heavy Ferry','Tour Gate','Split Garage Rush']},
 {district:'Signal Yards',focus:['Limo Tour Scatter','Tandem Lights','Split Lost & Found','Heavy Paint Garage','Locked Garage Gate']},
 {district:'Ferry Yards',focus:['Ferry Tour Gate','Locked Scatter','Split Lights','Heavy Tandem','Paint Garages']},
 {district:'Grand Terminus',focus:['Ferry Lost & Found','Mystery Limo Scatter','Split Tandem Lights','Heavy Split Barriers','Grand Garage Gate']}];
function arcLabelFor(n){
 const a=arcFor(n);if(a)return a;
 if(n<41||n>60)return null;
 const slot=n-41,pos=slot%5,arcIndex=Math.floor(slot/5),tier=tierOf(n),gate=tier==='x',dest=destinationForLevel(n);
 const role=gate?['gate','Gate']:pos===4?['finale','Finale']:[['discover','Discover'],['play','Play'],['twist','Twist'],['buildup','Build-Up']][pos];
 return{n,arcIndex,pos:pos+1,district:dest?dest.label:HAND_ARCS[arcIndex].district,destination:dest||null,role:role[0],roleLabel:role[1],
  tier,focus:HAND_ARCS[arcIndex].focus[pos],gate,hand:true};
}
const ARC_FOCUS={gar:'Garages',belt:'Split Cars',hid:'Mystery Vehicles',turn:'Turning Vehicles',bar:'Barriers',limo:'Limo Parade',split:'Split Lot',lock:'Locked Vans',grp:'Tour Groups',lug:'Lost & Found',paint:'Paint Party',tan:'Tandem Pairs',lt:'Traffic Lights',heavy:'Heavy Haul',ferry:'Ferry Dock',gates:'Second Gate',tilt:'Scattered Streets'};
function previewFor(n){
 const a=arcLabelFor(n);
 if(a)return{...a,beat:a.gate?'District gate next':a.role==='finale'?'Finale next':a.role==='discover'?'New arc begins':'Arc stop '+a.pos+' of 5'};
 const tier=tierOf(n),f=feats(n),key=Object.keys(ARC_FOCUS).find(k=>f[k]),dest=destinationForLevel(n);
 return{n,district:dest?dest.label:'Sunny Toy Town',destination:dest||null,role:tier,roleLabel:{e:'Easy',m:'Medium',h:'Hard',x:'Super Hard'}[tier]||'Play',
  focus:key?ARC_FOCUS[key]:'Warm-up',beat:'Next stop',pos:0,gate:false};
}

// ===== district juice: visual identity only (palette/props/trim) =====
// Keyed to the Arc district family so dressing changes every 10 levels from
// 41 and repeats with the family cycle. No mechanics/layout/difficulty here.
const DISTRICT_STYLES={
 market:{k:'market',accent:'#e8572a',accent2:'#0e7c7b',lot:'rgba(232,87,42,.16)',edge:'#57a85a',edge2:'#3f8a4c',bay:'#ffb59d',sign:'Market stall'},
 signal:{k:'signal',accent:'#d98a00',accent2:'#14666b',lot:'rgba(217,138,0,.16)',edge:'#4f9a63',edge2:'#35704a',bay:'#ffd98a',sign:'Signal gantry'},
 ferry:{k:'ferry',accent:'#1673b8',accent2:'#e23b3b',lot:'rgba(22,115,184,.15)',edge:'#4da36b',edge2:'#2f7d57',bay:'#a8d8f2',sign:'Ferry dock'},
 terminus:{k:'terminus',accent:'#7a3b8f',accent2:'#c98a12',lot:'rgba(122,59,143,.15)',edge:'#5d9a52',edge2:'#40763c',bay:'#e3c2ef',sign:'Clock arch'}};
const DISTRICT_FAMILY={'Harbor Market':'market','Market':'market','Signal Yards':'signal','Splitworks':'signal',
 'Ferry Yards':'ferry','Ferry Pier':'ferry','Grand Terminus':'terminus','Old Town':'terminus'};
function districtStyleFor(n){
 const dest=destinationForLevel(n),a=arcLabelFor(n);
 if(dest){const st=destinationStyle(dest);return{...st,role:a?a.role:'play',roleLabel:a?a.roleLabel:'Play',focus:a?a.focus:dest.bias.join(' · '),gate:!!(a&&a.gate)}}
 if(!a)return null;
 const base=a.district.replace(/ \d+$/,'');
 const st=DISTRICT_STYLES[DISTRICT_FAMILY[base]];
 return st?{...st,district:a.district,role:a.role,roleLabel:a.roleLabel,focus:a.focus,gate:!!a.gate}:null;
}
// role trim: one accent per Arc role, shared by HUD chip and win preview
const ROLE_TRIM={discover:'#0e7c7b',play:'#1673b8',twist:'#7a3b8f',buildup:'#b26a00',relief:'#1d7a3a',finale:'#c22e2e',gate:'#8a5a00'};
const roleTrim=role=>ROLE_TRIM[role]||'#5a6b8c';

// ===== named objectives: one optional stamp goal from level 41 =====
// Assignment reads the generated board, never just feats(): generator fallbacks
// can drop paint/tandem/heavy, and an objective must never ask for a mechanic
// that is not actually on the board. Families sit in four rotating groups keyed
// by level % 4, so a family cannot repeat within 3 levels by construction.
// Every group also has a guaranteed generic fallback. Failing an objective
// never fails the level, blocks progress, or reduces normal rewards.
const OBJ_FAMILIES={
 tidy:{name:'Tidy Taps',icon:'🧹',generic:true},
 paint:{name:'Paint Arch',icon:'🎨'},
 group:{name:'Tour Together',icon:'🚩'},
 split:{name:'Open Sesame',icon:'🚪'},
 limo:{name:'VIP Arrival',icon:'🎩'},
 par:{name:'Under Par',icon:'⛳',generic:true},
 ferry:{name:'Ferry Departure',icon:'⛴️'},
 luggage:{name:'Lost & Found',icon:'🧳'},
 duo:{name:'Split Cars',icon:'◐'},
 unlock:{name:'Early Unlock',icon:'🔓'},
 noboost:{name:'Pure Parking',icon:'🌟',generic:true},
 tandem:{name:'Tandem Team',icon:'⛓️'},
 mystery:{name:'Mystery Reveal',icon:'❓'},
 garage:{name:'Garage Rush',icon:'🏠'},
 chain:{name:'Chain Reaction',icon:'🔥',generic:true},
 cleanstart:{name:'Clean Start',icon:'✨',generic:true},
 heavy:{name:'Heavy Haul',icon:'🚛'},
 barrier:{name:'Barrier Lift',icon:'🚧'},
 lights:{name:'Green Light',icon:'🚦'},
 gates:{name:'Second Gate',icon:'🌉'},
 scattered:{name:'Scattered Streets',icon:'🧭'}};
const OBJ_GROUPS=[
 ['tidy','paint','group','split','limo'],
 ['par','ferry','luggage','duo','unlock'],
 ['noboost','tandem','mystery','garage','chain'],
 ['cleanstart','heavy','barrier','lights']];
const OBJ_FOCUS={paint:'paint',group:'grp',split:'split',limo:'limo',ferry:'ferry',luggage:'lug',duo:'belt',unlock:'lock',tandem:'tan',mystery:'hid',garage:'gar',heavy:'heavy',barrier:'bar',lights:'lt',gates:'gates',scattered:'tilt'};
function objectiveFacts(board){
 const bs=board.buses||[],q=board.queue||[],groups={};
 for(const r of q)if(r.g!==undefined){const g=groups[r.g]=groups[r.g]||{size:0,color:r.c};g.size++}
 const groupList=Object.values(groups).filter(g=>bs.some(b=>b.color===g.color&&b.cap>=g.size));
 const locks=bs.filter(b=>b.lock).map(b=>b.lock);
 return{total:bs.length,
  paint:bs.filter(b=>b.pc!==undefined).length+(board.arches?board.arches.length:0),
  groups:groupList.length,groupSizes:groupList.map(g=>g.size),
  split:!!board.split,front:bs.filter(b=>b.part===1).length,
  limo:bs.filter(b=>b.color===LIMO).length,
  ferry:!!(board.feats&&board.feats.ferry),
  luggage:q.filter(r=>r.lug).length,
  duo:bs.filter(b=>b.sc!==undefined).length,
  unlock:locks.length,minLock:locks.length?Math.min(...locks):0,
  tandem:bs.filter(b=>b.tan!==undefined).length/2,
  mystery:bs.filter(b=>b.hid).length,
  garage:(board.gars||[]).length,
  heavy:bs.filter(b=>b.heavy).length,
  barrier:(board.bars||[]).length,minBarrier:(board.bars||[]).length?Math.min(...board.bars.map(b=>b.n)):0,
  lights:bs.filter(b=>b.lt).length,
  gates:!!(board.feats&&board.feats.gates),
  scattered:bs.filter(b=>b.tilt).length};
}
function objectiveAvailable(family,f){
 switch(family){
  case 'paint':return f.paint>0;
  case 'group':return f.groups>0;
  case 'split':return f.split&&f.front>0&&f.front<f.total;
  case 'limo':return f.limo>0;
  case 'ferry':return f.ferry;
  case 'luggage':return f.luggage>0;
  case 'duo':return f.duo>=1;
  case 'unlock':return f.unlock>0&&f.minLock<Math.ceil(f.total*.75);
  case 'tandem':return f.tandem>0;
  case 'mystery':return f.mystery>0;
  case 'garage':return f.garage>0;
  case 'heavy':return f.heavy>0;
  case 'barrier':return f.barrier>0;
  case 'lights':return f.lights>0;
  case 'gates':return f.gates;
  case 'scattered':return f.scattered>=3;
  case 'chain':return f.total>=6;
  default:return true;
 }
}

// Deterministic choice sequence from intended features (cheap for any level),
// excluding the previous 3 choices. If the generated board dropped the chosen
// mechanic, objectiveFor falls back to that level's rotating-group generic:
// mechanic choices cannot collide with a neighbour's generic fallback, and
// generic choices are constrained to the rotating group, so the actual
// assigned family still cannot repeat within 3 levels.
const OBJ_CHOICE_CACHE=[];
function objectiveChoiceFor(n){
 if(n<41)return null;
 for(let level=41;level<=n;level++){
  if(OBJ_CHOICE_CACHE[level])continue;
  const arc=arcLabelFor(level),role=arc.role,f=feats(level);
  const spicy=role==='twist'||role==='buildup'||role==='finale'||role==='gate';
  const groupGeneric=OBJ_GROUPS[level%4].find(family=>OBJ_FAMILIES[family].generic);
  const prev=[1,2,3].map(d=>OBJ_CHOICE_CACHE[level-d]).filter(Boolean);
  const candidates=Object.keys(OBJ_FAMILIES).filter(family=>{
   if(prev.includes(family))return false;
   const meta=OBJ_FAMILIES[family];
   if(meta.generic)return family==='chain'||family===groupGeneric;
   if(family==='scattered')return isTilt(level);
   const key=OBJ_FOCUS[family];
   return !!(key&&f[key]);
  });
  const score=family=>{
   const meta=OBJ_FAMILIES[family];
   let s=hashStr('obj:'+level+':'+arc.district+':'+role+':'+family)%23;
   if(role==='relief')s+=meta.generic?72:28;
   else if(role==='discover')s+=meta.generic?24:62;
   else if(spicy)s+=meta.generic?34:66;
   else s+=meta.generic?30:58;
   const key=OBJ_FOCUS[family];
   if(key&&f[key])s+=26;
   if(arc.destination&&arc.destination.bias.some(x=>x.toLowerCase().includes(meta.name.split(' ')[0].toLowerCase())))s+=18;
   if(family==='chain'&&role!=='relief'&&role!=='finale'&&role!=='gate')s-=28;
   if(family==='ferry')s-=8; // slot/timing objective: present, but never the default ask
   if(family==='gates')s-=6; // boarding-path objective: tracking-tested, not solver-proven
   return s;
  };
  OBJ_CHOICE_CACHE[level]=candidates.slice().sort((a,b)=>score(b)-score(a)||a.localeCompare(b))[0]||groupGeneric;
 }
 return OBJ_CHOICE_CACHE[n];
}
function objectiveFor(n,board){
 if(n<41)return null;
 const arc=arcLabelFor(n);if(!arc)return null;
 const b=board||genLevel(n),f=objectiveFacts(b),role=arc.role;
 const spicy=role==='twist'||role==='buildup'||role==='finale'||role==='gate';
 const deadline=frac=>spicy?Math.max(3,Math.ceil(f.total*frac)):0;
 const chosen=objectiveChoiceFor(n);
 const fallback=OBJ_GROUPS[n%4].find(family=>OBJ_FAMILIES[family].generic);
 const family=objectiveAvailable(chosen,f)?chosen:fallback;
 const meta=OBJ_FAMILIES[family];
 const o={level:n,family,name:meta.name,icon:meta.icon,role,roleLabel:arc.roleLabel,district:arc.district,
  setStart:41+Math.floor((n-41)/5)*5,setPos:((n-41)%5)+1,total:f.total,facts:f,target:1,deadline:0,text:''};
 switch(family){
  case 'tidy':o.target=role==='discover'?2:role==='relief'||role==='gate'?0:1;
   o.text='Finish with '+(o.target===0?'no blocked taps':'at most '+o.target+' blocked tap'+(o.target===1?'':'s'));break;
  case 'par':o.target=f.total+(role==='discover'?4:role==='play'?3:2);
   o.text='Clear in '+o.target+' vehicle taps or fewer';break;
  case 'noboost':o.text='Clear without boosters';break;
  case 'cleanstart':o.target=Math.min(5,f.total);o.text='First '+o.target+' sends, no blocked taps';break;
  case 'chain':o.target=2;o.text='Get a Chain ×2 departure';break;
  case 'paint':o.deadline=deadline(.68);o.text='Send a vehicle through paint'+(o.deadline?' by send '+o.deadline:'');break;
  case 'group':o.text='Board a flag group together';break;
  case 'split':o.deadline=Math.min(f.total,f.front+2);o.text='Open the back lot by send '+o.deadline;break;
  case 'limo':o.deadline=deadline(.72);o.text='Send the limo'+(o.deadline?' by send '+o.deadline:'');break;
  case 'ferry':o.text='Fill a vehicle on the ferry';break;
  case 'luggage':o.target=f.luggage;o.deadline=deadline(.82);
   o.text='Board every luggage rider'+(o.deadline?' by send '+o.deadline:'');break;
  case 'duo':o.target=Math.min(2,f.duo);o.deadline=deadline(.78);
   o.text='Send '+o.target+' Split Car'+(o.target===1?'':'s')+(o.deadline?' by send '+o.deadline:'');break;
  case 'unlock':o.deadline=Math.min(f.total,Math.max(f.minLock+3,Math.ceil(f.total*.58)));
   o.text='Send a locked van by send '+o.deadline;break;
  case 'tandem':o.deadline=deadline(.72);o.text='Send a chained pair together'+(o.deadline?' by send '+o.deadline:'');break;
  case 'mystery':o.target=f.mystery;o.deadline=deadline(.82);
   o.text='Reveal every ? vehicle'+(o.deadline?' by send '+o.deadline:'');break;
  case 'garage':o.deadline=deadline(.82);o.text='Empty a garage'+(o.deadline?' by send '+o.deadline:'');break;
  case 'heavy':o.deadline=deadline(.72);o.text='Send the heavy bus'+(o.deadline?' by send '+o.deadline:'');break;
  case 'barrier':o.deadline=Math.min(f.total,f.minBarrier+2);o.text='Lift a barrier by send '+o.deadline;break;
  case 'lights':o.deadline=Math.min(f.total,Math.max(6,Math.ceil(f.total*.38)));
   o.text='Send a light vehicle by send '+o.deadline;break;
  case 'gates':o.target=spicy?5:1;o.text='Board '+o.target+' rider'+(o.target===1?'':'s')+' through the top gate';break;
  case 'scattered':o.target=3;o.deadline=deadline(.62);
   o.text='Send 3 scattered vehicles'+(o.deadline?' by send '+o.deadline:'');break;
 }
 return o;
}
const objectiveSetStart=n=>41+Math.floor((Math.max(41,n)-41)/5)*5;

const SUPER=n=>tierOf(n)==='x';
// where each new idea is first taught; from 3 levels later it can turn up anywhere
const INTRO={grp:19,lug:22,paint:26,tan:28,lt:31,heavy:33,ferry:37,gates:39};
const NOSPLIT=new Set([328]); // Dec 20 (his yes): level 328 could not be won with a split lot after the v5.27 vehicle sizes, so it plays with one lot
function feats(n){const h=handOf(n),Z={gar:0,belt:0,hid:0,turn:0,bar:0,limo:0,split:false,tilt:false,lock:0,grp:0,lug:0,paint:0,tan:0,lt:0,heavy:0,ferry:0,gates:0};
 if(h){const f={...Z};for(const k in Z)if(h[k]!==undefined)f[k]=k==='split'||k==='tilt'?!!h[k]:h[k];return f}
 const arc=arcFor(n);if(arc){const f={...Z,...arc.feats};if(NOSPLIT.has(n))f.split=false;if(n>100&&n<=200&&!f.tilt){const t=tierOf(n);f.heavy=Math.max(f.heavy||0,t==='e'?1:t==='m'?2:t==='h'?3:4);f.tan=Math.max(f.tan||0,t==='e'?1:2);f.lock=Math.max(f.lock||0,2)}if(n===435)f.belt=6;return f}
 const r=mulberry32(hashStr('feat:'+n)),hard=HARD(n);
 const lock=r()<.45?1+(r()<.3?1:0):0;
 // the new ideas: never more than 2 on one level up to 135, 3 after that
 const xs=shuffle(r,['grp','lug','paint','tan','lt','heavy','ferry','gates']).slice(0,n<=135?ri(r,0,2):ri(r,1,3)),X={};
 // levels the no-booster solver could not finish with tourist groups: they play without them
 const NOGRP=new Set([130,147,206,236,263,284,328,343,390,402,431,495,578,611,622,800,819,844,888,894,907,985]);if(NOGRP.has(n)){const i=xs.indexOf('grp');if(i>=0)xs.splice(i,1)}
 for(const k of xs)X[k]=k==='paint'?ri(r,1,2):k==='tan'?ri(r,1,2):k==='lt'?3:k==='heavy'?1:1;
 if(isTilt(n))return{...Z,hid:Math.min(4,1+Math.floor(r()*3)),limo:r()<.35?1:0,tilt:true,lock,grp:X.grp||0,lug:X.lug||0,ferry:X.ferry||0,gates:X.gates||0};
 return{...Z,...X,gar:(r()<.55?1:0)+(hard?1:0),
  belt:r()<.35?ri(r,7,11):0,
  hid:Math.min(5,1+Math.floor(r()*(2+n/12))+(hard?1:0)),
  turn:r()<.6?1+Math.floor(r()*2)+(hard?1:0):0,
  bar:r()<.5?1+(r()<.3?1:0):0,
  limo:r()<.35?1:0,
  split:!hard&&r()<.25,lock}}
// how many vehicles a level aims for: it grows slowly with the level number, and harder levels get clearly more
// hard and super hard levels start with one spot fewer (3 instead of 4); the 4th can be opened with coins or the Spot booster
// open spots: from level 40 each level gets only what it needs, so one wasted spot can cost the level
// open spots (his call, Dec 19: fewer spots is not a fun way to make levels hard): hard and super hard 3, everything else 4
const openSpots=l=>4; // Dec 20: open spots are never the difficulty lever; Dec 26: the 501+ Hard/Super drop to 3 is removed, 4 at every level
function busTarget(n,tier){const base=Math.min(24,15+n)+Math.min(6,Math.floor(n/100));return Math.round(base+(tier==='e'?-4:tier==='h'?6:tier==='x'?10:0))}
// difficulty keeps rising from level 50: a small step every 2 levels, up to full strength at level 400
const esc=n=>n<50?0:Math.min(1,Math.floor((n-50)/2)/175);
const NOP2=new Set([362,392]); // these levels keep their older layout: the phase 2 changes left them unwinnable
function params(n){const arc=arcFor(n),hard=HARD(n),h=handOf(n),tier=tierOf(n),tilt=isTilt(n),g=esc(n),eU=tier==='e'&&n>10,P2=n>10&&n<=500&&(tier==='e'||tier==='m')&&!NOP2.has(n); // eU: easy levels after the teaching levels get more to think about; P2 (Dec 20, his win-rate targets): easy and medium 11-100 need real choices
 const Q3=n>200&&n<=300,Q4=n>300&&n<=500,P1=(n>10&&n<=100)||Q3||Q4,P3=n>100&&n<=200,P5=n>500, // Dec 26: past-500 levels rejoin the 301-500 progression for board growth (grow) and minimum vehicles (minBus) below; cols/rows stay capped at 36x42
 nc=Math.min(8,(arc?arc.nc:Math.min(8,h?h.nc:9+(hard?1:0)))+Math.round(g*3)+(eU?1:0)+(P2&&tier==='m'?1:0)+(P1?(tier==='m'?2:tier==='h'||tier==='x'?3:1):P3?(tier==='e'?2:3):0)+(tier==='h'&&n>300&&n<=500?1:0)); // never more than 8 colors in a level, so the middle stays easy to read
 const K=4; // rider plan uses the real open-spot count; Dec 26: 501+ used to drop to 3, aligned with the 1-500 rule
 const dens=Math.min(.95,(P1?-.03:P3?.04:0)+(arc?arc.dens:.72+Math.min(.12,n*.015)+(tier==='e'?-.06:tier==='h'?.05:tier==='x'?.1:0))+g*.06+(eU?.06:0)+(P2?.05:0)+(P2&&n>100?.04:0)+(tier==='h'&&n>300&&n<=500?.05:0));
 const minB=(P1?(tier==='m'?.22:tier==='h'||tier==='x'?.28:.1):P3?(tier==='e'?.18:tier==='m'?.24:tier==='h'?.45:.30):0)+(arc?arc.minBlocked:(Math.min(.6,.12+n*.05)+(hard?.08:0))*(tier==='e'?(eU?.9:.7):1)+(tier==='x'?.12:0))+g*.15+(eU&&arc?.15:0)+(P2?.14:0);
 const big=n<=10?0:tier==='x'?3:tier==='h'?1:tier==='e'&&!eU?-1:0; // harder levels get a bigger lot with more vehicles
 const more=n>=40&&tier!=='e'?2:eU?1:0; // from level 40, medium and hard levels are longer: a bigger lot and more vehicles
 const gs=tilt||tier==='x'?0:Math.round(g*6); // the lot grows with the rise, up to what fits a phone screen
 const grow=P5?(tier==='e'?1:tier==='m'?2:tier==='h'?4:5):P1?(tier==='m'?2:tier==='h'?4:tier==='x'?5:tier==='e'?1:0):P3?(tier==='e'?1:tier==='m'?2:tier==='h'?4:5):0;const R={n,hard,tier,cols:Math.min(36,(tilt?23+big*2:n<=1?13:n<=2?15:17+big*2)+more*2+gs+grow),rows:Math.min(42,(tilt?29+big*3:n<=1?17:21+big*3)+more*3+gs+grow),nc,
  dens,long:n<=2?1:.36+Math.min(.18,n*.012),van:n<5?0:.4,K,
  rmin:P1||P3?1:2,rmax:P1||P3?1:tier==='x'?3:n<=6?6:4,
  minBlocked:Math.min(.9,minB),minBus:(arc?arc.minBus:n<=1?10:n<=2?12:busTarget(n,tier))+more*4+((P1||P5)?(tier==='e'?2:tier==='m'?6:tier==='h'?10:tier==='x'?12:0):P3?0:0)+Math.round(g*(tilt||tier==='x'?4:12)),
  nf:n<=2?1:2,shape:tilt?{k:'blob'}:shapeFor(n),tilt,style:tilt?styleFor(n):null,beach:arc?arc.beach:isBeach(n),nl:P1||P3?1:(arc?arc.beach:isBeach(n))?6:4,arc};
 // Level 435 fix (Dec 22): it broke the drawn-up rules both ways - 55 cars on a 33x40 board shrank cars to pitch 7.14 (not the consistent size) and random tapping won 0%, far under the Hard 15-30% range. Reshaped to 26 rows so cars draw at the normal pitch, 7 colors, belt 6 (in feats), rider plan SALTP6 435:1. Measured: 41 cars, 688 riders, 22.5% random-tap wins (400 trials), solver-winnable, 4 spots.
 if(n===435){R.rows=26;R.minBus=42;R.nc=7}return R;
}
const VW=3,isBus=b=>b.len>5;
// tilted vehicles in open layouts: a free center (cx,cy) and heading in half-cells; TB is the vehicle list the checks read
let TB=[];
// scrambled boards wherever the level's extras allow them (garages, belts, barriers and the like need the tidy grid)
const GRIDONLY=['gar','belt','turn','bar','split','paint','tan','lt','heavy'];
const isTilt=n=>{const a=arcFor(n);if(a)return !!a.feats.tilt;if(n<=60){const h=handOf(n)||{};return !!h.tilt||!GRIDONLY.some(k=>h[k])}return !HARD(n)&&n%4!==0},
STYLES=['jumble','ring','twin','letter','swirl','fan','trio','herring'],
styleFor=n=>{const blk=Math.floor((n-1)/8),r=mulberry32(hashStr('style:'+blk)),p=shuffle(r,STYLES.slice());let s=p[(n-1)%8];if(n>1&&(n-1)%8===0&&s===styleFor(n-1))s=p[1];return s},isBeach=n=>n>=21&&Math.floor((n-21)/12)%2===0;
function obbOf(b,sh=0){return{c:[b.cx,b.cy],a:b.ang,hl:b.len/2-sh,hw:VW/2-sh}}
function obbAx(o){const c=Math.cos(o.a),s_=Math.sin(o.a);return[[c,s_],[-s_,c]]}
function obbHit(A,B){const dx=A.c[0]-B.c[0],dy=A.c[1]-B.c[1],rr=Math.hypot(A.hl,A.hw)+Math.hypot(B.hl,B.hw);if(dx*dx+dy*dy>rr*rr)return false; // far apart: cannot touch
 // separating-axis test on the 4 box axes, written without temporary arrays so level building stays fast
 const ca=Math.cos(A.a),sa=Math.sin(A.a),cb=Math.cos(B.a),sb=Math.sin(B.a),ax=[ca,-sa,cb,-sb],ay=[sa,ca,sb,cb];
 for(let k=0;k<4;k++){const x=ax[k],y=ay[k],eA=A.hl*Math.abs(ca*x+sa*y)+A.hw*Math.abs(-sa*x+ca*y),eB=B.hl*Math.abs(cb*x+sb*y)+B.hw*Math.abs(-sb*x+cb*y);if(Math.abs(dx*x+dy*y)>=eA+eB)return false}return true}
function obbC(o){const[f,g]=obbAx(o),out=[];for(const i of[-1,1])for(const j of[-1,1])out.push([o.c[0]+f[0]*o.hl*i+g[0]*o.hw*j,o.c[1]+f[1]*o.hl*i+g[1]*o.hw*j]);return out}
// sweep the strip ahead of a tilted vehicle for anything still parked in it
function tiltPath(b,occ){const f=[Math.cos(b.ang),Math.sin(b.ang)],sw={c:[b.cx+f[0]*45,b.cy+f[1]*45],a:b.ang,hl:45,hw:VW/2*.9};let best=-1,bd=1e9;
 for(let i=0;i<occ.length;i++){const o=occ[i];if(o<0||o>=10000||o===b.id)continue;const q=TB[o];if(!q||!q.tilt)continue;const Q=obbOf(q,.06);
  if(obbHit(sw,Q)){const g=Math.min(...obbC(Q).map(([x,y])=>(x-b.cx)*f[0]+(y-b.cy)*f[1]))-b.len/2;if(g<bd){bd=g;best=o}}}
 return best<0?{ok:true,steps:30}:{ok:false,steps:Math.max(0,bd),blocker:best}}
const tiltDir=a=>((Math.round(a/(Math.PI/2))+1)%4+4)%4;
// open layouts: vehicles scattered at many angles along the strokes of a big letter, with floor showing between them
const LETTERS={S:[[[.86,.1],[.3,.06],[.12,.28],[.4,.48],[.78,.56],[.88,.8],[.6,.94],[.12,.9]]],U:[[[.12,.06],[.12,.74],[.32,.94],[.68,.94],[.88,.74],[.88,.06]]],L:[[[.16,.05],[.16,.92],[.9,.92]]],
 Z:[[[.1,.08],[.9,.08],[.1,.92],[.9,.92]]],N:[[[.12,.94],[.12,.06],[.88,.94],[.88,.06]]],W:[[[.06,.06],[.28,.94],[.5,.42],[.72,.94],[.94,.06]]],V:[[[.08,.06],[.5,.94],[.92,.06]]],
 M:[[[.08,.94],[.1,.06],[.5,.6],[.9,.06],[.92,.94]]],X:[[[.1,.06],[.9,.94]],[[.9,.06],[.1,.94]]],O:[Array.from({length:13},(_,i)=>{const t=i/12*Math.PI*2;return[.5+.4*Math.cos(t),.5+.44*Math.sin(t)]})],
 C:[Array.from({length:9},(_,i)=>{const t=Math.PI*.3+i/8*Math.PI*1.4;return[.55+.42*Math.cos(t),.5+.44*Math.sin(t)]})]};
function placeTilt(r,P,F){const it=placeTiltG(r,P,F);let x;do x=it.next();while(!x.done);return x.value}
// built in small steps (it pauses every so often) so a level can be prepared in the background without a stutter
function* placeTiltG(r,P,F){let ops=0;
 const{cols,rows}=P,bs=[],ks=Object.keys(LETTERS),key=ks[Math.floor(r()*ks.length)],cell=new Set();P.letter=key;
 const X=u=>lerp(1.8,cols-1.8,u),Y=v=>lerp(1.8,rows-1.8,v),bucket=new Map();
 const lenPick=()=>{const q=r();return P.n>100&&P.n<=200?(q<.12?7:q<.32?6:q<.62?5:4):q<.30?7:q<.55?6:q<.82?5:4}; // capacities 40/24/16/8, footprint mix keeps boards spaced
 const tryPut=(cx,cy,ang,len,gap=.32)=>{const b={cx,cy,ang,len,tilt:true};if(obbC(obbOf(b)).some(([x,y])=>x<.2||y<.2||x>cols-.2||y>rows-.2))return false;
  const big=obbOf(b,-gap),R=Math.hypot(big.hl,big.hw)+3.9,bx0=Math.floor((cx-R)/4),bx1=Math.floor((cx+R)/4),by0=Math.floor((cy-R)/4),by1=Math.floor((cy+R)/4);
  for(let gx=bx0;gx<=bx1;gx++)for(let gy=by0;gy<=by1;gy++){const bk=bucket.get(gx*1000+gy);if(bk)for(const q of bk)if(obbHit(big,obbOf(q)))return false}const x=clamp(Math.floor(cx),0,cols-1),y=clamp(Math.floor(cy),0,rows-1);if(cell.has(y*cols+x))return false;
  b.x=x;b.y=y;b.dir=tiltDir(ang);b.h=b.dir%2===1;b.id=bs.length;bs.push(b);cell.add(y*cols+x);const key_=Math.floor(cx/4)*1000+Math.floor(cy/4);if(!bucket.has(key_))bucket.set(key_,[]);bucket.get(key_).push(b);return true};
 const angFor=(tx,ty)=>{const t=Math.atan2(ty,tx),k=r();const base=k<.4?t+(r()<.5?0:Math.PI):k<.65?t+Math.PI/2*(r()<.5?1:-1):Math.floor(r()*8)*Math.PI/4;return base+(r()-.5)*.5};
 // most levels: a scramble in one of several shapes, with angles of every kind, so no two boards look alike
 const style=P.style||'letter';P.style=style;
 if(style!=='letter'){const N=Math.round(P.minBus*1.7)+Math.floor(r()*6),ccx=cols/2+(r()-.5)*2,ccy=rows/2+(r()-.5)*2,R0=Math.min(cols,rows)*.42;
  const blobs=style==='twin'?[[cols*.3,rows*.32,.62],[cols*.7,rows*.68,.62]]:style==='trio'?[[cols*.28,rows*.25,.5],[cols*.72,rows*.45,.5],[cols*.35,rows*.76,.5]]:[[ccx,ccy,1]];
  const wob=[r()*6,r()*6,.12+r()*.16];
  const inBlob=(x,y)=>blobs.some(([bx,by,s])=>{const dx=(x-bx)/(cols*.46*s),dy=(y-by)/(rows*.46*s),a=Math.atan2(dy,dx),k=1+wob[2]*Math.sin(3*a+wob[0])+wob[2]*.6*Math.sin(5*a+wob[1]);return dx*dx+dy*dy<k*k});
  const sample=()=>{if(style==='ring'){const a=r()*Math.PI*2,rr=R0*(.62+r()*.38);return[ccx+Math.cos(a)*rr*cols/Math.min(cols,rows),ccy+Math.sin(a)*rr*rows/Math.min(cols,rows),a]}
   if(style==='swirl'){const t=r(),a=t*Math.PI*4+wob[0],rr=R0*(.18+.82*t);return[ccx+Math.cos(a)*rr*1.05,ccy+Math.sin(a)*rr*1.25,a]}
   for(let k=0;k<40;k++){const x=lerp(1.4,cols-1.4,r()),y=lerp(1.4,rows-1.4,r());if(inBlob(x,y))return[x,y,Math.atan2(y-ccy,x-ccx)]}return[ccx,ccy,0]};
  const aStyle=style==='ring'?(r()<.5?'tan':'rad'):style==='swirl'?'tan':style==='fan'?'rad':style==='herring'?'herr':'any';
  const angOf=(x,y,a)=>{const j=(r()-.5)*.7;if(aStyle==='tan')return a+Math.PI/2*(r()<.8?1:-1)+j;if(aStyle==='rad')return a+(r()<.7?0:Math.PI)+j;
   if(aStyle==='herr')return(Math.floor(y/3.2)%2?1:-1)*Math.PI/4+(r()<.5?0:Math.PI)+j*.6;return r()<.45?Math.floor(r()*8)*Math.PI/4+j:r()*Math.PI*2};
  for(let tries=0,miss=0;bs.length<N&&tries<N*60&&miss<260;tries++){const[x,y,a]=sample();if(tryPut(x,y,angOf(x,y,a),lenPick(),.08))miss=0;else miss++;if(++ops%150===0)yield}}
 else for(const st of LETTERS[key]){const pts=st.map(([u,v])=>[X(u),Y(v)]);
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],L_=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/L_,ty=(b[1]-a[1])/L_;
   for(let d=r()*1.2,sd=0;d<L_;d+=2.5+r()*1.3,sd++){const off=(sd%2?1:-1)*(1.1+r()*1.4),cx=a[0]+tx*d-ty*off,cy=a[1]+ty*d+tx*off;for(let t=0;t<6;t++)if(tryPut(cx+(r()-.5)*.8,cy+(r()-.5)*.8,angFor(tx,ty),lenPick()))break;if(++ops%40===0)yield}}}
 // a few loose ones scattered around the letter
 if(style==='letter')for(let k=0,tries=0;k<10&&tries<300;tries++)if(tryPut(lerp(1.5,cols-1.5,r()),lerp(1.5,rows-1.5,r()),Math.floor(r()*8)*Math.PI/4+(r()-.5)*.5,lenPick()))k++;
 // keep what can all leave: turn the stuck ones round once, then drop whatever still cannot get out
 TB=bs;const o=new Array(cols*rows).fill(-1);bs.forEach(b=>o[b.y*cols+b.x]=b.id);
 const runG=function*(){const gone=new Set();for(let prog=true;prog;){prog=false;for(const b of bs){if(gone.has(b.id)||o[b.y*cols+b.x]!==b.id)continue;if(tiltPath(b,o).ok){gone.add(b.id);o[b.y*cols+b.x]=-1;prog=true}}yield;TB=bs}return gone};
 let gone=yield* runG();bs.forEach(b=>{if(o[b.y*cols+b.x]===b.id){b.ang+=Math.PI;b.dir=tiltDir(b.ang);b.h=b.dir%2===1}});
 bs.forEach(b=>{if(gone.has(b.id))o[b.y*cols+b.x]=b.id});gone=yield* runG();
 const nb=bs.filter(b=>gone.has(b.id)).map((b,i)=>({...b,id:i}));
 TB=nb;const o3=new Array(cols*rows).fill(-1);nb.forEach(b=>o3[b.y*cols+b.x]=b.id);
 const nBlk=nb.filter(b=>!tiltPath(b,o3).ok).length,blocked=nBlk/Math.max(1,nb.length);
 return{buses:nb,gars:[],bars:[],split:null,blocked,o3,free:nb.length-nBlk};
}
 // vehicles are 3 half-cells wide; a car is 4 long, a van 5, a bus 7
function dims(b){return b.tilt?[1,1]:b.h?[b.len,VW]:[VW,b.len]}
function cellsOf(b){const[w,h]=dims(b),a=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++)a.push([b.x+x,b.y+y]);return a}
function pathCheck(b,occ,cols,rows,dir){ // sweep the lane ahead of the vehicle: {ok, steps, blocker}
 if(b.tilt)return tiltPath(b,occ);
 const[w,h]=dims(b),d=dir??b.dir,own=30000+(b.gar??-9);
 for(let k=1;;k++){
  const c=[];for(let j=0;j<VW;j++)c.push(d===0?[b.x+j,b.y-k]:d===2?[b.x+j,b.y+h-1+k]:d===1?[b.x+w-1+k,b.y+j]:[b.x-k,b.y+j]);
  const[cx,cy]=c[0];if(cx<0||cy<0||cx>=cols||cy>=rows){if(d===2&&cy>=rows&&TB.some(x=>x.belt))return{ok:false,steps:k-1,blocker:-2};return{ok:true,steps:k-1}} // the conveyor belt runs along the bottom: nothing drives down across it
  for(const[x,y]of c){const o=occ[y*cols+x];if(o>=0&&o!==b.id&&o!==own)return{ok:false,steps:k-1,blocker:o}}
 }
}
// can it leave now? a turning vehicle may use either end
function canGo(b,occ,cols,rows){if(b.belt)return beltCol(occ,cols,rows)>=0?0:-1;if(pathCheck(b,occ,cols,rows).ok)return b.dir;if(b.turn){const d=(b.dir+2)%4;if(pathCheck(b,occ,cols,rows,d).ok)return d}return-1}
// a belt car can leave from any column whose whole height is clear, since the belt carries it past every column
function beltCol(occ,cols,rows,x0){const ok=x=>{if(x<0||x>cols-VW)return false;for(let y=0;y<rows;y++)for(let j=0;j<VW;j++)if(occ[y*cols+x+j]>=0)return false;return true};
 if(x0!==undefined)return ok(x0)?x0:-1;for(let x=0;x<=cols-VW;x++)if(ok(x))return x;return-1}
// play the lot out greedily under the strictest reading (garage lanes stay closed until the garage is empty): what can leave, in what order
function drain(P,bs,gars,bars,split,strict,opt){
 const{cols,rows}=P,o=new Array(cols*rows).fill(-1),at=(x,y)=>y*cols+x;
 gars.forEach(g=>{g.box.forEach(([x,y])=>o[at(x,y)]=10000+g.id);if(strict)g.lane.forEach(([x,y])=>o[at(x,y)]=30000+g.id)});
 const bo=bars.map(b=>({...b,open:false}));bo.forEach(b=>b.cells.forEach(([x,y])=>o[at(x,y)]=20000+b.id));
 const on=new Set(),gq=gars.map(g=>g.q.slice(1));
 const wpend=[];bs.forEach(b=>{if(b.belt){on.add(b.id);return}if(b.wt){wpend.push(b);return}if(b.gar===undefined||gars[b.gar].q[0]===b.id){on.add(b.id);cellsOf(b).forEach(([x,y])=>o[at(x,y)]=b.id)}});
 let dep=opt&&+opt.dep||0,lf=opt&&+opt.lf||0;const gone=[];
 // second wave: a waiting car drives in once enough vehicles have left and its spot is clear
 const lane=new Set();gars.forEach(g=>g.lane.forEach(([x,y])=>lane.add(at(x,y))));
 const wIn=()=>{for(let i=0;i<wpend.length;i++){const b=wpend[i];if(dep>=b.wt&&cellsOf(b).every(([x,y])=>o[at(x,y)]===-1&&!lane.has(at(x,y)))){wpend.splice(i--,1);on.add(b.id);cellsOf(b).forEach(([x,y])=>o[at(x,y)]=b.id)}}};wIn();
 // traffic lights: their vehicles turn round every 3 departures, or at once when nothing else can move
 const eff=b=>b.lt&&lf%2?{...b,dir:(b.dir+2)%4}:b;
 const locked=b=>(split&&b.part===2&&[...on].some(i=>bs[i].part===1))||(b.lock>0&&dep<b.lock);
 const settle=()=>{let lts=false;for(const id of on){const b=bs[id];if(b.lt)lts=true;if(!locked(b)&&canGo(eff(b),o,cols,rows)>=0)return}if(lts)lf++};
 const go=b=>{on.delete(b.id);gone.push(b.id);dep++;if(!b.belt)cellsOf(b).forEach(([x,y])=>o[at(x,y)]=strict&&b.gar!==undefined?30000+b.gar:-1);
  if(b.gar!==undefined){const nx=gq[b.gar].shift();if(nx!==undefined){on.add(nx);cellsOf(bs[nx]).forEach(([x,y])=>o[at(x,y)]=nx)}else if(strict)gars[b.gar].lane.forEach(([x,y])=>{if(o[at(x,y)]===30000+b.gar)o[at(x,y)]=-1})}
  for(const br of bo)if(!br.open&&dep>=br.n){br.open=true;br.cells.forEach(([x,y])=>o[at(x,y)]=-1)}
  wIn();if(dep%3===0&&bs.some(q=>q.lt&&on.has(q.id)))lf++;settle()};
 settle();
 return{o,on,go,locked,gone,bo,eff,wpend,get dep(){return dep},get lf(){return lf}};
}
function placeLot(r,P,F){const it=placeLotG(r,P,F);let x;do x=it.next();while(!x.done);return x.value}
function* placeLotG(r,P,F){let ops=0;
 const{cols,rows}=P,occ=new Array(cols*rows).fill(-1),M=shapeMask(P.shape.k,cols,rows);
 let bs=[],used=0;const gars=[],bars=[];const area=M.reduce((a,v)=>a+v,0),goal=P.dens*area;
 const at=(x,y)=>y*cols+x,inb=(x,y)=>x>=0&&y>=0&&x<cols&&y<rows;
 const freeC=(x,y)=>inb(x,y)&&M[at(x,y)]&&occ[at(x,y)]<0;
 const fits=b=>cellsOf(b).every(([x,y])=>freeC(x,y));
 const put=b=>{b.id=bs.length;cellsOf(b).forEach(([x,y])=>occ[at(x,y)]=b.id);bs.push(b);const[w,h]=dims(b);used+=w*h};
 const lenPick=()=>{const q=r();return P.n<=2?4:P.n>100&&P.n<=200?(q<.12?7:q<.32?6:q<.62?5:4):q<.35?7:q<.60?6:q<.85?5:4}; // capacities 40/24/16/8
 const cb=(lo,hi)=>Math.round(lerp(lo,hi,(r()+r()+r())/3));
 // garages and belts: a box with a lane in front; its vehicles roll out one at a time
 for(let gi=0,tries=0;gi<F.gar&&tries<400;tries++){
  const kind='garage',dep=3,dir0=r()<.5?0:ri(r,1,3),dir=F.belt&&dir0===2?0:dir0,h=dir===1||dir===3;
  const bw=h?dep:VW,bh=h?VW:dep,x=cb(0,cols-bw),y=cb(0,rows-bh),box=[],lane=[];
  for(let j=0;j<bh;j++)for(let i=0;i<bw;i++)box.push([x+i,y+j]);
  for(let k=1;k<=7;k++)for(let j=0;j<VW;j++)lane.push(dir===0?[x+j,y-k]:dir===2?[x+j,y+bh-1+k]:dir===1?[x+bw-1+k,y+j]:[x-k,y+j]);
  if(!box.every(([a,c])=>freeC(a,c))||!lane.every(([a,c])=>inb(a,c)&&occ[at(a,c)]<0))continue;
  const g={id:gi,kind,x,y,w:bw,h:bh,dir,box,lane,q:[]};
  box.forEach(([a,c])=>occ[at(a,c)]=10000+gi);lane.forEach(([a,c])=>occ[at(a,c)]=30000+gi);used+=box.length;
  const cnt=ri(r,3,5);
  for(let k=0;k<cnt;k++){const len=lenPick(),v={len,h,dir,gar:gi};
   if(dir===0){v.x=x;v.y=y-len}else if(dir===2){v.x=x;v.y=y+bh}else if(dir===1){v.x=x+bw;v.y=y}else{v.x=x-len;v.y=y}
   v.id=bs.length;bs.push(v);g.q.push(v.id);if(!k){cellsOf(v).forEach(([a,c])=>occ[at(a,c)]=v.id);used+=len*VW}}
  gars.push(g);gi++}
 for(let a=0;a<1600&&used<goal;a++){if(++ops%200===0)yield;
  const len=lenPick(),h=r()<.5,[w,hh]=dims({len,h});
  const b={x:cb(0,cols-w),y:cb(0,rows-hh),len,h,dir:h?(r()<.5?1:3):(r()<.7||F.belt?0:2)}; // with a belt along the bottom, nothing faces down
  if(r()<.3){if(h)b.y=Math.min(rows-hh,Math.round(b.y/VW)*VW);else b.x=Math.min(cols-w,Math.round(b.x/VW)*VW)} // scattered like a real lot: only a few line up in rows and columns
  if(!fits(b))continue;put(b);
  const mx=cols-w-b.x;if(r()<.15&&mx!==b.x){const m={x:mx,y:b.y,len,h,dir:b.dir===1?3:b.dir===3?1:b.dir};if(fits(m))put(m)}
 }
 // barriers: a gate bar right in front of a vehicle that lifts after a few vehicles have left
 for(let bi=0,tries=0;bi<F.bar&&tries<120&&bs.length;tries++){const b=bs[Math.floor(r()*bs.length)];if(b.gar!==undefined)continue;
  const[w,h]=dims(b),d=b.dir,cells=[];for(let j=0;j<VW;j++)cells.push(d===0?[b.x+j,b.y-1]:d===2?[b.x+j,b.y+h]:d===1?[b.x+w,b.y+j]:[b.x-1,b.y+j]);
  if(!cells.every(([a,c])=>inb(a,c)&&occ[at(a,c)]<0))continue;
  bars.push({id:bi,cells,n:ri(r,2,4),dir:d,h:d===0||d===2});cells.forEach(([a,c])=>occ[at(a,c)]=20000+bi);bi++}
 // turning vehicles (not in garages)
 const plain=bs.filter(b=>b.gar===undefined);shuffle(r,plain).slice(0,F.turn).forEach(b=>b.turn=true);
 // the conveyor belt under the lot: small cars ride across between two tunnels and leave up any clear column
 for(let k=0;k<F.belt;k++)bs.push({id:bs.length,len:4,h:false,dir:0,belt:true,x:0,y:rows+1});
 // two-part lot: the back rows stay closed until the front rows are clear
 let split=null;if(F.split){split=Math.round(rows*.5);const cy=b=>{const[w,h]=dims(b);return b.y+h/2};
  bs.forEach(b=>b.part=b.belt?2:b.gar!==undefined?(gars[b.gar].y+gars[b.gar].h/2<split?1:2):cy(b)<split?1:2)}
 // keep only what can all leave (leaving never blocks anyone, gates only open, so a greedy run finds the full set)
 const D=drain(P,bs,gars,bars,split,true);
 TB=bs;for(let prog=true;prog;){prog=false;for(const id of[...D.on]){const b=bs[id];if(D.locked(b)||canGo(b,D.o,cols,rows)<0)continue;D.go(b);prog=true}}
 const keepG=gars.filter(g=>D.gone.includes(g.q[0])),ok=new Set(D.gone);
 const keep=bs.filter(b=>ok.has(b.id)&&(b.gar===undefined||keepG.includes(gars[b.gar])));
 const map=new Map();keep.forEach((b,i)=>{map.set(b.id,i)});
 const gNew=keepG.map((g,i)=>({...g,id:i,q:g.q.map(id=>map.get(id))}));
 const nb=keep.map((b,i)=>{const c={...b,id:i};if(b.gar!==undefined)c.gar=keepG.indexOf(gars[b.gar]);return c});
 const barNew=D.bo.filter(b=>b.open).map((b,i)=>({id:i,cells:b.cells,n:b.n,dir:b.dir,h:b.h}));
 if(split&&!(nb.some(b=>b.part===1)&&nb.some(b=>b.part===2))){split=null;nb.forEach(b=>delete b.part)}
 // how many start blocked (in play, empty garage lanes are open road)
 const o3=new Array(cols*rows).fill(-1);gNew.forEach(g=>g.box.forEach(([x,y])=>o3[at(x,y)]=10000+g.id));barNew.forEach(b=>b.cells.forEach(([x,y])=>o3[at(x,y)]=20000+b.id));
 const lotB=nb.filter(b=>!b.belt&&(b.gar===undefined||gNew[b.gar].q[0]===b.id));lotB.forEach(b=>cellsOf(b).forEach(([x,y])=>o3[at(x,y)]=b.id));
 TB=nb;const nBlk=lotB.filter(b=>canGo(b,o3,cols,rows)<0).length,blocked=nBlk/Math.max(1,lotB.length);
 return{buses:nb,gars:gNew,bars:barNew,split,blocked,o3,free:lotB.length-nBlk};
}
const capOf=b=>b.color===LIMO?6:b.len>=7?40:b.len===6?24:b.len===5?16:8; // one design per capacity: wagon 8, shuttle 16, coach 24, double bus 40, limo 6
const plainV=b=>!b.wt&&b.gar===undefined&&!b.belt&&b.sc===undefined&&!b.tilt&&b.color!==LIMO&&!b.turn&&!b.hid&&!b.lock&&!b.lt&&b.tan===undefined&&!b.heavy&&b.pc===undefined&&!b.part;
const bays=b=>b.heavy?2:1;
// the new ideas that change the lot: traffic lights, linked pairs, heavy rigs, paint arches
function addNew(P,F,buses,o3,r,lvl){const{cols,rows}=P;
 if(P.tilt)return;
 if(F.lt){const c=shuffle(r,buses.filter(plainV)).slice(0,F.lt);c.forEach(b=>b.lt=1)}
 if(F.tan){let k=0;for(const a of shuffle(r,buses.filter(plainV))){if(k>=F.tan)break;if(!plainV(a))continue;
   const[w,h]=dims(a),bx=a.dir===1?a.x-w:a.dir===3?a.x+w:a.x,by=a.dir===0?a.y+h:a.dir===2?a.y-h:a.y;
   const b=buses.find(q=>q!==a&&plainV(q)&&q.h===a.h&&q.dir===a.dir&&q.len===a.len&&Math.abs(q.x-bx)<=(a.h?1:0)&&Math.abs(q.y-by)<=(a.h?0:1)&&(a.h?q.y===a.y:q.x===a.x));
   if(!b)continue;a.tan=b.id;b.tan=a.id;k++}}
 if(F.heavy){const c=shuffle(r,buses.filter(b=>plainV(b)&&b.len>=7)).slice(0,F.heavy);c.forEach(b=>b.heavy=1)}
 if(F.paint){let k=0;for(const b of shuffle(r,buses.filter(plainV))){if(k>=F.paint)break;const[w,h]=dims(b),d=b.dir,cells=[];
   for(let j=0;j<VW;j++)cells.push(d===0?[b.x+j,b.y-1]:d===2?[b.x+j,b.y+h]:d===1?[b.x+w,b.y+j]:[b.x-1,b.y+j]);
   if(!cells.every(([x,y])=>x>=0&&y>=0&&x<cols&&y<rows&&o3[y*cols+x]<0))continue;
   if(lvl.arches.some(a=>a.cells.some(([x,y])=>cells.some(([p,q])=>Math.abs(p-x)+Math.abs(q-y)<2))))continue;
   const others=lvl.cols_.filter(c=>c!==b.color);if(!others.length)break;b.pc=others[Math.floor(r()*others.length)];lvl.arches.push({cells,c:b.color,bid:b.id,dir:d});k++}}
}
function clearNew(buses,lvl){buses.forEach(b=>{delete b.lt;delete b.tan;delete b.heavy;delete b.pc});lvl.arches=[]}
// plan a winning run with K spots, then write the crowd from it in solid blocks of whole rows
function planRun(P,F,buses,gars,bars,split,r){const it=planRunG(P,F,buses,gars,bars,split,r);let x;do x=it.next();while(!x.done);return x.value}
// last-resort rider plan for levels whose normal plan deadlocks (empty queue): send vehicles out one at a
// time in a drain order that works, each vehicle's riders arriving before the next vehicle is needed.
// Only reached when every normal attempt failed, so tuned levels never re-roll.
function planSeq(P,buses,gars,bars,split,r){
 const D=drain(P,buses,gars,bars,split,false),queue=[],fc=[0,0];
 while(D.gone.length<buses.length){
  const free=shuffle(r,[...D.on].filter(id=>{const b=buses[id];return !D.locked(b)&&canGo(D.eff(b),D.o,P.cols,P.rows)>=0&&(b.tan===undefined||D.on.has(b.tan))}));
  if(!free.length)return null;
  const b=buses[free[0]],grp=b.tan!==undefined?[b,buses[b.tan]]:[b];
  for(const v of grp){D.go(v);
   if(v.sc!==undefined){for(let i=0;i<v.cap/2;i++){const f=P.nf>1&&fc[1]<fc[0]?1:0;fc[f]++;const q={c:v.color,f};if(v.wt)q.wv=v.id;queue.push(q)}
    for(let i=0;i<v.cap/2;i++){const f=P.nf>1&&fc[1]<fc[0]?1:0;fc[f]++;const q={c:v.sc,f};if(v.wt)q.wv=v.id;queue.push(q)}}
   else for(let i=0;i<v.cap;i++){const f=P.nf>1&&fc[1]<fc[0]?1:0;fc[f]++;const q={c:v.color,f};if(v.wt)q.wv=v.id;queue.push(q)}}}
 return queue}
function* planRunG(P,F,buses,gars,bars,split,r){
 const D=drain(P,buses,gars,bars,split,false),parked=[],queue=[],fc=[0,0];let used=0,fulls=0,gid=0,lugLeft=F.lug?ri(r,2,3):0;
 const can=b=>!D.locked(b)&&canGo(D.eff(b),D.o,P.cols,P.rows)>=0;
 // decoys (medium and harder levels): a few vehicles that are free from the start and block nobody, whose riders come
 // last. Sending one out early ties up a spot for most of the level, so on hard levels an early slip costs the level.
 const fs={};let fsN=0;const pL=EASEPLAN[P.n]?({8:.9,1:.85,7:.78,2:.7,6:.62,3:.55,5:.3,4:0})[EASEPLAN[P.n]]:P.n<=10?0:P.n>200&&P.n<=500?1:P.tier==='x'?1:P.tier==='h'?1:P.tier==='m'?.92:.55;
 const decoys=new Set();{const nd0=P.n>100&&P.n<=200?(P.tier==='e'?8:P.tier==='m'?16:P.tier==='h'?40:30):P.n<=100||(P.n>200&&P.n<=500)?(P.tier==='e'?8:P.tier==='m'?14:P.tier==='h'?22:P.tier==='x'?26:0):P.tier==='m'?2:P.tier==='h'?4:P.tier==='x'?6:0;const nd=EASEPLAN[P.n]===8?Math.ceil(nd0*3/4):EASEPLAN[P.n]===1?Math.ceil(nd0/2):EASEPLAN[P.n]===7?Math.ceil(nd0/4):EASEPLAN[P.n]?0:nd0;if(nd&&P.n>10){
  const free=[...D.on].filter(id=>{const b=buses[id];return can(b)&&!b.belt&&b.sc===undefined&&b.gar===undefined&&b.tan===undefined&&!b.heavy&&!b.lt&&!b.hid&&b.color!==LIMO&&!b.lock&&b.pc===undefined});
  const others=[...D.on].map(id=>buses[id]).filter(b=>!b.belt);
  for(const id of shuffle(r,free)){if(decoys.size>=nd)break;const b=buses[id],o2=D.o.slice();cellsOf(b).forEach(([x,y])=>o2[y*P.cols+x]=-1);
   if(others.every(o=>o===b||(canGo(D.eff(o),D.o,P.cols,P.rows)>=0)===(canGo(D.eff(o),o2,P.cols,P.rows)>=0)))decoys.add(id)}}}
 const pairOk=b=>{const p=buses[b.tan];if(!D.on.has(p.id)||D.locked(p))return false;const o2=D.o.slice();cellsOf(b).forEach(([x,y])=>o2[y*P.cols+x]=-1);return canGo(D.eff(p),o2,P.cols,P.rows)>=0};
 for(let guard=0;guard<9000;guard++){if(guard%4===3){yield;TB=buses}
  for(;;){yield;TB=buses;let free=[...D.on].filter(id=>{const b=buses[id];if(!can(b))return false;const w=b.tan!==undefined?2:bays(b);return used+w<=P.K&&(b.tan===undefined||pairOk(b))});if(!free.length)break;
   if(decoys.size){const nd=free.filter(id=>!decoys.has(id));if(nd.length||parked.length)free=nd;if(!free.length)break}
   // harder levels plan the run "deepest first": the vehicle that most recently became free goes next, so riders arrive
   // for vehicles you have to dig out, and the easy-looking free vehicles' riders come later
   for(const id of free)if(fs[id]===undefined)fs[id]=++fsN;
   const pick=r()<pL?free.reduce((m,id)=>fs[id]>fs[m]?id:m,free[0]):free[Math.floor(r()*free.length)];
   const b=buses[pick],grp=b.tan!==undefined?[b,buses[b.tan]]:[b];
   for(const v of grp){D.go(v);parked.push(v.sc!==undefined?{id:v.id,left:v.cap,leftA:v.cap/2,leftB:v.cap/2,side:0,w:bays(v)}:{id:v.id,left:v.cap,w:bays(v)});used+=bays(v)}}
  if(!parked.length)break;
  const p=P.n>100&&P.n<=200?parked[0]:parked[Math.floor(r()*parked.length)];
  // Split Car: emit chunks alternating halves (A=color, B=sc), each half exactly cap/2 riders,
  // never a tour-group or luggage tag; the bay frees only when both halves are done.
  if(p.leftA!==undefined){if(!p.leftA)p.side=1;else if(!p.leftB)p.side=0;const side=p.side,room=side?p.leftB:p.leftA,k=Math.min(room,P.nl*ri(r,P.rmin,P.rmax));
   const f=P.nf>1&&fc[1]<fc[0]?1:0;fc[f]+=k;
   for(let i=0;i<k;i++){const q={c:side?buses[p.id].sc:buses[p.id].color,f};if(buses[p.id].wt)q.wv=p.id;queue.push(q)}
   if(side)p.leftB-=k;else p.leftA-=k;p.left-=k;p.side=side?0:1;
   if(!p.left){parked.splice(parked.indexOf(p),1);used-=p.w;fulls++}continue}
  const k=Math.min(p.left,P.nl*ri(r,P.rmin,P.rmax));
  const f=P.nf>1&&fc[1]<fc[0]?1:0;fc[f]+=k;
  const g=F.grp&&k>=6&&r()<.3?++gid:0,lug=lugLeft>0&&fulls>=1&&!g&&r()<.35;if(lug)lugLeft--;
  for(let i=0;i<k;i++){const q={c:buses[p.id].color,f};if(g)q.g=g;if(lug)q.lug=1;if(buses[p.id].wt)q.wv=p.id;queue.push(q)}
  p.left-=k;if(!p.left){parked.splice(parked.indexOf(p),1);used-=p.w;fulls++}
 }
 if(D.gone.length!==buses.length)return null;return queue;
}
// Dec 20 (his rules), levels 1-200 first: the waiting lines stand in color groups so the player can see which color
// comes next, and with two roads the left line goes first and empties before the right one starts. The planned
// arrival order is kept as closely as possible: a block of riders is only pulled forward to join the same color
// standing within the next QGROUP_W riders, so nobody arrives far earlier than planned. Tourist groups and
// hidden-luggage riders stay whole; luggage groups by its grey look (never by its secret color). Wave-car riders keep
// their own block, placed between two color groups. The level's queue itself is rewritten, so the solver, the
// difficulty research and the game all see the same order.
const QGROUP_W=globalThis.__qW??12,QGROUP_MAX=200,QGROUP_MIN=4,QGROUP_REACH=globalThis.__qR??8;
function lineUp(queue,nf,n){if(globalThis.__qOff===true||n>QGROUP_MAX||!queue.length)return queue;const key=q=>q.lug?'L':q.c;
 const blocks=[];queue.forEach((q,i)=>{if(q.wv!==undefined)return;const b=blocks[blocks.length-1];
  if(b&&b.k===key(q)&&b.g===(q.g||0)&&b.last===i-1){b.r.push(i);b.last=i}else blocks.push({k:key(q),g:q.g||0,r:[i],last:i,pos:i})});
 const order=[],used=new Array(blocks.length).fill(false);
 for(let a=0;a<blocks.length;a++){if(used[a])continue;used[a]=true;const grp=[blocks[a]];let lim=blocks[a].last+QGROUP_W;
  for(let b=a+1;b<blocks.length&&blocks[b].pos<=lim;b++){if(used[b]||blocks[b].k!==blocks[a].k)continue;used[b]=true;grp.push(blocks[b]);lim=blocks[b].last+QGROUP_W}
  order.push(grp.flatMap(b=>b.r))}
 // a group too small to fill a row (2-3 stray riders) joins the nearest group of its color, so a line never shows a
 // little patch of mixed color; only a color with no other group nearby can stay small
 const kOf=g=>key(queue[g[0]]);
 for(let guard=0;guard<400;guard++){const k=order.findIndex(g=>g.length<QGROUP_MIN&&!g.small);if(k<0)break;let best=-1,bd=1e9;
  for(let j=0;j<order.length;j++){if(j===k||kOf(order[j])!==kOf(order[k]))continue;const d=Math.abs(j-k)+(j<k?.5:0);if(d<bd){bd=d;best=j}}
  if(best<0||bd>QGROUP_REACH){order[k].small=1;if(order.every(g=>g.length>=QGROUP_MIN||g.small))break;continue}
  order[best]=order[best].concat(order[k]).sort((a,b)=>a-b);order.splice(k,1)}
 for(let k=order.length-1;k>0;k--)if(kOf(order[k])===kOf(order[k-1])){order[k-1]=order[k-1].concat(order[k]);order.splice(k,1)}
 // the left road takes the first half of the groups (whole groups only), the right road the rest
 const tot=order.reduce((a,g)=>a+g.length,0);let acc=0;const fOf={},gOf={};
 order.forEach((g,k)=>{const f=nf>1&&acc>=tot/2?1:0;acc+=g.length;g.forEach(i=>{fOf[i]=f;gOf[i]=k})});
 // wave riders: just before the group of the rider who originally followed them, on that rider's road
 const before={};queue.forEach((q,i)=>{if(q.wv===undefined)return;let j=i+1;while(j<queue.length&&queue[j].wv!==undefined)j++;
  const k=j<queue.length?gOf[j]:order.length;(before[k]=before[k]||[]).push({i,f:j<queue.length?fOf[j]:(nf>1?1:0)})});
 const out=[];for(let k=0;k<=order.length;k++){for(const w of before[k]||[])out.push({...queue[w.i],f:w.f});if(k<order.length)for(const i of order[k])out.push({...queue[i],f:fOf[i]})}
 return out}
// ===== second wave: from level 100, after a set number of vehicles leave, 1-5 new cars drive into the free space =====
function waveSpec(n,tier){if(n<100)return null;const W=tier==='e'?(n>=300?1:0):tier==='m'?(n>=375?2:1):(n>=375?3:2);if(!W)return null;
 const fr=W===1?[.4]:W===2?[.3,.6]:[.25,.45,.65],lo=n>=250?2:1,hi=Math.min(5,2+Math.floor((n-100)/100));return{W,fr,lo,hi}}
function addWaves(P,F,best,r){const S=waveSpec(P.n,P.tier);if(!S||P.tilt)return;const bs=best.buses,{gars,bars,split}=best;
 const M=shapeMask(P.shape.k,P.cols,P.rows),at=(x,y)=>y*P.cols+x,lane=new Set();gars.forEach(g=>g.lane.forEach(([x,y])=>lane.add(at(x,y))));
 // one order a player could send vehicles out in, to see which spots are free at each wave
 const D0=drain(P,bs,gars,bars,split,true),ord=[];for(let prog=true;prog;){prog=false;for(const id of[...D0.on]){const b=bs[id];if(D0.locked(b)||canGo(D0.eff(b),D0.o,P.cols,P.rows)<0)continue;ord.push(id);D0.go(b);prog=true}}
 const N=ord.length;if(N<6)return;
 for(let tries=0;tries<6;tries++){const added=[];
  for(let k=0;k<S.W;k++){const wt=Math.max(2,Math.round(N*S.fr[k]));const D=drain(P,bs,gars,bars,split,true);for(let i=0;i<wt&&i<ord.length;i++)if(D.on.has(ord[i]))D.go(bs[ord[i]]);
   const o=D.o.slice();for(const w of added)cellsOf(w).forEach(([x,y])=>o[at(x,y)]=w.id);
   const want=ri(r,S.lo,S.hi);let put=0;
   for(let a=0;a<300&&put<want;a++){const len=(()=>{const q=r();return q<.15?7:q<.40?6:q<.70?5:4})(),h=r()<.5,[w,hh]=dims({len,h});
    const b={x:Math.floor(r()*(P.cols-w+1)),y:Math.floor(r()*(P.rows-hh+1)),len,h,dir:h?(r()<.5?1:3):(r()<.7||F.belt?0:2),wt,wv:k+1};
    if(!cellsOf(b).every(([x,y])=>x>=0&&y>=0&&x<P.cols&&y<P.rows&&M[at(x,y)]&&o[at(x,y)]===-1&&!lane.has(at(x,y))))continue;
    if(canGo(b,o,P.cols,P.rows)<0&&r()<.6)continue; // most wave cars can leave at once; some park in behind others
    b.id=bs.length+added.length;added.push(b);cellsOf(b).forEach(([x,y])=>o[at(x,y)]=b.id);put++}}
  if(!added.length)return;
  bs.push(...added);if(drainOK(P,{...best,buses:bs}))return;bs.splice(bs.length-added.length,added.length)}}
// levels are built ahead of time, a little each frame, and kept: the next level is ready before the plane flies over
const LVCACHE=new Map();let preGen=null;
const cloneLv=o=>typeof structuredClone==='function'?structuredClone(o):JSON.parse(JSON.stringify(o));
function keepLv(n,v){LVCACHE.set(n,v);while(LVCACHE.size>4)LVCACHE.delete(LVCACHE.keys().next().value)}
function genLevel(n){if(!LVCACHE.has(n)){const it=preGen&&preGen.n===n?preGen.it:genSteps(n);if(preGen&&preGen.n===n)preGen=null;let x;do x=it.next();while(!x.done);keepLv(n,x.value)}return cloneLv(LVCACHE.get(n))}
// start building a level in the background
function pregen(n){if(n<1||n>9999||LVCACHE.has(n)||(preGen&&preGen.n===n))return;preGen={n,it:genSteps(n)}}
// run the background build for a few milliseconds of this frame, then hand the shared vehicle list back to the game
function pregenTick(ms){if(!preGen)return;const saved=TB,t0=performance.now();try{while(performance.now()-t0<ms){const x=preGen.it.next();if(x.done){keepLv(preGen.n,x.value);preGen=null;break}}}catch(e){preGen=null}finally{TB=saved}}
// can every vehicle on this board get out in some order? (a board where two vehicles block each other for good is thrown away)
function drainOK(P,g){const saved=TB;TB=g.buses;try{const D=drain(P,g.buses,g.gars,g.bars,g.split,false);for(let prog=true;prog;){prog=false;for(const id of[...D.on]){const b=g.buses[id];if(canGo(D.eff(b),D.o,P.cols,P.rows)>=0){D.go(b);prog=true}}}return D.gone.length===g.buses.length}finally{TB=saved}}
// levels whose first rider plan left fewer than 2 ways to win (found by tests/checkall.js): they use another plan
// levels whose first pick of layout left only one vehicle free at the start: these need at least 3 free, so there is a real choice
const OPEN3=new Set([96,193,287,336,453,512,515,532,588,647,773,830,837,863,932,940,980]);
// Dec 22 (his call): consistent car size on every map. If a board's occupied
// rectangle is too tall/wide for full-size cars at pitch >= 10.5 on a phone,
// remove the fewest edge cars that make it fit (wave spots are re-placed inside
// the kept rectangle first). Runs after placement + waves, before colors/queue,
// so riders, par and objectives rebuild from the pruned board automatically.
// Save is keyed by level number and untouched: progress cannot be erased here.
// Candidate rectangles are tried cheapest-first until one still drains fully
// (every car can leave) and keeps OPEN3's free choice: pruning/re-placing a
// wave car across an exit lane must never make a level unwinnable (W1/W2).
const FIT_W=33.5,FIT_H=31.0;
function fitCars(P,F,best){
 const maxH=FIT_H; // belt is gone (Split Cars park in the lot): one height for every map
 const fp=b=>{if(b.tilt){const ca=Math.abs(Math.cos(b.ang)),sa=Math.abs(Math.sin(b.ang)),ex=ca*b.len/2+sa*VW/2,ey=sa*b.len/2+ca*VW/2;return[b.cx-ex,b.cy-ey,b.cx+ex,b.cy+ey]}const[w,h]=dims(b);return[b.x,b.y,b.x+w,b.y+h]};
 const uni=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])];
 const itemsOf=W=>{const items=[];
  for(const b of W.buses){if(b.gar!==undefined&&W.gars[b.gar].q[0]!==b.id)continue;
   let box=fp(b);if(b.gar!==undefined){const g=W.gars[b.gar];box=uni(box,[g.x,g.y,g.x+g.w,g.y+g.h])}
   items.push({b,box,cost:b.gar!==undefined?W.gars[b.gar].q.length:1})}
  for(const br of W.bars){const xs=br.cells.map(c=>c[0]),ys=br.cells.map(c=>c[1]);
   items.push({bar:br,box:[Math.min(...xs),Math.min(...ys),Math.max(...xs)+1,Math.max(...ys)+1],cost:0})}
  return items};
 const items0=itemsOf(best);if(!items0.length)return 0;
 let bb=items0[0].box;for(const it of items0)bb=uni(bb,it.box);
 const fitsAlready=bb[2]-bb[0]<=FIT_W&&bb[3]-bb[1]<=maxH;
 // blockers are worth keeping (difficulty); specials and capacity too
 const occ=new Array(P.cols*P.rows).fill(-1);
 best.gars.forEach(g=>g.box.forEach(([x,y])=>occ[y*P.cols+x]=10000+g.id));
 best.bars.forEach(br=>br.cells.forEach(([x,y])=>occ[y*P.cols+x]=20000+br.id));
 for(const b of best.buses)if(!b.wt&&(b.gar===undefined||best.gars[b.gar].q[0]===b.id)&&!b.tilt)cellsOf(b).forEach(([x,y])=>occ[y*P.cols+x]=b.id);
 const capGuess=len=>len>=7?40:len===6?24:len===5?16:8;
 for(const it of items0){if(it.bar){it.pen=12;continue}const b=it.b;
  it.pen=capGuess(b.len)/20+(b.turn?4:0)+(b.part?2:0)+(b.wt?1:0)+(b.gar!==undefined?6:0);
  if(!b.wt&&!b.tilt&&canGo(b,occ,P.cols,P.rows)<0)it.pen+=2}
 // kept-rectangle candidates: fewest cars removed, then lowest penalty
 const xs=new Set(),ys=new Set();
 for(const it of items0){xs.add(it.box[0]);xs.add(it.box[2]-FIT_W);ys.add(it.box[1]);ys.add(it.box[3]-maxH)}
 const cands=[],seen=new Set();
 for(const x0 of xs)for(const y0 of ys){const k=x0+','+y0;if(seen.has(k))continue;seen.add(k);let cost=0,pen=0;
  for(const it of items0){const[xa,ya,xb,yb]=it.box;
   if(xa<x0-1e-9||ya<y0-1e-9||xb>x0+FIT_W+1e-9||yb>y0+maxH+1e-9){cost+=it.cost;pen+=it.pen}}
  cands.push({x0,y0,cost,pen})}
 cands.sort((a,b)=>a.cost-b.cost||a.pen-b.pen);
 const snap=cloneLv({buses:best.buses,gars:best.gars,bars:best.bars,split:best.split,o3:best.o3,blocked:best.blocked,free:best.free});
 const apply=(W,x0,y0)=>{const items=itemsOf(W),x1=x0+FIT_W,y1=y0+maxH;
  const outside=it=>it.box[0]<x0-1e-9||it.box[1]<y0-1e-9||it.box[2]>x1+1e-9||it.box[3]>y1+1e-9;
  const remove=new Set(),removeBars=new Set();
  // wave cars outside the rectangle: re-place the spot inside it if one exists
  const lane=new Set();W.gars.forEach(g=>g.lane.forEach(([x,y])=>lane.add(y*P.cols+x)));
  const taken=new Set();
  for(const b of W.buses)if((b.wt||b.gar===undefined||W.gars[b.gar].q[0]===b.id)&&!b.tilt)cellsOf(b).forEach(([x,y])=>taken.add(y*P.cols+x)); // wave spots too: no overlap with a wave car already inside
  W.gars.forEach(g=>g.box.forEach(([x,y])=>taken.add(y*P.cols+x)));
  W.bars.forEach(br=>br.cells.forEach(([x,y])=>taken.add(y*P.cols+x)));
  const M=shapeMask(P.shape.k,P.cols,P.rows);
  for(const it of items){if(!outside(it))continue;
   if(it.bar){removeBars.add(it.bar.id);continue}
   const b=it.b;
   if(b.wt&&!b.tilt){let placed=false;const[w,h]=dims(b);
    for(let y=Math.ceil(y0);y+h<=y1&&!placed;y++)for(let x=Math.ceil(x0);x+w<=x1&&!placed;x++){
     const cand={...b,x,y};
     if(!cellsOf(cand).every(([cx,cy])=>cx>=0&&cy>=0&&cx<P.cols&&cy<P.rows&&M[cy*P.cols+cx]&&!taken.has(cy*P.cols+cx)&&!lane.has(cy*P.cols+cx)))continue;
     b.x=x;b.y=y;cellsOf(b).forEach(([cx,cy])=>taken.add(cy*P.cols+cx));placed=true}
    if(placed)continue}
   if(b.gar!==undefined)for(const id of W.gars[b.gar].q)remove.add(id);else remove.add(b.id)}
  if(!remove.size&&!removeBars.size)return 0;
  const keep=W.buses.filter(b=>!remove.has(b.id)),map=new Map();keep.forEach((b,i)=>map.set(b.id,i));
  const gars=W.gars.filter(g=>g.q.some(id=>map.has(id))).map((g,i)=>({...g,id:i,q:g.q.filter(id=>map.has(id)).map(id=>map.get(id))}));
  const garIdx=new Map();W.gars.forEach((g,i)=>{const ng=gars.find(q=>q.x===g.x&&q.y===g.y&&q.dir===g.dir);if(ng)garIdx.set(i,ng.id)});
  const bs=keep.map((b,i)=>{const c={...b,id:i};if(b.gar!==undefined)c.gar=garIdx.get(b.gar);return c});
  const bars=W.bars.filter(br=>!removeBars.has(br.id)).map((br,i)=>({id:i,cells:br.cells,n:br.n,dir:br.dir,h:br.h}));
  let split=W.split;
  if(split&&!(bs.some(b=>b.part===1)&&bs.some(b=>b.part===2))){split=null;bs.forEach(b=>delete b.part)}
  const nonWave=bs.filter(b=>!b.wt).length;
  bs.forEach(b=>{if(b.wt)b.wt=Math.min(b.wt,Math.max(2,nonWave-1))});
  const o3=new Array(P.cols*P.rows).fill(-1);
  gars.forEach(g=>g.box.forEach(([x,y])=>o3[y*P.cols+x]=10000+g.id));
  bars.forEach(br=>br.cells.forEach(([x,y])=>o3[y*P.cols+x]=20000+br.id));
  const lotB=bs.filter(b=>!b.wt&&(b.gar===undefined||gars[b.gar].q[0]===b.id));
  lotB.forEach(b=>{if(!b.tilt)cellsOf(b).forEach(([x,y])=>o3[y*P.cols+x]=b.id)});
  TB=bs;const nBlk=lotB.filter(b=>canGo(b,o3,P.cols,P.rows)<0).length;
  W.buses=bs;W.gars=gars;W.bars=bars;W.split=split;W.o3=o3;
  W.blocked=nBlk/Math.max(1,lotB.length);W.free=lotB.length-nBlk;W.pruned=remove.size;
  return remove.size};
 // planRun can still deadlock with K spots (a car's exit lane gets
 // parked over by a wave car), leaving an empty queue: simulate K-spot runs
 // in a few send orders and require one to clear the board.
 const planOK=W=>{for(let ord=0;ord<12;ord++){const D=drain(P,W.buses,W.gars,W.bars,W.split,false);let used=0,parked=0;
   const rr=mulberry32(hashStr('fitplan:'+P.n+':'+ord));
   for(let guard=0;guard<4000&&D.gone.length<W.buses.length;guard++){
    let free=[...D.on].filter(id=>{const b=W.buses[id];return!D.locked(b)&&canGo(D.eff(b),D.o,P.cols,P.rows)>=0});
    if(ord===1)free.reverse();else if(ord>1)shuffle(rr,free);
    if(free.length&&used<P.K){D.go(W.buses[free[0]]);used++;parked++}
    else if(parked){parked--;used--}
    else break}
   if(D.gone.length!==W.buses.length)return false}return true};
 let chosen=null;
 if(fitsAlready){if(planOK(best))return 0;chosen={W:cloneLv(snap),pruned:0}} // fits but plan-deadlocked (pre-existing broken levels): repair below
 for(const c of fitsAlready?[]:cands.slice(0,400)){const W=cloneLv(snap),pruned=apply(W,c.x0,c.y0);
  if(drainOK(P,W)&&planOK(W)&&(!OPEN3.has(P.n)||W.free>=3)){chosen={W,pruned};break}
  if(!chosen)chosen={W,pruned}} // fallback: cheapest rectangle (checkall is the net)
 // repair fallback: no rectangle planned cleanly (mutually blocking cars);
 // remove stuck cars, wave first, until a K-spot plan clears
 if(!planOK(chosen.W)){const W=chosen.W;
  for(let iter=0;iter<12&&!planOK(W);iter++){
   const D=drain(P,W.buses,W.gars,W.bars,W.split,false);let used=0,parked=0;
   for(let guard=0;guard<4000&&D.gone.length<W.buses.length;guard++){
    const free=[...D.on].filter(id=>{const b=W.buses[id];return!D.locked(b)&&canGo(D.eff(b),D.o,P.cols,P.rows)>=0});
    if(free.length&&used<P.K){D.go(W.buses[free[0]]);used++;parked++}
    else if(parked){parked--;used--}else break}
   const stuck=[...D.on,...D.wpend.map(b=>b.id)].map(id=>W.buses[id]).filter(b=>b);
   if(!stuck.length)break;
   stuck.sort((a,b)=>((b.wt?1:0)-(a.wt?1:0))||a.len-b.len);
   const victim=stuck[0],remove=new Set([victim.id]);
   if(victim.gar!==undefined)for(const id of W.gars[victim.gar].q)remove.add(id);
   const keep=W.buses.filter(b=>!remove.has(b.id)),map=new Map();keep.forEach((b,i)=>map.set(b.id,i));
   const gars=W.gars.filter(g=>g.q.some(id=>map.has(id))).map((g,i)=>({...g,id:i,q:g.q.filter(id=>map.has(id)).map(id=>map.get(id))}));
   const garIdx=new Map();W.gars.forEach((g,i)=>{const ng=gars.find(q=>q.x===g.x&&q.y===g.y&&q.dir===g.dir);if(ng)garIdx.set(i,ng.id)});
   const bs=keep.map((b,i)=>{const c={...b,id:i};if(b.gar!==undefined)c.gar=garIdx.get(b.gar);return c});
   let split=W.split;if(split&&!(bs.some(b=>b.part===1)&&bs.some(b=>b.part===2))){split=null;bs.forEach(b=>delete b.part)}
   const nonWave=bs.filter(b=>!b.wt).length;bs.forEach(b=>{if(b.wt)b.wt=Math.min(b.wt,Math.max(2,nonWave-1))});
   const o3=new Array(P.cols*P.rows).fill(-1);
   gars.forEach(g=>g.box.forEach(([x,y])=>o3[y*P.cols+x]=10000+g.id));
   W.bars.forEach(br=>br.cells.forEach(([x,y])=>o3[y*P.cols+x]=20000+br.id));
   const lotB=bs.filter(b=>!b.wt&&(b.gar===undefined||gars[b.gar].q[0]===b.id));
   lotB.forEach(b=>{if(!b.tilt)cellsOf(b).forEach(([x,y])=>o3[y*P.cols+x]=b.id)});
   TB=bs;const nBlk=lotB.filter(b=>canGo(b,o3,P.cols,P.rows)<0).length;
   W.buses=bs;W.gars=gars;W.split=split;W.o3=o3;W.blocked=nBlk/Math.max(1,lotB.length);W.free=lotB.length-nBlk;
   W.pruned=(W.pruned||0)+remove.size;chosen.pruned=W.pruned}}
 Object.assign(best,chosen.W);TB=best.buses;
 return chosen.pruned;
}
const LSALT={313:1,458:1,354:1,381:1,382:1,388:1,406:1,421:1,489:1,118:2,178:1,188:1,180:1,252:1,250:2,260:3,208:2,212:2,248:2,268:2,270:1,297:2,368:2,125:2,440:1,480:1,580:1,630:1,950:2,159:1,199:1,499:1,512:1,532:2,779:1,799:1,430:1,515:1,548:1,565:1,683:1,743:2,763:1,777:1,855:2,877:1,917:2,610:5,725:17,740:23,845:19,847:22}; // a different set of layouts to pick from, for levels that need one (313/458: full-size cars drove over neighbours on the base layout)
Object.assign(LSALT,{503:16,504:7,505:4,506:23,507:20,508:15,509:4,510:4,511:12,512:22,513:13,514:6,515:8,516:6,517:1,518:4,519:16,520:1,521:3,522:0,523:13,524:6,525:0,527:4,528:6,529:6,530:13,532:9,534:8,535:2,536:9,537:14,538:11,539:7,540:4,541:6,543:4,544:1,545:4,546:2,547:4,548:2,549:9,550:2,551:4,552:9,553:10,555:0,556:1,557:3,559:9,560:1,561:10,562:6,563:0,564:5,565:4,566:0,567:11,568:10,569:4,570:6,572:8,573:13,574:6,575:3,576:1,577:1,578:4,579:1,581:7,583:1,584:0,586:4,587:0,588:6,589:6,590:3,591:2,592:4,593:9,594:6,595:5,596:2,597:8,598:5,599:6,601:8,602:3,603:6,604:1,606:3,607:7,608:5,609:2,611:1,612:8,613:3,614:1,615:5,616:15,618:8,620:4,622:11,624:8,626:8,627:2,628:4,629:2,630:7,631:0,632:10,633:5,634:5,635:2,636:0,637:1,638:10,640:1,641:8,642:2,643:2,644:10,645:1,648:12,649:0,650:4,651:5,652:7,653:0,655:6,656:4,658:2,660:5,661:1,663:2,666:5,667:2,668:2,669:3,671:4,672:11,673:13,675:6,676:1,677:4,678:11,679:5,681:4,683:3,684:1,685:8,686:1,688:6,689:1,690:2,691:6,692:2,693:6,694:8,695:8,696:0,698:8,700:2,701:8,702:8,703:10,704:7,705:7,706:0,707:12,708:5,709:2,710:6,711:5,712:5,713:7,714:0,715:9,716:4,717:1,718:3,719:7,720:0,721:7,722:5,723:1,724:3,725:3,726:0,727:1,728:5,729:15,730:1,732:5,733:5,735:10,737:7,739:4,741:5,742:2,743:15,744:5,745:6,746:4,747:17,748:7,749:1,750:13,751:14,752:5,753:7,755:13,756:11,757:9,758:1,759:0,760:5,762:2,763:7,764:7,765:2,766:2,768:4,769:9,770:8,771:0,773:2,774:5,775:9,776:8,777:5,778:6,779:9,780:3,783:4,784:11,785:6,786:8,787:5,788:5,789:10,790:8,791:0,792:1,793:5,794:10,795:4,796:7,797:1,798:4,799:4,800:2,801:0,802:5,803:10,804:5,805:0,806:4,807:10,808:6,813:2,814:8,815:0,818:3,819:3,820:1,821:8,823:2,824:1,825:7,826:2,827:8,828:2,829:5,830:0,831:8,833:10,834:7,835:5,836:6,837:9,838:3,839:10,840:2,841:1,842:0,843:3,846:5,848:6,849:8,850:6,851:13,852:11,853:4,854:1,855:18,856:0,857:3,858:8,860:13,861:2,862:10,863:8,864:13,866:4,867:0,868:0,870:5,871:2,872:4,873:9,874:5,875:2,876:2,877:3,878:9,880:8,881:14,882:1,883:2,884:6,885:0,887:0,888:1,890:2,891:5,892:1,894:8,895:5,897:1,898:0,899:1,900:7,901:6,902:2,903:1,904:7,905:2,906:0,907:8,909:8,910:0,911:1,912:12,915:17,916:5,917:3,918:1,919:11,920:3,921:5,922:2,923:6,924:2,925:1,926:6,927:5,928:6,929:2,930:3,931:3,932:8,933:0,934:8,935:11,936:15,937:13,938:7,939:2,940:5,941:3,943:8,945:1,946:6,947:7,948:0,950:9,951:0,952:0,953:0,955:6,956:10,957:0,959:6,960:1,962:3,963:13,964:5,965:5,966:9,967:6,968:8,969:6,970:5,971:0,972:5,973:7,974:2,975:2,977:5,978:5,979:2,980:3,981:8,982:9,983:2,984:4,985:3,986:0,987:4,988:1,989:4,990:5,991:3,992:9,993:9,994:1,995:6,996:3,998:12,1000:10}); // Dec 27 phase-2 tuning: absolute layout salts for levels 501-1000 (measured on build 378664; overrides the picks above for those levels, 0 = base layout)
const SALT40={40:8,45:7,46:4,47:8,49:8,50:3,55:3,59:2,60:7,63:9,65:4,68:9,70:4,73:1,75:7,82:2,83:8,85:3,87:3,88:3,90:8,93:7,95:2,98:1,100:1,102:9,105:2,108:9,115:3,117:2,120:1,122:9,125:7,130:4,135:4,137:2,138:7,140:7,142:1,145:9,147:9,148:4,150:3,153:1,155:4,157:3,160:3,163:1,165:2,167:1,170:8,173:1,175:1,177:1,178:6,180:7,182:5,185:1,187:1,190:4,195:9,197:4,198:7,200:4,202:2,203:9,205:2,208:9,220:6,225:4,227:1,228:1,230:8,235:5,237:2,238:2,242:8,245:3,250:2,252:4,255:8,257:1,260:5,262:4,263:2,268:4,270:9,273:2,275:6,277:7,278:2,280:5,282:6,283:2,288:6,290:5,292:5,293:6,295:2,300:7,302:8,308:7,310:6,313:4,315:2,317:5,320:1,322:1,327:2,328:8,330:4,333:1,335:6,338:2,340:1,345:3,347:1,350:7,355:1,357:6,358:7,360:1,362:7,365:2,367:1,368:1,370:9,375:5,377:2,378:2,380:4,382:3,385:4,387:1,388:1,390:9,395:8,397:1,398:7,400:3,402:5,405:3,408:6,410:7,415:6,417:1,418:5,420:9,422:7,425:2,427:1,428:2,430:1,435:7,437:2,438:5,440:4,442:9,447:1,448:2,450:4,455:5,457:1,458:4,460:3,465:8,467:2,468:3,470:7,473:1,475:1,477:7,478:5,480:9,482:1,485:2,488:5,490:4,493:3,495:7,497:8,498:8,500:5,502:7,505:6,508:6,510:6,517:4,518:6,522:9,525:8,527:8,528:6,530:1,533:7,535:3,537:6,538:7,540:3,542:1,545:5,548:8,550:5,553:5,555:1,557:1,558:8,560:4,568:1,573:2,575:1,577:1,578:2,580:7,582:3,585:5,588:8,590:2,593:1,595:4,597:2,598:3,600:3,602:1,607:1,608:7,610:9,612:1,613:4,615:9,617:6,618:5,620:1,622:1,623:4,625:7,628:8,630:3,635:6,637:4,638:6,642:4,645:1,647:3,648:1,650:2,653:1,655:2,658:6,660:9,662:5,663:4,665:2,668:3,670:2,673:1,675:9,677:4,678:4,680:2,682:1,685:1,690:2,695:7,697:6,698:4,700:5,702:9,703:9,705:2,708:2,715:8,717:5,718:9,720:7,722:1,725:1,728:1,735:2,738:5,740:1,742:2,745:2,747:3,748:8,750:7,753:1,755:4,758:2,760:2,762:3,763:1,767:1,770:3,773:6,775:3,777:3,780:6,785:1,787:5,788:6,790:2,795:9,797:1,798:4,800:2,802:2,803:1,807:4,808:2,810:6,813:1,815:8,817:6,818:3,820:2,827:1,832:1,833:6,837:6,838:5,840:7,847:6,850:1,852:6,853:3,855:1,857:8,858:7,860:2,862:6,865:2,868:2,870:3,873:9,875:1,877:1,880:1,882:2,885:5,887:7,890:9,893:9,895:4,897:2,898:1,905:7,910:7,913:3,915:1,917:1,918:7,920:1,922:8,925:2,928:5,930:4,937:2,938:6,940:4,942:5,945:5,947:5,950:3,955:7,957:4,958:8,960:1,962:9,965:2,967:6,970:6,973:8,977:3,978:4,980:7,982:8,985:1,990:6,995:2,997:1,998:1}; // levels 40+: the rider plan picked so that sending whatever color has the most riders showing does not win by itself
// levels whose plan stopped being winnable once second-wave cars were added (found by tests/checkall.js FIX)
const SALTW={105:1,168:23,225:3,285:1,295:1,325:1,402:7,408:1,420:1,425:1,442:1,445:4,605:1,615:4,642:1,742:1,765:4,899:2,935:1,982:1,56:1,839:1,869:2,865:1};
/* Dec 20 phase 2: per-level picks for 11-100 that put random-tap wins inside his ranges (e 70-90, m 50-70, h 30-50, x 10-30); 0 = base layout */
const SALTP2={11:6,12:0,13:3,15:7,16:8,17:7,18:0,19:0,20:3,21:3,22:5,23:0,24:3,25:1,26:4,27:7,28:8,29:1,30:3,31:1,32:1,33:8,34:5,35:0,36:8,37:5,38:6,39:5,40:0,41:4,42:0,43:1,44:5,45:0,47:1,48:0,49:3,50:3,52:8,53:7,54:2,55:4,56:4,57:0,58:0,59:3,60:1,61:2,62:5,63:8,64:2,65:6,66:6,67:1,68:1,69:0,70:0,71:0,72:8,73:8,74:0,75:2,76:3,77:1,78:3,79:2,80:1,81:0,82:8,83:6,84:9,85:3,86:5,87:0,88:2,89:0,90:7,91:7,92:8,93:0,94:0,95:0,96:2,97:3,98:7,99:2,100:7};
const SALTP3={168:28,102:4,105:1,106:9,107:5,108:3,109:1,111:2,112:1,113:8,115:8,116:1,119:2,120:6,121:4,122:5,124:2,126:7,127:1,129:1,130:6,132:5,133:5,134:7,135:9,136:8,137:9,138:6,139:9,140:3,141:7,142:5,144:8,145:3,146:1,147:3,149:9,150:2,151:4,152:6,153:2,154:8,155:5,156:7,157:3,158:1,159:3,161:7,162:3,163:2,164:4,166:8,167:1,171:4,172:2,173:3,174:8,176:9,177:3,178:7,179:9,180:4,181:6,182:1,184:5,186:6,187:8,190:7,191:2,192:2,193:9,194:5,195:1,196:1,198:7,199:1,200:5}; // Dec 20 phase 2, levels 101-200: per-level picks (tests/research.js RANGES=1) so random tapping lands in his ranges
const SALTP4={201:2,202:9,204:1,205:7,207:2,208:1,211:9,212:2,213:8,216:9,218:2,219:7,220:6,222:7,223:6,225:8,226:4,227:1,228:12,229:2,231:4,232:3,233:7,234:7,235:6,236:2,237:6,238:8,240:1,241:3,242:9,243:2,244:3,246:5,247:2,248:3,250:1,252:1,253:2,254:6,255:6,258:2,259:6,260:2,261:5,262:1,263:1,264:9,266:3,267:5,268:2,269:4,270:1,271:2,272:3,273:2,274:7,275:4,276:5,277:8,281:4,283:6,284:8,285:7,286:1,287:8,288:5,289:6,292:5,294:4,295:1,296:1,297:3,299:3,300:2}; // Dec 20 phase 2, levels 201-300 picks
const SALTP5={308:8,325:2,328:13,338:4,348:3,355:14,358:5,362:4,365:2,368:11,375:2,378:3,388:16,395:1,398:4}; // Dec 20 phase 2, levels 301-400 picks
const SALTP6={435:1,340:3,402:1,404:3,408:3,410:3,411:4,414:4,415:1,416:3,417:4,418:3,419:1,422:2,423:4,424:7,451:2,452:2,453:2,455:4,456:6,458:5,459:2,460:1,476:3,477:2,479:6,481:5,483:5,488:8}; // Dec 21 phase 2, levels 401-500 picks
const SALTFIX={20:1,32:26,43:12,44:9,49:33,53:6,57:26,59:13,60:0,78:3,80:17,83:34,90:10,95:0,98:0,105:0,110:0,122:3,125:3,130:0,138:0,140:10,142:2,157:7,158:0,160:0,165:0,185:7,190:1,198:0,200:0,210:12,213:0,218:0,225:17,230:0,237:0,240:2,242:1,245:2,247:1,253:39,255:6,257:3,258:23,265:12,270:15,280:0,284:28,285:1,290:0,293:35,295:30,298:0,305:0,315:26,317:0,318:17,320:23,325:27,327:31,328:2,330:0,333:5,345:2,350:8,351:0,358:1,360:13,362:2,364:12,365:0,375:4,377:12,378:2,380:1,385:26,390:0,392:2,397:9,400:20,410:6,420:19,430:19,437:0,440:0,445:0,450:1,458:3,459:0,460:6,462:9,472:0,477:1,478:16,480:12,481:2,485:1,498:11,500:12}; // Dec 22 beatability: best rider-plan salts for the 100 under-5% levels
const EASEPLAN={233:2,275:2,475:2,461:1,310:2,395:1,20:1, // 310/395: Split Car former belt levels, gentler plan to clear the 5% floor
32:2,44:8,49:2,57:1,59:3,78:1,80:1,83:1,90:1,95:2,98:2,105:4,110:5,130:5,138:4,140:5,142:2,157:6,158:5,160:5,165:2,185:2,190:3,198:4,200:3,210:1,213:2,218:2,225:2,230:3,237:3,240:3,242:2,245:2,247:6,253:2,255:5,257:6,258:6,270:7,280:5,284:2,285:2,290:2,293:5,295:2,298:2,305:2,315:2,317:6,320:8,325:4,327:2,328:2,330:5,333:6,345:7,350:3,351:3,358:3,360:8,364:2,365:3,377:1,378:2,380:2,390:5,392:2,397:2,400:5,410:2,420:1,430:3,437:6,440:2,445:3,450:6,458:7,459:2,460:2,462:2,472:5,477:6,478:3,480:7,481:6,485:5,498:7,500:2}; // Dec 22 beatability: under-5% levels get a gentler rider plan + bigger loop; strength 1 mild..4 strongest
const SALTSC={70:1,150:10,167:4,170:46,175:14,282:4,310:28,335:27,345:34,385:34,395:79,445:6,490:19}; // Dec 22 Split Car: rider-plan salts for former belt levels under the 5% floor
const SALTFIT={29:50,50:7,170:66,233:43,240:3,275:0,320:73,360:71,438:24,461:6,475:18,480:8}; // Dec 22 sizing: rider-plan salts lifting pruned-board levels over the 5% floor
const SALTP7={600:21,625:12,665:3,685:2,782:13,837:14,542:20,580:22,585:15,617:33,619:27,865:5,999:15}; // Dec 26: 501+ structural pass — rider-plan salts for the levels the 501-1000 beatability audit found at 0% or under the 5% floor once the open-spot/K/growth fixes landed (picked by tests/beatability.js SEARCH, each solver-winnable and in or near its tier band). Dec 27 round 2: 542/580/585/617 (solver-unknown or NOWIN at the standard limit on the post-fix gate), 619 (NOWIN regression from the structural shift), 865 (0% on the post-fix gate), 999 (NOWIN on the post-fix gate) — same SEARCH method, verified at 1000 trials after the rebuild
const SALTP8={503:0,504:0,505:2,506:5,507:0,508:10,509:0,510:6,511:8,512:0,513:15,514:0,515:14,516:0,517:4,518:6,519:1,520:0,521:3,522:1,523:3,524:0,525:0,527:6,528:6,529:1,530:1,532:1,534:4,535:16,536:0,537:6,538:9,539:3,540:3,541:0,543:1,544:1,545:5,546:0,547:0,548:6,549:6,550:1,551:0,552:9,553:2,555:12,556:16,557:1,559:1,560:4,561:0,562:4,563:6,564:3,565:1,566:6,567:0,568:12,569:0,570:0,572:9,573:16,574:0,575:10,576:0,577:1,578:5,579:1,581:4,583:0,584:7,586:11,587:13,588:13,589:11,590:2,591:0,592:0,593:1,594:0,595:5,596:0,597:2,598:8,599:0,601:11,602:1,603:4,604:0,606:0,607:1,608:4,609:0,611:0,612:1,613:3,614:0,615:4,616:0,618:3,620:1,622:1,624:6,626:5,627:4,628:8,629:14,630:3,631:15,632:11,633:11,634:0,635:16,636:6,637:4,638:2,640:0,641:0,642:2,643:10,644:0,645:1,648:3,649:7,650:2,651:14,652:2,653:2,655:14,656:0,658:7,660:9,661:0,663:9,666:5,667:0,668:4,669:0,671:0,672:0,673:1,675:9,676:0,677:4,678:3,679:0,681:3,683:8,684:0,685:2,686:0,688:0,689:16,690:2,691:0,692:1,693:6,694:13,695:7,696:1,698:4,700:1,701:9,702:9,703:9,704:4,705:2,706:14,707:1,708:15,709:1,710:9,711:13,712:0,713:1,714:8,715:8,716:0,717:5,718:9,719:6,720:3,721:15,722:1,723:2,724:0,725:15,726:9,727:3,728:8,729:0,730:3,732:0,733:0,735:2,737:0,739:0,741:0,742:1,743:4,744:6,745:2,746:3,747:1,748:8,749:1,750:7,751:0,752:0,753:1,755:2,756:10,757:0,758:2,759:2,760:5,762:3,763:5,764:9,765:13,766:0,768:2,769:2,770:3,771:5,773:4,774:0,775:14,776:0,777:3,778:0,779:0,780:6,783:7,784:5,785:1,786:0,787:5,788:5,789:0,790:2,791:11,792:2,793:10,794:0,795:9,796:0,797:1,798:4,799:0,800:2,801:63,802:7,803:1,804:0,805:7,806:2,807:4,808:4,813:1,814:8,815:6,818:3,819:4,820:2,821:0,823:7,824:12,825:5,826:0,827:1,828:3,829:16,830:69,831:0,833:3,834:0,835:0,836:0,837:4,838:5,839:1,840:7,841:0,842:9,843:0,846:0,848:0,849:0,850:5,851:0,852:6,853:2,854:0,855:4,856:6,857:8,858:2,860:2,861:4,862:6,863:0,864:0,866:0,867:12,868:7,870:1,871:0,872:7,873:9,874:0,875:6,876:11,877:5,878:7,880:1,881:0,882:2,883:6,884:3,885:11,887:1,888:9,890:9,891:0,892:14,894:0,895:4,897:2,898:7,899:2,900:0,901:7,902:0,903:5,904:0,905:4,906:15,907:0,909:0,910:2,911:0,912:0,915:12,916:0,917:1,918:2,919:4,920:6,921:0,922:11,923:5,924:3,925:2,926:0,927:0,928:5,929:16,930:8,931:0,932:5,933:1,934:0,935:8,936:0,937:2,938:7,939:7,940:6,941:1,943:11,945:5,946:6,947:7,948:14,950:4,951:15,952:1,953:1,955:7,956:0,957:3,959:12,960:1,962:9,963:4,964:0,965:2,966:1,967:6,968:0,969:0,970:6,971:10,972:12,973:8,974:0,975:12,977:3,978:9,979:4,980:9,981:0,982:1,983:12,984:3,985:1,986:15,987:0,988:8,989:2,990:7,991:0,992:7,993:0,994:1,995:2,996:9,998:1,1000:0}; // Dec 27 phase-2 tuning: absolute rider-plan salts for levels 501-1000 (measured on build 378664 with tests/beatability.js, every entry solver-winnable; spread last in SALT so these values, 0 included, are the ones that ship for 501+)
const SALT={38:1,279:2,479:1,519:1,559:1,736:1,769:2,889:2,...SALT40,...SALTW,...SALTP2,...SALTP3,...SALTP4,...SALTP5,...SALTP6,...SALTFIX,...SALTSC,...SALTFIT,...SALTP7,...SALTP8};
const LAYOUTCACHE=new Map(); // layout depends only on level/params/feats/layout-salt, not rider-plan salt: reuse it when a level rebuilds
function* genSteps(n){
 const P=params(n),F=feats(n);let best=null,bs=-1;
 const layKey=n+':'+(LSALT[n]||0)+':'+JSON.stringify([P,F]);
 const layHit=LAYOUTCACHE.has(layKey);if(layHit)best=cloneLv(LAYOUTCACHE.get(layKey));
 for(let at=0;!layHit&&at<120;at++){
  const r=mulberry32(hashStr('parkle2c:'+n+':'+at+(LSALT[n]?':L'+LSALT[n]:''))),g=P.tilt?yield* placeTiltG(r,P,F):yield* placeLotG(r,P,F);
  const area=shapeMask(P.shape.k,P.cols,P.rows).reduce((a,v)=>a+v,0)/(P.cols*P.rows);
  const sc=Math.min(g.buses.length/(P.minBus*Math.max(.6,area)),1)+Math.min(g.blocked/P.minBlocked,1)+(g.gars.length>=F.gar?.2:0)+(g.buses.filter(b=>b.belt).length>=F.belt?.1:0)+(g.bars.length>=F.bar?.2:0)+(!F.split||g.split?.2:0);
  if(sc>bs&&(drainOK(P,g)||!best)&&(!OPEN3.has(n)||g.free>=3||!best)){bs=sc;best=g}
  if(sc>=2.7&&best===g)break;yield;
 }
 if(!LAYOUTCACHE.has(layKey)){LAYOUTCACHE.set(layKey,cloneLv(best));while(LAYOUTCACHE.size>4)LAYOUTCACHE.delete(LAYOUTCACHE.keys().next().value)}
 // Split Car replaces the belt (v5.55): belt cars are dropped AFTER layout
 // choice (so non-belt levels and layout tuning never re-roll), ids and
 // garage queues are remapped, and former belt levels get Split Cars below.
 const wasBelt=F.belt>0;
 if(best.buses.some(b=>b.belt)){const keep=best.buses.filter(b=>!b.belt),map=new Map(keep.map((b,i)=>[b.id,i]));
  keep.forEach((b,i)=>{b.id=i;if(b.tan!==undefined)b.tan=map.get(b.tan)});
  best.gars.forEach(g=>g.q=g.q.map(id=>map.get(id)).filter(id=>id!==undefined));
  if(best.o3)best.o3=best.o3.map(v=>v>=0&&v<10000?(map.has(v)?map.get(v):-1):v);
  best.buses=keep;
  if(best.split&&!(keep.some(b=>b.part===1)&&keep.some(b=>b.part===2))){best.split=null;keep.forEach(b=>delete b.part)}
  // barrier lift counts used to include belt departures; if the lot alone
  // cannot drain (barrier never lifts), lift it after the first departure
  if(best.bars.length&&!drainOK(P,best))best.bars.forEach(b=>b.n=1)}
 F.belt=0;
 const r=mulberry32(hashStr('parkle2q:'+n));TB=best.buses;
 // limousines (a bus-length vehicle for 6 special riders), hidden vehicles, colors and seats
 addWaves(P,F,best,r);fitCars(P,F,best);
 const buses=best.buses,{gars,bars,split}=best;TB=buses;
 const plain=buses.filter(b=>!b.wt&&b.gar===undefined&&!b.belt&&b.len>=7&&!b.turn);shuffle(r,plain).slice(0,F.limo).forEach(b=>b.color=LIMO);
 const cols_=shuffle(r,[0,1,2,3,4,5,6,7,8,9]).slice(0,P.nc);const order=shuffle(r,buses.filter(b=>b.color!==LIMO).map(b=>b.id));
 order.forEach((bi,k)=>{buses[bi].color=cols_[k%P.nc]});buses.forEach(b=>b.cap=capOf(b));
 const blockedNow=buses.filter(b=>!b.wt&&b.gar===undefined&&!b.belt&&b.color!==LIMO&&!b.turn&&canGo(b,best.o3,P.cols,P.rows)<0);
 shuffle(r,blockedNow).slice(0,F.hid).forEach(b=>b.hid=true);
 // Split Cars on former belt levels only: up to 3 plain lot cars, preferring
 // len5/cap16 (8+8). b.sc is the second color; color stays A, cap stays total.
 // plainV and the lock candidates exclude sc, so no other special stacks on.
 if(wasBelt){const elig=buses.filter(b=>!b.wt&&b.gar===undefined&&!b.tilt&&b.color!==LIMO&&!b.turn&&!b.hid&&b.cap%2===0);
  const tiers=[elig.filter(b=>b.len===5&&b.cap===16&&!b.part),elig.filter(b=>!b.part),elig,
   buses.filter(b=>!b.wt&&b.gar===undefined&&!b.tilt&&b.color!==LIMO&&b.cap%2===0)];
  const pool=tiers.find(t=>t.length)||[];
  const picks=[];if(pool.length){const idx=[0,Math.floor(pool.length/2),pool.length-1];
   for(const i of idx)if(picks.length<3&&!picks.includes(pool[i]))picks.push(pool[i]);
   for(const b of pool){if(picks.length>=3)break;if(!picks.includes(b))picks.push(b)}}
  picks.forEach((b,i)=>{const others=cols_.filter(c=>c!==b.color&&c!==LIMO);
   if(others.length)b.sc=others[(i*2)%others.length]})}
 yield;TB=buses; // (the game may have used the shared list while this paused)
 const lvl={arches:[],cols_};let queue=null,F2={...F};
 for(let t=0;t<24&&!queue;t++){ // extra attempts only when the plan fails (empty-queue levels); successful levels never re-roll
  clearNew(buses,lvl);buses.forEach(b=>delete b.lock);
  if(t>=4)F2={...F2,lt:0,tan:0};if(t>=6)F2={...F2,heavy:0};
  const r2=mulberry32(hashStr('parkle2n:'+n+':'+t+(SALT[n]?':'+SALT[n]:'')));addNew(P,F2,buses,best.o3,r2,lvl);yield;TB=buses;
  // locked vans: white until enough vehicles have left; the count never asks for more than a greedy run can send out first
  if(F.lock){const G2=drain(P,buses,gars,bars,split,false),ord=[];for(let prog=true;prog;){prog=false;for(const id of[...G2.on]){const b=buses[id];if(G2.locked(b)||canGo(G2.eff(b),G2.o,P.cols,P.rows)<0)continue;ord.push(id);G2.go(b);prog=true}}
   const cand=ord.map((id,i)=>[id,i]).filter(([id,i])=>{const b=buses[id];return i>=3&&!b.wt&&b.gar===undefined&&!b.belt&&b.sc===undefined&&b.color!==LIMO&&!b.hid&&!b.turn&&!b.part&&!b.lt&&b.tan===undefined&&!b.heavy&&b.pc===undefined});
   shuffle(r2,cand).slice(0,F.lock).forEach(([id,i])=>buses[id].lock=Math.min(i,3+Math.floor(r2()*Math.min(6,i-2))));yield;TB=buses}
  queue=yield* planRunG(P,F2,buses,gars,bars,split,r2);if(!queue){yield;TB=buses}}
 if(!queue){clearNew(buses,lvl);buses.forEach(b=>delete b.lock);F2={...F2,lt:0,tan:0,heavy:0,paint:0};for(let z=0;z<40&&!queue;z++)queue=planRun(P,F2,buses,gars,bars,split,mulberry32(hashStr('parkle2z:'+n+':'+z)));for(let z=0;z<40&&!queue;z++)queue=planSeq(P,buses,gars,bars,split,mulberry32(hashStr('parkle2q:'+n+':'+z)));queue=queue||[]}
 return{n,cols:P.cols,rows:P.rows,nf:P.nf,hard:P.hard,tier:P.tier,super:SUPER(n),tilt:P.tilt,beach:P.beach,nl:P.nl,letter:P.letter,shape:P.shape,arc:P.arc,buses:buses.map(b=>({...b})),gars,bars,split,queue:lineUp(queue,P.nf,n),arches:lvl.arches,feats:F2};
}

// ===== layout =====
const cv=$('cv'),cvx=cv.getContext('2d');let ctx=cvx;let W,H,dpr,s,ox,LH,T,L={};
const SLOT_X=i=>60+i*40.6,SLOT_W=28,SLOT_H=50,PARK_A=-Math.PI/2+.3,TILT=.3,RIDER_R=7.4;
let LANE=11.6;const ROWT=11.4,RSPD=46;let NLR=4,HW=NLR*LANE/2+5; // beach levels use a wider track, 6 riders across
function layout(){
 dpr=Math.min(3,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
 const colW=Math.min(W,H*.52,560);s=colW/400;ox=(W-colW)/2;LH=H/s;
 const col=$('col');col.style.left=ox+'px';col.style.width=colW+'px';
 const hudB=66/s;let barH=100/s; // CSS floor for the bottom bar: 18 top pad + 72 buttons + 10 bottom pad at zero safe-area
 // Reserve the bar's REAL height: the bar is DOM over the canvas and its true
 // height also carries the device safe-area inset (100-134+ CSS px all-in).
 // The old flat 86 reserve put boardBot inside the bar's footprint, so
 // bottom-row cars rendered under the booster buttons and taps landed on the
 // buttons instead of the cars. Measure the bar; never reserve less than CSS.
 try{const br=$('bar').getBoundingClientRect();if(br&&br.height>100)barH=br.height/s}catch(e){}
 T=clamp(LH*.345,236,330);
 // The top zone absorbs the bar's growth past the old 86 reserve (safe-area
 // insets make the bar taller on many phones): the strip and board shift up
 // together, so the board keeps the exact height it was tuned at and the
 // pitch >= 10.5 car-spacing rule survives on every device. T never drops
 // below its designed floor; any excess beyond that lands on the board.
 T-=Math.min(Math.max(0,barH-86/s),Math.max(0,T-236),64);
 L.stripTop=T;L.slotY=T+38;L.badgeY=T+77;L.laneY=T+99;L.stripBot=T+112;
 L.boardTop=T+120;L.boardBot=LH-barH-4;
 // the plaza: a looping road the crowd circles, fed by roads coming down from the top
 L.nf=lv?lv.nf:1;L.arch=!!(lv&&lv.hard);L.beach=!!(lv&&lv.beach);LANE=L.beach?10:11.6;L.hudB=hudB; // the reference's loop holds about 150 riders with one road in, about 105 with two
 fitOval();buildSprites();if(lv)fitLot();bg=null;if(G3)resize3d();
}
function fitLot(){
 // one layout path for every mode (J, Dec 24): Endless inherits the
 // campaign lot fit exactly — no Endless-specific stretch of the board
 // items in grid units: [cx,cy,hx,hy,kind] kind 0: centre spreads, size stays; 2: corner list (tilted)
 const it=[];
 // Fit the DRAWN size, not the logic cells: vehicles draw up to 25% longer
 // and 15% wider than their cells (vehDrawSize), so a cells-only fit let
 // bottom-row cars hang below the fitted box, over the bottom bar. Extents
 // below are the drawn body's axis-aligned half extents, in grid units.
 for(const b of buses.length?buses:lv.buses){if(b.gar!==undefined&&lv.gars[b.gar]&&lv.gars[b.gar].q[0]!==b.id)continue;const[dl,dw]=vehDrawSize({...b,st:'lot'},...boardSize(b));
  if(b.tilt){const ca=Math.abs(Math.cos(b.ang)),sa=Math.abs(Math.sin(b.ang));it.push([b.cx,b.cy,(dl*ca+dw*sa)/18,(dl*sa+dw*ca)/18,0]);continue}
  const[w,h]=dims(b),vert=b.dir===0||b.dir===2;it.push([b.x+w/2,b.y+h/2,(vert?dw:dl)/18,(vert?dl:dw)/18,0])}
 for(const g of lv.gars)it.push([g.x+g.w/2,g.y+g.h/2,g.w/2,g.h/2,3]);for(const br of lv.bars)br.cells.forEach(([x,y])=>it.push([x+.5,y+.5,.5,.5,0]));
 const box=s=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const e=(a,b,c,d)=>{x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,c);y1=Math.max(y1,d)};
  for(const[cx,cy,hx,hy,k]of it){if(k===3){const ex=(hx-.5)*s+.5,ey=(hy-.5)*s+.5;e(cx*s-ex,cy*s-ey,cx*s+ex,cy*s+ey)}else e(cx*s-hx,cy*s-hy,cx*s+hx,cy*s+hy)}
  if(x0>x1){x0=y0=0;x1=lv.cols;y1=lv.rows}
  return[x0,y0,x1,y1]};
 // Dec 22 consistent car size: reclaim the old margins so full-size cars fit at
 // pitch >= 10.5 (u fixed at 9, centres spread sp >= 10.5/9). Generation prunes
 // any car that still does not fit, so this spread is achievable on every map.
 const M=13,availW=348,availH=L.boardBot-L.boardTop-2*M,u=9; // M reserves the outside driving lane round the lot (16->13: the drawn-size fit above needs the 6 units back to hold pitch >= 10.5)
 const fits=s=>{const[a,b,c,d]=box(s);return(c-a)*u<=availW&&(d-b)*u<=availH};
 let sp=1;const mx=lv.buses.some(b=>b.tilt)?SPMAX_T:SPMAX;
 for(let s=mx;s>=10.5/9;s-=.01){if(fits(s)){sp=s;break}}
 if(sp===1){for(let s=10.5/9;s>0.6;s-=.01){if(fits(s)){sp=s;break}}} // fallback only if a board somehow was not pruned / very short screen
 L.sp=sp;let[x0,y0,x1,y1]=box(sp);const bw=x1-x0,bh=y1-y0;
 L.cs=18;L.u=u;L.gx=200-(x0+bw/2)*u;L.gy=L.boardTop+M+Math.max(0,(availH-bh*u)*.42)-y0*u;
 L.rx0=Math.max(10,L.gx+x0*u-M);L.rx1=Math.min(390,L.gx+x1*u+M);L.ry0=Math.max(L.boardTop,L.gy+y0*u-M);L.ry1=Math.min(L.boardBot,L.gy+y1*u+M);
 L.beltTop=-1; // no belt strip: Split Cars park in the lot
}
const SPMAX=1.6,SPMAX_T=1.3; // tilted boards are already loose, so they spread less
// grid point to screen; a block of cells stretched so it still covers the lanes it sits across
const gpx=c=>L.gx+c*L.u*(L.sp||1),gpy=c=>L.gy+c*L.u*(L.sp||1);
function cellBox(x0,y0,x1,y1){const s=L.sp||1,u=L.u;return[L.gx+((x0+.5)*s-.5)*u,L.gy+((y0+.5)*s-.5)*u,L.gx+((x1-.5)*s+.5)*u,L.gy+((y1-.5)*s+.5)*u]}
// generic smooth path (Catmull-Rom through points) with arc-length lookup
function smoothPath(P){const pts=[];for(let i=0;i<P.length-1;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
  for(let k=0;k<8;k++){const t=k/8,t2=t*t,t3=t2*t;pts.push([.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)])}}
 pts.push(P[P.length-1]);const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,len,tot:len[len.length-1]}}
function pathAt(pa,d){const{pts,len}=pa;let lo=0,hi=len.length-1;d=clamp(d,0,pa.tot);while(hi-lo>1){const m=(lo+hi)>>1;if(len[m]<=d)lo=m;else hi=m}
 const a=pts[lo],b=pts[hi],seg=len[hi]-len[lo]||1,t=(d-len[lo])/seg;
 // heading blends smoothly from point to point, so riders offset sideways from the road's centre glide round bends instead of hopping
 if(!pa.ang){const n=pts.length,sa=[];for(let i=0;i<n-1;i++)sa.push(Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]));pa.ang=[];for(let i=0;i<n;i++){const p_=sa[Math.max(0,i-1)],q_=sa[Math.min(n-2,i)];let dd=q_-p_;dd=Math.atan2(Math.sin(dd),Math.cos(dd));pa.ang.push(p_+dd/2)}
  // per-segment heading change, normalised once here: pathAt is called for every rider every crowd step,
  // so the atan2(sin,cos) normalisation it used to do per call is precomputed with the identical formula
  pa.angD=[];for(let i=0;i<n-1;i++){const dd=pa.ang[i+1]-pa.ang[i];pa.angD.push(Math.atan2(Math.sin(dd),Math.cos(dd)))}}
 return{x:lerp(a[0],b[0],t),y:lerp(a[1],b[1],t),a:pa.ang[lo]+(pa.angD[lo]||0)*t}}
// the loop: an oval sampled clockwise, split into rows of NLR riders
let RG=null,RT=0,NR=0,ROWR=ROWT,FP=[];
function ringAt(sv){sv=((sv%RT)+RT)%RT;return pathAt(RG,sv)}
// the middle loop is sized to each level: full, it holds about 40% of the level's riders (never more than 50%),
// so a queue is always waiting outside to come in. Big levels use the full-size loop.
const OVAL_FR=.4,OVAL_MAX=.5;
function ovalTarget(){const ql=(typeof END!=='undefined'&&END.on&&END.scaffoldQ)?END.scaffoldQ:(lv&&lv.queue?lv.queue.length:0);if(!ql)return 0;const fr=lv.n<=10?OVAL_FR:lv.n>200&&lv.n<=500?(lv.tier==='e'?.18:lv.tier==='m'?.14:lv.tier==='h'?.12:.10):lv.n>100&&lv.n<=200?(lv.tier==='e'?.16:lv.tier==='m'?.13:lv.tier==='h'?.07:.08):lv.n>10&&lv.n<=100?(lv.tier==='e'?.16:lv.tier==='m'?.13:lv.tier==='h'?.12:.10):lv.n<=400&&(lv.tier==='e'||lv.tier==='m')?(lv.n>100?(lv.tier==='e'?.28:.27):lv.tier==='e'?.32:.3):lv.tier==='x'?.3:lv.tier==='h'?(lv.n>300&&lv.n<=400?.27:.32):lv.tier==='e'?.45:OVAL_FR;return ql*(EASEPLAN[lv.n]?Math.min(.3,fr*({8:1.12,1:1.25,7:1.32,2:1.4,6:1.5,3:1.6,5:2,4:3})[EASEPLAN[lv.n]]):fr)} // Dec 20: smaller loop 11-500 to hit his win-rate targets. Dec 24: Endless sizes its loop from the scaffold level's real queue (END.scaffoldQ), so the loop is the same size as in single player
function baseOval(){const hudB=L.hudB;HW=NLR*LANE/2+5;
 L.ory=clamp(Math.min(L.nf>1?42:56,(T-hudB-34-2*HW)/2),28,56);L.orx=L.ory*(L.nf>1?1.82:1.93);if(L.beach){L.ory=clamp((T-hudB-24-2*HW)/2,30,60);L.orx=Math.min(200-HW-10,L.ory*1.9)}
 L.ocx=200;L.ocy=T-16-HW-L.ory;L.orx0=L.orx;L.ory0=L.ory}
function setOval(k){L.orx=L.orx0*k;L.ory=L.ory0*k;L.ocy=T-16-HW-L.ory;buildPlaza()}
// pick the number of lanes first (fewer lanes keep the loop's shape), then shrink the loop no further than about half size
function fitOval(){const def=L.beach||(lv&&lv.n>100&&lv.n<=200)?6:4,tgt=ovalTarget(),MINK=.55;let lanes=def,k=1;
 if(tgt&&lv._ov){lanes=lv._ov[0];k=lv._ov[1]}
 else if(tgt){for(lanes=def;lanes>=2;lanes--){NLR=lanes;baseOval();setOval(1);const c1=NR*NLR;if(c1<=tgt*1.25){k=1;break}const kk=tgt/c1;if(kk>=MINK||lanes===2){k=Math.max(MINK,kk);break}}
  lanes=Math.max(2,lanes)}
 NLR=lanes;baseOval();setOval(k);
 if(tgt&&!lv._ov&&k<1){for(let i=0;i<3;i++){const c=NR*NLR;if(Math.abs(c-tgt)<=NLR*2)break;k=clamp(k*tgt/c,MINK,1);setOval(k)}}
 if(tgt&&lv)lv._ov=[lanes,k];L.ovKey=lanes*10000+Math.round(k*1000)}
function buildPlaza(){
 const N=480,P=[];for(let i=0;i<=N;i++){const t=i/N*Math.PI*2;P.push(loopPt(t,L.orx,L.ory))}
 const len=[0];for(let i=1;i<=N;i++)len.push(len[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));RG={pts:P,len,tot:len[N]};RT=len[N];
 const sT=t=>len[Math.round(((t%(2*Math.PI))+2*Math.PI)%(2*Math.PI)/(2*Math.PI)*N)];
 const nr=Math.max(8,Math.floor(RT/ROWT));if(nr!==NR){remapRing(nr)}NR=nr;ROWR=RT/NR;
 L.sG=sT(Math.PI/2+.1);const g=ringAt(L.sG);L.gateX=g.x;L.gateY=g.y+HW-2;
 // feeder roads: from the loop's upper left and upper right, up and off the top edge
 FP=[-1,1].map(side=>{const B=L.beach,sv=sT(side<0?Math.PI+(B?1.15:.3):Math.PI*2-(B?1.15:.3)),p=ringAt(sv),x0=side<0?(B?HW-4:HW+12):(B?404-HW:400-HW-12);
  // on the beach the roads arc in over the top of the track from the two top corners
  const P=B?[[p.x,p.y],[lerp(p.x,x0,.45),p.y-26],[x0,p.y-70],[x0,p.y-140]]:[[p.x,p.y],[lerp(p.x,x0,.65),p.y-38],[x0,p.y-92],[x0,p.y-170]];
  // keep the points evenly spaced up to far above the screen, so the curve can't swing back down past the loop
  for(let y=P[P.length-1][1]-90;y>-2600;y-=90)P.push([x0,y]);P.push([x0,-2600]);const pa=smoothPath(P);pa.sv=sv;pa.side=side;return pa});
}
// the loop's shape: an oval, or on hard levels an arch that narrows toward the top around a rounded triangle island
function loopPt(t,rx,ry){const sn=Math.sin(t),up=Math.max(0,-sn),k=L.arch?1-.36*up*up:1;if(L.beach){const c=Math.cos(t),e=.62;return[L.ocx+rx*Math.sign(c)*Math.abs(c)**e,L.ocy+ry*Math.sign(sn)*Math.abs(sn)**e]}if(!L.arch){const c=Math.cos(t),e=.7;return[L.ocx+rx*Math.sign(c)*Math.abs(c)**e,L.ocy+ry*Math.sign(sn)*Math.abs(sn)**e]}return[L.ocx+rx*Math.cos(t)*k,L.ocy+ry*sn*1.1]}
function loopPath(g,rx,ry){g.beginPath();for(let i=0;i<=96;i++){const[x,y]=loopPt(i/96*Math.PI*2,rx,ry);if(i)g.lineTo(x,y);else g.moveTo(x,y)}g.closePath()}
function feedPath(F){return FP[F.side<0?0:1]}
// rider sprites: a little rounded figure per color, drawn once
let SPR=[];
function buildSprites(){const R=RIDER_R,sc=Math.max(1,s*dpr*1.5);
 SPR=[...COL,{c:'#aeb2c2',d:'#7d8296'}].map((k,ci)=>{const w=R*2.8,h=R*4.6,ax=R*1.4,ay=R*3.2,c=document.createElement('canvas');c.width=Math.ceil(w*sc);c.height=Math.ceil(h*sc);const g=c.getContext('2d');g.scale(sc,sc);g.translate(ax,ay);
  g.fillStyle='rgba(20,24,40,.25)';g.beginPath();g.ellipse(.6,R*.95,R*1.15,R*.48,0,0,7);g.fill();
  g.fillStyle=k.d;g.beginPath();g.roundRect(-R*.98,-R*1.25,R*1.96,R*2.2,R*.85);g.fill();
  g.fillStyle=k.c;g.beginPath();g.roundRect(-R*.9,-R*1.35,R*1.8,R*1.95,R*.8);g.fill();
  g.fillStyle=k.d;g.beginPath();g.arc(0,-R*1.55,R*.78,0,7);g.fill();
  g.fillStyle=k.c;g.beginPath();g.arc(0,-R*1.66,R*.74,0,7);g.fill();
  g.fillStyle=mix(k.c,'#ffffff',.28);g.beginPath();g.arc(-R*.18,-R*1.84,R*.42,0,7);g.fill();
  g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(-R*.3,-R*1.98,R*.16,0,7);g.fill();
  g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.ellipse(-R*.4,-R*.75,R*.22,R*.48,0,0,7);g.fill();
  if(symOn()&&ci<COL.length){g.fillStyle='#fff';g.strokeStyle='rgba(20,24,40,.45)';g.lineWidth=1;g.beginPath();g.arc(0,-R*.42,R*.58,0,7);g.fill();g.stroke();drawSym(g,ci,0,-R*.42,R*.38)}
  if(ci!==LIMO&&ci<COL.length)drawHat(g,R,save.eq.hat);
  if(ci===LIMO){g.fillStyle='#1a1a22';g.fillRect(-R*.75,-R*2.32,R*1.5,R*.22);g.fillRect(-R*.45,-R*3.05,R*.9,R*.8);g.fillStyle='#ffcd3c';g.fillRect(-R*.45,-R*2.5,R*.9,R*.16)}
  return{c,w,h,ax,ay}})}

// ===== game state =====
let waveRid={};
let belt=null,lv=null,buses=[],occ=[],slots=[],ring=[],ringN=0,feeders=[],jumpers=[],fx=[],state='title',gars=[],bars=[],dep=0,partOpen=true,free={},warnT=-1,tips=[],pick=false,pullPick=false,stuckT=0,endT=0,hintBus=-1,tapped=false,warnedVip=false,unlockCount=0,time=0,nextBg=null,bg=null;
let shk=0,ringV=46,phi=0,lvT=0,seqMin=0,seqMax=0,loseTok=0,mood='',lastAct=0,moodUntil=0,moodTmp='',coinShow=null,camY=0,trans=null;
function remapRing(nr){const old=ring.filter(Boolean);ring=new Array(nr*NLR).fill(null);old.forEach((q,i)=>{if(i<ring.length)ring[i]=q});ringN=Math.min(old.length,ring.length)}
function startLevel(n,opt){try{resetHold()}catch(e){}
 // Endless invariant: every restart/relief/stuck/level-pick funnel lands
 // here with a campaign number. While a run is live the only start is a
 // fresh Endless run, never the borrowed campaign level (progress #1).
 if(typeof END!=='undefined'&&END.on&&!(opt&&opt.endless)){startEndless();return}
 const endless=!!(opt&&opt.endless);
 if(!endless){save.level=n;anaStart(n)}
 lv=endless&&opt.board?cloneLv(opt.board):genLevel(n);buses=[];MUSIC.level(n);if(!endless)pregen(n+1);
 // a fresh set of colors every run: the same board, relabelled, so it plays the same and stays winnable
 const used=[...new Set(lv.buses.flatMap(b=>b.sc!==undefined?[b.color,b.sc]:[b.color]).filter(c=>c!==LIMO))],pm=endless?used.slice():shuffle(Math.random,used.slice()),CM={};used.forEach((c,i)=>CM[c]=pm[i]);const rc=c=>c===LIMO||CM[c]===undefined?c:CM[c];
 arcs=(lv.arches||[]).map(a=>({...a,c:rc(a.c)}));grpOwner={};fulls=0;lugShown=false;ltDone=-1;ladder=0;
 buses=lv.buses.map(b=>({...b,color:rc(b.color),sc:b.sc===undefined?undefined:rc(b.sc),pc:b.pc===undefined?undefined:rc(b.pc),res2:0,load2:0,st:b.wt?'wave':b.belt?'belt':b.gar!==undefined&&lv.gars[b.gar].q[0]!==b.id?'gar':'lot',load:0,res:0,bump:null,sz:null}));TB=buses;
 const bl=buses.filter(b=>b.belt);belt=bl.length?{t:0,spd:1.5,gap:4.2,loop:Math.max(lv.cols+VW+4,bl.length*4.2)}:null;bl.forEach((b,i)=>{b.bo=i*belt.gap;b.x=-VW-1;b.y=lv.rows+1});beltPos(0);
 gars=lv.gars.map(g=>({...g,q:g.q.slice(),qi:1,cool:-1}));bars=lv.bars.map(b=>({...b,open:false,ot:0}));dep=0;partOpen=!lv.split;
 if(L.nf!==lv.nf||L.arch!==!!lv.hard||L.beach!==!!lv.beach)layout();else{const k0=L.ovKey,n0=NR;fitOval();if(L.ovKey!==k0||NR!==n0)bg=null;fitLot()}
 {const pre=nextBg;pickScene();if(L.beach&&save.wx===true)scene={l:scene.l,w:'sun'};if(bg&&bg.key!==bgKey())bg=pre&&pre.key===bgKey()?pre:null;wxInit()}
 occ=new Array(lv.cols*lv.rows).fill(-1);
 gars.forEach(g=>g.box.forEach(([x,y])=>occ[y*lv.cols+x]=10000+g.id));bars.forEach(b=>b.cells.forEach(([x,y])=>occ[y*lv.cols+x]=20000+b.id));
 buses.forEach(b=>{if(b.st==='lot')cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id)});
 const openN=openSpots(lv);slots=[{k:'vip',open:true,bus:-1}];for(let i=0;i<openN;i++)slots.push({k:'open',open:true,bus:-1});for(let i=0;i<7-openN;i++)slots.push({k:'lock',open:false,bus:-1});
 ferry=lv.feats.ferry?{t:0,dock:true}:null;if(ferry)slots[7]={k:'ferry',open:true,bus:-1,dx:0};
 // Scenic relief is the same generated level with exactly one locked bay
 // opened free. Layout, queue, mechanics and paid-unlock pricing are unchanged.
 if(!endless&&opt&&opt.relief==='scenic'){const li=slots.findIndex(sl=>sl.k==='lock'&&!sl.open);if(li>=0){slots[li].open=true;slots[li].k='open';slots[li].relief=true}}
 ring=new Array(NR*NLR).fill(null);ringN=0;phi=0;ringV=RSPD;crowdK=1;crowdKt=undefined;pourDone=false;lvT=0;seqMin=0;seqMax=lv.queue.length;
 feeders=(lv.nf===1?[1]:[-1,1]).map(side=>({side,q:[]}));
 waveRid={};waveChipTxt=null;waveNextAt=0;DROPS.length=0;lv.queue.forEach((q,i)=>{const F=feeders[lv.nf===1?0:q.f],o={c:rc(q.c),g:q.g,lug:q.lug,seq:i,j:(hashStr('j'+i)%100)/100,x:0,y:0,mv:0};if(q.wv!==undefined){o.fi=lv.nf===1?0:q.f;(waveRid[q.wv]=waveRid[q.wv]||[]).push(o)}else F.q.push(o)}); // a wave car's riders wait inside it until it parks
 // everyone starts up the road, off the top of the screen, and marches down into the empty loop
 for(const F of feeders){const pa=feedPath(F);let d=HW;while(d<pa.tot&&pathAt(pa,d).y>-30)d+=6;const off=Math.ceil((d-HW)/ROWT)+1;F.q.forEach((q,k)=>{q.lane=k%NLR;q.ln=q.lane-(NLR-1)/2;q.pd=HW+2+(Math.floor(k/NLR)+off)*ROWT+q.j*1.5;q.v=0;fPlace(F,q)})}
 jumpers=[];fx=[];free={};warnT=-1;pick=false;pullPick=false;stuckT=0;endT=0;tapped=false; // no free booster each attempt
 // the loop starts full and calm: the opening fill runs off screen in the same order it always did, then every
 // rider stands in their own spot in their color line, so nobody scatters across the loop as a level opens
 // the loop starts empty: the road lines flow down and wrap around it like a snake until it's full (who ends up
 // where is the same opening fill as always, worked out first and then walked in)
 if(!globalThis.__noPresim){for(const F of feeders)for(const q of F.q)q.fF=F;
  const st=state;state='presim';let t=0;let lastN=-1,quiet=0;const PD=+(globalThis.__presimDt||1/15);while(t<60&&(!pourDone||quiet<3)){updateCrowd(PD);t+=PD;if(ringN!==lastN){lastN=ringN;quiet=0}else quiet+=PD}state=st;crowdGather(0);
  if(grouped()){packLine(true);ring.forEach((q,i)=>{if(q)q.ct=i})}else startBlocks();marchIn(); // levels 1-200: the loop starts as one line in arrival order
 crowdK=1;crowdKt=undefined;ringV=RSPD;lvT=0}
 unlockCount=0;loseTok++;$('banner').hidden=true;lastAct=0;moodUntil=0;
 const arcL=arcLabelFor(n);$('lvl').textContent=n;$('lvl').setAttribute('aria-label','Level '+n);
 const dst=districtStyleFor(n);try{const rs=document.documentElement&&document.documentElement.style;if(rs&&rs.setProperty){rs.setProperty('--district',dst?dst.accent:'#fff');rs.setProperty('--role',arcL?roleTrim(arcL.role):'rgba(255,248,234,.94)')}}catch(e){}
 resetChain();
 if(endless){objRun=null;reqRun=null;mastRun=null;anaRun=null;reliefRun={mode:'normal',hintUsed:false,hintId:-1,hintAction:'',hintText:''};updateObjectiveHud();updateReqHud();updateMasteryHud();updateReliefBtn()}
 else{objStart(lv);reqStart(n);reliefStart(lv,opt)}
 $('hard').hidden=endless||!lv.hard; // the scenery only changes with the layout, which clears it itself
 if(opt&&opt.trans){state='trans'}else{trans=null;camY=0;$('col').classList.remove('trans');state='play';goFx();sfx('lift')}
 settleAllJit();barKey='';updateBar();refreshLot();
 hintBus=!endless&&n===1?buses.find(b=>b.st==='lot'&&pathCheck(b,occ,lv.cols,lv.rows).ok)?.id??-1:-1;
 tips=[];tipGen++;
 // Instructions rule: no teaching during gameplay. Entry splashes show
 // before play only (entrySplashes: new mechanic first, then the level's
 // goals); detail is tap-only in How to Play / pause. Splash waits for
 // the level transition to finish.
 if(!endless&&state==='play'&&typeof started!=='undefined'&&started)try{entrySplashes(n)}catch(e){}
}
// "GO!" signs at each road mouth when the riders start to pour in
function goFx(){const endOn=typeof END!=='undefined'&&END.on;const a=lv&&!endOn?arcLabelFor(lv.n):null;
 if(a&&(a.role==='finale'||a.role==='gate')){fx.push({k:'finale',gate:a.role==='gate',label:a.role==='gate'?'🚪':'🏁',x:200,y:0,t:0,life:1.6});sfx('bump')}
 else if(lv&&lv.hard&&!endOn){fx.push({k:'hard',x:200,y:0,t:0,life:1.6});sfx('bump')}for(const F of feeders){const p=pathAt(feedPath(F),HW+70);fx.push({k:'go',x:p.x+(F.side<0?18:-18),y:p.y,t:-.15,life:1.9})}}
// a waiting rider's spot: distance along its road (pd) and lane offset (ln)
function fPlace(F,q){const p=pathAt(feedPath(F),q.pd),o=q.ln*LANE;q.x=p.x-Math.sin(p.a)*o;q.y=p.y+Math.cos(p.a)*o}
const BOOST=[{k:'lift',lv:4,name:'Lift',cost:25,why:'any vehicle to the VIP spot',short:'VIP spot'},{k:'spot',lv:6,name:'Spot',why:'an extra spot for this level',short:'extra spot'},{k:'pull',lv:8,name:'Pull',cost:15,why:'matching riders to a bay car',short:'tap a bay car'},{k:'mix',lv:13,name:'Mix',cost:10,why:'shuffle vehicle colors',short:'shuffle'}];
const costOf=bo=>bo.k==='spot'?unlockCost():bo.cost;
const ICON={lift:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5"/><path d="M6 10l6-6 6 6"/></svg>',
 spot:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M12 8v8M8 12h8"/></svg>',
 mix:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h4l10 10h4M18 14l3 3-3 3M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3"/></svg>',
 pull:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"><path d="M6 3v8a6 6 0 0 0 12 0V3"/><path d="M6 3h0M18 3h0" stroke-width="4.5"/></svg>',
 lock:'<svg viewBox="0 0 24 24"><rect x="4.5" y="10" width="15" height="11" rx="3" fill="#ffcd3c" stroke="#b07a00" stroke-width="1.5"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" fill="none" stroke="#ffcd3c" stroke-width="3"/><circle cx="12" cy="15.5" r="1.8" fill="#8a5a00"/></svg>'};
// booster art: a picture on a colored tile, used in the shop and on the booster bar
const ART={
 lift:'<svg viewBox="0 0 24 24"><path d="M12 .6v5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="7" r="1.5" fill="none" stroke="#ffe08a" stroke-width="1.8"/><path d="M12 8.6L6.8 13M12 8.6l5.2 4.4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M6.6 14.6l1.7-2.4h7.4l1.7 2.4z" fill="#fff"/><rect x="4" y="14.2" width="16" height="5.6" rx="2.4" fill="#fff"/><rect x="9" y="12.7" width="2.6" height="1.7" rx=".5" fill="#2b3556"/><rect x="12.4" y="12.7" width="2.6" height="1.7" rx=".5" fill="#2b3556"/><circle cx="8" cy="20.2" r="2" fill="#2b3556"/><circle cx="16" cy="20.2" r="2" fill="#2b3556"/><path d="M2 8.4l1.6-1.6 1.6 1.6M2 12l1.6-1.6 1.6 1.6M18.8 8.4l1.6-1.6 1.6 1.6M18.8 12l1.6-1.6 1.6 1.6" fill="none" stroke="#ffe08a" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 spot:'<svg viewBox="0 0 24 24"><rect x="2.5" y="2.5" width="15.5" height="15.5" rx="4" fill="#fff"/><path d="M7.6 14.6V6.4h3.6a2.7 2.7 0 0 1 0 5.4H7.6" fill="none" stroke="#1d9a46" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="17.8" cy="17.8" r="5.2" fill="#ffd21f" stroke="#fff" stroke-width="1.6"/><path d="M17.8 15.3v5M15.3 17.8h5" stroke="#7a5200" stroke-width="2.1" stroke-linecap="round"/></svg>',
 pull:'<svg viewBox="0 0 24 24"><g transform="translate(-1.9 -2.2) scale(1.16)"><g transform="rotate(-38 13 10)"><path d="M8.5 3.5v6.5a4.5 4.5 0 0 0 9 0V3.5" fill="none" stroke="#e8392e" stroke-width="4.6"/><path d="M8.5 7.2v2.6M17.5 7.2v2.6M9.4 12.6l2.2 1.6M16.6 12.6l-2.2 1.6" stroke="#fff" stroke-width="4.6"/><rect x="6.2" y="1.6" width="4.6" height="2.6" rx=".8" fill="#f4f6fb"/><rect x="15.2" y="1.6" width="4.6" height="2.6" rx=".8" fill="#f4f6fb"/></g><path d="M2.2 13.5c1.8 1.6 3.6 2.2 5.4 1.8M3 19.5c2.6 1.7 5.4 2.1 8 1.2" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" opacity=".85"/><circle cx="5.6" cy="14.6" r="1.7" fill="#ff7aa8"/><circle cx="8.6" cy="18.6" r="1.7" fill="#4db8ff"/><circle cx="12.2" cy="20.6" r="1.7" fill="#ffd21f"/></g></svg>',
 mix:'<svg viewBox="0 0 24 24"><path d="M3.6 10a8.4 8.4 0 0 1 14.8-4.4" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/><path d="M19.2 1.9v4.4h-4.4" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M20.4 14a8.4 8.4 0 0 1-14.8 4.4" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round"/><path d="M4.8 22.1v-4.4h4.4" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8.6" cy="12" r="2.6" fill="#ffd21f"/><circle cx="15.4" cy="12" r="2.6" fill="#3fd94b"/></svg>'};
const tile=(k,cls)=>`<span class="bt k-${k}${cls?' '+cls:''}">${ART[k]}</span>`;
const BCOL={lift:['#ffb24a','#f2700f','#b34d00'],spot:['#5ade82','#1d9a46','#11702f'],pull:['#5eead4','#2dd4bf','#0f766e'],mix:['#ff78bd','#e0308a','#a01a5f']};
const BIMG={};if(typeof Image!=='undefined')for(const k in ART){const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ART[k].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" '));BIMG[k]=im}
// the booster's picture pops over the board when it's used
function boostFx(k){if(!lv)return;fx.push({k:'bst',b:k,x:200,y:L.boardTop+(L.boardBot-L.boardTop)*.42,t:0,life:1.05})}
let barKey='';
function updateBar(){const cs=coinShow??save.coins;const oc=$('ovCoinsN');if(oc)oc.textContent=cs; // coins live in shop/win/pause/home, not the gameplay HUD
 const n=lv?lv.n:1,key=[n,save.coins,JSON.stringify(free),JSON.stringify(save.ch),pick,pullPick,slots[0]?.bus,state,slots.filter(x=>!x.open).length,typeof reliefFails==='function'?reliefFails(n):0,typeof reliefRun!=='undefined'?reliefRun.mode+reliefRun.hintUsed:''].join();if(key===barKey)return;barKey=key;
 BOOST.forEach((bo,i)=>{const el=$('b'+i);el.className='bst';el.disabled=false;
  if(n<bo.lv){el.classList.add('lock');el.innerHTML=`<span class="lki">${ICON.lock}</span><span class="ga">${ART[bo.k]}</span><span>${bo.name}</span><small class="lk">Lv ${bo.lv} · ${bo.short}</small>`;el.setAttribute('aria-label',bo.name+' booster, '+bo.why+', unlocks at level '+bo.lv);return}
  const ch=save.ch[bo.k]||0,c=costOf(bo);
  const held=(free[bo.k]?1:0)+ch; // a red count when you hold some, a green plus when you have none and it costs coins
  const tag=held?`<span class="tg ct">${held}</span>`:`<span class="tg pl">+</span>`,price=held?'':`<small class="pr"><span class="coin"></span>${c}</small>`;
  el.disabled=state!=='play'||(bo.k==='lift'&&slots[0].bus>=0)||(bo.k==='spot'&&!slots.some(x=>!x.open));

  el.className='bst k-'+bo.k+((bo.k==='lift'&&pick)||(bo.k==='pull'&&pullPick)?' on':'');el.innerHTML=`<span class="ga">${ART[bo.k]}</span><span>${bo.name}</span>`+price+tag;el.setAttribute('aria-label',bo.name+(free[bo.k]?', free':ch?', '+ch+' saved':' for '+c+' coins'))});
 updateGift();if(typeof updateReliefBtn==='function')updateReliefBtn()}
let tipGen=0; // in-game teaching tips removed (v3.9.8): splash before, detail tap-only
let toastT=0;function toast(msg,ms){const t=$('toast');t.textContent=msg;t.setAttribute('aria-label',msg);t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),Math.min(ms||1600,2600))} // HUD words budget: brief cues only during play

// geometry
// belt cars ride left to right between two tunnels and loop round inside them
// Belt speed never changes. When a car leaves, the cars behind smoothly close
// the empty gap (extra catch-up only until normal spacing is restored), so
// players do not wait for a long empty stretch to loop back around.
function beltPos(dt){if(!belt)return;belt.t+=dt;
 const cars=buses.filter(b=>b.st==='belt');
 if(dt>0&&cars.length>1){
  const phase=b=>((b.bo+belt.t*belt.spd)%belt.loop+belt.loop)%belt.loop;
  const asc=cars.slice().sort((a,b)=>phase(a)-phase(b));
  let fi=0,big=-1;asc.forEach((b,i)=>{const nxt=asc[(i+1)%asc.length],g=(phase(nxt)-phase(b)+belt.loop)%belt.loop;if(g>big){big=g;fi=i}});
  const sorted=asc.map((_,i)=>asc[(fi-i+asc.length)%asc.length]); // front car (largest empty stretch ahead), then followers
  const front=phase(sorted[0]);
  sorted.forEach((b,i)=>{
   if(!i)return;
   const desired=((front-i*belt.gap)%belt.loop+belt.loop)%belt.loop;
   let delta=(desired-phase(b)+belt.loop)%belt.loop;
   if(delta>belt.loop/2)delta=0; // never move backward / never overtake
   b.bo+=Math.min(delta,3*dt); // close one gap in about 1.4s, smoothly
  });
 }
 for(const b of cars){b.x=((b.bo+belt.t*belt.spd)%belt.loop)-VW-1;b.y=lv.rows+1}}
// a belt car is shown (and can be tapped) only while its whole body is out of both tunnels: the 3D view can't hide what is inside a tunnel
const beltVis=b=>{const bw=boardSize(b)[1],cx=gpx(b.x+VW/2),t=L.u*1.1;return cx-bw/2>=L.gx+t-1&&cx+bw/2<=gpx(lv.cols)-t+1};
function busCenter(b){if(b.tilt)return[gpx(b.cx),gpy(b.cy)];const[w,h]=dims(b);if(b.belt&&L.beltTop>=0)return[gpx(b.x+w/2),gpy(L.beltTop)+(b.y+h/2-L.beltTop)*L.u];return[gpx(b.x+w/2),gpy(b.y+h/2)]}
const dirAng=d=>[-Math.PI/2,0,Math.PI/2,Math.PI][d],hAng=b=>b.tilt?b.ang:dirAng(b.dir);
// a vehicle looks the same size in the lot as in its parking bay, so nothing grows or shrinks on the way
function boardSize(b){if(b.heavy)return[b.len*9-3,VW*9-4];return parkSize(b)} // fixed size every map: no pitch shrink (Dec 22)
function parkSize(b){if(b.heavy)return[52,58];if(b.color===LIMO)return[50,21];return b.cap>=40?[56,27]:b.cap>=24?[46,25]:b.cap>=16?[38,23]:[30,21]}
const slotOk=i=>slots[i].open&&slots[i].bus<0&&(slots[i].k!=='ferry'||(ferry&&ferry.dock));
function freeSlot(){for(let i=1;i<slots.length;i++)if(slotOk(i))return i;return-1}
function freeCount(){let n=0;for(let i=1;i<slots.length;i++)if(slotOk(i))n++;return n}
function slotCenter(i){return[SLOT_X(i)+(slots[i]&&slots[i].dx||0),L.slotY]}
/*@ENDLESS@*/
/*@ROUTE@*/
/*@RING@*/
