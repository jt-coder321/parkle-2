// Wave arrivals (Dec 21, his call): cars drive in slowly one at a time, never
// more riders out than fit in the car, riders join the very back of the line
// and never step straight onto the loop while still walking there.
const fs=require('fs');
const g2=fs.readFileSync('src/p_game2.js','utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
ok(/b\.drvDur=clamp\(\(L\.ry1\+40-cy\)\/190,1\.15,2\.4\)/.test(g2),'wave drive-in duration is distance-based, 1.15-2.4s (was fixed 0.7s)');
ok(/waveNextAt=Math\.max\(time,waveNextAt\)\+\.9/.test(g2),'wave cars arrive one at a time, staggered');
ok(g2.includes('slice(0,b.cap)'),'riders out of a wave car are hard-capped at its capacity');
ok(g2.includes('q.wdel=(off+b.drvDur)*PPL_K+k*.16'),'riders step out only after their car stops, one by one');
ok(g2.includes('F.q.push(q)'),'wave riders join the very back of the line');
ok(!g2.includes('F.q.splice(i,0,q)'),'wave riders are no longer inserted mid-line by old seq');
ok(g2.includes('if(q.wk!==undefined)continue; // a wave rider still walking'),'walking wave riders cannot step straight onto the loop');
ok(g2.includes("b.st==='drive'?300:"),'tapped cars drive into their spot slower (cap 300, was 430)');
// generation: every wave car's rider count equals its capacity exactly
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:noop,set onclick(f){},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;
global.requestAnimationFrame=()=>{};global.performance={now:()=>0};global.navigator={};global.setTimeout=()=>0;global.clearTimeout=noop;
eval(fs.readFileSync('tests/game.js','utf8'));
const G=window.__p2;
for(const n of [100,150]){const lv=G.genLevel(n),cnt={};
 for(const q of lv.queue)if(q.wv!==undefined)cnt[q.wv]=(cnt[q.wv]||0)+1;
 const wave=lv.buses.filter(b=>b.wt);
 ok(wave.length>0&&wave.every(b=>(cnt[b.id]||0)===b.cap),'L'+n+': every wave car carries exactly its capacity ('+wave.map(b=>cnt[b.id]+'/'+b.cap).join(' ')+')')}
console.log(fail?fail+' failed':'all passed');process.exit(fail?1:0);
