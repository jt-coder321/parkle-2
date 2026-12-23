// colorblind-safe matching: every rider color also has its own shape, shown on riders and
// vehicles so matching never depends on color alone. Off by default; Settings > Color symbols turns it on.
const SYM=['circle','square','triangle','diamond','star','plus','heart','hexagon','moon','ring'];
const symOn=()=>typeof save!=='undefined'&&save.sym===true;
function drawSym(g,ci,x,y,r,fg){if(ci<0||ci>=SYM.length)return;g.save();g.translate(x,y);g.fillStyle=fg||'#2a3150';g.strokeStyle=fg||'#2a3150';
 const poly=(n,rot,rr)=>{g.beginPath();for(let i=0;i<n;i++){const a=rot+i/n*Math.PI*2,px=Math.cos(a)*(rr||r),py=Math.sin(a)*(rr||r);i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fill()};
 switch(SYM[ci]){
  case'circle':g.beginPath();g.arc(0,0,r*.82,0,7);g.fill();break;
  case'square':g.fillRect(-r*.72,-r*.72,r*1.44,r*1.44);break;
  case'triangle':poly(3,-Math.PI/2,r);break;
  case'diamond':poly(4,-Math.PI/2,r);break;
  case'star':g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.48:r,px=Math.cos(a)*rr,py=Math.sin(a)*rr;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fill();break;
  case'plus':g.fillRect(-r*.34,-r,r*.68,r*2);g.fillRect(-r,-r*.34,r*2,r*.68);break;
  case'heart':g.beginPath();g.moveTo(0,r*.85);g.bezierCurveTo(-r*1.25,r*.1,-r*.85,-r*.95,0,-r*.35);g.bezierCurveTo(r*.85,-r*.95,r*1.25,r*.1,0,r*.85);g.fill();break;
  case'hexagon':poly(6,0,r);break;
  case'moon':g.beginPath();g.arc(0,0,r*.9,Math.PI*.35,Math.PI*1.65);g.quadraticCurveTo(r*.15,0,r*.9*Math.cos(Math.PI*.35),r*.9*Math.sin(Math.PI*.35));g.closePath();g.fill();break;
  case'ring':g.lineWidth=r*.52;g.beginPath();g.arc(0,0,r*.68,0,7);g.stroke();break}
 g.restore()}
// a chunky toy vehicle: drop shadow, extruded side wall, then the top face
// Dec 21 (his ask): cars draw 25% larger on levels 1-500 only; 501+ keep the old size exactly.
// Draw-only: boardSize/parkSize stay the logic sizes (tap, belt, blocking, levels untouched).
// Spacing fix: width grows 15% not 25% so side-by-side neighbours keep a gap, and a parked/driving
// car is capped to the widened bay (62x33; heavy keeps its two-bay width) so it never spills over
// the next bay or the seat badge.
// Dec 22 (his level 125 screenshot: cars really tight, can't breathe): on dense boards the +25%
// body is wider/longer than its cell pitch, so neighbours overlapped. In the lot a car now fits
// inside its own pitch with a small breathing gap; boards with room (spread lot) keep full size.
// The cap relaxes as a car drives to its bay (and tightens coming back), so nothing pops.
const bigCars=()=>!!(typeof lv!=='undefined'&&lv); // Dec 22 (his call): same car size on every map, 1-1000
function vehDrawSize(b,len,wid){if(bigCars()){len*=b.heavy?1.1:1.25;wid*=b.heavy?1.05:1.15;
 // consistent size: never shrink a car to its cell pitch. Generation prunes cars that
 // do not fit at full size (fitCars) and fitLot spreads centres to pitch >= 10.5,
 // so neighbours keep their breathing gap without the car itself changing size.
 if(b.st==='park'||b.st==='leave'){len=Math.min(len,b.heavy?65:62);wid=Math.min(wid,b.heavy?76:33)}}return[len,wid]}
function drawVehicle(b,x,y,a,len,wid,o){[len,wid]=vehDrawSize(b,len,wid);if(G3&&G3.rec&&!(o&&o.g)){veh3(b,x,y,a,len,wid,o,ctx.globalAlpha);return drawVehicleOn(G3.ovx,b,x,y,a,len,wid,Object.assign({},o,{deco:1}))}return drawVehicleOn((o&&o.g)||ctx,b,x,y,a,len,wid,o)}
function drawVehicleOn(ctx,b,x,y,a,len,wid,o){
 const rr=(x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)))};
 o=o||{};const hid=b.hid&&b.st==='lot',lk=b.lock>dep&&b.st==='lot',k=lk?{c:'#f6f7fb',d:'#c3c7d6'}:hid?{c:'#a3a8ba',d:'#717790'}:COL[b.pc!==undefined?b.pc:b.color],c=k.c,d=k.d,lt=lk?'#e3e6ef':hid?'#c8ccd8':LIGHT[b.pc!==undefined?b.pc:b.color];
 const L2=len/2,W2=wid/2,r=Math.min(8,wid*.36),hg=o.h??Math.max(4,wid*.26);
 ctx.save();ctx.translate(x,y);
 let sc=1+(o.lift||0)*.25;if(b.pop!==undefined&&b.pop<1)sc*=1+.22*Math.sin(b.pop*Math.PI)*(1-b.pop*.5);if(b.squ)sc*=1+.05*b.squ;ctx.scale(sc,sc);
 const body=(dy,fill)=>{ctx.save();ctx.translate(0,dy);ctx.rotate(a);ctx.fillStyle=fill;rr(-L2,-W2,len,wid,r);ctx.fill();ctx.restore()};
 if(o.deco){ctx.rotate(a)}else{
 body(hg+6+(o.lift||0)*10,'rgba(80,55,25,.38)');
 body(hg,'#2a2f45');const bz=isBus(b)&&!hid&&!lk;for(let k2=hg-1;k2>0;k2-=1.2)body(k2,bz&&k2>hg*.28&&k2<hg*.72?'#26304f':d);
 // wheels poking out under the side that faces the viewer
 ctx.fillStyle='#1d2133';for(const[ux,uy]of[[L2-len*.2,W2],[-L2+len*.2,W2],[L2-len*.2,-W2],[-L2+len*.2,-W2]]){const px=ux*Math.cos(a)-uy*Math.sin(a),py=ux*Math.sin(a)+uy*Math.cos(a);if(py>-1){const rw=Math.min(5,wid*.17),rh=hg*.55+1;ctx.fillStyle='#1d2133';ctx.beginPath();ctx.ellipse(px,py+hg*.8,rw,rh,0,0,7);ctx.fill();ctx.fillStyle=d;ctx.beginPath();ctx.ellipse(px,py+hg*.8,rw*.48,rh*.48,0,0,7);ctx.fill();
  // slow hub dot rolls with distance (capped rate, never strobes; no tread stripes)
  if((b.st==='drive'||b.st==='leave'||b.st==='back'||b.dropBus)&&!b.lift&&!hid&&!lk){const ha=(b.hub||0)*.03;ctx.fillStyle='rgba(220,232,245,.92)';ctx.beginPath();ctx.arc(px+Math.cos(ha)*rw*.55,py+hg*.8+Math.sin(ha)*rh*.55,Math.max(.9,rw*.22),0,7);ctx.fill()}}}
 ctx.rotate(a);
 ctx.fillStyle=c;rr(-L2,-W2,len,wid,r);ctx.fill();
 if(b.sc!==undefined&&!hid&&!lk){ctx.save();rr(-L2,-W2,len,wid,r);ctx.clip();
  ctx.fillStyle=COL[b.sc].c;ctx.fillRect(-L2,-W2,len/2,wid);ctx.restore()}
 if(b.heavy&&!hid&&!lk){ctx.fillStyle='rgba(20,24,40,.28)';rr(-L2+3,-W2+2,len-6,3,1.5);ctx.fill();rr(-L2+3,W2-5,len-6,3,1.5);ctx.fill()}
 ctx.fillStyle='rgba(255,255,255,.42)';rr(-L2+2,-W2+1.5,len-4,wid*.36,r*.6);ctx.fill();ctx.fillStyle='rgba(255,255,255,.65)';rr(-L2+4,-W2+2.5,len*.45,3.2,1.6);ctx.fill();ctx.strokeStyle='rgba(20,24,40,.18)';ctx.lineWidth=1.2;rr(-L2+.6,-W2+.6,len-1.2,wid-1.2,r);ctx.stroke();
 const glass='#2b3556',cap=b.color===LIMO?6:(b.cap||(b.len>=7?40:b.len===6?24:b.len===5?16:8));
 if(b.dropBus){ // drop-off coach (J, Dec 23): bold simple shapes that read
  // at small size, unmistakably a bus: long slab body, one dark window row
  // of big panes down each side, cream roof, windshield, double door.
  // Glossy like the cars (sheen above), no words anywhere.
  for(const sy of[-1,1]){const wy=sy>0?W2-9:-W2+1.8;
   ctx.fillStyle=glass;rr(-L2+6,wy,len-18,7.2,3.4);ctx.fill();
   ctx.fillStyle='rgba(170,220,255,.65)';rr(-L2+8.5,wy+1.2,len-23,2.6,1.3);ctx.fill();
   ctx.fillStyle=c;for(let i=1;i<5;i++)ctx.fillRect(-L2+6+i*(len-18)/5-1.6,wy,3.2,7.2)} // 5-window row
  ctx.fillStyle=glass;rr(L2-8.5,-W2+2.4,6,wid-4.8,3);ctx.fill(); // windshield
  ctx.fillStyle='#ff7a59';rr(-L2+3,W2-2.6,len-6,2.2,1.1);ctx.fill(); // one coral stripe
  ctx.fillStyle='#fff8ea';rr(-L2+7,-wid*.2,len-24,wid*.4,5.5);ctx.fill(); // cream roof
  ctx.fillStyle='rgba(255,255,255,.8)';rr(-L2+10,-wid*.16,len*.4,2.8,1.4);ctx.fill();
  ctx.fillStyle=lt;rr(-len*.16,-wid*.13,len*.32,wid*.26,4);ctx.fill(); // one roof pod
  // double door by the front wheel, queue side: two pale leaves
  ctx.fillStyle='#fff8ea';rr(L2-22,W2-11,11,10.2,2.2);ctx.fill();
  ctx.fillStyle=glass;rr(L2-20.8,W2-9.8,3.8,4.6,1.4);ctx.fill();rr(L2-16,W2-9.8,3.8,4.6,1.4);ctx.fill();
  ctx.strokeStyle='rgba(20,24,40,.45)';ctx.lineWidth=1.2;ctx.beginPath();
  ctx.moveTo(L2-16.5,W2-11);ctx.lineTo(L2-16.5,W2-.8);ctx.stroke()}
 else if(cap>=40){ctx.fillStyle='#ffcd3c';rr(-L2+2,-2,len-4,4,2);ctx.fill();ctx.fillStyle=glass;rr(L2-8,-W2+3,5,wid-6,2.2);ctx.fill();
  ctx.fillStyle=lt;rr(-L2+5,-W2+3.5,len-16,wid-7,4);ctx.fill();ctx.fillStyle='#141824';
  for(let i=0;i<6;i++)for(const sy of[-1,1]){ctx.beginPath();ctx.arc(-L2+10+i*(len-24)/5,sy*wid*.22,Math.min(2.6,wid*.1),0,7);ctx.fill()}}
 else if(cap>=24){ctx.fillStyle=glass;rr(-L2+6,-W2+3.5,len-15,wid-7,5);ctx.fill();ctx.fillStyle='rgba(255,255,255,.35)';rr(-L2+9,-W2+5,len-22,wid*.3,3);ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=2.6;ctx.beginPath();ctx.moveTo(-L2+7,0);ctx.lineTo(L2-10,0);ctx.moveTo(0,-W2+4);ctx.lineTo(0,W2-4);ctx.stroke();
  ctx.fillStyle=d;rr(-L2+2,-W2+3,4,wid-6,2);ctx.fill()}
 else if(cap>=16){ctx.fillStyle=glass;rr(L2-10,-W2+3,6,wid-6,2.4);ctx.fill();ctx.fillStyle=lt;rr(-L2+5,-W2+4,len-19,wid-8,3.5);ctx.fill();
  ctx.fillStyle='#fff';rr(-len*.18,-wid*.24,len*.36,wid*.48,4);ctx.fill();ctx.strokeStyle='rgba(20,24,40,.25)';ctx.lineWidth=1.2;rr(-len*.18,-wid*.24,len*.36,wid*.48,4);ctx.stroke();
  ctx.fillStyle=d;rr(-L2+6,W2-5,len-18,2.4,1.2);ctx.fill()}
 else if(cap===6){ctx.fillStyle=glass;rr(-len*.22,-W2+4,len*.4,wid-8,4);ctx.fill();ctx.strokeStyle='#ffcd3c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-L2+4,0);ctx.lineTo(L2-5,0);ctx.stroke()}
 else{ctx.fillStyle=glass;rr(-len*.28,-W2+3.6,len*.52,wid-7.2,6);ctx.fill();ctx.fillStyle='rgba(255,255,255,.35)';rr(-len*.24,-W2+5,len*.4,wid*.28,3);ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=2;for(const sy of[-1,1]){ctx.beginPath();ctx.moveTo(-len*.3,sy*(W2-3.4));ctx.lineTo(len*.26,sy*(W2-3.4));ctx.stroke()}}
 }
 if(b.sc!==undefined&&!hid&&!lk){ctx.fillStyle='#fff';ctx.fillRect(-1.3,-W2+1,2.6,wid-2);
  ctx.strokeStyle='rgba(20,24,40,.35)';ctx.lineWidth=.8;ctx.strokeRect(-1.3,-W2+1,2.6,wid-2)}
 if(!hid&&!lk)drawStyle(ctx,o.style??save.eq.style,L2,W2,len,wid,r,d);
 if(symOn()&&!hid&&!lk){const sr=Math.min(6.2,wid*.27),badge=(ci,bx)=>{if(ci>=SYM.length)return;ctx.fillStyle='#fff';ctx.strokeStyle='rgba(20,24,40,.55)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(bx,-W2-1,sr,0,7);ctx.fill();ctx.stroke();drawSym(ctx,ci,bx,-W2-1,sr*.64)};
  if(b.sc!==undefined){badge(b.color,len/4);badge(b.sc,-len/4)}else badge(b.pc!==undefined?b.pc:b.color,0)}
 if(!o.deco){ // lights (his pick #3): DRL strip + bright lenses moving, brake flare, white reverse lamp
  const moving=!hid&&!lk&&!b.lift&&((b.st==='drive'||b.st==='leave'||b.st==='back'||b.dropBus)||b.drv>0||b.roll>0);
  const head=moving?.35+.65*Math.min(1,(b.v||40)/280):.22,brk=hid||lk?0:(b.brk||0),rv=!hid&&!lk&&b.rv;
  if(moving){ctx.fillStyle=`rgba(255,246,200,${.35+.55*head})`;rr(L2-2.4,-W2+2.6,2.2,wid-5.2,1.1);ctx.fill()}
  ctx.strokeStyle='rgba(20,24,40,.45)';ctx.lineWidth=.8;
  ctx.fillStyle=moving?'#fffbe0':'#fff6c2';for(const sy of[-1,1]){ctx.beginPath();ctx.arc(L2-1.6,sy*(W2-3.4),moving?2.1:1.7,0,7);ctx.fill();ctx.stroke()}
  const th=3.4+1.6*brk,tw=2+.8*brk;ctx.fillStyle=brk>.15?'#ff2222':'#ff4a4a';
  for(const sy of[-1,1]){rr(-L2+.4-brk*.5,sy*(W2-3.9)-th/2,tw,th,1);ctx.fill();ctx.stroke()}
  if(rv){ctx.fillStyle='#ffffff';rr(-L2+.2,-2.7,2.4,5.4,1.2);ctx.fill();ctx.stroke()}}
 if(b.color===LIMO&&!hid){ctx.strokeStyle='#ffcd3c';ctx.lineWidth=1.6;rr(-L2+1.5,-W2+1.5,len-3,wid-3,r-1);ctx.stroke()}
 if(hid){ctx.rotate(-a);ctx.fillStyle='#fff';ctx.strokeStyle='rgba(40,44,64,.55)';ctx.lineWidth=3;ctx.font=`700 ${Math.round(wid*.62)}px Fredoka,Nunito,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText('?',0,1);ctx.fillText('?',0,1);ctx.rotate(a)}
 if(lk){ctx.rotate(-a);const R=Math.min(wid*.44,9.5);ctx.fillStyle='#e8473f';ctx.beginPath();ctx.arc(0,0,R+1.6,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.fill();ctx.fillStyle='#e8473f';ctx.beginPath();ctx.arc(0,0,R-1.8,0,7);ctx.fill();
  ctx.fillStyle='#fff';ctx.font=`700 ${Math.round(R*1.25)}px Fredoka,Nunito,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(b.lock-dep),0,1);ctx.rotate(a)}
 if(o.turn&&!hid&&!lk){const rx_=-L2+Math.min(9,len*.2),rr_=Math.min(4.6,wid*.2);ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(rx_,0,rr_,.4,5.4);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(rx_+rr_*Math.cos(5.4)+2.4,rx_*0+rr_*Math.sin(5.4));ctx.lineTo(rx_+rr_*Math.cos(5.4)-1.6,rr_*Math.sin(5.4)-2.2);ctx.lineTo(rx_+rr_*Math.cos(5.4)-.4,rr_*Math.sin(5.4)+2.6);ctx.fill()}
 if(o.arrow&&!hid&&!lk){const s_=Math.min(len*.22,wid*.5),ax=L2-s_*1.15;ctx.lineCap=ctx.lineJoin='round';
  for(const[col,lw,dy]of[['rgba(20,24,40,.45)',s_*.315,1.2],['#fff',s_*.255,0]]){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(ax-s_*.8,dy);ctx.lineTo(ax+s_*.7,dy);ctx.moveTo(ax+s_*.2,-s_*.5+dy);ctx.lineTo(ax+s_*.75,dy);ctx.lineTo(ax+s_*.2,s_*.5+dy);ctx.stroke()}}
 if(o.seats&&b.sc!==undefined){const half=b.cap/2,per=half/2,rad=Math.min(2.4,wid*.11);
  for(const[sgn,ld,dk]of[[1,b.load-(b.load2||0),d],[-1,b.load2||0,COL[b.sc].d]])
   for(let i=0;i<half;i++){const row=i%2,ci=Math.floor(i/2),px=sgn*(4+ci*Math.max(4.5,(L2-12)/Math.max(1,per-1))),py=row?W2-6:-W2+6,full=i<ld;
    ctx.fillStyle=full?dk:'rgba(20,24,40,.16)';ctx.beginPath();ctx.arc(px,py,rad,0,7);ctx.fill();
    if(full){ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.arc(px-.6,py-.7,rad*.4,0,7);ctx.fill()}}}
 else if(o.seats){const n=b.cap,per=n/2,x0=-L2+(isBus(b)?8:11),x1=L2-(isBus(b)?11:16),sp=(x1-x0)/(per-1||1),rad=Math.min(2.4,sp*.42);
  for(let i=0;i<n;i++){const row=i%2,ci=Math.floor(i/2),px=x1-ci*sp,py=row?W2-6:-W2+6,full=i<b.load;
   ctx.fillStyle=full?d:'rgba(20,24,40,.16)';ctx.beginPath();ctx.arc(px,py,rad,0,7);ctx.fill();
   if(full){ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.arc(px-.6,py-.7,rad*.4,0,7);ctx.fill()}}}
 if(o.glow){ctx.strokeStyle='#f5b82e';ctx.lineWidth=3;ctx.globalAlpha=.5+.4*Math.sin(time*8);rr(-L2-3,-W2-3,len+6,wid+6,r+3);ctx.stroke();ctx.globalAlpha=1}
 ctx.restore();
}
