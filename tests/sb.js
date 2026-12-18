const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const [,,W_,H_,LV,MODE]=process.argv;
const noop=()=>{};const handlers={},els={};
function el(id){const o={id,style:{},setAttribute:noop,offsetWidth:1,classList:{add:noop,remove:noop,toggle:noop},addEventListener:(t,f)=>{handlers[id+':'+t]=f},querySelector:()=>({focus:noop}),hidden:true,textContent:'',innerHTML:'',dataset:{}};
 Object.defineProperty(o,'onclick',{set(f){handlers[id+':click']=f}});return o}
let cvs=createCanvas(10,10);const cvEl=el('cv');
Object.defineProperty(cvEl,'width',{get:()=>cvs.width,set:v=>{cvs.width=v}});Object.defineProperty(cvEl,'height',{get:()=>cvs.height,set:v=>{cvs.height=v}});
cvEl.getContext=()=>cvs.getContext('2d');els.cv=cvEl;
global.document={body:{appendChild:(d)=>console.log('ERRBAR',d.textContent)},getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>createCanvas(10,10),addEventListener:noop,hidden:false};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=+W_;global.innerHeight=+H_;global.devicePixelRatio=2;global.addEventListener=(t,f)=>{};
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};
global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;
global.PARKLE2_SB={url:'https://x.supabase.co',key:'k'};const calls=[];global.fetch=async(u,o)=>{calls.push([u,o&&o.method,o&&o.body]);if(/signup/.test(u))return{ok:true,json:async()=>({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u-1'}})};if(/parkle2_leaders\?on_conflict/.test(u))return{ok:true};return{ok:true,json:async()=>[{id:'u-1',name:'Jon',level:7,updated_at:'2026-12-18T00:00:00Z'}]}};
eval(fs.readFileSync('game.js','utf8').replace('window.PARKLE2_SB={','window.PARKLE2_SB_X={'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}

(async()=>{const S=G.sbTest();console.log('SB on',!!S.SB,'board',S.boardOn());G.save.lbName='Jon';G.save.max=8;await S.submitLeader();const rows=await S.sbList();console.log('calls',calls.map(c=>c[0].replace(/https:[^/]+/,'')+' '+(c[1]||'GET')).join(' | '));console.log('rows',JSON.stringify(rows));console.log('sent',JSON.stringify(G.save.lbSent))})();
