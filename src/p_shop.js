
// ===== coin shop: boosters, packs, a starter bundle, a daily deal, and looks you buy once and keep =====
// coins come only from playing. No real money, no coin packs, no passes, no ads.
const SHOP_BOOST={lift:{one:80,pack:200,d:'Moves any vehicle to the VIP spot, even a blocked one'},spot:{one:70,pack:175,d:'Opens an extra parking spot for one level'},
 sort:{one:40,pack:100,d:'Brings riders for your parked vehicles to the front'},mix:{one:30,pack:75,d:'Shuffles the colors of vehicles still in the lot'}};
const STARTER={price:120,worth:220};
const LOOKS={
 style:{title:'Vehicle styles',free:'classic',items:[{k:'classic',n:'Classic',p:0},{k:'stripes',n:'Racing stripes',p:150},{k:'dots',n:'Polka dots',p:200},{k:'checker',n:'Checkers',p:250},{k:'gold',n:'Gold trim',p:400}]},
 hat:{title:'Rider hats',free:'none',items:[{k:'none',n:'No hat',p:0},{k:'cap',n:'Ball cap',p:120},{k:'flower',n:'Flower',p:150},{k:'party',n:'Party hat',p:200},{k:'tophat',n:'Top hat',p:250},{k:'crown',n:'Crown',p:400}]},
 theme:{title:'Lawn themes',free:'meadow',items:[{k:'meadow',n:'Meadow',p:0},{k:'autumn',n:'Autumn',p:250},{k:'candy',n:'Candy',p:300},{k:'snow',n:'Snowfield',p:350}]}};
const THEMES={meadow:{base:'#98d474',speck:'#8cc96a',isl:'#b5e09c',tuft:'#79b85a',sh:['#4f9a55','#6fb36a','#7fc27a'],tr:['#3f8f47','#58a85a','#7cc477']},
 autumn:{base:'#e6b560',speck:'#d9a24c',isl:'#f2cd86',tuft:'#c4883a',sh:['#c8642a','#e08a3a','#f0b04a'],tr:['#b8452a','#d86a2e','#f0a040']},
 candy:{base:'#f5b9d3',speck:'#eda5c6',isl:'#ffd6ea',tuft:'#de8ab3',sh:['#c76aa8','#e38ac4','#f4b0da'],tr:['#9b5fd0','#b985e8','#d7b2f7']},
 snow:{base:'#e9f0f8',speck:'#dbe5f1',isl:'#ffffff',tuft:'#c3d2e4',sh:['#4f8a7a','#6aa596','#dfeef0'],tr:['#2f6f5e','#4a8a76','#f4fbff']}};
const CONFIRM_AT=150,DEAL_OFF=.4;
const theme=()=>THEMES[save.eq.theme]||THEMES.meadow;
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
 drawVehicleOn(g,{color:1,len:6,cap:16,load:0,st:'park'},48,20,0,74,26,{style:k,h:6});return c.toDataURL()}
function previewRiders(k){const R=6,c=document.createElement('canvas'),S=2;c.width=96*S;c.height=48*S;const g=c.getContext('2d');g.scale(S,S);
 [[26,0],[48,3],[70,6]].forEach(([x,ci])=>{const kc=COL[ci];g.save();g.translate(x,36);
  g.fillStyle=kc.d;g.beginPath();g.roundRect(-R*.98,-R*1.25,R*1.96,R*2.2,R*.85);g.fill();g.fillStyle=kc.c;g.beginPath();g.roundRect(-R*.9,-R*1.35,R*1.8,R*1.95,R*.8);g.fill();
  g.fillStyle=kc.d;g.beginPath();g.arc(0,-R*1.55,R*.78,0,7);g.fill();g.fillStyle=kc.c;g.beginPath();g.arc(0,-R*1.66,R*.74,0,7);g.fill();drawHat(g,R,k);g.restore()});return c.toDataURL()}
function themeSwatch(k){const t=THEMES[k];return `<span class="tsw" style="background:${t.base}"><i style="background:${t.isl}"></i><b style="background:${t.tr[1]}"></b><b style="background:${t.sh[0]}"></b></span>`}
const prevCache={};function prevImg(cat,k){if(cat==='theme')return themeSwatch(k);const key=cat+k;if(!prevCache[key])try{prevCache[key]=cat==='style'?previewVehicle(k):previewRiders(k)}catch(e){prevCache[key]=''}
 return prevCache[key]?`<img class="pv" src="${prevCache[key]}" alt="">`:''}
// today's deal: one item at 40% off, picked by the date, bought once
function dealToday(){const day=dayKey();if(!save.deal||save.deal.day!==day){
  const pool=[];for(const b of BOOST)if(save.max>=b.lv)pool.push({t:'pack',k:b.k});for(const cat in LOOKS)for(const it of LOOKS[cat].items)if(it.p&&!owns(cat,it.k))pool.push({t:'look',cat,k:it.k});
  if(!pool.length)pool.push({t:'pack',k:'mix'});let h=0;for(const ch of day)h=(h*31+ch.charCodeAt(0))>>>0;save.deal={day,...pool[h%pool.length],sold:0};persist()}
 return save.deal}
function dealInfo(d){if(d.t==='pack'){const full=SHOP_BOOST[d.k].one*3;return{name:`3 ${boostName(d.k)} boosters`,full,price:Math.round(full*(1-DEAL_OFF)/5)*5,icon:`<span class="bi">${ICON[d.k]}</span>`}}
 const it=lookOf(d.cat,d.k);return{name:it.n+' ('+LOOKS[d.cat].title.toLowerCase().replace(/s$/,'')+')',full:it.p,price:Math.round(it.p*(1-DEAL_OFF)/5)*5,icon:prevImg(d.cat,d.k)}}
const msToMidnight=()=>{const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);return m-n};
function priceBtn(a,cost,label){const short=cost-save.coins;return short>0?`<button data-a="${a}" disabled class="need">Need ${short} more</button>`:`<button data-a="${a}"><span class="coin"></span>${cost}${label?' '+label:''}</button>`}
let shopTab='boost',shopFrom='hud';
function shopMenu(tab){if(tab)shopTab=tab;const list=$('mcard').querySelector('.shop'),keep=list&&/shopc/.test($('mcard').className)?list.scrollTop:0;let body='';
 if(shopTab==='boost'){const d=dealToday(),di=dealInfo(d);
  body+=`<div class="srow deal"><span class="badge">${Math.round(DEAL_OFF*100)}% off</span>${di.icon}<span class="tx"><b>Today's deal</b><small>${di.name}</small><small class="was"><s>${di.full}</s> ${d.sold?'Sold out. ':''}New deal in ${fmtLeft(msToMidnight())}</small></span>${d.sold?'<button disabled>Bought</button>':(d.t==='look'&&owns(d.cat,d.k))?'<button disabled>Owned</button>':priceBtn('deal',di.price)}</div>`;
  if(!save.starter&&save.max>=BOOST[0].lv)body+=`<div class="srow star"><span class="badge">Save ${Math.round((1-STARTER.price/STARTER.worth)*100)}%</span><span class="bi multi">${['lift','spot','sort','mix'].map(k=>ICON[k]).join('')}</span><span class="tx"><b>Starter bundle</b><small>1 Lift, 1 Spot, 1 Sort and 1 Mix. One time only.</small><small class="was"><s>${STARTER.worth}</s></small></span>${priceBtn('starter',STARTER.price)}</div>`;
  for(const b of BOOST){const sb=SHOP_BOOST[b.k],have=save.ch[b.k]||0,open=save.max>=b.lv;
   body+=`<div class="srow${open?'':' off'}"><span class="bi">${open?ICON[b.k]:ICON.lock}</span><span class="tx"><b>${b.name}</b><small>${open?sb.d:'Unlocks at level '+b.lv}</small>${open?`<small class="have">You have ${have}</small>`:''}</span>${open?`<span class="two">${priceBtn('one:'+b.k,sb.one)}<span class="pk"><span class="save">Save ${Math.round((1-sb.pack/(sb.one*3))*100)}%</span>${priceBtn('pack:'+b.k,sb.pack,'for 3')}</span></span>`:''}</div>`}}
 else if(shopTab==='looks'){for(const cat in LOOKS){body+=`<h3>${LOOKS[cat].title}</h3><div class="lgrid">`;
   for(const it of LOOKS[cat].items){const o=owns(cat,it.k),on=save.eq[cat]===it.k;
    body+=`<div class="lcard${on?' on':''}">${prevImg(cat,it.k)}<b>${it.n}</b>${on?'<button disabled class="eqd">Using</button>':o?`<button data-a="eq:${cat}:${it.k}" class="eq">Use</button>`:priceBtn(`look:${cat}:${it.k}`,it.p)}</div>`}
   body+='</div>'}}
 else{body+=`<h3>Boosters you have</h3><div class="have4">${BOOST.map(b=>`<span><span class="bi">${ICON[b.k]}</span><b>${save.ch[b.k]||0}</b><small>${b.name}</small></span>`).join('')}</div>`;
  for(const cat in LOOKS){const mine=LOOKS[cat].items.filter(it=>owns(cat,it.k));body+=`<h3>${LOOKS[cat].title} <small>${mine.length} of ${LOOKS[cat].items.length}</small></h3><div class="lgrid">`;
   for(const it of mine){const on=save.eq[cat]===it.k;body+=`<div class="lcard${on?' on':''}">${prevImg(cat,it.k)}<b>${it.n}</b>${on?'<button disabled class="eqd">Using</button>':`<button data-a="eq:${cat}:${it.k}" class="eq">Use</button>`}</div>`}
   body+='</div>'}}
 const tabs=[['boost','Boosters'],['looks','Looks'],['mine','My stuff']].map(([k,n])=>`<button data-a="tab:${k}" class="${shopTab===k?'on':''}" aria-pressed="${shopTab===k}">${n}</button>`).join('');
 modal(`<h2>Shop</h2><div class="tabs">${tabs}</div><div class="shop">${body}</div><p class="fine">Coins come only from playing: wins, Road Trip stops, free supplies and the daily spin.</p><div class="btns"><button class="big plain" data-a="close">Close</button></div>`,shopAct,'shopc');
 const nl=$('mcard').querySelector('.shop');if(nl&&keep)nl.scrollTop=keep}
function shopAct(a){if(a==='close'){closeModal();if(shopFrom==='pause')pauseMenu();else state=lv?'play':state;return}
 if(a.startsWith('tab:')){shopMenu(a.slice(4));return}
 if(a.startsWith('eq:')){const[,cat,k]=a.split(':');equip(cat,k);toast(lookOf(cat,k).n+' is on',1400);shopMenu();return}
 const it=buyItem(a);if(!it)return;
 if(it.cost>=CONFIRM_AT){confirmBuy(it);return}doBuy(it)}
function buyItem(a){if(a==='deal'){const d=dealToday();if(d.sold)return null;const di=dealInfo(d);return{a,name:di.name,cost:di.price}}
 if(a==='starter')return save.starter?null:{a,name:'the starter bundle',cost:STARTER.price};
 const[t,x,y]=a.split(':');if(t==='one')return{a,name:'1 '+boostName(x)+' booster',cost:SHOP_BOOST[x].one};if(t==='pack')return{a,name:'3 '+boostName(x)+' boosters',cost:SHOP_BOOST[x].pack};
 if(t==='look'){if(owns(x,y))return null;const it=lookOf(x,y);return{a,name:it.n,cost:it.p}}return null}
function confirmBuy(it){modal(`<h2>Buy ${it.name}?</h2><p>It costs <b>${it.cost} coins</b>. You'll have ${save.coins-it.cost} left.</p><div class="btns"><button class="big gold" data-a="yes"><span class="coin"></span>Buy for ${it.cost}</button><button class="big plain" data-a="no">Back</button></div>`,
 a=>{if(a==='yes')doBuy(it);else shopMenu()},'shopc')}
function doBuy(it){if(save.coins<it.cost){toast(`You need ${it.cost-save.coins} more coins`,1600);shopMenu();return}
 const a=it.a;let msg='';save.coins-=it.cost;
 if(a==='deal'){const d=save.deal;d.sold=1;if(d.t==='pack')save.ch[d.k]=(save.ch[d.k]||0)+3;else{save.own[d.cat].push(d.k);equip(d.cat,d.k,1)}msg='Deal bought: '+it.name}
 else if(a==='starter'){save.starter=1;for(const k of['lift','spot','sort','mix'])save.ch[k]=(save.ch[k]||0)+1;msg='Starter bundle added to your boosters'}
 else{const[t,x,y]=a.split(':');if(t==='one'||t==='pack'){save.ch[x]=(save.ch[x]||0)+(t==='one'?1:3);msg=`+${t==='one'?1:3} ${boostName(x)}`}
  else{save.own[x].push(y);equip(x,y,1);msg=lookOf(x,y).n+' is yours, and it is on'}}
 persist();sfx('coin');barKey='';updateBar();toast(msg,1800);shopMenu()}
function equip(cat,k,quiet){if(!owns(cat,k))return;save.eq[cat]=k;persist();if(cat==='hat')buildSprites();if(cat==='theme')bg=null}
function openShop(from,tab){shopFrom=from||'hud';shopMenu(tab||shopTab)}
$('shopBtn').onclick=()=>{ensureAudio();sfx('ui');if(state!=='play')return;state='paused';openShop('hud')};
