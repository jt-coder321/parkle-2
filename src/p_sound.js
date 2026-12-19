// ===== save =====
let save={level:1,max:1,coins:80,sound:true};
try{const s=JSON.parse(localStorage.getItem('parkle2')||'null');if(s)save=Object.assign(save,s)}catch(e){}
// the Android app hands over the save from its built-in copy once: keep the further progress, the most coins, every level beaten and every item owned
try{const im=localStorage.getItem('parkle2.import');if(im){localStorage.removeItem('parkle2.import');const o=JSON.parse(im);if(o&&typeof o==='object'){
 const mg=(a,b)=>{const r=Object.assign({},a);for(const k in b){const x=a[k],y=b[k];if(x===undefined||x===null)r[k]=y;else if(Array.isArray(x)&&Array.isArray(y))r[k]=[...new Set(x.concat(y))];else if(x&&y&&typeof x==='object'&&typeof y==='object')r[k]=mg(x,y);else if(typeof x==='number'&&typeof y==='number'&&k!=='level')r[k]=Math.max(x,y)}return r};
 const cur=save,base=(o.max||1)>(cur.max||1)?o:cur,other=base===o?cur:o;save=mg(base,other);localStorage.setItem('parkle2',JSON.stringify(save))}}}catch(e){}
save.ch=save.ch||{};save.own=Object.assign({style:['classic'],hat:['none'],theme:['meadow']},save.own||{});save.eq=Object.assign({style:'classic',hat:'none',theme:'meadow'},save.eq||{});save.trip=save.trip||0;
if(!save.won){save.won={};for(let i=1;i<(save.max||1);i++)save.won[i]=1} // which levels were beaten, so the level list can show it
function persist(){save.updatedAt=Date.now();try{localStorage.setItem('parkle2',JSON.stringify(save))}catch(e){}try{cloudPush()}catch(e){}}

// ===== sound (Parkle's synth voices) =====
let AC=null,sfxG=null;
function ensureAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();sfxG=AC.createGain();sfxG.gain.value=.55;sfxG.connect(AC.destination)}catch(e){AC=null}if(AC)MUSIC.init()}
function env(g,t,a,peak,dec){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec)}
function voice(type,freq,t,a,peak,dec){const o=AC.createOscillator();o.type=type;o.frequency.value=freq;const g=AC.createGain();env(g,t,a,peak,dec);o.connect(g);g.connect(sfxG);o.start(t);o.stop(t+a+dec+.05);return o}
const mtof=n=>440*Math.pow(2,(n-69)/12);const SC=[0,2,4,7,9];const R=60;let lastBoard=0;
function sfx(k,x){try{sfx_(k,x)}catch(e){}}
function sfx_(k,x){if(!AC||!save.sound)return;if(AC.state==='suspended')AC.resume();const t=AC.currentTime+.005;
 switch(k){
 case'tap':voice('sine',660,t,.005,.12,.09);voice('sine',990,t+.03,.005,.07,.08);break;
 case'bump':{const o=voice('triangle',150,t,.005,.22,.16);o.frequency.exponentialRampToValueAtTime(80,t+.15);break}
 case'park':voice('sine',520,t,.005,.08,.1);voice('sine',780,t+.05,.005,.06,.1);break;
 case'board':{if(t-lastBoard<.03)return;lastBoard=t;const i=x||0,n=R+12+SC[i%5]+12*Math.floor((i%10)/5);voice('triangle',mtof(n),t,.004,.08,.12);break}
 case'full':[0,4,7,12].forEach((iv,i)=>voice('sine',mtof(R+12+iv),t+i*.05,.005,.09,.45));break;
 case'win':[0,4,7,12,16,19,24].forEach((iv,i)=>{voice('triangle',mtof(R+iv),t+i*.09,.005,.12,.6);voice('sine',mtof(R+iv+12),t+i*.09,.005,.04,.8)});break;
 case'lose':[7,4,0,-5].forEach((iv,i)=>voice('triangle',mtof(R+iv),t+i*.14,.01,.1,.4));break;
 case'ui':voice('sine',880,t,.003,.06,.05);break;
 case'lift':[0,5,9,12].forEach((iv,i)=>voice('sine',mtof(R+12+iv),t+i*.06,.004,.07,.2));break;
 case'coin':[0,7,12].forEach((iv,i)=>voice('sine',mtof(R+24+iv),t+i*.05,.003,.08,.3));break;
 }}
const buzz=ms=>{try{save.vib!==false&&navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

