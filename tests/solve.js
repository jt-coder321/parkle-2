const src=require('fs').readFileSync('run3.js','utf8').split('\n').slice(0,15).join('\n');
eval(src+`
const C0=+(process.env.CAP||0);
function solve(n,limit){
 const lv=G.genLevel(n),P=G.params(n),bs=lv.buses,N=bs.length;
 const C=C0||(lv.beach?200:lv.nf>1?100:140);
 const Q=lv.queue.map(q=>q.c);
 const mk=seq=>{const D=G.drain(P,bs,lv.gars,lv.bars,lv.split,false);for(const id of seq)D.go(bs[id]);return D};
 // riders: boarded flags; absorb with window of first C unboarded
 function absorb(st){let prog=true;while(prog){prog=false;
   let seen=0;for(let i=st.qp;i<Q.length&&seen<C;i++){if(st.bd[i])continue;seen++;const c=Q[i];
    const b=st.bays.find(x=>x.c===c&&x.left>0);if(b){b.left--;st.bd[i]=1;prog=true}}
   while(st.qp<Q.length&&st.bd[st.qp])st.qp++;
   st.bays=st.bays.filter(x=>x.left>0)}}
 const seen=new Set();let nodes=0;
 function dfs(st){if(++nodes>limit)return null;
  absorb(st);
  if(st.seq.length===N&&!st.bays.length&&st.qp>=Q.length)return st.seq;
  if(st.bays.length>=K)return false;
  const key=st.seq.slice().sort((a,b)=>a-b).join(',')+'|'+st.bays.map(b=>b.c+':'+b.left).sort().join(',');
  if(seen.has(key))return false;seen.add(key);
  const D=mk(st.seq);
  const win={};let cnt=0;for(let i=st.qp;i<Q.length&&cnt<C;i++){if(st.bd[i])continue;cnt++;win[Q[i]]=(win[Q[i]]||0)+1}
  for(const b of st.bays)win[b.c]=(win[b.c]||0)-b.left;
  const opts=[...D.on].filter(id=>!D.locked(bs[id])&&G.canGo(bs[id],D.o,P.cols,P.rows)>=0).sort((a,b)=>(win[bs[b].color]||0)-(win[bs[a].color]||0));
  if(!opts.length)return false;
  for(const id of opts){const s2={seq:[...st.seq,id],bays:st.bays.map(x=>({...x})).concat([{c:bs[id].color,left:bs[id].cap}]),bd:st.bd.slice(),qp:st.qp};
   const r=dfs(s2);if(r)return r;if(r===null)return null}
  return false}
 const K=4;const r=dfs({seq:[],bays:[],bd:new Uint8Array(Q.length),qp:0});
 return{n,N,riders:Q.length,res:r?'win':r===null?'unknown':'NOWIN',nodes,hard:lv.hard,f:lv.feats}
}
const a=+(process.env.A||1),b=+(process.env.B||40);const bad=[];
for(let n=a;n<=b;n++){const t=Date.now(),r=solve(n,+(process.env.LIM||200000));if(r.res!=='win')bad.push(n);console.log(n,r.res,'veh',r.N,'riders',r.riders,'nodes',r.nodes,r.hard?'hard':'',(Date.now()-t)+'ms')}
console.log('BAD',bad.join(','));
`);
