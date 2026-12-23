'use strict';
// Split Car replaces the belt (v5.55): two-tone halves board cap/2 riders of
// each color and depart only when both halves fill. Belt cars exist on no
// level; former belt levels carry 1-3 Split Cars with no other special.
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
 global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;
 global.addEventListener=noop;global.requestAnimationFrame=noop;global.performance={now:()=>0};
 Object.defineProperty(global,'navigator',{value:{},configurable:true});
 global.setTimeout=()=>0;global.clearTimeout=noop;global.setInterval=()=>0;global.clearInterval=noop;
 eval(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 return window.__p2;
}
const G=loadGame();
// census sample: former belt levels get Split Cars, others get neither
for(const n of [11,18,24,38,45,53,59,66,125,435,495,502,995]){
 const lv=G.genLevel(n),sc=lv.buses.filter(b=>b.sc!==undefined);
 ok(!lv.buses.some(b=>b.belt)&&!lv.feats.belt,'L'+n+' no belt cars/feats');
 ok(sc.length>=1&&sc.length<=3,'L'+n+' has '+sc.length+' Split Car(s)');
 ok(sc.every(b=>b.sc!==b.color&&b.sc!==10&&b.cap%2===0),'L'+n+' halves are two real colors, even cap');
 ok(sc.every(b=>!b.wt&&b.gar===undefined&&!b.hid&&!b.lock&&!b.lt&&b.tan===undefined&&!b.heavy&&b.pc===undefined&&!b.turn),
  'L'+n+' no special stacks on Split Cars');
 // planRun exact halves: queue length = sum caps, per-color = sum half-caps
 const need={},have={};
 for(const b of lv.buses){if(b.sc!==undefined){need[b.color]=(need[b.color]||0)+b.cap/2;need[b.sc]=(need[b.sc]||0)+b.cap/2}
  else need[b.color]=(need[b.color]||0)+b.cap}
 for(const q of lv.queue)have[q.c]=(have[q.c]||0)+1;
 ok(lv.queue.length===lv.buses.reduce((a,b)=>a+b.cap,0)&&
  Object.keys(need).every(c=>have[c]===need[c]),'L'+n+' queue is exact half-caps per color');
 if(n<=500)ok(G.openSpots(lv)===4,'L'+n+' 4 open spots');
}
for(const n of [12,100,500]){
 const lv=G.genLevel(n);
 ok(!lv.buses.some(b=>b.belt)&&!lv.buses.some(b=>b.sc!==undefined),'L'+n+' non-belt level unchanged (no belt, no Split)');
}
// L11 teaching level: preferred 8+8 shuttle halves
const lv11=G.genLevel(11),sc11=lv11.buses.filter(b=>b.sc!==undefined);
ok(sc11.some(b=>b.cap===16),'L11 Split Car is cap16 (8+8)');
// boarding rules on a live board
G.startLevel(11);
const b=G.buses.find(x=>x.sc!==undefined);
ok(!!b&&b.st==='lot','Split Car parks normally in the lot');
ok(G.belt===null,'no belt runtime on L11');
b.st='park';b.slot=1;G.slots[1].bus=b.id;b.res=0;b.res2=0;b.load=0;b.load2=0;
const third=[0,1,2,3,4,5,6,7,8,9].find(c=>c!==b.color&&c!==b.sc);
ok(G.canBoard({c:b.color},b)&&G.canBoard({c:b.sc},b),'both half colors can board');
ok(!G.canBoard({c:third},b),'third color rejected');
ok(G.needColors().has(b.color)&&G.needColors().has(b.sc),'needColors includes both halves');
ok(G.targetFor(b.sc)===b,'targetFor finds Split Car by second color');
// fill A half only: A then rejected, B still boards, car cannot depart
for(let i=0;i<b.cap/2;i++)G.release({c:b.color,j:0},200,100,b);
ok(b.res===b.cap/2&&b.res2===0,'A half reserved exactly cap/2');
ok(!G.canBoard({c:b.color},b),'full A half rejected');
ok(G.canBoard({c:b.sc},b),'B half still boards');
ok(G.wantsMore(b)&&b.load<b.cap,'one full half does not depart');
for(let i=0;i<b.cap/2;i++)G.release({c:b.sc,j:0},200,100,b);
ok(b.res===b.cap&&b.res2===b.cap/2,'both halves reserved exactly');
ok(!G.canBoard({c:b.color},b)&&!G.canBoard({c:b.sc},b),'full Split Car rejects both colors');
ok(!G.wantsMore(b),'both halves full: ready to depart');
// Mix never recolors a Split Car
const a0=b.color,b0=b.sc;G.mixLot();
ok(b.color===a0&&b.sc===b0,'Mix excludes Split Cars');
// rescue returns the exact boarded riders and resets both halves
b.load=b.cap;b.load2=b.cap/2;
b.boarded=[...Array.from({length:b.cap/2},()=>({c:b.color})),...Array.from({length:b.cap/2},()=>({c:b.sc}))];
G.cellsOf(b).forEach(([x,y])=>{if(G.occ[y*G.lv.cols+x]===b.id)G.occ[y*G.lv.cols+x]=-1});
const feedBefore=G.feeders[0].q.length;
G.coins=999;G.lose();G.rescue();
const back=G.feeders[0].q.slice(0,G.feeders[0].q.length-feedBefore);
ok(back.length===b.cap&&back.filter(q=>q.c===b.color).length===b.cap/2&&
 back.filter(q=>q.c===b.sc).length===b.cap/2,'rescue returns exact half riders');
ok(b.res===0&&b.res2===0&&b.load===0&&b.load2===0,'rescue resets res/res2/load/load2');
// intro + objective advertising
ok(G.MECH_INTRO.some(m=>m.k==='splitcar'&&m.lv===11&&/Split Car/.test(m.name)),'Lv11 splash teaches Split Car');
ok(!G.MECH_INTRO.some(m=>/belt/i.test(m.name)),'no Belt splash');
ok(G.OBJ_FAMILIES.duo&&!G.OBJ_FAMILIES.belt,'objective family is Split Cars, not Belt');
// hint solver proves a Split Car level from the start state
G.startLevel(11);
const hint=G.solveReliefHint(null,{limit:400000,ms:20000});
ok(hint.status==='safe','hint solver proves L11 Split Car level ('+hint.status+')');
console.log(fails?fails+' FAILURES':'all split-car tests passed');
process.exit(fails?1:0);
