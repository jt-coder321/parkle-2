'use strict';
// Dec 22 (his call): car size is consistent on every map, 1-1000. No pitch
// shrink on dense boards; generation prunes cars that do not fit instead.
const fs=require('fs');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const veh=fs.readFileSync('src/p_veh.js','utf8'),g3=fs.readFileSync('src/p_game3.js','utf8'),g1=fs.readFileSync('src/p_game1.js','utf8');
ok(/const bigCars=\(\)=>!!\(typeof lv!=='undefined'&&lv\)/.test(veh),'bigCars applies to every level (no 1-500 gate)');
ok(!veh.includes('lv.n<=500'),'no level-range size gate remains');
ok(g1.includes('function fitCars(P,F,best)')&&g1.includes('addWaves(P,F,best,r);fitCars(P,F,best);'),'generation prunes cars that do not fit, after waves before colors/queue');
ok(g3.includes("SLOT_W+(bigCars()?6:0)")&&g3.includes("SLOT_H+(bigCars()?12:0)"),'widened bays on every level');
ok(g3.includes('lv.n>500'),'angle variety gated to levels 1-500, 501+ stay straight');
ok(g3.includes('ANG_WANT=[35,15,25,12,40,18,30,10]')&&g3.includes('ANG_OFF=[[0,0],[2,0],[-2,0]'),'angle hash magnitudes with +-2px offsets only');
ok(!g3.includes('routeHits(b,2)'),'settle never calls exact routeHits per candidate (perf blocker)');
ok(g3.includes('exitWorst'),'settle uses the cheap early-exit drive-out proxy');
// run the real vehDrawSize with stubbed level/layout: same size at any pitch/level
const src=veh.slice(veh.indexOf('const bigCars='),veh.indexOf('function drawVehicle('));
function sizer(n,u,sp){const lv={n},L={u,sp};return new Function('lv','L',src+';return vehDrawSize')(lv,L)}
const types=[['wagon',4,30,21],['shuttle',5,38,23],['coach',6,46,25],['double',7,56,27],['limo',7,50,21]];
for(const[name,len,bl,bw]of types){
 const sizes=[125,501,1000].map(n=>sizer(n,7.67,1)({st:'lot',len},bl,bw));
 ok(sizes.every(([dl,dw])=>Math.abs(dl-bl*1.25)<.01&&Math.abs(dw-bw*1.15)<.01),
  name+' full consistent size at L125/L501/L1000 even on a dense pitch ('+sizes[0][0].toFixed(1)+'x'+sizes[0][1].toFixed(1)+')');}
const[pl,pw]=sizer(1000,9,1.2)({st:'park',len:7},56,27);
ok(pl===62&&Math.abs(pw-31.05)<.01,'parked double keeps bay size on 501+ too ('+pl+'x'+pw.toFixed(1)+')');
process.exit(fail?1:0);
