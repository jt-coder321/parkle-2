'use strict';
// Consistent car size (Dec 22): sampled densest levels must fit the occupied
// rectangle at pitch >= 10.5 on a 390x844 phone, with no car shrunk.
// Full 1-1000 census: A=1 B=1000 node tests/car-placement.js
const noop=()=>{};let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
const handlers={},els={};
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=390;global.innerHeight=844;global.devicePixelRatio=2;
global.addEventListener=noop;global.requestAnimationFrame=noop;
global.performance={now:()=>0};global.setTimeout=()=>0;global.clearTimeout=noop;
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));
const G=window.__p2,VW=3;
function fp(b){if(b.tilt){const ca=Math.abs(Math.cos(b.ang)),sa=Math.abs(Math.sin(b.ang)),ex=ca*b.len/2+sa*VW/2,ey=sa*b.len/2+ca*VW/2;return[b.cx-ex,b.cy-ey,b.cx+ex,b.cy+ey]}
 const w=b.h?b.len:VW,h=b.h?VW:b.len;return[b.x,b.y,b.x+w,b.y+h]}
const A=+(process.env.A||0),B=+(process.env.B||0);
const levels=A&&B?Array.from({length:B-A+1},(_,i)=>A+i):[125,258,435,445,485,501,700,1000];
for(const n of levels){
 const lv=G.genLevel(n),boxes=[];
 for(const b of lv.buses){if(b.gar!==undefined&&lv.gars[b.gar].q[0]!==b.id)continue;boxes.push(fp(b))}
 for(const g of lv.gars)boxes.push([g.x,g.y,g.x+g.w,g.y+g.h]);
 for(const br of lv.bars)for(const[x,y]of br.cells)boxes.push([x,y,x+1,y+1]);
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const b of boxes){x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);x1=Math.max(x1,b[2]);y1=Math.max(y1,b[3])}
 const w=x1-x0,h=y1-y0;
 ok(w<=33.5+1e-9&&h<=31.0+1e-9,'L'+n+' occupied '+w.toFixed(1)+'x'+h.toFixed(1)+' cells fits full-size cars');
 ok(!lv.buses.some(b=>b.belt),'L'+n+' no belt cars');
 G.startLevel(n);const pitch=G.L.u*(G.L.sp||1);
 ok(pitch>=10.49,'L'+n+' pitch '+pitch.toFixed(2)+' >= 10.5, cars full size, breathing gap kept');
 const supply={},demand={};
 for(const b of lv.buses){if(b.sc!==undefined){demand[b.color]=(demand[b.color]||0)+b.cap/2;demand[b.sc]=(demand[b.sc]||0)+b.cap/2}else demand[b.color]=(demand[b.color]||0)+b.cap}
 for(const q of lv.queue)supply[q.c]=(supply[q.c]||0)+1;
 ok(Object.keys(demand).every(c=>supply[c]===demand[c]),'L'+n+' rider supply = demand per color after pruning');
}
process.exit(fail?1:0);
