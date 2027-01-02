
const SHOP_BOOST={lift:{one:25,pack:60,d:'Any vehicle to the VIP spot'},spot:{one:20,pack:50,d:'An extra spot for this level'},
 pull:{one:15,pack:35,d:'Matching riders to a bay car'},mix:{one:10,pack:25,d:'Shuffle colors in the lot'}};
const STARTER={price:50,worth:70};
const LOOKS={
 style:{title:'Vehicle styles',short:'Styles',free:'classic',items:[{k:'classic',n:'Classic',p:0,group:'pattern'},{k:'stripes',n:'Rally stripes',p:60,group:'pattern'},{k:'dots',n:'Polka dots',p:75,group:'pattern'},{k:'checker',n:'Checkers',p:90,group:'pattern'},{k:'gold',n:'Gold trim',p:150,group:'trim'},{k:'honeycomb',n:'Micro honeycomb',p:100,group:'pattern'},{k:'diagonal',n:'Diagonal weave',p:105,group:'pattern'},{k:'chrome',n:'Chrome trim',p:135,group:'trim'},{k:'copper',n:'Copper trim',p:130,group:'trim'},{k:'pearl',n:'Pearl finish',p:160,group:'trim'},{k:'pinstripe',n:'Twin pinstripe',p:80,group:'tour'},{k:'retro',n:'Retro band',p:90,group:'tour'},{k:'wave',n:'Wave trim',p:100,group:'tour'},{k:'stitch',n:'Stitched edge',p:115,group:'tour'},{k:'scallop',n:'Scallop trim',p:115,group:'tour'}]},
 hat:{title:'Rider attire',short:'Attire',free:'none',items:[{k:'none',n:'Classic',p:0},{k:'cap',n:'City cap',p:40},{k:'flower',n:'Daisy clip',p:50},{k:'party',n:'Party cone',p:65},{k:'tophat',n:'Velvet top hat',p:85},{k:'crown',n:'Royal crown',p:150},{k:'bucket',n:'Bucket hat',p:75},{k:'beanie',n:'Knit beanie',p:85},{k:'beret',n:'Artist beret',p:95},{k:'fedora',n:'Daytrip fedora',p:110},{k:'bow',n:'Bow tie',p:60},{k:'scarf',n:'Neckerchief',p:70},{k:'satchel',n:'Mini satchel',p:95},{k:'backpack',n:'Daypack',p:110},{k:'vest',n:'Open vest',p:120},{k:'headphones',n:'Ear warmers',p:100},{k:'cuffs',n:'Sleeve cuffs',p:65}]},
 exhaust:{title:'Exhausts',short:'Exhausts',free:'auto',items:[
 {k:'auto',n:'Original mix',p:0,group:'smoke',d:'Original randomized drive trails'},
 {k:'steam',n:'White smoke',p:55,group:'smoke',d:'Soft, clean white vapor'},
 {k:'thick',n:'Thick smoke',p:70,group:'smoke',d:'Dense charcoal puffs'},
 {k:'dust',n:'Road dust',p:65,group:'smoke',d:'Warm, dusty wisps'},
 {k:'mist',n:'Cool mist',p:65,group:'smoke',d:'Light blue-gray haze'},
 {k:'turbo',n:'Turbo vapor',p:90,group:'smoke',d:'Slim white speed streaks'},
 {k:'bubbles',n:'Bubble trail',p:100,group:'element',d:'Clear iridescent bubbles'},
 {k:'water',n:'Aqua spray',p:110,group:'element',d:'Crisp water droplets'},
 {k:'lightning',n:'Lightning',p:140,group:'element',d:'Tiny blue electric arcs, no flashing'},
 {k:'frost',n:'Frost crystals',p:115,group:'element',d:'Delicate icy crystals'},
 {k:'embers',n:'Ember sparks',p:120,group:'element',d:'Warm, fading ember flecks'},
 {k:'petals',n:'Petal drift',p:105,group:'special',d:'Soft pink drifting petals'},
 {k:'stardust',n:'Stardust',p:130,group:'special',d:'Small silver-violet stars'},
 {k:'neon',n:'Neon rings',p:150,group:'special',d:'Teal and violet light rings'},
 {k:'gold',n:'Gold glow',p:160,group:'special',d:'Gold vapor with glimmers'}]}};
const THEMES={meadow:{base:'#98d474',speck:'#8cc96a',isl:'#b5e09c',tuft:'#79b85a',sh:['#4f9a55','#6fb36a','#7fc27a'],tr:['#3f8f47','#58a85a','#7cc477']},
 autumn:{base:'#e6b560',speck:'#d9a24c',isl:'#f2cd86',tuft:'#c4883a',sh:['#c8642a','#e08a3a','#f0b04a'],tr:['#b8452a','#d86a2e','#f0a040']},
 candy:{base:'#f5b9d3',speck:'#eda5c6',isl:'#ffd6ea',tuft:'#de8ab3',sh:['#c76aa8','#e38ac4','#f4b0da'],tr:['#9b5fd0','#b985e8','#d7b2f7']},
 snow:{base:'#e9f0f8',speck:'#dbe5f1',isl:'#ffffff',tuft:'#c3d2e4',sh:['#4f8a7a','#6aa596','#dfeef0'],tr:['#2f6f5e','#4a8a76','#f4fbff']}};
const DEAL_OFF=.25;

const SCENES=[{l:'meadow',w:'sun'},{l:'meadow',w:'rain'},{l:'meadow',w:'petals'},{l:'autumn',w:'leaves'},{l:'autumn',w:'rain'},{l:'snow',w:'snow'},{l:'candy',w:'petals'},{l:'candy',w:'sun'}];
let scene={l:'meadow',w:'none'},nextScene=null;
function rollScene(prev){if(save.wx!==true)return{l:'meadow',w:'none'}
 const pool=SCENES.filter(c=>!prev||c.l!==prev.l||c.w!==prev.w);return pool[Math.floor(Math.random()*pool.length)]}
function pickScene(){scene=nextScene&&save.wx===true?nextScene:rollScene(scene);nextScene=rollScene(scene);nextBg=null}
const theme=()=>THEMES[scene.l]||THEMES.meadow;
const owns=(cat,k)=>Array.isArray(save.own?.[cat])&&save.own[cat].includes(k);
const lookOf=(cat,k)=>LOOKS[cat]?.items.find(i=>i.k===k);
const ATTIRE_HATS=new Set(LOOKS.hat.items.slice(0,10).map(i=>i.k));
const LEGACY_HATS=new Set(LOOKS.hat.items.slice(0,6).map(i=>i.k));
const LEGACY_STYLES=new Set(LOOKS.style.items.slice(0,5).map(i=>i.k));
// Normalized rider coordinates (R=1); exact approved preview silhouettes. Keep the body and head color untouched.
function drawHat(g,R,k){if(!k||k==='none')return;g.save();g.scale(R,R);
function rr(x,y,w,h,r,fill){g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
function ell(x,y,a,b,f){g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()}
function poly(points,f){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=f;g.fill()}
function grad(a,b,light,mid,deep){let v=g.createLinearGradient(-a,-b,a,b);if(!v||!v.addColorStop)return mid;v.addColorStop(0,light);v.addColorStop(.45,mid);v.addColorStop(1,deep);return v}
function stroke(points,color,w){g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
const ink='#354456',iv='#f3e9d2',sand='#c7af89',gold='#e9b64a',brown='#876544';
switch(k){
case 'cap':ell(.27,-2.05,.80,.23,'#273347');ell(.28,-2.09,.74,.17,'#657287');g.beginPath();g.arc(0,-2.02,.75,Math.PI,0);g.closePath();g.fillStyle=grad(.7,2.4,'#677b94','#344963','#26354d');g.fill();stroke([[-.23,-2.61],[-.42,-2.28]],'#8999a8',.06);ell(0,-2.74,.09,.075,iv);rr(-.2,-2.26,.4,.12,.04,iv);break;
case 'flower':for(let i=0;i<5;i++){let a=i*2*Math.PI/5;ell(.4+.26*Math.cos(a),-2.18+.26*Math.sin(a),.22,.22,iv)}ell(.4,-2.18,.16,.16,'#d89d37');ell(.36,-2.22,.07,.07,'#ffe5a1');break;
case 'party':poly([[-.56,-2.08],[.56,-2.08],[0,-2.91]],grad(.6,2.4,'#f8e5ac','#e1ba70','#a4783d'));g.save();g.beginPath();g.moveTo(-.56,-2.08);g.lineTo(.56,-2.08);g.lineTo(0,-2.91);g.closePath();g.clip();stroke([[-.5,-2.34],[.51,-2.50]],iv,.11);stroke([[-.5,-2.54],[.51,-2.70]],iv,.09);g.restore();ell(0,-2.91,.12,.12,iv);ell(0,-2.07,.58,.11,'#ad8c57');break;
case 'tophat':ell(0,-2.20,.81,.17,'#252938');rr(-.49,-2.95,.98,.77,.13,grad(.5,2,'#6c6e7b','#333845','#21242f'));ell(0,-2.94,.49,.13,'#4e5666');rr(-.49,-2.43,.98,.16,.04,'#b6aa92');ell(0,-2.18,.79,.12,'#282d3a');break;
case 'crown':poly([[-.68,-2.15],[-.7,-2.68],[-.39,-2.5],[-.14,-2.85],[.08,-2.53],[.39,-2.82],[.66,-2.52],[.65,-2.15]],grad(.65,2.6,'#ffeca8','#e4ae41','#ac7626'));stroke([[-.62,-2.19],[.60,-2.19]],'#a77228',.12);for(const X of [-.4,0,.4])ell(X,-2.34,.065,.06,'#fff0bd');ell(-.14,-2.85,.1,.1,'#ffdd7c');break;
case 'bucket':ell(0,-2.08,.85,.20,'#6c7564');rr(-.60,-2.69,1.20,.54,.23,grad(.6,2,'#cdd6b8','#a0ae90','#77866e'));poly([[-.60,-2.35],[-.87,-2.05],[-.58,-1.96],[.58,-1.96],[.87,-2.05],[.60,-2.35]],grad(.8,2,'#c2cfaf','#9bad8b','#758770'));stroke([[-.54,-2.37],[.54,-2.37]],'#74836e',.07);break;
case 'beanie':g.beginPath();g.arc(0,-2.13,.68,Math.PI,0);g.closePath();g.fillStyle=grad(.7,2,'#c3c8c5','#939e9b','#6a7775');g.fill();rr(-.71,-2.26,1.42,.26,.1,'#85928f');for(let i=0;i<9;i++)stroke([[-.6+i*.15,-2.23],[-.6+i*.15,-2.05]],'#bac5bd',.035);ell(0,-2.82,.16,.15,'#d9d6c5');break;
case 'beret':g.save();g.rotate(-.13);ell(-.18,-2.37,.84,.37,grad(.8,2.3,'#726e79','#4a4753','#39363f'));rr(-.60,-2.21,1.12,.15,.07,'#3d3941');ell(-.2,-2.73,.10,.13,'#3b3944');g.restore();break;
case 'fedora':ell(0,-2.12,.88,.18,'#ae9474');poly([[-.59,-2.25],[-.48,-2.72],[-.23,-2.86],[0,-2.75],[.28,-2.85],[.47,-2.69],[.59,-2.25]],grad(.6,2,'#eddbba','#c8b08e','#ae9470'));stroke([[-.2,-2.78],[0,-2.69],[.23,-2.78]],'#9c815c',.09);rr(-.57,-2.32,1.14,.15,.05,'#665b4e');ell(0,-2.10,.88,.10,'#c0a989');break;
case 'bow':poly([[-.08,-1.0],[-.5,-1.28],[-.52,-.85],[-.10,-.95]],ink);poly([[.08,-1.0],[.5,-1.28],[.52,-.85],[.1,-.95]],ink);ell(0,-1.03,.14,.16,iv);break;
case 'scarf':rr(-.62,-1.23,1.24,.24,.11,'#e6d4ae');rr(.18,-1.08,.34,.48,.09,'#d7be98');stroke([[.25,-1],[.25,-.69]],'#f6e5c8',.05);break;
case 'satchel':stroke([[-.65,-1.1],[.58,.12]],iv,.11);rr(.48,-.18,.54,.65,.14,'#a87b54');rr(.48,-.18,.54,.24,.11,'#d8bb8d');ell(.76,.04,.07,.06,gold);break;
case 'backpack':rr(-.89,-1.10,.28,1.38,.13,'#a59580');stroke([[-.61,-1.16],[-.64,-.75],[-.59,-.12]],'#d5c4a4',.13);stroke([[.61,-1.16],[.64,-.75],[.59,-.12]],'#d5c4a4',.13);break;
case 'vest':poly([[-.65,-1.00],[-.87,-.8],[-.87,.23],[-.50,.4],[-.42,-.63]],'#c4ac86');poly([[.65,-1.00],[.87,-.8],[.87,.23],[.50,.4],[.42,-.63]],'#c4ac86');stroke([[-.52,-.72],[-.50,.3]],iv,.05);stroke([[.52,-.72],[.50,.3]],iv,.05);break;
case 'headphones':g.strokeStyle=ink;g.lineWidth=.13;g.beginPath();g.arc(0,-1.69,.80,Math.PI,0);g.stroke();rr(-.86,-1.91,.27,.59,.13,ink);rr(.59,-1.91,.27,.59,.13,ink);rr(-.89,-1.80,.13,.37,.05,iv);rr(.76,-1.80,.13,.37,.05,iv);break;
case 'cuffs':rr(-.86,-.02,.28,.24,.08,iv);rr(.58,-.02,.28,.24,.08,iv);ell(-.72,.1,.05,.05,gold);ell(.72,.1,.05,.05,gold);break;
}
 g.restore()}
// Low-profile edge decals only. Central paint/glass remains untouched; arrows,
// split seam, symbols, lamps and seat indicators paint above this layer.
function drawStyle(g,k,L2,W2,len,wid,r,d){if(!k||k==='classic')return;g.save();g.beginPath();g.roundRect(-L2,-W2,len,wid,r);g.clip();const L=L2-4,edge=Math.max(2.7,W2*.83),run=L*2;
 const cream='rgba(255,250,220,.78)',shade='rgba(25,38,55,.22)';
 function begin(col,w){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath()}
 function rim(col,width,offset){g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.roundRect(-L2+offset,-W2+offset,len-2*offset,wid-2*offset,Math.max(0,r-offset));g.stroke()}
 function band(s,col,y,w){g.fillStyle=col;g.fillRect(-L,s*y-w/2,run,w)}
 function pair(fn){fn(-1);fn(1)}
 function line(x1,y1,x2,y2){g.moveTo(x1,y1);g.lineTo(x2,y2)}
 switch(k){
 case 'stripes':pair(s=>{band(s,'rgba(255,255,255,.76)',edge-.6,2.2);band(s,d,edge-3.2,.9)});break;
 case 'dots':g.fillStyle=cream;g.beginPath();pair(s=>{for(let x=-L+2;x<L;x+=6){const y=s*(edge-.5);g.moveTo(x+1.25,y);g.arc(x,y,1.25,0,Math.PI*2)}});g.fill();break;
 case 'checker':for(let parity=0;parity<2;parity++){g.fillStyle=parity?shade:cream;g.beginPath();pair(s=>{for(let x=-L+3*parity;x+3<L;x+=6)g.rect(x,s*edge-1.65,3,3.3)});g.fill()}break;
 case 'honeycomb':begin(cream,.75);pair(s=>{for(let x=-L+2;x<L;x+=5){for(let i=0;i<6;i++){const a=i*Math.PI/3,px=x+2*Math.cos(a),py=s*(edge-.5)+1.7*Math.sin(a);i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath()}});g.stroke();break;
 case 'diagonal':begin(cream,1.1);pair(s=>{for(let x=-L;x<L-2;x+=4)line(x,s*(edge+1),x+2.5,s*(edge-2))});g.stroke();break;
 case 'gold':rim('#b57a21',2.4,1.5);rim('#f5d275',1.35,1.55);break;
 case 'chrome':rim('#677f91',2.6,1.5);rim('#eaf6ff',1.45,1.5);break;
 case 'copper':rim('#955d43',2.5,1.5);rim('#e7b38a',1.45,1.5);break;
 case 'pearl':rim('rgba(255,255,255,.80)',2.15,2);rim('rgba(200,222,229,.6)',.6,4);break;
 case 'pinstripe':pair(s=>{band(s,cream,edge,.9);band(s,cream,edge-2.2,.9)});break;
 case 'retro':pair(s=>{band(s,'rgba(255,235,180,.7)',edge-.6,2.65);band(s,d,edge-1.9,.6)});break;
 case 'wave':begin(cream,1.4);pair(s=>{for(let x=-L;x<=L;x+=1){const y=s*(edge-1+.9*Math.sin(x/4));x===-L?g.moveTo(x,y):g.lineTo(x,y)}});g.stroke();break;
 case 'stitch':begin(cream,1.15);pair(s=>{for(let x=-L;x<L-2;x+=5)line(x,s*edge,x+2.2,s*edge)});g.stroke();begin(shade,.65);pair(s=>line(-L,s*(edge-2.3),L,s*(edge-2.3)));g.stroke();break;
 case 'scallop':begin(cream,1.25);pair(s=>{for(let x=-L+1;x<L-3;x+=6){g.moveTo(x,s*(edge-.4));g.quadraticCurveTo(x+2.8,s*(edge-3.1),x+5.6,s*(edge-.4))}});g.stroke();break;
 }
 g.restore()
}
function previewVehicle(k,crowd=false){const c=document.createElement('canvas'),S=2,w=crowd?336:213,h=crowd?78:92;c.width=w*S;c.height=h*S;const g=c.getContext('2d');g.scale(S,S);
 const one=(x,y,c1,c2,cap,len,wid,a=0)=>drawVehicleOn(g,{color:c1,...(c2!=null?{sc:c2}:{}),cap,len:5,load:0,load2:0,st:'lot'},x,y,a,len,wid,{style:k,h:5,arrow:true,seats:crowd&&cap>=24});
 if(crowd){g.fillStyle='#d5cfb6';g.fillRect(0,0,w,h);g.strokeStyle='#f3f2e3';g.lineWidth=1.5;for(let x=11;x<w;x+=54){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}g.save();g.scale(.6,.6);
  for(const a of [[44,56,0,null,8,65,30,-.6],[132,52,1,6,16,78,32,-.18],[228,54,3,null,24,89,33,.15],[332,58,4,null,40,94,37,-.28],[440,50,2,null,8,67,29,.5],[520,64,7,null,16,70,30,-.5]])one(...a);g.restore()}
 else{one(63,24,0,null,8,72,31);one(156,26,1,null,16,84,32);one(105,68,3,null,24,118,33)}return c.toDataURL()}
function previewRiders(k,crowd=false){const R=crowd?4.3:7,c=document.createElement('canvas'),S=3,w=crowd?316:96,h=crowd?55:48;c.width=w*S;c.height=h*S;const g=c.getContext('2d');g.scale(S,S);
 const one=(x,y,ci)=>{const kc=COL[ci];g.save();g.translate(x,y);
  g.fillStyle='rgba(20,24,40,.17)';g.beginPath();g.ellipse(.5,R*.95,R,R*.37,0,0,7);g.fill();
  g.fillStyle=kc.d;g.beginPath();g.roundRect(-R*.98,-R*1.25,R*1.96,R*2.2,R*.85);g.fill();g.fillStyle=kc.c;g.beginPath();g.roundRect(-R*.9,-R*1.35,R*1.8,R*1.95,R*.8);g.fill();
  g.fillStyle=kc.d;g.beginPath();g.arc(0,-R*1.55,R*.78,0,7);g.fill();g.fillStyle=kc.c;g.beginPath();g.arc(0,-R*1.66,R*.74,0,7);g.fill();
  g.fillStyle=mix(kc.c,'#ffffff',.28);g.beginPath();g.arc(-R*.18,-R*1.84,R*.42,0,7);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(-R*.3,-R*1.98,R*.16,0,7);g.fill();
  drawHat(g,R,k);if(symOn()){g.fillStyle='#fff';g.beginPath();g.arc(0,-R*.42,R*.58,0,7);g.fill();drawSym(g,ci,0,-R*.42,R*.38)}g.restore()};
 if(crowd){for(let j=0;j<3;j++)for(let i=0;i<23;i++)one(8+i*13.6,15+j*17.6,(Math.floor(i/4)+j*2)%(COL.length-1))}
 else [[19,0],[48,1],[77,3]].forEach(([x,ci])=>one(x,36,ci));return c.toDataURL()}
// The catalog and animated hero share the gameplay puff painter, without
// mutating game particles or consuming the gameplay RNG.
function paintExhaustPreview(g,w,h,k,phase,autoIndex=0){
 const sty=k==='auto'?autoIndex%4:(exhaustKey(k)?EXHAUST_STYLES[k]:0),carX=w*.69,carY=h*.52,len=Math.min(w*.33,h*.91),wid=len*.48;
 g.clearRect(0,0,w,h);g.fillStyle='#414e60';g.fillRect(0,0,w,h);
 g.strokeStyle='#718094';g.lineWidth=1;g.beginPath();g.moveTo(0,h*.79);g.lineTo(w,h*.79);g.stroke();
 g.save();g.translate(carX-len*.55,carY+2);const scale=Math.max(1,h/72);g.scale(scale,scale);
 const life=SMOKE_LIFE[sty][1];
 for(let j=9;j>=0;j--){const t=((j/10+phase)%1),seed=j*2.399;
  const x=-t*Math.min(72,w*.34/scale)-2,y=Math.sin(seed+t*2)*3-t*6;
  drawExhaustPuff(g,{sty,x,y,ang:0,t:t*life,life,r:3.1,seed});
  if(sty===4&&j%2===0)drawGoldExhaustSpark(g,{x,y:y-5,t:t*.5,life:.5,c:'#ffdc7b',r:1.6});
 }
 if(sty===2||sty===4){g.strokeStyle=sty===4?'rgba(255,196,48,.45)':'rgba(255,255,255,.48)';g.lineWidth=1.1;g.beginPath();g.moveTo(-2,-5);g.lineTo(-18,-5);g.moveTo(-2,5);g.lineTo(-14,5);g.stroke()}
 g.restore();
 drawVehicleOn(g,{color:1,cap:16,len:5,load:0,st:'drive'},carX,carY,0,len,wid,{style:'classic',h:Math.max(3,h*.055),arrow:true});
}
function previewExhaust(k){const c=document.createElement('canvas');c.width=300;c.height=150;const g=c.getContext('2d');g.scale(2,2);paintExhaustPreview(g,150,75,k,.11,2);return c.toDataURL()}
let exhaustDemoAt=-Infinity;
function drawExhaustDemo(force=false,now=performance.now()){
 // One throttled paint on the existing frame loop; nothing scheduled when closed.
 if(shopTab!=='looks'||lookCat!=='exhaust'||$('modal').hidden||document.hidden)return;
 if(!force&&(motionStill()||now-exhaustDemoAt<33))return;
 const c=document.getElementById('exhaustDemo');if(!c||!c.getContext)return;
 const g=c.getContext('2d');if(!g)return;const phase=motionStill()?.11:(now/950)%1;
 g.setTransform(2,0,0,2,0,0);paintExhaustPreview(g,336,88,exhaustPreview||'auto',phase,motionStill()?2:Math.floor(now/2200)%4);exhaustDemoAt=now;
}
const prevCache={};function prevImg(cat,k){const key=cat+k+((cat==='hat'||cat==='style')&&symOn()?':sym':'');if(!prevCache[key])try{prevCache[key]=cat==='style'?previewVehicle(k):cat==='exhaust'?previewExhaust(k):previewRiders(k)}catch(e){prevCache[key]=''}
 return prevCache[key]?`<img class="pv" src="${prevCache[key]}" alt="">`:''}









const BADGES=[{k:'bus',n:'Bus Buddy',p:400},{k:'wheel',n:'Wheel Pro',p:400},{k:'flag',n:'Finish Flag',p:500},{k:'light',n:'Go Light',p:400},{k:'sign',n:'Route Sign',p:400},{k:'key',n:'Golden Key',p:500},{k:'pin',n:'Map Pin',p:400},{k:'crown',n:'Crown',p:600},{k:'gem',n:'Prism Gem',p:600},{k:'cup',n:'Champion Cup',p:600},{k:'star',n:'Lucky Star',p:400},{k:'flame',n:'Hot Flame',p:400},{k:'comet',n:'Comet',p:500},{k:'shield',n:'Shield',p:400},{k:'wing',n:'Swift Wing',p:500},{k:'medal',n:'Medal',p:500},{k:'bolt',n:'Bolt',p:400},{k:'heart',n:'Heart',p:400},{k:'clover',n:'Clover',p:400},{k:'paw',n:'Paw Pal',p:400}];
const BADGE_KEYS=BADGES.map(b=>b.k);
const BADGE_SVG={bus:'<svg viewBox="0 0 48 48"><rect x="19" y="5.5" width="10" height="5" rx="2.4" fill="#ffd94d" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><rect x="8.5" y="10" width="31" height="27" rx="6.5" fill="#ff6b4a" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><rect x="13" y="14.5" width="22" height="9.5" rx="3" fill="#bfeaff" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="15.5" cy="29.5" r="2.7" fill="#ffd94d" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="32.5" cy="29.5" r="2.7" fill="#ffd94d" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><rect x="20" y="27.5" width="8" height="4.6" rx="2.3" fill="#fff" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><rect x="12" y="37" width="6.5" height="4" rx="2" fill="#22304f"/><rect x="29.5" y="37" width="6.5" height="4" rx="2" fill="#22304f"/></svg>',
wheel:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="15.5" fill="#54a8ff" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24" cy="24" r="9.8" fill="#eaf6ff" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M14.2 24 H19.8 M28.2 24 H33.8 M24 28.2 V33.8" stroke="#22304f" stroke-width="3.6" stroke-linecap="round" fill="none"/><circle cx="24" cy="24" r="4.4" fill="#ffd94d" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>',
flag:'<svg viewBox="0 0 48 48"><path d="M13 8 V42" stroke="#8a5a2b" stroke-width="3.4" stroke-linecap="round"/><circle cx="13" cy="6.8" r="2.6" fill="#ffd94d" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><defs><clipPath id="clipFlag"><path d="M14.5 9.5 C21 7,28 11.5,38 9 L38 21.5 C28 24,21 19.5,14.5 22 Z"/></clipPath></defs><path d="M14.5 9.5 C21 7,28 11.5,38 9 L38 21.5 C28 24,21 19.5,14.5 22 Z" fill="#fff" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><g clip-path="url(#clipFlag)" fill="#22304f"><rect x="19.5" y="7" width="6" height="5.6"/><rect x="31" y="6.4" width="6" height="5.6"/><rect x="14" y="12.8" width="6" height="5.6"/><rect x="25.5" y="12.4" width="6" height="5.6"/><rect x="36.5" y="11.8" width="6" height="5.6"/><rect x="19.5" y="18.6" width="6" height="5.6"/><rect x="31" y="18.2" width="6" height="5.6"/></g></svg>',
light:'<svg viewBox="0 0 48 48"><rect x="16.5" y="5.5" width="15" height="37" rx="6.5" fill="#3b4a6b" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24" cy="13.5" r="4.3" fill="#ff5a5a"/><circle cx="24" cy="24" r="4.3" fill="#ffd94d"/><circle cx="24" cy="34.5" r="4.3" fill="#3fd95f"/><circle cx="22.6" cy="12.1" r="1.25" fill="#fff" opacity=".75"/><circle cx="22.6" cy="22.6" r="1.25" fill="#fff" opacity=".75"/><circle cx="22.6" cy="33.1" r="1.25" fill="#fff" opacity=".75"/></svg>',
sign:'<svg viewBox="0 0 48 48"><rect x="22.4" y="31" width="3.2" height="11" fill="#9aa7ba" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><rect x="7.5" y="11" width="33" height="21" rx="4.5" fill="#1d9a46" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M13.5 21.5 H29.5 M23.5 14.8 L30.5 21.5 L23.5 28.2" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
key:'<svg viewBox="0 0 48 48"><path d="M22.5 22.5 L36 36" stroke="#22304f" stroke-width="8" stroke-linecap="round"/><path d="M22.5 22.5 L36 36" stroke="#f5b82e" stroke-width="4.4" stroke-linecap="round"/><path d="M29.8 35.8 H35.4 M33.4 39.4 H39" stroke="#22304f" stroke-width="6.4" stroke-linecap="round"/><path d="M29.8 35.8 H35.4 M33.4 39.4 H39" stroke="#f5b82e" stroke-width="3.2" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="8" fill="#ffd94d" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="16.5" cy="16.5" r="3.1" fill="#fff" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>',
pin:'<svg viewBox="0 0 48 48"><ellipse cx="24" cy="43.6" rx="7.5" ry="1.9" fill="#22304f" opacity=".16"/><path d="M24 4.5 C15.2 4.5 9.5 11.8 9.5 19.8 C9.5 29.8 24 42.5 24 42.5 C24 42.5 38.5 29.8 38.5 19.8 C38.5 11.8 32.8 4.5 24 4.5 Z" fill="#ff5a6e" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24" cy="19.3" r="6.1" fill="#fff" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>',
crown:'<svg viewBox="0 0 48 48"><circle cx="7.6" cy="12.8" r="2.5" fill="#ff5a6e" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24" cy="8.6" r="2.7" fill="#54a8ff" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="40.4" cy="12.8" r="2.5" fill="#3fd95f" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M9.5 33.5 L7.2 15.5 L16.8 23.5 L24 11.8 L31.2 23.5 L40.8 15.5 L38.5 33.5 Z" fill="#ffd94d" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><rect x="9.5" y="33.5" width="29" height="5.6" rx="2.6" fill="#f5b82e" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24" cy="36.3" r="1.9" fill="#ff5a6e"/></svg>',
gem:'<svg viewBox="0 0 48 48"><path d="M38.5 3.5 L39.9 7.4 L43.5 8.8 L39.9 10.2 L38.5 14 L37.1 10.2 L33.5 8.8 L37.1 7.4 Z" fill="#ffd94d" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 14 H36 L41.5 22 L24 40 L6.5 22 Z" fill="#7cd4ff" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M6.5 22 H41.5 M12 14 L17.8 22 L24 40 M36 14 L30.2 22 L24 40 M17.8 22 H30.2" stroke="#fff" stroke-width="1.7" opacity=".75" fill="none"/><path d="M12 14 H36" stroke="#fff" stroke-width="2.2" opacity=".8"/></svg>',
cup:'<svg viewBox="0 0 48 48"><path d="M13 11.5 C6.8 11.5 6.2 19.5 13 20.5 M35 11.5 C41.2 11.5 41.8 19.5 35 20.5" stroke="#22304f" stroke-width="6.6" fill="none" stroke-linecap="round"/><path d="M13 11.5 C6.8 11.5 6.2 19.5 13 20.5 M35 11.5 C41.2 11.5 41.8 19.5 35 20.5" stroke="#f5b82e" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M12.5 7.5 H35.5 V15.5 C35.5 22.8 30.4 27 24 27 C17.6 27 12.5 22.8 12.5 15.5 Z" fill="#ffd94d" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M24 12 L25.4 15.6 L29.2 15.8 L26.3 18.1 L27.2 21.8 L24 19.9 L20.8 21.8 L21.7 18.1 L18.8 15.8 L22.6 15.6 Z" fill="#fff"/><rect x="21.3" y="27" width="5.4" height="5" fill="#f5b82e" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><rect x="14.5" y="32" width="19" height="5.4" rx="2.4" fill="#f5b82e" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
star:'<svg viewBox="0 0 48 48"><path d="M24 7.5 L28.1 18.3 L39.4 18.8 L30.6 25.9 L33.6 37 L24 30.9 L14.4 37 L17.4 25.9 L8.6 18.8 L19.9 18.3 Z" fill="#ffd94d" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="18.6" cy="16.4" rx="3" ry="1.9" fill="#fff" opacity=".55" transform="rotate(-28 18.6 16.4)"/></svg>',
flame:'<svg viewBox="0 0 48 48"><path d="M24 4 C22 10.4 18.8 14 15.6 17.6 C12.8 20.8 10 24.4 10 29.4 A14 14 0 0 0 38 29.4 C38 24.4 35.2 20.8 32.4 17.6 C29.2 14 26 10.4 24 4 Z" fill="#ff7a1a" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M24 23.5 C23.2 26.4 21.6 28.2 20.2 29.8 C18.9 31.3 17.8 32.9 17.8 35 A6.2 6.2 0 0 0 30.2 35 C30.2 32.9 29.1 31.3 27.8 29.8 C26.4 28.2 24.8 26.4 24 23.5 Z" fill="#ffd21f"/></svg>',
comet:'<svg viewBox="0 0 48 48"><path d="M25.5 23.5 C18 27 11.5 33 7.5 41.5 C15 40 23 34.8 28.5 28.2 Z" fill="#ff9f43" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M21.5 18 C14.8 19.6 8.8 23.6 4.2 30 C11.2 30.2 18.4 27.2 23.8 22.6 Z" fill="#ffd94d" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="31.5" cy="16.5" r="9" fill="#54c8ff" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="31.5" cy="16.5" r="4.4" fill="#bfeaff"/><path d="M10.5 5.5 L11.4 8.1 L14 9 L11.4 9.9 L10.5 12.5 L9.6 9.9 L7 9 L9.6 8.1 Z" fill="#ffd94d" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>',
shield:'<svg viewBox="0 0 48 48"><path d="M24 4.5 C29.2 8.2 35.2 9.2 40.2 9.2 C40.2 24 36.6 35 24 43.5 C11.4 35 7.8 24 7.8 9.2 C12.8 9.2 18.8 8.2 24 4.5 Z" fill="#12b5a5" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M16.3 23.6 L21.9 29.2 L32.2 18.4" stroke="#fff" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
wing:'<svg viewBox="0 0 48 48"><path d="M42.5 7.5 C30 9.5 16.5 17.5 10.2 29.5 C9.3 31.2 8.7 33.2 8.4 35.2 C13.8 33.4 17.9 31.2 21.2 28.2 C19.6 32.3 17.6 35.7 14.8 38.6 C21.2 38.2 27 35.4 31.2 31 C30.2 34.6 28.1 37.7 25 40.3 C33.4 39.9 39.8 33.8 41.8 24.6 C42.9 19 43.2 13 42.5 7.5 Z" fill="#7cc0ff" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M36.5 14.5 C28 17 19.5 22.5 14.5 29.5" stroke="#fff" stroke-width="2" opacity=".6" fill="none" stroke-linecap="round"/></svg>',
medal:'<svg viewBox="0 0 48 48"><path d="M15.5 3.5 L24 15.5 L20 19.5 L12 6.5 Z" fill="#ff5a6e" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><path d="M32.5 3.5 L24 15.5 L28 19.5 L36 6.5 Z" fill="#3a84f0" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24" cy="29.5" r="12" fill="#ffd94d" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24" cy="29.5" r="8.4" fill="#f5b82e"/><path d="M24 24.6 L25.3 27.7 L28.6 27.9 L26.3 29.9 L27 33.1 L24 31.4 L21 33.1 L21.7 29.9 L19.4 27.9 L22.7 27.7 Z" fill="#fff"/></svg>',
bolt:'<svg viewBox="0 0 48 48"><path d="M27.5 3.5 L11.5 27.5 H20.8 L18.2 44.5 L36.5 18.5 H26.8 Z" fill="#ffd21f" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
heart:'<svg viewBox="0 0 48 48"><path d="M24 41.5 C10.5 30.5 6.3 21.4 9.3 14.6 C11.9 8.6 20.2 7.4 24 13.2 C27.8 7.4 36.1 8.6 38.7 14.6 C41.7 21.4 37.5 30.5 24 41.5 Z" fill="#ff5a7a" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="16.3" cy="15.8" rx="3.4" ry="2.1" fill="#fff" opacity=".55" transform="rotate(-26 16.3 15.8)"/></svg>',
clover:'<svg viewBox="0 0 48 48"><path d="M24.5 25 C25.5 32.5 28.5 38 34 42" stroke="#1d9a46" stroke-width="3.6" fill="none" stroke-linecap="round"/><circle cx="17.3" cy="17.3" r="7.6" fill="#2fbf4f"/><circle cx="30.7" cy="17.3" r="7.6" fill="#2fbf4f"/><circle cx="17.3" cy="30.7" r="7.6" fill="#2fbf4f"/><circle cx="30.7" cy="30.7" r="7.6" fill="#2fbf4f"/><circle cx="17.3" cy="17.3" r="7.6" fill="none" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="30.7" cy="17.3" r="7.6" fill="none" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="17.3" cy="30.7" r="7.6" fill="none" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="30.7" cy="30.7" r="7.6" fill="none" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="24" cy="24" r="4.6" fill="#2fbf4f"/></svg>',
paw:'<svg viewBox="0 0 48 48"><ellipse cx="24" cy="32" rx="9.2" ry="7.6" fill="#ff9f43" stroke="#22304f" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="11.3" cy="20.5" rx="3.7" ry="4.8" fill="#ff9f43" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" transform="rotate(-16 11.3 20.5)"/><ellipse cx="18.8" cy="14.8" rx="3.7" ry="4.8" fill="#ff9f43" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" transform="rotate(-6 18.8 14.8)"/><ellipse cx="29.2" cy="14.8" rx="3.7" ry="4.8" fill="#ff9f43" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" transform="rotate(6 29.2 14.8)"/><ellipse cx="36.7" cy="20.5" rx="3.7" ry="4.8" fill="#ff9f43" stroke="#22304f" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" transform="rotate(16 36.7 20.5)"/></svg>',
prism:'<svg viewBox="0 0 48 48"><defs><radialGradient id="prismGlow"><stop offset="0" stop-color="#fff7d6" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd9ec" stop-opacity=".45"/><stop offset=".75" stop-color="#bfe3ff" stop-opacity=".18"/><stop offset="1" stop-color="#bfe3ff" stop-opacity="0"/></radialGradient><linearGradient id="goldMetal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b3"/><stop offset=".35" stop-color="#f5b82e"/><stop offset=".62" stop-color="#c07f10"/><stop offset=".85" stop-color="#ffd94d"/><stop offset="1" stop-color="#e8a20c"/></linearGradient><linearGradient id="prismRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4763"/><stop offset=".2" stop-color="#ff8a2a"/><stop offset=".4" stop-color="#ffd21f"/><stop offset=".58" stop-color="#2fd35f"/><stop offset=".76" stop-color="#2ea8ff"/><stop offset="1" stop-color="#a55eea"/></linearGradient><linearGradient id="prismRing2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a55eea"/><stop offset=".3" stop-color="#2ea8ff"/><stop offset=".55" stop-color="#4dffb8"/><stop offset=".8" stop-color="#ffd21f"/><stop offset="1" stop-color="#ff4763"/></linearGradient></defs><circle cx="24" cy="24" r="23.8" fill="url(#prismGlow)"/><polygon points="22.3,11.3 24.0,0.4 25.7,11.3 28.9,12.2 34.3,6.2 31.8,13.8 34.2,16.2 44.4,12.2 35.8,19.1 36.7,22.3 44.6,24.0 36.7,25.7 35.8,28.9 44.4,35.8 34.2,31.8 31.8,34.2 34.3,41.8 28.9,35.8 25.7,36.7 24.0,47.6 22.3,36.7 19.1,35.8 13.7,41.8 16.2,34.2 13.8,31.8 3.6,35.8 12.2,28.9 11.3,25.7 3.4,24.0 11.3,22.3 12.2,19.1 3.6,12.2 13.8,16.2 16.2,13.8 13.7,6.2 19.1,12.2" fill="url(#goldMetal)"/><circle cx="24" cy="24" r="15.4" fill="url(#prismRing)"/><circle cx="24" cy="24" r="15.4" fill="url(#prismRing2)" opacity=".38"/><circle cx="24" cy="24" r="15.4" fill="none" stroke="url(#goldMetal)" stroke-width="1.7"/><path d="M13.2 17.5 A11.6 11.6 0 0 1 20 13.4" stroke="#fff" stroke-width="1.6" opacity=".65" fill="none" stroke-linecap="round"/><g><path d="M24 24 L24 13.4 L31.5 16.5 Z" fill="#ffffff"/><path d="M24 24 L31.5 16.5 L34.6 24 Z" fill="#ffc7e3"/><path d="M24 24 L34.6 24 L31.5 31.5 Z" fill="#bdeaff"/><path d="M24 24 L31.5 31.5 L24 34.6 Z" fill="#ffe98a"/><path d="M24 24 L24 34.6 L16.5 31.5 Z" fill="#cfc4ff"/><path d="M24 24 L16.5 31.5 L13.4 24 Z" fill="#b8ffd2"/><path d="M24 24 L13.4 24 L16.5 16.5 Z" fill="#ffd9b8"/><path d="M24 24 L16.5 16.5 L24 13.4 Z" fill="#c4e2ff"/></g><polygon points="24,18.6 27.8,20.2 29.4,24 27.8,27.8 24,29.4 20.2,27.8 18.6,24 20.2,20.2" fill="#ffffff" opacity=".92"/><circle cx="24" cy="24" r="2.1" fill="#fff"/><path d="M40.5 2.8 L41.4 5.6 L44.2 6.5 L41.4 7.4 L40.5 10.2 L39.6 7.4 L36.8 6.5 L39.6 5.6 Z" fill="#fff"/><path d="M6.8 33.5 L7.5 35.6 L9.6 36.3 L7.5 37 L6.8 39.1 L6.1 37 L4 36.3 L6.1 35.6 Z" fill="#fff" opacity=".92"/><path d="M38.8 38.2 L39.4 40 L41.2 40.6 L39.4 41.2 L38.8 43 L38.2 41.2 L36.4 40.6 L38.2 40 Z" fill="#fff" opacity=".85"/></svg>'};
function badgeOf(k){if(k==='prism')return{k:'prism',n:'Prism Star',p:0};return BADGES.find(b=>b.k===k)||null}
function badgeOk(k){return typeof k==='string'&&!!BADGE_SVG[k]}
function flairComplete(){return BADGE_KEYS.every(k=>save.flair.badges.includes(k))}
function flairOwns(k){return k==='prism'?flairComplete():save.flair.badges.includes(k)}
function flairEqKey(){const k=save.flair&&save.flair.badgeEq;return k&&badgeOk(k)&&flairOwns(k)?k:null}
function badgeImg(k,cls){return badgeOk(k)?`<span class="bdgi ${cls||''}" aria-hidden="true">${BADGE_SVG[k]}</span>`:''}
function badgeCard(k){const b=badgeOf(k);if(!b)return''; 
 const eq=flairEqKey()===k,own=flairOwns(k),locked=k==='prism'&&!own;
 const btn=locked?`<button disabled class="need lockb">Own all 20 badges</button>`
  :eq?`<button data-a="beq:${k}" class="eqd">Using</button>`
  :own?`<button data-a="beq:${k}" class="eq">Use</button>`
  :priceBtn('badge:'+k,b.p);
 return `<div class="bdcard${eq?' on':''}${locked?' locked':''}"><span class="bicon">${badgeImg(k)}${locked?'<i class="lockchip">\u{1F512}</i>':''}</span><b class="bname">${b.n}</b>${btn}</div>`}










const FLAIR_COLORS=[['crimson','Crimson','#CA1642','#F07391'],['maroon','Maroon','#800000','#FF6B6B'],['orange','Orange','#B44200','#FF6F1B'],['brown','Brown','#8E5C21','#D18D3B'],['olive','Olive','#6A6A00','#A0A100'],['green','Green','#277531','#3BB14A'],['teal','Teal','#007563','#00AF94'],['royal','Royal','#3B5CD6','#8398E5'],['navy','Navy','#000075','#8F8FFF'],['purple','Purple','#911EB4','#CF79E9'],['magenta','Magenta','#B70DAF','#F35CEC'],['hotpink','Hot Pink','#CA0065','#FF60AF'],['grey','Grey','#676767','#9B9B9B']].map(([k,n,hex,darkHex])=>({k,n,hex,darkHex}));
const COLOR_KEYS=FLAIR_COLORS.map(c=>c.k);
const COLOR_PRICE=300;
const PRISM_STOPS=['#C8102E','#AF3D19','#835D00','#147535','#0A6F6D','#1C65BD','#7E22B8'];
const PRISM_DARK_STOPS=['#F47388','#E87D5B','#CA9000','#1EB251','#0FACA9','#629EE8','#C081E8'];
const NC_SHADOW_LIGHT='0 1px 2px rgba(18,32,58,.5)';
const NC_PRISM_SHADOW_LIGHT='drop-shadow(0 1px 1.5px rgba(18,32,58,.5))';
const NC_OUTLINE='#0A1120';
const NC_SHADOW_DARK='0 2px 3px rgba(0,0,0,.45)';
const NC_PRISM_OUTLINE_DARK='drop-shadow(1px 0 0 #0A1120) drop-shadow(-1px 0 0 #0A1120) drop-shadow(0 1px 0 #0A1120) drop-shadow(0 -1px 0 #0A1120) drop-shadow(0 2px 3px rgba(0,0,0,.45))';
function colorOf(k){if(k==='prism')return{k:'prism',n:'Prism',p:0};return FLAIR_COLORS.find(c=>c.k===k)||null}
function colorOk(k){return typeof k==='string'&&(k==='prism'||FLAIR_COLORS.some(c=>c.k===k))}
function flairColorComplete(){return COLOR_KEYS.every(k=>save.flair.colors.includes(k))}
function flairColorOwns(k){return k==='prism'?flairColorComplete():save.flair.colors.includes(k)}
function flairColorEqKey(){const k=save.flair&&save.flair.colorEq;return k&&colorOk(k)&&flairColorOwns(k)?k:null}











function colorNameStyle(k,dark){const c=colorOf(k);if(!c)return'';
 if(k==='prism'){const g='linear-gradient(92deg,'+(dark?PRISM_DARK_STOPS:PRISM_STOPS).join(',')+')';
  return 'background:'+g+';-webkit-background-clip:text;background-clip:text;color:transparent;filter:'+(dark?NC_PRISM_OUTLINE_DARK:NC_PRISM_SHADOW_LIGHT)}
 if(dark)return 'color:'+c.darkHex+';-webkit-text-stroke:3px '+NC_OUTLINE+';paint-order:stroke fill;text-shadow:'+NC_SHADOW_DARK;
 return 'color:'+c.hex+';text-shadow:'+NC_SHADOW_LIGHT}
// Frame layers: stroke, dash pattern (100 units per lap), motion, phase.
// Use stable save keys. Add new keys to the leaderboard SQL allowlist too.
const beam=(colors,motion)=>colors.map((c,i)=>[c,['24 76','14 86','6 94','2 98'][i],motion,(motion==='lap'?-1:1)*[0,.05,.09,.11][i]]);
const FRAME_SETS={
 Signature:[
 ['rosewater','Rosewater',400,'#c83b74',['#ffab82','','fade']],
 ['matchday','Matchday',550,'#532590',['#ffb600','25 25','swap']],
 ['blacktie','Black Tie',700,'#182237',['#e7ac24','30 70','lap'],['#fff4af','5 95','lap',-.24]],
 ['stormline','Volt',800,'#3866d6',['#22dcff','12 38','lap'],['#eaffff','4 46','lap',-.08]],
 ['nightdrive','Night Drive',900,'#432384',['#ff329b','20 30','lap'],['#00dbe7','14 36','back'],['#fff','2 48','back',-.12]],
 ['spectrum','Spectrum',1000,'#6453de',...['#fe4167','#ff9922','#ffda29','#17c784','#00b9fd','#8142e5'].map((c,i)=>[c,'16.7 83.3','lap',-i/6])],
 ], Holiday:[
 ['evergreen','Evergreen',400,'#00764d',['#d92142','','fade']],
 ['candycane','Candy Cane',550,'#e41a3e',['#ffd9d8','3 2','stripe']],
 ['holly','Holly Gold',700,'#007446',['#db123a','12.5 12.5','sway'],['#ffc428','1 11.5','blink']],
 ['frost','First Snow',800,'#3971ab',['#6cdffe','18 7','sway'],['#fff','0.6 4.4','drift'],['#fff','3 47','back']],
 ['yuletide','Yule Lights',900,'#14503f',...['#ff253f','#ffcc1e','#10d387','#39baff'].map((c,i)=>[c,'2 8','bulb',i/4])],
 ['polarnight','Polar Night',1000,'#282070',['#963bff','34 16','lap'],['#00bdda','25 25','back'],['#6affbb','10 40','sway'],['#fff','1 24','blink']]
 ], 'Dots & Spotlights':[
 ['soda','Soda Pop',450,null,['#ed3066','0.06 2.44','stripe']],
 ['pepper','Peppermint',600,null,['#c91735','0.1 4.9','bulb'],['#008259','0.1 4.9','bulb',.25]],
 ['runway','Runway',750,null,['#153878','0.08 2.42','stripe'],['#03bfdc','0.08 9.92','lap']],
 ['fireflies','Fireflies',850,null,...['#6139c7','#a73092','#ea8226','#f4b916'].map((c,i)=>[c,'0.12 9.88','chase',i/4])],
 ['limelight','Limelight',900,'#382557',...beam(['#844322','#ff9d14','#ffe367','#fffde2'],'lap')],
 ['eclipse','Eclipse',1000,'#162451',...beam(['#3e3798','#486ffd','#72d9ff','#fff'],'lap'),...beam(['#482e96','#9d45d3','#ff94e5','#fff'],'back')]
 ]};
const RANK_BORDERS=Object.entries(FRAME_SETS).flatMap(([group,items])=>items.map(([key,name,price,edge,...layers])=>({group,key,name,price,edge,layers})));
// Collection rewards are derived, never inventory entries or offers.
const HALO={key:'halo',name:'Prism Halo',edge:'#8547ff',layers:[['#fff','2 48','lap'],['#fff','0.5 24.5','back']]};
const borderOf=k=>k===HALO.key?HALO:RANK_BORDERS.find(b=>b.key===k);
const frameCount=()=>RANK_BORDERS.filter(b=>save.flair.borders?.includes(b.key)).length;
const frameComplete=()=>frameCount()===RANK_BORDERS.length;
const frameOwned=k=>k===HALO.key?frameComplete():!!borderOf(k)&&save.flair.borders?.includes(k);
function borderKey(){const k=save.flair.borderEq;return frameOwned(k)?k:null}
let haloId=0;
function borderArt(k){
 const b=borderOf(k);if(!b)return '';
 const id=b===HALO?'halo'+(++haloId):'';
 const foil=id?`<defs><linearGradient id="${id}" x2="100%" y2="22%">${['#8847ff','#00daff','#00bb94','#ffe059','#ff508a','#913dff','#62ecff','#4771ff','#ef54ff'].map((c,i)=>`<stop offset="${i/8}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`:'';
 const stroke=([color,dash,motion,phase=0])=>{
  const timing=motion==='chase'?-phase/4:motion==='bulb'?-phase:phase>0?phase-1:phase;
  const anim=id&&!motion&&!motionStill()?'animation:rbFoil 3.2s linear infinite':motion&&!motionStill()?'animation:rb'+motion+' 3.2s linear '+(3.2*timing)+'s infinite':'';
  return `<path pathLength="100" stroke="${color}" stroke-dasharray="${dash||'none'}" stroke-dashoffset="${phase*(motion==='bulb'||motion==='chase'?10:motion==='back'?-100:100)}" style="${anim}" d="M10 1.25H190A8.75 8.75 0 0 1 198.75 10V26A8.75 8.75 0 0 1 190 34.75H10A8.75 8.75 0 0 1 1.25 26V10A8.75 8.75 0 0 1 10 1.25Z"/>`};
 return `<span class="rankBorder${id?' rbHalo':''}${b.edge?'':' rbDots'}" aria-hidden="true"><svg viewBox="0 0 200 36" preserveAspectRatio="none">${foil}${b.edge?stroke([id?'url(#'+id+')':b.edge]):''}${b.layers.map(stroke).join('')}</svg></span>`}
function borderCard(b){
 const k=b.key,eq=borderKey()===k,owned=frameOwned(k);
 const button=b===HALO&&!owned?`<button disabled class="need">Own all ${RANK_BORDERS.length} frames</button>`:owned?`<button class="${eq?'eqd':'eq'}" data-a="bequip:${k}">${eq?'Using':'Use'}</button>`:priceBtn('border:'+k,b.price);
 return `<div class="bdcard rbCard${eq?' on':''}"><div class="bicon">${bannerSample(flairBannerEqKey())}${borderArt(k)}</div><b class="bname">${b.name}</b>${button}</div>`}
function colorSample(k){const nm=(save.lbName||'Your name').replace(/</g,'&lt;');return `<span class="csample" style="${colorNameStyle(k,false)}">${nm}</span>`}
function colorCard(k){const c=colorOf(k);if(!c)return''; 
 const eq=flairColorEqKey()===k,own=flairColorOwns(k),locked=k==='prism'&&!own;
 const btn=locked?`<button disabled class="need lockb">Own all 13 colors</button>`
  :eq?`<button data-a="ceq:${k}" class="eqd">Using</button>`
  :own?`<button data-a="ceq:${k}" class="eq">Use</button>`
  :priceBtn('color:'+k,COLOR_PRICE);
 return `<div class="bdcard${eq?' on':''}${locked?' locked':''}"><span class="bicon">${colorSample(k)}${locked?'<i class="lockchip">\u{1F512}</i>':''}</span><b class="bname">${c.n}</b>${btn}</div>`}

function flairCardSwap(kind,k){try{
 const btn=document.querySelector('button[data-a="'+(kind==='badge'?'beq:':kind==='color'?'ceq:':'neq:')+k+'"]');
 const card=btn&&btn.closest?btn.closest('.bdcard'):null;if(!card||!btn.replaceWith)return false;
 const t=document.createElement('template');t.innerHTML=(kind==='badge'?badgeCard(k):kind==='color'?colorCard(k):bannerCard(k)).trim();
 const fresh=t.content&&t.content.firstElementChild;if(!fresh)return false;
 const freshBtn=fresh.querySelector?fresh.querySelector('button'):null;if(!freshBtn)return false;
 // mutate the live card: its icon and name never change on an equip
 // toggle, so only the highlight class and the button are swapped —
 // the card node itself (and its layout box) stays put, which also
 // keeps the browser's scroll anchor out of it.
 card.className=fresh.className;btn.replaceWith(freshBtn);return true}catch(e){return false}}
function flairEqRefresh(kind,k,prev){let ok=flairCardSwap(kind,k);
 if(prev&&prev!==k)ok=flairCardSwap(kind,prev)&&ok;
 if(!ok)shopMenu()}
// ===== Flair banners: nameplate art, generated by the approved design
// generator (~/workspace/parkle-preview/flair-banners/banners.js,
// revisions 1-3) ported verbatim inside this IIFE so the plates the
// game renders are byte-identical to the approved design SVGs. Only
// the wrapper differs: xmlns is dropped and preserveAspectRatio="none"
// is set, matching how the previews stretched the plate to the name
// cell. The catalog data lives in BANNERS below.
const BANNER_SVG=(()=>{
const GOLD = '#ffd94d';

function plate(b) {
  const clip = `<clipPath id="pc${b.k}"><rect x="0" y="0" width="200" height="36" rx="10"/></clipPath>`;
  return `<defs>${clip}</defs>` +
    `<rect x="0" y="0" width="200" height="36" rx="10" fill="${b.field}"/>` +
    `<g clip-path="url(#pc${b.k})">` +
      b.texSvg +
      `<rect x="0" y="28.5" width="200" height="1.4" fill="${b.deep}"/>` +
      `<rect x="0" y="29.9" width="200" height="6.1" fill="${b.trim}"/>` +
      `<line x1="2" y1="32.9" x2="198" y2="32.9" stroke="#ffffff" stroke-width="1.1" stroke-dasharray="5 4" opacity=".32"/>` +
      `<rect x="0" y="0" width="200" height="4" fill="#ffffff" opacity=".22"/>` +
    `</g>`;
}
// ---- pattern generators (deterministic; the whole plate is name zone:
// x 4..196, y 2..27 — glyphs can sit on any tone used here) ----
const R = (i, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const dotGrid = (dx, dy, r, fill, y0 = 4, y1 = 26) => {
  let s = '', i = 0;
  for (let row = 0, y = y0; y <= y1; y += dy, row++)
    for (let x = 6 + (row % 2 ? dx / 2 : 0); x <= 196; x += dx, i++)
      s += `<circle cx="${(x + (R(i, 3) - .5) * 2.4).toFixed(1)}" cy="${(y + (R(i, 7) - .5) * 2).toFixed(1)}" r="${r}" fill="${fill}"/>`;
  return s;
};
const dotsAt = (pts, r, fill) => pts.map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${typeof r === 'function' ? r(x, y, rr) : r}" fill="${fill}"/>`).join('');
const star4 = (x, y, s, fill) => `<path d="M${x} ${y - s} L${x + s * .28} ${y - s * .28} L${x + s} ${y} L${x + s * .28} ${y + s * .28} L${x} ${y + s} L${x - s * .28} ${y + s * .28} L${x - s} ${y} L${x - s * .28} ${y - s * .28} Z" fill="${fill}"/>`;
const hexPath = (cx, cy, r) => { const p = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; p.push(`${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`); } return `M${p.join(' L')} Z`; };
const leaf = (cx, cy, len, wid, rot, fill, vein) =>
  `<g transform="translate(${cx} ${cy}) rotate(${rot})"><path d="M${-len / 2} 0 Q0 ${-wid} ${len / 2} 0 Q0 ${wid} ${-len / 2} 0 Z" fill="${fill}"/>` +
  (vein ? `<path d="M${-len / 2 + 2.5} 0 L${len / 2 - 2.5} 0" stroke="${vein}" stroke-width="1.3" fill="none"/>` : '') + `</g>`;
const flower = (cx, cy, pr, fill, center) => {
  let s = ''; for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; s += `<ellipse cx="${(cx + Math.cos(a) * pr).toFixed(1)}" cy="${(cy + Math.sin(a) * pr).toFixed(1)}" rx="${pr * 1.05}" ry="${pr * .62}" transform="rotate(${i * 72} ${(cx + Math.cos(a) * pr).toFixed(1)} ${(cy + Math.sin(a) * pr).toFixed(1)})" fill="${fill}"/>`; }
  return s + `<circle cx="${cx}" cy="${cy}" r="${pr * .55}" fill="${center}"/>`;
};
const flake = (cx, cy, s, fill, w) => {
  let arms = '';
  for (let i = 0; i < 3; i++) arms += `<g transform="rotate(${i * 60})"><line x1="${-s}" y1="0" x2="${s}" y2="0"/><path d="M${(s * .5).toFixed(1)} ${(-s * .3).toFixed(1)} L${(s * .82).toFixed(1)} 0 L${(s * .5).toFixed(1)} ${(s * .3).toFixed(1)} M${(-s * .5).toFixed(1)} ${(-s * .3).toFixed(1)} L${(-s * .82).toFixed(1)} 0 L${(-s * .5).toFixed(1)} ${(s * .3).toFixed(1)}"/></g>`;
  return `<g transform="translate(${cx} ${cy})" stroke="${fill}" stroke-width="${w}" fill="none" stroke-linecap="round">${arms}</g>`;
};
const waveRow = (y, amp, wl, fill, w) => {
  let d = `M-6 ${y}`; for (let x = -6; x < 206; x += wl / 2) d += ` Q${x + wl / 4} ${y - amp} ${x + wl / 2} ${y} T${x + wl} ${y}`;
  return `<path d="${d}" stroke="${fill}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
};

const BANNERS = [
 { k: 'stripe', n: 'Racing Stripe', field: '#FBF9F4', mid: '#F8EEDB', deep: '#F0E6D3', trim: '#22304F',
   look: 'Warm white plate: fine tan pinstripes under bold paired racing bands, diamond accents, navy stitched trim',
   texSvg: (() => { let s = '<g stroke="#F8EEDB" stroke-width="2.2">'; for (let x = -30; x < 220; x += 12) s += `<path d="M${x} 38 L${x + 38} -2"/>`; s += '</g><g stroke="#F0E6D3">';
     for (const o of [-24, 22, 68, 114, 160]) s += `<path d="M${o} 38 L${o + 38} -2" stroke-width="7"/><path d="M${o + 11} 38 L${o + 49} -2" stroke-width="2.6"/>`;
     s += '</g>';
     for (const [x, y] of [[46, 8], [92, 24], [138, 9], [184, 23], [24, 25], [168, 8]]) s += `<rect x="${x - 2.4}" y="${y - 2.4}" width="4.8" height="4.8" transform="rotate(45 ${x} ${y})" fill="#F0E6D3"/>`;
     return s; })() },
 { k: 'laurel', n: 'Laurel', field: '#F6FAF7', mid: '#D9F7E3', deep: '#B7F6CB', trim: '#1D9A46',
   look: 'Pale mint plate: micro-dot ground, two arcs of big veined laurel leaves, berry clusters, green trim',
   texSvg: dotGrid(13, 9, 1.1, '#D9F7E3') +
     leaf(28, 21, 19, 9, -28, '#B7F6CB', '#F6FAF7') + leaf(52, 12, 19, 9, -28, '#B7F6CB', '#F6FAF7') +
     leaf(78, 21, 19, 9, -28, '#B7F6CB', '#F6FAF7') + leaf(104, 12, 19, 9, -28, '#B7F6CB', '#F6FAF7') +
     leaf(130, 21, 19, 9, -28, '#B7F6CB', '#F6FAF7') + leaf(156, 12, 19, 9, -28, '#B7F6CB', '#F6FAF7') +
     leaf(182, 21, 19, 9, -28, '#B7F6CB', '#F6FAF7') +
     dotsAt([[40, 17], [43.5, 14.5], [40, 12], [92, 17], [95.5, 14.5], [92, 12], [144, 17], [147.5, 14.5], [144, 12]], 1.7, '#B7F6CB') +
     leaf(66, 25.5, 9, 4.4, -28, '#D9F7E3') + leaf(118, 7.5, 9, 4.4, -28, '#D9F7E3') + leaf(170, 25.5, 9, 4.4, -28, '#D9F7E3') },
 { k: 'checker', n: 'Checkered', field: '#FFFFFF', mid: '#ECEFF7', deep: '#E1E7F5', trim: '#22304F',
   look: 'White plate: fine checkerboard ground under bold staggered finish-line squares, navy trim',
   texSvg: (() => { let s = '<g fill="#ECEFF7">'; for (let row = 0; row < 6; row++) for (let col = 0; col < 16; col++) if ((row + col) % 2) s += `<rect x="${col * 13 + (row % 2) * 0}" y="${row * 6.5 - 2}" width="6.5" height="6.5"/>`;
     s += '</g><g fill="#E1E7F5">';
     for (const [x, y] of [[6, 4], [50, 15.5], [94, 4], [138, 15.5], [182, 4]]) s += `<rect x="${x}" y="${y}" width="12.5" height="12.5" rx="1.5"/>`;
     for (const [x, y] of [[28, 15.5], [72, 4], [116, 15.5], [160, 4]]) s += `<rect x="${x}" y="${y}" width="6" height="6" rx="1"/>`;
     return s + '</g>'; })() },
 { k: 'wave', n: 'Ocean Wave', field: '#F4FAFA', mid: '#D5F7F7', deep: '#A2F6F6', trim: '#0FA3A3',
   look: 'Pale aqua plate: three bold wave rows with an interleaved fine row, foam dots on the crests, teal trim',
   texSvg: dotsAt([[8, 6.5], [19, 6.5], [30, 6.5], [41, 6.5], [52, 6.5], [63, 6.5], [74, 6.5], [85, 6.5], [96, 6.5], [107, 6.5], [118, 6.5], [129, 6.5], [140, 6.5], [151, 6.5], [162, 6.5], [173, 6.5], [184, 6.5], [195, 6.5]], 1.25, '#D5F7F7') +
     waveRow(9.5, 6.4, 30, '#A2F6F6', 4.4) + waveRow(17.5, 6.4, 30, '#A2F6F6', 4.4) + waveRow(25.5, 6.4, 30, '#A2F6F6', 4.4) +
     waveRow(13.5, 6.4, 30, '#D5F7F7', 2.1) + waveRow(21.5, 6.4, 30, '#D5F7F7', 2.1) +
     dotsAt([[11, 6.3], [41, 14.3], [71, 6.3], [101, 14.3], [131, 6.3], [161, 14.3], [191, 6.3]], 1.6, '#A2F6F6') },
 { k: 'peaks', n: 'Mountain', field: '#F8F9FA', mid: '#EBF1F6', deep: '#DBE9F7', trim: '#4A7FB5',
   look: 'Pale sky plate: a filled mid-tone range behind a filled deep range with snowcapped peaks, birds, slate trim',
   texSvg: `<g stroke="#EBF1F6" stroke-width="1.1"><path d="M0 5.5 H200 M0 10 H200"/></g>` +
     `<path d="M0 28.5 L0 20 L16 12.5 L30 18.5 L46 10.5 L62 17.5 L78 12.5 L94 19.5 L110 11.5 L126 18.5 L142 13.5 L158 19.5 L174 12.5 L190 18.5 L200 14.5 L200 28.5 Z" fill="#EBF1F6"/>` +
     `<path d="M0 28.5 L0 23.5 L22 16.5 L40 22.5 L58 15.5 L78 23.5 L96 17.5 L116 24.5 L134 16.5 L154 22.5 L172 17.5 L186 21.5 L200 18.5 L200 28.5 Z" fill="#DBE9F7"/>` +
     `<g stroke="#F8F9FA" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M53 17.8 L58 15.3 L63 17.8"/><path d="M129 18.8 L134 16.3 L139 18.8"/><path d="M17 18.8 L22 16.3 L27 18.8"/></g>` +
     `<g stroke="#DBE9F7" stroke-width="1.5" fill="none" stroke-linecap="round"><path d="M158 7 Q161 4.8 164 7 Q167 4.8 170 7"/><path d="M176 10.5 Q178.5 8.6 181 10.5 Q183.5 8.6 186 10.5"/></g>` },
 { k: 'stars', n: 'Starfield', field: '#F8F8FB', mid: '#EEEEFA', deep: '#E4E6FD', trim: '#F5B82E',
   look: 'Pale periwinkle plate: dense micro-star ground, big four-point stars in varied sizes, a ringed planet, gold trim',
   texSvg: dotGrid(11, 8, 1.05, '#EEEEFA') +
     star4(24, 12, 6.4, '#E4E6FD') + star4(66, 22, 4.6, '#E4E6FD') + star4(96, 10, 5.6, '#E4E6FD') +
     star4(128, 21, 3.8, '#E4E6FD') + star4(152, 9, 4.4, '#E4E6FD') + star4(182, 19, 6, '#E4E6FD') +
     star4(46, 25, 3, '#E4E6FD') + star4(112, 25.5, 2.8, '#E4E6FD') + star4(170, 26, 2.8, '#E4E6FD') +
     `<circle cx="24" cy="12" r="1.3" fill="#F8F8FB"/><circle cx="182" cy="19" r="1.3" fill="#F8F8FB"/>` +
     `<g transform="translate(196 8)"><circle r="3.4" fill="none" stroke="#E4E6FD" stroke-width="1.8"/><path d="M-5.4 1.8 L5.4 -1.8" stroke="#E4E6FD" stroke-width="1.6"/></g>` +
     dotsAt([[36, 6], [80, 15], [120, 16], [142, 25], [58, 8], [164, 14], [104, 19]], 1.35, '#E4E6FD') +
     star4(84, 6.5, 2.4, '#EEEEFA') + star4(146, 16.5, 2.4, '#EEEEFA') },
 { k: 'sunset', n: 'Sunset', field: '#FCF8F7', mid: '#FAEDE6', deep: '#FBE2D4', trim: '#F5B82E',
   look: 'Pale peach plate: layered horizon bands, two deep sunset stripes, a rayed sun, gold trim',
   texSvg: `<g fill="#FAEDE6"><rect x="0" y="4.2" width="200" height="4.2"/><rect x="0" y="12.6" width="200" height="4.2"/><rect x="0" y="21" width="200" height="4.2"/></g>` +
     `<g fill="#FBE2D4"><rect x="0" y="12.9" width="200" height="3.6"/><rect x="0" y="21.3" width="200" height="3.6"/></g>` +
     `<circle cx="167" cy="10.3" r="6" fill="#FBE2D4"/>` +
     `<g stroke="#FAEDE6" stroke-width="1.7" stroke-linecap="round"><path d="M167 1.2 V3.4 M176.5 3.5 L175 5 M157.5 3.5 L159 5 M178.8 10.3 H176.6 M155.2 10.3 H157.4"/></g>` +
     `<g stroke="#FBE2D4" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 4.6"><path d="M2 26.2 H198"/></g>` +
     dotsAt([[16, 8], [44, 18.5], [76, 7], [108, 19], [134, 8.5]], 1.5, '#FBE2D4') },
 { k: 'meadow', n: 'Meadow', field: '#F6F9F7', mid: '#E4F4E6', deep: '#CFF0D4', trim: '#3FA34D',
   look: 'Pale spring-green plate: micro-dot ground, big polka dots, three five-petal flowers, green trim',
   texSvg: dotGrid(12, 8.5, 1.15, '#E4F4E6') +
     dotsAt([[22, 12, 3.5], [58, 24, 3.1], [94, 11, 3.8], [128, 25, 3.3], [146, 14, 2.9], [40, 18, 2.8], [110, 19, 3.4], [164, 22, 3.6], [182, 10, 3], [190, 26, 2.7], [72, 27, 2.6], [156, 27, 2.5], [14, 24, 2.6]], (x, y, r) => r, '#CFF0D4') +
     flower(80, 21, 2.1, '#CFF0D4', '#F6F9F7') + flower(140, 8.5, 2.1, '#CFF0D4', '#F6F9F7') + flower(30, 26.5, 1.9, '#CFF0D4', '#F6F9F7') +
     dotsAt([[50, 8], [102, 26], [172, 17], [64, 15], [122, 7]], 1.35, '#CFF0D4') },
 { k: 'candy', n: 'Candy', field: '#FCF8F9', mid: '#FBEBF3', deep: '#FCE0ED', trim: '#F0568C',
   look: 'Pale pink plate: diagonal twist stripes under big dots and candy swirl rings, pink trim',
   texSvg: (() => { let s = '<g stroke="#FBEBF3" stroke-width="2.4">'; for (let x = -38; x < 210; x += 12) s += `<path d="M${x} -2 L${x + 38} 38"/>`; s += '</g>';
     s += dotsAt([[16, 11, 4.1], [44, 22, 3.7], [72, 10, 4.2], [100, 23, 3.8], [128, 11, 4.1], [148, 21, 3.6], [30, 27, 3.2], [86, 17, 3.5], [116, 27, 3.3], [164, 13, 4], [182, 24, 3.7], [190, 8, 3.1]], (x, y, r) => r, '#FCE0ED');
     for (const [x, y] of [[58, 14], [140, 25], [188, 16]]) s += `<circle cx="${x}" cy="${y}" r="5.2" fill="none" stroke="#FCE0ED" stroke-width="2.3"/><circle cx="${x}" cy="${y}" r="1.9" fill="#FCE0ED"/>`;
     return s; })() },
 { k: 'honey', n: 'Honeycomb', field: '#FBF9F4', mid: '#F8EEDB', deep: '#F8E6BD', trim: '#E8A20C',
   look: 'Pale cream plate: a fine honeycomb tiling under big double-ringed hexagons and filled hex accents, amber trim',
   texSvg: (() => { let s = '<g fill="none" stroke="#F8EEDB" stroke-width="1.35">';
     for (let row = 0; row < 5; row++) for (let col = 0; col < 12; col++) { const cx = col * 19 + (row % 2 ? 9.5 : 0), cy = row * 8.6 + 1; s += `<path d="${hexPath(cx, cy, 5.4)}"/>`; }
     s += '</g>';
     for (const [x, y] of [[24, 13], [66, 21], [108, 13], [150, 21], [190, 13]]) s += `<path d="${hexPath(x, y, 10)}" fill="none" stroke="#F8E6BD" stroke-width="2.7"/><path d="${hexPath(x, y, 5.8)}" fill="none" stroke="#F8EEDB" stroke-width="1.4"/>`;
     s += `<path d="${hexPath(45, 24, 4.2)}" fill="#F8E6BD"/><path d="${hexPath(171, 25, 4.2)}" fill="#F8E6BD"/>`;
     s += dotsAt([[84, 8], [88, 10.5], [92, 12], [96, 10.5], [100, 8]], 1.2, '#F8EEDB');
     s += dotsAt([[130, 26], [34, 5]], 1.3, '#F8E6BD');
     return s; })() },
 { k: 'blueprint', n: 'Blueprint', field: '#F8F9FB', mid: '#EAF0FB', deep: '#DCE8FC', trim: '#2E6FD8',
   look: 'Pale blue plate: fine map grid under a bold major grid, a dashed route with survey nodes, blue trim',
   texSvg: (() => { let s = '<g stroke="#EAF0FB" stroke-width="1.1"><path d="M12 0 V36 M24 0 V36 M48 0 V36 M60 0 V36 M84 0 V36 M96 0 V36 M120 0 V36 M132 0 V36 M156 0 V36 M168 0 V36 M192 0 V36 M0 6 H200 M0 12 H200 M0 24 H200 M0 30 H200"/></g>';
     s += '<g stroke="#DCE8FC" stroke-width="1.9"><path d="M36 0 V36 M72 0 V36 M108 0 V36 M144 0 V36 M180 0 V36 M0 18 H200"/></g>';
     s += `<path d="M4 27 Q60 23 98 16 T196 7" stroke="#DCE8FC" stroke-width="2.3" stroke-dasharray="5.5 4" fill="none"/>`;
     for (const [x, y] of [[4, 27], [98, 16], [196, 7]]) s += `<circle cx="${x}" cy="${y}" r="3.2" fill="#F8F9FB" stroke="#DCE8FC" stroke-width="2.1"/>`;
     s += '<g stroke="#DCE8FC" stroke-width="1.6"><path d="M69 15 v6 M66 18 h6 M141 21 v6 M138 24 h6 M33 3 v6 M30 6 h6 M177 27 v6 M174 30 h6"/></g>';
     s += '<g stroke="#DCE8FC" stroke-width="1.5"><path d="M12 0 v2.8 M48 0 v2.8 M84 0 v2.8 M120 0 v2.8 M156 0 v2.8 M192 0 v2.8"/></g>';
     return s; })() },
 { k: 'compass', n: 'Compass', field: '#F5FAF9', mid: '#D5F7EE', deep: '#A9F6E3', trim: '#0E7A5F',
   look: 'Pale sea-glass plate: micro-dot ground, three full compass roses with tick rings and star hubs, teal trim',
   texSvg: dotGrid(13, 9, 1.1, '#D5F7EE') + (() => {
     let s = '';
     for (const cx of [40, 116, 184]) {
       s += `<circle cx="${cx}" cy="17" r="10.5" fill="none" stroke="#A9F6E3" stroke-width="2.5"/><circle cx="${cx}" cy="17" r="6.2" fill="none" stroke="#A9F6E3" stroke-width="1.6"/>`;
       s += `<g transform="translate(${cx} 17)" stroke="#A9F6E3" stroke-width="1.5">`;
       for (let i = 0; i < 8; i++) s += `<line x1="0" y1="-11.9" x2="0" y2="-13.9" transform="rotate(${i * 45})"/>`;
       s += '</g>' + star4(cx, 17, 4.6, '#A9F6E3') + `<circle cx="${cx}" cy="17" r="1.4" fill="#F5FAF9"/>`;
     }
     s += `<circle cx="78" cy="9" r="3.4" fill="none" stroke="#D5F7EE" stroke-width="1.5"/><circle cx="152" cy="25" r="3.4" fill="none" stroke="#D5F7EE" stroke-width="1.5"/>`;
     s += dotsAt([[62, 24], [98, 8], [136, 10], [166, 24], [24, 26]], 1.4, '#A9F6E3');
     return s; })() },
 { k: 'tread', n: 'Tire Track', field: '#F8F9FA', mid: '#EDF0F5', deep: '#E2E7F4', trim: '#3B4A6B',
   look: 'Pale gray plate: fine track lines under two rows of bold tread chevrons with valley dots, slate trim',
   texSvg: (() => { let s = '<g stroke="#EDF0F5" stroke-width="1.1"><path d="M0 5.5 H200 M0 11 H200 M0 16.5 H200 M0 22 H200"/></g>';
     const chev = (x, y, w, h, fill, sw) => `<path d="M${x} ${y + h / 2} L${x + w / 2} ${y - h / 2} L${x + w} ${y + h / 2}" stroke="${fill}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
     for (let x = 2; x < 200; x += 34) s += chev(x, 12, 16, 9, '#E2E7F4', 4.6);
     for (let x = 19; x < 200; x += 34) s += chev(x, 23.5, 16, 9, '#E2E7F4', 4.6);
     for (let x = 10; x < 200; x += 34) s += chev(x, 17.8, 13, 7, '#EDF0F5', 2.2);
     s += dotsAt([[27, 26], [61, 26], [95, 26], [129, 26], [163, 26], [197, 26]], 1.5, '#E2E7F4');
     return s; })() },
 { k: 'sakura', n: 'Sakura', field: '#FCF7F9', mid: '#FBECF0', deep: '#FCE0E9', trim: '#E86A92',
   look: 'Pale blush plate: big veined petals drifting over two five-petal blossom clusters, rose trim',
   texSvg: dotsAt([[14, 20], [52, 7], [96, 26], [128, 6], [168, 26], [188, 10]], 1.15, '#FBECF0') +
     `<g fill="#FCE0E9"><ellipse cx="28" cy="13" rx="8.6" ry="5.1" transform="rotate(-30 28 13)"/><ellipse cx="74" cy="24" rx="8.6" ry="5.1" transform="rotate(20 74 24)"/><ellipse cx="118" cy="12" rx="8.6" ry="5.1" transform="rotate(-14 118 12)"/><ellipse cx="146" cy="25" rx="7.4" ry="4.4" transform="rotate(28 146 25)"/><ellipse cx="178" cy="17" rx="8.6" ry="5.1" transform="rotate(-20 178 17)"/><ellipse cx="52" cy="18" rx="7" ry="4.1" transform="rotate(40 52 18)"/><ellipse cx="160" cy="8" rx="7" ry="4.1" transform="rotate(-42 160 8)"/></g>` +
     `<g stroke="#FBECF0" stroke-width="1.2"><path d="M22 16 L34 10.5 M112 14.5 L124 9.8 M172 20 L184 14.5"/></g>` +
     flower(98, 22, 3.4, '#FCE0E9', '#FCF7F9') + flower(136, 7.5, 3, '#FCE0E9', '#FCF7F9') +
     dotsAt([[40, 26], [86, 7], [108, 17], [186, 25]], 1.25, '#FCE0E9') },
 { k: 'tropical', n: 'Tropical', field: '#F7FAF5', mid: '#E6F4DE', deep: '#D3F1C1', trim: '#5FA832',
   look: 'Pale lime plate: four big veined monstera-style leaves over sweeping leaf-stroke arcs, lime-green trim',
   texSvg: dotGrid(13, 9, 1.1, '#E6F4DE') +
     `<g stroke="#E6F4DE" stroke-width="3" fill="none"><path d="M60 27 Q66 15 80 11 M108 27 Q114 15 128 11 M156 27 Q162 15 176 11"/></g>` +
     leaf(26, 15, 23, 10, -32, '#D3F1C1', '#F7FAF5') + leaf(84, 14, 23, 10, -32, '#D3F1C1', '#F7FAF5') +
     leaf(140, 15, 23, 10, -32, '#D3F1C1', '#F7FAF5') + leaf(188, 13, 21, 9, -32, '#D3F1C1', '#F7FAF5') +
     dotsAt([[52, 24], [112, 24], [166, 24], [70, 7], [126, 7]], 1.4, '#D3F1C1') },
 { k: 'winter', n: 'Winter', field: '#F7F9FC', mid: '#E7F1FA', deep: '#D9E9FB', trim: '#54A8FF',
   look: 'Pale ice plate: snowfall dots under four branched snowflakes in varied sizes, ice-blue trim',
   texSvg: dotsAt([[20, 12], [52, 25], [84, 10], [116, 24], [142, 13], [66, 16], [104, 27], [162, 12], [186, 22], [36, 20], [94, 6], [150, 26]], 1.2, '#E7F1FA') +
     flake(34, 17, 7.4, '#D9E9FB', 2) + flake(88, 13, 5.6, '#D9E9FB', 1.9) + flake(138, 20, 6.6, '#D9E9FB', 2) + flake(180, 11, 5, '#D9E9FB', 1.8) +
     flake(62, 24, 3.4, '#E7F1FA', 1.3) + flake(160, 25, 3.4, '#E7F1FA', 1.3) + flake(112, 7, 3.2, '#E7F1FA', 1.3) +
     dotsAt([[48, 7, 1.7], [74, 21, 1.4], [124, 9, 1.8], [152, 16, 1.3], [196, 20, 1.5], [12, 24, 1.4]], (x, y, r) => r, '#D9E9FB') +
     star4(100, 24, 2.4, '#E7F1FA') + star4(28, 26, 2.2, '#E7F1FA') },
 { k: 'desert', n: 'Desert', field: '#FBF8F7', mid: '#FAEDE7', deep: '#FBE3D5', trim: '#E07840',
   look: 'Pale sand plate: two bold dune lines, a rayed sun, a cactus silhouette at the right edge, terracotta trim',
   texSvg: `<g stroke="#FAEDE7" stroke-width="1.2" fill="none"><path d="M0 7 Q40 4.5 80 7 T156 6.5 T232 7 M0 13 Q40 10.5 80 13 T156 12.5 T232 13"/></g>` +
     waveRow(19, 5.4, 52, '#FBE3D5', 4.2) + waveRow(25.5, 5.4, 52, '#FBE3D5', 4.2) +
     `<circle cx="34" cy="9.5" r="5.2" fill="#FBE3D5"/>` +
     `<g stroke="#FAEDE7" stroke-width="1.6" stroke-linecap="round"><path d="M34 1.8 V3.6 M41.5 3.8 L40.2 5.2 M26.5 3.8 L27.8 5.2 M42.8 9.5 H41 M25.2 9.5 H27"/></g>` +
     `<g fill="#FBE3D5"><rect x="181" y="14" width="5" height="14" rx="2.5"/><rect x="176.5" y="18" width="4" height="7" rx="2"/><rect x="176.5" y="16.5" width="6.5" height="3.4" rx="1.7"/><rect x="186.5" y="15.5" width="4" height="8" rx="2"/><rect x="184" y="15.5" width="6.5" height="3.4" rx="1.7"/></g>` +
     dotsAt([[16, 24], [58, 12], [96, 23], [130, 11], [158, 22]], 1.3, '#FBE3D5') },
 { k: 'carnival', n: 'Carnival', field: '#FAF9FC', mid: '#F2EDFB', deep: '#ECE4FC', trim: '#8B5CF6',
   look: 'Pale lavender plate: a confetti storm — big dots, rotated streamers, tiny stars and a squiggle, purple trim',
   texSvg: (() => { let s = `<path d="M-4 20 Q26 12 56 19 T116 18 T176 19 T226 17" stroke="#F2EDFB" stroke-width="2.2" fill="none"/>`;
     const tick = (x, y, w, h, rot, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" transform="rotate(${rot} ${x} ${y})" fill="${fill}"/>`;
     const midTicks = [[14, 8, 30], [38, 24, 80], [64, 10, 10], [88, 26, 55], [112, 7, 100], [136, 22, 25], [160, 9, 70], [184, 25, 40], [52, 16, 120], [100, 15, 150], [148, 16, 95], [176, 15, 15]];
     for (const [x, y, r] of midTicks) s += tick(x, y, 4.4, 1.7, r, '#F2EDFB');
     s += dotsAt([[24, 24, 3.1], [60, 11, 2.8], [96, 25, 3.2], [130, 12, 2.9], [44, 16, 2.6], [114, 18, 3], [150, 22, 2.7], [170, 13, 3.1], [188, 24, 2.8], [78, 20, 2.5]], (x, y, r) => r, '#ECE4FC');
     const deepTicks = [[30, 18, 45], [74, 24, 110], [104, 10, 70], [142, 26, 20], [168, 20, 130], [192, 10, 55], [56, 26, 85], [122, 24, 160]];
     for (const [x, y, r] of deepTicks) s += tick(x, y, 6.4, 2.3, r, '#ECE4FC');
     s += star4(48, 7, 2.8, '#ECE4FC') + star4(158, 7.5, 2.8, '#ECE4FC') + star4(108, 26.5, 2.6, '#ECE4FC');
     s += dotsAt([[18, 15], [84, 6], [196, 17], [66, 21]], 1.5, '#F2EDFB');
     return s; })() },
 { k: 'marble', n: 'Marble', field: '#FBFBFD', mid: '#EDF0F5', deep: '#E2E8F6', trim: '#9AA7C7',
   look: 'White plate: broad soft swirls under two branching marble veins with fine offshoots, gray-violet trim',
   texSvg: `<g stroke="#EDF0F5" stroke-width="5.5" fill="none"><path d="M-4 11 Q30 5 58 13 T120 11 T182 12 M10 27 Q44 21 76 28 T150 26 T198 27"/></g>` +
     `<g stroke="#E2E8F6" fill="none" stroke-linecap="round"><path d="M-4 13 Q30 7 58 15 T120 13 T182 14" stroke-width="2.9"/><path d="M12 25 Q44 19.5 74 26 T148 24.5" stroke-width="2.6"/><path d="M58 15 Q66 20 64 25" stroke-width="1.5"/><path d="M120 13 Q128 18 127 23.5" stroke-width="1.5"/><path d="M86 14.2 Q92 10.5 100 10" stroke-width="1.4"/></g>` +
     `<path d="M168 8 a5.5 5.5 0 1 1 -5.5 5.5 a4 4 0 1 0 4 -4" stroke="#E2E8F6" stroke-width="1.7" fill="none"/>` +
     dotsAt([[44, 10], [104, 20], [150, 16], [24, 22]], 1.25, '#E2E8F6') },
 { k: 'wood', n: 'Wooden', field: '#FAF8F7', mid: '#F5EFE8', deep: '#F3E6D7', trim: '#B07B45',
   look: 'Pale oak plate: dense grain lines, two nailed plank seams and a growth-ring knot, brown trim',
   texSvg: `<g stroke="#F5EFE8" stroke-width="1.3" fill="none"><path d="M0 6.5 Q40 4 80 6.5 T156 5.5 T232 6.5 M0 14.5 Q40 12 80 14.5 T156 13.5 T232 14.5 M0 22.5 Q40 20 80 22.5 T156 21.5 T232 22.5"/></g>` +
     `<g stroke="#F3E6D7" stroke-width="2.5" fill="none"><path d="M0 10.5 Q40 8 80 10.5 T156 9.5 T232 10.5 M0 18.5 Q40 16 80 18.5 T156 17.5 T232 18.5 M0 26 Q40 23.5 80 26 T156 25 T232 26"/></g>` +
     `<g stroke="#F3E6D7" stroke-width="2"><path d="M82 0 V36 M158 0 V36"/></g>` +
     dotsAt([[82, 7], [82, 26], [158, 7], [158, 26]], 1.3, '#FAF8F7') +
     `<ellipse cx="122" cy="14.5" rx="6" ry="3.6" fill="none" stroke="#F3E6D7" stroke-width="2"/><ellipse cx="122" cy="14.5" rx="9.5" ry="5.5" fill="none" stroke="#F5EFE8" stroke-width="1.4"/><circle cx="122" cy="14.5" r="1.3" fill="#F3E6D7"/>` +
     `<g stroke="#F5EFE8" stroke-width="1.1" fill="none"><path d="M0 3 Q40 1.5 80 3 T156 2.5 T232 3"/></g>` },
];
for (const b of BANNERS) { b.p = 500; b.svg = plate(b); b.zone = [b.field, b.mid, b.deep]; }

// ---- the completion banner: the family rectangle, prize treatment ----
// REVISION 3 (J, Dec 30, 2026, 11:27 AM PT): "make prism aurora more
// rectangular." Through revisions 1-2 Aurora was a wavy ribbon with a
// swallowtail — the odd silhouette out, and it read slimmer than the
// plates (named as a flaw since v1). Now Aurora takes the family's
// exact rectangle (200x36, rx=10, no perimeter stroke, no end cap) and
// keeps everything that makes it the prize INSIDE that frame: aurora
// ribbons flow corner to corner along the top and bottom edges — the
// top ribbon is thick at the top-left corner and tapers to the
// top-right, the bottom ribbon is thin at the bottom-left and thick at
// the bottom-right — metallic gold braid traces both inner edges, a
// luminous PEARL field sits between the braids where the name prints,
// and the soft aurora glow and sparkles stay. The pearl stops are the
// audited name zone; the ribbons and braids stay out of the glyph band
// by geometry (top inner edge never below y=10.3, bottom inner edge
// never above y=25.5; glyph cap tops ~12, bodies to ~24 — the same
// discipline the ribbon version used, with a wider bottom margin).
const AURORA_STOPS = ['#7B2FF7', '#E14FE0', '#FF7A59', '#F5B82E', '#00B39B', '#2EA8FF'];
const PEARL_STOPS = ['#FFF8E9', '#FDEBF7', '#E4F8EF', '#E9F1FF', '#FFF3D9'];
const auroraSvg =
 `<defs><linearGradient id="aurG" x1="0" y1="0" x2="1" y2="0">${AURORA_STOPS.map((s, i) => `<stop offset="${(i / (AURORA_STOPS.length - 1)).toFixed(2)}" stop-color="${s}"/>`).join('')}</linearGradient>` +
 `<linearGradient id="pearlG" x1="0" y1="0" x2="1" y2="0">${PEARL_STOPS.map((s, i) => `<stop offset="${(i / (PEARL_STOPS.length - 1)).toFixed(2)}" stop-color="${s}"/>`).join('')}</linearGradient>` +
 `<linearGradient id="goldB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b3"/><stop offset=".45" stop-color="#f5b82e"/><stop offset=".75" stop-color="#c07f10"/><stop offset="1" stop-color="#ffd94d"/></linearGradient>` +
 `<filter id="aurBlur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3.2"/></filter>` +
 `<clipPath id="aurClip"><rect x="0" y="0" width="200" height="36" rx="10"/></clipPath></defs>` +
 // soft aurora glow bleeding a few px around the plate's edges
 `<rect x="5" y="5" width="190" height="26" rx="10" fill="url(#aurG)" opacity=".38" filter="url(#aurBlur)"/>` +
 // the rectangle itself: the family's exact footprint and corners
 `<rect x="0" y="0" width="200" height="36" rx="10" fill="url(#pearlG)"/>` +
 `<g clip-path="url(#aurClip)">` +
 // a soft diagonal sheen across the pearl (white — lightens only,
 // so it can only raise contrast; it is not part of the audited zone)
 `<rect x="-30" y="-32" width="96" height="104" fill="#ffffff" opacity=".14" transform="rotate(24 100 18)"/>` +
 // top ribbon: thick at the top-left corner, tapering to the top-right
 `<path d="M0 0 H200 V4.1 Q188 4 175 4.2 Q150 4.8 120 6.2 Q90 8 60 9.4 Q30 10.8 0 10.3 Z" fill="url(#aurG)" opacity=".92"/>` +
 // bottom ribbon: thin at the bottom-left, thick at the bottom-right
 `<path d="M0 36 V31.2 Q30 30.6 60 29.2 Q90 27.9 120 26.7 Q150 25.9 175 25.6 Q188 25.5 200 25.7 V36 Z" fill="url(#aurG)" opacity=".92"/>` +
 // shimmer strands weaving through the ribbons
 `<path d="M-2 6 Q50 8.5 100 5 Q150 2.5 202 2" stroke="#ffffff" stroke-width="1.6" fill="none" opacity=".3"/>` +
 `<path d="M-2 33.5 Q50 32 100 29.8 Q150 27.8 202 27.4" stroke="#ffffff" stroke-width="1.6" fill="none" opacity=".3"/>` +
 // gold braid tracing both inner edges, corner to corner (the braid
 // paths are the ribbons' inner-edge curves, traced exactly)
 `<path d="M0 10.3 Q30 10.8 60 9.4 Q90 8 120 6.2 Q150 4.8 175 4.2 Q188 4 200 4.1" stroke="url(#goldB)" stroke-width="1.5" fill="none"/>` +
 `<path d="M0 31.2 Q30 30.6 60 29.2 Q90 27.9 120 26.7 Q150 25.9 175 25.6 Q188 25.5 200 25.7" stroke="url(#goldB)" stroke-width="1.5" fill="none"/>` +
 // sparkles: inside the ribbons, plus one on the pearl at the far
 // right (white on pearl measures 5.65:1 vs the binding ink — safe)
 star4(30, 5, 2.6, '#ffffff') + star4(96, 4, 2.2, '#ffffff') + star4(152, 2.6, 1.8, '#ffffff') +
 star4(58, 32.6, 2.4, '#ffffff') + star4(138, 30.2, 2.6, '#ffffff') + star4(184, 30.6, 2.2, '#ffffff') +
 star4(192, 14.5, 2, '#ffffff') +
 dotsAt([[70, 3.4], [120, 29], [24, 33], [168, 3]], .85, '#ffffff') +
 `</g>`;
const COLLECTION = { k: 'aurora', n: 'Prism Aurora', unlock: 'Own all 20 banners', svg: auroraSvg, zone: PEARL_STOPS.slice() };

function fullSvg(b, w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 36"${w ? ` width="${w}" height="${h || Math.round(w * 36 / 200)}"` : ''}>${b.svg}</svg>`;
}
const m={};for(const b of BANNERS)m[b.k]=fullSvg(b);
m.aurora=fullSvg(COLLECTION);
for(const k in m)m[k]=m[k].replace('xmlns="http://www.w3.org/2000/svg" ','').replace('<svg ','<svg preserveAspectRatio="none" ');
return m})();
const BANNERS=[{k:'stripe',n:'Racing Stripe',p:500},{k:'laurel',n:'Laurel',p:500},{k:'checker',n:'Checkered',p:500},{k:'wave',n:'Ocean Wave',p:500},{k:'peaks',n:'Mountain',p:500},{k:'stars',n:'Starfield',p:500},{k:'sunset',n:'Sunset',p:500},{k:'meadow',n:'Meadow',p:500},{k:'candy',n:'Candy',p:500},{k:'honey',n:'Honeycomb',p:500},{k:'blueprint',n:'Blueprint',p:500},{k:'compass',n:'Compass',p:500},{k:'tread',n:'Tire Track',p:500},{k:'sakura',n:'Sakura',p:500},{k:'tropical',n:'Tropical',p:500},{k:'winter',n:'Winter',p:500},{k:'desert',n:'Desert',p:500},{k:'carnival',n:'Carnival',p:500},{k:'marble',n:'Marble',p:500},{k:'wood',n:'Wooden',p:500}];
const BANNER_KEYS=BANNERS.map(b=>b.k);
const BANNER_PRICE=500;
function bannerOf(k){if(k==='aurora')return{k:'aurora',n:'Prism Aurora',p:0};return BANNERS.find(b=>b.k===k)||null}
function bannerOk(k){return typeof k==='string'&&(k==='aurora'||BANNERS.some(b=>b.k===k))}
function flairBannerComplete(){return BANNER_KEYS.every(k=>save.flair.banners.includes(k))}
function flairBannerOwns(k){return k==='aurora'?flairBannerComplete():save.flair.banners.includes(k)}
function flairBannerEqKey(){const k=save.flair&&save.flair.bannerEq;return k&&bannerOk(k)&&flairBannerOwns(k)?k:null}
function bannerSample(k){const nm=(save.lbName||'Your name').replace(/</g,'&lt;');const ck=flairColorEqKey();
 return `<span class="bnrpv">${BANNER_SVG[k]||''}<span class="bnrname" style="${ck?colorNameStyle(ck,false):'color:#173a5e'}">${nm}</span></span>`}
function bannerCard(k){const b=bannerOf(k);if(!b)return'';
 const eq=flairBannerEqKey()===k,own=flairBannerOwns(k),locked=k==='aurora'&&!own;
 const btn=locked?`<button disabled class="need lockb">Own all 20 banners</button>`
  :eq?`<button data-a="neq:${k}" class="eqd">Using</button>`
  :own?`<button data-a="neq:${k}" class="eq">Use</button>`
  :priceBtn('banner:'+k,BANNER_PRICE);
 return `<div class="bdcard${eq?' on':''}${locked?' locked':''}"><span class="bicon">${bannerSample(k)}${locked?'<i class="lockchip">\u{1F512}</i>':''}</span><b class="bname">${b.n}</b>${btn}</div>`}

function dealToday(){const day=dayKey();if(!save.deal||save.deal.day!==day||(save.deal.t==='look'&&save.deal.cat==='theme')){
  const pool=[];for(const b of BOOST)if(save.max>=b.lv)pool.push({t:'pack',k:b.k});for(const cat in LOOKS)for(const it of LOOKS[cat].items)if(it.p&&cat!=='exhaust'&&!owns(cat,it.k)&&(cat!=='hat'||LEGACY_HATS.has(it.k))&&(cat!=='style'||LEGACY_STYLES.has(it.k)))pool.push({t:'look',cat,k:it.k});
  if(!pool.length)pool.push({t:'pack',k:'mix'});let h=0;for(const ch of day)h=(h*31+ch.charCodeAt(0))>>>0;save.deal={day,...pool[h%pool.length],sold:0};persist()}
 return save.deal}
function dealInfo(d){if(d.t==='pack'){const full=SHOP_BOOST[d.k].one*3;return{name:`3 ${boostName(d.k)} boosters`,full,price:Math.round(full*(1-DEAL_OFF)/5)*5,icon:tile(d.k)}}
 const it=lookOf(d.cat,d.k);return{name:it.n+' ('+LOOKS[d.cat].title.toLowerCase().replace(/s$/,'')+')',full:it.p,price:Math.round(it.p*(1-DEAL_OFF)/5)*5,icon:prevImg(d.cat,d.k)}}
const msToMidnight=()=>{const n=new Date(),m=new Date(n);m.setHours(24,0,0,0);return m-n};
function priceBtn(a,cost,label,cls){const short=cost-save.coins;return short>0?`<button data-a="${a}" disabled class="need${cls?' '+cls:''}"><span class="coin"></span>${cost}${label?'<i>'+label+'</i>':''}</button>`:`<button data-a="${a}"${cls?` class="${cls}"`:''}><span class="coin"></span>${cost}${label?'<i>'+label+'</i>':''}</button>`}
let shopTab='boost',shopFrom='hud',lookCat='style',flairCat='badges',attireGroup='all',attirePreview=null,stylePreview=null,exhaustPreview=null;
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
 else if(shopTab==='looks'){body+=`<div class="chips">${Object.keys(LOOKS).map(c=>`<button data-a="cat:${c}" class="${lookCat===c?'on':''}" aria-pressed="${lookCat===c}">${LOOKS[c].short}</button>`).join('')}</div>`;
  const card=it=>{const o=owns(lookCat,it.k),on=save.eq[lookCat]===it.k,preview=['hat','style','exhaust'].includes(lookCat),sel=lookCat==='hat'?attirePreview===it.k:lookCat==='style'?stylePreview===it.k:lookCat==='exhaust'&&exhaustPreview===it.k;
   return `<div class="lcard${on?' on':''}${sel?' attireSelected':''}">${preview?`<button class="attireArt" data-a="${lookCat==='hat'?'attire':lookCat}-preview:${it.k}" aria-label="Preview ${it.n}" aria-pressed="${sel}">${prevImg(lookCat,it.k)}</button>`:prevImg(lookCat,it.k)}<b>${it.n}</b>${on?'<button disabled class="eqd">Using</button>':o?`<button data-a="eq:${lookCat}:${it.k}" class="eq">Use</button>`:priceBtn(`look:${lookCat}:${it.k}`,it.p)}</div>`};
  if(lookCat==='hat'){const it=lookOf('hat',attirePreview)||lookOf('hat',save.eq.hat)||LOOKS.hat.items[0];attirePreview=it.k;
   body+=`<div class="attireHero"><div><b>${it.n}</b><small> Crowd preview</small></div><img width="316" height="55" src="${previewRiders(it.k,true)}" alt="Preview of riders in their original colors"><small>Tap any look to preview. One item at a time.</small></div><div class="chips attireFilters">${[['all','All attire'],['hat','Hats'],['wear','Accessories']].map(([k,n])=>`<button data-a="attire-group:${k}" class="${attireGroup===k?'on':''}" aria-pressed="${attireGroup===k}">${n}</button>`).join('')}</div>`;
   for(const [kind,title] of [['hat','Hats & headwear'],['wear','Clothing & accessories']])if(attireGroup==='all'||attireGroup===kind)body+=`<h3>${title}</h3><div class="lgrid attireGrid">${LOOKS.hat.items.filter(i=>ATTIRE_HATS.has(i.k)===(kind==='hat')).map(card).join('')}</div>`
  }else if(lookCat==='style'){const it=lookOf('style',stylePreview)||lookOf('style',save.eq.style)||LOOKS.style.items[0];stylePreview=it.k;
   body+=`<div class="attireHero styleHero"><div><b>${it.n}</b><small> Vehicle preview</small></div><img width="336" height="78" src="${previewVehicle(it.k,true)}" alt="Standard, Split Car and bus retaining their original colors and arrows"><small>Tap any style to preview. Match colors as usual.</small></div>`;
   for(const [kind,title] of [['pattern','Signature patterns'],['trim','Premium finishes'],['tour','Touring details']])body+=`<h3>${title}</h3><div class="lgrid attireGrid styleGrid">${LOOKS.style.items.filter(i=>i.group===kind).map(card).join('')}</div>`
  }else if(lookCat==='exhaust'){
   const it=lookOf('exhaust',exhaustPreview)||lookOf('exhaust',save.eq.exhaust)||LOOKS.exhaust.items[0];exhaustPreview=it.k;
   body+=`<div class="attireHero exhaustHero"><div><b>${it.n}</b><small>Driving preview</small></div><canvas id="exhaustDemo" width="672" height="176" role="img" aria-label="${it.n} behind a moving vehicle"></canvas><small>${it.d} · ${motionStill()?'Static preview (motion off)':'Tap any effect to preview'}</small></div>`;
   for(const [kind,title] of [['smoke','Smoke & vapor'],['element','Elemental effects'],['special','Special effects']])body+=`<h3>${title}</h3><div class="lgrid attireGrid exhaustGrid">${LOOKS.exhaust.items.filter(i=>i.group===kind).map(card).join('')}</div>`;
   body+='<p class="fine">Motion effects must be on in play. The gold limousine keeps its signature trail.</p>';
  }else body+='<div class="lgrid">'+LOOKS[lookCat].items.map(card).join('')+'</div>'
 }
 else if(shopTab==='flair'){body+=`<div class="chips">${[['badges','Badges'],['colors','Colors'],['banners','Banners'],['borders','Frames']].map(([k,n])=>`<button data-a="fcat:${k}" class="${flairCat===k?'on':''}" aria-pressed="${flairCat===k}">${n}</button>`).join('')}</div>`;
  if(flairCat==='borders'){for(const group of Object.keys(FRAME_SETS))body+='<h3>'+group+'</h3><div class="frameGrid">'+RANK_BORDERS.filter(b=>b.group===group).map(borderCard).join('')+'</div>';
   body+=`<h3>Collection reward <small>${frameCount()} of ${RANK_BORDERS.length}${frameComplete()?' · Unlocked':''}</small></h3>`+borderCard(HALO)}

  else if(flairCat==='colors'){const n=save.flair.colors.length;
   body+=`<h3>Colors <small>${n} of 13 · your name on Ranks</small></h3><div class="bdgrid">`+COLOR_KEYS.map(colorCard).join('')+colorCard('prism')+'</div>'}
  else if(flairCat==='banners'){const n=save.flair.banners.length;
   body+=`<h3>Banners <small>${n} of 20 · behind your name on Ranks</small></h3><div class="bdgrid bngrid">`+BANNER_KEYS.map(bannerCard).join('')+bannerCard('aurora')+'</div>'}
  else{const n=save.flair.badges.length;
   body+=`<h3>Badges <small>${n} of 20 · beside your name on Ranks</small></h3><div class="bdgrid">`+BADGE_KEYS.map(badgeCard).join('')+badgeCard('prism')+'</div>'}}
 else{const refunded=lawnCredit(lawnKeys(save.lawnRefunded));if(refunded)body+=`<div class="attireHero"><div><b>Lawns retired</b><small>Refund completed</small></div><small>${refunded} coins credited for previously purchased lawns.</small></div>`;body+=`<h3>Boosters</h3><div class="have4">${BOOST.map(b=>`<span>${tile(b.k,'sm')}<b>${save.ch[b.k]||0}</b><small>${b.name}</small></span>`).join('')}</div>`;
  const fb=save.flair.badges;body+=`<h3>Badges <small>${fb.length} of 20${flairComplete()?' · Prism Star unlocked':''}</small></h3>`+(fb.length||flairComplete()?`<div class="bdgrid">`+fb.map(badgeCard).join('')+(flairComplete()?badgeCard('prism'):'')+'</div>':'<p class="fine">No badges yet. Find them in the Flair tab.</p>');
  const frames=RANK_BORDERS.filter(b=>(save.flair.borders||[]).includes(b.key));
  if(frameComplete())frames.push(HALO);
  if(frames.length)body+='<h3>Frames</h3><div class="frameGrid">'+frames.map(borderCard).join('')+'</div>';
  const fc=save.flair.colors;body+=`<h3>Colors <small>${fc.length} of 13${flairColorComplete()?' · Prism unlocked':''}</small></h3>`+(fc.length||flairColorComplete()?`<div class="bdgrid">`+fc.map(colorCard).join('')+(flairColorComplete()?colorCard('prism'):'')+'</div>':'<p class="fine">No colors yet. Find them in the Flair tab.</p>');
  const fn=save.flair.banners;body+=`<h3>Banners <small>${fn.length} of 20${flairBannerComplete()?' · Prism Aurora unlocked':''}</small></h3>`+(fn.length||flairBannerComplete()?`<div class="bdgrid bngrid">`+fn.map(bannerCard).join('')+(flairBannerComplete()?bannerCard('aurora'):'')+'</div>':'<p class="fine">No banners yet. Find them in the Flair tab.</p>');
  for(const cat in LOOKS){const mine=LOOKS[cat].items.filter(it=>owns(cat,it.k));body+=`<h3>${LOOKS[cat].title} <small>${mine.length} of ${LOOKS[cat].items.length}</small></h3><div class="lgrid">`;
   for(const it of mine){const on=save.eq[cat]===it.k;body+=`<div class="lcard${on?' on':''}">${prevImg(cat,it.k)}<b>${it.n}</b>${on?'<button disabled class="eqd">Using</button>':`<button data-a="eq:${cat}:${it.k}" class="eq">Use</button>`}</div>`}
   body+='</div>'}}
 const tabs=[['boost','Boosters'],['looks','Looks'],['flair','Flair'],['mine','Owned']].map(([k,n])=>`<button data-a="tab:${k}" class="${shopTab===k?'on':''}" aria-pressed="${shopTab===k}">${n}</button>`).join('');
 modal(`<div class="shead"><h2>Shop</h2><span class="bal"><span class="coin"></span><span class="baln">${save.coins}</span></span></div><div class="shop">${body}<p class="fine">Coins come only from playing. No real money.</p></div><div class="tabs">${tabs}</div>${bbFoot('close','\u2039 Back','splay',shopFrom==='title'?'\u25B6 Play level '+frontierLevel():'\u25B6 Resume')}`,shopAct,'shopc');
 const nl=$('mcard').querySelector('.shop');if(nl&&keep){nl.style.scrollBehavior='auto';nl.scrollTop=keep;nl.style.scrollBehavior=''}if(shopTab==='looks'&&lookCat==='exhaust')drawExhaustDemo(true)}
function shopAct(a){if(a==='splay'){closeModal();if(shopFrom==='title'){$('title').hidden=true;begin()}else state='play';return}
 if(a==='close'){closeModal();if(shopFrom==='pause')pauseMenu();else if(shopFrom==='title')$('title').hidden=false;else state=lv?'play':state;return}
 if(a.startsWith('tab:')){anaQueue(0,'shop_view',a.slice(4),0,0,{id:1});const nl=$('mcard').querySelector('.shop');if(nl)nl.scrollTop=0;shopMenu(a.slice(4));return}
 if(a.startsWith('exhaust-preview:')){const k=a.slice(16);if(lookOf('exhaust',k)){exhaustPreview=k;shopMenu()}return}
 if(a.startsWith('style-preview:')){const k=a.slice(14);if(lookOf('style',k)){stylePreview=k;shopMenu()}return}
 if(a.startsWith('attire-preview:')){const k=a.slice(15);if(lookOf('hat',k)){attirePreview=k;shopMenu()}return}
 if(a.startsWith('attire-group:')){const k=a.slice(13);if(['all','hat','wear'].includes(k)){attireGroup=k;shopMenu()}return}
 if(a.startsWith('cat:')){const cat=a.slice(4);if(!lookOf(cat,LOOKS[cat]?.free))return;lookCat=cat;if(lookCat==='hat')attirePreview=save.eq.hat;else if(lookCat==='style')stylePreview=save.eq.style;else if(lookCat==='exhaust')exhaustPreview=save.eq.exhaust;anaQueue(0,'shop_view','cat:'+lookCat,0,0,{id:1});shopMenu();return}
 if(a.startsWith('fcat:')){flairCat=a.slice(5);anaQueue(0,'shop_view','fcat:'+flairCat,0,0,{id:1});shopMenu();return}
 if(a.startsWith('eq:')){const[,cat,k]=a.split(':');if(!lookOf(cat,k)||!owns(cat,k))return;equip(cat,k);toast(lookOf(cat,k).n+' is on',1400);shopMenu();return}
 if(a.startsWith('beq:')){const k=a.slice(4);if(flairEqKey()===k){save.flair.badgeEq=null;toast('Badge off',1200)}
  else if(flairOwns(k)&&badgeOk(k)){save.flair.badgeEq=k;toast(badgeOf(k).n+' is on',1400)}else return;
  persist();leaderSoon();try{flairBadgeSync()}catch(e){}shopMenu();return}
 if(a.startsWith('bequip:')){const k=a.slice(7);if(!frameOwned(k))return;
  save.flair.borderEq=borderKey()===k?null:k;persist();syncBorder();shopMenu();return}
 if(a.startsWith('ceq:')){const k=a.slice(4);if(flairColorEqKey()===k){save.flair.colorEq=null;toast('Color off',1200)}
  else if(flairColorOwns(k)&&colorOk(k)){save.flair.colorEq=k;toast(colorOf(k).n+' is on',1400)}else return;
  persist();leaderSoon();try{flairColorSync()}catch(e){}shopMenu();return}
 if(a.startsWith('neq:')){const k=a.slice(4),prev=flairBannerEqKey();if(prev===k){save.flair.bannerEq=null;toast('Banner off',1200)}
  else if(flairBannerOwns(k)&&bannerOk(k)){save.flair.bannerEq=k;toast(bannerOf(k).n+' is on',1400)}else return;
  persist();leaderSoon();try{flairBannerSync()}catch(e){}flairEqRefresh('banner',k,prev);return}
 const it=buyItem(a);if(!it)return;doBuy(it)} 
function buyItem(a){if(a==='deal'){const d=dealToday();if(d.sold||(d.t==='look'&&owns(d.cat,d.k)))return null;const di=dealInfo(d);return{a,name:di.name,cost:di.price}}
 if(a==='starter')return save.starter?null:{a,name:'the starter bundle',cost:STARTER.price};
 const[t,x,y]=a.split(':');if(t==='one')return{a,name:'1 '+boostName(x)+' booster',cost:SHOP_BOOST[x].one};if(t==='pack')return{a,name:'3 '+boostName(x)+' boosters',cost:SHOP_BOOST[x].pack};
 if(t==='look'){const it=lookOf(x,y);if(!it||owns(x,y)||!it.p)return null;return{a,name:it.n,cost:it.p}}
 if(t==='badge'){if(flairOwns(x))return null;const b=badgeOf(x);return b&&b.p?{a,name:b.n+' badge',cost:b.p}:null}
 if(t==='border'){const b=RANK_BORDERS.find(it=>it.key===x);return b&&!frameOwned(x)?{a,name:b.name+' border',cost:b.price}:null}
 if(t==='color'){if(flairColorOwns(x))return null;const c=colorOf(x);return c&&c.k!=='prism'?{a,name:c.n+' color',cost:COLOR_PRICE}:null}
 if(t==='banner'){if(flairBannerOwns(x))return null;const b=bannerOf(x);return b&&b.p?{a,name:b.n+' banner',cost:b.p}:null}return null}
function doBuy(it){if(save.coins<it.cost){toast(`You need ${it.cost-save.coins} more coins`,1600);shopMenu();return}
 const a=it.a;let msg='';const balBefore=save.coins;save.coins-=it.cost;
 const spendKey=a==='deal'?'shop:deal':a==='starter'?'shop:starter':a.startsWith('one:')?'shop:one:'+a.slice(4):a.startsWith('pack:')?'shop:pack:'+a.slice(5):a.startsWith('look:')?'shop:look:'+a.slice(5):a.startsWith('badge:')?'flair:badge:'+a.slice(6):a.startsWith('color:')?'flair:color:'+a.slice(6):a.startsWith('border:')?'flair:border:'+a.slice(7):a.startsWith('banner:')?'flair:banner:'+a.slice(7):'shop:'+a;
 anaEco(0,'coin_spend',spendKey,it.cost);
 if(a==='deal'){const d=save.deal;d.sold=1;if(d.t==='pack')save.ch[d.k]=(save.ch[d.k]||0)+3;else{save.own[d.cat].push(d.k);equip(d.cat,d.k,1)}msg='Deal bought: '+it.name}
 else if(a==='starter'){save.starter=1;for(const k of['lift','spot','pull','mix'])save.ch[k]=(save.ch[k]||0)+1;msg='Starter bundle added to your boosters'}
 else{const[t,x,y]=a.split(':');if(t==='one'||t==='pack'){save.ch[x]=(save.ch[x]||0)+(t==='one'?1:3);msg=`+${t==='one'?1:3} ${boostName(x)}`}
  else if(t==='badge'){save.flair.badges.push(x);save.flair.badgeEq=x;leaderSoon();try{flairBadgeSync()}catch(e){}msg=badgeOf(x).n+' is yours, and it is on';if(flairComplete())msg+=' · Prism Star unlocked!'}
  else if(t==='border'){(save.flair.borders??=[]).push(x);save.flair.borderEq=x;syncBorder();msg=frameComplete()?'Prism Halo unlocked!':borderOf(x).name+' equipped'}
  else if(t==='color'){save.flair.colors.push(x);save.flair.colorEq=x;leaderSoon();try{flairColorSync()}catch(e){}msg=colorOf(x).n+' is yours, and it is on';if(flairColorComplete())msg+=' · Prism unlocked!'}
  else if(t==='banner'){save.flair.banners.push(x);save.flair.bannerEq=x;leaderSoon();try{flairBannerSync()}catch(e){}msg=bannerOf(x).n+' is yours, and it is on';if(flairBannerComplete())msg+=' · Prism Aurora unlocked!'}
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
function equip(cat,k,quiet){if(!lookOf(cat,k)||!owns(cat,k))return;save.eq[cat]=k;if(cat==='exhaust'){save.exhaustSeq=Math.min(Number.MAX_SAFE_INTEGER,(+save.exhaustSeq||0)+1);exhaustPreview=k;fx=fx.filter(f=>f.k!=='puff'&&!f.gold)}persist();if(cat==='hat'){attirePreview=k;buildSprites()}if(cat==='style')stylePreview=k;}
// Deliver pending refund notices on the first safe Home frame, or before
// an explicit Play/Shop/Pause entry. Never interrupt a running puzzle or
// replace a recovery notice; acknowledgements do not change the coin ledger.
let lawnNoticeNext=0;
function maybeLawnRefund(now=performance.now(),after=null){
 const entering=typeof after==='function';
 if(document.hidden||(typeof recoverShown!=='undefined'&&recoverShown))return false;
 if(!entering&&(now<lawnNoticeNext||state!=='title'||$('title').hidden||!$('modal').hidden))return false;
 if(entering&&state!=='title'&&state!=='paused')return false;
 if(entering&&!$('modal').hidden&&String($('mcard').className||'').includes('lawnrefundc'))return true;
 let pending=lawnKeys(save.lawnRefunded).filter(k=>!lawnKeys(save.lawnRefundSeen).includes(k));
 if(!pending.length)return false;
 lawnNoticeNext=now+700;
 // The refund ledger already travels with the balance. A failed redundant
 // local write must not suppress a valid pending receipt, e.g. on app resume.
 try{writeSave()}catch(e){}
 pending=lawnKeys(save.lawnRefunded).filter(k=>!lawnKeys(save.lawnRefundSeen).includes(k));
 if(!pending.length)return false;
 const amt=lawnCredit(pending),labels={autumn:'Autumn',candy:'Candy',snow:'Snowfield'};
 modal(`<div class="lawnRefundTitle"><span class="coin" aria-hidden="true"></span><h2>A little thank-you!</h2></div><div class="lawnRefundAmount">+${amt} <small>coins refunded</small></div><p>We've brought new Styles, Attire and Exhausts to the Shop. Lawns has been retired, so we've refunded your previous lawn purchases.</p><p class="lawnRefundItems">${pending.map(k=>labels[k]).join(' · ')}</p><button class="big green" data-a="lawn-refund-ok">Got it!</button>`,a=>{
  if(a!=='lawn-refund-ok')return;
  save.lawnRefundSeen=Object.keys(LAWN_REFUNDS).filter(k=>pending.includes(k)||lawnKeys(save.lawnRefundSeen).includes(k));
  persist();closeModal();if(entering)after()
 },'lawnrefundc');return true
}
function openShop(from,tab){if(maybeLawnRefund(performance.now(),()=>openShop(from,tab)))return;shopFrom=from||'hud';anaQueue(0,'shop_open',tab||shopTab,0,0,{id:1});shopMenu(tab||shopTab)}
{const sb=$('shopBtn');if(sb)sb.onclick=()=>{ensureAudio();sfx('ui');if(state!=='play')return;state='paused';openShop('hud')}} 


let setFrom='hud';
const SET_CATS={music:'#7c3aed',sound:'#38bdf8',vib:'#f472b6',g3:'#93c5fd',fx:'#a3e635',wx:'#67e8f9',sym:'#c084fc',goals:'#f97316',name:'#fda4af',backup:'#0d9488',lead:'#eab308',news:'#ec4899',how:'#06b6c4'}; 
function swRow(a,icon,name,sub,on,cat){return `<div class="setr"><span class="si" style="--sc:${SET_CATS[cat]||'#ffc94d'}">${uiIcon(cat==='vib'?'vibration':cat)}</span><span class="st"><b>${name}</b>${sub?`<small>${sub}</small>`:''}</span><button class="sw${on?' on':''}" data-a="${a}" role="switch" aria-checked="${on}" aria-label="${name}"><i></i></button></div>`}
function setLink(a,key,label,sub='',tail=''){return `<button class="setlink" data-a="${a}"><span class="si" style="--sc:${SET_CATS[key]||'#526e9e'}">${uiIcon(key)}</span><span class="st"><b>${label}</b>${sub?`<small>${sub}</small>`:''}</span>${tail}<span class="setchev" aria-hidden="true">${uiIcon('next')}</span></button>`}
function settingsMenu(from){const prev=!from&&$('mcard').className&&$('mcard').className.includes('setc')&&$('mcard').querySelector('.setl'),scroll=prev?prev.scrollTop:0;if(from)setFrom=from;if(state==='play')state='paused';const has3d=!!window.THREE;
 modal(`<div class="shead sethead"><span class="setheadicon">${uiIcon('settings')}</span><h2>Settings</h2></div><div class="shop setl">
  <h3 class="setsection">Sound &amp; haptics</h3>
  <div class="sgrp">${swRow('t:music','🎵','Music',MUSIC.name()?'Now playing: '+MUSIC.name():MUSIC.count+' songs, shuffled',save.music!==false,'music')}${swRow('t:sound','🔊','Sound effects','',!!save.sound,'sound')}${swRow('t:vib','📳','Vibration','Buzz on taps, bumps and wins',save.vib!==false,'vib')}</div><h3 class="setsection">Display &amp; accessibility</h3><div class="sgrp">${has3d?swRow('t:g3','🧊','3D look','Turn off for a lighter, flat look',!!(G3&&G3.on),'g3'):''}${swRow('t:fx','✨','Motion effects','Shake, speed trails and hops',save.fx!==false,'fx')}${swRow('t:wx','🌦️','Weather','Rain, snow, leaves or petals over the board',save.wx===true,'wx')}${swRow('t:sym','🔷','Color symbols','A shape on every rider and vehicle',save.sym===true,'sym')}${swRow('t:goals','🎯','Show every level','Goals splash before each level',save.goalsSplash!==false,'goals')}</div>
  <h3 class="setsection">Player profile</h3><div class="sgrp"><div class="setr col"><span class="st"><b>Your name</b><small>Shown on Ranks</small></span><div class="ldform"><input id="setName" maxlength="16" placeholder="Your name" autocomplete="nickname"><button class="big blue" data-a="sname">Save</button></div></div></div>
  <h3 class="setsection">Progress &amp; codes</h3><div class="sgrp"><div class="setr col"><span class="st"><b>Code Redemption</b><small>Redeem a code</small></span><div class="ldform"><input id="setCode" maxlength="24" placeholder="Enter a code" autocomplete="off" autocapitalize="characters"><button class="big blue" data-a="sredeem">Redeem</button></div><small class="cerr" id="codeMsg" hidden></small></div></div>
  <div class="sgrp links">${setLink('spcode','key','Player code',pcState==='verification'?'Verification needed':pcState==='offline'?'Offline':'Sync across devices')}${setLink('sbak','backup','Back up progress')}${setLink('sres','restore','Restore from a code')}</div>
  <h3 class="setsection">Game &amp; help</h3><div class="sgrp links">${setLink('slead','leaderboard','Ranks')}${setLink('snews','news',"What's new",'',newsBadgeHtml())}${setLink('show','how','How to Play')}</div>
  <p class="fine"><button class="verbtn" data-a="sver" aria-label="Version">Parkle 2 · version ${NOTES[0].version} · build @BUILDCODE@</button></p></div>${bbFoot('sdone','\u2039 Back','splay',setFrom==='title'?'\u25B6 Play level '+frontierLevel():'\u25B6 Resume')}`,setAct,'shopc setc');
 const n=$('setName');if(n)n.value=save.lbName||'';const list=$('mcard').querySelector('.setl');if(prev&&list)list.scrollTop=scroll}





const GIFT_CODE='GLORIA10',GIFT_CH=10,GIFT_COINS=1000;
function giftMenu(){const row=(art,name,amt)=>`<div class="giftrow">${art}<b>${name}</b><span class="giftamt">${amt}</span></div>`;
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">🎁</span>Code Redemption</h2></div><div class="pmbody"><p class="ldme">This code gives you:</p><div class="huddetail giftlist">${BOOST.map(b=>row(tile(b.k),b.name,'×'+GIFT_CH)).join('')}${row('<span class="bt k-coin"><span class="coin"></span></span>','Coins','×'+GIFT_COINS.toLocaleString('en-US'))}</div></div>${bbFoot('gback','Cancel','gconfirm','Confirm')}`,a=>{
  if(a==='gconfirm'){save.ch=save.ch&&typeof save.ch==='object'&&!Array.isArray(save.ch)?save.ch:{};for(const b of BOOST)save.ch[b.k]=(save.ch[b.k]||0)+GIFT_CH;save.coins=(+save.coins||0)+GIFT_COINS;anaEco(0,'coin_earn','redeem',GIFT_COINS);save.redeemed=Object.assign({},save.redeemed&&typeof save.redeemed==='object'&&!Array.isArray(save.redeemed)?save.redeemed:{});save.redeemed[GIFT_CODE]=1;persist();try{sfx('coin')}catch(e){}toast('+10 each booster, +1,000 coins',2200)}
  settingsMenu()},'pmc')}
// ===== Tin compensation code (one player, one time) =====
// J's order, Dec 30, 2026: the level-238 bug cost Tin his session, so a
// one-player code pays him back: +300 coins and +3 charges of every
// booster (boosters are inventory: save.ch, spent by pay0 before coins).
// Only Tin's pid can redeem it; anyone else gets the plain invalid-code
// answer, exactly like an unknown code. The spent flag lives in
// localStorage (parkle2.tin10), outside the save, tinfix-style, so a save
// merge can never resurrect it. Coins flow through anaEco 'redeem', the
// same recording GLORIA10 uses.
const TIN_CODE='TIN10',TIN_CH=3,TIN_COINS=300;
function tinCodeState(){ // 'ok' | 'used' | 'no' (no = not this player)
 if(typeof save.pid!=='string'||save.pid!==TIN_FIX_PID)return 'no';
 try{if(localStorage.getItem('parkle2.tin10'))return 'used'}catch(e){}
 return 'ok'}
function tinCodeGrant(){if(tinCodeState()!=='ok')return false;
 save.ch=save.ch&&typeof save.ch==='object'&&!Array.isArray(save.ch)?save.ch:{};
 for(const b of BOOST)save.ch[b.k]=(save.ch[b.k]||0)+TIN_CH;
 save.coins=(+save.coins||0)+TIN_COINS;anaEco(0,'coin_earn','redeem',TIN_COINS);
 try{localStorage.setItem('parkle2.tin10','1')}catch(e){}
 persist();return true}
function tinCodeMenu(){const row=(art,name,amt)=>`<div class="giftrow">${art}<b>${name}</b><span class="giftamt">${amt}</span></div>`;
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">🎁</span>Code Redemption</h2></div><div class="pmbody"><p class="ldme">This code gives you:</p><div class="huddetail giftlist">${BOOST.map(b=>row(tile(b.k),b.name,'×'+TIN_CH)).join('')}${row('<span class="bt k-coin"><span class="coin"></span></span>','Coins','×'+TIN_COINS.toLocaleString('en-US'))}</div></div>${bbFoot('kback','Cancel','kconfirm','Confirm')}`,a=>{
  if(a==='kconfirm'){if(tinCodeGrant()){try{sfx('coin')}catch(e){}toast('+3 each booster, +300 coins',2200)}}
  settingsMenu()},'pmc')}
function saveCode(){const o=Object.assign({},save);delete o.anaQ;delete o.anaB;delete o.anaSent;return 'P2-'+btoa(unescape(encodeURIComponent(JSON.stringify(o))))}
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
function copyText(t,msg){const done=()=>toast(msg||'Copied',1600);const fallback=()=>{try{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();if(ok)done();else toast('Long-press the text to copy')}catch(e){toast('Long-press the text to copy')}};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done).catch(fallback);else fallback()}
function playerCodeMenu(back,onDone){const mine=pcState==='saved'&&v4Code(save.pcode)?fmtCode(save.pcode):'';

 if(!mine&&(save.max||1)>=2&&back!=='fresh'){playerCloudPut().then(ok=>{if(ok&&save.pcode&&$('modal')&&!$('modal').hidden&&$('pcIn')){const p=$('pcMine');if(p)p.innerHTML='Your code is <b class="pcode" style="user-select:all">'+fmtCode(save.pcode)+'</b>. Type it on another phone, the app or a browser to pick up where you left off.';const r=$('pcCopyRow');if(r)r.style.display=''}}).catch(()=>{})}
 modal(`<div class="pmhead"><h2>Player code</h2></div><div class="pmbody"><p class="ldme" id="pcMine">${mine?'Your code is <b class="pcode" style="user-select:all">'+mine+'</b>. Type it on another phone, the app or a browser to pick up where you left off.':(save.max||1)>=2?'Checking cloud backup. If verification is needed, use the button below.':'Your code appears here after you beat level 1.'}</p><div class="ldform" id="pcCopyRow" style="display:${mine?'flex':'none'}"><button class="pmbtn sm gold" data-a="copycode" style="flex:1">\u{1F4CB} Copy my code</button></div><p class="ldme">Played on another copy? Type or paste that code:</p><div class="ldform"><input id="pcIn" maxlength="19" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH-JKLM-NPQR"><button class="pmbtn sm" data-a="paste">Paste</button></div><div class="sgrp links" style="margin-top:10px">${SB?.captchaRequired?'<button data-a="cloudverify">✅ Verify cloud access</button>':''}<button data-a="claim">🔐 Verified recovery</button><button data-a="more">More options \u203A</button></div></div>${bbFoot('back',back==='fresh'?'I\u2019m new':'\u2039 Back','find','Find my game')}`,a=>{
  if(a==='copycode'){if(save.pcode)copyText(fmtCode(save.pcode),'Code copied');return}
  if(a==='paste'){if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(t=>{const v=(t||'').trim().toUpperCase();if(v)$('pcIn').value=v;toast(v?'Pasted':'Clipboard is empty')}).catch(()=>toast('Long-press the box, then Paste'));else toast('Long-press the box, then Paste');return}
  if(a==='more'){playerCodeMoreMenu(back,onDone);return}
  if(a==='cloudverify'){sbAuth(true).then(async()=>{if((save.max||1)>=2){if(await playerCloudPut())toast('Cloud backup saved');else toast('Cloud verification complete')}else toast('Cloud verification complete');if($('pcIn'))playerCodeMenu(back,onDone)}).catch(()=>toast('Cloud check unavailable'));return}
  if(a==='claim'){verifiedClaimMenu(back,onDone);return}
  if(a==='newidentity'){freshIdentityMenu(back,onDone);return}
  if(a==='boundids'){boundIdentityMenu(back,onDone);return}
  if(a==='find'){const v=$('pcIn').value;toast('Looking\u2026',1200);playerCloudFind(v).then(f=>{
    if(f.bad){toast('Codes are 16 letters or numbers');return}if(f.none){toast('Code unavailable. Try recovery.');return}
    
    foundMenu(f,back,onDone)}).catch(()=>toast('No connection, try again'));return}
  if(back==='fresh'){save.fsAsked=1;persist();closeModal();if(onDone)onDone();return}
  if(back==='settings')settingsMenu();else closeModal()},'pmc')}
function playerCodeMoreMenu(back,onDone){
 modal(`<div class="pmhead"><h2>More options</h2></div><div class="pmbody"><p class="ldme">Rare fixes, only for when the normal code and verified recovery do not work.</p><div class="sgrp links" style="margin-top:10px"><button data-a="boundids">🔎 Find backups on this session</button><button data-a="newidentity">🆕 Keep local progress with a new cloud identity</button></div><p class="ldme" style="margin-top:10px">A new cloud identity keeps this copy's progress but starts a separate backup and rank. It cannot restore or transfer the old one.</p></div><div class="pmfoot"><button class="bbexit" data-a="back">‹ Back</button></div>`,a=>{
  if(a==='boundids'){boundIdentityMenu(back,onDone);return}
  if(a==='newidentity'){freshIdentityMenu(back,onDone);return}
  playerCodeMenu(back,onDone)},'pmc')}
function boundIdentityMenu(back,onDone){
 modal(`<div class="pmhead"><h2>Backups on this session</h2></div><div class="pmbody" id="boundList">Checking…</div><div class="pmfoot"><button data-a="back">‹ Back</button></div>`,a=>{
  if(a==='back'){playerCodeMenu(back,onDone);return}
  if(a.startsWith('resume:')){const pid=a.slice(7);if(!/^[0-9a-f]{32}$/.test(pid))return;
   modal(`<div class="pmhead"><h2>Recover selected backup?</h2></div><div class="pmbody"><p>Your local progress and this backup are merged. This switches your cloud identity to the selected player; the original cloud backup is not deleted.</p></div>${bbFoot('back','‹ Back','go','Recover')}`,choice=>{
    if(choice==='back'){boundIdentityMenu(back,onDone);return}
    if(choice==='go')resumeBoundIdentity(pid).then(ok=>{if(!ok){toast('Keep your backup; retry recovery.');return}toast('Recovered');setTimeout(()=>location.reload(),700)}).catch(()=>toast('Recovery unavailable'))
   },'pmc')}
 },'pmc');
 (SB?.captchaRequired?sbAuth(true):Promise.resolve()).then(()=>myBoundIdentities()).then(rows=>{const el=$('boundList');if(!el)return;el.innerHTML='';
  const safe=Array.isArray(rows)?rows.filter(r=>/^[0-9a-f]{32}$/.test(r.pid)):[];if(!safe.length){el.textContent='No verified backups on this session. Use verified recovery for older progress.';return}
  for(const r of safe){const b=document.createElement('button');b.dataset.a='resume:'+r.pid;b.textContent=(r.has_backup?'Backup':'Player identity')+' · Level '+Math.max(1,Number(r.max_level)||1)+' · '+r.pid.slice(-6);el.append(b)}
 }).catch(()=>{const el=$('boundList');if(el)el.textContent='Offline — keep your local backup.'})
}
function freshIdentityMenu(back,onDone){
 modal(`<div class="pmhead"><h2>New cloud identity</h2></div><div class="pmbody"><p>Your local levels, coins and purchases stay here. The original cloud backup and rank stay separate; this cannot restore or transfer that rank. Only use this if verified recovery isn't possible.</p><p>Copy and keep this private offline backup before continuing:</p><textarea id="newIdentityExport" class="code" readonly rows="3"></textarea><div class="ldform"><button class="pmbtn sm gold" data-a="copyexp" style="flex:1">\u{1F4CB} Copy offline backup</button></div><label><input id="newIdentityConfirm" type="checkbox"> I saved the offline backup and want a separate cloud identity.</label></div>${bbFoot('back','‹ Back','new','Create identity')}`,a=>{
  if(a==='back'){playerCodeMenu(back,onDone);return}
  if(a==='copyexp'){copyText($('newIdentityExport').value,'Backup copied');return}
  if(a==='new'){if(!$('newIdentityConfirm').checked){toast('Save backup and confirm first');return}
   startNewCloudIdentity().then(ok=>{if(!ok){toast('Identity failed. Backup is safe.');return}toast('New backup created. Progress kept');setTimeout(()=>location.reload(),700)}).catch(()=>toast('Keep backup; identity unavailable'))}
 },'pmc');$('newIdentityExport').value=saveCode()
}
function verifiedClaimMenu(back,onDone){
 const own=playerKey();
 modal(`<div class="pmhead"><h2>Verified recovery</h2></div><div class="pmbody"><p class="ldme">Keep your offline backup. Contact the game owner with your player ID and account ID for verification. Do not send a recovery token publicly. Pending claims retry automatically; keep the offline backup until verified.</p><p class="ldme"><b>Player ID</b></p><div class="ldform"><input id="claimPid" maxlength="32" value="${own}"><button class="pmbtn sm" data-a="copypid">Copy</button></div><p class="ldme"><b>Account ID</b></p><div class="ldform"><input id="claimUid" readonly value="Connecting…"><button class="pmbtn sm" data-a="copyuid">Copy</button></div><p class="ldme"><b>Recovery code from the owner</b></p><div class="ldform"><input id="claimToken" maxlength="15" autocomplete="off" autocapitalize="characters" placeholder="ABCD-EFGH-JKLM"></div></div>${bbFoot('back','‹ Back','redeem','Verify')}`,a=>{
  if(a==='back'){playerCodeMenu(back,onDone);return}
  if(a==='copypid'){const v=$('claimPid').value.trim();if(v)copyText(v,'Player ID copied');return}
  if(a==='copyuid'){const v=$('claimUid').value.trim();if(v&&v!=='Connecting…'&&v!=='Unavailable'&&v!=='Offline')copyText(v,'Account ID copied');else toast('Still connecting, try again');return}
  if(a==='redeem'){const pid=$('claimPid').value.trim().toLowerCase(),token=$('claimToken').value;
   $('claimToken').value='';
   redeemVerifiedClaim(pid,token).then(ok=>{if(!ok){toast('Keep backup; not yet verified');return}toast('Recovery verified');setTimeout(()=>location.reload(),700)}).catch(()=>toast('Keep backup; try recovery again'));return}
 },'pmc');
 sbAuth(!!SB?.captchaRequired).then(a=>{const el=$('claimUid');if(el)el.value=a.uid||'Unavailable'}).catch(()=>{const el=$('claimUid');if(el)el.value='Offline'});
}
function foundMenu(f,back,onDone){const here=save.max||1;
 modal(`<div class="pmhead"><h2>We found your game</h2></div><div class="pmbody"><p class="ldme">We found your progress at level ${f.max}. ${here>1?'This copy is at level '+here+'. ':''}Continue from there? You keep the furthest level, the most coins and everything owned in either.</p></div>${bbFoot('no','Not now','yes','Continue')}`,a=>{
  if(a==='yes'){adoptFound(f).then(ok=>{if(!ok){toast('Not verified. Progress unchanged');return}toast('Welcome back! Level '+save.max,2200);setTimeout(()=>location.reload(),900)}).catch(()=>toast('Offline. Local progress unchanged'));return}
  if(back==='fresh'||back==='device'){save.fsAsked=1;persist();closeModal();if(onDone)onDone();return}
  if(back==='settings')settingsMenu();else closeModal()},'pmc')}
function freshAsk(go){if(save.fsAsked||(save.max||1)>1||!boardOn()||!SB||(typeof navigator!=='undefined'&&navigator.webdriver))return false;
 $('title').hidden=true;let done=false;const ask=()=>{if(done)return;done=true;playerCodeMenu('fresh',go)};
 playerCloudByDevice().then(f=>{if(done)return;if(f&&f.max>1&&f.pid!==save.pid){done=true;foundMenu(f,'device',go)}else ask()}).catch(ask);setTimeout(ask,2500);return true}
function restoreMenu(){modal(`<div class="pmhead"><h2>Restore from a code</h2></div><div class="pmbody"><p class="ldme">Paste a backup code. Nothing you have now is lost: you keep the furthest level, the most coins and everything owned in either.</p><textarea id="resCode" class="code" rows="5" placeholder="P2-..."></textarea></div>${bbFoot('back','\u2039 Back','go','Restore')}`,a=>{
 if(a==='go'){const o=readCode($('resCode').value);if(!o){toast('Code not recognized');return}delete o.anaQ;delete o.anaB;delete o.anaSent;save=mergeSave(save,o);save.bakPrompt=1;anaQueue(0,'restore','restore');persist();toast('Restored: up to level '+save.max,2200);setTimeout(()=>location.reload(),900);return}settingsMenu()},'pmc')}
let anaTaps=0,anaFilter='all',anaPinOk=false,anaPinBuf='',anaShared=undefined,anaSignBusy=false,anaOwnSnap=null;
let anaView={kind:'home'},anaStack=[];
function anaGo(v){anaStack.push(anaView);anaView=v;anaMenu()}
function anaBackNav(){anaView=anaStack.length?anaStack.pop():{kind:'home'};anaMenu()}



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
function anaSpendLabel(k){if(k.startsWith('flair:banner:')){const b=bannerOf(k.slice(13));return 'Flair · Banner '+(b?b.n:k.slice(13))}
 if(k.startsWith('flair:color:')){const c=colorOf(k.slice(12));return 'Flair · Color '+(c?c.n:k.slice(12))}
 if(k.startsWith('flair:badge:')){const b=badgeOf(k.slice(12));return 'Flair · Badge '+(b?b.n:k.slice(12))}
 if(k.startsWith('boost:'))return 'Booster · '+k.slice(6)+' (coins)';
 if(k==='spot_unlock')return 'Extra spots';if(k==='spot_continue')return 'Continue spots';if(k==='rescue')return 'Rescues';
 if(k.startsWith('shop:')){const p=k.slice(5);if(p==='deal')return 'Shop · Daily deal';if(p==='starter')return 'Shop · Starter bundle';
  if(p.startsWith('one:'))return 'Shop · 1 '+p.slice(4);if(p.startsWith('pack:'))return 'Shop · 3-pack '+p.slice(5);
  if(p.startsWith('look:'))return 'Shop · Look '+p.slice(5).replace(/:/g,' ');return 'Shop · '+p}
 return k}
function anaMenu(){
 if(anaShared===undefined&&typeof anaAggregate==='function')anaAggregate().then(g=>{anaShared=g;if(document.getElementById('anaRoot'))anaMenu()});
 if(anaShared===undefined)anaOwnSnap=typeof storedOwnerKey==='function'?storedOwnerKey():'';
 const ownStored=anaOwnSnap||'';
 const g=anaShared&&typeof anaShared==='object'&&!anaShared.locked?anaShared:null;
 const fmtN=n=>Math.round(n).toLocaleString('en-US'),pct=(a,b)=>b?Math.round(a/b*100):0;
 const esc=s=>String(s==null?'':s).replace(/[<>&"]/g,'');
 
 
 
 
 
 
 const arow=(icon,bg,title,lines,right)=>`<div class="sgrp anac"><div class="setr"><span class="si" style="--sc:${bg}">${icon}</span><span class="st"><b>${esc(title)}</b>${(Array.isArray(lines)?lines:lines==null?[]:[lines]).map(s=>`<small>${s}</small>`).join('')}</span>${right!==undefined?`<b class="anawr">${esc(right)}</b>`:''}</div></div>`;
 const arowT=(icon,bg,title,lines,right,act)=>`<button class="anarow" data-a="${esc(act)}"><span class="si" style="--sc:${bg}">${icon}</span><span class="st"><b>${esc(title)}</b>${(Array.isArray(lines)?lines:lines==null?[]:[lines]).map(s=>`<small>${s}</small>`).join('')}</span>${right!==undefined?`<b class="anawr">${esc(right)}</b>`:''}<span class="anachev">›</span></button>`;
 const tiles=t=>`<div class="anagrid">${t.map(([ic,bg,lb,v])=>`<div class="anasum"><span class="si" style="--sc:${bg}">${ic}</span><span><small>${lb}</small><b>${v}</b></span></div>`).join('')}</div>`;
 const tiles2=t=>`<div class="anagrid">${t.map(([ic,bg,lb,v,sub])=>`<div class="anasum"><span class="si" style="--sc:${bg}">${ic}</span><span><small>${lb}</small><b>${v}</b>${sub?`<small>${sub}</small>`:''}</span></div>`).join('')}</div>`;
 const fmtDur=s=>{s=Math.max(0,Math.round(+s||0));return s>=3600?Math.floor(s/3600)+'h '+Math.round(s%3600/60)+'m':Math.max(1,Math.round(s/60))+'m'};
 const tilesT=t=>`<div class="anagrid">${t.map(([ic,bg,lb,v,act])=>`<button class="anasum anatile" data-a="${act}"><span class="si" style="--sc:${bg}">${ic}</span><span><small>${lb}</small><b>${v}</b></span></button>`).join('')}</div>`;
 const fresh=what=>arow('🆕','#ffe3ec','Collecting since today',[what+' was not recorded before this build. Totals grow from now.']);
 const loading=arow('🌍','#dbeafe','All players','Checking shared analytics…');
 const failed=arow('🌍','#fee2e2','All players','Shared table unreachable. Events stay queued on each device.');
 const locked=arow('🔒','#fee2e2','Owner sign-in required — this device is not on the owner list',[]);
 const signRow=ownStored?arowT('🔑','#dcfce7','Owner sign-in',['Use this device\u2019s owner key'],'','aowner')
  :arow('🔑','#fef9c3','Owner sign-in',['No owner key on this device']);
 
 
 
 
 const keyRow=arow('🔑','#fef9c3','Owner key',['Setup value for the data-page owner list. Stored on this device; sent to the analytics service when you request it, never in a backup.',esc(typeof ownerKey==='function'?ownerKey():'')]);
 const devRow=arowT('📱','#e0e7ff','This device',['Local difficulty detail and the JSON export'],'','aview:device');
 const byAmt=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]);
 const nm=p=>esc(p.name)||('Unnamed '+String(p.pid||'').slice(0,6));
 const V=anaView;
 const eT=g?Object.values(g.earn).reduce((a,b)=>a+b,0):0,sT=g?Object.values(g.spend).reduce((a,b)=>a+b,0):0;
 let title='Data',body='';
 if(!g&&(V.kind!=='device')){body=anaShared===undefined?loading:(anaShared&&anaShared.locked?locked+signRow+keyRow+devRow:failed)}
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
  else{const PR=g.prof?g.prof[P.pid]:null;
   let sit7=0;if(P.sessDays&&typeof sessDay==='function')for(let i=0;i<7;i++)sit7+=P.sessDays[sessDay(Date.now()-i*864e5)]||0;
   let bestDay='',bestDayN=0;for(const d in(P.sessDays||{}))if((P.sessDays[d]||0)>bestDayN){bestDayN=P.sessDays[d];bestDay=d}
   const arowV=(ic,bg,lb,v)=>v?arow(ic,bg,lb,[esc(v)]):'';
   const srcTxt=!PR?null:PR.src==='search'?'Search'+(PR.ref_host?' — '+PR.ref_host:''):PR.src==='social'?'Social'+(PR.ref_host?' — '+PR.ref_host:''):PR.src==='other'?'Another site'+(PR.ref_host?' — '+PR.ref_host:''):PR.src==='message'?'A message link':'A link or typed address';
   body=tiles2([['🏦','#dcfce7','BALANCE',P.bal!==null&&P.bal!==undefined?fmtN(P.bal):'—'],['⚡','#fff0b3','BOOSTERS',fmtN(P.boost)],['💸','#fee2e2','SPENT',fmtN(P.spend)],['🪙','#fef9c3','EARNED',fmtN(P.earn)],['🪑','#bfe0ff','SITTINGS',fmtN(P.sessN),sit7+' this week'],['⏱️','#f3e8ff','PLAY TIME',fmtDur(P.sessSec),P.sessN?'avg '+fmtDur(P.sessSec/P.sessN)+' a sitting':'']])
   +(P.balAt?arow('🏦','#dcfce7','Balance snapshot',['From the sitting received '+String(P.balAt).slice(0,10)+'. Balances before this build are not in analytics.']):'')
   +'<h3>Earned by source</h3>'
   +(Object.keys(P.earnBy).length?byAmt(P.earnBy).map(([k,v])=>arowT('🪙','#fef9c3',ANA_EARN_L[k]||k,['Share '+pct(v,P.earn)+'% of their earned'],fmtN(v),'aitm:earn:'+k)).join(''):arow('🪙','#fef9c3','No earnings yet',['Sources land here as they earn.']))
   +'<h3>Spent by item</h3>'
   +(Object.keys(P.spendBy).length?byAmt(P.spendBy).map(([k,v])=>arowT('💸','#fee2e2',anaSpendLabel(k),['Share '+pct(v,P.spend)+'% of their spent'],fmtN(v),'aitm:spend:'+k)).join(''):arow('💸','#fee2e2','No spending yet',['Items land here as they spend.']))
   +'<h3>Play pattern</h3>'
   +(T?arow('🚪','#ffedd5','Quit level',['Stopped at '+T.last+' · ▶ '+T.starts+' starts · 🏆 '+T.wins+' wins · ✕ '+T.dead+' dead ends']):arow('🚪','#ffedd5','Quit level',['No level trail yet']))
   +arow('🪑','#bfe0ff','Sittings this week',[sit7+' in the last 7 days · '+Object.keys(P.days).length+' days played'])
   +arow('⏱️','#dcfce7','Average sitting',[P.sessN?fmtDur(P.sessSec/P.sessN)+' · '+P.sessN+' sittings · '+fmtDur(P.sessSec)+' total':'No sittings recorded'])
   +(bestDay?arow('📅','#e0e7ff','Best day',[esc(bestDay)+' · '+bestDayN+' sitting'+(bestDayN===1?'':'s')]):'')
   +(T&&T.lv&&Object.keys(T.lv).length?arowT('🎯','#ffe3ec','Level detail',['Attempts, wins and average win time per level'],'','alvp:'+P.pid):'')
   +(PR?'<h3>About this player</h3>'
    +arowV('📱','#e0e7ff','Device',PR.model)
    +arowV('🖥️','#dbeafe','System',PR.os)
    +arowV('🌐','#dcfce7','Browser',PR.browser)
    +arowV('🎮','#fef9c3','Plays in',PR.app===true?'App':PR.app===false?'Web':null)
    +arowV('📐','#f3e8ff','Screen',PR.screen)
    +arowV('🗣️','#ffe3ec','Language',PR.lang)
    +arowV('🕐','#ffedd5','Timezone',PR.tz)
    +arowV('🌱','#dcfce7','First seen',PR.first_seen?String(PR.first_seen).slice(0,16).replace('T',' '):null)
    +arowV('👋','#e0e7ff','Last active',PR.last_active?String(PR.last_active).slice(0,16).replace('T',' '):null)
    +(srcTxt?'<h3>How they arrived</h3>'+arow('🔗','#e0e7ff',srcTxt,[]):'')
    :arow('🆕','#ffe3ec','Device details',['Device details start collecting the next time this player opens the updated game.']))
   +(P.errN?'<h3>Errors</h3>'+arowT('🐞','#fee2e2','Errors: '+fmtN(P.errN),['Last '+esc(P.errLast||'js:other')+(P.errAt?' · '+String(P.errAt).slice(0,10):'')],'','aerr:'+P.pid):'')
   +(P.errMsg?arow('🐞','#fee2e2','Latest crash: '+esc(P.errMsg),[]):'')
   +(T?'<h3>Trail</h3>'+arowT('🧭','#e0e7ff','Last level '+T.last,['▶ '+T.starts+' starts · 🏆 '+T.wins+' wins · ✕ '+T.dead+' dead ends'],'L'+T.last,'alvl:'+T.last):'')}
 }
 else if(V.kind==='plevels'){
  const P=g.players.find(p=>p.pid===V.pid),T=g.trails.find(t=>t.pid===V.pid);
  title='Level detail';
  if(!T||!T.lv||!Object.keys(T.lv).length)body=arow('🎯','#ffe3ec','No level detail yet',['Attempts, wins and win times land here as they play.']);
  else{const ns=Object.keys(T.lv).map(n=>({n:+n,...T.lv[n]})).sort((a,b)=>a.n-b.n);
   body=(P?arow('🧑','#dcfce7',nm(P),['Attempts, wins and average win time per level']):'')
   +ns.map(L=>arow('🎯','#ffe3ec','Level '+L.n,['▶ '+L.starts+' attempts · 🏆 '+L.wins+' wins'+(L.wins?' · avg win '+Math.round(L.winSec/L.wins)+'s':'')],fmtN(L.starts))).join('')}
 }
 else if(V.kind==='perrors'){
  const P=g.players.find(p=>p.pid===V.pid);
  title='Errors';
  if(!P||!P.errN)body=arow('🐞','#fee2e2','No errors recorded',['Errors land here if the game hits one.']);
  else body=arow('🧑','#dcfce7',nm(P),[fmtN(P.errN)+' errors'+(P.errLast?' · last '+esc(P.errLast)+(P.errAt?' · '+String(P.errAt).slice(0,10):''):'')])
   +byAmt(P.err).map(([k,v])=>arow('🐞','#fee2e2',k,['Errors with this label'],fmtN(v))).join('');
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
  if(a.startsWith('alvp:')){anaGo({kind:'plevels',pid:a.slice(5)});return}
  if(a.startsWith('aerr:')){anaGo({kind:'perrors',pid:a.slice(5)});return}
  if(a.startsWith('aitm:')){const r=a.slice(5),i=r.indexOf(':');anaGo({kind:'item',side:r.slice(0,i),key:r.slice(i+1)});return}
  if(a.startsWith('af:')){anaFilter=a.slice(3);anaMenu();return}
  if(a==='aowner'){if(anaSignBusy)return;const k=typeof storedOwnerKey==='function'?storedOwnerKey():'';if(!k){toast('No owner key on this device');return}
   anaSignBusy=true;toast('Signing in\u2026');
   sbRpc('parkle2_v4_owner_signin',{p_key:k}).then(ok=>{anaSignBusy=false;if(ok===true){anaShared=undefined;toast('Owner signed in',1500);anaMenu()}else toast('Sign-in failed')}).catch(()=>{anaSignBusy=false;toast('Sign-in failed')});return}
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
 if(a==='sname'){const v=cleanName($('setName').value);if(!v){toast('Type a name first');return}if(badName(v)){toast('That name is not allowed');return}save.lbName=v;save.lbSent=null;persist();try{submitLeader()}catch(e){}toast('Saved. You are '+v+' on the board',1800);return}
 if(a==='sredeem'){const inp=$('setCode'),msg=$('codeMsg');const v=(inp&&inp.value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const say=t=>{if(msg){msg.textContent=t;msg.hidden=false}};
  if(v===GIFT_CODE&&save.redeemed&&save.redeemed[GIFT_CODE]){say('This code was already redeemed.');return}
  if(v===TIN_CODE){const tst=tinCodeState();if(tst==='used'){say('This code was already redeemed.');return}if(tst==='ok'){tinCodeMenu();return}say('Code not recognized. Check it and try again.');return}
  if(v!==GIFT_CODE){say(v?'Code not recognized. Check it and try again.':'Type a code first.');return}
  giftMenu();return}
 if(a==='spcode'){playerCodeMenu('settings');return}if(a==='sbak'){backupMenu();return}if(a==='sres'){restoreMenu();return}
 if(a==='sver'){anaTaps=(anaTaps||0)+1;if(anaTaps>=7){anaTaps=0;if(anaPinOk)anaMenu();else anaPinMenu()}else if(anaTaps>=4)toast((7-anaTaps)+' more taps…');return}
 if(a==='slead'){leaderMenu('settings');return}if(a==='snews'){whatsNew('settings');return}
 if(a==='show'){howToMenu('settings');return}
 if(a==='shome'){goHome();return}
 if(a==='splay'){closeModal();if(setFrom==='title'){$('title').hidden=true;begin()}else state='play';return}
 closeModal();if(setFrom==='pause')pauseMenu();else if(setFrom==='title')$('title').hidden=false;else if(lv)state='play'}
