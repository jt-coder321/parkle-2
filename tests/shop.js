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
handlers['shopBtn:click']();step(50);ok(G.state==='paused','shop opens from coin chip and pauses');
ok(/Today's deal/.test(G.mcard)&&/Starter bundle/.test(G.mcard)&&/Save 17%/.test(G.mcard),'boosters tab shows deal, starter, packs');
S.coins=50;press('tab:boost');ok(/Need 30 more/.test(G.mcard),'short on coins shows Need N more');
S.coins=1000;const ch0={...S.ch};
press('one:lift');ok((S.ch.lift||0)===(ch0.lift||0)+1&&S.coins===920,'buy 1 Lift for 80');
press('pack:sort');ok((S.ch.sort||0)===(ch0.sort||0)+3&&S.coins===820,'buy 3 Sort for 100');
press('pack:lift');ok(/Buy 3 Lift boosters\?/.test(G.mcard),'200 coin pack asks to confirm');
press('no');ok(S.coins===820&&/Shop/.test(G.mcard),'Back keeps coins');
press('pack:lift');press('yes');ok(S.coins===620&&S.ch.lift===(ch0.lift||0)+4,'confirm buys the pack');
press('starter');ok(S.starter===1&&S.coins===500,'starter bundle bought');press('tab:boost');ok(!/Starter bundle/.test(G.mcard),'starter is one time only');
const d=S.deal;log('deal',JSON.stringify(d));press('deal');if(/\?<\/h2>/.test(G.mcard))press('yes');ok(S.deal.sold===1,'deal bought');press('tab:boost');ok(/Sold out/.test(G.mcard),'deal shows sold out');
press('tab:looks');ok(/Racing stripes/.test(G.mcard)&&/Crown/.test(G.mcard)&&/Snowfield/.test(G.mcard),'looks tab lists styles, hats, themes');
press('look:hat:crown');press('yes');ok(S.own.hat.includes('crown')&&S.eq.hat==='crown','crown bought and worn');
S.coins+=500;press('look:style:stripes');press('yes');ok(S.eq.style==='stripes','stripes bought and used');
S.coins+=300;press('look:theme:autumn');press('yes');ok(S.eq.theme==='autumn','autumn bought and used');
press('tab:mine');ok(/Crown/.test(G.mcard)&&/3 of 6/.test(G.mcard)&&/Using/.test(G.mcard),'my stuff shows owned looks');
press('eq:hat:none');ok(S.eq.hat==='none','switch back to no hat');press('eq:hat:crown');
press('look:hat:crown');ok(S.own.hat.filter(x=>x==='crown').length===1,'cannot buy an owned look twice');
press('close');step(50);ok(G.state==='play','close returns to play');
G.barKey='';G.updateBar();const b0=els.b0.innerHTML,b2=els.b2.innerHTML;log('bar lift',b0.replace(/<svg.*?<\/svg>/,'[icon]'));log('bar sort',b2.replace(/<svg.*?<\/svg>/,'[icon]'));
ok(/tg ct">\d+</.test(b0)&&/tg ct">\d+</.test(b2),'bought boosters show as a red count on the bar');
const n0=S.ch.lift;G.boost(0);step(30);log('pick after boost',G.state);
log('coins',S.coins,'ch',JSON.stringify(S.ch),'fail',fail);
