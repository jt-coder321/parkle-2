// Difficulty analytics: funnel counts, booster attribution, anonymous queue, export shape.
const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync('src/p_sound.js','utf8');
const a=src.indexOf('let save='),b=src.indexOf('// ===== sound');
const store={};const ctx={console,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},window:{},navigator:{},setTimeout};
vm.createContext(ctx);
vm.runInContext(src.slice(a,b)+';this.save=save;this.anaStart=anaStart;this.anaMove=anaMove;this.anaBoost=anaBoost;this.anaEnd=anaEnd;this.anaExport=anaExport;this.mergeSave=mergeSave;',ctx);
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
// clean win level 5
ctx.anaStart(5);ctx.anaMove();ctx.anaMove();ctx.anaEnd('win',42);
// booster win level 5
ctx.anaStart(5);ctx.anaMove();ctx.anaBoost('lift');ctx.anaEnd('win',60);
// dead end level 6, then restart it
ctx.anaStart(6);ctx.anaMove();ctx.anaEnd('dead',30);
ctx.anaStart(6);ctx.anaMove();ctx.anaStart(6); // restart with moves
const ex=ctx.anaExport();
ok(ex.levels[5].starts===2&&ex.levels[5].wins===2&&ex.levels[5].winRate===1,'level 5 funnel 2 starts 2 wins');
ok(ex.levels[5].winsNoBooster===1&&ex.levels[5].winsAfterBooster===1&&ex.levels[5].winsAfterBoosterByType.lift===1,'booster attribution clean vs lift');
ok(ex.levels[5].avgSecPerWin===51&&ex.levels[5].avgMovesPerWin===1.5,'avg time/moves per win');
ok(ex.levels[6].deadEnds===1&&ex.levels[6].fails===1&&ex.levels[6].restarts===1,'level 6 dead end + restart');
const q=ctx.save.anaQ;
ok(q.length>=7&&q.every(e=>!('name' in e)&&!('id' in e)&&!('device' in e)&&e.level&&e.event&&e.version),'anonymous queue: level/event/version only, no name/id');
ok(q.some(e=>e.event==='booster'&&e.booster==='lift')&&q.some(e=>e.event==='dead_end'),'queue has booster + dead_end events');
// merge keeps larger counts, progress intact
const m=ctx.mergeSave(JSON.parse(JSON.stringify(ctx.save)),{max:99,level:99,coins:1,ana:{lv:{5:{starts:1,wins:1}}}});
ok(m.max===99&&m.ana.lv[5].starts===2&&m.ana.lv[5].wins===2,'mergeSave keeps progress + larger analytics counts');
// settings page wired
const shop=fs.readFileSync('src/p_shop.js','utf8');
ok(!shop.includes('data-a="sana"')&&shop.includes('data-a="sver"')&&shop.includes('anaTaps>=7')&&shop.includes('Copy analytics JSON')&&shop.includes('All players (anonymous)'),'hidden: tap version 7 times, no visible Settings row');
const mech=fs.readFileSync('src/p_mech.js','utf8');
ok(mech.includes('anaAggregateQueue')&&mech.includes('5*60*1000')&&mech.includes('slice(0,50)')&&mech.includes('anaBackoff'),'batched aggregate flush: 5m floor, 50-row cap, backoff');
ok(!fs.readFileSync('src/p_sound.js','utf8').includes("event==='booster')&&typeof anaFlush"),'no per-booster network call');
console.log(fail?fail+' failed':'analytics all passed');process.exitCode=fail?1:0;
