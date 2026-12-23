// District Route + Forgiving Momentum: migration, pause-not-reset, frontier
// anti-farm, claim-once rewards, overflow conversion, retroactive route
// state, and save merging. Loads the built game in the fake DOM harness.
const fs=require('fs'),path=require('path');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
function loadGame(){
 const noop=()=>{},ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
 const handlers={},els={};
 const el=id=>({id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,
  addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},
  querySelector:()=>null,hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0});
 global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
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

// --- migration: old Road Trip stops become paid momentum, nothing lost ---
S.trip=3;delete S.mom;delete S.route;G.momInit();
ok(S.mom.count===3&&S.mom.paidThrough===3,'Road Trip stop 3 migrates to momentum 3, marked paid');
ok(S.route&&S.route.claims,'route claim state added');
S.coins=100;S.ch={};
let r=G.awardMomentum(true);
ok(r.count===4&&!r.choiceAt&&S.coins===110,'momentum 4 pays +10 coins, no booster choice');
S.mom.pending[4]=1;ok(G.claimMomentumChoice(4,'lift').coins===10&&S.coins===120&&!S.ch.lift,'legacy pending choice pays +10 coins, never a booster');
ok(G.claimMomentumChoice(4,'coins')===null&&S.coins===120,'legacy choice cannot be claimed twice');
r=G.awardMomentum(true);
ok(r.count===5&&S.coins===145&&!S.ch.lift&&!S.ch.spot&&!S.ch.pull&&!S.ch.mix,'momentum 5 chest pays +25 coins, no boosters');
ok(S.trip===0,'legacy trip mirror resets only as a display field after chest');

// --- pause, never reset; replay cannot farm or resume ---
G.pauseMomentum();
ok(S.mom.count===5&&S.mom.paused===1,'fail/restart pauses momentum at 5, never resets');
r=G.awardMomentum(false);
ok(r.count===5&&S.mom.paused===1,'replay win does not climb or resume momentum');
r=G.awardMomentum(true);
ok(r.count===6&&S.mom.paused===0,'frontier win resumes and climbs to 6');
ok(G.momNext(6).at===8&&G.momNext(8).at===12&&G.momNext(12).at===20,'next milestones are 8, 12, 20');
ok(G.momNext(20).at===30,'after 20 the ladder continues every 10');

// --- existing inventory untouched by rewards ---
S.mom.count=7;S.mom.paidThrough=7;S.ch.pull=9;const before=S.coins;
r=G.awardMomentum(true);
ok(r.count===8&&S.ch.pull===9&&S.coins===before+15,'momentum 8 pays +15 coins, inventory untouched');

// --- route retroactive state + claim once + replay anti-farm ---
S.max=53;S.level=53;S.won={};for(let n=41;n<=52;n++)S.won[n]=1;S.route={claims:{}};S.coins=0;S.ch={};
let st=G.routeState(41);
ok(st.district==='Harbor Market → Signal Yards'&&st.doneCount===10&&st.pieces===5,'existing player sees district 41-50 complete with landmark 5/5');
ok(st.claimable.map(s=>s.level).join(',')==='45,50','retroactive checkpoint and gate are claimable once');
let got=G.claimRouteReward(45);
ok(got&&S.coins===10&&!S.ch.pull,'checkpoint claims +10 coins, no booster');
ok(G.claimRouteReward(45)===null&&S.coins===10,'checkpoint cannot be farmed by replay');
got=G.claimRouteReward(50);
ok(got&&S.coins===30&&!S.ch.spot&&!S.ch.mix,'gate claims +20 coins, no boosters');
st=G.routeState();
ok(st.start===51&&st.doneCount===2&&st.pieces===1&&st.winsToLandmark===2,'current district 51-60 shows stop progress and next landmark in 2 wins');
ok(G.routeState(61).district==='Market → Splitworks','61-70 route aligns with Arc districts');
ok(G.routeState(71).district==='Ferry Pier → Old Town','71-80 route aligns with Arc districts');
ok(G.claimRouteReward(55)===null,'unreached checkpoint cannot be claimed early');

// --- merge: counts/claims union, pause follows the later sequence ---
const a={max:60,level:60,coins:10,mom:{count:8,total:8,paidThrough:8,paused:1,pauseSeq:5,pending:{4:1}},route:{claims:{45:1}}};
const b={max:58,level:58,coins:20,mom:{count:9,total:9,paidThrough:9,paused:0,pauseSeq:6,pending:{}},route:{claims:{50:1}}};
const m=G.mergeSave(a,b);
ok(m.max===60&&m.coins===20,'merge keeps furthest progress and most coins');
ok(m.mom.count===9&&m.mom.paidThrough===9&&m.mom.pending[4]===1,'merge keeps highest momentum and pending choice');
ok(m.mom.paused===0&&m.mom.pauseSeq===6,'merge pause state follows later pause sequence (resume wins)');
ok(m.route.claims[45]===1&&m.route.claims[50]===1,'merge unions route claims');
const m2=G.mergeSave(b,{max:60,level:60,coins:0,mom:{count:9,total:9,paidThrough:9,paused:1,pauseSeq:7,pending:{}},route:{claims:{}}});
ok(m2.mom.paused===1,'later pause wins over older resume');

// --- copy + no reset language anywhere in the new flow ---
const g2=fs.readFileSync(path.join(__dirname,'..','src','p_game2.js'),'utf8');
const mech=fs.readFileSync(path.join(__dirname,'..','src','p_mech.js'),'utf8');
ok(/Win a new level to resume\. It never resets/.test(g2),'paused copy is positive');
ok(!/starts over/.test(g2),'no Road Trip reset copy remains');
const archive=fs.readFileSync(path.join(__dirname,'..','WHATS-NEW-ARCHIVE.md'),'utf8');
ok(/## v3\.5 /.test(archive),"What's New v3.5 archived");

console.log(fails?fails+' failed':'district momentum all passed');
process.exit(fails?1:0);
