
const SHOP_BOOST={lift:{one:25,pack:60,d:'Any vehicle to the VIP spot'},spot:{one:20,pack:50,d:'An extra spot for this level'},
 pull:{one:15,pack:35,d:'Matching riders to a bay car'},mix:{one:10,pack:25,d:'Shuffle colors in the lot'}};
const STARTER={price:50,worth:70};
const LOOKS={
 style:{title:'Vehicle styles',short:'Styles',free:'classic',items:[{k:'classic',n:'Classic',p:0},{k:'stripes',n:'Racing stripes',p:60},{k:'dots',n:'Polka dots',p:75},{k:'checker',n:'Checkers',p:90},{k:'gold',n:'Gold trim',p:150}]},
 hat:{title:'Rider hats',short:'Hats',free:'none',items:[{k:'none',n:'No hat',p:0},{k:'cap',n:'Ball cap',p:40},{k:'flower',n:'Flower',p:50},{k:'party',n:'Party hat',p:65},{k:'tophat',n:'Top hat',p:85},{k:'crown',n:'Crown',p:150}]},
 theme:{title:'Lawn themes',short:'Lawns',free:'meadow',items:[{k:'meadow',n:'Meadow',p:0},{k:'autumn',n:'Autumn',p:100},{k:'candy',n:'Candy',p:120},{k:'snow',n:'Snowfield',p:140}]}};
const THEMES={meadow:{base:'#98d474',speck:'#8cc96a',isl:'#b5e09c',tuft:'#79b85a',sh:['#4f9a55','#6fb36a','#7fc27a'],tr:['#3f8f47','#58a85a','#7cc477']},
 autumn:{base:'#e6b560',speck:'#d9a24c',isl:'#f2cd86',tuft:'#c4883a',sh:['#c8642a','#e08a3a','#f0b04a'],tr:['#b8452a','#d86a2e','#f0a040']},
 candy:{base:'#f5b9d3',speck:'#eda5c6',isl:'#ffd6ea',tuft:'#de8ab3',sh:['#c76aa8','#e38ac4','#f4b0da'],tr:['#9b5fd0','#b985e8','#d7b2f7']},
 snow:{base:'#e9f0f8',speck:'#dbe5f1',isl:'#ffffff',tuft:'#c3d2e4',sh:['#4f8a7a','#6aa596','#dfeef0'],tr:['#2f6f5e','#4a8a76','#f4fbff']}};
const DEAL_OFF=.25;
// weather and scenery: OFF by default (v3.9.3); opt in for a new mix every
const SCENES=[{l:'meadow',w:'sun'},{l:'meadow',w:'rain'},{l:'meadow',w:'petals'},{l:'autumn',w:'leaves'},{l:'autumn',w:'rain'},{l:'snow',w:'snow'},{l:'candy',w:'petals'},{l:'candy',w:'sun'}];
let scene={l:'meadow',w:'none'},nextScene=null;
function rollScene(prev){if(save.wx!==true){const l=save.eq.theme||'meadow';return{l,w:'none'}}
 const pool=SCENES.filter(c=>!prev||c.l!==prev.l||c.w!==prev.w);return pool[Math.floor(Math.random()*pool.length)]}
function pickScene(){scene=nextScene&&save.wx===true?nextScene:rollScene(scene);nextScene=rollScene(scene);nextBg=null}
const theme=()=>THEMES[scene.l]||THEMES.meadow;
const owns=(cat,k)=>save.own[cat].includes(k);
const lookOf=(cat,k)=>LOOKS[cat].items.find(i=>i.k===k);
function drawHat(g,R,k){if(!k||k==='none')return;g.save();
 if(k==='cap'){g.fillStyle='#2b3a6b';g.beginPath();g.ellipse(R*.5,-R*1.98,R*.62,R*.2,0,0,7);g.fill();g.beginPath();g.arc(0,-R*1.92,R*.76,Math.PI,0);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,-R*2.66,R*.13,0,7);g.fill()}
 else if(k==='flower'){const cx=R*.42,cy=-R*2.22;g.fillStyle='#fff';for(let i=0;i<5;i++){const a=i*1.2566;g.beginPath();g.arc(cx+Math.cos(a)*R*.3,cy+Math.sin(a)*R*.3,R*.24,0,7);g.fill()}g.fillStyle='#ffcd3c';g.beginPath();g.arc(cx,cy,R*.2,0,7);g.fill()}
 else if(k==='party'){g.beginPath();g.moveTo(-R*.56,-R*2.12);g.lineTo(R*.56,-R*2.12);g.lineTo(0,-R*3.0);g.closePath();g.fillStyle='#ffcd3c';g.fill();g.save();g.clip();g.fillStyle='#ff5a8a';for(let i=0;i<3;i++)g.fillRect(-R,-R*(2.34+i*.3),R*2,R*.13);g.restore();g.fillStyle='#fff';g.beginPath();g.arc(0,-R*2.98,R*.16,0,7);g.fill()}
 else if(k==='tophat'){g.fillStyle='#1d1f2b';g.fillRect(-R*.82,-R*2.3,R*1.64,R*.2);g.fillRect(-R*.5,-R*3.05,R*1,R*.8);g.fillStyle='#e8473f';g.fillRect(-R*.5,-R*2.48,R*1,R*.16)}
 else if(k==='crown'){g.beginPath();g.moveTo(-R*.62,-R*2.15);g.lineTo(-R*.62,-R*2.7);g.lineTo(-R*.32,-R*2.45);g.lineTo(0,-R*2.98);g.lineTo(R*.32,-R*2.45);g.lineTo(R*.62,-R*2.7);g.lineTo(R*.62,-R*2.15);g.closePath();g.fillStyle='#ffcd3c';g.fill();g.strokeStyle='#c99400';g.lineWidth=R*.08;g.stroke();g.fillStyle='#ff3b4f';g.beginPath();g.arc(0,-R*2.36,R*.11,0,7);g.fill()}
 g.restore()}
function drawStyle(g,k,L2,W2,len,wid,r,d){if(!k||k==='classic')return;g.save();g.beginPath();g.roundRect(-L2,-W2,len,wid,r);g.clip();
 if(k==='stripes'){g.fillStyle=d;g.globalAlpha=.8;g.fillRect(-L2,-wid*.15,len,wid*.09);g.fillRect(-L2,wid*.06,len,wid*.09)}
 else if(k==='dots'){g.fillStyle='rgba(255,255,255,.6)';for(let x=-L2+4;x<L2;x+=7)for(let y=-W2+3.5,j=0;y<W2;y+=6,j++){g.beginPath();g.arc(x+(j%2)*3.5,y,1.5,0,7);g.fill()}}
 else if(k==='checker'){g.fillStyle='rgba(20,24,40,.14)';for(let x=-L2,i=0;x<L2;x+=5,i++)for(let y=-W2,j=0;y<W2;y+=5,j++)if((i+j)%2)g.fillRect(x,y,5,5)}
 g.restore();
 if(k==='gold'){g.strokeStyle='#f5b82e';g.lineWidth=2.2;g.beginPath();g.roundRect(-L2+1.4,-W2+1.4,len-2.8,wid-2.8,Math.max(0,r-1));g.stroke()}}
// little pictures for the shop and the collection
function previewVehicle(k){const c=document.createElement('canvas'),S=2;c.width=96*S;c.height=48*S;const g=c.getContext('2d');g.scale(S,S);
 drawVehicleOn(g,{color:1,len:5,cap:16,load:0,st:'park'},48,20,0,74,26,{style:k,h:6});return c.toDataURL()}
function previewRiders(k){const R=6,c=document.createElement('canvas'),S=2;c.width=96*S;c.height=48*S;const g=c.getContext('2d');g.scale(S,S);
 [[26,0],[48,3],[70,6]].forEach(([x,ci])=>{const kc=COL[ci];g.save();g.translate(x,36);
  g.fillStyle=kc.d;g.beginPath();g.roundRect(-R*.98,-R*1.25,R*1.96,R*2.2,R*.85);g.fill();g.fillStyle=kc.c;g.beginPath();g.roundRect(-R*.9,-R*1.35,R*1.8,R*1.95,R*.8);g.fill();
  g.fillStyle=kc.d;g.beginPath();g.arc(0,-R*1.55,R*.78,0,7);g.fill();g.fillStyle=kc.c;g.beginPath();g.arc(0,-R*1.66,R*.74,0,7);g.fill();
  if(symOn()){g.fillStyle='#fff';g.beginPath();g.arc(0,-R*.42,R*.58,0,7);g.fill();drawSym(g,ci,0,-R*.42,R*.38)}drawHat(g,R,k);g.restore()});return c.toDataURL()}
function themeSwatch(k){const t=THEMES[k];return `<span class="tsw" style="background:${t.base}"><i style="background:${t.isl}"></i><b style="background:${t.tr[1]}"></b><b style="background:${t.sh[0]}"></b></span>`}
const prevCache={};function prevImg(cat,k){if(cat==='theme')return themeSwatch(k);const key=cat+k;if(!prevCache[key])try{prevCache[key]=cat==='style'?previewVehicle(k):previewRiders(k)}catch(e){prevCache[key]=''}
 return prevCache[key]?`<img class="pv" src="${prevCache[key]}" alt="">`:''}
// today's deal: one item at 40% off, picked by the date, bought once
function dealToday(){const day=dayKey();if(!save.deal||save.deal.day!==day){
  const pool=[];for(const b of BOOST)if(save.max>=b.lv)pool.push({t:'pack',k:b.k});for(const cat in LOOKS)for(const it of LOOKS[cat].items)if(it.p&&!owns(cat,it.k))pool.push({t:'look',cat,k:it.k});
  if(!pool.length)pool.push({t:'pack',k:'mix'});let h=0;for(const ch of day)h=(h*31+ch.charCodeAt(0))>>>0;save.deal={day,...pool[h%pool.length],sold:0};persist()}
 return save.deal}
function dealInfo(d){if(d.t==='pack'){const full=SHOP_BOOST[d.k].one*3;return{name:`3 ${boostName(d.k)} boosters`,full,price:Math.round(full*(1-DEAL_OFF)/5)*5,icon:tile(d.k)}}
 const it=lookOf(d.cat,d.k);return{name:it.n+' ('+LOOKS[d.cat].title.toLowerCase().replace(/s$/,'')+')',full:it.p,price:Math.round(it.p*(1-DEAL_OFF)/5)*5,icon:prevImg(d.cat,d.k)}}
const msToMidnight=()=>{const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);return m-n};
function priceBtn(a,cost,label,cls){const short=cost-save.coins;return short>0?`<button data-a="${a}" disabled class="need${cls?' '+cls:''}"><span class="coin"></span>${cost}${label?'<i>'+label+'</i>':''}</button>`:`<button data-a="${a}"${cls?` class="${cls}"`:''}><span class="coin"></span>${cost}${label?'<i>'+label+'</i>':''}</button>`}
let shopTab='boost',shopFrom='hud',lookCat='style';
function shopMenu(tab){if(tab)shopTab=tab;const list=$('mcard').querySelector('.shop'),keep=list&&/shopc/.test($('mcard').className)?list.scrollTop:0;let body='';
 if(shopTab==='boost'){const d=dealToday(),di=dealInfo(d),showStar=!save.starter&&save.max>=BOOST[0].lv;
  body+='<div class="blist">';
  for(const b of BOOST){const sb=SHOP_BOOST[b.k],have=save.ch[b.k]||0,open=save.max>=b.lv;
   body+=`<div class="brow${open?'':' off'}" data-k="${b.k}"><span class="btw">${open?tile(b.k):`<span class="bt k-lock">${ICON.lock}</span>`}${open&&have?`<i class="ct">${have}</i>`:''}</span><span class="bx"><b>${b.name}</b><small>${open?sb.d:'Unlocks at level '+b.lv}</small></span>`+
    (open?`<span class="buy2">${priceBtn('one:'+b.k,sb.one,'×1')}${priceBtn('pack:'+b.k,sb.pack,'×3','pk')}</span>`:'')+`</div>`}
  body+='</div><h3>Offers</h3>';
  body+=`<div class="feat${showStar?'':' one'}"><div class="fcard deal"><span class="rib">${Math.round(DEAL_OFF*100)}% off</span><div class="fi">${di.icon}</div><span class="ft"><b>Today's deal</b><small>${di.name}</small><small class="was"><s>${di.full}</s> · ${d.sold?'sold out':fmtLeft(msToMidnight())+' left'}</small></span>${d.sold?'<button disabled>Bought</button>':(d.t==='look'&&owns(d.cat,d.k))?'<button disabled>Owned</button>':priceBtn('deal',di.price)}</div>`;
  if(showStar)body+=`<div class="fcard star"><span class="rib">One time</span><div class="fi quad">${['lift','spot','pull','mix'].map(k=>tile(k,'sm')).join('')}</div><span class="ft"><b>Starter bundle</b><small>1 of each booster</small><small class="was"><s>${STARTER.worth}</s> · save ${Math.round((1-STARTER.price/STARTER.worth)*100)}%</small></span>${priceBtn('starter',STARTER.price)}</div>`;
  body+='</div>'}
 else if(shopTab==='looks'){body+=`<div class="chips">${Object.keys(LOOKS).map(c=>`<button data-a="cat:${c}" class="${lookCat===c?'on':''}" aria-pressed="${lookCat===c}">${LOOKS[c].short}</button>`).join('')}</div><div class="lgrid">`;
  for(const it of LOOKS[lookCat].items){const o=owns(lookCat,it.k),on=save.eq[lookCat]===it.k;
   body+=`<div class="lcard${on?' on':''}">${prevImg(lookCat,it.k)}<b>${it.n}</b>${on?'<button disabled class="eqd">Using</button>':o?`<button data-a="eq:${lookCat}:${it.k}" class="eq">Use</button>`:priceBtn(`look:${lookCat}:${it.k}`,it.p)}</div>`}
  body+='</div>'}
 else{body+=`<h3>Boosters</h3><div class="have4">${BOOST.map(b=>`<span>${tile(b.k,'sm')}<b>${save.ch[b.k]||0}</b><small>${b.name}</small></span>`).join('')}</div>`;
  for(const cat in LOOKS){const mine=LOOKS[cat].items.filter(it=>owns(cat,it.k));body+=`<h3>${LOOKS[cat].title} <small>${mine.length} of ${LOOKS[cat].items.length}</small></h3><div class="lgrid">`;
   for(const it of mine){const on=save.eq[cat]===it.k;body+=`<div class="lcard${on?' on':''}">${prevImg(cat,it.k)}<b>${it.n}</b>${on?'<button disabled class="eqd">Using</button>':`<button data-a="eq:${cat}:${it.k}" class="eq">Use</button>`}</div>`}
   body+='</div>'}}
 const tabs=[['boost','Boosters'],['looks','Looks'],['mine','Owned']].map(([k,n])=>`<button data-a="tab:${k}" class="${shopTab===k?'on':''}" aria-pressed="${shopTab===k}">${n}</button>`).join('');
 modal(`<div class="shead"><h2>Shop</h2><span class="bal"><span class="coin"></span><span class="baln">${save.coins}</span></span></div><div class="shop">${body}<p class="fine">Coins come only from playing. No real money.</p></div><div class="tabs">${tabs}</div>${bbFoot('close','\u2039 Back','splay',shopFrom==='title'?'\u25B6 Play level '+frontierLevel():'\u25B6 Resume')}`,shopAct,'shopc');
 const nl=$('mcard').querySelector('.shop');if(nl&&keep)nl.scrollTop=keep}
function shopAct(a){if(a==='splay'){closeModal();if(shopFrom==='title'){$('title').hidden=true;begin()}else state='play';return}
 if(a==='close'){closeModal();if(shopFrom==='pause')pauseMenu();else if(shopFrom==='title')$('title').hidden=false;else state=lv?'play':state;return}
 if(a.startsWith('tab:')){anaQueue(0,'shop_view',a.slice(4),0,0,{id:1});const nl=$('mcard').querySelector('.shop');if(nl)nl.scrollTop=0;shopMenu(a.slice(4));return}
 if(a.startsWith('cat:')){lookCat=a.slice(4);anaQueue(0,'shop_view','cat:'+lookCat,0,0,{id:1});shopMenu();return}
 if(a.startsWith('eq:')){const[,cat,k]=a.split(':');equip(cat,k);toast(lookOf(cat,k).n+' is on',1400);shopMenu();return}
 const it=buyItem(a);if(!it)return;doBuy(it)} // no confirm prompt: a tap buys (J, Dec 22)
function buyItem(a){if(a==='deal'){const d=dealToday();if(d.sold)return null;const di=dealInfo(d);return{a,name:di.name,cost:di.price}}
 if(a==='starter')return save.starter?null:{a,name:'the starter bundle',cost:STARTER.price};
 const[t,x,y]=a.split(':');if(t==='one')return{a,name:'1 '+boostName(x)+' booster',cost:SHOP_BOOST[x].one};if(t==='pack')return{a,name:'3 '+boostName(x)+' boosters',cost:SHOP_BOOST[x].pack};
 if(t==='look'){if(owns(x,y))return null;const it=lookOf(x,y);return{a,name:it.n,cost:it.p}}return null}
function doBuy(it){if(save.coins<it.cost){toast(`You need ${it.cost-save.coins} more coins`,1600);shopMenu();return}
 const a=it.a;let msg='';const balBefore=save.coins;save.coins-=it.cost;
 const spendKey=a==='deal'?'shop:deal':a==='starter'?'shop:starter':a.startsWith('one:')?'shop:one:'+a.slice(4):a.startsWith('pack:')?'shop:pack:'+a.slice(5):a.startsWith('look:')?'shop:look:'+a.slice(5):'shop:'+a;
 anaEco(0,'coin_spend',spendKey,it.cost);
 if(a==='deal'){const d=save.deal;d.sold=1;if(d.t==='pack')save.ch[d.k]=(save.ch[d.k]||0)+3;else{save.own[d.cat].push(d.k);equip(d.cat,d.k,1)}msg='Deal bought: '+it.name}
 else if(a==='starter'){save.starter=1;for(const k of['lift','spot','pull','mix'])save.ch[k]=(save.ch[k]||0)+1;msg='Starter bundle added to your boosters'}
 else{const[t,x,y]=a.split(':');if(t==='one'||t==='pack'){save.ch[x]=(save.ch[x]||0)+(t==='one'?1:3);msg=`+${t==='one'?1:3} ${boostName(x)}`}
  else{save.own[x].push(y);equip(x,y,1);msg=lookOf(x,y).n+' is yours, and it is on'}}
 persist();sfx('coin');barKey='';updateBar();toast(msg,1800);shopMenu();coinSpendFx(balBefore,it.cost)}

function coinSpendFx(before,cost){try{
 if(!cost||typeof document==='undefined'||!document.querySelector)return;
 const bal=document.querySelector('.shead .bal');if(!bal||!bal.appendChild)return;
 const n=bal.querySelector&&bal.querySelector('.baln'),end=save.coins;
 const tag=document.createElement('span');tag.className='spendfx';tag.textContent='-'+cost;bal.appendChild(tag);
 setTimeout(()=>{try{tag.remove()}catch(e){}},950);
 if(typeof reduced!=='undefined'&&reduced){if(n)n.textContent=end;return}
 bal.classList.add('spend');setTimeout(()=>{try{bal.classList.remove('spend')}catch(e){}},400);
 if(n&&typeof requestAnimationFrame==='function'){const t0=performance.now();
  const tick=t=>{const k=Math.min(1,(t-t0)/600);n.textContent=Math.round(before+(end-before)*k);
   if(k<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
 const r=bal.getBoundingClientRect&&bal.getBoundingClientRect();
 if(r&&document.body&&document.body.appendChild)for(let i=0;i<5;i++){
  const c=document.createElement('span');c.className='coin fly';
  c.style.left=(r.left+8)+'px';c.style.top=(r.top+r.height/2-11)+'px';document.body.appendChild(c);
  const dx=-30-Math.random()*70,dy=26+Math.random()*46;
  if(c.animate){const an=c.animate([{transform:'translate(0,0) scale(1)',opacity:1},
    {transform:`translate(${dx}px,${dy}px) scale(.7)`,opacity:0}],
    {duration:650,delay:i*45,easing:'cubic-bezier(.3,.6,.6,1)',fill:'forwards'});
   an.onfinish=()=>{try{c.remove()}catch(e){}}}
  else setTimeout(()=>{try{c.remove()}catch(e){}},700)}
}catch(e){}}
function equip(cat,k,quiet){if(!owns(cat,k))return;save.eq[cat]=k;persist();if(cat==='hat')buildSprites();if(cat==='theme'){save.wx=false;save.wxSeq=Math.max(1,+save.wxSeq||0)+1;persist();scene=rollScene(null);nextScene=rollScene(scene);nextBg=null;bg=null;wxInit()}}
function openShop(from,tab){shopFrom=from||'hud';anaQueue(0,'shop_open',tab||shopTab,0,0,{id:1});shopMenu(tab||shopTab)}
{const sb=$('shopBtn');if(sb)sb.onclick=()=>{ensureAudio();sfx('ui');if(state!=='play')return;state='paused';openShop('hud')}} // no coin chip in the gameplay HUD; shop opens from Menu/home

// ===== settings: sound, vibration, 3D, effects, your name, and links =====
let setFrom='hud';
const SET_CATS={music:'#7c3aed',sound:'#38bdf8',vib:'#f472b6',g3:'#93c5fd',fx:'#a3e635',wx:'#67e8f9',sym:'#c084fc',goals:'#f97316',name:'#fda4af',backup:'#0d9488',lead:'#eab308',news:'#ec4899',how:'#06b6c4'}; // menu-button system colors
function swRow(a,icon,name,sub,on,cat){return `<div class="setr"><span class="si" style="--sc:${SET_CATS[cat]||'#ffc94d'}">${icon}</span><span class="st"><b>${name}</b>${sub?`<small>${sub}</small>`:''}</span><button class="sw${on?' on':''}" data-a="${a}" role="switch" aria-checked="${on}" aria-label="${name}"><i></i></button></div>`}
function settingsMenu(from){if(from)setFrom=from;if(state==='play')state='paused';const has3d=!!window.THREE;
 modal(`<div class="shead"><h2>Settings</h2></div><div class="shop setl">
  <div class="sgrp">${swRow('t:music','🎵','Music',MUSIC.name()?'Now playing: '+MUSIC.name():MUSIC.count+' songs, shuffled',save.music!==false,'music')}${swRow('t:sound','🔊','Sound effects','',!!save.sound,'sound')}${swRow('t:vib','📳','Vibration','Buzz on taps, bumps and wins',save.vib!==false,'vib')}${has3d?swRow('t:g3','🧊','3D look','Turn off for a lighter, flat look',!!(G3&&G3.on),'g3'):''}${swRow('t:fx','✨','Motion effects','Shake, speed trails and hops',save.fx!==false,'fx')}${swRow('t:wx','🌦️','Weather','Rain, snow, leaves or petals over the board',save.wx===true,'wx')}${swRow('t:sym','🔷','Color symbols','A shape on every rider and vehicle',save.sym===true,'sym')}${swRow('t:goals','🎯','Show every level','Goals splash before each level',save.goalsSplash!==false,'goals')}</div>
  <div class="sgrp"><div class="setr col"><span class="st"><b>Your name</b><small>Shown on Ranks</small></span><div class="ldform"><input id="setName" maxlength="16" placeholder="Your name" autocomplete="nickname"><button class="big blue" data-a="sname">Save</button></div></div></div>
  <div class="sgrp"><div class="setr col"><span class="st"><b>Code Redemption</b><small>Redeem a code</small></span><div class="ldform"><input id="setCode" maxlength="24" placeholder="Enter a code" autocomplete="off" autocapitalize="characters"><button class="big blue" data-a="sredeem">Redeem</button></div><small class="cerr" id="codeMsg" hidden></small></div></div>
  <div class="sgrp links"><button data-a="spcode">🔑 Player code</button><button data-a="sbak">💾 Back up progress</button><button data-a="sres">📥 Restore from a code</button></div>
  <div class="sgrp links"><button data-a="slead">🏆 Ranks</button><button data-a="snews">📝 What's new${newsBadgeHtml()}</button><button data-a="show">❓ How to Play</button></div>
  <p class="fine"><button class="verbtn" data-a="sver" aria-label="Version">Parkle 2 · version ${NOTES[0].version} · build @BUILDCODE@</button></p></div>${bbFoot('sdone','\u2039 Back','splay',setFrom==='title'?'\u25B6 Play level '+frontierLevel():'\u25B6 Resume')}`,setAct,'shopc setc');
 const n=$('setName');if(n)n.value=save.lbName||''}
// One-time gift code (Dec 27, 2026): a single code, redeemed once per save,
// grants 10 of each booster + 1,000 coins. Nothing is applied until the
// player confirms in the popup. The redemption is recorded in save.redeemed
// (a new additive field); the save merge unions it, so the code can never
// be redeemed twice on a save and the record survives a restore merge.
const GIFT_CODE='GLORIA10',GIFT_CH=10,GIFT_COINS=1000;
function giftMenu(){const row=(art,name,amt)=>`<div class="giftrow">${art}<b>${name}</b><span class="giftamt">${amt}</span></div>`;
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">🎁</span>Code Redemption</h2></div><div class="pmbody"><p class="ldme">This code gives you:</p><div class="huddetail giftlist">${BOOST.map(b=>row(tile(b.k),b.name,'×'+GIFT_CH)).join('')}${row('<span class="bt k-coin"><span class="coin"></span></span>','Coins','×'+GIFT_COINS.toLocaleString('en-US'))}</div></div>${bbFoot('gback','Cancel','gconfirm','Confirm')}`,a=>{
  if(a==='gconfirm'){save.ch=save.ch&&typeof save.ch==='object'&&!Array.isArray(save.ch)?save.ch:{};for(const b of BOOST)save.ch[b.k]=(save.ch[b.k]||0)+GIFT_CH;save.coins=(+save.coins||0)+GIFT_COINS;anaEco(0,'coin_earn','redeem',GIFT_COINS);save.redeemed=Object.assign({},save.redeemed&&typeof save.redeemed==='object'&&!Array.isArray(save.redeemed)?save.redeemed:{});save.redeemed[GIFT_CODE]=1;persist();try{sfx('coin')}catch(e){}toast('+10 each booster, +1,000 coins',2200)}
  settingsMenu()},'pmc')}
function saveCode(){return 'P2-'+btoa(unescape(encodeURIComponent(JSON.stringify(save))))}
function readCode(s){try{s=(s||'').replace(/\s+/g,'');if(!/^P2-/.test(s))return null;const o=JSON.parse(decodeURIComponent(escape(atob(s.slice(3)))));return o&&typeof o==='object'&&o.max?o:null}catch(e){return null}}
function backupPromptDue(){const won=save.won&&typeof save.won==='object'?Object.keys(save.won).length:0;
 return !save.bakPrompt&&((save.max||1)>1||(save.level||1)>1||won>0)}
let bakPromptShown=false;
function maybeBackupPrompt(){
 if(bakPromptShown||!backupPromptDue())return false;
 if(state!=='title'||!$('title')||$('title').hidden||!$('modal').hidden)return false;
 if(typeof recoverShown!=='undefined'&&recoverShown)return false;
 bakPromptShown=true;
 modal(`<div class="pmhead"><h2>💾 Save progress</h2></div><div class="pmbody"><p class="pmsub">App update soon.<br>Copy your backup code now.<br>Keep it safe.</p></div>${bbFoot('later','Later','copy','Show code')}`,a=>{
  if(a==='copy'){backupMenu('title');return}
  closeModal()},'pmc');
 return true}
function backupMenu(back){modal(`<div class="pmhead"><h2>Back up progress</h2></div><div class="pmbody"><p class="ldme">Copy this code and keep it somewhere safe. Paste it into Restore from a code on any phone, browser or the app to get your progress back.</p><textarea id="bakCode" class="code" readonly rows="5"></textarea></div>${bbFoot('back','\u2039 Back','copy','Copy code')}`,a=>{
 if(a==='copy'){const t=$('bakCode');const done=()=>{save.bakPrompt=1;persist()};
  try{navigator.clipboard.writeText(t.value).then(()=>{done();toast('Code copied')},()=>{t.select();toast('Press and hold the code to copy it')})}catch(e){t.select();toast('Press and hold the code to copy it')}return}
 if(back==='title'){closeModal();$('title').hidden=false;return}
 settingsMenu()},'pmc');$('bakCode').value=saveCode()}
function playerCodeMenu(back,onDone){const mine=save.pcode?fmtCode(save.pcode):'';
 // no code yet but there is progress: save it online now, then show the code
 if(!mine&&(save.max||1)>=2&&back!=='fresh'){playerCloudPut().then(()=>{if(save.pcode&&$('modal')&&!$('modal').hidden&&$('pcIn')){const p=$('mcard').querySelector('.ldme');if(p)p.innerHTML='Your code is <b class="pcode">'+fmtCode(save.pcode)+'</b>. Type it on another phone, the app or a browser to pick up where you left off.'}}).catch(()=>{})}
 modal(`<div class="pmhead"><h2>Player code</h2></div><div class="pmbody"><p class="ldme">${mine?'Your code is <b class="pcode">'+mine+'</b>. Type it on another phone, the app or a browser to pick up where you left off.':(save.max||1)>=2?'Getting your code\u2026':'Your code appears here after you beat level 1.'}</p><p class="ldme">Played on another copy? Type that code:</p><div class="ldform"><input id="pcIn" maxlength="9" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH"></div></div>${bbFoot('back',back==='fresh'?'I\u2019m new':'\u2039 Back','find','Find my game')}`,a=>{
  if(a==='find'){const v=$('pcIn').value;toast('Looking\u2026',1200);playerCloudFind(v).then(f=>{
    if(f.bad){toast('Codes are 8 letters or numbers');return}if(f.none){toast('No game found for that code');return}
    if(f.pid===save.pid){toast('That code is this game\u2019s');return}
    foundMenu(f,back,onDone)}).catch(()=>toast('No connection, try again'));return}
  if(back==='fresh'){save.fsAsked=1;persist();closeModal();if(onDone)onDone();return}
  if(back==='settings')settingsMenu();else closeModal()},'pmc')}
function foundMenu(f,back,onDone){const here=save.max||1;
 modal(`<div class="pmhead"><h2>We found your game</h2></div><div class="pmbody"><p class="ldme">We found your progress at level ${f.max}. ${here>1?'This copy is at level '+here+'. ':''}Continue from there? You keep the furthest level, the most coins and everything owned in either.</p></div>${bbFoot('no','Not now','yes','Continue')}`,a=>{
  if(a==='yes'){adoptFound(f);toast('Welcome back! Level '+save.max,2200);setTimeout(()=>location.reload(),900);return}
  if(back==='fresh'||back==='device'){save.fsAsked=1;persist();closeModal();if(onDone)onDone();return}
  if(back==='settings')settingsMenu();else closeModal()},'pmc')}
function freshAsk(go){if(save.fsAsked||(save.max||1)>1||!boardOn()||!SB||(typeof navigator!=='undefined'&&navigator.webdriver))return false;
 $('title').hidden=true;let done=false;const ask=()=>{if(done)return;done=true;playerCodeMenu('fresh',go)};
 playerCloudByDevice().then(f=>{if(done)return;if(f&&f.max>1&&f.pid!==save.pid){done=true;foundMenu(f,'device',go)}else ask()}).catch(ask);setTimeout(ask,2500);return true}
function restoreMenu(){modal(`<div class="pmhead"><h2>Restore from a code</h2></div><div class="pmbody"><p class="ldme">Paste a backup code. Nothing you have now is lost: you keep the furthest level, the most coins and everything owned in either.</p><textarea id="resCode" class="code" rows="5" placeholder="P2-..."></textarea></div>${bbFoot('back','\u2039 Back','go','Restore')}`,a=>{
 if(a==='go'){const o=readCode($('resCode').value);if(!o){toast('Code not recognized');return}save=mergeSave(save,o);save.bakPrompt=1;anaQueue(0,'restore','restore');persist();toast('Restored: up to level '+save.max,2200);setTimeout(()=>location.reload(),900);return}settingsMenu()},'pmc')}
let anaTaps=0,anaFilter='all',anaPinOk=false,anaPinBuf='',anaShared=undefined;
let anaView={kind:'home'},anaStack=[];
function anaGo(v){anaStack.push(anaView);anaView=v;anaMenu()}
function anaBackNav(){anaView=anaStack.length?anaStack.pop():{kind:'home'};anaMenu()}
// PIN gate (J, Dec 29, 2026, PIN 0019): a game-style pad in front of the
// data page. Session-only: anaPinOk is a module flag, never persisted,
// so a reload re-locks. It is a deterrent for a dev page, not security.
const ANA_PIN='0019';
function anaPinMenu(shake){
 const dots=[0,1,2,3].map(i=>`<i class="${i<anaPinBuf.length?'on':''}"></i>`).join('');
 const key=k=>`<button data-a="pin:${k}">${k}</button>`;
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">🔒</span>Data page</h2></div><div class="pmbody"><p class="pmsub">Enter PIN</p><div class="pindots">${dots}</div><div class="pinpad">${[1,2,3,4,5,6,7,8,9].map(key).join('')}<button data-a="pin:del" aria-label="Delete">⌫</button>${key(0)}<button data-a="pin:x" aria-label="Back">‹</button></div></div>`,
 a=>{if(a==='pin:x'){anaPinBuf='';settingsMenu();return}
  if(a==='pin:del'){anaPinBuf=anaPinBuf.slice(0,-1);anaPinMenu();return}
  if(!a.startsWith('pin:'))return;
  anaPinBuf=(anaPinBuf+a.slice(4)).slice(0,4);
  if(anaPinBuf.length<4){anaPinMenu();return}
  if(anaPinBuf===ANA_PIN){anaPinBuf='';anaPinOk=true;anaView={kind:'home'};anaStack=[];anaMenu();return}
  anaPinBuf='';anaPinMenu(1);setTimeout(()=>{if(!anaPinOk)settingsMenu()},520)},'pmc'+(shake?' pinshake':''))}
const ANA_EARN_L={win_base:'Level wins',spin:'Daily spin',supply:'Free supply',route:'District Route',objective:'Goal sets',mastery:'Mastery sets',request:'Requests',momentum:'Momentum',bonus_mult:'Bonus multiplier',redeem:'Code redemption'};
function anaSpendLabel(k){if(k.startsWith('boost:'))return 'Booster · '+k.slice(6)+' (coins)';
 if(k==='spot_unlock')return 'Extra spots';if(k==='spot_continue')return 'Continue spots';if(k==='rescue')return 'Rescues';
 if(k.startsWith('shop:')){const p=k.slice(5);if(p==='deal')return 'Shop · Daily deal';if(p==='starter')return 'Shop · Starter bundle';
  if(p.startsWith('one:'))return 'Shop · 1 '+p.slice(4);if(p.startsWith('pack:'))return 'Shop · 3-pack '+p.slice(5);
  if(p.startsWith('look:'))return 'Shop · Look '+p.slice(5).replace(/:/g,' ');return 'Shop · '+p}
 return k}
function anaMenu(){
 if(anaShared===undefined&&typeof anaAggregate==='function')anaAggregate().then(g=>{anaShared=g;if(document.getElementById('anaRoot'))anaMenu()});
 const g=anaShared&&typeof anaShared==='object'&&!anaShared.locked?anaShared:null;
 const fmtN=n=>Math.round(n).toLocaleString('en-US'),pct=(a,b)=>b?Math.round(a/b*100):0;
 const esc=s=>String(s==null?'':s).replace(/[<>&"]/g,'');
 // Every analytics-derived string is escaped at these render points:
 // earn/spend keys, relief and shop-view keys, session day keys and
 // pids all come from rows anyone can insert, so a forged row must
 // render as inert text, never as markup or an attribute breakout.
 // esc() strips <>&" and is idempotent, so names already passed
 // through nm() are unaffected.
 const arow=(icon,bg,title,lines,right)=>`<div class="sgrp anac"><div class="setr"><span class="si" style="--sc:${bg}">${icon}</span><span class="st"><b>${esc(title)}</b>${(Array.isArray(lines)?lines:lines==null?[]:[lines]).map(s=>`<small>${s}</small>`).join('')}</span>${right!==undefined?`<b class="anawr">${esc(right)}</b>`:''}</div></div>`;
 const arowT=(icon,bg,title,lines,right,act)=>`<button class="anarow" data-a="${esc(act)}"><span class="si" style="--sc:${bg}">${icon}</span><span class="st"><b>${esc(title)}</b>${(Array.isArray(lines)?lines:lines==null?[]:[lines]).map(s=>`<small>${s}</small>`).join('')}</span>${right!==undefined?`<b class="anawr">${esc(right)}</b>`:''}<span class="anachev">›</span></button>`;
 const tiles=t=>`<div class="anagrid">${t.map(([ic,bg,lb,v])=>`<div class="anasum"><span class="si" style="--sc:${bg}">${ic}</span><span><small>${lb}</small><b>${v}</b></span></div>`).join('')}</div>`;
 const tilesT=t=>`<div class="anagrid">${t.map(([ic,bg,lb,v,act])=>`<button class="anasum anatile" data-a="${act}"><span class="si" style="--sc:${bg}">${ic}</span><span><small>${lb}</small><b>${v}</b></span></button>`).join('')}</div>`;
 const fresh=what=>arow('🆕','#ffe3ec','Collecting since today',[what+' was not recorded before this build. Totals grow from now.']);
 const loading=arow('🌍','#dbeafe','All players','Checking shared analytics…');
 const failed=arow('🌍','#fee2e2','All players','Shared table unreachable. Events stay queued on each device.');
 const locked=arow('🔒','#fee2e2','Owner sign-in required — this device is not on the owner list',[]);
 // The locked screen must still show this device's Owner key and a
 // way into This Device: the key shown is always the viewing device's
 // own (behind the PIN, and an unlisted key grants nothing), and
 // without the row the owner can never read the key the list needs.
 const keyRow=arow('🔑','#fef9c3','Owner key',['Setup value for the data-page owner list. It lives only on this device: never uploaded, never in a backup.',esc(typeof ownerKey==='function'?ownerKey():'')]);
 const devRow=arowT('📱','#e0e7ff','This device',['Local difficulty detail and the JSON export'],'','aview:device');
 const byAmt=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
 const nm=p=>esc(p.name)||('Unnamed '+String(p.pid||'').slice(0,6));
 const V=anaView;
 const eT=g?Object.values(g.earn).reduce((a,b)=>a+b,0):0,sT=g?Object.values(g.spend).reduce((a,b)=>a+b,0):0;
 let title='Data',body='';
 if(!g&&(V.kind!=='device')){body=anaShared===undefined?loading:(anaShared&&anaShared.locked?locked+keyRow+devRow:failed)}
 else if(V.kind==='device'){
  title='This device';
  const ex=anaExport(),all=Object.keys(ex.levels).map(n=>({n:+n,...ex.levels[n]}));
  const tot=all.reduce((t,L)=>{t.starts+=L.starts;t.wins+=L.wins;t.dead+=L.deadEnds;t.boostWins+=L.winsAfterBooster;return t},{starts:0,wins:0,dead:0,boostWins:0});
  const wr=tot.starts?Math.round(tot.wins/tot.starts*100):0;
  const boostUsed=L=>Object.values(L.boostersUsed).reduce((a,b)=>a+b,0);
  let list=all.slice();
  if(anaFilter==='hard')list.sort((a,b)=>(a.winRate-b.winRate)||(b.deadEnds-a.deadEnds));
  else if(anaFilter==='boost')list.sort((a,b)=>boostUsed(b)-boostUsed(a));
  else list.sort((a,b)=>a.n-b.n);
  const badge=L=>L.winRate<.45?'<span class="anabadge vh">Very Hard</span>':L.winRate<.65?'<span class="anabadge h">Hard</span>':'<span class="anabadge e">OK</span>';
  const rows=list.length?list.map((L,i)=>{const bw=Object.entries(L.winsAfterBoosterByType).map(([k,v])=>k+' '+v).join(', ')||'none';
   return `<div class="sgrp anac"><div class="setr"><span class="anarank r${Math.min(i+1,5)}">${i+1}</span><span class="st"><b>Level ${L.n} ${badge(L)}</b><small>▶ ${L.starts} starts · 🏆 ${L.wins} wins · ✕ ${L.fails} fails · ⚡ ${boostUsed(L)} boosters</small><small>Avg win ${L.avgSecPerWin}s · ${L.avgMovesPerWin} moves · clean ${L.winsNoBooster} · booster wins ${L.winsAfterBooster} (${bw}) · ${L.restarts} restarts · ${L.rescues} rescues</small></span><b class="anawr">${Math.round(L.winRate*100)}% win</b></div><div class="anafun"><span>Starts → Wins</span><div class="anabar"><i style="width:${Math.round(L.winRate*100)}%"></i></div><span class="anafail">${L.fails} fails</span></div></div>`}).join('')
   :'<div class="sgrp"><div class="setr"><span class="st"><b>No levels played yet</b><small>Play a level and the funnel will show up here.</small></span></div></div>';
  const tab2=(k,label)=>`<button data-a="af:${k}" class="${anaFilter===k?'on':''}">${label}</button>`;
  let aggLine='Checking shared analytics… '+(save.anaQ?save.anaQ.length:0)+' events queued on this device.';
  if(g){const ns2=Object.keys(g.lv).sort((a,b)=>a-b);aggLine=g.rows+' events · '+ns2.slice(0,12).map(n=>{const L=g.lv[n];return 'L'+n+' '+L.wins+'/'+L.starts+' wins, '+L.dead+' dead'}).join(' · ')}
  else if(anaShared&&anaShared.locked)aggLine='Owner sign-in required — this device is not on the owner list.';
  else if(anaShared===null)aggLine='Shared table not set up yet, so events stay queued on each device ('+(save.anaQ?save.anaQ.length:0)+' here). They send automatically once it exists.';
  body=tiles([['▶️','#bfe0ff','STARTS',tot.starts],['🏆','#c9f2c9','WIN RATE',wr+'%'],['🪧','#ffd9c2','DEAD ENDS',tot.dead],['⚡','#fff0b3','BOOSTER WINS',tot.boostWins]])
   +arow('➡️','#e0e7ff','One-more loop (this device)',['Win→Next '+(ex.loop?Math.round(ex.loop.winToNext*100):0)+'% · '+(ex.loop?ex.loop.next:0)+'/'+(ex.loop?ex.loop.wins:0)+' wins continued · quit after win '+(ex.loop?ex.loop.quitAfterWin:0)+' · route opens '+ex.loop.route.opens+', landmark wins '+ex.loop.route.landmarkWins+' · momentum '+ex.loop.momentum.count+(ex.loop.momentum.paused?' paused':'')+', pauses '+ex.loop.momentum.pauses+'. Local only, not sent.'])
   +`<div class="tabs anatabs">${tab2('all','All')}${tab2('hard','Hardest')}${tab2('boost','⚡ Booster-heavy')}</div>`
   +`<h3>${anaFilter==='hard'?'Hardest levels 🔥':anaFilter==='boost'?'Booster-heavy levels ⚡':'Levels'} <small>your device</small></h3>`+rows
   +arow('🌍','#dbeafe','All players (anonymous)',[`<span id="anaAgg">${aggLine}</span>`])
   +keyRow
   +`<div class="sgrp"><div class="setr col"><span class="st"><b>Export</b><small>Copy the JSON to tune difficulty from data.</small></span><textarea id="anaCode" class="code" readonly rows="6"></textarea></div></div>`
   +'<p class="fine">PIN-gated: Settings version line, 7 taps</p>';
 }
 else if(V.kind==='home'){
  title='Data · Overview';
  const td=new Date(),tdk=td.getFullYear()+'-'+String(td.getMonth()+1).padStart(2,'0')+'-'+String(td.getDate()).padStart(2,'0');
  const sessToday=g.sessDays[tdk]?g.sessDays[tdk].n:0;
  const topE=byAmt(g.earn)[0],topS=byAmt(g.spend)[0];
  const lvArr=Object.keys(g.lv).map(n=>({n:+n,...g.lv[n]})).filter(L=>L.starts>=5);
  const hardest=lvArr.sort((a,b)=>(a.wins/a.starts)-(b.wins/b.starts))[0];
  const topQ=Object.entries(g.quit).sort((a,b)=>b[1]-a[1])[0];
  body=tilesT([['👥','#e0e7ff','PLAYERS',fmtN(g.players.length),'aview:players'],['🪑','#bfe0ff','SESSIONS TODAY',fmtN(sessToday),'aview:sess']])
   +tilesT([['🪙','#fef9c3','EARNED',fmtN(eT),'aview:economist'],['💸','#fee2e2','SPENT',fmtN(sT),'aview:economist'],['📈','#dcfce7','NET',fmtN(eT-sT),'aview:economist'],['🏦','#f3e8ff','BALANCES',fmtN(g.players.filter(p=>p.bal!==null&&p.bal!==undefined).length),'aview:players']])
   +((!eT&&!sT)?fresh('Coin earn and spend'):'')
   +(topE?arowT('🌟','#fef9c3','Biggest source · '+(ANA_EARN_L[topE[0]]||topE[0]),['Share '+pct(topE[1],eT)+'% of all earned'],fmtN(topE[1]),'aitm:earn:'+topE[0]):'')
   +(topS?arowT('🕳️','#fee2e2','Biggest sink · '+anaSpendLabel(topS[0]),['Share '+pct(topS[1],sT)+'% of all spent'],fmtN(topS[1]),'aitm:spend:'+topS[0]):'')
   +(hardest?arowT('🔥','#ffe3ec','Hardest level · '+hardest.n,['▶ '+hardest.starts+' starts · ✕ '+hardest.dead+' dead ends'],pct(hardest.wins,hardest.starts)+'% win','alvl:'+hardest.n):'')
   +(topQ?arowT('🚪','#ffedd5','Top quit point · Level '+topQ[0],[topQ[1]+' player'+(topQ[1]===1?'':'s')+' last touched this level'],fmtN(topQ[1])+' ✋','alvl:'+topQ[0]):'')
   +'<h3>Lenses</h3>'
   +arowT('🔍','#dbeafe','Analyst',['Level funnel · difficulty · quit points · trails'],'','aview:analyst')
   +arowT('🪙','#fef9c3','Economist',['Coins by source and sink · shop · payouts'],'','aview:economist')
   +arowT('🎡','#f3e8ff','Spin + Bonus',['Prize reality vs odds · multiplier vs baseline'],'','aview:spin')
   +arowT('📱','#e0e7ff','This device',['Local difficulty detail and the JSON export'],'','aview:device');
 }
 else if(V.kind==='analyst'){
  title='Analyst';
  const ns=Object.keys(g.lv).map(n=>({n:+n,...g.lv[n]})).filter(L=>L.starts>0);
  const T=ns.reduce((t,L)=>{t.s+=L.starts;t.w+=L.wins;t.d+=L.dead;t.r+=L.restarts;return t},{s:0,w:0,d:0,r:0});
  let list=ns.slice();
  if(anaFilter==='hard')list.sort((a,b)=>(a.wins/Math.max(1,a.starts))-(b.wins/Math.max(1,b.starts))||b.starts-a.starts);
  else if(anaFilter==='boost')list.sort((a,b)=>b.boosters-a.boosters);
  else list.sort((a,b)=>a.n-b.n);
  const tab2=(k,label)=>`<button data-a="af:${k}" class="${anaFilter===k?'on':''}">${label}</button>`;
  const trailNamed=g.trails.map(t=>{const P=g.players.find(p=>p.pid===t.pid);return{t,name:P?nm(P):''}}).filter(x=>x.name).sort((a,b)=>b.t.last-a.t.last).slice(0,10);
  const tN=Object.values(g.sessDays).reduce((a,d)=>a+d.n,0),tSec=Object.values(g.sessDays).reduce((a,d)=>a+d.sec,0),tSt=Object.values(g.sessDays).reduce((a,d)=>a+d.starts,0);
  body=tiles([['▶️','#bfe0ff','STARTS',fmtN(T.s)],['🏆','#c9f2c9','WIN RATE',pct(T.w,T.s)+'%'],['🪧','#ffd9c2','DEAD ENDS',fmtN(T.d)],['🔁','#fee2e2','RESTARTS',fmtN(T.r)]])
   +`<div class="tabs anatabs">${tab2('all','All')}${tab2('hard','Hardest')}${tab2('boost','⚡ Booster-heavy')}</div>`
   +`<h3>${anaFilter==='hard'?'Hardest levels 🔥':anaFilter==='boost'?'Booster-heavy levels ⚡':'Levels'} <small>tap a level for detail</small></h3>`
   +(list.length?list.slice(0,60).map(L=>arowT('🎯','#ffe3ec','Level '+L.n,['▶ '+L.starts+' starts · 🏆 '+L.wins+' wins · ✕ '+L.dead+' dead · 🔁 '+L.restarts+' restarts','Clean '+L.clean+' · booster wins '+L.boostWins+' · ⚡ '+L.boosters+' used'],pct(L.wins,L.starts)+'% win','alvl:'+L.n)).join(''):arow('🎯','#ffe3ec','No level data yet',['Starts and wins land here as players play.']))
   +'<h3>Quit points <small>where trails end</small></h3>'
   +(Object.keys(g.quit).length?Object.entries(g.quit).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([n,c])=>arowT('🚪','#ffedd5','Level '+n,[c+' player'+(c===1?'':'s')+' last touched this level'],c+' ✋','alvl:'+n)).join(''):arow('🚪','#ffedd5','Trails start with this build',['Quit points appear once players play on this build.']))
   +'<h3>Relief</h3>'
   +arow('🆘','#dcfce7','Relief offers',['Offered '+fmtN(g.relief.offers)+' · taken: '+(Object.entries(g.relief.takes).map(([k,v])=>esc(k)+' '+v).join(' · ')||'none yet')])
   +'<h3>Session patterns</h3>'
   +arowT('🪑','#bfe0ff','Sittings',[fmtN(tN)+' sittings · avg '+(tN?Math.round(tSec/tN/60):0)+'m · '+(tN?(tSt/tN).toFixed(1):'0')+' levels per sitting'],'','aview:sess')
   +'<h3>Player trails <small>named · tap for the player</small></h3>'
   +(trailNamed.length?trailNamed.map(x=>arowT('🧭','#e0e7ff',x.name,['Last level '+x.t.last+' · ▶ '+x.t.starts+' starts · 🏆 '+x.t.wins+' wins · ✕ '+x.t.dead+' dead'],'L'+x.t.last,'aplr:'+x.t.pid)).join(''):arow('🧭','#e0e7ff','No named trails yet',['A trail shows once a named player plays on this build.']));
 }
 else if(V.kind==='economist'){
  title='Economist';
  const days=Object.entries(g.ecoDays).filter(([d])=>d).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,7);
  const shopItems=byAmt(g.spend).filter(([k])=>k.startsWith('shop:'));
  const bals=g.players.filter(p=>p.bal!==null&&p.bal!==undefined).map(p=>p.bal).sort((a,b)=>a-b);
  const S=g.spin,B=g.bonus;
  body=tiles([['🪙','#fef9c3','EARNED',fmtN(eT)],['💸','#fee2e2','SPENT',fmtN(sT)],['📈','#dcfce7','NET',fmtN(eT-sT)],['🛒','#e0e7ff','SHOP OPENS',fmtN(g.shop.open)]])
   +((!eT&&!sT)?fresh('Coin earn and spend'):'')
   +(days.length?'<h3>Net by day <small>as received</small></h3>'+days.map(([d,D])=>arow('📅','#e0e7ff',d,['Earned '+fmtN(D.earn)+' · spent '+fmtN(D.spend)],fmtN(D.earn-D.spend))).join(''):'')
   +'<h3>Earned by source <small>tap for detail</small></h3>'
   +(eT?byAmt(g.earn).map(([k,v])=>arowT('🪙','#fef9c3',ANA_EARN_L[k]||k,['Share '+pct(v,eT)+'% of earned · '+(g.earnN[k]||0)+' payments'],fmtN(v),'aitm:earn:'+k)).join(''):arow('🪙','#fef9c3','Nothing earned yet',['Coin sources land here as players earn.']))
   +'<h3>Spent by sink <small>tap for detail</small></h3>'
   +(sT?byAmt(g.spend).map(([k,v])=>arowT('💸','#fee2e2',anaSpendLabel(k),['Share '+pct(v,sT)+'% of spent · '+(g.spendN[k]||0)+' charges'],fmtN(v),'aitm:spend:'+k)).join(''):arow('💸','#fee2e2','Nothing spent yet',['Coin sinks land here as players spend.']))
   +'<h3>Shop performance</h3>'
   +arow('🛒','#e0e7ff','Opens and views',[fmtN(g.shop.open)+' opens · views: '+(Object.entries(g.shop.views).map(([k,v])=>esc(k)+' '+v).join(' · ')||'none yet'),'Item views are tracked per tab, not per item.'])
   +(shopItems.length?shopItems.map(([k,v])=>arowT('🧺','#fef9c3',anaSpendLabel(k),['Purchases '+(g.spendN[k]||0)+' · revenue '+fmtN(v)+' coins'],fmtN(v),'aitm:spend:'+k)).join(''):arow('🧺','#fef9c3','No shop sales yet',['Purchases and coin revenue land here.']))
   +'<h3>Payouts</h3>'
   +arowT('🎡','#f3e8ff','Daily spin',[(S.n?fmtN(S.n)+' spins · realized EV '+(S.amt/S.n).toFixed(1)+' vs fair 14.7 · jackpot '+pct(S.jack,S.n)+'% vs 8.3%':'No spins recorded yet')],'','aview:spin')
   +arowT('🎁','#ffe3ec','Bonus multiplier',[(B.claims?fmtN(B.claims)+' claims · '+fmtN(B.granted)+' coins granted · 5x '+pct(B.byMult['x5']||0,B.claims)+'% vs 12% baseline':'No claims recorded yet')],'','aview:spin')
   +'<h3>Balance spread <small>latest sittings</small></h3>'
   +(bals.length?arow('🏦','#dcfce7','Across '+bals.length+' players',['Low '+fmtN(bals[0])+' · median '+fmtN(bals[Math.floor(bals.length/2)])+' · high '+fmtN(bals[bals.length-1])]):arow('🏦','#dcfce7','No balances yet',['A balance lands with each player\u2019s first finished sitting.']));
 }
 else if(V.kind==='level'){
  const L=g.lv[V.n];
  title='Level '+V.n;
  if(!L)body=arow('🎯','#ffe3ec','No data for this level yet',['Starts and wins land here as players reach it.']);
  else{const q=g.quit[V.n]||0,endHere=g.trails.filter(t=>t.last===V.n);
   body=tiles([['▶️','#bfe0ff','STARTS',fmtN(L.starts)],['🏆','#c9f2c9','WIN RATE',pct(L.wins,L.starts)+'%'],['🪧','#ffd9c2','DEAD ENDS',fmtN(L.dead)],['🔁','#fee2e2','RESTARTS',fmtN(L.restarts)]])
   +arow('⏱️','#e0e7ff','Winning runs',['Avg '+(L.wins?(L.winMoves/L.wins).toFixed(1):'0')+' moves · '+(L.wins?Math.round(L.winSec/L.wins):0)+'s per win'])
   +arow('🧹','#dcfce7','Clean vs boosted',['Clean wins '+fmtN(L.clean)+' · booster wins '+fmtN(L.boostWins)+' · ⚡ '+fmtN(L.boosters)+' booster uses'])
   +arow('🌟','#fef9c3','First-try clears',[fmtN(L.fc)+' players cleared it on the first recorded try'])
   +arow('🆘','#ffedd5','Help used',['Relief '+L.reliefOff+' offered / '+L.reliefTake+' taken · rescues '+L.rescues+' · unlocks '+L.unlocks+(L.restarts?' · gives up at ~'+Math.round(L.restartMoves/L.restarts)+' moves':'')])
   +arow('🚪','#ffe3ec','Quit share',[q+' of '+g.trails.length+' trails end here ('+pct(q,g.trails.length)+'%)'])
   +(endHere.length?'<h3>Trails ending here</h3>'+endHere.slice(0,12).map(t=>{const P=g.players.find(p=>p.pid===t.pid);return arowT('🧭','#e0e7ff',P?nm(P):'Unnamed player',['▶ '+t.starts+' starts · 🏆 '+t.wins+' wins · ✕ '+t.dead+' dead'],'L'+t.last,'aplr:'+t.pid)}).join(''):'')}
 }
 else if(V.kind==='player'){
  const P=g.players.find(p=>p.pid===V.pid),T=g.trails.find(t=>t.pid===V.pid);
  title=P?nm(P):'Player';
  if(!P)body=arow('🧑','#dcfce7','Player not in shared data',['They may not have played on this build yet.']);
  else body=tiles([['🏦','#dcfce7','BALANCE',P.bal!==null&&P.bal!==undefined?fmtN(P.bal):'—'],['⚡','#fff0b3','BOOSTERS',fmtN(P.boost)],['💸','#fee2e2','SPENT',fmtN(P.spend)],['🪙','#fef9c3','EARNED',fmtN(P.earn)]])
   +(P.balAt?arow('🏦','#dcfce7','Balance snapshot',['From the sitting received '+String(P.balAt).slice(0,10)+'. Balances before this build are not in analytics.']):'')
   +'<h3>Earned by source</h3>'
   +(Object.keys(P.earnBy).length?byAmt(P.earnBy).map(([k,v])=>arowT('🪙','#fef9c3',ANA_EARN_L[k]||k,['Share '+pct(v,P.earn)+'% of their earned'],fmtN(v),'aitm:earn:'+k)).join(''):arow('🪙','#fef9c3','No earnings yet',['Sources land here as they earn.']))
   +'<h3>Spent by item</h3>'
   +(Object.keys(P.spendBy).length?byAmt(P.spendBy).map(([k,v])=>arowT('💸','#fee2e2',anaSpendLabel(k),['Share '+pct(v,P.spend)+'% of their spent'],fmtN(v),'aitm:spend:'+k)).join(''):arow('💸','#fee2e2','No spending yet',['Items land here as they spend.']))
   +(T?'<h3>Trail</h3>'+arowT('🧭','#e0e7ff','Last level '+T.last,['▶ '+T.starts+' starts · 🏆 '+T.wins+' wins · ✕ '+T.dead+' dead ends'],'L'+T.last,'alvl:'+T.last):'')
   +'<h3>Sessions</h3>'
   +arow('🪑','#bfe0ff','Sittings',[Object.keys(P.days).length+' days played · '+P.sessN+' sittings · '+Math.round(P.sessSec/60)+'m total'+(P.sessN?' · avg '+Math.round(P.sessSec/P.sessN/60)+'m':'')]);
 }
 else if(V.kind==='item'){
  const side=V.side,key=V.key,tot=side==='earn'?g.earn[key]||0:g.spend[key]||0,sideTot=side==='earn'?eT:sT,cnt=(side==='earn'?g.earnN:g.spendN)[key]||0;
  const label=side==='earn'?(ANA_EARN_L[key]||key):anaSpendLabel(key);
  title=esc(label);
  const who=g.players.map(p=>({p,v:(side==='earn'?p.earnBy:p.spendBy)[key]||0})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  body=tiles([[side==='earn'?'🪙':'💸','#fef9c3','TOTAL',fmtN(tot)],['📊','#e0e7ff','SHARE',pct(tot,sideTot)+'%'],['👥','#dcfce7','PLAYERS',who.length],[side==='earn'?'🧾':'🛒','#f3e8ff',side==='earn'?'PAYMENTS':'CHARGES',fmtN(cnt)]])
   +(side==='spend'&&key.startsWith('shop:')?arow('🧺','#fef9c3','Shop item',[fmtN(cnt)+' purchases · revenue '+fmtN(tot)+' coins · avg '+fmtN(cnt?tot/cnt:0)+' per purchase']):'')
   +'<h3>Per player <small>tap for the player</small></h3>'
   +(who.length?who.slice(0,15).map(x=>arowT('🧑','#dcfce7',nm(x.p),['Share '+pct(x.v,tot)+'% of this '+(side==='earn'?'source':'sink')],fmtN(x.v),'aplr:'+x.p.pid)).join(''):arow('🧑','#dcfce7','No player rows yet',['Named and unnamed players land here as events arrive.']));
 }
 else if(V.kind==='spin'){
  title='Spin + Bonus';
  const S=g.spin,B=g.bonus,PR=[100,2,10,4,10,2,20,4,10,2,10,2];
  body='<h3>Daily spin <small>reality vs odds</small></h3>'
   +(S.n?tiles([['🎡','#fef9c3','SPINS',fmtN(S.n)],['🪙','#dcfce7','REALIZED EV',(S.amt/S.n).toFixed(1)],['🎯','#ffe3ec','JACKPOT',pct(S.jack,S.n)+'%'],['📐','#e0e7ff','FAIR EV','14.7']])
    +arow('🎡','#fef9c3','Jackpot by power',['<60: '+(S.pow['<60']?pct(S.pow['<60'].j,S.pow['<60'].n)+'% of '+S.pow['<60'].n:'—')+' · 60-79: '+(S.pow['60-79']?pct(S.pow['60-79'].j,S.pow['60-79'].n)+'% of '+S.pow['60-79'].n:'—')+' · 80-99: '+(S.pow['80-99']?pct(S.pow['80-99'].j,S.pow['80-99'].n)+'% of '+S.pow['80-99'].n:'—')+' · 100: '+(S.pow['100']?pct(S.pow['100'].j,S.pow['100'].n)+'% of '+S.pow['100'].n:'—'),'Fair: 8.3% in every bucket'])
    +arow('🔁','#e0e7ff','Spin 1 vs spin 2',['First '+(S.ord['1']||0)+' · second '+(S.ord['2']||0)+' · rule: 2 a day, 12h apart'])
    +PR.map((p,i)=>({p,c:S.seg[i]||0})).filter(x=>x.c).sort((a,b)=>b.c-a.c).map(x=>arow('🎡','#f3e8ff','Prize '+x.p,['Segment share '+pct(x.c,S.n)+'% · fair 8.3%'],fmtN(x.c))).join('')
    :fresh('Spin results'))
   +'<h3>Bonus multiplier <small>tap-to-stop</small></h3>'
   +(B.claims?tiles([['🎁','#fef9c3','OFFERS',fmtN(B.offers)],['👆','#dcfce7','CLAIMS',fmtN(B.claims)],['⏳','#ffedd5','DEFERRED',fmtN(Math.max(0,B.offers-B.claims))],['🪙','#e0e7ff','GRANTED',fmtN(B.granted)]])
    +arow('✋','#ffe3ec','Multiplier mix',['5x '+pct(B.byMult['x5']||0,B.claims)+'% · 3x '+pct(B.byMult['x3']||0,B.claims)+'% · 2x '+pct(B.byMult['x2']||0,B.claims)+'%','Random-tap baseline: 5x 12% · 3x 44% · 2x 44%'])
    +arow('⏱️','#e0e7ff','Tap timing',['Avg time-to-tap '+(B.tapMs/B.claims/1000).toFixed(1)+'s · avg stop at '+Math.round(B.pos/B.claims/10)+'% across the bar'])
    :(B.offers?arow('🎁','#fef9c3','Offers waiting',[fmtN(B.offers)+' offers, no claims yet.']):fresh('Bonus offers and claims')));
 }
 else if(V.kind==='sess'){
  title='Sessions';
  const days=Object.entries(g.sessDays).sort((a,b)=>b[0].localeCompare(a[0]));
  const tN=days.reduce((a,[,d])=>a+d.n,0),tSec=days.reduce((a,[,d])=>a+d.sec,0),tSt=days.reduce((a,[,d])=>a+d.starts,0);
  const named=g.players.filter(p=>p.name&&p.sessN>0).sort((a,b)=>b.sessN-a.sessN).slice(0,12);
  body=tiles([['🪑','#bfe0ff','SITTINGS',fmtN(tN)],['⏱️','#dcfce7','AVG LENGTH',tN?Math.round(tSec/tN/60)+'m':'—'],['🎮','#fef9c3','LEVELS / SITTING',tN?(tSt/tN).toFixed(1):'—'],['📅','#e0e7ff','DAYS',days.length]])
   +(days.length?'<h3>By day</h3>'+days.slice(0,14).map(([d,D])=>arow('📅','#e0e7ff',d,[D.n+' sittings · avg '+Math.round(D.sec/D.n/60)+'m · '+(D.starts/D.n).toFixed(1)+' levels/sitting · '+D.wins+' wins'],fmtN(D.n))).join(''):fresh('Sessions'))
   +'<h3>Players <small>named · tap for the player</small></h3>'
   +(named.length?named.map(p=>arowT('🧑','#dcfce7',nm(p),[Object.keys(p.days).length+' days played · '+p.sessN+' sittings · '+Math.round(p.sessSec/60)+'m total'],'','aplr:'+p.pid)).join(''):arow('🧑','#dcfce7','No named sittings yet',['Per-player sittings land here as named players play.']));
 }
 else if(V.kind==='players'){
  title='Players';
  const named=g.players.filter(p=>p.name),all=g.players.slice().sort((a,b)=>b.spend-a.spend||b.earn-a.earn);
  body=arow('👥','#e0e7ff','Coverage',[named.length+' named of '+g.players.length+' tracked players. Unnamed players count in totals only.'])
   +(all.length?all.slice(0,25).map(p=>{const T=g.trails.find(t=>t.pid===p.pid);return arowT('🧑','#dcfce7',nm(p),['Balance '+(p.bal!==null&&p.bal!==undefined?fmtN(p.bal):'—')+(T?' · last level '+T.last:'')+' · ⚡ '+p.boost+' boosters','Spent '+fmtN(p.spend)+' · earned '+fmtN(p.earn)],'','aplr:'+p.pid)}).join(''):fresh('Player activity'));
 }
 const foot=V.kind==='device'?bbFoot('aback','\u2039 Back','acopy','Copy analytics JSON')
  :V.kind==='home'?'<div class="pmfoot"><button class="bbexit" data-a="aback">\u2039 Settings</button></div>'
  :bbFoot('aback','\u2039 Back','ahome','⌂ Overview');
 modal(`<div class="shead"><h2>${title}</h2></div><div class="shop setl" id="anaRoot">${body}</div>${foot}`,a=>{
  if(a==='aback'){if(anaStack.length||anaView.kind!=='home')anaBackNav();else settingsMenu();return}
  if(a==='ahome'){anaStack=[];anaView={kind:'home'};anaMenu();return}
  if(a.startsWith('aview:')){anaGo({kind:a.slice(6)});return}
  if(a.startsWith('alvl:')){anaGo({kind:'level',n:+a.slice(5)});return}
  if(a.startsWith('aplr:')){anaGo({kind:'player',pid:a.slice(5)});return}
  if(a.startsWith('aitm:')){const r=a.slice(5),i=r.indexOf(':');anaGo({kind:'item',side:r.slice(0,i),key:r.slice(i+1)});return}
  if(a.startsWith('af:')){anaFilter=a.slice(3);anaMenu();return}
  if(a==='acopy'){const t=$('anaCode');try{navigator.clipboard.writeText(t.value).then(()=>toast('Analytics copied'),()=>{t.select();toast('Press and hold the text to copy it')})}catch(e){t.select();toast('Press and hold the text to copy it')}return}
  settingsMenu()},'shopc setc');
 if(anaView.kind==='device'){const ex=anaExport(),t=$('anaCode');if(t)t.value=JSON.stringify(ex,null,1)}
}
function setAct(a){
 if(a.startsWith('t:'))anaQueue(0,'settings',a.slice(2));
 if(a==='t:music'){ensureAudio();MUSIC.setOn(save.music===false);settingsMenu();return}
 if(a==='t:sound'){save.sound=!save.sound;persist();settingsMenu();return}
 if(a==='t:vib'){save.vib=save.vib===false;persist();if(save.vib!==false)buzz('toggle');settingsMenu();return}
 if(a==='t:g3'){set3d(!(G3&&G3.on));if(save.g3!==false&&!G3)toast('3D unavailable here');settingsMenu();return}
 if(a==='t:fx'){save.fx=save.fx===false;persist();settingsMenu();return}
 if(a==='t:wx'){save.wx=save.wx!==true;save.wxSeq=Math.max(1,+save.wxSeq||0)+1;persist();scene=rollScene(null);nextScene=rollScene(scene);nextBg=null;bg=null;wxInit();settingsMenu();return}
 if(a==='t:sym'){save.sym=save.sym!==true;save.symSeq=Math.max(1,+save.symSeq||0)+1;persist();buildSprites();for(const k in prevCache)delete prevCache[k];settingsMenu();return}
 if(a==='t:goals'){save.goalsSplash=save.goalsSplash===false;persist();settingsMenu();return}
 if(a==='sname'){const v=cleanName($('setName').value);if(!v){toast('Type a name first');return}save.lbName=v;save.lbSent=null;persist();try{submitLeader()}catch(e){}toast('Saved. You are '+v+' on the board',1800);return}
 if(a==='sredeem'){const inp=$('setCode'),msg=$('codeMsg');const v=(inp&&inp.value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const say=t=>{if(msg){msg.textContent=t;msg.hidden=false}};
  if(v===GIFT_CODE&&save.redeemed&&save.redeemed[GIFT_CODE]){say('This code was already redeemed.');return}
  if(v!==GIFT_CODE){say(v?'Code not recognized. Check it and try again.':'Type a code first.');return}
  giftMenu();return}
 if(a==='spcode'){playerCodeMenu('settings');return}if(a==='sbak'){backupMenu();return}if(a==='sres'){restoreMenu();return}
 if(a==='sver'){anaTaps=(anaTaps||0)+1;if(anaTaps>=7){anaTaps=0;if(anaPinOk)anaMenu();else anaPinMenu()}else if(anaTaps>=4)toast((7-anaTaps)+' more taps…');return}
 if(a==='slead'){leaderMenu('settings');return}if(a==='snews'){whatsNew('settings');return}
 if(a==='show'){howToMenu('settings');return}
 if(a==='shome'){goHome();return}
 if(a==='splay'){closeModal();if(setFrom==='title'){$('title').hidden=true;begin()}else state='play';return}
 closeModal();if(setFrom==='pause')pauseMenu();else if(setFrom==='title')$('title').hidden=false;else if(lv)state='play'}
