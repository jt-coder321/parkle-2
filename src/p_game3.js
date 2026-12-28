
const PARKY=`<svg class="parky" viewBox="0 0 120 132" aria-label="Parky the cone cheering"><ellipse cx="60" cy="124" rx="44" ry="6" fill="rgba(0,0,0,.25)"/><g class="arm l"><path d="M38 82 Q22 70 16 50" stroke="#ff7a1f" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="15" cy="46" r="7" fill="#fff" stroke="#e05f14" stroke-width="2"/></g><g class="arm r"><path d="M82 82 Q98 70 104 50" stroke="#ff7a1f" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="105" cy="46" r="7" fill="#fff" stroke="#e05f14" stroke-width="2"/></g><rect x="20" y="106" width="80" height="15" rx="6" fill="#d9531e"/><path d="M60 12C54 12 52 16 50 22L30 108H90L70 22C68 16 66 12 60 12Z" fill="#ff7a1f"/><path d="M42 57H78L81.5 72H38.5Z" fill="#fff"/><path d="M33 96H87L89 104H31Z" fill="#fff" opacity=".9"/><path d="M53 22L37 92" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/><circle cx="54" cy="38" r="3.6" fill="#2a1a12"/><circle cx="66" cy="38" r="3.6" fill="#2a1a12"/><circle cx="55.2" cy="36.8" r="1.2" fill="#fff"/><circle cx="67.2" cy="36.8" r="1.2" fill="#fff"/><ellipse cx="48.5" cy="45" rx="3.4" ry="2.2" fill="#ff9fb4"/><ellipse cx="71.5" cy="45" rx="3.4" ry="2.2" fill="#ff9fb4"/><path d="M53 45Q60 54 67 45Z" fill="#7a1f1f" stroke="#2a1a12" stroke-width="2" stroke-linejoin="round"/></svg>`;

// ===== drawing =====
function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,Math.max(0,Math.min(r,w/2,h/2)))}
// district dressing: island landmark prop, edge props and finale bunting.
// Props live on the island centre and grass edges only, never over vehicles,
// riders, bays, blockers or touch targets.
function drawDistrictIsland(g,cx,cy,ix,iy,dst,finale){
 if(!dst||iy<12)return;const k=Math.min(1.3,ix/78,iy/28),A=dst.accent,B=dst.accent2;
 g.save();g.translate(cx,cy);g.scale(k,k);
 g.fillStyle='rgba(20,40,20,.16)';g.beginPath();g.ellipse(0,16,34,7,0,0,7);g.fill();
 if(dst.k==='market'){
  g.fillStyle='#fff3da';g.beginPath();g.roundRect(-26,-2,52,18,4);g.fill();
  g.fillStyle=A;g.beginPath();g.moveTo(-32,-2);g.lineTo(0,-22);g.lineTo(32,-2);g.closePath();g.fill();
  g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.moveTo(-18,-11);g.lineTo(0,-22);g.lineTo(18,-11);g.stroke();
  g.fillStyle=B;g.fillRect(-26,8,52,5);
  for(const x of[-16,0,16]){g.fillStyle=['#ffd21f','#ff8ac2','#5fd4c4'][(x/16+1)];g.beginPath();g.arc(x,4,4,0,7);g.fill()}
 }else if(dst.k==='signal'){
  g.strokeStyle='#2b3556';g.lineWidth=5;g.lineCap='round';
  g.beginPath();g.moveTo(-28,16);g.lineTo(-28,-18);g.moveTo(28,16);g.lineTo(28,-18);g.moveTo(-32,-18);g.lineTo(32,-18);g.stroke();
  for(const[x,c]of[[-18,'#ff5a4e'],[0,'#ffd21f'],[18,'#3fd94b']]){g.fillStyle='#2b3556';g.beginPath();g.roundRect(x-7,-16,14,20,4);g.fill();g.fillStyle=c;g.beginPath();g.arc(x,-6,4.5,0,7);g.fill()}
  g.fillStyle=A;for(const x of[-20,20]){g.beginPath();g.moveTo(x,16);g.lineTo(x+6,2);g.lineTo(x+12,16);g.closePath();g.fill()}
 }else if(dst.k==='ferry'){
  g.fillStyle=B;g.beginPath();g.moveTo(-30,8);g.lineTo(30,8);g.lineTo(20,18);g.lineTo(-20,18);g.closePath();g.fill();
  g.fillStyle='#fff';g.beginPath();g.roundRect(-14,-8,28,16,4);g.fill();
  g.strokeStyle=A;g.lineWidth=4;g.beginPath();g.moveTo(0,-8);g.lineTo(0,-24);g.stroke();
  g.fillStyle=A;g.beginPath();g.moveTo(0,-24);g.lineTo(16,-19);g.lineTo(0,-14);g.closePath();g.fill();
  g.lineWidth=5;for(let i=0;i<4;i++){g.strokeStyle=i%2?'#fff':B;g.beginPath();g.arc(-22,-4,7,i*Math.PI/2,(i+1)*Math.PI/2);g.stroke()}
 }else{
  g.fillStyle='#fff3da';g.beginPath();g.roundRect(-20,-14,40,30,5);g.fill();
  g.fillStyle=A;g.beginPath();g.moveTo(-26,-14);g.lineTo(0,-32);g.lineTo(26,-14);g.closePath();g.fill();
  g.fillStyle='#fff8e6';g.strokeStyle=B;g.lineWidth=3.5;g.beginPath();g.arc(0,-2,10,0,7);g.fill();g.stroke();
  g.strokeStyle='#2b3556';g.lineWidth=2.6;g.lineCap='round';g.beginPath();g.moveTo(0,-2);g.lineTo(0,-9);g.moveTo(0,-2);g.lineTo(5,1);g.stroke();
  g.fillStyle=B;g.beginPath();g.arc(0,-32,4,0,7);g.fill();
 }
 if(finale){ // bunting over the island prop on Finale/Gate levels
  g.strokeStyle='rgba(20,24,40,.45)';g.lineWidth=1.6;g.beginPath();g.moveTo(-46,-26);g.quadraticCurveTo(0,-12,46,-26);g.stroke();
  for(let i=0;i<7;i++){const t=i/6,x=-46+92*t,y=-26+14*2*t*(1-t)+2;g.fillStyle=[A,B,'#ffd21f','#ff8ac2'][i%4];
   g.beginPath();g.moveTo(x-5,y);g.lineTo(x+5,y);g.lineTo(x,y+10);g.closePath();g.fill()}
 }
 g.restore();
}
function drawDistrictEdges(g,xl,xr,dst){
 if(!dst)return;const A=dst.accent,B=dst.accent2;
 for(let y=L.boardTop+34,i=0;y<LH-16;y+=64,i++){
  for(const x of[xl+9,xr-9]){
   if(dst.k==='market'){g.fillStyle=i%2?A:B;g.beginPath();g.moveTo(x-7,y);g.lineTo(x+7,y);g.lineTo(x,y+11);g.closePath();g.fill();
    g.fillStyle='#fff';g.fillRect(x-7,y-2,14,3)}
   else if(dst.k==='signal'){g.fillStyle=A;g.beginPath();g.moveTo(x-6,y+9);g.lineTo(x,y-7);g.lineTo(x+6,y+9);g.closePath();g.fill();
    g.fillStyle='#fff';g.fillRect(x-3.6,y+1,7.2,3)}
   else if(dst.k==='ferry'){g.lineWidth=4;for(let j=0;j<4;j++){g.strokeStyle=j%2?'#fff':B;g.beginPath();g.arc(x,y,6.5,j*Math.PI/2,(j+1)*Math.PI/2);g.stroke()}}
   else{g.strokeStyle='#2b3556';g.lineWidth=2.6;g.lineCap='round';g.beginPath();g.moveTo(x,y+10);g.lineTo(x,y-6);g.stroke();
    g.fillStyle='#ffe08a';g.beginPath();g.arc(x,y-9,4.6,0,7);g.fill();g.strokeStyle=B;g.lineWidth=1.6;g.stroke()}
  }
 }
}
function drawBg(c){ // static scenery, cached
 const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);const B=L.beach,TH=theme(),dst=lv?districtStyleFor(lv.n):null,dest=dst&&dst.destination,arcL=lv?arcLabelFor(lv.n):null;g.fillStyle=dest?dst.base:B?'#f2d9a0':TH.base;g.fillRect(0,0,W,H);
 g.translate(ox,0);g.scale(s,s);const xl=-ox/s,xr=400+ox/s;
 const r=mulberry32(77);g.fillStyle=dest?dst.island:B?'#e9cb88':TH.speck;for(let i=0;i<90;i++){const x=lerp(xl,xr,r()),y=r()*T;g.beginPath();g.ellipse(x,y,5+r()*7,2+r()*2,0,0,7);g.fill()}
 // tiny white flowers and little grass tufts all over the lawn, as in the reference
 if(!B||dest)for(let i=0;i<70;i++){const x=lerp(xl,xr,r()),y=r()*T;g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(x,y,1.3,0,7);g.fill()}
 g.strokeStyle=dest?dst.edge2:TH.tuft;g.lineWidth=1.4;g.lineCap='round';if(!B||dest)for(let i=0;i<45;i++){const x=lerp(xl,xr,r()),y=r()*T;g.beginPath();g.moveTo(x-2.5,y-3);g.lineTo(x-1,y+1);g.moveTo(x,y-4);g.lineTo(x,y+1);g.moveTo(x+2.5,y-3);g.lineTo(x+1,y+1);g.stroke()}
 const tree=(x,y,k)=>{g.fillStyle='rgba(20,40,20,.18)';g.beginPath();g.ellipse(x+3*k,y+13*k,15*k,6*k,0,0,7);g.fill();g.fillStyle='#8a5a34';g.beginPath();g.roundRect(x-2.5*k,y+2*k,5*k,11*k,2*k);g.fill();
  for(const[dx,dy,rr_,cc]of[[0,-4,13,TH.tr[0]],[-7,0,9,TH.tr[0]],[7,0,9,TH.tr[0]],[-3,-8,9,TH.tr[1]],[4,-6,8,TH.tr[1]],[-4,-11,4.5,TH.tr[2]]]){g.fillStyle=cc;g.beginPath();g.arc(x+dx*k,y+dy*k,rr_*k,0,7);g.fill()}};
 const shrub=(x,y,k)=>{g.fillStyle='rgba(0,0,0,.12)';g.beginPath();g.ellipse(x+2,y+5,14*k,6*k,0,0,7);g.fill();for(const[dx,dy,rr_,cc]of[[-8,0,9,TH.sh[0]],[6,-2,10,TH.sh[0]],[-2,-6,10,TH.sh[1]],[7,-7,7,TH.sh[2]]]){g.fillStyle=cc;g.beginPath();g.arc(x+dx*k,y+dy*k,rr_*k,0,7);g.fill()}};
 const bloom=(x,y,k)=>{shrub(x,y,k);for(let i=0;i<9;i++){const a=i*2.4,d=(3+(i%3)*4)*k;g.fillStyle=i%2?'#ffd0de':'#ffffff';g.beginPath();g.arc(x+Math.cos(a)*d*1.3,y-4*k+Math.sin(a)*d*.6,2.2*k,0,7);g.fill()}};
 const flowers=(x,y)=>{for(let i=0;i<7;i++){const a=i*2.3,d=4+(i%3)*3;g.fillStyle=['#fff6e8','#ffc2d6','#ffe27a','#ffffff'][i%4];g.beginPath();g.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.6,2.3,0,7);g.fill();g.fillStyle='#f0a63a';g.beginPath();g.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.6,.8,0,7);g.fill()}};
 const{ocx:cx,ocy:cy,orx:rx,ory:ry}=L,RW=NLR*LANE+8;
 // loop road and feeder roads: soft shadow, white curb, then pavement
 g.lineJoin=g.lineCap='round';
 const road=()=>{loopPath(g,rx,ry);for(const pa of FP.filter((p,i)=>!lv||lv.nf===2||i===1)){g.moveTo(pa.pts[0][0],pa.pts[0][1]);for(const p of pa.pts)g.lineTo(p[0],p[1])}};
 g.strokeStyle='rgba(20,40,20,.16)';g.lineWidth=RW+12;g.save();g.translate(0,5);road();g.stroke();g.restore();
 g.strokeStyle='#fbf8ef';g.lineWidth=RW+12;road();g.stroke();g.strokeStyle='#66779c';g.lineWidth=RW;road();g.stroke();g.strokeStyle='rgba(255,255,255,.20)';g.lineWidth=Math.max(2,RW*.55);road();g.stroke();g.strokeStyle='#7c8cae';g.lineWidth=Math.max(2,RW*.82);road();g.stroke();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.setLineDash([8,10]);road();g.stroke();g.setLineDash([]);
 // island in the middle of the loop
 const ix=Math.max(10,rx-RW/2-5),iy=Math.max(6,ry-RW/2-5);
 g.fillStyle='rgba(20,40,20,.18)';g.save();g.translate(0,4);loopPath(g,ix+3,iy+3);g.fill();g.restore();g.fillStyle='#fbf8ef';loopPath(g,ix+3,iy+3);g.fill();g.fillStyle=dest?dst.island:B?'#f6e3b2':TH.isl;if(g.createLinearGradient){const ig=g.createLinearGradient(0,cy-iy,0,cy+iy);if(ig)ig.addColorStop(0,dest?dst.island:B?'#fbecc4':TH.isl);ig&&ig.addColorStop(1,dest?dst.base:B?'#eed49c':TH.base);if(ig)g.fillStyle=ig}loopPath(g,ix,iy);g.fill();
 if(B&&!dest){g.fillStyle='rgba(205,170,100,.35)';for(let i=0;i<14;i++){g.beginPath();g.arc(cx+(r()-.5)*ix*1.4,cy+(r()-.5)*iy*1.2,1.2,0,7);g.fill()}}
 if((!B||dest)&&iy>16){flowers(cx-ix*.55,cy+2);flowers(cx+ix*.55,cy-1)}
 drawDistrictIsland(g,cx,cy,ix,iy,dst,arcL&&(arcL.role==='finale'||arcL.role==='gate'));
 // trees, shrubs and flowers on the grass
 // no trees in the play area: round bushes at the screen edges and flowering bushes above the lot corners
 if(B&&(!dest||dest.family==='ferry'))beachDeco(g,r,xl,xr,cx,cy,rx,ry,RW);else{shrub(4,cy+8,1.05);shrub(396,cy+8,1.05);bloom(52,T-20,.85);bloom(348,T-20,.85)}
 if((!B||dest)&&xl<-30)for(let i=0;i<6;i++){tree(lerp(xl+20,-26,r()),lerp(70,T-20,r()),.9);tree(lerp(426,xr-20,r()),lerp(70,T-20,r()),.9)}
 // the gate: the loop's road runs straight down into the lot through a curbed opening
 const gx0=L.ocx-40,gx1=L.ocx+40,gy0=cy+ry-4;
 g.fillStyle='#fbf8ef';g.fillRect(gx0-5,gy0,gx1-gx0+10,T-gy0+2);g.fillStyle='#8d99b8';g.fillRect(gx0,gy0,gx1-gx0,T-gy0+2);
 // parking lot: dark asphalt, flat in the middle with rounded shoulders that drop to the screen edges
 const lot=(e)=>{const t=L.stripTop-e,sh=46;g.beginPath();g.moveTo(xl,L.stripBot+e);g.lineTo(xl,t+sh);g.lineTo(Math.min(-2,xl+2),t+sh);g.quadraticCurveTo(20,t+sh,28,t+sh*.45);g.quadraticCurveTo(36,t,62,t);
  g.lineTo(338,t);g.quadraticCurveTo(364,t,372,t+sh*.45);g.quadraticCurveTo(380,t+sh,Math.max(402,xr-2),t+sh);g.lineTo(xr,t+sh);g.lineTo(xr,L.stripBot+e);g.closePath()};
 g.fillStyle='rgba(20,40,20,.14)';g.save();g.translate(0,-3);lot(7);g.fill();g.restore();
 g.fillStyle='#fbf8ef';lot(5);g.fill();g.fillStyle='#343b4f';if(g.createLinearGradient){const ag=g.createLinearGradient(0,L.stripTop,0,L.stripBot);if(ag)ag.addColorStop(0,'#454d63');ag&&ag.addColorStop(.5,'#343b4f');ag&&ag.addColorStop(1,'#2b3145');if(ag)g.fillStyle=ag}lot(0);g.fill();g.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<70;i++){g.beginPath();g.arc(lerp(xl,xr,r()),lerp(L.stripTop+6,L.stripBot-6,r()),1.1,0,7);g.fill()}
 g.fillStyle='#4f5568';g.fillRect(gx0,L.stripTop-6,gx1-gx0,8);
 g.fillStyle='#fbf8ef';for(const x of[gx0-2.5,gx1+2.5]){g.beginPath();g.arc(x,L.stripTop-1,3.2,0,7);g.fill()}
 if(dst){g.fillStyle=dst.accent;g.fillRect(xl,L.stripBot-4,xr-xl,4);g.fillStyle=dst.accent2;g.fillRect(xl,L.stripBot-7,xr-xl,2)}
 g.strokeStyle='rgba(255,255,255,.18)';g.setLineDash([10,10]);g.lineWidth=2;g.beginPath();g.moveTo(xl,L.laneY+8);g.lineTo(xr,L.laneY+8);g.stroke();g.setLineDash([]);
 // Clean Toy Premium yard: warm cream lot, grass edges, painted parking lines
 g.fillStyle='#f3e2c0';if(g.createLinearGradient){const yg=g.createLinearGradient(0,L.boardTop,0,LH);if(yg)yg.addColorStop(0,'#f8ecd2');yg&&yg.addColorStop(.55,'#f3e2c0');yg&&yg.addColorStop(1,'#ecd7ae');if(yg)g.fillStyle=yg}g.fillRect(xl,L.boardTop-8,xr-xl,LH-L.boardTop+8);
 if(dst){g.fillStyle=dst.lot;g.fillRect(xl,L.boardTop-8,xr-xl,LH-L.boardTop+8)}
 g.fillStyle='rgba(190,160,110,.14)';for(let i=0;i<130;i++){g.beginPath();g.ellipse(lerp(20,380,r()),lerp(L.boardTop+10,LH-8,r()),4+r()*8,2+r()*3,0,0,7);g.fill()}
 floorPaintBg(g); // floor design: worn painted art under the stall markings (aesthetic only, see p_floor.js)
 g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=2.5;g.setLineDash([16,14]);for(const x of[52,348]){g.beginPath();g.moveTo(x,L.boardTop+18);g.lineTo(x,LH-24);g.stroke()}for(let y=L.boardTop+64;y<LH-30;y+=76){g.beginPath();g.moveTo(28,y);g.lineTo(86,y);g.moveTo(314,y);g.lineTo(372,y);g.stroke()}g.setLineDash([]);
 g.fillStyle=dst?dst.edge:'#69b84f';if(g.createLinearGradient){const gg=g.createLinearGradient(xl,0,xl+18,0);if(gg)gg.addColorStop(0,dst?dst.edge2:'#4da33d');gg&&gg.addColorStop(1,dst?dst.edge:'#7cc75e');if(gg)g.fillStyle=gg}g.fillRect(xl,L.boardTop-8,18,LH-L.boardTop+8);g.fillRect(xr-18,L.boardTop-8,18,LH-L.boardTop+8);
 g.strokeStyle='#3f8f35';g.lineWidth=1.6;g.lineCap='round';for(let y=L.boardTop+4;y<LH;y+=7){for(const bx of[xl+5,xl+12,xr-12,xr-5]){g.beginPath();g.moveTo(bx,y);g.lineTo(bx-2,y-5);g.moveTo(bx+2,y);g.lineTo(bx+4,y-4);g.stroke()}}
 g.fillStyle=dst?dst.edge2:'#57a843';for(let y=L.boardTop;y<LH;y+=17){g.beginPath();g.arc(xl+9,y,8,0,7);g.arc(xr-9,y+8,8,0,7);g.fill()}
 g.fillStyle='rgba(255,255,255,.9)';for(let y=L.boardTop+22;y<LH;y+=58){g.beginPath();g.arc(xl+8,y,2,0,7);g.arc(xr-8,y+29,2,0,7);g.fill()}
 drawDistrictEdges(g,xl,xr,dst);
 g.strokeStyle=dst?dst.bay:'rgba(255,255,255,.9)';g.lineWidth=3;g.beginPath();g.moveTo(21,L.boardTop+8);g.lineTo(21,LH-10);g.moveTo(379,L.boardTop+8);g.lineTo(379,LH-10);g.stroke();
 g.fillStyle='rgba(120,90,50,.10)';g.fillRect(21,L.boardTop-8,5,LH-L.boardTop+8);g.fillRect(374,L.boardTop-8,5,LH-L.boardTop+8);
 g.fillStyle='#fff8ea';g.fillRect(xl,L.boardTop-8,xr-xl,3);g.fillStyle='rgba(120,90,50,.12)';g.fillRect(xl,L.boardTop-5,xr-xl,2);
}
// beach scenery: palms, striped umbrellas, towels, deck chairs and a lifebuoy around the track
function beachDeco(g,r,xl,xr,cx,cy,rx,ry,RW){
 const palm=(x,y,k)=>{g.fillStyle='rgba(120,90,40,.2)';g.beginPath();g.ellipse(x+6*k,y+2*k,16*k,5*k,0,0,7);g.fill();g.strokeStyle='#9a6a3a';g.lineWidth=5*k;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+6*k,y-16*k,x+2*k,y-30*k);g.stroke();
  for(let i=0;i<6;i++){const a=-Math.PI/2+(i-2.5)*.62,ex=x+2*k+Math.cos(a)*20*k,ey=y-30*k+Math.sin(a)*13*k+6*k;g.strokeStyle=i%2?'#3f9a4a':'#56b45a';g.lineWidth=5*k;g.beginPath();g.moveTo(x+2*k,y-30*k);g.quadraticCurveTo((x+ex)/2,y-36*k,ex,ey);g.stroke()}
  g.fillStyle='#7a4a24';g.beginPath();g.arc(x+1*k,y-28*k,2.4*k,0,7);g.arc(x+4*k,y-27*k,2.4*k,0,7);g.fill()};
 const umbrella=(x,y,k,c1)=>{g.fillStyle='rgba(120,90,40,.2)';g.beginPath();g.ellipse(x+4*k,y+3*k,15*k,5*k,0,0,7);g.fill();g.strokeStyle='#e8e2d4';g.lineWidth=2*k;g.beginPath();g.moveTo(x,y+2*k);g.lineTo(x,y-14*k);g.stroke();
  for(let i=0;i<6;i++){g.fillStyle=i%2?'#ffffff':c1;g.beginPath();g.moveTo(x,y-22*k);g.arc(x,y-14*k,14*k,Math.PI+i*Math.PI/6,Math.PI+(i+1)*Math.PI/6);g.closePath();g.fill()}};
 const towel=(x,y,k,a,c1)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=c1;g.beginPath();g.roundRect(-6*k,-11*k,12*k,22*k,2*k);g.fill();g.fillStyle='rgba(255,255,255,.85)';for(let j=-7;j<=7;j+=7)g.fillRect(-6*k,(j-1.2)*k,12*k,2.4*k);g.restore()};
 const chair=(x,y,k)=>{g.fillStyle='rgba(120,90,40,.18)';g.fillRect(x-6*k,y-9*k,14*k,22*k);g.fillStyle='#ffffff';g.beginPath();g.roundRect(x-6*k,y-11*k,12*k,20*k,2*k);g.fill();g.fillStyle='#4fb3e8';for(let j=-8;j<8;j+=4)g.fillRect(x-6*k,(y+j)*1,12*k,2*k)};
 const buoy=(x,y,k)=>{g.lineWidth=5*k;for(let i=0;i<4;i++){g.strokeStyle=i%2?'#ffffff':'#ff4b3c';g.beginPath();g.arc(x,y,8*k,i*Math.PI/2,(i+1)*Math.PI/2);g.stroke()}};
 const edgeY=[T-34,cy+ry*.2,cy-ry*.9];
 palm(12,T-26,.9);palm(388,T-26,.9);umbrella(30,cy+ry*.35,.8,'#ff5d6c');umbrella(372,cy+ry*.25,.8,'#4aa8ff');
 towel(16,cy-ry*.6,.75,.2,'#ffb02e');chair(386,cy-ry*.55,.75);buoy(28,edgeY[0]-30,.8);towel(376,T-62,.7,-.3,'#4fd08a');
 if(xl<-30)for(let i=0;i<5;i++){palm(lerp(xl+20,-26,r()),lerp(80,T-30,r()),.85);umbrella(lerp(426,xr-20,r()),lerp(80,T-30,r()),.8,['#ff5d6c','#ffcd3c','#4aa8ff'][i%3])}
 const ix=Math.max(10,rx-RW/2-5),iy=Math.max(6,ry-RW/2-5);if(iy>14){umbrella(cx-ix*.35,cy+iy*.25,.6,'#ffcd3c');towel(cx+ix*.3,cy,.55,1.2,'#ff8fc0');chair(cx+ix*.62,cy-1,.55)}
}
/*@VEH@*/
/*@3D@*/
/*@FLOOR@*/
let visT;
// Angle variety (his ask, Dec 22): every grid board on levels 1-500 shows cars parked at a mix
// of angles while the level plays exactly the same. Draw-only: logic cells, heading, lane,
// blockers, solver and win rate never change; only the drawn angle/offset (jit/jx/jy,
// hash-derived, never saved). Tilt boards already have full angle variety; 501+ stay straight.
// A candidate angle is accepted only if ALL hold, else the ladder steps down (0 always passes):
// no drawn-body overlap with neighbours/garages/barriers (1px gap, grandfathered to the
// straight-vs-straight gap where cars already sat closer), corners inside the lot, its arrow
// sweep crosses exactly its real lane chain, no already-settled neighbour's arrow sweep
// changes, and its drive out passes over nothing more than the straight drive would (cheap
// exit-path penetration check; exact routeHits is ~70ms a call, far too slow per candidate).
// Arrow truth binds before geometry on dense boards, so dense cars land around 5-20 degrees
// and sparse cars up to the 40 degree cap; 45 for every dense car is physically impossible
// without shrinking cars, removing cars, overlapping bodies or lying arrows, so none happen.
// Settle is profiled: geometry/sweep/exit checks use cached lot geometry and early exits so a
// dense board settles in milliseconds, not seconds.
function drawnSize(b){const[bl,bw]=boardSize(b);return vehDrawSize(b,bl,bw)}
let _lotGeom=null,_lotGeomKey='';
function lotGeom(b){const key=lv?lv.n+':'+L.u+':'+lv.cols+'x'+lv.rows:'';if(key!==_lotGeomKey){_lotGeomKey=key;_lotGeom=new Map()}
 let g=_lotGeom.get(b.id);if(!g){const[cx,cy]=busCenter(b),[dl,dw]=drawnSize(b);g={cx,cy,dl,dw,dg:Math.hypot(dl,dw)/2};_lotGeom.set(b.id,g)}return g}
function drawnOBB(b){const g=lotGeom(b);return{c:[g.cx+(b.jx||0),g.cy-2+(b.jy||0)],a:hAng(b)+(b.jit||0),hl:g.dl/2,hw:g.dw/2}}
function straightOBB(b){const g=lotGeom(b);return{c:[g.cx,g.cy-2],a:hAng(b),hl:g.dl/2,hw:g.dw/2}}
// signed separation between two boxes: positive is the gap, negative is overlap depth
function obbGap(A,B){const dx=A.c[0]-B.c[0],dy=A.c[1]-B.c[1],ca=Math.cos(A.a),sa=Math.sin(A.a),cb=Math.cos(B.a),sb=Math.sin(B.a);let g=-1e9;
 for(let k=0;k<4;k++){const x=k===0?ca:k===1?-sa:k===2?cb:-sb,y=k===0?sa:k===1?ca:k===2?sb:cb;
  const eA=A.hl*Math.abs(ca*x+sa*y)+A.hw*Math.abs(-sa*x+ca*y),eB=B.hl*Math.abs(cb*x+sb*y)+B.hw*Math.abs(-sb*x+cb*y);
  const v=Math.abs(dx*x+dy*y)-eA-eB;if(v>g)g=v}return g}
function sweepHits(b,x,y,a){const g0=lotGeom(b),fx=Math.cos(a),fy=Math.sin(a),H=1400,sw={c:[x+fx*H,y+fy*H],a,hl:H,hw:g0.dw/2*.9},out=[];
 for(const o of buses){if(o===b||o.st!=='lot')continue;const g=lotGeom(o),dx=g.cx+(o.jx||0)-x,dy=g.cy+(o.jy||0)-y,along=dx*fx+dy*fy;
  if(along<-g.dg||along>H+g.dg||Math.abs(-dx*fy+dy*fx)>sw.hw+g.dg)continue;
  if(obbHit(sw,{c:[g.cx+(o.jx||0),g.cy+(o.jy||0)],a:hAng(o)+(o.jit||0),hl:g.dl/2,hw:g.dw/2}))out.push([along,o.id])}
 return out.sort((p,q)=>p[0]-q[0]).map(p=>p[1]).join(',')}
// the vehicles that really stand in its lane, in the order it would meet them (the game's own lane check)
function laneChain(b){if(!occ||!lv)return'';const o2=occ.slice(),ids=[];for(let k=0;k<40;k++){const r=pathCheck(b,o2,lv.cols,lv.rows);if(r.ok||!(r.blocker>=0&&r.blocker<10000))break;const q=buses[r.blocker];if(!q||q.st!=='lot'||ids.includes(q.id))break;ids.push(q.id);cellsOf(q).forEach(([x,y])=>{o2[y*lv.cols+x]=-1})}return ids.join(',')}
// cheap drive-out penetration: straight out along the arrow to the lot edge, round the
// outside to the top, then to a bay; same sampling/penetration shape as routeHits, no Dubins
function exitWorst(b,x,y,a,obs,cap){const g0=lotGeom(b),fx=Math.cos(a),fy=Math.sin(a),{rx0,ry0,rx1,ry1}=L;
 let t=1e9;if(fx>1e-6)t=Math.min(t,(rx1-x)/fx);if(fx<-1e-6)t=Math.min(t,(rx0-x)/fx);if(fy>1e-6)t=Math.min(t,(ry1-y)/fy);if(fy<-1e-6)t=Math.min(t,(ry0-y)/fy);
 t=Math.max(0,t);const E=[x+fx*t,y+fy*t],pts=[[x,y],E];
 if(Math.abs(E[1]-ry0)>=.6){const side=Math.abs(E[0]-rx0)<.6?rx0:Math.abs(E[0]-rx1)<.6?rx1:(E[0]-rx0<rx1-E[0]?rx0:rx1);
  if(Math.abs(E[1]-ry1)<.6)pts.push([side,ry1]);pts.push([side,ry0])}
 pts.push(slotCenter(2));
 const r=g0.dw*.45;let worst=0,skip=g0.dl*.6;
 for(let i=1;i<pts.length;i++){const[ax,ay]=pts[i-1],[bx,by]=pts[i],seg=Math.hypot(bx-ax,by-ay);if(seg<.5)continue;
  const hx=(bx-ax)/seg,hy=(by-ay)/seg;
  for(let d=0;d<=seg;d+=6){if(skip>0){skip-=6;continue}const px0=ax+hx*d,py0=ay+hy*d;
   for(const k of[-.3,0,.3]){const px=px0+hx*g0.dl*k,py=py0+hy*g0.dl*k;
    for(const o of obs){const dx=px-o.x,dy=py-o.y;if(dx*dx+dy*dy>o.reach*o.reach)continue;
     const lx=Math.abs(dx*o.c+dy*o.s)-o.hl,ly=Math.abs(-dx*o.s+dy*o.c)-o.hw;
     const v=r-(Math.hypot(Math.max(lx,0),Math.max(ly,0))+Math.min(Math.max(lx,ly),0));
     if(v>worst){worst=v;if(worst>cap)return worst}}}}}
 return worst}
const ANG_WANT=[35,15,25,12,40,18,30,10],ANG_LADDER=[40,35,30,25,20,15,12,10,8,6,5,4,3,2,0],ANG_OFF=[[0,0],[2,0],[-2,0],[0,2],[0,-2],[2,2],[2,-2],[-2,2],[-2,-2]];
function settleJit(b){if(b.tilt||b.belt||b.st!=='lot'||!lv||lv.n>500){b.jit=b.jx=b.jy=0;b.jok=1;return} // levels 1-500 only; 501+ stay straight
 const g0=lotGeom(b),cx=g0.cx,cy=g0.cy,A=hAng(b),want=laneChain(b),wantIds=want?want.split(',').map(Number):[],wantSet=new Set(wantIds);
 const fx=Math.cos(A),fy=Math.sin(A),px=-fy,py=fx,dl=g0.dl,dw=g0.dw,base=straightOBB(b);
 const bex=base.hl*Math.abs(fx)+base.hw*Math.abs(fy),bey=base.hl*Math.abs(fy)+base.hw*Math.abs(fx);
 // Corners stay inside the LOT rect, not the whole grid: the grid can run
 // many rows below the fitted lot, and the old grid-wide bound let rotated
 // bottom-row cars swing a corner down under the bottom bar.
 const[lotX0,lotY0,lotX1,lotY1]=[L.rx0,L.ry0,L.rx1,L.ry1];
 const bx0=Math.min(lotX0,cx-bex),bx1=Math.max(lotX1,cx+bex),by0=Math.min(lotY0,cy-2-bey),by1=Math.max(lotY1,cy-2+bey);
 // obstacles that must keep their gap: drawn neighbours plus garage/barrier rects,
 // each grandfathered to however close the straight car already sat
 const obs=[],exitObs=[];
 for(const o of buses){if(o===b||o.st!=='lot')continue;const g=lotGeom(o),dist=Math.hypot(g.cx-cx,g.cy-cy);
  const oa=hAng(o)+(o.jit||0);
  exitObs.push({x:g.cx+(o.jx||0),y:g.cy+(o.jy||0),c:Math.cos(oa),s:Math.sin(oa),hl:g.dl/2,hw:g.dw/2,reach:g.dg+dw});
  if(dist>150)continue;
  obs.push({obb:drawnOBB(o),req:Math.max(0,Math.min(1,obbGap(base,straightOBB(o)))),reach:g0.dg+g.dg+3,dist})}
 for(const g of gars){const u=L.u,r={c:[gpx(g.x+g.w/2),gpy(g.y+g.h/2)-2],a:0,hl:g.w*u/2,hw:g.h*u/2};
  obs.push({obb:r,req:Math.max(0,Math.min(1,obbGap(base,r))),reach:1e9,dist:0});
  exitObs.push({x:r.c[0],y:r.c[1]+2,c:1,s:0,hl:r.hl,hw:r.hw,reach:Math.hypot(r.hl,r.hw)+dw})}
 for(const br of bars){if(br.open)continue;const xs=br.cells.map(c=>c[0]),ys=br.cells.map(c=>c[1]),[x0,y0,x1,y1]=cellBox(Math.min(...xs),Math.min(...ys),Math.max(...xs)+1,Math.max(...ys)+1);
  const r={c:[(x0+x1)/2,(y0+y1)/2-2],a:0,hl:(x1-x0)/2,hw:(y1-y0)/2};
  obs.push({obb:r,req:Math.max(0,Math.min(1,obbGap(base,r))),reach:1e9,dist:0});
  exitObs.push({x:r.c[0],y:r.c[1]+2,c:1,s:0,hl:r.hl,hw:r.hw,reach:Math.hypot(r.hl,r.hw)+dw})}
 if(lv.split&&!partOpen){const r={c:[(lotX0+lotX1)/2,gpy(lv.split)-2],a:0,hl:(lotX1-lotX0)/2,hw:1.5};
  obs.push({obb:r,req:Math.max(0,Math.min(1,obbGap(base,r))),reach:1e9,dist:0})}
 for(const a of arcs){const v=buses[a.bid];if(!v||v.st!=='lot')continue;
  const xs=a.cells.map(c=>c[0]),ys=a.cells.map(c=>c[1]);let[x0,y0,x1,y1]=cellBox(Math.min(...xs),Math.min(...ys),Math.max(...xs)+1,Math.max(...ys)+1);
  if(x1-x0<y1-y0){x0-=4;x1+=4}else{y0-=4;y1+=4}
  const r={c:[(x0+x1)/2,(y0+y1)/2-2],a:0,hl:(x1-x0)/2,hw:(y1-y0)/2};
  obs.push({obb:r,req:Math.max(0,Math.min(1,obbGap(base,r))),reach:1e9,dist:0})}
 // already-settled neighbours whose arrow sweep this car could enter or leave: their shown
 // path must not change when this car takes its (new) angle, measured against the pose it
 // has right now (straight if never settled); unsettled cars settle later against it.
 // Only this car's membership/order in their sweep can change, so check that directly.
 if(b.jit===undefined)b.jit=b.jx=b.jy=0;
 const others=[];
 for(const o of buses){if(o===b||o.st!=='lot'||o.tilt||o.belt||o.jit===undefined)continue;
  const g=lotGeom(o),ox=g.cx+(o.jx||0),oy=g.cy+(o.jy||0),oa=hAng(o)+(o.jit||0),ofx=Math.cos(oa),ofy=Math.sin(oa);
  const strip={c:[ox+ofx*700,oy+ofy*700],a:oa,hl:700,hw:g.dw/2*.9};
  if(!obbHit({c:strip.c,a:oa,hl:700,hw:strip.hw+18},{c:[cx,cy],a:A,hl:dl/2+12,hw:dw/2+12}))continue;
  const lc=laneChain(o),chain=lc?lc.split(',').map(Number):[]; // target is the truth, not the current sweep
  const alongOf=id=>{const q=buses[id],qg=lotGeom(q);return(qg.cx+(q.jx||0)-ox)*ofx+(qg.cy+(q.jy||0)-oy)*ofy};
  others.push({strip,ofx,ofy,ox,oy,wasIn:chain.includes(b.id),
   wasPos:chain.filter(id=>id!==b.id&&alongOf(id)<alongOf(b.id)).length,
   otherAlongs:chain.filter(id=>id!==b.id).map(alongOf)})}
 const w0=Math.max(3,exitWorst(b,cx,cy,A,exitObs,1e9));let exitFails=0;
 const wantDeg=ANG_WANT[hashStr(lv.n+':av:'+b.id)%ANG_WANT.length];
 // one sign per neighbourhood (alternating signs car-by-car reads worse and fits worse)
 const sgn=hashStr(lv.n+':as:'+Math.floor(b.x/7)+':'+Math.floor(b.y/7))%2?1:-1;
 for(const mag of[wantDeg,...ANG_LADDER.filter(m=>m<wantDeg)])for(const sg of[sgn,-sgn]){
  const jit=sg*mag*Math.PI/180,ca=Math.cos(A+jit),sa=Math.sin(A+jit);
  const ex=dl/2*Math.abs(ca)+dw/2*Math.abs(sa),ey=dl/2*Math.abs(sa)+dw/2*Math.abs(ca);
  for(const[lat,lon]of ANG_OFF){
  const jx=px*lat+fx*lon,jy=py*lat+fy*lon;
  if(cx+jx-ex<bx0||cx+jx+ex>bx1||cy-2+jy-ey<by0||cy-2+jy+ey>by1)continue;
  const cand={c:[cx+jx,cy-2+jy],a:A+jit,hl:dl/2,hw:dw/2};
  let ok=true;for(const q of obs){if(q.dist>q.reach)continue;if(obbGap(cand,q.obb)<q.req-1e-6){ok=false;break}}
  if(!ok)continue;
  // own arrow sweep must cross exactly the real lane chain, in order (early exit on a stranger)
  const sw={c:[cx+jx+ca*1400,cy+jy+sa*1400],a:A+jit,hl:1400,hw:dw/2*.9},hits=[];
  for(const o of buses){if(o===b||o.st!=='lot')continue;const g=lotGeom(o),dx=g.cx+(o.jx||0)-cx-jx,dy=g.cy+(o.jy||0)-cy-jy,along=dx*ca+dy*sa;
   if(along<-g.dg||Math.abs(-dx*sa+dy*ca)>sw.hw+g.dg)continue;
   if(obbHit(sw,{c:[g.cx+(o.jx||0),g.cy+(o.jy||0)],a:hAng(o)+(o.jit||0),hl:g.dl/2,hw:g.dw/2})){
    if(!wantSet.has(o.id)){ok=false;break}hits.push([along,o.id])}}
  if(!ok||hits.length!==wantIds.length)continue;
  hits.sort((p,q)=>p[0]-q[0]);if(hits.some((h,i)=>h[1]!==wantIds[i]))continue;
  for(const t of others){
   const inNow=obbHit(t.strip,{c:[cx+jx,cy+jy],a:A+jit,hl:dl/2,hw:dw/2});
   if(inNow!==t.wasIn){ok=false;break}
   if(inNow){const along=(cx+jx-t.ox)*t.ofx+(cy+jy-t.oy)*t.ofy;
    if(t.otherAlongs.filter(v=>v<along).length!==t.wasPos){ok=false;break}}}
  if(!ok)continue;
   // route proxy only on the final candidate, capped
  if(exitWorst(b,cx+jx,cy+jy,A+jit,exitObs,w0)>w0){exitFails++;continue}
  b.jit=jit;b.jx=jx;b.jy=jy;b.jok=1;return}}
 b.jit=b.jx=b.jy=0;b.jok=sweepHits(b,cx,cy,A)===want?1:0}
// settle every lot car before the first draw, in a fixed hash order, so no car is ever drawn
// against an unsettled neighbour and the board is identical on every load
function settleAllJit(){if(!lv)return;_lotGeomKey='';const lot=buses.filter(b=>b.st==='lot'&&!b.tilt&&!b.belt);
 lot.sort((a,b)=>hashStr(lv.n+':ao:'+a.id)-hashStr(lv.n+':ao:'+b.id));
 for(const b of lot)if(b.jit===undefined)settleJit(b);
 for(const b of buses)if(b.jit===undefined){b.jit=b.jx=b.jy=0;b.jok=1}}
function resettleAllJit(){settleAllJit()} // parked-car immutability: a settled pose is final; only never-settled cars settle here
function drawRider(x,y,ci,k,lift,hx,hy,lean){lift=lift||0;if(G3&&G3.rec){rid3(x,y,ci,k,lift,hx,hy,lean);y-=lift;
  if(symOn()&&ci<SYM.length){const o=G3.ovx,kk=k||1;o.fillStyle='#fff';o.strokeStyle='rgba(20,24,40,.5)';o.lineWidth=1;o.beginPath();o.arc(x,y-8*kk,4.4*kk,0,7);o.fill();o.stroke();drawSym(o,ci,x,y-8*kk,2.9*kk)}return}
 const S=SPR[ci];k=k||1;y-=lift;ctx.drawImage(S.c,x-S.ax*k,y-S.ay*k,S.w*k,S.h*k)}
function drawSlot(i){const sl=slots[i];if(END.on&&sl.k!=='open')return;const y=L.slotY;let x=SLOT_X(i);
 if(sl.k==='ferry'){const x0=x-24;ctx.fillStyle='#5cb8e6';rr(x0,y-30,400-x0+40,60,10);ctx.fill();ctx.fillStyle='rgba(255,255,255,.35)';for(let k=0;k<4;k++){const wx=x0+8+((time*14+k*23)%(400-x0+20));ctx.fillRect(wx,y-22+k*13,10,2)}
  x+=sl.dx||0;ctx.fillStyle='#8a5a32';rr(x-22,y-29,44,58,6);ctx.fill();ctx.fillStyle='#b57d4a';rr(x-20,y-27,40,52,5);ctx.fill();
  if(ferry&&!ferry.dock){ctx.fillStyle='#fff';ctx.font='700 10px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('back soon',SLOT_X(i)-2,y+36)}}
 ctx.save();ctx.translate(x,y);ctx.rotate(TILT);const sw=SLOT_W+(bigCars()?6:0),sh=SLOT_H+(bigCars()?12:0); // bay drawn wider/longer for the 25% cars (1-500); SLOT_W/H logic size unchanged
 const inc=sl.bus>=0&&buses[sl.bus]&&buses[sl.bus].st==='drive'?buses[sl.bus]:null; // a vehicle on its way: its bay lights up in its color
 if(inc){ctx.globalAlpha=.42+.14*Math.sin(time*9);ctx.fillStyle=COL[inc.color].c;rr(-sw/2,-sh/2,sw,sh,7);ctx.fill();ctx.globalAlpha=1}
 if(pullPick&&sl.bus>=0&&buses[sl.bus]&&buses[sl.bus].st==='park'&&wantsMore(buses[sl.bus])){
  ctx.strokeStyle=`rgba(255,205,60,${.65+.35*Math.sin(time*8)})`;ctx.lineWidth=4;rr(-sw/2-2,-sh/2-2,sw+4,sh+4,9);ctx.stroke()}
 if(sl.k==='vip'){const on=lv.n>=BOOST[0].lv;ctx.globalAlpha=on?1:.45;ctx.shadowColor='rgba(245,184,46,.75)';ctx.shadowBlur=10;ctx.fillStyle=sl.bus<0?'#f5b82e':'rgba(245,184,46,.35)';if(sl.bus<0&&ctx.createLinearGradient){const vg=ctx.createLinearGradient(0,-sh/2,0,sh/2);if(vg)vg.addColorStop(0,'#ffd95e');vg&&vg.addColorStop(1,'#f0a81c');if(vg)ctx.fillStyle=vg}rr(-sw/2,-sh/2,sw,sh,7);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#ffe08a';ctx.lineWidth=2.6;rr(-sw/2,-sh/2,sw,sh,7);ctx.stroke();
  if(pick){ctx.fillStyle=`rgba(245,184,46,${.25+.2*Math.sin(time*8)})`;rr(-sw/2,-sh/2,sw,sh,7);ctx.fill()}
  if(sl.bus<0){ctx.fillStyle='#8a5a00';ctx.font='700 13px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.save();ctx.rotate(-Math.PI/2);ctx.fillText('VIP',0,0);ctx.restore()}ctx.globalAlpha=1}
 else if(sl.k==='lock'){ctx.fillStyle='rgba(20,24,40,.38)';rr(-sw/2,-sh/2,sw,sh,7);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=2.2;ctx.setLineDash([5,4]);rr(-sw/2,-sh/2,sw,sh,7);ctx.stroke();ctx.setLineDash([]);
  ctx.rotate(-TILT);
  ctx.strokeStyle='#ffd23c';ctx.lineWidth=2.6;ctx.beginPath();ctx.arc(0,-13,4.6,Math.PI,0);ctx.stroke();
  ctx.fillStyle='#f5b82e';rr(-6.5,-13,13,11,2.5);ctx.fill();ctx.fillStyle='#8a5a00';ctx.beginPath();ctx.arc(0,-8,2,0,7);ctx.fill();ctx.fillRect(-1,-8,2,4);
  ctx.fillStyle='#ffd23c';ctx.beginPath();ctx.arc(-7,10,5,0,7);ctx.fill();ctx.strokeStyle='#b98410';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font='700 11px Fredoka,Nunito,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(unlockCost(),0,10.5)}
 else{const dst=lv?districtStyleFor(lv.n):null;ctx.fillStyle='rgba(255,255,255,.08)';rr(-sw/2,-sh/2,sw,sh,7);ctx.fill();ctx.strokeStyle=dst?dst.bay:'rgba(255,255,255,.95)';ctx.lineWidth=3;rr(-sw/2,-sh/2,sw,sh,7);ctx.stroke()}
 ctx.restore();
}
// garages: a light blue tunnel box with a dark mouth facing the way its vehicles roll out, and an orange count of who is still inside
function drawGarages(){const u=L.u;for(const g of gars){const w=g.w*u,h=g.h*u,x=gpx(g.x+g.w/2)-w/2,y=gpy(g.y+g.h/2)-h/2,left=g.q.length-g.qi;
 ctx.fillStyle='rgba(20,24,40,.22)';rr(x+1,y+4,w,h,6);ctx.fill();ctx.fillStyle='#5aa9d6';rr(x,y+3,w,h,6);ctx.fill();ctx.fillStyle='#8fd0f2';rr(x,y,w,h,6);ctx.fill();
 ctx.fillStyle='rgba(255,255,255,.35)';rr(x+3,y+2,w-6,Math.min(6,h*.25),3);ctx.fill();
 const d=g.dir,mw=d===0||d===2?w-8:h-8,mt=Math.min(9,(d===0||d===2?h:w)*.36);ctx.fillStyle='#24304d';
 if(d===0)rr(x+4,y-1,mw,mt,4);else if(d===2)rr(x+4,y+h-mt+1,mw,mt,4);else if(d===1)rr(x+w-mt+1,y+4,mt,mw,4);else rr(x-1,y+4,mt,mw,4);ctx.fill();
 if(left>0){const bx=x+w/2,by=y+h/2+1;ctx.fillStyle='#d9661a';rr(bx-10,by-8,20,18,5);ctx.fill();ctx.fillStyle='#ff8a2a';rr(bx-10,by-10,20,18,5);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='700 13px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(left,bx,by)}}}
// barriers: a red and white bar with a sign counting how many vehicles still have to leave; it swings up and fades when it opens
function drawBars(){const u=L.u;for(const br of bars){if(br.ot>=1)continue;const xs=br.cells.map(c=>c[0]),ys=br.cells.map(c=>c[1]),[x0,y0,x1,y1]=cellBox(Math.min(...xs),Math.min(...ys),Math.max(...xs)+1,Math.max(...ys)+1);
 const cx=(x0+x1)/2,cy=(y0+y1)/2,hz=br.h,len=(hz?x1-x0:y1-y0)-2,th=Math.min(9,u*.8),lift=br.ot;ctx.save();ctx.globalAlpha=1-lift;ctx.translate(cx,cy-lift*10);
 ctx.fillStyle='rgba(20,24,40,.25)';if(hz)rr(-len/2,-th/2+3,len,th,th/2);else rr(-th/2+2,-len/2+2,th,len,th/2);ctx.fill();
 ctx.save();if(hz)rr(-len/2,-th/2,len,th,th/2);else rr(-th/2,-len/2,th,len,th/2);ctx.clip();ctx.fillStyle='#fff';ctx.fillRect(-len,-len,len*2,len*2);ctx.fillStyle='#e8392e';
 for(let k=-len;k<len;k+=12){ctx.beginPath();if(hz){ctx.moveTo(k,-th);ctx.lineTo(k+6,-th);ctx.lineTo(k+12,th);ctx.lineTo(k+6,th)}else{ctx.moveTo(-th,k);ctx.lineTo(-th,k+6);ctx.lineTo(th,k+12);ctx.lineTo(th,k+6)}ctx.fill()}ctx.restore();
 const left=Math.max(0,br.n-dep);ctx.fillStyle='#fff';ctx.strokeStyle='#e8392e';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,9.5,0,7);ctx.fill();ctx.stroke();
 ctx.fillStyle='#2a3150';ctx.font='700 12px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(left,0,.5);ctx.restore()}}
// two-part lot: a dashed fence with a padlock until the front part is clear
function drawSplit(){if(!lv.split||partOpen)return;const y=gpy(lv.split);ctx.strokeStyle='rgba(60,64,100,.55)';ctx.lineWidth=3;ctx.setLineDash([8,7]);ctx.beginPath();ctx.moveTo(L.rx0+4,y);ctx.lineTo(L.rx1-4,y);ctx.stroke();ctx.setLineDash([]);
 const x=200;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,13,0,7);ctx.fill();ctx.strokeStyle='#8a8fa8';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y-3,4.5,Math.PI,0);ctx.stroke();ctx.fillStyle='#f5b82e';rr(x-6,y-3,12,9,2);ctx.fill()}
// the conveyor belt: a dark rubber belt with moving slats between two tunnel ends; its cars ride along it
function drawBelt(){if(!belt||L.beltTop<0)return;const u=L.u,x0=L.gx,x1=gpx(lv.cols),y0=gpy(L.beltTop),bh=5.2*u,off=((belt.t*belt.spd*u)%(u*2));
 ctx.fillStyle='rgba(20,24,40,.22)';rr(x0-4,y0+3,x1-x0+8,bh,8);ctx.fill();ctx.fillStyle='#3b4157';rr(x0-4,y0,x1-x0+8,bh,8);ctx.fill();
 ctx.save();rr(x0,y0+3,x1-x0,bh-6,5);ctx.clip();ctx.fillStyle='#4a5170';ctx.fillRect(x0,y0,x1-x0,bh);ctx.fillStyle='rgba(255,255,255,.08)';for(let x=x0-u*2+off;x<x1;x+=u*2)ctx.fillRect(x,y0,u*.9,bh);
 for(const b of buses){if(b.st!=='belt')continue;const[cx,cy]=busCenter(b);if(!beltVis(b))continue; // inside a tunnel: hidden (the 3D view can't be clipped like the flat one)
  let ox_=0,oy_=0;if(b.bump){const t=b.bump.t;oy_=-Math.sin(Math.min(1,t)*Math.PI)*b.bump.dist}const[bl,bw]=boardSize(b);drawVehicle(b,cx+ox_,cy-2+oy_,dirAng(0),bl,bw,{arrow:1,glow:pick})}ctx.restore();
 for(const[tx,sgn]of[[x0,-1],[x1,1]]){const tw=u*2.2,ty=y0-u*.5,th=bh+u;ctx.fillStyle='rgba(20,24,40,.22)';rr(tx-tw/2+1,ty+4,tw,th,7);ctx.fill();ctx.fillStyle='#5aa9d6';rr(tx-tw/2,ty+3,tw,th,7);ctx.fill();ctx.fillStyle='#8fd0f2';rr(tx-tw/2,ty,tw,th,7);ctx.fill();
  ctx.fillStyle='#24304d';rr(tx-sgn*tw*.05-tw*.2+(sgn>0?-tw*.18:tw*.08),ty+u*.6,tw*.3,th-u*1.2,5);ctx.fill()}}
// second gate: a sandy footpath across the park from the top of the loop to the bottom gate
function drawFootpath(){if(!lv.feats.gates)return;const x=L.ocx,y0=L.ocy-L.ory*.95,y1=L.ocy+L.ory*.95;
 ctx.strokeStyle='rgba(20,24,40,.25)';ctx.lineWidth=16;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x+2,y0+4);ctx.lineTo(x+2,y1+4);ctx.stroke();ctx.strokeStyle='#8b5a2b';ctx.lineWidth=15;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke();
 ctx.strokeStyle='#e9c48a';ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;ctx.setLineDash([5,6]);ctx.beginPath();ctx.moveTo(x,y0+4);ctx.lineTo(x,y1-4);ctx.stroke();ctx.setLineDash([]);
 for(const y of[y0,y1]){ctx.fillStyle='#8b5a2b';ctx.fillRect(x-10,y-7,3,12);ctx.fillRect(x+7,y-7,3,12);ctx.fillStyle='#ffd23c';rr(x-11,y-10,22,5,2);ctx.fill()}}
// paint arches: a striped frame over the road in the color it paints
function drawArches(){const u=L.u;for(const a of arcs){const xs=a.cells.map(c=>c[0]),ys=a.cells.map(c=>c[1]);let[x0,y0,x1,y1]=cellBox(Math.min(...xs),Math.min(...ys),Math.max(...xs)+1,Math.max(...ys)+1);const k=COL[a.c];if(x1-x0<y1-y0){x0-=4;x1+=4}else{y0-=4;y1+=4}
 const v=buses[a.bid],done=!v||v.st!=='lot';if(done)continue;ctx.globalAlpha=.92;
 ctx.fillStyle='rgba(20,24,40,.2)';rr(x0+1,y0+3,x1-x0,y1-y0,5);ctx.fill();
 ctx.lineWidth=Math.max(3,u*.45);ctx.strokeStyle=k.d;rr(x0+1,y0+2,x1-x0-2,y1-y0-2,5);ctx.stroke();ctx.strokeStyle=k.c;rr(x0+1,y0,x1-x0-2,y1-y0-2,5);ctx.stroke();
 ctx.fillStyle=LIGHT[a.c];ctx.globalAlpha=.3;rr(x0+3,y0+2,x1-x0-6,y1-y0-6,4);ctx.fill();ctx.globalAlpha=.92;
 const cx=(x0+x1)/2,cy=(y0+y1)/2;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(cx,cy,6.5,0,7);ctx.fill();if(symOn())drawSym(ctx,a.c,cx,cy,4.2);else{ctx.fillStyle=k.c;ctx.beginPath();ctx.arc(cx,cy,4.5,0,7);ctx.fill()}ctx.globalAlpha=1}}
// lot extras: tandem chains, traffic light counters, heavy marks
function drawLotExtras(lot){const P={};for(const[b,cx,cy]of lot)P[b.id]=[cx+(b.jx||0),cy+(b.jy||0)];
 for(let[b,cx,cy]of lot){cx+=(b.jx||0);cy+=(b.jy||0);if(b.tan===undefined||b.tan<b.id||!P[b.tan])continue;const[ex,ey]=P[b.tan];
  ctx.strokeStyle='#4b5170';ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(cx,cy-2);ctx.lineTo(ex,ey-2);ctx.stroke();ctx.strokeStyle='#c9ccd8';ctx.lineWidth=2.5;ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(cx,cy-2);ctx.lineTo(ex,ey-2);ctx.stroke();ctx.setLineDash([]);
  const mx=(cx+ex)/2,my=(cy+ey)/2-2;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(mx,my,6,0,7);ctx.fill();ctx.strokeStyle='#4b5170';ctx.lineWidth=2;ctx.beginPath();ctx.arc(mx-1.8,my,2.4,0,7);ctx.arc(mx+1.8,my,2.4,0,7);ctx.stroke()}
 const left=3-dep%3;
 for(let[b,cx,cy]of lot){cx+=(b.jx||0);cy+=(b.jy||0);
  if(b.lt){const x=cx,y=cy-2-Math.min(14,L.u*1.1);ctx.fillStyle='#2b3046';rr(x-12,y-6,24,12,5);ctx.fill();const on=left===1?'#ffb020':'#3fd96b';
   ctx.fillStyle=on;ctx.beginPath();ctx.arc(x-5.5,y,3.2,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.font='700 10px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(left,x+4.5,y+.5)}
  if(b.heavy&&!b.hid&&!(b.lock>dep)){const x=cx,y=cy-2+Math.min(13,L.u*1.05);ctx.fillStyle='#2b3046';rr(x-11,y-6,22,12,5);ctx.fill();ctx.fillStyle='#fff';ctx.font='700 9px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('2P',x,y+.5)}}}
function pill(msg,x,y,bgc,fg,fs){ctx.font=`700 ${fs||14}px Fredoka,Nunito,sans-serif`;const w=ctx.measureText(msg).width+26;ctx.fillStyle=bgc;rr(x-w/2,y-14,w,28,14);ctx.fill();ctx.fillStyle=fg||'#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(msg,x,y+1)}
function render(){
 const g3=!!(G3&&G3.on&&lv),shx=shk>0&&!reduced&&save.fx!==false?Math.sin(time*90)*shk*7:0;ctx=cvx;
 if(g3){G3.vq.length=0;G3.rq.length=0;G3.rec=true;const o_=G3.ovx;o_.setTransform(1,0,0,1,0,0);o_.clearRect(0,0,G3.ov.width,G3.ov.height)}
 ctx.setTransform(1,0,0,1,0,0);
 if(!lv){ctx.fillStyle='#9fd38a';ctx.fillRect(0,0,cv.width,cv.height);return}
 if(!bg){bg=document.createElement('canvas');bg.width=cv.width;bg.height=cv.height;drawBg(bg);bg.key=bgKey()}
 const cy_=camY*s*dpr;
 if(camY>0)drawSky(cy_);
 ctx.drawImage(bg,dpr*shx,cy_);if(shx){ctx.drawImage(bg,dpr*shx+(shx>0?-cv.width:cv.width),cy_)}
 ctx.setTransform(dpr*s,0,0,dpr*s,dpr*(ox+shx),cy_);if(g3)G3.ovx.setTransform(dpr*s,0,0,dpr*s,dpr*(ox+shx),cy_);
 if(camY>0)drawSkyThings();
 for(let i=0;i<slots.length;i++)drawSlot(i);
 // light pools on the ground (his pick #3), painted under the crowd, queue, cars
 // and badges so glow never covers anyone; tight reach, layered ellipses, no gradients
 if(!motionStill())for(const b of buses){if((b.st!=='drive'&&b.st!=='leave'&&b.st!=='back'&&!(b.st==='lot'&&b.drv>0&&b.drvRt))||b.lift)continue;
  const[bl,bw]=vehDrawSize(b,b.sz[0],b.sz[1]),ca=Math.cos(b.hd),sa=Math.sin(b.hd),head=.35+.65*Math.min(1,(b.v||0)/280);
  const pool=(lx,ly,rx,ry,rgb,a)=>{if(a<=.01)return;const x=b.px+lx*ca-ly*sa,y=b.py-3+lx*sa+ly*ca;
   ctx.fillStyle=`rgba(${rgb},${a*.55})`;ctx.beginPath();ctx.ellipse(x,y,rx,ry,b.hd,0,7);ctx.fill();
   ctx.fillStyle=`rgba(${rgb},${a*.7})`;ctx.beginPath();ctx.ellipse(x,y,rx*.62,ry*.62,b.hd,0,7);ctx.fill()};
  const reach=Math.min(20,bl*.34)*head;
  for(const sy of[-1,1])pool(bl/2+reach*.55,sy*bw*.3,reach*.62,bw*.3,'255,238,170',.17*head);
  pool(-bl/2-3,0,7,bw*.42,'255,60,50',.3*(b.brk||0));
  if(b.rv)pool(-bl/2-4,0,8,bw*.34,'255,255,255',.2)}
 dropPaint();
 if(END.on&&END.colDraw){ctx.save();ctx.globalAlpha=.3;ctx.fillStyle=END.colDraw;ctx.fillRect(-ox/s-4,0,408+2*ox/s,L.stripTop);ctx.restore()} // wave color (J's pick E, sky theme): the park above the road washes toward the wave color, bg layer only, under crowd/cars, so texture and petals stay; colDraw lerps ~0.6s per wave
 // the crowd: everyone on the loop walks round it; the feeder lines shuffle forward
 const vis=[],rp=RP.length===NR?RP:rowPos(),walk=reduced?0:1;
 for(let i=0;i<ring.length;i++){const q=ring[i];if(!q)continue;const[x,y]=cellXY(rp,Math.floor(i/NLR),i%NLR);vis.push([q.dx??x+(q.ox||0),q.dy??y+(q.oy||0),q,1])}
 // Endless (J, Dec 24): waiting riders draw where they stand,
 // campaign-style — ring spots in the loop, or their real line
 // position on the feeder road — capped at the front 48 drawn;
 // the rest of the line is off-board up the road, never packed
 // onto a screen-edge path. Logical counts stay exact; campaign
 // draw is unchanged.
 const endPlan=END.on?endDrawPlan():null;
 // Jam Out budget: drawn+animated riders never exceed 120 —
 // ring (<=28) + waiting plan (<=48) + jumpers + walking riders,
 // and walkers draw only inside the remaining headroom (they are
 // at the back of the line; an undrawn walker joins the drawn
 // line when it arrives instead of walking visibly)
 const wkCap=endPlan?Math.max(0,120-ringN-endPlan.size-jumpers.length):1e9;let wkN=0;
 for(const F of feeders)for(let i=0;i<F.q.length;i++){const q=F.q[i];if(i>=260&&q.wk===undefined)continue;
  if(endPlan&&q.wk===undefined){const dp=endPlan.get(q);if(!dp)continue;if(dp[1]>-16)vis.push([dp[0],dp[1],q,q.mv||0]);continue}
  if(endPlan&&q.wk!==undefined){if(wkN>=wkCap)continue;wkN++}
  if(q.y>-16)vis.push([q.x,q.y,q,q.mv||0])}
 vis.sort((a,b)=>a[1]-b[1]);
 // gait follows each rider's real ground speed: standing people stand (just a slow breath), walking people step, sway
 // and lean into the way they're going, and the step rate matches their pace, so nobody marches on the spot or glides
 const dtf=Math.min(.1,Math.max(0,time-(visT??time)));visT=time;
 for(const[x,y,q,mv]of vis){const ph=q.j*40;
  let sp=0;if(q._px!==undefined&&dtf>0){const ddx=x-q._px,ddy=y-q._py,d=Math.hypot(ddx,ddy);sp=d/dtf;if(d>.04){const k=Math.min(1,dtf*9);q.hx=(q.hx??0)+(ddx/d-(q.hx??0))*k;q.hy=(q.hy??1)+(ddy/d-(q.hy??1))*k}}
  q._px=x;q._py=y;q.spd=(q.spd||0)+(Math.min(sp,220)-(q.spd||0))*Math.min(1,dtf*8);
  const s0=Math.max(0,Math.min(1,(q.spd-4)/28)),a=walk*s0*s0*(3-2*s0);q.gp=((q.gp??q.j*2)+Math.min(q.spd,70)*dtf/14)%2;
  const hl=Math.hypot(q.hx??0,q.hy??1)||1,hx=(q.hx??0)/hl,hy=(q.hy??1)/hl,swv=Math.sin(q.gp*Math.PI)*.3*a,sw=-hy*swv,swy=hx*swv;
  const sg=Math.sin(q.gp*Math.PI);let bob=sg*sg*.55*a+walk*(1-a)*.12*(1+Math.sin(time*2.1+ph));
  const lk=q.lug&&fulls<1;drawRider(x+sw,y+3+swy,lk?COL.length:q.c,1,bob,hx,hy,.17*a);if(g3&&(lk||q.g!==undefined)){ctx=G3.ovx;if(lk){bob-=12}}
  if(lk){ctx.fillStyle='#fff';ctx.font='700 9px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',x+sw,y+swy-6-bob)}
  else if(q.g!==undefined){const hx=x+sw+3,hy=y+swy-12-bob;ctx.strokeStyle='#3a3f58';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(hx,hy+7);ctx.lineTo(hx,hy-2);ctx.stroke();ctx.fillStyle='#ffd23c';ctx.beginPath();ctx.moveTo(hx,hy-2);ctx.lineTo(hx+6,hy);ctx.lineTo(hx,hy+2.5);ctx.fill()}if(g3)ctx=cvx}
 drawFootpath();
 // lot vehicles, top rows first
 drawBelt();drawSplit();if(g3)ctx=G3.ovx;
 const lot=buses.filter(b=>b.st==='lot'&&!(b.drvT>0)&&!b.dropWait).map(b=>{const[cx,cy]=busCenter(b);const sy=b.drv&&b.drvRt?arrivalPose(b).y:cy;return[b,cx,cy,sy]}).sort((a,b)=>a[3]-b[3]);
 for(let[b,cx,cy]of lot){const[bl,bw]=boardSize(b);
  if(b.bump){const t=b.bump.t,e=t<.45?Math.sin(t/.45*Math.PI/2):Math.cos((t-.45)/.55*Math.PI/2),ba=hAng(b)+(b.jit||0);cx+=Math.cos(ba)*b.bump.dist*e;cy+=Math.sin(ba)*b.bump.dist*e}
  if(b.shake){const k=Math.sin(time*70)*2*b.shake/.25;cx+=k*(b.h?0:1);cy+=k*(b.h?1:0)}
  if(b.roll){const e=b.roll*b.roll;cx-=Math.cos(hAng(b))*b.len*L.u*e;cy-=Math.sin(hAng(b))*b.len*L.u*e}
  if(b.drv&&!b.drvRt){const e=b.drv*b.drv;cy+=(L.ry1+40-cy)*e} // legacy slide (no route cars pop in place instead)
  const sp=b.spin?Math.PI*(b.spin*b.spin*(3-2*b.spin)):0,dim=lv.split&&!partOpen&&b.part===2;if(dim)ctx.globalAlpha=.5;
  if(b.jit===undefined)settleJit(b); // normally pre-settled for the whole lot in startLevel
  const je=(1-Math.max(b.drv||0,b.roll||0)**2)*(b.pop===undefined?1:b.pop); // angle eases in as a wave/garage/back car stops, never crabbing on the way in
  const fe=b.spin?1-(b.spin*b.spin*(3-2*b.spin)):1; // flip: ease from the old angle to the new settled angle with the spin
  const jitD=((b.jitFrom||0)*(1-fe)+(b.jit||0)*fe)*je,jxD=((b.jxFrom||0)*(1-fe)+(b.jx||0)*fe)*je,jyD=((b.jyFrom||0)*(1-fe)+(b.jy||0)*fe)*je;
  if(b.drv&&b.drvRt){const p=arrivalPose(b);b.px=p.x;b.py=p.y;b.hd=p.a;b.v=p.v;drawVehicle(b,p.x,p.y-2,p.a,bl,bw,{arrow:0,glow:pick,turn:b.turn})}
  else drawVehicle(b,cx+jxD,cy-2+jyD,hAng(b)+sp+jitD,bl,bw,{arrow:1,glow:pick,turn:b.turn});ctx.globalAlpha=1}
 drawLotExtras(lot);drawArches();drawGarages();drawBars();dropDraw();
 // parked vehicles and their seat counters
 for(const b of buses){if(b.st!=='park')continue;const[sx0,sy]=parkCenter(b),sx=sx0+(b.slide||0);drawVehicle(b,sx,sy-3,PARK_A,b.sz[0],b.sz[1],{seats:1,h:6})}
 for(const b of buses){if(b.st!=='park')continue;const sx=parkCenter(b)[0]+(b.slide||0),lf=b.cap-b.load,k=COL[b.color];
  if(b.sc!==undefined){ // dual fill pill: A remaining | B remaining, compact, in the badge row only
   const k2=COL[b.sc],lA=b.cap/2-(b.load-(b.load2||0)),lB=b.cap/2-(b.load2||0),done=!lA&&!lB;
   ctx.fillStyle='rgba(20,24,40,.35)';rr(sx-20,L.badgeY-8,40,19,7);ctx.fill();
   ctx.save();rr(sx-20,L.badgeY-10,40,19,7);ctx.clip();
   ctx.fillStyle=done?'#2fae4a':k.c;ctx.fillRect(sx-20,L.badgeY-10,20,19);
   ctx.fillStyle=done?'#2fae4a':k2.c;ctx.fillRect(sx,L.badgeY-10,20,19);
   ctx.fillStyle='#fff';ctx.fillRect(sx-1,L.badgeY-10,2,19);ctx.restore();
   ctx.fillStyle='#fff';ctx.font='700 12px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3;
   ctx.strokeStyle=done?'#1c7330':k.d;ctx.strokeText(done?'✓':lA,sx-10,L.badgeY);ctx.fillText(done?'✓':lA,sx-10,L.badgeY);
   ctx.strokeStyle=done?'#1c7330':k2.d;ctx.strokeText(done?'✓':lB,sx+10,L.badgeY);ctx.fillText(done?'✓':lB,sx+10,L.badgeY);
   ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=3.4;ctx.beginPath();ctx.arc(sx,L.badgeY-.5,15.5,0,7);ctx.stroke();
   ctx.lineCap='round';const fA=clamp((b.load-(b.load2||0))/(b.cap/2),0,1),fB=clamp((b.load2||0)/(b.cap/2),0,1);
   if(fA>0){ctx.strokeStyle=done?'#2fae4a':k.c;ctx.beginPath();ctx.arc(sx,L.badgeY-.5,15.5,-Math.PI/2,-Math.PI/2+fA*Math.PI);ctx.stroke()}
   if(fB>0){ctx.strokeStyle=done?'#2fae4a':k2.c;ctx.beginPath();ctx.arc(sx,L.badgeY-.5,15.5,Math.PI/2,Math.PI/2+fB*Math.PI);ctx.stroke()}
   continue}
  ctx.fillStyle='rgba(20,24,40,.35)';rr(sx-16,L.badgeY-8,32,19,6);ctx.fill();ctx.fillStyle=lf?k.c:'#2fae4a';rr(sx-16,L.badgeY-10,32,19,6);ctx.fill();
  ctx.fillStyle='#fff';ctx.font='700 13px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3;ctx.strokeStyle=lf?k.d:'#1c7330';ctx.strokeText(lf||'✓',sx,L.badgeY);ctx.fillText(lf||'✓',sx,L.badgeY);
  // bay ring fill: boarding progress arcs round the seat badge
  const dst=lv?districtStyleFor(lv.n):null,frac=b.cap?clamp(b.load/b.cap,0,1):0;
  ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=3.4;ctx.beginPath();ctx.arc(sx,L.badgeY-.5,15.5,0,7);ctx.stroke();
  if(frac>0){ctx.strokeStyle=lf?(dst?dst.accent:k.c):'#2fae4a';ctx.lineCap='round';ctx.beginPath();ctx.arc(sx,L.badgeY-.5,15.5,-Math.PI/2,-Math.PI/2+frac*Math.PI*2);ctx.stroke()}}
 if(END.on&&END.jamOut)endJamOverlay();
 // smoke: four rolled styles plus limo gold, small skinny layered ellipses,
 // fade in and out so nothing pops or covers the crowd, queue or badges
 const SMOKE_COL=[['190,205,222','120,142,168'],['216,190,142','188,156,104'],['255,255,255','205,232,255'],['208,215,224','96,104,118'],['255,214,92','255,170,20']],SMOKE_PEAK=[.34,.3,.5,.42,.5];
 for(const f of fx)if(f.k==='puff'){const t=f.t/f.life,sty=f.sty||0,a=Math.sin(Math.PI*Math.min(1,t))*SMOKE_PEAK[sty];if(a<=.01)continue;
  const grow=f.r*(1+t*1.7),rx=grow*1.5,ry=grow*.62,ang=f.ang||0,ca=Math.cos(ang),sa=Math.sin(ang),[outer,inner]=SMOKE_COL[sty];
  const lobe=(ox,oy,k,col,al)=>{ctx.fillStyle=`rgba(${col},${al})`;ctx.beginPath();ctx.ellipse(f.x+ox,f.y+oy,rx*k,ry*k,ang,0,7);ctx.fill()};
  lobe(0,0,1,outer,a*.55);
  if(sty===3||sty===4){const s1=Math.sin(f.seed)*ry*.8,s2=Math.cos(f.seed*1.7)*ry*.8;lobe(-sa*s1,ca*s1,.72,outer,a*.5);lobe(sa*s2,-ca*s2,.6,inner,a*.55)}
  lobe(0,0,.62,inner,a*.85)}
 // speed trails: thin streaks for Turbo Vapor and the gold limo only
 if(!motionStill())for(const b of buses){if(b.st!=='leave'&&!(b.st==='drive'&&b.d>30))continue;const sty=smokeStyle(b);if(sty!==2&&sty!==4)continue;
  const a=b.hd,ca=Math.cos(a),sa=Math.sin(a),[bl,bw]=b.sz,k=b.st==='leave'?1:.6,rgb=sty===4?'255,196,48':'255,255,255';
  ctx.lineCap='round';for(let i=-1;i<=1;i++){const px=b.px-ca*bl*.55-sa*i*bw*.3,py=b.py-3-sa*bl*.55+ca*i*bw*.3,ln=(16+Math.abs(Math.sin(time*20+i))*10)*k;ctx.lineWidth=1.6;for(let h=0;h<3;h++){ctx.strokeStyle=`rgba(${rgb},${.45-h*.14})`;ctx.beginPath();ctx.moveTo(px-ca*ln*h/3,py-sa*ln*h/3);ctx.lineTo(px-ca*ln*(h+1)/3,py-sa*ln*(h+1)/3);ctx.stroke()}}}
 // moving vehicles on top
 for(const b of buses){if(b.st!=='drive'&&b.st!=='leave'&&b.st!=='back')continue;const lift=b.lift?Math.sin(clamp(b.d/b.rt.tot,0,1)*Math.PI):0;
  drawVehicle(b,b.px,b.py-3,b.hd,b.sz[0],b.sz[1],{seats:b.st==='leave',arrow:(b.st==='drive'&&!b.lift&&b.d<24)||b.st==='back',lift,h:b.st==='leave'?6:undefined});
  if(b.lift&&lift>.02){const hy=b.py-3-lift*14-8;ctx.strokeStyle='#3a3f58';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.px,hy-60);ctx.lineTo(b.px,hy);ctx.stroke();ctx.strokeStyle='#ffcd3c';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.arc(b.px,hy+4,4,Math.PI*1.5,Math.PI*.9);ctx.stroke()}}
 // riders walking single file from the gate to their vehicle
 for(const j of jumpers){let x,y,k=1;if(j.del>0){x=j.x;y=j.y}else{const p=routeAt(j.rt,j.d);x=p.x;y=p.y;} // riders keep their full size all the way into the vehicle
  const rem2=j.del>0?99:j.rt.tot-j.d,hop=!reduced&&save.fx!==false&&rem2<16?Math.sin((1-rem2/16)*Math.PI)*3.5:0;{const p2=j.del>0?null:routeAt(j.rt,Math.min(j.rt.tot,j.d+3));let hx=0,hy=1;if(p2){const dd=Math.hypot(p2.x-x,p2.y-y);if(dd>.01){hx=(p2.x-x)/dd;hy=(p2.y-y)/dd}}
  drawRider(x,y+3,j.c,k,(reduced?0:Math.pow(Math.sin(j.d/9+j.j*3),2)*.55)+hop,hx,hy,reduced||j.del>0?0:.17)}}
 for(const f of fx){if(f.k==='blk'){const b=buses[f.b];if(b&&b.st==='lot'){let[cx,cy]=busCenter(b);cx+=(b.jx||0);cy+=(b.jy||0);const a=hAng(b)+(b.jit||0),[bl,bw]=boardSize(b),still=reduced||save.fx===false;
   const al=still?.9:Math.min(1,(1-f.t/f.life)*2),pulse=still?0:Math.sin(time*14)*1.6;
   const x0=cx+Math.cos(a)*bl*.3,y0=cy-2+Math.sin(a)*bl*.3,x1=cx+Math.cos(a)*(f.dist+bl/2),y1=cy-2+Math.sin(a)*(f.dist+bl/2);
   ctx.save();ctx.globalAlpha=al;ctx.lineCap='round';
   ctx.strokeStyle='rgba(20,24,40,.55)';ctx.lineWidth=7;ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
   ctx.strokeStyle='#ff5f45';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.setLineDash([]);
   ctx.strokeStyle='#fff';ctx.lineWidth=3.4;ctx.beginPath();
   ctx.moveTo(x1-5,y1-5);ctx.lineTo(x1+5,y1+5);ctx.moveTo(x1+5,y1-5);ctx.lineTo(x1-5,y1+5);ctx.stroke();
   const o=f.blk>=0?buses[f.blk]:null;
   if(o&&o.st==='lot'){const[ox2,oy2]=busCenter(o),[ol,ow]=drawnSize(o);ctx.strokeStyle='#ff5f45';ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(ox2+(o.jx||0),oy2-2+(o.jy||0),ol/2+5+pulse,ow/2+7+pulse,hAng(o)+(o.jit||0),0,7);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(ox2+(o.jx||0),oy2-2+(o.jy||0),ol/2+9+pulse,ow/2+11+pulse,hAng(o)+(o.jit||0),0,7);ctx.stroke()}
   ctx.restore()}}
  else if(f.k==='spark'){const t=f.t/f.life;ctx.globalAlpha=Math.sin(Math.PI*Math.min(1,t));ctx.fillStyle=f.c;
   if(f.gold){const r=(f.r||2.5)*(1+Math.sin(f.t*22)*.35),w=r*.32;ctx.beginPath();ctx.moveTo(f.x,f.y-r);ctx.quadraticCurveTo(f.x,f.y,f.x+r,f.y);ctx.quadraticCurveTo(f.x,f.y,f.x,f.y+r);ctx.quadraticCurveTo(f.x,f.y,f.x-r,f.y);ctx.quadraticCurveTo(f.x,f.y,f.x,f.y-r);ctx.fill();ctx.beginPath();ctx.arc(f.x,f.y,w,0,7);ctx.fill()}
   else{ctx.beginPath();ctx.arc(f.x,f.y,3,0,7);ctx.fill()}ctx.globalAlpha=1}
  else if(f.k==='ring'){const t=f.t/f.life;ctx.globalAlpha=1-t;ctx.strokeStyle=f.c;ctx.lineWidth=3*(1-t)+1;ctx.beginPath();ctx.ellipse(f.x,f.y,10+t*26,6+t*15,0,0,7);ctx.stroke();ctx.globalAlpha=1}
  else if(f.k==='pts'){const t=f.t/f.life;ctx.save();ctx.globalAlpha=t>.65?(1-t)/.35:1;ctx.font='700 21px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle='rgba(27,35,64,.85)';const yy=f.y-t*24;ctx.strokeText(f.txt,f.x,yy);ctx.fillStyle=f.c||'#ffd02b';ctx.fillText(f.txt,f.x,yy);ctx.restore()}
  else if(f.k==='conf'){ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.r+f.t*8);ctx.fillStyle=f.c;ctx.fillRect(-4,-2,8,4);ctx.restore()}
  else if(f.k==='bst'){const t=f.t/f.life,sc=t<.18?(t/.18)*1.2:t<.3?1.2-(t-.18)*1.6:1,al=t>.7?(1-t)/.3:1,c=BCOL[f.b],S=58;ctx.save();ctx.globalAlpha=al;ctx.translate(f.x,f.y-t*22);ctx.scale(sc,sc);ctx.rotate(Math.sin(t*9)*.06*(1-t));
   ctx.fillStyle='rgba(20,24,40,.25)';rr(-S/2,-S/2+5,S,S,16);ctx.fill();ctx.fillStyle=c[2];rr(-S/2,-S/2+3,S,S,16);ctx.fill();ctx.fillStyle=c[1];rr(-S/2,-S/2,S,S,16);ctx.fill();ctx.fillStyle=c[0];rr(-S/2+3,-S/2+3,S-6,S*.42,12);ctx.fill();ctx.fillStyle=c[1];rr(-S/2+3,-S/2+S*.22,S-6,S*.4,10);ctx.fill();
   ctx.strokeStyle='#fff';ctx.lineWidth=3;rr(-S/2,-S/2,S,S,16);ctx.stroke();const im=BIMG[f.b];if(im&&im.complete&&im.naturalWidth)ctx.drawImage(im,-S*.36,-S*.36,S*.72,S*.72);
   ctx.font='700 17px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=4;ctx.strokeStyle=c[2];const nm=boostName(f.b)+'!';ctx.strokeText(nm,0,S/2+16);ctx.fillStyle='#fff';ctx.fillText(nm,0,S/2+16);ctx.restore()}
  else if(f.k==='go'&&f.t>0){const t=f.t/f.life,sc=t<.15?t/.15*1.15:t<.25?1.15-(t-.15)*1.5:1,al=t>.8?(1-t)/.2:1;ctx.save();ctx.globalAlpha=al;ctx.translate(f.x,f.y-t*8);ctx.scale(sc,sc);
   ctx.fillStyle='#fff';ctx.strokeStyle='#22283a';ctx.lineWidth=2.5;rr(-25,-15,50,30,13);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-5,14);ctx.lineTo(0,23);ctx.lineTo(6,14);ctx.closePath();ctx.fill();
   ctx.fillStyle='#ff6f4f';ctx.font='700 18px Fredoka,Nunito,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('GO!',0,1);ctx.restore()}
  else if(f.k==='chain'){const t=f.t/f.life,sc=f.still?1:t<.16?.6+t/.16*.55:1.15-(t-.16)*.18,al=t>.72?(1-t)/.28:1;
   ctx.font='700 19px Fredoka,Nunito,sans-serif';const msg='Chain ×'+f.n,w=ctx.measureText(msg).width+30;
   // inside the loop's grass island: shrink to fit so it never reaches the riders' lane
   const fit=f.isl?Math.max(.35,Math.min(1,(2*(L.orx-HW)-10)/(w*1.15),(2*(L.ory-HW)-8)/(32*1.15))):1;
   ctx.save();ctx.globalAlpha=al;ctx.translate(f.x,f.y-(f.still||f.isl?0:t*16));ctx.scale(sc*fit,sc*fit);
   ctx.fillStyle='rgba(20,24,40,.28)';rr(-w/2,-15+3,w,32,16);ctx.fill();ctx.fillStyle=f.c;rr(-w/2,-16,w,32,16);ctx.fill();
   ctx.strokeStyle='#fff';ctx.lineWidth=2.6;rr(-w/2,-16,w,32,16);ctx.stroke();
   ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(msg,0,1);ctx.restore()}
  else if(f.k==='emo'&&f.t>=0){const t=f.t/f.life,sc=f.still?1:t<.12?t/.12*1.2:t<.22?1.2-(t-.12)*2:1,al=t>.75?(1-t)/.25:1;ctx.save();ctx.globalAlpha=al;ctx.translate(f.x,f.y-(f.still?0:t*10));ctx.scale(sc,sc);
   ctx.fillStyle='#fff';ctx.strokeStyle='rgba(34,40,58,.35)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,15,0,7);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(8,10);ctx.lineTo(16,17);ctx.lineTo(12,6);ctx.fill();
   ctx.font='20px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(f.m,0,1.5);ctx.restore()}}
 drawWeather();
 const nsp=(state==='play'||state==='lost')&&freeSlot()<0&&buses.some(b=>b.st==='lot'||b.st==='belt');if(nsp&&!nsWas&&state==='play')shk=Math.max(shk,.3);nsWas=nsp;
 if(nsp)pill('No spots',200,L.boardTop+16,'rgba(34,40,58,.86)','#fff',14);
 if(hold3&&state==='play')pill('⏩ '+Math.floor(holdSpeed())+'×',200,L.boardTop+(nsp?42:16),'rgba(255,205,60,.95)','#4a3200',14);
 // hard level: a red wash, a banner that slides in from the left and a fiery face
 for(const f of fx)if(f.k==='hard'){const t=f.t/f.life,xl=-ox/s,xr=400+ox/s,al=t<.1?t/.1:t>.8?(1-t)/.2:1;ctx.save();ctx.globalAlpha=al*.4;ctx.fillStyle='#d8241c';ctx.fillRect(xl,0,xr-xl,LH);ctx.globalAlpha=al;
  const bx=t<.18?lerp(xl-260,200,(t/.18)*(2-t/.18)):t>.82?lerp(200,xr+260,((t-.82)/.18)**2):200,by=L.boardTop+70;
  ctx.font='52px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('😤',bx,by-62+Math.sin(time*12)*2);ctx.font='26px sans-serif';ctx.fillText('🔥',bx-38,by-48);ctx.fillText('🔥',bx+38,by-48);
  ctx.fillStyle='rgba(60,0,0,.35)';rr(bx-150,by-24,300,52,14);ctx.fill();ctx.fillStyle='#e8392e';rr(bx-150,by-28,300,52,14);ctx.fill();ctx.fillStyle='#ff6b5a';rr(bx-146,by-26,292,18,10);ctx.fill();
  ctx.font='700 30px Fredoka,Nunito,sans-serif';ctx.lineWidth=5;ctx.strokeStyle='#8a1410';ctx.strokeText('🔥 HARD',bx,by);ctx.fillStyle='#fff';ctx.fillText('🔥 HARD',bx,by);ctx.restore()}
 // Finale/Gate intro: bunting banner, readable in a second, never blocks play
 for(const f of fx)if(f.k==='finale'){const t=f.t/f.life,xl=-ox/s,xr=400+ox/s,still=reduced||save.fx===false;
  const al=t<.08?t/.08:t>.82?(1-t)/.18:1;ctx.save();ctx.globalAlpha=al;
  const dst=lv?districtStyleFor(lv.n):null,A=dst?dst.accent:'#c22e2e',B=dst?dst.accent2:'#ffd21f';
  const bx=still?200:t<.16?lerp(xl-240,200,(t/.16)*(2-t/.16)):t>.84?lerp(200,xr+240,((t-.84)/.16)**2):200,by=L.boardTop+64;
  ctx.strokeStyle='rgba(20,24,40,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(bx-150,by-44);ctx.quadraticCurveTo(bx,by-24,bx+150,by-44);ctx.stroke();
  for(let i=0;i<9;i++){const tt=i/8,x=bx-150+300*tt,y=by-44+40*tt*(1-tt)+2;ctx.fillStyle=[A,B,'#ffd21f','#ff8ac2'][i%4];
   ctx.beginPath();ctx.moveTo(x-8,y);ctx.lineTo(x+8,y);ctx.lineTo(x,y+15);ctx.closePath();ctx.fill()}
  ctx.fillStyle='rgba(20,24,40,.32)';rr(bx-110,by-16,220,42,15);ctx.fill();
  ctx.fillStyle=f.gate?'#8a5a00':'#c22e2e';rr(bx-110,by-20,220,42,15);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.22)';rr(bx-104,by-18,208,14,7);ctx.fill();
  ctx.strokeStyle='#fff';ctx.lineWidth=2.6;rr(bx-110,by-20,220,42,15);ctx.stroke();
  let fs=23;ctx.font='700 '+fs+'px Fredoka,Nunito,sans-serif';
  while(ctx.measureText(f.label).width>292&&fs>13){fs--;ctx.font='700 '+fs+'px Fredoka,Nunito,sans-serif'}
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillStyle='#fff';ctx.fillText(f.label,bx,by+3);ctx.restore()}
 // first-level hint + solver-valid relief hint
 if(hintBus>=0&&state==='play'&&buses[hintBus]){const b=buses[hintBus];let[cx,cy]=busCenter(b);cx+=(b.jx||0);cy+=(b.jy||0);const bob=motionStill()?0:Math.sin(time*5)*5;
  const reliefHint=typeof reliefRun!=='undefined'&&reliefRun.hintId===hintBus;
  if(reliefHint){ctx.save();ctx.strokeStyle='#3fc94b';ctx.lineWidth=4;ctx.beginPath();ctx.arc(cx,cy,30,0,7);ctx.stroke();
   ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,35,0,7);ctx.stroke();ctx.restore()}
  ctx.save();ctx.translate(cx+10,cy+14+bob);ctx.fillStyle='#fff';ctx.strokeStyle='#22283a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(7,20);ctx.lineTo(1,17);ctx.lineTo(-3,26);ctx.lineTo(-8,24);ctx.lineTo(-4,15);ctx.lineTo(-10,15);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  pill(reliefHint?(reliefRun.hintAction==='flip'?'💡 Flip, tap again':'💡 Safe'):'Tap clear road',200,Math.min(L.ry1+18,L.boardBot-6),'rgba(34,40,58,.85)','#fff',14)}
 if(g3){G3.rec=false;ctx=cvx;try{G3.draw(shx)}catch(e){G3.on=false;G3.gl.style.display=G3.ov.style.display='none';bg=null;try{console.warn('3D draw failed',e)}catch(_){}}}
}
// the sky between levels: blue gradient, clouds and a little plane with a trail
function drawSky(py){ctx.setTransform(1,0,0,1,0,0);const gr=ctx.createLinearGradient(0,py-H*dpr,0,py);gr.addColorStop(0,'#4aa3ee');gr.addColorStop(1,'#bfe6ff');ctx.fillStyle=gr;ctx.fillRect(0,0,cv.width,Math.ceil(py)+1)}
function cloud(x,y,k){ctx.fillStyle='rgba(255,255,255,.95)';for(const[dx,dy,r]of[[-22,4,13],[-6,-6,17],[14,-2,15],[28,6,11],[2,8,14]]){ctx.beginPath();ctx.arc(x+dx*k,y+dy*k,r*k,0,7);ctx.fill()}}
function drawSkyThings(){const tt=trans?trans.t:0,xl=-ox/s,xr=400+ox/s;
 for(const[x,f,k]of[[60,.82,1.1],[320,.68,1.3],[170,.5,.9],[350,.34,1],[40,.22,1.2],[250,.12,.8]])cloud(x+Math.sin(tt*.6+x)*6,-LH*f,k);
 const k=clamp((tt-.4)/1.5,0,1),px=lerp(xl-50,xr+50,k),py=-LH*.55+Math.sin(k*3)*8;
 ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(Math.max(xl-60,px-170),py+2);ctx.lineTo(px-18,py+1);ctx.stroke();
 ctx.save();ctx.translate(px,py);ctx.fillStyle='#ffffff';ctx.strokeStyle='#2c66e0';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.ellipse(0,0,20,5.5,0,0,7);ctx.fill();ctx.stroke();
 ctx.fillStyle='#ff6f4f';ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(-12,-13);ctx.lineTo(-6,-13);ctx.lineTo(6,0);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-3,1);ctx.lineTo(-10,11);ctx.lineTo(-5,11);ctx.lineTo(5,1);ctx.closePath();ctx.fill();
 ctx.beginPath();ctx.moveTo(-14,-1);ctx.lineTo(-21,-10);ctx.lineTo(-17,-10);ctx.lineTo(-10,-1);ctx.closePath();ctx.fill();
 ctx.fillStyle='#2c66e0';for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(-4+i*5,-1,1.4,0,7);ctx.fill()}ctx.restore()}
let last=performance.now(),nsWas=false,bootFramed=false;
function frame(now){window.__p2frame=now;if(!bootFramed){bootFramed=true;try{if(window.__p2boot)window.__p2boot.finish()}catch(e){}}requestAnimationFrame(frame); // ask for the next frame first, so one bad frame can never freeze the game
 const dt=Math.min(.05,(now-last)/1000);watch3d((now-last)/1000);last=now;if(shk>0)shk=Math.max(0,shk-dt);if(trans)updateTrans(dt);if(state==='play'||state==='won'||state==='lost')update(dt);else time+=dt;render();if(lv)updateBar();pregenTick(state==='trans'?6:state==='won'?8:4);if(state==='won'&&!preGen)prepNextBg()}
addEventListener('resize',()=>{layout()}); // resize re-layouts only; parked poses never re-settle
layout();init3d();updateBar();pregen(save.level||1);bootSet(96,'Ready');requestAnimationFrame(frame);
try{localStorage.setItem('parkle2.boot',JSON.stringify({build:__P2_BUILD,at:Date.now(),ok:1}))}catch(e){}
window.claude?.hot?.snapshot?.(()=>save);
// test hook for automated checks
window.__p2={set hold(v){hold3=v},get occ(){return occ},openSpots,laneMax,setSalt:(n,s)=>{SALT[n]=s;LVCACHE.delete(n)},setLSalt:(n,s)=>{LSALT[n]=s;LVCACHE.delete(n)},routeHits:(id,si)=>routeHits(buses[id],si),shapeMask,set g3(v){G3=v},get view(){return{s,ox}},get scene(){return scene},set scene(v){scene=v;wxInit();bg=null},genSteps,ringRoute,dubinsAll,arcFor,arcLabelFor,previewFor,feats,tierOf,get L(){return L},arrowTest:()=>({sweepHits,laneChain,hAng,busCenter,pathCheck,boardSize,drawnSize,drawnOBB,straightOBB,obbGap,settleJit,settleAllJit}),sbTest:()=>({SB,sbAuth,sbUpsert,sbList,submitLeader,boardOn,cloudPush,leaderSoon,playerCloudPut,playerCloudFind,playerCloudByDevice,adoptFound,freshAsk,fmtCode}),winTest:()=>({WIN_PHRASES,WIN_DESIGNS,pickWin}),pos(){const o=[];const rp=RP.length===NR?RP:rowPos();for(let i=0;i<ring.length;i++){const q=ring[i];if(!q)continue;const[x,y]=cellXY(rp,Math.floor(i/NLR),i%NLR);o.push([q,q.dx??x+(q.ox||0),q.dy??y+(q.oy||0)])}for(const F of feeders)for(const q of F.q)if(q.y>-16)o.push([q,q.x,q.y]);return o},get ringN(){return ringN},cellPos(i){const rp=RP.length===NR?RP:rowPos();return cellXY(rp,Math.floor(i/NLR),i%NLR)},set ringN(v){ringN=v},get NLR(){return NLR},get L(){return L},get FP(){return FP},get lv(){return lv},drain,canGo,beltCol,beltPos,get belt(){return belt},cellsOf,feats,get dep(){return dep},get camY(){return camY},get trans(){return trans},transition,genLevel,params,get state(){return state},get buses(){return buses},get ring(){return ring},get feeders(){return feeders},get slots(){return slots},get crowd(){return crowdLeft()},get NR(){return NR},startLevel,busTap:id=>busTap(buses[id]),pathCheck:b=>pathCheck(b,occ,lv.cols,lv.rows),canTap:b=>b.st==='belt'?beltVis(b)&&beltCol(occ,lv.cols,lv.rows,clamp(Math.round(b.x),0,lv.cols-VW))>=0:b.st==='lot'&&!(lv.split&&!partOpen&&b.part===2)&&!(b.lock>dep)&&canGo(b,occ,lv.cols,lv.rows)>=0,get lv(){return lv},get partOpen(){return partOpen},get gars(){return gars},get bars(){return bars},get err(){return window.__lastErr},freeSlot,planBay,bayFree,sendOff,tandemGo,checkEnd,lose,boost,pullTargets,pullCandidates,applyPull,get pullPick(){return pullPick},rescue,continueSpot,waveTick,get coins(){return save.coins},set coins(v){save.coins=v},get save(){return save},anaExport,anaStart,anaMove,anaBoost,anaEnd,anaMenu,openShop,shopAct,updateBar,get barKey(){return barKey},set barKey(v){barKey=v},buildSprites,drawBg,get mcard(){return $('mcard').innerHTML},get fx(){return fx},SYM,symOn,mergeSave,momInit,momNext,awardMomentum,pauseMomentum,claimMomentumChoice,routeStartFor,routeState,routeRewardFor,claimRouteReward,routeMenu,updateHomeProgress,districtStyleFor,forkInit,forkOffer,forkPendingForWin,chooseFork,destinationForLevel,FORK_QUEUE,FORK_BY_ID,forkMenu,roleTrim,landmarkSvg,landmarkHtml,chainNext,CHAIN_WINDOW,get chainN(){return chainN},departureJuice,resetChain,motionStill,smokeStyle,burstSmoke,SMOKE_LIFE,vehDrawSize,bgKey,OBJ_FAMILIES,OBJ_GROUPS,objectiveFacts,objectiveAvailable,objectiveChoiceFor,objectiveFor,objectiveSetStart,objInit,objectiveSetState,objectiveSetReward,objectiveHudText,objectiveChipText,objStart,get objRun(){return objRun},set objRun(v){objRun=v},objBlocked,objTap,objBooster,objReveal,objSend,objTandem,objSplitOpen,objBarrier,objBoard,objParked,objFullDeparture,objectiveEvaluate,awardObjective,objectiveWinHtml,relInit,relRecord,mastInit,masteryFor,masteryBest,masterySetState,masterySetReward,awardMastery,masteryWinHtml,reliefFails,reliefEligible,reliefOfferDue,reliefRecordFail,reliefRecordWin,reliefDismiss,reliefSnapshot,solveReliefHint,requestReliefHint,applyReliefBay,startScenic,startHintRetry,reliefMenu,losePanel,get reliefRun(){return reliefRun},set reliefRun(v){reliefRun=v},get mastRun(){return mastRun},set mastRun(v){mastRun=v},get cleanRun(){return cleanRun},set cleanRun(v){cleanRun=v},reqInit,REQ_CHARS,REQ_COLORS,reqPairStart,requestFor,ensureRequest,requestTaskFor,reqStart,reqBoard,reqSend,requestEvaluate,awardRequest,reqWinHtml,charAvatarSvg,reqCardHtml,reqHudText,reqChipText,masteryChipText,mastTap,mastBlocked,updateMasteryHud,updateReliefBtn,reliefShowing,staleDecision,hardRestart,recoverOverlay,checkUpdate,maybeSysSplash,maybeGoalSplash,entrySplashes,goalRowsHtml,cleanInit,awardClean,maybeBackupPrompt,backupPromptDue,maybeAskName,MECH_INTRO,mechIntroFor,maybeMechSplash,mechSeenInit,levelBrowserMenu,levelStateFor,levelGroupInfo,levelSearch,LEVEL_MAX,newsUnread,updateNewsBadge,whatsNew,holdSpeed,holdSpeedFor,resetHold,PPL_K,BOARD_K,CAR_K,regroupCrowd,crowdGather,crowdRuns,lineUp,crowdAdjacency,exitRoutePts,arcXY,arcProject,wrapArc,release,canBoard,wantsMore,sideRoom,grpFits,needColors,targetFor,mixLot,get jumpers(){return jumpers},get rush(){return rush},get RT(){return RT},get phi(){return phi},set rush(v){rush=v},buzz,HAPTICS,MB,decorateButtons,mbKeyFor,entryLane,updateCrowd,get holdStart(){return holdStart},set holdStart(v){holdStart=v},get hold3(){return hold3},get reqRun(){return reqRun},set reqRun(v){reqRun=v},win,bonusMultAt,bonusPending,bonusOffer,claimBonus,update,startEndless,endHud,endNewBest,endlessTick,endlessCheck,endOver,endParkOk,endDropTick,endDrawDrops,dropTick,dropDraw,dropPaint,dropQueue,campArrivalRoute,dropObstacles,dropPoseHit,dropPathClear,get DROPS(){return DROPS},DROP_STATS,endApplyFit,endFitValues,endObstacles,endPoseHit,endPathClear,endArrivalRoute,endDispatchRoute,arrivalPose,doorExit,get END(){return END},endInit,slotTap,pay,canPay,goHome,pauseMenu,leaderMenu,begin,requestReliefHint,reliefMenuAction,startHintRetry,get started(){return started},floorFor,floorPaints:()=>Object.keys(FLOOR_PAINTS).length,floorSubjects:()=>Object.keys(FLOOR_SUBJECTS),floorReady:()=>FLOOR_READY};
// ===== weather: drawn over the board in world space, so it scrolls with the ground between levels =====
let WX=[];
function bgKey(n){const d=districtStyleFor(n||(lv?lv.n:1)),a=arcLabelFor(n||(lv?lv.n:1));
 return (L.beach?'beach':scene.l)+'|'+L.nf+'|'+L.arch+'|'+(L.ovKey||0)+'|'+(d?(d.destination?d.destination.id:d.k):'-')+'|'+(a&&(a.role==='finale'||a.role==='gate')?'fin':'-')+'|'+cv.width+'x'+cv.height}
function wxInit(){WX=[];const w=scene.w,n=w==='rain'?90:w==='snow'?90:w==='leaves'?26:w==='petals'?30:0;
 for(let i=0;i<n;i++)WX.push({x:Math.random(),y:Math.random(),z:.6+Math.random()*.7,p:Math.random()*7,r:Math.random()*7,c:i%4})}
// the next level's scenery is painted ahead of time while the win screen is up, so the switch never waits on it
function prepNextBg(){if(nextBg||!nextScene||!lv||!bg||save.wx!==true)return;const s0=scene,lv0=lv;scene=nextScene;
 // paint with the next level number so district dressing matches on arrival
 try{lv={...lv0,n:lv0.n+1};const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;drawBg(c);c.key=bgKey(lv0.n+1);nextBg=c}finally{scene=s0;lv=lv0}}
function drawWeather(){const w=scene.w;if(!lv||save.wx!==true||w==='none')return;const xl=-ox/s,xr=400+ox/s,Wd=xr-xl,still=reduced||save.fx===false;
 if(w==='sun'){const p=.85+.15*Math.sin(time*.7),gr=ctx.createRadialGradient(xr-30,10,0,xr-30,10,260);if(!gr)return;gr.addColorStop(0,`rgba(255,244,190,${.38*p})`);gr.addColorStop(1,'rgba(255,244,190,0)');ctx.fillStyle=gr;ctx.fillRect(xl,0,Wd,LH*.6);return}
 if(w==='rain'){ctx.fillStyle='rgba(40,60,100,.13)';ctx.fillRect(xl,0,Wd,LH)}
 if(still||!WX.length)return;
 if(w==='rain'){ctx.strokeStyle='rgba(95,125,175,.55)';ctx.lineWidth=1.6;ctx.lineCap='round';ctx.beginPath();
  for(const d of WX){const v=520*d.z,y=((d.y*LH+time*v)%(LH+40))-20,x=xl+((d.x*Wd+y*.22)%Wd),ln=18*d.z;ctx.moveTo(x,y);ctx.lineTo(x-ln*.22,y-ln)}ctx.stroke();return}
 if(w==='snow'){ctx.fillStyle='rgba(255,255,255,.95)';ctx.strokeStyle='rgba(110,140,185,.5)';ctx.lineWidth=.9;ctx.beginPath();
  for(const d of WX){const y=((d.y*LH+time*26*d.z)%(LH+20))-10,x=xl+((d.x*Wd+Math.sin(time*.8+d.p)*12)%Wd+Wd)%Wd,r=1+2.4*d.z;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,7)}ctx.fill();ctx.stroke();return}
 const cols=w==='leaves'?['#d9622b','#e8932f','#c8442a','#f0b44a']:['#ff9cc6','#ffc2de','#fff0f6','#f58ab8'],sz=w==='leaves'?1:.75;
 for(const d of WX){const y=((d.y*LH+time*34*d.z)%(LH+30))-15,x=xl+((d.x*Wd+Math.sin(time*1.2+d.p)*26)%Wd+Wd)%Wd;ctx.save();ctx.translate(x,y);ctx.rotate(d.r+time*(1.4+d.z));ctx.scale(1,.55+.45*Math.sin(time*2.3+d.p));
  ctx.fillStyle=cols[d.c];ctx.beginPath();ctx.ellipse(0,0,4.6*sz*d.z+1.5,2.4*sz*d.z+.8,0,0,7);ctx.fill();ctx.restore()}}
}
</script>
</body>
</html>

