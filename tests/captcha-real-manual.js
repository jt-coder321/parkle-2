'use strict';
// Owner-operated real-key verification on an isolated STAGING project only.
// No CAPTCHA automation, no provider mocking/proxying, no secret keys, no production requests.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),original=html.match(/window\.PARKLE2_SB=\{url:"(https:\/\/[^\"]+)"[^;]+\};/);
assert.ok(original,'Cannot identify the shipped configuration: refusing to run');
const stage=String(process.env.PARKLE_STAGE_URL||'').replace(/\/$/,''),key=process.env.PARKLE_STAGE_PUBLISHABLE_KEY||'',site=process.env.PARKLE_REAL_TURNSTILE_SITE_KEY||'';
assert.match(stage,/^https:\/\/[a-z0-9]+\.supabase\.co$/,'Set the isolated HTTPS Supabase staging URL');
assert.notEqual(stage,original[1],'Refusing production');
assert.ok(key.startsWith('sb_publishable_'),'Only a staging publishable key is accepted, never a service-role or secret key');
assert.ok(site.length>=20&&!/^1x000000|^2x000000|^3x000000/.test(site),'Set the real owner-controlled staging site key, not a test key');
const config={url:stage,key,captchaRequired:true,captchaSiteKey:site};
const pid=crypto.randomBytes(16).toString('hex'),seed={pid,level:238,max:238,coins:1500,flair:{badges:['bus'],badgeEq:'bus',colors:['crimson'],colorEq:'crimson',banners:['stripe'],bannerEq:'stripe',borders:['rosewater'],borderEq:'rosewater'},bakPrompt:1,fsAsked:1};
let browser,server;let signupRequests=0;const signups=[],puts=[],provider=[];const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{try{
 const files={'/':'index.html','/index.html':'index.html','/murals.js':'murals.js','/version.json':'version.json','/manifest.webmanifest':'manifest.webmanifest','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png','/icon-maskable.svg':'icon-maskable.svg'};
 server=http.createServer((req,res)=>{const f=files[new URL(req.url,'http://127.0.0.1').pathname];if(!f){res.writeHead(404);return res.end()}const mime=f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':f.endsWith('.json')||f.endsWith('.webmanifest')?'application/json':f.endsWith('.svg')?'image/svg+xml':'image/png';res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});if(f==='index.html')return res.end(html.replace(original[0],'window.PARKLE2_SB='+JSON.stringify(config)+';'));fs.createReadStream(path.join(root,f)).pipe(res)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:false});const context=await browser.newContext({viewport:{width:412,height:915},serviceWorkers:'block'});
 await context.addInitScript(s=>{if(!localStorage.getItem('parkle2'))localStorage.setItem('parkle2',JSON.stringify(s))},seed);
 await context.route('**/*',route=>{const u=new URL(route.request().url());if([origin,stage,'https://challenges.cloudflare.com','https://fonts.googleapis.com','https://fonts.gstatic.com'].includes(u.origin))return route.continue();return route.abort()});
 const page=await context.newPage();page.on('request',req=>{const u=new URL(req.url());if(u.origin===stage&&u.pathname==='/auth/v1/signup'&&req.method()==='POST')signupRequests++});page.on('response',async res=>{try{const u=new URL(res.url());if(u.origin==='https://challenges.cloudflare.com')provider.push(res.status());if(u.origin!==stage)return;
  const req=res.request(),data=req.postDataJSON();if(u.pathname==='/auth/v1/signup'&&req.method()==='POST')signups.push({status:res.status(),hasToken:typeof data?.gotrue_meta_security?.captcha_token==='string'&&data.gotrue_meta_security.captcha_token.length>0});
  if(u.pathname.endsWith('/parkle2_cloud_put')&&req.method()==='POST'){const save=JSON.parse(data.p_save);const response=await res.json();puts.push({status:res.status(),credentialFree:!['pid','pcode','anaQ','identityStamp'].some(k=>k in save),state:save.max===238&&save.coins===1500&&Object.entries(seed.flair).every(([k,v])=>JSON.stringify(save.flair?.[k])===JSON.stringify(v)),accepted:typeof response==='string'&&/^[A-Z2-9]{16}$/.test(response)})}
 }catch(e){/* failed response parsing can never count as a pass */}});
 await page.goto(origin);await page.waitForFunction(()=>!!window.__p2);await delay(6000);assert.equal(signupRequests,0,'Background startup unexpectedly attempted anonymous signup');console.log('PASS no anonymous signup on startup');
 console.log('In the new browser, open Settings > Player code > Verify cloud access. Complete the actual Cloudflare check if prompted. Do not use a real player code. The test uses new synthetic progress only.');
 const deadline=Date.now()+180000;
 while(Date.now()<deadline&&!puts.some(p=>p.status===200&&p.accepted))await delay(500);
 assert.ok(provider.some(s=>s===200),'No genuine provider response');assert.equal(signupRequests,1,'Exactly one anonymous signup is expected');assert.equal(signups.length,1,'Expected one hosted signup response');assert.ok(signups[0].hasToken&&signups[0].status>=200&&signups[0].status<300,'Hosted staging Auth did not accept a real token-bearing signup');
 assert.ok(puts.some(p=>p.status===200&&p.accepted&&p.credentialFree&&p.state),'Hosted staging did not accept credential-free synthetic backup with all four Flairs');
 await page.waitForFunction(()=>!!window.__p2.save.pcode&&!document.getElementById('sbCaptchaDialog'),null,{timeout:15000});
 console.log('PASS real provider, exactly one hosted anonymous signup, credential-free backup and retained synthetic progress/Flairs');
 console.log('PASS cloud verification dialog closed and code stored; no codes or tokens printed');
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r))}})().catch(e=>{console.error('FAIL real staging verification:',e.message);process.exitCode=1});
