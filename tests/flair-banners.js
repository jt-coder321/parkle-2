// Flair banners (Dec 30, 2026): catalog integrity against the approved
// flair-banners data (20 banners at a flat 500 + Prism Aurora derived
// from owning all 20, never sold), the runtime-generated BANNER_SVG
// plates, buy/equip/insufficient funds, per-category equip
// independence, union merges, damaged-save cleanup, the dedicated
// parkle2_set_banner sync (submit payload stays the exact live
// six-field shape, banner-free), and board rendering: a second
// profile's banner plates behind their name, junk banners ignored,
// and the drift self-heal. Harness shape follows tests/flair-colors.js
// with a richer element stub (insertBefore/firstChild/offsets) so the
// plate layer can be asserted.
const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const noop=()=>{};const handlers={},els={},created=[];
function qsa(root,cls,out){for(const c of root.children){if(typeof c.className==='string'&&c.className.split(' ').includes(cls))out.push(c);qsa(c,cls,out)}return out}
function el(id){const o={id,style:{},children:[],value:'',offsetLeft:40,offsetWidth:90,setAttribute:noop,classList:{add:noop,remove:noop,toggle:noop},addEventListener:(t,f)=>{handlers[id+':'+t]=f},appendChild(k){o.children.push(k);return k},append(...ks){o.children.push(...ks)},insertBefore(k,ref){const ix=ref?o.children.indexOf(ref):-1;if(ix<0)o.children.push(k);else o.children.splice(ix,0,k);return k},querySelector:sel=>qsa(o,sel.slice(1),[])[0]||{focus:noop,appendChild:noop,style:{},classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop},querySelectorAll:sel=>qsa(o,sel.slice(1),[]),hidden:true,textContent:'',innerHTML:'',dataset:{}};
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
const SRV={level:0,row:{level:12,streak:0,week_levels:0,week_key:''},upserts:[],lastRpc:null,list:[]};
const MODE={rpc404:false,wide400:false,upsert400:false,rpcWide404:false,upsertFail:false,bannerFail:false,listFail:false};
const rpcCalls=[],bannerCalls=[];
global.fetch=async(u,o)=>{const b=o&&o.body?JSON.parse(o.body):null;
 if(u.includes('parkle2_security_version'))return{ok:true,json:async()=>42};
 if(/signup/.test(u))return{ok:true,json:async()=>({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u-1'}})};
 if(/rpc\/parkle2_set_banner/.test(u)){bannerCalls.push(b);if(MODE.bannerFail)return{ok:false,status:500,json:async()=>({})};return{ok:true,json:async()=>true}}
 if(/rpc\/parkle2_set_badge/.test(u))return{ok:true,json:async()=>true};
 if(/rpc\/parkle2_set_color/.test(u))return{ok:true,json:async()=>true};
 if(/rpc\/parkle2_submit/.test(u)){rpcCalls.push(b);
  if(MODE.rpc404||(MODE.rpcWide404&&b.p_streak!==undefined))return{ok:false,status:404,json:async()=>({})};SRV.lastRpc=b;SRV.level=Math.max(SRV.level||0,b.p_level);return{ok:true,json:async()=>SRV.level}}
 if(/rpc\/parkle2_set_/.test(u))return{ok:true,json:async()=>true};
 if(/on_conflict/.test(u)){if(MODE.upsertFail)return{ok:false,status:403,json:async()=>({message:'permission denied for table'})};if(MODE.upsert400&&b.streak!==undefined)return{ok:false,status:400,json:async()=>({message:'column does not exist'})};SRV.upserts.push(b);return{ok:true}}
 if(/parkle2_leaders\?select=id/.test(u)){if(MODE.listFail)return{ok:false,status:400,json:async()=>({})};if(MODE.wide400&&/streak/.test(u))return{ok:false,status:400,json:async()=>({})};return{ok:true,json:async()=>SRV.list}}
 if(/select=level,streak/.test(u)){if(MODE.wide400)return{ok:false,status:400,json:async()=>({})};return{ok:true,json:async()=>[SRV.row]}}
 if(/select=level&id/.test(u))return{ok:true,json:async()=>[{level:SRV.row.level}]};
 return{ok:true,json:async()=>[]}};
eval(fs.readFileSync('game.js','utf8').replace('window.PARKLE2_SB={','window.PARKLE2_SB_X={'));
const G=window.__p2,S=G.sbTest(),sv=G.save;
let fail=0;const ok=(c,m)=>{console.log(c?'ok':'FAIL',m);if(!c)fail++};
const press=a=>handlers['mcard:click']({target:{closest:()=>({dataset:{a},disabled:false})}});
const settle=async()=>{for(let i=0;i<200;i++)await new Promise(r=>setImmediate(r))};
const spends=()=>(sv.anaQ||[]).filter(e=>e.event==='coin_spend');
const FX={
 rich:{coins:20000,max:41,lbName:'Banner Fan',pid:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',flair:{badgeEq:'flame',badges:['bus','flame'],colorEq:'teal',colors:['teal']}},
 poor:{coins:499,max:41,lbName:'Banner Fan',pid:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',flair:{}},
 damaged:{coins:0,max:1,lbName:'Damaged Types',pid:'99999999999999999999999999999999',flair:{bannerEq:'aurora',banners:['stripe','stripe',42,null,'waytoolongbannerkeyover24chars','aurora','not-a-banner'],badges:[],colors:[]}},
 mergeA:{max:120,flair:{banners:['stripe','wave'],bannerEq:'wave',badges:[],colors:[]}},
 mergeB:{max:150,flair:{banners:['peaks'],bannerEq:'peaks',badges:[],colors:[]}}};
function loadFx(f){sv.coins=f.coins;sv.max=f.max;sv.lbName=f.lbName;sv.pid=f.pid;sv.lbSent=null;sv.anaQ=[];
 sv.flair=f.flair?JSON.parse(JSON.stringify(f.flair)):{};S.flairInit()}
const cleanFl=f=>{sv.flair=JSON.parse(JSON.stringify(f));S.flairInit();return JSON.parse(JSON.stringify(sv.flair))};
// The approved catalog, verbatim from the design folder's catalog.md.
const EXPECTED=[['stripe','Racing Stripe'],['laurel','Laurel'],['checker','Checkered'],['wave','Ocean Wave'],['peaks','Mountain'],['stars','Starfield'],['sunset','Sunset'],['meadow','Meadow'],['candy','Candy'],['honey','Honeycomb'],['blueprint','Blueprint'],['compass','Compass'],['tread','Tire Track'],['sakura','Sakura'],['tropical','Tropical'],['winter','Winter'],['desert','Desert'],['carnival','Carnival'],['marble','Marble'],['wood','Wooden']];
(async()=>{
 // --- catalog integrity --------------------------------------------------
 ok(S.BANNERS.length===20,'catalog has exactly 20 buyable banners');
 ok(S.BANNER_PRICE===500&&S.BANNERS.reduce((a,b)=>a+b.p,0)===10000,'flat 500 each, full set 10,000, no tiers');
 ok(JSON.stringify(S.BANNER_KEYS)===JSON.stringify(EXPECTED.map(r=>r[0])),'banner keys match the approved set and order');
 ok(EXPECTED.every(([k,n])=>{const b=S.bannerOf(k);return b&&b.n===n&&b.p===500}),'every name matches the approved catalog verbatim at 500');
 ok(!S.BANNER_KEYS.includes('aurora')&&S.bannerOf('aurora')&&S.bannerOf('aurora').p===0,'Prism Aurora is not in the buyable catalog and carries no price');
 ok(S.BANNER_KEYS.every(k=>/^[a-z0-9_+:-]{1,40}$/.test('flair:banner:'+k)),'every spend key fits the live DB charset and length cap');
 const probes=[...S.BANNER_KEYS,'aurora','prism','bus','crimson','Aurora',' stripe','stripe ','','not-a-banner','<script>','stripe;color'];
 ok(JSON.stringify(probes.filter(k=>S.bannerOk(k)))===JSON.stringify([...S.BANNER_KEYS,'aurora']),'bannerOk accepts exactly the 21 approved keys');
 ok(S.BANNER_KEYS.concat('aurora').every(k=>{const s=S.BANNER_SVG[k];return typeof s==='string'&&s.startsWith('<svg')&&s.includes('viewBox="0 0 200 36"')&&s.includes('preserveAspectRatio="none"')&&s.endsWith('</svg>')}),'all 21 plates generate as borderless 300x34 SVGs');
 ok(Object.keys(S.BANNER_SVG).length===21,'BANNER_SVG carries exactly the 21 plates');
 ok(S.BANNER_KEYS.concat('aurora').every(k=>{const h=S.bannerCard(k);return /class="bnrpv"/.test(h)&&/class="bnrname"/.test(h)&&/<button/.test(h)}),'every banner card renders the plate preview with the name over it and a CTA');
 ok(/Own all 20 banners/.test(S.bannerCard('aurora')),'incomplete set: Aurora card is the locked completion slot');
 // --- save shape -----------------------------------------------------------
 ok(sv.flair&&Array.isArray(sv.flair.banners)&&sv.flair.bannerEq===null,'fresh save gains the banner defaults (empty set, no equip)');
 loadFx(FX.damaged);
 ok(JSON.stringify(sv.flair.banners)===JSON.stringify(['stripe','aurora','not-a-banner']),'damaged banners clean to strings <=24 chars, deduped, order kept');
 ok(S.flairBannerEqKey()===null&&S.flairBannerOwns('aurora')===false,'a stored aurora equip/own counts for nothing while the set is incomplete');
 ok(S.flairBannerComplete()===false,'completion is derived from the 20 buyable keys only');
 // --- buy + equip ------------------------------------------------------------
 loadFx(FX.rich);
 G.openShop('title');press('tab:flair');press('fcat:banners');
 ok((G.mcard.match(/class="bdcard/g)||[]).length===21,'Banners grid renders all 21 cards (20 + Aurora)');
 const c0=sv.coins;press('banner:stripe');await settle();
 ok(sv.coins===c0-500,'buying Racing Stripe deducts exactly 500');
 const sp1=spends();ok(sp1.length===1&&sp1[0].booster==='flair:banner:stripe'&&sp1[0].amount===500,'the spend event carries flair:banner:stripe at 500');
 ok(S.flairBannerOwns('stripe')&&sv.flair.bannerEq==='stripe','the first buy auto-equips, like badges and colors');
 ok(bannerCalls.length>=1&&bannerCalls[bannerCalls.length-1].p_banner==='stripe','the auto-equip syncs through parkle2_set_banner');
 press('banner:wave');press('banner:tread');await settle();
 ok(sv.coins===c0-1500&&spends().length===3,'two more buys at exactly 500 each across the catalog');
 press('banner:stripe');await settle();
 ok(sv.coins===c0-1500&&spends().length===3,'re-buying an owned banner is refused, no charge');
 press('banner:aurora');await settle();
 ok(sv.coins===c0-1500&&spends().length===3&&!sv.flair.banners.includes('aurora'),'Aurora can never be bought: no charge, no grant, no spend event');
 press('neq:wave');await settle();
 ok(sv.flair.bannerEq==='wave'&&sv.flair.badgeEq==='flame'&&sv.flair.colorEq==='teal','equipping a banner leaves the badge and color equips untouched');
 ok(bannerCalls[bannerCalls.length-1].p_banner==='wave','the equip syncs the new banner');
 press('neq:wave');await settle();
 ok(sv.flair.bannerEq===null&&bannerCalls[bannerCalls.length-1].p_banner==='','tapping the equipped banner unequips it and syncs the clear');
 ok(S.flairCardSwap('banner','stripe',null)===false,'the in-place card swap no-ops safely without a live shop DOM');
 loadFx(FX.poor);press('banner:peaks');await settle();
 ok(sv.coins===499&&!S.flairBannerOwns('peaks')&&spends().length===0,'insufficient funds: no grant, no charge, no spend event');
 // --- Aurora unlock ------------------------------------------------------------
 loadFx(FX.rich);sv.flair.banners=S.BANNER_KEYS.slice(0,19);S.flairInit();
 ok(!S.flairBannerComplete()&&!S.flairBannerOwns('aurora'),'19 of 20: Aurora still locked');
 press('neq:aurora');await settle();
 ok(sv.flair.bannerEq===null,'19 of 20: Aurora cannot be equipped');
 press('banner:wood');await settle();
 ok(S.flairBannerComplete()&&S.flairBannerOwns('aurora'),'buying the 20th banner derives the Aurora unlock');
 ok(spends().filter(e=>e.booster==='flair:banner:aurora').length===0,'the unlock fires no spend event');
 press('neq:aurora');await settle();
 ok(sv.flair.bannerEq==='aurora','a complete set can equip Prism Aurora');
 sv.flair=JSON.parse(JSON.stringify(sv.flair));S.flairInit();
 ok(sv.flair.bannerEq==='aurora'&&S.flairBannerEqKey()==='aurora','the Aurora equip survives a persist + reload round-trip');
 // --- union merges ---------------------------------------------------------------
 const mA={max:FX.mergeA.max,flair:cleanFl(FX.mergeA.flair)},mB={max:FX.mergeB.max,flair:cleanFl(FX.mergeB.flair)};
 const m1=G.mergeSave(mA,mB);
 ok(['stripe','wave','peaks'].every(k=>m1.flair.banners.includes(k))&&m1.flair.banners.length===3,'merged banners are the union of both copies');
 ok(m1.flair.bannerEq==='peaks','the further-progress copy keeps its banner pick when valid');
 // --- sync shape + submit integrity ------------------------------------------------
 ok(bannerCalls.every(b=>Object.keys(b).length===2&&/^[0-9a-f]{32}$/.test(b.p_pid)&&typeof b.p_banner==='string'),'set_banner payload is exactly {p_pid, p_banner} with a 32-hex pid');
 await S.submitLeader(true);
 ok(SRV.lastRpc&&!('p_banner' in SRV.lastRpc)&&Object.keys(SRV.lastRpc).length===6,'submit payload is the live six-field shape, no p_banner');
 ok(rpcCalls.every(b=>!('p_banner' in b)),'no submit in the whole session ever carried a banner');
 const nrpc=rpcCalls.length;sv.flair.bannerEq='wave';await S.submitLeader();
 ok(rpcCalls.length===nrpc,'a banner-only change does not resubmit (the sync carries it)');
 MODE.bannerFail=true;let threw=false;
 try{await S.flairBannerSync()}catch(e){threw=true}
 ok(!threw,'a failed banner sync is silent');
 MODE.bannerFail=false;
 // --- board rendering --------------------------------------------------------------
 const wk=S.weekKey();
 loadFx({coins:0,max:182,lbName:'Banner Fan',pid:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',flair:{banners:['stripe','wave'],bannerEq:'wave',badges:[],colors:[]}});
 SRV.list=[
  {id:'u-9',name:'Wave Rider',level:232,streak:12,week_levels:20,week_key:wk,badge:null,color:null,banner:'wave',updated_at:'2026-12-30T10:00:00Z'},
  {id:'u-8',name:'Aurora Ace',level:209,streak:3,week_levels:9,week_key:wk,badge:null,color:null,banner:'aurora',updated_at:'2026-12-30T09:00:00Z'},
  {id:'rotated-auth-id',pid:sv.pid,name:'Banner Fan',level:182,streak:2,week_levels:6,week_key:wk,badge:null,color:null,banner:'stripe',updated_at:'2026-12-30T08:00:00Z'},
  {id:'u-7',name:'Junk Banner',level:150,streak:0,week_levels:0,week_key:wk,badge:null,color:null,banner:'not-a-banner',updated_at:'2026-12-30T07:00:00Z'},
  {id:'u-6',name:'Plain Carl',level:68,streak:0,week_levels:0,week_key:wk,badge:null,color:null,banner:null,updated_at:'2026-12-30T06:00:00Z'}];
 // the seeded own row says stripe; local equip is wave: drift, on purpose
 const heal0=bannerCalls.length;
 created.length=0;G.leaderMenu('title');await settle();
 const rows=created.filter(e=>typeof e.className==='string'&&e.className.split(' ').includes('pmrow'));
 const nameEl=r=>r.children.find(c=>c.className==='pmname');
 const plateEl=r=>r.children.find(c=>c.className==='bnrel');
 const rowByName=n=>rows.find(r=>{const e=nameEl(r);return e&&e.textContent===n});
 ok(rows.length===5,'board renders all 5 seeded rows');
 const wp=plateEl(rowByName('Wave Rider'));
 ok(!!wp&&wp.innerHTML===S.BANNER_SVG.wave,'a second profile\'s banner plates behind their name');
 ok(wp&&wp.style.cssText.includes('left:35px')&&wp.style.cssText.includes('width:100px')&&wp.style.cssText.includes('height:34px')&&wp.style.cssText.includes('pointer-events:none'),'the plate is name-width + 10px, 34px tall, click-transparent');
 ok(nameEl(rowByName('Wave Rider')).style.position==='relative'&&String(nameEl(rowByName('Wave Rider')).style.zIndex)==='1','the name text rides above its plate');
 const ap=plateEl(rowByName('Aurora Ace'));
 ok(!!ap&&ap.innerHTML===S.BANNER_SVG.aurora&&ap.style.cssText.includes('drop-shadow'),'Prism Aurora plates with its glow on other players too');
 ok(plateEl(rowByName('Banner Fan'))&&plateEl(rowByName('Banner Fan')).innerHTML===S.BANNER_SVG.stripe,'own board row shows the server-reported banner');
 ok(!plateEl(rowByName('Junk Banner'))&&!plateEl(rowByName('Plain Carl')),'a junk banner key and no banner both render plateless');
 ok(bannerCalls.length>=heal0+1&&bannerCalls.length<=heal0+2&&bannerCalls.slice(heal0).every(b=>b.p_pid===sv.pid&&b.p_banner==='wave'),'V42: board load reconciles only our PID and banner');
 created.length=0;press('ldweek');await settle();
 const wrows=created.filter(e=>typeof e.className==='string'&&e.className.split(' ').includes('pmrow'));
 ok(wrows.length>1&&!!wrows.map(r=>r.children.find(c=>c.className==='bnrel')).find(p=>p&&p.innerHTML===S.BANNER_SVG.wave),'the Week tab plates names the same way');
 MODE.listFail=true;G.leaderMenu('title');await settle();
 ok(/pmrow you/.test(els.ldList.innerHTML)&&els.ldList.innerHTML.includes('data-banner="wave"'),'the gold own row carries the locally equipped banner in its markup');
 MODE.listFail=false;
 G.leaderMenu('title');await settle();
 ok(bannerCalls.length>=heal0+4&&bannerCalls.length<=heal0+8&&bannerCalls.slice(heal0).every(b=>b.p_pid===sv.pid&&b.p_banner==='wave'),'V42: repeated loads reconcile only our PID, bounded by two calls per load');
 console.log(fail?fail+' FAILURES':'ALL PASS');
 process.exit(fail?1:0);
})().catch(e=>{console.log('FAIL harness',e&&e.stack||e);process.exit(1)});
