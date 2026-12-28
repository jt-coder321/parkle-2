
// ===== coin shop: boosters, packs, a starter bundle, a daily deal, and looks you buy once and keep =====
// coins come only from playing. No real money, no coin packs, no passes, no ads.
// prices: a new-level win pays 5 coins (hard 10, gate 15), replay pays 0; a booster costs about 2 to 5 wins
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
// level (lawn + weather). Off keeps the chosen lawn with no weather overlay.
const SCENES=[{l:'meadow',w:'sun'},{l:'meadow',w:'rain'},{l:'meadow',w:'petals'},{l:'autumn',w:'leaves'},{l:'autumn',w:'rain'},{l:'snow',w:'snow'},{l:'candy',w:'petals'},{l:'candy',w:'sun'}];
let scene={l:'meadow',w:'none'},nextScene=null;
function rollScene(prev){if(save.wx!==true){const l=save.eq.theme||'meadow';return{l,w:'none'}}
 const pool=SCENES.filter(c=>!prev||c.l!==prev.l||c.w!==prev.w);return pool[Math.floor(Math.random()*pool.length)]}
function pickScene(){scene=nextScene&&save.wx===true?nextScene:rollScene(scene);nextScene=rollScene(scene);nextBg=null}
const theme=()=>THEMES[scene.l]||THEMES.meadow;
const owns=(cat,k)=>save.own[cat].includes(k);
const lookOf=(cat,k)=>LOOKS[cat].items.find(i=>i.k===k);
// rider hats, drawn on each rider sprite in a fixed color so the rider's own color stays easy to read
function drawHat(g,R,k){if(!k||k==='none')return;g.save();
 if(k==='cap'){g.fillStyle='#2b3a6b';g.beginPath();g.ellipse(R*.5,-R*1.98,R*.62,R*.2,0,0,7);g.fill();g.beginPath();g.arc(0,-R*1.92,R*.76,Math.PI,0);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(0,-R*2.66,R*.13,0,7);g.fill()}
 else if(k==='flower'){const cx=R*.42,cy=-R*2.22;g.fillStyle='#fff';for(let i=0;i<5;i++){const a=i*1.2566;g.beginPath();g.arc(cx+Math.cos(a)*R*.3,cy+Math.sin(a)*R*.3,R*.24,0,7);g.fill()}g.fillStyle='#ffcd3c';g.beginPath();g.arc(cx,cy,R*.2,0,7);g.fill()}
 else if(k==='party'){g.beginPath();g.moveTo(-R*.56,-R*2.12);g.lineTo(R*.56,-R*2.12);g.lineTo(0,-R*3.0);g.closePath();g.fillStyle='#ffcd3c';g.fill();g.save();g.clip();g.fillStyle='#ff5a8a';for(let i=0;i<3;i++)g.fillRect(-R,-R*(2.34+i*.3),R*2,R*.13);g.restore();g.fillStyle='#fff';g.beginPath();g.arc(0,-R*2.98,R*.16,0,7);g.fill()}
 else if(k==='tophat'){g.fillStyle='#1d1f2b';g.fillRect(-R*.82,-R*2.3,R*1.64,R*.2);g.fillRect(-R*.5,-R*3.05,R*1,R*.8);g.fillStyle='#e8473f';g.fillRect(-R*.5,-R*2.48,R*1,R*.16)}
 else if(k==='crown'){g.beginPath();g.moveTo(-R*.62,-R*2.15);g.lineTo(-R*.62,-R*2.7);g.lineTo(-R*.32,-R*2.45);g.lineTo(0,-R*2.98);g.lineTo(R*.32,-R*2.45);g.lineTo(R*.62,-R*2.7);g.lineTo(R*.62,-R*2.15);g.closePath();g.fillStyle='#ffcd3c';g.fill();g.strokeStyle='#c99400';g.lineWidth=R*.08;g.stroke();g.fillStyle='#ff3b4f';g.beginPath();g.arc(0,-R*2.36,R*.11,0,7);g.fill()}
 g.restore()}
// vehicle styles: a pattern on the top face; the body color still shows which riders it takes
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
 if(a.startsWith('tab:')){const nl=$('mcard').querySelector('.shop');if(nl)nl.scrollTop=0;shopMenu(a.slice(4));return}
 if(a.startsWith('cat:')){lookCat=a.slice(4);shopMenu();return}
 if(a.startsWith('eq:')){const[,cat,k]=a.split(':');equip(cat,k);toast(lookOf(cat,k).n+' is on',1400);shopMenu();return}
 const it=buyItem(a);if(!it)return;doBuy(it)} // no confirm prompt: a tap buys (J, Dec 22)
function buyItem(a){if(a==='deal'){const d=dealToday();if(d.sold)return null;const di=dealInfo(d);return{a,name:di.name,cost:di.price}}
 if(a==='starter')return save.starter?null:{a,name:'the starter bundle',cost:STARTER.price};
 const[t,x,y]=a.split(':');if(t==='one')return{a,name:'1 '+boostName(x)+' booster',cost:SHOP_BOOST[x].one};if(t==='pack')return{a,name:'3 '+boostName(x)+' boosters',cost:SHOP_BOOST[x].pack};
 if(t==='look'){if(owns(x,y))return null;const it=lookOf(x,y);return{a,name:it.n,cost:it.p}}return null}
function doBuy(it){if(save.coins<it.cost){toast(`You need ${it.cost-save.coins} more coins`,1600);shopMenu();return}
 const a=it.a;let msg='';const balBefore=save.coins;save.coins-=it.cost;
 if(a==='deal'){const d=save.deal;d.sold=1;if(d.t==='pack')save.ch[d.k]=(save.ch[d.k]||0)+3;else{save.own[d.cat].push(d.k);equip(d.cat,d.k,1)}msg='Deal bought: '+it.name}
 else if(a==='starter'){save.starter=1;for(const k of['lift','spot','pull','mix'])save.ch[k]=(save.ch[k]||0)+1;msg='Starter bundle added to your boosters'}
 else{const[t,x,y]=a.split(':');if(t==='one'||t==='pack'){save.ch[x]=(save.ch[x]||0)+(t==='one'?1:3);msg=`+${t==='one'?1:3} ${boostName(x)}`}
  else{save.own[x].push(y);equip(x,y,1);msg=lookOf(x,y).n+' is yours, and it is on'}}
 persist();sfx('coin');barKey='';updateBar();toast(msg,1800);shopMenu();coinSpendFx(balBefore,it.cost)}

// coin subtraction animation: balance counts down, a red -N floats up off the
// balance pill and a few coins fly out of it (shop only, never over the board)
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
function openShop(from,tab){shopFrom=from||'hud';shopMenu(tab||shopTab)}
{const sb=$('shopBtn');if(sb)sb.onclick=()=>{ensureAudio();sfx('ui');if(state!=='play')return;state='paused';openShop('hud')}} // no coin chip in the gameplay HUD; shop opens from Menu/home

// ===== settings: sound, vibration, 3D, effects, your name, and links =====
let setFrom='hud';
// Sunny Cards settings: future toggles/links are one row here or in settingsMenu; pass a color and it styles itself.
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
  if(a==='gconfirm'){save.ch=save.ch&&typeof save.ch==='object'&&!Array.isArray(save.ch)?save.ch:{};for(const b of BOOST)save.ch[b.k]=(save.ch[b.k]||0)+GIFT_CH;save.coins=(+save.coins||0)+GIFT_COINS;save.redeemed=Object.assign({},save.redeemed&&typeof save.redeemed==='object'&&!Array.isArray(save.redeemed)?save.redeemed:{});save.redeemed[GIFT_CODE]=1;persist();try{sfx('coin')}catch(e){}toast('+10 each booster, +1,000 coins',2200)}
  settingsMenu()},'pmc')}
// a backup code holds the whole save, so progress can move between the browser, the app and another phone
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
// Dec 20: player code. Shows this copy's code and finds progress from another copy by its code (never by name).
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
// before level 1 on a fresh copy: the app first looks for this phone's progress, then everyone gets the code prompt once
function freshAsk(go){if(save.fsAsked||(save.max||1)>1||!boardOn()||!SB||(typeof navigator!=='undefined'&&navigator.webdriver))return false;
 $('title').hidden=true;let done=false;const ask=()=>{if(done)return;done=true;playerCodeMenu('fresh',go)};
 playerCloudByDevice().then(f=>{if(done)return;if(f&&f.max>1&&f.pid!==save.pid){done=true;foundMenu(f,'device',go)}else ask()}).catch(ask);setTimeout(ask,2500);return true}
function restoreMenu(){modal(`<div class="pmhead"><h2>Restore from a code</h2></div><div class="pmbody"><p class="ldme">Paste a backup code. Nothing you have now is lost: you keep the furthest level, the most coins and everything owned in either.</p><textarea id="resCode" class="code" rows="5" placeholder="P2-..."></textarea></div>${bbFoot('back','\u2039 Back','go','Restore')}`,a=>{
 if(a==='go'){const o=readCode($('resCode').value);if(!o){toast('Code not recognized');return}save=mergeSave(save,o);save.bakPrompt=1;persist();toast('Restored: up to level '+save.max,2200);setTimeout(()=>location.reload(),900);return}settingsMenu()},'pmc')}
let anaTaps=0,anaFilter='all';
function anaMenu(){const ex=anaExport(),all=Object.keys(ex.levels).map(n=>({n:+n,...ex.levels[n]}));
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
 const tab=(k,label)=>`<button data-a="af:${k}" class="${anaFilter===k?'on':''}">${label}</button>`;
 modal(`<div class="shead"><h2>Difficulty analytics</h2></div><div class="shop setl">
  <div class="anagrid">
   <div class="anasum"><span class="si" style="--sc:#bfe0ff">▶️</span><span><small>STARTS</small><b>${tot.starts}</b></span></div>
   <div class="anasum"><span class="si" style="--sc:#c9f2c9">🏆</span><span><small>WIN RATE</small><b>${wr}%</b></span></div>
   <div class="anasum"><span class="si" style="--sc:#ffd9c2">🪧</span><span><small>DEAD ENDS</small><b>${tot.dead}</b></span></div>
   <div class="anasum"><span class="si" style="--sc:#fff0b3">⚡</span><span><small>BOOSTER WINS</small><b>${tot.boostWins}</b></span></div>
  </div>
  <div class="sgrp"><div class="setr"><span class="si">➡️</span><span class="st"><b>One-more loop (this device)</b><small>Win→Next ${ex.loop?Math.round(ex.loop.winToNext*100):0}% · ${ex.loop?ex.loop.next:0}/${ex.loop?ex.loop.wins:0} wins continued · quit after win ${ex.loop?ex.loop.quitAfterWin:0} · route opens ${ex.loop.route.opens}, landmark wins ${ex.loop.route.landmarkWins} · momentum ${ex.loop.momentum.count}${ex.loop.momentum.paused?' paused':''}, pauses ${ex.loop.momentum.pauses}. Local only, not sent.</small></span></div></div>
  <div class="tabs anatabs">${tab('all','All')}${tab('hard','Hardest')}${tab('boost','⚡ Booster-heavy')}</div>
  <h3>${anaFilter==='hard'?'Hardest levels 🔥':anaFilter==='boost'?'Booster-heavy levels ⚡':'Levels'} <small>your device</small></h3>
  ${rows}
  <div class="sgrp"><div class="setr"><span class="si">🌍</span><span class="st"><b>All players (anonymous)</b><small id="anaAgg">Checking shared analytics… ${save.anaQ?save.anaQ.length:0} events queued on this device. No name or device id is sent.</small></span></div></div>
  <div class="sgrp"><div class="setr col"><span class="st"><b>Export</b><small>Copy the JSON to tune difficulty from data.</small></span><textarea id="anaCode" class="code" readonly rows="6"></textarea></div></div>
  <p class="fine">Hidden: tap the version line in Settings 7 times</p></div>${bbFoot('aback','\u2039 Back','acopy','Copy JSON')}`,a=>{
  if(a.startsWith('af:')){anaFilter=a.slice(3);anaMenu();return}
  if(a==='acopy'){const t=$('anaCode');try{navigator.clipboard.writeText(t.value).then(()=>toast('Analytics copied'),()=>{t.select();toast('Press and hold the text to copy it')})}catch(e){t.select();toast('Press and hold the text to copy it')}return}
  settingsMenu()},'shopc setc');
 const t=$('anaCode');if(t)t.value=JSON.stringify(ex,null,1);
 if(typeof anaAggregate==='function')anaAggregate().then(g=>{const el=$('anaAgg');if(!el)return;
  if(!g){el.textContent='Shared table not set up yet, so events stay queued on each device ('+(save.anaQ?save.anaQ.length:0)+' here). They send automatically once it exists. No name or device id.';return}
  const ns2=Object.keys(g.lv).sort((a,b)=>a-b);el.textContent=g.rows+' anonymous events · '+ns2.slice(0,12).map(n=>{const L=g.lv[n];return 'L'+n+' '+L.wins+'/'+L.starts+' wins, '+L.dead+' dead'}).join(' · ')})}
function setAct(a){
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
 if(a==='sver'){anaTaps=(anaTaps||0)+1;if(anaTaps>=7){anaTaps=0;anaMenu()}else if(anaTaps>=4)toast((7-anaTaps)+' more taps…');return}
 if(a==='slead'){leaderMenu('settings');return}if(a==='snews'){whatsNew('settings');return}
 if(a==='show'){howToMenu('settings');return}
 if(a==='shome'){goHome();return}
 if(a==='splay'){closeModal();if(setFrom==='title'){$('title').hidden=true;begin()}else state='play';return}
 closeModal();if(setFrom==='pause')pauseMenu();else if(setFrom==='title')$('title').hidden=false;else if(lv)state='play'}
