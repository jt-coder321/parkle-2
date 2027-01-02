'use strict';
// Car lights + tucked wheels (v5.47, his pick #3): brake flare from real decel,
// white reverse lamp, DRL/head pools under the crowd, slow hub dot. No turn
// signals, no arrival flash, no suspension. Draw-only: nothing saved.
const fs=require('fs');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const g2=fs.readFileSync('src/p_game2.js','utf8'),g3=fs.readFileSync('src/p_game3.js','utf8'),
 veh=fs.readFileSync('src/p_veh.js','utf8'),d3=fs.readFileSync('src/p_3d.js','utf8');
// wiring: state derived in the drive update, transient only
ok(g2.includes('const acc2=dv>0?(b.v-pv)/dv:0'),'brake state from real deceleration');
ok(g2.includes("b.rv=!b.lift&&(rev||b.st==='back')?1:0"),'reverse lamp while reversing/backing, not lifted');
ok(g2.includes('b.hub=(b.hub||0)+'),'hub dot rolls with signed distance');
ok(!/save\.(brk|rv|hub)/.test(g2),'light state never saved');
// pools painted after slots, before the crowd, gated by Motion effects
const poolAt=g3.indexOf('const pool=(lx,ly,rx,ry,rgb,a)'),crowdAt=g3.indexOf('const vis=[],rp=');
ok(poolAt>0&&crowdAt>poolAt,'light pools draw under the crowd/queue');
ok(g3.slice(g3.lastIndexOf('if(!motionStill())',poolAt),poolAt).includes('if(!motionStill())for(const b of buses)'),'pools honor Motion effects / reduced motion');
ok(!g3.slice(poolAt,crowdAt).includes('createRadialGradient'),'pools use layered ellipses, no per-frame gradients');
// lenses + hub dot in the flat renderer; rejected variants stay out
ok(veh.includes('if(moving){ctx.fillStyle=`rgba(255,246,200,')&&veh.includes("ctx.fillStyle=moving?'#fffbe0':'#fff6c2'"),'DRL strip and bright head lenses');
ok(veh.includes("brk>.15?'#ff2222'"),'brake flare lens');
ok(veh.includes("if(rv){ctx.fillStyle='#ffffff'"),'white reverse lamp');
ok(veh.includes('(b.hub||0)*.03'),'hub dot capped roll rate');
ok(!veh.includes('ffb020')&&!g3.includes('turn signal'),'no turn signals (not picked)');
ok(!veh.includes('parkK'),'no arrival flash (not picked)');
// 3D parity: tracked lens meshes, reverse lamp, hub dots, dim cars untouched
ok(d3.includes("parts={paint:[],light:[],hub:[],head:[],tail:[],dots:[],half:[],seam:[]}"),'3D tracks head/tail/dot parts');
ok(d3.includes('parts.rev=revM'),'3D reverse lamp mesh');
ok(d3.includes('if(!V.dim){const moving='),'3D light swap gated off dim alpha-cloned cars');
ok(d3.includes('matE('),'3D lenses use shared emissive materials');
// integration: drive a real car in, watch brake/hub; force it full, watch reverse
const path=require('path');
(function(){const noop=()=>{},ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
 const els={},handlers={},el=id=>({id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0});
 global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
 global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
 global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;
 let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};
 Object.defineProperty(global,'navigator',{value:{},configurable:true});global.setTimeout=()=>0;global.clearTimeout=noop;
 eval(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 const G=window.__p2;G.g3=null;G.save.fx=true;G.startLevel(56);
 const step=ms=>{for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T)}};
 step(500);
 const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x));
 ok(!!b,'found a tappable car on level 56');
 if(b){G.busTap(b.id);ok(b.st==='drive','car driving in');
  let maxBrk=0,sawRv=0,guard=0;
  while(b.st==='drive'&&guard++<2000){step(16);maxBrk=Math.max(maxBrk,b.brk||0);if(b.rv)sawRv=1}
  ok(b.st==='park','car parked ('+b.st+')');
  ok(maxBrk>.3,'brake lights flared on approach (peak '+maxBrk.toFixed(2)+')');
  ok(!sawRv,'no reverse lamp driving forward');
  ok((b.hub||0)>50,'hub rolled forward with distance ('+Math.round(b.hub||0)+')');
  step(1200);ok((b.brk||0)<.05,'brake flare faded after parking ('+(b.brk||0).toFixed(2)+')');
  // force full: backs out with white lamp, pauses with brake, then pulls away
  b.load=b.cap;b.res=b.cap;let sawRev=0,sawPauseBrake=0,hubMin=Infinity,hubAfter=0;guard=0;
  while(b.st!=='gone'&&guard++<3000){step(16);
   if(b.st==='leave'&&b.rv)sawRev=1;
   if(b.st==='leave'&&b.pz>0&&(b.brk||0)>.3)sawPauseBrake=1;
   if(b.st==='leave')hubMin=Math.min(hubMin,b.hub||0);
   hubAfter=b.hub||0}
  ok(sawRev,'white reverse lamp while backing out');
  ok(sawPauseBrake,'brake held during the stop before pulling away');
  ok(hubAfter>hubMin,'hub rolled back in reverse, then forward again');
  ok(!('brk' in G.save)&&!('hub' in G.save)&&!('rv' in G.save),'light state not in save')}
})();
process.exit(fail?1:0);
