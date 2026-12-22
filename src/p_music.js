// ===== music: Parkle 1 songs (pop, calm, lo-fi) plus 30 destination themes, all made live in code =====
// One shuffled playlist: a random song when the game opens and on every new level, never the same
// song twice in a row, and no song repeats until every song has played once.
const MUSIC=(()=>{
let musicG=null,musicBus=null,noiseBuf=null,nextT=0,step=0,melIdx=2,timer=null;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function voiceM(type,freq,t,a,peak,dec,dest,detune){const o=AC.createOscillator();o.type=type;o.frequency.value=freq;if(detune)o.detune.value=detune;const g=AC.createGain();env(g,t,a,peak,dec);o.connect(g);g.connect(dest||musicG);o.start(t);o.stop(t+a+dec+0.05);return o}
const SONGS={
 city:{bpm:78,root:60,prog:[[0,4,7,11],[-3,0,4,7],[-7,-3,0,4],[-5,-1,2,5]],scale:[0,2,4,7,9]},
 snow:{bpm:64,root:62,prog:[[0,7,11,14],[-5,2,7,11],[-3,4,7,12],[-7,0,4,9]],scale:[0,2,4,7,9]},
 night:{bpm:62,root:57,prog:[[0,3,7,10],[-4,0,3,7],[-7,-4,0,3],[-2,2,5,9]],scale:[0,3,5,7,10]},
 beach:{bpm:92,root:65,prog:[[0,4,7,9],[5,9,12,16],[-3,0,4,7],[-5,-1,2,7]],scale:[0,2,4,7,9]},
 sunset:{bpm:70,root:63,prog:[[0,4,7,11],[-4,0,3,7],[5,9,12,14],[-5,-1,2,7]],scale:[0,2,4,7,9]},
};
// calm playlist: the five theme songs plus extra moods (lead = melody voice, arp = soft rolling notes, rain = gentle hiss)
const CALM=[
 {n:'City Stroll',...SONGS.city,lead:'triangle'},
 {n:'Snow Globe',...SONGS.snow,lead:'sine',arp:1},
 {n:'Moonlit Lot',...SONGS.night,lead:'triangle'},
 {n:'Beach Breeze',...SONGS.beach,lead:'triangle'},
 {n:'Sunset Glow',...SONGS.sunset,lead:'sine'},
 {n:'Rainy Window',bpm:66,root:58,prog:[[0,3,7,10],[-4,0,3,7],[-2,2,5,9],[-5,-2,2,5]],scale:[0,3,5,7,10],lead:'sine',rain:1},
 {n:'Lazy Sunday',bpm:74,root:65,prog:[[0,4,7,11],[2,5,9,12],[-1,2,5,9],[-3,0,4,7]],scale:[0,2,4,7,9],lead:'triangle',arp:1},
 {n:'Paper Lanterns',bpm:60,root:62,prog:[[0,5,7,12],[-2,3,7,10],[-5,0,5,7],[-7,-2,2,5]],scale:[0,2,5,7,9],lead:'sine',arp:1},
 {n:'Morning Tea',bpm:82,root:67,prog:[[0,4,7,9],[-3,0,4,7],[-7,-3,0,4],[-5,-1,2,5]],scale:[0,2,4,7,9],lead:'triangle'},
 {n:'Starlight Drive',bpm:70,root:55,prog:[[0,4,7,11],[-1,2,7,11],[-3,0,4,9],[-5,-1,2,7]],scale:[0,2,4,7,11],lead:'sine',arp:1},
 {n:'Ocean Hammock',bpm:58,root:60,prog:[[0,4,7,14],[-5,-1,2,9],[-3,0,4,11],[-7,-3,0,7]],scale:[0,2,4,7,9],lead:'triangle',rain:1},
 {n:'Cozy Fireplace',bpm:64,root:57,prog:[[0,3,7,12],[-2,2,5,10],[-4,0,3,8],[-5,-1,2,7]],scale:[0,3,5,7,10],lead:'triangle',rain:1},
 {n:'Cloud Nap',bpm:54,root:64,prog:[[0,7,11,16],[-3,4,7,12],[-8,-1,4,7],[-5,2,7,11]],scale:[0,2,4,7,9],lead:'sine'},
 {n:'Library Hush',bpm:60,root:62,prog:[[0,4,7,11],[-5,-1,2,7],[-3,0,4,9],[2,5,9,12]],scale:[0,2,4,7,9],lead:'sine',bell:1},
 {n:'Garden Swing',bpm:76,root:60,prog:[[0,4,7,12],[5,9,12,16],[2,5,9,12],[-5,-1,2,7]],scale:[0,2,4,7,9],lead:'triangle',arp:1},
 {n:'Fog Harbor',bpm:56,root:55,prog:[[0,3,7,10],[-2,2,5,9],[-4,0,3,7],[-5,-2,2,7]],scale:[0,3,5,7,10],lead:'sine',rain:1,hum:1},
 {n:'Kite Hill',bpm:84,root:64,prog:[[0,4,7,11],[-3,0,4,7],[2,5,9,12],[-5,-1,2,7]],scale:[0,2,4,7,9],lead:'triangle',arp:1,bell:1},
 {n:'Firefly Field',bpm:66,root:59,prog:[[0,4,7,14],[-5,-1,2,9],[-7,-3,0,7],[-5,0,2,7]],scale:[0,2,4,7,9],lead:'sine',bell:1},
 {n:'Slow Snowfall',bpm:52,root:60,prog:[[0,7,12,16],[-4,3,8,12],[-7,0,5,9],[-5,2,7,11]],scale:[0,2,4,7,9],lead:'sine',hum:1},
 {n:'Window Seat',bpm:72,root:57,prog:[[0,3,7,10],[5,8,12,15],[-2,2,5,9],[-4,0,3,7]],scale:[0,3,5,7,10],lead:'triangle',arp:1},
 {n:'Pillow Fort',bpm:62,root:65,prog:[[0,4,9,12],[-3,0,4,9],[-5,0,2,7],[-7,-3,0,5]],scale:[0,2,4,7,9],lead:'triangle',bell:1},
 {n:'Meadow Walk',bpm:80,root:62,prog:[[0,4,7,9],[5,9,12,14],[7,11,14,16],[-3,0,4,7]],scale:[0,2,4,7,9],lead:'triangle',arp:1},
 {n:'Last Light',bpm:58,root:56,prog:[[0,4,7,11],[-4,0,3,7],[-7,-3,0,4],[-2,2,5,9]],scale:[0,2,4,7,9],lead:'sine',hum:1,rain:1}];
// ---------- pop music: original synthesized tracks (drums, bass, chords, a generated hook) ----------
const SCALES={maj:[0,2,4,5,7,9,11],min:[0,2,3,5,7,8,10]};
const DRUMS=[
 {k:'x.....x.x.....x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},
 {k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.'},
 {k:'x...x...x...x...',s:'...x..x....x..x.',h:'x.xxx.xxx.xxx.xx'},
 {k:'x.........x.....',s:'........x.......',h:'x.x.x.x.x.x.x.x.'},
 {k:'x..x..x.x..x..x.',s:'....x.......x...',h:'xxxxxxxxxxxxxxxx'},
 {k:'x.x...x...x.x...',s:'....x..x....x...',h:'x.xxx.x.x.xxx.x.'},
 {k:'x...x...x...x...',s:'....x.......x.x.',h:'x..xx..xx..xx..x'}];
const BASS=['x.x.x.x.x.x.x.x.','x..x..x...x..x..','x.xxx.x.x.xxx.x.','x.......x...x...','x.x...x.x.x...x.','xx..x.x.xx..x.x.'];
const POP=[
 {k:'sunny',n:'Sunny Lot',bpm:112,root:60,sc:'maj',prog:[0,4,5,3],d:0,b:0,lead:'square'},
 {k:'snowball',n:'Snowball Bounce',bpm:104,root:62,sc:'maj',prog:[0,5,3,4],d:1,b:2,lead:'triangle'},
 {k:'neon',n:'Neon Cruise',bpm:118,root:57,sc:'min',prog:[0,5,2,6],d:1,b:0,lead:'sawtooth'},
 {k:'boardwalk',n:'Boardwalk Bop',bpm:120,root:65,sc:'maj',prog:[0,3,5,4],d:2,b:1,lead:'square'},
 {k:'golden',n:'Golden Hour',bpm:100,root:63,sc:'maj',prog:[5,3,0,4],d:0,b:1,lead:'triangle'},
 {k:'rumble',n:'Rush Hour Rumble',bpm:128,root:64,sc:'min',prog:[0,5,6,4],d:4,b:2,lead:'sawtooth'},
 {k:'groove',n:'Puzzle Groove',bpm:94,root:67,sc:'maj',prog:[1,4,0,5],d:3,b:3,lead:'triangle'},
 {k:'victory',n:'Victory Lap',bpm:124,root:58,sc:'maj',prog:[0,4,5,3],d:4,b:0,lead:'square'},
 {k:'rooftop',n:'Rooftop Jump',bpm:116,root:62,sc:'maj',prog:[0,5,3,4],d:5,b:4,lead:'square'},
 {k:'taxi',n:'Turbo Taxi',bpm:126,root:59,sc:'min',prog:[0,6,5,4],d:2,b:2,lead:'sawtooth'},
 {k:'candy',n:'Candy Cones',bpm:108,root:67,sc:'maj',prog:[0,3,0,4],d:1,b:1,lead:'triangle'},
 {k:'greenlight',n:'Green Light Go',bpm:122,root:64,sc:'maj',prog:[0,4,5,3],d:6,b:0,lead:'square'},
 {k:'party',n:'Parking Party',bpm:120,root:60,sc:'maj',prog:[5,3,0,4],d:4,b:5,lead:'square'},
 {k:'zigzag',n:'Zigzag Lane',bpm:110,root:57,sc:'min',prog:[0,2,5,4],d:0,b:3,lead:'sawtooth'},
 {k:'icecream',n:'Ice Cream Truck',bpm:98,root:65,sc:'maj',prog:[0,1,3,4],d:3,b:1,lead:'triangle'},
 {k:'bumper',n:'Bumper Cars',bpm:130,root:62,sc:'min',prog:[0,5,6,4],d:2,b:5,lead:'square'},
 {k:'lucky',n:'Lucky Lane',bpm:106,root:63,sc:'maj',prog:[0,2,3,4],d:6,b:4,lead:'triangle'},
 {k:'skyline',n:'Skyline Sprint',bpm:124,root:61,sc:'min',prog:[5,6,0,4],d:5,b:2,lead:'sawtooth'}];
// build a catchy 4-bar hook per track: A, A', A, cadence
function makeHook(T){if(T.hook)return T.hook;const r=mulberry32(hashStr('hook:'+T.k)),S=SCALES[T.sc];
 const RH=[[0,3,6,8,10,12],[0,2,4,6,8,11,14],[0,3,6,10,12,14],[0,4,6,8,12],[2,4,7,10,12,14],[0,2,3,6,8,10,12,14]];
 const rh=RH[Math.floor(r()*RH.length)],rh2=RH[Math.floor(r()*RH.length)];let deg=4+Math.floor(r()*3);
 const bar=(ch,rhy,end)=>{const notes=new Array(16).fill(null);rhy.forEach((st,i)=>{const strong=st%4===0;
   if(strong){const tones=[ch,ch+2,ch+4,ch+7].map(x=>x+7);let best=tones[0];for(const tn of tones)if(Math.abs(tn-deg)<Math.abs(best-deg))best=tn;deg=best}
   else deg+=[-1,1,1,-1,2,-2,0][Math.floor(r()*7)];deg=Math.max(3,Math.min(13,deg));
   if(end&&i===rhy.length-1)deg=7+ch;notes[st]=deg});return notes};
 const A=bar(T.prog[0],rh),B=bar(T.prog[1],rh2),A2=bar(T.prog[2],rh),C=bar(T.prog[3],rh2,true);
 T.hook=[A,B,A2,C].map(n=>n.map(d=>d==null?null:T.root+12+S[((d%7)+7)%7]+12*Math.floor(d/7)-12));return T.hook}
let popIdx=0,popStep=0,popWant=0;
function popTrackFor(){return popIdx}
function drum(kind,t){const g=AC.createGain();g.connect(musicG);
 if(kind==='k'){const o=AC.createOscillator();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+0.16);env(g,t,0.002,0.42,0.26);o.connect(g);o.start(t);o.stop(t+0.32)}
 else{const s=AC.createBufferSource();s.buffer=noiseBuf;const f=AC.createBiquadFilter();
  if(kind==='s'){f.type='bandpass';f.frequency.value=1900;f.Q.value=0.7;env(g,t,0.002,0.16,0.16);const o=AC.createOscillator();o.type='triangle';o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(140,t+0.08);const g2=AC.createGain();env(g2,t,0.002,0.08,0.08);o.connect(g2);g2.connect(musicG);o.start(t);o.stop(t+0.12)}
  else if(kind==='c'){f.type='highpass';f.frequency.value=5000;env(g,t,0.003,0.06,1.1)}
  else{f.type='highpass';f.frequency.value=8000;env(g,t,0.001,0.035,0.035)}
  s.connect(f);f.connect(g);s.start(t);s.stop(t+(kind==='c'?1.2:0.25))}}
function tone(type,freq,t,a,peak,dec,cut,dest){const o=AC.createOscillator();o.type=type;o.frequency.value=freq;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;const g=AC.createGain();env(g,t,a,peak,dec);o.connect(f);f.connect(g);g.connect(dest||musicG);o.start(t);o.stop(t+a+dec+0.05)}
function schedPop(){
 const want=popTrackFor();if(want!==popWant){popWant=want}
 let T=POP[popIdx];const e16=60/T.bpm/4;
 if(nextT<AC.currentTime-0.5)nextT=AC.currentTime+0.05;
 while(nextT<AC.currentTime+0.3){
  if(popStep%16===0&&popWant!==popIdx){popIdx=popWant;popStep=0;T=POP[popIdx]}
  const t=nextT,st=popStep%16,bar=Math.floor(popStep/16),sec=Math.floor(bar/8)%2,S=SCALES[T.sc],D=DRUMS[T.d],hook=makeHook(T);
  const deg=T.prog[bar%4],chord=[0,2,4].map(i=>T.root+S[(deg+i)%7]+12*Math.floor((deg+i)/7));
  const intro=popStep<64&&bar<2;
  // drums
  if(!intro){if(D.k[st]==='x')drum('k',t);if(D.s[st]==='x')drum('s',t);if(D.h[st]==='x'&&(sec||st%2===0))drum('h',t)}else if(st%4===0)drum('h',t);
  if(st===0&&bar%8===0&&sec)drum('c',t);
  if(bar%8===7&&st>=12&&!intro)drum('s',t);
  // bass
  const bp=BASS[T.b];if(bp[st]==='x'){const oct=(T.b===2&&st%4===2)?12:0;tone('sawtooth',mtof(chord[0]-24+oct),t,0.005,0.09,e16*1.6,520)}
  // chord stabs on the offbeats, pad on the downbeat
  if(st===0)for(const n of chord)tone('triangle',mtof(n),t,0.04,0.014,e16*14,1400,musicBus);
  if(sec&&(st===2||st===6||st===10||st===14))for(const n of chord)tone('square',mtof(n+12),t,0.003,0.009,e16*1.2,2200);
  // the hook: full in the chorus, sparse an octave down in the verse
  const hn=hook[bar%4][st];
  if(hn!=null&&!intro){if(sec){tone(T.lead,mtof(hn),t,0.006,0.05,e16*2.2,2600,musicBus);tone('sine',mtof(hn+12),t,0.006,0.015,e16*2,4000,musicBus)}else if(st%4===0||Math.random()<0.25)tone('triangle',mtof(hn),t,0.008,0.04,e16*2.5,1800,musicBus)}
  // sparkly arpeggio in the chorus
  if(sec&&st%2===1)tone('sine',mtof(chord[(st>>1)%3]+24),t,0.003,0.012,e16*1.3,5000,musicBus);
  nextT+=e16;popStep++;
 }
}
// ---------- lo-fi music: original synthesized chill beats (swung drums, warm keys, vinyl crackle) ----------
const LOFI_PROG=[
 {m:0,c:[[2,5,9,12],[-5,-1,2,5],[0,4,7,11],[-3,0,4,7]]},
 {m:0,c:[[0,4,7,11],[-3,0,4,7],[2,5,9,12],[-5,0,2,5]]},
 {m:1,c:[[0,3,7,10],[5,8,12,15],[0,3,7,10],[-2,2,5,9]]},
 {m:0,c:[[5,9,12,16],[4,7,11,14],[2,5,9,12],[0,4,7,11]]},
 {m:1,c:[[0,3,7,14],[-4,0,3,7],[-7,-4,0,3],[-5,-2,2,5]]},
 {m:0,c:[[0,4,11,14],[5,9,12,16],[0,4,11,14],[-5,-1,2,9]]},
 {m:0,c:[[-3,0,4,7],[-7,-3,0,4],[0,4,7,11],[-5,-1,2,5]]},
 {m:1,c:[[2,5,8,12],[-5,-1,2,5],[0,3,7,10],[-4,0,3,7]]}];
const LDRUMS=[
 {k:'x.........x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},
 {k:'x......x..x.....',s:'....x.......x...',h:'x.x.x.x.x.x.x.xx'},
 {k:'x.....x...x..x..',s:'....x.......x..x',h:'x.x.x.x.x.x.x.x.'},
 {k:'x...x.....x.....',s:'....x.......x...',h:'..x...x...x...x.'},
 {k:'x.......x.x.....',s:'....x.......x...',h:'x.xxx.x.x.xxx.x.'}];
const LOFI=[
 {n:'Rainy Bus Stop',bpm:72,root:60,p:0,d:0,sw:0.22,keys:'sine',mel:'triangle',rain:1},
 {n:'Coffee Corner',bpm:80,root:62,p:1,d:1,sw:0.18,keys:'triangle',mel:'sine'},
 {n:'Midnight Meter',bpm:70,root:57,p:2,d:2,sw:0.25,keys:'sine',mel:'triangle'},
 {n:'Sleepy Garage',bpm:66,root:58,p:3,d:3,sw:0.2,keys:'sine',mel:'sine'},
 {n:'Late Bus Home',bpm:74,root:55,p:4,d:0,sw:0.24,keys:'triangle',mel:'triangle',rain:1},
 {n:'Vinyl Valet',bpm:84,root:63,p:5,d:4,sw:0.16,keys:'sine',mel:'square'},
 {n:'Cozy Taillights',bpm:76,root:59,p:6,d:1,sw:0.22,keys:'sine',mel:'triangle'},
 {n:'Notebook Doodles',bpm:82,root:64,p:0,d:2,sw:0.2,keys:'triangle',mel:'sine'},
 {n:'Warm Radiator',bpm:68,root:56,p:7,d:3,sw:0.26,keys:'sine',mel:'triangle'},
 {n:'Neon Puddles',bpm:78,root:61,p:2,d:4,sw:0.2,keys:'triangle',mel:'square',rain:1},
 {n:'Quiet Crosswalk',bpm:70,root:65,p:1,d:0,sw:0.24,keys:'sine',mel:'sine'},
 {n:'Slow Elevator',bpm:64,root:60,p:3,d:3,sw:0.18,keys:'sine',mel:'triangle'},
 {n:'Backseat Dreams',bpm:72,root:57,p:4,d:1,sw:0.22,keys:'triangle',mel:'sine'},
 {n:'Corner Bakery',bpm:86,root:62,p:5,d:2,sw:0.16,keys:'sine',mel:'triangle'},
 {n:'Polaroid Park',bpm:76,root:64,p:6,d:0,sw:0.2,keys:'triangle',mel:'square'},
 {n:'Moonlight Laundromat',bpm:68,root:58,p:7,d:4,sw:0.25,keys:'sine',mel:'sine',rain:1},
 {n:'Soft Headlights',bpm:74,root:63,p:0,d:3,sw:0.22,keys:'sine',mel:'triangle'},
 {n:'Sunday Pages',bpm:80,root:60,p:1,d:2,sw:0.18,keys:'triangle',mel:'sine'},
 {n:'Night Owl Lot',bpm:66,root:55,p:2,d:1,sw:0.26,keys:'sine',mel:'triangle'},
 {n:'Tea and Traffic',bpm:78,root:65,p:3,d:0,sw:0.2,keys:'triangle',mel:'square'},
 {n:'Rooftop Clouds',bpm:70,root:62,p:5,d:3,sw:0.22,keys:'sine',mel:'sine',rain:1},
 {n:'Dim Streetlamp',bpm:64,root:56,p:4,d:4,sw:0.24,keys:'sine',mel:'triangle'},
 {n:'Homework Break',bpm:84,root:61,p:6,d:2,sw:0.18,keys:'triangle',mel:'sine'}];
// a short, catchy melody per song (4 bars of 16ths, scale degrees), made once from the song name
function lofiMel(T){if(T.mel_)return T.mel_;const r=mulberry32(hashStr('lofi:'+T.n)),out=new Array(64).fill(null);
 const RH=[[0,3,6,10],[0,4,6,8,12],[2,6,8,12,14],[0,3,8,11],[0,6,10,12],[4,6,10,14]];
 const r1=RH[Math.floor(r()*RH.length)],r2=RH[Math.floor(r()*RH.length)];let d=4+Math.floor(r()*3);
 for(let b=0;b<4;b++){const rh=b%2?r2:r1;rh.forEach((st,i)=>{d+=[-2,-1,-1,1,1,2,0][Math.floor(r()*7)];d=Math.max(2,Math.min(9,d));
   if(b===3&&i===rh.length-1)d=5;out[b*16+st]=d})}
 return T.mel_=out}
let lofiIdx=0,lofiStep=0,lofiOut=null;
function lofiTrackFor(){return lofiIdx}
function lofiNoise(t,dur,type,f,q,peak,dest,a){const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=dur>0.45;const fl=AC.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();env(g,t,a||0.002,peak,dur);s.connect(fl);fl.connect(g);g.connect(dest);s.start(t,Math.random()*0.4);s.stop(t+dur+0.05)}
function schedLofi(){
 if(!lofiOut){lofiOut=AC.createBiquadFilter();lofiOut.type='lowpass';lofiOut.frequency.value=3200;lofiOut.Q.value=0.4;const lg=AC.createGain();lg.gain.value=1.9;lofiOut.connect(lg);lg.connect(musicG)}
 const want=lofiTrackFor();let T=LOFI[lofiIdx],e16=60/T.bpm/4;
 if(nextT<AC.currentTime-0.5)nextT=AC.currentTime+0.05;
 while(nextT<AC.currentTime+0.3){
  if(lofiStep%16===0&&want!==lofiIdx){lofiIdx=want;lofiStep=0;T=LOFI[lofiIdx];e16=60/T.bpm/4}
  const st=lofiStep%16,bar=Math.floor(lofiStep/16),t=nextT+(st%2?T.sw*e16:0),P=LOFI_PROG[T.p],ch=P.c[bar%4],R=T.root,D=LDRUMS[T.d];
  const intro=bar<2,brk=bar%16>=14,sc=P.m?[0,3,5,7,10]:[0,2,4,7,9];
  // warm keys: the chord on the downbeat, a softer push on the "and" of 2 every other bar
  if(st===0||(st===7&&bar%2===1)){const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=st?1200:1700;lp.connect(lofiOut);const pk=st?0.014:0.024,dur=st?e16*9:e16*15;
   for(const iv of ch){const f=mtof(R+iv-12);voiceM(T.keys,f,t,0.01,pk,dur,lp,Math.random()*10-5);voiceM('sine',f*2,t,0.004,pk*0.22,dur*0.35,lp)}}
  // round sine bass
  if(st===0||(!intro&&(st===10||(st===14&&bar%2===0)))){const n=R+ch[0]-24+(st===14?7:0);voiceM('sine',mtof(n),t,0.012,st?0.11:0.14,e16*(st?3:6),lofiOut)}
  // dusty drums
  if(!intro&&!brk){if(D.k[st]==='x')drumLofi('k',t);if(D.s[st]==='x')drumLofi('s',t);if(D.h[st]==='x'&&Math.random()>0.12)drumLofi('h',t)}
  else if(brk&&st%4===2)drumLofi('h',t);
  // melody in every other 4-bar section
  if(!intro&&Math.floor(bar/4)%2===1){const dg=lofiMel(T)[(bar%4)*16+st];if(dg!=null){const n=R+12+sc[dg%5]+12*Math.floor(dg/5);const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=T.mel==='square'?1300:2200;lp.connect(musicBus);voiceM(T.mel,mtof(n),t,0.01,T.mel==='square'?0.03:0.06,e16*4,lp,Math.random()*14-7)}}
  // vinyl: a soft hiss bed and little crackles
  if(st===0)lofiNoise(t,e16*16,'highpass',4500,0.5,0.0045,musicG,0.2);
  if(Math.random()<0.28)lofiNoise(t+Math.random()*e16,0.006,'bandpass',2000+Math.random()*3000,1.5,0.012+Math.random()*0.02,musicG);
  if(T.rain&&st%2===0)lofiNoise(t,e16*2.4,'bandpass',2500+Math.random()*3000,0.7,0.005,musicG,0.02);
  nextT+=e16;lofiStep++;
 }
}
function drumLofi(kind,t){const g=AC.createGain();g.connect(lofiOut);
 if(kind==='k'){const o=AC.createOscillator();o.type='sine';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(44,t+0.14);env(g,t,0.003,0.36,0.3);o.connect(g);o.start(t);o.stop(t+0.36)}
 else if(kind==='s'){g.disconnect();g.connect(musicBus);lofiNoise(t,0.14,'bandpass',1500,0.9,0.07,lofiOut);const o=AC.createOscillator();o.type='triangle';o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(130,t+0.06);env(g,t,0.002,0.03,0.08);o.connect(g);o.start(t);o.stop(t+0.12)}
 else{g.disconnect();lofiNoise(t,0.03,'highpass',6500,0.6,0.03,lofiOut,0.001)}}
let calmI=0;const calmIdx=()=>calmI;
function schedCalm(){
 const song=CALM[calmIdx()];const e8=60/song.bpm/2;
 if(nextT<AC.currentTime-0.5)nextT=AC.currentTime+0.05;
 while(nextT<AC.currentTime+0.3){
  const t=nextT,b=step%8,bar=Math.floor(step/8),ch=song.prog[bar%4],R=song.root;
  if(b===0){const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;lp.connect(musicBus);
   for(const iv of ch){voiceM('sine',mtof(R+iv-12),t,0.9,0.03,e8*8,lp);voiceM('triangle',mtof(R+iv-12),t,1.1,0.012,e8*8,lp,7)}}
  if(b===0||b===4)voiceM('sine',mtof(R+ch[0]-24+(b===4?7:0)),t,0.02,0.09,e8*3,musicBus);
  if(Math.random()<(b%2?0.22:0.42)){melIdx=Math.max(0,Math.min(9,melIdx+[-2,-1,-1,1,1,2,0][Math.floor(Math.random()*7)]));
   const sc=song.scale,note=R+12+sc[melIdx%5]+12*Math.floor(melIdx/5);voiceM(song.lead||'triangle',mtof(note),t,0.01,0.05,0.7,musicBus);voiceM('sine',mtof(note+12),t,0.01,0.012,0.4,musicBus)}
  if(b%2===1&&Math.random()<0.5){const s=AC.createBufferSource();s.buffer=noiseBuf;const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=7000;const g=AC.createGain();env(g,t,0.003,0.018,0.05);s.connect(hp);hp.connect(g);g.connect(musicBus);s.start(t);s.stop(t+0.1)}
  if(Math.random()<0.03)voiceM('sine',mtof(R+24+song.scale[Math.floor(Math.random()*5)]),t,0.01,0.025,1.4,musicBus);
  if(song.arp&&b%2===0){const n_=ch[(b>>1)%ch.length];voiceM('sine',mtof(R+n_+12),t,0.005,0.014,e8*2.5,musicBus)}
  if(song.bell&&b===6&&bar%2===1){const n_=R+24+song.scale[(bar*3)%5];voiceM('sine',mtof(n_),t,0.004,0.02,1.6,musicBus);voiceM('sine',mtof(n_)*2.76,t,0.002,0.004,0.5,musicBus)}
  if(song.hum&&b===0&&bar%2===0){const lp_=AC.createBiquadFilter();lp_.type='lowpass';lp_.frequency.value=420;lp_.connect(musicG);voiceM('sawtooth',mtof(R-24),t,1.4,0.02,e8*15,lp_,-6);voiceM('sawtooth',mtof(R-17),t,1.6,0.01,e8*15,lp_,5)}
  if(song.rain&&noiseBuf){const s_=AC.createBufferSource();s_.buffer=noiseBuf;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2500+Math.random()*3000;bp.Q.value=0.7;const g_=AC.createGain();env(g_,t,0.02,0.006,e8*1.2);s_.connect(bp);bp.connect(g_);g_.connect(musicBus);s_.start(t);s_.stop(t+e8*1.4)}
  nextT+=e8;step++;
 }
}
// ---------- destination music: 30 sunny place themes (pluck melody, bass, shaker), shuffled in with everything else ----------
// Each track: bpm, root, scale, chord loop, melody timbre, density, bass style, percussion, optional pad/arp/harmony/ambience.
const DSCALES={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],pent:[0,2,4,7,9],minpent:[0,3,5,7,10],lydian:[0,2,4,6,7,9,11],hijaz:[0,1,4,5,7,8,10]};
const DPROG={pop:[[0,[0,4,7]],[7,[0,4,7]],[9,[0,3,7]],[5,[0,4,7]]],pop2:[[0,[0,4,7]],[9,[0,3,7]],[5,[0,4,7]],[7,[0,4,7]]],
 dream:[[0,[0,4,7,11]],[9,[0,3,7,10]],[5,[0,4,7,11]],[7,[0,5,7]]],minor:[[0,[0,3,7]],[8,[0,4,7]],[3,[0,4,7]],[10,[0,4,7]]],
 dorian:[[0,[0,3,7,10]],[5,[0,4,7]],[0,[0,3,7,10]],[10,[0,4,7]]],folk:[[0,[0,4,7]],[5,[0,4,7]],[0,[0,4,7]],[7,[0,4,7,10]]],
 lydian:[[0,[0,4,7,11]],[2,[0,4,7]],[0,[0,4,7,11]],[11,[0,3,7,10]]],phryg:[[0,[0,4,7]],[1,[0,4,7]],[0,[0,4,7]],[10,[0,3,7]]],
 grand:[[0,[0,4,7]],[5,[0,4,7]],[9,[0,3,7]],[7,[0,4,7,10]]]};
const DEST=[
 {n:'Sunny Farms',bpm:112,root:60,sc:'pent',pr:'pop',mel:'pluck',den:.55,arp:'pluck',bass:'oompah',perc:'shaker'},
 {n:'Harbor Market',bpm:116,root:60,sc:'major',pr:'pop',mel:'reed',den:.55,arp:'pluck',bass:'oompah',perc:'shaker'},
 {n:'Ferry Pier',bpm:104,root:55,sc:'pent',pr:'pop2',mel:'steel',den:.5,arp:'marimba',bass:'sync',perc:'soft',amb:'waves'},
 {n:'Signal Yards',bpm:112,root:50,sc:'dorian',pr:'dorian',mel:'square',den:.6,arp:'chip',bass:'sync',perc:'funk'},
 {n:'Old Town',bpm:96,root:57,sc:'minor',pr:'minor',mel:'musicbox',den:.5,pad:1,bass:'half',perc:'soft',amb:'chime'},
 {n:'Snowcap Village',bpm:88,root:63,sc:'pent',pr:'dream',mel:'bell',den:.38,pad:1,bass:'sparse',perc:'soft',amb:'chime'},
 {n:'Desert Oasis',bpm:100,root:50,sc:'hijaz',pr:'phryg',mel:'pluck',den:.55,pad:1,bass:'sparse',perc:'hand'},
 {n:'Rainforest Depot',bpm:108,root:53,sc:'pent',pr:'pop2',mel:'marimba',den:.62,arp:'marimba',bass:'sync',perc:'shaker',amb:'birds'},
 {n:'Lantern Market',bpm:102,root:55,sc:'pent',pr:'folk',mel:'pluck',den:.55,pad:1,bass:'half',perc:'hand',amb:'chime'},
 {n:'Clockwork Heights',bpm:120,root:60,sc:'major',pr:'pop',mel:'musicbox',den:.6,arp:'musicbox',bass:'pulse',perc:'tick'},
 {n:'Coral Cove',bpm:112,root:58,sc:'pent',pr:'pop',mel:'steel',den:.58,arp:'steel',bass:'sync',perc:'shaker',amb:'waves'},
 {n:'Pinewood Camp',bpm:96,root:55,sc:'major',pr:'folk',mel:'pluck',den:.5,harm:1,bass:'oompah',perc:'soft',amb:'crackle'},
 {n:'Balloon Festival',bpm:124,root:62,sc:'major',pr:'pop',mel:'square',den:.6,arp:'pluck',bass:'pulse',perc:'pop'},
 {n:'Library Quarter',bpm:84,root:53,sc:'major',pr:'dream',mel:'felt',den:.42,pad:1,bass:'sparse',perc:'soft'},
 {n:'Robot Works',bpm:128,root:57,sc:'minpent',pr:'minor',mel:'chip',den:.65,arp:'chip',bass:'pulse',perc:'chip'},
 {n:'Candy Lane',bpm:118,root:63,sc:'pent',pr:'pop',mel:'marimba',den:.62,arp:'musicbox',bass:'sync',perc:'pop'},
 {n:'Volcano Spa',bpm:90,root:48,sc:'minpent',pr:'minor',mel:'marimba',den:.4,pad:1,bass:'sparse',perc:'hand',amb:'steam'},
 {n:'Moon Observatory',bpm:86,root:50,sc:'lydian',pr:'lydian',mel:'bell',den:.36,pad:1,bass:'sparse',perc:'soft',amb:'chime'},
 {n:'Harvest Fair',bpm:110,root:55,sc:'major',pr:'folk',mel:'fiddle',den:.58,harm:1,bass:'oompah',perc:'shaker'},
 {n:'Grand Terminus',bpm:116,root:60,sc:'major',pr:'grand',mel:'brass',den:.55,harm:1,arp:'pluck',bass:'oompah',perc:'grand'},
 {n:'Alpine Cable Car',bpm:98,root:62,sc:'pent',pr:'dream',mel:'bell',den:.4,pad:1,bass:'sparse',perc:'soft',amb:'chime'},
 {n:'Sakura Garden',bpm:92,root:57,sc:'pent',pr:'folk',mel:'pluck',den:.48,pad:1,bass:'half',perc:'hand',amb:'chime'},
 {n:'Pirate Cove',bpm:112,root:50,sc:'dorian',pr:'dorian',mel:'reed',den:.58,arp:'pluck',bass:'sync',perc:'shaker'},
 {n:'Aurora Fields',bpm:80,root:60,sc:'lydian',pr:'lydian',mel:'bell',den:.36,pad:1,bass:'sparse',perc:'soft',amb:'chime'},
 {n:'Jungle Ruins',bpm:104,root:53,sc:'minpent',pr:'minor',mel:'marimba',den:.58,arp:'marimba',bass:'sync',perc:'hand',amb:'birds'},
 {n:'Neon Arcade',bpm:132,root:64,sc:'major',pr:'pop',mel:'chip',den:.65,arp:'chip',bass:'pulse',perc:'chip'},
 {n:'Honeybee Hollow',bpm:114,root:59,sc:'major',pr:'folk',mel:'fiddle',den:.58,harm:1,bass:'oompah',perc:'shaker'},
 {n:'Glacier Express',bpm:100,root:55,sc:'minor',pr:'minor',mel:'felt',den:.46,pad:1,bass:'half',perc:'soft'},
 {n:'Mango Beach',bpm:118,root:60,sc:'pent',pr:'pop2',mel:'steel',den:.58,arp:'steel',bass:'sync',perc:'shaker',amb:'waves'},
 {n:'Starlight Carnival',bpm:122,root:62,sc:'major',pr:'grand',mel:'brass',den:.56,harm:1,arp:'musicbox',bass:'oompah',perc:'grand'}];
// timbre -> [oscillator, attack, peak, decay beats, lowpass]
const DTIM={pluck:['triangle',.004,.075,.9,3200],reed:['sawtooth',.03,.035,1.1,1500],steel:['sine',.003,.07,1.2,4200],
 square:['square',.004,.03,.55,2400],musicbox:['sine',.002,.06,1.5,5200],bell:['sine',.002,.055,2,4600],
 marimba:['sine',.003,.08,.6,2600],felt:['triangle',.02,.06,1.3,1300],chip:['square',.002,.028,.35,3200],
 fiddle:['sawtooth',.04,.03,1,1900],brass:['sawtooth',.05,.032,1.1,1600],pad:['sine',.5,.02,4,900],bass:['triangle',.008,.1,.9,700]};
function dnote(tim,midi,t,beat,vol){const v=DTIM[tim]||DTIM.pluck,f=mtof(midi);
 tone(v[0],f,t,v[1],v[2]*(vol||1),v[3]*beat,v[4],musicBus);
 if(tim==='musicbox'||tim==='bell')tone('sine',f*2.76,t,.002,v[2]*.25,v[3]*beat*.5,6000,musicBus);
 if(tim==='steel')tone('sine',f*2,t,.002,v[2]*.3,v[3]*beat*.6,5200,musicBus);
 if(tim==='pluck'||tim==='marimba')tone('sine',f*2,t,.002,v[2]*.22,v[3]*beat*.4,4200,musicBus)}
function dnoise(t,dur,f,q,peak,type){if(!noiseBuf)return;const s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=dur>.45;
 const fl=AC.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.value=f;fl.Q.value=q;const g=AC.createGain();
 env(g,t,.003,peak,dur);s.connect(fl);fl.connect(g);g.connect(musicG);s.start(t,Math.random()*.4);s.stop(t+dur+.05)}
function dkick(t,peak){const o=AC.createOscillator();o.type='sine';o.frequency.setValueAtTime(140,t);
 o.frequency.exponentialRampToValueAtTime(44,t+.14);const g=AC.createGain();env(g,t,.002,peak,.24);
 o.connect(g);g.connect(musicG);o.start(t);o.stop(t+.3)}
// 2-bar motif per track, seeded by name so every place always sounds like itself
function destMotif(T){if(T.motif)return T.motif;const r=mulberry32(hashStr('dest:'+T.n)),sc=DSCALES[T.sc],out=[];
 let deg=sc.length;for(let slot=0;slot<16;slot++){if(slot%4===0||r()<T.den){
  deg+= [-2,-1,-1,0,1,1,2,3][Math.floor(r()*8)];deg=Math.max(sc.length-3,Math.min(sc.length*2+2,deg));out.push([slot,deg])}}
 return T.motif=out}
let destIdx=0,destStep=0;
function schedDest(){const T=DEST[destIdx],beat=60/T.bpm,e8=beat/2,sc=DSCALES[T.sc],prog=DPROG[T.pr],motif=destMotif(T);
 if(nextT<AC.currentTime-.5)nextT=AC.currentTime+.05;
 while(nextT<AC.currentTime+.3){const t=nextT,s=destStep%64,bar=Math.floor(s/8),b8=s%8,phrase=Math.floor(s/16),slot=s%16;
  const[chRoot,chIv]=prog[bar%4],base=T.root+chRoot;
  // melody: motif over 4 phrases, third phrase lifts, last phrase resolves home
  for(const[ms,md]of motif){if(ms!==slot)continue;let deg=md;
   if(phrase===2&&((ms*7+destIdx)%10)<3)deg+=1;
   if(phrase===3&&slot>=12)deg=sc.length;
   let midi=T.root+12*Math.floor(deg/sc.length)+sc[deg%sc.length];
   if(slot%4===0){let best=midi;for(const o of[0,1])for(const iv of chIv){const m=base+iv+12*o;if(Math.abs(m-midi)<Math.abs(best-midi))best=m}midi=best}
   dnote(T.mel,midi,t,beat,1);
   if(T.harm&&slot%4===0)dnote(T.mel,midi-12,t,beat,.35)}
  if(b8===0&&T.pad)for(const iv of chIv.slice(0,3))dnote('pad',base+iv,t,beat,1);
  if(T.arp){const order=chIv.length>3?[0,1,2,1,0,1,2,3]:[0,1,2,1,0,1,2,1];
   dnote(T.arp,base+12+chIv[order[b8]%chIv.length],t,beat,.32)}
  // bass
  const rb=base-12,fifth=rb+7;
  const hits=T.bass==='oompah'?[[0,rb],[2,fifth],[4,rb],[6,fifth]]:T.bass==='pulse'?[[0,rb],[2,rb],[4,rb],[6,rb]]
   :T.bass==='sync'?[[0,rb],[3,rb],[4,fifth],[7,rb]]:T.bass==='sparse'?[[0,rb],[5,fifth]]:[[0,rb],[4,fifth]];
  for(const[hb,hm]of hits)if(hb===b8)dnote('bass',hm,t,beat,1);
  // percussion
  const P=T.perc;
  if(P==='shaker'){dnoise(t,.09,6500,.7,b8%2?.02:.032,'highpass');if(b8===0||b8===4)dkick(t,.14)}
  else if(P==='soft'){if(b8===0)dkick(t,.09);if(b8===4)dkick(t,.08);if(b8%2===1)dnoise(t,.08,6500,.7,.012,'highpass')}
  else if(P==='pop'||P==='chip'){if(b8%2===0)dkick(t,.16);else dnoise(t,.04,8000,.7,.02,'highpass');
   if(b8===2||b8===6)dnoise(t,.14,1800,.8,.05)}
  else if(P==='funk'){if(b8===0||b8===4)dkick(t,.17);if(b8===2||b8===6)dnoise(t,.13,1800,.8,.06);
   dnoise(t,.035,8500,.7,b8%2?.014:.022,'highpass')}
  else if(P==='tick'){dnote('musicbox',b8%2?91:96,t,beat,.3);if(b8===0||b8===4)dkick(t,.1)}
  else if(P==='hand'){if([0,3,4,7].includes(b8)){dkick(t,b8%4?.1:.15);dnoise(t,.06,5000,.8,.018,'highpass')}}
  else if(P==='grand'){if(b8===0||b8===4)dkick(t,.18);if(b8===2||b8===6)dnoise(t,.16,1700,.8,.06);
   dnoise(t,.08,6500,.7,.016,'highpass')}
  // ambience
  if(T.amb==='chime'&&b8===0&&bar%2===0)dnote('bell',T.root+24+sc[(bar*3+destIdx)%sc.length],t,beat,.3);
  if((T.amb==='waves'||T.amb==='steam')&&b8===0&&bar%2===0)dnoise(t,beat*8,900,.4,.012,'lowpass');
  if(T.amb==='birds'&&b8===6&&bar%3===1)tone('sine',mtof(T.root+31),t,.02,.014,.12,6000,musicBus);
  if(T.amb==='crackle'&&Math.random()<.3)dnoise(t,.02,3000+Math.random()*3000,1,.01);
  nextT+=e8;destStep++}}
const ALL=[...POP.map((s,i)=>['pop',i,s.n]),...CALM.map((s,i)=>['calm',i,s.n]),...LOFI.map((s,i)=>['lofi',i,s.n]),...DEST.map((s,i)=>['dest',i,s.n])];
let cur=-1,bag=[],genre='pop',lastLv=null;
function draw(){if(!bag.length){bag=[...ALL.keys()];for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
  if(bag.length>1&&bag[bag.length-1]===cur)[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]]}
 return bag.pop()}
function play(i){cur=i;const[g,k]=ALL[i];genre=g;if(g==='pop'){popIdx=popWant=k;popStep=0}else if(g==='lofi'){lofiIdx=k;lofiStep=0}else if(g==='dest'){destIdx=k;destStep=0}else{calmI=k;step=0;melIdx=2}if(AC)nextT=AC.currentTime+0.2}
const vol=()=>save.music===false?0:0.42;
function next(){if(!musicG||!AC){play(draw());return}const t=AC.currentTime;musicG.gain.cancelScheduledValues(t);musicG.gain.setTargetAtTime(0,t,0.08);
 setTimeout(()=>{play(draw());musicG.gain.cancelScheduledValues(AC.currentTime);musicG.gain.setTargetAtTime(vol(),AC.currentTime+0.05,0.35)},380)}
function sched(){if(!AC||save.music===false||(typeof document!=='undefined'&&document.hidden))return;try{if(genre==='lofi')schedLofi();else if(genre==='pop')schedPop();else if(genre==='dest')schedDest();else schedCalm()}catch(e){}}
function init(){if(musicG||!AC)return;try{
 musicG=AC.createGain();musicG.gain.value=vol();musicG.connect(AC.destination);musicBus=AC.createGain();musicBus.connect(musicG);
 const dl=AC.createDelay(2);dl.delayTime.value=0.46;const fb=AC.createGain();fb.gain.value=0.34;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1800;
 musicBus.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);const wet=AC.createGain();wet.gain.value=0.55;lp.connect(wet);wet.connect(musicG);
 noiseBuf=AC.createBuffer(1,AC.sampleRate*0.5,AC.sampleRate);const ch=noiseBuf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
 if(cur<0)play(draw());nextT=AC.currentTime+0.15;timer=setInterval(sched,60)}catch(e){musicG=null}}
// a new song for each new level; a restart of the same level keeps the song
function level(n){if(n===lastLv)return;lastLv=n;next()}
function setOn(on){save.music=on;persist();if(musicG){musicG.gain.cancelScheduledValues(AC.currentTime);musicG.gain.setTargetAtTime(vol(),AC.currentTime,0.2)}}
return{init,next,level,setOn,name:()=>cur>=0?ALL[cur][2]:'',count:ALL.length,_draw:draw,_cur:()=>cur}
})();
