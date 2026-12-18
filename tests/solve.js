const src=require('fs').readFileSync('run3.js','utf8').split('\n').slice(0,15).join('\n');
eval(src+`
const C0=+(process.env.CAP||0);
function solve(n,limit){
 const lv=G.genLevel(n),P=G.params(n),bs=lv.buses,N=bs.length;
 const C=C0||(lv.beach?200:lv.nf>1?100:140);
 const Q=lv.queue.map(q=>q.c),LG=lv.queue.map(q=>q.lug?1:0),GP=lv.queue.map(q=>q.g||0);
 const gsz={};GP.forEach(g=>{if(g)gsz[g]=(gsz[g]||0)+1});
 const mk=seq=>{const D=G.drain(P,bs,lv.gars,lv.bars,lv.split,false);for(const id of seq)D.go(bs[id]);return D};
 const w=b=>b.heavy?2:1;
 // riders: boarded flags; absorb within a window of the first C riders still waiting
 // a lost-luggage rider waits until one vehicle has filled; a tour group boards all together into one vehicle
 function absorb(st){let prog=true;while(prog){prog=false;
   let seen=0;for(let i=st.qp;i<Q.length&&seen<C;i++){if(st.bd[i])continue;seen++;const c=Q[i];
    if(LG[i]&&!st.fulls)continue;
    if(GP[i]){const g=GP[i],idx=[];let cnt=0;for(let j=st.qp;j<Q.length&&cnt<C;j++){if(st.bd[j])continue;cnt++;if(GP[j]===g)idx.push(j)}
     if(idx.length<gsz[g])continue;const b=st.bays.find(x=>x.c===c&&x.left>=idx.length);if(!b)continue;b.left-=idx.length;idx.forEach(j=>st.bd[j]=1);prog=true;continue}
    const b=st.bays.find(x=>x.c===c&&x.left>0);if(b){b.left--;st.bd[i]=1;prog=true}}
   while(st.qp<Q.length&&st.bd[st.qp])st.qp++;
   const before=st.bays.length;st.bays=st.bays.filter(x=>x.left>0);st.fulls+=before-st.bays.length}}
 const seen=new Set();let nodes=0;
 function dfs(st){if(++nodes>limit)return null;
  absorb(st);
  if(st.seq.length===N&&!st.bays.length&&st.qp>=Q.length)return st.seq;
  const used=st.bays.reduce((a,b)=>a+b.w,0);if(used>=K)return false;
  const key=st.seq.slice().sort((a,b)=>a-b).join(',')+'|'+st.bays.map(b=>b.c+':'+b.left).sort().join(',')+'|'+(st.fulls?1:0);
  if(seen.has(key))return false;seen.add(key);
  const D=mk(st.seq);
  const win={};let cnt=0;for(let i=st.qp;i<Q.length&&cnt<C;i++){if(st.bd[i])continue;cnt++;win[Q[i]]=(win[Q[i]]||0)+1}
  for(const b of st.bays)win[b.c]=(win[b.c]||0)-b.left;
  const can=(b,o)=>!D.locked(b)&&G.canGo(D.eff(b),o||D.o,P.cols,P.rows)>=0;
  const opts=[];for(const id of D.on){const b=bs[id];if(!can(b))continue;
   if(b.tan!==undefined){const p=bs[b.tan];if(!D.on.has(p.id)||D.locked(p))continue;const o2=D.o.slice();G.cellsOf(b).forEach(([x,y])=>o2[y*P.cols+x]=-1);if(G.canGo(D.eff(p),o2,P.cols,P.rows)<0)continue;if(used+2>K)continue;opts.push([id,p.id]);continue}
   if(used+w(b)>K)continue;opts.push([id])}
  opts.sort((a,b)=>(win[bs[b[0]].color]||0)-(win[bs[a[0]].color]||0));
  if(!opts.length)return false;
  for(const o of opts){const s2={seq:[...st.seq,...o],bays:st.bays.map(x=>({...x})).concat(o.map(id=>({c:bs[id].color,left:bs[id].cap,w:w(bs[id])}))),bd:st.bd.slice(),qp:st.qp,fulls:st.fulls};
   const r=dfs(s2);if(r)return r;if(r===null)return null}
  return false}
 const K=4;const r=dfs({seq:[],bays:[],bd:new Uint8Array(Q.length),qp:0,fulls:0});
 const f=lv.feats,ex=['grp','lug','paint','tan','lt','heavy','ferry','gates'].filter(k=>f[k]).join('+');
 return{n,N,riders:Q.length,res:r?'win':r===null?'unknown':'NOWIN',nodes,hard:lv.hard,f,ex}
}
const a=+(process.env.A||1),b=+(process.env.B||40);const bad=[];
for(let n=a;n<=b;n++){const t=Date.now(),r=solve(n,+(process.env.LIM||200000));if(r.res!=='win')bad.push(n);console.log(n,r.res,'veh',r.N,'riders',r.riders,'nodes',r.nodes,r.hard?'hard':'',r.ex,(Date.now()-t)+'ms')}
console.log('BAD',bad.join(','));
`);
