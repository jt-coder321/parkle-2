const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const [,,W_,H_,LV,MODE]=process.argv;
const noop=()=>{};const handlers={},els={};
function el(id){const o={id,style:{},setAttribute:noop,offsetWidth:1,classList:{add:noop,remove:noop,toggle:noop},addEventListener:(t,f)=>{handlers[id+':'+t]=f},querySelector:()=>({focus:noop,appendChild:noop}),appendChild:noop,hidden:true,textContent:'',innerHTML:'',dataset:{}};
 Object.defineProperty(o,'onclick',{set(f){handlers[id+':click']=f}});return o}
let cvs=createCanvas(10,10);const cvEl=el('cv');
Object.defineProperty(cvEl,'width',{get:()=>cvs.width,set:v=>{cvs.width=v}});Object.defineProperty(cvEl,'height',{get:()=>cvs.height,set:v=>{cvs.height=v}});
cvEl.getContext=()=>cvs.getContext('2d');els.cv=cvEl;
global.document={body:{appendChild:(d)=>console.log('ERRBAR',d.textContent)},getElementById:id=>els[id]||(els[id]=el(id)),createElement:t=>{if(t==='canvas'){const c=createCanvas(10,10);c.appendChild=()=>{};return c}return el('c')},addEventListener:noop,hidden:false};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=+W_;global.innerHeight=+H_;global.devicePixelRatio=2;global.addEventListener=(t,f)=>{};
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};
global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;
global.PARKLE2_SB={url:'https://x.supabase.co',key:'k'};const calls=[];global.fetch=async(u,o)=>{calls.push([u,o&&o.method,o&&o.body]);if(/signup/.test(u))return{ok:true,json:async()=>({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u-1'}})};if(/parkle2_leaders\?on_conflict/.test(u))return{ok:true};if(/select=level/.test(u))return{ok:true,json:async()=>[{level:12}]};return{ok:true,json:async()=>[{id:'u-1',name:'Jon',level:12,updated_at:'2026-12-18T00:00:00Z'}]}};
eval(fs.readFileSync('game.js','utf8').replace('window.PARKLE2_SB={','window.PARKLE2_SB_X={'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}

(async()=>{let fail=0;const ok=(c,m)=>{console.log(c?'ok':'FAIL',m);if(!c)fail++};const S=G.sbTest();ok(!!S.SB&&S.boardOn(),'Supabase leaderboard enabled');G.save.lbName='Jon';G.save.max=8;await S.submitLeader();const rows=await S.sbList();console.log('calls',calls.map(c=>c[0].replace(/https:[^/]+/,'')+' '+(c[1]||'GET')).join(' | '));console.log('rows',JSON.stringify(rows));console.log('sent',JSON.stringify(G.save.lbSent));
 // board level never goes down: existing row is 12, local beaten is 7, upsert must send 12
 const ups=calls.filter(c=>/on_conflict/.test(c[0]));ok(ups.length&&JSON.parse(ups[ups.length-1][2]).level===12,'never-lower PASS');
 // a win persist (cloudPush) must schedule a submit even with no claude.ai cloud (DB/USR null)
 G.save.max=20;G.save.seenVer='2.2';S.cloudPush();step(2500);for(let i=0;i<20;i++)await Promise.resolve();
 const ups2=calls.filter(c=>/on_conflict/.test(c[0]));ok(ups2.length>ups.length&&JSON.parse(ups2[ups2.length-1][2]).level===19,'live-submit PASS');console.log(fail?fail+' failed':'leaderboard all passed');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
