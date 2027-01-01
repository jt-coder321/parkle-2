'use strict';
// Emulator only. Both APKs have an isolated .qa package, debug signing and no
// INTERNET permission. Never install or replace a production-signed app.
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const pkg='com.jtcoder.parkle2.qa', activity=pkg+'/com.jtcoder.parkle2.MainActivity';
const [mode,baseApk,candidateApk]=process.argv.slice(2);
const adb=(...args)=>execFileSync('adb',args,{encoding:'utf8',timeout:120000}).trim();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const flair={badges:['bus'],badgeEq:'bus',colors:['crimson'],colorEq:'crimson',banners:['stripe'],bannerEq:'stripe',borders:['rosewater'],borderEq:'rosewater'};
function verify(s){assert.equal(s.max,238);assert.equal(s.level,238);assert.equal(s.coins,1337);for(const [k,v] of Object.entries(flair))assert.deepEqual(s.flair[k],v,`saved ${k}`);assert.match(s.pid,/^[0-9a-f]{32}$/)}
async function connect(){
  for(let i=0;i<90;i++){
    try{const pid=adb('shell','pidof',pkg).split(/\s+/)[0];if(!/^\d+$/.test(pid))throw Error('app not running');
      adb('forward','tcp:9222','localabstract:webview_devtools_remote_'+pid);
      const pages=await(await fetch('http://127.0.0.1:9222/json/list',{signal:AbortSignal.timeout(2000)})).json();
      const page=pages.find(p=>p.url.startsWith('file:///android_asset/game/index.html')&&p.webSocketDebuggerUrl);
      if(!page)throw Error('offline bundled page not ready');
      const ws=new WebSocket(page.webSocketDebuggerUrl);
      await new Promise((res,rej)=>{const timer=setTimeout(()=>rej(Error('CDP connection timeout')),3000);ws.addEventListener('open',()=>{clearTimeout(timer);res()},{once:true});ws.addEventListener('error',()=>{clearTimeout(timer);rej(Error('CDP connection error'))},{once:true})});
      let id=0;
      const evaluate=expression=>new Promise((res,rej)=>{const n=++id;const timer=setTimeout(()=>{ws.removeEventListener('message',on);rej(Error('CDP evaluate timeout'))},5000);function on(e){const v=JSON.parse(e.data);if(v.id!==n)return;clearTimeout(timer);ws.removeEventListener('message',on);if(v.error||v.result?.exceptionDetails)rej(Error('WebView evaluation failed'));else res(v.result.result.value)}ws.addEventListener('message',on);ws.send(JSON.stringify({id:n,method:'Runtime.evaluate',params:{expression,returnByValue:true,awaitPromise:true}}))});
      if(await evaluate('!!(window.__p2 && window.ParkleNative && window.__p2.state === "title")'))return {evaluate,close:()=>ws.close()};ws.close();
    }catch(e){} await wait(1000);
  } throw Error('Bundled WebView did not reach offline title and expose native bridge');
}
async function launch(){adb('shell','am','force-stop',pkg);adb('shell','am','start','-W','-n',activity);return connect()}
async function snapshot(c){return c.evaluate('({game:window.__p2.save,local:JSON.parse(localStorage.getItem("parkle2")),native:JSON.parse(ParkleNative.getSave())})')}
(async()=>{assert.equal(mode,'emulator');assert.ok(baseApk&&candidateApk);assert.equal(adb('shell','getprop','ro.kernel.qemu'),'1','refuse physical device');
  try{adb('uninstall',pkg)}catch(e){}
  adb('install',baseApk);let c=await launch();
  await c.evaluate(`(()=>{const G=window.__p2,s=G.save;s.max=s.level=238;s.coins=1337;s.bakPrompt=1;s.goalsSplash=false;if(!/^[0-9a-f]{32}$/.test(s.pid||'')){s.pid='a'.repeat(32);s.identityStamp=1;}s.flair=${JSON.stringify(flair)};G.goHome();return true})()`);
  const old=await snapshot(c);verify(old.game);verify(old.local);verify(old.native);const pid=old.game.pid;c.close();
  console.log('PASS baseline APK created and persisted synthetic progress/coins/four equipped Flairs in WebView and native storage');
  adb('shell','am','force-stop',pkg);adb('install','-r',candidateApk);c=await launch();
  let after=await snapshot(c);verify(after.game);assert.equal(after.game.pid,pid);verify(after.native);c.close();
  console.log('PASS in-place candidate APK upgrade preserved identity, progress, coins and all four Flairs');
  c=await launch();after=await snapshot(c);verify(after.game);assert.equal(after.game.pid,pid);verify(after.native);c.close();
  console.log('PASS cold relaunch after upgrade preserved synthetic progress');
})().catch(e=>{console.error('FAIL Android offline QA:',e.message);process.exitCode=1}).finally(()=>{try{adb('forward','--remove','tcp:9222')}catch(e){}});
