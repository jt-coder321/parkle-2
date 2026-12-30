// Flair name colors (Dec 30, 2026): catalog integrity against the
// approved colors.js data, buy/equip/insufficient funds, per-category
// equip independence, the Prism completion unlock (derived, never
// purchasable, its spend key never fires), union merges, the damaged
// save cleanup, the dedicated parkle2_set_color sync (submit payload
// stays the exact live six-field shape, color-free), the rapid-burst
// equip case, board rendering with colors, and dark/light treatment
// selection. Case ids (P/E/R/F/M/S/C/V/D) follow the verification
// matrix in ~/workspace/parkle-preview/flair-colors/build-check/
// test-matrix.json; fixtures below inline those fixture saves' flair
// slices. Harness shape follows tests/flair-badges.js.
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
const MODE={rpc404:false,wide400:false,upsert400:false,rpcWide404:false,upsertFail:false,badgeFail:false,colorFail:false,listFail:false};
const rpcCalls=[],badgeCalls=[],colorCalls=[];
global.fetch=async(u,o)=>{const b=o&&o.body?JSON.parse(o.body):null;
 if(/signup/.test(u))return{ok:true,json:async()=>({access_token:'t',refresh_token:'r',expires_in:3600,user:{id:'u-1'}})};
 if(/rpc\/parkle2_set_color/.test(u)){colorCalls.push(b);if(MODE.colorFail)return{ok:false,status:500,json:async()=>({})};return{ok:true,json:async()=>true}}
 if(/rpc\/parkle2_set_badge/.test(u)){badgeCalls.push(b);if(MODE.badgeFail)return{ok:false,status:500,json:async()=>({})};return{ok:true,json:async()=>true}}
 if(/rpc\/parkle2_submit/.test(u)){rpcCalls.push(b);
  if(MODE.rpc404||(MODE.rpcWide404&&b.p_streak!==undefined))return{ok:false,status:404,json:async()=>({})};SRV.lastRpc=b;SRV.level=Math.max(SRV.level||0,b.p_level);return{ok:true,json:async()=>SRV.level}}
 if(/on_conflict/.test(u)){if(MODE.upsertFail)return{ok:false,status:403,json:async()=>({message:'permission denied for table'})};if(MODE.upsert400&&b.streak!==undefined)return{ok:false,status:400,json:async()=>({message:'column does not exist'})};SRV.upserts.push(b);return{ok:true}}
 if(/parkle2_leaders\?select=id/.test(u)){if(MODE.listFail)return{ok:false,status:400,json:async()=>({})};if(MODE.wide400&&/streak/.test(u))return{ok:false,status:400,json:async()=>({})};return{ok:true,json:async()=>SRV.list}}
 if(/select=level,streak/.test(u)){if(MODE.wide400)return{ok:false,status:400,json:async()=>({})};return{ok:true,json:async()=>[SRV.row]}}
 if(/select=level&id/.test(u))return{ok:true,json:async()=>[{level:SRV.row.level}]};
 return{ok:true,json:async()=>[]}};
eval(fs.readFileSync('game.js','utf8').replace('window.PARKLE2_SB={','window.PARKLE2_SB_X={'));
const G=window.__p2,S=G.sbTest(),sv=G.save;
let fail=0;const ok=(c,m)=>{console.log(c?'ok':'FAIL',m);if(!c)fail++};
const press=a=>handlers['mcard:click']({target:{closest:()=>({dataset:{a},disabled:false})}});
const settle=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setImmediate(r))};
const spends=()=>(sv.anaQ||[]).filter(e=>e.event==='coin_spend');
// Fixture saves (flair slices + the scalars the cases drive), inlined
// from ~/workspace/parkle-preview/flair-colors/build-check/save-*.json.
const FX={
 preA:{coins:20000,max:41,lbName:'Rich Rookie',pid:'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',flair:null},
 preB:{coins:2000,max:96,lbName:'Badge Holder',pid:'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',flair:{badgeEq:'flame',badges:['bus','wheel','star','flame','bolt','heart','paw']}},
 postA:{coins:1234,max:88,lbName:'Color Starter',pid:'cccccccccccccccccccccccccccccccc',flair:{badgeEq:'crown',badges:['bus','crown'],colorEq:'teal',colors:['crimson','teal','navy','amber']}},
 postB:{coins:300,max:150,lbName:'Almost Prism',pid:'dddddddddddddddddddddddddddddddd',flair:{badgeEq:null,badges:[],colorEq:'royal',colors:['crimson','coral','vermilion','tangerine','amber','lime','kelly','forest','emerald','teal','cyan','sky','royal','navy','indigo','purple','magenta','raspberry','burgundy']}},
 postC:{coins:250,max:183,lbName:'Set Complete',pid:'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',flair:{badgeEq:'bus',badges:['bus','wheel'],colorEq:'prism',colors:['crimson','coral','vermilion','tangerine','amber','lime','kelly','forest','emerald','teal','cyan','sky','royal','navy','indigo','purple','magenta','raspberry','burgundy','cocoa']}},
 damaged:{coins:0,max:1,lbName:'Damaged Types',pid:'99999999999999999999999999999999',flair:{badgeEq:'prism',badges:['bus','bus',42,null,'waytoolongbadgekeyover24chars','prism'],colorEq:'prism',colors:['crimson','crimson',42,null,'waytoolongcolorkeyover24chars!','prism','not-a-color']}},
 mergeA:{max:120,flair:{badgeEq:'bus',badges:['bus'],colorEq:'teal',colors:['crimson','teal','navy']}},
 mergeB:{max:150,flair:{badgeEq:'crown',badges:['crown'],colorEq:'amber',colors:['amber','purple']}}};
function loadFx(f){sv.coins=f.coins;sv.max=f.max;sv.lbName=f.lbName;sv.pid=f.pid;sv.lbSent=null;sv.anaQ=[];
 sv.flair=f.flair?JSON.parse(JSON.stringify(f.flair)):{};S.flairInit()}
const cleanFl=f=>{sv.flair=JSON.parse(JSON.stringify(f));S.flairInit();return JSON.parse(JSON.stringify(sv.flair))};
// The approved data, verbatim from the design colors.js — the build
// must carry these exact values (the darkHex construction wording in
// the design catalog is known-inaccurate; the VALUES are the spec).
const EXPECTED=[['crimson','Crimson','#C8102E','#F47388'],['coral','Coral Red','#BC3321','#E57B6D'],['vermilion','Vermilion','#AF3D19','#E87D5B'],['tangerine','Tangerine','#995100','#EB7C00'],['amber','Amber','#835D00','#CA9000'],['lime','Lime','#407100','#63AE00'],['kelly','Kelly','#147535','#1EB251'],['forest','Forest','#14632F','#24B455'],['emerald','Emerald','#0A754E','#0FB277'],['teal','Teal','#0A6F6D','#0FACA9'],['cyan','Deep Cyan','#0B6CA3','#1AA2F0'],['sky','Sky','#1C65BD','#629EE8'],['royal','Royal','#1D4ED8','#7897ED'],['navy','Deep Navy','#1B3A6B','#729BDB'],['indigo','Indigo','#4F33C0','#A191E2'],['purple','Purple','#7E22B8','#C081E8'],['magenta','Magenta','#B01286','#EF66CB'],['raspberry','Raspberry','#C2255C','#E5779E'],['burgundy','Burgundy','#8E1F3C','#E27994'],['cocoa','Cocoa','#7A4A21','#D08B50']];
(async()=>{
 // --- catalog integrity --------------------------------------------------
 ok(S.FLAIR_COLORS.length===20,'catalog has exactly 20 buyable colors');
 ok(S.COLOR_PRICE===300&&S.FLAIR_COLORS.length*S.COLOR_PRICE===6000,'flat 300 each, full set 6,000, no tiers');
 ok(JSON.stringify(S.COLOR_KEYS)===JSON.stringify(EXPECTED.map(r=>r[0])),'color keys match the approved set and order');
 ok(EXPECTED.every(([k,n,hex,darkHex])=>{const c=S.colorOf(k);return c&&c.n===n&&c.hex===hex&&c.darkHex===darkHex}),'every name/hex/darkHex matches the approved colors.js values verbatim');
 ok(!S.COLOR_KEYS.includes('prism')&&S.colorOf('prism')&&S.colorOf('prism').p===0,'Prism is not in the buyable catalog and carries no price');
 ok(S.COLOR_KEYS.every(k=>/^[a-z0-9_+:-]{1,40}$/.test('flair:color:'+k)),'every spend key fits the live DB charset and length cap (S1)');
 // V2 (client half): the accepted key set is exactly the 21 — badge
 // keys and junk are refused. The SQL allowlist itself was diffed
 // against checks.json (c) during the build; see the PR description.
 const probes=[...S.COLOR_KEYS,'prism','bus','crown','Prism','PRISM',' crimson','crimson ','','not-a-color','<script>','crimson;color'];
 ok(JSON.stringify(probes.filter(k=>S.colorOk(k)))===JSON.stringify([...S.COLOR_KEYS,'prism']),'colorOk accepts exactly the 21 keys (V2)');
 ok(S.COLOR_KEYS.concat('prism').every(k=>{const h=S.colorCard(k);return /class="bicon"/.test(h)&&/class="csample"/.test(h)&&/class="bname"/.test(h)&&/<button/.test(h)&&h.indexOf('bicon')<h.indexOf('bname')&&h.indexOf('bname')<h.indexOf('<button')}),'all 21 cards share the badge skeleton: preview zone, name zone, CTA');
 ok(/Own all 20 colors/.test(S.colorCard('prism')),'incomplete set: Prism card is the locked 21st slot (R1)');
 ok(/style="color:#0A6F6D/.test(S.colorCard('teal')),'card sample renders the name in the color with its treatment');
 // --- treatment selection (D2, unit level: no dark name surface ships) ---
 ok(S.colorNameStyle('crimson',false)==='color:#C8102E;text-shadow:0 1px 2px rgba(18,32,58,.5)','light solid: fitted hex + soft dark shadow (D1)');
 ok(S.FLAIR_COLORS.every(c=>S.colorNameStyle(c.k,false).startsWith('color:'+c.hex+';')),'light treatment uses the base hex for all 20');
 ok(S.FLAIR_COLORS.every(c=>S.colorNameStyle(c.k,true).startsWith('color:'+c.darkHex+';')),'dark treatment uses the darkHex variant for all 20 (D2)');
 const dk=S.colorNameStyle('navy',true);
 ok(dk.includes('-webkit-text-stroke:3px #0A1120')&&dk.includes('paint-order:stroke fill')&&dk.includes('text-shadow:0 2px 3px rgba(0,0,0,.45)'),'dark solid: crisp outline behind the fill + one soft dark shadow (D2)');
 ok(!/255,255,255/.test(dk)&&!/255,255,255/.test(S.colorNameStyle('prism',true)),'dark treatment contains no light halo anywhere (D2)');
 const pl=S.colorNameStyle('prism',false),pd=S.colorNameStyle('prism',true);
 ok(pl.includes('linear-gradient(92deg,#C8102E,#AF3D19,#835D00,#147535,#0A6F6D,#1C65BD,#7E22B8)')&&pl.includes('background-clip:text')&&pl.includes('filter:drop-shadow(0 1px 1.5px rgba(18,32,58,.5))'),'light Prism: deep gradient text + same-toned drop-shadow filter');
 ok(pd.includes('#F47388')&&pd.includes('#C081E8')&&(pd.match(/drop-shadow\(/g)||[]).length===5,'dark Prism: lifted stops + four 1px outline shadows + the soft shadow (D2)');
 ok(S.colorNameStyle('not-a-color',false)===''&&S.colorNameStyle(null,false)===''&&S.colorNameStyle('bus',true)==='','unknown keys get no styling');
 // --- save shape (C1, C2, C4 flair slice, R3, R5) -------------------------
 ok(sv.flair&&Array.isArray(sv.flair.badges)&&Array.isArray(sv.flair.colors)&&sv.flair.badgeEq===null&&sv.flair.colorEq===null,'fresh save gains flair defaults for both categories');
 loadFx(FX.preB);
 ok(sv.flair.badges.length===7&&sv.flair.badgeEq==='flame'&&sv.flair.colors.length===0&&sv.flair.colorEq===null,'C2: badges-only save keeps its 7 badges + flame equip, gains empty colors');
 loadFx(FX.damaged);
 ok(JSON.stringify(sv.flair.colors)===JSON.stringify(['crimson','prism','not-a-color']),'C4: damaged colors clean to strings <=24 chars, deduped, order kept');
 ok(JSON.stringify(sv.flair.badges)===JSON.stringify(['bus','prism']),'C4: damaged badges clean the same way');
 ok(S.flairColorEqKey()===null&&S.flairEqKey()===null,'C4/R5: a stored prism equip takes no effect while the set is incomplete');
 ok(S.flairColorComplete()===false&&S.COLOR_KEYS.filter(k=>sv.flair.colors.includes(k)).length===1,'R5: the stored prism string counts for nothing toward completion (1 of 20)');
 G.openShop('title');press('tab:flair');press('fcat:colors');
 ok((G.mcard.match(/class="bdcard/g)||[]).length===21,'R5: Colors grid renders all 21 cards over the damaged save, no junk card');
 press('tab:mine');
 ok(/No badges yet|Badges/.test(G.mcard),'R5/C4: the Owned tab renders over the damaged save without crashing');
 loadFx(FX.postC);
 ok(sv.flair.colorEq==='prism'&&S.flairColorEqKey()==='prism','R3: a stored prism equip survives load while the set is complete');
 sv.flair=JSON.parse(JSON.stringify(sv.flair));S.flairInit();
 ok(sv.flair.colorEq==='prism'&&S.flairColorEqKey()==='prism','R3: prism equip survives a persist + reload round-trip');
 // --- union merges (M1-M5) -------------------------------------------------
 const mA={max:FX.mergeA.max,flair:cleanFl(FX.mergeA.flair)},mB={max:FX.mergeB.max,flair:cleanFl(FX.mergeB.flair)};
 const m1=G.mergeSave(mA,mB);
 ok(['crimson','teal','navy','amber','purple'].every(k=>m1.flair.colors.includes(k))&&m1.flair.colors.length===5,'M1: merged colors are the union of both copies');
 ok(m1.flair.badges.includes('bus')&&m1.flair.badges.includes('crown')&&m1.flair.colorEq==='amber'&&m1.flair.badgeEq==='crown','M1: further-progress copy keeps both of its picks');
 const mB2={max:FX.mergeB.max,flair:Object.assign(cleanFl(FX.mergeB.flair),{colorEq:'magenta'})};
 const m2=G.mergeSave(mA,mB2);
 ok(m2.flair.colorEq==='teal','M2: an invalid base pick falls back to the other copy pick');
 const m3a=G.mergeSave({max:FX.preA.max},{max:FX.postA.max,flair:cleanFl(FX.postA.flair)});
 const m3b=G.mergeSave({max:FX.postA.max,flair:cleanFl(FX.postA.flair)},{max:FX.preA.max});
 ok(m3a.flair.colors.length===4&&m3b.flair.colors.length===4&&m3a.flair.colorEq==='teal'&&m3b.flair.colorEq==='teal'&&m3a.flair.badgeEq==='crown','M3: merging a pre-flair copy never wipes colors, in either order');
 const m4=G.mergeSave({max:FX.postC.max,flair:cleanFl(FX.postC.flair)},{max:FX.preB.max,flair:cleanFl(FX.preB.flair)});
 ok(m4.flair.colors.length===20&&m4.flair.colorEq==='prism'&&FX.preB.flair.badges.every(k=>m4.flair.badges.includes(k)),'M4: merging an older copy never shrinks a completed set; prism equip stays valid');
 const m5=G.mergeSave({max:FX.damaged.max,flair:cleanFl(FX.damaged.flair)},{max:FX.postA.max,flair:cleanFl(FX.postA.flair)});
 ok(m5.flair.colors.every(k=>typeof k==='string')&&FX.postA.flair.colors.every(k=>m5.flair.colors.includes(k))&&m5.flair.colorEq==='teal','M5: damaged entries cannot poison a merge; no prism equip through the merge');
 // --- shop flow: buy all from a pre-flair save (P1, P2, P4, S1, R4) -------
 loadFx(FX.preA);
 G.openShop('title');press('tab:flair');press('fcat:badges');
 ok(/Bus Buddy/.test(G.mcard)&&!/Crimson/.test(G.mcard),'the Badges category lists badges only (the category pick persists across opens, like Looks)');
 press('fcat:colors');
 ok((G.mcard.match(/class="bdcard/g)||[]).length===21&&/Crimson/.test(G.mcard)&&/Prism/.test(G.mcard)&&/Own all 20 colors/.test(G.mcard),'Colors category lists the 20 colors and the locked Prism');
 press('color:crimson');
 ok(sv.coins===19700&&sv.flair.colors.join()==='crimson','P1: Crimson bought for exactly 300, once');
 ok(spends().length===1&&spends()[0].booster==='flair:color:crimson'&&spends()[0].amount===300&&spends()[0].pname==='Rich Rookie','P1/S1: one coin_spend keyed flair:color:crimson carrying the board name');
 ok(sv.flair.colorEq==='crimson','P2: the bought color auto-equips, mirroring badges');
 await settle();
 ok(colorCalls.length>0&&colorCalls[colorCalls.length-1].p_color==='crimson'&&colorCalls[colorCalls.length-1].p_pid==='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','P2: buying syncs the auto-equip through parkle2_set_color');
 press('color:prism');
 ok(sv.coins===19700&&sv.flair.colors.length===1,'R1: Prism cannot be bought at 0 of 20');
 for(const k of S.COLOR_KEYS)if(!sv.flair.colors.includes(k))press('color:'+k);
 ok(sv.flair.colors.length===20&&sv.coins===14000,'P4: the full set costs exactly 6,000 (20 x flat 300)');
 const sp=spends();
 ok(sp.length===20&&sp.reduce((a,e)=>a+(e.amount||0),0)===6000,'P4/S1: 20 coin_spend events totaling 6,000');
 ok(JSON.stringify(sp.map(e=>e.booster).sort())===JSON.stringify(EXPECTED.map(r=>'flair:color:'+r[0]).sort()),'S1: the spend key set equals the approved key set exactly');
 ok(sp.every(e=>/^[a-z0-9_+:-]{1,40}$/.test(e.booster)),'S1: every emitted key matches the live DB charset');
 ok(!sp.some(e=>e.booster==='flair:color:prism'),'R4: flair:color:prism never fires, even at the unlock moment');
 ok(S.flairColorComplete()===true&&S.flairColorOwns('prism'),'P4: Prism is derived-owned the moment the 20th color lands');
 press('tab:flair');
 ok(!/Own all 20 colors/.test(S.colorCard('prism'))&&/ceq:prism/.test(S.colorCard('prism')),'complete set: the Prism slot unlocks into an equip control');
 press('ceq:prism');
 ok(sv.flair.colorEq==='prism'&&S.flairColorEqKey()==='prism','Prism equips once the set is complete');
 press('color:crimson');
 ok(sv.coins===14000&&sv.flair.colors.filter(k=>k==='crimson').length===1&&spends().length===20,'P3: an owned color cannot be bought twice');
 // --- equip independence (E1-E5, P3, P5, S2, V1) ---------------------------
 loadFx(FX.postA);
 G.openShop('title');press('tab:flair');press('fcat:colors');
 const badgeCalls0=badgeCalls.length;
 press('ceq:navy');
 ok(sv.flair.colorEq==='navy'&&sv.flair.badgeEq==='crown'&&sv.flair.badges.join()==='bus,crown'&&sv.flair.colors.length===4,'E1: equipping a color never touches the badge side');
 press('ceq:navy');
 ok(sv.flair.colorEq===null&&sv.flair.badgeEq==='crown','E2: unequipping the color leaves the badge equipped');
 await settle();
 ok(colorCalls[colorCalls.length-2].p_color==='navy'&&colorCalls[colorCalls.length-1].p_color==='','V1: set_color fires with the key, then with the clear');
 ok(badgeCalls.length===badgeCalls0,'V1: color actions never fire the badge sync');
 press('ceq:teal');
 press('beq:bus');
 ok(sv.flair.badgeEq==='bus'&&sv.flair.colorEq==='teal','E3: equipping a badge never touches the color side');
 press('beq:crown');press('beq:crown');
 ok(sv.flair.badgeEq===null&&sv.flair.colorEq==='teal','E4: unequipping the badge leaves the color equipped');
 ok(spends().length===0,'S2: equipping and unequipping are free in both categories');
 press('badge:flag');
 ok(sv.coins===734&&sv.flair.badgeEq==='flag'&&sv.flair.colorEq==='teal','E5: buying a badge auto-equips the badge only');
 press('color:royal');
 ok(sv.coins===434&&sv.flair.colorEq==='royal'&&sv.flair.badgeEq==='flag','E5/P5: buying a color deducts exactly 300 and auto-equips the color only');
 const coinsBeforeOwned=sv.coins;press('color:teal');
 ok(sv.coins===coinsBeforeOwned&&spends().length===2,'P3: tapping an owned color card never charges');
 // --- rapid burst (E6): the burst that broke badge sync pre-fix ------------
 loadFx(FX.postA);
 G.openShop('title');press('tab:flair');press('fcat:colors');
 await settle(); // drain syncs still in flight from the sections above
 const cc0=colorCalls.length;
 press('ceq:navy');press('ceq:amber');press('ceq:amber');
 ok(sv.flair.colorEq===null,'E6: the burst ends unequipped locally');
 await settle();
 const burst=colorCalls.slice(cc0).map(c=>c.p_color);
 ok(JSON.stringify(burst)===JSON.stringify(['navy','amber','']),'E6: each sync carries its call-time value; the final call clears');
 // --- Prism boundary + funds boundaries (R1, R2, F1, F2, F3, S3) ------------
 loadFx(FX.postB);
 ok(/Own all 20 colors/.test(S.colorCard('prism'))&&S.flairColorOwns('prism')===false,'R1: at 19 of 20 Prism is locked and not owned');
 press('ceq:prism');
 ok(sv.flair.colorEq==='royal','R1: no path equips Prism at 19 of 20');
 G.openShop('title');press('tab:flair');press('fcat:colors');
 press('color:cocoa');
 ok(sv.coins===0&&sv.flair.colors.length===20&&S.flairColorComplete(),'R2/F2: buying the 20th color at exactly 300 succeeds and ends at 0');
 press('ceq:prism');
 ok(sv.flair.colorEq==='prism','R2: Prism equips in the same session, no stored prism in the colors array');
 ok(!sv.flair.colors.includes('prism')&&!spends().some(e=>e.booster==='flair:color:prism'),'R2/R4: prism is never stored as bought and never spends');
 loadFx(FX.preB);sv.coins=250;sv.anaQ=[];
 G.openShop('title');press('tab:flair');press('fcat:colors');press('color:crimson');
 ok(sv.coins===250&&sv.flair.colors.length===0&&spends().length===0,'F1/S3: a refused buy charges nothing, adds nothing, logs nothing');
 loadFx(FX.postC);
 G.openShop('title');press('tab:flair');press('fcat:colors');
 press('badge:flag');press('badge:crown');press('color:crimson');
 ok(sv.coins===250&&sv.flair.badges.length===2&&sv.flair.colors.length===20&&spends().length===0,'F3: with everything owned and 250 coins, no control in either category charges');
 press('ceq:prism');press('ceq:prism');
 ok(sv.flair.colorEq==='prism','R6: Prism unequips and re-equips while the set stays complete');
 await settle();
 ok(colorCalls[colorCalls.length-2].p_color===''&&colorCalls[colorCalls.length-1].p_color==='prism','R6: the sync follows, clear then prism');
 // --- sync failure is silent (V4) -------------------------------------------
 loadFx(FX.postA);MODE.colorFail=true;
 let threw=false;try{press('ceq:navy');await S.flairColorSync()}catch(e){threw=true}
 ok(!threw&&sv.flair.colorEq==='navy','V4: a failed color sync is silent; the local equip still applies');
 MODE.colorFail=false;
 // --- submit integrity: the color never rides parkle2_submit -----------------
 await S.submitLeader(true);
 ok(SRV.lastRpc&&!('p_color' in SRV.lastRpc)&&Object.keys(SRV.lastRpc).length===6,'submit payload is the live six-field shape, no p_color');
 ok(rpcCalls.every(b=>!('p_color' in b)),'no submit in the whole session ever carried a color');
 const nrpc=rpcCalls.length;sv.flair.colorEq='navy';await S.submitLeader();
 ok(rpcCalls.length===nrpc,'a color-only change does not resubmit (the sync carries it)');
 ok(colorCalls.every(b=>Object.keys(b).length===2&&/^[0-9a-f]{32}$/.test(b.p_pid)),'set_color payload is exactly {p_pid, p_color} with a 32-hex pid');
 // --- board rendering (D1) + color self-heal (V3) ------------------------------
 const wk=S.weekKey();
 loadFx(FX.postA); // local: badge crown, color teal
 SRV.list=[
  {id:'u-9',name:'Tin',level:232,streak:12,week_levels:20,week_key:wk,badge:'prism',color:'prism',updated_at:'2026-12-30T10:00:00Z'},
  {id:'u-8',name:'ViVi',level:209,streak:3,week_levels:9,week_key:wk,badge:'crown',color:'magenta',updated_at:'2026-12-30T09:00:00Z'},
  {id:'u-1',name:'Color Starter',level:182,streak:2,week_levels:6,week_key:wk,badge:'crown',color:'royal',updated_at:'2026-12-30T08:00:00Z'},
  {id:'u-7',name:'Bad Name',level:150,streak:0,week_levels:0,week_key:wk,badge:null,color:'not-a-color',updated_at:'2026-12-30T07:00:00Z'},
  {id:'u-6',name:'Crazy Carl',level:68,streak:0,week_levels:0,week_key:wk,badge:null,color:null,updated_at:'2026-12-30T06:00:00Z'}];
 // the seeded own row says royal; local equip is teal: drift, on purpose
 const heal0=colorCalls.length;
 created.length=0;G.leaderMenu('title');await settle();
 const rows=created.filter(e=>typeof e.className==='string'&&e.className.split(' ').includes('pmrow'));
 const nameEl=r=>r.children.find(c=>c.className==='pmname');
 const rowByName=n=>rows.find(r=>{const e=nameEl(r);return e&&e.textContent===n});
 ok(rows.length===5,'board renders all 5 seeded rows');
 ok(nameEl(rowByName('Tin')).style.cssText.includes('linear-gradient(92deg,#C8102E'),'D1: the top row name wears the Prism gradient');
 ok(nameEl(rowByName('ViVi')).style.cssText==='color:#B01286;text-shadow:0 1px 2px rgba(18,32,58,.5)','D1: a solid color renders as fitted hex + dark shadow on a light row');
 ok(rowByName('Color Starter').className.includes('you')&&nameEl(rowByName('Color Starter')).style.cssText.includes('color:#1D4ED8'),'D1: own row renders the color the board holds for it');
 ok(!nameEl(rowByName('Bad Name')).style.cssText&&!nameEl(rowByName('Crazy Carl')).style.cssText,'D1: an unknown stored color and no color both render as the default');
 ok(colorCalls.length===heal0+1&&colorCalls[colorCalls.length-1].p_color==='teal','V3: board load self-heals the drifted color via set_color, once');
 created.length=0;press('ldweek');await settle();
 const wrows=created.filter(e=>typeof e.className==='string'&&e.className.split(' ').includes('pmrow'));
 const wnameEl=r=>r.children.find(c=>c.className==='pmname');
 ok(wrows.length>1&&wnameEl(wrows.find(r=>{const e=wnameEl(r);return e&&e.textContent==='Tin'})).style.cssText.includes('linear-gradient'),'D1: the Week tab colors names the same way');
 // own gold row through the offline/failure path (ownRow markup, local equip)
 MODE.listFail=true;G.leaderMenu('title');await settle();
 ok(/pmrow you/.test(els.ldList.innerHTML)&&els.ldList.innerHTML.includes('color:#0A6F6D'),'D1: the gold own row carries the locally equipped color in its markup');
 MODE.listFail=false;
 G.leaderMenu('title');await settle();
 ok(colorCalls.length===heal0+1,'V3: self-heal fires once per session, not on every board load');
 console.log(fail?fail+' FAILURES':'ALL PASS');
 process.exit(fail?1:0);
})().catch(e=>{console.log('FAIL harness',e&&e.stack||e);process.exit(1)});
