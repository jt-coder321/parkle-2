// ===== save =====
let save={level:1,max:1,coins:80,sound:true};
// ---- keeping progress safe ----
// Rules for every update: the save always lives under the key 'parkle2', fields are only ever added (never renamed
// or removed), and saves from different places are merged, never replaced: the further level, the most coins,
// every level beaten and every item owned all survive. tests/savecompat.js checks this.
const SAVE_V=1,NATIVE=(()=>{try{return window.ParkleNative||null}catch(e){return null}})();
function mergeSave(a,b){if(!b||typeof b!=='object')return a;if(!a||typeof a!=='object')return b;
 const mg=(x0,y0)=>{const r=Object.assign({},x0);for(const k in y0){const x=x0[k],y=y0[k];if(x===undefined||x===null)r[k]=y;else if(Array.isArray(x)&&Array.isArray(y))r[k]=[...new Set(x.concat(y))];else if(x&&y&&typeof x==='object'&&typeof y==='object')r[k]=mg(x,y);else if(typeof x==='number'&&typeof y==='number'&&k!=='level')r[k]=Math.max(x,y)}return r};
 const base=(b.max||1)>(a.max||1)?b:a;return mg(base,base===b?a:b)}
function readJSON(raw,tag){if(!raw)return null;try{const o=JSON.parse(raw);return o&&typeof o==='object'?o:null}catch(e){
 // a save that can't be read is set aside, never written over
 try{localStorage.setItem('parkle2.unreadable.'+tag+'.'+Date.now(),raw)}catch(e2){}return null}}
let loaded=null;try{loaded=readJSON(localStorage.getItem('parkle2'),'main')}catch(e){}
// the Android app keeps a second copy of the save and hands over older copies; take whatever went furthest
try{const im=localStorage.getItem('parkle2.import');if(im){loaded=mergeSave(loaded,readJSON(im,'import'));localStorage.removeItem('parkle2.import')}}catch(e){}
try{if(NATIVE&&NATIVE.getSave)loaded=mergeSave(loaded,readJSON(NATIVE.getSave(),'app'))}catch(e){}
try{if(!loaded)loaded=readJSON(localStorage.getItem('parkle2.prev'),'prev')}catch(e){}
if(loaded)save=Object.assign(save,loaded);
try{if(NATIVE&&NATIVE.getSb&&!localStorage.getItem('parkle2.sb')){const sb=NATIVE.getSb();if(sb)localStorage.setItem('parkle2.sb',sb)}}catch(e){}
// ask the browser not to clear this site's storage when space runs low
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
save.v=Math.max(save.v||0,SAVE_V);
save.ch=save.ch||{};save.own=Object.assign({style:['classic'],hat:['none'],theme:['meadow']},save.own||{});save.eq=Object.assign({style:'classic',hat:'none',theme:'meadow'},save.eq||{});save.trip=save.trip||0;
if(!save.won){save.won={};for(let i=1;i<(save.max||1);i++)save.won[i]=1} // which levels were beaten, so the level list can show it
function persist(){save.updatedAt=Date.now();writeSave();try{cloudPush()}catch(e){}}
// write the save in three places: the main key, a spare copy, and (in the Android app) the app's own storage
function writeSave(){const j=JSON.stringify(save);try{const cur=localStorage.getItem('parkle2');if(cur&&cur!==j)localStorage.setItem('parkle2.prev',cur);localStorage.setItem('parkle2',j)}catch(e){}try{if(NATIVE&&NATIVE.putSave)NATIVE.putSave(j)}catch(e){}}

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

