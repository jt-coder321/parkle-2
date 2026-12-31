const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const noop=()=>{};const handlers={},els={},created=[];
function qsa(root,cls,out){for(const c of root.children){if(typeof c.className==='string'&&c.className.split(' ').includes(cls))out.push(c);qsa(c,cls,out)}return out}
function el(id){const o={id,insertAdjacentHTML(pos,html){this.innerHTML=html},style:{},children:[],value:'',offsetLeft:40,offsetWidth:90,setAttribute:noop,classList:{add:noop,remove:noop,toggle:noop},addEventListener:(t,f)=>{handlers[id+':'+t]=f},appendChild(k){o.children.push(k);return k},append(...ks){o.children.push(...ks)},insertBefore(k,ref){const ix=ref?o.children.indexOf(ref):-1;if(ix<0)o.children.push(k);else o.children.splice(ix,0,k);return k},querySelector:sel=>qsa(o,sel.slice(1),[])[0]||{focus:noop,appendChild:noop,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop},querySelectorAll:sel=>qsa(o,sel.slice(1),[]),hidden:true,textContent:'',innerHTML:'',dataset:{}};
 Object.defineProperty(o,'firstChild',{get:()=>o.children[0]||null});
 Object.defineProperty(o,'onclick',{set(f){handlers[id+':click']=f}});return o}
let cvs=createCanvas(10,10);const cvEl=el('cv');
Object.defineProperty(cvEl,'width',{get:()=>cvs.width,set:v=>{cvs.width=v}});Object.defineProperty(cvEl,'height',{get:()=>cvs.height,set:v=>{cvs.height=v}});
cvEl.getContext=()=>cvs.getContext('2d');els.cv=cvEl;
global.document={body:{appendChild:noop},getElementById:id=>els[id]||(els[id]=el(id)),createElement:t=>{if(t==='canvas'){const c=createCanvas(10,10);c.appendChild=()=>{};return c}const e=el('c'+created.length);created.push(e);return e},addEventListener:noop,hidden:false,querySelector:()=>null,querySelectorAll:()=>[]};
global.window=global;global.matchMedia=()=>({matches:false});global.localStorage={getItem:()=>null,setItem:noop};
global.innerWidth=412;global.innerHeight=915;global.devicePixelRatio=2;global.addEventListener=(t,f)=>{};
let raf=null,T=0;global.requestAnimationFrame=f=>{raf=f};global.performance={now:()=>T};
global.navigator={};const timers=[];global.setTimeout=(f,ms)=>{timers.push([T+ms,f])};global.clearTimeout=noop;
global.PARKLE2_SB={url:'https://x.supabase.co',key:'k'};
const assert=require('node:assert/strict'),writes=[];
const list=[{id:'u-2',name:'Ana',level:30,name_border:'stormline',banner:'stripe'},
 {id:'u-3',name:'Max',level:20,name_border:'<invalid>'}];
global.fetch=async(url,opts)=>{
 let data=[];
 if(url.includes('signup'))data={access_token:'t',expires_in:3600,user:{id:'u-1'}};
 if(url.includes('set_border')){const b=JSON.parse(opts.body);assert.match(b.p_pid,/^[0-9a-f]{32}$/);writes.push(b.p_border);data=true}
 if(url.includes('select=id'))data=list;
 if(url.includes('parkle2_submit'))data=40;
 return {ok:true,json:async()=>data}};
const errors=[];
eval(fs.readFileSync('game.js','utf8').replace('function anaError(label){','function anaError(label){errors.push(label);'));
const G=window.__p2,sv=G.save,act=G.shopAct;
(async()=>{
 sv.lbName='Jonathan';sv.coins=799;sv.flair={badges:[],colors:[],banners:['stripe'],bannerEq:'stripe'};
 G.sbTest().flairInit();
 G.openShop('title','flair');act('fcat:borders');
 assert.match(G.mcard,/Volt/);assert.match(G.mcard,/border:stormline" disabled/);
 act('border:stormline');act('bequip:stormline');assert.equal(sv.coins,799);assert.equal(sv.flair.borderEq,null);
 sv.coins=900;act('border:bogus');act('border:stormline');act('border:stormline');
 assert.equal(sv.coins,100);assert.deepEqual(sv.flair.borders,['stormline']);assert.equal(sv.flair.borderEq,'stormline');
 assert.equal(sv.flair.bannerEq,'stripe');act('tab:mine');assert.match(G.mcard,/Volt/);
 act('bequip:stormline');assert.equal(sv.flair.borderEq,null);act('bequip:stormline');
 assert.equal(sv.coins,100);assert.equal(sv.flair.borderEq,'stormline');
 const merged=G.mergeSave({max:30,flair:{borders:[]}},JSON.parse(JSON.stringify(sv)));
 assert(merged.flair.borders.includes('stormline'));
 G.leaderMenu('title');for(let i=0;i<12;i++)await new Promise(r=>setImmediate(r));
 assert.equal(writes.at(-1),'stormline');
 const names=els.ldList.querySelectorAll('.pmname');
 assert.match(names.find(n=>n.textContent==='Ana').innerHTML,/rankBorder/);
 assert(!names.find(n=>n.textContent==='Max').innerHTML.includes('rankBorder'));
 const sql=fs.readFileSync('../supabase/parkle2_borders.sql','utf8');
 act('tab:flair');act('fcat:borders');
 const offers=[...G.mcard.matchAll(/data-a="border:([a-z]+)"[^>]*><span class="coin"><\/span>(\d+)/g)];
 assert.equal(offers.length,17);
 for(const [,key,amount] of offers){
  if(sv.flair.borders.length===17){
   assert.match(G.mcard,/17 of 18/);assert.match(G.mcard,/Own all 18 frames/);
   assert(!G.mcard.includes('data-a="border:halo"'));
   const before=sv.flair.borderEq;
   sv.flair.borders.push(key+'fake','halo','stormline');
   sv.coins=5000;act('border:halo');act('bequip:halo');
   assert.equal(sv.coins,5000);assert.equal(sv.flair.borderEq,before);
   sv.flair.borders.splice(17);
  }
  const price=Number(amount);assert(price>=400&&price<=1000);
  assert(sql.includes("'"+key+"'"));
  sv.coins=price-1;act('border:'+key);assert.equal(sv.coins,price-1);
  sv.coins=price;act('border:'+key);assert.equal(sv.coins,0);assert.equal(sv.flair.borderEq,key);
  sv.coins=1000;act('border:'+key);assert.equal(sv.coins,1000);
 }
 assert.equal(new Set(sv.flair.borders).size,18);
 assert.match(G.mcard,/18 of 18 · Unlocked/);
 assert(sql.includes("'halo'"));assert(!G.mcard.includes('data-a="border:halo"'));
 act('border:halo');assert.equal(sv.coins,1000);assert.equal(sv.flair.borders.length,18);
 act('bequip:halo');assert.equal(sv.flair.borderEq,'halo');
 G.sbTest().flairInit();assert.equal(sv.flair.borderEq,'halo');
 act('tab:mine');assert.match(G.mcard,/Prism Halo/);assert.match(G.mcard,/class="eqd" data-a="bequip:halo"/);
 act('bequip:halo');assert.equal(sv.flair.borderEq,null);assert.equal(sv.coins,1000);
 act('tab:flair');
 sv.fx=false;act('fcat:borders');assert(!G.mcard.includes('animation:rb'));
 const savedFetch=global.fetch;
 for(const mode of ['http','network','missing']){
  global.fetch=async(url,opts)=>{
   if(!url.includes('set_border'))return savedFetch(url,opts);
   if(mode==='missing')return {ok:true,json:async()=>false};
   if(mode==='network')throw Error('offline');
   return {ok:false,status:404}};
  act('bequip:stormline');
  for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));
  assert(errors.includes(mode==='missing'?'frame:no_row':mode==='network'?'frame:network':'frame:http:404'));
 }
 global.fetch=savedFetch;
 const before=writes.length;act('bequip:stormline');
 for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));
 assert(writes.length>before);
 console.log('PASS border price, ownership, toggle, merge, sync, remote and invalid keys');
 process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)});
