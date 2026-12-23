// ===== Route Fork destinations (levels 11-1000) =====
// Additive save data only: a choice dresses its 10-level block and biases
// existing mechanics/objectives. It never changes progress, rewards, prices,
// difficulty roles, or the save key. Music per destination is Phase 2.
const FORK_TOWNS=[
 ['harbor-market','Harbor Market','#e8572a','#0e7c7b','market','Ana','🏠 Garages','🚩 Groups','Market stall'],
 ['ferry-pier','Ferry Pier','#1673b8','#e23b3b','ferry','Maya','⛴️ Ferry','🧳 Luggage','Ferry dock'],
 ['signal-yards','Signal Yards','#d98a00','#14666b','signal','Theo','◐ Split Cars','🚦 Lights','Signal gantry'],
 ['old-town','Old Town','#7a3b8f','#c98a12','terminus','Bram','🧳 Luggage','↩️ Turns','Clock arch'],
 ['sunny-farms','Sunny Farms','#58a832','#f2b705','market','Pip','🚩 Groups','🎩 Limos','Barn'],
 ['snowcap-village','Snowcap Village','#5aa7d6','#23406b','signal','Noor','❓ Mystery','🚧 Barriers','Snow cabin'],
 ['desert-oasis','Desert Oasis','#d9903f','#159a8c','ferry','Sana','🧭 Scattered','🌉 Gate','Oasis arch'],
 ['rainforest-depot','Rainforest Depot','#16875a','#b7d43c','market','Rio','🚪 Split','🎨 Paint','Waterfall'],
 ['lantern-market','Lantern Market','#c2187a','#ff8a00','market','Mei','❓ Mystery','🎨 Paint','Lanterns'],
 ['clockwork-heights','Clockwork Heights','#b0662a','#425466','signal','Otto','⛓️ Tandems','🚦 Lights','Gear tower'],
 ['coral-cove','Coral Cove','#00a6a6','#ff6f61','ferry','Lina','⛴️ Ferry','🚩 Groups','Lighthouse'],
 ['pinewood-camp','Pinewood Camp','#2e6b4f','#e8d8a8','market','Ash','🏠 Garages','🚧 Barriers','Campfire'],
 ['balloon-festival','Balloon Festival','#3a9ad9','#ff7eb6','ferry','Sky','🧭 Scattered','🎩 Limos','Balloons'],
 ['library-quarter','Library Quarter','#7b2d43','#d9a441','terminus','Ivy','🔓 Locked','❓ Mystery','Library arch'],
 ['robot-works','Robot Works','#607d8b','#00bcd4','signal','Bolt','◐ Split Cars','⛓️ Tandems','Robot works'],
 ['candy-lane','Candy Lane','#ff5f9e','#3ecf8e','market','Coco','🎨 Paint','🚩 Groups','Candy signs'],
 ['volcano-spa','Volcano Spa','#37474f','#ff5722','terminus','Koa','🚛 Heavy','🌉 Gate','Steam pools'],
 ['moon-observatory','Moon Observatory','#3949ab','#cfd8dc','signal','Luna','❓ Mystery','🚦 Lights','Observatory'],
 ['harvest-fair','Harvest Fair','#e67e22','#795548','market','Fern','🧳 Luggage','🎩 Limos','Fair wheel'],
 ['grand-terminus','Grand Terminus','#6a1b9a','#ffb300','terminus','Bram','🏰 Grand','✨ Mix','Grand clock']];
const FORK_VARIANTS=[['dawn','Dawn'],['festival','Festival'],['rainy','Rainy Day'],['night','Night Lights'],['grand','Grand Day']];
const FORK_QUEUE='harbor-market-dawn ferry-pier-dawn signal-yards-dawn old-town-dawn sunny-farms-dawn snowcap-village-dawn desert-oasis-dawn rainforest-depot-dawn lantern-market-dawn clockwork-heights-dawn coral-cove-dawn pinewood-camp-dawn balloon-festival-dawn library-quarter-dawn robot-works-dawn candy-lane-dawn volcano-spa-dawn moon-observatory-dawn harvest-fair-dawn grand-terminus-dawn rainforest-depot-festival lantern-market-festival clockwork-heights-festival coral-cove-festival pinewood-camp-festival balloon-festival-festival library-quarter-festival robot-works-festival candy-lane-festival volcano-spa-festival moon-observatory-festival harvest-fair-festival grand-terminus-festival harbor-market-festival ferry-pier-festival signal-yards-festival old-town-festival sunny-farms-festival snowcap-village-festival desert-oasis-festival robot-works-rainy candy-lane-rainy volcano-spa-rainy moon-observatory-rainy harvest-fair-rainy grand-terminus-rainy harbor-market-rainy ferry-pier-rainy signal-yards-rainy old-town-rainy sunny-farms-rainy snowcap-village-rainy desert-oasis-rainy rainforest-depot-rainy lantern-market-rainy clockwork-heights-rainy coral-cove-rainy pinewood-camp-rainy balloon-festival-rainy library-quarter-rainy ferry-pier-night signal-yards-night old-town-night sunny-farms-night snowcap-village-night desert-oasis-night rainforest-depot-night lantern-market-night clockwork-heights-night coral-cove-night pinewood-camp-night balloon-festival-night library-quarter-night robot-works-night candy-lane-night volcano-spa-night moon-observatory-night harvest-fair-night grand-terminus-night harbor-market-night lantern-market-grand clockwork-heights-grand coral-cove-grand pinewood-camp-grand balloon-festival-grand library-quarter-grand robot-works-grand candy-lane-grand volcano-spa-grand moon-observatory-grand harvest-fair-grand grand-terminus-grand harbor-market-grand ferry-pier-grand signal-yards-grand old-town-grand sunny-farms-grand snowcap-village-grand desert-oasis-grand rainforest-depot-grand'.split(' ');
const FORK_BY_ID={};
FORK_TOWNS.forEach((t,ti)=>FORK_VARIANTS.forEach((v,vi)=>{
 const d={id:t[0]+'-'+v[0],town:t[0],townIndex:ti,name:t[1],variant:v[0],variantIndex:vi,variantName:v[1],
  label:t[1]+' '+v[1],accent:t[2],accent2:t[3],family:t[4],char:t[5],bias:[t[6],t[7]],sign:t[8]};
 FORK_BY_ID[d.id]=d;
}));
const forkValidId=id=>!!FORK_BY_ID[id];
function forkSeedQueue(){const m=Math.max(1,+save.max||1);return m<=10?0:clamp(Math.floor((m-11)/10),0,98)}
function forkInit(){
 save.fork=save.fork&&typeof save.fork==='object'&&!Array.isArray(save.fork)?save.fork:{};
 const F=save.fork;F.v=1;
 F.queue=clamp(Math.floor(+F.queue||0),0,100);
 if(!F.seeded){F.queue=Math.max(F.queue,forkSeedQueue());F.seeded=1}
 F.seq=Math.max(0,+F.seq||0);
 F.carry=forkValidId(F.carry)?F.carry:null;
 F.choices=F.choices&&typeof F.choices==='object'&&!Array.isArray(F.choices)?F.choices:{};
 for(const k of Object.keys(F.choices)){
  const start=+k;
  if(start<11||start>991||start%10!==1||!forkValidId(F.choices[k]))delete F.choices[k];
 }
 F.visited=F.visited&&typeof F.visited==='object'&&!Array.isArray(F.visited)?F.visited:{};
 for(const k of Object.keys(F.visited))if(!forkValidId(k))delete F.visited[k];
 const p=F.pending;
 F.pending=p&&typeof p==='object'&&+p.after>=10&&+p.after<=990&&+p.after%10===0&&forkValidId(p.a)&&forkValidId(p.b)&&p.a!==p.b&&!F.choices[+p.after+1]
  ?{after:+p.after,a:p.a,b:p.b}:null;
 return F;
}
function forkBlockStart(n){n=+n||1;return n<11?1:11+Math.floor((n-11)/10)*10}
function destinationForLevel(n){
 if(+n<11||+n>1000)return null;
 const id=forkInit().choices[forkBlockStart(n)];
 return id?FORK_BY_ID[id]:null;
}
function forkOffer(){
 const F=forkInit();
 if(F.pending)return F.pending;
 const a=F.carry||FORK_QUEUE[F.queue],b=FORK_QUEUE[F.queue+(F.carry?0:1)];
 return a&&b?{a,b}:null;
}
function forkPendingForWin(n,frontier){
 const F=forkInit();
 if(!frontier||n<10||n>=1000||n%10!==0||F.choices[n+1])return F.pending&&F.pending.after===n?F.pending:null;
 if(F.pending)return F.pending.after===n?F.pending:null;
 const offer=forkOffer();if(!offer)return null;
 F.pending={after:n,a:offer.a,b:offer.b};persist();return F.pending;
}
function chooseFork(id){
 const F=forkInit(),p=F.pending;
 if(!p||(id!==p.a&&id!==p.b))return null;
 const start=p.after+1;
 if(F.choices[start])return FORK_BY_ID[F.choices[start]];
 const other=id===p.a?p.b:p.a,hadCarry=!!F.carry;
 F.choices[start]=id;F.visited[id]=start;F.carry=other;
 F.queue=clamp(F.queue+(hadCarry?1:2),0,100);F.pending=null;F.seq++;
 persist();return FORK_BY_ID[id];
}
function forkRgba(hex,a){
 const n=parseInt(hex.slice(1),16);
 return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';
}
function destinationStyle(d){
 if(!d)return null;
 const v=d.variant;
 const accent=v==='night'?mix(d.accent,'#101a3a',.28):v==='rainy'?mix(d.accent,'#607d8b',.32):v==='grand'?mix(d.accent,'#ffb300',.18):d.accent;
 const accent2=v==='night'?'#ffd76a':v==='festival'?mix(d.accent2,'#ffffff',.12):d.accent2;
 const base=v==='night'?mix(accent,'#101a3a',.58):v==='rainy'?mix(accent,'#d7e4df',.72):mix(accent,'#ffffff',.68);
 const island=v==='night'?mix(accent2,'#16294a',.45):mix(accent2,'#ffffff',.74);
 return{k:d.family,accent,accent2,base,island,lot:forkRgba(accent,v==='night'?.24:.20),
  edge:v==='night'?'#23406b':v==='rainy'?mix(accent,'#4f7d6b',.55):mix(accent,'#57a85a',.38),
  edge2:v==='night'?'#16294a':v==='rainy'?mix(accent2,'#38604f',.55):mix(accent2,'#3f8a4c',.45),
  bay:mix(accent,'#ffffff',.62),sign:d.sign,district:d.label,destination:d};
}
forkInit();
