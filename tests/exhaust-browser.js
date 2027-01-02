'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),f=path.join(root,url.pathname==='/'?'index.html':url.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}res.setHeader('Content-Type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':'application/octet-stream');fs.createReadStream(f).pipe(res)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
 try{
  const keys=['auto','steam','thick','dust','mist','turbo','bubbles','water','lightning','frost','embers','petals','stardust','neon','gold'];
  for(const width of [390,744]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:width===744?'reduce':'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.addInitScript(()=>{if(!localStorage.getItem('parkle2'))localStorage.setItem('parkle2',JSON.stringify({v:1,level:307,max:307,coins:1250,lbName:'Exhaust Test',pid:'a'.repeat(32),sound:false,music:false,vib:false,fx:true,wx:false,g3:false,sym:true,symSeq:2,goalsSplash:false,bakPrompt:1,seenSys:{goal:1,req:1,par:1,route:1,mom:1},anaQ:[],own:{style:['classic','stripes','gold'],hat:['none','cap','satchel'],theme:['meadow','snow']},eq:{style:'gold',hat:'satchel',theme:'snow'}}));localStorage.setItem('parkle2.tinfix1','1');localStorage.setItem('parkle2.tinfix3','1');window.__noPresim=true;});
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__p2&&window.__p2.floorReady());
   // Existing higher-priority home notice is not displaced by the refund.
   const oldNotice=page.locator('[data-a="stkruleok"]');await oldNotice.waitFor({timeout:15000});await oldNotice.click();
   const notice=page.locator('[data-a="lawn-refund-ok"]');await notice.waitFor({timeout:10000});
   assert.match(await page.locator('.lawnRefundAmount').innerText(),/140/);assert.match(await page.locator('.lawnrefundc').innerText(),/new Styles, Attire and Exhausts/);
   assert.equal(await page.evaluate(()=>window.__p2.save.coins),1390);
   await notice.click();assert.equal(await notice.isVisible(),false);assert.deepEqual(await page.evaluate(()=>window.__p2.save.lawnRefundSeen),['snow']);
   await page.evaluate(()=>{document.getElementById('title').hidden=true;window.__p2.openShop('title','looks')});
   await page.locator('[data-a="cat:exhaust"]').click();await page.waitForFunction(()=>document.querySelectorAll('.exhaustGrid .attireArt').length===15);
   assert.equal(await page.locator('[data-a="cat:theme"]').count(),0);
   assert.ok(await page.locator('#exhaustDemo').evaluate(c=>{const r=c.getBoundingClientRect(),h=c.parentElement.getBoundingClientRect();return getComputedStyle(c).position==='static'&&r.top>=h.top&&r.bottom<=h.bottom&&r.left>=h.left&&r.right<=h.right&&r.width>100}),'preview canvas stays inside shop hero');

   const read=()=>page.evaluate(()=>({coins:window.__p2.save.coins,eq:window.__p2.save.eq,own:window.__p2.save.own,level:window.__p2.save.level,max:window.__p2.save.max,seq:window.__p2.save.exhaustSeq,refund:window.__p2.save.lawnRefunded}));
   const initial=await read();assert.equal(initial.eq.exhaust,'auto');assert.equal(initial.eq.theme,'meadow');assert.equal(initial.coins,1390);assert.deepEqual(initial.refund,['snow']);
   const hashes=new Set();
   for(const k of keys){const card=page.locator('[data-a="exhaust-preview:'+k+'"]');await card.click();assert.equal(await card.getAttribute('aria-pressed'),'true');assert.deepEqual(await read(),initial);hashes.add(await page.locator('#exhaustDemo').evaluate(c=>c.toDataURL()))}
   assert.ok(hashes.size>=13,'previews visibly differ');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   const b=page.locator('[data-a="exhaust-preview:bubbles"]');await b.click();await page.evaluate(()=>document.querySelector('.shop').scrollTop=0);
   const t1=await page.locator('#exhaustDemo').evaluate(c=>c.toDataURL());await page.waitForTimeout(220);const t2=await page.locator('#exhaustDemo').evaluate(c=>c.toDataURL());
   assert.equal(t1===t2,width===744,'motion preference honored by preview');
   if(process.env.EXHAUST_SHOT){await page.screenshot({path:process.env.EXHAUST_SHOT.replace('.png','-'+width+'.png')});if(width===390){await page.locator('[data-a="exhaust-preview:lightning"]').click();await page.evaluate(()=>document.querySelector('.shop').scrollTop=0);await page.screenshot({path:process.env.EXHAUST_SHOT.replace('.png','-lightning.png')})}}
   await page.locator('[data-a="look:exhaust:bubbles"]').click();let after=await read();assert.equal(after.coins,1290);assert.equal(after.eq.exhaust,'bubbles');assert.ok(after.own.exhaust.includes('bubbles'));assert.equal(after.eq.style,'gold');assert.equal(after.eq.hat,'satchel');assert.equal(after.eq.theme,'meadow');assert.deepEqual(after.refund,['snow']);
   await page.locator('[data-a="eq:exhaust:auto"]').click();assert.equal((await read()).eq.exhaust,'auto');
   await page.locator('[data-a="eq:exhaust:bubbles"]').click();after=await read();assert.equal(after.eq.exhaust,'bubbles');assert.equal(after.coins,1290);
   await page.locator('[data-a="tab:mine"]').click();assert.ok(await page.getByText('140 coins credited',{exact:false}).count());assert.equal(await page.getByText('Snowfield',{exact:true}).count(),0);
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__p2&&window.__p2.floorReady());assert.deepEqual(await read(),after);await page.waitForTimeout(3000);assert.equal(await page.locator('[data-a="lawn-refund-ok"]').count(),0,'acknowledgement persists');
   await page.evaluate(()=>{document.getElementById('modal').hidden=true;document.getElementById('title').hidden=true;window.__p2.startLevel(307)});await page.waitForFunction(()=>window.__p2.floorReady());await page.waitForTimeout(200);
   const result=await page.evaluate(()=>{const G=window.__p2,b={color:1,sz:[50,24],v:180,px:140,py:300,hd:0};G.emitSmoke(b,.15);const active=G.fx.filter(f=>f.k==='puff'&&f.sty===6).length;G.save.fx=false;G.emitSmoke(b,.15);return{active,after:G.fx.filter(f=>f.k==='puff'&&f.sty===6).length,level:G.save.level,coins:G.save.coins}});
   assert.equal(result.active,width===744?0:1);assert.equal(result.after,result.active);assert.equal(result.level,307);assert.equal(result.coins,1290);assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: 15 previews, distinct actual art, '+(width===744?'reduced motion':'animated demo')+', purchase, free equip, persistence, lawn refund + one-time popup, actual exhaust path, zero page errors');
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.addInitScript(()=>{localStorage.setItem('parkle2',JSON.stringify({v:1,level:20,max:20,coins:200,lbName:'No lawn',pid:'b'.repeat(32),stkRuleSeen:1,bakPrompt:1,own:{theme:['meadow']},eq:{theme:'meadow'},sound:false,music:false,fx:false,g3:false}));localStorage.setItem('parkle2.tinfix1','1');localStorage.setItem('parkle2.tinfix3','1');window.__noPresim=true;});
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__p2&&window.__p2.floorReady());await page.waitForTimeout(3300);
  assert.equal(await page.locator('[data-a="lawn-refund-ok"]').count(),0);assert.equal(await page.evaluate(()=>window.__p2.save.coins),200);console.log('PASS no purchase: no credit, no refund popup');await page.close();
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e.stack||e);process.exit(1)});
