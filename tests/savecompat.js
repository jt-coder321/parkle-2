// A save written by any earlier version must load with nothing lost, and saves from two places must merge, never replace.
const fs=require('fs');
function boot(store,native){const ls={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
 const code=fs.readFileSync(require('path').join(__dirname,'..','src','p_sound.js'),'utf8');const a=code.indexOf('let save='),b=code.indexOf('let anaRun=');
 const fn=new Function('localStorage','window','navigator',code.slice(a,b)+'\nreturn '+(native===true?'{save,writeSave}':'save')+';');return fn(ls,{ParkleNative:native===true?null:native},{})}
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
// 1. an old save (v1.0 shape, no version field) loads as is
let s=boot({parkle2:JSON.stringify({level:12,max:12,coins:340,sound:true,own:{style:['classic','gold']},ch:{lift:2}})});
ok(s.max===12&&s.coins===340&&s.own.style.includes('gold')&&s.ch.lift===2,'old save loads with every field');
// 2. a save that can't be read is set aside, not lost
const st={parkle2:'{broken'};s=boot(st);ok(Object.keys(st).some(k=>k.startsWith('parkle2.unreadable.main')),'unreadable save is set aside');
// 3. the spare copy is used when the main one is unreadable
s=boot({parkle2:'{broken','parkle2.prev':JSON.stringify({max:9,level:9,coins:50})});ok(s.max===9,'spare copy restores progress');
// 4. the app's copy merges in: further progress wins, nothing owned is lost
let put=null;s=boot({parkle2:JSON.stringify({max:3,level:3,coins:500,own:{hat:['none','cap']}})},{getSave:()=>JSON.stringify({max:20,level:20,coins:90,own:{hat:['none','crown']},won:{19:1}}),putSave:v=>{put=v}});
ok(s.max===20&&s.level===20&&s.coins===500&&s.own.hat.includes('cap')&&s.own.hat.includes('crown')&&s.won[19]===1,'app copy merges: level 20, 500 coins, both hats');
// 5. the hand-over key merges the same way; it is cleared only after the
// merged save is durably written, so a boot crash cannot lose it
const st2={parkle2:JSON.stringify({max:5,level:5}),'parkle2.import':JSON.stringify({max:8,level:8,coins:10})};const b5=boot(st2,true);s=b5.save;
ok(s.max===8&&!!st2['parkle2.import'],'hand-over merges, kept until durable write');
b5.writeSave();ok(!st2['parkle2.import']&&JSON.parse(st2.parkle2).max===8,'hand-over cleared after durable write');
// 6. v3.9.1 hotfix: existing default-ON symbols reset OFF once, progress kept
s=boot({parkle2:JSON.stringify({level:30,max:30,coins:777,sym:true,won:{29:1}})});
ok(s.sym===false&&s.symSeq===1&&s.max===30&&s.coins===777&&s.won[29]===1,'existing symbols ON reset OFF once, progress/coins kept');
// 7. explicit opt-in after migration persists on load
s=boot({parkle2:JSON.stringify({level:30,max:30,coins:777,sym:true,symSeq:2})});
ok(s.sym===true&&s.symSeq===2,'explicit symbols opt-in persists');
// 8. old app copy with symbols ON cannot resurrect over migrated OFF
s=boot({parkle2:JSON.stringify({level:30,max:30,coins:777,sym:false,symSeq:1})},{getSave:()=>JSON.stringify({max:31,level:31,coins:10,sym:true}),putSave:()=>{}});
ok(s.sym===false&&s.symSeq===1&&s.max===31&&s.coins===777,'old app copy cannot resurrect symbols, further progress still merges');
// 9. v3.9.3 hotfix: existing default-ON weather resets OFF once, progress kept
s=boot({parkle2:JSON.stringify({level:30,max:30,coins:777,wx:true,won:{29:1}})});
ok(s.wx===false&&s.wxSeq===1&&s.max===30&&s.coins===777&&s.won[29]===1,'existing weather ON reset OFF once, progress/coins kept');
// 10. explicit weather opt-in after migration persists on load
s=boot({parkle2:JSON.stringify({level:30,max:30,coins:777,wx:true,wxSeq:2})});
ok(s.wx===true&&s.wxSeq===2,'explicit weather opt-in persists');
// 11. old app copy with weather ON/absent cannot resurrect over migrated OFF
s=boot({parkle2:JSON.stringify({level:30,max:30,coins:777,wx:false,wxSeq:1})},{getSave:()=>JSON.stringify({max:31,level:31,coins:10,wx:true}),putSave:()=>{}});
ok(s.wx===false&&s.wxSeq===1&&s.max===31&&s.coins===777,'old app copy cannot resurrect weather, further progress still merges');
// 12. Pull replaces Sort: owned Sort becomes the same amount of Pull, once
s=boot({parkle2:JSON.stringify({level:30,max:30,coins:777,ch:{sort:8,lift:2},deal:{day:'2026-12-22',t:'pack',k:'sort',sold:0}})});
ok(s.ch.pull===8&&s.ch.sort===0&&s.ch.lift===2&&s.pullSeq===1&&s.deal.k==='pull'&&s.coins===777,'8 Sort became 8 Pull, Sort deal became Pull deal');
// 13. an old app copy with Sort cannot strand or double-count after conversion
s=boot({parkle2:JSON.stringify({max:30,level:30,ch:{pull:5,sort:0},pullSeq:1})},{getSave:()=>JSON.stringify({max:31,level:31,ch:{sort:8}}),putSave:()=>{}});
ok(s.ch.pull===8&&s.ch.sort===0&&s.max===31,'old copy Sort merges as Pull, max wins, no double count');
s=boot({parkle2:JSON.stringify({max:30,level:30,ch:{pull:9,sort:0},pullSeq:1})},{getSave:()=>JSON.stringify({max:31,level:31,ch:{sort:8}}),putSave:()=>{}});
ok(s.ch.pull===9&&s.ch.sort===0,'converted Pull is never lowered or re-added by an old Sort copy');
// 14. pre-Endless save loads with progress intact + endless defaults
s=boot({parkle2:JSON.stringify({level:42,max:42,coins:777,won:{41:1}})});
ok(s.level===42&&s.max===42&&s.coins===777&&s.endless.best.score===0&&s.endless.runs===0,'pre-Endless save: progress intact, endless defaults');
// 15. endless best merges as one whole tuple; runs by max; no Franken-best
s=boot({parkle2:JSON.stringify({level:42,max:42,coins:777,endless:{best:{score:500,cars:30,lv:4},runs:3,lastAt:10}})},{getSave:()=>JSON.stringify({max:42,level:42,endless:{best:{score:400,cars:99,lv:9},runs:7,lastAt:5}}),putSave:()=>{}});
ok(s.endless.best.score===500&&s.endless.best.cars===30&&s.endless.best.lv===4&&s.endless.runs===7&&s.level===42,'endless tuple merge whole, runs max, level kept');
// 16. garbage endless fields sanitize, progress kept
s=boot({parkle2:JSON.stringify({level:42,max:42,coins:777,endless:{best:{score:'x',cars:-2,lv:null},runs:'y',lastAt:-1}})});
ok(s.endless.best.score===0&&s.endless.best.cars===0&&s.endless.runs===0&&s.coins===777,'garbage endless sanitizes, progress kept');
// 17. a save from the live build before the boards (c01dae shape: spin
// fields, no streak/weekly fields) loads with progress and name intact
// and the new fields at their day-one defaults
s=boot({parkle2:JSON.stringify({level:131,max:131,coins:4321,lbName:'Glolunasky',spin:'2026-12-28',spinN:1,spinAt:1767000000000,own:{hat:['none','cap']},ch:{lift:3}})});
ok(s.max===131&&s.coins===4321&&s.lbName==='Glolunasky'&&s.ch.lift===3&&s.own.hat.includes('cap')&&s.stkCur===0&&s.stkBest===0&&s.wkKey===''&&s.wkN===0,'pre-boards save: progress/name kept, streak+weekly default');
// 18. a streak still warm (last active 5 min ago) survives a reload; one
// left for 11+ minutes used to end on load under the old 10-minute rule.
// Since the Jan 1, 2027 rule change (fail and reset, rescue saves it) a
// streak is never lost to time away, so the older one survives too.
const now18=Date.now();
s=boot({parkle2:JSON.stringify({level:50,max:50,coins:10,stkCur:7,stkBest:9,stkAt:now18-5*60000,wkKey:'2026-12-28',wkN:4})});
ok(s.stkCur===7&&s.stkBest===9&&s.wkN===4,'warm streak survives reload');
s=boot({parkle2:JSON.stringify({level:50,max:50,coins:10,stkCur:7,stkBest:9,stkAt:now18-11*60000})});
ok(s.stkCur===7&&s.stkBest===9,'streak survives an 11-minute absence at load, best kept');
// 19. merges: the weekly pair travels with the later week (never a max
// across weeks), and the current streak comes from the most recently
// active copy while the best streak maxes
const now19=Date.now();
s=boot({parkle2:JSON.stringify({max:60,level:60,coins:10,stkCur:3,stkBest:4,stkAt:now19-60000,wkKey:'2026-12-21',wkN:9})},
 {getSave:()=>JSON.stringify({max:61,level:61,coins:5,stkCur:5,stkBest:6,stkAt:now19-1000,wkKey:'2026-12-28',wkN:2}),putSave:()=>{}});
ok(s.wkKey==='2026-12-28'&&s.wkN===2&&s.stkCur===5&&s.stkBest===6&&s.max===61,'merge: later week wins whole, recent streak wins, best maxes');
// 20. flair badges (Dec 30, 2026): a pre-flair save gains the defaults
// with progress untouched; a flair save keeps its badges and equipped
// pick; a damaged flair field sanitizes without touching progress; a
// merge unions the owned sets and keeps the further copy's pick
s=boot({parkle2:JSON.stringify({level:70,max:70,coins:900,lbName:'ViVi'})});
ok(s.max===70&&s.coins===900&&s.flair&&s.flair.badges.length===0&&s.flair.badgeEq===null,'pre-flair save: progress kept, flair defaults');
s=boot({parkle2:JSON.stringify({level:70,max:70,coins:900,flair:{badges:['bus','crown'],badgeEq:'crown'}})});
ok(s.flair.badges.join()==='bus,crown'&&s.flair.badgeEq==='crown','flair save keeps badges and equipped pick');
s=boot({parkle2:JSON.stringify({level:70,max:70,coins:900,flair:{badges:['bus','bus',7,'crown'],badgeEq:'gem'}})});
ok(s.flair.badges.join()==='bus,crown'&&s.flair.badgeEq===null&&s.coins===900,'damaged flair sanitizes: dupes/junk out, unowned equip cleared, coins kept');
s=boot({parkle2:JSON.stringify({max:80,level:80,coins:10,flair:{badges:['bus'],badgeEq:'bus'}})},
 {getSave:()=>JSON.stringify({max:79,level:79,coins:5,flair:{badges:['crown'],badgeEq:'crown'}}),putSave:()=>{}});
ok(s.flair.badges.includes('bus')&&s.flair.badges.includes('crown')&&s.flair.badgeEq==='bus','flair merge: owned sets union, further copy keeps its equipped pick');
// Jan 1, 2027 analytics security release: a live-build save with a queued
// analytics backlog loads unchanged, and the new pending upload batch (anaB,
// a JSON string) rides along without touching progress; merging two copies
// keeps one batch whole (never a blend) and never lowers progress.
{const live={max:212,level:212,coins:4321,lbName:'Tester',ch:{lift:3,spot:1,pull:2},own:{hat:['none','tophat']},flair:{badges:['bus'],badgeEq:'bus'},
  anaQ:[{level:211,event:'win',booster:null,version:'5.60',moves:14,sec:51,pid:'a'.repeat(32),pname:'Tester'}]};
 s=boot({parkle2:JSON.stringify(live)});
 ok(s.max===212&&s.coins===4321&&s.lbName==='Tester'&&s.ch.lift===3&&s.own.hat.includes('tophat')&&Array.isArray(s.anaQ)&&s.anaQ.length===1,'live save with queued analytics loads unchanged');
 const B1=JSON.stringify({id:'11111111-1111-4111-8111-111111111111',at:1,rows:[{level:211,event:'win',moves:14,sec:51,count:1}]});
 const B2=JSON.stringify({id:'22222222-2222-4222-8222-222222222222',at:2,rows:[{level:5,event:'start',moves:0,sec:0,count:1}]});
 s=boot({parkle2:JSON.stringify({...live,anaQ:[],anaB:B1})});
 ok(s.anaB===B1&&s.max===212&&s.coins===4321&&s.ch.pull===2,'pending analytics batch survives reload, progress intact');
 s=boot({parkle2:JSON.stringify({...live,anaQ:[],anaB:B1})},{getSave:()=>JSON.stringify({max:213,level:213,coins:10,anaB:B2}),putSave:()=>{}});
 ok((s.anaB===B1||s.anaB===B2)&&s.max===213&&s.coins===4321&&s.own.hat.includes('tophat'),'merge keeps one whole batch, further level, larger coins');}
// Analytics queue copies: old id-less events get the same ids on every load of
// the same save, and merging copies keeps one of each, at most 500.
{const legacy=Array.from({length:12},(_,i)=>({level:i%3+1,event:'start',booster:null,version:'5.60',moves:0,sec:0}));
 const raw=JSON.stringify({max:50,level:50,coins:900,anaQ:legacy});
 const s1=boot({parkle2:raw}),s2=boot({parkle2:raw});
 ok(s1.anaQ.length===12&&s1.anaQ.every(e=>typeof e.u==='string')&&s1.anaQ.map(e=>e.u).join()===s2.anaQ.map(e=>e.u).join()&&new Set(s1.anaQ.map(e=>e.u)).size===12&&s1.anaLegacy===1&&s1.max===50&&s1.coins===900,'old queued events get stable, distinct ids on every load; progress kept');
 const q=Array.from({length:400},(_,i)=>({level:1,event:'start',u:'id'+i}));
 s=boot({parkle2:JSON.stringify({max:60,level:60,coins:5,anaQ:q,anaLegacy:1})},{getSave:()=>JSON.stringify({max:60,level:60,coins:5,anaQ:q.concat([{level:2,event:'win',u:'new'}]),anaLegacy:1}),putSave:()=>{}});
 ok(s.anaQ.length===401&&new Set(s.anaQ.map(e=>e.u)).size===401&&s.max===60,'app copy merge keeps one copy of each queued event');
 let big=q;for(let r=0;r<6;r++){s=boot({parkle2:JSON.stringify({max:60,level:60,anaQ:big,anaLegacy:1})},{getSave:()=>JSON.stringify({max:60,level:60,anaQ:big.map(e=>Object.assign({},e)).concat(Array.from({length:50},(_,i)=>({level:3,event:'start',u:'r'+r+'-'+i}))),anaLegacy:1}),putSave:()=>{}});big=s.anaQ}
 ok(big.length<=500&&new Set(big.map(e=>e.u)).size===big.length,'repeated merges never grow the queue past 500 or duplicate it');}
// Exhaust purchases survive old app saves; newest deliberate equip wins.
s=boot({parkle2:JSON.stringify({max:55,coins:930,own:{theme:['meadow','snow']},eq:{theme:'snow'}})});
ok(s.eq.exhaust==='auto'&&s.own.exhaust.length===1&&s.eq.theme==='meadow'&&s.coins===1070&&s.lawnRefunded.includes('snow'),'legacy lawn refunded, original exhaust default');
s=boot({parkle2:JSON.stringify({max:55,coins:830,own:{exhaust:['auto','bubbles']},eq:{exhaust:'bubbles'},exhaustSeq:2})},{getSave:()=>JSON.stringify({max:56,coins:830,own:{exhaust:['auto','water']},eq:{exhaust:'water'},exhaustSeq:1}),putSave:()=>{}});
ok(s.max===56&&s.eq.exhaust==='bubbles'&&s.own.exhaust.includes('water')&&s.own.exhaust.includes('bubbles'),'latest equip and cross-device ownership merge');
s=boot({parkle2:JSON.stringify({max:55,own:{exhaust:['auto','bubbles']},eq:{exhaust:'bubbles'},exhaustSeq:2})},{getSave:()=>JSON.stringify({max:60,coins:830}),putSave:()=>{}});
ok(s.max===60&&s.eq.exhaust==='bubbles'&&s.own.exhaust.includes('bubbles'),'older client cannot reset exhaust ownership or equip');
s=boot({parkle2:JSON.stringify({max:55,own:{exhaust:'malformed'},eq:{exhaust:'lightning'}})});
ok(s.eq.exhaust==='auto'&&s.own.exhaust.length===1,'invalid or unowned exhaust fails safe');
// Retirement ledger must survive dirty/duplicate receipts, stale backups and repeat restarts.
const retire={max:313,level:313,coins:1000,own:{theme:['meadow','autumn','snow','snow','unknown']},eq:{theme:'snow'},deal:{day:'2027-01-01',t:'look',cat:'theme',k:'candy',sold:0}};
const retiredStore={parkle2:JSON.stringify(retire)};
const first=boot(retiredStore,true);ok(first.save.coins===1240&&first.save.lawnRefunded.join(',')==='autumn,snow'&&first.save.eq.theme==='meadow'&&!first.save.deal,'240 credited once, pending lawn deal removed');
const paid=JSON.parse(retiredStore.parkle2);ok(paid.coins===1240&&paid.lawnRefunded.length===2,'refund receipt and coins durably written at boot');
s=boot(retiredStore);ok(s.coins===1240,'reload never refunds twice');
s=boot(retiredStore,{getSave:()=>JSON.stringify(retire),putSave:()=>{}});ok(s.coins===1240,'unrefunded native copy cannot duplicate credit');
const a={coins:1100,max:100,own:{theme:['meadow','autumn']},lawnRefunded:['autumn']};
const b={coins:1140,max:101,own:{theme:['meadow','snow']},lawnRefunded:['snow']};
s=boot({parkle2:JSON.stringify(a)},{getSave:()=>JSON.stringify(b),putSave:()=>{}});ok(s.coins===1240&&s.lawnRefunded.length===2,'disjoint already credited offline purchases reconcile once');
const both={...s};s=boot({parkle2:JSON.stringify(both)},{getSave:()=>JSON.stringify(a),putSave:()=>{}});ok(s.coins===1240,'stale subset does not mint additional coins');
s=boot({parkle2:JSON.stringify({max:1,coins:17,own:{theme:['meadow','unknown','snow','snow']},eq:{theme:'unknown'},lawnRefunded:['unknown']})});ok(s.coins===157&&s.lawnRefunded.length===1&&s.eq.theme==='meadow','unknown and duplicate keys never mint coins');
s=boot({parkle2:JSON.stringify({max:1,coins:17,own:{theme:['meadow']},eq:{theme:'snow'}})});ok(s.coins===17&&s.eq.theme==='meadow','equip alone does not prove purchase');
s=boot({parkle2:JSON.stringify({max:50,coins:250,own:{theme:['meadow','candy']},lawnRefunded:['candy'],lawnRefundSeen:['candy']})},{getSave:()=>JSON.stringify({max:51,coins:130,own:{theme:['meadow','candy']}}),putSave:()=>{}});
ok(s.coins===250&&s.lawnRefundSeen.includes('candy'),'stale copy preserves acknowledgement and does not re-credit');
process.exitCode=fail?1:0;console.log(fail?fail+' failed':'all passed');
