// Hidden cars, whole game (Jan 1, his video on level 301: an invisible brown car blocked a car's way out,
// then a green car popped into its spot). Plays every level that has a second wave with the re-planning
// driver (tests/tools/plan-driver.js) and checks, frame by frame:
//  - no wave car holds lot cells while it is still invisible (held, or its drop-off bus has not handed it over)
//  - so no lot car is ever blocked by a car the player cannot see
//  - no wave car pops into its spot (it always drives in or backs in along its lane)
//  - no inbound car waits more than 1.2 s once its way in is clear, and none is left waiting at a win
//  - no wave car stays unseen more than HELD_MAX s after its riders arrive (Jan 1, his pick: a car whose
//    own spot is boxed in parks in the nearest open spot with a clear way in)
// The inbound rule is switched on 100 levels at a time (his pick, Jan 1). Levels inside GHOST_FROM..GHOST_TO
// must pass; levels outside it are listed as "not released yet" and do not fail the run.
// Usage: node tests/hidden-cars.js                 (levels 100-1000, default route, 412x915)
//        A=301 B=400 FORKS=all HS=760,915 node tests/hidden-cars.js
//        P=4 sets how many games run at once (default: CPU count)
const fs=require('fs'),path=require('path'),os=require('os'),{execFile}=require('child_process');
const end=fs.readFileSync(path.join(__dirname,'..','src','p_endless.js'),'utf8');
const m=end.match(/const GHOST_FROM=(\d+),GHOST_TO=(\d+);/);
if(!m){console.log('FAIL GHOST_FROM/GHOST_TO not found in src/p_endless.js');process.exit(1)}
const FROM=+m[1],TO=+m[2];
const HELD_MAX=+(process.env.HELD_MAX||10);
const A=+(process.env.A||100),B=+(process.env.B||1000);
const FORKS=process.env.FORKS==='all'?['default','market','signal','ferry','terminus']:(process.env.FORKS||'default').split(',');
const HS=(process.env.HS||'915').split(',').map(Number);
const P=+(process.env.P||Math.max(1,os.cpus().length));
const jobs=[];for(const h of HS)for(let n=A;n<=B;n++)for(const f of FORKS)jobs.push([n,f,h]);
const driver=path.join(__dirname,'tools','plan-driver.js');
const res=[];let next=0,running=0;
function run1([n,f,h]){return new Promise(done=>{
 execFile(process.execPath,[driver,String(n),f],{env:{...process.env,W:'412',H:String(h),TMAX:'600'},timeout:700000,maxBuffer:1<<24},(e,out)=>{
  const line=String(out||'').split('\n').find(l=>l.startsWith('{'));let r;
  try{r=JSON.parse(line)}catch(_){r={n,fork:f,err:String(e&&e.message||'no output').slice(0,160)}}
  r.H=h;done(r)})})}
function pump(resolve){while(running<P&&next<jobs.length){const j=jobs[next++];running++;
  run1(j).then(r=>{res.push(r);running--;if(res.length%100===0)console.log(`  ${res.length}/${jobs.length} games`);if(res.length===jobs.length)resolve();else pump(resolve)})}}
new Promise(pump).then(()=>{
 let fail=0;const bad=[],outside=new Map();
 res.sort((a,b)=>a.n-b.n||a.H-b.H||String(a.fork).localeCompare(b.fork));
 for(const r of res){const lab=`L${r.n} ${r.fork} 412x${r.H}`;
  if(r.err){if(r.n>=FROM&&r.n<=TO){fail++;console.log(`FAIL ${lab}: crashed: ${r.err}`)}continue}
  if(!r.waves)continue;
  const pops=(r.drop&&r.drop.fallback)||0;
  const probs=[];
  if(r.ghostF>0)probs.push(`a hidden car held lot cells in ${r.ghostF} frames`);
  if(r.ghostBlock>0)probs.push(`a hidden car blocked a way out in ${r.ghostBlock} frames`);
  if(pops>0)probs.push(`${pops} car(s) popped into their spot`);
  if(r.incIdle>1.2)probs.push(`an inbound car waited ${r.incIdle} s with its way in clear`);
  if(r.result==='won'&&r.incEnd>0)probs.push(`${r.incEnd} car(s) still waiting at the win`);
  if((r.heldMax||0)>HELD_MAX)probs.push(`a wave car stayed unseen ${r.heldMax} s after its riders arrived`);
  if(!probs.length)continue;
  if(r.n>=FROM&&r.n<=TO){fail++;bad.push(lab);console.log(`FAIL ${lab}: ${probs.join('; ')}`)}
  else outside.set(r.n,(outside.get(r.n)||0)+(r.ghostBlock||0)+pops)}
 const inR=res.filter(r=>r.n>=FROM&&r.n<=TO&&r.waves);
 console.log(`${inR.length} games with a second wave inside levels ${FROM}-${TO}: ${fail?fail+' failed':'all clear'}`);
 if(outside.size){const ks=[...outside.keys()];console.log(`not released yet (outside ${FROM}-${TO}): hidden-car blocks or pop-ins in ${ks.length} levels: ${ks.join(' ')}`)}
 if(process.env.OUT)fs.writeFileSync(process.env.OUT,res.map(r=>JSON.stringify(r)).join('\n')+'\n');
 process.exit(fail?1:0)});
