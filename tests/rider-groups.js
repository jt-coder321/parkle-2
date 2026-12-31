// Rider groups past level 500 (Dec 31): levels whose arc has the "grp" feature put some riders in a
// must-ride-together group. Up to 500 every rider-line chunk is one rider, so no group ever formed.
// Past 500 the line comes in chunks of 8-16, so groups of 8-16 formed, often too big for any car of
// their color: they never boarded and the middle loop jammed (517, 520, 537, 540, ... lost on every
// board). From 501 to 900 no group forms now (501-800 shipped Dec 31 in 100-level chunks, then 801-900); the board and cars are unchanged. Later chunks keep
// the old rule until they ship, 100 levels at a time.
const fs=require('fs'),path=require('path');
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
const g1=fs.readFileSync(path.join(__dirname,'..','src','p_game1.js'),'utf8');
ok(/const GRP_OFF_FROM=501,GRP_OFF_TO=900;/.test(g1),'groups are off for levels 501-900');
ok(g1.includes('(F.grp&&k>=6&&r()<.3)&&!(P.n>=GRP_OFF_FROM&&P.n<=GRP_OFF_TO)?++gid:0'),'the group draw still happens, so cars are unchanged');
(function(){const h=760;
 const noop=()=>{};
 const ctxP=new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:100})):(k in t?t[k]:noop),set:(t,k,v)=>{t[k]=v;return true}});
 function el(id){return{id,style:{},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},setAttribute:noop,removeAttribute:noop,offsetWidth:1,addEventListener:noop,set onclick(f){},querySelector:()=>({focus:noop}),querySelectorAll:()=>[],hidden:true,textContent:'',innerHTML:'',dataset:{},getContext:()=>ctxP,toDataURL:()=>'data:',width:0,height:0,appendChild:noop,remove:noop}}
 const els={};
 global.document={getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),addEventListener:noop,hidden:false,body:{appendChild:noop,style:{}},documentElement:{style:{setProperty:noop}},querySelectorAll:()=>[],querySelector:()=>null};
 global.window=global;global.matchMedia=()=>({matches:false});const LS={};global.localStorage={getItem:k=>LS[k]??null,setItem:(k,v)=>{LS[k]=v},removeItem:k=>{delete LS[k]}};
 global.innerWidth=412;global.innerHeight=h;global.devicePixelRatio=2.6;global.addEventListener=noop;
 let raf=null;global.requestAnimationFrame=f=>{raf=f};let T=0;global.performance={now:()=>T};
 global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+(ms||0),f]);return timers.length};global.clearTimeout=noop;global.setInterval=()=>0;global.clearInterval=noop;
 global.fetch=()=>Promise.reject(new Error('offline'));
 let seed=12345;Math.random=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
 (0,eval)(fs.readFileSync(path.join(__dirname,'game.js'),'utf8'));
 const G=window.__p2;
 let inChunk=0,grpIn=0,outGroups=0,grpOut=0;
 for(let n=501;n<=1000;n++){const P=G.params(n);if(!(P.arc&&P.arc.feats&&P.arc.feats.grp))continue;
  const lv=G.genLevel(n),groups=new Set(lv.queue.filter(q=>q.g).map(q=>q.g));
  if(n<=900){grpIn++;if(groups.size){inChunk++;ok(false,'L'+n+' still has '+groups.size+' rider groups')}}
  else{grpOut++;outGroups+=groups.size}}
 ok(grpIn===100,'100 group levels in 501-900 ('+grpIn+')');
 ok(inChunk===0,'no rider group in any of them');
 ok(outGroups>0,'levels 901-1000 keep the old rule until their chunk ships ('+outGroups+' groups over '+grpOut+' levels)');
})();
console.log(fail?fail+' failed':'rider groups all passed');process.exit(fail?1:0);
