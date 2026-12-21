'use strict';
const fs=require('fs');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const g=fs.readFileSync('src/p_game2.js','utf8'),sw=fs.readFileSync('sw.js','utf8');
ok((g.match(/Math\.max\(save\.level\|\|1,save\.max\|\|1\)/g)||[]).length>=4,'Play label and start use frontier max(level,max)');
ok(!/btnPlay'\)\.textContent=save\.level/.test(g),'Play label never uses replay pointer alone');
ok(sw.includes("parkle2-v4")&&sw.includes("r.mode==='navigate'")&&sw.includes("'no-store'"),'SW navigation no-store, cache bumped');
process.exit(fail?1:0);
