// check the save hand-over merge
const store={parkle2:JSON.stringify({level:2,max:2,coins:120,won:{1:1},own:{style:['classic'],hat:['none'],theme:['meadow']},ch:{lift:1}}),'parkle2.import':JSON.stringify({level:14,max:14,coins:90,won:{1:1,2:1,13:1},own:{style:['classic','gold'],hat:['none','crown'],theme:['meadow']},ch:{lift:3,sort:2},lbName:'Jon'})};
global.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
let save={level:1,max:1,coins:80,sound:true};
try{const s=JSON.parse(localStorage.getItem('parkle2')||'null');if(s)save=Object.assign(save,s)}catch(e){}
// the Android app hands over the save from its built-in copy once: keep the further progress, the most coins, every level beaten and every item owned
try{const im=localStorage.getItem('parkle2.import');if(im){localStorage.removeItem('parkle2.import');const o=JSON.parse(im);if(o&&typeof o==='object'){
 const mg=(a,b)=>{const r=Object.assign({},a);for(const k in b){const x=a[k],y=b[k];if(x===undefined||x===null)r[k]=y;else if(Array.isArray(x)&&Array.isArray(y))r[k]=[...new Set(x.concat(y))];else if(x&&y&&typeof x==='object'&&typeof y==='object')r[k]=mg(x,y);else if(typeof x==='number'&&typeof y==='number'&&k!=='level')r[k]=Math.max(x,y)}return r};
 const cur=save,base=(o.max||1)>(cur.max||1)?o:cur,other=base===o?cur:o;save=mg(base,other);localStorage.setItem('parkle2',JSON.stringify(save))}}}catch(e){}
save.ch=save.ch||{};save.own=Object.assign({style:['classic'],hat:['none'],theme:['meadow']},save.own||{});save.eq=Object.assign({style:'classic',hat:'none',theme:'meadow'},save.eq||{});save.trip=save.trip||0;
if(!save.won){save.won={};for(let i=1;i<(save.max||1);i++)save.won[i]=1} // which levels were beaten, so the level list can show it
console.log(JSON.stringify(save),'import left:',store['parkle2.import']===undefined?'removed':'still there')
