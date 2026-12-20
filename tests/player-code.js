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
global.PARKLE2_SB={url:'https://x.supabase.co',key:'k'};const calls=[];const STORE={};global.crypto=require('crypto').webcrypto;
global.fetch=async(u,o)=>{calls.push([u,o&&o.method,o&&o.body]);const J=v=>({ok:true,json:async()=>v});
 if(/signup|token/.test(u))return J({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u-1'}});
 if(/rpc\/parkle2_cloud_put/.test(u)){const b=JSON.parse(o.body);const s=STORE[b.p_pid]||{code:'ABCD2345'};if(!STORE[b.p_pid]||b.p_max>=s.max){s.save=b.p_save}s.max=Math.max(s.max||1,b.p_max);s.device=b.p_device||s.device;STORE[b.p_pid]=s;return J(s.code)}
 if(/rpc\/parkle2_cloud_get/.test(u)){const b=JSON.parse(o.body);const k=Object.keys(STORE).find(p=>STORE[p].code===b.p_code);return J(k?[{pid:k,max_level:STORE[k].max,save:STORE[k].save}]:[])}
 if(/rpc\/parkle2_cloud_device/.test(u)){const b=JSON.parse(o.body);const k=Object.keys(STORE).find(p=>STORE[p].device===b.p_device);return J(k?[{pid:k,max_level:STORE[k].max,save:STORE[k].save}]:[])}
 if(/rpc\/parkle2_submit/.test(u)){const b=JSON.parse(o.body);return J(b.p_level)}
 return J([])};
let DEVID='';global.ParkleNative={getDeviceId:()=>DEVID,putSave:()=>{},getSave:()=>'',putSb:()=>{},getSb:()=>''};
eval(fs.readFileSync('game.js','utf8').replace('window.PARKLE2_SB={','window.PARKLE2_SB_X={'));
const G=window.__p2;
(async()=>{const {playerCloudPut,playerCloudFind,playerCloudByDevice,adoptFound,freshAsk,fmtCode}=G.sbTest();let fail=0;const ok=(c,m)=>{console.log(c?'ok  ':'FAIL',m);if(!c)fail++};const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve()};
 // copy A: a player at level 89 with coins, playing in the Android app on this phone
 const A=Object.assign({},G.save,{max:89,level:89,coins:500,lbName:'Jonathan'});
 G.save.max=89;G.save.level=89;G.save.coins=500;G.save.lbName='Jonathan';
 await playerCloudPut();await flush();
 ok(/^[A-Z2-9]{8}$/.test(G.save.pcode||''),'copy A gets a player code after uploading ('+(G.save.pcode||'none')+')');
 const pidA=G.save.pid,codeA=G.save.pcode;ok(/^[0-9a-f]{32}$/.test(pidA),'copy A has a permanent player key');
 const up=JSON.parse(calls.filter(c=>/cloud_put/.test(c[0])).pop()[2]);ok(up.p_pid===pidA&&JSON.parse(up.p_save).max===89,'upload carries the player key and the level 89 save');
 // a weaker save never replaces the online copy
 STORE[pidA].save=JSON.stringify(Object.assign(JSON.parse(STORE[pidA].save),{max:89}));
 // copy B: a fresh copy (another phone, the browser, or after a data clear)
 const fresh={v:1,max:1,level:1,coins:20,ch:{}};
 const f=await playerCloudFind(fmtCode(codeA));ok(f&&f.pid===pidA&&f.max===89,'the code finds level 89 (typed with a dash)');
 const bad=await playerCloudFind('XYZ');ok(bad.bad,'a short code is rejected before asking the server');
 const none=await playerCloudFind('ZZZZ9999');ok(none.none,'an unknown code finds nothing');
 // pretend this copy is fresh: swap its save for a level 1 save with its own key
 const keepA=JSON.parse(JSON.stringify(G.save));
 adoptFound({pid:'f'.repeat(32),max:1,save:fresh});
 ok(G.save.max===89&&G.save.coins===500,'combining with a weaker save never lowers level or coins');
 adoptFound(f);ok(G.save.pid===pidA&&G.save.max===89,'combining a found save keeps level 89 and takes that player\u2019s key');
 ok(G.save.lbName==='Jonathan','leaderboard name survives');
 // device lookup (Android app): hashed id only
 DEVID='abc123device';
 await playerCloudPut();await flush();const dv=JSON.parse(calls.filter(c=>/cloud_put/.test(c[0])).pop()[2]).p_device;
 ok(/^[0-9a-f]{64}$/.test(dv||'')&&!/abc123/.test(dv),'the app sends only a one-way hash of the device id');
 const byDev=await playerCloudByDevice();ok(byDev&&byDev.pid===pidA&&byDev.max===89,'the app finds this phone\u2019s progress by device');
 DEVID='';ok(await playerCloudByDevice()===null,'a browser has no device lookup');
 // the fresh-start prompt shows once, only on a fresh copy
 const saved=JSON.parse(JSON.stringify(G.save));
 G.save.max=1;G.save.level=1;G.save.fsAsked=0;let shown=freshAsk(()=>{});ok(shown===true,'a fresh copy is asked "Played before?" before level 1');
 G.save.fsAsked=1;ok(freshAsk(()=>{})===false,'once answered, it is not asked again');
 G.save.fsAsked=0;G.save.max=5;ok(freshAsk(()=>{})===false,'a copy with progress is not asked');
 console.log(fail?fail+' failed':'player code all passed');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
