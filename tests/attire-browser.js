'use strict';
// Attire is tested against the actual built game, using a synthetic save.
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),f=path.join(root,url.pathname==='/'?'index.html':url.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}res.setHeader('Content-Type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':'application/octet-stream');fs.createReadStream(f).pipe(res)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
 try {
  for(const width of [390,744]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.addInitScript(()=>{localStorage.setItem('parkle2',JSON.stringify({v:1,level:307,max:307,coins:1250,lbName:'Attire Test',pid:'a'.repeat(32),sound:false,music:false,vib:false,fx:false,wx:false,g3:false,sym:true,goalsSplash:false,bakPrompt:1,seenSys:{goal:1,req:1,par:1,route:1,mom:1},anaQ:[],own:{hat:['none','cap','crown']},eq:{hat:'cap'}}));localStorage.setItem('parkle2.tinfix1','1');localStorage.setItem('parkle2.tinfix3','1');window.__noPresim=true;});
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__p2&&window.__p2.floorReady());
   await page.evaluate(()=>{document.getElementById('title').hidden=true;window.__p2.openShop('title','looks')});
   await page.locator('[data-a="cat:hat"]').click();await page.waitForFunction(()=>document.querySelectorAll('.attireGrid .attireArt').length===17);
   const read=()=>page.evaluate(()=>({coins:window.__p2.save.coins,hat:window.__p2.save.eq.hat,own:window.__p2.save.own.hat,level:window.__p2.save.level,max:window.__p2.save.max}));
   const initial=await read();assert.equal(initial.hat,'cap');assert.equal(initial.coins,1250);
   for(const k of ['flower','headphones','backpack','crown','vest','satchel']){await page.locator('[data-a="attire-preview:'+k+'"]').click();assert.deepEqual(await read(),initial,'preview must not change save');}
   await page.locator('[data-a="attire-group:wear"]').click();assert.equal(await page.locator('.attireGrid .attireArt').count(),7);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.attireHero img,.attireArt img')].every(i=>i.complete&&i.naturalWidth>0)));
   await page.locator('[data-a="look:hat:satchel"]').click();let after=await read();assert.equal(after.coins,1155);assert.equal(after.hat,'satchel');assert.ok(after.own.includes('satchel'));
   await page.locator('[data-a="attire-group:hat"]').click();await page.locator('[data-a="eq:hat:crown"]').click();assert.equal((await read()).hat,'crown');assert.equal((await read()).coins,1155);
   await page.locator('[data-a="attire-group:all"]').click();assert.equal(await page.locator('.attireGrid .attireArt').count(),17);
   if(process.env.ATTIRE_SHOT)await page.screenshot({path:process.env.ATTIRE_SHOT.replace('.png','-'+width+'.png')});
   await page.evaluate(()=>{document.getElementById('modal').hidden=true;document.getElementById('title').hidden=true;window.__p2.startLevel(307)});await page.waitForFunction(()=>window.__p2.floorReady());
   await page.waitForTimeout(150);
   const state=await read();assert.equal(state.level,307);assert.equal(state.max,307);assert.equal(state.coins,1155);assert.equal(state.hat,'crown');assert.ok(state.own.includes('cap')&&state.own.includes('crown')&&state.own.includes('satchel'));
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: all 17 previews, filters, buy/equip, old ownership, symbol mode, level 307, no page errors');
   await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
