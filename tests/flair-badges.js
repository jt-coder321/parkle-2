// Flair badges (Dec 30, 2026): catalog integrity, buy/equip/insufficient
// funds, the Prism Star completion unlock (derived, never purchasable),
// the coin_spend keys against the live DB charset, the dedicated
// parkle2_set_badge sync (the parkle2_submit payload stays the exact
// live six-field shape, badge-free), board rendering with badges, and
// the name rule (letters/numbers/single spaces only) at entry and on
// board load.
// Harness shape follows tests/boards.js + the press() pattern of shop.js.
const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const noop=()=>{};const handlers={},els={},created=[];
function el(id){const o={id,style:{},children:[],value:'',setAttribute:noop,offsetWidth:1,classList:{add:noop,remove:noop,toggle:noop},addEventListener:(t,f)=>{handlers[id+':'+t]=f},querySelector:()=>({focus:noop,appendChild:noop}),appendChild(k){o.children.push(k)},append(...ks){o.children.push(...ks)},hidden:true,textContent:'',innerHTML:'',dataset:{}};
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
const MODE={rpc404:false,wide400:false,upsert400:false,rpcWide404:false,upsertFail:false,badgeFail:false};
const rpcCalls=[],badgeCalls=[];
global.fetch=async(u,o)=>{const b=o&&o.body?JSON.parse(o.body):null;
 if(u.includes('parkle2_security_version'))return{ok:true,json:async()=>42};
 if(/signup/.test(u))return{ok:true,json:async()=>({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u-1'}})};
 if(/rpc\/parkle2_set_badge/.test(u)){badgeCalls.push(b);if(MODE.badgeFail)return{ok:false,status:500,json:async()=>({})};return{ok:true,json:async()=>true}}
 if(/rpc\/parkle2_submit/.test(u)){rpcCalls.push(b);
  if(MODE.rpc404||(MODE.rpcWide404&&b.p_streak!==undefined))return{ok:false,status:404,json:async()=>({})};SRV.lastRpc=b;SRV.level=Math.max(SRV.level||0,b.p_level);return{ok:true,json:async()=>SRV.level}}
 if(/rpc\/parkle2_set_/.test(u))return{ok:true,json:async()=>true};
 if(/on_conflict/.test(u)){if(MODE.upsertFail)return{ok:false,status:403,json:async()=>({message:'permission denied for table'})};if(MODE.upsert400&&b.streak!==undefined)return{ok:false,status:400,json:async()=>({message:'column does not exist'})};SRV.upserts.push(b);return{ok:true}}
 if(/parkle2_leaders\?select=id/.test(u)){if(MODE.wide400&&/streak/.test(u))return{ok:false,status:400,json:async()=>({})};return{ok:true,json:async()=>SRV.list}}
 if(/select=level,streak/.test(u)){if(MODE.wide400)return{ok:false,status:400,json:async()=>({})};return{ok:true,json:async()=>[SRV.row]}}
 if(/select=level&id/.test(u))return{ok:true,json:async()=>[{level:SRV.row.level}]};
 return{ok:true,json:async()=>[]}};
eval(fs.readFileSync('game.js','utf8').replace('window.PARKLE2_SB={','window.PARKLE2_SB_X={'));
const G=window.__p2,S=G.sbTest(),sv=G.save;
let fail=0;const ok=(c,m)=>{console.log(c?'ok':'FAIL',m);if(!c)fail++};
const press=a=>handlers['mcard:click']({target:{closest:()=>({dataset:{a},disabled:false})}});
const settle=async()=>{for(let i=0;i<200;i++)await new Promise(r=>setImmediate(r))};
(async()=>{
 // --- catalog integrity -------------------------------------------------
 ok(S.BADGES.length===20,'catalog has exactly 20 buyable badges');
 ok(S.BADGES.reduce((a,b)=>a+b.p,0)===9100,'full set costs 9,100 coins');
 ok(S.BADGES.filter(b=>b.p===400).length===12&&S.BADGES.filter(b=>b.p===500).length===5&&S.BADGES.filter(b=>b.p===600).length===3,'price tiers: 12 at 400, 5 at 500, 3 elite at 600');
 ok(!S.BADGES.some(b=>b.k==='prism')&&!!S.BADGE_SVG.prism,'Prism Star is not in the buyable catalog but has art');
 ok(S.BADGE_KEYS.every(k=>/^[a-z0-9]+$/.test(k)&&/^[a-z0-9_+:-]{1,40}$/.test('flair:badge:'+k)),'every spend key fits the live DB charset and length cap');
 ok(S.BADGE_KEYS.every(k=>S.BADGE_SVG[k].startsWith('<svg viewBox="0 0 48 48">')),'every badge has its approved SVG art');
 // every card shares the fixed structure the baseline rule needs:
 // icon box, reserved-height name, then the CTA
 ok(S.BADGE_KEYS.concat('prism').every(k=>{const h=S.badgeCard(k);return /class="bicon"/.test(h)&&/class="bname"/.test(h)&&/<button/.test(h)&&h.indexOf('bicon')<h.indexOf('bname')&&h.indexOf('bname')<h.indexOf('<button')}),'all 21 cards share the icon/name/CTA structure');
 ok(/Own all 20 badges/.test(S.badgeCard('prism')),'incomplete set: Prism Star card is the locked grail slot');
 // --- name rule ----------------------------------------------------------
 const cn=S.cleanName;
 ok(cn('Tin')==='Tin'&&cn('ViVi')==='ViVi'&&cn('Jonathan')==='Jonathan'&&cn('Glolunasky')==='Glolunasky'&&cn('Elaine')==='Elaine','existing real names pass unchanged');
 ok(cn('Crazy Carl')==='Crazy Carl','single space between words kept');
 ok(cn('Crazy  Carl')==='Crazy Carl','double spaces collapse to one');
 ok(cn('  Tin  ')==='Tin','edge spaces trimmed');
 ok(cn('José')==='Jos'&&cn('naïve')==='nave','accented/fancy letters removed');
 ok(cn('Name\u{1F600}')==='Name'&&cn('a\u{1F525}b')==='ab','emojis removed');
 ok(cn('C++')==='C'&&cn('under_score')==='underscore'&&cn('dash-name')==='dashname'&&cn('<b>x</b>')==='bxb','symbols removed');
 ok(cn('ABCDEFGHIJKLMNO P')==='ABCDEFGHIJKLMNO','16-char cap leaves no trailing space');
 ok(cn('')===''&&cn(null)===''&&cn('!!!')==='','empty and symbol-only names clean to empty');
 // --- save shape ---------------------------------------------------------
 ok(sv.flair&&Array.isArray(sv.flair.badges)&&sv.flair.badges.length===0&&sv.flair.badgeEq===null,'fresh save gains flair defaults');
 sv.flair={badges:['bus','bus',7,'crown'],badgeEq:'gem'};S.flairInit();
 ok(sv.flair.badges.join()==='bus,crown'&&sv.flair.badgeEq===null,'flairInit dedupes, drops junk, clears an unowned equip');
 sv.flair={badges:['bus'],badgeEq:'prism'};S.flairInit();
 ok(sv.flair.badgeEq==='prism','flairInit keeps a stored Prism Star equip (ownership is derived at use)');
 ok(S.flairEqKey()===null,'Prism Star is not equippable while the set is incomplete');
 // --- merge --------------------------------------------------------------
 const m1=G.mergeSave({max:80,flair:{badges:['bus'],badgeEq:'bus'}},{max:79,flair:{badges:['crown'],badgeEq:'crown'}});
 ok(m1.flair.badges.includes('bus')&&m1.flair.badges.includes('crown')&&m1.flair.badgeEq==='bus','merge unions owned sets, further copy keeps its pick');
 const m2=G.mergeSave({max:80,flair:{badges:['bus'],badgeEq:null}},{max:79,flair:{badges:['crown'],badgeEq:'crown'}});
 ok(m2.flair.badgeEq==='crown','merge falls back to the other copy pick when it is owned');
 const m3=G.mergeSave({max:80,flair:{badges:['bus'],badgeEq:'bus'}},{max:90,flair:{badges:['gem'],badgeEq:'bus'}});
 ok(m3.flair.badgeEq===null||m3.flair.badges.includes(m3.flair.badgeEq),'merge never equips a badge outside the merged owned set');
 // --- shop flow ----------------------------------------------------------
 sv.lbName='Jonathan';sv.max=200;sv.coins=10000;sv.flair={badges:[],badgeEq:null};sv.anaQ=[];
 G.openShop('title');press('tab:flair');
 ok(/Bus Buddy/.test(G.mcard)&&/Champion Cup/.test(G.mcard)&&/Prism Star/.test(G.mcard)&&/Own all 20 badges/.test(G.mcard),'flair tab lists the badges and the locked Prism Star');
 ok((G.mcard.match(/class="bdcard/g)||[]).length===21,'flair grid renders all 21 cards');
 press('badge:prism');
 ok(sv.coins===10000&&sv.flair.badges.length===0,'Prism Star cannot be bought');
 press('badge:bus');
 ok(sv.coins===9600&&sv.flair.badges.includes('bus')&&sv.flair.badgeEq==='bus','Bus Buddy bought for 400 and auto-equipped');
 press('badge:bus');
 ok(sv.coins===9600&&sv.flair.badges.filter(k=>k==='bus').length===1,'an owned badge cannot be bought twice');
 press('beq:bus');
 ok(sv.flair.badgeEq===null,'tapping the equipped badge takes it off');
 press('beq:bus');
 ok(sv.flair.badgeEq==='bus','tapping an owned badge puts it on');
 sv.coins=100;press('badge:crown');
 ok(sv.coins===100&&!sv.flair.badges.includes('crown'),'insufficient funds: no charge, no badge');
 sv.coins=10000;let spent0=sv.coins;
 for(const k of S.BADGE_KEYS)if(!sv.flair.badges.includes(k))press('badge:'+k);
 ok(sv.flair.badges.length===20&&spent0-sv.coins===8700,'buying the remaining 19 brings the set to 20 for 8,700 more (9,100 total)');
 ok(S.flairComplete()===true,'completion is derived from the owned set');
 press('tab:flair');
 ok(!/Own all 20 badges/.test(G.mcard),'complete set: the grail slot unlocks');
 press('beq:prism');
 ok(sv.flair.badgeEq==='prism'&&S.flairEqKey()==='prism','Prism Star equips once the set is complete');
 const spends=(sv.anaQ||[]).filter(e=>e.event==='coin_spend');
 ok(spends.length===20&&spends.every(e=>/^flair:badge:[a-z]+$/.test(e.booster)),'one coin_spend per badge, all keyed flair:badge:<key>');
 ok(spends.reduce((a,e)=>a+(e.amount||0),0)===9100,'spend events total the 9,100 set price');
 ok(spends.every(e=>e.pname==='Jonathan'),'spend events carry the board name');
 // --- badge sync: dedicated set_badge RPC, submit untouched --------------
 await settle();
 ok(badgeCalls.length>0&&badgeCalls.every(b=>Object.keys(b).length===2&&/^[0-9a-f]{32}$/.test(b.p_pid)),'set_badge payload is exactly {p_pid, p_badge} with a 32-hex pid');
 ok(badgeCalls.some(b=>b.p_badge===''),'unequipping syncs a clear (empty badge)');
 ok(badgeCalls[badgeCalls.length-1].p_badge==='prism','the Prism Star equip synced last, as prism');
 // buying a badge syncs its auto-equip
 sv.flair={badges:['bus'],badgeEq:'bus'};sv.coins=10000;const nb0=badgeCalls.length;
 press('badge:crown');await settle();
 ok(sv.flair.badgeEq==='crown'&&badgeCalls.length>nb0&&badgeCalls[badgeCalls.length-1].p_badge==='crown','buying a badge syncs the auto-equip');
 // direct sync: equipped value, then a clear
 sv.flair.badgeEq='gem';await S.flairBadgeSync();
 ok(badgeCalls[badgeCalls.length-1].p_badge==='gem','flairBadgeSync sends the equipped badge');
 sv.flair.badgeEq=null;await S.flairBadgeSync();
 ok(badgeCalls[badgeCalls.length-1].p_badge==='','flairBadgeSync sends empty to clear the badge');
 MODE.badgeFail=true;let syncThrew=false;try{await S.flairBadgeSync()}catch(e){syncThrew=true}
 ok(!syncThrew,'a failed badge sync is silent (offline play unaffected)');
 MODE.badgeFail=false;
 // submit: the badge is not part of it, in either direction
 await S.submitLeader(true);
 ok(SRV.lastRpc&&!('p_badge' in SRV.lastRpc)&&Object.keys(SRV.lastRpc).length===6,'submit payload is the live six-field shape, no p_badge');
 ok(rpcCalls.every(b=>!('p_badge' in b)),'no submit in the whole session ever carried a badge');
 const n0=rpcCalls.length;await S.submitLeader();
 ok(rpcCalls.length===n0,'skip-guard: nothing new to submit, no call');
 sv.flair.badgeEq='bus';await S.submitLeader();
 ok(rpcCalls.length===n0,'a badge-only change does not resubmit (the sync carries it)');
 // --- board rendering ------------------------------------------------------
 const wk=S.weekKey();
 SRV.list=[
  {id:'u-9',name:'Tin',level:232,streak:12,week_levels:20,week_key:wk,badge:'prism',updated_at:'2026-12-30T10:00:00Z'},
  {id:'u-8',name:'ViVi',level:209,streak:3,week_levels:9,week_key:wk,badge:'crown',updated_at:'2026-12-30T09:00:00Z'},
  {id:'rotated-auth-id',pid:sv.pid,name:'Jonathan',level:182,streak:0,week_levels:0,week_key:wk,badge:'bus',updated_at:'2026-12-30T08:00:00Z'},
  {id:'u-7',name:'Bad\u{1F600}Name',level:150,streak:0,week_levels:0,week_key:wk,badge:'x<svg>',updated_at:'2026-12-30T07:00:00Z'},
  {id:'u-6',name:'Crazy  Carl',level:68,streak:0,week_levels:0,week_key:wk,badge:null,updated_at:'2026-12-30T06:00:00Z'}];
 sv.flair.badgeEq='crown'; // the own board row below still says 'bus': drift
 created.length=0;G.leaderMenu('title');await settle();
 ok(badgeCalls[badgeCalls.length-1].p_badge==='crown','board load self-heals a drifted badge via set_badge');
 const rows=created.filter(e=>typeof e.className==='string'&&e.className.split(' ').includes('pmrow'));
 const badgeOfRow=r=>r.children.find(c=>typeof c.className==='string'&&c.className.includes('ldbdg'));
 const nameOfRow=r=>{const n=r.children.find(c=>c.className==='pmname');return n?n.textContent:''};
 ok(rows.length===5,'board renders all 5 seeded rows');
 ok(badgeOfRow(rows[0])&&badgeOfRow(rows[0]).innerHTML===S.BADGE_SVG.prism,'top row wears Prism Star at board size');
 ok(badgeOfRow(rows[1])&&badgeOfRow(rows[1]).innerHTML===S.BADGE_SVG.crown,'second row wears its crown badge');
 ok(rows[2].className.includes('you')&&badgeOfRow(rows[2])&&badgeOfRow(rows[2]).innerHTML===S.BADGE_SVG.bus,'own row is marked and badged');
 ok(nameOfRow(rows[3])==='BadName'&&!badgeOfRow(rows[3]),'board load cleans an emoji name and drops a junk badge');
 ok(nameOfRow(rows[4])==='Crazy Carl'&&!badgeOfRow(rows[4]),'board load collapses double spaces, no badge shows as none');
 const healN=badgeCalls.length;G.leaderMenu('title');await settle();
 const refreshed=badgeCalls.slice(healN);ok(refreshed.length>=1&&refreshed.length<=2&&refreshed.every(b=>b.p_pid===sv.pid&&b.p_badge==='crown'),'forced rank refresh reconciles only our PID, with bounded retries');
 // --- damaged save: junk badge keys must never throw ----------------------
 // Mirror of the colors build-check damaged fixture: the structural
 // cleaner keeps unknown short strings, so catalog validity is enforced
 // at use. A junk key in the owned list (and as the equip) must render
 // as nothing, never break the shop panel or the board.
 sv.flair={badges:['bus','not-a-badge'],badgeEq:'not-a-badge',colors:['crimson','not-a-color'],colorEq:'not-a-color'};S.flairInit();
 ok(sv.flair.badges.includes('not-a-badge')&&sv.flair.badgeEq==='not-a-badge','damaged fixture: junk badge key and junk equip survive structural cleaning');
 ok(S.badgeCard('not-a-badge')==='','badgeCard renders no card for an unknown badge key');
 ok(S.flairEqKey()===null,'a junk equipped badge reads as no badge');
 let threw=false;try{G.openShop('title');press('tab:flair')}catch(e){threw=true}
 ok(!threw&&/Bus Buddy/.test(G.mcard),'shop Flair badges tab renders with a damaged save');
 threw=false;try{press('tab:mine')}catch(e){threw=true}
 ok(!threw&&/Bus Buddy/.test(G.mcard),'shop Owned tab renders with a junk badge in the owned list');
 threw=false;try{press('beq:not-a-badge')}catch(e){threw=true}
 ok(!threw&&sv.flair.badgeEq==='not-a-badge','the equip path refuses a junk badge key without throwing');
 created.length=0;threw=false;try{G.leaderMenu('title');await settle()}catch(e){threw=true}
 ok(!threw,'board renders with a junk equipped badge in the save');
 console.log(fail?fail+' FAILURES':'ALL PASS');
 process.exit(fail?1:0);
})().catch(e=>{console.log('FAIL harness',e&&e.stack||e);process.exit(1)});
