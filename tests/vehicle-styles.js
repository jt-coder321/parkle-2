'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const shop=fs.readFileSync('src/p_shop.js','utf8'),veh=fs.readFileSync('src/p_veh.js','utf8');
const ctx=vm.createContext({console});
vm.runInContext(shop.slice(shop.indexOf('const LOOKS='),shop.indexOf('const THEMES='))+'\nthis.items=LOOKS.style.items;\n'+shop.slice(shop.indexOf('function drawStyle('),shop.indexOf('function previewVehicle('))+'\nthis.draw=drawStyle',ctx);
const {items,draw}=ctx,old={classic:0,stripes:60,dots:75,checker:90,gold:150};
assert.equal(items.length,15);assert.equal(new Set(items.map(x=>x.k)).size,15);
for(const [k,p] of Object.entries(old))assert.equal(items.find(i=>i.k===k).p,p,'legacy ownership key and price '+k);
assert.equal(items.filter(i=>i.group==='pattern').length,6);assert.equal(items.filter(i=>i.group==='trim').length,4);assert.equal(items.filter(i=>i.group==='tour').length,5);
for(const {k} of items)for(const [len,wid] of [[30,18],[52,24],[65,33],[90,45]]){
 let ops=[],g=new Proxy({},{get:(t,key)=>key in t?t[key]:((...args)=>{assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)));ops.push([key,...args])}),set:(t,k,v)=>(t[k]=v,true)});
 draw(g,k,len/2,wid/2,len,wid,Math.min(8,wid*.36),'#1468c2');if(k==='classic'){assert.equal(ops.length,0);continue}
 assert.equal(ops[0][0],'save');assert.equal(ops.at(-1)[0],'restore');assert.ok(ops.find(a=>a[0]==='clip'));assert.ok(ops.filter(a=>['fill','stroke','fillRect'].includes(a[0])).length<=4,k+' bounded paint operations');
}
assert.match(shop,/cat!=='style'\|\|LEGACY_STYLES.has\(it.k\)/);
const style=veh.indexOf('if(!hid&&!lk)drawStyle'),split=veh.indexOf("if(b.sc!==undefined&&!hid&&!lk){ctx.fillStyle='#fff'"),sym=veh.indexOf('if(symOn()&&!hid&&!lk)'),arr=veh.indexOf('if(o.arrow&&!hid&&!lk)'),seats=veh.indexOf('if(o.seats&&');
assert.ok(style>0&&style<split&&split<sym&&sym<arr&&arr<seats,'split seam, accessibility markers, arrows and seat indicators above cosmetic layer');
console.log('15 styles; legacy keys/prices, 3 groups, bounded <=4 paint operations at four sizes, cosmetic draw order and daily-deal compatibility passed');
