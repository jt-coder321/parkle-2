// ===== the eight new ideas from the design doc =====
let grpOwner={},fulls=0,lugShown=false,ltDone=-1,ferry=null,arcs=[],ladder=0,lastBT=-9,lastBC=-1,parkSeq=0;
function grpLeft(g){let n=0;for(const q of ring)if(q&&q.g===g)n++;for(const F of feeders)for(const q of F.q)if(q.g===g)n++;return n}
const sideRoom=(b,c)=>b.sc===undefined?(c===b.color?b.cap-(b.res||0)-(b.hold||0):0)
 :c===b.color?b.cap/2-((b.res||0)-(b.res2||0)):c===b.sc?b.cap/2-(b.res2||0):0;
function canBoard(q,b){if(q.c!==b.color&&q.c!==b.sc)return false;if(q.lug&&fulls<1)return false;
 if(b.slot===7&&ferry&&!ferry.dock)return false;
 const hold=b.hold||0;
 if(q.g!==undefined){const o=grpOwner[q.g];if(o!==undefined){if(o===b.id)return sideRoom(b,q.c)>0;const ob=buses[o];if(ob&&ob.st==='park')return false;delete grpOwner[q.g]}
  const n=grpLeft(q.g);if(b.sc===undefined&&b.res+hold+n<=b.cap)return true;
  if(b.sc!==undefined&&sideRoom(b,q.c)>=n)return true;
  return sideRoom(b,q.c)>0&&!grpFits(q.c,n)}
 return sideRoom(b,q.c)>0}
function wantsMore(b){return b.res+(b.hold||0)<b.cap||(b.hold||0)>0}
// J's fill rule (Dec 30, 2026): when two parked cars share a color, that
// color's queue fills the FIRST-parked car completely before anyone boards
// the next one; a color never splits across same-color cars while the
// earlier car can still take the rider. order = parked cars in park-arrival
// order (the boarding pass's list). A rider is claimed for an earlier car
// while canBoard says that car could take them right now. Two exemptions:
// Pull is the player's explicit override for one car, and a tourist group
// that already belongs to this car keeps boarding it (groups never split).
function fillClaimed(q,b,order){if(q.pull===b.id)return false;if(q.g!==undefined&&grpOwner[q.g]===b.id)return false;
 for(const a of order){if(a===b)break;if(a.st==='park'&&canBoard(q,a))return true}return false}
function grpFits(c,n){for(const v of buses)if(v.st!=='gone'&&v.st!=='leave'&&sideRoom(v,c)>=n)return true;return false}
function onBoard(q,b){if(q.g===undefined)return;if(grpOwner[q.g]===b.id){b.hold=Math.max(0,(b.hold||0)-1);return}
 const n=grpLeft(q.g);if(b.sc===undefined&&b.res+(b.hold||0)+1+n<=b.cap){grpOwner[q.g]=b.id;b.hold=(b.hold||0)+n}}  // the rider being released is already off the ring
function anyBoardable(){for(const sl of slots){if(sl.bus<0)continue;const b=buses[sl.bus];if(b.st!=='park'||!wantsMore(b))continue;for(const q of ring)if(q&&canBoard(q,b))return true}return false}
const grey=i=>slots[i]&&slots[i].open&&slots[i].k==='open';
function freePair(){for(let i=1;i<slots.length-1;i++)if(grey(i)&&grey(i+1)&&slots[i].bus<0&&slots[i+1].bus<0)return i;return-1}
function freeGrey(){let n=0;for(let i=1;i<slots.length;i++)if(grey(i)&&slots[i].bus<0)n++;return n}
function parkCenter(b){if(b.slot2!==undefined)return[(SLOT_X(b.slot)+SLOT_X(b.slot2))/2,L.slotY];return slotCenter(b.slot)}
function planBay(b,taken){
 const occS=slots.map(sl=>sl.bus);
 if(taken)for(const i of taken)occS[i]=-2;
 const freeGreyAt=i=>grey(i)&&occS[i]<0&&occS[i]!==-2;
 if(b.heavy){
  for(let i=1;i<slots.length-1;i++)if(freeGreyAt(i)&&freeGreyAt(i+1))return{slot:i,slot2:i+1};
  let fg=0;for(let i=1;i<slots.length;i++)if(freeGreyAt(i))fg++;
  if(fg<2)return null;
  for(let f=1;f<slots.length;f++){if(!freeGreyAt(f))continue;
   for(const n of[f+1,f-1]){if(!grey(n)||occS[n]<0)continue;
    const v=buses[occS[n]];if(!v||v.st!=='park'||v.slot2!==undefined||v.slot!==n)continue;
    if(jumpers.some(j=>j.b===v))continue;
    for(let g=1;g<slots.length;g++){if(g===f||g===n||!freeGreyAt(g))continue;
     const sim=occS.slice();sim[n]=-1;sim[g]=v.id;
     for(let i=1;i<slots.length-1;i++)
      if(grey(i)&&grey(i+1)&&sim[i]<0&&sim[i]!==-2&&sim[i+1]<0&&sim[i+1]!==-2)
       return{slot:i,slot2:i+1,slide:{v,from:n,to:g}}}}}
  return null}
 for(let i=1;i<slots.length;i++)if(slotOk(i)&&!(taken&&taken.has(i)))return{slot:i};
 return null}
function commitBay(b,plan){
 if(plan.slide){const{v,from,to}=plan.slide,ox_=parkCenter(v)[0];
  slots[from].bus=-1;slots[to].bus=v.id;v.slot=to;v.slide=ox_-parkCenter(v)[0];sfx('tap')}
 b.slot=plan.slot;
 if(plan.slot2!==undefined)b.slot2=plan.slot2;else delete b.slot2;
 slots[plan.slot].bus=b.id;
 if(plan.slot2!==undefined)slots[plan.slot2].bus=b.id;
 return true}
function claim(b,plan){plan=plan||planBay(b);return plan?commitBay(b,plan):false}
function bayFree(b){return !!planBay(b)}
function tandemGo(b){const p=buses[b.tan];if(!p||p.st!=='lot')return null;
 let pathOk=false;
 for(const[a,c]of[[b,p],[p,b]]){if(!pathCheck(a,occ,lv.cols,lv.rows).ok)continue;
  const cs=cellsOf(a);cs.forEach(([x,y])=>occ[y*lv.cols+x]=-1);const ok=pathCheck(c,occ,lv.cols,lv.rows).ok;cs.forEach(([x,y])=>occ[y*lv.cols+x]=a.id);
  if(!ok)continue;pathOk=true;
  const pa=planBay(a);if(!pa)continue;
  const taken=new Set([pa.slot]);if(pa.slot2!==undefined)taken.add(pa.slot2);
  if(pa.slide)taken.add(pa.slide.to);
  const pc=planBay(c,taken);if(pc)return{a,c,plans:[pa,pc]}}
 return{why:pathOk?'spots':'path'}}
function sendOff(b,dly,plan){plan=plan||planBay(b);if(!plan)return false;
 commitBay(b,plan);leaveLot(b);b.st='drive';b.brk=0;b.rv=0;b.rt=plan.route||(END.on?endDispatchRoute(b,b.slot):null)||ringRoute(b,b.slot);b.d=0;b.v=0;b.hd=hAng(b)+(b.jit||0);b.dly=dly||0;return true}
function lightsSettle(){if(ltDone===dep||gars.some(g=>g.cool>=0))return;ltDone=dep;
 const lts=buses.filter(o=>o.lt&&o.st==='lot');if(!lts.length)return;
 for(const o of buses){if(o.st!=='lot'&&o.st!=='belt')continue;if(o.lock>dep||(lv.split&&!partOpen&&o.part===2))continue;if(canGo(o,occ,lv.cols,lv.rows)>=0)return}
 lts.forEach(flip);sfx('ui');moodTmp='😮';moodUntil=time+1}
function lightsOnLeave(){if(dep%3===0){const lts=buses.filter(o=>o.lt&&o.st==='lot');if(lts.length){lts.forEach(flip);sfx('ui')}}}
function ferryTick(dt){if(!ferry)return;const sl=slots[7];ferry.t+=dt;
 const v=sl.bus>=0?buses[sl.bus]:null,busy=v&&(v.st==='drive'||v.st==='leave'||jumpers.some(j=>j.b===v));
 if(ferry.dock){if(ferry.t>9.5&&!busy){ferry.dock=false;ferry.t=0;sfx('lift')}}
 else if(ferry.t>4.5){ferry.dock=true;ferry.t=0;sfx('park')}
 const goal=ferry.dock?0:46;sl.dx+=(goal-sl.dx)*Math.min(1,dt*3)}
function boardNote(c){if(time-lastBT>1.5||c!==lastBC)ladder=0;else ladder=Math.min(ladder+1,9);lastBT=time;lastBC=c;return ladder}
function lugReveal(){if(lugShown||fulls<1)return;const any=ring.some(q=>q&&q.lug)||feeders.some(F=>F.q.some(q=>q.lug));lugShown=true;if(!any)return;
 for(let i=0;i<ring.length;i++){const q=ring[i];if(!q||!q.lug)continue;const[x,y]=cellXY(RP,Math.floor(i/NLR),i%NLR);for(let k=0;k<3;k++)fx.push({k:'spark',x,y,vx:(Math.random()-.5)*90,vy:-30-Math.random()*60,t:0,life:.5,c:COL[q.c].c})}
 sfx('lift');toast('🧳 Tickets found!',1400)}
var DB=null,USR=null,cloudT=0,cloudReady=false,nameChecked=false,namePrompted=false,ldT=0,ldRetry=0,ldRefresh=0,ldBusy=false;
const BOOT_AT=Date.now();
const cleanName=v=>String(v||'').replace(/\s+/g,' ').replace(/[^A-Za-z0-9 ]/g,'').replace(/ +/g,' ').trim().slice(0,16).replace(/ +$/,'');
// ===== Name filter: vulgar names are refused at entry =====
// List: LDNOOBW English list (Shutterstock, CC BY 4.0), normalized, plus
// common respellings. The check decodes leetspeak, drops spaces and
// collapses repeated letters, so 5h1t, f u c k and fuuuck all read as
// the plain word. Short words (3 letters) only block as a whole word or
// token, and known innocent words are allowlisted, so Classy, Bass,
// Assassin, Shiitake and Peacock stay allowed.
const BAD_NAME_WORDS=['2g1c','2girls1cup','acrotomophilia','alabamahotpocket','alaskanpipeline','anal','anilingus','anus','apeshit','arse','arsehole','ass','asshole','assmunch','autoerotic','babeland','babybatter','babyjuice','ballgag','ballgravy','ballkicking','balllicking','ballsack','ballsucking','bangbros','bangbus','bareback','barelylegal','barenaked','bastard','bastardo','bastinado','bbw','bdsm','beaner','beaners','beastiality','beavercleaver','beaverlips','bestiality','biatch','bigblack','bigbreasts','bigcock','bigknockers','bigtits','bimbos','birdlock','bitch','bitches','blackcock','blondeaction','blondeonblondeaction','blowjob','blowyourload','bluewaffle','blumpkin','bollocks','bondage','boner','boob','boobs','bootycall','brownshowers','brunetteaction','bukkake','bulldyke','bulletvibe','bullshit','bunghole','busty','butt','buttcheeks','butthole','cameltoe','camgirl','camslut','camwhore','carpetmuncher','chocolaterosebuds','cialis','circlejerk','clevelandsteamer','clit','clitoris','cloverclamps','clusterfuck','cock','cockhead','cocks','cocksucker','coon','coons','coprolagnia','coprophilia','cornhole','creampie','cum','cumming','cumshot','cumshots','cunnilingus','cunt','darkie','daterape','deepthroat','dendrophilia','dick','dickhead','dildo','dingleberries','dingleberry','dirtypillows','dirtysanchez','doggiestyle','doggystyle','dogstyle','dolcett','domination','dominatrix','dommes','donkeypunch','doubledong','doublepenetration','dpaction','dryhump','dvda','eatmyass','ejaculation','erotic','erotism','escort','eunuch','fag','faggot','fecal','felch','fellatio','feltch','femalesquirting','femdom','figging','fingerbang','fingering','fisting','footfetish','footjob','frotting','fuc','fuck','fuckbuttons','fuckin','fucking','fucktards','fudgepacker','fuk','futanari','fvck','gangbang','gaysex','genitals','giantcock','gic','girlon','girlontop','girlsgonewild','girlsicup','goatcx','goatse','goddamn','gokkun','goldenshower','goodpoop','googirl','goregasm','grope','groupsex','gspot','guro','handjob','hardcore','hentai','homoerotic','honkey','hooker','horny','hotcarl','hotchick','howtokill','howtomurder','hugefat','humping','incest','intercourse','jackoff','jailbait','jellydonut','jerkoff','jigaboo','jiggaboo','jiggerboo','jizz','juggs','kike','kinbaku','kinkster','kinky','knobbing','kunt','leatherrestraint','leatherstraightjacket','lemonparty','livesex','lolita','lovemaking','makemecome','malesquirting','masturbate','masturbating','masturbation','menageatrois','milf','missionaryposition','mong','motherfucker','moundofvenus','mrhands','muffdiver','muffdiving','nambla','nawashi','negro','neonazi','nigga','nigger','nignog','nimphomania','nipple','nipples','nsfw','nsfwimages','nude','nudity','nutten','nympho','nymphomania','octopussy','omorashi','onecuptwogirls','oneguyonejar','orgasm','orgy','paedophile','paki','panties','panty','pedobear','pedophile','pegging','penis','phonesex','phuck','phuk','pieceofshit','pikey','piss','pissing','pisspig','playboy','pleasurechest','polesmoker','ponyplay','poof','poon','poontang','poopchute','porn','porno','pornography','princealbertpiercing','pthc','pubes','punany','pussi','pussy','queaf','queef','quim','raghead','ragingboner','rape','raping','rapist','rectum','retard','retarded','reversecowgirl','rimjob','rimming','rosypalm','rosypalmandher5sisters','rosypalmandherssisters','rustytrombone','sadism','santorum','scat','schlong','scissoring','semen','sex','sexcam','sexo','sexual','sexuality','sexually','sexy','shavedbeaver','shavedpussy','shemale','shibari','shit','shitblimp','shite','shitface','shithead','shithole','shitshow','shitstorm','shitty','shota','shrimping','shyt','skeet','slanteye','slut','smut','snatch','snowballing','sodomize','sodomy','spastic','spic','splooge','sploogemoose','spooge','spreadlegs','spunk','strapon','strappado','stripclub','styledoggy','suck','sucks','suicidegirls','sultrywomen','swastika','swinger','taintedlove','tastemy','teabagging','threesome','throating','thumbzilla','tiedup','tightwhite','tit','tits','titties','titty','tongueina','topless','tosser','towelhead','tranny','tribadism','tubgirl','tushy','twat','twink','twinkie','twogirlsonecup','undressing','upskirt','urethraplay','urophilia','vagina','venusmound','viagra','vibrator','violetwand','vorarephilia','voyeur','voyeurweb','voyuer','vulva','wank','wetback','wetdream','whitepower','whore','worldsex','wrappingmen','wrinkledstarfish','xxx','yaoi','yellowshowers','yiffy','zoophilia'];
const BAD_NAME_RESERVED=['admin','moderator','official','support','system'];
const BAD_NAME_OK=new Set(['assassin','bass','bassist','brass','class','classy','grass','pass','passphrase','shiitake','mishit','essex','sussex','middlesex','hancock','peacock','scunthorpe','cumlaude','grape','grapes','grapefruit']);
const NAME_LEET={'0':'o','1':'i','3':'e','4':'a','5':'s','6':'g','7':'t','8':'b','9':'g'};
function nameDecode(s){return s.toLowerCase().split('').map(c=>NAME_LEET[c]||c).join('').replace(/[^a-z]/g,'')}
const BAD_NAME_TOKEN_ONLY=new Set(['coon','dick','cock','shit','arse','anal']);
function badName(v){
 const toks=String(v||'').toLowerCase().split(' ').map(nameDecode).filter(Boolean);
 if(!toks.length)return false;
 for(const t of toks)if(BAD_NAME_RESERVED.includes(t))return true;
 const kept=toks.filter(t=>!BAD_NAME_OK.has(t));
 const flat=kept.join('');
 for(const w of BAD_NAME_WORDS){
  if(toks.includes(w))return true;
  if(w.length>=4&&!BAD_NAME_TOKEN_ONLY.has(w)){
   if(flat.includes(w))return true;
   if(new RegExp(w.split('').map(c=>c+'+').join('')).test(flat))return true;
  }
 }
 return flat.length>=3&&BAD_NAME_WORDS.includes(flat);
}
const myLevel=()=>Math.max(0,(save.max||1)-1);
// ===== streak + weekly tracking (Dec 29, 2026) =====
// Streak rule (Jan 1, 2027, J's call): fail and reset, rescue saves it. A
// streak is never lost to time away; it is lost only by giving up a
// frontier level that put it on the line (save.stkRisk, set at a dead end).
let stkAwaySince=0;
function stkActive(){if(typeof document!=='undefined'&&document.hidden)return false;const st=typeof state!=='undefined'?state:'';return st==='play'||st==='won'}
function stkTick(){const now=Date.now();sessTick();
 if(stkActive()){stkAwaySince=0;if(now-(+save.stkAt||0)>20000){save.stkAt=now;try{persistLocal()}catch(e){}}try{updateStreakHud()}catch(e){}return}
 try{updateStreakHud()}catch(e){}}
function stkRiskSet(n){n=Math.floor(+n||0);if(!n||(+save.stkRisk||0)===n)return;save.stkRisk=n;try{persist()}catch(e){}}
function stkRiskLose(){if(!(+save.stkRisk||0))return;const had=(+save.stkCur||0)>0;save.stkRisk=0;save.stkCur=0;try{persist()}catch(e){}try{updateStreakHud()}catch(e){}if(had)try{toast('Streak ended',1800)}catch(e){}}
let stkMile=0; // transient only, never saved: streak count when the latest frontier win landed exactly on a x5 milestone, else 0
function trackBoardWin(frontier){stkInit();stkTick();stkMile=0;if(!frontier)return;
 if((+save.stkRisk||0)&&(typeof lv!=='undefined'&&lv&&(+save.stkRisk||0)===(+lv.n||0)))save.stkRisk=0;
 save.stkCur=Math.min(100000,(+save.stkCur||0)+1);save.stkBest=Math.max(+save.stkBest||0,save.stkCur);
 save.stkAt=Date.now();stkAwaySince=0;if(save.stkCur%5===0)stkMile=save.stkCur;
 const k=weekKey();if(save.wkKey!==k){save.wkKey=k;save.wkN=0}save.wkN=Math.min(100000,(+save.wkN||0)+1);try{updateStreakHud()}catch(e){}}
const STREAK_WARN_WIN='A lost level ends it'; // victory banner warning copy: one-line swap if the streak loss rule ever changes
const STREAK_WARN_PAUSE='a lost level ends it'; // pause line warning copy (follows the count): same one-line swap
function streakMileHtml(){if(!stkMile)return'';return '<div class="winstreak">'+flameSvg(stkMile,'winfl')+'<b>'+stkMile+'</b><span>'+STREAK_WARN_WIN+'</span></div>'}
function streakRiskHtml(){const s=Math.max(0,Math.floor(+save.stkCur||0));return s?'<div class="pmstreakline">\u{1F525} '+s+' \u00b7 '+STREAK_WARN_PAUSE+'</div>':''}
function streakMileChipHtml(){if(!stkMile)return'';return winChip('streakchip','\u{1F525} '+stkMile,'\u{1F525} Streak '+stkMile+' \u00b7 '+STREAK_WARN_WIN)}
// ===== sessions (Dec 29, 2026, J's order) =====
let sessLast=0,sessFrozenAt=0,sessSaveAt=0;
function sessDay(ts){const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function sessInit(){const s=save.sess;if(!s||typeof s!=='object'||Array.isArray(s))return null;
 s.sec=Math.max(0,+s.sec||0);s.starts=Math.max(0,Math.floor(+s.starts||0));s.wins=Math.max(0,Math.floor(+s.wins||0));
 if(typeof s.day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s.day))s.day='';return s}
function sessStartNew(now){save.sess={sec:0,starts:0,wins:0,day:sessDay(now)};sessLast=now;sessFrozenAt=0;sessSaveAt=now;try{persistLocal()}catch(e){}}
function sessEmit(){const s=sessInit();if(!s)return;
 if(s.sec>=20||s.starts>0)anaQueue(s.wins,'session',s.day||sessDay(Date.now()),s.starts,Math.round(s.sec),{amt:Math.max(0,Math.floor(+save.coins||0)),id:1});
 try{crashClear()}catch(e){}} // the sitting this marker covered is now closed
function sessClose(){if((typeof window!=='undefined'&&window.__p2fatalStop))return;try{sessEmit();try{crashClear()}catch(e){}save.sess=null;try{persistLocal()}catch(e){}try{playerTouch()}catch(e){}}catch(e){}}
// A fatal error already reports itself (crash:frame/startup, see p_game1.js) once the restarted game is healthy,
// so an on-screen marker left by that same fault is not reported a second time.
function sessBoot(){try{const prev=typeof crashRead==='function'?crashRead():null;if(sessInit())sessEmit();sessStartNew(Date.now());try{crashMark()}catch(e){}let v=typeof crashVerdict==='function'?crashVerdict(prev):null;try{if(v&&typeof window!=='undefined'&&window.__p2fatalPending&&window.__p2fatalPending())v=null}catch(e){}if(v)anaError(v,null,prev.lv)}catch(e){}}
function sessCount(k){try{const s=sessInit();if(!s)return;if(k==='start')s.starts++;else if(k==='win')s.wins++}catch(e){}}
function sessTick(){try{const now=Date.now();if(!sessInit()){sessStartNew(now);return}
 const hid=typeof document!=='undefined'&&document.hidden;
 if(hid){if(!sessFrozenAt)sessFrozenAt=sessLast||now;return}
 if(sessFrozenAt){if(now-sessFrozenAt>600000){sessEmit();sessStartNew(now);try{crashMark()}catch(e){}return}sessFrozenAt=0;sessLast=now;return}
 if(!sessLast){sessLast=now;return}
 const dt=(now-sessLast)/1000;sessLast=now;
 if(dt>0&&dt<10){const s=save.sess;s.sec+=dt;if(now-sessSaveAt>20000){sessSaveAt=now;try{persistLocal()}catch(e){}}}
}catch(e){}}
if(typeof window!=='undefined'&&window.addEventListener)window.addEventListener('pagehide',sessClose);
// ===== in-game streak flame (Dec 29, 2026) =====
let stkHudLast=-1;
function hudFlameSvg(s){const c=streakTier(s),rb=c==='rainbow';
 const defs=rb?'<defs><linearGradient id="stkRB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e83a2e"/><stop offset=".2" stop-color="#ff8a1e"/><stop offset=".4" stop-color="#ffd21f"/><stop offset=".6" stop-color="#2fbf4f"/><stop offset=".8" stop-color="#2f7de1"/><stop offset="1" stop-color="#8b46c7"/></linearGradient></defs>':'';
 const fill=rb?'url(#stkRB)':c,edge=c==='#ffffff'?' stroke="#8fa2b8" stroke-width="1.3"':' stroke="rgba(24,18,48,.38)" stroke-width="0.9"';
 const fs=s>=100?6.3:s>=10?7.5:9;
 return '<svg viewBox="0 0 24 24" aria-hidden="true">'+defs+'<path d="'+FLAME_D+'" fill="'+fill+'"'+edge+'/><text x="12" y="18.4" text-anchor="middle" font-size="'+fs+'" font-weight="800" fill="#ffffff" stroke="rgba(24,18,48,.62)" stroke-width="1.1" paint-order="stroke">'+s+'</text></svg>'}
function updateStreakHud(){try{
 const el=typeof document!=='undefined'&&document.getElementById?document.getElementById('stk'):null;if(!el)return;
 const s=Math.max(0,Math.floor(+save.stkCur||0));if(s===stkHudLast)return;stkHudLast=s;
 if(!s){el.hidden=true;el.innerHTML='';return}
 el.innerHTML=hudFlameSvg(s);el.setAttribute('aria-label','Streak '+s);el.hidden=false}catch(e){}}
function wkNow(){const k=weekKey();return{key:k,n:save.wkKey===k?Math.max(0,+save.wkN||0):0}}
function weekLabel(){const d=new Date(),day=(d.getDay()+6)%7,m=new Date(d.getFullYear(),d.getMonth(),d.getDate()-day),mon=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];return 'Week of Mon '+mon[m.getMonth()]+' '+m.getDate()}
async function cloudWrite(){if((typeof window!=='undefined'&&window.__p2fatalStop))return;try{const id=await USR.id();if(!id||(typeof window!=='undefined'&&window.__p2fatalStop))return;await DB.collection('data/users/'+id).doc('save').set({json:JSON.stringify(save),updatedAt:save.updatedAt||Date.now()})}catch(e){}}
function cloudPush(){if((typeof window!=='undefined'&&window.__p2fatalStop))return;leaderSoon();try{playerCloudSoon()}catch(e){}if(!cloudReady||!DB||!USR)return;clearTimeout(cloudT);cloudT=setTimeout(()=>{cloudT=0;cloudWrite()},2500)}
document.addEventListener('visibilitychange',()=>{if((typeof window!=='undefined'&&window.__p2fatalStop))return;if(document.hidden){if(cloudT&&cloudReady&&DB&&USR){clearTimeout(cloudT);cloudT=0;cloudWrite()}if(ldT){clearTimeout(ldT);ldT=0;submitLeader()}}else if(save.lbName)submitLeader(true)});
async function cloudPull(){try{const id=await USR.id();if(!id){cloudReady=true;return}const snap=await DB.collection('data/users/'+id).doc('save').get();
  if(snap.exists){const d=snap.data()||{};if((d.updatedAt||0)>(save.updatedAt||0)&&(d.updatedAt||0)>BOOT_AT-864e5*3650&&d.json){const cs=JSON.parse(d.json),keepName=save.lbName;
   if((cs.max||1)>=(save.max||1)||(d.updatedAt||0)>(save.updatedAt||0)){save=mergeSave(save,cs);if(!save.lbName&&keepName)save.lbName=keepName;writeSave();updateBar();if(typeof updateNewsBadge==='function')updateNewsBadge();toast('Save loaded',1800);if(!started)refreshPlayLabel()}}}
  cloudReady=true;if(!snap.exists||(save.updatedAt||0)>((snap.data()||{}).updatedAt||0))cloudPush()}catch(e){cloudReady=true}
 try{if(!save.lbName){const id=await USR.id();const ls=id&&await DB.doc('leaders/'+id).get();const v=ls&&ls.exists&&ls.data();if(v&&v.name){save.lbName=cleanName(v.name);persistLocal()}}}catch(e){}
 nameChecked=true;if(save.lbName)submitLeader()}
function persistLocal(){writeSave()}
(async()=>{try{if(window.claude&&window.claude.use){DB=await window.claude.use('db');USR=await window.claude.use('user');if(DB&&USR)cloudPull();else{DB=null;USR=null}}}catch(e){DB=null;USR=null}})();

const SB=(!window.claude&&window.PARKLE2_SB&&window.PARKLE2_SB.url&&window.PARKLE2_SB.key)?{url:String(window.PARKLE2_SB.url).replace(/\/+$/,''),key:window.PARKLE2_SB.key,captchaRequired:window.PARKLE2_SB.captchaRequired===true||!!window.PARKLE2_SB.captchaSiteKey,captchaSiteKey:String(window.PARKLE2_SB.captchaSiteKey||'')}:null;
let sbSess=null;
let sbAuthFlight=null,sbCaptchaLoad=null,sbCaptchaActive=false,sbCaptchaNeeded=false,sbSignupNextAt=0,sbSignupFails=0;
function sbAuthError(message,code){const e=new Error(message);e.code=code;return e}
function sbTurnstile(){
 // Explicit rendering per Cloudflare docs: api.js?render=explicit&onload=<fn>. The onload
 // callback fires only once the SDK is ready, unlike script.onload. file:// is unsupported.
 if(window.turnstile&&typeof window.turnstile.render==='function')return Promise.resolve(window.turnstile);
 if(!/^https?:$/.test(location.protocol))return Promise.reject(sbAuthError('Cloud check needs the online game','captcha-unavailable'));
 if(sbCaptchaLoad)return sbCaptchaLoad;
 sbCaptchaLoad=new Promise((resolve,reject)=>{
  const cb='__parkle2TurnstileReady';const script=document.createElement('script');
  let done=false;const finish=(ok)=>{if(done)return;done=true;clearTimeout(timer);script.onerror=null;script.onload=null;window[cb]=function(){}
   if(ok&&window.turnstile&&typeof window.turnstile.render==='function')resolve(window.turnstile);else{script.remove();reject(sbAuthError('Cloud check unavailable','captcha-unavailable'))}};
  window[cb]=()=>finish(true);
  script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload='+cb;script.defer=true;
  const timer=setTimeout(()=>finish(!!(window.turnstile&&typeof window.turnstile.render==='function')),15000);script.onerror=()=>finish(false);
  script.onload=()=>{if(window.turnstile&&typeof window.turnstile.render==='function')setTimeout(()=>finish(true),0)};document.head.append(script);
 }).finally(()=>{sbCaptchaLoad=null});return sbCaptchaLoad
}
async function sbCaptchaToken(interactive){
 if(!SB.captchaRequired)return null;
 if(!interactive)throw sbAuthError('Verify cloud access in Player code','captcha-required');
 if(!/^[A-Za-z0-9_-]{1,128}$/.test(SB.captchaSiteKey))throw sbAuthError('Cloud check not configured','captcha-unavailable');
 if(sbCaptchaActive)throw sbAuthError('Cloud check already open','captcha-busy');
 sbCaptchaActive=true;
 try{
  const provider=await sbTurnstile();
  return await new Promise((resolve,reject)=>{
   const dialog=document.createElement('dialog');dialog.id='sbCaptchaDialog';dialog.setAttribute('aria-label','Verify cloud access');
   dialog.style.cssText='box-sizing:border-box;width:min(94vw,380px);max-width:94vw;max-height:90vh;overflow:auto;padding:18px;border:2px solid #557893;border-radius:18px;background:#fff;color:#243d52;box-shadow:0 8px 30px #0009;position:fixed;inset:0;margin:auto;z-index:100000;touch-action:manipulation';
   const h=document.createElement('h2');h.textContent='Verify cloud access';h.style.cssText='font-size:20px;margin:0 0 8px';
   const p=document.createElement('p');p.textContent='Complete this security check to connect cloud backup. Your local progress stays safe.';
   const host=document.createElement('div');host.id='sbCaptchaWidget';host.style.cssText='min-height:72px;display:flex;justify-content:center;align-items:center';
   const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Not now';cancel.style.cssText='display:block;margin:12px auto 0;padding:10px 20px;border-radius:10px;border:1px solid #557893;background:#e9f1f6;color:#243d52;font-weight:bold';
   dialog.append(h,p,host,cancel);document.body.append(dialog);
   let settled=false,widget=null;const finish=(token,code)=>{
    if(settled)return;settled=true;clearTimeout(timer);
    // Remove the provider widget even if a test implementation resolves synchronously.
    Promise.resolve().then(()=>{try{if(widget!=null)provider.remove(widget)}catch(e){}try{if(dialog.open&&dialog.close)dialog.close()}catch(e){}dialog.remove()});
    if(typeof token==='string'&&token.length>0&&token.length<=4096)resolve(token);else reject(sbAuthError('Cloud check did not complete',code||'captcha-invalid'))
   };
   const timer=setTimeout(()=>finish(null,'captcha-timeout'),90000);
   cancel.addEventListener('click',()=>finish(null,'captcha-cancelled'));dialog.addEventListener('cancel',e=>{e.preventDefault();finish(null,'captcha-cancelled')});
   try{if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
    widget=provider.render(host,{sitekey:SB.captchaSiteKey,size:'compact',appearance:'always',retry:'never',callback:t=>finish(t),'error-callback':()=>finish(null,'captcha-unavailable'),'expired-callback':()=>finish(null,'captcha-expired'),'timeout-callback':()=>finish(null,'captcha-timeout')})
   }catch(e){finish(null,'captcha-unavailable')}
  })
 }finally{sbCaptchaActive=false}
}
function sbRetryDelay(r){const raw=r.headers?.get?.('Retry-After');if(raw){const seconds=Number(raw),ms=Number.isFinite(seconds)?seconds*1000:Date.parse(raw)-Date.now();if(Number.isFinite(ms)&&ms>0)return Math.min(3600000,Math.max(1000,ms))}return 60000}
async function sbSignup(interactive=false){
 if(Date.now()<sbSignupNextAt)throw sbAuthError('Try cloud access again later','signup-rate-limit');
 const token=await sbCaptchaToken(interactive);
 // The token lives only in this request. Never persist it or retry with it.
 const body=token?{data:{},gotrue_meta_security:{captcha_token:token}}:{};
 let r;try{r=await fetch(SB.url+'/auth/v1/signup',{method:'POST',headers:{apikey:SB.key,'Content-Type':'application/json'},body:JSON.stringify(body)})}
 catch(e){if(SB.captchaRequired)sbSignupNextAt=Date.now()+5000;throw sbAuthError('Cloud sign-in unavailable','signup-network')}
 if(r.status===429)sbSignupNextAt=Date.now()+sbRetryDelay(r);
 // Background (non-interactive) failures back off 60 s, doubling to 1 h, so a server/client
 // CAPTCHA mismatch can never turn into repeated bare signups. User-started retries stay allowed.
 else if(!r.ok&&(!interactive||r.status>=500)){sbSignupFails=Math.min(sbSignupFails+1,6);sbSignupNextAt=Math.max(sbSignupNextAt,Date.now()+Math.min(3600000,60000*2**(sbSignupFails-1)))}
 else if(r.ok)sbSignupFails=0;
 return r
}
function sbAuth(interactive=false){
 if(sbAuthFlight){const prior=sbAuthFlight;return interactive?prior.catch(e=>{if(e.code==='captcha-required')return sbAuth(true);throw e}):prior}
 sbAuthFlight=sbAuthOnce(interactive).finally(()=>{sbAuthFlight=null});return sbAuthFlight
}
async function sbAuthOnce(interactive=false){const now_=Date.now()/1000;if(sbSess&&sbSess.exp>now_+60){sbCaptchaNeeded=false;return sbSess}let st=sbSess;if(!st){try{st=JSON.parse(localStorage.getItem('parkle2.sb')||'null')}catch(e){}}
 if(st&&st.exp>now_+60){sbSess=st;sbCaptchaNeeded=false;return st}
 const H={apikey:SB.key,'Content-Type':'application/json'};let r=null;
 if(st&&st.refresh){try{r=await fetch(SB.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H,body:JSON.stringify({refresh_token:st.refresh})})}catch(e){throw new Error('sign-in unavailable')}if(r&&!r.ok&&![400,401,403].includes(r.status))throw new Error('sign-in unavailable')}
 if(r&&!r.ok&&st&&st.refresh){let other=null;try{other=JSON.parse(localStorage.getItem('parkle2.sb')||'null')}catch(e){}
  if(other&&typeof other.refresh==='string'&&other.refresh!==st.refresh&&typeof other.token==='string'){if(other.exp>Date.now()/1000+60){sbSess=other;sbCaptchaNeeded=false;return other}
   try{const r2=await fetch(SB.url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H,body:JSON.stringify({refresh_token:other.refresh})});if(r2.ok){r=r2;st=other}}catch(e){throw new Error('sign-in unavailable')}}}
 const fresh=!r||!r.ok;if(fresh){try{r=await sbSignup(interactive)}catch(e){if(SB.captchaRequired)sbCaptchaNeeded=true;throw e}}
 if(!r.ok){if(fresh&&SB.captchaRequired)sbCaptchaNeeded=true;throw new Error('sign-in '+r.status)}const j=await r.json();
 const uid=j.user?.id||(!fresh&&st?.uid);if(typeof uid!=='string'||!j.access_token||!j.refresh_token)throw new Error('Invalid sign-in response');
 sbCaptchaNeeded=false;sbSess={token:j.access_token,refresh:j.refresh_token,exp:Math.floor(Date.now()/1000)+(j.expires_in||3600),uid};try{(()=>{try{if(NATIVE&&NATIVE.putSb)NATIVE.putSb(JSON.stringify(sbSess))}catch(e){}})(),localStorage.setItem('parkle2.sb',JSON.stringify(sbSess))}catch(e){}return sbSess}
function playerKey(){if(typeof save.pid==='string'&&/^[0-9a-f]{32}$/.test(save.pid))return save.pid;let h='';try{const u=new Uint8Array(16);crypto.getRandomValues(u);for(const x of u)h+=x.toString(16).padStart(2,'0')}catch(e){for(let i=0;i<32;i++)h+=Math.floor(Math.random()*16).toString(16)}save.pid=h;save.identityStamp=Math.max(Date.now(),(+save.identityStamp||0)+1);try{persistLocal()}catch(e){}return h}
function ownerKey(){try{const k=localStorage.getItem('parkle2.own');if(typeof k==='string'&&/^[0-9a-f]{32}$/.test(k))return k}catch(e){}
 let h='';try{const u=new Uint8Array(16);crypto.getRandomValues(u);for(const x of u)h+=x.toString(16).padStart(2,'0')}catch(e){for(let i=0;i<32;i++)h+=Math.floor(Math.random()*16).toString(16)}
 try{localStorage.setItem('parkle2.own',h)}catch(e){}return h}
function storedOwnerKey(){try{const k=localStorage.getItem('parkle2.own');if(typeof k==='string'&&/^[0-9a-f]{32}$/.test(k))return k}catch(e){}return ''}
async function sbUpsert(name,level,streak,wkLevels,wkKey){
 const pid=playerKey();
 if(claimBusy)throw new Error('claim in progress');
 if(!await secureServer()){backupStatus('offline');throw new Error('secure backup service unavailable')}
 const body={p_pid:pid,p_name:name,p_level:level,p_streak:streak,p_week_levels:wkLevels,p_week_key:wkKey};
 let v=await sbRpc('parkle2_submit',body);
 if(v===null&&await recoverCurrent(pid))v=await sbRpc('parkle2_submit',body);
 if(!Number.isInteger(v)){backupStatus('verification');throw new Error('rank verification needed')}
 if(pid!==save.pid)throw new Error('player changed');
 return v;
}
let pcT=0,pcBusy=false;
async function devHash(){try{const id=NATIVE&&NATIVE.getDeviceId&&NATIVE.getDeviceId();if(!id||typeof id!=='string'||id.length<4||!crypto.subtle)return null;
 const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('parkle2-device:'+id));return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return null}}
async function sbRpc(fn,body){if((typeof window!=='undefined'&&window.__p2fatalStop))throw Error('runtime stopped');const a=await sbAuth();if((typeof window!=='undefined'&&window.__p2fatalStop))throw Error('runtime stopped');const r=await fetch(SB.url+'/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+a.token,'Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok){if(r.status===401){if(sbSess)sbSess.exp=0;secureUid=null}throw new Error(fn+' '+r.status)}return r.json()}
let secureUid=null,secureFlight=null;
async function secureServer(){
 const a=await sbAuth();
 if(!secureFlight)secureFlight=sbRpc('parkle2_security_version',{}).then(v=>{if(v===42){secureUid=a.uid;return true}return false}).catch(()=>false).finally(()=>{secureFlight=null});
 return secureFlight;
}
const v4Code=c=>typeof c==='string'&&/^[A-HJ-NP-Z2-9]{16}$/.test(c);
let pcState='unknown',pcNotice='',pcNoticeAt=0;
function backupStatus(state){
 pcState=state;
 if(state==='saved'){pcNotice='';return}
 if(typeof window!=='undefined'&&window.__p2&&window.__p2.state==='play')return;
 const now=Date.now();if((state!==pcNotice||now-pcNoticeAt>300000)&&state!=='unknown'){
  pcNotice=state;pcNoticeAt=now;
  try{toast(sbCaptchaNeeded?'Verify cloud in Player code':state==='verification'?'Cloud backup paused. Local progress is unchanged. Open Player code to verify.':'Cloud backup unavailable. Local progress is unchanged.',3500)}catch(e){}
 }
}
let recoveryFlight=null,recoveryRejected=null;
async function recoverCurrent(pid){
 if(pid!==save.pid||!v4Code(save.pcode)||!await secureServer())return false;
 if(recoveryFlight&&recoveryFlight.pid===pid)return recoveryFlight.promise;
 const code=save.pcode,uid=(await sbAuth()).uid;
 if(recoveryRejected&&recoveryRejected.pid===pid&&recoveryRejected.code===code&&recoveryRejected.uid===uid&&Date.now()-recoveryRejected.at<60000)return false;
 const promise=sbRpc('parkle2_recover',{p_pid:pid,p_code:code}).then(v=>{if(v!==true)recoveryRejected={pid,code,uid,at:Date.now()};return v===true&&pid===save.pid}).catch(()=>false);
 recoveryFlight={pid,promise};
 try{return await promise}finally{if(recoveryFlight&&recoveryFlight.promise===promise)recoveryFlight=null}
}
let flairQueue=Promise.resolve();
function syncFlairV4(key,get){
 if(!SB||claimBusy)return Promise.resolve(false);
 const pid=playerKey(),value=get();
 const task=async()=>{
  if(claimBusy||pid!==save.pid||!await secureServer())return false;
  const body={p_pid:pid,['p_'+key]:value};
  let ok=await sbRpc('parkle2_set_'+key,body);
  if(ok!==true&&await recoverCurrent(pid)&&pid===save.pid){ok=await sbRpc('parkle2_set_'+key,body)}
  return ok===true;
 };
 const result=flairQueue.then(task).catch(()=>false);flairQueue=result;return result;
}
function flairBadgeSync(){return syncFlairV4('badge',()=>save.flair?.badgeEq||'')}
function flairColorSync(){return syncFlairV4('color',()=>save.flair?.colorEq||'')}
function flairBannerSync(){return syncFlairV4('banner',()=>save.flair?.bannerEq||'')}
function syncAllFlair(){return Promise.all([flairBadgeSync(),flairColorSync(),flairBannerSync(),syncBorder()])}
async function playerTouch(){if((typeof window!=='undefined'&&window.__p2fatalStop)||!SB||claimBusy)return;try{if(!await secureServer())return}catch(e){return}const p=typeof envProbe==='function'?envProbe():null;if(!p)return;
 try{const a=await sbAuth();if(!a||!a.token||(typeof window!=='undefined'&&window.__p2fatalStop))return;
 await fetch(SB.url+'/rest/v1/rpc/parkle2_player_touch',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+a.token,'Content-Type':'application/json'},body:JSON.stringify({p_pid:playerKey(),p_model:p.model,p_os:p.os,p_browser:p.browser,p_app:p.app,p_lang:p.lang,p_tz:p.tz,p_src:p.src,p_ref_host:p.ref_host,p_screen:p.screen})})}catch(e){}}
async function anaPlayerRead(){if(!SB)return null;try{const a=await sbAuth();if(!a||!a.token)return null;const out=[];
 for(let p=0;p<40;p++){const r=await fetch(SB.url+'/rest/v1/rpc/parkle2_player_read',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+a.token,'Content-Type':'application/json'},body:JSON.stringify({p_pid:ownerKey(),p_limit:1000,p_offset:p*1000})});
  if(!r.ok)return null;const pg=await r.json();for(const x of pg)out.push(x);if(pg.length<1000)break}
 return out}catch(e){return null}}
function playerCloudSoon(){if(!SB||(save.max||1)<2)return;clearTimeout(pcT);pcT=setTimeout(()=>{pcT=0;playerCloudPut()},4000)}
let pcFlight=null,claimBusy=false;
function pendingClaimPid(){try{const p=localStorage.getItem('parkle2.pendingClaim');return /^[0-9a-f]{32}$/.test(p||'')?p:null}catch(e){return null}}
function markPendingClaim(pid){try{localStorage.setItem('parkle2.pendingClaim',pid)}catch(e){}}
function clearPendingClaim(pid){try{if(pendingClaimPid()===pid)localStorage.removeItem('parkle2.pendingClaim')}catch(e){}}
function cloudSaveShape(o){
 if(!o||typeof o!=='object'||Array.isArray(o)||!Number.isInteger(o.max)||o.max<1||o.max>100000||
   (o.coins!=null&&(!Number.isSafeInteger(o.coins)||o.coins<0||o.coins>1e9))||
   (o.lbName!=null&&(typeof o.lbName!=='string'||o.lbName.length>16)))return false;
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
 if(o.flair!=null){if(!obj(o.flair))return false;for(const k of ['badges','colors','banners','borders'])if(o.flair[k]!=null&&(!Array.isArray(o.flair[k])||o.flair[k].some(x=>typeof x!=='string'||x.length>24)))return false;
  for(const k of ['badgeEq','colorEq','bannerEq','borderEq'])if(o.flair[k]!=null&&typeof o.flair[k]!=='string')return false}
 for(const k of ['ch','own','eq','won','mom','route','rel','mast','req','endless','fork','bonus','rec','ana'])if(o[k]!=null&&!obj(o[k]))return false;
 if(o.own)for(const v of Object.values(o.own))if(!Array.isArray(v)||v.some(x=>typeof x!=='string'))return false;
 if(o.eq)for(const v of Object.values(o.eq))if(typeof v!=='string')return false;
 let nodes=0;function safe(v,d){if(++nodes>80000||d>24)return false;if(v&&typeof v==='object'){for(const k of Object.keys(v)){if(['__proto__','constructor','prototype'].includes(k)||!safe(v[k],d+1))return false}}return true}
 return safe(o,0);
}
// A held historic backup must be read, validated and durably merged before its
// write hold is released. Never acknowledge a failed read or failed local write.
async function restoreBoundBackup(pid,requireHold=false){
 if(!pid||!await secureServer())return false;
 const before=save.pid;
 const held=await sbRpc('parkle2_v4_claim_pending',{p_pid:pid});
 if(requireHold&&held!==true)return false;
 if(held!==true&&await sbRpc('parkle2_v4_is_bound',{p_pid:pid})!==true)return false;
 const rows=await sbRpc('parkle2_v4_my_backup',{p_pid:pid}),r=rows&&rows[0];
 if(before!==save.pid||!Array.isArray(rows))return false;
 // A rank-only legacy identity can be bound without a historic save.
 if(!r){if(held===true||!adoptVerified({pid,save:null,code:null}))return false;clearPendingClaim(pid);return true}
 if(r.pid!==pid||!v4Code(r.code))return false;
 let o;try{o=JSON.parse(r.save)}catch(e){backupStatus('verification');return false}
 if(!cloudSaveShape(o)||!Number.isInteger(r.max_level)||r.max_level<1||r.max_level>100000){backupStatus('verification');return false}
 o.max=Math.max(o.max,r.max_level);
 if(!adoptVerified({pid,save:o,code:r.code}))return false;
 if(held===true&&await sbRpc('parkle2_v4_ack_claim',{p_pid:pid,p_code:r.code})!==true)return false;
 if(save.pid!==pid)return false;
 clearPendingClaim(pid);return true;
}
async function resumeClaimHold(pid){return restoreBoundBackup(pid,true)}
function playerCloudPut(){
 if((typeof window!=='undefined'&&window.__p2fatalStop)||!SB||claimBusy||((save.max||1)<2&&!pendingClaimPid()))return Promise.resolve(false);
 if(pcFlight)return pcFlight;
 pcFlight=playerCloudPutOnce().finally(()=>{pcFlight=null;pcBusy=false});return pcFlight;
}
// Retry by identity and session rather than permanently giving up on a transient outage.
let legacyAdoptRetry=null;
function mayTryLegacy(pid){
 const now=Date.now(),uid=secureUid;
 if(legacyAdoptRetry&&legacyAdoptRetry.pid===pid&&legacyAdoptRetry.uid===uid&&now<legacyAdoptRetry.until)return false;
 legacyAdoptRetry={pid,uid,until:now+120000};return true;
}
async function playerCloudPutOnce(){
 pcBusy=true;
 let pid=playerKey();
 try{
  if(!await secureServer()){backupStatus('offline');return false}
  const pending=pendingClaimPid();
  if(pending){
   if(await sbRpc('parkle2_v4_is_bound',{p_pid:pending})===true){
    if(!await restoreBoundBackup(pending)){backupStatus('verification');return false}pid=playerKey();
   }else clearPendingClaim(pending);
  }
  const put=async()=>{
   if(pid!==save.pid)return null;
   const up=Object.assign({},save);delete up.pid;delete up.pcode;delete up.anaQ;delete up.anaB;delete up.anaSent;delete up.identityStamp;
   return sbRpc('parkle2_cloud_put',{p_pid:pid,p_device:null,p_save:JSON.stringify(up),p_max:save.max||1});
  };
  let code=await put();
  if(!v4Code(code)&&await resumeClaimHold(pid))code=await put();
  if(!v4Code(code)&&await recoverCurrent(pid)){if(await sbRpc('parkle2_v4_claim_pending',{p_pid:pid})===true&&!await resumeClaimHold(pid)){backupStatus('verification');return false}code=await put();}
  // Owner-approved legacy/session/first-open and frozen-save matching stay intact.
  // Record pending before either RPC (the response may be lost after server commit).
  // A successful adoption MUST restore the verified backup before retrying the write.
  if(!v4Code(code)&&pid===save.pid&&mayTryLegacy(pid)){
   markPendingClaim(pid);
   let adopted=await sbRpc('parkle2_v4_adopt_legacy',{p_pid:pid});
   if(adopted!==true&&pid===save.pid){const proof={...save};delete proof.pcode;delete proof.anaQ;delete proof.anaB;delete proof.anaSent;delete proof.identityStamp;adopted=await sbRpc('parkle2_v4_adopt_by_save',{p_pid:pid,p_save:JSON.stringify(proof)})}
   if(pid!==save.pid)return false;
   if(adopted===true){
    if(!await restoreBoundBackup(pid)){backupStatus('verification');return false}
    code=await put();
   }else clearPendingClaim(pid);
  }
  if(pid!==save.pid)return false;
  if(!v4Code(code)){backupStatus('verification');return false}
  const changed=save.pcode!==code;save.pcode=code;if(changed){save.identityStamp=Math.max(Date.now(),(+save.identityStamp||0)+1);persistLocal()}clearPendingClaim(pid);backupStatus('saved');
  return true;
 }catch(e){if(pid===save.pid)backupStatus('offline');return false}
}
function fmtCode(c){return v4Code(c)?c.match(/.{4}/g).join('-'):''}
async function playerCloudFind(code){
 const c=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 if(!v4Code(c))return{bad:1};
 if(SB.captchaRequired)await sbAuth(true);
 if(!await secureServer())throw new Error('secure backup service unavailable');
 const rows=await sbRpc('parkle2_cloud_get',{p_code:c});const r=rows&&rows[0];if(!r)return{none:1};
 let o=null;try{o=JSON.parse(r.save)}catch(e){}
 return cloudSaveShape(o)?{pid:r.pid,max:r.max_level,save:o,code:c}:{none:1};
}
async function playerCloudByDevice(){return null}
async function adoptFound(f){
 if(!f||!v4Code(f.code)||!await secureServer())return false;
 const before=save.pid;
 if(await sbRpc('parkle2_recover',{p_pid:f.pid,p_code:f.code})!==true||before!==save.pid)return false;
 return adoptVerified(f);
}
function adoptVerified(f){
 if(!f||!(/^[0-9a-f]{32}$/.test(f.pid)))return false;
 const keepName=save.lbName;
 if(f.save&&!cloudSaveShape(f.save))return false;
 const oldStamp=+save.identityStamp||0;
 if(f.save){const remote={...f.save};delete remote.pid;delete remote.pcode;delete remote.identityStamp;delete remote.anaQ;delete remote.anaB;delete remote.anaSent;save=mergeSave(save,remote)}
 save.pid=f.pid;save.identityStamp=Math.max(Date.now(),oldStamp+1);
 if(v4Code(f.code))save.pcode=f.code;else delete save.pcode;
 if(!save.lbName&&keepName)save.lbName=keepName;save.fsAsked=1;save.lbSent=null;const written=writeSave();
 if((!written.main&&!written.native)||save.pid!==f.pid||(v4Code(f.code)&&save.pcode!==f.code))return false;backupStatus('unknown');return true;
}
async function redeemVerifiedClaim(pid,token){
 if(claimBusy||!(/^[0-9a-f]{32}$/.test(pid)))return false;
 claimBusy=true;
 try{
  if(pcFlight)await pcFlight;
  const n=String(token||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(!/^[A-HJ-NP-Z2-9]{12}$/.test(n))return false;
  if(SB.captchaRequired)await sbAuth(true);
  if(!await secureServer())return false;
  const before=save.pid;
  markPendingClaim(pid);
  try{await sbRpc('parkle2_claim',{p_pid:pid,p_claim:n})}catch(e){}
  if(before!==save.pid)return false;
  if(await sbRpc('parkle2_v4_claim_pending',{p_pid:pid})===true)return await resumeClaimHold(pid);
  if(await sbRpc('parkle2_v4_is_bound',{p_pid:pid})!==true){clearPendingClaim(pid);return false}
  const rows=await sbRpc('parkle2_v4_my_backup',{p_pid:pid}),r=rows&&rows[0];
  if(r){let o;try{o=JSON.parse(r.save)}catch(e){return false}if(!cloudSaveShape(o)||!adoptVerified({pid,save:o,code:r.code}))return false}
  else if(!adoptVerified({pid,save:null,code:null}))return false;
  clearPendingClaim(pid);return true;
 }finally{claimBusy=false}
}
async function myBoundIdentities(){if(!await secureServer())return [];return await sbRpc('parkle2_v4_my_identities',{})}
async function resumeBoundIdentity(pid){
 if(!/^[0-9a-f]{32}$/.test(pid)||claimBusy)return false;claimBusy=true;
 try{if(pcFlight)await pcFlight;if(!await secureServer())return false;
  if(await sbRpc('parkle2_v4_is_bound',{p_pid:pid})!==true)return false;
  if(await sbRpc('parkle2_v4_claim_pending',{p_pid:pid})===true){markPendingClaim(pid);return await resumeClaimHold(pid)}
  const rows=await sbRpc('parkle2_v4_my_backup',{p_pid:pid}),r=rows&&rows[0];
  if(!r)return adoptVerified({pid,save:null,code:null});
  let o;try{o=JSON.parse(r.save)}catch(e){return false}
  return adoptVerified({pid,save:o,code:r.code});
 }finally{claimBusy=false}
}
// Explicit escape hatch for users who lost access to an old PID or whose
// browser retained auth but lost the local save. Never claim or alter the old
// identity; only create a fresh auth identity after they export their progress.
async function startNewCloudIdentity(){
 if(!SB||claimBusy||typeof crypto?.getRandomValues!=='function')return false;
 claimBusy=true;let prior=null,oldSession=null,persistedSession=false,identityPublished=false,ckKey=null,switched=false;
 try{
  if(pcFlight)await pcFlight;
  await flairQueue;
  if(sbAuthFlight){try{await sbAuthFlight}catch(e){if(!SB.captchaRequired||e.code!=='captcha-required')throw e}}
  if(SB.captchaRequired)await sbAuth(true);
  if(!await secureServer())return false;
  prior=JSON.stringify(save);oldSession=sbSess;
  // Durable local checkpoint; if unavailable, do not silently switch.
  ckKey='parkle2.beforeNewIdentity.'+Date.now();try{localStorage.setItem(ckKey,prior)}catch(e){ckKey=null;return false}
  const r=await sbSignup(true);
  if(!r.ok)return false;const j=await r.json(),uid=j.user?.id;
  if(typeof uid!=='string'||!j.access_token||!j.refresh_token||uid===oldSession?.uid)return false;
  const next={token:j.access_token,refresh:j.refresh_token,exp:Math.floor(Date.now()/1000)+(j.expires_in||3600),uid};
  const bytes=crypto.getRandomValues(new Uint8Array(16)),pid=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
  if((typeof window!=='undefined'&&window.__p2fatalStop))return false;
  const up={...save};delete up.pid;delete up.pcode;delete up.anaQ;delete up.anaB;delete up.anaSent;delete up.identityStamp;
  // Reserve and back up the new PID under the new UID before publishing it
  // to other tabs. A stale prior session cannot win first-registration race.
  const put=await fetch(SB.url+'/rest/v1/rpc/parkle2_cloud_put',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+next.token,'Content-Type':'application/json'},body:JSON.stringify({p_pid:pid,p_device:null,p_save:JSON.stringify(up),p_max:save.max||1})});
  if(!put.ok)return false;const code=await put.json();if((typeof window!=='undefined'&&window.__p2fatalStop)||!v4Code(code))return false;
  const packed=JSON.stringify(next);
  try{localStorage.setItem('parkle2.sb',packed);persistedSession=true;if(NATIVE&&NATIVE.putSb&&NATIVE.putSb(packed)===false)throw Error('session persistence failed')}catch(e){throw Error('session persistence failed')}
  sbSess=next;secureUid=null;recoveryRejected=null;
  identityPublished=true;save.pid=pid;save.pcode=code;save.identityStamp=Math.max(Date.now(),(+save.identityStamp||0)+1);save.lbSent=null;save.fsAsked=1;
  const written=writeSave();
  if((!written.main&&!written.native)||save.pid!==pid)throw Error('identity persistence failed');
  clearPendingClaim(pendingClaimPid());backupStatus('saved');
  switched=true;return true;
 }catch(e){
  // Restore previous auth/save best effort; the offline export is the
  // ultimate recovery copy. No existing server identity was touched.
  if(prior&&identityPublished){try{const old=JSON.parse(prior);const progress=mergeSave(save,old);if(old.pid){progress.pid=old.pid;if(old.pcode)progress.pcode=old.pcode;else delete progress.pcode;progress.identityStamp=Math.max(Date.now(),(+save.identityStamp||0)+2)}else{delete progress.pid;delete progress.pcode;delete progress.identityStamp}save=progress;writeSave()}catch(err){}}
  if(persistedSession&&oldSession){try{const old=JSON.stringify(oldSession);localStorage.setItem('parkle2.sb',old);if(NATIVE&&NATIVE.putSb)NATIVE.putSb(old)}catch(err){}}
  if(persistedSession||identityPublished){sbSess=oldSession;secureUid=null}return false;
 }finally{
  // A failed attempt that never published a new identity leaves the live save untouched,
  // so its own identical checkpoint copy is removed to avoid filling storage. Older
  // checkpoints and any checkpoint from a switch that happened are always kept.
  if(ckKey&&!switched&&!identityPublished){try{if(localStorage.getItem(ckKey)===prior)localStorage.removeItem(ckKey)}catch(e){}}
  claimBusy=false}
}
function syncBorder(){return syncFlairV4('border',()=>borderKey()||null)}
async function sbList(){let r=await fetch(SB.url+'/rest/v1/parkle2_leaders?select=id,pid,name,level,streak,week_levels,week_key,badge,color,banner,name_border,updated_at&order=level.desc,updated_at.asc&limit=200',{headers:{apikey:SB.key}});
 if(!r.ok)r=await fetch(SB.url+'/rest/v1/parkle2_leaders?select=id,pid,name,level,streak,week_levels,week_key,badge,color,banner,updated_at&order=level.desc,updated_at.asc&limit=200',{headers:{apikey:SB.key}});
 if(!r.ok)r=await fetch(SB.url+'/rest/v1/parkle2_leaders?select=id,pid,name,level,streak,week_levels,week_key,badge,color,updated_at&order=level.desc,updated_at.asc&limit=200',{headers:{apikey:SB.key}});
 if(!r.ok)r=await fetch(SB.url+'/rest/v1/parkle2_leaders?select=id,pid,name,level,streak,week_levels,week_key,badge,updated_at&order=level.desc,updated_at.asc&limit=200',{headers:{apikey:SB.key}});
 if(!r.ok)r=await fetch(SB.url+'/rest/v1/parkle2_leaders?select=id,pid,name,level,streak,week_levels,week_key,updated_at&order=level.desc,updated_at.asc&limit=200',{headers:{apikey:SB.key}});
 if(!r.ok){r=await fetch(SB.url+'/rest/v1/parkle2_leaders?select=id,pid,name,level,updated_at&order=level.desc,updated_at.asc&limit=200',{headers:{apikey:SB.key}});if(!r.ok)throw new Error('list '+r.status)}
 const rows=await r.json(),seen=new Set(),out=[];for(const x of rows){const k=String(x.name||'').trim().toLowerCase();if(seen.has(k))continue;seen.add(k);out.push(x);if(out.length>=100)break}return out}

let anaBusy=false,anaNextTry=0,anaBackoff=0;
// Analytics upload (Jan 1, 2027 security release). Rows go only to the
// parkle2_ana_ingest RPC with the player's existing signed-in session; the
// server checks identity, limits and every field. Analytics never signs in,
// never shows a cloud check and never touches progress: without a live
// session the queue simply waits. A batch is cut from the queue and saved
// (save.anaB, one JSON string) in the same local write before it is sent, and
// cleared only after the server acknowledges its id, so retries after a lost
// reply, a restart or a parallel call are recognized server-side and never
// stored twice. Events queued during an upload stay in save.anaQ.
const ANA_MAX_ROWS=50,ANA_MAX_COUNT=1000,ANA_MAX_MOVES=10000,ANA_MAX_SEC=86400,ANA_MAX_EVENTS=5000,ANA_SENT_KEEP=2000;
function anaAmtCap(ev){return ev==='coin_earn'?5000:ev==='coin_spend'?20000:ev==='spin'?1000:ev==='session'?1000000:100000}
function anaKeyOf(e){return[e.event==='session'?0:e.level,e.event,e.booster||'',e.version,e.pid||''].join('|')}
// Ids already cut into a batch (save.anaSent, newest last). Merges union it, so
// an event that comes back from another copy of the save is skipped.
function anaSentSet(){return new Set(Array.isArray(save.anaSent)?save.anaSent.filter(x=>typeof x==='string'):[])}
// Folds events that share a key. Each value is first clamped to the server's
// bound, and a group closes before it would pass one, so nothing is refused.
function anaGroups(q,skip){const open={},out=[],seen=new Set();
 for(let i=0;i<q.length;i++){const e=q[i];if(!e||typeof e!=='object')continue;
  if(typeof e.u==='string'){if(seen.has(e.u)||(skip&&skip.has(e.u)))continue;seen.add(e.u)}
  const k=anaKeyOf(e);let g=open[k];const cap=anaAmtCap(e.event),isS=e.event==='session';
  const mv=Math.min(ANA_MAX_MOVES,Math.max(0,Math.round(+e.moves||0))),sc=Math.min(ANA_MAX_SEC,Math.max(0,Math.round(+e.sec||0)));
  const am=(e.amount===undefined||e.amount===null)?null:Math.min(cap,Math.max(0,Math.round(+e.amount||0)));
  const lv=Math.min(1000,Math.max(0,Math.round(+e.level||0)));
  if(g){const r=g.row;const nAmt=isS?(am!==null?am:r.amount):(r.amount||0)+(am||0);
   if(r.count+1>ANA_MAX_COUNT||r.moves+mv>ANA_MAX_MOVES||r.sec+sc>ANA_MAX_SEC||(nAmt!==null&&nAmt>cap)||(isS&&r.level+lv>1000))g=null}
  if(!g){g=open[k]={row:{level:lv,event:e.event,booster:e.booster||null,version:e.version,pid:e.pid||null,pname:e.pname||null,moves:0,sec:0,amount:0,count:0},idx:[]};out.push(g)}
  const r=g.row;if(isS&&r.count)r.level+=lv; // session rows fold per player+day: level sums the sittings' wins
  r.moves+=mv;r.sec+=sc;if(isS){if(am!==null)r.amount=am}else r.amount+=am||0;if(!r.pname&&e.pname)r.pname=e.pname;r.count++;g.idx.push(i)}
 return out}
function anaAggregateQueue(q){return anaGroups(q).map(g=>g.row)}
function anaUuid(){try{if(crypto.randomUUID)return crypto.randomUUID()}catch(e){}
 const u=new Uint8Array(16);try{crypto.getRandomValues(u)}catch(e){for(let i=0;i<16;i++)u[i]=Math.floor(Math.random()*256)}
 u[6]=(u[6]&15)|64;u[8]=(u[8]&63)|128;const h=Array.from(u,x=>x.toString(16).padStart(2,'0')).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
const ANA_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
function anaPending(){try{if(typeof save.anaB!=='string')return null;const b=JSON.parse(save.anaB);
 if(b&&ANA_ID.test(b.id)&&Array.isArray(b.rows)&&b.rows.length>0&&b.rows.length<=ANA_MAX_ROWS)return b}catch(e){}return null}
function anaWire(r){const o={level:r.level,event:r.event,moves:r.moves,sec:r.sec,count:r.count};
 if(r.booster)o.booster=r.booster;if(r.version)o.version=String(r.version);if(r.pid)o.pid=r.pid;
 if(r.amount!==undefined&&r.amount!==null&&(r.amount||r.event==='session'||r.event==='coin_earn'||r.event==='coin_spend'))o.amount=r.amount;return o}
function anaSaved(w){return !!(w&&(w.main||w.native))}
// Cut the next batch: remove exactly the events it covers from the queue,
// remember their ids and store the batch, in one local write that must
// succeed before anything is sent. Returns the batch, or null.
function anaCut(){try{writeSave()}catch(e){} // take in other copies' queue, sent ids and pending batch first
 const other=anaPending();if(other)return other; // another tab's unsent batch arrived: send that one, never overwrite it
 const legacyDone=+save.anaLegacy>0;
 const q=(Array.isArray(save.anaQ)?save.anaQ:[]).filter(e=>!(legacyDone&&e&&typeof e==='object'&&typeof e.u!=='string'));if(!q.length){if(save.anaQ&&save.anaQ.length){save.anaQ=[];try{writeSave()}catch(e){}}return null}
 const sent=anaSentSet(),all=anaGroups(q,sent),gs=[];let evs=0;
 for(const g of all){if(gs.length>=ANA_MAX_ROWS||evs+g.row.count>ANA_MAX_EVENTS)break;gs.push(g);evs+=g.row.count}
 const used=new Set();for(const g of gs)for(const i of g.idx)used.add(i);
 const ids=[];for(const i of used){const e=q[i];if(e&&typeof e.u==='string')ids.push(e.u)}const cut=new Set(ids);
 const keep=q.filter((e,i)=>!used.has(i)&&!(e&&typeof e.u==='string'&&(sent.has(e.u)||cut.has(e.u))));
 // events that were only already-sent copies: drop them, nothing to send
 if(!gs.length){if(keep.length!==q.length){save.anaQ=keep;try{writeSave()}catch(e){}}return null}
 const b={id:anaUuid(),at:Date.now(),rows:gs.map(g=>anaWire(g.row))};
 const prevQ=save.anaQ,prevB=save.anaB,prevS=save.anaSent;
 save.anaQ=keep;save.anaB=JSON.stringify(b);save.anaSent=(Array.isArray(prevS)?prevS:[]).concat(ids).slice(-ANA_SENT_KEEP);
 let w=null;try{w=writeSave()}catch(e){}
 if(!anaSaved(w)){save.anaQ=prevQ;save.anaB=prevB;save.anaSent=prevS;return null} // not durably saved: send nothing
 return b}
// The session the game already holds, in this run or in storage (the fresher
// of the two); never a refresh or a new one.
function anaSession(){const now=Date.now()/1000;let best=null;
 try{if(typeof sbSess!=='undefined'&&sbSess&&typeof sbSess.token==='string'&&sbSess.exp>now+60)best=sbSess}catch(e){}
 try{const st=JSON.parse(localStorage.getItem('parkle2.sb')||'null');if(st&&typeof st.token==='string'&&st.exp>now+60&&(!best||st.exp>best.exp))best=st}catch(e){}
 return best}
function anaDefer(ms){anaNextTry=Date.now()+ms}
function anaFail(retryMs){anaBackoff=anaBackoff?Math.min(anaBackoff*2,6*60*60*1000):5*60*1000;
 const jitter=Math.floor(Math.random()*30000);anaDefer(Math.max(anaBackoff,retryMs||0)+jitter)}
async function anaFlush(){if((typeof window!=='undefined'&&window.__p2fatalStop)||!SB||anaBusy||Date.now()<anaNextTry)return;
 if(!anaPending()&&!(save.anaQ&&save.anaQ.length))return;
 if(typeof claimBusy!=='undefined'&&claimBusy){anaDefer(60000);return}
 if(!anaSession()){anaDefer(2*60*1000);return} // wait for the game's own sign-in; never start one here
 anaBusy=true;
 try{ // one tab at a time, where the browser can tell (Web Locks); otherwise this tab only
  const L=typeof navigator!=='undefined'&&navigator.locks&&typeof navigator.locks.request==='function'?navigator.locks:null;
  if(L)await L.request('parkle2-ana',{ifAvailable:true},lock=>lock?anaSend():anaDefer(60000));else await anaSend()}
 catch(e){anaFail()}
 finally{anaBusy=false}}
async function anaSend(){
 if((typeof window!=='undefined'&&window.__p2fatalStop))return;
 let b=anaPending();
 if(!b&&save.anaB){save.anaB=null;try{writeSave()}catch(e){}} // unreadable leftover: nothing to retry
 if(!b)b=anaCut();if(!b)return;
 const a=anaSession();if(!a){anaDefer(2*60*1000);return}
 const r=await fetch(SB.url+'/rest/v1/rpc/parkle2_ana_ingest',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+a.token,'Content-Type':'application/json'},body:JSON.stringify({p_batch:b.id,p_rows:b.rows})});
 if((typeof window!=='undefined'&&window.__p2fatalStop))return;
 if(!r.ok){anaFail(r.status===429&&typeof sbRetryDelay==='function'?sbRetryDelay(r):r.status===404?60*60*1000:0);return} // a 401 leaves the game's session alone
 let j=null;try{j=await r.json()}catch(e){}
 if((typeof window!=='undefined'&&window.__p2fatalStop))return;
 if(j&&(j.ok===true||j.code==='invalid')){ // accepted, already had it, or can never be accepted: done with this batch
  const cur=anaPending();if(cur&&cur.id===b.id){save.anaB=null;try{writeSave()}catch(e){}}
  anaBackoff=0;const more=save.anaQ&&save.anaQ.length>0,full=b.rows.length>=ANA_MAX_ROWS;
  anaDefer(more?(full?150*1000:60*1000):5*60*1000);if(more)setTimeout(anaFlush,(full?151:61)*1000);return}
 if(j&&j.code==='rate'){anaDefer(Math.min(6*60*60*1000,Math.max(30000,(+j.retry_after||600)*1000)));return}
 if(j&&j.code==='disabled'){anaDefer(Math.min(6*60*60*1000,Math.max(60000,(+j.retry_after||3600)*1000)));return}
 anaFail()}
async function anaAggregate(){if(!SB)return null;try{const rows=[];let off=0;
 const a=await sbAuth();
 for(let p=0;p<40;p++){const r=await fetch(SB.url+'/rest/v1/rpc/parkle2_ana_read',{method:'POST',headers:{apikey:SB.key,Authorization:'Bearer '+a.token,'Content-Type':'application/json'},body:JSON.stringify({p_pid:ownerKey(),p_limit:1000,p_offset:off})});
  if(!r.ok){if(r.status===404||r.status===401||r.status===403)return{locked:1};return null}
  const pg=await r.json();for(const x of pg)rows.push(x);if(pg.length<1000)break;off+=1000}
 const lv={},earn={},spend={},earnN={},spendN={},ecoDays={},pl=Object.create(null),tr=Object.create(null),sd={},sp={},bn={offers:0,offerAmt:0,claims:0,granted:0,tapMs:0,pos:0,byMult:{}},
  spin={n:0,amt:0,jack:0,seg:{},pow:{},ord:{}},rel={offers:0,takes:{}},shop={open:0,views:{}};
 let total=0,pidNames=Object.create(null);
 for(const x of rows){if(typeof x.pid!=='string'||!(/^[0-9a-f]{32}$/.test(x.pid))){x.pid=null;x.pname=null}if(['__proto__','constructor','prototype'].includes(x.booster))x.booster=null}
 for(const x of rows){const c=x.count||1;total+=c;if(x.pid&&x.pname)pidNames[x.pid]=x.pname}
 for(const x of rows){const c=x.count||1,amt=x.amount||0,L=lv[x.level]=lv[x.level]||{starts:0,wins:0,dead:0,restarts:0,boosters:0,clean:0,boostWins:0,fc:0,reliefOff:0,reliefTake:0,rescues:0,unlocks:0,restartMoves:0,winMoves:0,winSec:0};
  if(x.event==='start')L.starts+=c;else if(x.event==='win'){L.wins+=c;L.winMoves+=x.moves||0;L.winSec+=x.sec||0;if(x.booster)L.boostWins+=c;else L.clean+=c}
  else if(x.event==='dead_end')L.dead+=c;else if(x.event==='restart'){L.restarts+=c;L.restartMoves+=x.moves||0}
  else if(x.event==='booster')L.boosters+=c;else if(x.event==='first_clear')L.fc+=c;
  else if(x.event==='relief_offer'){L.reliefOff+=c;rel.offers+=c}else if(x.event==='relief_take'){L.reliefTake+=c;rel.takes[x.booster||'?']=(rel.takes[x.booster||'?']||0)+c}
  else if(x.event==='rescue')L.rescues+=c;else if(x.event==='unlock')L.unlocks+=c;
  else if(x.event==='shop_open')shop.open+=c;else if(x.event==='shop_view')shop.views[x.booster||'?']=(shop.views[x.booster||'?']||0)+c;
  else if(x.event==='coin_earn'){earn[x.booster||'?']=(earn[x.booster||'?']||0)+amt;earnN[x.booster||'?']=(earnN[x.booster||'?']||0)+c;const D=ecoDays[String(x.created_at||'').slice(0,10)]=ecoDays[String(x.created_at||'').slice(0,10)]||{earn:0,spend:0};D.earn+=amt}
  else if(x.event==='coin_spend'){spend[x.booster||'?']=(spend[x.booster||'?']||0)+amt;spendN[x.booster||'?']=(spendN[x.booster||'?']||0)+c;const D=ecoDays[String(x.created_at||'').slice(0,10)]=ecoDays[String(x.created_at||'').slice(0,10)]||{earn:0,spend:0};D.spend+=amt}
  else if(x.event==='bonus_offer'){bn.offers+=c;bn.offerAmt+=amt}
  else if(x.event==='bonus_claim'){bn.claims+=c;bn.granted+=amt;bn.tapMs+=x.sec||0;bn.pos+=x.moves||0;bn.byMult[x.booster||'?']=(bn.byMult[x.booster||'?']||0)+c}
  else if(x.event==='spin'&&x.booster){const m=/^s(\d+):seg(\d+)$/.exec(x.booster);spin.n+=c;spin.amt+=amt;
   if(m){const sg=+m[2];spin.seg[sg]=(spin.seg[sg]||0)+c;if(sg===0)spin.jack+=c;spin.ord[m[1]]=(spin.ord[m[1]]||0)+c;
    const pw=Math.round((x.moves||0)/c),bk=pw>=100?'100':pw>=80?'80-99':pw>=60?'60-79':'<60',b=spin.pow[bk]=spin.pow[bk]||{n:0,j:0};b.n+=c;if(sg===0)b.j+=c}}
  if(x.pid){const P=pl[x.pid]=pl[x.pid]||{pid:x.pid,name:'',boost:0,spend:0,earn:0,spendBy:{},earnBy:{},starts:0,wins:0,last:0,bal:null,balAt:'',days:{},sessN:0,sessSec:0,sessDays:{},err:{},errN:0,errLast:'',errAt:'',errMsg:''};
   if(x.pname)P.name=x.pname;else if(!P.name&&pidNames[x.pid])P.name=pidNames[x.pid];
   if(x.event==='booster')P.boost+=c;
   else if(x.event==='coin_spend'){P.spend+=amt;P.spendBy[x.booster||'?']=(P.spendBy[x.booster||'?']||0)+amt}
   else if(x.event==='coin_earn'){P.earn+=amt;P.earnBy[x.booster||'?']=(P.earnBy[x.booster||'?']||0)+amt}
   if(x.event==='error'){const rawB=String(x.booster||'js:other'),bi=rawB.indexOf('|'),k=bi>=0?rawB.slice(0,bi):rawB;P.err[k]=(P.err[k]||0)+c;P.errN+=c;if(String(x.created_at||'')>=String(P.errAt||'')){P.errAt=x.created_at||'';P.errLast=k;if(bi>=0&&rawB.slice(bi+1))P.errMsg=rawB.slice(bi+1)}}
   if(x.event==='session'){const D=sd[x.booster||'']=sd[x.booster||'']||{n:0,sec:0,starts:0,wins:0};D.n+=c;D.sec+=x.sec||0;D.starts+=x.moves||0;D.wins+=x.level||0;
    P.days[x.booster||'']=1;P.sessDays[x.booster||'']=(P.sessDays[x.booster||'']||0)+c;P.sessN+=c;P.sessSec+=x.sec||0;
    if(String(x.created_at||'')>=String(P.balAt||'')){P.bal=amt;P.balAt=x.created_at||''}}
   if(x.event==='start'||x.event==='win'||x.event==='dead_end'||x.event==='restart'){const T=tr[x.pid]=tr[x.pid]||{pid:x.pid,last:0,starts:0,wins:0,dead:0,lv:{}};
    if(x.level>T.last)T.last=x.level;if(x.event==='start')T.starts+=c;else if(x.event==='win')T.wins+=c;else if(x.event==='dead_end')T.dead+=c;
    if(x.event==='start'||x.event==='win'){const A=T.lv[x.level]=T.lv[x.level]||{starts:0,wins:0,winSec:0};if(x.event==='start')A.starts+=c;else{A.wins+=c;A.winSec+=x.sec||0}}}}}
 const quit={};for(const id in tr)quit[tr[id].last]=(quit[tr[id].last]||0)+1;
 const prof=Object.create(null);try{const prow=await anaPlayerRead();if(prow)for(const r of prow)if(r&&r.pid)prof[r.pid]=r}catch(e){}
 return{rows:total,lv,earn,spend,earnN,spendN,ecoDays,players:Object.values(pl),trails:Object.values(tr),quit,sessDays:sd,spin,bonus:bn,relief:rel,shop,prof}}catch(e){return null}}
if(SB)setTimeout(()=>{nameChecked=true;if(save.lbName)submitLeader();anaFlush();playerCloudPut().then(()=>playerTouch())},1500);
function leaderSoon(){if(!save.lbName)return;if((typeof window!=='undefined'&&window.__p2fatalStop))return;clearTimeout(ldT);ldT=setTimeout(()=>{ldT=0;submitLeader()},2000)}
function leaderRetry(){clearTimeout(ldRetry);ldRetry=setTimeout(()=>{ldRetry=0;submitLeader(true)},30000)}
async function submitLeader(force){if((typeof window!=='undefined'&&window.__p2fatalStop))return false;if(!save.lbName||ldBusy){if(save.lbName&&ldBusy)leaderSoon();return false}
 if((!DB||!USR)&&!SB)return false;ldBusy=true;
 try{const lvl=myLevel(),stk=Math.max(0,Math.floor(+save.stkBest||0)),wk=wkNow();
  if((!DB||!USR)&&SB){if(!force&&save.lbSent&&save.lbSent.sb&&save.lbSent.l>=lvl&&save.lbSent.s>=stk&&save.lbSent.wk===wk.key&&save.lbSent.w>=wk.n&&save.lbSent.n===save.lbName)return;
   const sent=await sbUpsert(save.lbName,lvl,stk,wk.n,wk.key);await syncAllFlair();save.lbSent={l:sent,s:stk,w:wk.n,wk:wk.key,n:save.lbName,sb:1};persistLocal()}
  else{const id=await USR.id();if(!id)return;
   if(!force&&save.lbSent&&!save.lbSent.sb&&save.lbSent.l>=lvl&&save.lbSent.s>=stk&&save.lbSent.wk===wk.key&&save.lbSent.w>=wk.n&&save.lbSent.n===save.lbName)return;
   const cur=await DB.doc('leaders/'+id).get();const old=cur&&cur.exists&&cur.data()?Math.floor(+cur.data().level||0):0;const sent=Math.max(lvl,old);
   if((typeof window!=='undefined'&&window.__p2fatalStop))return false;await DB.doc('leaders/'+id).set({name:save.lbName,level:sent,streak:stk,week_levels:wk.n,week_key:wk.key,at:Date.now()});save.lbSent={l:sent,s:stk,w:wk.n,wk:wk.key,n:save.lbName};persistLocal()}
  clearTimeout(ldRetry);ldRetry=0;return true;
 }catch(e){leaderRetry();return false}finally{ldBusy=false}}
const ldHeal=setInterval(()=>{if(save.lbName&&boardOn()&&!document.hidden)submitLeader(true)},60000);if(ldHeal&&ldHeal.unref)ldHeal.unref();
const boardOn=()=>!!(DB&&USR)||!!SB;
// ===== Ranks panel: Levels board (with streak flames) + Week board =====
let ldMode='levels',ldSort='level';
const STREAK_TIERS=[[1,'#ff8a1e'],[10,'#e83a2e'],[20,'#f5a623'],[30,'#ffd21f'],[40,'#2fbf4f'],[50,'#12b5a5'],[60,'#2f7de1'],[70,'#8b46c7'],[80,'#f06bb4'],[90,'#ffffff'],[100,'rainbow']];
const FLAME_D='M12 2c-1 3.2-2.6 5-4.2 6.8C6.6 10 5 11.8 5 14.5A7 7 0 0 0 19 14.5c0-2.7-1.6-4.5-2.8-5.7C14.6 7 13 5.2 12 2z';
const FLAME_DEFS='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="ldgRB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e83a2e"/><stop offset=".2" stop-color="#ff8a1e"/><stop offset=".4" stop-color="#ffd21f"/><stop offset=".6" stop-color="#2fbf4f"/><stop offset=".8" stop-color="#2f7de1"/><stop offset="1" stop-color="#8b46c7"/></linearGradient></defs></svg>';
function streakTier(s){let c='#c3cedb';for(const t of STREAK_TIERS){if(s>=t[0])c=t[1];else break}return c}
function flameSvg(s,cls){const c=streakTier(s),fill=c==='rainbow'?'url(#ldgRB)':c,stroke=(c==='#ffffff'||c==='#c3cedb')?' stroke="#9fb0c3" stroke-width="1.4"':'';return '<svg class="'+cls+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+FLAME_D+'" fill="'+fill+'"'+stroke+'/></svg>'}
function streakChipHtml(s){s=Math.max(0,Math.floor(+s||0));return flameSvg(s,'ldfl')+'<span>'+(s?String(s):'\u2014')+'</span>'}
function streakGuideHtml(){const items=STREAK_TIERS.map((t,i)=>{const lab=t[0]>=100?'100+':t[0]+'\u2013'+(STREAK_TIERS[i+1][0]-1);return '<span class="ldgitem">'+flameSvg(t[0],'ldgfl')+'<span>'+lab+'</span></span>'}).join('');
 return '<div class="ldguide" id="ldGuide"><div class="ldglabel">Streak flame colors</div><div class="ldgitems">'+items+'</div></div>'}
function leaderMenu(back){ldMode='levels';ldSort='level';clearInterval(ldRefresh);ldRefresh=0;const wasPlay=state==='play';if(wasPlay)state='paused';
 modal(`<div class="pmhead"><h2><span class="hi" aria-hidden="true">\u{1F3C6}</span>Ranks</h2></div>${FLAME_DEFS}<p class="pmsub ldme"></p><div class="pmtabs"><button class="pmtab on" data-a="ldlevels" aria-current="true">\u2605 Levels</button><button class="pmtab" data-a="ldweek" aria-label="Levels this week">\u{1F4C5} Week</button></div><div class="pmbody"><p class="pmnote">Highest level reached \u00b7 never resets</p>${save.lbName?'':'<div class="ldform"><input id="ldName" maxlength="16" placeholder="Your name" autocomplete="nickname"><button class="pmbtn green" data-a="ldsave">Save name</button></div>'}<div class="ldsortbar" id="ldSortBar"><span class="ldhsp"></span><span class="ldhf"></span><button class="ldsort on" data-a="ldsortlv">Level</button><button class="ldsort st" data-a="ldsortst">\u{1F525} Streak</button></div><div class="pmrows" id="ldList"><div class="pmrow muted">Loading players\u2026</div></div>${streakGuideHtml()}</div>${bbFoot('ldback','\u2039 Back','ldplay',back==='title'?'\u25B6 Play level '+frontierLevel():'\u25B6 Resume')}`,
  a=>{const setMode=(mode,sort)=>{ldMode=mode;if(sort)ldSort=sort;
     document.querySelectorAll('.pmtab').forEach(t=>{const on=t.dataset.a===(mode==='week'?'ldweek':'ldlevels');t.classList.toggle('on',on);if(on)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current')});
     document.querySelectorAll('.ldsort').forEach(b=>b.classList.toggle('on',(b.dataset.a==='ldsortst')===(ldSort==='streak')));
     const note=document.querySelector('.pmnote');if(note)note.textContent=mode==='week'?'Levels beaten this week \u00b7 Resets Mon':ldSort==='streak'?'Longest streak \u00b7 a lost level ends it':'Highest level reached \u00b7 never resets';
     const me=document.querySelector('.ldme');if(me)me.textContent=mode==='week'?weekLabel():'You have beaten '+myLevel()+' level'+(myLevel()===1?'':'s')+'.'+(save.lbName?'':' Pick a name to join the board.');
     const sb=$('ldSortBar');if(sb)sb.hidden=mode!=='levels';
     const gd=$('ldGuide');if(gd)gd.hidden=mode!=='levels';
     const list=$('ldList');if(list){ldCacheLoad();if(ldRaw)renderLeaders(ldRaw,ldMeFor());else{list.innerHTML='<div class="pmrow muted">Loading players\u2026</div>';loadLeaders()}}};
   if(a==='ldweek'){if(ldMode!=='week')setMode('week');return}
   if(a==='ldlevels'){if(ldMode!=='levels'||ldSort!=='level')setMode('levels','level');return}
   if(a==='ldsortlv'||a==='ldsortst'){const s=a==='ldsortst'?'streak':'level';if(ldMode==='levels'&&ldSort!==s)setMode('levels',s);return}
   if(a==='ldsave'){const v=cleanName($('ldName').value);if(!v){toast('Type a name first');return}if(badName(v)){toast('That name is not allowed');return}save.lbName=v;save.lbSent=null;persist();submitLeader(true).then(ok=>{leaderMenu(back);toast(ok?'You are on the board as '+v:'Name saved locally. Rank sync pending.',2000)});return}
   clearInterval(ldRefresh);ldRefresh=0;closeModal();
   if(a==='ldplay'){if(back==='title'||state==='title'){$('title').hidden=true;begin()}else state='play';return}
   if(back==='settings')settingsMenu();else if(back==='pause')pauseMenu();else if(back==='title'){$('title').hidden=false}else if(wasPlay)state='play'},'pmc ranks');
 const nm=$('ldName');if(nm)nm.value=save.lbName||'';
 $('mcard').querySelector('.ldme').textContent='You have beaten '+myLevel()+' level'+(myLevel()===1?'':'s')+'.'+(save.lbName?'':' Pick a name to join the board.');
 loadLeaders();ldRefresh=setInterval(()=>{if(!$('ldList')){clearInterval(ldRefresh);ldRefresh=0;return}if(!document.hidden)loadLeaders()},30000)}
// ===== Ranks speed: board cache + read-only display path =====
// The last fetched board is kept in memory and in a dedicated localStorage
// slot (parkle2.lbCache, never the save) so the panel paints instantly and
// refreshes behind itself. The display path never submits: score submits
// keep their existing triggers (progress debounce, 60s heal, name save).
let ldRaw=null,ldMe=null,ldFetching=false;
function ldMeFor(){return (DB&&USR)?ldMe:save.pid}
function ldCacheLoad(){if(ldRaw)return;try{const c=JSON.parse(localStorage.getItem('parkle2.lbCache')||'null');if(c&&Array.isArray(c.raw)){ldRaw=c.raw;ldMe=c.me||null}}catch(e){}}
function ldCacheSave(){try{localStorage.setItem('parkle2.lbCache',JSON.stringify({at:Date.now(),me:ldMe,raw:ldRaw}))}catch(e){}}
function renderLeaders(raw,me){const L0=$('ldList');if(!L0||!raw)return;
 const wk=wkNow();
 const ownRow=save.lbName?'<div class="pmrow you"><span class="pmrank r3">\u2605</span><span class="pmname"'+(flairBannerEqKey()?' data-banner="'+flairBannerEqKey()+'"':'')+(flairColorEqKey()?' style="'+colorNameStyle(flairColorEqKey(),false)+'"':'')+'>'+save.lbName.replace(/</g,'&lt;')+borderArt(borderKey())+'</span>'+(flairEqKey()?badgeImg(flairEqKey(),'ldbdg'):'')+(ldMode==='week'?'<span class="pmlv">'+(wk.n?String(wk.n):'\u2014')+'</span>':'<span class="pmlv">'+myLevel()+'</span><span class="pmstreak">'+streakChipHtml(save.stkBest)+'</span>')+'</div>':'';
  const rows=raw.map(({id,v})=>{const r={id,name:cleanName(v.name)||'Player',level:Math.max(0,Math.floor(+v.level||0)),streak:Math.max(0,Math.floor(+v.streak||0)),week:(typeof v.week_key==='string'&&v.week_key===wk.key)?Math.max(0,Math.floor(+v.week_levels||0)):0,badge:badgeOk(v.badge)?v.badge:null,color:colorOk(v.color)?v.color:null,border:borderOf(v.border)?v.border:null,banner:bannerOk(v.banner)?v.banner:null,at:+v.at||0};if(id===me){r.level=Math.max(r.level,myLevel());r.streak=Math.max(r.streak,Math.max(0,Math.floor(+save.stkBest||0)));if(wk.n)r.week=Math.max(r.week,wk.n)}return r})
   .sort((a,b)=>ldMode==='week'?(b.week-a.week||b.level-a.level||a.at-b.at):ldSort==='streak'?(b.streak-a.streak||b.level-a.level||a.at-b.at):(b.level-a.level||a.at-b.at)).slice(0,50);
  const mine=rows.find(r=>r.id===me);
  if(mine){
   if((mine.badge||'')!==(save.flair?.badgeEq||''))flairBadgeSync();
   if((mine.color||'')!==(save.flair?.colorEq||''))flairColorSync();
   if(mine.border!==borderKey())syncBorder();
   if((mine.banner||'')!==(save.flair?.bannerEq||''))flairBannerSync();
  }
  const L_=$('ldList');if(!L_)return;
  if(!rows.length){L_.innerHTML=ownRow+'<div class="pmrow muted">Nobody is on the board yet. Save your name to be first!</div>';bannerPlates(L_);return}
  L_.innerHTML=ldMode==='week'?'<div class="pmrow ldhead"><span class="pmrank"></span><span class="pmname">Player</span><span class="pmlv">This week</span></div>':'';
  rows.forEach((r,i)=>{const row=document.createElement('div');row.className='pmrow'+(r.id===me?' you':'');const a=document.createElement('span');a.className='pmrank'+(i<3?' r'+(i+1):'');a.textContent=i+1;const n=document.createElement('span');n.className='pmname';n.textContent=r.name;if(r.color)n.style.cssText=colorNameStyle(r.color,false);if(r.banner)n.dataset.banner=r.banner;
   const frame=r.id===me?borderKey():r.border;
   if(frame){n.insertAdjacentHTML('beforeend',borderArt(frame))}
   const l=document.createElement('span');l.className='pmlv';
   const bg=r.badge?document.createElement('span'):null;if(bg){bg.className='bdgi ldbdg';bg.setAttribute('aria-hidden','true');bg.innerHTML=BADGE_SVG[r.badge]}
   if(ldMode==='week'){l.textContent=r.week?String(r.week):'\u2014';if(bg)row.append(a,n,bg,l);else row.append(a,n,l)}
   else{l.textContent=String(r.level);const st=document.createElement('span');st.className='pmstreak';st.innerHTML=streakChipHtml(r.streak);if(bg)row.append(a,n,bg,l,st);else row.append(a,n,l,st)}
   L_.appendChild(row)});bannerPlates(L_)}
async function loadLeaders(){const list=$('ldList');if(!list)return;
 const wk=wkNow();
 const ownRow=save.lbName?'<div class="pmrow you"><span class="pmrank r3">\u2605</span><span class="pmname"'+(flairBannerEqKey()?' data-banner="'+flairBannerEqKey()+'"':'')+(flairColorEqKey()?' style="'+colorNameStyle(flairColorEqKey(),false)+'"':'')+'>'+save.lbName.replace(/</g,'&lt;')+borderArt(borderKey())+'</span>'+(flairEqKey()?badgeImg(flairEqKey(),'ldbdg'):'')+(ldMode==='week'?'<span class="pmlv">'+(wk.n?String(wk.n):'\u2014')+'</span>':'<span class="pmlv">'+myLevel()+'</span><span class="pmstreak">'+streakChipHtml(save.stkBest)+'</span>')+'</div>':'';
 if(!boardOn()){list.innerHTML=ownRow+'<div class="pmrow muted">The shared board works when you open Parkle 2 from its claude.ai link while signed in. Your progress still saves on this phone.</div>';bannerPlates(list);return}
 ldCacheLoad();
 let painted=false;
 if(ldRaw&&list.querySelector('.muted')){renderLeaders(ldRaw,ldMeFor());painted=true}
 const timer=setTimeout(()=>{if(painted)return;const el=$('ldList');if(el&&el.querySelector('.muted')){el.innerHTML=ownRow+'<div class="pmrow muted">The board is taking too long to load. Try again in a moment.</div>';bannerPlates(el)}},10000);
 if(ldFetching)return;
 ldFetching=true;
 try{let raw,me=null;if(DB&&USR){const snap=await DB.collection('leaders').orderBy('level','desc').limit(200).get();me=await USR.id();raw=snap.docs.map(d=>({id:d.id,v:d.data()||{}}))}else{raw=(await sbList()).map(x=>({id:x.pid||x.id,v:{name:x.name,level:x.level,streak:x.streak,week_levels:x.week_levels,week_key:x.week_key,badge:x.badge,color:x.color,banner:x.banner,border:x.name_border,at:Date.parse(x.updated_at)||0}}));me=save.pid}clearTimeout(timer);
  ldRaw=raw;ldMe=me;ldCacheSave();renderLeaders(raw,me)}
 catch(e){clearTimeout(timer);const el=$('ldList');if(el&&el.querySelector('.muted')){el.innerHTML=ownRow+'<div class="pmrow muted">Couldn\u2019t load the board right now.</div>';bannerPlates(el)}}
 finally{ldFetching=false}}
// Banner plates: an absolutely-positioned art layer behind each board
// name cell (cell width + 10px, 34px tall in the 44px row), exactly as
// the approved banner previews rendered it. The name text, badge,
// level and streak chip are untouched; the plate never affects layout.
function bannerPlates(scope){try{
 if(!scope||!scope.querySelectorAll)return;
 scope.querySelectorAll('.pmrow').forEach(row=>{try{
  const nm=row.querySelector?row.querySelector('.pmname'):null;
  const k=nm&&nm.dataset?nm.dataset.banner:null;
  if(!k||!bannerOk(k)||!BANNER_SVG[k]||!row.insertBefore)return;
  if(row.querySelectorAll&&row.querySelectorAll('.bnrel').length)return;
  row.style.position='relative';
  const el=document.createElement('i');el.className='bnrel';el.setAttribute('aria-hidden','true');
  el.innerHTML=BANNER_SVG[k];
  const pad=nm.querySelectorAll&&nm.querySelectorAll('.rankBorder').length?0:5;
  el.style.cssText='position:absolute;left:'+(nm.offsetLeft-pad)+'px;top:5px;width:'+(nm.offsetWidth+2*pad)+'px;height:34px;pointer-events:none;z-index:0'+(k==='aurora'?';filter:drop-shadow(0 2px 5px rgba(123,47,247,.45))':'');
  row.insertBefore(el,row.firstChild);
  nm.style.position='relative';nm.style.zIndex='1';
 }catch(e){}})}catch(e){}}
// ===== recovery first: stale version, crash, stuck =====
const BUILD='@BUILDCODE@';let newBuild=null,updForcedFor=null,recoverShown=false,blockedShownFor=null;
let updStandDownFor=null,pendingWinRender=null; 
const P2_HOME='https://jt-coder321.github.io/parkle-2/';
function recBump(k){try{recInit();save.rec[k]++;persist()}catch(e){}}
function restartGuard(){try{return JSON.parse(sessionStorage.getItem('parkle2.restartTry')||'null')}catch(e){return null}}
function setRestartGuard(g){try{sessionStorage.setItem('parkle2.restartTry',JSON.stringify(g))}catch(e){}}
function updTry(){try{return JSON.parse(sessionStorage.getItem('parkle2.updTry')||'null')}catch(e){return null}}
function staleDecision(build,latest,guard,now,online){
 if(!online||!latest||latest===build)return'none';
 if(guard&&guard.build===latest&&now-guard.at<10*60*1000)return'blocked';
 return'reload'}
function clearStaleCache(){const jobs=[];
 try{if(window.caches&&caches.keys)jobs.push(caches.keys().then(ks=>Promise.all(ks.filter(k=>k==='parkle2-v5'||k.startsWith('parkle2-frames-')).map(k=>caches.delete(k)))))}catch(e){}
 try{if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)jobs.push(navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.filter(r=>r.scope===new URL('./',location.href).href).map(r=>r.unregister()))))}catch(e){}
 return Promise.all(jobs).catch(()=>{})}
function hardRestart(reason,target){
 if((typeof window!=='undefined'&&window.__p2fatalStop))return;
 try{persist()}catch(e){}
 const g=restartGuard(),now=Date.now();
 const n=g&&now-g.at<10*60*1000?(g.n||0)+1:1;
 setRestartGuard({build:target||BUILD,at:now,n});
 try{crashPlanned()}catch(e){}
 recBump(reason==='stale'?'staleReloads':'recoveries');
 const go=()=>{if((typeof window!=='undefined'&&window.__p2fatalStop))return;try{
   if(location.protocol==='https:')location.replace(location.pathname+'?v='+(target||BUILD)+'-'+now);
   else location.replace(P2_HOME+'?v='+(target||BUILD)+'-'+now);
  }catch(e){try{location.reload()}catch(e2){}}};
 clearStaleCache().then(go);setTimeout(go,1200)}
function recoverOverlay(title,body,actions){
 if((typeof window!=='undefined'&&window.__p2fatalStop))return;
 try{if(window.__p2bootDone)window.__p2bootDone()}catch(e){} // recovery always wins over loading
 if(recoverShown)return;recoverShown=true;
 const wasPlay=state==='play';if(wasPlay)state='paused';
 try{persist()}catch(e){}
 const btns=actions.map((a,i)=>`<button class="big${i?' plain':''}" data-a="rc${i}">${a[0]}</button>`).join('');
 modal(`<h2>${title}</h2><p>${body}</p><div class="btns">${btns}</div>`,
  a=>{recoverShown=false;const i=+String(a).slice(2);closeModal();
   if(actions[i]&&actions[i][1])actions[i][1]();
   else if(wasPlay&&state==='paused')state='play';
   else if(state==='won'&&pendingWinRender)pendingWinRender()})}
function updateSafePoint(){return state==='title'||state==='won'}
function forceUpdate(latest,blocked){
 if((typeof window!=='undefined'&&window.__p2fatalStop))return;
 newBuild=latest;
 if(updForcedFor===latest)return;
 const now=Date.now(),g=updTry(),rg=restartGuard();
 // Loop safety (J, Dec 30 2026: stale web copies just force-update, silently — no
 // overlay, no keep-playing choice): never reload twice toward the same build
 // inside 10 minutes, and never more than 3 forced update reloads in a session.
 // Attempts live in sessionStorage only; the save is never touched by a reload.
 if(rg&&rg.build===latest&&now-rg.at<10*60*1000)return;
 if(g&&g.build===latest&&now-g.at<10*60*1000)return;
 if(g&&g.n>=3)return;
 updForcedFor=latest;
 try{sessionStorage.setItem('parkle2.updTry',JSON.stringify({build:latest,at:now,n:(g?g.n||0:0)+1}))}catch(e){}
 try{persist()}catch(e){} // progress/rewards saved before any restart
 try{crashPlanned()}catch(e){}
 const go=()=>{if((typeof window!=='undefined'&&window.__p2fatalStop))return;try{
   if(location.protocol==='file:')location.replace(P2_HOME+'?v='+latest+'-'+now);
   else location.replace(location.pathname+'?v='+latest+'-'+now);
  }catch(e){try{location.reload()}catch(e2){}}};
 clearStaleCache().then(go);setTimeout(go,1200)}
function checkUpdate(reason){
 if((typeof window!=='undefined'&&window.__p2fatalStop))return;
 if(window.claude||typeof location==='undefined'||typeof fetch!=='function')return;
 if(!['https:','http:','file:'].includes(location.protocol))return;
 if(typeof navigator!=='undefined'&&navigator.onLine===false)return; // offline: never force anything
 if(newBuild&&newBuild!==BUILD&&updateSafePoint()){
  const d0=staleDecision(BUILD,newBuild,restartGuard(),Date.now(),true);
  if(d0!=='none'){if(reason==='open'||reason==='win')blockedShownFor=null;forceUpdate(newBuild,d0==='blocked');return}}
 const url=(location.protocol==='file:'?P2_HOME:'')+'version.json?t='+Date.now();
 fetch(url,{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(j=>{
  if((typeof window!=='undefined'&&window.__p2fatalStop)||!j||!j.build)return;
  if(location.protocol==='file:'){if(!updateSafePoint())return;
   try{const g=+sessionStorage.getItem('parkle2.fileEscape')||0;if(Date.now()-g<10*60*1000)return;sessionStorage.setItem('parkle2.fileEscape',String(Date.now()))}catch(e){}
   try{persist()}catch(e){}try{crashPlanned()}catch(e){}location.replace(P2_HOME+'?v='+j.build+'-'+Date.now());return}
  const d=staleDecision(BUILD,j.build,restartGuard(),Date.now(),true);
  if(d==='none'){if(j.build===BUILD)newBuild=null;return}
  newBuild=j.build; // queued if mid-level; forced below only at safe points
  if(!updateSafePoint())return;
  if(reason==='open'||reason==='win')blockedShownFor=null;
  forceUpdate(j.build,d==='blocked');
 }).catch(()=>{})} // fetch failed (offline/server): keep playing, no restart
function askUpdate(){checkUpdate('win')}
checkUpdate('open');setTimeout(()=>checkUpdate('open'),2500);setTimeout(()=>checkUpdate('open'),10000);
setInterval(()=>checkUpdate('tick'),30*60*1000); // slow backstop while the game stays open
let updHiddenAt=0,updBlurAt=0;const UPD_AWAY_MIN=3*60*1000; // "left and came back, after a while": a return re-checks only after >=3 min away
document.addEventListener('visibilitychange',()=>{if(document.hidden){updHiddenAt=Date.now()}else{const away=updHiddenAt?Date.now()-updHiddenAt:0;updHiddenAt=0;refreshPlayLabel();if(away>=UPD_AWAY_MIN)checkUpdate('return')}});
addEventListener('pageshow',()=>{refreshPlayLabel();checkUpdate('open')});
addEventListener('blur',()=>{updBlurAt=Date.now()});
addEventListener('focus',()=>{const away=updBlurAt?Date.now()-updBlurAt:0;updBlurAt=0;refreshPlayLabel();if(away>=UPD_AWAY_MIN)checkUpdate('return')});
addEventListener('online',()=>checkUpdate('return'));
// Critical-frame recovery is handled before the game block by __p2recoverCritical.
 // Do not route generic promise/network errors through hardRestart (it persists state).
(function bootCheck(){
 const prev=window.__p2prevBoot;
 if(window.__p2recovered){try{persist()}catch(e){}
  setTimeout(()=>toast('Backup restored ✓',2400),1200)}
 if(!prev||prev.ok||prev.build!==BUILD||window.__p2fatalPending?.())return;
 recBump('bootFails');
 setTimeout(()=>recoverOverlay('Parkle didn\'t finish loading','Last time Parkle stopped while loading. Your progress is saved. Clearing the stale copy and restarting usually fixes it.',
  [['Clear cache and restart',()=>hardRestart('boot')],['Continue anyway',null]]),800);
})();
let stuckShownFor=0;
setInterval(()=>{
 try{
  if((typeof window!=='undefined'&&window.__p2fatalStop)||document.hidden||state!=='play'||recoverShown)return;
  const now=performance.now(),frameAt=window.__p2frame||0;
  const invalid=!lv||!Array.isArray(buses)||!Array.isArray(slots)||slots.length<2||
   buses.some(b=>b&&(b.x!==undefined&&!isFinite(b.x)||b.y!==undefined&&!isFinite(b.y)));
  const frozen=frameAt>0&&now-frameAt>6000;
  if(!invalid&&!frozen)return;
  if(stuckShownFor===(lv?lv.n:-1))return;stuckShownFor=lv?lv.n:-1;
  recBump('stuck');
  const n=lv?lv.n:(save.level||1);
  recoverOverlay('This level looks stuck','The board stopped responding, but your progress is saved. Restart the level fresh, or head home.',
   [['Restart level',()=>{state='play';startLevel(n)}],
    ['Restart game',()=>hardRestart('stuck')],
    ['Go home',()=>{state='title';$('title').hidden=false}]]);
 }catch(e){}
},2000);
function maybeAskName(){if(namePrompted||save.lbName||!boardOn()||!nameChecked||(save.max||1)<3||state!=='title'||!$('title')||$('title').hidden||!$('modal').hidden)return false;if(typeof recoverShown!=='undefined'&&recoverShown)return false;namePrompted=true;
 modal(`<h2>Join Ranks</h2><p>Pick a name. Your progress saves under it, and everyone playing Parkle 2 can see how far you got.</p><div class="ldform"><input id="nmName" maxlength="16" placeholder="Your name" autocomplete="nickname"></div><div class="btns"><button class="big" data-a="nmsave">Save name</button><button class="lnk" data-a="nmlater">Later</button></div>`,
  a=>{if(a==='nmsave'){const v=cleanName($('nmName').value);if(!v){toast('Type a name first');return}if(badName(v)){toast('That name is not allowed');return}save.lbName=v;save.lbSent=null;persist();submitLeader();toast('You are on the board as '+v+'!',2200)}closeModal();$('title').hidden=false});return true}

// ===== streak rule change heads up (one-time, every existing player) =====
// Jan 1, 2027: the streak rule changed (fail and reset, rescue saves it).
// One splash on the title screen the first time an existing player opens
// the game on this build, dismissed with one tap and never shown again;
// the flag is the additive save field stkRuleSeen. Brand-new players never
// see it: there is no old rule for them to unlearn, so they are marked
// seen silently instead.
let stkRuleShown=false;
function maybeStkRule(){if(stkRuleShown||save.stkRuleSeen)return false;
 if((save.max||1)<=1&&!save.lbName&&!save.seenVer){save.stkRuleSeen=1;try{persistLocal()}catch(e){}return false}
 if(state!=='title'||!$('title')||$('title').hidden||!$('modal').hidden)return false;
 if(typeof recoverShown!=='undefined'&&recoverShown)return false;stkRuleShown=true;
 modal(`<div class="pmhead"><h2>Streaks changed</h2></div><div class="pmbody"><p class="pmsub">Away time no longer ends a streak.<br>A lost level ends the streak.<br>Rescue or clear it to keep it.</p></div><div class="pmfoot"><button class="bbprim" data-a="stkruleok">Got it</button></div>`,
  a=>{save.stkRuleSeen=1;persist();closeModal();$('title').hidden=false},'pmc');return true}

// ===== Tin streak restore (one-time, one player) =====
// Level 238 stranded Tin on Dec 30, 2026; the wait zeroed his live streak
// run (stkCur was 5). Offer it back once, on his device only. The flag
// lives in localStorage (parkle2.tinfix1), outside the save, so a save
// merge can never resurrect the prompt. stkBest (12) was never lost and
// is not touched. Reads save.pid directly: no side effects for anyone else.
const TIN_FIX_PID='444f9fff0de436af29cc20b9eae5d63e',TIN_FIX_STREAK=5;
let tinFixShown=false;
function tinFixDue(){try{if(localStorage.getItem('parkle2.tinfix1'))return false}catch(e){}
 return typeof save.pid==='string'&&save.pid===TIN_FIX_PID&&(+save.stkCur||0)<TIN_FIX_STREAK}
function maybeTinFix(){if(tinFixShown||!tinFixDue())return false;
 if(state!=='title'||!$('title')||$('title').hidden||!$('modal').hidden)return false;
 if(typeof recoverShown!=='undefined'&&recoverShown)return false;tinFixShown=true;
 modal(`<div class="pmhead"><h2>Your streak</h2></div><div class="pmbody"><p class="pmsub">A bug stopped your streak at ${TIN_FIX_STREAK}.<br>Want to pick it back up?</p></div>${bbFoot('tinno','No thanks','tinkeep','Continue streak')}`,
  a=>{try{localStorage.setItem('parkle2.tinfix1','1')}catch(e){}
   if(a==='tinkeep'){save.stkCur=TIN_FIX_STREAK;save.stkAt=Date.now();stkAwaySince=0;persist();try{leaderSoon()}catch(e){}try{updateStreakHud()}catch(e){}}
   closeModal();$('title').hidden=false},'pmc tinc');return true}

// Disable a campaign level until repaired. The merged won record is
// the durable receipt, independent of device, pid or Tin's local flags.
const SKIP_LEVELS={238:false};
tinSkipApply(); // synchronous boot, after initialization
function tinSkipDue(){const n=frontierLevel();return !!SKIP_LEVELS[n]&&!(save.won||{})[n]}
function tinSkipApply(){if(!tinSkipDue())return false;return applyFrontierSkip(frontierLevel())}
// A perfect frontier win's records for level n, written without playing
// it: the exact writes a no-booster frontier clear makes (win_base by
// tier, won record, mastery star with the perfect best, clean record,
// set-completion grant evaluated on the real save, relief win). Shared
// by the 238 emergency skip above and Tin's fixup-3 passage below.
// Streak and weekly counters are NOT ticked: those are session-evaluated
// and a granted passage must not fake them.
function applyFrontierSkip(n){
 const board=genLevel(n);
 const base=board.super?15:board.hard?10:5; // win(): frontier win_base
 save.coins=(+save.coins||0)+base;anaEco(n,'coin_earn','win_base',base);
 save.max=Math.max(save.max||1,n+1);save.won=save.won||{};save.won[n]=1;save.level=n+1;
 const mf=masteryFor(n,board),M=mastInit();
 M.best[n]={taps:mf.minTaps,blocked:0};M.star[n]=1; // a perfect clear
 const set=masterySetState(n);
 if(set.complete&&!M.sets[set.start]){M.sets[set.start]=1;grantReward(masterySetReward(set.start),'mastery')}
 cleanInit()[n]=1; // awardClean with a no-booster normal clear
 reliefRecordWin(n,'normal',false); // persists itself
 persist();
 try{leaderSoon()}catch(e){}
 try{updateBar();updateHomeProgress();refreshPlayLabel()}catch(e){}
 return true}

// ===== Tin fixup 3: passage + streak continuation at 10 (one-time, one player) =====
// Dec 30, 2026 evening: the 239+ wave levels stranded Tin again near
// level 250, and the stall cost him his live streak run (10, per J).
// One home-screen offer, his pid only, once: the flag lives in
// localStorage (parkle2.tinfix3), outside the save, so a save merge can
// never resurrect it. Continue applies both parts: passage past the
// frontier level he is stuck on (only while that frontier is 239-280,
// via applyFrontierSkip) and his streak continued at 10. stkBest (12)
// is never touched. The streak clock restarts at the tap (stkAt=now
// and the in-memory away clock reset), after load, so the stale-streak
// zeroing cannot wipe the restored value in the same session — the
// ordering tinfix1 proved, with the away-clock reset its handler also
// gained here (a save already at stkCur 0 never trips the zeroing
// branch that refreshes that clock, so without the reset the first
// idle tick after the tap would re-zero the restore).
const TIN_FIX3_STREAK=10,TIN_FIX3_MIN=239,TIN_FIX3_MAX=280;
let tinFix3Shown=false;
function tinFix3Frontier(){const n=frontierLevel();
 return n>=TIN_FIX3_MIN&&n<=TIN_FIX3_MAX&&!(save.won||{})[n]?n:0}
function tinFix3Due(){try{if(localStorage.getItem('parkle2.tinfix3'))return false}catch(e){}
 return typeof save.pid==='string'&&save.pid===TIN_FIX_PID&&
  ((+save.stkCur||0)<TIN_FIX3_STREAK||!!tinFix3Frontier())}
function maybeTinFix3(){if(tinFix3Shown||!tinFix3Due())return false;
 if(state!=='title'||!$('title')||$('title').hidden||!$('modal').hidden)return false;
 if(typeof recoverShown!=='undefined'&&recoverShown)return false;tinFix3Shown=true;
 const skipN=tinFix3Frontier();
 const body=skipN?'A bug in these levels broke your run.<br>Want to skip this level and pick your streak back up at 10?':'A bug broke your streak.<br>Want to pick it back up at 10?';
 modal(`<div class="pmhead"><h2>Your streak</h2></div><div class="pmbody"><p class="pmsub">${body}</p></div>${bbFoot('tin3no','No thanks','tin3keep','Continue streak')}`,
  a=>{try{localStorage.setItem('parkle2.tinfix3','1')}catch(e){}
   if(a==='tin3keep'){if(skipN)applyFrontierSkip(skipN);
    if((+save.stkCur||0)<TIN_FIX3_STREAK){save.stkCur=TIN_FIX3_STREAK;save.stkAt=Date.now();stkAwaySince=0;persist()}
    try{leaderSoon()}catch(e){}try{updateStreakHud()}catch(e){}}
   closeModal();$('title').hidden=false},'pmc tinc');return true}

// ===== Streak restore (one-time, four players, silent) =====
// Jan 1, 2027: PR #235 changed the streak rule (fail and reset, rescue
// saves it), but the old one-sitting rule had already zeroed live runs
// that would still be going under the new rule. A replay of each
// player's recorded clears under the new rule gives the floor of the
// run the old rule cut short. This restores that floor, max-only, once
// per save: stkCur and stkBest can only rise, stkRisk is never touched,
// and a player already past the floor (they keep playing) sees no
// change. The flag is the additive save field stkRestore1, so it
// travels with the save; old saves have no field and read as not
// applied. Silent — no prompt, no toast — a data repair in the Tin-fix
// shape, applied at the same title-chain points those fixes use, after
// the save state has settled, with the streak clock restarted
// (stkAt=now) so a later save merge keeps the lifted values.
const STK_RESTORE1={
 '444f9fff0de436af29cc20b9eae5d63e':{cur:68,best:68}, // Tin: the run is unbroken, so the floor lands as his live streak
 '3699e86dc7a96367d706970444f778c1':{cur:33,best:50}, // Jonathan
 '2e5375c9cb71c881ef4fd1ccc6d1767d':{cur:28,best:28}, // Glolunasky
 '7926e3edd7ed8ddae09911c40edfd7fe':{cur:2,best:5}}; // ViVi
function streakRestoreDue(){return !save.stkRestore1&&typeof save.pid==='string'&&!!STK_RESTORE1[save.pid]}
function applyStreakRestore(){
 if(save.stkRestore1||typeof save.pid!=='string')return false;
 const f=STK_RESTORE1[save.pid];save.stkRestore1=1;
 if(!f){try{persistLocal()}catch(e){}return false}
 const cur=Math.max(0,+save.stkCur||0),best=Math.max(0,+save.stkBest||0);
 save.stkCur=Math.max(cur,f.cur);save.stkBest=Math.max(best,f.best,save.stkCur);
 save.stkAt=Date.now();stkAwaySince=0;persist();
 try{leaderSoon()}catch(e){}try{updateStreakHud()}catch(e){}
 return save.stkCur!==cur||save.stkBest!==best}

// ===== what's new (Sunny Cards) =====
const NEWS_CATS={layout:{icon:'🚗',color:'#4db8ff'},victory:{icon:'🏆',color:'#b79cff'},home:{icon:'🏠',color:'#69d68a'},levels:{icon:'🗺️',color:'#ffb24a'},fix:{icon:'🛠️',color:'#ff9f68'},leaderboard:{icon:'🥇',color:'#ffd25a'},polish:{icon:'✨',color:'#7bd0ff'},music:{icon:'🎵',color:'#ff8ac2'},settings:{icon:'⚙️',color:'#9aa7ff'},look:{icon:'🎨',color:'#c39bff'},riders:{icon:'🧑‍🤝‍🧑',color:'#5fd4c4'},challenges:{icon:'🎯',color:'#ff7b7b'},shop:{icon:'🛍️',color:'#ffc94d'},news:{icon:'📝',color:'#ff9f43'},update:{icon:'✨',color:'#ff9f43'}};
const NOTES=[
 {version:'5.61',date:'Jan 1',category:'challenges',icon:'\u{1F525}',title:'Streak heads-up',body:['Every 5 streak levels, your win screen now shows your streak','A lost level ends the streak, so keep it rolling']},
 {version:'5.58',date:'Jan 1',category:'news',icon:'🔥',title:'Streaks changed',body:['Away time no longer ends a streak','A lost level ends the streak','Rescue or clear it to keep it']},
 {version:'5.56',date:'Dec 23',category:'news',icon:'∞',title:'Endless is here',body:['Cars keep arriving and it gets faster every 10 cars you clear','Clear down to 5 cars and 10 more drive in','No boosters, no VIP: 1 point per rider, beat your best']},
 {version:'5.55',date:'Dec 22',category:'levels',icon:'◐',title:'Split Car replaces the belt',body:['The conveyor belt is gone from every level','Split Cars park in the lot instead: two colors, half and half','A Split Car leaves only when both halves fill']},
 {version:'5.54',date:'Dec 22',category:'riders',icon:'🧲',title:'Pull replaces Sort',body:['Tap Pull, then tap a parked car: its matching riders come to the front and board first','Every Sort you owned became a Pull, same amount']},
];


(function(){const vl=document.getElementById('verlab');if(vl)vl.textContent='v'+NOTES[0].version+' · @BUILDCODE@';})();

function newsUnread(){return save.seenVer!==NOTES[0].version}
function newsBadgeHtml(){return newsUnread()?'<span class="newsdot">NEW</span>':''}
function updateNewsBadge(){const b=$('btnSet2');if(!b)return;let badge=b.querySelector?b.querySelector('.newsdot'):null;if(!badge){if(!b.appendChild)return;badge=document.createElement('span');badge.className='newsdot';badge.textContent='NEW';badge.setAttribute('aria-hidden','true');b.appendChild(badge)}badge.hidden=!newsUnread();b.setAttribute('aria-label',newsUnread()?"Settings, unread update in What's new":'Settings')}
function whatsNew(back){const wasPlay=state==='play';if(wasPlay)state='paused';save.seenVer=NOTES[0].version;persist();updateNewsBadge();
 modal(`<div class="newshead"><div class="newstitle"><h2>What's new</h2><div class="newsbrand"><span>⭐</span> Parkle 2</div></div><div class="newscone" aria-hidden="true">🚧</div></div><div class="newsl"></div>${bbFoot('nback','\u2039 Back','nback','Got it')}`,
  ()=>{closeModal();if(back==='settings'){settingsMenu();return}if(back==='pause')pauseMenu();else if(back==='title'){$('title').hidden=false}else if(wasPlay)state='play'},'newsc');
 const box=$('mcard').querySelector('.newsl');
 NOTES.forEach((n,i)=>{const cat=NEWS_CATS[n.category]||NEWS_CATS.update,card=document.createElement('section');card.className='newscard'+(i?'':' latest');
  const head=document.createElement('div');head.className='newscardhead';
  if(!i){const b=document.createElement('span');b.className='newsbadge';b.textContent='NEW';head.appendChild(b)}
  const meta=document.createElement('span');meta.className='newsmeta';meta.textContent=(n.date||'')+' · v'+(n.version||'');head.appendChild(meta);card.appendChild(head);
  const row=document.createElement('div');row.className='newsrow';
  const icon=document.createElement('div');icon.className='newsicon';icon.style.background=cat.color;icon.textContent=n.icon||cat.icon;icon.setAttribute('aria-hidden','true');row.appendChild(icon);
  const text=document.createElement('div');text.className='newstext';
  if(n.title){const t=document.createElement('h3');t.textContent=n.title;text.appendChild(t)}
  const items=Array.isArray(n.body)?n.body:(n.body?[n.body]:[]);
  if(items.length===1){const p=document.createElement('p');p.textContent=items[0];text.appendChild(p)}
  else{const ul=document.createElement('ul');for(const item of items){const li=document.createElement('li');li.textContent=item;ul.appendChild(li)}text.appendChild(ul)}
  row.appendChild(text);card.appendChild(row);box.appendChild(card)})}
updateNewsBadge();
sessBoot(); // last: see the TDZ note at the session block above
