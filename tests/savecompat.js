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
process.exitCode=fail?1:0;console.log(fail?fail+' failed':'all passed');
