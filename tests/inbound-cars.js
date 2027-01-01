// Inbound wave cars, no ghost cells (Dec 30, his call: "don't let the cars teleport"; shipped 100
// levels at a time, his pick, first chunk 201-300; second chunk 301-400 on Jan 1 after his level 301
// video showed an invisible car blocking a way out and a car popping in). In levels GHOST_FROM..GHOST_TO a due wave car
// keeps only a private reservation of its spot: its cells stay out of occ, so lot cars whose way out
// crosses the empty spot can leave. It takes its cells only when it starts to drive in, along a free
// route or by backing in along its own exit lane once that lane is clear. It never pops in.
// Levels outside the chunk keep the reserve-and-pop-in rule (tests/held-arrival.js).
const fs=require('fs'),path=require('path');
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
const end=fs.readFileSync(path.join(__dirname,'..','src','p_endless.js'),'utf8');
const g2=fs.readFileSync(path.join(__dirname,'..','src','p_game2.js'),'utf8');
ok(/const GHOST_FROM=201,GHOST_TO=400;/.test(end),'released chunks are levels 201-400');
ok(g2.includes("if(inboundRule())b.inc=1;else cellsOf(b).forEach(([x,y])=>occ[y*lv.cols+x]=b.id);"),'inside the chunk a due wave car is not written into occ');
ok(g2.includes('!inboundCell(x,y,b)'),'two wave cars never claim the same spot');
ok(end.includes('function routeInCar(b,rt){claimCells(b);'),'the car takes its cells when it starts to drive in');
ok(end.includes("for(const h of DROP_WAIT.slice())if(!inboundRule()&&campaignReserved(h.b)"),'the 1.5 s pop-in applies only outside the chunk');
ok(/if\(o\.inc\)continue; \/\/ an inbound car is not on the board yet/.test(end),'an inbound car is not an obstacle for other drive-ins');
if(process.argv[2]==='--case'){runCase(...process.argv.slice(3));return}
const {execFileSync}=require('child_process');
// boards inside the chunk where a wave car used to hold cells (raw census Dec 30), plus one outside it
const CASES=[[240,'',760],[240,'harbor-market-dawn',760],[268,'harbor-market-dawn',760],[292,'',760],[297,'',915],[265,'',760],[301,'',915],[305,'',760],[320,'',915],[405,'',760]];
for(const [n,fid,h] of CASES){let r;
 try{r=JSON.parse(execFileSync(process.execPath,[__filename,'--case',n,fid||'-',h],{timeout:240000}).toString().trim().split('\n').pop())}catch(e){r={err:String(e.message).slice(0,200)}}
 const lab=`L${n} ${fid||'default'} 412x${h}`;
 if(r.err){ok(false,lab+' crashed: '+r.err);continue}
 if(n>=201&&n<=400){
  ok(r.popIns===0,`${lab}: no car popped into its spot (${r.arrivals} wave cars, ${r.drove} drove in, ${r.lane} backed in along their lane)`);
  ok(r.ghostCells===0,`${lab}: no waiting car ever had cells in occ (${r.inboundFrames} frames checked)`);
  ok(r.readyIdle<=1.2,`${lab}: a waiting car starts driving within 1.2 s once its lane is clear (worst ${r.readyIdle.toFixed(2)} s)`);
  ok(r.inboundAtEnd===0||r.state!=='won',`${lab}: no car left waiting at the end (${r.state} at ${r.t.toFixed(0)} s)`);
 }else{
  ok(r.reservedAtArrival===r.arrivals,`${lab}: outside the chunk a wave car still reserves its cells on arrival (${r.reservedAtArrival}/${r.arrivals})`);
 }
}
process.exit(fail?1:0);
function runCase(n,fid,h){n=+n;h=+h;
 const noop=()=>{};
 const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
 function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,offsetWidth:1,addEventListener:noop,set onclick(f){},querySelector:()=>({focus:noop}),querySelectorAll:()=>[],hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0,appendChild:noop,remove:noop}}
 const els={};
 global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop,style:{}},documentElement:{style:{setProperty:noop}},querySelectorAll:()=>[],querySelector:()=>null};
 global.window=global;global.matchMedia=()=>({matches:false});const LS={};global.localStorage={getItem:k=>LS[k]??null,setItem:(k,v)=>{LS[k]=v},removeItem:k=>{delete LS[k]}};
 global.innerWidth=412;global.innerHeight=h;global.devicePixelRatio=2.6;global.addEventListener=noop;
 let raf=null;global.requestAnimationFrame=f=>{raf=f};let T=0;global.performance={now:()=>T};
 global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+(ms||0),f]);return timers.length};global.clearTimeout=noop;global.setInterval=()=>0;global.clearInterval=noop;
 global.fetch=()=>Promise.reject(new Error('offline'));
 let seed=12345;Math.random=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
 (0,eval)(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 const G=window.__p2;
 const step=ms=>{for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);try{x[1]()}catch(e){}}}};
 const bs0=n<11?1:11+Math.floor((n-11)/10)*10;G.save.fork.choices=G.save.fork.choices||{};
 if(fid&&fid!=='-')G.save.fork.choices[bs0]=fid;else delete G.save.fork.choices[bs0];G.save.max=Math.max(G.save.max||1,n);
 for(const k of [1,2,3,4,5])G.genLevel(k);G.startLevel(n);
 const occOf=b=>G.cellsOf(b).some(([x,y])=>G.occ[y*G.lv.cols+x]===b.id);
 const seen=new Set();let t=0,last=-9,ghostCells=0,inboundFrames=0,reservedAtArrival=0,readyIdle=0;const readySince={};
 while(t<240&&G.state==='play'){
  for(const b of G.buses){
   if(b.st==='lot'&&b.wt&&!seen.has(b.id)){seen.add(b.id);if(occOf(b)&&!b.inc)reservedAtArrival++}
   if(b.inc){inboundFrames++;if(occOf(b))ghostCells++;
    const clear=G.canGo(b,G.occ,G.lv.cols,G.lv.rows)>=0&&!G.DROPS.some(d=>d.b===b&&!d.carPark)&&!G.buses.some(o=>o.st==='drive');
    if(clear){readySince[b.id]=readySince[b.id]??t;readyIdle=Math.max(readyIdle,t-readySince[b.id])}else delete readySince[b.id]}
   else delete readySince[b.id]}
  if(t-last>=.6){const c=G.buses.filter(b=>b.st==='lot'&&!b.dropWait&&!b.drv&&G.canTap(b)&&G.bayFree(b));if(c.length){G.busTap(c[0].id);last=t}}
  step(96);t+=.096}
 const S=G.DROP_STATS;
 console.log(JSON.stringify({arrivals:seen.size,popIns:S.fallback||0,drove:(S.routed||0),lane:S.lane||0,ghostCells,inboundFrames,readyIdle,reservedAtArrival,inboundAtEnd:G.buses.filter(b=>b.inc).length,state:G.state,t}))}
