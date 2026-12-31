// Held wave arrivals (Dec 30, levels 238-300): a campaign wave car reserves its lot cells the
// moment it arrives. If it found no drive-in route it used to stay held (invisible, untappable)
// for 100+ s while its reserved cells blocked the cars around it, so riders waited with nothing
// to tap until the no-progress rescue ended the level. The hold is now capped (DROP_HOLD_MAX):
// the car pops into its reserved spot and is tappable. This suite plays the boards where the
// hold used to deadlock, at both phone viewports, and checks that no car stays held longer than
// the cap plus one beat after its drop-off bus hands it over, and that a held car never
// outlives the level. In levels 201-300 (tests/inbound-cars.js) the car no longer pops in: it
// drives in or backs in along its lane, and this suite still checks that no car is held long.
const fs=require('fs'),path=require('path');
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
const end=fs.readFileSync(path.join(__dirname,'..','src','p_endless.js'),'utf8');
ok(/const DROP_HOLD_MAX=1\.5,/.test(end),'hold cap is 1.5 s');
ok(end.includes('campaignReserved(h.b)&&time-(h.t0??time)>DROP_HOLD_MAX'),'held campaign cars pop in once the cap passes');
ok(end.includes('DROP_WAIT.push({b,st:null,t0:time})')&&end.includes('DROP_WAIT.push({b,st:null,t0:w.t0})'),'hold start time kept when a search is restarted');
if(process.argv[2]==='--case'){runCase(...process.argv.slice(3));return}
const {execFileSync}=require('child_process');
// boards that deadlocked on build db1fdd (raw census Dec 30): level, fork destination, viewport height
const CASES=[[240,'',760],[240,'harbor-market-dawn',760],[268,'harbor-market-dawn',760],[292,'',760],[297,'',915],[275,'harbor-market-dawn',760]];
for(const [n,fid,h] of CASES){let r;
 try{r=JSON.parse(execFileSync(process.execPath,[__filename,'--case',n,fid||'-',h],{timeout:240000}).toString().trim().split('\n').pop())}catch(e){r={err:String(e.message).slice(0,200)}}
 const lab=`L${n} ${fid||'default'} 412x${h}`;
 if(r.err){ok(false,lab+' crashed: '+r.err);continue}
 ok(r.maxHold<=1.5+0.5,`${lab}: longest hold ${r.maxHold.toFixed(1)} s (held arrivals ${r.held})`);
 ok(r.heldAtEnd===0,`${lab}: no car still held at the end (${r.state} at ${r.t.toFixed(0)} s)`);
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
 const heldSince={};let maxHold=0,t=0,last=-9;const held=new Set();
 while(t<240&&G.state==='play'){
  const pre=new Set(G.DROPS.filter(d=>!d.carPark).map(d=>d.b.id)); // still riding in on the drop-off bus: not a hold yet
  for(const b of G.buses){if(b.dropWait&&!pre.has(b.id)){held.add(b.id);heldSince[b.id]=heldSince[b.id]??t;maxHold=Math.max(maxHold,t-heldSince[b.id])}else delete heldSince[b.id]}
  if(t-last>=.6){const c=G.buses.filter(b=>b.st==='lot'&&!b.dropWait&&!b.drv&&G.canTap(b)&&G.bayFree(b));if(c.length){G.busTap(c[0].id);last=t}}
  step(96);t+=.096}
 console.log(JSON.stringify({maxHold,held:held.size,heldAtEnd:G.buses.filter(b=>b.dropWait).length,state:G.state,t}))}
