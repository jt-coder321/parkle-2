'use strict';
// Local Chromium, simulated Turnstile SDK and mock Auth + RPC. No network outside loopback.
const {chromium}=require('playwright'), fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),seed={pid:'a'.repeat(32),pcode:'ABCD2345EFGH6789',level:238,max:238,coins:1500,flair:{borders:['rosewater'],borderEq:'rosewater'},fsAsked:1,bakPrompt:1},code='ABCD2345EFGH6789';
const provider=`window.turnstile={render:function(host,o){window.__captchaRenders=(window.__captchaRenders||0)+1;window.__tcOptions=o;let b=document.createElement('button');b.id='mockCaptchaPass';b.textContent='Synthetic check';b.onclick=()=>o.callback('synthetic-widget-token-'+window.__captchaRenders);host.append(b);return 'widget'+window.__captchaRenders},remove:function(){window.__captchaRemoves=(window.__captchaRemoves||0)+1}};(function(){var m=/[?&]onload=([A-Za-z0-9_$]+)/.exec((document.currentScript&&document.currentScript.src)||'');if(m&&typeof window[m[1]]==='function')window[m[1]]()})();`;
let server,browser,pass=0,base,seq=0;
const states=new Map();const ok=(v,m)=>{assert.ok(v,m);pass++;console.log('PASS '+m)};
function json(res,payload,status=200,headers={}){res.writeHead(status,{'Content-Type':'application/json',...headers});res.end(JSON.stringify(payload))}
function session(i,expires=3600){return{access_token:'synthetic-access-'+i,refresh_token:'synthetic-refresh-'+i,expires_in:expires,user:{id:'synthetic-uid-'+i}}}
function auth(uid='old',expired=false){return{token:'synthetic-access-'+uid,refresh:'synthetic-refresh-'+uid,uid:'synthetic-uid-'+uid,exp:expired?0:Math.floor(Date.now()/1000)+3600}}
async function serve(req,res){
 const u=new URL(req.url,'http://local');const m=u.pathname.match(/^\/api\/(\d+)(\/.*)$/);
 if(m){
  const state=states.get(+m[1]);if(!state)return json(res,null,404);const route=m[2],name=route.split('/').at(-1);let raw='';for await(const x of req)raw+=x;let body={};try{body=JSON.parse(raw)}catch{}
  if(route==='/auth/v1/signup'){state.signup.push(body);if(state.signupMode==='429')return json(res,{message:'quota'},429,{'Retry-After':'120'});if(state.signupMode==='invalid')return json(res,{message:'captcha invalid'},400);if(state.signupMode==='malformed')return json(res,{access_token:'bad'},200);return json(res,session('new-'+m[1]+'-'+state.signup.length))}
  if(route==='/auth/v1/token'){state.refresh++;if(state.refreshMode==='denied')return json(res,{message:'refresh expired'},401);return json(res,session('old'))}
  if(name==='parkle2_security_version')return json(res,42);
  if(name==='parkle2_cloud_put'){state.puts.push(body);return json(res,code)}
  if(name==='parkle2_v4_claim_pending')return json(res,false);if(name==='parkle2_v4_my_identities')return json(res,[]);
  if(name==='parkle2_submit')return json(res,body.p_level);if(name.startsWith('parkle2_set_'))return json(res,true);
  return json(res,[]);
 }
 const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!f.startsWith(root+'/')){res.writeHead(403);return res.end()}
 try{let contents=fs.readFileSync(f);let ext=path.extname(f);res.setHeader('Content-Type',ext==='.html'?'text/html':ext==='.js'?'application/javascript':ext==='.json'?'application/json':ext==='.png'?'image/png':'application/octet-stream');res.setHeader('Cache-Control','no-store');
 if(ext==='.html') contents=contents.toString().replace(/window\.PARKLE2_SB=\{[^;]+\};/,'window.PARKLE2_SB=window.__testSB;');res.end(contents)
 }catch(e){res.writeHead(404);res.end()}
}
(async()=>{try{
 server=http.createServer((req,res)=>{serve(req,res).catch(()=>{try{res.writeHead(500);res.end()}catch{}})});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 async function make(opts={}){
  const id=++seq,state={signup:[],refresh:0,puts:[],scripts:0,signupMode:opts.signupMode,refreshMode:opts.refreshMode};states.set(id,state);
  const context=await browser.newContext({viewport:{width:412,height:915},serviceWorkers:'block'});const errors=[];
  await context.route('**/*',r=>{const u=r.request().url();if(u.startsWith(base+'/'))return r.continue();if(u.startsWith('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit')){state.scripts++;return opts.scriptFail?r.abort():r.fulfill({status:200,contentType:'application/javascript',body:provider})}return r.abort()});
  await context.addInitScript(({seed,oldAuth,config})=>{window.__testSB=config;if(!localStorage.getItem('parkle2'))localStorage.setItem('parkle2',JSON.stringify(seed));if(oldAuth&&!localStorage.getItem('parkle2.sb'))localStorage.setItem('parkle2.sb',JSON.stringify(oldAuth))},{seed,oldAuth:opts.oldAuth||null,config:{url:base+'/api/'+id,key:'synthetic',captchaRequired:!opts.noCaptcha,captchaSiteKey:(opts.noKey||opts.noCaptcha)?'':'synthetic-test-site-key'}});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await page.goto(base+'/');await page.waitForFunction(()=>!!window.__p2,{},{timeout:45000});return{page,context,state,errors}
 }
 const snap=p=>p.evaluate(()=>({save:window.__p2.save,auth:JSON.parse(localStorage.getItem('parkle2.sb')||'null'),renders:window.__captchaRenders||0,removes:window.__captchaRemoves||0,local:JSON.stringify(localStorage)}));
 const trigger=(p,interactive=true)=>p.evaluate(v=>{window.__result=null;window.__p2.sbTest().sbAuth(v).then(()=>window.__result='ok').catch(e=>window.__result=e.code||'failed')},interactive);
 const outcome=(p,value)=>p.waitForFunction(v=>window.__result===v,value,{timeout:15000});
 const passWidget=p=>p.locator('#mockCaptchaPass').click();
 async function close(c){ok(c.errors.length===0,'no uncaught page errors in scenario');await c.context.close()}
 let c=await make();await trigger(c.page,false);await outcome(c.page,'captcha-required');ok(c.state.signup.length===0&&c.state.scripts===0,'background startup neither signs up nor starts third-party widget');
 ok((await snap(c.page)).save.max===238,'offline local progression intact');
 await c.page.locator('#btnSet2').evaluate(e=>e.click());await c.page.locator('#mcard [data-a="spcode"]').evaluate(e=>e.click());ok(await c.page.locator('#mcard [data-a="cloudverify"]').count()===1,'Player code presents explicit cloud check');
 await c.page.locator('#mcard [data-a="cloudverify"]').evaluate(e=>e.click());await c.page.locator('#sbCaptchaDialog').waitFor();ok(await c.page.getByRole('dialog',{name:'Verify cloud access'}).count()===1,'accessible cancelable challenge opens on user action');
 await passWidget(c.page);await c.page.waitForFunction(()=>!!JSON.parse(localStorage.getItem('parkle2.sb')||'null')?.uid);ok(c.state.signup.length===1&&c.state.signup[0].gotrue_meta_security.captcha_token==='synthetic-widget-token-1','signup transmits one widget token in GoTrue metadata');
 let s=await snap(c.page);ok(!s.local.includes('synthetic-widget-token'),'challenge token never in local storage/save');ok(s.removes===1,'widget removed after completion');ok(s.save.max===238&&s.save.coins===1500,'successful verification preserves local progression and coins');
 await trigger(c.page,true);await outcome(c.page,'ok');ok(c.state.signup.length===1&&c.state.scripts===1,'valid established session requires no new challenge');await close(c);

 c=await make({oldAuth:auth('old',true),refreshMode:'denied'});await trigger(c.page,false);await outcome(c.page,'captcha-required');ok(c.state.refresh>=1&&c.state.signup.length===0,'failed refresh never bypasses verification or creates a new anonymous user');let before=await snap(c.page);
 await trigger(c.page);await c.page.getByRole('button',{name:'Not now'}).click();await outcome(c.page,'captcha-cancelled');let after=await snap(c.page);ok(c.state.signup.length===0&&after.auth.uid===before.auth.uid&&after.save.pid===before.save.pid,'cancelled replacement preserves old session and PID');
 await trigger(c.page);await c.page.locator('#mockCaptchaPass').waitFor();await c.page.evaluate(()=>window.__tcOptions['expired-callback']());await outcome(c.page,'captcha-expired');ok(c.state.signup.length===0,'expired widget never submits signup');
 await trigger(c.page);await passWidget(c.page);await outcome(c.page,'ok');ok(c.state.signup.length===1&&(await snap(c.page)).auth.uid!=='synthetic-uid-old','explicit replacement uses new verified signup');ok((await snap(c.page)).save.pid===seed.pid,'session rotation alone does not replace historical PID');await close(c);

 c=await make({oldAuth:auth('old',true)});await trigger(c.page,false);await outcome(c.page,'ok');ok(c.state.refresh>=1&&c.state.signup.length===0&&c.state.scripts===0,'real client refresh path retains UID without challenge');await close(c);

 c=await make({signupMode:'429'});await trigger(c.page);await passWidget(c.page);await outcome(c.page,'failed');ok(c.state.signup.length===1,'429 is surfaced as failed signup');await trigger(c.page);await outcome(c.page,'signup-rate-limit');ok(c.state.signup.length===1&&(await snap(c.page)).renders===1,'Retry-After prevents new widget and repeated signup');await close(c);

 c=await make({scriptFail:true});await trigger(c.page);await outcome(c.page,'captcha-unavailable');ok(c.state.signup.length===0&&(await snap(c.page)).save.pid===seed.pid,'provider outage fails closed and keeps local identity');await close(c);
 c=await make({noKey:true});await trigger(c.page);await outcome(c.page,'captcha-unavailable');ok(c.state.signup.length===0&&c.state.scripts===0,'required but missing site key never falls back to bare signup');await close(c);

 c=await make({oldAuth:auth('old')});await c.page.locator('#btnSet2').evaluate(e=>e.click());await c.page.locator('#mcard [data-a="spcode"]').evaluate(e=>e.click());await c.page.locator('#mcard [data-a="more"]').evaluate(e=>e.click());await c.page.locator('#mcard [data-a="newidentity"]').evaluate(e=>e.click());await c.page.locator('#newIdentityConfirm').check();await c.page.locator('#mcard [data-a="new"]').evaluate(e=>e.click());await c.page.locator('#sbCaptchaDialog').waitFor();
 await c.page.getByRole('button',{name:'Not now'}).click();await c.page.locator('#sbCaptchaDialog').waitFor({state:'detached'});await c.page.waitForTimeout(100);after=await snap(c.page);ok(c.state.signup.length===0&&after.auth.uid==='synthetic-uid-old'&&after.save.pid===seed.pid&&after.save.coins===1500,'explicit identity cancellation makes no signup and retains prior account/progress');ok(!Object.keys(JSON.parse(after.local)).some(k=>k.startsWith('parkle2.beforeNewIdentity.')),'cancelled attempt leaves no duplicate checkpoint (live save unchanged)');
 await c.page.locator('#mcard [data-a="new"]').evaluate(e=>e.click());await passWidget(c.page);await c.page.waitForFunction(p=>window.__p2.save.pid!==p,seed.pid,{timeout:15000});after=await snap(c.page);ok(c.state.signup.length===1&&c.state.signup[0].gotrue_meta_security.captcha_token==='synthetic-widget-token-2','explicit new identity uses its own fresh verification token');ok(after.auth.uid!=='synthetic-uid-old'&&after.save.max===238&&after.save.coins===1500&&after.save.flair.borders.includes('rosewater'),'new identity persists fresh UID with prior gameplay and cosmetics');{const ck=Object.entries(JSON.parse(after.local)).filter(([k])=>k.startsWith('parkle2.beforeNewIdentity.'));ok(ck.length===1&&JSON.parse(ck[0][1]).pid===seed.pid&&JSON.parse(ck[0][1]).coins===1500,'successful switch keeps private offline checkpoint of prior identity and progress')}ok(!after.local.includes('synthetic-widget-token'),'neither token persisted');await close(c);
 c=await make({noCaptcha:true,signupMode:'invalid'});await c.page.waitForTimeout(1500);for(let i=0;i<6;i++){await trigger(c.page,false);await c.page.waitForFunction(()=>window.__result!==null,{},{timeout:15000})}
 ok(c.state.signup.length===1&&(await c.page.evaluate(()=>window.__result))==='signup-rate-limit','client without CAPTCHA config backs off after a rejected background signup (at most 1 request for startup plus 6 attempts)');ok((await snap(c.page)).save.max===238,'rejected background signup keeps local progress');await close(c);
 console.log('TOTAL '+pass+' PASS; actual Chromium and game UI, mocked provider/Auth/Data API; no external traffic');
 }finally{if(browser)await browser.close();if(server)server.close()}})().catch(e=>{console.error(e.message);process.exitCode=1});
