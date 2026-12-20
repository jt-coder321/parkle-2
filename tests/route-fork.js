'use strict';
// Route Fork: 99 forks, unchosen returns, additive save, merge safety,
// existing-player seeding, locked choices, destination dressing/bias.
const fs=require('fs'),path=require('path');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const head=fs.readFileSync(path.join(__dirname,'..','src','p_head.html'),'utf8');
const game2=fs.readFileSync(path.join(__dirname,'..','src','p_game2.js'),'utf8');
ok(head.includes('.forkcards')&&head.includes('grid-template-columns:1fr 1fr'),'fork cards side by side, no horizontal scroll');
ok(!/\.fork[^{]*\{[^}]*overflow-x:auto/.test(head),'fork never scrolls sideways');
ok(game2.includes('Where next?')&&game2.includes('Pick your next destination')&&game2.includes('Same rewards either way'),'fork copy exact and short');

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
 eval(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 return{G:window.__p2,els,store};
}
const {G,store}=loadGame(),S=G.save;
ok(G.FORK_QUEUE.length===100&&new Set(G.FORK_QUEUE).size===100,'100 unique destination variants');
ok(Object.keys(G.FORK_BY_ID).length===100,'20 towns x 5 variants in data');

// Fresh player: first fork after level 10, unchosen returns.
S.max=11;S.level=11;S.coins=123;S.won={10:1};
let p=G.forkPendingForWin(10,true);
ok(p&&p.a==='harbor-market-dawn'&&p.b==='ferry-pier-dawn','first fork Harbor vs Ferry Dawn');
ok(G.forkPendingForWin(10,false).after===10&&G.forkInit().pending.a===p.a,'replay does not create/replace fork');
let d=G.chooseFork('ferry-pier-dawn');
ok(d&&d.label==='Ferry Pier Dawn'&&S.fork.choices[11]==='ferry-pier-dawn','choice locks block 11-20');
ok(S.coins===123&&S.max===11&&S.won[10]===1,'choice never changes progress/coins');
ok(G.destinationForLevel(15).id==='ferry-pier-dawn'&&!G.destinationForLevel(25),'destination only dresses chosen block');
ok(G.districtStyleFor(15).district==='Ferry Pier Dawn','destination palette/sign applied');
p=G.forkPendingForWin(20,true);
ok(p&&p.a==='harbor-market-dawn'&&p.b==='signal-yards-dawn','unchosen Harbor returns vs Signal');
d=G.chooseFork('harbor-market-dawn');
ok(d&&S.fork.carry==='signal-yards-dawn','chosen carry returns next');
p=G.forkPendingForWin(30,true);
ok(p&&p.a==='signal-yards-dawn'&&p.b==='old-town-dawn','carry offered first at next fork');
ok(G.chooseFork('not-a-destination')===null&&G.forkInit().pending,'invalid choice rejected, pending kept');
G.chooseFork('old-town-dawn');
ok(S.fork.choices[31]==='old-town-dawn'&&!G.chooseFork('signal-yards-dawn'),'started block choice locked');

// Existing player seeding: current block unchanged, queue seeded near level.
const mergedOld=G.mergeSave({max:59,level:59,coins:4000,won:{58:1}},null);
ok(mergedOld.max===59&&mergedOld.coins===4000,'old save without fork merges untouched');

// Merge: choices/visited union, later seq wins pending/carry, progress kept.
const a={max:61,level:61,coins:10,won:{60:1},fork:{v:1,seeded:1,queue:6,seq:1,carry:'ferry-pier-dawn',pending:{after:60,a:'ferry-pier-dawn',b:'signal-yards-dawn'},choices:{51:'harbor-market-dawn'},visited:{'harbor-market-dawn':51}}};
const b={max:71,level:71,coins:5,won:{70:1},fork:{v:1,seeded:1,queue:8,seq:2,carry:'old-town-dawn',pending:{after:70,a:'old-town-dawn',b:'sunny-farms-dawn'},choices:{61:'signal-yards-dawn'},visited:{'signal-yards-dawn':61}}};
const m=G.mergeSave(a,b);
ok(m.max===71&&m.coins===10&&m.won[60]&&m.won[70],'merge keeps furthest progress and most coins');
ok(m.fork.choices[51]==='harbor-market-dawn'&&m.fork.choices[61]==='signal-yards-dawn','merge unions choices');
ok(m.fork.visited['harbor-market-dawn']&&m.fork.visited['signal-yards-dawn'],'merge unions visited');
ok(m.fork.seq===2&&m.fork.pending.after===70&&m.fork.carry==='old-town-dawn','later fork sequence wins pending/carry');
const conflict=G.mergeSave(
 {max:61,fork:{seq:1,choices:{61:'harbor-market-dawn'},visited:{}}},
 {max:61,fork:{seq:3,choices:{61:'ferry-pier-dawn'},visited:{}}});
ok(conflict.fork.choices[61]==='ferry-pier-dawn','choice conflict resolved by later seq');

// Final fork and no silent default.
S.fork={v:1,seeded:1,queue:98,seq:98,carry:null,pending:null,choices:{},visited:{}};
p=G.forkPendingForWin(990,true);
ok(p&&p.a==='desert-oasis-grand'&&p.b==='rainforest-depot-grand','final fork after 990 offers last two');
ok(G.forkInit().pending&&!S.fork.choices[991],'pending survives, no silent default choice');
G.chooseFork('rainforest-depot-grand');
ok(S.fork.carry==='desert-oasis-grand','final unchosen kept for 1001+');
ok(!G.forkPendingForWin(1000,true),'no fork after 1000');
ok(typeof store.parkle2==='string','save key parkle2 unchanged');

console.log(fails?fails+' failed':'route-fork all passed');
process.exit(fails?1:0);
