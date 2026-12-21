// Queue order (Jonathan, Dec 21): with two roads, the LEFT road's line finishes before the right road sends anyone,
// and each road's line stands in color groups so the player can see which color is coming next. Mixed colors are
// only allowed where one rider of a color didn't fit (a short stray run).
// Checks the line-up of each level without playing it: the build's lineUp() if window.__p2 exports it, else lv.queue
// (tests/research.js solves with the same order).
// Usage: node tests/queue-groups.js                (levels 1-200, where the grouped line-up is on)
//        A=1 B=1000 MINRUN=3 STRAYMAX=1 node tests/queue-groups.js
//        VERBOSE=1 prints every level
// A stray run is a color run shorter than MINRUN riders that is not the last run in that road's line. Second-wave
// riders (they arrive later inside a car) are left out. A run made only of one tourist group is never a stray.
// Exits 1 if any level has the right road listed before the left road finishes, or more than STRAYMAX strays in a road.
const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:noop,querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const els={};global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=noop;global.requestAnimationFrame=noop;global.performance={now:()=>0};
global.navigator={};global.setTimeout=noop;global.clearTimeout=noop;global.setInterval=noop;global.clearInterval=noop;
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));
const G=window.__p2;
const A=+(process.env.A||1),B=+(process.env.B||200),MINRUN=+(process.env.MINRUN||3),STRAYMAX=+(process.env.STRAYMAX||1),V=!!process.env.VERBOSE;
let badOrder=0,badGroup=0,two=0,worst={n:0,s:0};const tot={runs:0,riders:0,strays:0};
for(let n=A;n<=B;n++){const lv=G.genLevel(n),nf=lv.nf===1?1:2;
 // the order riders really stand in: the build's lineUp (color groups, left road first) when it has one, else lv.queue
 const LU=G.lineUp?G.lineUp(lv.queue,nf,n):null; // older builds: lineUp returns {q,f,s}; newer builds line up inside genLevel
 const L=LU&&LU[0]&&LU[0].q&&LU[0].s!==undefined?LU.slice().sort((a,b)=>a.s-b.s).map(e=>({q:e.q,f:e.f})):lv.queue.map(q=>({q,f:q.f}));
 const roads=[[],[]];L.forEach(({q,f},i)=>{if(q.wv!==undefined)return;roads[nf===1?0:f].push({k:q.lug?'grey':q.c,g:q.g||0,i})});
 // 1. left road first: every left-road rider is listed before every right-road rider
 let early=0;if(nf===2){two++;const lastL=roads[0].length?roads[0][roads[0].length-1].i:-1;early=roads[1].filter(r=>r.i<lastL).length}
 // 2. color groups in each road's line
 const per=roads.slice(0,nf).map(rd=>{const runs=[];for(const r of rd){const t=runs[runs.length-1];if(t&&t.k===r.k){t.n++;t.gs.add(r.g)}else runs.push({k:r.k,n:1,gs:new Set([r.g])})}
  const strays=runs.filter((r,j)=>j<runs.length-1&&r.n<MINRUN&&!(r.gs.size===1&&!r.gs.has(0))).length;
  tot.runs+=runs.length;tot.riders+=rd.length;tot.strays+=strays;
  return{riders:rd.length,runs:runs.length,colors:new Set(rd.map(r=>r.k)).size,strays,avg:rd.length/Math.max(1,runs.length)}});
 const sMax=Math.max(...per.map(p=>p.strays)),okO=early===0,okG=sMax<=STRAYMAX;if(!okO)badOrder++;if(!okG)badGroup++;if(sMax>worst.s)worst={n,s:sMax};
 if(V||!okO||!okG)console.log((okO&&okG?'ok   ':'FAIL ')+'L'+n+(nf===2?' left road first: '+(okO?'yes':'no, '+early+' right-road riders go before the left line ends'):' (one road)')+' | '+
  per.map((p,j)=>(nf===2?(j?'right':'left')+' ':'')+p.riders+' riders, '+p.runs+' color runs for '+p.colors+' colors, strays '+p.strays+', avg run '+p.avg.toFixed(1)).join(' | '))}
console.log('levels '+A+'-'+B+': '+two+' with two roads; left road not first on '+badOrder+'; more than '+STRAYMAX+' stray run(s) in a road on '+badGroup+
 '; all roads: '+tot.riders+' riders in '+tot.runs+' color runs (avg '+(tot.riders/Math.max(1,tot.runs)).toFixed(1)+'), '+tot.strays+' strays, worst L'+worst.n+' with '+worst.s);
const bad=badOrder+badGroup;console.log(bad?'FAIL: queue not left-first and color-grouped on '+bad+' check(s)':'queue groups all passed');process.exit(bad?1:0);
