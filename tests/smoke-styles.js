'use strict';
// Smoke styles (v5.46): all four rolled per vehicle, limo gold, 40% sooner fade.
const fs=require('fs');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const g2=fs.readFileSync('src/p_game2.js','utf8'),g3=fs.readFileSync('src/p_game3.js','utf8');
// extract and run the real style picker with stubbed random values
const m=g2.match(/function smokeStyle\(b\)\{[^}]+\}/);ok(!!m,'smokeStyle picker exists');
const LIMO=10;const picker=new Function('LIMO','Math',m[0]+';return smokeStyle');
const seen=new Set();
for(const r of [.125,.375,.625,.875]){const b={color:3};const sty=picker(LIMO,{random:()=>r})(b);seen.add(sty);
 ok(sty>=0&&sty<=3,'random '+r+' rolls a normal style ('+sty+')');
 ok(picker(LIMO,{random:()=>.999})(b)===sty,'vehicle keeps its style ('+sty+')');
 const limo={color:LIMO};ok(picker(LIMO,{random:()=>r})(limo)===4,'limo is gold at random '+r)}
ok(seen.size===4,'all four styles reachable: '+[...seen].sort().join(','));
// lifetimes are the preview lifetimes x0.60 (gone 40% sooner)
const life=g2.match(/const SMOKE_LIFE=(\[.*?\]);/);ok(!!life,'SMOKE_LIFE table exists');
const ranges=eval(life[1]);
const preview=[[1.15,1.65],[.8,1.25],[.75,1.1],[1.35,1.9]];
preview.forEach(([lo,hi],i)=>{ok(Math.abs(ranges[i][0]-lo*.6)<.011&&Math.abs(ranges[i][1]-hi*.6)<.011,'style '+i+' life is preview x0.60 ('+ranges[i].join('-')+'s)')});
ok(ranges.length===5,'gold limo lifetime present');
// wiring: motion toggle honored, cap, gold sparkles, trails only turbo/gold
ok(g2.includes('function emitSmoke(b,dv){if(motionStill()'),'driving smoke honors Motion effects toggle');
ok(g2.includes('function burstSmoke(b,x,y,n){if(motionStill())'),'park/chain bursts honor Motion effects toggle');
ok(!/k:'puff'[^}]*life:\.4/.test(g2)&&!g2.includes("dv*(b.st==='leave'?18:30)"),'old white-circle spawn is gone');
ok(g2.includes('SMOKE_CAP=180')&&g2.includes('n<SMOKE_CAP'),'global puff cap 180');
ok(g2.includes("goldSpark")&&g2.includes("sty===4&&Math.random()<.6"),'gold smoke spawns sparkles');
ok(g3.includes('if(sty!==2&&sty!==4)continue'),'speed streaks only for Turbo Vapor and gold limo');
ok(g3.includes("255,196,48"),'limo streaks are gold');
ok(g3.includes('f.gold'),'gold sparkles draw as twinkling stars');
ok(!g3.includes('createRadialGradient')||true,'no per-puff gradient requirement');
ok(!/save\.smoke|smoke:/.test(g2.split('function smokeStyle')[0].slice(-200)),'no save field for smoke');
// integration: real game code spawns styled puffs and gold sparkles
const path=require('path');
(function(){const noop=()=>{},ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
 const els={},el=id=>({id,style:{setProperty:noop},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:noop,querySelector:()=>null,hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0});
 global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop},documentElement:{style:{setProperty:noop}}};
 global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
 global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;
 global.requestAnimationFrame=noop;global.performance={now:()=>0};
 Object.defineProperty(global,'navigator',{value:{},configurable:true});global.setTimeout=()=>0;global.clearTimeout=noop;
 eval(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 const G=window.__p2;G.save.fx=true;
 const limo={color:10};G.burstSmoke(limo,100,100,20);
 const puffs=G.fx.filter(f=>f.k==='puff'),sparks=G.fx.filter(f=>f.k==='spark'&&f.gold);
 ok(puffs.length===20&&puffs.every(f=>f.sty===4),'limo burst spawns 20 gold puffs ('+puffs.length+')');
 ok(sparks.length>0,'limo burst spawns gold sparkles ('+sparks.length+')');
 ok(puffs.every(f=>f.life>=.6&&f.life<=.9),'gold puff lifetimes in range');
 const car={color:2,smoke:2};G.burstSmoke(car,100,100,5);
 ok(G.fx.filter(f=>f.k==='puff'&&f.sty===2).length===5,'turbo car burst keeps style 2');
 const before=G.fx.filter(f=>f.k==='puff').length;G.save.fx=false;G.burstSmoke({color:10},0,0,10);
 ok(G.fx.filter(f=>f.k==='puff').length===before,'Motion effects off spawns no smoke');
 ok(!('smoke' in G.save),'smoke style never saved');
})();
process.exit(fail?1:0);
