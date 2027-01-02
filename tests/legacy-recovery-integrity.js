'use strict';
// Isolated runtime of the actual recovery and merge functions, with deterministic
// RPC/storage faults. All PIDs, credentials and payloads are synthetic.
const fs=require('fs'),assert=require('node:assert/strict');
const mech=fs.readFileSync('src/p_mech.js','utf8'),sound=fs.readFileSync('src/p_sound.js','utf8');
const piece=(s,a,b)=>{const x=s.indexOf(a),y=s.indexOf(b,x);assert(x>=0&&y>x);return s.slice(x,y)};
const code=piece(sound,'const endInt=','function endInit')+piece(sound,'const EXHAUST_STYLES=','function readJSON')+
 piece(mech,'function pendingClaimPid(','function fmtCode(')+piece(mech,'function adoptVerified(','async function redeemVerifiedClaim');
const PID='a'.repeat(32),CODE='ABCD2345EFGH6789',OLD='ABCDEFGH';
const cloud={max:42,level:42,coins:700,won:{1:1,41:1},ch:{lift:9},own:{hat:['none','cap']},eq:{hat:'cap'},
 flair:{badges:['bus'],badgeEq:'bus',colors:['green'],colorEq:'green',banners:['stripe'],bannerEq:'stripe',borders:['neon'],borderEq:'neon'},pcode:OLD,pid:PID,anaQ:[{x:1}]};
const local={max:42,level:42,coins:30,won:{2:1},ch:{lift:1},own:{hat:['none','crown']},eq:{hat:'crown'},
 flair:{badges:['star'],colors:[],banners:[],borders:[]},pid:PID,pcode:OLD};
const clone=o=>JSON.parse(JSON.stringify(o));
let passes=0;const ok=(v,m)=>{assert.ok(v,m);passes++;console.log('PASS '+m)};
function fixture(options={}){
 const f={save:clone(local),remote:clone(cloud),hold:false,bound:false,events:[],storage:{},time:1000,uid:'u1',...options};
 const storage={getItem:k=>f.storage[k]||null,setItem:(k,v)=>f.storage[k]=v,removeItem:k=>delete f.storage[k]};
 const rpc=async(name,b)=>{
  f.events.push([name,b]);
  if(name==='parkle2_cloud_put'){
   if(!f.bound||f.hold)return null;
   const payload=JSON.parse(b.p_save);f.remote=payload;f.accepted=(f.accepted||0)+1;return CODE;
  }
  if(name==='parkle2_v4_claim_pending')return f.bound&&f.hold;
  if(name==='parkle2_v4_is_bound')return f.bound;
  if(name==='parkle2_v4_adopt_legacy'||name==='parkle2_v4_adopt_by_save'){
   if(f.bound)return true;
   if(f.reject||name==='parkle2_v4_adopt_legacy'&&f.matchOnly)return false;
   f.bound=true;f.hold=!f.oldServer;
   if(f.loseResponse){f.loseResponse=false;throw Error('response lost')}
   return true;
  }
  if(name==='parkle2_v4_my_backup'){
   if(f.failRead)throw Error('read failed');
   if(f.rankOnly)return [];
   if(f.badShape)return [{pid:PID,save:'{"max":"invalid"}',code:CODE}];
   const remote=clone(f.remote);delete remote.pcode;delete remote.pid;delete remote.anaQ;
   return [{pid:PID,max_level:f.remoteMax||remote.max,save:JSON.stringify(remote),code:CODE}];
  }
  if(name==='parkle2_v4_ack_claim'){
   assert(f.persisted,'ack before durable local persistence');assert.equal(b.p_code,CODE);
   if(f.failAck)return false;
   f.hold=false;return true;
  }
  throw Error(name);
 };
 const runtime=new Function('f','localStorage','sbRpc','Date',`let save=f.save,pcFlight=null,pcBusy=false,claimBusy=false,secureUid=f.uid;
 const SB={},v4Code=c=>typeof c==='string'&&/^[A-HJ-NP-Z2-9]{16}$/.test(c);
 const secureServer=async()=>{secureUid=f.uid;return true};
 const playerKey=()=>save.pid,backupStatus=()=>{},recoverCurrent=async()=>false;
 const writeSave=()=>{if(f.failWrite)return {main:false,native:false};f.persisted=JSON.parse(JSON.stringify(save));return {main:true,native:false}};
 const persistLocal=()=>writeSave();
 ${code}
 return {run:playerCloudPut,get:()=>save,mark:markPendingClaim};`)(f,storage,rpc,{now:()=>f.time});
 return {f,...runtime};
}
(async()=>{
 for(const label of ['legacy','save match','old server without hold']){
  const t=fixture({matchOnly:label==='save match',oldServer:label==='old server without hold'});
  ok(await t.run(),label+' recovery completes');
  const s=t.f.remote;
  ok(s.coins===700&&s.max===42&&s.won[1]&&s.won[2]&&s.won[41]&&s.ch.lift===9,label+' equal-level cloud coins, wins and boosters preserved');
  ok(s.own.hat.includes('cap')&&s.own.hat.includes('crown')&&s.flair.badges.includes('bus')&&s.flair.badges.includes('star'),label+' owned purchases union');
  ok(s.flair.badgeEq==='bus'&&s.flair.colorEq==='green'&&s.flair.bannerEq==='stripe'&&s.flair.borderEq==='neon',label+' equipped four Flair types retained');
  ok(!('pcode'in s)&&!('pid'in s)&&!('anaQ'in s)&&!('identityStamp'in s),label+' credentials excluded from merged upload');
  if(t.f.matchOnly){const proof=JSON.parse(t.f.events.find(([n])=>n==='parkle2_v4_adopt_by_save')[1].p_save);ok(proof.pid===PID&&!('pcode' in proof)&&!('anaQ' in proof)&&!('identityStamp' in proof),'save-match proof contains no credentials or analytics queue')}
  const order=t.f.events.map(([n])=>n),read=order.indexOf('parkle2_v4_my_backup'),last=order.lastIndexOf('parkle2_cloud_put');
  ok(read>=0&&read<last&&(!t.f.oldServer?read<order.indexOf('parkle2_v4_ack_claim'):true),label+' verified retrieval before acknowledgement and upload');
  t.get().coins=123;
  ok(await t.run()&&t.f.remote.coins===123,label+' ordinary later spending is not restored by migration merge');
 }
 for(const fail of ['failRead','failWrite','failAck','badShape','loseResponse']){
  const t=fixture({[fail]:true});
  ok(!await t.run()&&t.f.hold&&!(t.f.accepted),fail+' cannot overwrite historical backup');
  ok(t.f.remote.coins===700,fail+' original backup intact');
  t.f[fail]=false;
  ok(await t.run()&&t.f.remote.coins===700&&!t.f.hold,fail+' retry completes without loss');
 }
 const blocked=fixture({reject:true});
 ok(!await blocked.run()&&!blocked.f.bound,'denied adoption remains unbound');
 const count=blocked.f.events.filter(([n])=>n.includes('v4_adopt')).length;
 ok(!await blocked.run()&&blocked.f.events.filter(([n])=>n.includes('v4_adopt')).length===count,'client avoids rapid recovery retries');
 blocked.f.time+=120001;blocked.f.reject=false;
 ok(await blocked.run()&&blocked.f.remote.coins===700,'same client retries when cooldown expires');
 const rank=fixture({rankOnly:true,oldServer:true});
 ok(await rank.run()&&rank.f.remote.coins===30,'rank-only identity can create a backup without phantom history');
 const serverAhead=fixture({remoteMax:47});ok(await serverAhead.run()&&serverAhead.f.remote.max===47,'server max_level is preserved even if historical JSON is behind');
 const higher=fixture();
 higher.f.save.max=44;higher.f.save.level=44;
 ok(await higher.run()&&higher.f.remote.max===44&&higher.f.remote.coins===700,'newer local frontier merges historical purchases and wins');
 console.log(passes+' passed');
})().catch(e=>{console.error(e);process.exitCode=1});
