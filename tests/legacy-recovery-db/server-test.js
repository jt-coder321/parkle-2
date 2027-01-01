'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('node:assert/strict'),{spawn}=require('child_process'),{Client}=require('pg');
const dbPort=55492,httpPort=55493,secret='local-qa-recovery-only-'+crypto.randomBytes(32).toString('hex');
const db={host:'127.0.0.1',port:dbPort,user:'postgres',database:'postgres'},base='http://127.0.0.1:'+httpPort;
const pid=n=>n.toString(16).padStart(32,'0'),uid=n=>'12000000-0000-4000-8000-'+n.toString().padStart(12,'0');
const P={legacy:pid(1),first:pid(2),match:pid(3),cool:pid(4),rank:pid(5),claim:pid(6),new:pid(7),blocked:pid(8)};
const U={legacy:uid(1),first:uid(2),match:uid(3),cool:uid(4),rank:uid(5),claim:uid(6),fresh:uid(7),attacker:uid(8),other:uid(9),expired:uid(10),race1:uid(11),race2:uid(12),second:uid(13)};
const raw=p=>JSON.stringify({pid:p,max:42,level:42,coins:700,own:{hat:['none','cap']},eq:{hat:'cap'},won:{41:1},flair:{badges:['bus'],colors:['green'],banners:['stripe'],borders:['neon'],borderEq:'neon'}});
const jwt=(u,s=u)=>{const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');const body=enc({alg:'HS256',typ:'JWT'})+'.'+enc({role:'authenticated',sub:u,session_id:s,exp:Math.floor(Date.now()/1000)+1800});return body+'.'+crypto.createHmac('sha256',secret).update(body).digest('base64url')};
let pass=0;const ok=(v,m)=>{assert.ok(v,m);pass++;console.log('PASS '+m)},eq=(a,b,m)=>{assert.deepEqual(a,b,m);ok(true,m)};
async function request(fn,u,b,s=u){const h={'Content-Type':'application/json'};if(u)h.Authorization='Bearer '+jwt(u,s);const r=await fetch(base+'/rpc/'+fn,{method:'POST',headers:h,body:JSON.stringify(b)});const d=await r.json();return{ok:r.ok,status:r.status,data:d}}
async function rpc(fn,u,b,s=u){const r=await request(fn,u,b,s);assert(r.ok,fn+': '+r.status+' '+JSON.stringify(r.data));return r.data}
const legacy=(u,p,s)=>rpc('parkle2_v4_adopt_legacy',u,{p_pid:p},s);
const match=(u,p,payload=raw(p))=>rpc('parkle2_v4_adopt_by_save',u,{p_pid:p,p_save:payload});
const put=(u,p,coins=10)=>rpc('parkle2_cloud_put',u,{p_pid:p,p_device:null,p_max:42,p_save:JSON.stringify({max:42,coins})});
const hold=(u,p)=>rpc('parkle2_v4_claim_pending',u,{p_pid:p});
const read=(u,p)=>rpc('parkle2_v4_my_backup',u,{p_pid:p});
const ack=(u,p,c)=>rpc('parkle2_v4_ack_claim',u,{p_pid:p,p_code:c});
(async()=>{
 let rest;const c=new Client(db);await c.connect();const q=(s,p)=>c.query(s,p),one=async(s,p)=>(await q(s,p)).rows[0];
 const root=path.resolve(__dirname,'..','..'),sql=f=>fs.readFileSync(path.join(root,'supabase',f),'utf8');
 try{
  const v=(await one('select version() v')).v;ok(v.includes('PostgreSQL 17.12'),'PostgreSQL 17.12 disposable database');
  await q(fs.readFileSync(path.join(__dirname,'production-schema-fixture.sql'),'utf8'));
  for(const u of Object.values(U)){await q('insert into auth.users(id) values($1)',[u]);await q('insert into auth.sessions(id,user_id) values($1,$1)',[u])}
  const codes=['ABCD2345','EFGH6789','JKLM2345','NPQR6789','STUV2345','WXYZ6789'];let n=0;
  for(const p of [P.legacy,P.first,P.match,P.cool,P.claim,P.blocked])await q('insert into public.parkle2_saves(pid,code,max_level,save) values($1,$2,42,$3)',[p,codes[n++],raw(p)]);
  await q("insert into public.parkle2_leaders(id,pid,name,level) values($1,$2,'Legacy QA',42),($3,$4,'Rank only QA',42)",[U.legacy,P.legacy,U.rank,P.rank]);
  await q("create schema parkle2_backup_20270101; revoke all on schema parkle2_backup_20270101 from public,anon,authenticated,service_role; create table parkle2_backup_20270101.parkle2_saves as table public.parkle2_saves; create table parkle2_backup_20270101.parkle2_leaders as table public.parkle2_leaders;");
  await q("set parkle2.v4_candidate_reviewed='yes'");await q(sql('parkle2_frames_fix_v4.sql'));await q(sql('parkle2_v4_1_legacy_adopt.sql'));await q(sql('parkle2_v4_2_save_match.sql'));
  await q("create table public.parkle2_v4_first_open_cfg(id integer primary key default 1 check(id=1),enabled boolean not null default true); alter table public.parkle2_v4_first_open_cfg enable row level security; revoke all on public.parkle2_v4_first_open_cfg from public,anon,authenticated,service_role; insert into public.parkle2_v4_first_open_cfg values(1,true)");
  await q(fs.readFileSync(path.join(__dirname,'live-adopt-baseline.sql'),'utf8'));
  await q(fs.readFileSync(path.join(__dirname,'live-recovery-core.sql'),'utf8'));
  await q("insert into public.parkle2_v4_legacy_owner(pid,uid,source) values($1,$2,'synthetic snapshot'),($3,$4,'synthetic snapshot')",[P.legacy,U.legacy,P.rank,U.rank]);
  for(const p of [P.match,P.cool,P.blocked])await q('insert into public.parkle2_v4_save_match(pid,tries) values($1,12)',[p]);
  const before=(await q('select * from public.parkle2_saves order by pid')).rows;
  let blocked=false;try{await q(sql('parkle2_v4_3_recovery_integrity.sql'))}catch(e){await q('rollback');blocked=e.message.includes('Explicit isolated review')}
  ok(blocked,'unapproved migration blocked');
  await q("set parkle2.v4_recovery_integrity_reviewed='yes'");
  await q(sql('parkle2_v4_3_recovery_integrity.sql'));
  eq((await q('select * from public.parkle2_saves order by pid')).rows,before,'migration changes no save rows');
  eq((await one('select enabled from public.parkle2_v4_first_open_cfg where id=1')).enabled,true,'first-open approval unchanged');
  rest=spawn(process.env.PARKLE_POSTGREST,[],{env:{...process.env,PGRST_DB_URI:'postgresql://authenticator@127.0.0.1:'+dbPort+'/postgres',PGRST_DB_SCHEMAS:'public',PGRST_DB_ANON_ROLE:'anon',PGRST_JWT_SECRET:secret,PGRST_SERVER_PORT:String(httpPort),PGRST_SERVER_HOST:'127.0.0.1'},stdio:['ignore','ignore','pipe']});
  let logs='';rest.stderr.on('data',x=>logs+=x);let ready=false;for(let i=0;i<100;i++){try{if((await fetch(base+'/')).status<500){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,80))}
  ok(ready,'real HTTP PostgREST '+logs.slice(-60));
  eq((await request('parkle2_v4_adopt_legacy',null,{p_pid:P.legacy})).ok,false,'anonymous RPC denied');
  eq(await legacy(U.expired,P.legacy,uid(999)),false,'dead session cannot adopt');
  eq(await put(U.attacker,P.legacy),null,'unproved writer cannot mutate');
  eq(await read(U.attacker,P.legacy),[],'unbound account cannot read backup');
  async function heldCase(p,u,label){
   eq(await hold(u,p),true,label+' restoration hold');
   eq(await put(u,p),null,label+' old client immediate overwrite blocked');
   eq((await one('select save from parkle2_saves where pid=$1',[p])).save,raw(p),label+' original bytes preserved');
   const r=(await read(u,p))[0];ok(r&&r.code.length===16&&JSON.parse(r.save).coins===700,label+' verified read returns preserved save/new code');
   eq(await read(U.other,p),[],label+' unrelated read denied');
   eq(await ack(U.other,p,r.code),false,label+' unrelated acknowledgement denied');
   eq(await ack(u,p,'ZZZZ9999ZZZZ9999'),false,label+' wrong code rejected');
   eq(await ack(u,p,r.code),true,label+' valid acknowledgement');
   eq(await put(u,p,700),r.code,label+' restore upload allowed');
   eq(await put(u,p,123),r.code,label+' subsequent ordinary spending allowed');
   eq(JSON.parse((await one('select save from parkle2_saves where pid=$1',[p])).save).coins,123,label+' ordinary spend persists');
  }
  eq(await legacy(U.legacy,P.legacy),true,'same historic account adopts');await heldCase(P.legacy,U.legacy,'legacy-session');
  eq(await legacy(U.first,P.first),true,'owner-approved first-open remains available');await heldCase(P.first,U.first,'first-open');
  eq(await legacy(U.first,P.match),false,'first-open one per UID remains enforced');
  // 12 historical tries no longer blocks a legitimate match. A different UID cannot consume its quota.
  for(let i=0;i<5;i++)eq(await match(U.attacker,P.match,i===0?'bad json':JSON.stringify({pid:P.match,max:1})),false,'wrong proof attempt '+(i+1));
  eq(await match(U.attacker,P.match),false,'same UID fifth failure creates bounded cooldown');
  eq(Number((await one('select count(*) n from parkle2_v4_save_match_log where pid=$1 and uid=$2',[P.match,U.attacker])).n),5,'all executed malformed/wrong attempts logged once; throttled call not counted');
  eq(await match(U.match,P.match),true,'legitimate other UID succeeds despite failed foreign attempts and legacy total');
  await heldCase(P.match,U.match,'save-match');
  for(let i=0;i<5;i++)eq(await match(U.cool,P.cool,'{}'),false,'cooldown fixture wrong proof '+(i+1));
  eq(await match(U.cool,P.cool),false,'correct proof temporarily throttled');
  await q("update public.parkle2_v4_save_match_log set at=now()-interval '11 minutes' where pid=$1 and uid=$2",[P.cool,U.cool]);
  eq(await match(U.cool,P.cool),true,'same UID can match when rolling window expires');
  await heldCase(P.cool,U.cool,'post-cooldown');
  eq(await legacy(U.rank,P.rank),true,'rank-only old UID adoption');
  eq(await hold(U.rank,P.rank),false,'rank-only does not create false hold');
  eq(await read(U.rank,P.rank),[],'rank-only has no phantom backup');ok((await put(U.rank,P.rank)).length===16,'rank-only creates first backup');
  const token=(await one("select public.parkle2_v4_issue_claim($1,$2,'approved-synthetic-case') token",[P.claim,U.claim])).token;
  eq(await legacy(U.other,P.claim),false,'first-open cannot override open claim');
  eq(await match(U.other,P.claim),false,'match cannot override/invent eligibility for claim');
  const ccode=await rpc('parkle2_claim',U.claim,{p_pid:P.claim,p_claim:token});ok(typeof ccode==='string','approved claim unchanged');
  eq(await hold(U.claim,P.claim),true,'verified claim still held');
  eq(await ack(U.claim,P.claim,ccode),true,'verified claim can acknowledge');
  ok((await put(U.fresh,P.new)).length===16,'normal new player backup unchanged');
  eq(await legacy(U.other,P.new),false,'first-open cannot override live binding');
  const race=await Promise.all([legacy(U.race1,P.blocked),legacy(U.race2,P.blocked)]);
  eq(race.filter(Boolean).length,1,'concurrent first-open can bind only one UID');
  eq(Number((await one('select count(*) n from parkle2_bindings where pid=$1',[P.blocked])).n),1,'exactly one persisted winner');
  eq((await one('select claim_hold from parkle2_saves where pid=$1',[P.blocked])).claim_hold,true,'winning concurrent adoption held');
  for(const role of ['anon','authenticated']){
   eq((await one("select has_table_privilege($1,'public.parkle2_v4_save_match_log','SELECT') v",[role])).v,false,role+' cannot read private attempt log');
  }
  console.log(pass+' passed');
 }finally{if(rest)rest.kill('SIGTERM');await c.end()}
})().catch(e=>{console.error(e);process.exitCode=1});
