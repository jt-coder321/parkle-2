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
// Explicitly model secure-v42 authorization, not the old permissive writer.
global.PARKLE2_SB={url:'https://x.supabase.co',key:'k'};
const calls=[],srv=new Map(),bound=new Set(),ownPid='a'.repeat(32),foreignPid='b'.repeat(32);
let protocol=42,rpcMissing=false;
srv.set(ownPid,12);bound.add(ownPid);srv.set(foreignPid,55);
const J=v=>({ok:true,json:async()=>v}),E=status=>({ok:false,status,json:async()=>({})});
global.fetch=async(u,o)=>{
 calls.push([u,o&&o.method,o&&o.body]);
 if(/signup/.test(u))return J({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u-1'}});
 const rpc=u.includes('/rpc/');
 if(rpc&&o?.headers?.Authorization!=='Bearer t')return E(401);
 if(/rpc\/parkle2_security_version/.test(u))return J(protocol);
 if(/rpc\/parkle2_submit/.test(u)){
  if(rpcMissing)return E(404);
  const b=JSON.parse(o.body);
  if(!bound.has(b.p_pid))return J(null);
  srv.set(b.p_pid,Math.max(srv.get(b.p_pid)||0,b.p_level));return J(srv.get(b.p_pid));
 }
 if(/rpc\/parkle2_set_/.test(u)){const b=JSON.parse(o.body);return J(bound.has(b.p_pid))}
 if(/rpc\/parkle2_recover/.test(u))return J(false);
 if(/on_conflict/.test(u))throw Error('insecure direct writer attempted');
 return J([{id:'rotated-uid',pid:ownPid,name:'Jon',level:12,updated_at:'2026-12-18T00:00:00Z'},{id:'u-2',name:'jon ',level:5,updated_at:'2026-12-17T00:00:00Z'},{id:'u-3',pid:foreignPid,name:'Ana',level:4,updated_at:'2026-12-17T00:00:00Z'}])
};
eval(fs.readFileSync('game.js','utf8').replace('window.PARKLE2_SB={','window.PARKLE2_SB_X={'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}

(async()=>{
 let fail=0;
 const ok=(c,m)=>{console.log(c?'ok':'FAIL',m);if(!c)fail++},
  flush=async()=>{for(let i=0;i<200;i++)await new Promise(r=>setImmediate(r))},
  submits=()=>calls.filter(c=>/rpc\/parkle2_submit/.test(c[0]));
 const S=G.sbTest();ok(!!S.SB&&S.boardOn(),'Supabase leaderboard enabled');
 G.save.pid=ownPid;G.save.lbName='Jon';G.save.max=8;
 ok(await S.submitLeader(),'secure authorized submit succeeds');
 const rows=await S.sbList();
 const rp=submits(),b0=JSON.parse(rp.at(-1)[2]);
 ok(b0.p_pid===ownPid&&b0.p_pid===G.save.pid&&Object.keys(b0).length===6,'one row per proven player PID, six-field submit');
 ok(G.save.lbSent&&G.save.lbSent.l===12,'board never lowers remote 12 to local 7');
 const pid0=G.save.pid;await S.submitLeader(true);ok(G.save.pid===pid0,'player PID remains stable between submits');
 ok(rows.filter(r=>r.name==='Jon').length===1&&rows.find(r=>r.name==='Jon').pid===ownPid,'rank list de-duplicates name and preserves stable PID across auth rotation');
 G.save.max=20;G.save.seenVer='2.2';S.cloudPush();step(2500);await flush();
 const rp2=submits();ok(rp2.length>rp.length&&JSON.parse(rp2.at(-1)[2]).p_level===19,'win persist schedules secure live rank submit');
 ok(G.save.lbSent.l===19,'confirmed rank receipt updates local sent progress');
 // A stale server protocol is a hard gate, including forced retries.
 protocol=3;const before=JSON.stringify(G.save.lbSent),count=submits().length;G.save.max=21;
 ok(await S.submitLeader(true)===false&&submits().length===count,'pre-v42 server never receives rank mutation');
 ok(JSON.stringify(G.save.lbSent)===before,'incompatible server does not fake rank receipt');
 protocol=42;rpcMissing=true;
 ok(await S.submitLeader(true)===false&&!calls.some(c=>/on_conflict/.test(c[0])),'missing rank RPC fails closed; no legacy upsert fallback');
 ok(JSON.stringify(G.save.lbSent)===before,'failed RPC does not fake a rank receipt');
 rpcMissing=false;G.save.pid=foreignPid;
 ok(await S.submitLeader(true)===false&&srv.get(foreignPid)===55,'unbound foreign PID cannot alter remote rank');
 ok(JSON.stringify(G.save.lbSent)===before,'foreign PID denial does not mark progress sent');
 G.save.pid=ownPid;
 ok(await S.submitLeader(true)&&srv.get(ownPid)===20,'legitimate verified rank sync recovers after outage');
 console.log(fail?fail+' failed':'leaderboard all passed');process.exit(fail?1:0)
})().catch(e=>{console.error(e);process.exit(1)});
