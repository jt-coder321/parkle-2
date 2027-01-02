'use strict';
// Built game smoke + direct pixel invariants on the same vehicle painter used
// for 2D gameplay and the 3D overlay. All data and network traffic are local.
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const root=path.resolve(__dirname,'..'),server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),f=path.join(root,url.pathname==='/'?'index.html':url.pathname);if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.statusCode=404;return res.end()}res.setHeader('Content-Type',f.endsWith('.html')?'text/html':f.endsWith('.js')?'application/javascript':f.endsWith('.json')?'application/json':'application/octet-stream');fs.createReadStream(f).pipe(res)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
 try{
  const keys=['classic','stripes','dots','checker','gold','honeycomb','diagonal','chrome','copper','pearl','pinstripe','retro','wave','stitch','scallop'];
  const shop=fs.readFileSync(path.join(root,'src/p_shop.js'),'utf8'),veh=fs.readFileSync(path.join(root,'src/p_veh.js'),'utf8'),one=fs.readFileSync(path.join(root,'src/p_game1.js'),'utf8');
  const defs="const lerp=(a,b,t)=>a+(b-a)*t,LIMO=10,dep=0,time=0,save={eq:{style:'classic'},sym:false},isBus=b=>b.cap>=40||b.dropBus;\n"+one.slice(one.indexOf('const COL='),one.indexOf('\n',one.indexOf('function mix(')))+'\n'+shop.slice(shop.indexOf('function drawStyle('),shop.indexOf('function previewVehicle('))+'\n';
  // Before this release the seam was immediately before the style call. For
  // Classic this must produce byte-identical pixels in all vehicle variants.
  const styleLine=" if(!hid&&!lk)drawStyle(ctx,o.style??save.eq.style,L2,W2,len,wid,r,d);\n", seamStart=veh.indexOf(" if(b.sc!==undefined&&!hid&&!lk){ctx.fillStyle='#fff'"),seamEnd=veh.indexOf(' if(symOn()&&!hid&&!lk)',seamStart);
  const prior=veh.replace(styleLine,'').replace(veh.slice(seamStart,seamEnd),veh.slice(seamStart,seamEnd)+styleLine);
  const pixel=await browser.newPage();await pixel.setContent('<body></body>');
  const stats=await pixel.evaluate(({defs,veh,prior,keys})=>{
    window.paint=new Function(defs+veh+'\nreturn (k,b,opts)=>{save.sym=!!opts.sym;const c=document.createElement("canvas");c.width=200;c.height=160;const g=c.getContext("2d",{willReadFrequently:true});drawVehicleOn(g,b,100,70,0,62,30,{style:k,h:5,...opts});return g.getImageData(0,0,200,160).data};')();
    window.paintPrior=new Function(defs+prior+'\nreturn (k,b,opts)=>{save.sym=!!opts.sym;const c=document.createElement("canvas");c.width=200;c.height=160;const g=c.getContext("2d",{willReadFrequently:true});drawVehicleOn(g,b,100,70,0,62,30,{style:k,h:5,...opts});return g.getImageData(0,0,200,160).data};')();
    const eq=(a,b)=>a.every((v,i)=>v===b[i]),check=(v,msg)=>{if(!v)throw Error(msg)},px=(a,x,y)=>{const o=(y*200+x)*4;return a.slice(o,o+4)},white=(a)=>a[0]===255&&a[1]===255&&a[2]===255&&a[3]===255;
    let tested=0,arrowCore=0;
    for(const deco of [false,true]){
     const normal={color:1,cap:16,len:5,load:0,st:'lot'},split={...normal,sc:6},hidden={...normal,hid:true},locked={...normal,lock:3},bus={...normal,cap:40,len:7,load:8};
     for(const b of [normal,split,hidden,locked,bus]){const o={deco,arrow:true,sym:true,seats:b===bus};const c=window.paint('classic',b,o),p=window.paintPrior('classic',b,o);check(eq(c,p),'classic parity '+JSON.stringify(b)+' '+deco+' diff='+c.reduce((n,v,i)=>n+(v!==p[i]),0));tested++}
     for(const k of keys.slice(1)){
      for(const b of [hidden,locked])check(eq(window.paint(k,b,{deco,arrow:true,sym:true}),window.paint('classic',b,{deco,arrow:true,sym:true})),k+' changed special vehicle');
      const plain=window.paint('classic',normal,{deco}),style=window.paint(k,normal,{deco});check(!eq(plain,style),k+' no decoration');
      for(let y=66;y<=74;y++)for(let x=80;x<=120;x++)check(eq(px(plain,x,y),px(style,x,y)),k+' changed central paint');
      const baseSplit=window.paint('classic',split,{deco}),styledSplit=window.paint(k,split,{deco});
      for(let y=57;y<=82;y++)check(eq(px(baseSplit,100,y),px(styledSplit,100,y)),k+' changed split seam');
      const before=window.paint('classic',normal,{deco,arrow:false}),arrow=window.paint('classic',normal,{deco,arrow:true}),actual=window.paint(k,normal,{deco,arrow:true});
      for(let y=58;y<=82;y++)for(let x=100;x<=130;x++)if(white(px(arrow,x,y))&&!white(px(before,x,y))){check(white(px(actual,x,y)),k+' changed arrow core');arrowCore++}
      const symbol=window.paint('classic',normal,{deco,sym:true}),actualSym=window.paint(k,normal,{deco,sym:true});
      for(let y=51;y<=55;y++)for(let x=97;x<=103;x++)check(eq(px(symbol,x,y),px(actualSym,x,y)),k+' changed symbol');
      tested++;
     }
    }
    check(arrowCore>0,'arrow test exercised white pixels');return{tested,arrowCore};
  },{defs,veh,prior,keys});
  assert.ok(stats.tested>=38);console.log('PASS actual vehicle painter: '+stats.tested+' cases, '+stats.arrowCore+' preserved arrow pixels; classic parity, 2D and 3D overlay, hidden/locked, center paint, split seam and symbols');
  await pixel.close();
  for(const width of [390,744]){
   const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
   await page.addInitScript(()=>{if(!localStorage.getItem('parkle2'))localStorage.setItem('parkle2',JSON.stringify({v:1,level:307,max:307,coins:1250,lbName:'Styles Test',pid:'a'.repeat(32),sound:false,music:false,vib:false,fx:false,wx:false,g3:false,sym:true,goalsSplash:false,bakPrompt:1,seenSys:{goal:1,req:1,par:1,route:1,mom:1},anaQ:[],own:{style:['classic','stripes','gold'],hat:['none','cap','satchel']},eq:{style:'gold',hat:'satchel'}}));localStorage.setItem('parkle2.tinfix1','1');localStorage.setItem('parkle2.tinfix3','1');window.__noPresim=true;});
   await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__p2&&window.__p2.floorReady());
   await page.evaluate(()=>{document.getElementById('title').hidden=true;window.__p2.openShop('title','looks')});
   await page.waitForFunction(()=>document.querySelectorAll('.styleGrid .attireArt').length===15);
   const read=()=>page.evaluate(()=>({coins:window.__p2.save.coins,style:window.__p2.save.eq.style,own:window.__p2.save.own.style,hat:window.__p2.save.eq.hat,level:window.__p2.save.level,max:window.__p2.save.max}));
   const initial=await read();assert.equal(initial.style,'gold');assert.equal(initial.coins,1250);
   for(const k of keys){const card=page.locator('[data-a="style-preview:'+k+'"]');await card.click();assert.equal(await card.getAttribute('aria-pressed'),'true');assert.deepEqual(await read(),initial,'preview must not change save')}
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.styleHero img,.styleGrid .attireArt img')].every(i=>i.complete&&i.naturalWidth>0)));
   await page.locator('[data-a="look:style:wave"]').click();let after=await read();assert.equal(after.coins,1150);assert.equal(after.style,'wave');assert.ok(after.own.includes('wave'));assert.equal(after.hat,'satchel');
   await page.locator('[data-a="eq:style:stripes"]').click();assert.equal((await read()).style,'stripes');assert.equal((await read()).coins,1150);
   await page.locator('[data-a="eq:style:wave"]').click();assert.equal((await read()).style,'wave');
   if(process.env.STYLES_SHOT){await page.evaluate(()=>document.querySelector('.shop').scrollTop=0);await page.screenshot({path:process.env.STYLES_SHOT.replace('.png','-'+width+'.png')})}
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__p2&&window.__p2.floorReady());
   assert.deepEqual(await read(),{...after,style:'wave'});
   await page.evaluate(()=>{document.getElementById('modal').hidden=true;document.getElementById('title').hidden=true;window.__p2.startLevel(307)});await page.waitForFunction(()=>window.__p2.floorReady());await page.waitForTimeout(150);
   const state=await read();assert.equal(state.level,307);assert.equal(state.max,307);assert.equal(state.coins,1150);assert.equal(state.style,'wave');assert.equal(state.hat,'satchel');assert.ok(state.own.includes('stripes')&&state.own.includes('gold')&&state.own.includes('wave'));
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px: all 15 previews, purchase, legacy equip, reload persistence, attire retained, level 307, zero page errors');
   await page.close();
  }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
