const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop}};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=+(process.env.W||412);global.innerHeight=+(process.env.H||915);global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{if(t==='error')global.__err=f};
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
global.navigator={};global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
eval(require('fs').readFileSync('game.js','utf8'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
const S=G.save,log=(...a)=>console.log(...a);let fail=0;const ok=(c,m)=>{if(!c){fail++;log('FAIL',m)}else log('ok',m)};
S.max=14;G.startLevel(14);step(200);
const press=a=>handlers['mcard:click']({target:{closest:()=>({dataset:{a},disabled:false})}});
// No coin chip in the gameplay HUD (Midnight Confetti): shop opens from Menu.
handlers['btnPause:click']();step(20);ok(/Paused/.test(G.mcard)&&/Shop/.test(G.mcard),'pause offers the shop');press('shop');step(50);ok(G.state==='paused','shop opens from Menu and pauses');
ok(/Today's deal/.test(G.mcard)&&/Starter bundle/.test(G.mcard)&&/save 29%/.test(G.mcard)&&/Today's deal/.test(G.mcard),'boosters tab shows deal, starter, packs');
S.coins=5;press('tab:boost');ok(/class="need/.test(G.mcard),'short on coins greys out the price');
S.coins=1000;const ch0={...S.ch};
press('one:lift');ok((S.ch.lift||0)===(ch0.lift||0)+1&&S.coins===975,'buy 1 Lift for 25');
press('pack:pull');ok((S.ch.pull||0)===(ch0.pull||0)+3&&S.coins===940,'buy 3 Pull for 35');
press('pack:lift');ok(/Buy 3 Lift boosters\?/.test(G.mcard),'60 coin pack asks to confirm');
press('no');ok(S.coins===940&&/Shop/.test(G.mcard),'Back keeps coins');
press('pack:lift');press('yes');ok(S.coins===880&&S.ch.lift===(ch0.lift||0)+4,'confirm buys the pack');
press('starter');press('yes');ok(S.starter===1&&S.coins===830,'starter bundle bought for 50');press('tab:boost');ok(!/Starter bundle/.test(G.mcard),'starter is one time only');
const d=S.deal;log('deal',JSON.stringify(d));press('deal');if(/\?<\/h2>/.test(G.mcard))press('yes');ok(S.deal.sold===1,'deal bought');press('tab:boost');ok(/sold out/.test(G.mcard),'deal shows sold out');
press('tab:looks');ok(/Racing stripes/.test(G.mcard),'looks tab shows styles');press('cat:hat');ok(/Crown/.test(G.mcard),'hats chip');press('cat:theme');ok(/Snowfield/.test(G.mcard),'lawns chip');S.coins+=700;
press('look:hat:crown');press('yes');ok(S.own.hat.includes('crown')&&S.eq.hat==='crown','crown bought and worn');
S.coins+=500;press('look:style:stripes');press('yes');ok(S.eq.style==='stripes','stripes bought and used');
S.coins+=300;press('look:theme:autumn');press('yes');ok(S.eq.theme==='autumn','autumn bought and used');
press('tab:mine');ok(/Crown/.test(G.mcard)&&/[2-9] of 6/.test(G.mcard)&&/Using/.test(G.mcard),'my stuff shows owned looks'); // daily deal may add a 4th owned look
press('eq:hat:none');ok(S.eq.hat==='none','switch back to no hat');press('eq:hat:crown');
press('look:hat:crown');ok(S.own.hat.filter(x=>x==='crown').length===1,'cannot buy an owned look twice');
press('close');step(20);ok(/Paused/.test(G.mcard),'shop close returns to Pause');press('resume');step(50);ok(G.state==='play','resume returns to play');
G.barKey='';G.updateBar();const b0=els.b0.innerHTML,b2=els.b2.innerHTML;log('bar lift',b0.replace(/<svg.*?<\/svg>/,'[icon]'));log('bar pull',b2.replace(/<svg.*?<\/svg>/,'[icon]'));
ok(/tg ct">\d+</.test(b0)&&/tg ct">\d+</.test(b2),'bought boosters show as a red count on the bar');
const n0=S.ch.lift;G.boost(0);step(30);log('pick after boost',G.state);
press('tab:mine');press('close');step(20);handlers['btnPause:click']();step(20);ok(/Paused/.test(G.mcard)&&/Restart/.test(G.mcard),'pause opens');press('set');step(20);ok(/Settings/.test(G.mcard)&&/Vibration/.test(G.mcard),'settings opens from the gear');press('t:vib');ok(S.vib===false,'vibration off');press('t:fx');ok(S.fx===false,'effects off');press('sdone');step(20);ok(/Paused/.test(G.mcard),'settings goes back to pause');press('resume');step(20);ok(G.state==='play','resume returns to play');
log('coins',S.coins,'ch',JSON.stringify(S.ch),'fail',fail);
process.exit(fail?1:0);
