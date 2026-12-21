// Rider motion smoothness: records the displayed position of every rider (middle loop and waiting lines)
// every 16 ms frame while a level is played, and reports speeds, speed jumps and snaps.
// Usage: node tests/motion.js   (LV=9,43,100,150 SNAP_PX=12 MAX_LOOP_V=260 SECS=25)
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
eval(require('fs').readFileSync(require('path').join(__dirname,'game.js'),'utf8'));
const G=window.__p2;
function step(ms){for(let t=0;t<ms;t+=16){T+=16;const f=raf;raf=null;f(T);for(const x of timers.slice())if(x[0]<=T){timers.splice(timers.indexOf(x),1);x[1]()}}}

const LV=(process.env.LV||'9,43,100,150').split(',').map(Number);
const SNAP=+(process.env.SNAP_PX||12),MAXV=+(process.env.MAX_LOOP_V||260),MAXV_G=+(process.env.MAX_LOOP_V_GROUPED||700),SECS=+(process.env.SECS||25),DT=16;
const pct=(a,p)=>{if(!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*p))]};
let bad=0;
for(const n of LV){
 G.g3=null;G.startLevel(n);step(300);
 const prev=new Map();const st={loop:{v:[],acc:0,snaps:0},line:{v:[],acc:0,snaps:0}};let tapT=0;
 for(let f=0;f<SECS*1000/DT&&G.state==='play';f++){
  tapT+=DT;if(tapT>=1500){tapT=0;if(G.freeSlot()>=0){const b=G.buses.find(x=>x.st==='lot'&&G.canTap(x)&&G.pathCheck(x).ok);if(b)G.busTap(b.id)}}
  step(DT);
  const seen=[];
  for(const q of G.ring||[]){if(!q||q.dx===undefined)continue;seen.push([q,q.dx,q.dy,'loop'])}
  for(const F of G.feeders||[])for(const q of F.q)seen.push([q,q.x,q.y,'line']);
  for(const[q,x,y,g]of seen){const p=prev.get(q);
   if(p){const d=Math.hypot(x-p.x,y-p.y),v=d/(DT/1000);const S=st[g];S.v.push(v);if(d>SNAP){S.snaps++;if(process.env.DBG&&S.snaps<4)console.log("snap",g,Math.round(d),JSON.stringify({wk:q.wk,pd:q.pd,lane:q.lane,seq:q.seq,x:Math.round(x),y:Math.round(y),px:Math.round(p.x),py:Math.round(p.y),sx:q.sx,sy:q.sy}))}
    if(p.v!==undefined){const a=Math.abs(v-p.v)/(DT/1000);if(a>S.acc)S.acc=a}
    prev.set(q,{x,y,v})}else prev.set(q,{x,y})}
 }
 const fm=S=>`p99 ${Math.round(pct(S.v,.99))} max ${Math.round(S.v.length?S.v.reduce((m,x)=>x>m?x:m,0):0)} px/s, accel max ${Math.round(S.acc)}, snaps ${S.snaps}`;
 console.log(`L${n} loop ${fm(st.loop)} | line ${fm(st.line)}`);
 const lmax=st.loop.v.length?st.loop.v.reduce((m,x)=>x>m?x:m,0):0;
 // Dec 20 (his rule, levels 1-200): a rider far from their color walks briskly so they reach it within 1.5 s
 if(st.loop.snaps+st.line.snaps>0||lmax>(n<=200?MAXV_G:MAXV))bad++;
}
console.log(bad?bad+' level(s) not smooth':'all levels smooth');process.exit(bad?1:0);
