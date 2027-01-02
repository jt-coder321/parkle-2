'use strict';
const fs=require('fs'),assert=require('node:assert/strict');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const g2=fs.readFileSync('src/p_game2.js','utf8'),g3=fs.readFileSync('src/p_game3.js','utf8'),shop=fs.readFileSync('src/p_shop.js','utf8'),sound=fs.readFileSync('src/p_sound.js','utf8');
const get=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const keys=new Function(get(sound,'const EXHAUST_STYLES','function exhaustState')+'return EXHAUST_STYLES')();
const catalog=new Function(get(shop,'const LOOKS=','const THEMES=')+'return LOOKS')();
assert.equal(catalog.exhaust.items.length,15);assert.equal(new Set(catalog.exhaust.items.map(i=>i.k)).size,15);assert.deepEqual(Object.keys(keys).sort(),catalog.exhaust.items.map(i=>i.k).sort());
assert.equal(catalog.theme.retired,true);assert.ok(catalog.theme.items.some(i=>i.k==='snow'&&i.p===140));assert.match(shop,/!LOOKS\[cat\].retired&&cat!=='exhaust'/);
const makePicker=new Function('Math','save','LIMO',get(sound,'const EXHAUST_STYLES','function exhaustState')+get(g2,'function selectedExhaust','function puffRoom')+'return smokeStyle');
const seen=new Set();
for(const r of [.125,.375,.625,.875]){const b={color:3},save={own:{exhaust:['auto']},eq:{exhaust:'auto'}},p=makePicker({random:()=>r},save,10),sty=p(b);seen.add(sty);assert.equal(p(b),sty);assert.equal(p({color:10}),4)}
assert.equal(seen.size,4,'four original random styles');
for(const [k,v] of Object.entries(keys)){if(k==='auto')continue;const save={own:{exhaust:['auto',k]},eq:{exhaust:k}},p=makePicker({random:()=>.3},save,10);assert.equal(p({color:2,smoke:3}),v,k);assert.equal(p({color:10}),4,'limo signature');save.own.exhaust=['auto'];assert.equal(p({color:2}),1,'unowned effect falls back')}
const ranges=new Function(get(g2,'const SMOKE_LIFE','const SMOKE_CAP')+'return SMOKE_LIFE')();
assert.deepEqual(ranges.slice(0,5),[[.69,.99],[.48,.75],[.45,.66],[.81,1.14],[.6,.9]]);
assert.equal(ranges.length,14);assert.ok(ranges.every(([l,h])=>l>0&&h<=1.14&&l<h));
assert.match(g2,/function emitSmoke\(b,dv\)\{if\(motionStill\(\)/);assert.match(g2,/function burstSmoke\(b,x,y,n\)\{if\(motionStill\(\)/);
assert.match(g3,/if\(sty!==2&&sty!==4\)continue/);assert.match(g3,/if\(!motionStill\(\)\)for\(const f of fx\)\{if\(f.k==='puff'\)drawExhaustPuff/);
assert.ok(g3.indexOf("drawExhaustPuff(ctx,f)")<g3.indexOf("const vis=[],rp="),'puffs behind vehicles and riders');
const draw=new Function(get(g3,'const SMOKE_COL','function drawGoldExhaustSpark')+'return drawExhaustPuff')();
for(let sty=0;sty<14;sty++)for(let t of [.15,.5,.85]){let ops=[],g=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{assert.ok(a.every(v=>typeof v!=='number'||Number.isFinite(v)));ops.push(k)},set:(o,k,v)=>(o[k]=v,true)});
 draw(g,{sty,x:12,y:15,ang:1.2,t,life:1,r:3,seed:1.3});assert.ok(ops.filter(k=>k==='fill'||k==='stroke').length>0&&ops.filter(k=>k==='fill'||k==='stroke').length<=4,'bounded painter '+sty);assert.equal(ops.filter(k=>k==='save').length,ops.filter(k=>k==='restore').length)}
console.log('PASS 15 exhausts, 14 bounded painters, legacy random/limo, ownership gate, lifetime, motion setting and layering');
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
 G.save.own.exhaust=Object.keys(keys);
 for(const [k,v] of Object.entries(keys)){if(k==='auto')continue;G.fx.splice(0);G.save.eq.exhaust=k;
  const b={color:2,sz:[50,24],v:140,px:100,py:100,hd:0};G.emitSmoke(b,.2);
  const p=G.fx.find(f=>f.k==='puff');ok(!!p&&p.sty===v&&p.x<80&&p.life>=ranges[v][0]&&p.life<=ranges[v][1],k+' actual drive emission');
  G.burstSmoke(b,100,100,3);ok(G.fx.filter(f=>f.k==='puff'&&f.sty===v).length===4,k+' park burst');
 }
 G.fx.splice(0);G.save.eq.exhaust='gold';G.burstSmoke({color:3},100,100,400);ok(G.fx.filter(f=>f.k==='puff'||f.gold).length===180,'combined gold + puff cap');
 const before=G.fx.filter(f=>f.k==='puff').length;G.save.fx=false;G.burstSmoke({color:10},0,0,10);
 ok(G.fx.filter(f=>f.k==='puff').length===before,'Motion effects off spawns no smoke');
 ok(!('smoke' in G.save),'smoke style never saved');
})();
process.exit(fail?1:0);
