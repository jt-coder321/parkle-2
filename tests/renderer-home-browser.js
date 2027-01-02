'use strict';
// Real browser regression: the home video, shop preview, time and progress all
// continue working; the fully occluded board does not repaint behind them.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),f=path.join(root,u.pathname==='/'?'index.html':u.pathname);
  if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}
  res.setHeader('Content-Type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':'application/octet-stream');
  fs.createReadStream(f).pipe(res)
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
 try{
  for(const width of [390,744]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.addInitScript(()=>{
    localStorage.setItem('parkle2',JSON.stringify({v:1,level:307,max:307,coins:1200,lbName:'Lifecycle Test',pid:'a'.repeat(32),sound:false,music:false,vib:false,fx:true,wx:false,g3:false,goalsSplash:false,bakPrompt:1,stkRuleSeen:1,seenSys:{goal:1,req:1,par:1,route:1,mom:1},anaQ:[],own:{hat:['none','cap'],exhaust:['auto','bubbles']},eq:{hat:'cap',exhaust:'bubbles'}}));
    localStorage.setItem('parkle2.tinfix1','1');localStorage.setItem('parkle2.tinfix3','1');window.__noPresim=true;
    const p=CanvasRenderingContext2D.prototype,orig=p.drawImage;window.__p2testBoardPaints=0;
    p.drawImage=function(...a){if(this.canvas.id==='cv')window.__p2testBoardPaints++;return orig.apply(this,a)};
   });
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__p2&&window.__p2.floorReady()&&window.__p2frame>0);
   const frames=()=>page.evaluate(()=>new Promise(resolve=>{let n=0;const step=()=>{if(++n===24)resolve();else requestAnimationFrame(step)};requestAnimationFrame(step)}));
   const read=()=>page.evaluate(()=>({paints:window.__p2testBoardPaints,frame:window.__p2frame,state:window.__p2.state,level:window.__p2.save.level,max:window.__p2.save.max,coins:window.__p2.save.coins,hat:window.__p2.save.eq.hat,owned:window.__p2.save.own.hat,title:!document.getElementById('title').hidden}));
   const start=async()=>{await page.evaluate(()=>{document.getElementById('modal').hidden=true;document.getElementById('title').hidden=true;window.__p2.startLevel(307)});await frames()};
   const home=async()=>{await page.evaluate(()=>window.__p2.goHome());await frames()};
   let activePaints=0;for(let i=0;i<3;i++){
    await start();const playing=await read();assert.equal(playing.title,false);assert.ok(playing.paints>0);
    await frames();const active=await read();assert.ok(active.paints>playing.paints,'active game paints');activePaints+=active.paints-playing.paints;
    await home();const initial=await read();assert.equal(initial.title,true);assert.equal(initial.state,'title');
    await frames();const later=await read();assert.equal(later.paints,initial.paints,'hidden board still repainting');
    assert.ok(later.frame>initial.frame,'frame heartbeat still runs');
    assert.deepEqual([later.level,later.max,later.coins,later.hat,later.owned],[307,307,1200,'cap',['none','cap']]);
   }
   // Title remains a real visible layer; no changes to game video or artwork.
   const style=await page.locator('#title').evaluate(e=>({display:getComputedStyle(e).display,background:getComputedStyle(e).backgroundColor}));
   assert.notEqual(style.display,'none');assert.notEqual(style.background,'rgba(0, 0, 0, 0)');
   // Exhaust preview uses the same heartbeat, independently of board paint.
   await page.evaluate(()=>{window.__p2.openShop('title','looks')});
   await page.locator('[data-a="cat:exhaust"]').click();
   await page.locator('[data-a="exhaust-preview:bubbles"]').click();
   const demo=page.locator('#exhaustDemo');
   const a=await demo.evaluate(c=>c.toDataURL()),before=await read();
   await frames();const b=await demo.evaluate(c=>c.toDataURL()),after=await read();
   assert.notEqual(a,b,'home shop exhaust still animates');
   assert.equal(after.paints,before.paints,'shop does not repaint hidden board');
   assert.equal(after.coins,1200,'preview does not charge');
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px @2x: three home/level cycles; '+activePaints+' visible board drawImage calls, zero hidden board paints, animated shop, live heartbeat, same save and zero page errors');
   await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
