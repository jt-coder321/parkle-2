const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const [,,W_,H_,LV,MODE]=process.argv;
const noop=()=>{};const handlers={},els={};
function el(id){const o={id,style:{},setAttribute:noop,offsetWidth:1,classList:{add:noop,remove:noop,toggle:noop},addEventListener:(t,f)=>{handlers[id+':'+t]=f},querySelector:()=>({focus:noop,appendChild:noop}),appendChild:noop,hidden:true,textContent:'',innerHTML:'',dataset:{}};
 Object.defineProperty(o,'onclick',{set(f){handlers[id+':click']=f}});return o}
let cvs=createCanvas(10,10);const cvEl=el('cv');
Object.defineProperty(cvEl,'width',{get:()=>cvs.width,set:v=>{cvs.width=v}});Object.defineProperty(cvEl,'height',{get:()=>cvs.height,set:v=>{cvs.height=v}});
cvEl.getContext=()=>cvs.getContext('2d');els.cv=cvEl;
global.document={body:{appendChild:(d)=>console.log('ERRBAR',d.textContent)},getElementById:id=>els[id]||(els[id]=el(id)),createElement:t=>{if(t==='canvas'){const c=createCanvas(10,10);c.appendChild=()=>{};return c}return el('c')},addEventListener:noop,hidden:false};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=+W_;global.innerHeight=+H_;global.devicePixelRatio=2;global.addEventListener=(t,f)=>{};
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};
global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;
// V42 client integration mock. A recovery code is a secret capability and
// requires a server-confirmed binding before the client adopts that PID.
global.PARKLE2_SB={url:'https://x.supabase.co',key:'k'};const calls=[];const STORE={};global.crypto=require('crypto').webcrypto;
const aCode='ABCD2345EFGH6789',weakCode='JKLM2345NPQR6789',unknownCode='ZZZZ9999ZZZZ9999';
const weakPid='f'.repeat(32),legacyPid='e'.repeat(32);let presentedUid='u-1',denyRecovery=false,protocol=42;
const J=v=>({ok:true,json:async()=>v}),E=status=>({ok:false,status,json:async()=>({})});
STORE[weakPid]={code:weakCode,max:1,save:JSON.stringify({max:1,level:1,coins:20,ch:{}}),bound:new Set(['old-phone'])};
STORE[legacyPid]={code:'ABCD2345',max:91,save:JSON.stringify({max:91,coins:900}),bound:new Set(),legacy:true};
global.fetch=async(u,o)=>{
 calls.push([u,o&&o.method,o&&o.body]);
 if(/signup|token/.test(u))return J({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u-1'}});
 if(u.includes('/rpc/')&&o?.headers?.Authorization!=='Bearer t')return E(401);
 const b=o?.body?JSON.parse(o.body):{};
 if(/rpc\/parkle2_security_version/.test(u))return J(protocol);
 if(/rpc\/parkle2_cloud_put/.test(u)){
  let s=STORE[b.p_pid];
  if(s&&(!s.bound.has(presentedUid)||s.legacy))return J(null);
  if(!s)s=STORE[b.p_pid]={code:aCode,max:0,bound:new Set([presentedUid])};
  if(b.p_max>=s.max)s.save=b.p_save;
  s.max=Math.max(s.max,b.p_max);return J(s.code)
 }
 if(/rpc\/parkle2_cloud_get/.test(u)){
  const k=Object.keys(STORE).find(p=>!STORE[p].legacy&&STORE[p].code===b.p_code);
  return J(k?[{pid:k,max_level:STORE[k].max,save:STORE[k].save}]:[])
 }
 if(/rpc\/parkle2_recover/.test(u)){
  const s=STORE[b.p_pid];
  if(denyRecovery||!s||s.legacy||s.code!==b.p_code)return J(false);
  s.bound.add(presentedUid);return J(true)
 }
 if(/rpc\/parkle2_cloud_device/.test(u))throw Error('device-only lookup must not be called');
 if(/rpc\/parkle2_v4_claim_pending/.test(u))return J(false);
 if(/rpc\/parkle2_submit/.test(u))return J(STORE[b.p_pid]?.bound.has(presentedUid)?b.p_level:null);
 return J([])
};
let DEVID='';const local=new Map();global.localStorage={getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)};
global.ParkleNative={getDeviceId:()=>DEVID,putSave:()=>true,getSave:()=>'',putSb:()=>{},getSb:()=>''};
eval(fs.readFileSync('game.js','utf8').replace('window.PARKLE2_SB={','window.PARKLE2_SB_X={'));
const G=window.__p2;
(async()=>{
 const {playerCloudPut,playerCloudFind,playerCloudByDevice,adoptFound,freshAsk,fmtCode}=G.sbTest();
 let fail=0;
 const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fail++};
 const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve()};
 G.save.max=89;G.save.level=89;G.save.coins=500;G.save.lbName='Jonathan';
 ok(await playerCloudPut(),'copy A saves successfully');await flush();
 ok(/^[A-HJ-NP-Z2-9]{16}$/.test(G.save.pcode||''),'copy A gets a current 16-symbol code');
 const pidA=G.save.pid,codeA=G.save.pcode;
 ok(/^[0-9a-f]{32}$/.test(pidA),'copy A has a permanent player PID');
 const up=JSON.parse(calls.filter(c=>/rpc\/parkle2_cloud_put/.test(c[0])).at(-1)[2]),payload=JSON.parse(up.p_save);
 ok(up.p_pid===pidA&&payload.max===89,'upload carries player PID and level 89 save');
 ok(!('pid' in payload)&&!('pcode' in payload)&&!('identityStamp' in payload)&&!('anaQ' in payload),'cloud payload excludes identity and analytics secrets');
 // Check the remote max preservation path while local max happens to be lower.
 G.save.max=5;G.save.level=5;G.save.coins=20;
 ok(await playerCloudPut()&&STORE[pidA].max===89&&JSON.parse(STORE[pidA].save).coins===500,'a weaker upload never replaces the stronger online save');
 G.save.max=89;G.save.level=89;G.save.coins=500;
 const f=await playerCloudFind(fmtCode(codeA));
 ok(f&&f.pid===pidA&&f.max===89,'current code finds level 89 (formatted with dashes)');
 const nBefore=calls.length;
 ok((await playerCloudFind('XYZ')).bad&&(await playerCloudFind('ABCD2345')).bad,'short and legacy codes rejected locally');
 ok(calls.length===nBefore,'malformed and legacy codes cause no network request');
 ok((await playerCloudFind(unknownCode)).none,'unknown current-format code finds nothing');
 const weak=await playerCloudFind(fmtCode(weakCode));
 // Prove a new server session must establish the binding even if backup lookup succeeded.
 presentedUid='new-phone';denyRecovery=true;
 const before=JSON.stringify(G.save);
 ok(await adoptFound(f)===false&&JSON.stringify(G.save)===before&&!STORE[pidA].bound.has(presentedUid),'server denial prevents PID adoption and any save changes');
 ok(await adoptFound({pid:legacyPid,max:91,save:{max:91},code:'ABCD2345'})===false&&JSON.stringify(G.save)===before,'legacy code cannot be used to adopt a backup');
 denyRecovery=false;
 ok(await adoptFound(weak)&&G.save.max===89&&G.save.coins===500,'authorized merge with a weaker save preserves higher level and coins');
 ok(G.save.pid===weakPid&&STORE[weakPid].bound.has(presentedUid),'weaker recovery adopts PID only after proof accepted');
 ok(await adoptFound(f)&&G.save.pid===pidA&&G.save.max===89&&STORE[pidA].bound.has(presentedUid),'current code restores original PID and progress to new mock session');
 ok(G.save.lbName==='Jonathan','leaderboard name survives');
 ok(JSON.parse(local.get('parkle2')).pid===pidA,'adopted identity persisted locally');
 DEVID='abc123device';
 ok(await playerCloudPut(),'recovered Android identity uploads after binding');
 const dv=JSON.parse(calls.filter(c=>/rpc\/parkle2_cloud_put/.test(c[0])).at(-1)[2]).p_device;
 ok(dv===null&&!calls.some(c=>c[2]?.includes('abc123device')),'Android never transmits device ID or a device binding');
 const devBefore=calls.length;
 ok(await playerCloudByDevice()===null&&calls.length===devBefore,'device ID alone cannot recover progress');
 DEVID='';ok(await playerCloudByDevice()===null,'a browser has no device lookup either');
 protocol=3;const priorWrites=calls.filter(c=>/rpc\/parkle2_cloud_put/.test(c[0])).length;
 ok(await playerCloudPut()===false&&calls.filter(c=>/rpc\/parkle2_cloud_put/.test(c[0])).length===priorWrites,'pre-v42 service never receives a backup mutation');
 protocol=42;
 G.save.max=1;G.save.level=1;G.save.fsAsked=0;
 ok(freshAsk(()=>{})===true,'a fresh copy is asked about prior progress before level 1');
 G.save.fsAsked=1;ok(freshAsk(()=>{})===false,'once answered, it is not asked again');
 G.save.fsAsked=0;G.save.max=5;ok(freshAsk(()=>{})===false,'a copy with progress is not asked');
 console.log(fail?fail+' failed':'player code all passed');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
