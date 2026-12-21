// ===== the eight new ideas from the design doc =====
// tourist groups ride together, lost luggage waits for the first full vehicle, paint arches, tandem pairs,
// traffic lights, heavy buses (2 bays), the ferry bay and the second gate
let grpOwner={},fulls=0,lugShown=false,ltDone=-1,ferry=null,arcs=[],ladder=0,lastBT=-9,lastBC=-1;
function grpLeft(g){let n=0;for(const q of ring)if(q&&q.g===g)n++;for(const F of feeders)for(const q of F.q)if(q.g===g)n++;return n}
// can rider q take a seat on parked vehicle b right now?
function canBoard(q,b){if(q.c!==b.color)return false;if(q.lug&&fulls<1)return false;
 if(b.slot===7&&ferry&&!ferry.dock)return false;
 const hold=b.hold||0;
 if(q.g!==undefined){const o=grpOwner[q.g];if(o!==undefined){if(o===b.id)return true;const ob=buses[o];if(ob&&ob.st==='park')return false;delete grpOwner[q.g]}
  const n=grpLeft(q.g);if(b.res+hold+n<=b.cap)return true;
  // a group too big for any vehicle still to come may split up, so the level can never get stuck
  return b.res+hold<b.cap&&!grpFits(q.c,n)}
 return b.res+hold<b.cap}
function wantsMore(b){return b.res+(b.hold||0)<b.cap||(b.hold||0)>0}
function grpFits(c,n){for(const v of buses)if(v.color===c&&v.st!=='gone'&&v.st!=='leave'&&v.cap-(v.res||0)-(v.hold||0)>=n)return true;return false}
function onBoard(q,b){if(q.g===undefined)return;if(grpOwner[q.g]===b.id){b.hold=Math.max(0,(b.hold||0)-1);return}
 const n=grpLeft(q.g);if(b.res+(b.hold||0)+1+n<=b.cap){grpOwner[q.g]=b.id;b.hold=(b.hold||0)+n}}  // the rider being released is already off the ring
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
 commitBay(b,plan);leaveLot(b);b.st='drive';b.rt=ringRoute(b,b.slot);b.d=0;b.v=0;b.hd=hAng(b)+(b.jit||0);b.dly=dly||0;return true}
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
   if((cs.max||1)>=(save.max||1)||(d.updatedAt||0)>(save.updatedAt||0)){save=mergeSave(save,cs);if(!save.lbName&&keepName)save.lbName=keepName;writeSave();updateBar();if(typeof updateNewsBadge==='function')updateNewsBadge();toast('Save loaded',1800);if(!started)$('btnPlay').textContent=save.level>1?'Play level '+save.level:'Play'}}}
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
function leaderMenu(back){clearInterval(ldRefresh);ldRefresh=0;const wasPlay=state==='play';if(wasPlay)state='paused';
 modal(`<div class="leadhead"><h2>🏆 Leaderboard</h2><p class="ldme"></p><div class="leadcone" aria-hidden="true">🚧</div></div><div class="ldform"><input id="ldName" maxlength="16" placeholder="Your name" autocomplete="nickname"><button class="big blue" data-a="ldsave">Save name</button></div><div class="ldlist" id="ldList"><div class="bdrow muted">Loading players…</div></div><div class="btns"><button class="big" data-a="ldback">Back</button></div>`,
  a=>{if(a==='ldsave'){const v=cleanName($('ldName').value);if(!v){toast('Type a name first');return}save.lbName=v;save.lbSent=null;persist();submitLeader(true).then(()=>leaderMenu(back));toast('You are on the board as '+v,2000);return}
   clearInterval(ldRefresh);ldRefresh=0;closeModal();if(back==='settings')settingsMenu();else if(back==='pause')pauseMenu();else if(back==='title'){$('title').hidden=false}else if(wasPlay)state='play'},'leadc');
 $('ldName').value=save.lbName||'';$('mcard').querySelector('.ldme').textContent='You have beaten '+myLevel()+' level'+(myLevel()===1?'':'s')+'.'+(save.lbName?'':' Pick a name to join the board.');
 loadLeaders();ldRefresh=setInterval(()=>{if(!$('ldList')){clearInterval(ldRefresh);ldRefresh=0;return}if(!document.hidden)loadLeaders()},15000)}
async function loadLeaders(){const list=$('ldList');if(!list)return;
 if(!boardOn()){list.innerHTML='<div class="bdrow muted">The shared board works when you open Parkle 2 from its claude.ai link while signed in. Your progress still saves on this phone.</div>';return}
 const timer=setTimeout(()=>{const el=$('ldList');if(el&&el.querySelector('.muted'))el.innerHTML='<div class="bdrow muted">The board is taking too long to load. Try again in a moment.</div>'},10000);
 try{let raw,me=null;if(DB&&USR){const snap=await DB.collection('leaders').orderBy('level','desc').limit(200).get();me=await USR.id();raw=snap.docs.map(d=>({id:d.id,v:d.data()||{}}))}else{await submitLeader(true);raw=(await sbList()).map(x=>({id:x.id,v:{name:x.name,level:x.level,at:Date.parse(x.updated_at)||0}}));me=sbSess&&sbSess.uid}clearTimeout(timer);
  const rows=raw.map(({id,v})=>{return{id,name:cleanName(v.name)||'Player',level:Math.max(0,Math.floor(+v.level||0)),at:+v.at||0}}).sort((a,b)=>b.level-a.level||a.at-b.at).slice(0,50);
  const L_=$('ldList');if(!L_)return;
  if(!rows.length){L_.innerHTML='<div class="bdrow muted">Nobody is on the board yet. Save your name to be first!</div>';return}
  L_.innerHTML='';rows.forEach((r,i)=>{const row=document.createElement('div');row.className='bdrow'+(r.id===me?' me':'');const a=document.createElement('b');a.textContent=i<3?['🥇','🥈','🥉'][i]:(i+1)+'.';const n=document.createElement('span');n.textContent=r.name+(r.id===me?' (you)':'');const l=document.createElement('em');l.textContent='Level '+r.level;row.append(a,n,l);L_.appendChild(row)})}
 catch(e){clearTimeout(timer);const el=$('ldList');if(el&&el.querySelector('.muted'))el.innerHTML='<div class="bdrow muted">Couldn’t load the board right now.</div>'}}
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
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdate('return')});
addEventListener('pageshow',()=>checkUpdate('open'));
addEventListener('focus',()=>checkUpdate('return'));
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
function maybeAskName(){if(namePrompted||save.lbName||!boardOn()||!nameChecked||(save.max||1)<3||state!=='play')return;namePrompted=true;state='paused';
 modal(`<h2>Join the leaderboard</h2><p>Pick a name. Your progress saves under it, and everyone playing Parkle 2 can see how far you got.</p><div class="ldform"><input id="nmName" maxlength="16" placeholder="Your name" autocomplete="nickname"></div><div class="btns"><button class="big" data-a="nmsave">Save name</button><button class="lnk" data-a="nmlater">Later</button></div>`,
  a=>{if(a==='nmsave'){const v=cleanName($('nmName').value);if(!v){toast('Type a name first');return}save.lbName=v;save.lbSent=null;persist();submitLeader();toast('You are on the board as '+v+'!',2200)}closeModal();state='play'})}

// ===== what's new (Sunny Cards) =====
// FUTURE UPDATES (Claude or Muse): add ONE entry at the top of NOTES. No HTML/CSS needed.
// {version:'2.5',date:'Dec 19',category:'layout',title:'Short title',body:['One change','Another']}
// category picks icon+color from NEWS_CATS; unknown categories safely fall back to sparkles/orange.
// icon is optional and overrides the category icon. Long titles/body text wrap automatically.
const NEWS_CATS={layout:{icon:'🚗',color:'#4db8ff'},victory:{icon:'🏆',color:'#b79cff'},home:{icon:'🏠',color:'#69d68a'},levels:{icon:'🗺️',color:'#ffb24a'},fix:{icon:'🛠️',color:'#ff9f68'},leaderboard:{icon:'🥇',color:'#ffd25a'},polish:{icon:'✨',color:'#7bd0ff'},music:{icon:'🎵',color:'#ff8ac2'},settings:{icon:'⚙️',color:'#9aa7ff'},look:{icon:'🎨',color:'#c39bff'},riders:{icon:'🧑‍🤝‍🧑',color:'#5fd4c4'},challenges:{icon:'🎯',color:'#ff7b7b'},shop:{icon:'🛍️',color:'#ffc94d'},news:{icon:'📝',color:'#ff9f43'},update:{icon:'✨',color:'#ff9f43'}};
const NOTES=[
 {version:'5.31',date:'Dec 20',category:'levels',title:'Levels 101 to 200 are tougher',items:['A smaller middle loop, more colors and more blocked cars','4 open spots on every level, every level checked to be winnable']},
 {version:'5.30',date:'Dec 20',category:'levels',title:'Levels 201 to 300 are tougher',items:['A smaller middle loop, more colors and more blocked cars','Every level checked to be winnable']},
 {version:'5.29',date:'Dec 20',category:'fix',title:'Three levels fixed',items:['Levels 325, 328 and 368 can be won again']},
 {version:'5.28',date:'Dec 20',category:'levels',title:'Levels 11 to 100 are tougher',items:['A smaller middle loop, more colors and more blocked cars','Every level checked to be winnable']},
 {version:'5.26',date:'Dec 20',category:'fix',title:'Replays pay no coins',items:['Replaying a level you already beat pays no coins','The bonus multiplier only shows on new levels']},
 {version:'5.27',date:'Dec 20',category:'vehicles',title:'Bigger car, more seats',body:['Every vehicle size now means one seat count: wagon 8, shuttle 16, coach 24, double bus 40','The double bus has two decks and 12 black dots on top','Levels 1 to 100 retuned so each difficulty plays at its target, with 4 open spots on every level']},
 {version:'5.25',date:'Dec 20',category:'levels',title:'Levels 301 to 400 retuned',items:['Each difficulty now plays the way it should','Every level checked to be winnable']},
 {version:'5.24',date:'Dec 20',category:'levels',title:'Levels 201 to 300 retuned',items:['Each difficulty now plays the way it should','Every level checked to be winnable']},
 {version:'5.23',date:'Dec 20',category:'levels',title:'Levels 101 to 200 retuned',items:['Easy, medium, hard and super hard levels now play at the difficulty you asked for','Every level checked to be winnable']},
 {version:'5.22',date:'Dec 20',category:'vehicles',title:'Arrows tell the truth',body:['Vehicles keep their scattered angles, but each arrow now shows the path the vehicle really drives','Where a tilt would show a different path, the vehicle sits a little straighter or slides a few pixels','A tapped vehicle drives off along its arrow']},
 {version:'5.21',date:'Dec 20',category:'progress',title:'Get your game back anywhere',body:['Your progress is saved online under your own player key','Settings > Player code shows your code: type it on another phone, the app or a browser to continue where you left off','A fresh copy asks \u201cPlayed before?\u201d before level 1','Combining keeps the furthest level, the most coins and everything owned in either, and never goes by name alone']},
 {version:'5.20',date:'Dec 20',category:'leaderboard',title:'One row per player',body:['Each save gets a permanent player key that travels with your backup code and app updates','The leaderboard keeps one row per player at your highest level, so a new sign-in or a second copy never adds a duplicate','Each name shows once on the board']},
 {version:'5.19',date:'Dec 20',category:'riders',title:'Board on the first pass',body:['Riders who match a parked car step out on their first pass by the opening, never another lap','A whole row of matching riders steps out together','Riders just stepping onto the loop can board right away','While a parked car\u2019s riders wait at the front of a road line, the loop keeps its pace so they step in sooner']},
 {version:'5.18',date:'Dec 20',category:'levels',title:'Levels 11 to 100 make you think',body:['Easy and medium levels keep fewer riders in the middle loop, so careless taps cost more','Medium levels have one more color, more blocked cars and fuller lots','Each level uses the version whose difficulty fits its tier (easy, medium, hard, super hard)','Open spots are unchanged']},
 {version:'5.17',date:'Dec 20',category:'riders',title:'Slow loop means nothing to wait for',body:['The loop now strolls 30% slower whenever no one on it matches a parked car, even with a car parked','It speeds up only while matching riders are on their way to a car','Every speed change eases in and out']},
 {version:'5.16',date:'Dec 20',category:'riders',title:'Less bounce',body:['Riders take small, smooth steps instead of bouncing','Fast walkers keep a steady step rhythm, and riders step gently into their car','While no parked car matches anyone, the loop walks 30% slower, easing in and out']},
 {version:'5.15',date:'Dec 20',category:'riders',title:'Big color blocks at the start',body:['Levels 1 to 200: the riders who start on the loop now stand in one big block per color, like the reference game','Same riders as before, so levels play exactly the same']},
 {version:'5.14',date:'Dec 20',category:'riders',title:'People that walk like people',body:['Steps follow each rider’s real pace: standing riders stand still, walking riders step','Riders lean into the way they are walking, and in 3D they lift off the ground on each step instead of sliding','The waiting lines on the roads step up front to back, each person a beat after the one ahead','The middle loop turns as one piece like a conveyor: riders keep their spot and board as they pass the opening','Each level starts with the road lines flowing down and wrapping around the empty loop','While a parked car waits for riders, everyone on the loop walks 3 times faster']},
 {version:'5.13',date:'Dec 20',category:'polish',title:'Daily spin, shiny',body:['The daily spin wheel is bigger and glossier, with chasing lights','The pointer flicks past every peg, then settles with a bounce','Confetti and coins burst when you win','Same prizes, same one free spin a day']},
 {version:'5.12',date:'Dec 20',category:'riders',title:'Quicker to the car',body:['While a parked car waits for riders, the middle loop moves 50% faster, then eases back']},
 {version:'5.11',date:'Dec 20',category:'riders',title:'A crowd that moves like people',body:['Each level starts with an empty loop: riders march down the roads and file into the middle','Everyone stays inside the lane, never over the island or the grass','Only the people next to someone walking past half-step aside, then step back','When the front person leaves, the line steps up front to back, one beat at a time']},
 {version:'5.10',date:'Dec 20',category:'riders',title:'Full size, always',body:['Riders keep their full size all the way into a car','Riders step sideways to let others pass instead of squeezing together']},
 {version:'5.9',date:'Dec 20',category:'riders',title:'Riders keep their place',body:['Each color waits in one line: the rider who has waited longest boards first','New riders join the back of their color line','Riders only step out to a car at the middle opening','Nobody walks backward or passes others in line','The loop opens already full, each color in its own block','Riders walking past the crowd use a clear path along the inside edge']},
 {version:'5.8',date:'Dec 19',category:'victory',title:'Coin bonus multiplier',body:['Win level 5, 15, 25 and every 10 after for a bonus game','Tap to stop the arrow: outside 3x, middle 2x, center 5x jackpot','First-time wins only, replays never farm it']},
 {version:'5.7',date:'Dec 19',category:'fix',title:'Progress, protected harder',body:['Two open copies can no longer overwrite each other','Sending a vehicle reserves its spot first, every time','Rescue returns your exact riders and only charges for a real unlock','No more false dead ends, and hints never guess']},
 {version:'5.6',date:'Dec 19',category:'riders',title:'Smoother crowd',body:['Riders on the loop speed up and slow down gently, no sudden jumps','People from the queue step onto the loop smoothly','Second-wave riders walk to the line without skipping']},
 {version:'5.5',date:'Dec 19',category:'levels',title:'More open spots',body:['From level 40, medium levels have 4 open spots again','Hard and super hard levels have 3','Levels stay tough with more vehicles and blocking']},
 {version:'5.4',date:'Dec 19',category:'riders',title:'Out the bottom gate',body:['Riders walk round the loop and out the opening at the bottom','No more flying across the middle to their vehicle']},
 {version:'5.3',date:'Dec 19',category:'levels',title:'Easy, but not mindless',body:['From level 11, easy levels have more vehicles and more of them blocked','One more color to match','Same open spots as before']},
 {version:'5.2',date:'Dec 19',category:'look',title:'Every button its own color',body:['Each menu button has its own color and icon','Same color everywhere: home, pause, shop and settings']},
 {version:'5.1',date:'Dec 19',category:'levels',title:'Second wave',body:['From level 100, new cars drive in after some vehicles leave','Their riders get out and walk to the back of the queue','Medium and hard levels can have 2 or 3 waves','A small chip at the top shows the next wave']},
 {version:'5.0',date:'Dec 19',category:'riders',title:'Colors gather, no stragglers',body:['Same-color riders walk together into one solid group in the middle','Nobody is left walking alone away from their color']},
 {version:'4.9',date:'Dec 19',category:'fix',title:'Stronger buzz',body:['Vibration you can actually feel on taps, bumps, boosters and wins','Turn it off anytime in Settings']},
 {version:'4.8',date:'Dec 19',category:'look',title:'Crowd colors together',body:['Same-color riders now gather into solid groups in the middle','Easier to see who boards next']},
 {version:'4.7',date:'Dec 19',category:'fix',title:'Home-screen icon',body:['Save Parkle 2 to your home screen','Same app icon on iPhone and Android']},
 {version:'4.6',date:'Dec 19',category:'look',title:'Slimmer arrows',body:['Vehicle direction arrows are 25% thinner','Same direction, cleaner cars']},
 {version:'4.5',date:'Dec 19',category:'riders',title:'Colors walk together',body:['Riders on the loop gather with their own color','Same queue, same counts, same boarding']},
 {version:'4.4',date:'Dec 19',category:'fix',title:'Always newest, faster boarding',body:['Web checks for the newest version every open','Checks again after every level','Progress is saved before updating','Never updates mid-level','Level titles are numbers only','Boarding 25% faster, cars drive 20% faster']},
 {version:'4.3',date:'Dec 19',category:'fix',title:'Belt gaps close',body:['Belt speed stays the same','When a belt car leaves, the cars behind close the gap','No more waiting for an empty stretch to loop back']},
 {version:'4.2',date:'Dec 19',category:'levels',title:'Where next?',body:['Every 10 levels, pick your next destination','20 towns, 5 looks each: Dawn, Festival, Rainy Day, Night Lights and Grand Day','The destination you skip returns at the next fork','Same rewards either way, and your progress never changes']},
 {version:'4.1',date:'Dec 19',category:'levels',title:'It keeps getting harder',body:['From level 50, every 2 levels get a little harder: more vehicles, more of them blocked, more colors','From level 101, levels mix two districts\' mechanics','Breather levels stay easier than their neighbors, but they rise too']},
 {version:'4.0',date:'Dec 19',category:'levels',title:'Think before you tap',body:['From level 40, medium levels have 3 open spots and hard levels have 2, so one wasted spot can cost the level','Medium and hard levels from 40 are longer, with more vehicles and riders','Every level from 40 is built so sending whatever color has the most riders showing will not win by itself','3 hard levels in every 10 again']},
 {version:'3.9.8',date:'Dec 19',category:'fix',title:'Less talking, more parking',body:['No more teaching tips during play','A new mechanic gets one small splash before its first level, then never again','How to Play has every detail, only when you tap it']},
 {version:'3.9.7',date:'Dec 19',category:'shop',title:'Leaner coins',body:['New levels pay fewer coins: 5, hard 10, gate 15','Replays pay no coins','Levels no longer give free boosters','Booster and look prices are lower too','Your coins and boosters stay as they are']},
 {version:'3.9.6',date:'Dec 19',category:'levels',title:'All levels, one tap away',body:['Tap Levels on the home screen to browse every level, grouped by district','Search by level number, district or focus, or jump straight to your current level','Beaten, current and locked levels are clear, with objective, mastery and scenic marks','Locked levels preview their role and focus, and replaying an open level never costs progress','Opening Parkle now shows a Sunny Toy Town loading screen with a progress bar instead of flashing the old design','Chips now say Goal, Task, Par, Route and Streak, with a short first-time splash','How to Play on the home screen explains every chip in one line each','Menu, Back and Home buttons are clearly labelled everywhere']},
 {version:'3.9.5',date:'Dec 19',category:'fix',title:'Quiet updates, simple wins',body:['What\'s new no longer opens by itself when the game loads or updates','Tap What\'s new on the home screen, in Menu, or in Settings whenever you want to read it','A small NEW badge marks an unread update, and clears once you open it','Victory screens are now icons and numbers only — tap a chip for detail','Hold the board to fast-forward: the longer you hold, the faster, up to 4×']},
 {version:'3.9.4',date:'Dec 19',category:'fix',title:'Clearer gameplay',body:['Words no longer cover the crowd: objective, request and mastery are now tiny icon chips during play','Tap a chip, or open Menu, to read the full detail','Level banners and tips are short and brief, so the board stays in view']},
 {version:'3.9.3',date:'Dec 19',category:'fix',title:'Weather off by default',body:['Weather is now off by default, including for existing players','Want rain, snow, falling leaves or petals over the board? Turn it on in Settings > Weather','Your choice sticks from now on']},
 {version:'3.9.2',date:'Dec 19',category:'fix',title:'Stuck or out of date? Parkle restarts itself',body:['If you open an older version, Parkle now restarts into the newest one automatically — progress, coins and items are saved first','If the game crashes or a level wedges, a recovery screen restarts you safely instead of leaving a frozen page','If your main save copy is ever damaged, Parkle restores your backup copy and tells you','Offline play is never interrupted: restarts only happen when a newer version is really there']},
 {version:'3.9.1',date:'Dec 19',category:'fix',title:'Color symbols off by default',body:['Color symbols are now off by default, including for existing players','Want a shape on every rider and vehicle? Turn them on in Settings > Color symbols','Your choice sticks from now on']},
 {version:'3.9',date:'Dec 19',category:'riders',title:'Character Requests',body:['From level 41, a named regular waits at each district bus stop: Ana at the market, Theo at the signals, Maya at the ferry, Bram at the terminus','Each request spans two levels: board riders for them, then send a vehicle their way','Requests start at your current levels, never expire, and never block progress','Miss a part? Finish it on a replay or your next level, no rush and no guilt','Complete a request for a sticker for your route page, plus coins and a booster']},
 {version:'3.8',date:'Dec 19',category:'challenges',title:'Relief and Mastery',body:['After 2 tough attempts on a level, free relief appears: an extra bay for this attempt, a solver-proven safe hint, or a Scenic version with +1 bay','Relief is always your choice, never costs coins, and Scenic or relief clears keep full progress, route and Momentum credit','From level 41, every level shows a par tap target and your personal best','Clear at or under par without boosters or a relief bay to earn a mastery star; collect 5 in a set for a claim-once reward','Replay anytime to improve your best or earn a missed star']},
 {version:'3.7',date:'Dec 19',category:'challenges',title:'Named Objectives',body:['From level 41, every level has one named optional objective in the HUD: Paint Arch, Tour Together, Tidy Taps and more','Objectives only ask for mechanics actually on that board, and missing one never blocks progress or rewards','Complete an objective to earn its stamp; replay a level anytime to earn a missed stamp','Collect all 5 stamps in an arc set for a claim-once coin and booster reward','The victory sheet shows complete, near-miss or missed, your set progress, and the exact next objective']},
 {version:'3.6',date:'Dec 19',category:'look',title:'District Juice',body:['Every district from level 41 has its own colors, props and island landmark: market stalls, signal gantries, ferry docks and clock arches','Your landmark is now a real little scene that builds up piece by piece: Base, Walls, Roof, Lights, Gate','Send full vehicles off back to back for Chain ×2, ×3 and more, with a ring that fills as riders board','Finale and District Gate levels get bunting and a banner, and every level role has its own color']},
 {version:'3.5',date:'Dec 19',category:'levels',title:'District Route and Momentum',body:['From level 41, every district is a 10-stop route with a landmark piece every 2 levels','Checkpoint rewards at stop 5 and district gate rewards at stop 10 claim once','Momentum replaces the Road Trip reset: frontier wins climb to coins, boosters, a choice and chests','Failing or restarting pauses Momentum — it never resets']},
 {version:'3.4',date:'Dec 19',category:'look',title:'Easier to read, every level',body:['Every color now has its own shape on riders and vehicles, so matching never depends on color alone (Settings > Color symbols)','Tap a blocked vehicle and the game shows its road and what is in the way','Locked spots show a padlock and their coin price, and locked boosters show what they do','Leaderboard fills the screen, buttons are easier to read, and settings switches are bigger to tap']},
 {version:'3.3',date:'Dec 19',category:'levels',title:'Five-level arcs',body:['From level 41, levels run in five-stop arcs with a named role and focus','Levels 61+ add authored Discover, Play, Twist, Relief, Finale arcs','Every 10th level is a district Gate with a named focus','The victory sheet previews the exact next level, so one more is always clear']},
 {version:'3.2',date:'Dec 18',category:'victory',title:'Victory art, front and center',body:['Victory artwork now fills the top of the screen with nothing covering it','Cheer, coins, road trip and Next sit in a compact sheet below the art']},
 {version:'3.1',date:'Dec 18',category:'look',title:'Clean Toy Premium, amped',body:['Gameplay now matches the Clean Toy Premium mockup: richer cream lot with painted markings, textured grass edges, glowing bays and a solid gold VIP spot','Glossier vehicles with bigger arrows, chunkier booster buttons and a bigger level title']},
 {version:'3.0',date:'Dec 18',category:'victory',title:'Victory art, amped up',body:['All 10 victory screens now have rich high-fidelity artwork: Parky fireworks, trophy, party bus, star night, balloons, podium, rocket, royal crown, beach and rainbow']},
 {version:'2.9',date:'Dec 18',category:'home',title:'Living home screen',body:['Sunny Toy Town is alive: buses loop the town road while riders dance on the sidewalks']},
 {version:'2.8',date:'Dec 18',category:'fix',title:'Settings scrolls again',body:['Settings scrolls all the way down to Leaderboard, What\'s new, How to play and the version line']},
 {version:'2.7',date:'Dec 19',category:'levels',title:'Room to breathe',body:['Vehicles spread out across the lot with clear gaps','Hard levels start with 3 open spots, so an early mistake can cost the level','Every level has at least 2 ways to win']},
 {version:'2.6',date:'Dec 18',category:'settings',title:'Difficulty analytics',body:['Tap the version line in Settings 7 times for a per-level funnel: starts, wins, dead ends and booster wins','Anonymous level counts queue for every player, with no name or device id','Copy the analytics JSON there to tune difficulty from data']},
 {version:'2.5',date:'Dec 18',category:'shop',title:'Sunny Cards everywhere',body:['Shop, Leaderboard and Settings now match Sunny Toy Town, with a card for everything']},
 {version:'2.4',date:'Dec 18',category:'news',title:'Sunny Cards update page',body:["What's new now matches Sunny Toy Town, with a card for every update"]},
 {version:'2.3',date:'Dec 18',category:'layout',title:'Cars scattered again',body:['Cars are scattered at angles again, no more perfect lines']},
 {version:'2.2',date:'Dec 18',category:'victory',title:'Victory page rotation',body:['Victory page now rotates 10 designs and 10 cheers, never the same one twice in a row']},
 {version:'2.1',date:'Dec 18',category:'home',title:'Sunny Toy Town',body:['New Sunny Toy Town home screen','Cleaner toy look in game: warm cream lot, grass edges, painted lines, glossier vehicles and clearer arrows']},
 {version:'2.0',date:'Dec 18',category:'levels',title:'Level rhythm',body:['Levels follow a rhythm: easy, easy, medium, medium, hard, and a super hard level every 10th','Hard levels have bigger lots with more vehicles','The middle loop is sized to each level, so riders always queue to get in','Vehicles drive around obstacles, never over them','At most 8 colors per level','When an update is out, the next level offers to reload']},
 {version:'1.11',date:'Dec 18',category:'fix',title:"What's new, one tap",body:["What's new opens on one tap and fills the whole screen"]},
 {version:'1.10',date:'Dec 18',category:'leaderboard',title:'Live leaderboard',body:['Leaderboard now updates seconds after you win, and refreshes while it is open','Your board level can never go down']},
 {version:'1.9',date:'Dec 18',category:'polish',title:'Faster and smoother',body:['Tips are shorter and sit at the top, out of the way','Riders and vehicles move a little faster','Once every vehicle is parked, riders run straight to them instead of going round the loop','Weather and scenery change every level: sun, rain, snow, falling leaves or petals (Settings > Weather to keep one look)','Your name now shows on the leaderboard','Cars no longer spin in circles on the way to a spot','Fixed an error when tapping a barrier or garage','Fixed a crash in the 3D look on levels with mystery riders']},
 {version:'1.8',date:'Dec 18',category:'layout',title:'Scrambled boards',body:['Scrambled boards: vehicles parked at every angle, in a new shape each level','Your progress is kept safe through every update','Back up progress and Restore from a code, in Settings','Smooth switch to the next level: it is built ahead of time','Vehicles stay one size, in the lot and when parked','Turning vehicles only turn round when you tap them','Belt cars stay inside the belt and its tunnels']},
 {version:'1.7',date:'Dec 18',category:'music',title:'Music and levels',body:['Level list shows beaten, up next and locked levels','The crowd fills the loop faster, still walking','Vehicles drive like real cars: smooth curves, no sharp turns, and they line up with the bay as they pull in','Fixed a rare stuck state when a tour group was bigger than any seats left','Simpler top bar: one menu button','Chunkier toy vehicles','Tap and hold anywhere to make the crowd move faster','All 64 songs from Parkle 1: pop, calm and lo-fi','A new random song every level, with no repeats until all have played','Music switch in Settings']},
 {version:'1.6',date:'Dec 18',category:'settings',title:'Settings and shop',body:['Settings screen: sound, vibration, 3D, effects and your name','New booster artwork, in the shop and in play','Cleaner shop that scrolls smoothly','Prices rebalanced']},
 {version:'1.5',date:'Dec 18',category:'look',title:'New 3D look',body:['New 3D look with real light and shadows','Vehicles bounce as riders board','Riders hop aboard','Speed trails when vehicles zoom off','A shake when the spots fill up','Flat look in Pause, for older phones']},
 {version:'1.4',date:'Dec 18',category:'riders',title:'Riders and leaderboard',body:['Riders now walk onto the loop smoothly, no stop and go','Shared leaderboard, no account needed','Roads and the crowd loop now match the real flow','Smaller riders, packed tighter','Wider beach track','Bigger vehicles on the board']},
 {version:'1.3',date:'Dec 18',category:'challenges',title:'New challenges',body:['8 new challenges: groups, luggage, paint, tandems, lights, heavy buses, ferry, second gate','Colors change each try','Progress saves on your phone','Name leaderboard']},
 {version:'1.2',date:'Dec 18',category:'shop',title:'Coin shop',body:['Coin shop with boosters, colors and hats','Daily deal']},
];
function newsUnread(){return save.seenVer!==NOTES[0].version}
function newsBadgeHtml(){return newsUnread()?'<span class="newsdot">NEW</span>':''}
function updateNewsBadge(){const b=$('btnNew');if(!b)return;let badge=b.querySelector?b.querySelector('.newsdot'):null;if(!badge){if(!b.appendChild)return;badge=document.createElement('span');badge.className='newsdot';badge.textContent='NEW';badge.setAttribute('aria-hidden','true');b.appendChild(badge)}badge.hidden=!newsUnread();b.setAttribute('aria-label',newsUnread()?"What's new, unread update":"What's new")}
function whatsNew(back){const wasPlay=state==='play';if(wasPlay)state='paused';save.seenVer=NOTES[0].version;persist();updateNewsBadge();
 modal(`<div class="newshead"><button class="newsx" data-a="nback" aria-label="Back">‹</button><div class="newstitle"><h2>What's new</h2><div class="newsbrand"><span>⭐</span> Parkle 2</div></div><div class="newscone" aria-hidden="true">🚧</div></div><div class="newsl"></div><div class="btns"><button class="big" data-a="nback">Got it</button></div>`,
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
// Updates are silent: What's new is tap-to-open only (home, Menu, Settings).
// It must never auto-open on load, update, or return; the NEW badge is the only cue.
updateNewsBadge();
