// ===== save =====
let save={level:1,max:1,coins:20,sound:true,sym:false,wx:false}; 
function frontierLevel(){return Math.max(save.level||1,save.max||1)}
const endInt=v=>{v=Math.floor(+v);return isFinite(v)?Math.max(0,Math.min(1e9,v)):0};
function endBestClean(v){v=v&&typeof v==='object'&&!Array.isArray(v)?v:{};return{score:endInt(v.score),cars:endInt(v.cars),lv:endInt(v.lv)}}
function endInit(){save.endless=save.endless&&typeof save.endless==='object'&&!Array.isArray(save.endless)?save.endless:{};
 save.endless.best=endBestClean(save.endless.best);save.endless.runs=endInt(save.endless.runs);save.endless.lastAt=endInt(save.endless.lastAt);return save.endless}
function refreshPlayLabel(){try{if(typeof document==='undefined')return;const b=document.getElementById('btnPlay');if(b)b.textContent=frontierLevel()>1?'Play level '+frontierLevel():'Play'}catch(e){}}
const SAVE_V=1,NATIVE=(()=>{try{return window.ParkleNative||null}catch(e){return null}})();
// Exhausts are additive: old clients round-trip unfamiliar look keys.
const EXHAUST_STYLES=Object.freeze({auto:-1,mist:0,dust:1,turbo:2,thick:3,gold:4,steam:5,bubbles:6,water:7,lightning:8,frost:9,embers:10,petals:11,stardust:12,neon:13});
const exhaustKey=k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(EXHAUST_STYLES,k);
function exhaustState(s){
 const owned=Array.isArray(s?.own?.exhaust)?s.own.exhaust.filter(k=>typeof k==='string'&&/^[a-z0-9_-]{1,24}$/.test(k)).slice(0,100):[];
 const own=[...new Set(['auto',...owned])],k=s?.eq?.exhaust;
 return{own,k:exhaustKey(k)&&own.includes(k)?k:'auto',seq:Number.isSafeInteger(s?.exhaustSeq)&&s.exhaustSeq>=0?s.exhaustSeq:0};
}
function initExhaust(s){const e=exhaustState(s);s.own=Object.assign({},s.own,{exhaust:e.own});s.eq=Object.assign({},s.eq,{exhaust:e.k});s.exhaustSeq=e.seq}
// Lawn purchases are retired, not erased. Keep the old ownership keys as
// hidden receipts so older clients cannot resell them; the ledger prevents
// re-credit when stale backups, tabs or native copies are merged.
const LAWN_REFUNDS=Object.freeze({autumn:100,candy:120,snow:140});
const lawnKeys=v=>Array.isArray(v)?Object.keys(LAWN_REFUNDS).filter(k=>v.includes(k)):[];
const lawnCredit=ks=>ks.reduce((n,k)=>n+LAWN_REFUNDS[k],0);
function refundRetiredLawns(s){
 const paid=lawnKeys(s?.lawnRefunded),owned=lawnKeys(s?.own?.theme),missing=owned.filter(k=>!paid.includes(k)),amount=lawnCredit(missing);
 const union=Object.keys(LAWN_REFUNDS).filter(k=>owned.includes(k)||paid.includes(k));
 if(union.length){
  s.own=Object.assign({},s.own,{theme:[...new Set(['meadow',...(Array.isArray(s.own?.theme)?s.own.theme:[]),...union])]});
  s.lawnRefunded=union;
  if(Array.isArray(s.lawnRefundSeen))s.lawnRefundSeen=lawnKeys(s.lawnRefundSeen).filter(k=>union.includes(k));
 }
 if(amount)s.coins=Math.min(1e9,endInt(s.coins)+amount);
 const equipped=s.eq?.theme&&s.eq.theme!=='meadow',deal=s.deal?.t==='look'&&s.deal.cat==='theme';
 if(equipped)s.eq=Object.assign({},s.eq,{theme:'meadow'});
 if(deal)delete s.deal;
 return {amount,changed:!!(amount||equipped||deal)}
}
function mergeSave(a,b){if(!b||typeof b!=='object')return a;if(!a||typeof a!=='object')return b;
 const mg=(x0,y0)=>{const r=Object.assign({},x0);for(const k in y0){if(k==='__proto__'||k==='constructor'||k==='prototype')continue;const x=x0[k],y=y0[k];if(x===undefined||x===null)r[k]=y;else if(Array.isArray(x)&&Array.isArray(y))r[k]=[...new Set(x.concat(y))];else if(x&&y&&typeof x==='object'&&typeof y==='object')r[k]=mg(x,y);else if(typeof x==='number'&&typeof y==='number'&&k!=='level')r[k]=Math.max(x,y)}return r};
 const base=(b.max||1)>(a.max||1)?b:a,r=mg(base,base===b?a:b);
 const la=lawnKeys(a.lawnRefunded),lb=lawnKeys(b.lawnRefunded);
 const onlyA=la.filter(k=>!lb.includes(k)),onlyB=lb.filter(k=>!la.includes(k));
 if(la.length||lb.length)r.lawnRefunded=Object.keys(LAWN_REFUNDS).filter(k=>la.includes(k)||lb.includes(k));
 const seenA=lawnKeys(a.lawnRefundSeen),seenB=lawnKeys(b.lawnRefundSeen);
 if(seenA.length||seenB.length)r.lawnRefundSeen=Object.keys(LAWN_REFUNDS).filter(k=>seenA.includes(k)||seenB.includes(k));
 
 // If two offline devices already credited different items, retain both
 // one-time credits under the existing max-balance merge. A stale subset
 // receives no extra credit; normal max-balance semantics remain unchanged.
 if(onlyA.length&&onlyB.length)r.coins=Math.min(1e9,Math.max(endInt(a.coins)+lawnCredit(onlyB),endInt(b.coins)+lawnCredit(onlyA)));
 
 // Newer deliberate exhaust equips win, independent of level progress; retain all
 // owned effects from either device, including when an older client saves.
 if(a.own?.exhaust||b.own?.exhaust||a.exhaustSeq||b.exhaustSeq){
  const ea=exhaustState(a),eb=exhaustState(b),e=eb.seq>ea.seq?eb:ea;
  r.own=Object.assign({},r.own,{exhaust:[...new Set(ea.own.concat(eb.own))]});
  r.eq=Object.assign({},r.eq,{exhaust:e.k});r.exhaustSeq=e.seq;
 }
 // Progress merging must never choose a code independently of its PID.
 // identityStamp records explicit local adoption/rotation, not server proof.
 const validId=o=>typeof o.pid==='string'&&/^[0-9a-f]{32}$/.test(o.pid);
 const stamp=o=>Number.isSafeInteger(o.identityStamp)&&o.identityStamp>=0?o.identityStamp:0;
 const chosen=!validId(a)?b:!validId(b)?a:stamp(b)>stamp(a)?b:a;
 if(validId(chosen)){r.pid=chosen.pid;r.identityStamp=stamp(chosen);if(typeof chosen.pcode==='string')r.pcode=chosen.pcode;else delete r.pcode}
 else{delete r.pid;delete r.pcode;delete r.identityStamp}
 if(typeof r.lbName!=='string')delete r.lbName;

 if(a.mom&&b.mom&&typeof a.mom==='object'&&typeof b.mom==='object'){
  const newer=(+b.mom.pauseSeq||0)>(+a.mom.pauseSeq||0)?b.mom:a.mom;
  r.mom.paused=newer.paused?1:0;r.mom.pauseSeq=Math.max(+a.mom.pauseSeq||0,+b.mom.pauseSeq||0)}
 if(a.bonus&&b.bonus&&typeof a.bonus==='object'&&typeof b.bonus==='object'){
  const newer=(+b.bonus.seq||0)>(+a.bonus.seq||0)?b.bonus:a.bonus;
  r.bonus={lv:newer.lv,amt:newer.amt,seq:Math.max(+a.bonus.seq||0,+b.bonus.seq||0),
   doneSeq:Math.max(+a.bonus.doneSeq||0,+b.bonus.doneSeq||0)}}
 if(a.rel&&b.rel&&a.rel.lv&&b.rel.lv&&typeof a.rel.lv==='object'&&typeof b.rel.lv==='object'){
  r.rel=r.rel&&typeof r.rel==='object'?r.rel:{};r.rel.lv={};
  for(const n of new Set([...Object.keys(a.rel.lv),...Object.keys(b.rel.lv)])){
   const x=a.rel.lv[n],y=b.rel.lv[n];
   if(!x||typeof x!=='object'){r.rel.lv[n]=y;continue}
   if(!y||typeof y!=='object'){r.rel.lv[n]=x;continue}
   const sx=+x.seq||0,sy=+y.seq||0;
   r.rel.lv[n]=sy>sx||(sy===sx&&(+y.f||0)>(+x.f||0))?{...y}:{...x};
   r.rel.lv[n].seq=Math.max(sx,sy)}}
 if(a.mast&&b.mast&&a.mast.best&&b.mast.best&&typeof a.mast.best==='object'&&typeof b.mast.best==='object'){
  r.mast=r.mast&&typeof r.mast==='object'?r.mast:{};r.mast.best={};
  for(const n of new Set([...Object.keys(a.mast.best),...Object.keys(b.mast.best)])){
   const x=a.mast.best[n],y=b.mast.best[n];
   const ok=v=>v&&typeof v==='object'&&isFinite(+v.taps)&&+v.taps>0;
   if(!ok(x)){if(ok(y))r.mast.best[n]={taps:+y.taps,blocked:Math.max(0,+y.blocked||0)};continue}
   if(!ok(y)){r.mast.best[n]={taps:+x.taps,blocked:Math.max(0,+x.blocked||0)};continue}
   const pick=(+y.taps<+x.taps||(+y.taps===+x.taps&&(+y.blocked||0)<(+x.blocked||0)))?y:x;
   r.mast.best[n]={taps:+pick.taps,blocked:Math.max(0,+pick.blocked||0)}}}
 if(a.req&&b.req&&typeof a.req==='object'&&typeof b.req==='object'){
  r.req=r.req&&typeof r.req==='object'?r.req:{};
  const newer=(+b.req.seq||0)>(+a.req.seq||0)?b.req:a.req;
  r.req.cur=newer.cur&&typeof newer.cur==='object'?{...newer.cur}:null;
  r.req.seq=Math.max(+a.req.seq||0,+b.req.seq||0)}
 const sa=+a.symSeq||0,sb=+b.symSeq||0;
 if(sa<1&&sb<1){r.sym=false;r.symSeq=1}
 else{const newer=sb>sa?b:a;r.sym=newer.sym===true;r.symSeq=Math.max(sa,sb)}
 const verCmp=(x,y)=>{const px=String(x||'0').split('.'),py=String(y||'0').split('.');for(let i=0;i<Math.max(px.length,py.length);i++){const d=(+px[i]||0)-(+py[i]||0);if(d)return d}return 0};
 if(a.seenVer||b.seenVer)r.seenVer=verCmp(a.seenVer,b.seenVer)>=0?a.seenVer:b.seenVer;
 const wa=+a.wxSeq||0,wb=+b.wxSeq||0;
 if(wa<1&&wb<1){r.wx=false;r.wxSeq=1}
 else{const newer=wb>wa?b:a;r.wx=newer.wx===true;r.wxSeq=Math.max(wa,wb)}
 {const eff=s=>{const ch=s&&s.ch&&typeof s.ch==='object'?s.ch:{};return Math.max(0,+ch.pull||0)+((+s.pullSeq||0)>=1?0:Math.max(0,+ch.sort||0))};
  r.ch=r.ch&&typeof r.ch==='object'?r.ch:{};r.ch.pull=Math.max(eff(a),eff(b));r.ch.sort=0;r.pullSeq=1;
  if(r.deal&&r.deal.k==='sort')r.deal={...r.deal,k:'pull'}}
 if((a.fork&&typeof a.fork==='object')||(b.fork&&typeof b.fork==='object')){
  const fa=a.fork&&typeof a.fork==='object'?a.fork:{},fb=b.fork&&typeof b.fork==='object'?b.fork:{};
  const newer=(+fb.seq||0)>(+fa.seq||0)?fb:fa,older=newer===fb?fa:fb;
  r.fork={v:1,seeded:1,queue:Math.max(+fa.queue||0,+fb.queue||0),
   seq:Math.max(+fa.seq||0,+fb.seq||0),carry:newer.carry||null,
   pending:newer.pending&&typeof newer.pending==='object'?{...newer.pending}:null,
   choices:{...(older.choices||{}),...(newer.choices||{})},
   visited:{...(fa.visited||{}),...(fb.visited||{})}};
  if(r.fork.pending&&r.fork.choices[+r.fork.pending.after+1])r.fork.pending=null}
 if((a.endless&&typeof a.endless==='object')||(b.endless&&typeof b.endless==='object')){
  const ea=a.endless&&typeof a.endless==='object'?a.endless:{},eb=b.endless&&typeof b.endless==='object'?b.endless:{};
  const ba=endBestClean(ea.best),bb=endBestClean(eb.best);
  const pick=bb.score>ba.score||(bb.score===ba.score&&(bb.cars>ba.cars||(bb.cars===ba.cars&&bb.lv>ba.lv)))?bb:ba;
  r.endless={best:pick,runs:Math.max(endInt(ea.runs),endInt(eb.runs)),lastAt:Math.max(endInt(ea.lastAt),endInt(eb.lastAt))}}
 if((+a.stkAt||0)!==(+b.stkAt||0)){const newerS=(+b.stkAt||0)>(+a.stkAt||0)?b:a;r.stkCur=Math.max(0,+newerS.stkCur||0);r.stkRisk=Math.max(0,Math.floor(+newerS.stkRisk||0))}
 if(typeof a.wkKey==='string'&&typeof b.wkKey==='string'&&a.wkKey&&b.wkKey&&a.wkKey!==b.wkKey){
  const newerW=b.wkKey>a.wkKey?b:a;r.wkKey=newerW.wkKey;r.wkN=Math.max(0,+newerW.wkN||0)}
 if(r.flair&&typeof r.flair==='object'){
  const owned=new Set(Array.isArray(r.flair.badges)?r.flair.badges:[]);
  const okEq=v=>typeof v==='string'&&(owned.has(v)||v==='prism');
  const altF=base===b?a.flair:b.flair,altEq=altF&&typeof altF==='object'?altF.badgeEq:null;
  r.flair.badgeEq=okEq(r.flair.badgeEq)?r.flair.badgeEq:okEq(altEq)?altEq:null;
  const ownedC=new Set(Array.isArray(r.flair.colors)?r.flair.colors:[]);
  const okCEq=v=>typeof v==='string'&&(ownedC.has(v)||v==='prism');
  const altCEq=altF&&typeof altF==='object'?altF.colorEq:null;
  r.flair.colorEq=okCEq(r.flair.colorEq)?r.flair.colorEq:okCEq(altCEq)?altCEq:null;
  const ownedN=new Set(Array.isArray(r.flair.banners)?r.flair.banners:[]);
  const okNEq=v=>typeof v==='string'&&(ownedN.has(v)||v==='aurora');
  const altNEq=altF&&typeof altF==='object'?altF.bannerEq:null;
  r.flair.bannerEq=okNEq(r.flair.bannerEq)?r.flair.bannerEq:okNEq(altNEq)?altNEq:null;
  const ownedB=new Set(Array.isArray(r.flair.borders)?r.flair.borders:[]);
  const okBEq=v=>typeof v==='string'&&(ownedB.has(v)||v==='halo');
  const altBEq=altF&&typeof altF==='object'?altF.borderEq:null;
  r.flair.borderEq=okBEq(r.flair.borderEq)?r.flair.borderEq:okBEq(altBEq)?altBEq:null}
 // Analytics queue: the array union above cannot see that two copies of an
 // event are the same, so keep one per id and the newest 500, as anaQueue does.
 // Without this, two tabs writing in turn grew the queue without bound.
 if(Array.isArray(r.anaQ)){const seen=new Set(),q=[];for(const e of r.anaQ){if(e&&typeof e==='object'&&typeof e.u==='string'){if(seen.has(e.u))continue;seen.add(e.u)}q.push(e)}r.anaQ=q.slice(-500)}
 if(Array.isArray(r.anaSent))r.anaSent=r.anaSent.filter(x=>typeof x==='string').slice(-2000);
 refundRetiredLawns(r);return r}
function readJSON(raw,tag){if(!raw)return null;try{const o=JSON.parse(raw);return o&&typeof o==='object'?o:null}catch(e){
 try{window.__p2saveBad=(window.__p2saveBad||[]).concat(tag)}catch(e2){}
 try{localStorage.setItem('parkle2.unreadable.'+tag+'.'+Date.now(),raw)}catch(e2){}return null}}
let loaded=null,saveLastJSON=null,saveLastNative=null,saveImportPending=false;
try{saveLastJSON=localStorage.getItem('parkle2');loaded=readJSON(saveLastJSON,'main')}catch(e){}
try{const im=localStorage.getItem('parkle2.import');if(im){loaded=mergeSave(loaded,readJSON(im,'import'));saveImportPending=true}}catch(e){}
try{if(NATIVE&&NATIVE.getSave){saveLastNative=NATIVE.getSave();loaded=mergeSave(loaded,readJSON(saveLastNative,'app'))}}catch(e){}
try{const pv=readJSON(localStorage.getItem('parkle2.prev'),'prev');
 if(pv&&(!loaded||(pv.max||1)>(loaded.max||1)||(pv.updatedAt||0)>(loaded.updatedAt||0)||
   Object.keys(pv.won||{}).length>Object.keys(loaded.won||{}).length))loaded=mergeSave(loaded,pv)}catch(e){}
if(loaded)save=Object.assign(save,loaded);
try{if(typeof bootSet==='function')bootSet(58,'Loading progress…')}catch(e){}
try{if(NATIVE&&NATIVE.getSb&&!localStorage.getItem('parkle2.sb')){const sb=NATIVE.getSb();if(sb)localStorage.setItem('parkle2.sb',sb)}}catch(e){}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
save.v=Math.max(save.v||0,SAVE_V);
if(!(+save.symSeq>=1)){save.sym=false;save.symSeq=1}
if(!(+save.wxSeq>=1)){save.wx=false;save.wxSeq=1}
function recInit(){save.rec=save.rec&&typeof save.rec==='object'&&!Array.isArray(save.rec)?save.rec:{};
 for(const k of['crashes','staleReloads','recoveries','stuck','bootFails','saveRecovered'])save.rec[k]=Math.max(0,+save.rec[k]||0);
 return save.rec}
recInit();
function weekKey(d){d=d||new Date();const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()),day=(x.getDay()+6)%7;x.setDate(x.getDate()-day);
 return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function stkInit(){
 const cap=v=>Math.max(0,Math.min(100000,Math.floor(+v||0)));
 save.stkCur=cap(save.stkCur);save.stkBest=Math.max(cap(save.stkBest),save.stkCur);
 save.stkRisk=cap(save.stkRisk);
 save.stkRuleSeen=save.stkRuleSeen?1:0;
 save.stkRestore1=save.stkRestore1?1:0;
 save.stkAt=Math.max(0,Math.floor(+save.stkAt||0));if(save.stkAt>Date.now()+60000)save.stkAt=Date.now();
 save.wkN=cap(save.wkN);
 if(typeof save.wkKey!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(save.wkKey))save.wkKey='';
 return save}
stkInit();
// A frontier level left on the line (stkRisk) when the game was closed was
// given up: resolve the streak to 0 during load. No toast; the flame HUD
// simply shows 0.
if(+save.stkRisk||0){save.stkRisk=0;save.stkCur=0;try{persistLocal()}catch(e){}}
function flairInit(){
 const f=save.flair&&typeof save.flair==='object'&&!Array.isArray(save.flair)?save.flair:{};
 const cleanList=v=>{const seen=new Set(),out=[];
  if(Array.isArray(v))for(const k of v){if(typeof k==='string'&&k.length<=24&&!seen.has(k)){seen.add(k);out.push(k)}if(out.length>=32)break}
  return out};
 const bd=cleanList(f.badges),cl=cleanList(f.colors),bn=cleanList(f.banners);
 const bdSet=new Set(bd),clSet=new Set(cl),bnSet=new Set(bn);
 let eq=typeof f.badgeEq==='string'&&f.badgeEq.length<=24?f.badgeEq:null;
 if(eq&&eq!=='prism'&&!bdSet.has(eq))eq=null;
 let ceq=typeof f.colorEq==='string'&&f.colorEq.length<=24?f.colorEq:null;
 if(ceq&&ceq!=='prism'&&!clSet.has(ceq))ceq=null;
 let beq=typeof f.bannerEq==='string'&&f.bannerEq.length<=24?f.bannerEq:null;
 if(beq&&beq!=='aurora'&&!bnSet.has(beq))beq=null;
 const borders=cleanList(f.borders).filter(k=>k!=='halo'),borderEq=f.borderEq==='halo'||borders.includes(f.borderEq)?f.borderEq:null;
 save.flair={borders,borderEq,badges:bd,badgeEq:eq,colors:cl,colorEq:ceq,banners:bn,bannerEq:beq};return save.flair}
flairInit();
(function sanitizeSave(){
 const int=(v,lo,hi,d)=>{v=Math.floor(+v);return isFinite(v)?Math.max(lo,Math.min(hi,v)):d};
 save.max=int(save.max,1,100000,1);save.level=int(save.level,1,100000,save.max);
 save.coins=int(save.coins,0,1e9,0);
 if(!save.ch||typeof save.ch!=='object'||Array.isArray(save.ch))save.ch={};
 for(const k in save.ch)save.ch[k]=int(save.ch[k],0,9999,0);
 if(save.won&&typeof save.won!=='object')save.won=null;
 if(save.own&&typeof save.own!=='object')save.own=null;
 if(save.eq&&typeof save.eq!=='object')save.eq=null;
})();
try{if(loaded&&(window.__p2saveBad||[]).includes('main')){window.__p2recovered=1;save.rec.saveRecovered++}}catch(e){}
save.ch=save.ch||{};
if(!(+save.pullSeq>=1)){const srt=Math.max(0,+save.ch.sort||0);if(srt>0){save.ch.pull=Math.max(0,+save.ch.pull||0)+srt;save.ch.sort=0}save.pullSeq=1;
 if(save.deal&&save.deal.k==='sort')save.deal.k='pull'}
if(save.spin==='2026-12-29'&&!(+save.spinReset>=1)){save.spin='2026-12-28';save.spinReset=1}
save.own=Object.assign({style:['classic'],hat:['none'],theme:['meadow']},save.own||{});save.eq=Object.assign({style:'classic',hat:'none',theme:'meadow'},save.eq||{});save.trip=save.trip||0;initExhaust(save);
const lawnBootMigration=refundRetiredLawns(save);
function momInit(){
 const oldTrip=Math.max(0,Math.min(4,+save.trip||0));
 save.mom=save.mom&&typeof save.mom==='object'&&!Array.isArray(save.mom)?save.mom:{};
 const M=save.mom;
 for(const k of['count','total','paidThrough','paused','pauseSeq'])M[k]=Math.max(0,+M[k]||0);
 M.pending=M.pending&&typeof M.pending==='object'&&!Array.isArray(M.pending)?M.pending:{};
 if(M.count<oldTrip){M.count=oldTrip;M.paidThrough=Math.max(M.paidThrough,oldTrip)}
 M.total=Math.max(M.total,M.count);M.paused=M.paused?1:0;
 save.trip=M.count%5;
 save.route=save.route&&typeof save.route==='object'&&!Array.isArray(save.route)?save.route:{};
 save.route.claims=save.route.claims&&typeof save.route.claims==='object'&&!Array.isArray(save.route.claims)?save.route.claims:{};
 return M;
}
momInit();
function relInit(){
 save.rel=save.rel&&typeof save.rel==='object'&&!Array.isArray(save.rel)?save.rel:{};
 for(const k of['lv','scenic','bay'])save.rel[k]=save.rel[k]&&typeof save.rel[k]==='object'&&!Array.isArray(save.rel[k])?save.rel[k]:{};
 return save.rel;
}
function relRecord(n,create){
 const R=relInit();let r=R.lv[n];
 if(!r||typeof r!=='object'||Array.isArray(r)){if(!create)return{f:0,seq:0,dseq:0,oseq:0};r=R.lv[n]={f:0,seq:0,dseq:0,oseq:0}}
 for(const k of['f','seq','dseq','oseq'])r[k]=Math.max(0,+r[k]||0);
 return r;
}
function mastInit(){
 save.mast=save.mast&&typeof save.mast==='object'&&!Array.isArray(save.mast)?save.mast:{};
 for(const k of['best','star','sets'])save.mast[k]=save.mast[k]&&typeof save.mast[k]==='object'&&!Array.isArray(save.mast[k])?save.mast[k]:{};
 return save.mast;
}
relInit();mastInit();
function reqInit(){
 save.req=save.req&&typeof save.req==='object'&&!Array.isArray(save.req)?save.req:{};
 for(const k of['parts','done','seen'])save.req[k]=save.req[k]&&typeof save.req[k]==='object'&&!Array.isArray(save.req[k])?save.req[k]:{};
 save.req.seq=Math.max(0,+save.req.seq||0);
 const c=save.req.cur;
 save.req.cur=c&&typeof c==='object'&&+c.start>=41&&(c.part===1||c.part===2)?{start:+c.start,part:c.part}:null;
 return save.req;
}
reqInit();endInit();
if(!save.won){save.won={};for(let i=1;i<(save.max||1);i++)save.won[i]=1} // which levels were beaten, so the level list can show it
let saveFailToasted=false;
function persist(){if((typeof window!=='undefined'&&window.__p2fatalStop))return{main:false,prev:null,native:null,recovered:false};save.updatedAt=Date.now();const r=writeSave();
 if(!r.main&&!r.native&&!saveFailToasted){saveFailToasted=true;
  try{if(typeof toast==='function')toast("⚠️ Couldn't save",2200)}catch(e){}}
 try{cloudPush()}catch(e){}return r}
function writeSave(){
 if((typeof window!=='undefined'&&window.__p2fatalStop))return{main:false,prev:null,native:null,recovered:false};
 try{const cur0=localStorage.getItem('parkle2');
  if(cur0&&cur0!==saveLastJSON){const o=readJSON(cur0,'main');if(o)save=mergeSave(save,o)}}catch(e){}
 try{if(NATIVE&&NATIVE.getSave){const nv=NATIVE.getSave();
  if(nv&&nv!==saveLastNative&&nv!==saveLastJSON){const o=readJSON(nv,'app');if(o)save=mergeSave(save,o)}}}catch(e){}
 refundRetiredLawns(save);
 let j;try{j=JSON.stringify(save)}catch(e){return{main:false,prev:null,native:null,recovered:false}}
 const r={main:false,prev:null,native:null,recovered:false};let cur=null,curOk=false;
 try{cur=localStorage.getItem('parkle2')}catch(e){}
 try{const o=cur&&JSON.parse(cur);curOk=!!(o&&typeof o==='object')}catch(e){}
 if(curOk&&cur!==j){try{localStorage.setItem('parkle2.prev',cur);r.prev=true}catch(e){r.prev=false}}
 try{localStorage.setItem('parkle2',j);r.main=true}catch(e){}
 try{if(NATIVE&&NATIVE.putSave){const ack=NATIVE.putSave(j);r.native=ack!==false}}catch(e){r.native=false}
 if(!r.main){
  if(curOk){try{localStorage.removeItem('parkle2.prev')}catch(e){}
   try{localStorage.setItem('parkle2',j);r.main=true;r.recovered=true}catch(e){}}}
 if(r.main)saveLastJSON=j;
 if(r.native)saveLastNative=j;
 if((r.main||r.native)&&saveImportPending){saveImportPending=false;
  try{localStorage.removeItem('parkle2.import')}catch(e){}}
 refreshPlayLabel(); // merge-on-write may have raised the frontier
 return r}
// Reconcile the migrated local/native copies before the player can spend
// refunded coins. A retry after storage failure still has the same ledger.
if(lawnBootMigration.changed||lawnKeys(save.lawnRefunded).length&&(()=>{
 try{const main=JSON.parse(saveLastJSON||'{}');return lawnKeys(main.lawnRefunded).length!==lawnKeys(save.lawnRefunded).length||main.eq?.theme!=='meadow'}catch(e){return true}
})()){save.updatedAt=Date.now();writeSave()}
try{window.addEventListener('storage',e=>{
 if(!e||e.key!=='parkle2'||!e.newValue||e.newValue===saveLastJSON)return;
 const o=readJSON(e.newValue,'main');if(!o)return;
 save=mergeSave(save,o);saveLastJSON=e.newValue;refreshPlayLabel();
 try{if(typeof updateBar==='function')updateBar()}catch(err){}
 try{if(typeof updateNewsBadge==='function')updateNewsBadge()}catch(err){}
})}catch(e){}

// ===== analytics queue (Dec 29, 2026: economy + identity build) =====
save.ana=save.ana&&typeof save.ana==='object'?save.ana:{};save.ana.lv=save.ana.lv||{};save.anaQ=Array.isArray(save.anaQ)?save.anaQ.slice(-500):[];
// Events queued by builds before Jan 1, 2027 have no id. Give each one an id
// made from its place and content, so every tab or app copy that loads the same
// save names it the same way, and mark the save (anaLegacy) so an id-less
// event that arrives later from an old copy is dropped at upload, not resent.
function anaLegacyId(e,i){let h=5381;const t=JSON.stringify(e);for(let j=0;j<t.length;j++)h=((h*33)^t.charCodeAt(j))>>>0;return 'L'+i+'-'+h.toString(16)}
try{if(!(+save.anaLegacy>0)){save.anaQ=save.anaQ.map((e,i)=>e&&typeof e==='object'&&typeof e.u!=='string'?Object.assign({},e,{u:anaLegacyId(e,i)}):e);save.anaLegacy=1}}catch(e){}
// Each queued event carries a random id (u) so copies merged back from another tab, the app copy or a backup are recognized and sent once.
function anaEid(){let h='';try{const b=new Uint8Array(8);crypto.getRandomValues(b);for(const x of b)h+=x.toString(16).padStart(2,'0')}catch(e){for(let i=0;i<16;i++)h+=Math.floor(Math.random()*16).toString(16)}return h}
function anaQueue(level,event,booster,moves,sec,x){if((typeof window!=='undefined'&&window.__p2fatalStop))return;if(typeof END!=='undefined'&&END.on)return;try{const e={level,event,booster:booster||null,version:(typeof NOTES!=='undefined'&&NOTES[0])?NOTES[0].version:'2.6',moves:moves||0,sec:Math.round(sec||0),u:anaEid()};
 try{const pid=typeof playerKey==='function'?playerKey():(save.pid||null);if(pid)e.pid=pid}catch(err){}
 if(x){if(x.amt!==undefined&&x.amt!==null)e.amount=Math.round(+x.amt||0);if(x.id&&save.lbName)e.pname=save.lbName}
 save.anaQ.push(e);if(save.anaQ.length>500)save.anaQ=save.anaQ.slice(-500);if((event==='win'||event==='dead_end'||event==='session')&&typeof anaFlush==='function')setTimeout(anaFlush,1500)}catch(e){}}
function anaEco(level,event,key,amt){anaQueue(level,event,key,0,0,{amt:amt||0,id:1})}

// ===== player environment probe + error capture (Dec 30, 2026) =====
function envParseUA(ua){const out={model:null,os:null,browser:null};if(typeof ua!=='string'||!ua)return out;
 try{const and=/Android\s+([\d.]+)/.exec(ua);
  if(and){out.os='Android '+and[1];const m=/;\s*([^;)]+?)\s+Build\//.exec(ua.slice(ua.indexOf(and[0])+and[0].length));if(m)out.model=m[1].trim()||null}
  else if(/iPhone|iPad|iPod/.test(ua)){const v=/OS (\d+)_(\d+)/.exec(ua);out.os=(/iPad/.test(ua)?'iPadOS':'iOS')+(v?' '+v[1]+'.'+v[2]:'');out.model=/iPad/.test(ua)?'iPad':'iPhone'}
  else if(/Windows NT ([\d.]+)/.test(ua))out.os='Windows '+RegExp.$1;
  else if(/Mac OS X ([\d_]+)/.test(ua))out.os='macOS '+RegExp.$1.replace(/_/g,'.');
  else if(/Linux/.test(ua))out.os='Linux';
  const btok=(re,nm)=>{const m=re.exec(ua);return m?nm+' '+m[1]:null};
  out.browser=btok(/SamsungBrowser\/([\d.]+)/,'Samsung Internet')||btok(/EdgA\/([\d.]+)/,'Edge')||btok(/Edg\/([\d.]+)/,'Edge')||btok(/CriOS\/([\d.]+)/,'Chrome')||btok(/Chrome\/([\d.]+)/,'Chrome')||btok(/FxiOS\/([\d.]+)/,'Firefox')||btok(/Firefox\/([\d.]+)/,'Firefox')||btok(/Version\/([\d.]+).*Safari\//,'Safari')||(/Safari\//.test(ua)?'Safari':null);
 }catch(e){}
 return out}
function envSrcOf(ref){ // arrival classification, host only (design §3)
 if(!ref||typeof ref!=='string')return{src:'direct',host:null};
 const m=/^[a-z][a-z0-9+.-]*:\/\/([^/?#:]+)/i.exec(ref.trim()); // host parsed by hand: no URL constructor dependency
 if(!m)return{src:'other',host:null};
 const host=m[1].toLowerCase().replace(/^www\./,'');
 if(/(^|\.)google\./.test(host)||host==='bing.com'||host==='duckduckgo.com'||/(^|\.)yahoo\./.test(host))return{src:'search',host};
 if(/(^|\.)facebook\.com$/.test(host)||host==='instagram.com'||/(^|\.)threads\./.test(host)||host==='x.com'||host==='t.co'||/(^|\.)tiktok\.com$/.test(host))return{src:'social',host};
 return{src:'other',host}}
let envCache=null;
function envProbe(){if(envCache)return envCache;const p={model:null,os:null,browser:null,app:null,lang:null,tz:null,src:'direct',ref_host:null,screen:null};
 try{const ua=(typeof navigator!=='undefined'&&navigator.userAgent)||'';const u=envParseUA(ua);p.model=u.model;p.os=u.os;p.browser=u.browser}catch(e){}
 try{p.app=(typeof NATIVE!=='undefined'&&!!(NATIVE&&NATIVE.getSave))||!!(typeof window!=='undefined'&&window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)}catch(e){}
 try{p.lang=(typeof navigator!=='undefined'&&navigator.language)||null}catch(e){}
 try{const t=Intl.DateTimeFormat().resolvedOptions().timeZone;if(t)p.tz=String(t)}catch(e){}
 try{const s=(typeof screen!=='undefined'?screen:null),w=(typeof window!=='undefined'?window:null);
  if(s&&(s.width||s.height))p.screen=(s.width||0)+'x'+(s.height||0)+'@'+((w&&w.devicePixelRatio)||1)+(w&&w.innerWidth?' vp'+w.innerWidth+'x'+w.innerHeight:'')}catch(e){}
 try{const r=envSrcOf(typeof document!=='undefined'?document.referrer:'');p.src=r.src;p.ref_host=r.host}catch(e){}
 envCache=p;return p}
const ERR_MAX=5,ERR_BOOSTER_MAX=40;let errSeen={};
// Owner-only crash detail (J, Jan 1, 2027): a sanitized error message rides
// in the analytics row's booster column after the class, as 'class|message'.
// The combined booster is capped at 40 chars because the PR #218 ingest RPC
// (parkle2_ana_ingest) rejects error boosters over its ^[a-z0-9_+:-]{1,40}$
// rule and any booster over 64 chars; the class alone always fits. The
// message renders ONLY on the owner-gated Data page (player detail); no
// player-facing surface ever shows it, and recovery copy is unchanged.
function sanitizeErrMsg(raw){try{let s=String(raw||'').split(/\r?\n/)[0];
 s=s.replace(/[a-z][a-z0-9+.-]*:\/\/\S+/gi,'').replace(/\bwww\.\S+/gi,'');
 s=s.replace(/[0-9a-fA-F]{16,}/g,'').replace(/[A-Za-z0-9+/=_-]{24,}/g,'');
 s=s.replace(/\s+/g,' ').trim();return s}catch(e){return ''}}
function anaError(label,rawMsg,lv){try{if(typeof rawMsg==='number'){lv=rawMsg;rawMsg=null}if(!/^[a-z0-9_+:-]{1,40}$/.test(label))label='js:other';const msg=sanitizeErrMsg(rawMsg);let booster=label;if(msg)booster=(label+'|'+msg).slice(0,ERR_BOOSTER_MAX);if(booster.length<=label.length||booster.endsWith('|'))booster=label;if(errSeen[booster])return;if(Object.keys(errSeen).length>=ERR_MAX)return;errSeen[booster]=1;lv=Math.floor(+lv||0);anaQueue(lv>0&&lv<=1000?lv:0,'error',booster,0,0)}catch(e){}}
function errClass(e){try{const n=e&&(e.name||(e.constructor&&e.constructor.name));if(n==='TypeError')return'js:typeerror';if(n==='RangeError')return'js:rangeerror';if(n==='ReferenceError')return'js:referenceerror';if(n==='SyntaxError')return'js:syntaxerror'}catch(x){}return'js:other'}
try{if(typeof window!=='undefined'&&window.addEventListener){
 window.addEventListener('error',ev=>{try{anaError(errClass(ev&&ev.error),ev&&(ev.message||(ev.error&&ev.error.message)))}catch(e){}});
 window.addEventListener('unhandledrejection',ev=>{try{const r=ev&&ev.reason;anaError('promise:unhandled',r&&(r.message||String(r)))}catch(e){}})}}catch(e){}
// Boot-stage deaths (best-effort): if the previous boot never finished on
// this same build and its crash record (parkle2.crash, written by the first
// script) has not been reported yet, report it once as js:boot with the
// recorded message. Skipped while a fatal-guard report is pending: that
// path reports the same incident itself, with the message attached.
try{const pb=typeof window!=='undefined'?window.__p2prevBoot:null,cb=(typeof window!=='undefined'&&window.__p2build)||null;
 const fatalPend=(()=>{try{return!!(typeof window!=='undefined'&&window.__p2fatalPending&&window.__p2fatalPending())}catch(e){return false}})();
 if(pb&&!pb.ok&&cb&&pb.build===cb&&!fatalPend){let cr=null,rep=0;try{cr=JSON.parse(localStorage.getItem('parkle2.crash')||'null')}catch(e){}
  try{rep=+localStorage.getItem('parkle2.crashRep')||0}catch(e){}
  if(cr&&+cr.at>rep){anaError('js:boot',cr.raw||null);try{localStorage.setItem('parkle2.crashRep',String(+cr.at||Date.now()))}catch(e){}}}}catch(e){}
// ===== crash marker (Jan 1, 2027: count only real crashes) =====
// 'parkle2.open' holds {st,at,lv} for the sitting that is open: st 'fg' while the
// game is on screen, 'bg' once it went to the background, 'nav' just before a
// planned reload. A clean close (pagehide) removes it. Android often skips
// pagehide when an app is swiped away or closed by the system in the background,
// so a sitting left at 'bg' is a normal close, not a crash. Only a sitting that
// ended while the game was on screen ('fg') is reported, as crash:onscreen.
// Older builds wrote '1' (no state): treated as unknown and not reported.
function crashLv(){try{return(anaRun&&!anaRun.done&&anaRun.n>0&&anaRun.n<=1000)?Math.floor(anaRun.n):0}catch(e){return 0}}
function crashHidden(){try{return typeof document!=='undefined'&&!!document.hidden}catch(e){return false}}
function crashSet(st){try{localStorage.setItem('parkle2.open',JSON.stringify({st,at:Date.now(),lv:crashLv()}))}catch(e){}}
function crashMark(){crashSet(crashHidden()?'bg':'fg')}
function crashClear(){try{localStorage.removeItem('parkle2.open')}catch(e){}}
function crashRead(){try{const r=localStorage.getItem('parkle2.open');if(!r)return null;if(r==='1')return{st:'old'};const o=JSON.parse(r);return(o&&typeof o==='object'&&typeof o.st==='string')?o:{st:'old'}}catch(e){return{st:'old'}}}
function crashWasOpen(){return!!crashRead()}
function crashTouch(){if(crashRead())crashMark()} // refresh state and level; never reopens a closed sitting
function crashPlanned(){if(crashRead())crashSet('nav')} // a reload the game itself asked for
function crashVerdict(m){return(m&&m.st==='fg')?'crash:onscreen':null}
try{if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('visibilitychange',crashTouch);
 if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('pageshow',ev=>{if(ev&&ev.persisted)crashMark()})}catch(e){}

const LOOP_ROLES=['discover','play','twist','buildup','relief','finale','gate','other'];
function loopRole(n){if(n<41)return'other';if(n%10===0)return'gate';if(n<=60)return['discover','play','twist','buildup','finale'][(n-41)%5];return['discover','play','twist','relief','finale'][(n-61)%5]}
function loopInit(){
 save.loop=save.loop&&typeof save.loop==='object'&&!Array.isArray(save.loop)?save.loop:{};
 const L=save.loop;
 for(const k of['wins','next','quit','winSeq','nextSeq','quitSeq','pendingLevel','pendingAt','routeOpens','landmarkWins','checkpointClaims','gateClaims','momentumWins','momentumPauses','choiceClaims'])L[k]=Math.max(0,+L[k]||0);
 L.pendingRole=typeof L.pendingRole==='string'?L.pendingRole:'';
 L.buckets=L.buckets&&typeof L.buckets==='object'?L.buckets:{};
 for(const k of['lt2','2to5','5to15','15to60','gt60'])L.buckets[k]=Math.max(0,+L.buckets[k]||0);
 L.roles=L.roles&&typeof L.roles==='object'?L.roles:{};
 for(const r of LOOP_ROLES){L.roles[r]=L.roles[r]&&typeof L.roles[r]==='object'?L.roles[r]:{};
  for(const k of['starts','wins','fails','restarts'])L.roles[r][k]=Math.max(0,+L.roles[r][k]||0)}
 L.objectives=L.objectives&&typeof L.objectives==='object'&&!Array.isArray(L.objectives)?L.objectives:{};
 const O=L.objectives;
 O.families=O.families&&typeof O.families==='object'?O.families:{};
 O.roles=O.roles&&typeof O.roles==='object'?O.roles:{};
 for(const bucket of[O.families,O.roles])for(const k in bucket){
  bucket[k]=bucket[k]&&typeof bucket[k]==='object'?bucket[k]:{};
  for(const f of['starts','wins','complete','near'])bucket[k][f]=Math.max(0,+bucket[k][f]||0)}
 O.setRewards=Math.max(0,+O.setRewards||0);
 L.relief=L.relief&&typeof L.relief==='object'&&!Array.isArray(L.relief)?L.relief:{};
 for(const k of['offers','dismiss','bay','hint','scenic','restart','retry','quitProxy','hintDead','hintUnknown','winsBay','winsScenic','winsHint','pendingLevel','pendingSeq','answeredSeq'])
  L.relief[k]=Math.max(0,+L.relief[k]||0);
 L.mastery=L.mastery&&typeof L.mastery==='object'&&!Array.isArray(L.mastery)?L.mastery:{};
 L.mastery.roles=L.mastery.roles&&typeof L.mastery.roles==='object'?L.mastery.roles:{};
 for(const r of LOOP_ROLES){L.mastery.roles[r]=L.mastery.roles[r]&&typeof L.mastery.roles[r]==='object'?L.mastery.roles[r]:{};
  for(const k of['starts','wins','stars','best'])L.mastery.roles[r][k]=Math.max(0,+L.mastery.roles[r][k]||0)}
 L.mastery.setRewards=Math.max(0,+L.mastery.setRewards||0);
 L.requests=L.requests&&typeof L.requests==='object'&&!Array.isArray(L.requests)?L.requests:{};
 for(const k of['starts','part1','part2','complete','missed'])L.requests[k]=Math.max(0,+L.requests[k]||0);
 L.requests.families=L.requests.families&&typeof L.requests.families==='object'?L.requests.families:{};
 for(const k in L.requests.families){const f=L.requests.families[k]=L.requests.families[k]&&typeof L.requests.families[k]==='object'?L.requests.families[k]:{};
  for(const x of['starts','complete'])f[x]=Math.max(0,+f[x]||0)}
 return L;
}
function loopBoot(){const L=loopInit(),unresolved=L.winSeq-L.nextSeq-L.quitSeq;
 if(unresolved>0){L.quit+=unresolved;L.quitSeq+=unresolved;L.pendingLevel=0;L.pendingAt=0;L.pendingRole=''}
 const R=L.relief;
 if(R.pendingSeq>R.answeredSeq){R.quitProxy++;R.answeredSeq=R.pendingSeq;R.pendingLevel=0}
 return L}
loopBoot();
function loopStart(n){try{loopInit().roles[loopRole(n)].starts++}catch(e){}}
function loopRestart(n){try{loopInit().roles[loopRole(n)].restarts++}catch(e){}}
function loopEnd(n,kind){try{const r=loopInit().roles[loopRole(n)];if(kind==='win')r.wins++;else r.fails++}catch(e){}}
function loopWin(n){try{const L=loopInit();L.wins++;L.winSeq++;L.pendingLevel=n;L.pendingAt=Date.now();L.pendingRole=loopRole(n)}catch(e){}}
function loopNext(ms){try{const L=loopInit();if(L.winSeq<=L.nextSeq+L.quitSeq)return;
 L.next++;L.nextSeq=L.winSeq-L.quitSeq;
 const sec=Math.max(0,(+ms||0)/1000),k=sec<2?'lt2':sec<5?'2to5':sec<15?'5to15':sec<60?'15to60':'gt60';
 L.buckets[k]++;L.pendingLevel=0;L.pendingAt=0;L.pendingRole=''}catch(e){}}
function loopEvent(k,amt){try{const L=loopInit();if(k in L)L[k]+=amt||1}catch(e){}}
function loopObjective(obj,kind){try{if(!obj)return;const O=loopInit().objectives;
 const fam=O.families[obj.family]=O.families[obj.family]||{starts:0,wins:0,complete:0,near:0};
 const role=O.roles[obj.role]=O.roles[obj.role]||{starts:0,wins:0,complete:0,near:0};
 if(kind==='start'){fam.starts++;role.starts++}
 else if(kind==='win'){fam.wins++;role.wins++}
 else if(kind==='complete'){fam.complete++;role.complete++}
 else if(kind==='near'){fam.near++;role.near++}
 else if(kind==='set')O.setRewards++;
 }catch(e){}}
function loopRelief(kind,level,seq){try{const R=loopInit().relief;
 if(kind==='offer'){R.offers++;R.pendingLevel=level||0;R.pendingSeq=Math.max(R.pendingSeq,+seq||0)}
 else if(kind in R){R[kind]++;if(['dismiss','bay','hint','scenic','restart'].includes(kind)){
   R.answeredSeq=Math.max(R.answeredSeq,R.pendingSeq);R.pendingLevel=0;
   if(kind!=='dismiss')R.retry++}}
 }catch(e){}}
function loopMastery(n,kind){try{const M=loopInit().mastery;
 if(kind==='set'){M.setRewards++;return}
 const r=M.roles[loopRole(n)];if(r&&kind in r)r[kind]++;
 }catch(e){}}
function loopRequest(kind,family){try{const R=loopInit().requests;
 if(kind in R)R[kind]++;
 if(family&&(kind==='starts'||kind==='complete')){
  const f=R.families[family]=R.families[family]||{starts:0,complete:0};f[kind]++}
 }catch(e){}}
function loopExport(){const L=loopInit(),roles={};
 for(const r of LOOP_ROLES){const x=L.roles[r];roles[r]={...x,winRate:x.starts?+(x.wins/x.starts).toFixed(3):0}}
 return{wins:L.wins,next:L.next,winToNext:L.wins?+(L.next/L.wins).toFixed(3):0,quitAfterWin:L.quit,
  pending:L.winSeq>L.nextSeq+L.quitSeq?{level:L.pendingLevel,role:L.pendingRole}:null,
  nextTapBuckets:{...L.buckets},roles,
  route:{opens:L.routeOpens,landmarkWins:L.landmarkWins,checkpointClaims:L.checkpointClaims,gateClaims:L.gateClaims},
  momentum:{wins:L.momentumWins,pauses:L.momentumPauses,choiceClaims:L.choiceClaims,count:momInit().count,paused:!!momInit().paused},
  objectives:JSON.parse(JSON.stringify(L.objectives)),
  relief:JSON.parse(JSON.stringify(L.relief)),
  mastery:JSON.parse(JSON.stringify(L.mastery)),
  requests:JSON.parse(JSON.stringify(L.requests))};
}

let anaRun=null;
function anaL(n){const L=save.ana.lv[n]=save.ana.lv[n]||{};for(const k of['starts','wins','fails','dead','restarts','rescues','unlocks','moves','winMoves','sec','winSec','winClean','winBoost'])L[k]=L[k]||0;L.boost=L.boost||{};L.boostWin=L.boostWin||{};return L}
function anaStart(n){if(typeof END!=='undefined'&&END.on)return;try{if(anaRun&&!anaRun.done&&anaRun.moves>0){anaL(anaRun.n).restarts++;loopRestart(anaRun.n);anaQueue(anaRun.n,'restart',null,anaRun.moves,0)}anaL(n).starts++;loopStart(n);anaQueue(n,'start');anaRun={n,moves:0,boost:{},done:false};try{crashTouch()}catch(e){}if(typeof sessCount==='function')sessCount('start');persist()}catch(e){}}
function anaMove(){if(typeof END!=='undefined'&&END.on)return;try{if(anaRun&&!anaRun.done){anaRun.moves++;anaL(anaRun.n).moves++}}catch(e){}}
function anaBoost(k){if(typeof END!=='undefined'&&END.on)return;try{if(anaRun&&!anaRun.done){anaRun.boost[k]=(anaRun.boost[k]||0)+1;const L=anaL(anaRun.n);L.boost[k]=(L.boost[k]||0)+1;anaQueue(anaRun.n,'booster',k,anaRun.moves,0,{id:1});persist()}}catch(e){}}
function anaRescue(){if(typeof END!=='undefined'&&END.on)return;try{if(anaRun){anaL(anaRun.n).rescues++;anaRun.boost.rescue=(anaRun.boost.rescue||0)+1;anaQueue(anaRun.n,'rescue');persist()}}catch(e){}}
function anaUnlock(){if(typeof END!=='undefined'&&END.on)return;try{if(anaRun){anaL(anaRun.n).unlocks++;anaQueue(anaRun.n,'unlock');persist()}}catch(e){}}
function anaEnd(kind,sec){if(typeof END!=='undefined'&&END.on)return;try{if(!anaRun||anaRun.done)return;const L=anaL(anaRun.n),s=Math.max(0,Math.round(sec||0));L.sec+=s;
 const firstClear=kind==='win'&&!L.wins&&!L.fails&&!L.restarts;
 if(kind==='win'){L.wins++;L.winSec+=s;L.winMoves+=anaRun.moves;const used=Object.keys(anaRun.boost).filter(k=>anaRun.boost[k]>0);
  if(used.length){L.winBoost++;for(const k of used)L.boostWin[k]=(L.boostWin[k]||0)+1}else L.winClean++}
 else{L.fails++;L.dead++}
 loopEnd(anaRun.n,kind);const combo=Object.keys(anaRun.boost).join('+')||null;anaQueue(anaRun.n,kind==='win'?'win':'dead_end',combo,anaRun.moves,s);
 if(firstClear)anaQueue(anaRun.n,'first_clear',combo,anaRun.moves,s);
 if(kind==='win'&&typeof sessCount==='function')sessCount('win');
 anaRun.done=true;persist()}catch(e){}}
function anaExport(){const lv={};for(const n of Object.keys(save.ana.lv).sort((a,b)=>a-b)){const L=anaL(n);
 lv[n]={starts:L.starts,wins:L.wins,winRate:L.starts?+(L.wins/L.starts).toFixed(3):0,fails:L.fails,deadEnds:L.dead,restarts:L.restarts,rescues:L.rescues,unlocks:L.unlocks,
 avgSecPerStart:L.starts?+(L.sec/L.starts).toFixed(1):0,avgSecPerWin:L.wins?+(L.winSec/L.wins).toFixed(1):0,avgMovesPerWin:L.wins?+(L.winMoves/L.wins).toFixed(1):0,
 winsNoBooster:L.winClean,winsAfterBooster:L.winBoost,boostersUsed:L.boost,winsAfterBoosterByType:L.boostWin}}
 return{game:'Parkle 2',kind:'difficulty-analytics',version:1,levels:lv,loop:loopExport()}}
// ===== sound (Parkle's synth voices) =====
let AC=null,sfxG=null;
function ensureAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();sfxG=AC.createGain();sfxG.gain.value=.55;sfxG.connect(AC.destination)}catch(e){AC=null}if(AC)MUSIC.init()}
function env(g,t,a,peak,dec){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec)}
function voice(type,freq,t,a,peak,dec){const o=AC.createOscillator();o.type=type;o.frequency.value=freq;const g=AC.createGain();env(g,t,a,peak,dec);o.connect(g);g.connect(sfxG);o.start(t);o.stop(t+a+dec+.05);return o}
const mtof=n=>440*Math.pow(2,(n-69)/12);const SC=[0,2,4,7,9];const R=60;let lastBoard=0;
function sfx(k,x){try{sfx_(k,x)}catch(e){}}
function sfx_(k,x){if(!AC||!save.sound)return;if(AC.state==='suspended')AC.resume();const t=AC.currentTime+.005;
 switch(k){
 case'tap':voice('sine',660,t,.005,.12,.09);voice('sine',990,t+.03,.005,.07,.08);break;
 case'bump':{const o=voice('triangle',150,t,.005,.22,.16);o.frequency.exponentialRampToValueAtTime(80,t+.15);break}
 case'park':voice('sine',520,t,.005,.08,.1);voice('sine',780,t+.05,.005,.06,.1);break;
 case'board':{if(t-lastBoard<.03)return;lastBoard=t;const i=x||0,n=R+12+SC[i%5]+12*Math.floor((i%10)/5);voice('triangle',mtof(n),t,.004,.08,.12);break}
 case'full':[0,4,7,12].forEach((iv,i)=>voice('sine',mtof(R+12+iv),t+i*.05,.005,.09,.45));break;
 case'win':[0,4,7,12,16,19,24].forEach((iv,i)=>{voice('triangle',mtof(R+iv),t+i*.09,.005,.12,.6);voice('sine',mtof(R+iv+12),t+i*.09,.005,.04,.8)});break;
 case'lose':[7,4,0,-5].forEach((iv,i)=>voice('triangle',mtof(R+iv),t+i*.14,.01,.1,.4));break;
 case'ui':voice('sine',880,t,.003,.06,.05);break;
 case'lift':[0,5,9,12].forEach((iv,i)=>voice('sine',mtof(R+12+iv),t+i*.06,.004,.07,.2));break;
 case'coin':[0,7,12].forEach((iv,i)=>voice('sine',mtof(R+24+iv),t+i*.05,.003,.08,.3));break;
 }}
const HAPTICS={tap:25,blocked:[35,40,35],park:30,chain:[30,40,30],chainBig:[40,40,40,40,60],booster:[40,50,40],win:[50,60,50,60,90],lose:[60,70,60],toggle:40};
const buzz=k=>{try{if(save.vib===false||typeof navigator==='undefined'||!navigator.vibrate)return;const ms=typeof k==='string'?HAPTICS[k]:k;if(ms!==undefined)navigator.vibrate(ms)}catch(e){}};

