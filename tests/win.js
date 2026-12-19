const src=require('fs').readFileSync('trans.js','utf8');
eval(src.replace(/G\.startLevel\(1\);[\s\S]*`\);\s*$/,`
const run=require('fs').readFileSync('run2.js','utf8');
G.startLevel(1);step(100);
// play greedily like run2's bot: tap any vehicle with a clear road when a spot is free
for(let i=0;i<4000&&G.state==='play';i++){if(G.freeSlot()>=0){const b=G.buses.find(b=>b.st==='lot'&&G.pathCheck(b).ok);if(b)G.busTap(b.id)}step(48)}
console.log('state',G.state,'coins',G.coins,'chip',els.coins.textContent,'ov',els.ovCoinsN.textContent);
step(1200);console.log('modal hidden',els.modal.hidden,'ovCoins hidden',els.ovCoins.hidden,(els.mcard.innerHTML.match(/Victory!|You did it!|You passed!|Nailed it!|All aboard!|Smooth parking!|Champion!|Woohoo!|Perfect route!|Level cleared!|winwrap|[+]20|data-a="next"/g)||[]).join(','));
const btn={dataset:{a:'next'},disabled:false};handlers['mcard:click']({target:{closest:()=>btn}});
step(100);console.log('after next: state',G.state,'trans',!!G.trans,'chip',els.coins.textContent);step(3000);console.log('then',G.state,'level ring',G.ring.filter(Boolean).length,'feeders',G.feeders.map(F=>F.q.length).join('+'));
\`);`));
