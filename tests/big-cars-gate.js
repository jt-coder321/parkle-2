'use strict';
const fs=require('fs');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const veh=fs.readFileSync('src/p_veh.js','utf8'),g3=fs.readFileSync('src/p_game3.js','utf8');
ok(/const bigCars=\(\)=>!!\(typeof lv!=='undefined'&&lv&&lv\.n<=500\)/.test(veh),'bigCars gate is levels 1-500 only');
ok(/function vehDrawSize\(b,len,wid\)\{if\(bigCars\(\)\)\{len\*=b\.heavy\?1\.1:1\.25/.test(veh)&&veh.includes('[len,wid]=vehDrawSize(b,len,wid)'),'25% draw scale only inside the gate');
ok(g3.includes("SLOT_W+(bigCars()?6:0)")&&g3.includes("SLOT_H+(bigCars()?12:0)"),'widened bays only inside the gate');
ok(g3.includes("(bigCars()?.08:.34)")&&g3.includes("(bigCars()?1.5:7)"),'calmer scatter only inside the gate, old jitter 501+');
ok(g3.includes("bigCars()?[0,2,-2]"),'settle slide capped on big-car levels so cars do not slide into neighbours');
// spacing: run the real vehDrawSize with stubbed level/layout
const src=veh.slice(veh.indexOf('const bigCars='),veh.indexOf('function drawVehicle('));
function sizer(n,u,sp){const lv={n},L={u,sp};return new Function('lv','L',src+';return vehDrawSize')(lv,L)}
const types=[['wagon',4,30,21],['shuttle',5,38,23],['coach',6,46,25],['double',7,56,27],['limo',7,50,21]];
for(const[name,len,bl,bw]of types){
 const[dl,dw]=sizer(125,7.67,1)({st:'lot',len},bl*(7.67/9),bw*(7.67/9));
 ok(dl<=len*7.67-2&&dw<=3*7.67-2,'dense L125 '+name+' fits pitch with breathing gap ('+dl.toFixed(1)+'x'+dw.toFixed(1)+' in '+(len*7.67).toFixed(1)+'x23.0)');
 const[sl,sw]=sizer(300,9,1.25)({st:'lot',len},bl,bw);
 ok(sl>=bl*1.24||len===7,'roomy L300 '+name+' keeps near-full big size ('+sl.toFixed(1)+'x'+sw.toFixed(1)+')');
 const[ol,ow]=sizer(501,7.67,1)({st:'lot',len},bl,bw);
 ok(ol===bl&&ow===bw,'501+ '+name+' original size exactly');}
const[pl,pw]=sizer(125,7.67,1)({st:'park',len:7},56,27);
ok(pl===62&&Math.abs(pw-31.05)<.01,'parked double keeps bay size ('+pl+'x'+pw.toFixed(1)+')');
const[dl0]=sizer(125,7.67,1)({st:'drive',len:7,d:0,rt:{tot:200}},47.7,23);
const[dl1]=sizer(125,7.67,1)({st:'drive',len:7,d:100,rt:{tot:200}},56,27);
ok(dl0<52&&dl1===62,'drive size relaxes from lot fit to bay size, no pop ('+dl0.toFixed(1)+' -> '+dl1+')');
process.exit(fail?1:0);
