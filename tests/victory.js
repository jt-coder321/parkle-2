// Rotating victory designs/phrases: 10 each, random, never repeat last.
const fs=require('fs'),vm=require('vm');
const src=fs.readFileSync('src/p_game2.js','utf8');
const start=src.indexOf('const WIN_PHRASES='),end=src.indexOf('function win()');
if(start<0||end<0)throw new Error('win design code not found');
const store={};const ctx={Math,sessionStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v}},PARKY:'<svg></svg>'};
vm.createContext(ctx);vm.runInContext(src.slice(start,end)+';this.WIN_PHRASES=WIN_PHRASES;this.WIN_DESIGNS=WIN_DESIGNS;this.pickWin=pickWin;',ctx);
let prev=null;const seenD=new Set(),seenP=new Set();
for(let i=0;i<500;i++){const w=ctx.pickWin();seenD.add(w.designIndex);seenP.add(w.phraseIndex);
 if(prev&&(w.designIndex===prev.designIndex||w.phraseIndex===prev.phraseIndex))throw new Error('repeat at '+i);
 if(!ctx.WIN_PHRASES.includes(w.phrase)||!ctx.WIN_DESIGNS[w.designIndex])throw new Error('bad pick');prev=w}
console.log('designs',ctx.WIN_DESIGNS.length,ctx.WIN_DESIGNS.map(d=>d.k).join(','));
console.log('phrases',ctx.WIN_PHRASES.length,ctx.WIN_PHRASES.join(' | '));
console.log('seen designs',seenD.size,'seen phrases',seenP.size,'no-repeat PASS');
if(ctx.WIN_DESIGNS.length!==10||ctx.WIN_PHRASES.length!==10||seenD.size!==10||seenP.size!==10)process.exit(1);
