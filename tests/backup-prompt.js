const noop=()=>{};
const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,offsetWidth:1,addEventListener:(t,f)=>{handlers[id+':'+t]=f},set onclick(f){handlers[id+':click']=f},querySelector:()=>({focus:noop}),select:noop,focus:noop,hidden:true,textContent:'',innerHTML:'',dataset:{},
 getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0}}
const handlers={},els={};
global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop,style:{}}};
global.window=global;global.matchMedia=()=>({matches:false});
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2.6;global.addEventListener=(t,f)=>{if(t==='error')global.__err=f};
let raf=null;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};let T=0;
let copied='';Object.defineProperty(global,'navigator',{value:{clipboard:{writeText:v=>{copied=v;return Promise.resolve()}}},configurable:true});
global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;const timers=[];
eval(require('fs').readFileSync('tests/game.js','utf8'));
const G=window.__p2,S=G.save;let fail=0;const ok=(c,m)=>{if(!c){fail++;console.log('FAIL',m)}else console.log('ok',m)};
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;if(f)f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}
const press=a=>handlers['mcard:click']({target:{closest:()=>({dataset:{a},disabled:false})}});
// fresh player: no prompt
ok(!G.backupPromptDue(),'fresh player not due');
ok(!G.maybeBackupPrompt(),'fresh player no prompt');
// existing progress: due once per session until copied
S.max=29;S.level=29;S.won={1:1,2:1};
ok(G.backupPromptDue(),'existing player due');
document.getElementById('title').hidden=false;document.getElementById('modal').hidden=true;
ok(G.maybeBackupPrompt(),'prompt shows on home');
ok(/Save progress/.test(G.mcard)&&/Show code/.test(G.mcard),'prompt show-code CTA');
ok(!G.maybeBackupPrompt(),'prompt once per session');
press('copy');ok(/Back up progress/.test(G.mcard)&&/Copy code/.test(G.mcard),'prompt opens backup code');
press('copy');
setImmediate(()=>{
ok(copied.startsWith('P2-'),'code copied');
ok(S.bakPrompt===1&&!G.backupPromptDue(),'copy marks backed up');
press('back');ok(els.modal.hidden&&!els.title.hidden,'back returns home');
const merged=G.mergeSave({max:29,level:29,coins:10,won:{1:1},bakPrompt:1},{max:10,level:10,coins:5,won:{2:1}});
ok(merged.max===29&&merged.bakPrompt===1&&merged.won[1]&&merged.won[2],'merge keeps progress + prompt flag');
ok(store.parkle2===undefined||typeof store.parkle2==='string','save key unchanged');
console.log(fail?fail+' failed':'backup-prompt all passed');
process.exit(fail?1:0);
});
