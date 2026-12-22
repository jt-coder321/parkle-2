// ===== music: 30 destination songs, all made live in code (they replaced every older song) =====
// One shuffled playlist: a random song when the game opens and on every new level, never the same
// song twice in a row, and no song repeats until all 30 have played once.
const MUSIC=(()=>{
let musicG=null,musicBus=null,noiseBuf=null,nextT=0,timer=null;
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function tone(type,freq,t,a,peak,dec,cut,dest){const o=AC.createOscillator();o.type=type;o.frequency.value=freq;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;const g=AC.createGain();env(g,t,a,peak,dec);o.connect(f);f.connect(g);g.connect(dest||musicG);o.start(t);o.stop(t+a+dec+0.05)}
// ---------- destination music: 30 sunny place themes (pluck melody, bass, shaker), the whole playlist ----------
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
const ALL=DEST.map((s,i)=>[i,s.n]);
let cur=-1,bag=[],lastLv=null;
function draw(){if(!bag.length){bag=[...ALL.keys()];for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
  if(bag.length>1&&bag[bag.length-1]===cur)[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]]}
 return bag.pop()}
function play(i){cur=i;destIdx=ALL[i][0];destStep=0;if(AC)nextT=AC.currentTime+0.2}
const vol=()=>save.music===false?0:0.42;
function next(){if(!musicG||!AC){play(draw());return}const t=AC.currentTime;musicG.gain.cancelScheduledValues(t);musicG.gain.setTargetAtTime(0,t,0.08);
 setTimeout(()=>{play(draw());musicG.gain.cancelScheduledValues(AC.currentTime);musicG.gain.setTargetAtTime(vol(),AC.currentTime+0.05,0.35)},380)}
function sched(){if(!AC||save.music===false||(typeof document!=='undefined'&&document.hidden))return;try{schedDest()}catch(e){}}
function init(){if(musicG||!AC)return;try{
 musicG=AC.createGain();musicG.gain.value=vol();musicG.connect(AC.destination);musicBus=AC.createGain();musicBus.connect(musicG);
 const dl=AC.createDelay(2);dl.delayTime.value=0.46;const fb=AC.createGain();fb.gain.value=0.34;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1800;
 musicBus.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);const wet=AC.createGain();wet.gain.value=0.55;lp.connect(wet);wet.connect(musicG);
 noiseBuf=AC.createBuffer(1,AC.sampleRate*0.5,AC.sampleRate);const ch=noiseBuf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
 if(cur<0)play(draw());nextT=AC.currentTime+0.15;timer=setInterval(sched,60)}catch(e){musicG=null}}
// a new song for each new level; a restart of the same level keeps the song
function level(n){if(n===lastLv)return;lastLv=n;next()}
function setOn(on){save.music=on;persist();if(musicG){musicG.gain.cancelScheduledValues(AC.currentTime);musicG.gain.setTargetAtTime(vol(),AC.currentTime,0.2)}}
return{init,next,level,setOn,name:()=>cur>=0?ALL[cur][1]:'',count:ALL.length,_draw:draw,_cur:()=>cur}
})();
