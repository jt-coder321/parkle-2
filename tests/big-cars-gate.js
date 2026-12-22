'use strict';
const fs=require('fs');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const veh=fs.readFileSync('src/p_veh.js','utf8'),g3=fs.readFileSync('src/p_game3.js','utf8');
ok(/const bigCars=\(\)=>!!\(typeof lv!=='undefined'&&lv&&lv\.n<=500\)/.test(veh),'bigCars gate is levels 1-500 only');
ok(/function vehDrawSize\(b,len,wid\)\{if\(bigCars\(\)\)\{len\*=b\.heavy\?1\.1:1\.25/.test(veh)&&veh.includes('[len,wid]=vehDrawSize(b,len,wid)'),'25% draw scale only inside the gate');
ok(g3.includes("SLOT_W+(bigCars()?6:0)")&&g3.includes("SLOT_H+(bigCars()?12:0)"),'widened bays only inside the gate');
ok(g3.includes("(bigCars()?.16:.34)")&&g3.includes("(bigCars()?3:7)"),'calmer scatter only inside the gate, old jitter 501+');
process.exit(fail?1:0);
