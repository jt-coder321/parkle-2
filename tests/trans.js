const src=require('fs').readFileSync('run2.js','utf8');const head=src.slice(0,src.indexOf('let wins'));
eval(head.replace("k==='measureText'?(()=>({width:100})):","k==='measureText'?(()=>({width:100})):k==='createLinearGradient'?(()=>({addColorStop(){}})):")+`
G.startLevel(1);step(200);
// at start the oval is empty and riders are up the road
console.log('start ring',G.ring.filter(Boolean).length,'feeder head pd',G.feeders[0].q[0].pd.toFixed(0),'y',G.feeders[0].q[0].y.toFixed(0));
step(1500);console.log('after 1.7s ring',G.ring.filter(Boolean).length);
step(4000);console.log('after 5.7s ring',G.ring.filter(Boolean).length,'feeders',G.feeders.map(F=>F.q.length).join('+'));
G.transition(2);let seen=[];for(let i=0;i<200;i++){step(16);seen.push(G.state+':'+Math.round(G.camY))}
console.log(seen.filter((x,i)=>i%15==0).join(' '));console.log('final',G.state,G.camY,G.trans);
`);
