// ===== the eight new ideas from the design doc =====
// tourist groups ride together, lost luggage waits for the first full vehicle, paint arches, tandem pairs,
// traffic lights, heavy buses (2 bays), the ferry bay and the second gate
let grpOwner={},fulls=0,lugShown=false,ltDone=-1,ferry=null,arcs=[],ladder=0,lastBT=-9,lastBC=-1;
function grpLeft(g){let n=0;for(const q of ring)if(q&&q.g===g)n++;for(const F of feeders)for(const q of F.q)if(q.g===g)n++;return n}
// can rider q take a seat on parked vehicle b right now?
// Split Car halves: A=color holds cap/2, B=sc holds cap/2 (res2/load2 track
// the B side; A reserved = res-res2). Per-side caps here are what make the
// load>=cap departure rule mean "both halves full".
const sideRoom=(b,c)=>b.sc===undefined?(c===b.color?b.cap-(b.res||0)-(b.hold||0):0)
 :c===b.color?b.cap/2-((b.res||0)-(b.res2||0)):c===b.sc?b.cap/2-(b.res2||0):0;
function canBoard(q,b){if(q.c!==b.color&&q.c!==b.sc)return false;if(q.lug&&fulls<1)return false;
 if(b.slot===7&&ferry&&!ferry.dock)return false;
 const hold=b.hold||0;
 if(q.g!==undefined){const o=grpOwner[q.g];if(o!==undefined){if(o===b.id)return sideRoom(b,q.c)>0;const ob=buses[o];if(ob&&ob.st==='park')return false;delete grpOwner[q.g]}
  const n=grpLeft(q.g);if(b.sc===undefined&&b.res+hold+n<=b.cap)return true;
  if(b.sc!==undefined&&sideRoom(b,q.c)>=n)return true;
  // a group too big for any vehicle still to come may split up, so the level can never get stuck
  return sideRoom(b,q.c)>0&&!grpFits(q.c,n)}
 return sideRoom(b,q.c)>0}
function wantsMore(b){return b.res+(b.hold||0)<b.cap||(b.hold||0)>0}
function grpFits(c,n){for(const v of buses)if(v.st!=='gone'&&v.st!=='leave'&&sideRoom(v,c)>=n)return true;return false}
function onBoard(q,b){if(q.g===undefined)return;if(grpOwner[q.g]===b.id){b.hold=Math.max(0,(b.hold||0)-1);return}
 const n=grpLeft(q.g);if(b.sc===undefined&&b.res+(b.hold||0)+1+n<=b.cap){grpOwner[q.g]=b.id;b.hold=(b.hold||0)+n}}  // the rider being released is already off the ring
function anyBoardable(){for(const sl of slots){if(sl.bus<0)continue;const b=buses[sl.bus];if(b.st!=='park'||!wantsMore(b))continue;for(const q of ring)if(q&&canBoard(q,b))return true}return false}
// heavy buses need two bays side by side
const grey=i=>slots[i]&&slots[i].open&&slots[i].k==='open';
function freePair(){for(let i=1;i<slots.length-1;i++)if(grey(i)&&grey(i+1)&&slots[i].bus<0&&slots[i+1].bus<0)return i;return-1}
function freeGrey(){let n=0;for(let i=1;i<slots.length;i++)if(grey(i)&&slots[i].bus<0)n++;return n}
function parkCenter(b){if(b.slot2!==undefined)return[(SLOT_X(b.slot)+SLOT_X(b.slot2))/2,L.slotY];return slotCenter(b.slot)}
// Reserve-first bay planning (audit fix): planBay is pure - it simulates
// slot occupancy (plus any slots already reserved by a tandem partner) and
// returns a reservation or null, mutating nothing. bayFree and claim share
// this one predicate, so a tap can never pass the check, clear the vehicle
// out of the lot, and then fail to find a bay. commitBay applies the plan
// (including sliding one parked vehicle so two grey bays touch).
function planBay(b,taken){
 const occS=slots.map(sl=>sl.bus);
 if(taken)for(const i of taken)occS[i]=-2;
 const freeGreyAt=i=>grey(i)&&occS[i]<0&&occS[i]!==-2;
 if(b.heavy){
  for(let i=1;i<slots.length-1;i++)if(freeGreyAt(i)&&freeGreyAt(i+1))return{slot:i,slot2:i+1};
  let fg=0;for(let i=1;i<slots.length;i++)if(freeGreyAt(i))fg++;
  if(fg<2)return null;
  for(let f=1;f<slots.length;f++){if(!freeGreyAt(f))continue;
   for(const n of[f+1,f-1]){if(!grey(n)||occS[n]<0)continue;
    const v=buses[occS[n]];if(!v||v.st!=='park'||v.slot2!==undefined||v.slot!==n)continue;
    if(jumpers.some(j=>j.b===v))continue;
    for(let g=1;g<slots.length;g++){if(g===f||g===n||!freeGreyAt(g))continue;
     const sim=occS.slice();sim[n]=-1;sim[g]=v.id;
     for(let i=1;i<slots.length-1;i++)
      if(grey(i)&&grey(i+1)&&sim[i]<0&&sim[i]!==-2&&sim[i+1]<0&&sim[i+1]!==-2)
       return{slot:i,slot2:i+1,slide:{v,from:n,to:g}}}}}
  return null}
 for(let i=1;i<slots.length;i++)if(slotOk(i)&&!(taken&&taken.has(i)))return{slot:i};
 return null}
function commitBay(b,plan){
 if(plan.slide){const{v,from,to}=plan.slide,ox_=parkCenter(v)[0];
  slots[from].bus=-1;slots[to].bus=v.id;v.slot=to;v.slide=ox_-parkCenter(v)[0];sfx('tap')}
 b.slot=plan.slot;
 if(plan.slot2!==undefined)b.slot2=plan.slot2;else delete b.slot2;
 slots[plan.slot].bus=b.id;
 if(plan.slot2!==undefined)slots[plan.slot2].bus=b.id;
 return true}
function claim(b,plan){plan=plan||planBay(b);return plan?commitBay(b,plan):false}
function bayFree(b){return !!planBay(b)}
// tandem: tapping either one sends the front one, then the back one right behind it
function tandemGo(b){const p=buses[b.tan];if(!p||p.st!=='lot')return null;
 // plan BOTH bay reservations (against simulated occupancy) and both roads
 // before either vehicle leaves: a tandem tap is all-or-nothing
 let pathOk=false;
 for(const[a,c]of[[b,p],[p,b]]){if(!pathCheck(a,occ,lv.cols,lv.rows).ok)continue;
  const cs=cellsOf(a);cs.forEach(([x,y])=>occ[y*lv.cols+x]=-1);const ok=pathCheck(c,occ,lv.cols,lv.rows).ok;cs.forEach(([x,y])=>occ[y*lv.cols+x]=a.id);
  if(!ok)continue;pathOk=true;
  const pa=planBay(a);if(!pa)continue;
  const taken=new Set([pa.slot]);if(pa.slot2!==undefined)taken.add(pa.slot2);
  if(pa.slide)taken.add(pa.slide.to);
  const pc=planBay(c,taken);if(pc)return{a,c,plans:[pa,pc]}}
 return{why:pathOk?'spots':'path'}}
function sendOff(b,dly,plan){plan=plan||planBay(b);if(!plan)return false;
 commitBay(b,plan);leaveLot(b);b.st='drive';b.brk=0;b.rv=0;b.rt=(END.on?endDispatchRoute(b,b.slot):null)||ringRoute(b,b.slot);b.d=0;b.v=0;b.hd=hAng(b)+(b.jit||0);b.dly=dly||0;return true}
// traffic lights: every 3 departures their vehicles turn round; if nothing else can move they turn at once
function lightsSettle(){if(ltDone===dep||gars.some(g=>g.cool>=0))return;ltDone=dep;
 const lts=buses.filter(o=>o.lt&&o.st==='lot');if(!lts.length)return;
 for(const o of buses){if(o.st!=='lot'&&o.st!=='belt')continue;if(o.lock>dep||(lv.split&&!partOpen&&o.part===2))continue;if(canGo(o,occ,lv.cols,lv.rows)>=0)return}
 lts.forEach(flip);sfx('ui');moodTmp='😮';moodUntil=time+1}
function lightsOnLeave(){if(dep%3===0){const lts=buses.filter(o=>o.lt&&o.st==='lot');if(lts.length){lts.forEach(flip);sfx('ui')}}}
// the ferry: docked for a while, then it sails off with whatever is parked on it and comes back
function ferryTick(dt){if(!ferry)return;const sl=slots[7];ferry.t+=dt;
 const v=sl.bus>=0?buses[sl.bus]:null,busy=v&&(v.st==='drive'||v.st==='leave'||jumpers.some(j=>j.b===v));
 if(ferry.dock){if(ferry.t>9.5&&!busy){ferry.dock=false;ferry.t=0;sfx('lift')}}
 else if(ferry.t>4.5){ferry.dock=true;ferry.t=0;sfx('park')}
 const goal=ferry.dock?0:46;sl.dx+=(goal-sl.dx)*Math.min(1,dt*3)}
// the doc's boarding sound: one step up the scale for each rider in a row, back to the start on a new color or a pause
function boardNote(c){if(time-lastBT>1.5||c!==lastBC)ladder=0;else ladder=Math.min(ladder+1,9);lastBT=time;lastBC=c;return ladder}
function lugReveal(){if(lugShown||fulls<1)return;const any=ring.some(q=>q&&q.lug)||feeders.some(F=>F.q.some(q=>q.lug));lugShown=true;if(!any)return;
 for(let i=0;i<ring.length;i++){const q=ring[i];if(!q||!q.lug)continue;const[x,y]=cellXY(RP,Math.floor(i/NLR),i%NLR);for(let k=0;k<3;k++)fx.push({k:'spark',x,y,vx:(Math.random()-.5)*90,vy:-30-Math.random()*60,t:0,life:.5,c:COL[q.c].c})}
 sfx('lift');toast('🧳 Tickets found!',1400)}
// ===== claude.ai save and name leaderboard (built the same way as Parkle 1) =====
// progress is kept on this phone and, when opened from its claude.ai link while signed in, in a private cloud save
var DB=null,USR=null,cloudT=0,cloudReady=false,nameChecked=false,namePrompted=false,ldT=0,ldRetry=0,ldRefresh=0,ldBusy=false;
const BOOT_AT=Date.now();
const cleanName=v=>String(v||'').replace(/[\u0000-\u001f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,16);
const myLevel=()=>Math.max(0,(save.max||1)-1);
async function cloudWrite(){try{const id=await USR.id();if(!id)return;await DB.collection('data/users/'+id).doc('save').set({json:JSON.stringify(save),updatedAt:save.updatedAt||Date.now()})}catch(e){}}
// every persist (including every win) schedules a leaderboard submit, whichever backend this copy uses;
// the cloud save below is claude.ai-only and must never gate the shared board
function cloudPush(){leaderSoon();try{playerCloudSoon()}catch(e){}if(!cloudReady||!DB||!USR)return;clearTimeout(cloudT);cloudT=setTimeout(()=>{cloudT=0;cloudWrite()},2500)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(cloudT&&cloudReady&&DB&&USR){clearTimeout(cloudT);cloudT=0;cloudWrite()}if(ldT){clearTimeout(ldT);ldT=0;submitLeader()}}else if(save.lbName)submitLeader(true)});
async function cloudPull(){try{const id=await USR.id();if(!id){cloudReady=true;return}const snap=await DB.collection('data/users/'+id).doc('save').get();
  if(snap.exists){const d=snap.data()||{};if((d.updatedAt||0)>(save.updatedAt||0)&&(d.updatedAt||0)>BOOT_AT-864e5*3650&&d.json){const cs=JSON.parse(d.json),keepName=save.lbName;
   if((cs.max||1)>=(save.max||1)||(d.updatedAt||0)>(save.updatedAt||0)){save=mergeSave(save,cs);if(!save.lbName&&keepName)save.lbName=keepName;writeSave();updateBar();if(typeof updateNewsBadge==='function')updateNewsBadge();toast('Save loaded',1800);if(!started)refreshPlayLabel()}}}
  cloudReady=true;if(!snap.exists||(save.updatedAt||0)>((snap.data()||{}).updatedAt||0))cloudPush()}catch(e){cloudReady=true}
 // the board keeps the name too, so a cleared phone gets it back
 try{if(!save.lbName){const id=await USR.id();const ls=id&&await DB.doc('leaders/'+id).get();const v=ls&&ls.exists&&ls.data();if(v&&v.name){save.lbName=cleanName(v.name);persistLocal()}}}catch(e){}
 nameChecked=true;if(save.lbName)submitLeader()}
function persistLocal(){writeSave()}
(async()=>{try{if(window.claude&&window.claude.use){DB=await window.claude.use('db');USR=await window.claude.use('user');if(DB&&USR)cloudPull();else{DB=null;USR=null}}}catch(e){DB=null;USR=null}})();
// the shared board on the GitHub version: Supabase, anonymous sign-in, no account needed (the same project Parkle 1 uses)
const SB=(!window.claude&&window.PARKLE2_SB&&window.PARKLE2_SB.url&&window.PARKLE2_SB.key)?{url:String(window.PARKLE2_SB.url).replace(/\/+$/,''),key:window.PARKLE2_SB.key}:null;
let sbSess=null;
async function sbAuth(){const now_=Date.now()/1000;if(sbSess&&sbSess.exp>now_+60)return sbSess;let st=sbSess;if(!st){try{st=JSON.parse(localStorage.getItem('parkle2.sb')||'null')}catch(e){}}
 if(st&&st.exp>now_+60){sbSess=st;return st}
 const H={apikey:SB.key,'Content-Type':'application/json'};let r=null;
 if(st&&st.refresh){try{r=await fetch(SB.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H,body:JSON.stringify({refresh_token:st.refresh})})}catch(e){r=null}}
 if(!r||!r.ok)r=await fetch(SB.url+'/auth/v1/signup',{method:'POST',headers:H,body:'{}'});
 if(!r.ok)throw new Error('sign-in '+r.status);const j=await r.json();
 sbSess={token:j.access_token,refresh:j.refresh_token,exp:Math.floor(Date.now()/1000)+(j.expires_in||3600),uid:(j.user&&j.user.id)||(st&&st.uid)||null};try{(()=>{try{if(NATIVE&&NATIVE.putSb)NATIVE.putSb(JSON.stringify(sbSess))}catch(e){}})(),localStorage.setItem('parkle2.sb',JSON.stringify(sbSess))}catch(e){}return sbSess}
// Dec 20: one board row per player. Each save gets a permanent random player key the first time it runs; it travels
// with the save, backup codes and app updates. The board function keeps one row per key at its highest level, so a new
// sign-in or a second copy never adds a row. Falls back to the old per-sign-in row if the board function is missing.
function playerKey(){if(typeof save.pid==='string'&&/^[0-9a-f]{32}$/.test(save.pid))return save.pid;let h='';try{const u=new Uint8Array(16);crypto.getRandomValues(u);for(const x of u)h+=x.toString(16).padStart(2,'0')}catch(e){for(let i=0;i<32;i++)h+=Math.floor(Math.random()*16).toString(16)}save.pid=h;try{persistLocal()}catch(e){}return h}
async function sbUpsert(name,level){const a=await sbAuth();if(!a.uid)throw new Error('no id');
 try{const pid=playerKey();const rr=await fetch(SB.url+'/rest/v1/rpc/parkle2_submit',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+a.token,'Content-Type':'application/json'},body:JSON.stringify({p_pid:pid,p_name:name,p_level:level})});
  if(rr.ok){const v=await rr.json();return Math.max(level,Math.floor(+v||0))}if(rr.status!==404)throw new Error('submit '+rr.status)}catch(e){if(!/404/.test(String(e&&e.message))&&!(e instanceof TypeError))throw e}
 // never lower a player's board level: a copy with less progress must not overwrite a higher row
 const cur=await fetch(SB.url+'/rest/v1/parkle2_leaders?select=level&id=eq.'+encodeURIComponent(a.uid),{headers:{apikey:SB.key,Authorization:'Bearer '+a.token}});
 if(!cur.ok)throw new Error('read '+cur.status);const rows=await cur.json();const lvl=Math.max(level,rows&&rows[0]?Math.floor(+rows[0].level||0):0);
 const r=await fetch(SB.url+'/rest/v1/parkle2_leaders?on_conflict=id',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+a.token,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({id:a.uid,name,level:lvl,updated_at:new Date().toISOString()})});
 if(!r.ok)throw new Error('save '+r.status);return lvl}
// Dec 20 release 2: get your game back on another copy. Progress is kept online under the save's player key; the
// online copy is only ever replaced by one at least as far along. A short player code (Settings) finds it on any copy,
// and the Android app can find it by this phone's device id. Nothing is merged by name, and merging keeps the furthest.
let pcT=0,pcBusy=false;
async function devHash(){try{const id=NATIVE&&NATIVE.getDeviceId&&NATIVE.getDeviceId();if(!id||typeof id!=='string'||id.length<4||!crypto.subtle)return null;
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('parkle2-device:'+id));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return null}}
async function sbRpc(fn,body){const a=await sbAuth();const r=await fetch(SB.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+a.token,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error(fn+' '+r.status);return r.json()}
function playerCloudSoon(){if(!SB||(save.max||1)<2)return;clearTimeout(pcT);pcT=setTimeout(()=>{pcT=0;playerCloudPut()},4000)}
async function playerCloudPut(){if(!SB||pcBusy||(save.max||1)<2)return;pcBusy=true;
 try{const pid=playerKey(),code=await sbRpc('parkle2_cloud_put',{p_pid:pid,p_device:await devHash(),p_save:JSON.stringify(save),p_max:save.max||1});
  if(typeof code==='string'&&/^[A-Z2-9]{8}$/.test(code)&&save.pcode!==code){save.pcode=code;persistLocal()}}catch(e){}finally{pcBusy=false}}
function fmtCode(c){return c?c.slice(0,4)+'-'+c.slice(4):''}
async function playerCloudFind(code){const c=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!/^[A-HJ-NP-Z2-9]{8}$/.test(c))return{bad:1};
 const rows=await sbRpc('parkle2_cloud_get',{p_code:c});const r=rows&&rows[0];if(!r)return{none:1};let o=null;try{o=JSON.parse(r.save)}catch(e){}return o?{pid:r.pid,max:r.max_level,save:o}:{none:1}}
async function playerCloudByDevice(){const d=await devHash();if(!d)return null;const rows=await sbRpc('parkle2_cloud_device',{p_device:d});const r=rows&&rows[0];if(!r)return null;let o=null;try{o=JSON.parse(r.save)}catch(e){}return o?{pid:r.pid,max:r.max_level,save:o}:null}
// combine found progress with this copy: keeps the furthest level, most coins and everything owned in either, and this
// copy takes the found player's key so both copies share one board row from now on
function adoptFound(f){const keepName=save.lbName;save=mergeSave(save,f.save);if(/^[0-9a-f]{32}$/.test(f.pid))save.pid=f.pid;if(!save.lbName&&keepName)save.lbName=keepName;save.fsAsked=1;save.lbSent=null;persist();try{submitLeader(true)}catch(e){}}
async function sbList(){const r=await fetch(SB.url+'/rest/v1/parkle2_leaders?select=id,name,level,updated_at&order=level.desc,updated_at.asc&limit=200',{headers:{apikey:SB.key}});if(!r.ok)throw new Error('list '+r.status);
 // safety net: each name shows once, at its highest level (rows come sorted, so the first of a name is its best)
 const rows=await r.json(),seen=new Set(),out=[];for(const x of rows){const k=String(x.name||'').trim().toLowerCase();if(seen.has(k))continue;seen.add(k);out.push(x);if(out.length>=100)break}return out}
// anonymous difficulty analytics: level/event/booster/version only, no name, no device id, no account id.
// Events queue in the save and flush when public.parkle2_analytics exists (see README for the one-time table + policies).
let anaBusy=false,anaNextTry=0,anaBackoff=0;
// Batched, aggregate-only flushing: raw events coalesce into one row per level/event/booster/version.
// Flush triggers: level end (win/dead end) and once per session start. Minimum 5 minutes between
// attempts, exponential backoff on failure (5m, 10m, 20m, ... capped 6h), max 50 rows per request,
// queue capped at 500 raw events. No per-tap or per-booster network calls.
function anaAggregateQueue(q){const m={};for(const e of q){const k=[e.level,e.event,e.booster||'',e.version].join('|');
 const r=m[k]=m[k]||{level:e.level,event:e.event,booster:e.booster||null,version:e.version,moves:0,sec:0,count:0};
 r.moves+=e.moves||0;r.sec+=e.sec||0;r.count++}return Object.values(m)}
async function anaFlush(){if(!SB||anaBusy||!save.anaQ||!save.anaQ.length||Date.now()<anaNextTry)return;anaBusy=true;
 try{const rows=anaAggregateQueue(save.anaQ).slice(0,50);
  const sentKeys=new Set(rows.map(r=>[r.level,r.event,r.booster||'',r.version].join('|')));
  const r=await fetch(SB.url+'/rest/v1/parkle2_analytics',{method:'POST',headers:{apikey:SB.key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(rows)});
  if(r.ok){save.anaQ=save.anaQ.filter(e=>!sentKeys.has([e.level,e.event,e.booster||'',e.version].join('|')));persistLocal();
   anaBackoff=0;anaNextTry=Date.now()+5*60*1000}
  else{anaBackoff=anaBackoff?Math.min(anaBackoff*2,6*60*60*1000):5*60*1000;anaNextTry=Date.now()+anaBackoff}}
 catch(e){anaBackoff=anaBackoff?Math.min(anaBackoff*2,6*60*60*1000):5*60*1000;anaNextTry=Date.now()+anaBackoff}
 finally{anaBusy=false}}
async function anaAggregate(){if(!SB)return null;try{const r=await fetch(SB.url+'/rest/v1/parkle2_analytics?select=level,event,booster,moves,sec,count&limit=10000',{headers:{apikey:SB.key}});
 if(!r.ok)return null;const rows=await r.json(),lv={};let total=0;for(const x of rows){const c=x.count||1;total+=c;const L=lv[x.level]=lv[x.level]||{starts:0,wins:0,dead:0,restarts:0,boosters:0};
  if(x.event==='start')L.starts+=c;else if(x.event==='win')L.wins+=c;else if(x.event==='dead_end')L.dead+=c;else if(x.event==='restart')L.restarts+=c;else if(x.event==='booster')L.boosters+=c}
 return{rows:total,lv}}catch(e){return null}}
if(SB)setTimeout(()=>{nameChecked=true;if(save.lbName)submitLeader();anaFlush()},1500);
function leaderSoon(){if(!save.lbName)return;clearTimeout(ldT);ldT=setTimeout(()=>{ldT=0;submitLeader()},2000)}
function leaderRetry(){clearTimeout(ldRetry);ldRetry=setTimeout(()=>{ldRetry=0;submitLeader(true)},30000)}
async function submitLeader(force){if(!save.lbName||ldBusy){if(save.lbName&&ldBusy)leaderSoon();return}
 if((!DB||!USR)&&!SB)return;ldBusy=true;
 try{const lvl=myLevel();
  if((!DB||!USR)&&SB){if(!force&&save.lbSent&&save.lbSent.sb&&save.lbSent.l>=lvl&&save.lbSent.n===save.lbName)return;
   const sent=await sbUpsert(save.lbName,lvl);save.lbSent={l:sent,n:save.lbName,sb:1};persistLocal()}
  else{const id=await USR.id();if(!id)return;
   if(!force&&save.lbSent&&!save.lbSent.sb&&save.lbSent.l>=lvl&&save.lbSent.n===save.lbName)return;
   const cur=await DB.doc('leaders/'+id).get();const old=cur&&cur.exists&&cur.data()?Math.floor(+cur.data().level||0):0;const sent=Math.max(lvl,old);
   await DB.doc('leaders/'+id).set({name:save.lbName,level:sent,at:Date.now()});save.lbSent={l:sent,n:save.lbName};persistLocal()}
  clearTimeout(ldRetry);ldRetry=0;
 }catch(e){leaderRetry()}finally{ldBusy=false}}
// self-heal: re-check the board row every minute while the game is open and visible
const ldHeal=setInterval(()=>{if(save.lbName&&boardOn()&&!document.hidden)submitLeader(true)},60000);if(ldHeal&&ldHeal.unref)ldHeal.unref();
const boardOn=()=>!!(DB&&USR)||!!SB;
let ldMode='levels';function leaderMenu(back){ldMode='levels';clearInterval(ldRefresh);ldRefresh=0;const wasPlay=state==='play';if(wasPlay)state='paused';
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">\u{1F3C6}</span>Ranks</h2></div><p class="pmsub ldme"></p><div class="pmbody"><p class="pmnote">Highest level reached \u00b7 never resets</p>${save.lbName?'':'<div class="ldform"><input id="ldName" maxlength="16" placeholder="Your name" autocomplete="nickname"><button class="pmbtn green" data-a="ldsave">Save name</button></div>'}<div class="pmrows" id="ldList"><div class="pmrow muted">Loading players\u2026</div></div></div><div class="pmsecond"><div class="pmtabs"><button class="pmtab on" data-a="ldlevels" aria-current="true">\u2605 Levels</button><button class="pmtab" data-a="ldendless" aria-label="Endless best">\u221E Endless</button></div></div>${bbFoot('ldback','\u2039 Back','ldplay',back==='title'?'\u25B6 Play level '+frontierLevel():'\u25B6 Resume')}`,
  a=>{if(a==='ldendless'){ldMode='endless';const E=endInit(),best=E.best;const prevB=[best,typeof endPrevBest==='function'?endPrevBest():null].filter(Boolean).reduce((a,b)=>b.score>a.score||(b.score===a.score&&(b.cars>a.cars||(b.cars===a.cars&&b.lv>a.lv)))?b:a,{score:0,cars:0,lv:0});
    document.querySelectorAll('.pmtab').forEach(t=>{const on=t.dataset.a==='ldendless';t.classList.toggle('on',on);if(on)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current')});
    const note=document.querySelector('.pmnote');if(note)note.textContent='Your best on this device \u00b7 shared Endless ranks coming soon';
    const me=document.querySelector('.ldme');if(me)me.textContent='\u221E Endless \u00b7 1 point per rider';
    const form=document.querySelector('.ldform');if(form)form.hidden=true;
    const nb=typeof endNewBest==='function'?endNewBest():null,tup=t=>t.score?'\u2B50 '+t.score.toLocaleString()+' \u00b7 \u{1F697} '+t.cars+' \u00b7 Lv '+t.lv:'No run yet';
    const nbHas=!!(nb&&(nb.score||nb.cars)),oldAhead=prevB.score>0&&(!nbHas||prevB.score>nb.score||(prevB.score===nb.score&&(prevB.cars>nb.cars||(prevB.cars===nb.cars&&prevB.lv>nb.lv))));
    let rows='';
    if(nbHas)rows+='<div class="pmrow you"><span class="pmrank">\u221E</span><span class="pmname">Your best</span><span class="pmlv">'+tup(nb)+'</span></div>';
    if(oldAhead)rows+='<div class="pmrow '+(nbHas?'muted':'you')+'"><span class="pmrank">\u221E</span><span class="pmname">Your best</span><span class="pmlv">'+tup(prevB)+' \u00b7 Old rules</span></div>';
    if(!rows)rows+='<div class="pmrow you"><span class="pmrank">\u221E</span><span class="pmname">Your best</span><span class="pmlv">No run yet</span></div>';
    rows+='<div class="pmrow muted"><span class="pmname">Runs</span><span class="pmlv">'+E.runs+'</span></div>'
     +'<div class="pmrow muted">Shared Endless ranks coming soon</div>';
    const list=$('ldList');if(list)list.innerHTML=rows;return}
   if(a==='ldlevels'){if(ldMode==='levels')return;ldMode='levels';
    document.querySelectorAll('.pmtab').forEach(t=>{const on=t.dataset.a==='ldlevels';t.classList.toggle('on',on);if(on)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current')});
    const note=document.querySelector('.pmnote');if(note)note.textContent='Highest level reached \u00b7 never resets';
    const me=document.querySelector('.ldme');if(me)me.textContent='You have beaten '+myLevel()+' level'+(myLevel()===1?'':'s')+'.'+(save.lbName?'':' Pick a name to join the board.');
    const form=document.querySelector('.ldform');if(form)form.hidden=false;
    const list=$('ldList');if(list)list.innerHTML='<div class="pmrow muted">Loading players\u2026</div>';loadLeaders();return}
   if(a==='ldsave'){const v=cleanName($('ldName').value);if(!v){toast('Type a name first');return}save.lbName=v;save.lbSent=null;persist();submitLeader(true).then(()=>leaderMenu(back));toast('You are on the board as '+v,2000);return}
   clearInterval(ldRefresh);ldRefresh=0;closeModal();
   if(a==='ldplay'){if(back==='title'||state==='title'){$('title').hidden=true;begin()}else state='play';return}
   if(back==='settings')settingsMenu();else if(back==='pause')pauseMenu();else if(back==='title'){$('title').hidden=false}else if(wasPlay)state='play'},'pmc');
 const nm=$('ldName');if(nm)nm.value=save.lbName||'';
 $('mcard').querySelector('.ldme').textContent='You have beaten '+myLevel()+' level'+(myLevel()===1?'':'s')+'.'+(save.lbName?'':' Pick a name to join the board.');
 loadLeaders();ldRefresh=setInterval(()=>{if(!$('ldList')){clearInterval(ldRefresh);ldRefresh=0;return}if(!document.hidden)loadLeaders()},15000)}
async function loadLeaders(){if(ldMode==='endless')return;const list=$('ldList');if(!list)return;
 const ownRow=save.lbName?'<div class="pmrow you"><span class="pmrank r3">\u2605</span><span class="pmname">You \u00b7 '+save.lbName.replace(/</g,'&lt;')+'</span><span class="pmlv">Lv '+myLevel()+'</span></div>':'';
 if(!boardOn()){list.innerHTML=ownRow+'<div class="pmrow muted">The shared board works when you open Parkle 2 from its claude.ai link while signed in. Your progress still saves on this phone.</div>';return}
 const timer=setTimeout(()=>{const el=$('ldList');if(el&&el.querySelector('.muted'))el.innerHTML=ownRow+'<div class="pmrow muted">The board is taking too long to load. Try again in a moment.</div>'},10000);
 try{let raw,me=null;if(DB&&USR){const snap=await DB.collection('leaders').orderBy('level','desc').limit(200).get();me=await USR.id();raw=snap.docs.map(d=>({id:d.id,v:d.data()||{}}))}else{await submitLeader(true);raw=(await sbList()).map(x=>({id:x.id,v:{name:x.name,level:x.level,at:Date.parse(x.updated_at)||0}}));me=sbSess&&sbSess.uid}clearTimeout(timer);
  const rows=raw.map(({id,v})=>{return{id,name:cleanName(v.name)||'Player',level:Math.max(0,Math.floor(+v.level||0)),at:+v.at||0}}).sort((a,b)=>b.level-a.level||a.at-b.at).slice(0,50);
  const L_=$('ldList');if(!L_)return;
  if(!rows.length){L_.innerHTML=ownRow+'<div class="pmrow muted">Nobody is on the board yet. Save your name to be first!</div>';return}
  L_.innerHTML='';rows.forEach((r,i)=>{const row=document.createElement('div');row.className='pmrow'+(r.id===me?' you':'');const a=document.createElement('span');a.className='pmrank'+(i<3?' r'+(i+1):'');a.textContent=i+1;const n=document.createElement('span');n.className='pmname';n.textContent=r.id===me?'You \u00b7 '+r.name:r.name;const l=document.createElement('span');l.className='pmlv';l.textContent='Lv '+r.level;row.append(a,n,l);L_.appendChild(row)})}
 catch(e){clearTimeout(timer);const el=$('ldList');if(el&&el.querySelector('.muted'))el.innerHTML=ownRow+'<div class="pmrow muted">Couldn\u2019t load the board right now.</div>'}}
// players with no name get asked once a session, after their second win, only where the board works
// ===== recovery first: stale version, crash, stuck =====
// Players on an older build, or whose game crashed or wedged, get restarted
// into the newest build with progress intact. Progress is persisted before
// every restart, restarts are loop-guarded, and offline play is never
// interrupted: a restart only happens when a newer build is proven to exist
// or the game itself is broken.
const BUILD='@BUILDCODE@';let newBuild=null,updForcedFor=null,recoverShown=false,blockedShownFor=null;
const P2_HOME='https://jt-coder321.github.io/parkle-2/';
function recBump(k){try{recInit();save.rec[k]++;persist()}catch(e){}}
function restartGuard(){try{return JSON.parse(sessionStorage.getItem('parkle2.restartTry')||'null')}catch(e){return null}}
function setRestartGuard(g){try{sessionStorage.setItem('parkle2.restartTry',JSON.stringify(g))}catch(e){}}
// pure decision, unit-tested: reload only when a different build is proven
// online and this session has not already tried that exact build recently
function staleDecision(build,latest,guard,now,online){
 if(!online||!latest||latest===build)return'none';
 if(guard&&guard.build===latest&&now-guard.at<10*60*1000)return'blocked';
 return'reload'}
function clearStaleCache(){const jobs=[];
 try{if(window.caches&&caches.keys)jobs.push(caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))))}catch(e){}
 try{if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)jobs.push(navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))))}catch(e){}
 return Promise.all(jobs).catch(()=>{})}
function hardRestart(reason,target){
 try{persist()}catch(e){}
 const g=restartGuard(),now=Date.now();
 const n=g&&now-g.at<10*60*1000?(g.n||0)+1:1;
 setRestartGuard({build:target||BUILD,at:now,n});
 recBump(reason==='stale'?'staleReloads':'recoveries');
 const go=()=>{try{
   if(location.protocol==='https:')location.replace(location.pathname+'?v='+(target||BUILD)+'-'+now);
   else location.replace(P2_HOME+'?v='+(target||BUILD)+'-'+now);
  }catch(e){try{location.reload()}catch(e2){}}};
 // a wedged cache/service worker is the usual reason an old build sticks
 clearStaleCache().then(go);setTimeout(go,1200)}
function recoverOverlay(title,body,actions){
 try{if(window.__p2bootDone)window.__p2bootDone()}catch(e){} // recovery always wins over loading
 if(recoverShown)return;recoverShown=true;
 const wasPlay=state==='play';if(wasPlay)state='paused';
 try{persist()}catch(e){}
 const btns=actions.map((a,i)=>`<button class="big${i?' plain':''}" data-a="rc${i}">${a[0]}</button>`).join('');
 modal(`<h2>${title}</h2><p>${body}</p><div class="btns">${btns}</div>`,
  a=>{recoverShown=false;const i=+String(a).slice(2);closeModal();
   if(actions[i]&&actions[i][1])actions[i][1]();
   else if(wasPlay&&state==='paused')state='play'})}
// Safe points only: open/home/win. A stale build found mid-level is queued
// (newBuild) and forced at the next win/home, never by interrupting play.
function updateSafePoint(){return state==='title'||state==='won'}
function forceUpdate(latest,blocked){
 newBuild=latest;
 if(blocked){
  if(blockedShownFor===latest)return;blockedShownFor=latest;
  // already restarted once and still on the old build: do not loop.
  // Offer a manual cache-clearing restart, or keep playing this build.
  recoverOverlay('Update is stuck','A newer Parkle 2 is out, but this copy is still loading the old one. Your progress is saved either way.',
   [['Clear cache and restart',()=>hardRestart('stale',newBuild)],['Keep playing',null]]);
  return}
 if(updForcedFor===latest)return;updForcedFor=latest;
 try{persist()}catch(e){} // progress/rewards saved before any restart
 recoverOverlay('Updating Parkle 2','Newest version found. Restarting now — progress saved.',
  [['Restart now',()=>hardRestart('stale',newBuild)]]);
 setTimeout(()=>{if(updForcedFor===newBuild)hardRestart('stale',newBuild)},3000)}
function checkUpdate(reason){
 if(window.claude||typeof location==='undefined'||typeof fetch!=='function')return;
 if(!['https:','http:','file:'].includes(location.protocol))return;
 if(typeof navigator!=='undefined'&&navigator.onLine===false)return; // offline: never force anything
 // already proven stale and at a safe point: force without another fetch
 if(newBuild&&newBuild!==BUILD&&updateSafePoint()){
  const d0=staleDecision(BUILD,newBuild,restartGuard(),Date.now(),true);
  if(d0!=='none'){if(reason==='open'||reason==='win')blockedShownFor=null;forceUpdate(newBuild,d0==='blocked');return}}
 const url=(location.protocol==='file:'?P2_HOME:'')+'version.json?t='+Date.now();
 fetch(url,{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(j=>{
  if(!j||!j.build)return;
  // Built-in app copy (file:): a successful version fetch proves the web copy is reachable, so
  // escape to it at a safe point even when builds match. Staying on file: is how an old home
  // screen (instructions card, stale Play label) used to stick forever. Progress is persisted
  // first and merged on the web side via the native mirror/import, never replaced.
  if(location.protocol==='file:'){if(!updateSafePoint())return;
   try{const g=+sessionStorage.getItem('parkle2.fileEscape')||0;if(Date.now()-g<10*60*1000)return;sessionStorage.setItem('parkle2.fileEscape',String(Date.now()))}catch(e){}
   try{persist()}catch(e){}location.replace(P2_HOME+'?v='+j.build+'-'+Date.now());return}
  const d=staleDecision(BUILD,j.build,restartGuard(),Date.now(),true);
  if(d==='none'){if(j.build===BUILD)newBuild=null;return}
  newBuild=j.build; // queued if mid-level; forced below only at safe points
  if(!updateSafePoint())return;
  if(reason==='open'||reason==='win')blockedShownFor=null;
  forceUpdate(j.build,d==='blocked');
 }).catch(()=>{})} // fetch failed (offline/server): keep playing, no restart
function askUpdate(){checkUpdate('win')}
// Every open: check immediately, retry early (flaky first fetch / CDN lag),
// then every minute. Also on return to the tab/app and when back online.
checkUpdate('open');setTimeout(()=>checkUpdate('open'),2500);setTimeout(()=>checkUpdate('open'),10000);
setInterval(()=>checkUpdate('tick'),60*1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refreshPlayLabel();checkUpdate('return')}});
addEventListener('pageshow',()=>{refreshPlayLabel();checkUpdate('open')});
addEventListener('focus',()=>{refreshPlayLabel();checkUpdate('return')});
addEventListener('online',()=>checkUpdate('return'));
// crash during play: first crash offers a restart, a repeat crash on the same
// level/build restarts automatically once (loop-guarded), then manual only
window.__p2recover=function(){
 recBump('crashes');
 const c=window.__p2crash,g=restartGuard(),now=Date.now();
 const tried=g&&now-g.at<10*60*1000?(g.n||0):0;
 if(c&&c.n>=2&&tried<1){toast('Restarting · progress saved',2200);
  setTimeout(()=>hardRestart('crash'),600);return}
 recoverOverlay('Parkle hit a snag','Something crashed, but your progress is saved. Restarting usually fixes it.',
  [['Restart game',()=>hardRestart('crash')],['Keep playing',null]])};
// last open never finished loading on this same build: offer cache-clear restart
(function bootCheck(){
 const prev=window.__p2prevBoot;
 if(window.__p2recovered){try{persist()}catch(e){}
  setTimeout(()=>toast('Backup restored ✓',2400),1200)}
 if(!prev||prev.ok||prev.build!==BUILD)return;
 recBump('bootFails');
 setTimeout(()=>recoverOverlay('Parkle didn\'t finish loading','Last time Parkle stopped while loading. Your progress is saved. Clearing the stale copy and restarting usually fixes it.',
  [['Clear cache and restart',()=>hardRestart('boot')],['Continue anyway',null]]),800);
})();
// stuck watchdog: frozen frame loop or an invalid board state while playing
let stuckShownFor=0;
setInterval(()=>{
 try{
  if(document.hidden||state!=='play'||recoverShown)return;
  const now=performance.now(),frameAt=window.__p2frame||0;
  const invalid=!lv||!Array.isArray(buses)||!Array.isArray(slots)||slots.length<2||
   buses.some(b=>b&&(b.x!==undefined&&!isFinite(b.x)||b.y!==undefined&&!isFinite(b.y)));
  const frozen=frameAt>0&&now-frameAt>6000;
  if(!invalid&&!frozen)return;
  if(stuckShownFor===(lv?lv.n:-1))return;stuckShownFor=lv?lv.n:-1;
  recBump('stuck');
  const n=lv?lv.n:(save.level||1);
  recoverOverlay('This level looks stuck','The board stopped responding, but your progress is saved. Restart the level fresh, or head home.',
   [['Restart level',()=>{state='play';startLevel(n)}],
    ['Restart game',()=>hardRestart('stuck')],
    ['Go home',()=>{state='title';$('title').hidden=false}]]);
 }catch(e){}
},2000);
function maybeAskName(){if(namePrompted||save.lbName||!boardOn()||!nameChecked||(save.max||1)<3||state!=='title'||!$('title')||$('title').hidden||!$('modal').hidden)return false;if(typeof recoverShown!=='undefined'&&recoverShown)return false;namePrompted=true;
 modal(`<h2>Join Ranks</h2><p>Pick a name. Your progress saves under it, and everyone playing Parkle 2 can see how far you got.</p><div class="ldform"><input id="nmName" maxlength="16" placeholder="Your name" autocomplete="nickname"></div><div class="btns"><button class="big" data-a="nmsave">Save name</button><button class="lnk" data-a="nmlater">Later</button></div>`,
  a=>{if(a==='nmsave'){const v=cleanName($('nmName').value);if(!v){toast('Type a name first');return}save.lbName=v;save.lbSent=null;persist();submitLeader();toast('You are on the board as '+v+'!',2200)}closeModal();$('title').hidden=false});return true}

// ===== what's new (Sunny Cards) =====
// FUTURE UPDATES (Claude or Muse): add ONE entry at the top of NOTES. No HTML/CSS needed.
// Keep only the last 5 entries here; move older ones to WHATS-NEW-ARCHIVE.md in the repo root.
// {version:'2.5',date:'Dec 19',category:'layout',title:'Short title',body:['One change','Another']}
// category picks icon+color from NEWS_CATS; unknown categories safely fall back to sparkles/orange.
// icon is optional and overrides the category icon. Long titles/body text wrap automatically.
const NEWS_CATS={layout:{icon:'🚗',color:'#4db8ff'},victory:{icon:'🏆',color:'#b79cff'},home:{icon:'🏠',color:'#69d68a'},levels:{icon:'🗺️',color:'#ffb24a'},fix:{icon:'🛠️',color:'#ff9f68'},leaderboard:{icon:'🥇',color:'#ffd25a'},polish:{icon:'✨',color:'#7bd0ff'},music:{icon:'🎵',color:'#ff8ac2'},settings:{icon:'⚙️',color:'#9aa7ff'},look:{icon:'🎨',color:'#c39bff'},riders:{icon:'🧑‍🤝‍🧑',color:'#5fd4c4'},challenges:{icon:'🎯',color:'#ff7b7b'},shop:{icon:'🛍️',color:'#ffc94d'},news:{icon:'📝',color:'#ff9f43'},update:{icon:'✨',color:'#ff9f43'}};
const NOTES=[
 {version:'5.56',date:'Dec 23',category:'news',icon:'∞',title:'Endless is here',body:['Cars keep arriving and it gets faster every 10 cars you clear','Clear down to 5 cars and 10 more drive in','No boosters, no VIP: 1 point per rider, beat your best']},
 {version:'5.55',date:'Dec 22',category:'levels',icon:'◐',title:'Split Car replaces the belt',body:['The conveyor belt is gone from every level','Split Cars park in the lot instead: two colors, half and half','A Split Car leaves only when both halves fill']},
 {version:'5.54',date:'Dec 22',category:'riders',icon:'🧲',title:'Pull replaces Sort',body:['Tap Pull, then tap a parked car: its matching riders come to the front and board first','Every Sort you owned became a Pull, same amount']},
 {version:'5.53',date:'Dec 22',category:'levels',title:'Level 435 fixed',body:['Level 435 was far harder than a Hard level should be and its cars drew smaller than everywhere else','It is reshaped now: normal-size cars, fair Hard difficulty']},
 {version:'5.52',date:'Dec 22',category:'fix',title:'Faster level endings',body:['Win and no-moves screens now arrive right away, no waiting for the last car to drive off','A stuck board is called sooner instead of sitting there']},
];


// Version label (top-right, every screen): same version + build the
// Settings line shows (Parkle 2 · version X · build Y), set once at boot.
(function(){const vl=document.getElementById('verlab');if(vl)vl.textContent='v'+NOTES[0].version+' · @BUILDCODE@';})();

function newsUnread(){return save.seenVer!==NOTES[0].version}
function newsBadgeHtml(){return newsUnread()?'<span class="newsdot">NEW</span>':''}
function updateNewsBadge(){const b=$('btnSet2');if(!b)return;let badge=b.querySelector?b.querySelector('.newsdot'):null;if(!badge){if(!b.appendChild)return;badge=document.createElement('span');badge.className='newsdot';badge.textContent='NEW';badge.setAttribute('aria-hidden','true');b.appendChild(badge)}badge.hidden=!newsUnread();b.setAttribute('aria-label',newsUnread()?"Settings, unread update in What's new":'Settings')}
function whatsNew(back){const wasPlay=state==='play';if(wasPlay)state='paused';save.seenVer=NOTES[0].version;persist();updateNewsBadge();
 modal(`<div class="newshead"><div class="newstitle"><h2>What's new</h2><div class="newsbrand"><span>⭐</span> Parkle 2</div></div><div class="newscone" aria-hidden="true">🚧</div></div><div class="newsl"></div>${bbFoot('nback','\u2039 Back','nback','Got it')}`,
  ()=>{closeModal();if(back==='settings'){settingsMenu();return}if(back==='pause')pauseMenu();else if(back==='title'){$('title').hidden=false}else if(wasPlay)state='play'},'newsc');
 const box=$('mcard').querySelector('.newsl');
 NOTES.forEach((n,i)=>{const cat=NEWS_CATS[n.category]||NEWS_CATS.update,card=document.createElement('section');card.className='newscard'+(i?'':' latest');
  const head=document.createElement('div');head.className='newscardhead';
  if(!i){const b=document.createElement('span');b.className='newsbadge';b.textContent='NEW';head.appendChild(b)}
  const meta=document.createElement('span');meta.className='newsmeta';meta.textContent=(n.date||'')+' · v'+(n.version||'');head.appendChild(meta);card.appendChild(head);
  const row=document.createElement('div');row.className='newsrow';
  const icon=document.createElement('div');icon.className='newsicon';icon.style.background=cat.color;icon.textContent=n.icon||cat.icon;icon.setAttribute('aria-hidden','true');row.appendChild(icon);
  const text=document.createElement('div');text.className='newstext';
  if(n.title){const t=document.createElement('h3');t.textContent=n.title;text.appendChild(t)}
  const items=Array.isArray(n.body)?n.body:(n.body?[n.body]:[]);
  if(items.length===1){const p=document.createElement('p');p.textContent=items[0];text.appendChild(p)}
  else{const ul=document.createElement('ul');for(const item of items){const li=document.createElement('li');li.textContent=item;ul.appendChild(li)}text.appendChild(ul)}
  row.appendChild(text);card.appendChild(row);box.appendChild(card)})}
// Updates are silent: What's new is tap-to-open only (Menu, Settings; home gear dot is the cue).
// It must never auto-open on load, update, or return; the NEW badge is the only cue.
updateNewsBadge();
