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
let err=null;try{handlers['btnPause:click']();step(20);press('set');step(20);ok(/Back up progress/.test(G.mcard),'backup row');press('sbak');step(20);ok(/Copy code/.test(G.mcard),'backup screen');press('back');step(20);press('sres');step(20);ok(/Restore from a code/.test(G.mcard),'restore screen');press('go');step(20);press('back');step(20);ok(/Vibration/.test(G.mcard),'back to settings')}catch(e){err=e.message}ok(!err&&!window.__lastErr,'no backup/restore error'+(err||window.__lastErr?': '+(err||window.__lastErr):''));console.log(fail?fail+' failed':'backup all passed');process.exit(fail?1:0);
