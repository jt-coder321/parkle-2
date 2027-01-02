const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});const store={parkle2:JSON.stringify({coins:20,own:{theme:['meadow','autumn']},eq:{theme:'autumn'}})};global.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.innerWidth=+(process.env.W||412);global.innerHeight=+(process.env.H||915);global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{if(t==='error')global.__err=f};
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
global.navigator={};global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
eval(require('fs').readFileSync('game.js','utf8'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
const S=G.save,log=(...a)=>console.log(...a);let fail=0;const ok=(c,m)=>{if(!c){fail++;log('FAIL',m)}else log('ok',m)};
ok(S.coins===120&&S.lawnRefunded.includes('autumn')&&S.eq.theme==='meadow','legacy wallet refunded at boot');S.max=14;G.startLevel(14);step(200);
const press=a=>handlers['mcard:click']({target:{closest:()=>({dataset:{a},disabled:false})}});
// No coin chip in the gameplay HUD (Midnight Confetti): shop opens from Menu.
handlers['btnPause:click']();step(20);ok(/A little thank-you/.test(G.mcard),'pending refund precedes pause menu');press('lawn-refund-ok');step(20);ok(/Paused/.test(G.mcard)&&/Shop/.test(G.mcard),'pause offers the shop');press('shop');step(50);ok(G.state==='paused','shop opens from Menu and pauses');
ok(/Today's deal/.test(G.mcard)&&/Starter bundle/.test(G.mcard)&&/save 29%/.test(G.mcard)&&/Today's deal/.test(G.mcard),'boosters tab shows deal, starter, packs');
S.coins=5;press('tab:boost');ok(/class="need/.test(G.mcard),'short on coins greys out the price');
S.coins=1000;const ch0={...S.ch};
press('one:lift');ok((S.ch.lift||0)===(ch0.lift||0)+1&&S.coins===975,'buy 1 Lift for 25');
press('pack:pull');ok((S.ch.pull||0)===(ch0.pull||0)+3&&S.coins===940,'buy 3 Pull for 35');
press('pack:lift');ok(S.coins===880&&S.ch.lift===(ch0.lift||0)+4&&!/Buy .*\?<\/h2>/.test(G.mcard),'60 coin pack buys at once, no confirm prompt');
press('starter');ok(S.starter===1&&S.coins===830,'starter bundle bought for 50, no confirm');press('tab:boost');ok(!/Starter bundle/.test(G.mcard),'starter is one time only');
const d=S.deal;log('deal',JSON.stringify(d));press('deal');ok(S.deal.sold===1,'deal bought, no confirm');press('tab:boost');ok(/sold out/.test(G.mcard),'deal shows sold out');
press('tab:looks');ok(/Rally stripes/.test(G.mcard)&&/Micro honeycomb/.test(G.mcard)&&/Premium finishes/.test(G.mcard)&&/Touring details/.test(G.mcard),'looks tab shows 15 styles in three groups');press('cat:hat');ok(/Royal crown/.test(G.mcard)&&/Attire/.test(G.mcard)&&/Mini satchel/.test(G.mcard),'Attire chip and both groups');press('cat:exhaust');ok(/Bubble trail/.test(G.mcard)&&/Lightning/.test(G.mcard)&&!/data-a="cat:theme"/.test(G.mcard),'Exhausts replaces the Lawns chip');S.coins+=700;
press('look:hat:crown');ok(S.own.hat.includes('crown')&&S.eq.hat==='crown','crown bought and worn');
S.coins+=500;press('look:style:stripes');ok(S.eq.style==='stripes','legacy stripes bought and used');
press('cat:style');const preStyleCoins=S.coins,preStyleOwn=JSON.stringify(S.own.style);press('style-preview:wave');ok(/Wave trim/.test(G.mcard)&&S.eq.style==='stripes'&&S.coins===preStyleCoins&&JSON.stringify(S.own.style)===preStyleOwn,'style preview is free and preserves equipment');
press('look:style:wave');ok(S.eq.style==='wave'&&S.coins===preStyleCoins-100&&S.own.style.includes('wave'),'wave purchased at approved price');
press('look:style:wave');ok(S.coins===preStyleCoins-100,'duplicate purchase rejected');press('eq:style:stripes');ok(S.eq.style==='stripes'&&S.own.style.includes('wave'),'legacy style remains equippable');
S.coins+=300;const beforeEx=S.coins;press('cat:exhaust');press('exhaust-preview:bubbles');ok(S.coins===beforeEx&&S.eq.exhaust==='auto'&&!S.own.exhaust.includes('bubbles'),'exhaust preview is free');
press('look:exhaust:bubbles');ok(S.eq.exhaust==='bubbles'&&S.coins===beforeEx-100&&S.own.exhaust.includes('bubbles'),'bubble trail purchase/equip');
press('look:exhaust:bubbles');ok(S.coins===beforeEx-100,'duplicate exhaust purchase rejected');press('eq:exhaust:auto');ok(S.eq.exhaust==='auto','original exhaust restored');
press('eq:exhaust:lightning');ok(S.eq.exhaust==='auto','unowned equip rejected');press('eq:exhaust:bubbles');
press('tab:mine');ok(/Lawns retired/.test(G.mcard)&&/100 coins credited/.test(G.mcard)&&!/data-a="eq:theme:/.test(G.mcard),'refund receipt visible and lawns removed');press('eq:theme:autumn');ok(S.eq.theme==='meadow','retired lawn cannot be equipped');
const preRetired=S.coins;press('look:theme:snow');ok(S.coins===preRetired&&!S.own.theme.includes('snow'),'retired lawn not sold directly');
press('tab:mine');ok(/Royal crown/.test(G.mcard)&&/[2-9] of 17/.test(G.mcard)&&/Using/.test(G.mcard),'my stuff shows owned attire'); // daily deal may add a 4th owned look
press('eq:hat:none');ok(S.eq.hat==='none','switch back to Classic');press('eq:hat:crown');
press('tab:looks');press('cat:hat');const preCoins=S.coins,preOwn=JSON.stringify(S.own.hat);
press('attire-preview:satchel');ok(/Mini satchel/.test(G.mcard)&&S.eq.hat==='crown'&&S.coins===preCoins&&JSON.stringify(S.own.hat)===preOwn,'preview is free, no equip or ownership changes');
press('attire-group:wear');ok(/Mini satchel/.test(G.mcard)&&!/Royal crown/.test(G.mcard),'accessories filter');
press('look:hat:satchel');ok(S.own.hat.includes('satchel')&&S.eq.hat==='satchel'&&S.coins===preCoins-95,'buy mini satchel once at approved price');
press('look:hat:satchel');ok(S.coins===preCoins-95,'reject duplicate accessory purchase');
press('attire-group:hat');ok(/City cap/.test(G.mcard)&&!/Daypack/.test(G.mcard),'hats filter');
press('eq:hat:crown');ok(S.eq.hat==='crown'&&S.own.hat.includes('satchel'),'old crown remains owned and equippable');
press('attire-group:all');
press('look:hat:crown');ok(S.own.hat.filter(x=>x==='crown').length===1,'cannot buy an owned look twice');
press('close');step(20);ok(/Paused/.test(G.mcard),'shop close returns to Pause');press('resume');step(50);ok(G.state==='play','resume returns to play');
G.barKey='';G.updateBar();const b0=els.b0.innerHTML,b2=els.b2.innerHTML;log('bar lift',b0.replace(/<svg.*?<\/svg>/,'[icon]'));log('bar pull',b2.replace(/<svg.*?<\/svg>/,'[icon]'));
ok(/tg ct">\d+</.test(b0)&&/tg ct">\d+</.test(b2),'bought boosters show as a red count on the bar');
const n0=S.ch.lift;G.boost(0);step(30);log('pick after boost',G.state);
press('tab:mine');press('close');step(20);handlers['btnPause:click']();step(20);ok(/Paused/.test(G.mcard)&&/Restart/.test(G.mcard),'pause opens');press('set');step(20);ok(/Settings/.test(G.mcard)&&/Vibration/.test(G.mcard),'settings opens from the gear');press('t:vib');ok(S.vib===false,'vibration off');press('t:fx');ok(S.fx===false,'effects off');press('sdone');step(20);ok(/Paused/.test(G.mcard),'settings goes back to pause');press('resume');step(20);ok(G.state==='play','resume returns to play');
log('coins',S.coins,'ch',JSON.stringify(S.ch),'fail',fail);
process.exit(fail?1:0);
