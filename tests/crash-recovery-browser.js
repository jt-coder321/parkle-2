'use strict';
// Real Chromium, local HTTP, synthetic save. All external network is blocked.
// Deterministically drive the *actual built* game frame; fault injection never ships.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const version=JSON.parse(fs.readFileSync(path.join(root,'version.json')));
const seed={v:1,pid:'a'.repeat(32),level:29,max:29,coins:1234,won:{28:1},sound:false,music:false,vib:false,fx:false,wx:false,g3:false,goalsSplash:false,ch:{lift:5,spot:4,pull:3,mix:2},own:{style:['classic','gold'],hat:['none','cap'],theme:['meadow']},eq:{style:'classic',hat:'none',theme:'meadow'},flair:{badges:['bus'],badgeEq:'bus',colors:['green'],colorEq:'green',banners:['stripe'],bannerEq:'stripe',borders:['neon'],borderEq:'neon'},lbName:'CrashTest',bakPrompt:1,seenSys:{goal:1,req:1,par:1,route:1,mom:1},ana:{lv:{}},anaQ:[]};
const fields=s=>({level:s.level,max:s.max,coins:s.coins,pid:s.pid,won:s.won,ch:s.ch,own:s.own,eq:s.eq,flair:s.flair,lbName:s.lbName});
let passes=0;const ok=(c,m)=>{assert.ok(c,m);passes++;console.log('PASS '+m)};
const files={'/':'index.html','/index.html':'index.html','/murals.js':'murals.js','/version.json':'version.json','/manifest.webmanifest':'manifest.webmanifest','/icon-192.png':'icon-192.png','/icon-512.png':'icon-512.png','/icon-maskable.svg':'icon-maskable.svg'};
let server,browser;
async function contextFor(url,{storageFail=false}={}){
 const context=await browser.newContext({viewport:{width:412,height:915},reducedMotion:'reduce',serviceWorkers:'block'});
 await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await context.addInitScript(({seed,storageFail})=>{
  if(!sessionStorage.getItem('testSeeded')){localStorage.setItem('parkle2',JSON.stringify(seed));sessionStorage.setItem('testSeeded','yes')}
  window.__bootCount=Number(sessionStorage.getItem('testBoots')||0)+1;sessionStorage.setItem('testBoots',String(window.__bootCount));
  let q=[],n=0;window.requestAnimationFrame=cb=>{q.push(cb);return q.length};window.cancelAnimationFrame=()=>{};
  window.__step=()=>{const c=q;q=[];n+=16.667;for(const cb of c)cb(performance.now()+n)};
  window.__queuedGameFrames=()=>q.filter(x=>x.name==='frame').length;
  const orig=CanvasRenderingContext2D.prototype.setTransform;
  CanvasRenderingContext2D.prototype.setTransform=function(...a){if(window.__fault){window.__fault=false;throw new Error('synthetic render failure; do not store this message')}return orig.apply(this,a)};
  if(storageFail){const raw=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='parkle2.fatalRetry')throw new Error('synthetic storage failure');return raw.call(this,k,v)}}
 },{seed,storageFail});
 const page=await context.newPage();await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof window.__p2?.startLevel==='function'&&window.__queuedGameFrames()>0,null,{polling:100});
 return {context,page};
}
async function step(page){await page.evaluate(()=>window.__step())}
async function healthy(page){await page.waitForFunction(()=>window.__p2&&window.__queuedGameFrames()>0,null,{polling:100});await step(page);await page.waitForFunction(()=>window.__p2.state==='title'&&!document.getElementById('title').hidden&&JSON.parse(localStorage.getItem('parkle2.boot')).ok===1,null,{polling:100});}
async function durable(page){return await page.evaluate(()=>JSON.parse(localStorage.getItem('parkle2')))}
async function navigateOnFault(page){
 const nav=page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame(),timeout:10000});
 await page.evaluate(()=>{window.__fault=true;window.__step()}).catch(e=>{if(!/context was destroyed|navigation|Target closed/i.test(String(e)))throw e});
 await nav;await healthy(page);
}
(async()=>{
 server=http.createServer((req,res)=>{const file=files[new URL(req.url,'http://localhost').pathname];if(!file){res.writeHead(404);return res.end()}
 const type=file.endsWith('.html')?'text/html':file.endsWith('.json')||file.endsWith('.webmanifest')?'application/json':file.endsWith('.js')?'application/javascript':file.endsWith('.png')?'image/png':'image/svg+xml';
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});fs.createReadStream(path.join(root,file)).pipe(res)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const {page,context}=await contextFor(url);
 ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('parkle2.boot')).ok===0),'startup is not marked successful before first frame');
 await healthy(page);const before=fields(await durable(page));
 ok(before.max===29&&before.coins===1234,'seeded player save loaded');
 await page.evaluate(()=>{dispatchEvent(new ErrorEvent('error',{message:'synthetic optional error'}));dispatchEvent(new PromiseRejectionEvent('unhandledrejection',{promise:Promise.resolve(),reason:new Error('synthetic noncritical')}));window.__step()});
 ok(await page.evaluate(()=>!window.__p2fatalStop&&window.__bootCount===1&&window.__queuedGameFrames()>0),'noncritical global errors do not interrupt or reload the game');
 await page.evaluate(()=>{window.__p2.startLevel(29);window.__step()});
 ok(await page.evaluate(()=>window.__p2.state==='play'&&window.__p2.lv.n===29),'real gameplay starts');
 const committed=fields(await durable(page));
 await page.evaluate(()=>{window.__p2.save.coins=777777;window.__p2.save.max=999;window.__p2.save.ch.lift=999});
 await navigateOnFault(page);
 ok(await page.evaluate(()=>window.__bootCount===2&&window.__p2.state==='title'&&!document.getElementById('title').hidden),'critical render failure automatically returns to home exactly once');
 ok(JSON.stringify(fields(await durable(page)))===JSON.stringify(committed),'dirty runtime did not overwrite durable progress, coins, ownership, equipment or identity');
 ok(await page.evaluate(()=>{const g=JSON.parse(sessionStorage.getItem('parkle2.fatalRetry'));return g.reported&&g.stage==='frame'&&window.__p2.save.anaQ.some(x=>x.booster==='crash:home')}),'healthy home acknowledges the recovery and queues sanitized diagnostic');
 await page.evaluate(()=>{window.__p2.startLevel(29);window.__step()});
 ok(await page.evaluate(()=>window.__p2.state==='play'&&window.__p2.lv.n===29),'player can replay level after recovery');
 const beforeRepeat=fields(await durable(page));
 await page.evaluate(()=>{window.__p2.save.coins=888888;window.__fault=true;window.__step()});
 await page.locator('#p2FatalRetry').waitFor({state:'visible'});
 ok(await page.evaluate(()=>window.__bootCount===2&&window.__p2fatalStop&&window.__queuedGameFrames()===0),'repeat failure stops frame loop and shows manual fallback, no auto-reload');
 await page.evaluate(()=>{dispatchEvent(new Event('pagehide'));document.dispatchEvent(new Event('visibilitychange'))});
 ok(JSON.stringify(fields(await durable(page)))===JSON.stringify(beforeRepeat),'fallback pagehide/visibility cannot persist damaged state');
 ok(await page.evaluate(()=>{const g=JSON.parse(sessionStorage.getItem('parkle2.fatalRetry'));return g.blocked&&!g.reported}),'repeat failure remains guarded and reportable');
 await Promise.all([page.waitForEvent('framenavigated',{predicate:f=>f===page.mainFrame()}),page.locator('#p2FatalRetry').click()]);await healthy(page);
 ok(await page.evaluate(()=>window.__bootCount===3&&!window.__p2fatalStop&&window.__p2.state==='title'),'manual recovery works without clearing persistent guard');
 ok(await page.evaluate(()=>JSON.parse(sessionStorage.getItem('parkle2.fatalRetry')).reported),'manual recovery acknowledges the blocked failure');
 await context.close();
 const startup=await contextFor(url);
 await navigateOnFault(startup.page);
 ok(await startup.page.evaluate(()=>JSON.parse(sessionStorage.getItem('parkle2.fatalRetry')).stage==='startup'&&window.__bootCount===2),'first-frame startup failure recovers exactly once');
 ok((await startup.page.waitForTimeout(1000),await startup.page.locator('#modal').evaluate(e=>e.hidden)),'old boot-recovery modal is not shown after confirmed automatic startup recovery');
 await startup.context.close();
 const blocked=await contextFor(url,{storageFail:true});await healthy(blocked.page);
 await blocked.page.evaluate(()=>{window.__fault=true;window.__step()});
 await blocked.page.locator('#p2FatalRetry').waitFor({state:'visible'});
 ok(await blocked.page.evaluate(()=>window.__bootCount===1&&window.__p2fatalStop),'unavailable retry storage fails closed to manual restart, not an unguarded reload');
 await blocked.context.close();
 console.log('TOTAL '+passes+' passed; real Chromium; no production requests');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r))});
