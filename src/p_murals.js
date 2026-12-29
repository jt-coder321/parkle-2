// ---------- block mural scene data (external module) ----------
// This file is the canonical source for FLOOR_MURALS, the per-block
// mural scene generators. build.py ships it as the sibling file
// murals.js, which index.html loads ahead of the game script, and
// inlines it into tests/game.js so the test harness is unchanged.
// Keeping the scenes out of index.html holds the game page under the
// push-size ceiling as more waves are wired (Dec 29, 2026).
// The Android app's built-in copy embeds only index.html, so murals.js
// can be ABSENT there: every reference to FLOOR_MURALS (and to the
// FLOOR_GRAFFITI table at the end of this file) in p_floor.js is
// guarded (typeof check) and the game falls back to the icon/filler
// floor art, exactly what un-muralled blocks paint today. Nothing in
// this file may be referenced unguarded from the game script.
// ---------- block murals (direction change, J, Dec 28, 2026) ----------
// One mural per 10-level block (block b = levels 10b+1 .. 10b+10, the
// Gate level is the block's 10th), themed on the block's route. A
// muralled block paints its scene on all 10 of its levels: the scene
// fills the lot rect (a scene needs the whole floor, not the centred
// square the icons use) with NO rotation or scale jitter (a scene sits
// still), under the same worn-paint treatment (66% alpha, speckle and
// scratch wear, cached background, drawn once at level load). The scene
// is painted COVER-FIT: scaled to fill the lot rect with the overflow
// cropped symmetrically, never stretched, so a wide, short gate lot
// cannot squash a portrait scene into a frieze (wave A note, Dec 28,
// 2026); on portrait lots this matches the approved L90 preview. Blocks
// without a mural keep the icon system exactly as before. Adding a
// mural is a data-only append: one builder entry in FLOOR_MURALS plus
// one line in FLOOR_MURAL_BLOCKS. Assignment is a pure function of the
// level number; no save fields, no mechanics interaction.
// The Splitworks mural (block 8, levels 81-90) is the piece J approved
// from the preview on Dec 28, 2026: a 1,467-element rail-yard scene,
// ported byte-identically from the approved preview module.
// Waves A-C (this PR) add the other 29 murals of levels 1-300, ported
// byte-identically from murals-wave-a/b/c.js. The same PR also fixes
// the mural clip in floorPaintBg to J's three rules of Dec 28, 2026:
// full fill of the whole lot rect (no inset band), cover-fit with no
// distortion, and no mural paint under the booster bar (bottom
// clamped to the visible board bottom, re-measured at paint time).
const FLOOR_MURALS=(function(){
 const M={};
 M.splitworks=(function(){
 //----------helpers----------
 function rng(seed){let t=seed>>>0;return()=>{t=(t*1664525+1013904223)>>>0;return t/4294967296;};}
 function polar(cx,cy,r,a){return[cx+r*Math.cos(a),cy+r*Math.sin(a)];}
 function gearD(cx,cy,rTip,rRoot,teeth,rot){
 const pitch=Math.PI*2/teeth;
 const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
 let d= '';
 for(let deg=0;deg<360;deg+=1){
 const th=deg*Math.PI/180+(rot||0),ph=((th%pitch)+pitch)%pitch/pitch;
 const dist=Math.abs(ph-0.5)*2;
 const r=rRoot+(rTip-rRoot)*(1-sstep(0.34,0.58,dist));
 const p=polar(cx,cy,r,th-Math.PI/2);
 d+=(deg===0? 'M' : 'L')+p[0].toFixed(1)+ ' ' +p[1].toFixed(1);
 }
 return d+ 'Z';
 }
 const R=rng(90210);
 const rr=(a,b)=>a+R()*(b-a);

 //----------palette(signal family:accent#d98a00,accent2#14666b)----------
 const INK= '#4a3418';//warm dark outline for yard objects
 const TEAL_D= '#0d4a50',TEAL= '#14666b',TEAL_L= '#1b7f86';
 const BRASS_0= '#f6cd7d',BRASS_1= '#e79a3c',BRASS_2= '#c06f1d',BRASS_INK= '#8f4f16';
 const RUST_0= '#d9754a',RUST_1= '#c65a35',RUST_2= '#a03e22',RUST_INK= '#6e2a14';
 const CREAM= '#fff6df';

 let S= '';
 const add=s=>{S+=s;};

 //=================SKY=================
 add('<rect x="0" y="0" width="800" height="490" fill="url(#sky)"/>');
 //sun+halo
 add('<circle cx="392" cy="238" r="150" fill="url(#sunGlow)"/>');
 add('<circle cx="392" cy="238" r="98" fill="#ffedb8"/>');
 add('<circle cx="392" cy="238" r="98" fill="none" stroke="#f6b352" stroke-width="7" opacity="0.55"/>');
 add('<circle cx="392" cy="238" r="80" fill="#fff6d8" opacity="0.7"/>');
 //clouds(flat-bottom puffs)
 function cloud(cx,cy,sc,op){
 let g= '<g fill="#fff3d0" opacity="' +op+ '">';
 const puffs=[[-70,6,42],[-34,-12,52],[14,-16,58],[58,-2,44],[88,10,30],[-2,10,62]];
 for(const p of puffs)g+= '<ellipse cx="' +(cx+p[0]*sc)+ '" cy="' +(cy+p[1]*sc)+ '" rx="' +p[2]*sc+ '" ry="' +p[2]*0.52*sc+ '"/>';
 g+= '<rect x="' +(cx-105*sc)+ '" y="' +cy+ '" width="' +210*sc+ '" height="' +14*sc+ '" rx="' +7*sc+ '"/></g>';
 return g;
 }
 add(cloud(140,128,0.82,0.85));
 add(cloud(648,92,0.66,0.8));
 add(cloud(700,205,0.5,0.65));
 add(cloud(96,262,0.55,0.6));
 //birds(simple double-arc silhouettes,no letters)
 function bird(x,y,sc,op){
 return '<path d="M' +(x-13*sc)+ ' ' +y+ ' Q' +(x-5*sc)+ ' ' +(y-9*sc)+ ' ' +x+ ' ' +y+
 ' Q' +(x+5*sc)+ ' ' +(y-9*sc)+ ' ' +(x+13*sc)+ ' ' +y+ '" fill="none" stroke="#7a4d16" stroke-width="' +(3*sc)+ '" stroke-linecap="round" opacity="' +op+ '"/>';
 }
 add(bird(150,168,1,0.55)+bird(196,140,0.7,0.45)+bird(628,150,0.85,0.5)+bird(676,122,0.6,0.4));

 //=================SKYLINE(silhouette band)=================
 const SIL= '#8a6238',SIL_D= '#75512c';
 //engine shed,left
 add('<g fill="' +SIL+ '">'
 + '<path d="M28 470 L28 372 L150 322 L272 372 L272 470 Z"/>'
 + '<path d="M14 378 L150 318 L286 378 L272 396 L150 344 L28 396 Z" fill="' +SIL_D+ '"/>'
 + '</g>');
 //shed arch doorway+windows
 add('<path d="M104 470 L104 408 A46 40 0 0 1 196 408 L196 470 Z" fill="#5d3f1f"/>');
 add('<path d="M116 470 L116 412 A34 30 0 0 1 184 412 L184 470 Z" fill="#46300f" opacity="0.85"/>');
 for(const wx of[52,226])add('<rect x="' +wx+ '" y="402" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
 //chimneys+smoke
 function chimney(x,top,w){
 let g= '<rect x="' +x+ '" y="' +top+ '" width="' +w+ '" height="' +(470-top)+ '" fill="' +SIL+ '"/>' +
 '<rect x="' +(x-4)+ '" y="' +(top-10)+ '" width="' +(w+8)+ '" height="14" rx="3" fill="' +SIL_D+ '"/>';
 let sx=x+w/2,sy=top-22;
 for(let i=0;i<6;i++){g+= '<circle cx="' +(sx+i*rr(-3,9)+i*5)+ '" cy="' +(sy-i*17)+ '" r="' +(7+i*2.6)+ '" fill="#fff3d0" opacity="' +(0.5-i*0.05)+ '"/>';}
 return g;
 }
 add(chimney(306,318,26));
 add(chimney(508,288,30));
 //water tower,right
 add('<g stroke="' +SIL_D+ '" stroke-width="7" stroke-linecap="round">'
 + '<path d="M600 470 L622 372"/><path d="M724 470 L702 372"/><path d="M628 470 L646 372"/><path d="M696 470 L678 372"/>'
 + '<path d="M606 428 L718 428" stroke-width="5"/><path d="M612 452 L712 380" stroke-width="4"/><path d="M712 452 L612 380" stroke-width="4"/></g>');
 add('<path d="M584 372 L584 316 Q584 300 600 300 L724 300 Q740 300 740 316 L740 372 Q662 388 584 372 Z" fill="' +SIL+ '"/>');
 add('<path d="M572 302 L662 258 L752 302 L736 312 L662 272 L588 312 Z" fill="' +SIL_D+ '"/>');
 add('<rect x="654" y="372" width="16" height="66" fill="' +SIL_D+ '"/>');
 add('<circle cx="662" cy="330" r="11" fill="#ffe9ae" opacity="0.9"/>');

 //=================GROUND=================
 add('<rect x="0" y="462" width="800" height="738" fill="url(#ground)"/>');
 //soft ground shading patches
 for(let i=0;i<26;i++){
 add('<ellipse cx="' +rr(20,780).toFixed(0)+ '" cy="' +rr(500,1180).toFixed(0)+ '" rx="' +rr(40,130).toFixed(0)+ '" ry="' +rr(10,30).toFixed(0)+ '" fill="#5d4630" opacity="' +rr(0.05,0.13).toFixed(2)+ '"/>');
 }

 //=================TRACKS=================
 const VP=[400,474];
 function track(bx,hw,n,seedSkip){
 let g= '';
 //ballast bed
 g+= '<path d="M' +(bx-hw*1.62)+ ' 1200 L' +(VP[0]-13)+ ' ' +VP[1]+ ' L' +(VP[0]+13)+ ' ' +VP[1]+ ' L' +(bx+hw*1.62)+ ' 1200 Z" fill="#7d6242"/>';
 g+= '<path d="M' +(bx-hw*1.4)+ ' 1200 L' +(VP[0]-9)+ ' ' +VP[1]+ ' L' +(VP[0]+9)+ ' ' +VP[1]+ ' L' +(bx+hw*1.4)+ ' 1200 Z" fill="#86694a"/>';
 //sleepers
 for(let i=0;i<n;i++){
 const t=Math.pow(i/n,1.32),y=1200-(1200-VP[1])*t;
 const x=bx+(VP[0]-bx)*t,halfW=hw*(1-t)+3,hgt=Math.max(2.4,15*(1-t)+2);
 const w=halfW*1.52;
 g+= '<rect x="' +(x-w).toFixed(1)+ '" y="' +(y-hgt/2).toFixed(1)+ '" width="' +(2*w).toFixed(1)+ '" height="' +hgt.toFixed(1)+ '" rx="' +(hgt*0.3).toFixed(1)+ '" fill="#6e4f30"/>';
 g+= '<rect x="' +(x-w).toFixed(1)+ '" y="' +(y-hgt/2).toFixed(1)+ '" width="' +(2*w).toFixed(1)+ '" height="' +(hgt*0.38).toFixed(1)+ '" rx="' +(hgt*0.3).toFixed(1)+ '" fill="#86643f" opacity="0.8"/>';
 }
 //rails(tapered quads)+top highlight
 for(const sgn of[-1,1]){
 const bxr=bx+sgn*hw,vxr=VP[0]+sgn*5;
 const wBot=8.5,wTop=1.6;
 g+= '<path d="M' +(bxr-wBot/2)+ ' 1200 L' +(bxr+wBot/2)+ ' 1200 L' +(vxr+wTop/2)+ ' ' +VP[1]+ ' L' +(vxr-wTop/2)+ ' ' +VP[1]+ ' Z" fill="#66757c"/>';
 g+= '<path d="M' +(bxr-wBot*0.22)+ ' 1200 L' +(bxr+wBot*0.1)+ ' 1200 L' +(vxr+wTop*0.1)+ ' ' +VP[1]+ ' L' +(vxr-wTop*0.22)+ ' ' +VP[1]+ ' Z" fill="#d7e3e8" opacity="0.85"/>';
 }
 return g;
 }
 add(track(52,74,15));
 add(track(748,74,15));
 add(track(400,92,17));
 //ballast speckle texture over the beds
 {
 let g= '';
 for(let i=0;i<750;i++){
 const y=500+Math.pow(R(),0.8)*690,x=rr(8,792);
 const cols=['#5d4630', '#a5875f', '#c2a878', '#4e3823'];
 g+= '<ellipse cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" rx="' +rr(1.6,5.2).toFixed(1)+ '" ry="' +rr(1,3).toFixed(1)+ '" fill="' +cols[(R()*4)|0]+ '" opacity="' +rr(0.25,0.5).toFixed(2)+ '"/>';
 }
 add(g);
 }
 //distant fence rows converging to VP(posts+one wire each side)
 for(const sgn of[-1,1]){
 let g= '',prev=null;
 for(let i=0;i<7;i++){
 const t=i/7,x=(sgn<0?18:782)+(VP[0]+sgn*30-(sgn<0?18:782))*t;
 const y=486+(VP[1]+4-486)*t+26*(1-t),h=34*(1-t)+7;
 g+= '<rect x="' +(x-2.5*(1-t)-1)+ '" y="' +(y-h)+ '" width="' +(5*(1-t)+2)+ '" height="' +h+ '" rx="2" fill="#5d3f1f"/>';
 if(prev)g+= '<path d="M' +prev[0]+ ' ' +(prev[1]-prev[2]*0.72)+ ' L' +x+ ' ' +(y-h*0.72)+ '" stroke="#5d3f1f" stroke-width="2.4" opacity="0.65"/>';
 prev=[x,y,h];
 }
 add(g);
 }
 //telegraph poles receding along the right track
 {
 let g= '';
 const poles=[[668,668,128],[572,556,88],[516,500,58]];
 let tops=[];
 for(const p of poles){
 const[x,y,h]=p,w=h*0.075;
 g+= '<rect x="' +(x-w/2)+ '" y="' +(y-h)+ '" width="' +w+ '" height="' +h+ '" rx="' +w*0.3+ '" fill="#5d3f1f"/>';
 g+= '<rect x="' +(x-h*0.30)+ '" y="' +(y-h+6)+ '" width="' +h*0.60+ '" height="' +(h*0.07)+ '" rx="3" fill="#5d3f1f"/>';
 g+= '<circle cx="' +(x-h*0.24)+ '" cy="' +(y-h+2)+ '" r="' +(h*0.035+1)+ '" fill="' +CREAM+ '"/>';
 g+= '<circle cx="' +(x+h*0.24)+ '" cy="' +(y-h+2)+ '" r="' +(h*0.035+1)+ '" fill="' +CREAM+ '"/>';
 tops.push([x-h*0.24,y-h+2],[x+h*0.24,y-h+2]);
 }
 for(let i=0;i+2<tops.length;i+=2){
 for(const k of[0,1]){
 const a=tops[i+k],b=tops[i+2+k];
 g+= '<path d="M' +a[0]+ ' ' +a[1]+ ' Q' +((a[0]+b[0])/2)+ ' ' +(Math.max(a[1],b[1])+13)+ ' ' +b[0]+ ' ' +b[1]+ '" fill="none" stroke="#46300f" stroke-width="2" opacity="0.5"/>';
 }
 }
 add(g);
 }

 //=================FREIGHT WAGON(left,behind loco)=================
 {
 let g= '<g>';
 g+= '<path d="M52 596 L232 584 L244 700 L64 712 Z" fill="url(#wagon)"/>';//body
 g+= '<path d="M40 592 Q146 552 252 580 L246 600 Q146 574 46 610 Z" fill="#7d5027"/>';//tarp roof
 for(let i=0;i<5;i++){const y=616+i*19;g+= '<path d="M58 ' +y+ ' L238 ' +(y-11)+ '" stroke="#5d3a1a" stroke-width="3" opacity="0.55"/>';}
 for(const x of[66,142,222])g+= '<path d="M' +x+ ' 592 L' +(x+8)+ ' 706" stroke="#5d3a1a" stroke-width="6" opacity="0.6"/>';
 g+= '<rect x="128" y="618" width="34" height="52" rx="4" fill="none" stroke="#5d3a1a" stroke-width="4" opacity="0.7"/>';
 g+= '<circle cx="96" cy="724" r="25" fill="#33393d"/><circle cx="96" cy="724" r="10" fill="#66757c"/><circle cx="200" cy="718" r="25" fill="#33393d"/><circle cx="200" cy="718" r="10" fill="#66757c"/>';
 g+= '<rect x="58" y="700" width="180" height="10" rx="4" fill="#46300f"/>';
 g+= '</g>';
 add(g);
 }

 //=================SIGNAL GANTRY=================
 {
 let g= '<g stroke="#3c4a50" stroke-linecap="round">';
 for(const px of[86,714]){
 g+= '<path d="M' +(px-13)+ ' 648 L' +(px-10)+ ' 448 M' +(px+13)+ ' 648 L' +(px+10)+ ' 448" stroke-width="8"/>';
 for(let i=0;i<5;i++){
 const y0=622-i*36,y1=y0-36;
 g+= '<path d="M' +(px-12+i*0.7)+ ' ' +y0+ ' L' +(px+12-i*0.7)+ ' ' +y1+ ' M' +(px+12-i*0.7)+ ' ' +y0+ ' L' +(px-12+i*0.7)+ ' ' +y1+ '" stroke-width="3.4" opacity="0.85"/>';
 }
 }
 g+= '<path d="M73 448 L727 448 M73 420 L727 420" stroke-width="8"/>';
 for(let x=92;x<720;x+=36)g+= '<path d="M' +x+ ' 448 L' +(x+34)+ ' 420" stroke-width="3.2" opacity="0.85"/>';
 g+= '<path d="M73 462 L727 462" stroke-width="4" opacity="0.7"/>';//walkway
 g+= '</g>';
 //signal heads:left green lit,centre+right red lit
 const heads=[[238, '#39d353',2],[400, '#e5484d',0],[562, '#e5484d',0]];
 for(const hd of heads){
 const[hx,lit,li]=hd;
 g+= '<rect x="' +(hx-4)+ '" y="448" width="8" height="16" fill="#3c4a50"/>';
 g+= '<rect x="' +(hx-17)+ '" y="462" width="34" height="70" rx="10" fill="#26333a" stroke="#141f24" stroke-width="3"/>';
 const lampCols=['#e5484d', '#f5b82e', '#39d353'];
 for(let i=0;i<3;i++){
 const cy=478+i*20;
 if(i===li)g+= '<circle cx="' +hx+ '" cy="' +cy+ '" r="13" fill="' +lampCols[i]+ '" opacity="0.28"/>';
 g+= '<circle cx="' +hx+ '" cy="' +cy+ '" r="6.4" fill="' +(i===li?lampCols[i]: '#10181c')+ '"/>';
 if(i===li)g+= '<circle cx="' +(hx-2)+ '" cy="' +(cy-2)+ '" r="2.1" fill="#ffffff" opacity="0.85"/>';
 }
 }
 add(g);
 }

 //=================SIGNAL BOX(right)=================
 {
 let g= '<g>';
 g+= '<rect x="600" y="756" width="164" height="14" rx="4" fill="#5d4630"/>';//base
 g+= '<rect x="606" y="668" width="152" height="92" fill="#e8cf9e"/>';//lower storey
 g+= '<rect x="606" y="668" width="152" height="92" fill="none" stroke="' +INK+ '" stroke-width="4"/>';
 for(let i=1;i<4;i++)g+= '<path d="M606 ' +(668+i*23)+ ' L758 ' +(668+i*23)+ '" stroke="#c8a468" stroke-width="2.4" opacity="0.6"/>';
 g+= '<rect x="596" y="576" width="172" height="98" fill="#f3e3bd" stroke="' +INK+ '" stroke-width="4"/>';//glazed upper
 g+= '<rect x="608" y="588" width="148" height="74" fill="url(#winGlow)"/>';
 for(let i=0;i<=4;i++)g+= '<rect x="' +(608+i*37)+ '" y="588" width="5" height="74" fill="' +TEAL+ '"/>';
 g+= '<rect x="608" y="620" width="148" height="5" fill="' +TEAL+ '"/>';
 //tiny lever silhouettes inside the glass
 for(let i=0;i<4;i++)g+= '<path d="M' +(626+i*30)+ ' 660 L' +(632+i*30)+ ' 632" stroke="#7a4d16" stroke-width="4" stroke-linecap="round"/><circle cx="' +(633+i*30)+ '" cy="630" r="4.4" fill="#b4482e"/>';
 g+= '<path d="M586 580 L682 540 L778 580 L764 596 L682 562 L600 596 Z" fill="' +TEAL+ '" stroke="' +TEAL_D+ '" stroke-width="4" stroke-linejoin="round"/>';//roof
 g+= '<rect x="672" y="520" width="20" height="30" rx="4" fill="' +TEAL_D+ '"/>';//chimney pot
 //gear emblem on the lower-storey wall,right of the door
 g+= '<path d="' +gearD(716,716,16,11.8,8,0.3)+ '" fill="url(#brass)" stroke="' +BRASS_INK+ '" stroke-width="3"/>';
 g+= '<circle cx="716" cy="716" r="5.2" fill="#e8cf9e" stroke="' +BRASS_INK+ '" stroke-width="2.4"/>';
 //door+lantern+steps(lower left of the box)
 g+= '<rect x="618" y="700" width="30" height="60" rx="4" fill="' +TEAL+ '" stroke="' +TEAL_D+ '" stroke-width="3"/>';
 g+= '<circle cx="642" cy="732" r="3" fill="' +BRASS_0+ '"/>';
 g+= '<circle cx="668" cy="706" r="17" fill="#ffd98a" opacity="0.3"/>';
 g+= '<rect x="660" y="696" width="16" height="21" rx="4" fill="#26333a"/><rect x="664" y="700" width="8" height="10" fill="#ffd98a"/>';
 g+= '<path d="M612 760 L652 760 L646 770 L618 770 Z" fill="#86643f"/>';
 //notice board on two posts,blank papers(no letters)
 g+= '<rect x="540" y="748" width="7" height="42" fill="#5d3f1f"/><rect x="578" y="748" width="7" height="42" fill="#5d3f1f"/>';
 g+= '<g transform="rotate(-2 560 742)"><rect x="528" y="700" width="66" height="50" rx="5" fill="#f8efdb" stroke="' +INK+ '" stroke-width="3.4"/>';
 g+= '<rect x="537" y="709" width="20" height="26" rx="2" fill="#ffffff" stroke="#cbb894" stroke-width="1.6"/>';
 g+= '<rect x="563" y="709" width="20" height="26" rx="2" fill="#fdf3da" stroke="#cbb894" stroke-width="1.6"/>';
 g+= '<rect x="550" y="716" width="7" height="7" rx="3.5" fill="' +RUST_1+ '"/></g>';
 g+= '</g>';
 add(g);
 }

 //=================LOCOMOTIVE(hero,front view)=================
 {
 let g= '<g>';
 //ground shadow
 g+= '<ellipse cx="400" cy="1006" rx="215" ry="30" fill="#3d2c16" opacity="0.30"/>';
 //side tanks
 for(const sgn of[-1,1]){
 const x=sgn<0?210:538;
 g+= '<rect x="' +x+ '" y="646" width="54" height="192" rx="12" fill="url(#teal)" stroke="' +TEAL_D+ '" stroke-width="5"/>';
 g+= '<rect x="' +(x+9)+ '" y="660" width="36" height="120" rx="8" fill="none" stroke="' +TEAL_D+ '" stroke-width="3" opacity="0.65"/>';
 for(let i=0;i<4;i++)g+= '<circle cx="' +(x+27)+ '" cy="' +(672+i*34)+ '" r="3" fill="' +TEAL_D+ '" opacity="0.8"/>';
 }
 //wheels peeking behind the pilot
 for(const wx of[272,528]){
 g+= '<circle cx="' +wx+ '" cy="958" r="60" fill="#2c3438" stroke="#171d20" stroke-width="5"/>';
 for(let i=0;i<8;i++){const p=polar(wx,958,50,i*Math.PI/4+0.2);g+= '<path d="M' +wx+ ' 958 L' +p[0].toFixed(1)+ ' ' +p[1].toFixed(1)+ '" stroke="#7e8c93" stroke-width="7"/>';}
 g+= '<circle cx="' +wx+ '" cy="958" r="15" fill="#66757c" stroke="#171d20" stroke-width="4"/>';
 }
 //chimney+dome(behind boiler face)
 g+= '<path d="M400 560 m-34 0 a34 30 0 0 1 68 0 Z" fill="url(#brass)" stroke="' +BRASS_INK+ '" stroke-width="4"/>';//dome
 g+= '<path d="M372 512 L428 512 L420 566 L380 566 Z" fill="#20565e" stroke="#0b3238" stroke-width="5" stroke-linejoin="round"/>';
 g+= '<ellipse cx="400" cy="510" rx="36" ry="10" fill="#2c6a72" stroke="#0b3238" stroke-width="4"/>';
 g+= '<ellipse cx="400" cy="508" rx="24" ry="6" fill="#10181c"/>';
 //boiler/smokebox front
 g+= '<circle cx="400" cy="716" r="136" fill="#2c4a52" stroke="#16323a" stroke-width="6"/>';
 g+= '<circle cx="400" cy="716" r="112" fill="url(#teal)"/>';
 g+= '<circle cx="400" cy="716" r="112" fill="none" stroke="' +TEAL_D+ '" stroke-width="5"/>';
 //door rivets
 for(let i=0;i<28;i++){const p=polar(400,716,122,i*Math.PI*2/28);g+= '<circle cx="' +p[0].toFixed(1)+ '" cy="' +p[1].toFixed(1)+ '" r="3.4" fill="#0b3238"/><circle cx="' +(p[0]-1).toFixed(1)+ '" cy="' +(p[1]-1).toFixed(1)+ '" r="1.2" fill="#9fd8dc" opacity="0.8"/>';}
 //door dart+spokes
 g+= '<circle cx="400" cy="716" r="21" fill="url(#brass)" stroke="' +BRASS_INK+ '" stroke-width="4"/>';
 for(let i=0;i<3;i++){const p=polar(400,716,44,i*Math.PI*2/3-Math.PI/2);g+= '<path d="M400 716 L' +p[0].toFixed(1)+ ' ' +p[1].toFixed(1)+ '" stroke="' +BRASS_1+ '" stroke-width="7" stroke-linecap="round"/>';}
 g+= '<circle cx="400" cy="716" r="9" fill="' +BRASS_2+ '" stroke="' +BRASS_INK+ '" stroke-width="3"/>';
 //hinges(right of door)
 for(const hy of[664,768])g+= '<rect x="496" y="' +hy+ '" width="26" height="15" rx="5" fill="#20565e" stroke="#0b3238" stroke-width="3.4"/>';
 //handrail across the door
 g+= '<path d="M302 716 L498 716" stroke="#d7e3e8" stroke-width="5" stroke-linecap="round" opacity="0.9"/>';
 for(const hx of[302,498])g+= '<circle cx="' +hx+ '" cy="716" r="6" fill="#9fb3ba" stroke="#0b3238" stroke-width="2.6"/>';
 //blank brass oval plate(no numbers,ever)
 g+= '<ellipse cx="400" cy="796" rx="31" ry="18" fill="url(#brass)" stroke="' +BRASS_INK+ '" stroke-width="3.6"/>';
 g+= '<ellipse cx="400" cy="796" rx="22" ry="11" fill="none" stroke="' +BRASS_INK+ '" stroke-width="2" opacity="0.7"/>';
 //headlamp on top of the smokebox
 g+= '<circle cx="400" cy="586" r="46" fill="#ffd98a" opacity="0.30"/>';
 g+= '<rect x="374" y="556" width="52" height="58" rx="10" fill="url(#brass)" stroke="' +BRASS_INK+ '" stroke-width="4.4"/>';
 g+= '<circle cx="400" cy="585" r="17" fill="url(#lampGlow)"/>';
 g+= '<circle cx="400" cy="585" r="17" fill="none" stroke="' +BRASS_INK+ '" stroke-width="3"/>';
 g+= '<circle cx="394" cy="579" r="5.4" fill="#ffffff" opacity="0.9"/>';
 g+= '<rect x="388" y="544" width="24" height="12" rx="5" fill="' +BRASS_2+ '" stroke="' +BRASS_INK+ '" stroke-width="3"/>';
 //running board+buffer beam
 g+= '<rect x="192" y="830" width="416" height="20" rx="6" fill="#37474e" stroke="#1d292e" stroke-width="4"/>';
 g+= '<rect x="206" y="850" width="388" height="42" rx="8" fill="url(#rust)" stroke="' +RUST_INK+ '" stroke-width="5"/>';
 for(const bx of[266,534]){
 g+= '<rect x="' +(bx-17)+ '" y="858" width="34" height="24" rx="5" fill="#26333a"/>';
 g+= '<circle cx="' +bx+ '" cy="870" r="16" fill="#8d9aa0" stroke="#26333a" stroke-width="4"/>';
 g+= '<circle cx="' +(bx-4)+ '" cy="865" r="5" fill="#e8f0f2"/>';
 }
 //small side lamps on the beam ends
 for(const lx of[212,588]){
 g+= '<rect x="' +(lx-10)+ '" y="838" width="20" height="24" rx="5" fill="url(#brass)" stroke="' +BRASS_INK+ '" stroke-width="3"/>';
 g+= '<circle cx="' +lx+ '" cy="850" r="5.6" fill="#fff3cf"/>';
 }
 //cowcatcher/pilot:frame+slats
 g+= '<path d="M246 892 L554 892 L406 1008 L394 1008 Z" fill="' +RUST_2+ '" opacity="0.28"/>';
 for(let i=0;i<=8;i++){
 const tx=262+i*34.5,bx2=400+(tx-400)*0.16;
 g+= '<path d="M' +tx+ ' 894 L' +bx2.toFixed(1)+ ' 1002" stroke="' +RUST_1+ '" stroke-width="11" stroke-linecap="round"/>';
 }
 g+= '<path d="M240 890 L560 890 L560 904 L240 904 Z" fill="' +RUST_1+ '"/>';
 g+= '<path d="M388 1000 L412 1000 L406 1014 L394 1014 Z" fill="' +RUST_INK+ '"/>';
 //cylinder steam wisps
 for(const sgn of[-1,1]){
 for(let i=0;i<4;i++)g+= '<circle cx="' +(400+sgn*(168+i*17))+ '" cy="' +(884+i*13)+ '" r="' +(9+i*3.4)+ '" fill="#ffffff" opacity="' +(0.5-i*0.09)+ '"/>';
 }
 //main steam plume from the chimney
 {
 const puffs=[[388,464,21,.78],[408,440,27,.72],[382,408,33,.66],[352,372,26,.6],[368,332,38,.52],[322,298,30,.45],[338,256,36,.37],[296,222,27,.3]];
 for(const p of puffs)g+= '<circle cx="' +p[0]+ '" cy="' +p[1]+ '" r="' +p[2]+ '" fill="#fffaf0" opacity="' +p[3]+ '"/>';
 }
 g+= '</g>';
 add(g);
 }

 //=================FOREGROUND=================
 {
 let g= '';
 //spare rail lying diagonally,bottom-left
 g+= '<path d="M18 1172 L306 1096 L312 1112 L24 1190 Z" fill="#66757c"/>';
 g+= '<path d="M22 1176 L308 1101" stroke="#d7e3e8" stroke-width="3.4" opacity="0.8"/>';
 for(const fx of[70,218]){
 g+= '<rect x="' +fx+ '" y="' +(1152-fx*0.09)+ '" width="34" height="17" rx="4" fill="#4c5a60" transform="rotate(-14 ' +fx+ ' 1155)"/>';
 for(const b of[[0,0],[22,-3]])g+= '<circle cx="' +(fx+7+b[0])+ '" cy="' +(1158-fx*0.09+b[1])+ '" r="3.2" fill="#26333a"/>';
 }
 //stacked spare sleepers,bottom-left
 for(let i=0;i<4;i++){
 const y=1012+i*27,x=38+(i%2)*14;
 g+= '<rect x="' +x+ '" y="' +y+ '" width="176" height="24" rx="5" fill="' +(i%2? '#77572f' : '#86643f')+ '" stroke="#543e20" stroke-width="3"/>';
 g+= '<ellipse cx="' +(x+164)+ '" cy="' +(y+12)+ '" rx="6" ry="8" fill="none" stroke="#543e20" stroke-width="2.2" opacity="0.7"/>';
 }
 //switch stand,right of the centre track
 g+= '<rect x="566" y="1052" width="34" height="18" rx="4" fill="#37474e"/>';
 g+= '<rect x="579" y="986" width="8" height="70" fill="#37474e"/>';
 g+= '<circle cx="583" cy="968" r="19" fill="' +CREAM+ '" stroke="#26333a" stroke-width="4"/>';
 g+= '<path d="M564 968 A19 19 0 0 1 602 968 Z" fill="#e5484d"/>';
 g+= '<circle cx="583" cy="968" r="4" fill="#26333a"/>';
 g+= '<path d="M583 986 L612 1032" stroke="#37474e" stroke-width="6" stroke-linecap="round"/>';
 g+= '<circle cx="614" cy="1036" r="7" fill="' +RUST_1+ '" stroke="' +RUST_INK+ '" stroke-width="3"/>';
 //crates+barrel+cat,bottom-right
 g+= '<rect x="636" y="1024" width="118" height="92" rx="6" fill="#a9743f" stroke="#5d3a1a" stroke-width="4"/>';
 g+= '<path d="M636 1070 L754 1070 M695 1024 L695 1116" stroke="#5d3a1a" stroke-width="3.4" opacity="0.65"/>';
 g+= '<path d="M642 1030 L748 1110 M748 1030 L642 1110" stroke="#5d3a1a" stroke-width="3" opacity="0.4"/>';
 g+= '<rect x="656" y="944" width="100" height="82" rx="6" fill="#b5854e" stroke="#5d3a1a" stroke-width="4"/>';
 g+= '<path d="M656 985 L756 985 M706 944 L706 1026" stroke="#5d3a1a" stroke-width="3.4" opacity="0.65"/>';
 //barrel
 g+= '<path d="M560 1046 Q548 1090 560 1134 L612 1134 Q624 1090 612 1046 Z" fill="#8a5a2e" stroke="#543e20" stroke-width="4"/>';
 for(const by of[1064,1090,1116])g+= '<path d="M' +(by===1090?550:554)+ ' ' +by+ ' L' +(by===1090?622:618)+ ' ' +by+ '" stroke="#3f2c12" stroke-width="5"/>';
 for(let i=0;i<4;i++)g+= '<path d="M' +(568+i*12)+ ' 1050 L' +(568+i*12)+ ' 1130" stroke="#543e20" stroke-width="2.2" opacity="0.55"/>';
 //the cat,asleep on the top crate
 g+= '<g fill="#33565e">'
 + '<ellipse cx="706" cy="934" rx="30" ry="13"/>'
 + '<circle cx="680" cy="926" r="12.5"/>'
 + '<path d="M671 918 L668 906 L679 913 Z"/><path d="M688 917 L692 906 L696 915 Z"/>'
 + '<path d="M734 938 Q752 934 748 920" fill="none" stroke="#33565e" stroke-width="6.5" stroke-linecap="round"/>'
 + '</g>';
 g+= '<path d="M674 926 Q679 929 684 926" fill="none" stroke="#12262b" stroke-width="2.2" stroke-linecap="round"/>';
 //scattered gears+bolts on the ballast
 g+= '<path d="' +gearD(298,1112,27,20,8,0.4)+ '" fill="url(#brass)" stroke="' +BRASS_INK+ '" stroke-width="3.6"/>';
 g+= '<circle cx="298" cy="1112" r="8.6" fill="#86643f" stroke="' +BRASS_INK+ '" stroke-width="3"/>';
 g+= '<path d="' +gearD(352,1140,17,12.5,8,0.9)+ '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3"/>';
 g+= '<circle cx="352" cy="1140" r="5.2" fill="#86643f" stroke="#4c5a60" stroke-width="2.4"/>';
 for(const b of[[392,1126],[420,1152],[262,1158]])g+= '<circle cx="' +b[0]+ '" cy="' +b[1]+ '" r="5.6" fill="#4c5a60"/><circle cx="' +b[0]+ '" cy="' +b[1]+ '" r="2.2" fill="#26333a"/>';
 //puddle with a sun glint,lower-left centre
 g+= '<ellipse cx="292" cy="1080" rx="72" ry="17" fill="#ffe1a0" opacity="0.30"/>';
 g+= '<ellipse cx="278" cy="1076" rx="38" ry="8" fill="#fff3cf" opacity="0.4"/>';
 add(g);
 }
 //grass tufts along the beds and around the yard furniture
 {
 let g= '<g stroke="#3e7d4c" stroke-linecap="round" fill="none">';
 const spots=[];
 for(let i=0;i<90&&spots.length<30;i++){
 const x=rr(16,784),y=rr(520,1180);
 if(x>190&&x<615&&y>500&&y<1030)continue;//keep the hero clear
 if(x>590&&x<790&&y>520&&y<800)continue;//keep the signal box clear
 if(x>30&&x<265&&y>545&&y<745)continue;//keep the wagon clear
 spots.push([x,y]);
 }
 for(const sp of spots){
 const[x,y]=sp,sc=rr(0.7,1.25);
 for(let b=-2;b<=2;b++)g+= '<path d="M' +x.toFixed(0)+ ' ' +y.toFixed(0)+ ' Q' +(x+b*5*sc).toFixed(0)+ ' ' +(y-9*sc).toFixed(0)+ ' ' +(x+b*8.5*sc).toFixed(0)+ ' ' +(y-15*sc).toFixed(0)+ '" stroke-width="' +(2.6*sc).toFixed(1)+ '" opacity="0.8"/>';
 }
 add(g+ '</g>');
 }
 //unify:soft top light+gentle vignette
 add('<rect x="0" y="0" width="800" height="1200" fill="url(#vig)"/>');

 const DEFS=
 '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">' +
 '<stop offset="0" stop-color="#ffe9ad"/><stop offset="0.55" stop-color="#f9c168"/><stop offset="1" stop-color="#f2a83e"/></linearGradient>' +
 '<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">' +
 '<stop offset="0" stop-color="#9a7c52"/><stop offset="0.4" stop-color="#86694a"/><stop offset="1" stop-color="#6b4f30"/></linearGradient>' +
 '<linearGradient id="teal" x1="0" y1="0" x2="0.35" y2="1">' +
 '<stop offset="0" stop-color="#2b9aa4"/><stop offset="0.55" stop-color="' +TEAL_L+ '"/><stop offset="1" stop-color="' +TEAL+ '"/></linearGradient>' +
 '<linearGradient id="brass" x1="0" y1="0" x2="0.45" y2="1">' +
 '<stop offset="0" stop-color="' +BRASS_0+ '"/><stop offset="0.55" stop-color="' +BRASS_1+ '"/><stop offset="1" stop-color="' +BRASS_2+ '"/></linearGradient>' +
 '<linearGradient id="rust" x1="0" y1="0" x2="0.3" y2="1">' +
 '<stop offset="0" stop-color="' +RUST_0+ '"/><stop offset="0.55" stop-color="' +RUST_1+ '"/><stop offset="1" stop-color="' +RUST_2+ '"/></linearGradient>' +
 '<linearGradient id="wagon" x1="0" y1="0" x2="0.25" y2="1">' +
 '<stop offset="0" stop-color="#bd8b52"/><stop offset="0.55" stop-color="#a9743f"/><stop offset="1" stop-color="#7d5027"/></linearGradient>' +
 '<linearGradient id="winGlow" x1="0" y1="0" x2="0" y2="1">' +
 '<stop offset="0" stop-color="#ffe9ae"/><stop offset="1" stop-color="#f5b82e"/></linearGradient>' +
 '<radialGradient id="sunGlow" cx="0.5" cy="0.5" r="0.5">' +
 '<stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
 '<radialGradient id="lampGlow" cx="0.42" cy="0.4" r="0.75">' +
 '<stop offset="0" stop-color="#fff8e2"/><stop offset="0.6" stop-color="#ffd98a"/><stop offset="1" stop-color="#f5a623"/></radialGradient>' +
 '<radialGradient id="vig" cx="0.5" cy="0.42" r="0.85">' +
 '<stop offset="0.62" stop-color="#3c2208" stop-opacity="0"/><stop offset="1" stop-color="#3c2208" stop-opacity="0.16"/></radialGradient>';

 const SVG= '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200">' +
 '<defs>' +DEFS+ '</defs>' +S+ '</svg>';
 
 return SVG;
 })();
(function(){
function rng(seed){let t=seed>>>0;return()=>{t=(t*1664525+1013904223)>>>0;return t/4294967296;};}
function polar(cx,cy,r,a){return[cx+r*Math.cos(a),cy+r*Math.sin(a)];}
function gearD(cx,cy,rTip,rRoot,teeth,rot){
const pitch=Math.PI*2/teeth;
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
let d= '';
for(let deg=0;deg<360;deg+=1){
const th=deg*Math.PI/180+(rot||0),ph=((th%pitch)+pitch)%pitch/pitch;
const dist=Math.abs(ph-0.5)*2;
const r=rRoot+(rTip-rRoot)*(1-sstep(0.34,0.58,dist));
const p=polar(cx,cy,r,th-Math.PI/2);
d+=(deg===0? 'M' : 'L')+p[0].toFixed(1)+ ' ' +p[1].toFixed(1);
}
return d+ 'Z';
}
function cloud(cx,cy,sc,op,fill){
let g= '<g fill="' +(fill|| '#ffffff')+ '" opacity="' +op+ '">';
const puffs=[[-70,6,42],[-34,-12,52],[14,-16,58],[58,-2,44],[88,10,30],[-2,10,62]];
for(const p of puffs)g+= '<ellipse cx="' +(cx+p[0]*sc)+ '" cy="' +(cy+p[1]*sc)+ '" rx="' +p[2]*sc+ '" ry="' +(p[2]*0.52*sc)+ '"/>';
g+= '<rect x="' +(cx-105*sc)+ '" y="' +cy+ '" width="' +210*sc+ '" height="' +14*sc+ '" rx="' +7*sc+ '"/></g>';
return g;
}
function bird(x,y,sc,op,col){
return '<path d="M' +(x-13*sc)+ ' ' +y+ ' Q' +(x-5*sc)+ ' ' +(y-9*sc)+ ' ' +x+ ' ' +y+
' Q' +(x+5*sc)+ ' ' +(y-9*sc)+ ' ' +(x+13*sc)+ ' ' +y+ '" fill="none" stroke="' +(col|| '#5a6b8c')+ '" stroke-width="' +(3*sc)+ '" stroke-linecap="round" opacity="' +op+ '"/>';
}
function speck(R,n,x0,x1,y0,y1,cols,r0,r1,o0,o1,pow){
let g= '';
for(let i=0;i<n;i++){
const y=y0+Math.pow(R(),pow||1)*(y1-y0),x=x0+R()*(x1-x0);
g+= '<ellipse cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" rx="' +(r0+R()*(r1-r0)).toFixed(1)+ '" ry="' +((r0+R()*(r1-r0))*0.6).toFixed(1)+ '" fill="' +cols[(R()*cols.length)|0]+ '" opacity="' +(o0+R()*(o1-o0)).toFixed(2)+ '"/>';
}
return g;
}
function cobbles(R,cx,y0,y1,hw0,hw1,cols,rows){
let g= '';
rows=rows||24;
for(let i=0;i<rows;i++){
const t=i/(rows-1),y=y0+(y1-y0)*Math.pow(t,1.25);
const hw=hw0+(hw1-hw0)*t,sh=7+21*t,sw=sh*(2.1+R()*0.5);
const n=Math.max(3,Math.round((2*hw)/(sw*0.92)));
for(let j=0;j<n;j++){
const x=cx-hw+(j+0.5+(i%2?0.24:-0.1))*(2*hw/n)+(R()-0.5)*3;
g+= '<ellipse cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" rx="' +(sw*0.46).toFixed(1)+ '" ry="' +(sh*0.42).toFixed(1)+ '" fill="' +cols[(R()*cols.length)|0]+ '" opacity="' +(0.5+R()*0.4).toFixed(2)+ '"/>';
}
}
return g;
}
function grass(R,n,avoid,col){
let g= '<g stroke="' +(col|| '#3e7d4c')+ '" stroke-linecap="round" fill="none">',placed=0,guard=0;
while(placed<n&&guard++<n*40){
const x=14+R()*772,y=480+R()*700;
if(avoid&&avoid.some(a=>x>a[0]&&x<a[2]&&y>a[1]&&y<a[3]))continue;
const sc=0.7+R()*0.55;
for(let b=-2;b<=2;b++)g+= '<path d="M' +x.toFixed(0)+ ' ' +y.toFixed(0)+ ' Q' +(x+b*5*sc).toFixed(0)+ ' ' +(y-9*sc).toFixed(0)+ ' ' +(x+b*8.5*sc).toFixed(0)+ ' ' +(y-15*sc).toFixed(0)+ '" stroke-width="' +(2.6*sc).toFixed(1)+ '" opacity="0.8"/>';
placed++;
}
return g+ '</g>';
}
function grad(id,stops,vert){
let s= '<linearGradient id="' +id+ '" x1="0" y1="0" x2="' +(vert?0:0.3)+ '" y2="1">';
for(const st of stops)s+= '<stop offset="' +st[0]+ '" stop-color="' +st[1]+ '"/>';
return s+ '</linearGradient>';
}
function rad(id,stops){
let s= '<radialGradient id="' +id+ '" cx="0.5" cy="0.5" r="0.5">';
for(const st of stops)s+= '<stop offset="' +st[0]+ '" stop-color="' +st[1]+ '" stop-opacity="' +st[2]+ '"/>';
return s+ '</radialGradient>';
}
const VIG= '<radialGradient id="vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1c08" stop-opacity="0"/><stop offset="1" stop-color="#2c1c08" stop-opacity="0.15"/></radialGradient>';
const VIGR= '<rect x="0" y="0" width="800" height="1200" fill="url(#vig)"/>';
const CREAM= '#fff6df';
function buildM1(){
const R=rng(11010),rr=(a,b)=>a+R()*(b-a);
const P= 'a1';
let S= '';const add=s=>{S+=s;};
const INK= '#54432a',WOOD= '#a9743f',WOOD_D= '#7d5027';
add('<rect x="0" y="0" width="800" height="430" fill="url(#' +P+ 'sky)"/>');
add('<circle cx="128" cy="118" r="104" fill="url(#' +P+ 'glow)"/>');
add('<circle cx="128" cy="118" r="60" fill="#fff3b0"/><circle cx="128" cy="118" r="60" fill="none" stroke="#f6c453" stroke-width="6" opacity="0.6"/>');
add(cloud(430,96,0.8,0.9)+cloud(668,150,0.62,0.8)+cloud(300,190,0.5,0.6));
add(bird(560,120,0.9,0.5, '#4a6b8a')+bird(610,96,0.65,0.4, '#4a6b8a'));
add('<path d="M648 218 Q600 300 560 372" fill="none" stroke="#8a6b4a" stroke-width="2.4" opacity="0.7"/>');
add('<path d="M648 168 L684 218 L648 268 L612 218 Z" fill="#e8572a"/><path d="M648 168 L684 218 L648 218 Z" fill="#f5b82e"/><path d="M648 218 L684 218 L648 268 Z" fill="#0e7c7b" opacity="0.85"/>');
for(let i=0;i<4;i++){const t=i/4,x=648-22*t-30*t*t,y=268+30*t;add('<path d="M' +x+ ' ' +y+ ' l-11 -6 l3 9 l-3 9 Z M' +x+ ' ' +y+ ' l11 -6 l-3 9 l3 9 Z" fill="' +(i%2? '#e8572a' : '#0e7c7b')+ '"/>');}
add('<rect x="0" y="400" width="800" height="800" fill="url(#' +P+ 'grn)"/>');
function house(x,y,w,h,wall,roof){
let g= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" fill="' +wall+ '" stroke="' +INK+ '" stroke-width="3.4"/>';
g+= '<path d="M' +(x-10)+ ' ' +y+ ' L' +(x+w/2)+ ' ' +(y-h*0.52)+ ' L' +(x+w+10)+ ' ' +y+ ' L' +(x+w-4)+ ' ' +(y+10)+ ' L' +(x+w/2)+ ' ' +(y-h*0.38)+ ' L' +(x+4)+ ' ' +(y+10)+ ' Z" fill="' +roof+ '"/>';
for(let r2=0;r2<3;r2++)for(let c2=0;c2<Math.floor(w/22);c2++)g+= '<path d="M' +(x+6+c2*22)+ ' ' +(y-6-r2*13)+ ' q11 9 22 0" fill="none" stroke="rgba(0,0,0,0.18)" stroke-width="3"/>';
g+= '<circle cx="' +(x+w*0.3)+ '" cy="' +(y+h*0.42)+ '" r="11" fill="#fff3cf" stroke="' +INK+ '" stroke-width="3"/>';
g+= '<rect x="' +(x+w*0.58)+ '" y="' +(y+h*0.3)+ '" width="' +w*0.24+ '" height="' +h*0.7+ '" rx="6" fill="' +WOOD+ '" stroke="' +INK+ '" stroke-width="3"/>';
g+= '<rect x="' +(x+w*0.68)+ '" y="' +(y-h*0.52)+ '" width="14" height="26" fill="#c2a878" stroke="' +INK+ '" stroke-width="2.6"/>';
return g;
}
add(house(18,402,108,96, '#ffe3ec', '#e8572a'));
add(house(668,396,116,104, '#e3f2ff', '#0e7c7b'));
add('<rect x="146" y="428" width="16" height="58" rx="6" fill="' +WOOD_D+ '"/>');
add('<circle cx="154" cy="392" r="46" fill="#57a85a"/><circle cx="118" cy="416" r="32" fill="#4c9a50"/><circle cx="192" cy="414" r="30" fill="#63b468"/>');
for(let i=0;i<7;i++)add('<circle cx="' +rr(118,192).toFixed(0)+ '" cy="' +rr(366,424).toFixed(0)+ '" r="5.4" fill="#e23b3b"/>');
for(const fx of[[8,492],[600,492]]){
let g= '<g fill="#fff6df" stroke="#cbb894" stroke-width="2">';
g+= '<rect x="' +fx[0]+ '" y="' +(fx[1]+14)+ '" width="192" height="7" rx="3"/><rect x="' +fx[0]+ '" y="' +(fx[1]+34)+ '" width="192" height="7" rx="3"/>';
for(let i=0;i<12;i++)g+= '<path d="M' +(fx[0]+4+i*16)+ ' ' +(fx[1]+48)+ ' L' +(fx[0]+4+i*16)+ ' ' +fx[1]+ ' L' +(fx[0]+11+i*16)+ ' ' +(fx[1]-8)+ ' L' +(fx[0]+18+i*16)+ ' ' +fx[1]+ ' L' +(fx[0]+18+i*16)+ ' ' +(fx[1]+48)+ ' Z"/>';
add(g+ '</g>');
}
add(cobbles(R,400,660,1180,150,396,['#d9c39a', '#cbb489', '#e6d3a8', '#bfa87c'],36));
add(speck(R,280,10,790,900,1190,['#8a6b4a', '#6e5638', '#a5875f'],1.6,4.6,0.10,0.22));
{
let g= '';
g+= '<rect x="196" y="452" width="408" height="330" fill="#fff1d6" stroke="' +INK+ '" stroke-width="5"/>';
for(let i=1;i<6;i++)g+= '<path d="M196 ' +(452+i*55)+ ' L604 ' +(452+i*55)+ '" stroke="#e3cf9f" stroke-width="3" opacity="0.7"/>';
g+= '<path d="M194 484 L400 356 L606 484 Z" fill="#fff1d6"/>';
g+= '<path d="M168 458 L400 356 L632 458 L606 484 L400 388 L194 484 Z" fill="#e8572a" stroke="#b23c14" stroke-width="4" stroke-linejoin="round"/>';
for(let r2=0;r2<5;r2++){const y=452-r2*17,inset=26+r2*40;for(let x=196+inset;x<604-inset;x+=30)g+= '<path d="M' +x+ ' ' +y+ ' q15 11 30 0" fill="none" stroke="rgba(120,40,10,0.35)" stroke-width="4"/>';}
g+= '<rect x="382" y="330" width="36" height="34" rx="5" fill="#c2a878" stroke="' +INK+ '" stroke-width="3"/>';
g+= '<rect x="316" y="470" width="168" height="40" rx="12" fill="#0e7c7b" stroke="#0a5a59" stroke-width="4"/>';
g+= '<circle cx="340" cy="490" r="9" fill="#f5b82e"/><circle cx="460" cy="490" r="9" fill="#f5b82e"/>';
g+= '<path d="' +gearD(400,490,13,9.6,8,0.3)+ '" fill="#ffd98a"/>';
g+= '<rect x="288" y="528" width="224" height="254" fill="#4a3826"/>';
g+= '<rect x="288" y="528" width="224" height="254" fill="none" stroke="' +INK+ '" stroke-width="5"/>';
g+= '<path d="M288 528 L238 566 L238 782 L288 782 Z" fill="#c65a35" stroke="' +INK+ '" stroke-width="4" stroke-linejoin="round"/>';
g+= '<path d="M512 528 L562 566 L562 782 L512 782 Z" fill="#c65a35" stroke="' +INK+ '" stroke-width="4" stroke-linejoin="round"/>';
for(const dx of[252,528])for(let i=0;i<3;i++)g+= '<rect x="' +dx+ '" y="' +(590+i*58)+ '" width="20" height="40" rx="4" fill="#a03e22" opacity="0.65"/>';
g+= '<circle cx="330" cy="580" r="13" fill="#2e2013"/><rect x="452" y="556" width="10" height="42" rx="4" fill="#2e2013"/><path d="M470 556 l14 0 l0 30 l-14 0 Z" fill="#2e2013"/>';
g+= '<ellipse cx="400" cy="776" rx="118" ry="16" fill="#2e2013" opacity="0.35"/>';
g+= '<path d="M306 782 L306 690 Q306 640 356 628 L444 628 Q494 640 494 690 L494 782 Z" fill="url(#' +P+ 'car)"/>';
g+= '<path d="M322 668 Q326 640 356 636 L444 636 Q474 640 478 668 Q400 652 322 668 Z" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3"/>';
g+= '<rect x="394" y="640" width="12" height="22" fill="#7fb6c9"/>';
for(const hx of[332,468]){
g+= '<circle cx="' +hx+ '" cy="712" r="24" fill="#ffd98a" opacity="0.35"/>';
g+= '<circle cx="' +hx+ '" cy="712" r="16" fill="#fff3cf" stroke="#c98a12" stroke-width="4"/>';
g+= '<circle cx="' +(hx-4)+ '" cy="707" r="5" fill="#ffffff"/>';
}
g+= '<rect x="362" y="700" width="76" height="26" rx="10" fill="#8d2f24"/>';
for(let i=0;i<5;i++)g+= '<rect x="' +(370+i*13)+ '" y="705" width="6" height="16" rx="3" fill="#d9d9d9" opacity="0.8"/>';
g+= '<rect x="300" y="756" width="200" height="18" rx="9" fill="#e8e8e8" stroke="#9aa4a8" stroke-width="3"/>';
g+= '<rect x="352" y="730" width="96" height="24" rx="8" fill="#fff6df" stroke="#c98a12" stroke-width="3"/>';
for(const wx of[228,540]){
g+= '<rect x="' +wx+ '" y="540" width="34" height="44" rx="6" fill="#bfe8f5" stroke="' +INK+ '" stroke-width="3.4"/>';
g+= '<path d="M' +wx+ ' 562 L' +(wx+34)+ ' 562 M' +(wx+17)+ ' 540 L' +(wx+17)+ ' 584" stroke="' +INK+ '" stroke-width="2.6"/>';
g+= '<rect x="' +(wx-3)+ '" y="586" width="40" height="12" rx="5" fill="' +WOOD+ '"/>';
for(let i=0;i<4;i++)g+= '<circle cx="' +(wx+4+i*9)+ '" cy="584" r="4.4" fill="' +(i%2? '#e8572a' : '#f06ba8')+ '"/>';
}
add(g);
}
for(let i=0;i<3;i++){
const y=884-i*44;
add('<circle cx="668" cy="' +y+ '" r="40" fill="#33393d"/><circle cx="668" cy="' +y+ '" r="21" fill="#86694a"/><circle cx="668" cy="' +y+ '" r="40" fill="none" stroke="#171d20" stroke-width="4"/>');
for(let k=0;k<8;k++){const p=polar(668,y,33,k*Math.PI/4+i);add('<path d="M' +p[0].toFixed(0)+ ' ' +p[1].toFixed(0)+ ' l' +(k%2?5:-5)+ ' 4" stroke="#4c5a60" stroke-width="4" stroke-linecap="round"/>');}
}
add('<g><rect x="66" y="930" width="128" height="74" rx="10" fill="#e23b3b" stroke="#8d2f24" stroke-width="4"/>'
+ '<rect x="66" y="930" width="128" height="20" rx="9" fill="#c22e2e"/>'
+ '<path d="M104 930 v-14 a26 14 0 0 1 52 0 v14" fill="none" stroke="#8d2f24" stroke-width="7"/>'
+ '<rect x="118" y="956" width="24" height="16" rx="4" fill="#ffd98a" stroke="#c98a12" stroke-width="3"/>'
+ '<path d="M84 906 l30 22 M96 900 a13 13 0 1 0 12 18 l-8 -12 Z" fill="#8d9aa0" stroke="#4c5a60" stroke-width="3"/></g>');
add('<path d="M566 1004 L586 932 L606 1004 Z" fill="#e8572a"/><rect x="574" y="962" width="24" height="12" fill="#fff6df"/><rect x="556" y="1002" width="60" height="12" rx="5" fill="#c65a35"/>');
for(const pw of[[238,872,0],[586,838,1]]){
add('<path d="M' +pw[0]+ ' ' +pw[1]+ ' L' +pw[0]+ ' ' +(pw[1]+66)+ '" stroke="' +WOOD_D+ '" stroke-width="5" stroke-linecap="round"/>');
for(let i=0;i<4;i++){const p=polar(pw[0],pw[1],21,i*Math.PI/2+0.5);add('<path d="M' +pw[0]+ ' ' +pw[1]+ ' L' +p[0].toFixed(0)+ ' ' +p[1].toFixed(0)+ ' L' +(pw[0]+(p[1]-pw[1])*0.6).toFixed(0)+ ' ' +(pw[1]-(p[0]-pw[0])*0.6).toFixed(0)+ ' Z" fill="' +(i%2? '#f06ba8' : '#f5b82e')+ '"/>');}
add('<circle cx="' +pw[0]+ '" cy="' +pw[1]+ '" r="5" fill="#fff6df" stroke="' +INK+ '" stroke-width="2.4"/>');
}
for(const b of[[300,1052, '#0e7c7b'],[356,1066, '#f5b82e'],[330,1014, '#e8572a']]){
add('<g transform="rotate(' +rr(-9,9).toFixed(0)+ ' ' +b[0]+ ' ' +b[1]+ ')"><rect x="' +(b[0]-26)+ '" y="' +(b[1]-26)+ '" width="52" height="52" rx="9" fill="' +b[2]+ '"/><rect x="' +(b[0]-15)+ '" y="' +(b[1]-15)+ '" width="30" height="30" rx="6" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="4"/></g>');
}
add('<circle cx="486" cy="1064" r="27" fill="#f06ba8"/><path d="M462 1052 Q486 1076 510 1052 M470 1044 Q486 1028 502 1044" fill="none" stroke="#fff6df" stroke-width="5"/>');
add('<ellipse cx="560" cy="1112" rx="66" ry="14" fill="#bfe8f5" opacity="0.5"/><ellipse cx="540" cy="1108" rx="30" ry="6" fill="#ffffff" opacity="0.55"/>');
add(speck(R,70,8,182,470,1190,['#f06ba8', '#f5b82e', '#ffffff', '#e8572a'],2.2,4.4,0.5,0.95));
add(speck(R,70,618,792,470,1190,['#f06ba8', '#f5b82e', '#ffffff', '#e8572a'],2.2,4.4,0.5,0.95));
add(speck(R,120,8,792,806,1190,['#f06ba8', '#f5b82e', '#ffffff', '#e8572a'],2.2,4.4,0.5,0.95));
add(grass(R,40,[[180,430,620,800],[620,800,720,960],[40,900,220,1030]]));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#8fd0f5'],[0.6, '#c4ecff'],[1, '#eafaff']])+
grad(P+ 'grn',[[0, '#79c25e'],[0.5, '#5da84c'],[1, '#478a3c']])+
grad(P+ 'car',[[0, '#f0684e'],[0.55, '#e23b3b'],[1, '#b02a28']])+
rad(P+ 'glow',[[0, '#fff3cf',0.9],[1, '#fff3cf',0]])+VIG;
return{defs,body:S};
}
function buildM2(){
const R=rng(22020),rr=(a,b)=>a+R()*(b-a);
const P= 'a2';
let S= '';const add=s=>{S+=s;};
const INK= '#54432a';
add('<rect x="0" y="0" width="800" height="420" fill="url(#' +P+ 'sky)"/>');
add('<circle cx="688" cy="104" r="88" fill="url(#' +P+ 'glow)"/><circle cx="688" cy="104" r="50" fill="#fff3b0"/><circle cx="688" cy="104" r="50" fill="none" stroke="#f6c453" stroke-width="5" opacity="0.6"/>');
add(cloud(180,110,0.75,0.9)+cloud(430,76,0.55,0.75));
const flagCols=['#e8572a', '#f5b82e', '#0e7c7b', '#f06ba8', '#1673b8'];
function bunt(x0,y0,x1,y1,sag,n,sc){
let g= '<path d="M' +x0+ ' ' +y0+ ' Q' +((x0+x1)/2)+ ' ' +(Math.max(y0,y1)+sag)+ ' ' +x1+ ' ' +y1+ '" fill="none" stroke="#8a6b4a" stroke-width="3"/>';
for(let i=1;i<n;i++){
const t=i/n,x=(1-t)*(1-t)*x0+2*(1-t)*t*((x0+x1)/2)+t*t*x1;
const y=(1-t)*(1-t)*y0+2*(1-t)*t*(Math.max(y0,y1)+sag)+t*t*y1;
g+= '<path d="M' +(x-11*sc)+ ' ' +y+ ' L' +(x+11*sc)+ ' ' +y+ ' L' +x+ ' ' +(y+26*sc)+ ' Z" fill="' +flagCols[i%5]+ '"/>';
}
return g;
}
add(bunt(-10,150,810,120,90,17,1)+bunt(-10,250,810,214,100,17,0.9)+bunt(60,330,740,306,70,13,0.75));
{
let g= '';
for(let i=0;i<210;i++)g+= '<rect x="' +rr(6,790).toFixed(0)+ '" y="' +rr(30,400).toFixed(0)+ '" width="' +rr(5,9).toFixed(0)+ '" height="' +rr(2.4,4).toFixed(1)+ '" rx="1.6" fill="' +flagCols[(R()*5)|0]+ '" opacity="' +rr(0.5,0.9).toFixed(2)+ '" transform="rotate(' +rr(0,180).toFixed(0)+ ' 400 200)"/>';
add(g);
}
add('<rect x="0" y="392" width="800" height="808" fill="url(#' +P+ 'grn)"/>');
for(const h of[[30,356, '#e8572a'],[150,368, '#0e7c7b'],[560,362, '#f5b82e'],[676,352, '#7a3b8f']]){
add('<rect x="' +h[0]+ '" y="' +h[1]+ '" width="96" height="52" fill="#fff1d6"/><path d="M' +(h[0]-8)+ ' ' +h[1]+ ' L' +(h[0]+48)+ ' ' +(h[1]-40)+ ' L' +(h[0]+104)+ ' ' +h[1]+ ' Z" fill="' +h[2]+ '"/>');
add('<circle cx="' +(h[0]+30)+ '" cy="' +(h[1]+24)+ '" r="9" fill="#bfe8f5"/><rect x="' +(h[0]+58)+ '" y="' +(h[1]+14)+ '" width="20" height="38" rx="4" fill="#a9743f"/>');
}
add('<ellipse cx="130" cy="880" rx="142" ry="330" fill="#cbb489" opacity="0.3"/><ellipse cx="672" cy="880" rx="142" ry="330" fill="#cbb489" opacity="0.3"/>');
add(cobbles(R,130,560,1180,60,130,['#d9c39a', '#cbb489', '#e6d3a8'],30));
add(cobbles(R,672,560,1180,60,130,['#d9c39a', '#cbb489', '#e6d3a8'],30));
add('<path d="M330 470 L470 470 L640 1200 L160 1200 Z" fill="#8d8578"/>');
add('<path d="M344 470 L456 470 L610 1200 L190 1200 Z" fill="#9a9184"/>');
for(let i=0;i<9;i++){const t=Math.pow(i/9,1.4),y=500+t*660,w=7+t*30,x=400+(R()-0.5)*4;add('<rect x="' +(x-w/2)+ '" y="' +y+ '" width="' +w+ '" height="' +(10+t*44)+ '" rx="4" fill="#fff6df" opacity="0.85"/>');}
add('<path d="M400 986 l17 35 39 5 -28 27 7 39 -35 -19 -35 19 7 -39 -28 -27 39 -5 Z" fill="#f5b82e" opacity="0.55"/>');
{
let g= '<g>';
g+= '<ellipse cx="400" cy="952" rx="330" ry="26" fill="#3a2c18" opacity="0.28"/>';
g+= '<path d="M96 856 L118 776 Q124 748 158 744 L640 744 Q676 748 686 782 L706 856 Q710 884 682 888 L120 888 Q92 884 96 856 Z" fill="url(#' +P+ 'limo)"/>';
g+= '<path d="M150 748 Q400 716 652 748 L646 768 Q400 740 156 768 Z" fill="#fff6df" opacity="0.8"/>';
for(let i=0;i<6;i++){const x=176+i*76;g+= '<rect x="' +x+ '" y="772" width="56" height="46" rx="14" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3.4"/><circle cx="' +(x+28)+ '" cy="795" r="10" fill="#eafaff" opacity="0.7"/>';}
g+= '<path d="M104 838 L698 838" stroke="#c98a12" stroke-width="6" opacity="0.85"/>';
g+= '<circle cx="112" cy="812" r="13" fill="#fff3cf" stroke="#c98a12" stroke-width="3.4"/>';
for(const wx of[196,606]){
g+= '<circle cx="' +wx+ '" cy="892" r="47" fill="#26292c"/><circle cx="' +wx+ '" cy="892" r="31" fill="#f3ead2"/><circle cx="' +wx+ '" cy="892" r="15" fill="#c98a12"/>';
for(let k=0;k<6;k++){const p=polar(wx,892,24,k*Math.PI/3+0.3);g+= '<path d="M' +wx+ ' 892 L' +p[0].toFixed(0)+ ' ' +p[1].toFixed(0)+ '" stroke="#8d9aa0" stroke-width="5"/>';}
}
g+= '<path d="M690 744 L690 692" stroke="#8a6b4a" stroke-width="4"/><path d="M690 692 L724 702 L690 714 Z" fill="#e8572a"/>';
for(let i=0;i<5;i++){const bx=66+(i%3)*16,by=700-((i/3)|0)*34-(i%2)*10;g+= '<path d="M96 770 Q' +bx+ ' ' +(by+30)+ ' ' +bx+ ' ' +(by+16)+ '" fill="none" stroke="#8a6b4a" stroke-width="2"/><ellipse cx="' +bx+ '" cy="' +by+ '" rx="17" ry="21" fill="' +flagCols[i%5]+ '"/><path d="M' +bx+ ' ' +(by+21)+ ' l-4 7 l8 0 Z" fill="' +flagCols[i%5]+ '"/>';}
g+= '</g>';
add(g);
}
add('<g><rect x="556" y="486" width="168" height="96" rx="16" fill="#f5b82e" stroke="#c98a12" stroke-width="4"/>'
+ '<rect x="570" y="500" width="64" height="36" rx="8" fill="#bfe8f5"/><rect x="644" y="500" width="64" height="36" rx="8" fill="#bfe8f5"/>'
+ '<rect x="570" y="546" width="140" height="12" rx="6" fill="#fff6df"/>'
+ '<circle cx="592" cy="586" r="17" fill="#26292c"/><circle cx="688" cy="586" r="17" fill="#26292c"/>'
+ '<circle cx="592" cy="586" r="7" fill="#c98a12"/><circle cx="688" cy="586" r="7" fill="#c98a12"/></g>');
const skin=['#f6c89f', '#c98d64', '#8a5a3b', '#ffe0bd'];
for(let i=0;i<15;i++){
const left=i%2===0,x=left?rr(36,196):rr(604,764),y=rr(620,1120),c=flagCols[(R()*5)|0];
if(x>80&&x<720&&y>690&&y<965)continue;
let p= '<circle cx="' +x.toFixed(0)+ '" cy="' +(y-34).toFixed(0)+ '" r="13" fill="' +skin[(R()*4)|0]+ '"/>';
p+= '<path d="M' +(x-15).toFixed(0)+ ' ' +(y+22).toFixed(0)+ ' L' +(x-11).toFixed(0)+ ' ' +(y-20).toFixed(0)+ ' Q' +x.toFixed(0)+ ' ' +(y-30).toFixed(0)+ ' ' +(x+11).toFixed(0)+ ' ' +(y-20).toFixed(0)+ ' L' +(x+15).toFixed(0)+ ' ' +(y+22).toFixed(0)+ ' Z" fill="' +c+ '"/>';
if(R()<0.4){p+= '<path d="M' +(x+14).toFixed(0)+ ' ' +(y-8).toFixed(0)+ ' Q' +(x+30).toFixed(0)+ ' ' +(y-44).toFixed(0)+ ' ' +(x+26).toFixed(0)+ ' ' +(y-62).toFixed(0)+ '" fill="none" stroke="#8a6b4a" stroke-width="1.8"/><ellipse cx="' +(x+26).toFixed(0)+ '" cy="' +(y-76).toFixed(0)+ '" rx="11" ry="14" fill="' +flagCols[(R()*5)|0]+ '"/>';}
add(p);
}
add('<g stroke="#37474e" stroke-width="6" stroke-linecap="round"><path d="M120 1086 L96 1150 M120 1086 L146 1150 M120 1086 L120 1154"/></g>'
+ '<rect x="88" y="1032" width="64" height="46" rx="9" fill="#37474e"/><circle cx="128" cy="1055" r="14" fill="#bfe8f5" stroke="#141f24" stroke-width="4"/>'
+ '<path d="M96 1020 l10 12 M164 1020 l-10 12 M120 1008 l0 14" stroke="#f5b82e" stroke-width="5" stroke-linecap="round"/>');
add('<g><rect x="636" y="1064" width="118" height="66" rx="10" fill="#7a3b8f"/><rect x="636" y="1090" width="118" height="10" fill="#5d2a6e"/>'
+ '<rect x="652" y="1006" width="96" height="58" rx="9" fill="#0e7c7b"/><rect x="652" y="1028" width="96" height="9" fill="#0a5a59"/>'
+ '<path d="M688 1006 v-12 a12 10 0 0 1 24 0 v12" fill="none" stroke="#8d9aa0" stroke-width="6"/><rect x="684" y="1002" width="32" height="28" rx="6" fill="#c98a12"/><circle cx="700" cy="1014" r="4.6" fill="#54432a"/></g>');
add(speck(R,590,10,790,560,1190,flagCols,2,5,0.35,0.8));
add(grass(R,26,[[300,460,660,1200],[60,720,740,980]]));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#a5dcf7'],[0.6, '#d2f0ff'],[1, '#eefbff']])+
grad(P+ 'grn',[[0, '#79c25e'],[0.5, '#5da84c'],[1, '#478a3c']])+
grad(P+ 'limo',[[0, '#fdf3f7'],[0.5, '#f6cfdd'],[1, '#eda8c2']])+
rad(P+ 'glow',[[0, '#fff3cf',0.9],[1, '#fff3cf',0]])+VIG;
return{defs,body:S};
}
function buildM3(){
const R=rng(33030),rr=(a,b)=>a+R()*(b-a);
const P= 'a3';
let S= '';const add=s=>{S+=s;};
const INK= '#2c1c34';
const PAINTS=['#e23b3b', '#f5b82e', '#0e7c7b', '#1673b8', '#f06ba8', '#57a85a'];
add('<rect x="0" y="0" width="800" height="440" fill="url(#' +P+ 'sky)"/>');
add(speck(R,230,6,794,16,350,['#ffffff', '#ffe9ae', '#d9c8ff'],1,2.6,0.35,0.95));
add('<circle cx="648" cy="128" r="46" fill="#fdf3d0"/><circle cx="630" cy="114" r="40" fill="#4a2c60"/>');
add('<path d="M120 108 q10 -14 22 -4 q12 -12 24 -2 q4 10 -4 16 q-20 10 -38 2 q-8 -6 -4 -12 Z" fill="#241631"/>');
add('<circle cx="143" cy="110" r="6" fill="#241631"/><path d="M134 102 l-3 -8 l7 4 Z M152 102 l3 -8 l-7 4 Z" fill="#241631"/>');
add(cloud(240,150,0.7,0.35, '#8a5a8c')+cloud(520,210,0.55,0.3, '#8a5a8c'));
add('<rect x="0" y="392" width="800" height="90" fill="#33203f"/>');
for(const h of[[16,340,120],[150,322,96],[560,330,110],[684,344,100]]){
add('<path d="M' +h[0]+ ' 400 L' +h[0]+ ' ' +(h[1]+30)+ ' L' +(h[0]+h[2]/2)+ ' ' +h[1]+ ' L' +(h[0]+h[2])+ ' ' +(h[1]+30)+ ' L' +(h[0]+h[2])+ ' 400 Z" fill="#3d2549"/>');
for(let i=0;i<3;i++)add('<rect x="' +(h[0]+16+i*34)+ '" y="' +(h[1]+44)+ '" width="13" height="17" rx="3" fill="#ffd98a" opacity="' +rr(0.55,0.95).toFixed(2)+ '"/>');
}
add('<rect x="0" y="440" width="800" height="760" fill="url(#' +P+ 'grn)"/>');
add(cobbles(R,400,620,1180,170,398,['#5d4660', '#4e3a52', '#6e5570', '#43304a'],30));
{
let g= '';
g+= '<rect x="238" y="430" width="324" height="212" fill="#4a2c48"/>';
g+= '<path d="M214 436 L400 348 L586 436 L562 462 L400 380 L238 462 Z" fill="#5d2a4e"/>';
g+= '<rect x="300" y="478" width="200" height="164" fill="#f5b82e" opacity="0.92"/>';
g+= '<rect x="300" y="478" width="200" height="164" fill="url(#' +P+ 'lit)"/>';
g+= '<path d="M300 478 L272 506 L272 642 L300 642 Z M500 478 L528 506 L528 642 L500 642 Z" fill="#6e3a6e"/>';
for(const bx of[348,400,452]){g+= '<path d="M' +bx+ ' 478 L' +bx+ ' 502" stroke="#2c1c34" stroke-width="3"/><circle cx="' +bx+ '" cy="512" r="9" fill="#fff3cf"/><circle cx="' +bx+ '" cy="512" r="17" fill="#ffd98a" opacity="0.3"/>';}
g+= '<g stroke="#8a6b4a" stroke-width="6" stroke-linecap="round"><path d="M540 640 L566 500 M572 640 L598 500"/></g>';
for(let i=0;i<5;i++)g+= '<path d="M' +(546+i*6)+ ' ' +(616-i*28)+ ' L' +(578+i*6)+ ' ' +(616-i*28)+ '" stroke="#8a6b4a" stroke-width="5"/>';
add(g);
}
{
let g= '<g>';
g+= '<ellipse cx="400" cy="806" rx="240" ry="22" fill="#1c1024" opacity="0.4"/>';
g+= '<path d="M196 800 L286 748 L286 800 Z" fill="#6e5570"/><path d="M604 800 L514 748 L514 800 Z" fill="#6e5570"/>';
for(let i=0;i<4;i++){g+= '<path d="M' +(216+i*16)+ ' ' +(790-i*12)+ ' l26 0" stroke="#43304a" stroke-width="4"/>';g+= '<path d="M' +(584-i*16)+ ' ' +(790-i*12)+ ' l-26 0" stroke="#43304a" stroke-width="4"/>';}
g+= '<path d="M212 748 L226 690 Q232 664 268 656 L318 652 Q340 616 386 612 L470 612 Q512 616 534 652 L566 660 Q594 668 596 700 L596 748 Q596 762 580 762 L228 762 Q212 762 212 748 Z" fill="#9aa4a8"/>';
g+= '<path d="M212 748 L226 690 Q232 664 268 656 L318 652 Q340 616 386 612 L404 612 L404 762 L228 762 Q212 762 212 748 Z" fill="url(#' +P+ 'car)"/>';
g+= '<path d="M330 654 Q348 626 384 622 L404 622 L404 660 Q366 662 330 654 Z" fill="#2c3e50" opacity="0.9"/>';
g+= '<path d="M420 622 L462 622 Q496 626 512 654 Q466 662 420 660 Z" fill="#2c3e50" opacity="0.9"/>';
g+= '<path d="M404 612 L404 762" stroke="#f5b82e" stroke-width="4" stroke-dasharray="10 8"/>';
for(const wx of[292,512]){g+= '<circle cx="' +wx+ '" cy="756" r="36" fill="#1d1d22"/><circle cx="' +wx+ '" cy="756" r="17" fill="#c8ccd0"/><circle cx="' +wx+ '" cy="756" r="6" fill="#5d666c"/>';}
g+= '<circle cx="238" cy="706" r="10" fill="#fff3cf" opacity="0.9"/><rect x="548" y="700" width="30" height="12" rx="6" fill="#5d666c"/>';
for(let i=0;i<5;i++)g+= '<path d="M' +(250+i*34)+ ' 762 q3 12 -2 20 q-5 -8 -2 -20 Z" fill="#e23b3b" opacity="0.85"/>';
g+= '</g>';
add(g);
}
add('<g><rect x="596" y="902" width="120" height="86" rx="7" fill="#7d5027"/><path d="M596 944 L716 944 M656 902 L656 988" stroke="#543e20" stroke-width="3.4" opacity="0.6"/>'
+ '<path d="M612 838 Q612 766 690 762 Q772 766 776 830 Q778 884 724 892 Q700 924 664 908 Q620 892 612 838 Z" fill="#c99a5e" stroke="#8a5a2e" stroke-width="4"/>'
+ '<circle cx="668" cy="852" r="13" fill="#fff1d6"/>');
for(const b of[[664,796, '#e23b3b'],[716,792, '#f5b82e'],[742,830, '#0e7c7b'],[700,838, '#1673b8'],[646,822, '#f06ba8']])add('<circle cx="' +b[0]+ '" cy="' +b[1]+ '" r="15" fill="' +b[2]+ '"/><circle cx="' +(b[0]-4)+ '" cy="' +(b[1]-4)+ '" r="5" fill="#ffffff" opacity="0.5"/>');
add('<path d="M596 796 L668 862" stroke="#8a5a2e" stroke-width="9" stroke-linecap="round"/><path d="M586 786 L600 806 L614 792 L602 778 Z" fill="#1673b8"/></g>');
for(const c of[[86,950, '#e23b3b'],[152,972, '#0e7c7b'],[96,1036, '#f5b82e']]){
add('<g><rect x="' +c[0]+ '" y="' +c[1]+ '" width="56" height="64" rx="7" fill="#c8ccd0" stroke="#7d868c" stroke-width="3.4"/>'
+ '<ellipse cx="' +(c[0]+28)+ '" cy="' +c[1]+ '" rx="28" ry="8" fill="' +c[2]+ '"/>'
+ '<rect x="' +c[0]+ '" y="' +(c[1]+22)+ '" width="56" height="18" fill="' +c[2]+ '" opacity="0.85"/>'
+ '<path d="M' +(c[0]+8)+ ' ' +(c[1]+40)+ ' q2 16 -3 26 q-6 -10 -3 -26 Z" fill="' +c[2]+ '"/></g>');
}
add('<path d="M196 1086 q60 -22 118 4 q52 22 16 44 q-70 26 -142 4 q-44 -16 -22 -38 q10 -10 30 -14 Z" fill="#0e7c7b" opacity="0.9"/>');
add(speck(R,60,190,350,1060,1160,['#0e7c7b', '#1673b8', '#ffffff'],1.6,4.4,0.25,0.6));
for(let i=0;i<9;i++){
const t=i/8,x=330-t*170+Math.sin(t*5)*14,y=850+t*170,c=PAINTS[i%6];
add('<ellipse cx="' +(x-9).toFixed(0)+ '" cy="' +y.toFixed(0)+ '" rx="8" ry="12" fill="' +c+ '" opacity="0.8" transform="rotate(-14 ' +x+ ' ' +y+ ')"/>');
add('<ellipse cx="' +(x+11).toFixed(0)+ '" cy="' +(y+14).toFixed(0)+ '" rx="8" ry="12" fill="' +c+ '" opacity="0.8" transform="rotate(10 ' +x+ ' ' +y+ ')"/>');
}
add('<path d="M36 700 Q130 668 224 696" fill="none" stroke="#d9c8ff" stroke-width="3"/>');
for(const m of[[70, '#e23b3b'],[128, '#e23b3b'],[168, '#f5b82e'],[206, '#f5b82e']]){
add('<path d="M' +m[0]+ ' 690 q-4 34 4 48 q16 10 26 -2 q6 -10 2 -26 q10 -2 8 -14 q-2 -10 -12 -10 l-2 -8 Z" fill="' +m[1]+ '" transform="translate(-14 -2)"/>');
}
add('<g><rect x="612" y="668" width="72" height="54" rx="6" fill="#7d5027"/><circle cx="648" cy="656" r="27" fill="#fff6df" stroke="#c98a12" stroke-width="4"/>'
+ '<path d="M648 638 L656 656 L648 674 L640 656 Z" fill="#e23b3b"/><path d="M630 656 L648 648 L666 656 L648 664 Z" fill="#37474e"/><circle cx="648" cy="656" r="4" fill="#c98a12"/></g>');
add(speck(R,480,8,792,700,1190,PAINTS,1.6,5,0.3,0.75));
add(speck(R,26,10,790,800,1180,['#ffe9ae'],1.6,3,0.4,0.9));
add(grass(R,18,[[280,460,540,660],[180,640,640,830]], '#2c5a34'));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#2e2150'],[0.55, '#6e3a6e'],[0.85, '#c65a6e'],[1, '#e88a5a']])+
grad(P+ 'grn',[[0, '#4e3a52'],[0.5, '#43304a'],[1, '#2e2038']])+
grad(P+ 'car',[[0, '#f0684e'],[0.55, '#e23b3b'],[1, '#a82a28']])+
grad(P+ 'lit',[[0, 'rgba(255,217,138,0)'],[1, 'rgba(176,106,28,0.45)']])+VIG;
return{defs,body:S};
}
function buildM4(){
const R=rng(44040),rr=(a,b)=>a+R()*(b-a);
const P= 'a4';
let S= '';const add=s=>{S+=s;};
const INK= '#54432a';
add('<rect x="0" y="0" width="800" height="420" fill="url(#' +P+ 'sky)"/>');
add('<circle cx="120" cy="100" r="92" fill="url(#' +P+ 'glow)"/><circle cx="120" cy="100" r="54" fill="#fff3b0"/><circle cx="120" cy="100" r="54" fill="none" stroke="#f6c453" stroke-width="5" opacity="0.6"/>');
add(cloud(470,92,0.8,0.9)+cloud(680,176,0.55,0.75));
add(bird(596,120,1,0.7, '#5a7a8c')+bird(650,96,0.75,0.6, '#5a7a8c')+bird(540,150,0.6,0.5, '#5a7a8c'));
add('<path d="M0 430 Q160 356 340 402 Q520 340 800 408 L800 470 L0 470 Z" fill="#79b364"/>');
for(const h of[[586,372],[668,384],[84,380]])add('<rect x="' +h[0]+ '" y="' +h[1]+ '" width="52" height="38" fill="#fff1d6"/><path d="M' +(h[0]-5)+ ' ' +h[1]+ ' L' +(h[0]+26)+ ' ' +(h[1]-24)+ ' L' +(h[0]+57)+ ' ' +h[1]+ ' Z" fill="#e8572a"/><rect x="' +(h[0]+20)+ '" y="' +(h[1]+14)+ '" width="12" height="24" fill="#a9743f"/>');
add('<rect x="0" y="440" width="800" height="760" fill="url(#' +P+ 'grn)"/>');
add('<path d="M352 470 L448 470 L492 1200 L308 1200 Z" fill="#8d8578"/>');
add('<rect x="0" y="706" width="800" height="196" fill="#8d8578"/>');
add('<path d="M360 470 L440 470 L480 1200 L320 1200 Z" fill="#9a9184"/>');
add('<rect x="0" y="720" width="800" height="168" fill="#9a9184"/>');
add(speck(R,520,4,796,480,1190,['#6e675c', '#a39a8a', '#7d766a'],1.6,4.6,0.14,0.3));
for(const z of[[352,660],[352,916]])for(let i=0;i<5;i++)add('<rect x="' +(z[0]+6+i*19)+ '" y="' +z[1]+ '" width="12" height="34" rx="3" fill="#fff6df" opacity="0.9"/>');
for(const z of[[196,724],[520,724]])for(let i=0;i<4;i++)add('<rect x="' +z[0]+ '" y="' +(z[1]+i*42)+ '" width="66" height="13" rx="3" fill="#fff6df" opacity="0.9"/>');
{
let g= '';
g+= '<rect x="300" y="452" width="36" height="112" fill="#b8a888"/><rect x="464" y="452" width="36" height="112" fill="#b8a888"/>';
for(let i=0;i<10;i++){const px=i%2?464:300,py=458+((i/2)|0)*21;g+= '<rect x="' +(px+3)+ '" y="' +py+ '" width="13" height="16" fill="#a08c66" opacity="0.6"/><rect x="' +(px+19)+ '" y="' +(py+10)+ '" width="13" height="16" fill="#a08c66" opacity="0.6"/>';}
g+= '<path d="M290 470 Q400 396 510 470 L510 506 Q400 436 290 506 Z" fill="#c9b995"/>';
g+= '<path d="M290 470 Q400 396 510 470" fill="none" stroke="#a08c66" stroke-width="4"/>';
for(let i=0;i<7;i++){const x=300+i*29,y=433+37*Math.pow((x-400)/110,2)-17;g+= '<rect x="' +x+ '" y="' +y.toFixed(0)+ '" width="18" height="15" rx="3" fill="#b8a888"/>';}
g+= '<circle cx="318" cy="540" r="5" fill="#ffd98a"/><circle cx="482" cy="540" r="5" fill="#ffd98a"/>';
add(g);
}
add(cobbles(R,130,940,1180,110,130,['#d9c39a', '#cbb489', '#e6d3a8'],18));
add(cobbles(R,672,940,1180,110,130,['#d9c39a', '#cbb489', '#e6d3a8'],18));
{
let g= '<g>';
g+= '<rect x="238" y="896" width="64" height="26" rx="8" fill="#37474e"/>';
g+= '<rect x="262" y="560" width="16" height="340" fill="#37474e"/>';
g+= '<rect x="246" y="470" width="48" height="118" rx="14" fill="#26333a" stroke="#141f24" stroke-width="4"/>';
const lamps=[[492, '#e5484d',0],[530, '#f5b82e',0],[568, '#39d353',1]];
for(const l of lamps){
if(l[2])g+= '<circle cx="270" cy="' +l[0]+ '" r="21" fill="' +l[1]+ '" opacity="0.3"/>';
g+= '<circle cx="270" cy="' +l[0]+ '" r="12.5" fill="' +(l[2]?l[1]+ '"/>' : '#10181c"/>');
if(l[2])g+= '<circle cx="266" cy="' +(l[0]-4)+ '" r="4" fill="#ffffff" opacity="0.9"/>';
}
g+= '<path d="M270 560 L270 500" stroke="#37474e" stroke-width="0" fill="none"/>';
g+= '<rect x="566" y="660" width="10" height="120" fill="#37474e"/><rect x="556" y="588" width="30" height="76" rx="9" fill="#26333a"/>';
g+= '<circle cx="571" cy="606" r="8" fill="#e5484d"/><circle cx="571" cy="626" r="8" fill="#10181c"/><circle cx="571" cy="646" r="8" fill="#10181c"/>';
add(g+ '</g>');
}
add('<g><rect x="30" y="742" width="196" height="20" rx="6" fill="#5d4630"/>'
+ '<rect x="36" y="668" width="86" height="76" rx="7" fill="#a9743f" stroke="#543e20" stroke-width="3.4"/><path d="M36 706 L122 706 M79 668 L79 744" stroke="#543e20" stroke-width="3" opacity="0.55"/>'
+ '<rect x="128" y="684" width="80" height="60" rx="7" fill="#7d5027"/><path d="M128 714 L208 714 M168 684 L168 744" stroke="#543e20" stroke-width="3" opacity="0.55"/>'
+ '<path d="M226 762 L226 690 L262 690 Q286 692 292 716 L298 762 Z" fill="#0e7c7b"/><path d="M262 700 L282 702 Q290 706 292 720 L262 720 Z" fill="#bfe8f5"/>'
+ '<circle cx="76" cy="768" r="21" fill="#26292c"/><circle cx="170" cy="768" r="21" fill="#26292c"/><circle cx="262" cy="768" r="21" fill="#26292c"/>'
+ '<circle cx="76" cy="768" r="9" fill="#8d9aa0"/><circle cx="170" cy="768" r="9" fill="#8d9aa0"/><circle cx="262" cy="768" r="9" fill="#8d9aa0"/></g>');
{
let g= '<g>';
g+= '<ellipse cx="640" cy="1046" rx="130" ry="18" fill="#3a2c18" opacity="0.3"/>';
g+= '<path d="M524 1040 L524 830 Q524 776 578 768 L702 768 Q756 776 756 830 L756 1040 Z" fill="url(#' +P+ 'bus)"/>';
g+= '<path d="M540 856 L540 824 Q540 792 574 788 L706 788 Q740 792 740 824 L740 856 Q640 838 540 856 Z" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3.4"/>';
g+= '<rect x="634" y="790" width="12" height="58" fill="#7fb6c9"/>';
g+= '<rect x="586" y="762" width="108" height="24" rx="9" fill="#fff6df" stroke="#c98a12" stroke-width="3"/>';
for(const hx of[560,720]){g+= '<circle cx="' +hx+ '" cy="952" r="19" fill="#ffd98a" opacity="0.35"/><circle cx="' +hx+ '" cy="952" r="13" fill="#fff3cf" stroke="#c98a12" stroke-width="3.4"/>';}
g+= '<rect x="600" y="928" width="80" height="34" rx="8" fill="#8d2f24"/>';
for(let i=0;i<5;i++)g+= '<rect x="' +(608+i*13)+ '" y="934" width="6" height="22" rx="3" fill="#d9d9d9" opacity="0.85"/>';
g+= '<rect x="530" y="1004" width="220" height="20" rx="9" fill="#e8e8e8" stroke="#9aa4a8" stroke-width="3"/>';
g+= '<rect x="596" y="976" width="88" height="22" rx="7" fill="#fff6df" stroke="#c98a12" stroke-width="3"/>';
for(const mx of[516,764])g+= '<rect x="' +(mx-7)+ '" y="806" width="14" height="26" rx="6" fill="#37474e"/>';
add(g+ '</g>');
}
for(const sp of[[120,560],[700,520]]){
add('<rect x="' +sp[0]+ '" y="' +sp[1]+ '" width="9" height="86" fill="#5d4630"/><rect x="' +(sp[0]-26)+ '" y="' +(sp[1]-34)+ '" width="62" height="36" rx="9" fill="#0e7c7b" stroke="#0a5a59" stroke-width="3"/>');
}
add('<rect x="36" y="612" width="120" height="16" rx="6" fill="#b8a888"/><g fill="#54432a"><ellipse cx="86" cy="602" rx="24" ry="11"/><circle cx="66" cy="596" r="10"/><path d="M59 589 l-2 -9 l7 5 Z M72 588 l3 -8 l5 7 Z"/><path d="M108 604 q14 -3 12 -15" fill="none" stroke="#54432a" stroke-width="5" stroke-linecap="round"/></g>');
for(const t of[[192,548],[548,500]]){
add('<rect x="' +(t[0]-7)+ '" y="' +t[1]+ '" width="14" height="46" rx="6" fill="#7d5027"/><circle cx="' +t[0]+ '" cy="' +(t[1]-24)+ '" r="38" fill="#57a85a"/><circle cx="' +(t[0]-26)+ '" cy="' +(t[1]-6)+ '" r="24" fill="#4c9a50"/><circle cx="' +(t[0]+26)+ '" cy="' +(t[1]-8)+ '" r="25" fill="#63b468"/>');
}
add('<rect x="0" y="1096" width="800" height="104" fill="url(#' +P+ 'sea)"/>');
{
let g= '';
for(let r2=0;r2<4;r2++)for(let i=0;i<16;i++){const x=14+i*50+(r2%2)*24,y=1116+r2*22;g+= '<path d="M' +x+ ' ' +y+ ' q12 -8 24 0 q12 8 24 0" fill="none" stroke="#a8d8f2" stroke-width="3.4" opacity="' +(0.5+R()*0.3).toFixed(2)+ '"/>';}
add(g);
}
add(speck(R,250,6,794,1100,1196,['#ffffff', '#a8d8f2'],1.4,3.6,0.2,0.6));
add('<g fill="#2f5d7a"><path d="M96 1130 L216 1130 L202 1152 L110 1152 Z"/><rect x="126" y="1108" width="56" height="22" rx="4"/><rect x="188" y="1114" width="10" height="16"/><path d="M150 1108 L150 1092" stroke="#2f5d7a" stroke-width="4"/><path d="M150 1092 L172 1098 L150 1104 Z" fill="#e23b3b"/></g>');
add('<circle cx="700" cy="1136" r="13" fill="#e23b3b"/><rect x="688" y="1129" width="24" height="6" fill="#fff6df"/>');
add(speck(R,140,8,792,470,1060,['#f06ba8', '#f5b82e', '#ffffff'],2,4.2,0.5,0.95));
add(grass(R,24,[[300,460,500,1080],[0,700,800,910],[500,740,790,1060]]));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#8fd0f5'],[0.6, '#c4ecff'],[1, '#eafaff']])+
grad(P+ 'grn',[[0, '#79c25e'],[0.5, '#5da84c'],[1, '#478a3c']])+
grad(P+ 'bus',[[0, '#ffd968'],[0.55, '#f5b82e'],[1, '#dd9410']])+
grad(P+ 'sea',[[0, '#57a8dd'],[1, '#1673b8']])+
rad(P+ 'glow',[[0, '#fff3cf',0.9],[1, '#fff3cf',0]])+VIG;
return{defs,body:S};
}
function buildM5(){
const R=rng(55050),rr=(a,b)=>a+R()*(b-a);
const P= 'a5';
let S= '';const add=s=>{S+=s;};
const INK= '#4a3418',TEAL= '#14666b',TEAL_D= '#0d4a50';
add('<rect x="0" y="0" width="800" height="430" fill="url(#' +P+ 'sky)"/>');
add('<circle cx="400" cy="150" r="130" fill="url(#' +P+ 'glow)"/><circle cx="400" cy="150" r="72" fill="#fff6d8"/><circle cx="400" cy="150" r="72" fill="none" stroke="#f6b352" stroke-width="6" opacity="0.5"/>');
add(cloud(130,110,0.75,0.85, '#fff6df')+cloud(660,130,0.7,0.8, '#fff6df')+cloud(520,66,0.5,0.6, '#fff6df'));
add(bird(180,190,0.8,0.45, '#7a4d16')+bird(620,200,0.7,0.4, '#7a4d16'));
add('<g fill="#a8834f" opacity="0.75"><path d="M22 430 L22 356 L110 322 L198 356 L198 430 Z"/><rect x="470" y="330" width="22" height="100"/><rect x="700" y="318" width="60" height="44" rx="8"/><path d="M706 362 L700 430 M754 362 L760 430" stroke="#a8834f" stroke-width="7"/></g>');
add('<rect x="0" y="420" width="800" height="780" fill="url(#' +P+ 'grn)"/>');
add(speck(R,1020,6,794,470,1190,['#5d4630', '#a5875f', '#c2a878', '#4e3823'],1.6,5.2,0.22,0.5,0.8));
const VP=[400,452];
function track(bx,hw,n){
let g= '<path d="M' +(bx-hw*1.62)+ ' 1200 L' +(VP[0]-13)+ ' ' +VP[1]+ ' L' +(VP[0]+13)+ ' ' +VP[1]+ ' L' +(bx+hw*1.62)+ ' 1200 Z" fill="#7d6242"/>';
for(let i=0;i<n;i++){
const t=Math.pow(i/n,1.32),y=1200-(1200-VP[1])*t;
const x=bx+(VP[0]-bx)*t,halfW=hw*(1-t)+3,hgt=Math.max(2.4,15*(1-t)+2),w=halfW*1.52;
g+= '<rect x="' +(x-w).toFixed(1)+ '" y="' +(y-hgt/2).toFixed(1)+ '" width="' +(2*w).toFixed(1)+ '" height="' +hgt.toFixed(1)+ '" rx="' +(hgt*0.3).toFixed(1)+ '" fill="#6e4f30"/>';
}
for(const sgn of[-1,1]){
const bxr=bx+sgn*hw,vxr=VP[0]+sgn*5;
g+= '<path d="M' +(bxr-4)+ ' 1200 L' +(bxr+4)+ ' 1200 L' +(vxr+1)+ ' ' +VP[1]+ ' L' +(vxr-1)+ ' ' +VP[1]+ ' Z" fill="#66757c"/>';
g+= '<path d="M' +(bxr-1)+ ' 1200 L' +(bxr+1)+ ' 1200 L' +(vxr+0.4)+ ' ' +VP[1]+ ' L' +(vxr-0.4)+ ' ' +VP[1]+ ' Z" fill="#d7e3e8" opacity="0.8"/>';
}
return g;
}
add(track(120,66,14));
add(track(690,66,14));
add('<rect x="0" y="742" width="800" height="30" fill="#7d6242"/>');
for(let i=0;i<22;i++)add('<rect x="' +(8+i*36)+ '" y="738" width="15" height="38" rx="3" fill="#6e4f30"/>');
add('<rect x="0" y="746" width="800" height="6" fill="#66757c"/><rect x="0" y="762" width="800" height="6" fill="#66757c"/><rect x="0" y="747" width="800" height="2" fill="#d7e3e8" opacity="0.8"/>');
{
let g= '<g stroke="#3c4a50" stroke-linecap="round">';
for(const px of[120,680]){
g+= '<path d="M' +(px-15)+ ' 690 L' +(px-11)+ ' 428 M' +(px+15)+ ' 690 L' +(px+11)+ ' 428" stroke-width="9"/>';
for(let i=0;i<6;i++){const y0=660-i*38,y1=y0-38;g+= '<path d="M' +(px-13+i*0.6)+ ' ' +y0+ ' L' +(px+13-i*0.6)+ ' ' +y1+ ' M' +(px+13-i*0.6)+ ' ' +y0+ ' L' +(px-13+i*0.6)+ ' ' +y1+ '" stroke-width="3.6" opacity="0.85"/>';}
g+= '<rect x="' +(px-24)+ '" y="688" width="48" height="14" rx="4" fill="#3c4a50" stroke="none"/>';
}
g+= '<path d="M104 428 L696 428 M104 398 L696 398" stroke-width="9"/>';
for(let x=116;x<690;x+=34)g+= '<path d="M' +x+ ' 428 L' +(x+32)+ ' 398" stroke-width="3.4" opacity="0.85"/>';
g+= '<path d="M104 442 L696 442" stroke-width="4" opacity="0.7"/>';
g+= '</g>';
const heads=[[232,1],[344,0],[456,0],[568,1]];
for(const hd of heads){
const hx=hd[0],li=hd[1]===1?2:0;
g+= '<rect x="' +(hx-4)+ '" y="442" width="8" height="15" fill="#3c4a50"/>';
g+= '<rect x="' +(hx-17)+ '" y="455" width="34" height="70" rx="10" fill="#26333a" stroke="#141f24" stroke-width="3"/>';
const cols=['#e5484d', '#f5b82e', '#39d353'];
for(let i=0;i<3;i++){
const cy=471+i*20;
if(i===li)g+= '<circle cx="' +hx+ '" cy="' +cy+ '" r="13" fill="' +cols[i]+ '" opacity="0.28"/>';
g+= '<circle cx="' +hx+ '" cy="' +cy+ '" r="6.4" fill="' +(i===li?cols[i]: '#10181c')+ '"/>';
if(i===li)g+= '<circle cx="' +(hx-2)+ '" cy="' +(cy-2)+ '" r="2.1" fill="#ffffff" opacity="0.85"/>';
}
}
add(g);
}
{
let g= '<g>';
g+= '<ellipse cx="330" cy="742" rx="215" ry="14" fill="#3d2c16" opacity="0.3"/>';
for(const w of[[520, '#a9743f'],[648, '#7d5027']]){
g+= '<rect x="' +w[0]+ '" y="664" width="118" height="62" rx="5" fill="' +w[1]+ '" stroke="#543e20" stroke-width="3.4"/>';
g+= '<path d="M' +w[0]+ ' 695 L' +(w[0]+118)+ ' 695 M' +(w[0]+39)+ ' 664 L' +(w[0]+39)+ ' 726 M' +(w[0]+79)+ ' 664 L' +(w[0]+79)+ ' 726" stroke="#543e20" stroke-width="2.8" opacity="0.55"/>';
g+= '<circle cx="' +(w[0]+26)+ '" cy="734" r="15" fill="#2c3438"/><circle cx="' +(w[0]+92)+ '" cy="734" r="15" fill="#2c3438"/>';
}
g+= '<rect x="540" y="628" width="34" height="36" rx="4" fill="#c65a35"/><rect x="668" y="622" width="40" height="42" rx="4" fill="#86643f"/><rect x="676" y="600" width="26" height="24" rx="4" fill="#b5854e"/>';
g+= '<path d="M148 726 L148 668 Q148 656 160 656 L268 656 L268 610 Q268 598 280 598 L330 598 Q342 598 342 610 L342 656 L368 656 Q380 656 380 668 L380 726 Z" fill="url(#' +P+ 'teal)"/>';
g+= '<rect x="282" y="612" width="46" height="34" rx="5" fill="#bfe8f5" stroke="' +TEAL_D+ '" stroke-width="3.4"/>';
g+= '<rect x="160" y="668" width="96" height="10" rx="5" fill="#ffd98a" opacity="0.85"/>';
g+= '<path d="M196 656 L196 622 L222 622 L218 656 Z" fill="#20565e" stroke="#0b3238" stroke-width="3.4"/>';
g+= '<ellipse cx="209" cy="620" rx="17" ry="5" fill="#10181c"/>';
g+= '<path d="M238 656 a13 11 0 0 1 26 0 Z" fill="url(#' +P+ 'brass)"/>';
for(const wx of[196,264,332]){
g+= '<circle cx="' +wx+ '" cy="730" r="24" fill="#2c3438" stroke="#171d20" stroke-width="3.4"/>';
for(let k=0;k<6;k++){const p=polar(wx,730,18,k*Math.PI/3+0.4);g+= '<path d="M' +wx+ ' 730 L' +p[0].toFixed(0)+ ' ' +p[1].toFixed(0)+ '" stroke="#7e8c93" stroke-width="4.4"/>';}
g+= '<circle cx="' +wx+ '" cy="730" r="6" fill="#66757c"/>';
}
g+= '<path d="M196 724 L332 724" stroke="#c65a35" stroke-width="6" stroke-linecap="round"/>';
g+= '<rect x="140" y="712" width="248" height="14" rx="5" fill="#37474e"/>';
g+= '<circle cx="152" cy="676" r="8" fill="#fff3cf" stroke="#c98a12" stroke-width="2.6"/>';
for(const p of[[196,576,15,.6],[182,544,20,.5],[198,506,26,.4],[176,466,30,.3]])g+= '<circle cx="' +p[0]+ '" cy="' +p[1]+ '" r="' +p[2]+ '" fill="#fffaf0" opacity="' +p[3]+ '"/>';
add(g+ '</g>');
}
{
let g= '<g stroke="#37474e" stroke-linecap="round">';
g+= '<path d="M618 1080 L676 838 M742 1080 L684 838" stroke-width="11"/>';
g+= '<path d="M640 986 L720 986" stroke-width="7"/>';
g+= '<path d="M680 838 L680 908" stroke-width="5"/>';
g+= '</g>';
g+= '<rect x="660" y="820" width="40" height="22" rx="6" fill="#c98a12"/>';
for(let i=0;i<4;i++)g+= '<circle cx="680" cy="' +(916+i*13)+ '" r="5" fill="none" stroke="#37474e" stroke-width="3"/>';
g+= '<path d="M652 962 a28 24 0 0 1 56 0 l0 20 l-15 0 l0 -16 a13 11 0 0 0 -26 0 l0 16 l-15 0 Z" fill="#8d2f24"/>';
g+= '<rect x="652" y="976" width="15" height="9" fill="#d9d9d9"/><rect x="693" y="976" width="15" height="9" fill="#d9d9d9"/>';
g+= '<rect x="596" y="1012" width="168" height="17" rx="5" fill="#66757c" transform="rotate(-5 680 1020)"/>';
g+= '<rect x="588" y="1074" width="184" height="14" rx="5" fill="#4c5a60"/>';
add(g);
}
{
let g= '<g>';
g+= '<rect x="58" y="880" width="26" height="150" rx="6" fill="#37474e"/>';
g+= '<circle cx="71" cy="872" r="17" fill="#26333a"/><circle cx="64" cy="872" r="6" fill="#e5484d"/><circle cx="79" cy="872" r="6" fill="#3a1518"/>';
g+= '<g transform="rotate(24 84 920)"><rect x="84" y="908" width="238" height="24" rx="8" fill="#fff6df" stroke="#c22e2e" stroke-width="3.4"/>';
for(let i=0;i<5;i++)g+= '<path d="M' +(104+i*46)+ ' 908 l22 24 l-20 0 l-22 -24 Z" fill="#e23b3b"/>';g+= '</g>';
g+= '<path d="M120 1006 l34 -34 M154 1006 l-34 -34" stroke="#fff6df" stroke-width="9" stroke-linecap="round"/>';
add(g+ '</g>');
}
add('<rect x="392" y="806" width="9" height="96" fill="#5d3f1f"/><rect x="560" y="806" width="9" height="96" fill="#5d3f1f"/>');
{
let g= '<path d="M396 812 Q480 852 564 812" fill="none" stroke="#46300f" stroke-width="2.6"/>';
for(let i=1;i<8;i++){const t=i/8,x=396+t*168,y=812+Math.sin(t*Math.PI)*30+4;g+= '<path d="M' +x+ ' ' +(y-8)+ ' L' +x+ ' ' +y+ '" stroke="#46300f" stroke-width="2.4"/><circle cx="' +x+ '" cy="' +(y+8)+ '" r="10" fill="#ffd98a" opacity="0.35"/><circle cx="' +x+ '" cy="' +(y+8)+ '" r="6" fill="#fff3cf"/>';}
add(g);
}
add('<g><rect x="86" y="1086" width="104" height="66" rx="7" fill="#a9743f" stroke="#543e20" stroke-width="3.6"/><path d="M86 1119 L190 1119" stroke="#543e20" stroke-width="3" opacity="0.55"/>'
+ '<path d="M138 1086 L168 1028" stroke="#8a5a2e" stroke-width="10" stroke-linecap="round"/><path d="M146 1018 L196 1018 L196 1040 L168 1040 Q150 1036 146 1018 Z" fill="#66757c"/></g>');
for(let i=0;i<3;i++)add('<rect x="' +(420+(i%2)*10)+ '" y="' +(1096+i*24)+ '" width="150" height="21" rx="5" fill="' +(i%2? '#77572f' : '#86643f')+ '" stroke="#543e20" stroke-width="2.8"/>');
add(grass(R,30,[[90,420,720,480],[170,440,650,540],[130,630,790,790],[580,820,790,1100]]));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#ffeec2'],[0.55, '#ffdf9e'],[1, '#f7bd63']])+
grad(P+ 'grn',[[0, '#9a7c52'],[0.4, '#86694a'],[1, '#6b4f30']])+
grad(P+ 'teal',[[0, '#2b9aa4'],[0.55, '#1b7f86'],[1, '#14666b']])+
grad(P+ 'brass',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']])+
rad(P+ 'glow',[[0, '#fff3cf',0.85],[1, '#fff3cf',0]])+VIG;
return{defs,body:S};
}
function buildM6(){
const R=rng(66060),rr=(a,b)=>a+R()*(b-a);
const P= 'a6';
let S= '';const add=s=>{S+=s;};
const INK= '#4a2c50',PLUM= '#7a3b8f',PLUM_D= '#5d2a6e',GOLD= '#c98a12';
add('<rect x="0" y="0" width="800" height="430" fill="url(#' +P+ 'sky)"/>');
add('<circle cx="140" cy="110" r="96" fill="url(#' +P+ 'glow)"/><circle cx="140" cy="110" r="54" fill="#fff8e2"/><circle cx="140" cy="110" r="54" fill="none" stroke="#e8b34e" stroke-width="5" opacity="0.55"/>');
add(cloud(520,90,0.8,0.85, '#fdf4ff')+cloud(700,180,0.55,0.7, '#fdf4ff')+cloud(300,170,0.5,0.55, '#fdf4ff'));
add(bird(240,130,0.85,0.5, '#6e4a7a')+bird(292,108,0.6,0.4, '#6e4a7a')+bird(610,130,0.7,0.45, '#6e4a7a'));
add('<rect x="0" y="420" width="800" height="780" fill="url(#' +P+ 'grn)"/>');
{
let g= '';
g+= '<rect x="110" y="430" width="580" height="330" fill="#e9d9c3"/>';
g+= '<rect x="60" y="500" width="90" height="260" fill="#dfcbae"/><rect x="650" y="500" width="90" height="260" fill="#dfcbae"/>';
for(let r2=0;r2<15;r2++){const y=446+r2*21;for(let c2=0;c2<14;c2++){const x=122+c2*41+(r2%2)*20;if(x>668)continue;g+= '<rect x="' +x+ '" y="' +y+ '" width="34" height="13" rx="3" fill="#c9ae8b" opacity="0.5"/>';}}
g+= '<path d="M96 436 L162 372 L638 372 L704 436 Z" fill="' +PLUM+ '"/>';
for(let r2=0;r2<3;r2++)for(let x=150+r2*26;x<640-r2*26;x+=30)g+= '<path d="M' +x+ ' ' +(424-r2*17)+ ' q15 10 30 0" fill="none" stroke="rgba(40,10,50,0.35)" stroke-width="3.6"/>';
for(const dx of[230,520]){g+= '<rect x="' +dx+ '" y="382" width="42" height="40" fill="#e9d9c3"/><path d="M' +(dx-5)+ ' 384 L' +(dx+21)+ ' 362 L' +(dx+47)+ ' 384 Z" fill="' +PLUM_D+ '"/><rect x="' +(dx+12)+ '" y="392" width="18" height="24" rx="7" fill="#ffe9ae"/>';}
g+= '<path d="M60 506 L96 462 L150 462 L150 506 Z M650 506 L650 462 L704 462 L740 506 Z" fill="' +PLUM+ '"/>';
g+= '<rect x="336" y="238" width="128" height="196" fill="#e9d9c3"/>';
for(let r2=0;r2<9;r2++){const y=252+r2*21;for(let c2=0;c2<3;c2++)g+= '<rect x="' +(348+c2*41+(r2%2)*16)+ '" y="' +y+ '" width="30" height="12" rx="3" fill="#c9ae8b" opacity="0.5"/>';}
g+= '<path d="M322 244 L400 168 L478 244 L462 258 L400 190 L338 258 Z" fill="' +PLUM_D+ '"/>';
g+= '<circle cx="400" cy="176" r="10" fill="url(#' +P+ 'gold)"/><rect x="396" y="182" width="8" height="14" fill="' +GOLD+ '"/>';
for(let i=0;i<12;i++){const p=polar(400,322,74,i*Math.PI/6);const q=polar(400,322,58,i*Math.PI/6);g+= '<path d="M' +q[0].toFixed(0)+ ' ' +q[1].toFixed(0)+ ' L' +p[0].toFixed(0)+ ' ' +p[1].toFixed(0)+ '" stroke="' +GOLD+ '" stroke-width="5" stroke-linecap="round" opacity="0.8"/>';}
g+= '<circle cx="400" cy="322" r="56" fill="#fff8e8" stroke="' +GOLD+ '" stroke-width="7"/>';
g+= '<circle cx="400" cy="322" r="46" fill="none" stroke="#d9c49a" stroke-width="2.4"/>';
for(let i=0;i<12;i++){const p=polar(400,322,40,i*Math.PI/6);g+= '<circle cx="' +p[0].toFixed(0)+ '" cy="' +p[1].toFixed(0)+ '" r="' +(i%3===0?4.4:2.6)+ '" fill="' +PLUM+ '"/>';}
g+= '<path d="M400 322 L400 288 M400 322 L428 336" stroke="' +INK+ '" stroke-width="7" stroke-linecap="round"/>';
g+= '<circle cx="400" cy="322" r="7" fill="' +GOLD+ '" stroke="' +INK+ '" stroke-width="2.6"/>';
for(const wx of[84,676,168,596,236,530]){
const wy=wx===84||wx===676?540:470;
g+= '<path d="M' +wx+ ' ' +(wy+74)+ ' L' +wx+ ' ' +(wy+22)+ ' A24 22 0 0 1 ' +(wx+48)+ ' ' +(wy+22)+ ' L' +(wx+48)+ ' ' +(wy+74)+ ' Z" fill="#ffe9ae" opacity="0.92"/>';
g+= '<path d="M' +wx+ ' ' +(wy+74)+ ' L' +wx+ ' ' +(wy+22)+ ' A24 22 0 0 1 ' +(wx+48)+ ' ' +(wy+22)+ ' L' +(wx+48)+ ' ' +(wy+74)+ '" fill="none" stroke="' +PLUM+ '" stroke-width="4"/>';
g+= '<path d="M' +(wx+24)+ ' ' +(wy+4)+ ' L' +(wx+24)+ ' ' +(wy+74)+ ' M' +wx+ ' ' +(wy+44)+ ' L' +(wx+48)+ ' ' +(wy+44)+ '" stroke="' +PLUM+ '" stroke-width="2.6"/>';
}
g+= '<rect x="110" y="436" width="580" height="9" fill="' +GOLD+ '" opacity="0.85"/><rect x="110" y="640" width="580" height="14" fill="' +PLUM+ '" opacity="0.85"/>';
for(let i=0;i<24;i++)g+= '<circle cx="' +(128+i*24)+ '" cy="647" r="3.4" fill="#ffd98a" opacity="0.9"/>';
g+= '<path d="M316 760 L316 560 A84 76 0 0 1 484 560 L484 760 Z" fill="#2c1a30"/>';
g+= '<path d="M316 760 L316 560 A84 76 0 0 1 484 560 L484 760" fill="none" stroke="' +GOLD+ '" stroke-width="7"/>';
g+= '<path d="M332 760 L332 566 A68 60 0 0 1 468 566 L468 760" fill="none" stroke="#e9d9c3" stroke-width="4" opacity="0.7"/>';
g+= '<path d="M352 760 L322 900 M448 760 L478 900" stroke="#66757c" stroke-width="7"/>';
for(let i=0;i<5;i++){const y=776+i*26,w=66+i*9;g+= '<rect x="' +(400-w/2)+ '" y="' +y+ '" width="' +w+ '" height="9" rx="3" fill="#6e4f30"/>';}
g+= '<circle cx="400" cy="676" r="52" fill="url(#' +P+ 'teal)"/><circle cx="400" cy="676" r="52" fill="none" stroke="#0b3238" stroke-width="4.4"/>';
g+= '<circle cx="400" cy="676" r="34" fill="none" stroke="#0d4a50" stroke-width="3.4" opacity="0.7"/>';
g+= '<circle cx="400" cy="640" r="19" fill="#ffd98a" opacity="0.35"/><rect x="386" y="622" width="28" height="32" rx="6" fill="url(#' +P+ 'gold)"/><circle cx="400" cy="638" r="9.4" fill="#fff8e2"/>';
g+= '<rect x="342" y="716" width="116" height="17" rx="6" fill="#c65a35"/>';
for(const bx of[362,438])g+= '<circle cx="' +bx+ '" cy="724" r="9.4" fill="#8d9aa0" stroke="#26333a" stroke-width="3"/>';
for(const p of[[384,566,13,.55],[398,538,18,.45],[382,502,23,.35]])g+= '<circle cx="' +p[0]+ '" cy="' +p[1]+ '" r="' +p[2]+ '" fill="#ffffff" opacity="' +p[3]+ '"/>';
g+= '<path d="M300 540 L500 540 L500 522 L300 522 Z" fill="' +PLUM+ '"/>';
for(let i=0;i<10;i++)g+= '<path d="M' +(300+i*20)+ ' 540 a10 9 0 0 0 20 0 Z" fill="' +(i%2?GOLD:PLUM)+ '"/>';
add(g);
}
add(cobbles(R,400,800,1180,240,398,['#b8a6c4', '#a28cb4', '#cbbad8', '#8f76a3'],36));
add(speck(R,190,8,792,800,1180,['#e3c2ef', '#ffffff', '#c98a12'],1.6,4,0.2,0.5));
{
let g= '<g stroke="' +INK+ '" stroke-width="3.4">';
for(const run of[[64,236],[564,736]]){
g+= '<path d="M' +run[0]+ ' 806 L' +run[1]+ ' 806 M' +run[0]+ ' 830 L' +run[1]+ ' 830" />';
for(let x=run[0]+6;x<run[1];x+=17)g+= '<path d="M' +x+ ' 848 L' +x+ ' 792" /><circle cx="' +x+ '" cy="788" r="3.6" fill="' +GOLD+ '" stroke="none"/>';
}
add(g+ '</g>');
}
for(const lx of[252,548]){
add('<rect x="' +(lx-5)+ '" y="856" width="10" height="86" fill="' +INK+ '"/><rect x="' +(lx-22)+ '" y="940" width="44" height="10" rx="4" fill="' +INK+ '"/>'
+ '<circle cx="' +lx+ '" cy="838" r="24" fill="#ffd98a" opacity="0.3"/><circle cx="' +lx+ '" cy="838" r="14" fill="#fff3cf" stroke="' +GOLD+ '" stroke-width="3.4"/>');
}
add('<g><rect x="88" y="1010" width="128" height="76" rx="9" fill="#7a3b8f"/><rect x="88" y="1040" width="128" height="10" fill="#5d2a6e"/>'
+ '<rect x="104" y="952" width="100" height="58" rx="8" fill="#a9743f"/><rect x="104" y="976" width="100" height="9" fill="#7d5027"/>'
+ '<ellipse cx="154" cy="940" rx="37" ry="9" fill="#37474e"/><rect x="130" y="896" width="48" height="46" rx="7" fill="#37474e"/><rect x="130" y="930" width="48" height="9" fill="#c98a12"/></g>');
add('<g><path d="M598 956 Q655 892 712 956 Q684 944 655 956 Q626 944 598 956 Z" fill="#e3c2ef" stroke="#7a3b8f" stroke-width="3.4"/>'
+ '<path d="M655 912 L655 1000" stroke="#7a3b8f" stroke-width="4.6"/>'
+ '<ellipse cx="655" cy="1006" rx="60" ry="14" fill="#ffffff" stroke="#cbbad8" stroke-width="3"/>'
+ '<rect x="649" y="1014" width="12" height="40" fill="#5d4630"/><rect x="622" y="1052" width="66" height="9" rx="4" fill="#5d4630"/>'
+ '<path d="M624 990 q3 12 15 12 q12 0 15 -12 Z" fill="#ffffff" stroke="#7a3b8f" stroke-width="2.8"/><ellipse cx="639" cy="1005" rx="17" ry="3.4" fill="#d9c49a"/>'
+ '<path d="M664 990 q3 12 14 12 q11 0 14 -12 Z" fill="#ffffff" stroke="#c98a12" stroke-width="2.8"/><ellipse cx="678" cy="1005" rx="15" ry="3.4" fill="#d9c49a"/>'
+ '<path d="M632 976 q3 -7 0 -12 M684 976 q3 -7 0 -12" fill="none" stroke="#cbbad8" stroke-width="2.6" stroke-linecap="round"/></g>');
for(let i=0;i<9;i++){
const x=rr(120,700),y=rr(880,1140),f=R()<0.5?1:-1;
add('<g fill="#8d8fa8"><ellipse cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" rx="15" ry="10"/><circle cx="' +(x+13*f).toFixed(0)+ '" cy="' +(y-9).toFixed(0)+ '" r="6.4"/><path d="M' +(x-13*f).toFixed(0)+ ' ' +(y-2).toFixed(0)+ ' l' +(-12*f)+ ' -4 l3 9 Z" fill="#6e7089"/><circle cx="' +(x+15*f).toFixed(0)+ '" cy="' +(y-10).toFixed(0)+ '" r="1.7" fill="#2c1a30"/></g>');
}
for(const px of[238,520]){
add('<path d="M' +px+ ' 776 L' +(px+44)+ ' 776 L' +(px+38)+ ' 806 L' +(px+6)+ ' 806 Z" fill="' +PLUM+ '"/>');
for(let i=0;i<5;i++)add('<circle cx="' +(px+8+i*8)+ '" cy="' +(770-(i%2)*5)+ '" r="5" fill="' +(i%2? '#f06ba8' : '#e8572a')+ '"/><circle cx="' +(px+10+i*8)+ '" cy="776" r="6" fill="#3f8a4c"/>');
}
add(grass(R,12,[[40,410,760,775],[70,880,290,1100],[300,780,500,920],[60,780,760,860]]));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#e6d7f7'],[0.6, '#dcc8f2'],[1, '#f3e4f8']])+
grad(P+ 'grn',[[0, '#a28cb4'],[0.5, '#8f76a3'],[1, '#71578a']])+
grad(P+ 'teal',[[0, '#2b9aa4'],[0.55, '#1b7f86'],[1, '#14666b']])+
grad(P+ 'gold',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']])+
rad(P+ 'glow',[[0, '#fff3cf',0.85],[1, '#fff3cf',0]])+VIG;
return{defs,body:S};
}
function buildM7(){
const R=rng(77070),rr=(a,b)=>a+R()*(b-a);
const P= 'a7';
let S= '';const add=s=>{S+=s;};
const INK= '#4a3418',TEAL= '#14666b',TEAL_D= '#0d4a50';
add('<rect x="0" y="0" width="800" height="430" fill="url(#' +P+ 'sky)"/>');
add('<circle cx="672" cy="132" r="110" fill="url(#' +P+ 'glow)"/><circle cx="672" cy="132" r="62" fill="#fff3b0"/><circle cx="672" cy="132" r="62" fill="none" stroke="#f6b352" stroke-width="6" opacity="0.55"/>');
add(cloud(170,104,0.8,0.85, '#fff3d0')+cloud(430,70,0.55,0.7, '#fff3d0'));
add(bird(240,170,0.8,0.45, '#7a4d16')+bird(300,146,0.6,0.35, '#7a4d16'));
add('<rect x="0" y="420" width="800" height="780" fill="url(#' +P+ 'grn)"/>');
add(speck(R,1060,6,794,470,1190,['#5d4630', '#a5875f', '#c2a878', '#4e3823'],1.6,5,0.2,0.48,0.85));
{
let g= '';
g+= '<rect x="86" y="420" width="628" height="216" fill="#8d9aa0"/>';
for(let x=102;x<706;x+=18)g+= '<path d="M' +x+ ' 424 L' +x+ ' 632" stroke="#6e7c83" stroke-width="5" opacity="0.6"/>';
for(let i=0;i<34;i++)g+= '<circle cx="' +(104+(i%17)*36)+ '" cy="' +(440+((i/17)|0)*176)+ '" r="3" fill="#5d666c"/>';
g+= '<path d="M74 424 L180 348 L286 424 L392 348 L498 424 L604 348 L726 424 L726 440 L74 440 Z" fill="#5d666c"/>';
for(const px of[180,392,604])g+= '<path d="M' +px+ ' 356 L' +px+ ' 424" stroke="#37474e" stroke-width="5" opacity="0.6"/>';
for(const px of[226,438,650])for(let i=0;i<3;i++)g+= '<rect x="' +(px+i*22)+ '" y="' +(392-i*4)+ '" width="17" height="22" rx="3" fill="#ffe9ae" opacity="0.75" transform="rotate(38 ' +px+ ' 400)"/>';
g+= '<rect x="120" y="300" width="30" height="66" fill="#6e7c83"/><rect x="114" y="292" width="42" height="13" rx="4" fill="#4c5a60"/>';
for(const p of[[140,268,13,.6],[152,240,18,.5],[142,206,24,.4]])g+= '<circle cx="' +p[0]+ '" cy="' +p[1]+ '" r="' +p[2]+ '" fill="#fff6df" opacity="' +p[3]+ '"/>';
g+= '<path d="M690 348 L690 306" stroke="#37474e" stroke-width="5"/><path d="M696 268 L676 302 L690 302 L682 334 L708 294 L693 294 Z" fill="#f5b82e" stroke="#c98a12" stroke-width="3" stroke-linejoin="round"/>';
g+= '<rect x="262" y="470" width="276" height="166" fill="#2e2a24"/>';
g+= '<rect x="262" y="470" width="276" height="18" fill="#37474e"/>';
for(let i=0;i<9;i++)g+= '<rect x="' +(262+i*31)+ '" y="470" width="24" height="18" fill="#4c5a60"/>';
g+= '<circle cx="330" cy="540" r="26" fill="#ffd98a" opacity="0.25"/><circle cx="470" cy="540" r="26" fill="#ffd98a" opacity="0.25"/>';
add(g);
}
add('<path d="M330 640 L470 640 L520 1010 L280 1010 Z" fill="#6e7c83"/>');
for(let i=0;i<11;i++){const t=i/10,y=660+t*330,w=118+t*96;add('<ellipse cx="400" cy="' +y.toFixed(0)+ '" rx="' +(w/2).toFixed(0)+ '" ry="' +(7+t*8).toFixed(1)+ '" fill="#4c5a60"/><ellipse cx="400" cy="' +(y-2).toFixed(0)+ '" rx="' +(w/2-8).toFixed(0)+ '" ry="' +(4+t*5).toFixed(1)+ '" fill="#8d9aa0"/>');}
{
let g= '<g>';
g+= '<ellipse cx="400" cy="838" rx="215" ry="20" fill="#3d2c16" opacity="0.32"/>';
g+= '<path d="M120 470 L252 690 M680 470 L548 690" stroke="#37474e" stroke-width="11" stroke-linecap="round"/>';
g+= '<path d="M252 690 L252 724 M548 690 L548 724" stroke="#37474e" stroke-width="6"/>';
g+= '<path d="M238 824 L238 748 Q238 722 264 716 L300 710 Q316 678 352 674 L392 674 L392 824 Z" fill="url(#' +P+ 'red)"/>';
g+= '<path d="M312 708 Q326 686 354 682 L392 682 L392 714 Q352 716 312 708 Z" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3"/>';
g+= '<circle cx="262" cy="762" r="13" fill="#fff3cf" stroke="#c98a12" stroke-width="3.2"/>';
g+= '<path d="M408 674 L448 674 Q484 678 500 710 L536 716 Q562 722 562 748 L562 824 L408 824 Z" fill="url(#' +P+ 'teal)"/>';
g+= '<path d="M408 682 L446 682 Q474 686 488 708 Q448 716 408 714 Z" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3"/>';
g+= '<rect x="540" y="750" width="16" height="22" rx="5" fill="#e5484d"/>';
for(const sp of[[400,700,11],[400,748,8],[400,792,10]])g+= '<path d="M' +sp[0]+ ' ' +(sp[1]-sp[2])+ ' L' +(sp[0]+3)+ ' ' +(sp[1]-3)+ ' L' +(sp[0]+sp[2])+ ' ' +sp[1]+ ' L' +(sp[0]+3)+ ' ' +(sp[1]+3)+ ' L' +sp[0]+ ' ' +(sp[1]+sp[2])+ ' L' +(sp[0]-3)+ ' ' +(sp[1]+3)+ ' L' +(sp[0]-sp[2])+ ' ' +sp[1]+ ' L' +(sp[0]-3)+ ' ' +(sp[1]-3)+ ' Z" fill="#ffd94e"/>';
for(const wx of[292,508]){g+= '<circle cx="' +wx+ '" cy="826" r="31" fill="#26292c"/><circle cx="' +wx+ '" cy="826" r="14" fill="#c98a12"/><circle cx="' +wx+ '" cy="826" r="5" fill="#54432a"/>';}
g+= '<circle cx="618" cy="856" r="27" fill="#26292c"/><circle cx="618" cy="856" r="12" fill="#8d9aa0"/>';
g+= '<circle cx="182" cy="856" r="27" fill="#26292c"/><circle cx="182" cy="856" r="12" fill="#8d9aa0"/>';
add(g+ '</g>');
}
for(const gr of[[128,872,86,64,10,0.3, 'brass'],[676,896,66,49,9,0.8, 'steel'],[700,742,36,27,8,0.1, 'brass']]){
let g= '<path d="' +gearD(gr[0],gr[1],gr[2],gr[3],gr[4],gr[5])+ '" fill="url(#' +P+gr[6]+ ')" stroke="#54432a" stroke-width="4"/>';
g+= '<circle cx="' +gr[0]+ '" cy="' +gr[1]+ '" r="' +(gr[3]*0.42)+ '" fill="#86694a" stroke="#54432a" stroke-width="3.4"/>';
for(let i=0;i<6;i++){const p=polar(gr[0],gr[1],gr[3]*0.72,i*Math.PI/3+gr[5]);g+= '<circle cx="' +p[0].toFixed(0)+ '" cy="' +p[1].toFixed(0)+ '" r="5" fill="#54432a" opacity="0.65"/>';}
add(g);
}
for(const sx of[238,562]){
let g= '<path d="M' +sx+ ' 640 ';
for(let i=0;i<7;i++)g+= 'l' +(i%2?-16:16)+ ' 16 ';
add(g+ '" fill="none" stroke="#c65a35" stroke-width="8" stroke-linejoin="round"/><rect x="' +(sx-20)+ '" y="628" width="40" height="13" rx="4" fill="#37474e"/><rect x="' +(sx-20)+ '" y="752" width="40" height="13" rx="4" fill="#37474e"/>');
}
add('<g><rect x="76" y="620" width="52" height="120" rx="10" fill="#66757c" stroke="#37474e" stroke-width="3.6"/><rect x="94" y="566" width="16" height="60" fill="#d7e3e8" stroke="#37474e" stroke-width="3"/><rect x="82" y="548" width="40" height="20" rx="6" fill="#c98a12"/></g>');
{
let g= '<path d="M470 440 L470 500" stroke="#37474e" stroke-width="6"/>';
for(let i=0;i<6;i++)g+= '<circle cx="470" cy="' +(510+i*14)+ '" r="6" fill="none" stroke="#37474e" stroke-width="3"/>';
g+= '<path d="M470 596 q-16 20 2 32 q16 10 24 -6" fill="none" stroke="#37474e" stroke-width="7" stroke-linecap="round"/>';
g+= '<rect x="428" y="636" width="86" height="58" rx="7" fill="#a9743f" stroke="#543e20" stroke-width="3.4"/><path d="M428 665 L514 665" stroke="#543e20" stroke-width="3" opacity="0.55"/>';
add(g);
}
for(let i=0;i<40;i++){const x=rr(30,770),y=rr(880,1180);add('<circle cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" r="5.4" fill="#4c5a60"/><circle cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" r="2.1" fill="#26333a"/>');}
add('<g transform="rotate(28 300 1090)"><rect x="292" y="1040" width="15" height="66" rx="7" fill="#8d9aa0"/><path d="M284 1032 a16 14 0 1 0 14 16 l-6 -12 Z" fill="#8d9aa0"/></g>');
add('<g stroke="#ffd98a" stroke-width="7" opacity="0.4"><path d="M60 1010 L240 1010 L240 1160 M740 1010 L560 1010 L560 1160" fill="none"/></g>');
add(grass(R,16,[[70,330,735,650],[300,620,520,1030],[90,830,230,960],[580,830,760,980]]));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#ffedb8'],[0.55, '#f9c168'],[1, '#f2a83e']])+
grad(P+ 'grn',[[0, '#9a7c52'],[0.4, '#86694a'],[1, '#6b4f30']])+
grad(P+ 'red',[[0, '#f0684e'],[0.55, '#e23b3b'],[1, '#a82a28']])+
grad(P+ 'teal',[[0, '#2b9aa4'],[0.55, '#1b7f86'],[1, '#14666b']])+
grad(P+ 'brass',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']])+
grad(P+ 'steel',[[0, '#b9c4ca'],[0.55, '#8d9aa0'],[1, '#5d666c']])+
rad(P+ 'glow',[[0, '#fff3cf',0.85],[1, '#fff3cf',0]])+VIG;
return{defs,body:S};
}
function buildM8(){
const R=rng(88080),rr=(a,b)=>a+R()*(b-a);
const P= 'a8';
let S= '';const add=s=>{S+=s;};
const INK= '#4a2c50',PLUM= '#7a3b8f',GOLD= '#c98a12';
add('<rect x="0" y="0" width="800" height="420" fill="url(#' +P+ 'sky)"/>');
add('<circle cx="690" cy="96" r="90" fill="url(#' +P+ 'glow)"/><circle cx="690" cy="96" r="50" fill="#fff8e2"/><circle cx="690" cy="96" r="50" fill="none" stroke="#e8b34e" stroke-width="5" opacity="0.5"/>');
add(cloud(200,100,0.8,0.9, '#ffffff')+cloud(480,150,0.6,0.75, '#ffffff'));
add(bird(150,180,0.85,0.5, '#6e4a7a')+bird(206,156,0.6,0.4, '#6e4a7a')+bird(560,110,0.7,0.45, '#6e4a7a'));
add('<rect x="0" y="400" width="800" height="800" fill="url(#' +P+ 'grn)"/>');
function house(x,y,w,h,wall,roof,lean){
let g= '<g transform="rotate(' +lean+ ' ' +(x+w/2)+ ' ' +(y+h)+ ')">';
g+= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" fill="' +wall+ '" stroke="' +INK+ '" stroke-width="3.2"/>';
g+= '<path d="M' +(x-9)+ ' ' +y+ ' L' +(x+w/2)+ ' ' +(y-h*0.5)+ ' L' +(x+w+9)+ ' ' +y+ ' L' +(x+w-3)+ ' ' +(y+9)+ ' L' +(x+w/2)+ ' ' +(y-h*0.36)+ ' L' +(x+3)+ ' ' +(y+9)+ ' Z" fill="' +roof+ '"/>';
for(let r2=0;r2<3;r2++)for(let c2=0;c2<Math.floor(w/20);c2++)g+= '<path d="M' +(x+5+c2*20)+ ' ' +(y-5-r2*12)+ ' q10 8 20 0" fill="none" stroke="rgba(40,10,50,0.3)" stroke-width="3"/>';
for(const wx of[0.28,0.68]){
g+= '<rect x="' +(x+w*wx-11)+ '" y="' +(y+h*0.3)+ '" width="22" height="30" rx="9" fill="#ffe9ae" stroke="' +INK+ '" stroke-width="2.8"/>';
g+= '<rect x="' +(x+w*wx-15)+ '" y="' +(y+h*0.3+32)+ '" width="30" height="10" rx="4" fill="#a9743f"/>';
for(let i=0;i<3;i++)g+= '<circle cx="' +(x+w*wx-8+i*8)+ '" cy="' +(y+h*0.3+30)+ '" r="4" fill="' +(i%2? '#e8572a' : '#f06ba8')+ '"/>';
}
g+= '<rect x="' +(x+w*0.42)+ '" y="' +(y+h*0.58)+ '" width="' +w*0.18+ '" height="' +h*0.42+ '" rx="5" fill="#7d5027"/>';
return g+ '</g>';
}
add(house(14,420,104,128, '#ffe3ec',PLUM,-1.2));
add(house(128,402,92,146, '#e3f2ff', '#0e7c7b',1));
add(house(584,404,96,144, '#fff3cf', '#c65a35',-1));
add(house(688,424,100,124, '#e8f5e3',PLUM,1.4));
add(cobbles(R,400,580,1180,190,398,['#cbbad8', '#b8a6c4', '#dccdea', '#a28cb4'],38));
for(let i=0;i<6;i++)add('<ellipse cx="400" cy="' +(830+i*58)+ '" rx="' +(190+i*36)+ '" ry="' +(44+i*15)+ '" fill="none" stroke="#8f76a3" stroke-width="3.4" opacity="0.4"/>');
add(speck(R,300,8,792,600,1190,['#f6c8dd', '#ffffff', '#e3c2ef'],1.6,4.2,0.25,0.6));
add(speck(R,150,8,792,600,1190,['#8f76a3', '#e9d9c3'],1.6,4.6,0.12,0.28));
for(const lx of[196,604])add('<rect x="' +(lx-5)+ '" y="520" width="10" height="130" fill="' +INK+ '"/><circle cx="' +lx+ '" cy="506" r="13" fill="#fff3cf" stroke="' +GOLD+ '" stroke-width="3.2"/>');
{
const cols=['#e8572a', '#f5b82e', '#7a3b8f', '#f06ba8', '#0e7c7b'];
let g= '<path d="M196 522 Q400 578 604 522" fill="none" stroke="#8a6b4a" stroke-width="3"/>';
for(let i=1;i<15;i++){const t=i/15,x=196+t*408,y=522+Math.sin(t*Math.PI)*40;g+= '<path d="M' +(x-10)+ ' ' +y.toFixed(0)+ ' L' +(x+10)+ ' ' +y.toFixed(0)+ ' L' +x+ ' ' +(y+24).toFixed(0)+ ' Z" fill="' +cols[i%5]+ '"/>';}
add(g);
}
{
let g= '<g>';
g+= '<ellipse cx="400" cy="1004" rx="218" ry="40" fill="#71578a" opacity="0.35"/>';
g+= '<path d="M196 962 Q400 1006 604 962 L588 1014 Q400 1054 212 1014 Z" fill="#b8a6c4" stroke="#8f76a3" stroke-width="4"/>';
g+= '<ellipse cx="400" cy="962" rx="204" ry="34" fill="#7ec3e8"/>';
g+= '<ellipse cx="400" cy="962" rx="204" ry="34" fill="none" stroke="#e9d9c3" stroke-width="7"/>';
for(let i=0;i<4;i++)g+= '<ellipse cx="400" cy="962" rx="' +(60+i*42)+ '" ry="' +(11+i*7)+ '" fill="none" stroke="#ffffff" stroke-width="2.6" opacity="' +(0.5-i*0.08)+ '"/>';
g+= '<path d="M372 962 L380 856 L420 856 L428 962 Z" fill="#cbbad8" stroke="#8f76a3" stroke-width="3.6"/>';
g+= '<path d="M312 856 Q400 884 488 856 L478 830 Q400 854 322 830 Z" fill="#b8a6c4" stroke="#8f76a3" stroke-width="3.6"/>';
g+= '<ellipse cx="400" cy="832" rx="84" ry="16" fill="#7ec3e8"/>';
g+= '<path d="M382 832 L388 764 L412 764 L418 832 Z" fill="#cbbad8" stroke="#8f76a3" stroke-width="3.2"/>';
g+= '<path d="M344 764 Q400 782 456 764 L448 744 Q400 760 352 744 Z" fill="#b8a6c4" stroke="#8f76a3" stroke-width="3.2"/>';
g+= '<ellipse cx="400" cy="746" rx="54" ry="11" fill="#7ec3e8"/>';
g+= '<rect x="392" y="700" width="16" height="34" fill="#cbbad8" stroke="#8f76a3" stroke-width="3"/>';
g+= '<circle cx="400" cy="692" r="13" fill="url(#' +P+ 'gold)"/>';
for(const tier of[[400,746,120,90],[400,832,190,118]]){
for(let i=0;i<=10;i++){
const t=i/10,x=tier[0]+(t-0.5)*2*tier[2]*0.62,y=tier[1]+Math.pow(Math.abs(t-0.5)*2,1.6)*tier[3]-(1-Math.abs(t-0.5)*2)*16;
g+= '<path d="M' +(tier[0]+(t-0.5)*30)+ ' ' +(tier[1]-4)+ ' Q' +((tier[0]+(t-0.5)*30+x)/2)+ ' ' +(tier[1]-26)+ ' ' +x.toFixed(0)+ ' ' +y.toFixed(0)+ '" fill="none" stroke="#a8d8f2" stroke-width="3.2" opacity="0.75"/>';
g+= '<circle cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" r="2.8" fill="#d8f2ff"/>';
}
}
for(let i=0;i<14;i++){const a=-Math.PI/2+(i-7)*0.16,p=polar(400,684,26+(i%4)*9,a);g+= '<circle cx="' +p[0].toFixed(0)+ '" cy="' +p[1].toFixed(0)+ '" r="2.6" fill="#a8d8f2"/>';}
for(let i=0;i<22;i++){const x=rr(230,570),y=rr(944,980);g+= '<path d="M' +x.toFixed(0)+ ' ' +y.toFixed(0)+ ' l5 0 M' +(x+2.5).toFixed(0)+ ' ' +(y-2.5).toFixed(0)+ ' l0 5" stroke="#ffffff" stroke-width="1.8" opacity="0.8"/>';}
add(g+ '</g>');
}
for(let i=0;i<6;i++){
const a=i/6*Math.PI*2+0.5,x=400+Math.cos(a)*268,y=950+Math.sin(a)*108;
let g= '<path d="M' +(x-24)+ ' ' +y+ ' L' +(x+24)+ ' ' +y+ ' L' +(x+18)+ ' ' +(y+26)+ ' L' +(x-18)+ ' ' +(y+26)+ ' Z" fill="' +PLUM+ '"/>';
for(let k=0;k<5;k++)g+= '<circle cx="' +(x-16+k*8)+ '" cy="' +(y-5-(k%2)*4)+ '" r="5.4" fill="' +(k%2? '#f06ba8' : '#e8572a')+ '"/><circle cx="' +(x-14+k*8)+ '" cy="' +(y+1)+ '" r="5.6" fill="#3f8a4c"/>';
add(g);
}
for(const bx of[92,566]){
add('<g><rect x="' +bx+ '" y="694" width="142" height="12" rx="5" fill="#7d5027"/><rect x="' +bx+ '" y="716" width="142" height="10" rx="5" fill="#7d5027"/><path d="M' +(bx+8)+ ' 706 L' +(bx+8)+ ' 748 M' +(bx+134)+ ' 706 L' +(bx+134)+ ' 748" stroke="#543e20" stroke-width="7"/><rect x="' +(bx+46)+ '" y="672" width="50" height="16" rx="5" fill="' +PLUM+ '"/>'
+ '<circle cx="' +(bx+58)+ '" cy="668" r="6" fill="#e8572a"/><circle cx="' +(bx+71)+ '" cy="665" r="6" fill="#f06ba8"/><circle cx="' +(bx+84)+ '" cy="668" r="6" fill="#e8572a"/></g>');
}
for(const pg of[[322,742,1],[486,712,-1],[356,796,-1]]){
add('<g fill="#8d8fa8"><ellipse cx="' +pg[0]+ '" cy="' +pg[1]+ '" rx="14" ry="9.4"/><circle cx="' +(pg[0]+12*pg[2])+ '" cy="' +(pg[1]-8)+ '" r="6"/><path d="M' +(pg[0]-12*pg[2])+ ' ' +(pg[1]-2)+ ' l' +(-11*pg[2])+ ' -4 l3 8 Z" fill="#6e7089"/><circle cx="' +(pg[0]+14*pg[2])+ '" cy="' +(pg[1]-9)+ '" r="1.6" fill="#2c1a30"/></g>');
}
add('<g><rect x="66" y="906" width="138" height="88" rx="9" fill="#fff6df" stroke="' +INK+ '" stroke-width="3.6"/>'
+ '<path d="M58 906 L212 906 L196 862 L74 862 Z" fill="#f06ba8"/>'
+ '<path d="M74 862 L196 862 L188 884 L82 884 Z" fill="#fff6df"/>'
+ '<circle cx="98" cy="1006" r="19" fill="#37474e"/><circle cx="176" cy="1006" r="19" fill="#37474e"/><circle cx="98" cy="1006" r="7" fill="#c98a12"/><circle cx="176" cy="1006" r="7" fill="#c98a12"/>'
+ '<rect x="86" y="926" width="98" height="30" rx="6" fill="#bfe8f5"/>'
+ '<path d="M222 906 L222 830" stroke="#8a6b4a" stroke-width="5"/><path d="M222 830 Q186 792 150 806 Q196 800 222 830 Q248 800 294 806 Q258 792 222 830 Z" fill="#e8572a"/>'
+ '<g><path d="M96 856 l9 -22 l9 22 Z" fill="#e8b06a"/><circle cx="105" cy="830" r="10" fill="#f06ba8"/><path d="M124 856 l9 -22 l9 22 Z" fill="#e8b06a"/><circle cx="133" cy="830" r="10" fill="#fff6df"/></g></g>');
add('<g><rect x="588" y="1010" width="150" height="13" rx="5" fill="#7d5027"/><rect x="588" y="1036" width="150" height="11" rx="5" fill="#7d5027"/><path d="M596 1023 L596 1060 M730 1023 L730 1060" stroke="#543e20" stroke-width="7"/>'
+ '<g fill="#54432a"><ellipse cx="664" cy="1002" rx="26" ry="11"/><circle cx="642" cy="996" r="10.6"/><path d="M634 989 l-2 -8 l6 4 Z M648 988 l3 -7 l4 6 Z"/><path d="M688 1006 q15 -3 13 -14" fill="none" stroke="#54432a" stroke-width="5.4" stroke-linecap="round"/></g>'
+ '<g transform="rotate(14 640 1120)"><rect x="596" y="1096" width="88" height="50" rx="4" fill="#fdf6e0" stroke="#cbb894" stroke-width="2.6"/><path d="M606 1136 q16 -18 34 -8 q14 8 28 -4" fill="none" stroke="#b8a6c4" stroke-width="3" stroke-dasharray="6 5"/><circle cx="612" cy="1108" r="5" fill="#e8572a" opacity="0.7"/></g></g>');
add('<g transform="rotate(-18 250 900)"><path d="M214 884 Q250 850 286 884 Q268 876 250 886 Q232 876 214 884 Z" fill="#0e7c7b"/><path d="M250 868 L250 928" stroke="#54432a" stroke-width="4.4"/><path d="M250 928 q2 12 13 10" fill="none" stroke="#54432a" stroke-width="4.4"/></g>');
add(grass(R,14,[[180,560,640,1060],[40,840,230,1030],[570,960,760,1080]]));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#bcd9f7'],[0.6, '#dcecfb'],[1, '#f3e4f8']])+
grad(P+ 'grn',[[0, '#a28cb4'],[0.5, '#8f76a3'],[1, '#71578a']])+
grad(P+ 'gold',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']])+
rad(P+ 'glow',[[0, '#fff3cf',0.85],[1, '#fff3cf',0]])+VIG;
return{defs,body:S};
}
function buildM9(){
const R=rng(99090),rr=(a,b)=>a+R()*(b-a);
const P= 'a9';
let S= '';const add=s=>{S+=s;};
const INK= '#2c1a30',VERM= '#d93a2b',VERM_D= '#a82a20',GOLD= '#c98a12';
add('<rect x="0" y="0" width="800" height="460" fill="url(#' +P+ 'sky)"/>');
add(speck(R,235,6,794,14,330,['#ffffff', '#ffe9ae', '#d9c8ff'],1,2.4,0.35,0.95));
add('<circle cx="128" cy="104" r="34" fill="#fdf3d0"/><circle cx="114" cy="94" r="29" fill="#33204e"/>');
add('<path d="M552 128 Q586 102 622 124 L613 137 Q586 118 561 141 Z" fill="#241631"/>');
add('<rect x="0" y="430" width="800" height="770" fill="url(#' +P+ 'grn)"/>');
add(cobbles(R,400,600,1170,130,392,['#5d4660', '#4e3a52', '#6e5570', '#43304a'],40));
function duskHouse(x,y,w,h,roof){
let g= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" fill="#3a2440"/>';
g+= '<path d="M' +(x-8)+ ' ' +y+ ' L' +(x+w/2)+ ' ' +(y-h*0.34)+ ' L' +(x+w+8)+ ' ' +y+ ' Z" fill="' +roof+ '"/>';
for(let r2=0;r2<2;r2++)for(let c2=0;c2<Math.floor(w/20);c2++)g+= '<path d="M' +(x+4+c2*20)+ ' ' +(y-4-r2*11)+ ' q10 8 20 0" fill="none" stroke="rgba(0,0,0,0.4)" stroke-width="3"/>';
for(let i=0;i<3;i++)g+= '<rect x="' +(x+14+i*(w/3.4))+ '" y="' +(y+h*0.3)+ '" width="15" height="20" rx="3" fill="#ffd98a" opacity="' +rr(0.6,0.95).toFixed(2)+ '"/>';
g+= '<rect x="' +(x+w*0.4)+ '" y="' +(y+h*0.62)+ '" width="' +w*0.2+ '" height="' +h*0.38+ '" fill="#241631"/>';
return g;
}
add(duskHouse(6,452,120,190, '#241631'));
add(duskHouse(120,478,92,150, '#2c1a30'));
add(duskHouse(592,470,96,160, '#241631'));
add(duskHouse(682,448,112,196, '#2c1a30'));
add('<circle cx="400" cy="520" r="140" fill="url(#' +P+ 'glow)"/>');
add('<g fill="#5d2a4e"><path d="M330 520 L362 486 L394 520 Z"/><path d="M420 524 L456 484 L492 524 Z"/><rect x="300" y="512" width="30" height="26"/><rect x="486" y="508" width="26" height="30"/></g>');
add('<rect x="352" y="528" width="12" height="15" fill="#ffd98a"/><rect x="452" y="526" width="12" height="15" fill="#ffd98a"/>');
{
let g= '<g>';
g+= '<ellipse cx="400" cy="668" rx="215" ry="20" fill="#1c1024" opacity="0.45"/>';
g+= '<path d="M338 640 L462 640 L540 900 L260 900 Z" fill="#ffd98a" opacity="0.13"/>';
g+= '<path d="M296 668 L306 452 L330 452 L336 668 Z" fill="' +VERM+ '"/>';
g+= '<path d="M464 668 L470 452 L494 452 L504 668 Z" fill="' +VERM+ '"/>';
g+= '<path d="M296 668 L306 452 L330 452 L336 668 Z" fill="none" stroke="' +VERM_D+ '" stroke-width="4"/>';
g+= '<path d="M464 668 L470 452 L494 452 L504 668 Z" fill="none" stroke="' +VERM_D+ '" stroke-width="4"/>';
for(const bx of[290,458]){g+= '<rect x="' +bx+ '" y="640" width="52" height="30" rx="5" fill="#37474e"/>';g+= '<rect x="' +(bx+4)+ '" y="470" width="44" height="12" fill="' +GOLD+ '" opacity="0.9"/>';}
g+= '<path d="M196 402 Q400 362 604 402 Q612 430 596 438 Q400 402 204 438 Q188 430 196 402 Z" fill="' +VERM+ '" stroke="' +VERM_D+ '" stroke-width="4" stroke-linejoin="round"/>';
g+= '<rect x="390" y="382" width="20" height="58" fill="' +VERM_D+ '"/>';
g+= '<rect x="382" y="398" width="36" height="26" rx="5" fill="' +GOLD+ '"/>';
g+= '<path d="M238 470 Q400 448 562 470 L562 492 Q400 470 238 492 Z" fill="' +VERM+ '" stroke="' +VERM_D+ '" stroke-width="3.6"/>';
g+= '<rect x="252" y="540" width="296" height="15" rx="6" fill="' +VERM_D+ '"/>';
for(const kx of[318,470])g+= '<rect x="' +kx+ '" y="492" width="12" height="50" fill="' +VERM_D+ '"/>';
g+= '<g fill="#241631"><ellipse cx="400" cy="436" rx="13" ry="15"/><circle cx="400" cy="424" r="10"/><path d="M392 417 l-3 -7 l7 4 Z M408 417 l3 -7 l-7 4 Z"/><circle cx="396" cy="424" r="2.6" fill="#ffd98a"/><circle cx="404" cy="424" r="2.6" fill="#ffd98a"/></g>';
add(g+ '</g>');
}
const lantCols=['#ffd98a', '#f6a8c0', '#ffb59d', '#fff3cf'];
function lant(x0,y0,x1,y1,sag,n){
let g= '<path d="M' +x0+ ' ' +y0+ ' Q' +((x0+x1)/2)+ ' ' +(Math.max(y0,y1)+sag)+ ' ' +x1+ ' ' +y1+ '" fill="none" stroke="#1c1024" stroke-width="3"/>';
for(let i=1;i<n;i++){
const t=i/n,x=(1-t)*(1-t)*x0+2*(1-t)*t*((x0+x1)/2)+t*t*x1;
const y=(1-t)*(1-t)*y0+2*(1-t)*t*(Math.max(y0,y1)+sag)+t*t*y1,c=lantCols[i%4];
g+= '<circle cx="' +x.toFixed(0)+ '" cy="' +(y+15).toFixed(0)+ '" r="17" fill="' +c+ '" opacity="0.22"/>';
g+= '<ellipse cx="' +x.toFixed(0)+ '" cy="' +(y+15).toFixed(0)+ '" rx="10.5" ry="12.5" fill="' +c+ '"/>';
g+= '<rect x="' +(x-5).toFixed(0)+ '" y="' +(y+1).toFixed(0)+ '" width="10" height="4.6" rx="2" fill="#1c1024"/>';
}
return g;
}
add(lant(30,560,330,520,56,8)+lant(470,520,776,566,56,8)+lant(90,700,710,690,74,11));
for(const sb of[[150,560],[628,556]]){
add('<path d="M' +sb[0]+ ' ' +sb[1]+ ' L' +(sb[0]+26)+ ' ' +sb[1]+ '" stroke="#1c1024" stroke-width="5"/><rect x="' +(sb[0]+2)+ '" y="' +(sb[1]+4)+ '" width="24" height="40" rx="5" fill="#e9d9c3"/><circle cx="' +(sb[0]+14)+ '" cy="' +(sb[1]+24)+ '" r="6" fill="' +GOLD+ '"/>');
}
add('<g><rect x="648" y="902" width="86" height="118" rx="12" fill="#d93a2b" stroke="' +VERM_D+ '" stroke-width="4"/>'
+ '<path d="M648 940 a43 34 0 0 1 86 0 Z" fill="#e5484d"/>'
+ '<rect x="664" y="962" width="54" height="10" rx="5" fill="#7a1d14"/>'
+ '<rect x="662" y="984" width="58" height="24" rx="5" fill="#fff6df" opacity="0.9"/>'
+ '<rect x="640" y="1018" width="102" height="12" rx="5" fill="#37474e"/></g>');
add('<g><rect x="70" y="986" width="140" height="12" rx="5" fill="#5d3a52"/><rect x="70" y="1012" width="140" height="10" rx="5" fill="#5d3a52"/><path d="M78 998 L78 1036 M202 998 L202 1036" stroke="#3a2440" stroke-width="7"/>'
+ '<g transform="rotate(24 236 990)"><path d="M236 916 q30 4 28 30 q-1 14 -12 20 q14 4 15 20 q1 24 -25 26 q-27 1 -29 -24 q-1 -15 11 -21 q-12 -7 -11 -21 q2 -26 23 -30 Z" fill="#c98a12" stroke="#8f5f0d" stroke-width="3.4"/><circle cx="238" cy="968" r="11" fill="#3a2410"/><rect x="232" y="862" width="11" height="58" rx="4" fill="#5d3a1a"/><rect x="228" y="846" width="19" height="20" rx="4" fill="#3a2410"/></g></g>');
add('<g><path d="M44 800 L196 800" stroke="#37474e" stroke-width="7" stroke-linecap="round"/><path d="M58 800 L58 872 M182 800 L182 872" stroke="#37474e" stroke-width="6"/>'
+ '<path d="M96 800 q6 34 -3 58 q14 8 26 0 q-6 -26 -2 -58 Z" fill="#f5b82e"/><path d="M100 820 l18 3 M98 840 l19 3" stroke="#e8572a" stroke-width="5"/>'
+ '<path d="M126 800 q20 10 40 2 l0 14 q-20 8 -40 -2 Z" fill="#f5b82e"/></g>');
add(speck(R,52,20,780,760,1140,['#ffe9ae'],1.8,3.4,0.4,0.9));
add(speck(R,270,8,792,640,1160,['#2c1c34', '#7a6484'],1.6,4.6,0.12,0.26));
add('<rect x="0" y="1152" width="800" height="48" fill="#1d3a5c"/>');
add(speck(R,135,6,794,1156,1196,['#a8d8f2', '#ffffff'],1.3,3.2,0.25,0.65));
add(VIGR);
const defs=grad(P+ 'sky',[[0, '#241a44'],[0.5, '#4a2c6e'],[0.82, '#8a3a5e'],[1, '#c65a6e']])+
grad(P+ 'grn',[[0, '#4e3a52'],[0.5, '#43304a'],[1, '#2e2038']])+
rad(P+ 'glow',[[0, '#ffd98a',0.5],[1, '#ffd98a',0]])+VIG;
return{defs,body:S};
}
M['mural-1-10']=(function(){const sc=buildM1();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
M['mural-11-20']=(function(){const sc=buildM2();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
M['mural-21-30']=(function(){const sc=buildM3();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
M['mural-31-40']=(function(){const sc=buildM4();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
M['mural-41-50']=(function(){const sc=buildM5();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
M['mural-51-60']=(function(){const sc=buildM6();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
M['mural-61-70']=(function(){const sc=buildM7();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
M['mural-71-80']=(function(){const sc=buildM8();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
M['mural-91-100']=(function(){const sc=buildM9();return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>'+sc.defs+'</defs>'+sc.body+'</svg>';})();
})();
(function(){
function rng(seed){let t=seed>>>0;return()=>{t=(t*1664525+1013904223)>>>0;return t/4294967296;};}
function polar(cx,cy,r,a){return[cx+r*Math.cos(a),cy+r*Math.sin(a)];}
function gearD(cx,cy,rTip,rRoot,teeth,rot){
const pitch=Math.PI*2/teeth;
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
let d= '';
for(let deg=0;deg<360;deg+=1){
const th=deg*Math.PI/180+(rot||0),ph=((th%pitch)+pitch)%pitch/pitch;
const dist=Math.abs(ph-0.5)*2;
const r=rRoot+(rTip-rRoot)*(1-sstep(0.34,0.58,dist));
const p=polar(cx,cy,r,th-Math.PI/2);
d+=(deg===0? 'M' : 'L')+p[0].toFixed(1)+ ' ' +p[1].toFixed(1);
}
return d+ 'Z';
}
function smoothClosed(pts){
const n=pts.length;let d= 'M' +pts[0][0].toFixed(1)+ ' ' +pts[0][1].toFixed(1);
for(let i=0;i<n;i++){
const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];
const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6];
const c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[0])/6];
d+= 'C' +c1[0].toFixed(1)+ ' ' +c1[1].toFixed(1)+ ' ' +c2[0].toFixed(1)+ ' ' +c2[1].toFixed(1)+ ' ' +p2[0].toFixed(1)+ ' ' +p2[1].toFixed(1);
}
return d+ 'Z';
}
const f1=v=>Math.round(v*10)/10;
function cloud(R,cx,cy,sc,op,fill){
let g= '<g fill="' +fill+ '" opacity="' +op+ '">';
const puffs=[[-70,6,42],[-34,-12,52],[14,-16,58],[58,-2,44],[88,10,30],[-2,10,62]];
for(const p of puffs)g+= '<ellipse cx="' +f1(cx+p[0]*sc)+ '" cy="' +f1(cy+p[1]*sc)+ '" rx="' +f1(p[2]*sc)+ '" ry="' +f1(p[2]*0.52*sc)+ '"/>';
g+= '<rect x="' +f1(cx-105*sc)+ '" y="' +f1(cy)+ '" width="' +f1(210*sc)+ '" height="' +f1(14*sc)+ '" rx="' +f1(7*sc)+ '"/></g>';
return g;
}
function bird(x,y,sc,op,col){
return '<path d="M' +f1(x-13*sc)+ ' ' +f1(y)+ ' Q' +f1(x-5*sc)+ ' ' +f1(y-9*sc)+ ' ' +f1(x)+ ' ' +f1(y)+
' Q' +f1(x+5*sc)+ ' ' +f1(y-9*sc)+ ' ' +f1(x+13*sc)+ ' ' +f1(y)+ '" fill="none" stroke="' +col+ '" stroke-width="' +f1(3*sc)+ '" stroke-linecap="round" opacity="' +op+ '"/>';
}
function gravel(R,n,x0,x1,y0,y1,cols,rMin,rMax,avoid){
let g= '';
for(let i=0;i<n;i++){
const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0);
if(avoid&&avoid(x,y))continue;
g+= '<ellipse cx="' +f1(x)+ '" cy="' +f1(y)+ '" rx="' +f1(rMin+R()*(rMax-rMin))+ '" ry="' +f1((rMin+R()*(rMax-rMin))*0.55)+ '" fill="' +cols[(R()*cols.length)|0]+ '" opacity="' +f1(0.25+R()*0.4)+ '"/>';
}
return g;
}
function cobbles(R,x0,x1,y0,y1,rows,cols,light,dark){
let g= '';
for(let rI=0;rI<rows;rI++){
const t=rI/rows,y=y0+(y1-y0)*Math.pow(t,1.25);
const rh=6+26*Math.pow(t,1.25),off=(rI%2)*0.5;
for(let cI=0;cI<cols;cI++){
const cw=(x1-x0)/cols,x=x0+(cI+off)*cw+(R()-0.5)*3;
if(x>x1-cw*0.4)continue;
g+= '<rect x="' +f1(x)+ '" y="' +f1(y)+ '" width="' +f1(cw*0.86)+ '" height="' +f1(rh*0.8)+ '" rx="' +f1(rh*0.34)+ '" fill="' +(R()<0.5?dark:light)+ '" opacity="' +f1(0.5+R()*0.35)+ '"/>';
}
}
return g;
}
function stars(R,n,yMax,col){
let g= '';
for(let i=0;i<n;i++){
const x=R()*800,y=R()*yMax,r=0.8+R()*1.9;
g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(r)+ '" fill="' +col+ '" opacity="' +f1(0.25+R()*0.65)+ '"/>';
}
return g;
}
function grassTufts(R,n,x0,x1,y0,y1,col,avoid){
let g= '<g stroke="' +col+ '" stroke-linecap="round" fill="none">';
let placed=0,guard=0;
while(placed<n&&guard++<n*12){
const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0);
if(avoid&&avoid(x,y))continue;
const sc=0.7+R()*0.6;
for(let b=-2;b<=2;b++)g+= '<path d="M' +f1(x)+ ' ' +f1(y)+ ' Q' +f1(x+b*5*sc)+ ' ' +f1(y-9*sc)+ ' ' +f1(x+b*8.5*sc)+ ' ' +f1(y-15*sc)+ '" stroke-width="' +f1(2.6*sc)+ '" opacity="0.8"/>';
placed++;
}
return g+ '</g>';
}
function bunting(x0,y0,x1,y1,sag,n,cols,flagH){
let g= '<path d="M' +x0+ ' ' +y0+ ' Q' +f1((x0+x1)/2)+ ' ' +f1(Math.max(y0,y1)+sag)+ ' ' +x1+ ' ' +y1+ '" fill="none" stroke="#5d4630" stroke-width="3"/>';
for(let i=1;i<=n;i++){
const t=i/(n+1),mt=1-t;
const x=mt*mt*x0+2*mt*t*((x0+x1)/2)+t*t*x1;
const y=mt*mt*y0+2*mt*t*(Math.max(y0,y1)+sag)+t*t*y1;
g+= '<path d="M' +f1(x-flagH*0.55)+ ' ' +f1(y)+ ' L' +f1(x+flagH*0.55)+ ' ' +f1(y)+ ' L' +f1(x)+ ' ' +f1(y+flagH)+ ' Z" fill="' +cols[i%cols.length]+ '"/>';
}
return g;
}
function stringLights(x0,y0,x1,y1,sag,n,glow){
let g= '<path d="M' +x0+ ' ' +y0+ ' Q' +f1((x0+x1)/2)+ ' ' +f1(Math.max(y0,y1)+sag)+ ' ' +x1+ ' ' +y1+ '" fill="none" stroke="#4a3418" stroke-width="2.6"/>';
for(let i=1;i<=n;i++){
const t=i/(n+1),mt=1-t;
const x=mt*mt*x0+2*mt*t*((x0+x1)/2)+t*t*x1;
const y=mt*mt*y0+2*mt*t*(Math.max(y0,y1)+sag)+t*t*y1;
g+= '<line x1="' +f1(x)+ '" y1="' +f1(y)+ '" x2="' +f1(x)+ '" y2="' +f1(y+7)+ '" stroke="#4a3418" stroke-width="2"/>';
g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y+13)+ '" r="6" fill="' +glow+ '"/>';
g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y+13)+ '" r="11" fill="' +glow+ '" opacity="0.22"/>';
}
return g;
}
function lattice(x0,yBot,x1,yTop,halfBot,halfTop,col,sw,tiers){
let g= '<g stroke="' +col+ '" stroke-width="' +sw+ '" stroke-linecap="round">';
g+= '<path d="M' +f1(x0-halfBot)+ ' ' +yBot+ ' L' +f1(x0-halfTop)+ ' ' +yTop+ '"/>';
g+= '<path d="M' +f1(x0+halfBot)+ ' ' +yBot+ ' L' +f1(x0+halfTop)+ ' ' +yTop+ '"/>';
if(x1!==null){
g+= '<path d="M' +f1(x1-halfBot)+ ' ' +yBot+ ' L' +f1(x1-halfTop)+ ' ' +yTop+ '"/>';
g+= '<path d="M' +f1(x1+halfBot)+ ' ' +yBot+ ' L' +f1(x1+halfTop)+ ' ' +yTop+ '"/>';
}
for(let i=1;i<=tiers;i++){
const t=i/(tiers+1),y=yBot+(yTop-yBot)*t,h=halfBot+(halfTop-halfBot)*t;
g+= '<path d="M' +f1(x0-h)+ ' ' +f1(y)+ ' L' +f1(x0+h)+ ' ' +f1(y)+ '"/>';
const y2=yBot+(yTop-yBot)*(i+1)/(tiers+1),h2=halfBot+(halfTop-halfBot)*(i+1)/(tiers+1);
if(i<=tiers){
g+= '<path d="M' +f1(x0-h)+ ' ' +f1(y)+ ' L' +f1(x0+h2)+ ' ' +f1(y2)+ '"/>';
g+= '<path d="M' +f1(x0+h)+ ' ' +f1(y)+ ' L' +f1(x0-h2)+ ' ' +f1(y2)+ '"/>';
}
}
return g+ '</g>';
}
function awning(x,y,w,h,colA,colB,n){
let g= '';
const sw=w/n;
for(let i=0;i<n;i++){
g+= '<rect x="' +f1(x+i*sw)+ '" y="' +f1(y)+ '" width="' +f1(sw+0.6)+ '" height="' +f1(h)+ '" fill="' +(i%2?colA:colB)+ '"/>';
g+= '<circle cx="' +f1(x+(i+0.5)*sw)+ '" cy="' +f1(y+h)+ '" r="' +f1(sw/2)+ '" fill="' +(i%2?colA:colB)+ '"/>';
}
return g;
}
function lampGlow(cx,cy,r,col){
return '<circle cx="' +cx+ '" cy="' +cy+ '" r="' +r+ '" fill="' +col+ '" opacity="0.20"/><circle cx="' +cx+ '" cy="' +cy+ '" r="' +f1(r*0.45)+ '" fill="' +col+ '" opacity="0.35"/>';
}
function svgDoc(defs,body){
return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>' +defs+ '</defs>' +body+ '</svg>';
}
const BRASS=['#f6cd7d', '#e79a3c', '#c06f1d'],BRASS_INK= '#8f4f16';
const TEAL_D= '#0d4a50',TEAL= '#14666b',TEAL_L= '#1b7f86';
const CREAM= '#fff6df';
function scene110(){
const R=rng(110110),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
add('<rect x="0" y="0" width="800" height="470" fill="url(#m110sky)"/>');
add(stars(R,46,190, '#fff3cf'));
add('<circle cx="150" cy="330" r="118" fill="url(#m110sun)"/>');
add('<circle cx="150" cy="330" r="74" fill="#ffedb8"/>');
add('<circle cx="150" cy="330" r="60" fill="#fff6d8" opacity="0.75"/>');
add(cloud(R,560,110,0.8,0.8, '#ffe9c4'));
add(cloud(R,690,220,0.55,0.65, '#ffe9c4'));
add(cloud(R,330,84,0.6,0.7, '#fff3d0'));
add(bird(600,150,0.9,0.5, '#8a5a20')+bird(648,122,0.65,0.4, '#8a5a20'));
const SIL= '#9a6a35',SIL_D= '#7d5527';
add('<g fill="' +SIL+ '"><path d="M0 452 L0 388 L92 356 L196 388 L196 452 Z"/><path d="M196 452 L196 402 L300 402 L300 452 Z"/></g>');
add('<path d="M-6 394 L98 354 L202 394 L190 408 L98 370 L6 408 Z" fill="' +SIL_D+ '"/>');
add('<rect x="248" y="330" width="24" height="122" fill="' +SIL+ '"/><rect x="243" y="320" width="34" height="13" rx="3" fill="' +SIL_D+ '"/>');
for(let i=0;i<5;i++)add('<circle cx="' +f1(258+i*6)+ '" cy="' +f1(300-i*16)+ '" r="' +f1(6+i*2.4)+ '" fill="#fff3d0" opacity="' +f1(0.5-i*0.06)+ '"/>');
add('<g stroke="' +SIL_D+ '" stroke-width="6" stroke-linecap="round"><path d="M618 452 L634 386"/><path d="M726 452 L710 386"/><path d="M626 420 L718 420"/></g>');
add('<path d="M606 386 L606 340 Q606 326 620 326 L724 326 Q738 326 738 340 L738 386 Q672 398 606 386 Z" fill="' +SIL+ '"/>');
add('<path d="M596 328 L672 290 L748 328 L734 336 L672 302 L610 336 Z" fill="' +SIL_D+ '"/>');
add('<rect x="0" y="446" width="800" height="754" fill="url(#m110gnd)"/>');
add('<path d="M0 470 L800 452 L800 500 L0 520 Z" fill="#8a6238" opacity="0.5"/>');
add('<path d="M238 1080 L586 1080 L640 1200 L180 1200 Z" fill="#7e6a50"/>');
add('<path d="M252 1092 L572 1092 L616 1200 L206 1200 Z" fill="#8d7757"/>');
add(lattice(618,1078,null,470,64,40, '#6e4a22',9,11));
add('<rect x="540" y="452" width="168" height="26" rx="6" fill="#7d5527"/>');
add('<rect x="540" y="452" width="168" height="9" rx="4" fill="#9a6a35"/>');
for(const ay of[600,742,884]){
add('<path d="M560 ' +ay+ ' L478 ' +(ay+8)+ '" stroke="#6e4a22" stroke-width="13" stroke-linecap="round"/>');
add('<rect x="452" y="' +(ay-4)+ '" width="34" height="26" rx="5" fill="#7d5527"/>');
add('<circle cx="469" cy="' +(ay+9)+ '" r="5" fill="#f6cd7d"/>');
}
add('<path d="M618 452 L618 402 L392 402" stroke="#6e4a22" stroke-width="10" stroke-linecap="round" fill="none"/>');
add('<path d="M618 402 L470 452" stroke="#6e4a22" stroke-width="6" fill="none"/>');
add('<line x1="428" y1="402" x2="428" y2="470" stroke="#4a3418" stroke-width="3.4"/>');
add('<rect x="416" y="470" width="24" height="16" rx="3" fill="#7d5527"/>');
add('<g>');
add('<path d="M318 1006 Q268 1086 262 1140 L322 1140 Q326 1080 330 1030 Z" fill="' +TEAL+ '"/>');
add('<path d="M506 1006 Q556 1086 562 1140 L502 1140 Q498 1080 494 1030 Z" fill="' +TEAL+ '"/>');
add('<path d="M318 1006 Q290 1070 284 1128 L322 1128 Q326 1076 330 1034 Z" fill="' +TEAL_L+ '" opacity="0.8"/>');
add('<path d="M506 1006 Q534 1070 540 1128 L502 1128 Q498 1076 494 1034 Z" fill="' +TEAL_D+ '" opacity="0.55"/>');
add('<path d="M330 1030 L330 640 Q330 520 412 452 Q494 520 494 640 L494 1030 Q412 1058 330 1030 Z" fill="url(#m110body)"/>');
add('<path d="M356 556 Q412 470 468 556 Q412 532 356 556 Z" fill="' +TEAL+ '"/>');
add('<circle cx="412" cy="452" r="10" fill="url(#m110brass)"/>');
add('<path d="M330 700 Q412 726 494 700 L494 742 Q412 768 330 742 Z" fill="' +TEAL+ '" opacity="0.9"/>');
add('<path d="M330 958 Q412 984 494 958 L494 996 Q412 1022 330 996 Z" fill="' +TEAL+ '" opacity="0.9"/>');
for(const py of[620,806]){
add('<circle cx="412" cy="' +py+ '" r="37" fill="url(#m110brass)"/>');
add('<circle cx="412" cy="' +py+ '" r="27" fill="#bfe6ea"/>');
add('<circle cx="412" cy="' +py+ '" r="27" fill="none" stroke="' +BRASS_INK+ '" stroke-width="3"/>');
add('<ellipse cx="402" cy="' +(py-9)+ '" rx="11" ry="7" fill="#ffffff" opacity="0.65"/>');
}
add('<path d="M348 640 L348 1010 M476 640 L476 1010" stroke="#d8c49a" stroke-width="3" fill="none" opacity="0.8"/>');
for(let i=0;i<26;i++){const y=660+i*13.4;add('<circle cx="348" cy="' +f1(y)+ '" r="2.6" fill="#c9ae76"/><circle cx="476" cy="' +f1(y)+ '" r="2.6" fill="#c9ae76"/>');}
for(let i=0;i<15;i++){const x=344+i*9.4;add('<circle cx="' +f1(x)+ '" cy="876" r="2.6" fill="#c9ae76"/>');}
add('<rect x="330" y="862" width="164" height="28" fill="#e8d9b0" opacity="0.55"/>');
add('<path d="M344 1036 L480 1036 L466 1096 L358 1096 Z" fill="#5d4630"/>');
add('<path d="M372 1096 L452 1096 L440 1136 L384 1136 Z" fill="#3f2f1c"/>');
add('<ellipse cx="412" cy="1138" rx="30" ry="7" fill="#241a0e"/>');
add('<g stroke="#6e4a22" stroke-width="7" stroke-linecap="round"><path d="M296 1140 L296 620"/><path d="M296 700 L336 700"/><path d="M296 830 L336 830"/><path d="M296 960 L336 960"/><path d="M296 700 L336 830" stroke-width="4"/><path d="M296 830 L336 700" stroke-width="4"/><path d="M296 830 L336 960" stroke-width="4"/><path d="M296 960 L336 830" stroke-width="4"/></g>');
add('<rect x="284" y="606" width="66" height="12" rx="4" fill="#7d5527"/>');
add('</g>');
{
let g= '<g fill="#fff8ea">';
const puffs=[[330,1150,30],[368,1168,38],[420,1174,42],[472,1164,34],[505,1146,24],[300,1168,22],[392,1186,30],[452,1188,26]];
for(const p of puffs)g+= '<ellipse cx="' +p[0]+ '" cy="' +p[1]+ '" rx="' +p[2]+ '" ry="' +f1(p[2]*0.42)+ '" opacity="' +rr(0.35,0.6).toFixed(2)+ '"/>';
add(g+ '</g>');
}
function flood(x,yBase,yTop){
let g= '<path d="M' +x+ ' ' +yBase+ ' L' +x+ ' ' +yTop+ '" stroke="#5d4630" stroke-width="9" stroke-linecap="round"/>';
g+= '<rect x="' +(x-34)+ '" y="' +(yTop-16)+ '" width="68" height="26" rx="6" fill="#4a3418"/>';
for(const dx of[-20,0,20]){g+= '<circle cx="' +(x+dx)+ '" cy="' +(yTop-3)+ '" r="7.5" fill="#ffe9ae"/>';g+=lampGlow(x+dx,yTop-3,17, '#ffd98a');}
return g;
}
add(flood(96,1150,800));
add(flood(716,1160,836));
function drum(x,y,sc,body,band){
return '<g><rect x="' +f1(x-26*sc)+ '" y="' +f1(y-62*sc)+ '" width="' +f1(52*sc)+ '" height="' +f1(62*sc)+ '" rx="' +f1(7*sc)+ '" fill="' +body+ '"/>' +
'<rect x="' +f1(x-26*sc)+ '" y="' +f1(y-44*sc)+ '" width="' +f1(52*sc)+ '" height="' +f1(8*sc)+ '" fill="' +band+ '"/>' +
'<rect x="' +f1(x-26*sc)+ '" y="' +f1(y-20*sc)+ '" width="' +f1(52*sc)+ '" height="' +f1(8*sc)+ '" fill="' +band+ '"/>' +
'<ellipse cx="' +f1(x)+ '" cy="' +f1(y-62*sc)+ '" rx="' +f1(26*sc)+ '" ry="' +f1(7*sc)+ '" fill="' +band+ '"/></g>';
}
add(drum(120,1096,1.15, '#c65a35', '#a03e22'));
add(drum(178,1118,0.95,TEAL,TEAL_D));
add(drum(84,1130,0.85, '#e79a3c', '#c06f1d'));
add(drum(668,1110,1.0,TEAL,TEAL_D));
function crate(x,y,s,tone){
return '<g><rect x="' +x+ '" y="' +y+ '" width="' +s+ '" height="' +s+ '" rx="5" fill="' +tone+ '"/>' +
'<path d="M' +x+ ' ' +y+ ' L' +(x+s)+ ' ' +(y+s)+ ' M' +(x+s)+ ' ' +y+ ' L' +x+ ' ' +(y+s)+ '" stroke="#6e4a22" stroke-width="5" opacity="0.55"/>' +
'<rect x="' +x+ '" y="' +y+ '" width="' +s+ '" height="' +s+ '" rx="5" fill="none" stroke="#6e4a22" stroke-width="5"/></g>';
}
add(crate(596,1052,62, '#a9743f'));
add(crate(664,1052,62, '#bd8b52'));
add(crate(630,992,58, '#a9743f'));
for(const cc of[[238,1152,34],[560,1166,28]]){
let g= '';
for(let i=0;i<4;i++)g+= '<ellipse cx="' +cc[0]+ '" cy="' +f1(cc[1]-i*7)+ '" rx="' +f1(cc[2]-i*3)+ '" ry="' +f1((cc[2]-i*3)*0.34)+ '" fill="none" stroke="#3f2f1c" stroke-width="6"/>';
add(g);
}
add('<g transform="translate(196 1030) rotate(-24)"><rect x="-9" y="-52" width="18" height="72" rx="8" fill="#7e8c93"/><path d="M-13 -52 A17 17 0 1 1 13 -52 L5 -44 A8.5 8.5 0 1 0 -5 -44 Z" fill="#7e8c93"/><rect x="-7" y="16" width="14" height="34" rx="6" fill="#c65a35"/></g>');
add('<g transform="translate(300 1180) rotate(68)"><rect x="-5" y="-44" width="10" height="52" rx="4" fill="#b9c4c9"/><rect x="-10" y="6" width="20" height="30" rx="8" fill="#e79a3c"/></g>');
function cone(x,y,s){
return '<g><path d="M' +f1(x-15*s)+ ' ' +f1(y)+ ' L' +f1(x)+ ' ' +f1(y-44*s)+ ' L' +f1(x+15*s)+ ' ' +f1(y)+ ' Z" fill="#e8572a"/>' +
'<rect x="' +f1(x-9.5*s)+ '" y="' +f1(y-27*s)+ '" width="' +f1(19*s)+ '" height="' +f1(9*s)+ '" fill="#fff6df"/>' +
'<rect x="' +f1(x-19*s)+ '" y="' +f1(y)+ '" width="' +f1(38*s)+ '" height="' +f1(7*s)+ '" rx="3" fill="#c2431f"/></g>';
}
add(cone(238,1018,1)+cone(600,1006,0.9)+cone(150,990,0.8)+cone(700,960,0.75));
add(gravel(R,1900,8,792,470,1192,['#6e4f30', '#7d5a38', '#5d4630', '#8d6a42'],2.5,7,(x,y)=>(x>248&&x<582&&y<1160)||(x>536&&x<724&&y>440&&y<1090)));
{
let g= '';
for(let i=0;i<30;i++){const t=i/29,x=196+t*428,y=1086+t*6;g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="4" fill="#4a3418"/>';}
for(let i=0;i<60;i++){const x=rr(16,784),y=rr(960,1184);g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(2,3.6))+ '" fill="#3f2f1c" opacity="' +f1(rr(0.4,0.8))+ '"/>';}
add(g);
}
add('<ellipse cx="238" cy="952" rx="48" ry="11" fill="#ffe1a0" opacity="0.16"/><ellipse cx="230" cy="950" rx="24" ry="5" fill="#fff3cf" opacity="0.22"/>');
add(grassTufts(R,26,10,790,480,1190, '#3e7d4c',(x,y)=>(x>170&&x<660&&y>1040)||(x>250&&x<580&&y<1150)||(x>540&&x<720&&y>440&&y<1090)));
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m110vig)"/>');
const DEFS=
'<linearGradient id="m110sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c873"/><stop offset="0.55" stop-color="#f4a95c"/><stop offset="1" stop-color="#eda23f"/></linearGradient>' +
'<radialGradient id="m110sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.9"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
'<linearGradient id="m110gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7c52"/><stop offset="0.4" stop-color="#86694a"/><stop offset="1" stop-color="#6b4f30"/></linearGradient>' +
'<linearGradient id="m110body" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset="0.55" stop-color="#fdf3da"/><stop offset="1" stop-color="#f0dfba"/></linearGradient>' +
'<linearGradient id="m110brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' +BRASS[0]+ '"/><stop offset="0.55" stop-color="' +BRASS[1]+ '"/><stop offset="1" stop-color="' +BRASS[2]+ '"/></linearGradient>' +
'<radialGradient id="m110vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#3c2208" stop-opacity="0"/><stop offset="1" stop-color="#3c2208" stop-opacity="0.16"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene120(){
const R=rng(120120),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
const PUR= '#7a3b8f',PUR_D= '#5d2a6e',GOLD= '#c98a12';
add('<rect x="0" y="0" width="800" height="430" fill="url(#m120sky)"/>');
add('<circle cx="652" cy="128" r="86" fill="url(#m120sun)"/>');
add('<circle cx="652" cy="128" r="50" fill="#fff3cf"/>');
add(cloud(R,150,100,0.85,0.8, '#fdf0dd'));
add(cloud(R,380,66,0.55,0.65, '#fdf0dd'));
add(cloud(R,90,226,0.5,0.55, '#f7e3ee'));
add(bird(240,170,0.9,0.5, '#6e4460')+bird(288,146,0.62,0.4, '#6e4460'));
add('<g fill="#8a5a7e"><path d="M0 430 L0 356 L84 330 L160 356 L160 430 Z"/><path d="M160 430 L160 372 L258 372 L258 430 Z"/><path d="M540 430 L540 366 L636 340 L724 366 L724 430 Z"/><path d="M724 430 L724 380 L800 380 L800 430 Z"/></g>');
add('<g fill="#75506a"><path d="M-4 362 L84 328 L164 362 L154 374 L84 344 L6 374 Z"/><path d="M532 372 L636 338 L732 372 L722 384 L636 354 L542 384 Z"/></g>');
for(const wx of[36,196,566,668,752])add('<rect x="' +wx+ '" y="392" width="16" height="21" rx="3" fill="#ffe9ae" opacity="0.85"/>');
add('<rect x="0" y="424" width="800" height="776" fill="url(#m120gnd)"/>');
add(cobbles(R,6,794,440,1196,26,15, '#a8836a', '#8a6a52'));
add(gravel(R,520,8,792,446,1192,['#77604a', '#8a6f52', '#66503c'],1.6,4,(x,y)=>(x>236&&x<564&&y>856&&y<1096)||(x>16&&x<252&&y>496&&y<724)||(x>626&&x<774&&y>586&&y<824)||(x>276&&x<524&&y>420&&y<660)));
{
let g= '<g stroke="#4a2c46" stroke-linecap="round">';
g+= '<path d="M296 640 L368 268 M504 640 L432 268" stroke-width="13"/>';
g+= '<path d="M312 640 L376 300 M488 640 L424 300" stroke-width="6" opacity="0.75"/>';
for(let i=0;i<6;i++){
const t=i/6,y0=622-t*150,y1=622-(t+1/6)*150;
const xl0=296+(368-296)*(640-y0)/372*0+296*0+(368-296)*((640-y0)/372),xr0=504-(504-432)*((640-y0)/372);
const xl1=296+(368-296)*((640-y1)/372),xr1=504-(504-432)*((640-y1)/372);
g+= '<path d="M' +f1(xl0)+ ' ' +f1(y0)+ ' L' +f1(xr1)+ ' ' +f1(y1)+ '" stroke-width="4.6"/>';
g+= '<path d="M' +f1(xr0)+ ' ' +f1(y0)+ ' L' +f1(xl1)+ ' ' +f1(y1)+ '" stroke-width="4.6"/>';
}
g+= '<path d="M310 560 Q400 500 490 560" stroke-width="9" fill="none"/>';
for(const ry of[452,520,592]){
const t=(640-ry)/372,xl=296+72*t,xr=504-72*t;
g+= '<path d="M' +f1(xl)+ ' ' +ry+ ' L' +f1(xr)+ ' ' +ry+ '" stroke-width="5.4"/>';
}
g+= '<path d="M338 268 L462 268 L446 226 L354 226 Z" stroke-width="0" fill="#4a2c46"/>';
g+= '<path d="M362 226 L400 118 L438 226" stroke-width="9" fill="none"/>';
g+= '<path d="M374 178 L426 178" stroke-width="6"/>';
g+= '<path d="M400 118 L400 78" stroke-width="6"/>';
add(g+ '</g>');
add('<circle cx="400" cy="70" r="8" fill="' +GOLD+ '"/>');
add('<rect x="330" y="252" width="140" height="12" rx="5" fill="' +GOLD+ '"/>');
for(const wx of[372,396,420])add('<rect x="' +wx+ '" y="232" width="12" height="16" rx="3" fill="#ffe9ae"/>');
}
{
let g= '';
for(let ring=0;ring<3;ring++){
const rr2=218+ring*30,n=26+ring*8;
for(let i=0;i<n;i++){const p=polar(400,982,rr2,i/n*Math.PI*2);g+= '<circle cx="' +f1(p[0])+ '" cy="' +f1(p[1])+ '" r="6" fill="' +(i%2? '#7a3b8f' : '#c98a12')+ '" opacity="0.55"/>';}
}
for(let i=0;i<150;i++){const x=rr(14,786),y=rr(1050,1186);g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(1.4,2.8))+ '" fill="#5d4630" opacity="' +f1(rr(0.2,0.45))+ '"/>';}
add(g);
}
add('<g><rect x="30" y="560" width="196" height="150" rx="8" fill="#6e4460"/>');
add('<rect x="46" y="592" width="52" height="66" rx="5" fill="#ffe9ae" opacity="0.9"/><rect x="116" y="592" width="52" height="66" rx="5" fill="#ffe9ae" opacity="0.9"/>');
add(awning(16,516,228,34,PUR,CREAM,7));
add('<rect x="14" y="510" width="228" height="10" rx="5" fill="' +PUR_D+ '"/>');
for(const tb of[[86,800],[168,872]]){
add('<ellipse cx="' +tb[0]+ '" cy="' +tb[1]+ '" rx="34" ry="10" fill="#fff6df"/>');
add('<rect x="' +(tb[0]-4)+ '" y="' +tb[1]+ '" width="8" height="34" fill="#4a2c46"/>');
add('<path d="M' +(tb[0]-46)+ ' ' +(tb[1]-2)+ ' Q' +tb[0]+ ' ' +(tb[1]-52)+ ' ' +(tb[0]+46)+ ' ' +(tb[1]-2)+ ' Z" fill="' +GOLD+ '"/>');
add('<line x1="' +tb[0]+ '" y1="' +(tb[1]-26)+ '" x2="' +tb[0]+ '" y2="' +(tb[1]-2)+ '" stroke="#4a2c46" stroke-width="4"/>');
add('<circle cx="' +tb[0]+ '" cy="' +(tb[1]-6)+ '" r="6" fill="#e23b3b"/>');
}
add('</g>');
add('<g><rect x="636" y="600" width="92" height="196" rx="9" fill="' +PUR+ '"/>');
add('<rect x="636" y="600" width="92" height="26" rx="9" fill="' +PUR_D+ '"/>');
add('<circle cx="682" cy="613" r="8" fill="' +GOLD+ '"/>');
for(let rI=0;rI<3;rI++)for(let cI=0;cI<2;cI++)add('<rect x="' +(648+cI*36)+ '" y="' +(640+rI*44)+ '" width="28" height="36" rx="4" fill="#ffe9ae" opacity="0.92"/>');
add('<rect x="630" y="792" width="104" height="12" rx="5" fill="' +PUR_D+ '"/></g>');
add('<g><rect x="600" y="1006" width="86" height="62" rx="7" fill="#7d5027"/>');
add('<path d="M612 1006 L612 1068 M674 1006 L674 1068" stroke="#5d3a1e" stroke-width="6"/>');
add('<path d="M643 1006 L643 940" stroke="#5d3a1e" stroke-width="7"/>');
add('<path d="M636 948 L576 838 L664 800 L652 942 Z" fill="url(#m120brass)"/>');
add('<path d="M636 948 L576 838 L664 800 L652 942 Z" fill="none" stroke="#8f4f16" stroke-width="3.4"/>');
add('<ellipse cx="620" cy="819" rx="52" ry="27" fill="url(#m120brass)" transform="rotate(-24 620 819)"/>');
add('<ellipse cx="620" cy="819" rx="38" ry="18" fill="#8f4f16" transform="rotate(-24 620 819)"/>');
add('<ellipse cx="620" cy="819" rx="24" ry="10" fill="#5d3410" transform="rotate(-24 620 819)"/>');
add('<circle cx="643" cy="1024" r="10" fill="url(#m120brass)"/></g>');
add('<ellipse cx="400" cy="986" rx="196" ry="52" fill="#8a6a9e"/>');
add('<ellipse cx="400" cy="976" rx="182" ry="46" fill="#7fb3d9"/>');
add('<ellipse cx="400" cy="972" rx="150" ry="36" fill="#a8d8f2"/>');
add('<path d="M330 1000 Q400 1026 470 1000 L462 1052 Q400 1072 338 1052 Z" fill="' +PUR_D+ '"/>');
add('<rect x="382" y="872" width="36" height="104" rx="10" fill="' +PUR_D+ '"/>');
add('<ellipse cx="400" cy="876" rx="58" ry="16" fill="#8a6a9e"/>');
add('<ellipse cx="400" cy="870" rx="46" ry="12" fill="#a8d8f2"/>');
add('<circle cx="400" cy="838" r="15" fill="url(#m120brass)"/>');
{
let g= '<g stroke="#dff2fc" fill="none" stroke-linecap="round">';
for(const dx of[-64,-32,0,32,64])g+= '<path d="M400 852 Q' +(400+dx*0.5)+ ' ' +(896)+ ' ' +(400+dx)+ ' 958" stroke-width="4.4" opacity="0.85"/>';
for(const dx of[-110,-84,84,110])g+= '<path d="M400 884 Q' +(400+dx*0.4)+ ' 930 ' +(400+dx)+ ' 966" stroke-width="3.6" opacity="0.7"/>';
add(g+ '</g>');
let sp= '';
for(let i=0;i<90;i++){const x=rr(230,570),y=rr(930,1000);sp+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(1.2,2.8))+ '" fill="#ffffff" opacity="' +f1(rr(0.3,0.8))+ '"/>';}
add(sp);
}
for(const lp of[[268,700],[532,700],[120,1050],[680,1086]]){
add('<path d="M' +lp[0]+ ' ' +lp[1]+ ' L' +lp[0]+ ' ' +(lp[1]-96)+ '" stroke="#4a2c46" stroke-width="7" stroke-linecap="round"/>');
add('<path d="M' +(lp[0]-13)+ ' ' +(lp[1]-84)+ ' L' +lp[0]+ ' ' +(lp[1]-112)+ ' L' +(lp[0]+13)+ ' ' +(lp[1]-84)+ ' Z" fill="#4a2c46"/>');
add(lampGlow(lp[0],lp[1]-96,24, '#ffd98a'));
add('<circle cx="' +lp[0]+ '" cy="' +(lp[1]-96)+ '" r="8" fill="#ffe9ae"/>');
}
for(const pl of[[286,1108],[514,1108],[66,940]]){
add('<path d="M' +(pl[0]-34)+ ' ' +pl[1]+ ' L' +(pl[0]+34)+ ' ' +pl[1]+ ' L' +(pl[0]+26)+ ' ' +(pl[1]+34)+ ' L' +(pl[0]-26)+ ' ' +(pl[1]+34)+ ' Z" fill="#a03e22"/>');
let sh= '';
for(let i=0;i<14;i++){const a=rr(0,6.28),d=rr(0,22);sh+= '<circle cx="' +f1(pl[0]+Math.cos(a)*d)+ '" cy="' +f1(pl[1]-16+Math.sin(a)*d*0.6)+ '" r="' +f1(rr(10,17))+ '" fill="' +(R()<0.5? '#3f8a4c' : '#57a85a')+ '"/>';}
add(sh);
add('<circle cx="' +(pl[0]-12)+ '" cy="' +(pl[1]-22)+ '" r="5" fill="#e87aa8"/><circle cx="' +(pl[0]+14)+ '" cy="' +(pl[1]-12)+ '" r="4.4" fill="#e87aa8"/>');
}
for(const pg of[[330,1096,1],[470,1130,-1],[250,1170,1],[560,1166,-1],[410,1180,1]]){
add('<g transform="translate(' +pg[0]+ ' ' +pg[1]+ ') scale(' +pg[2]+ ' 1)"><ellipse cx="0" cy="0" rx="13" ry="9" fill="#8d99a0"/><circle cx="10" cy="-7" r="6" fill="#6a7a72"/><path d="M-12 -2 L-22 -7 L-20 3 Z" fill="#6a7a72"/><circle cx="12" cy="-8" r="1.6" fill="#26333a"/></g>');
}
add('<g transform="translate(596 1136) rotate(-12)"><rect x="-30" y="-19" width="60" height="38" rx="4" fill="#fdf6e0"/><path d="M-30 -19 L0 6 L30 -19" stroke="#d8c49a" stroke-width="3.4" fill="none"/></g>');
add('<g><rect x="556" y="1050" width="34" height="52" rx="7" fill="#c22e2e"/><rect x="556" y="1050" width="34" height="13" rx="6" fill="#8f1f1f"/><rect x="563" y="1072" width="20" height="5" rx="2.4" fill="#4a1414"/></g>');
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m120vig)"/>');
const DEFS=
'<linearGradient id="m120sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d5f2"/><stop offset="0.55" stop-color="#f2c9a0"/><stop offset="1" stop-color="#f2a83e"/></linearGradient>' +
'<radialGradient id="m120sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
'<linearGradient id="m120gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7c62"/><stop offset="0.5" stop-color="#86694e"/><stop offset="1" stop-color="#6e5138"/></linearGradient>' +
'<linearGradient id="m120brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' +BRASS[0]+ '"/><stop offset="0.55" stop-color="' +BRASS[1]+ '"/><stop offset="1" stop-color="' +BRASS[2]+ '"/></linearGradient>' +
'<radialGradient id="m120vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1440" stop-opacity="0"/><stop offset="1" stop-color="#2c1440" stop-opacity="0.18"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene130(){
const R=rng(130130),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
add('<rect x="0" y="0" width="800" height="460" fill="url(#m130sky)"/>');
add('<circle cx="668" cy="150" r="96" fill="url(#m130sun)"/>');
add('<circle cx="668" cy="150" r="56" fill="#fff3cf"/>');
add(cloud(R,150,108,0.85,0.85, '#fff3d0'));
add(cloud(R,420,66,0.6,0.7, '#fff3d0'));
add(cloud(R,240,216,0.5,0.55, '#ffeec9'));
add(bird(180,260,0.9,0.5, '#7a4d16')+bird(228,236,0.65,0.4, '#7a4d16')+bird(560,268,0.8,0.45, '#7a4d16'));
add('<rect x="0" y="436" width="800" height="764" fill="url(#m130gnd)"/>');
add(lattice(120,1080,null,240,40,26, '#8a5a20',8,13));
add('<path d="M94 240 L706 208" stroke="#8a5a20" stroke-width="11" stroke-linecap="round"/>');
add('<path d="M94 240 L30 252" stroke="#8a5a20" stroke-width="11" stroke-linecap="round"/>');
add('<path d="M120 240 L330 224 M120 240 L560 216" stroke="#8a5a20" stroke-width="4" fill="none"/>');
add('<path d="M330 224 L330 300 M560 216 L560 268" stroke="#4a3418" stroke-width="3"/>');
add('<rect x="312" y="300" width="36" height="20" rx="4" fill="#6e4a22"/>');
add('<g><rect x="452" y="268" width="216" height="17" rx="3" fill="#7e8c93"/><rect x="452" y="292" width="216" height="17" rx="3" fill="#7e8c93"/><rect x="548" y="268" width="16" height="41" fill="#7e8c93"/>');
for(let i=0;i<10;i++)add('<circle cx="' +f1(466+i*21)+ '" cy="276" r="3" fill="#4c5a60"/>');
add('</g>');
add('<rect x="20" y="238" width="34" height="30" rx="4" fill="#6e4a22"/>');
{
let g= '<g fill="#5d6a70">';
const cols=[268,356,444,532];
for(const cx of cols)g+= '<rect x="' +(cx-9)+ '" y="560" width="18" height="470" rx="3"/>';
for(const by of[560,716,872]){g+= '<rect x="252" y="' +by+ '" width="452" height="20" rx="3"/>';}
g+= '<rect x="252" y="1028" width="452" height="22" rx="3"/>';
for(const cx of cols)for(const by of[560,716,872,1028])g+= '<rect x="' +(cx-15)+ '" y="' +(by+2)+ '" width="30" height="16" rx="3" fill="#4c5a60"/>';
add(g+ '</g>');
let rv= '';
for(const cx of cols)for(let i=0;i<16;i++)rv+= '<circle cx="' +cx+ '" cy="' +f1(592+i*27)+ '" r="2.8" fill="#39434a"/>';
for(const by of[570,726,882])for(let i=0;i<20;i++)rv+= '<circle cx="' +f1(268+i*22)+ '" cy="' +by+ '" r="2.8" fill="#39434a"/>';
add(rv);
add('<g stroke="#4c5a60" stroke-width="6"><path d="M268 580 L356 700"/><path d="M356 580 L268 700"/><path d="M444 580 L532 700"/><path d="M532 580 L444 700"/></g>');
add('<rect x="258" y="540" width="440" height="14" rx="4" fill="#9aa4a8"/>');
let rb= '';
for(let i=0;i<26;i++)rb+= '<line x1="' +f1(268+i*16.6)+ '" y1="540" x2="' +f1(268+i*16.6)+ '" y2="524" stroke="#7e8c93" stroke-width="3.4"/>';
add(rb);
add('<rect x="452" y="736" width="168" height="128" fill="#e8572a" opacity="0.30"/>');
let mesh= '<g stroke="#e8572a" stroke-width="2" opacity="0.5">';
for(let i=0;i<9;i++)mesh+= '<line x1="' +(452+i*21)+ '" y1="736" x2="' +(452+i*21)+ '" y2="864"/>';
for(let i=0;i<7;i++)mesh+= '<line x1="452" y1="' +(736+i*21)+ '" x2="620" y2="' +(736+i*21)+ '"/>';
add(mesh+ '</g>');
}
add('<g><path d="M612 1052 L760 1052 L748 1096 L624 1096 Z" fill="#4a3418"/>');
for(let i=0;i<9;i++)add('<circle cx="' +f1(636+i*13.5)+ '" cy="1074" r="7.5" fill="#6e5638"/>');
add('<rect x="636" y="966" width="104" height="66" rx="10" fill="#e79a3c"/>');
add('<rect x="652" y="978" width="42" height="34" rx="6" fill="#bfe6ea"/>');
add('<path d="M724 980 L788 884 L812 896 L756 996 Z" fill="#e79a3c"/>');
add('<path d="M788 884 L742 800 L716 812 L764 902 Z" fill="#e79a3c"/>');
add('<path d="M716 812 L668 838 Q660 872 690 884 L716 852 Z" fill="#7e8c93"/>');
add('<path d="M724 980 L756 996 M724 1010 L748 1022" stroke="#c06f1d" stroke-width="6"/></g>');
add('<g><ellipse cx="196" cy="986" rx="86" ry="66" fill="url(#m130mix)"/>');
add('<path d="M126 940 Q196 1006 266 940" stroke="#c06f1d" stroke-width="9" fill="none"/>');
add('<path d="M118 986 Q196 1052 274 986" stroke="#c06f1d" stroke-width="9" fill="none" opacity="0.7"/>');
add('<rect x="252" y="990" width="66" height="20" rx="6" fill="#7e8c93" transform="rotate(24 252 990)"/>');
add('<rect x="96" y="1044" width="196" height="26" rx="8" fill="#14666b"/>');
add('<circle cx="140" cy="1082" r="24" fill="#26333a"/><circle cx="140" cy="1082" r="10" fill="#7e8c93"/>');
add('<circle cx="252" cy="1082" r="24" fill="#26333a"/><circle cx="252" cy="1082" r="10" fill="#7e8c93"/>');
add('<rect x="104" y="1014" width="60" height="34" rx="6" fill="#14666b"/><rect x="112" y="1020" width="26" height="18" rx="3" fill="#bfe6ea"/></g>');
add('<g><rect x="586" y="1120" width="150" height="52" rx="24" fill="#8d99a0"/>');
add('<rect x="586" y="1120" width="150" height="16" rx="8" fill="#aeb8bd"/>');
add('<rect x="700" y="1058" width="66" height="66" rx="9" fill="#e79a3c"/>');
add('<rect x="710" y="1066" width="30" height="24" rx="4" fill="#bfe6ea"/>');
add('<circle cx="786" cy="1150" r="27" fill="#26333a"/><circle cx="786" cy="1150" r="11" fill="#7e8c93"/>');
add('<path d="M736 1124 L772 1150" stroke="#4c5a60" stroke-width="8"/></g>');
add('<g><rect x="66" y="866" width="86" height="48" rx="8" fill="#e79a3c"/>');
add('<rect x="146" y="796" width="10" height="124" fill="#4a3418"/><rect x="168" y="796" width="10" height="124" fill="#4a3418"/>');
add('<rect x="146" y="906" width="52" height="8" fill="#4a3418"/>');
add('<rect x="150" y="856" width="44" height="52" fill="#a9743f"/><path d="M150 856 L194 908 M194 856 L150 908" stroke="#6e4a22" stroke-width="4" opacity="0.6"/>');
add('<circle cx="92" cy="922" r="17" fill="#26333a"/><circle cx="134" cy="922" r="13" fill="#26333a"/></g>');
function bricks(x,y,w,rowsB){
let g= '';
for(let rI=0;rI<rowsB;rI++)for(let cI=0;cI<w;cI++){
const bx=x+cI*30+(rI%2)*15,by=y-rI*15;
g+= '<rect x="' +f1(bx)+ '" y="' +f1(by)+ '" width="27" height="12.5" rx="2.5" fill="' +(R()<0.5? '#c65a35' : '#d9754a')+ '"/>';
}
return g;
}
add(bricks(392,1150,5,9));
add(bricks(566,1178,4,6));
add(bricks(60,1186,4,5));
add(bricks(238,1186,3,4));
for(const pp of[[300,1130],[690,1030]]){
let g= '';
for(let i=0;i<6;i++)g+= '<rect x="' +(pp[0]+rr(-4,4)).toFixed(0)+ '" y="' +(pp[1]-i*11)+ '" width="120" height="9" rx="3.5" fill="' +(i%2? '#a9743f' : '#bd8b52')+ '"/>';
add(g);
}
function barrier(x,y,s){
return '<g><rect x="' +f1(x)+ '" y="' +f1(y)+ '" width="' +f1(96*s)+ '" height="' +f1(15*s)+ '" rx="4" fill="#fff6df"/>' +
'<path d="M' +f1(x+6*s)+ ' ' +f1(y+15*s)+ ' L' +f1(x+26*s)+ ' ' +f1(y)+ ' L' +f1(x+44*s)+ ' ' +f1(y)+ ' L' +f1(x+24*s)+ ' ' +f1(y+15*s)+ ' Z" fill="#e8572a"/>' +
'<path d="M' +f1(x+52*s)+ ' ' +f1(y+15*s)+ ' L' +f1(x+72*s)+ ' ' +f1(y)+ ' L' +f1(x+90*s)+ ' ' +f1(y)+ ' L' +f1(x+70*s)+ ' ' +f1(y+15*s)+ ' Z" fill="#e8572a"/>' +
'<rect x="' +f1(x+8*s)+ '" y="' +f1(y+15*s)+ '" width="' +f1(9*s)+ '" height="' +f1(30*s)+ '" fill="#4a3418"/><rect x="' +f1(x+79*s)+ '" y="' +f1(y+15*s)+ '" width="' +f1(9*s)+ '" height="' +f1(30*s)+ '" fill="#4a3418"/></g>';
}
add(barrier(232,1064,1)+barrier(508,1096,0.9));
function cone2(x,y,s){
return '<g><path d="M' +f1(x-15*s)+ ' ' +f1(y)+ ' L' +f1(x)+ ' ' +f1(y-44*s)+ ' L' +f1(x+15*s)+ ' ' +f1(y)+ ' Z" fill="#e8572a"/><rect x="' +f1(x-9.5*s)+ '" y="' +f1(y-27*s)+ '" width="' +f1(19*s)+ '" height="' +f1(9*s)+ '" fill="#fff6df"/><rect x="' +f1(x-19*s)+ '" y="' +f1(y)+ '" width="' +f1(38*s)+ '" height="' +f1(7*s)+ '" rx="3" fill="#c2431f"/></g>';
}
add(cone2(356,1108,1)+cone2(468,1136,0.9)+cone2(160,1006,0.85)+cone2(648,1010,0.8));
add(gravel(R,1250,8,792,470,1192,['#6e4f30', '#7d5a38', '#5d4630', '#8d6a42'],2.5,7,(x,y)=>(x>240&&x<712&&y>520&&y<1060)||(x>96&&x<330&&y>900&&y<1110)||(x>596&&x<800&&y>780&&y<1100)||(x>570&&x<800&&y>1040)));
{
let g= '';
for(let i=0;i<90;i++){const x=rr(14,786),y=rr(980,1186);g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(2,3.6))+ '" fill="#39434a" opacity="' +f1(rr(0.4,0.8))+ '"/>';}
for(let i=0;i<26;i++)g+= '<line x1="' +f1(268+i*16.6)+ '" y1="716" x2="' +f1(268+i*16.6)+ '" y2="702" stroke="#7e8c93" stroke-width="3.2"/>';
add(g);
}
add(grassTufts(R,20,10,790,470,1190, '#3e7d4c',(x,y)=>(x>240&&x<712&&y>520&&y<1060)||(x>108&&x<296&&y>906&&y<1072)||(x>600&&x<800&&y>800&&y<1090)));
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m130vig)"/>');
const DEFS=
'<linearGradient id="m130sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffedb8"/><stop offset="0.6" stop-color="#f9c168"/><stop offset="1" stop-color="#f2a83e"/></linearGradient>' +
'<radialGradient id="m130sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
'<linearGradient id="m130gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7c52"/><stop offset="0.4" stop-color="#86694a"/><stop offset="1" stop-color="#6b4f30"/></linearGradient>' +
'<linearGradient id="m130mix" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#f6cd7d"/><stop offset="0.55" stop-color="#e79a3c"/><stop offset="1" stop-color="#c06f1d"/></linearGradient>' +
'<radialGradient id="m130vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#3c2208" stop-opacity="0"/><stop offset="1" stop-color="#3c2208" stop-opacity="0.16"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene140(){
const R=rng(140140),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
const PUR= '#7a3b8f',PUR_D= '#5d2a6e',GOLD= '#c98a12';
add('<rect x="0" y="0" width="800" height="440" fill="url(#m140sky)"/>');
add('<circle cx="140" cy="330" r="110" fill="url(#m140sun)"/>');
add('<circle cx="140" cy="330" r="66" fill="#ffedb8"/>');
add(cloud(R,560,100,0.8,0.6, '#f7c9a0'));
add(cloud(R,680,210,0.55,0.5, '#f7c9a0'));
add(cloud(R,330,70,0.55,0.55, '#f7d9b0'));
add('<g fill="#6e4460"><path d="M0 440 L0 372 L110 348 L210 372 L210 440 Z"/><path d="M610 440 L610 366 L706 342 L800 366 L800 440 Z"/><path d="M514 440 L514 330 L550 330 L550 440 Z"/><path d="M504 332 L532 252 L560 332 Z"/></g>');
add('<circle cx="532" cy="242" r="6" fill="#6e4460"/>');
for(const wx of[52,150,660,742])add('<rect x="' +wx+ '" y="398" width="15" height="19" rx="3" fill="#ffd98a" opacity="0.85"/>');
add('<circle cx="532" cy="330" r="9" fill="#ffd98a" opacity="0.85"/>');
add(stringLights(30,300,400,268,60,11, '#ffd98a'));
add(stringLights(400,268,770,300,60,11, '#ffd98a'));
add(stringLights(120,360,680,360,52,15, '#ffd98a'));
add('<rect x="0" y="430" width="800" height="770" fill="url(#m140gnd)"/>');
{
let g= '';
for(let ring=0;ring<13;ring++){
const ry=668+ring*42,n=8+ring*3;
for(let i=0;i<n;i++){
const x=400+(i-(n-1)/2)*(46+ring*7);
if(x<8||x>760)continue;
g+= '<rect x="' +f1(x)+ '" y="' +f1(ry)+ '" width="' +f1(34+ring*5)+ '" height="' +f1(20+ring*3.4)+ '" rx="7" fill="' +(R()<0.5? '#8a6f9c' : '#7a6390')+ '" opacity="' +f1(0.16+R()*0.2)+ '"/>';
}
}
for(let i=0;i<380;i++){const x=rr(10,790),y=rr(660,1188);g+= '<ellipse cx="' +f1(x)+ '" cy="' +f1(y)+ '" rx="' +f1(rr(2.4,5))+ '" ry="' +f1(rr(1.4,2.8))+ '" fill="#4c3a58" opacity="' +f1(rr(0.1,0.28))+ '"/>';}
add(g);
}
{
let g= '';
g+= '<ellipse cx="400" cy="986" rx="252" ry="46" fill="#5d2a6e"/>';
g+= '<ellipse cx="400" cy="972" rx="240" ry="42" fill="#8a5aa0"/>';
for(let i=0;i<14;i++){const x=178+i*34.5;g+= '<rect x="' +f1(x)+ '" y="946" width="24" height="30" rx="6" fill="' +(i%2? '#f6cd7d' : '#e87aa8')+ '" opacity="0.9"/>';}
g+= '<rect x="364" y="682" width="72" height="182" rx="13" fill="' +PUR+ '"/>';
for(let i=0;i<3;i++)g+= '<rect x="374" y="' +(698+i*54)+ '" width="52" height="40" rx="9" fill="#ffe9ae" opacity="0.92"/>';
const horse=(x,y,s,col,mane)=> '<g transform="translate(' +x+ ' ' +y+ ') scale(' +s+ ')">' +
'<path d="M-42 -20 Q-64 -8 -57 22 Q-55 33 -46 30 Q-51 6 -39 -3 Z" fill="' +mane+ '"/>' +
'<path d="M15 12 L38 31 L44 25 L23 3 Z" fill="' +col+ '"/>' +
'<path d="M4 15 L19 37 L26 32 L13 9 Z" fill="' +col+ '"/>' +
'<path d="M-30 11 L-51 29 L-45 37 L-19 17 Z" fill="' +col+ '"/>' +
'<path d="M-19 15 L-31 37 L-24 41 L-9 19 Z" fill="' +col+ '"/>' +
'<path d="' +smoothClosed([[54,-12],[47,-28],[36,-38],[24,-33],[4,-27],[-16,-25],[-34,-23],[-42,-10],[-38,6],[-22,14],[4,16],[20,8],[30,-4],[45,-2]])+ '" fill="' +col+ '" stroke="#8a6a34" stroke-width="2.2"/>' +
'<path d="M31 -37 L27 -51 L41 -41 Z" fill="' +col+ '" stroke="#8a6a34" stroke-width="1.8"/>' +
'<path d="M26 -34 Q12 -22 5 -4 Q2 -16 -3 -25 Q10 -31 26 -34 Z" fill="' +mane+ '"/>' +
'<circle cx="39" cy="-21" r="2.7" fill="#26333a"/>' +
'<ellipse cx="50" cy="-9" rx="2.2" ry="3" fill="#8a6a34"/>' +
'<rect x="-15" y="-25" width="31" height="17" rx="5" fill="#c22e2e"/>' +
'<rect x="-15" y="-25" width="31" height="5" rx="2.4" fill="#f6cd7d"/></g>';
const horses=[[262,842,1.05, '#fdf3da', '#c9852e'],[400,862,1.18, '#e8b4d8', '#7a3b8f'],[538,842,1.05, '#fdf3da', '#c9852e'],[326,798,0.78, '#bfe6ea', '#14666b'],[474,798,0.78, '#f6cd7d', '#c22e2e']];
for(const h of horses){
g+= '<rect x="' +(h[0]-4)+ '" y="620" width="8" height="' +(h[1]-620+26)+ '" fill="url(#m140brass)"/>';
g+=horse(h[0],h[1],h[2],h[3],h[4]);
}
g+= '<path d="M168 668 Q400 520 632 668 L606 690 Q400 566 194 690 Z" fill="#c22e2e"/>';
for(let i=0;i<11;i++){const x=196+i*40.6;g+= '<circle cx="' +f1(x)+ '" cy="' +f1(676-Math.sin(i/10*Math.PI)*34)+ '" r="13" fill="' +(i%2? '#fdf3da' : '#c22e2e')+ '"/>';}
g+= '<line x1="400" y1="540" x2="400" y2="486" stroke="#8f4f16" stroke-width="6"/>';
g+= '<path d="M400 486 L434 496 L400 508 Z" fill="#e23b3b"/>';
g+= '<circle cx="400" cy="482" r="6.4" fill="url(#m140brass)"/>';
for(let i=0;i<13;i++){const t=i/12,x=210+t*380,y=636-Math.sin(t*Math.PI)*108;g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="5.4" fill="#ffe9ae"/>';}
add(g);
}
add('<g><rect x="52" y="792" width="118" height="150" rx="8" fill="' +PUR+ '"/>');
add(awning(42,752,138,30, '#c22e2e',CREAM,5));
add('<rect x="40" y="746" width="142" height="10" rx="5" fill="' +PUR_D+ '"/>');
add('<rect x="70" y="820" width="82" height="58" rx="6" fill="#ffe9ae" opacity="0.92"/>');
add('<rect x="70" y="892" width="82" height="12" rx="5" fill="' +PUR_D+ '"/>');
add('<circle cx="160" cy="770" r="7" fill="#ffe9ae"/></g>');
add('<g><rect x="618" y="806" width="140" height="128" rx="7" fill="#7d5027"/>');
add(awning(608,768,160,30, '#f6cd7d',CREAM,6));
add('<rect x="606" y="762" width="164" height="10" rx="5" fill="#5d3a1e"/>');
add('<rect x="630" y="830" width="116" height="9" fill="#5d3a1e"/><rect x="630" y="876" width="116" height="9" fill="#5d3a1e"/>');
add('<g transform="translate(668 852) rotate(-16) scale(1.35)"><path d="M-9 -20 Q-24 -12 -18 2 Q-24 16 -9 22 L9 22 Q24 16 18 2 Q24 -12 9 -20 Q0 -14 -9 -20 Z" fill="#a03e22"/><rect x="-3" y="-36" width="6" height="24" fill="#5d3a1e"/><circle cx="0" cy="-38" r="4" fill="#5d3a1e"/><path d="M-8 -4 Q-11 4 -8 12 M8 -4 Q11 4 8 12" stroke="#5d2a10" stroke-width="2.2" fill="none"/><rect x="-7" y="-2" width="14" height="4" rx="2" fill="#e8c48a"/></g>');
add('<g transform="translate(716 898)"><path d="M-14 -8 L14 -8 L3 12 L-3 12 Z" fill="#e23b3b"/><rect x="-2.6" y="-17" width="5.2" height="9" rx="2.4" fill="#f6cd7d"/><circle cx="0" cy="15" r="3" fill="#8f4f16"/><path d="M-14 -8 L14 -8" stroke="#fdf3da" stroke-width="3.4"/></g>');
add('<circle cx="652" cy="900" r="12" fill="none" stroke="url(#m140brass)" stroke-width="5"/><path d="M652 884 L644 872 L660 872 Z" fill="#bfe6ea"/>');
add('</g>');
add('<g transform="translate(706 1044)"><path d="M-46 42 L32 -36 M-32 46 L40 -24" stroke="#7d5027" stroke-width="7" stroke-linecap="round"/>');
add('<path d="M-40 28 L22 -34 L42 -22 L-20 40 Z" fill="#1673b8"/>');
add('<path d="M-28 16 L34 -46" stroke="#fdf3da" stroke-width="7" transform="translate(2 12)"/>');
add('<path d="M-28 16 L34 -46" stroke="#e23b3b" stroke-width="7" transform="translate(-8 24)" opacity="0.9"/></g>');
add('<g transform="translate(120 1058) rotate(-8)"><path d="M0 0 L0 74" stroke="#7d5027" stroke-width="6"/><path d="M-52 -6 Q0 -44 52 -6 Q26 -16 0 -4 Q-26 -16 -52 -6 Z" fill="#e23b3b"/><path d="M-52 -6 Q0 -44 52 -6" fill="none" stroke="#c22e2e" stroke-width="4"/></g>');
add(bunting(30,700,210,676,30,7,['#e87aa8', '#f6cd7d', '#7fb3d9'],20));
add(bunting(590,690,776,716,30,7,['#f6cd7d', '#e87aa8', '#7fb3d9'],20));
{
let g= '';
for(let i=0;i<320;i++){const x=rr(14,786),y=rr(1010,1186);g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(1.8,3.6))+ '" fill="' +['#e87aa8', '#f6cd7d', '#7fb3d9', '#fdf3da'][(R()*4)|0]+ '" opacity="' +f1(rr(0.35,0.75))+ '"/>';}
add(g);
}
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m140vig)"/>');
const DEFS=
'<linearGradient id="m140sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b267"/><stop offset="0.55" stop-color="#f4845f"/><stop offset="1" stop-color="#e86a5e"/></linearGradient>' +
'<radialGradient id="m140sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
'<linearGradient id="m140gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6a92"/><stop offset="0.5" stop-color="#755a80"/><stop offset="1" stop-color="#5d4668"/></linearGradient>' +
'<linearGradient id="m140brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' +BRASS[0]+ '"/><stop offset="0.55" stop-color="' +BRASS[1]+ '"/><stop offset="1" stop-color="' +BRASS[2]+ '"/></linearGradient>' +
'<radialGradient id="m140vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1440" stop-opacity="0"/><stop offset="1" stop-color="#2c1440" stop-opacity="0.20"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene150(){
const R=rng(150150),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
add('<rect x="0" y="0" width="800" height="730" fill="url(#m150sky)"/>');
add(stars(R,235,300, '#ffe9c4'));
add('<path d="M676 92 A52 52 0 1 0 676 196 A40 40 0 1 1 676 92 Z" fill="#ffedb8" opacity="0.9"/>');
add(cloud(R,140,130,0.8,0.5, '#c98a5a'));
add(cloud(R,480,84,0.6,0.45, '#c98a5a'));
add('<path d="M0 1200 L0 700 Q200 560 420 548 Q640 560 800 668 L800 1200 Z" fill="url(#m150hill)"/>');
add('<path d="M0 1200 L0 760 Q240 640 460 632 Q660 640 800 720 L800 1200 Z" fill="#4c7a44" opacity="0.55"/>');
{
let g= '';
for(let i=0;i<300;i++){
const t=i/300,y=1180-t*480,x=400+Math.sin(t*5.2)*120*(1-t*0.55)+rr(-26,26)*(1-t*0.5);
g+= '<ellipse cx="' +f1(x)+ '" cy="' +f1(y)+ '" rx="' +f1(3+7*(1-t))+ '" ry="' +f1(1.8+3.4*(1-t))+ '" fill="#cbb27f" opacity="' +f1(0.35+R()*0.3)+ '"/>';
}
add(g);
}
add(lattice(400,730,null,210,120,16, '#5d3a1e',9,12));
add('<rect x="330" y="196" width="140" height="18" rx="6" fill="#5d3a1e"/>');
for(const ty of[330,452]){
add('<path d="M' +f1(400-(ty===330?62:84))+ ' ' +ty+ ' L' +f1(400+(ty===330?62:84))+ ' ' +ty+ '" stroke="#5d3a1e" stroke-width="7"/>');
for(const dx of[-1,0,1])add('<rect x="' +f1(400+dx*(ty===330?40:56)-7)+ '" y="' +(ty-22)+ '" width="14" height="22" rx="4" fill="#7d5527"/>');
}
add('<path d="M400 250 Q340 226 322 168 Q386 178 412 226 Z" fill="#8d99a0"/>');
add('<path d="M400 250 Q352 230 340 190" stroke="#4c5a60" stroke-width="5" fill="none"/>');
add(lampGlow(400,178,30, '#ff9a8a'));
add('<circle cx="400" cy="178" r="10" fill="#e23b3b"/>');
add('<circle cx="400" cy="178" r="4.5" fill="#ffd9d2"/>');
{
let g= '<g fill="none" stroke="#ffd98a" stroke-linecap="round">';
for(const side of[-1,1])for(let i=0;i<4;i++){
const r0=44+i*30;
g+= '<path d="M' +f1(400+side*r0*0.72)+ ' ' +f1(178-r0*0.72)+ ' A' +r0+ ' ' +r0+ ' 0 0 ' +(side<0?0:1)+ ' ' +f1(400+side*r0*0.72)+ ' ' +f1(178+r0*0.72)+ '" stroke-width="' +f1(7-i)+ '" opacity="' +f1(0.85-i*0.16)+ '"/>';
}
add(g+ '</g>');
}
add('<g stroke="#4a3418" stroke-width="6" stroke-linecap="round"><path d="M60 700 L60 520"/><path d="M24 540 L96 540"/><path d="M150 668 L150 540"/><path d="M120 556 L180 556"/><path d="M238 640 L238 548"/><path d="M214 562 L262 562"/></g>');
add('<g stroke="#33240f" stroke-width="2.6" fill="none"><path d="M24 540 Q205 596 400 470"/><path d="M96 540 Q250 590 400 486"/><path d="M24 552 Q200 606 396 496"/></g>');
function transformer(x,y,s){
let g= '<g><rect x="' +f1(x-52*s)+ '" y="' +f1(y-74*s)+ '" width="' +f1(104*s)+ '" height="' +f1(74*s)+ '" rx="' +f1(8*s)+ '" fill="#14666b"/>';
g+= '<rect x="' +f1(x-52*s)+ '" y="' +f1(y-74*s)+ '" width="' +f1(104*s)+ '" height="' +f1(16*s)+ '" rx="' +f1(8*s)+ '" fill="#0d4a50"/>';
for(let i=0;i<5;i++)g+= '<rect x="' +f1(x-40*s+i*19*s)+ '" y="' +f1(y-52*s)+ '" width="' +f1(7*s)+ '" height="' +f1(38*s)+ '" fill="#0d4a50" opacity="0.7"/>';
for(const dx of[-30,0,30]){
g+= '<rect x="' +f1(x+dx*s-3.4*s)+ '" y="' +f1(y-104*s)+ '" width="' +f1(6.8*s)+ '" height="' +f1(30*s)+ '" fill="#7e8c93"/>';
for(let dsk=0;dsk<4;dsk++)g+= '<ellipse cx="' +f1(x+dx*s)+ '" cy="' +f1(y-(98-dsk*8)*s)+ '" rx="' +f1(10.5*s)+ '" ry="' +f1(3.6*s)+ '" fill="#bfe6ea"/>';
}
return g+ '</g>';
}
add(transformer(178,1086,1.1));
add(transformer(330,1128,0.9));
add(transformer(618,1104,1.0));
add('<g><rect x="452" y="1010" width="118" height="96" rx="8" fill="#7d5527"/>');
add('<path d="M442 1014 L511 972 L580 1014 Z" fill="#5d3a1e"/>');
add('<rect x="486" y="1046" width="50" height="42" rx="7" fill="#f6cd7d"/>');
add('<rect x="496" y="1032" width="8" height="16" rx="3" fill="#f6cd7d"/><rect x="518" y="1032" width="8" height="16" rx="3" fill="#f6cd7d"/>');
add('<path d="M511 1088 Q511 1104 522 1104" stroke="#f6cd7d" stroke-width="6" fill="none"/></g>');
{
let g= '<g stroke="#4a3418" stroke-width="5">';
for(let i=0;i<17;i++){const x=26+i*46;g+= '<line x1="' +x+ '" y1="1150" x2="' +x+ '" y2="1102"/>';}
g+= '<line x1="8" y1="1114" x2="792" y2="1114"/><line x1="8" y1="1136" x2="792" y2="1136"/></g>';
add(g);
}
add('<g><ellipse cx="716" cy="1150" rx="42" ry="13" fill="#5d3a1e"/><ellipse cx="716" cy="1122" rx="42" ry="13" fill="#7d5527"/><rect x="674" y="1122" width="84" height="28" fill="#6e4a22"/><ellipse cx="716" cy="1150" rx="16" ry="5" fill="#3f2f1c"/></g>');
{
let g= '';
for(let i=0;i<70;i++){const x=rr(16,784),y=rr(620,1170);g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(1.4,3))+ '" fill="#ffe9ae" opacity="' +f1(rr(0.3,0.85))+ '"/>';}
add(g);
}
add(grassTufts(R,80,8,792,600,1192, '#2f6b3a',(x,y)=>x>300&&x<500&&y<760));
add(gravel(R,350,8,792,900,1192,['#5d4630', '#6e5638', '#4c3a24'],2.5,6.5,null));
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m150vig)"/>');
const DEFS=
'<linearGradient id="m150sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a6e"/><stop offset="0.5" stop-color="#c97a4e"/><stop offset="1" stop-color="#f2a83e"/></linearGradient>' +
'<linearGradient id="m150hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d8a4c"/><stop offset="0.5" stop-color="#4c7a44"/><stop offset="1" stop-color="#3a6338"/></linearGradient>' +
'<radialGradient id="m150vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1440" stop-opacity="0"/><stop offset="1" stop-color="#2c1440" stop-opacity="0.22"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene160(){
const R=rng(160160),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
const PUR= '#7a3b8f',GOLD= '#c98a12';
add('<rect x="0" y="0" width="800" height="470" fill="url(#m160sky)"/>');
add(stars(R,200,330, '#fdf0dd'));
add('<circle cx="700" cy="96" r="30" fill="#fdf6e0" opacity="0.95"/>');
add('<circle cx="700" cy="96" r="42" fill="#fdf6e0" opacity="0.16"/>');
function firework(cx,cy,r,col){
let g= '';
for(let i=0;i<14;i++){const p=polar(cx,cy,r,i/14*Math.PI*2);g+= '<circle cx="' +f1(p[0])+ '" cy="' +f1(p[1])+ '" r="3" fill="' +col+ '" opacity="0.9"/>';}
for(let i=0;i<10;i++){const p=polar(cx,cy,r*0.55,i/10*Math.PI*2+0.3);g+= '<circle cx="' +f1(p[0])+ '" cy="' +f1(p[1])+ '" r="2.3" fill="' +col+ '" opacity="0.65"/>';}
return g+ '<circle cx="' +cx+ '" cy="' +cy+ '" r="3.4" fill="#fff6df"/>';
}
add(firework(150,130,44, '#e87aa8'));
add(firework(628,190,34, '#7fb3d9'));
add(firework(240,250,26, '#f6cd7d'));
add('<g fill="#4a2c46"><path d="M57 470 L64 372 L96 372 L103 470 Z"/><path d="M56 374 Q80 340 104 374 Z"/>');
add('<g stroke="#4a2c46" stroke-width="6.4" stroke-linecap="round"><path d="M80 324 L42 282"/><path d="M80 324 L118 282"/><path d="M80 324 L42 366"/><path d="M80 324 L118 366"/></g>');
add('<g fill="#4a2c46" opacity="0.92"><rect x="28" y="272" width="15" height="25" rx="3" transform="rotate(45 35 284)"/><rect x="117" y="272" width="15" height="25" rx="3" transform="rotate(-45 124 284)"/><rect x="28" y="352" width="15" height="25" rx="3" transform="rotate(-45 35 364)"/><rect x="117" y="352" width="15" height="25" rx="3" transform="rotate(45 124 364)"/></g>');
add('<circle cx="80" cy="324" r="7" fill="#4a2c46"/>');
add('<path d="M560 470 L560 396 L640 372 L716 396 L716 470 Z"/><path d="M716 470 L716 404 L800 404 L800 470 Z"/></g>');
for(const wx of[592,660,752])add('<rect x="' +wx+ '" y="420" width="15" height="18" rx="3" fill="#ffd98a" opacity="0.85"/>');
add('<rect x="0" y="462" width="800" height="738" fill="url(#m160gnd)"/>');
add('<path d="M330 1200 L382 760 L418 760 L470 1200 Z" fill="#cbb27f" opacity="0.5"/>');
{
let g= '<g>';
g+= '<path d="M400 470 L306 742 M400 470 L494 742" stroke="#4a2c46" stroke-width="13" stroke-linecap="round"/>';
g+= '<path d="M330 660 L470 660" stroke="#4a2c46" stroke-width="8"/>';
g+= '<circle cx="400" cy="470" r="238" fill="none" stroke="' +PUR+ '" stroke-width="13"/>';
g+= '<circle cx="400" cy="470" r="200" fill="none" stroke="' +GOLD+ '" stroke-width="6" opacity="0.9"/>';
for(let i=0;i<12;i++){
const a=i/12*Math.PI*2+0.13;
const p=polar(400,470,238,a);
g+= '<line x1="400" y1="470" x2="' +f1(p[0])+ '" y2="' +f1(p[1])+ '" stroke="' +PUR+ '" stroke-width="6"/>';
const gp=polar(400,470,252,a);
g+= '<g transform="translate(' +f1(gp[0])+ ' ' +f1(gp[1])+ ')"><rect x="-17" y="0" width="34" height="27" rx="9" fill="' +['#e23b3b', '#f6cd7d', '#7fb3d9', '#e87aa8'][(i%4)]+ '"/><rect x="-17" y="-7" width="34" height="9" rx="4.5" fill="#4a2c46"/><circle cx="0" cy="13" r="4.6" fill="#ffe9ae"/></g>';
}
for(let i=0;i<24;i++){const p=polar(400,470,219,i/24*Math.PI*2);g+= '<circle cx="' +f1(p[0])+ '" cy="' +f1(p[1])+ '" r="4.6" fill="#ffe9ae"/>';}
g+= '<path d="M400 434 L410 460 L437 461 L415 477 L423 503 L400 488 L377 503 L385 477 L363 461 L390 460 Z" fill="url(#m160brass)"/>';
g+= '<circle cx="400" cy="470" r="13" fill="#4a2c46"/>';
add(g+ '</g>');
}
function stall(x,y,s,stripeA,stripeB,shelf){
let g= '<g><rect x="' +f1(x)+ '" y="' +f1(y)+ '" width="' +f1(150*s)+ '" height="' +f1(104*s)+ '" rx="7" fill="#7d5027"/>';
for(let i=0;i<6;i++)g+= '<path d="M' +f1(x-8*s+i*28*s)+ ' ' +f1(y+2*s)+ ' L' +f1(x+6*s+i*28*s)+ ' ' +f1(y-34*s)+ ' L' +f1(x+20*s+i*28*s)+ ' ' +f1(y+2*s)+ ' Z" fill="' +(i%2?stripeA:stripeB)+ '"/>';
g+= '<rect x="' +f1(x-10*s)+ '" y="' +f1(y)+ '" width="' +f1(170*s)+ '" height="' +f1(10*s)+ '" rx="5" fill="#5d3a1e"/>';
g+= '<rect x="' +f1(x+12*s)+ '" y="' +f1(y+30*s)+ '" width="' +f1(126*s)+ '" height="' +f1(9*s)+ '" fill="#5d3a1e"/>';
for(const it of shelf)g+= '<circle cx="' +f1(x+it[0]*s)+ '" cy="' +f1(y+it[1]*s)+ '" r="' +f1(it[2]*s)+ '" fill="' +it[3]+ '"/>';
return g+ '</g>';
}
add(stall(52,856,1, '#e87aa8',CREAM,[[30,22,10, '#e23b3b'],[58,22,10, '#f6cd7d'],[86,22,10, '#7fb3d9'],[114,22,10, '#57a85a']]));
add(stall(598,856,1, '#7fb3d9',CREAM,[[30,22,10, '#f6cd7d'],[58,22,10, '#e87aa8'],[86,22,10, '#e23b3b'],[114,22,10, '#fdf3da']]));
add('<g><rect x="566" y="1052" width="196" height="18" rx="6" fill="#5d2a6e"/>');
for(const px of[584,668,736])add('<rect x="' +px+ '" y="950" width="10" height="104" fill="#4a2c46"/>');
add('<path d="M548 952 L664 890 L780 952 Z" fill="' +PUR+ '"/>');
add('<path d="M548 952 L664 890 L780 952" fill="none" stroke="' +GOLD+ '" stroke-width="6"/>');
add('<circle cx="664" cy="884" r="8" fill="url(#m160brass)"/>');
add('<g transform="translate(664 1000)"><rect x="-36" y="-5" width="58" height="10" rx="5" fill="url(#m160brass)"/><circle cx="-42" cy="0" r="6.4" fill="url(#m160brass)"/><circle cx="-14" cy="-11" r="4.4" fill="#8f4f16"/><circle cx="0" cy="-11" r="4.4" fill="#8f4f16"/><circle cx="14" cy="-11" r="4.4" fill="#8f4f16"/><ellipse cx="34" cy="0" rx="12" ry="20" fill="url(#m160brass)"/><ellipse cx="35" cy="0" rx="7.4" ry="13" fill="#8f4f16"/></g>');
add('<rect x="606" y="1016" width="30" height="38" rx="3" fill="#fdf6e0"/><rect x="692" y="1016" width="30" height="38" rx="3" fill="#fdf6e0"/></g>');
add('<g><rect x="330" y="742" width="12" height="86" fill="#4a2c46"/><rect x="458" y="742" width="12" height="86" fill="#4a2c46"/>');
add('<rect x="318" y="716" width="164" height="34" rx="10" fill="' +PUR+ '"/>');
add('<circle cx="342" cy="733" r="6" fill="#f6cd7d"/><circle cx="400" cy="733" r="6" fill="#e87aa8"/><circle cx="458" cy="733" r="6" fill="#7fb3d9"/></g>');
add(bunting(30,800,330,770,36,9,['#e87aa8', '#f6cd7d', '#7fb3d9'],22));
add(bunting(470,770,776,800,36,9,['#7fb3d9', '#e87aa8', '#f6cd7d'],22));
add(stringLights(52,962,300,940,30,8, '#ffd98a'));
add(stringLights(500,940,762,962,30,8, '#ffd98a'));
add(grassTufts(R,108,8,792,500,1192, '#2f6b3a',(x,y)=>x>560&&x<770&&y>880&&y<1080));
{
let g= '';
for(let i=0;i<100;i++){const x=rr(14,786),y=rr(980,1186);g+= '<g><circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="2.2" fill="#fff6df"/><circle cx="' +f1(x-4)+ '" cy="' +f1(y)+ '" r="1.8" fill="#fdf3da"/><circle cx="' +f1(x+4)+ '" cy="' +f1(y)+ '" r="1.8" fill="#fdf3da"/><circle cx="' +f1(x)+ '" cy="' +f1(y-3.4)+ '" r="1.8" fill="#fdf3da"/></g>';}
add(g);
}
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m160vig)"/>');
const DEFS=
'<linearGradient id="m160sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2c5e"/><stop offset="0.55" stop-color="#7a4a7e"/><stop offset="1" stop-color="#c97a6a"/></linearGradient>' +
'<linearGradient id="m160gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c7a44"/><stop offset="0.5" stop-color="#3f7040"/><stop offset="1" stop-color="#2f6034"/></linearGradient>' +
'<linearGradient id="m160brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' +BRASS[0]+ '"/><stop offset="0.55" stop-color="' +BRASS[1]+ '"/><stop offset="1" stop-color="' +BRASS[2]+ '"/></linearGradient>' +
'<radialGradient id="m160vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#140c2c" stop-opacity="0"/><stop offset="1" stop-color="#140c2c" stop-opacity="0.22"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene170(){
const R=rng(170170),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
add('<rect x="0" y="0" width="800" height="860" fill="#a05a38"/>');
{
let g= '';
for(let rI=0;rI<46;rI++)for(let cI=0;cI<13;cI++){
const bx=cI*64+(rI%2)*32-10,by=rI*19;
g+= '<rect x="' +f1(bx)+ '" y="' +f1(by)+ '" width="70" height="20" rx="3" fill="' +(R()<0.5? '#b26a42' : '#9a5130')+ '" opacity="' +f1(0.5+R()*0.4)+ '"/>';
}
add(g);
}
add('<rect x="0" y="0" width="800" height="860" fill="#7a3c1e" opacity="0.18"/>');
add('<circle cx="128" cy="170" r="72" fill="#5d2f16"/>');
add('<circle cx="128" cy="170" r="60" fill="#ffe9ae" opacity="0.9"/>');
add('<path d="M128 110 L128 230 M68 170 L188 170" stroke="#5d2f16" stroke-width="8"/>');
for(const lx of[330,560,700]){
add('<line x1="' +lx+ '" y1="0" x2="' +lx+ '" y2="96" stroke="#3f2f1c" stroke-width="5"/>');
add('<path d="M' +(lx-30)+ ' 128 L' +lx+ ' 92 L' +(lx+30)+ ' 128 Z" fill="#3f2f1c"/>');
add(lampGlow(lx,138,34, '#ffd98a'));
add('<circle cx="' +lx+ '" cy="136" r="11" fill="#ffe9ae"/>');
}
add('<circle cx="430" cy="392" r="196" fill="#3f2f1c"/>');
add('<circle cx="430" cy="392" r="184" fill="url(#m170brass)"/>');
add('<circle cx="430" cy="392" r="152" fill="#fff6df"/>');
add('<circle cx="430" cy="392" r="152" fill="none" stroke="#d8c49a" stroke-width="4"/>');
{
let g= '<g stroke="#4a3418" stroke-linecap="round">';
for(let i=0;i<=24;i++){
const a=Math.PI*0.75+(i/24)*Math.PI*1.5;
const big=i%4===0,r0=big?118:132,r1=146;
const p0=polar(430,392,r0,a),p1=polar(430,392,r1,a);
g+= '<line x1="' +f1(p0[0])+ '" y1="' +f1(p0[1])+ '" x2="' +f1(p1[0])+ '" y2="' +f1(p1[1])+ '" stroke-width="' +(big?7:3.6)+ '"/>';
}
add(g+ '</g>');
const za=[Math.PI*0.75+Math.PI*1.5*0.83,Math.PI*0.75+Math.PI*1.5];
const zp0=polar(430,392,138,za[0]),zp1=polar(430,392,138,za[1]);
add('<path d="M' +f1(zp0[0])+ ' ' +f1(zp0[1])+ ' A138 138 0 0 1 ' +f1(zp1[0])+ ' ' +f1(zp1[1])+ '" stroke="#e23b3b" stroke-width="10" fill="none" opacity="0.8"/>');
const na=Math.PI*0.75+Math.PI*1.5*0.62;
const np=polar(430,392,118,na),nt=polar(430,392,-26,na);
add('<path d="M' +f1(nt[0])+ ' ' +f1(nt[1])+ ' L' +f1(np[0])+ ' ' +f1(np[1])+ '" stroke="#c22e2e" stroke-width="11" stroke-linecap="round"/>');
add('<circle cx="430" cy="392" r="26" fill="url(#m170brass)"/><circle cx="430" cy="392" r="10" fill="#4a3418"/>');
for(const sd of[[352,492],[508,492]]){
add('<circle cx="' +sd[0]+ '" cy="' +sd[1]+ '" r="30" fill="url(#m170brass)"/><circle cx="' +sd[0]+ '" cy="' +sd[1]+ '" r="22" fill="#fff6df"/>');
const sa=rr(0,6.28),sp=polar(sd[0],sd[1],15,sa);
add('<line x1="' +sd[0]+ '" y1="' +sd[1]+ '" x2="' +f1(sp[0])+ '" y2="' +f1(sp[1])+ '" stroke="#4a3418" stroke-width="4" stroke-linecap="round"/><circle cx="' +sd[0]+ '" cy="' +sd[1]+ '" r="4.6" fill="#4a3418"/>');
}
let bolts= '';
for(let i=0;i<12;i++){const p=polar(430,392,168,i*Math.PI/6);bolts+= '<circle cx="' +f1(p[0])+ '" cy="' +f1(p[1])+ '" r="7" fill="#8f4f16"/><circle cx="' +f1(p[0])+ '" cy="' +f1(p[1])+ '" r="2.8" fill="#5d3410"/>';}
add(bolts);
}
add('<rect x="0" y="640" width="800" height="34" fill="' +TEAL+ '"/>');
add('<rect x="0" y="640" width="800" height="10" fill="' +TEAL_L+ '"/>');
{
let g= '';
for(let i=0;i<54;i++)g+= '<circle cx="' +f1(12+i*14.6)+ '" cy="657" r="3" fill="#d8f2f2" opacity="0.8"/>';
for(let i=0;i<34;i++)g+= '<ellipse cx="216" cy="' +f1(120+i*11)+ '" rx="5" ry="7" fill="none" stroke="#3f2f1c" stroke-width="2.6"/>';
for(let i=0;i<26;i++)g+= '<ellipse cx="' +f1(rr(20,780))+ '" cy="' +f1(rr(30,840))+ '" rx="' +f1(rr(24,70))+ '" ry="' +f1(rr(8,20))+ '" fill="#5d2f16" opacity="' +f1(rr(0.06,0.16))+ '"/>';
add(g);
}
for(const fx of[90,250,430,610,740]){
add('<rect x="' +(fx-13)+ '" y="628" width="26" height="58" rx="5" fill="' +TEAL_D+ '"/>');
for(const fy of[640,656])add('<circle cx="' +fx+ '" cy="' +fy+ '" r="3.4" fill="#d8f2f2"/>');
}
for(const vx of[170,668]){
add('<rect x="' +(vx-11)+ '" y="560" width="22" height="82" fill="' +TEAL+ '"/>');
add('<circle cx="' +vx+ '" cy="540" r="30" fill="none" stroke="#c22e2e" stroke-width="9"/>');
for(let sp=0;sp<3;sp++){const a=sp*Math.PI/3;const p0=polar(vx,540,6,a),p1=polar(vx,540,27,a);add('<line x1="' +f1(p0[0])+ '" y1="' +f1(p0[1])+ '" x2="' +f1(p1[0])+ '" y2="' +f1(p1[1])+ '" stroke="#c22e2e" stroke-width="6"/>');}
add('<circle cx="' +vx+ '" cy="540" r="7" fill="#8f4f16"/>');
}
add('<g><rect x="36" y="716" width="150" height="238" rx="60" fill="url(#m170tank)"/>');
add('<rect x="36" y="806" width="150" height="14" fill="#0d4a50"/>');
let trv= '';
for(let i=0;i<12;i++)trv+= '<circle cx="' +f1(52+i*11)+ '" cy="806" r="3" fill="#d8f2f2"/>';
for(let i=0;i<9;i++)trv+= '<circle cx="52" cy="' +f1(748+i*22)+ '" r="3" fill="#d8f2f2"/><circle cx="170" cy="' +f1(748+i*22)+ '" r="3" fill="#d8f2f2"/>';
add(trv);
add('<circle cx="111" cy="762" r="17" fill="url(#m170brass)"/><circle cx="111" cy="762" r="10" fill="#fff6df"/></g>');
add('<g><rect x="596" y="724" width="172" height="128" rx="6" fill="#fdf6e0"/>');
add('<rect x="596" y="724" width="172" height="128" rx="6" fill="none" stroke="#6e4a22" stroke-width="7"/>');
let grid= '<g stroke="#b9c9d8" stroke-width="1.6">';
for(let i=1;i<8;i++)grid+= '<line x1="' +(596+i*21.5)+ '" y1="724" x2="' +(596+i*21.5)+ '" y2="852"/>';
for(let i=1;i<6;i++)grid+= '<line x1="596" y1="' +(724+i*21.5)+ '" x2="768" y2="' +(724+i*21.5)+ '"/>';
add(grid+ '</g>');
add('<circle cx="660" cy="788" r="34" fill="none" stroke="#1673b8" stroke-width="4"/>');
add('<circle cx="660" cy="788" r="12" fill="none" stroke="#1673b8" stroke-width="3.4"/>');
add('<path d="M612 830 L716 752 M612 752 L716 830" stroke="#1673b8" stroke-width="2.6" opacity="0.65"/></g>');
add('<rect x="0" y="860" width="800" height="340" fill="#5d5148"/>');
{
let g= '';
for(let rI=0;rI<4;rI++)for(let cI=0;cI<4;cI++){
g+= '<rect x="' +(cI*200+5)+ '" y="' +(866+rI*84)+ '" width="190" height="76" rx="6" fill="' +(R()<0.5? '#6a5c50' : '#65564b')+ '"/>';
for(const px of[cI*200+20,cI*200+180])for(const py of[866+rI*84+14,866+rI*84+62])g+= '<circle cx="' +px+ '" cy="' +py+ '" r="3.6" fill="#3c332b"/>';
}
add(g);
}
add('<path d="M250 1200 L330 940 L470 940 L550 1200 Z" fill="#e79a3c" opacity="0.30"/>');
add('<g><rect x="252" y="1052" width="300" height="20" rx="5" fill="#7d5027"/>');
add('<rect x="268" y="1072" width="18" height="76" fill="#5d3a1e"/><rect x="518" y="1072" width="18" height="76" fill="#5d3a1e"/>');
add('<rect x="252" y="1036" width="300" height="16" rx="5" fill="#a9743f"/>');
add('<g transform="translate(330 1024) rotate(-14)"><rect x="-6" y="-8" width="12" height="44" rx="5" fill="#a9743f"/><rect x="-20" y="-24" width="40" height="17" rx="5" fill="#7e8c93"/></g>');
add('<path d="' +gearD(452,1028,17,12,8,0.4)+ '" fill="#7e8c93" stroke="#4c5a60" stroke-width="2.6"/><circle cx="452" cy="1028" r="5" fill="#3c332b"/>');
add('<circle cx="484" cy="1038" r="4.8" fill="#5a5148"/><circle cx="484" cy="1038" r="2.1" fill="#2e2a24"/><circle cx="497" cy="1024" r="4" fill="#5a5148"/><circle cx="497" cy="1024" r="1.7" fill="#2e2a24"/>');
add('<path d="M486 1036 Q520 1006 548 1028 Q566 1042 552 1052" stroke="#f6cd7d" stroke-width="9" fill="none" stroke-linecap="round"/>');
add('</g>');
{
let g= '<g fill="#fff8ea">';
for(let i=0;i<12;i++){const x=660+rr(-22,22)+i*1.2,y=948-i*8;g+= '<ellipse cx="' +f1(x)+ '" cy="' +f1(y)+ '" rx="' +f1(9+i*1.2)+ '" ry="' +f1((9+i*1.2)*0.5)+ '" opacity="' +f1(0.32-i*0.016)+ '"/>';}
add(g+ '</g>');
add('<rect x="622" y="946" width="84" height="12" rx="5" fill="#3c332b"/>');
for(let i=0;i<6;i++)add('<rect x="' +(630+i*12)+ '" y="949" width="7" height="6" fill="#241d16"/>');
}
add(gravel(R,130,8,792,880,1192,['#4c4238', '#5d5148', '#3c332b'],2.5,6,(x,y)=>x>240&&x<560&&y>920));
add((()=>{let g= '';for(let i=0;i<80;i++){const x=rr(14,786),y=rr(880,1186);if(x>240&&x<560&&y>1020)continue;g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(2,3.6))+ '" fill="#4c4438" opacity="0.55"/>';}return g;})());
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m170vig)"/>');
const DEFS=
'<linearGradient id="m170brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' +BRASS[0]+ '"/><stop offset="0.55" stop-color="' +BRASS[1]+ '"/><stop offset="1" stop-color="' +BRASS[2]+ '"/></linearGradient>' +
'<linearGradient id="m170tank" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#2b9aa4"/><stop offset="0.55" stop-color="' +TEAL_L+ '"/><stop offset="1" stop-color="' +TEAL+ '"/></linearGradient>' +
'<radialGradient id="m170vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1408" stop-opacity="0"/><stop offset="1" stop-color="#2c1408" stop-opacity="0.20"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene180(){
const R=rng(180180),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
add('<rect x="0" y="0" width="800" height="560" fill="url(#m180sky)"/>');
add('<circle cx="596" cy="300" r="120" fill="url(#m180sun)"/>');
add('<circle cx="596" cy="300" r="70" fill="#ffedb8"/>');
add(cloud(R,130,96,0.8,0.55, '#f7b267'));
add(cloud(R,330,170,0.55,0.5, '#f7b267'));
add(bird(180,210,0.9,0.5, '#7a3a2a')+bird(228,184,0.62,0.42, '#7a3a2a'));
function pyramid(cx,base,top,w){
let g= '<path d="M' +(cx-w)+ ' ' +base+ ' L' +cx+ ' ' +top+ ' L' +(cx+w)+ ' ' +base+ ' Z" fill="#d9a05e"/>';
g+= '<path d="M' +cx+ ' ' +top+ ' L' +(cx+w)+ ' ' +base+ ' L' +cx+ ' ' +base+ ' Z" fill="#c28c46"/>';
let lines= '<g stroke="#b37f3a" stroke-width="3" opacity="0.55">';
const rows=9;
for(let i=1;i<rows;i++){const t=i/rows,y=top+(base-top)*t,hw=w*t;lines+= '<line x1="' +f1(cx-hw)+ '" y1="' +f1(y)+ '" x2="' +f1(cx+hw)+ '" y2="' +f1(y)+ '"/>';}
return g+lines+ '</g>';
}
add(pyramid(196,448,148,208));
add(pyramid(430,448,236,148));
add('<path d="M0 470 Q180 420 380 452 Q580 484 800 440 L800 520 L0 520 Z" fill="#e0aa62"/>');
add('<path d="M0 500 Q260 452 520 492 Q680 514 800 486 L800 560 L0 560 Z" fill="#d69e52"/>');
add('<rect x="0" y="520" width="800" height="560" fill="url(#m180gnd)"/>');
function palm(x,y,s,lean){
let g= '<path d="M' +x+ ' ' +y+ ' Q' +f1(x+lean*0.4)+ ' ' +f1(y-62*s)+ ' ' +f1(x+lean)+ ' ' +f1(y-118*s)+ '" stroke="#7d5027" stroke-width="' +f1(11*s)+ '" fill="none" stroke-linecap="round"/>';
const tx=x+lean,ty=y-118*s;
for(let i=0;i<9;i++){
const a=Math.PI*(0.06+i*0.115),dx=Math.cos(a)*62*s,dy=-Math.sin(a)*30*s-8*s;
g+= '<path d="M' +f1(tx)+ ' ' +f1(ty)+ ' Q' +f1(tx+dx*0.6)+ ' ' +f1(ty+dy-14*s)+ ' ' +f1(tx+dx)+ ' ' +f1(ty+dy+16*s)+ '" stroke="#3f8a4c" stroke-width="' +f1(7*s)+ '" fill="none" stroke-linecap="round"/>';
}
return g+ '<circle cx="' +f1(tx-8*s)+ '" cy="' +f1(ty+8*s)+ '" r="' +f1(7*s)+ '" fill="#7d5027"/><circle cx="' +f1(tx+9*s)+ '" cy="' +f1(ty+10*s)+ '" r="' +f1(6*s)+ '" fill="#7d5027"/>';
}
add(palm(96,620,1.1,26));
add(palm(706,600,0.95,-22));
add(palm(636,660,0.7,-14));
add(gravel(R,780,8,792,540,1060,['#c99a58', '#bd8c46', '#d9ac68', '#a87c3a'],2.5,7,(x,y)=>x>250&&x<560&&y>700&&y<1010));
add(gravel(R,400,8,792,540,1060,['#c99a58', '#bd8c46', '#d9ac68'],1.5,3.6,(x,y)=>(x>40&&x<290&&y>690&&y<890)||(x>520&&x<780&&y>700&&y<900)||(x>520&&x<790&&y>900&&y<1060)||(x>280&&x<520&&y>730&&y<940)));
function bazaar(x,y,s,awnA,awnB){
let g= '<g><rect x="' +f1(x)+ '" y="' +f1(y)+ '" width="' +f1(212*s)+ '" height="' +f1(150*s)+ '" rx="8" fill="#7d5027"/>';
for(let i=0;i<8;i++){
g+= '<rect x="' +f1(x-12*s+i*29.5*s)+ '" y="' +f1(y-38*s)+ '" width="' +f1(29.5*s+0.6)+ '" height="' +f1(38*s)+ '" fill="' +(i%2?awnA:awnB)+ '"/>';
g+= '<circle cx="' +f1(x-12*s+(i+0.5)*29.5*s)+ '" cy="' +f1(y)+ '" r="' +f1(14.75*s)+ '" fill="' +(i%2?awnA:awnB)+ '"/>';
}
g+= '<rect x="' +f1(x-12*s)+ '" y="' +f1(y)+ '" width="' +f1(236*s)+ '" height="' +f1(11*s)+ '" rx="5" fill="#5d3a1e"/>';
for(const dx of[30,106,182]){
g+= '<line x1="' +f1(x+dx*s)+ '" y1="' +f1(y+8*s)+ '" x2="' +f1(x+dx*s)+ '" y2="' +f1(y+26*s)+ '" stroke="#4a3418" stroke-width="3"/>';
g+= '<path d="M' +f1(x+(dx-10)*s)+ ' ' +f1(y+44*s)+ ' L' +f1(x+dx*s)+ ' ' +f1(y+26*s)+ ' L' +f1(x+(dx+10)*s)+ ' ' +f1(y+44*s)+ ' L' +f1(x+dx*s)+ ' ' +f1(y+60*s)+ ' Z" fill="#f6cd7d"/>';
g+= '<circle cx="' +f1(x+dx*s)+ '" cy="' +f1(y+43*s)+ '" r="' +f1(5.4*s)+ '" fill="#fff3cf"/>';
}
for(const bx of[26,66,106,146,186]){
g+= '<path d="M' +f1(x+(bx-15)*s)+ ' ' +f1(y+108*s)+ ' Q' +f1(x+bx*s)+ ' ' +f1(y+124*s)+ ' ' +f1(x+(bx+15)*s)+ ' ' +f1(y+108*s)+ ' Z" fill="#4a3418"/>';
g+= '<ellipse cx="' +f1(x+bx*s)+ '" cy="' +f1(y+106*s)+ '" rx="' +f1(15*s)+ '" ry="' +f1(6*s)+ '" fill="' +['#e8572a', '#e79a3c', '#c22e2e', '#57a85a', '#e87aa8'][(bx/40|0)%5]+ '"/>';
}
for(const px of[40,84,128,172])g+= '<circle cx="' +f1(x+px*s)+ '" cy="' +f1(y+134*s)+ '" r="' +f1(10*s)+ '" fill="url(#m180brass)"/>';
return g+ '</g>';
}
add(bazaar(56,726,1, '#c22e2e',CREAM));
add(bazaar(540,742,0.92, '#7a3b8f',CREAM));
{
let g= '';
for(const sx of[70,560])for(let sIdx=0;sIdx<3;sIdx++){
const bx=sx+sIdx*26;
for(let i=0;i<9;i++)g+= '<circle cx="' +f1(bx)+ '" cy="' +f1(742+i*11)+ '" r="3.4" fill="' +['#e23b3b', '#f6cd7d', '#7fb3d9'][(i+sIdx)%3]+ '"/>';
}
add(g);
}
function rug(x,y,w,h,base,motif){
let g= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" rx="4" fill="' +base+ '"/>';
g+= '<rect x="' +(x+9)+ '" y="' +(y+9)+ '" width="' +(w-18)+ '" height="' +(h-18)+ '" fill="none" stroke="' +motif+ '" stroke-width="3.4"/>';
for(let i=0;i<3;i++)for(let j=0;j<4;j++){
const cx=x+w/2+(i-1)*(w/3.4),cy=y+26+j*((h-44)/3.4);
g+= '<path d="M' +f1(cx)+ ' ' +f1(cy-9)+ ' L' +f1(cx+9)+ ' ' +f1(cy)+ ' L' +f1(cx)+ ' ' +f1(cy+9)+ ' L' +f1(cx-9)+ ' ' +f1(cy)+ ' Z" fill="' +motif+ '" opacity="0.85"/>';
}
for(let i=0;i<6;i++)g+= '<line x1="' +f1(x+8+i*(w-16)/5)+ '" y1="' +(y+h)+ '" x2="' +f1(x+8+i*(w-16)/5)+ '" y2="' +(y+h+12)+ '" stroke="' +base+ '" stroke-width="4"/>';
return g;
}
add(rug(300,760,92,150, '#7a3b8f', '#f6cd7d'));
add(rug(404,760,92,150, '#c22e2e', '#fdf3da'));
add('<rect x="292" y="744" width="212" height="10" rx="5" fill="#5d3a1e"/>');
add('<g><ellipse cx="618" cy="986" rx="76" ry="52" fill="#8d99a0"/>');
add('<circle cx="690" cy="962" r="36" fill="#8d99a0"/>');
add('<path d="M716 976 Q736 1020 722 1052 Q714 1066 702 1058 Q712 1022 704 990 Z" fill="#7e8c93"/>');
add('<path d="M660 950 Q646 922 664 908 Q682 922 676 950 Z" fill="#7e8c93"/>');
add('<rect x="566" y="986" width="17" height="62" rx="7" fill="#7e8c93"/><rect x="650" y="986" width="17" height="62" rx="7" fill="#7e8c93"/>');
add('<rect x="576" y="922" width="76" height="34" rx="7" fill="#c22e2e"/>');
add('<path d="M576 922 L652 922 L652 934 L576 934 Z" fill="#f6cd7d"/>');
add('<circle cx="614" cy="946" r="6" fill="#f6cd7d"/>');
add('<circle cx="688" cy="954" r="4" fill="#26333a"/>');
add('<path d="M548 962 Q530 950 536 932" stroke="#7e8c93" stroke-width="7" fill="none" stroke-linecap="round"/></g>');
for(const am of[[120,1010,1],[168,1036,0.8],[84,1044,0.7]]){
add('<g transform="translate(' +am[0]+ ' ' +am[1]+ ') scale(' +am[2]+ ')"><path d="M-10 -52 L10 -52 L10 -40 Q26 -18 22 14 Q18 46 0 52 Q-18 46 -22 14 Q-26 -18 -10 -40 Z" fill="url(#m180terra)"/><rect x="-13" y="-58" width="26" height="9" rx="4" fill="#a03e22"/><path d="M-22 -8 Q0 2 22 -8" stroke="#a03e22" stroke-width="4" fill="none"/></g>');
}
add('<path d="M0 1080 Q200 1058 420 1076 Q640 1094 800 1070 L800 1200 L0 1200 Z" fill="#7fb3d9"/>');
add('<path d="M0 1080 Q200 1058 420 1076 Q640 1094 800 1070 L800 1096 Q620 1118 400 1102 Q180 1088 0 1104 Z" fill="#a8d8f2"/>');
add('<path d="M118 1144 Q196 1098 274 1140 Q302 1154 274 1166 Q196 1186 118 1162 Q94 1154 118 1144 Z" fill="#1673b8" opacity="0.5"/>');
add('<path d="M272 1148 Q312 1140 338 1120" stroke="#1673b8" stroke-width="4.4" fill="none" opacity="0.45" stroke-linecap="round"/>');
add('<g transform="translate(560 1136)"><path d="M-30 16 Q-34 -14 0 -20 Q34 -14 30 16 Q0 26 -30 16 Z" fill="#f2c9a0"/><path d="M-30 16 Q0 4 30 16" stroke="#d9a05e" stroke-width="3.4" fill="none"/><circle cx="0" cy="2" r="9" fill="#fdf6e0"/><circle cx="-3" cy="-1" r="3.4" fill="#ffffff"/></g>');
add('<g transform="translate(664 1152)"><circle cx="0" cy="0" r="21" fill="#fdf3da"/><path d="M0 -21 A21 21 0 0 1 18 10 L0 0 Z" fill="#e23b3b"/><path d="M0 -21 A21 21 0 0 0 -18 10 L0 0 Z" fill="#1673b8"/><path d="M-18 10 A21 21 0 0 0 18 10 L0 0 Z" fill="#f6cd7d"/><circle cx="0" cy="0" r="4.6" fill="#fdf3da" stroke="#d9c9a8" stroke-width="1.6"/></g>');
add('<g transform="translate(706 1160)"><path d="M-15 -10 L15 -10 L11 14 L-11 14 Z" fill="#e8572a"/><path d="M-15 -10 A15 8 0 0 1 15 -10" fill="none" stroke="#c2431f" stroke-width="3.4"/><rect x="-17" y="-13" width="34" height="6" rx="3" fill="#c2431f"/><path d="M8 -12 L20 -26" stroke="#57a85a" stroke-width="4.4" stroke-linecap="round"/><path d="M20 -26 L27 -18 L14 -15 Z" fill="#57a85a"/></g>');
{
let g= '';
for(let i=0;i<110;i++){const x=rr(10,790),y=rr(1090,1192);g+= '<line x1="' +f1(x)+ '" y1="' +f1(y)+ '" x2="' +f1(x+rr(8,20))+ '" y2="' +f1(y)+ '" stroke="#ffffff" stroke-width="2.2" opacity="' +f1(rr(0.25,0.65))+ '"/>';}
add(g);
}
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m180vig)"/>');
const DEFS=
'<linearGradient id="m180sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b267"/><stop offset="0.6" stop-color="#f4845f"/><stop offset="1" stop-color="#e86a5e"/></linearGradient>' +
'<radialGradient id="m180sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
'<linearGradient id="m180gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dda758"/><stop offset="0.5" stop-color="#cf9a4c"/><stop offset="1" stop-color="#bd8c46"/></linearGradient>' +
'<linearGradient id="m180brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' +BRASS[0]+ '"/><stop offset="0.55" stop-color="' +BRASS[1]+ '"/><stop offset="1" stop-color="' +BRASS[2]+ '"/></linearGradient>' +
'<linearGradient id="m180terra" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#d9754a"/><stop offset="0.55" stop-color="#c65a35"/><stop offset="1" stop-color="#a03e22"/></linearGradient>' +
'<radialGradient id="m180vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#3c1c08" stop-opacity="0"/><stop offset="1" stop-color="#3c1c08" stop-opacity="0.18"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene190(){
const R=rng(190190),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
add('<rect x="0" y="0" width="800" height="430" fill="url(#m190sky)"/>');
add(stars(R,130,240, '#ffe9c4'));
add('<circle cx="120" cy="120" r="34" fill="#ffedb8" opacity="0.92"/>');
add('<circle cx="120" cy="120" r="46" fill="#ffedb8" opacity="0.18"/>');
add(cloud(R,560,120,0.75,0.5, '#7d6a8a'));
add(cloud(R,250,200,0.55,0.45, '#7d6a8a'));
add(bird(620,210,0.85,0.5, '#2c2438')+bird(668,184,0.6,0.4, '#2c2438'));
add('<g fill="#4a3a55"><path d="M0 430 L0 372 L150 372 L150 430 Z"/><path d="M560 430 L560 380 L800 380 L800 430 Z"/><path d="M600 380 L600 340 L668 340 L668 380 Z"/><path d="M592 342 L634 316 L676 342 Z"/><rect x="682" y="326" width="15" height="54"/></g>');
for(const wx of[30,66,104])add('<rect x="' +wx+ '" y="392" width="17" height="20" rx="3" fill="#ffd98a" opacity="0.85"/>');
for(const wx of[600,648,720])add('<rect x="' +wx+ '" y="398" width="15" height="17" rx="3" fill="#ffd98a" opacity="0.8"/>');
add('<path d="M0 430 L800 430 L800 1200 L0 1200 Z" fill="#6a5638"/>');
add('<path d="M60 430 L268 1010 L268 1200 L0 1200 L0 430 Z" fill="#7d6242"/>');
add('<path d="M740 430 L532 1010 L532 1200 L800 1200 L800 430 Z" fill="#7d6242"/>');
for(let i=0;i<5;i++){
const y=520+i*118,inset=26+i*40;
add('<path d="M' +f1(60+inset*0.4)+ ' ' +y+ ' L' +f1(268-i*2)+ ' ' +y+ '" stroke="#5d4630" stroke-width="9"/>');
add('<path d="M' +f1(740-inset*0.4)+ ' ' +y+ ' L' +f1(532+i*2)+ ' ' +y+ '" stroke="#5d4630" stroke-width="9"/>');
}
add(lattice(96,1010,null,268,46,30, '#3a2c1c',9,12));
add(lattice(704,1010,null,268,46,30, '#3a2c1c',9,12));
add('<rect x="40" y="238" width="720" height="34" rx="8" fill="#4a3418"/>');
add('<rect x="40" y="238" width="720" height="11" rx="5" fill="#6e4a22"/>');
for(let i=0;i<22;i++)add('<circle cx="' +f1(66+i*31)+ '" cy="261" r="3.2" fill="#241a0e"/>');
add('<rect x="352" y="272" width="96" height="30" rx="6" fill="#6e4a22"/>');
add('<circle cx="376" cy="287" r="8" fill="#241a0e"/><circle cx="424" cy="287" r="8" fill="#241a0e"/>');
function chain(x,y0,y1){
let g= '';
for(let y=y0;y<y1;y+=11)g+= '<ellipse cx="' +x+ '" cy="' +f1(y)+ '" rx="4.6" ry="6.4" fill="none" stroke="#241a0e" stroke-width="2.6"/>';
return g;
}
add(chain(368,306,470)+chain(432,306,470));
add('<rect x="348" y="466" width="40" height="52" rx="9" fill="#7d5527"/><circle cx="368" cy="486" r="12" fill="#4a3418"/><circle cx="368" cy="486" r="5" fill="#f6cd7d"/>');
add('<rect x="412" y="466" width="40" height="52" rx="9" fill="#7d5527"/><circle cx="432" cy="486" r="12" fill="#4a3418"/><circle cx="432" cy="486" r="5" fill="#f6cd7d"/>');
add('<path d="M368 518 L376 556 M432 518 L424 556" stroke="#241a0e" stroke-width="5"/>');
add('<path d="M252 560 Q400 616 548 560 L536 668 Q400 716 264 668 Z" fill="url(#m190hull)"/>');
add('<path d="M252 560 Q400 616 548 560" stroke="#a03e22" stroke-width="7" fill="none"/>');
{
let rv= '';
for(let i=0;i<17;i++){const t=i/16,x=268+t*264,y=578+Math.sin(t*Math.PI)*26;rv+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="3.6" fill="#6e2a14"/>';}
for(let i=0;i<17;i++){const t=i/16,x=272+t*256,y=668+Math.sin(t*Math.PI)*22;rv+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="3.6" fill="#6e2a14"/>';}
for(let i=0;i<5;i++){const x=300+i*50;rv+= '<circle cx="' +x+ '" cy="' +f1(618+Math.sin((x-268)/264*Math.PI)*26)+ '" r="3.2" fill="#6e2a14"/>';}
add(rv);
}
{
let sm= '<g stroke="#8a3a1e" stroke-width="3" opacity="0.45" fill="none">';
for(let i=0;i<5;i++){const x=306+i*47,tt=(x-252)/296,tb=(x-264)/272;sm+= '<path d="M' +x+ ' ' +f1(564+Math.sin(tt*Math.PI)*52)+ ' L' +x+ ' ' +f1(662+Math.sin(tb*Math.PI)*48)+ '"/>';}
add(sm+ '</g>');
}
{
let g= '<g fill="none" stroke="#8a4a2a" stroke-linecap="round">';
for(let i=0;i<7;i++){const x=300+i*34,w=46-i*2.4;g+= '<path d="M' +f1(x-w)+ ' 1086 Q' +x+ ' ' +f1(986+i*4)+ ' ' +f1(x+w)+ ' 1086" stroke-width="8"/>';}
add(g+ '</g>');
add('<rect x="252" y="1082" width="296" height="15" rx="5" fill="#5d3a1e"/>');
for(let i=0;i<8;i++)add('<rect x="' +(268+i*36)+ '" y="1097" width="18" height="26" fill="#4a3418"/>');
}
add('<rect x="268" y="1123" width="264" height="77" fill="url(#m190water)"/>');
{
let g= '';
for(let i=0;i<200;i++){const x=rr(276,524),y=rr(1130,1192);g+= '<line x1="' +f1(x)+ '" y1="' +f1(y)+ '" x2="' +f1(x+rr(8,22))+ '" y2="' +f1(y)+ '" stroke="#ffe9c4" stroke-width="2.2" opacity="' +f1(rr(0.25,0.7))+ '"/>';}
add(g);
}
add(lampGlow(556,1010,40, '#ffd98a'));
add('<circle cx="556" cy="1010" r="7" fill="#fff3cf"/>');
{
let g= '';
for(let i=0;i<26;i++){const a=rr(0,6.28),d=rr(10,34),x=556+Math.cos(a)*d,y=1010+Math.sin(a)*d*0.7;g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(1.2,2.6))+ '" fill="#ffe9ae" opacity="' +f1(rr(0.4,0.9))+ '"/>';}
add(g);
}
add('<path d="' +gearD(140,1120,46,34,9,0.4)+ '" fill="url(#m190brass)" stroke="' +BRASS_INK+ '" stroke-width="4"/>');
add('<circle cx="140" cy="1120" r="13" fill="#6a5638" stroke="' +BRASS_INK+ '" stroke-width="3.4"/>');
add('<path d="' +gearD(196,1158,30,22,8,0.9)+ '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3.4"/>');
add('<circle cx="196" cy="1158" r="8" fill="#6a5638" stroke="#4c5a60" stroke-width="2.6"/>');
for(const cc of[[640,1146,36]]){
let g= '';
for(let i=0;i<4;i++)g+= '<ellipse cx="' +cc[0]+ '" cy="' +f1(cc[1]-i*7)+ '" rx="' +f1(cc[2]-i*3)+ '" ry="' +f1((cc[2]-i*3)*0.34)+ '" fill="none" stroke="#a9834f" stroke-width="6"/>';
add(g);
}
for(const bx of[600,226]){
add('<path d="M' +(bx-15)+ ' 1090 L' +(bx-15)+ ' 1052 Q' +bx+ ' 1038 ' +(bx+15)+ ' 1052 L' +(bx+15)+ ' 1090 Z" fill="#3a2c1c"/>');
add('<ellipse cx="' +bx+ '" cy="1052" rx="15" ry="6" fill="#241a0e"/>');
}
add('<g><rect x="600" y="880" width="58" height="58" rx="5" fill="#a9743f"/><path d="M600 880 L658 938 M658 880 L600 938" stroke="#6e4a22" stroke-width="4.6" opacity="0.55"/><rect x="600" y="880" width="58" height="58" rx="5" fill="none" stroke="#6e4a22" stroke-width="4.6"/></g>');
for(const lp of[[52,700],[748,700]]){
add('<path d="M' +lp[0]+ ' ' +lp[1]+ ' L' +lp[0]+ ' ' +(lp[1]-108)+ '" stroke="#3a2c1c" stroke-width="7" stroke-linecap="round"/>');
add(lampGlow(lp[0],lp[1]-118,26, '#ffd98a'));
add('<circle cx="' +lp[0]+ '" cy="' +(lp[1]-118)+ '" r="9" fill="#ffe9ae"/>');
}
add('<g transform="translate(168 906) rotate(14)"><rect x="-24" y="-52" width="48" height="104" rx="7" fill="url(#m190hull)" stroke="#8a3a1e" stroke-width="3"/><circle cx="-13" cy="-38" r="3" fill="#6e2a14"/><circle cx="13" cy="-38" r="3" fill="#6e2a14"/><circle cx="-13" cy="38" r="3" fill="#6e2a14"/><circle cx="13" cy="38" r="3" fill="#6e2a14"/><circle cx="-13" cy="0" r="3" fill="#6e2a14"/><circle cx="13" cy="0" r="3" fill="#6e2a14"/></g>');
add('<g transform="translate(618 706) rotate(-20)" stroke="#3a2c1c" stroke-width="6" stroke-linecap="round"><path d="M-11 -110 L-11 110 M11 -110 L11 110" fill="none"/><path d="M-11 -76 L11 -76 M-11 -38 L11 -38 M-11 0 L11 0 M-11 38 L11 38 M-11 76 L11 76" fill="none"/></g>');
add(gravel(R,720,8,792,450,1192,['#5d4630', '#6e5638', '#4c3a24', '#7d6242'],2.5,7,(x,y)=>x>250&&x<550&&y>980));
{
let g= '';
for(let i=0;i<5;i++)for(let j=0;j<9;j++){
g+= '<circle cx="' +f1(84+j*20)+ '" cy="' +f1(508+i*118)+ '" r="3" fill="#3f2f1c"/>';
g+= '<circle cx="' +f1(716-j*20)+ '" cy="' +f1(508+i*118)+ '" r="3" fill="#3f2f1c"/>';
}
add(g);
}
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m190vig)"/>');
const DEFS=
'<linearGradient id="m190sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c4a6e"/><stop offset="0.55" stop-color="#7a5a7e"/><stop offset="1" stop-color="#e88a4e"/></linearGradient>' +
'<linearGradient id="m190hull" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#d9754a"/><stop offset="0.55" stop-color="#c65a35"/><stop offset="1" stop-color="#a03e22"/></linearGradient>' +
'<linearGradient id="m190brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' +BRASS[0]+ '"/><stop offset="0.55" stop-color="' +BRASS[1]+ '"/><stop offset="1" stop-color="' +BRASS[2]+ '"/></linearGradient>' +
'<linearGradient id="m190water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b6a8a"/><stop offset="1" stop-color="#174a66"/></linearGradient>' +
'<radialGradient id="m190vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#140c2c" stop-opacity="0"/><stop offset="1" stop-color="#140c2c" stop-opacity="0.22"/></radialGradient>';
return svgDoc(DEFS,S);
}
function scene200(){
const R=rng(200200),rr=(a,b)=>a+R()*(b-a);
let S= '';
const add=s=>{S+=s;};
const PUR= '#7a3b8f',PUR_D= '#5d2a6e',GOLD= '#c98a12';
add('<rect x="0" y="0" width="800" height="560" fill="url(#m200sky)"/>');
add('<circle cx="120" cy="110" r="80" fill="url(#m200sun)"/>');
add('<circle cx="120" cy="110" r="46" fill="#fff3cf"/>');
add(cloud(R,560,88,0.85,0.85, '#fdf6ee'));
add(cloud(R,700,190,0.55,0.6, '#fdf6ee'));
add(cloud(R,300,150,0.5,0.55, '#f7e3ee'));
add(bird(420,130,0.9,0.5, '#6e4460')+bird(468,106,0.62,0.4, '#6e4460'));
add('<g fill="#8a5a7e"><path d="M0 660 L0 522 L72 498 L152 522 L152 660 Z"/><path d="M636 660 L636 514 L714 490 L800 514 L800 660 Z"/></g>');
for(const wx of[34,96,676,736])add('<rect x="' +wx+ '" y="560" width="16" height="20" rx="3" fill="#ffe9ae" opacity="0.75"/>');
add('<rect x="0" y="556" width="800" height="104" fill="#4e7a44"/>');
add('<circle cx="60" cy="606" r="22" fill="#4e7a44"/><circle cx="140" cy="600" r="26" fill="#557f49"/><circle cx="676" cy="602" r="24" fill="#4e7a44"/><circle cx="752" cy="608" r="20" fill="#557f49"/>');
{
let g= '';
g+= '<rect x="176" y="330" width="448" height="330" fill="#a06ab0"/>';
g+= '<rect x="176" y="330" width="448" height="26" fill="#8a4f9c"/>';
for(const tx of[196,556]){
g+= '<rect x="' +tx+ '" y="252" width="76" height="408" fill="#965fa8"/>';
g+= '<path d="M' +(tx-8)+ ' 256 L' +(tx+38)+ ' 168 L' +(tx+84)+ ' 256 Z" fill="' +PUR_D+ '"/>';
g+= '<line x1="' +(tx+38)+ '" y1="168" x2="' +(tx+38)+ '" y2="132" stroke="#4a2c46" stroke-width="5"/>';
g+= '<path d="M' +(tx+38)+ ' 132 L' +(tx+66)+ ' 140 L' +(tx+38)+ ' 148 Z" fill="#e23b3b"/>';
g+= '<rect x="' +(tx+24)+ '" y="300" width="28" height="44" rx="13" fill="#ffe9ae"/>';
g+= '<rect x="' +(tx+24)+ '" y="420" width="28" height="44" rx="13" fill="#ffe9ae" opacity="0.85"/>';
g+= '<rect x="' +(tx+24)+ '" y="540" width="28" height="44" rx="13" fill="#ffe9ae" opacity="0.85"/>';
}
for(const wy of[392,478,564])for(const wx of[306,356,430,480])g+= '<rect x="' +wx+ '" y="' +wy+ '" width="26" height="40" rx="12" fill="#ffe9ae" opacity="0.9"/>';
g+= '<path d="M306 660 L306 462 A94 94 0 0 1 494 462 L494 660 Z" fill="#dcb87f"/>';
g+= '<path d="M318 660 L318 470 A82 82 0 0 1 482 470 L482 660 Z" fill="#b98d54"/>';
g+= '<path d="M330 660 L330 476 A70 70 0 0 1 470 476 L470 660 Z" fill="url(#m200glow)"/>';
g+= '<path d="M346 660 L346 488 A54 54 0 0 1 454 488 L454 660" fill="none" stroke="#d96f26" stroke-width="3" opacity="0.35"/>';
g+= '<ellipse cx="400" cy="646" rx="56" ry="13" fill="#fff3cf" opacity="0.5"/>';
for(const lx of[356,444]){
g+= '<line x1="' +lx+ '" y1="430" x2="' +lx+ '" y2="468" stroke="#7a4a16" stroke-width="3"/>';
g+= '<circle cx="' +lx+ '" cy="484" r="14" fill="url(#m200sun)" opacity="0.85"/>';
g+= '<rect x="' +(lx-10)+ '" y="464" width="20" height="6" rx="3" fill="#5d3410"/>';
g+= '<rect x="' +(lx-8)+ '" y="470" width="16" height="22" rx="5" fill="#7a4a16"/>';
g+= '<rect x="' +(lx-4.5)+ '" y="474" width="9" height="12" rx="3" fill="#ffe9ae"/>';
g+= '<circle cx="' +lx+ '" cy="496" r="2.6" fill="#5d3410"/>';
}
g+= '<rect x="372" y="512" width="11" height="20" rx="4" fill="#5a2c33"/>';
g+= '<path d="M362 660 L362 556 Q362 528 400 528 Q438 528 438 556 L438 660 Z" fill="#5a2c33"/>';
g+= '<circle cx="400" cy="518" r="8" fill="url(#m200brass)"/>';
g+= '<circle cx="424" cy="522" r="5" fill="url(#m200brass)"/>';
g+= '<rect x="378" y="546" width="44" height="27" rx="10" fill="#ffe9ae" opacity="0.95"/>';
g+= '<rect x="398" y="546" width="4" height="27" fill="#5a2c33"/>';
g+= '<circle cx="371" cy="592" r="5.5" fill="#ffe9ae" opacity="0.9"/><circle cx="429" cy="592" r="5.5" fill="#ffe9ae" opacity="0.9"/>';
g+= '<circle cx="400" cy="608" r="15" fill="url(#m200sun)"/>';
g+= '<circle cx="400" cy="608" r="8" fill="#fff3cf" stroke="#c98a12" stroke-width="3"/>';
g+= '<rect x="360" y="638" width="80" height="12" rx="6" fill="#c22e2e"/>';
g+= '<circle cx="369" cy="644" r="4" fill="url(#m200brass)"/><circle cx="431" cy="644" r="4" fill="url(#m200brass)"/>';
g+= '<path d="M332 660 L332 500 L354 514 L354 660 Z" fill="#a03a2e"/>';
g+= '<path d="M337 638 L337 524 L349 532 L349 638 Z" fill="#ffd98a" opacity="0.9"/>';
g+= '<circle cx="350" cy="594" r="3.2" fill="url(#m200brass)"/>';
g+= '<path d="M468 660 L468 500 L446 514 L446 660 Z" fill="#a03a2e"/>';
g+= '<path d="M463 638 L463 524 L451 532 L451 638 Z" fill="#ffd98a" opacity="0.9"/>';
g+= '<circle cx="450" cy="594" r="3.2" fill="url(#m200brass)"/>';
for(const lx of[290,514]){
g+= '<circle cx="' +lx+ '" cy="536" r="16" fill="url(#m200sun)" opacity="0.75"/>';
g+= '<rect x="' +(lx-2.5)+ '" y="550" width="5" height="102" fill="#4a2c46"/>';
g+= '<rect x="' +(lx-9)+ '" y="650" width="18" height="9" rx="3" fill="#4a2c46"/>';
g+= '<path d="M' +(lx-12)+ ' 520 L' +lx+ ' 507 L' +(lx+12)+ ' 520 Z" fill="#4a2c46"/>';
g+= '<circle cx="' +lx+ '" cy="504" r="3" fill="url(#m200brass)"/>';
g+= '<path d="M' +(lx-10)+ ' 520 L' +(lx+10)+ ' 520 L' +(lx+7)+ ' 550 L' +(lx-7)+ ' 550 Z" fill="#5d3410"/>';
g+= '<path d="M' +(lx-6.5)+ ' 524 L' +(lx+6.5)+ ' 524 L' +(lx+4.5)+ ' 546 L' +(lx-4.5)+ ' 546 Z" fill="#ffe9ae"/>';
}
g+= '<circle cx="400" cy="392" r="52" fill="url(#m200brass)"/>';
g+= '<circle cx="400" cy="392" r="42" fill="#fff6df"/>';
for(let i=0;i<12;i++){const p=polar(400,392,34,i*Math.PI/6);g+= '<circle cx="' +f1(p[0])+ '" cy="' +f1(p[1])+ '" r="2.8" fill="#4a3418"/>';}
g+= '<path d="M400 392 L400 366 M400 392 L420 402" stroke="#4a3418" stroke-width="6" stroke-linecap="round"/>';
g+= '<circle cx="400" cy="392" r="6" fill="#4a3418"/>';
g+= '<g transform="translate(400 302)"><path d="M-58 26 L-52 -26 Q-50 -36 -40 -28 L-18 2 Q-14 6 -10 0 L0 -30 Q4 -38 8 -30 L18 2 Q22 6 26 -28 L48 -36 Q58 -38 56 -26 L50 26 Q50 32 42 32 L-50 32 Q-58 32 -58 26 Z" fill="url(#m200brass)"/>';
g+= '<circle cx="-40" cy="-30" r="6" fill="#e23b3b"/><circle cx="2" cy="-34" r="6.6" fill="#7fb3d9"/><circle cx="46" cy="-30" r="6" fill="#57a85a"/>';
g+= '<rect x="-50" y="14" width="100" height="8" rx="4" fill="#8f4f16" opacity="0.5"/></g>';
for(const bx of[238,516]){
g+= '<rect x="' +bx+ '" y="356" width="46" height="120" fill="#c22e2e"/>';
g+= '<path d="M' +bx+ ' 476 L' +(bx+23)+ ' 452 L' +(bx+46)+ ' 476 Z" fill="#fff6df"/>';
g+= '<circle cx="' +(bx+23)+ '" cy="402" r="12" fill="url(#m200brass)"/>';
}
add(g);
}
add('<rect x="0" y="656" width="800" height="424" fill="url(#m200gnd)"/>');
add(cobbles(R,6,794,660,1076,20,15, '#a8836a', '#8a6a52'));
add(gravel(R,430,8,792,664,1072,['#77604a', '#8a6f52', '#66503c'],1.6,4,(x,y)=>(x>300&&x<500&&y>656)||(x>36&&x<296&&y>824&&y<936)||(x>170&&x<630&&y<668)));
{
let g= '';
for(let rI=0;rI<12;rI++)for(let cI=0;cI<8;cI++){
const bx=190+cI*55+(rI%2)*27,by=372+rI*24;
if(bx>596)continue;
if(bx>300&&bx<500&&by>440&&by<660)continue;
g+= '<rect x="' +f1(bx)+ '" y="' +f1(by)+ '" width="48" height="17" rx="3" fill="#ffffff" opacity="0.10"/>';
}
for(let i=0;i<220;i++){const x=rr(14,786),y=rr(700,1066);if(x>300&&x<500)continue;g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(1.4,2.8))+ '" fill="#5d4630" opacity="' +f1(rr(0.2,0.45))+ '"/>';}
add(g);
}
add('<rect x="298" y="656" width="204" height="14" rx="4" fill="#b08a5e"/><rect x="298" y="656" width="204" height="5" rx="2.5" fill="#cfa96f"/>');
add('<rect x="312" y="670" width="176" height="14" rx="4" fill="#9a7c62"/><rect x="312" y="670" width="176" height="5" rx="2.5" fill="#b08a5e"/>');
add('<path d="M316 1080 L362 664 L438 664 L484 1080 Z" fill="#c22e2e"/>');
add('<path d="M330 1080 L370 664 L430 664 L470 1080 Z" fill="#d43a3a"/>');
for(let i=0;i<6;i++)add('<rect x="' +f1(352-i*5)+ '" y="' +f1(700+i*62)+ '" width="' +f1(96+i*10)+ '" height="7" rx="3.4" fill="#8f1f1f" opacity="0.6"/>');
add('<ellipse cx="168" cy="880" rx="118" ry="32" fill="#8a6a9e"/>');
add('<ellipse cx="168" cy="872" rx="106" ry="28" fill="#a8d8f2"/>');
add('<rect x="156" y="800" width="24" height="66" rx="8" fill="' +PUR_D+ '"/>');
add('<ellipse cx="168" cy="802" rx="36" ry="10" fill="#8a6a9e"/>');
add('<circle cx="168" cy="778" r="10" fill="url(#m200brass)"/>');
{
let g= '<g stroke="#dff2fc" fill="none" stroke-linecap="round">';
for(const dx of[-40,-14,14,40])g+= '<path d="M168 792 Q' +(168+dx*0.5)+ ' 830 ' +(168+dx)+ ' 862" stroke-width="3.8" opacity="0.85"/>';
add(g+ '</g>');
}
add('<g transform="translate(268 924) rotate(-6)"><circle cx="-34" cy="26" r="21" fill="none" stroke="#26333a" stroke-width="5.4"/><circle cx="36" cy="26" r="21" fill="none" stroke="#26333a" stroke-width="5.4"/>');
add('<path d="M-34 26 L-4 -16 L36 26 L8 26 L-12 2 M-4 -16 L28 -14 M8 26 L-4 -16" stroke="#e23b3b" stroke-width="5.4" fill="none" stroke-linecap="round"/>');
add('<rect x="-16" y="-24" width="20" height="7" rx="3.4" fill="#4a3418"/><path d="M24 -22 L34 -22" stroke="#4a3418" stroke-width="5" stroke-linecap="round"/></g>');
add('<g><rect x="52" y="962" width="128" height="76" rx="8" fill="#7d5027"/>');
add('<path d="M40 966 L116 912 L192 966 Z" fill="#e8572a"/>');
add('<path d="M40 966 L116 912 L192 966" fill="none" stroke="#c2431f" stroke-width="5"/>');
add('<circle cx="82" cy="1052" r="16" fill="#26333a"/><circle cx="150" cy="1052" r="16" fill="#26333a"/>');
for(const px of[76,116,156]){
add('<g transform="translate(' +px+ ' 938) scale(1.3)"><path d="M0 10 C-16 -8 -14 -24 0 -18 C14 -24 16 -8 0 10 M0 10 C-10 20 -20 14 -14 4 M0 10 C10 20 20 14 14 4" stroke="#d98a3c" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="-5" cy="-8" r="1.7" fill="#fff6df"/><circle cx="6" cy="-2" r="1.7" fill="#fff6df"/><circle cx="0" cy="6" r="1.7" fill="#fff6df"/></g>');
}
add('</g>');
add('<g transform="translate(648 940)"><rect x="-34" y="-44" width="76" height="52" rx="9" fill="' +PUR+ '"/>');
add('<circle cx="-52" cy="-34" r="17" fill="#4a2c46"/><circle cx="-52" cy="-34" r="10" fill="#8a6a9e"/>');
add('<circle cx="-52" cy="-62" r="14" fill="#4a2c46"/><circle cx="-52" cy="-62" r="8" fill="#8a6a9e"/>');
add('<path d="M42 -30 L78 -16 L78 2 L42 -12 Z" fill="#4a2c46"/>');
add('<path d="M-16 8 L-40 74 M4 8 L10 76 M-6 8 L-14 76" stroke="#4a2c46" stroke-width="7" stroke-linecap="round"/>');
add('<circle cx="30" cy="-30" r="5" fill="#e23b3b"/></g>');
add('<g transform="translate(742 1030) rotate(10)"><rect x="-24" y="-6" width="48" height="34" rx="4" fill="#26333a"/><rect x="-24" y="-16" width="48" height="11" rx="4" fill="#4c5a60"/><path d="M-24 -16 L-8 -5 M-6 -16 L10 -5 M12 -16 L24 -7" stroke="#fdf3da" stroke-width="4"/></g>');
add('<g><rect x="36" y="700" width="52" height="110" rx="8" fill="#8a6a52"/>');
add('<path d="M62 716 L76 732 L76 762 Q62 772 48 762 L48 732 Z" fill="url(#m200brass)"/>');
add('<g transform="translate(62 744) scale(0.62)"><circle cx="-6" cy="-8" r="10" fill="none" stroke="#5d3410" stroke-width="6"/><rect x="-2" y="0" width="7" height="26" fill="#5d3410"/><rect x="5" y="14" width="8" height="6" fill="#5d3410"/><rect x="5" y="22" width="6" height="6" fill="#5d3410"/></g></g>');
{
let g= '';
for(let i=0;i<210;i++){const x=rr(14,786),y=rr(880,1066);if(x>300&&x<500&&y>660)continue;g+= '<circle cx="' +f1(x)+ '" cy="' +f1(y)+ '" r="' +f1(rr(1.8,3.4))+ '" fill="' +['#e87aa8', '#f6cd7d', '#7fb3d9', '#fdf3da'][(R()*4)|0]+ '" opacity="' +f1(rr(0.3,0.7))+ '"/>';}
add(g);
}
{
let g= '';
for(let i=0;i<14;i++){const t=i/13,y=686+t*372;g+= '<circle cx="' +f1(348-30*t)+ '" cy="' +f1(y)+ '" r="3.4" fill="#f6cd7d" opacity="0.85"/><circle cx="' +f1(452+30*t)+ '" cy="' +f1(y)+ '" r="3.4" fill="#f6cd7d" opacity="0.85"/>';}
const pigeon=(x,y,s)=> '<g transform="translate(' +x+ ' ' +y+ ') scale(' +s+ ')"><path d="M-14 2 L-24 -6 L-22 6 Z" fill="#7e8c93"/><ellipse cx="0" cy="0" rx="15" ry="9" fill="#9aa7ad"/><circle cx="13" cy="-7" r="6" fill="#8d99a0"/><circle cx="14.6" cy="-8" r="1.4" fill="#26333a"/><path d="M18 -5 L24 -3 L18 -1 Z" fill="#c98a12"/><path d="M-4 9 L-4 14 M4 9 L4 14" stroke="#c65a35" stroke-width="2.4"/></g>';
g+=pigeon(120,760,1)+pigeon(238,1010,1.15)+pigeon(620,790,0.95)+pigeon(560,1006,1.1);
add(g);
}
add('<rect x="0" y="1076" width="800" height="124" fill="#7fb3d9"/>');
add('<rect x="0" y="1076" width="800" height="14" fill="#a8d8f2"/>');
add('<path d="M0 1076 L800 1076 L800 1090 L0 1090 Z" fill="#8a6a52"/>');
for(let i=0;i<12;i++)add('<rect x="' +(14+i*66)+ '" y="1079" width="40" height="8" rx="3.6" fill="#6e5138"/>');
add('<g transform="translate(180 1128)"><path d="M-52 18 L52 18 L40 34 L-40 34 Z" fill="#c22e2e"/><rect x="-34" y="-4" width="68" height="22" rx="4" fill="#fdf3da"/><rect x="-20" y="-20" width="40" height="17" rx="4" fill="#fdf3da"/><rect x="22" y="-16" width="9" height="14" fill="#4a2c46"/><path d="M-58 40 Q-30 34 0 40 Q30 46 58 40" stroke="#dff2fc" stroke-width="4" fill="none"/></g>');
add('<g transform="translate(700 1104)"><path d="M-34 76 L-16 8 L16 8 L34 76 Z" fill="#6e5138"/><path d="M-9 44 L-5 12 L5 12 L9 44 Z" fill="#fdf3da"/><path d="M-7 28 L7 28" stroke="#e23b3b" stroke-width="7"/><circle cx="0" cy="6" r="7" fill="#ffe9ae"/></g>');
add('<g transform="translate(430 1146)"><path d="M-4 0 Q-16 -22 -26 -26 M0 0 Q0 -26 4 -32 M4 0 Q16 -22 28 -24" stroke="#dff2fc" stroke-width="4.4" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="10" rx="30" ry="8" fill="#1673b8" opacity="0.55"/></g>');
{
let g= '';
for(let i=0;i<130;i++){const x=rr(10,790),y=rr(1098,1192);g+= '<line x1="' +f1(x)+ '" y1="' +f1(y)+ '" x2="' +f1(x+rr(8,22))+ '" y2="' +f1(y)+ '" stroke="#ffffff" stroke-width="2.2" opacity="' +f1(rr(0.25,0.65))+ '"/>';}
add(g);
}
add('<rect x="0" y="0" width="800" height="1200" fill="url(#m200vig)"/>');
const DEFS=
'<linearGradient id="m200sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe4f7"/><stop offset="0.55" stop-color="#f2d5e8"/><stop offset="1" stop-color="#f9c168"/></linearGradient>' +
'<radialGradient id="m200sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
'<linearGradient id="m200gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7c62"/><stop offset="0.5" stop-color="#86694e"/><stop offset="1" stop-color="#6e5138"/></linearGradient>' +
'<linearGradient id="m200brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' +BRASS[0]+ '"/><stop offset="0.55" stop-color="' +BRASS[1]+ '"/><stop offset="1" stop-color="' +BRASS[2]+ '"/></linearGradient>' +
'<radialGradient id="m200glow" cx="0.5" cy="0.68" r="0.78"><stop offset="0" stop-color="#fff0b3"/><stop offset="0.45" stop-color="#ffc95e"/><stop offset="0.78" stop-color="#f09a3e"/><stop offset="1" stop-color="#d96f26"/></radialGradient>' +
'<radialGradient id="m200vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1440" stop-opacity="0"/><stop offset="1" stop-color="#2c1440" stop-opacity="0.16"/></radialGradient>';
return svgDoc(DEFS,S);
}
M['mural-101-110']=scene110();
M['mural-111-120']=scene120();
M['mural-121-130']=scene130();
M['mural-131-140']=scene140();
M['mural-141-150']=scene150();
M['mural-151-160']=scene160();
M['mural-161-170']=scene170();
M['mural-171-180']=scene180();
M['mural-181-190']=scene190();
M['mural-191-200']=scene200();
})();
(function(){
function rng(seed){let t=seed>>>0;return()=>{t=(t*1664525+1013904223)>>>0;return t/4294967296;};}
function polar(cx,cy,r,a){return[cx+r*Math.cos(a),cy+r*Math.sin(a)];}
function gearD(cx,cy,rTip,rRoot,teeth,rot){
const pitch=Math.PI*2/teeth;
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
let d= '';
for(let deg=0;deg<360;deg+=1){
const th=deg*Math.PI/180+(rot||0),ph=((th%pitch)+pitch)%pitch/pitch;
const dist=Math.abs(ph-0.5)*2;
const r=rRoot+(rTip-rRoot)*(1-sstep(0.34,0.58,dist));
const p=polar(cx,cy,r,th-Math.PI/2);
d+=(deg===0? 'M' : 'L')+p[0].toFixed(1)+ ' ' +p[1].toFixed(1);
}
return d+ 'Z';
}
function Scene(seed,p){
this.R=rng(seed);this.p=p;this.S= '';this.DEFS= '';
const b=this;this.rr=(a,c)=>a+b.R()*(c-a);
}
Scene.prototype.add=function(s){this.S+=s;};
Scene.prototype.defs=function(s){this.DEFS+=s;};
Scene.prototype.lin=function(id,stops,x2,y2){
this.defs('<linearGradient id="' +this.p+id+ '" x1="0" y1="0" x2="' +(x2||0)+ '" y2="' +(y2===undefined?1:y2)+ '">' +
stops.map(s=> '<stop offset="' +s[0]+ '" stop-color="' +s[1]+ '"/>').join('')+ '</linearGradient>');
return 'url(#' +this.p+id+ ')';
};
Scene.prototype.rad=function(id,stops){
this.defs('<radialGradient id="' +this.p+id+ '" cx="0.5" cy="0.5" r="0.5">' +
stops.map(s=> '<stop offset="' +s[0]+ '" stop-color="' +s[1]+ '" stop-opacity="' +s[2]+ '"/>').join('')+ '</radialGradient>');
return 'url(#' +this.p+id+ ')';
};
Scene.prototype.sky=function(top,mid,bot,sunX,sunY,sunR,sunCol){
const g=this.lin('sky',[[0,top],[0.55,mid],[1,bot]]);
this.add('<rect x="0" y="0" width="800" height="480" fill="' +g+ '"/>');
const glow=this.rad('sunG',[[0, '#fff3cf',0.85],[1, '#fff3cf',0]]);
this.add('<circle cx="' +sunX+ '" cy="' +sunY+ '" r="' +(sunR*1.55)+ '" fill="' +glow+ '"/>');
this.add('<circle cx="' +sunX+ '" cy="' +sunY+ '" r="' +sunR+ '" fill="' +sunCol+ '"/>');
this.add('<circle cx="' +sunX+ '" cy="' +sunY+ '" r="' +(sunR*0.8)+ '" fill="#fff6d8" opacity="0.65"/>');
const R=this.R;
const cloud=(cx,cy,sc,op)=>{
let s= '<g fill="#fff3d0" opacity="' +op+ '">';
const puffs=[[-70,6,42],[-34,-12,52],[14,-16,58],[58,-2,44],[88,10,30],[-2,10,62]];
for(const q of puffs)s+= '<ellipse cx="' +(cx+q[0]*sc)+ '" cy="' +(cy+q[1]*sc)+ '" rx="' +q[2]*sc+ '" ry="' +(q[2]*0.52*sc)+ '"/>';
s+= '<rect x="' +(cx-105*sc)+ '" y="' +cy+ '" width="' +210*sc+ '" height="' +14*sc+ '" rx="' +7*sc+ '"/></g>';
this.add(s);
};
cloud(140,120,0.8,0.8);cloud(650,88,0.62,0.75);cloud(690,200,0.48,0.6);cloud(100,250,0.52,0.55);
const bird=(x,y,sc,op)=> '<path d="M' +(x-13*sc)+ ' ' +y+ ' Q' +(x-5*sc)+ ' ' +(y-9*sc)+ ' ' +x+ ' ' +y+
' Q' +(x+5*sc)+ ' ' +(y-9*sc)+ ' ' +(x+13*sc)+ ' ' +y+ '" fill="none" stroke="#7a4d16" stroke-width="' +(3*sc)+ '" stroke-linecap="round" opacity="' +op+ '"/>';
this.add(bird(170,165,1,0.5)+bird(215,138,0.7,0.42)+bird(610,150,0.85,0.48)+bird(655,122,0.6,0.38));
void R;
};
Scene.prototype.ground=function(top,mid,bot,speckleCols,nStones){
const g=this.lin('gnd',[[0,top],[0.4,mid],[1,bot]]);
this.add('<rect x="0" y="452" width="800" height="748" fill="' +g+ '"/>');
for(let i=0;i<24;i++){
this.add('<ellipse cx="' +this.rr(20,780).toFixed(0)+ '" cy="' +this.rr(500,1180).toFixed(0)+ '" rx="' +this.rr(40,130).toFixed(0)+ '" ry="' +this.rr(10,30).toFixed(0)+ '" fill="#3d2c16" opacity="' +this.rr(0.04,0.11).toFixed(2)+ '"/>');
}
let s= '';
const n=nStones||820;
for(let i=0;i<n;i++){
const y=490+Math.pow(this.R(),0.8)*700,x=this.rr(8,792);
s+= '<ellipse cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" rx="' +this.rr(1.6,5.2).toFixed(1)+ '" ry="' +this.rr(1,3).toFixed(1)+ '" fill="' +speckleCols[(this.R()*speckleCols.length)|0]+ '" opacity="' +this.rr(0.22,0.48).toFixed(2)+ '"/>';
}
this.add(s);
};
Scene.prototype.cobbles=function(y0,colA,colB,ink){
let s= '';
let row=0;
for(let y=y0;y<1196;y+=33,row++){
const off=(row%2)*30;
for(let x=-20+off;x<820;x+=59){
const w=this.rr(24,30),h=this.rr(9,12.5);
s+= '<ellipse cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" rx="' +w.toFixed(1)+ '" ry="' +h.toFixed(1)+ '" fill="' +(this.R()<0.5?colA:colB)+ '" stroke="' +ink+ '" stroke-width="1.6" opacity="0.9"/>';
}
}
this.add(s);
};
Scene.prototype.track=function(bx,hw,n,vp,rail,tie,tieTop){
const VP=vp||[400,474];
let g= '';
g+= '<path d="M' +(bx-hw*1.62)+ ' 1200 L' +(VP[0]-13)+ ' ' +VP[1]+ ' L' +(VP[0]+13)+ ' ' +VP[1]+ ' L' +(bx+hw*1.62)+ ' 1200 Z" fill="#7d6242" opacity="0.85"/>';
for(let i=0;i<n;i++){
const t=Math.pow(i/n,1.32),y=1200-(1200-VP[1])*t;
const x=bx+(VP[0]-bx)*t,halfW=hw*(1-t)+3,hgt=Math.max(2.4,15*(1-t)+2),w=halfW*1.52;
g+= '<rect x="' +(x-w).toFixed(1)+ '" y="' +(y-hgt/2).toFixed(1)+ '" width="' +(2*w).toFixed(1)+ '" height="' +hgt.toFixed(1)+ '" rx="' +(hgt*0.3).toFixed(1)+ '" fill="' +tie+ '"/>';
g+= '<rect x="' +(x-w).toFixed(1)+ '" y="' +(y-hgt/2).toFixed(1)+ '" width="' +(2*w).toFixed(1)+ '" height="' +(hgt*0.38).toFixed(1)+ '" rx="' +(hgt*0.3).toFixed(1)+ '" fill="' +tieTop+ '" opacity="0.8"/>';
}
for(const sgn of[-1,1]){
const bxr=bx+sgn*hw,vxr=VP[0]+sgn*5,wBot=8.5,wTop=1.6;
g+= '<path d="M' +(bxr-wBot/2)+ ' 1200 L' +(bxr+wBot/2)+ ' 1200 L' +(vxr+wTop/2)+ ' ' +VP[1]+ ' L' +(vxr-wTop/2)+ ' ' +VP[1]+ ' Z" fill="' +rail+ '"/>';
g+= '<path d="M' +(bxr-wBot*0.22)+ ' 1200 L' +(bxr+wBot*0.1)+ ' 1200 L' +(vxr+wTop*0.1)+ ' ' +VP[1]+ ' L' +(vxr-wTop*0.22)+ ' ' +VP[1]+ ' Z" fill="#d7e3e8" opacity="0.8"/>';
}
this.add(g);
};
Scene.prototype.bricks=function(x,y,w,h,bh,cols,palette,ink){
let s= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" fill="' +palette[0]+ '"/>';
const rows=Math.floor(h/bh),bw=w/cols;
for(let r=0;r<rows;r++){
const off=(r%2)*bw*0.5;
for(let c=-1;c<cols+1;c++){
const bx=x+c*bw+off;if(bx+bw<x||bx>x+w)continue;
s+= '<rect x="' +bx.toFixed(1)+ '" y="' +(y+r*bh+1.4)+ '" width="' +(bw-2.6).toFixed(1)+ '" height="' +(bh-2.8).toFixed(1)+ '" rx="2" fill="' +palette[(this.R()*palette.length)|0]+ '" opacity="0.92"/>';
}
}
s+= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" fill="none" stroke="' +ink+ '" stroke-width="4"/>';
this.add(s);
};
Scene.prototype.grass=function(n,avoid){
let s= '<g stroke="#3e7d4c" stroke-linecap="round" fill="none">';
let placed=0,guard=0;
while(placed<n&&guard++<n*8){
const x=this.rr(16,784),y=this.rr(540,1180);
if(avoid&&avoid(x,y))continue;
const sc=this.rr(0.7,1.25);
for(let b=-2;b<=2;b++)s+= '<path d="M' +x.toFixed(0)+ ' ' +y.toFixed(0)+ ' Q' +(x+b*5*sc).toFixed(0)+ ' ' +(y-9*sc).toFixed(0)+ ' ' +(x+b*8.5*sc).toFixed(0)+ ' ' +(y-15*sc).toFixed(0)+ '" stroke-width="' +(2.6*sc).toFixed(1)+ '" opacity="0.8"/>';
placed++;
}
this.add(s+ '</g>');
};
Scene.prototype.grain=function(n){
const cols=['#5d4630', '#a5875f', '#c2a878', '#4e3823', '#8a6a42'];
let s= '';
for(let i=0;i<n;i++){
const y=470+Math.pow(this.R(),0.75)*720,x=this.rr(6,794);
s+= '<ellipse cx="' +x.toFixed(0)+ '" cy="' +y.toFixed(0)+ '" rx="' +this.rr(1.4,4.6).toFixed(1)+ '" ry="' +this.rr(0.9,2.6).toFixed(1)+ '" fill="' +cols[(this.R()*cols.length)|0]+ '" opacity="' +this.rr(0.18,0.4).toFixed(2)+ '"/>';
}
for(let i=0;i<Math.floor(n/2);i++){
const x=this.rr(10,780),y=this.rr(500,1180),a=this.rr(0,3.14),l=this.rr(8,26);
s+= '<path d="M' +x.toFixed(0)+ ' ' +y.toFixed(0)+ ' L' +(x+Math.cos(a)*l).toFixed(0)+ ' ' +(y+Math.sin(a)*l).toFixed(0)+ '" stroke="#3d2c16" stroke-width="1.6" opacity="0.16"/>';
}
this.add(s);
};
Scene.prototype.vignette=function(){
const v=this.rad('vig',[[0.62, '#3c2208',0],[1, '#3c2208',0.16]]);
this.add('<rect x="0" y="0" width="800" height="1200" fill="' +v+ '"/>');
};
Scene.prototype.svg=function(){
const out= '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>' +this.DEFS+ '</defs>' +this.S+ '</svg>';
return{svg:out,elements:(out.match(/<(path|circle|ellipse|rect|line|polyline|polygon)\b/g)||[]).length};
};
const INK= '#4a3418';
const TEAL_D= '#0d4a50',TEAL= '#14666b',TEAL_L= '#1b7f86';
const PLUM_D= '#4c2560',PLUM= '#7a3b8f',PLUM_L= '#9a5bb0';
const CREAM= '#fff6df';
function scene201(){
const b=new Scene(201210, 'a');
const brass=b.lin('brass',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']],0.45);
const rust=b.lin('rust',[[0, '#d9754a'],[0.55, '#c65a35'],[1, '#a03e22']],0.3);
const wood=b.lin('wood',[[0, '#bd8b52'],[0.55, '#a9743f'],[1, '#7d5027']],0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e',400,232,96, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M16 478 L16 356 L170 306 L324 356 L324 478 Z"/><path d="M2 362 L170 302 L338 362 L324 380 L170 330 L16 380 Z" fill="#75512c"/></g>');
b.add('<path d="M118 478 L118 404 A52 44 0 0 1 222 404 L222 478 Z" fill="#46300f" opacity="0.9"/>');
for(const wx of[52,258])b.add('<rect x="' +wx+ '" y="392" width="22" height="28" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.add('<g stroke="#75512c" stroke-width="7" stroke-linecap="round"><path d="M596 478 L612 330"/><path d="M612 330 L770 300"/><path d="M612 330 L520 478"/><path d="M700 312 L700 372"/></g>');
b.add('<circle cx="700" cy="384" r="10" fill="none" stroke="#75512c" stroke-width="5"/>');
b.add('<rect x="352" y="330" width="24" height="148" fill="#8a6238"/><rect x="348" y="320" width="32" height="14" rx="3" fill="#75512c"/>');
for(let i=0;i<5;i++)b.add('<circle cx="' +(368+i*6)+ '" cy="' +(292-i*18)+ '" r="' +(7+i*2.6)+ '" fill="#fff3d0" opacity="' +(0.48-i*0.05)+ '"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30',['#5d4630', '#a5875f', '#c2a878', '#4e3823'],800);
b.track(60,66,14);b.track(740,66,14);b.track(400,96,17);
b.add('<path d="M560 700 L792 676 L792 770 L560 788 Z" fill="#8d6b42" stroke="#5d3f1f" stroke-width="4"/>');
for(let i=0;i<7;i++)b.add('<path d="M' +(574+i*32)+ ' 696 L' +(574+i*32)+ ' 782" stroke="#5d3f1f" stroke-width="3" opacity="0.5"/>');
b.add('<ellipse cx="400" cy="986" rx="238" ry="30" fill="#3d2c16" opacity="0.3"/>');
b.add('<path d="M196 560 L560 560 L604 620 L604 918 L196 918 Z" fill="' +rust+ '" stroke="#6e2a14" stroke-width="6"/>');
b.add('<path d="M196 560 L560 560 L604 620 L232 620 Z" fill="#8f3a20" opacity="0.55"/>');
for(let i=0;i<11;i++){const x=226+i*34;b.add('<path d="M' +x+ ' 636 L' +x+ ' 900" stroke="#6e2a14" stroke-width="5" opacity="0.5"/><path d="M' +(x+4)+ ' 636 L' +(x+4)+ ' 900" stroke="#e88a5f" stroke-width="2.4" opacity="0.5"/>');}
b.add('<rect x="318" y="640" width="164" height="238" rx="6" fill="#b4482e" stroke="#6e2a14" stroke-width="6"/>');
for(let i=0;i<5;i++)b.add('<path d="M330 ' +(668+i*44)+ ' L470 ' +(668+i*44)+ '" stroke="#6e2a14" stroke-width="4" opacity="0.6"/>');
b.add('<rect x="452" y="742" width="34" height="12" rx="6" fill="' +brass+ '" stroke="#8f4f16" stroke-width="3"/>');
b.add('<rect x="196" y="540" width="408" height="24" rx="8" fill="#37474e" stroke="#1d292e" stroke-width="4"/>');
b.add('<rect x="238" y="652" width="52" height="34" rx="6" fill="' +CREAM+ '" stroke="#6e2a14" stroke-width="3.4" opacity="0.92"/>');
b.add('<rect x="212" y="918" width="376" height="22" rx="6" fill="#26333a"/>');
for(const wx of[272,528]){
b.add('<circle cx="' +wx+ '" cy="962" r="46" fill="#2c3438" stroke="#171d20" stroke-width="5"/>');
for(let i=0;i<8;i++){const q=polar(wx,962,37,i*Math.PI/4+0.2);b.add('<path d="M' +wx+ ' 962 L' +q[0].toFixed(1)+ ' ' +q[1].toFixed(1)+ '" stroke="#7e8c93" stroke-width="6"/>');}
b.add('<circle cx="' +wx+ '" cy="962" r="12" fill="#66757c" stroke="#171d20" stroke-width="4"/>');
}
b.add('<path d="M376 940 L424 940 L414 972 L386 972 Z" fill="#37474e"/>');
b.add('<circle cx="700" cy="392" r="26" fill="#ffd98a" opacity="0.3"/><rect x="690" y="382" width="20" height="24" rx="5" fill="' +brass+ '" stroke="#8f4f16" stroke-width="3"/><circle cx="700" cy="394" r="6" fill="#fff3cf"/>');
const crate=(x,y,w,h,fruit)=>{
let s= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" rx="6" fill="' +wood+ '" stroke="#5d3a1a" stroke-width="4"/>';
s+= '<path d="M' +x+ ' ' +(y+h*0.5)+ ' L' +(x+w)+ ' ' +(y+h*0.5)+ ' M' +(x+w*0.5)+ ' ' +y+ ' L' +(x+w*0.5)+ ' ' +(y+h)+ '" stroke="#5d3a1a" stroke-width="3.4" opacity="0.6"/>';
if(fruit)for(let i=0;i<6;i++){const fx=x+14+(i%3)*(w-28)/2,fy=y-6+Math.floor(i/3)*4;s+= '<circle cx="' +fx+ '" cy="' +fy+ '" r="11" fill="' +(i%2? '#d94f3d' : '#e8a13a')+ '"/><path d="M' +fx+ ' ' +(fy-10)+ ' q3 -6 8 -5" stroke="#3e7d4c" stroke-width="3" fill="none"/>';}
return s;
};
b.add(crate(36,1030,168,104,true));
b.add(crate(52,940,136,92,false));
b.add(crate(604,1012,156,110,true));
b.add(crate(628,928,118,86,false));
b.add('<path d="M238 1046 Q226 1092 238 1138 L292 1138 Q304 1092 292 1046 Z" fill="#8a5a2e" stroke="#543e20" stroke-width="4"/>');
for(const by of[1066,1092,1118])b.add('<path d="M232 ' +by+ ' L298 ' +by+ '" stroke="#3f2c12" stroke-width="5"/>');
b.add('<path d="' +gearD(520,1108,27,20,8,0.4)+ '" fill="' +brass+ '" stroke="#8f4f16" stroke-width="3.6"/><circle cx="520" cy="1108" r="8.6" fill="#86643f" stroke="#8f4f16" stroke-width="3"/>');
b.add('<path d="' +gearD(566,1136,17,12.5,8,0.9)+ '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3"/><circle cx="566" cy="1136" r="5.2" fill="#86643f" stroke="#4c5a60" stroke-width="2.4"/>');
b.grass(26,(x,y)=>x>180&&x<620&&y>540&&y<1010);
b.grain(560);
b.vignette();
return b.svg();
}
function scene211(){
const b=new Scene(211220, 'b');
const plumG=b.lin('plum',[[0, '#9a5bb0'],[0.55, '#7a3b8f'],[1, '#5d2c70']],0.35);
const wood=b.lin('wood',[[0, '#bd8b52'],[0.55, '#a9743f'],[1, '#7d5027']],0.25);
b.sky('#ffe3c2', '#f7bd7e', '#eda54e',392,226,92, '#ffedb8');
const cottage=(x,y,w,h,roof)=>{
let s= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" fill="#e8cf9e" stroke="' +INK+ '" stroke-width="3.6"/>';
s+= '<path d="M' +(x-10)+ ' ' +y+ ' L' +(x+w/2)+ ' ' +(y-h*0.52)+ ' L' +(x+w+10)+ ' ' +y+ ' Z" fill="' +roof+ '" stroke="' +INK+ '" stroke-width="3.6" stroke-linejoin="round"/>';
s+= '<path d="M' +(x+12)+ ' ' +y+ ' L' +(x+w-12)+ ' ' +(y+h)+ ' M' +(x+w-12)+ ' ' +y+ ' L' +(x+12)+ ' ' +(y+h)+ '" stroke="#8a6238" stroke-width="3" opacity="0.55"/>';
s+= '<rect x="' +(x+w*0.36)+ '" y="' +(y+h*0.34)+ '" width="' +(w*0.26)+ '" height="' +(h*0.3)+ '" rx="3" fill="#ffe9ae" stroke="' +INK+ '" stroke-width="3"/>';
return s;
};
b.add(cottage(18,356,150,122,PLUM));
b.add(cottage(636,348,148,130,TEAL));
b.add(cottage(300,330,96,96, '#b4482e'));
b.add('<rect x="452" y="352" width="20" height="126" fill="#8a6238"/><rect x="448" y="342" width="28" height="13" rx="3" fill="#75512c"/>');
for(let i=0;i<4;i++)b.add('<circle cx="' +(464+i*5)+ '" cy="' +(318-i*17)+ '" r="' +(6+i*2.4)+ '" fill="#fff3d0" opacity="' +(0.46-i*0.05)+ '"/>');
b.ground('#a08059', '#8a6c46', '#6e5133',['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'],420);
b.cobbles(560, '#9c7c50', '#8a6a42', '#5d4630');
for(const[y0,cols]of[[486,['#e8572a', '#f5b82e', '#39d353']],[520,['#e5484d', '#f3e3bd', '#14666b']]]){
b.add('<path d="M30 ' +y0+ ' Q400 ' +(y0+34)+ ' 770 ' +y0+ '" fill="none" stroke="#5d3f1f" stroke-width="3" opacity="0.7"/>');
let x=90;
for(const c of cols){const w=b.rr(64,92);b.add('<path d="M' +x+ ' ' +(y0+12)+ ' L' +(x+w)+ ' ' +(y0+14)+ ' L' +(x+w-6)+ ' ' +(y0+74)+ ' L' +(x+6)+ ' ' +(y0+72)+ ' Z" fill="' +c+ '" opacity="0.92"/><path d="M' +(x+8)+ ' ' +(y0+40)+ ' L' +(x+w-8)+ ' ' +(y0+42)+ '" stroke="#00000022" stroke-width="4"/>');x+=w+66;}
}
b.add('<ellipse cx="400" cy="1052" rx="252" ry="30" fill="#3d2c16" opacity="0.28"/>');
b.add('<rect x="196" y="600" width="30" height="420" rx="8" fill="' +wood+ '" stroke="#543e20" stroke-width="5"/>');
b.add('<rect x="574" y="600" width="30" height="420" rx="8" fill="' +wood+ '" stroke="#543e20" stroke-width="5"/>');
b.add('<rect x="182" y="576" width="436" height="34" rx="10" fill="' +wood+ '" stroke="#543e20" stroke-width="5"/>');
b.add('<rect x="182" y="986" width="436" height="34" rx="10" fill="' +wood+ '" stroke="#543e20" stroke-width="5"/>');
{let s= '';for(let x=240;x<=560;x+=8)s+= '<path d="M' +x+ ' 616 L' +x+ ' 830" stroke="' +(x%32===0? '#f5b82e' : '#f3e3bd')+ '" stroke-width="3" opacity="0.85"/>';b.add(s);}
b.add('<rect x="232" y="700" width="336" height="150" fill="' +plumG+ '" stroke="' +PLUM_D+ '" stroke-width="4"/>');
for(let i=0;i<6;i++)b.add('<rect x="232" y="' +(716+i*22)+ '" width="336" height="9" fill="' +['#f5b82e', '#e8572a', '#f3e3bd'][i%3]+ '" opacity="0.85"/>');
for(let i=0;i<7;i++){const cx=262+i*46;b.add('<path d="M' +cx+ ' 758 L' +(cx+13)+ ' 775 L' +cx+ ' 792 L' +(cx-13)+ ' 775 Z" fill="#ffe9ae" opacity="0.9"/>');}
b.add('<rect x="222" y="856" width="356" height="30" rx="14" fill="' +wood+ '" stroke="#543e20" stroke-width="4"/>');
b.add('<ellipse cx="222" cy="871" rx="12" ry="15" fill="#7d5027"/><ellipse cx="578" cy="871" rx="12" ry="15" fill="#7d5027"/>');
b.add('<rect x="232" y="640" width="336" height="14" rx="7" fill="#7d5027"/>');
b.add('<path d="M470 902 L540 902 L524 920 L486 920 Z" fill="#8f4f16"/><ellipse cx="505" cy="902" rx="12" ry="5" fill="#c06f1d"/>');
for(const tx of[300,372,444])b.add('<rect x="' +tx+ '" y="930" width="52" height="12" rx="6" fill="#7d5027" transform="rotate(-4 ' +tx+ ' 936)"/>');
b.add('<rect x="286" y="1040" width="228" height="20" rx="8" fill="' +wood+ '" stroke="#543e20" stroke-width="4"/>');
b.add('<rect x="306" y="1060" width="16" height="34" fill="#543e20"/><rect x="478" y="1060" width="16" height="34" fill="#543e20"/>');
const basket=(x,y,cols)=>{
let s= '<path d="M' +x+ ' ' +y+ ' L' +(x+108)+ ' ' +y+ ' L' +(x+94)+ ' ' +(y+64)+ ' L' +(x+14)+ ' ' +(y+64)+ ' Z" fill="' +wood+ '" stroke="#543e20" stroke-width="4"/>';
s+= '<path d="M' +(x+4)+ ' ' +(y+22)+ ' L' +(x+104)+ ' ' +(y+22)+ ' M' +(x+9)+ ' ' +(y+43)+ ' L' +(x+99)+ ' ' +(y+43)+ '" stroke="#543e20" stroke-width="3" opacity="0.55"/>';
cols.forEach((c,i)=>{s+= '<circle cx="' +(x+28+i*26)+ '" cy="' +(y-4)+ '" r="15" fill="' +c+ '"/><path d="M' +(x+16+i*26)+ ' ' +(y-8)+ ' a15 8 0 0 1 24 4" stroke="#00000026" stroke-width="3" fill="none"/>';});
return s;
};
b.add(basket(48,1078,['#e5484d', '#f5b82e', '#39d353']));
b.add(basket(648,1078,['#14666b', '#e8572a', '#9a5bb0']));
for(const[sx,sy,c]of[[150,968, '#e5484d'],[618,962, '#f5b82e'],[586,1006, '#14666b']]){
b.add('<rect x="' +sx+ '" y="' +sy+ '" width="26" height="52" rx="6" fill="' +c+ '" stroke="' +INK+ '" stroke-width="3.4"/>');
b.add('<rect x="' +(sx-4)+ '" y="' +(sy-8)+ '" width="34" height="10" rx="4" fill="#e8cf9e" stroke="' +INK+ '" stroke-width="3"/>');
b.add('<rect x="' +(sx-4)+ '" y="' +(sy+50)+ '" width="34" height="10" rx="4" fill="#e8cf9e" stroke="' +INK+ '" stroke-width="3"/>');
}
b.add('<rect x="622" y="880" width="104" height="26" rx="6" fill="#39d353"/><rect x="630" y="856" width="88" height="26" rx="6" fill="#e8572a"/>');
b.add('<g fill="#33565e"><ellipse cx="676" cy="848" rx="29" ry="12.5"/><circle cx="651" cy="840" r="12"/><path d="M642 832 L639 820 L650 827 Z"/><path d="M659 831 L663 820 L667 829 Z"/><path d="M703 852 Q720 848 716 834" fill="none" stroke="#33565e" stroke-width="6.5" stroke-linecap="round"/></g>');
b.grain(560);
b.vignette();
return b.svg();
}
function scene221(){
const b=new Scene(221230, 'c');
const brass=b.lin('brass',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']],0.45);
const tealG=b.lin('teal',[[0, '#2b9aa4'],[0.55, '#1b7f86'],[1, '#14666b']],0.35);
b.sky('#ffe9ad', '#f9c168', '#f2a83e',400,230,94, '#ffedb8');
b.add('<path d="M60 486 L60 356 Q400 236 740 356 L740 486 Z" fill="#8a6238" stroke="#5d3f1f" stroke-width="5"/>');
b.add('<path d="M60 356 Q400 236 740 356 L740 386 Q400 272 60 386 Z" fill="#75512c"/>');
for(let i=0;i<5;i++){
const cx=148+i*126,cy=372-Math.sin((i/4)*Math.PI)*26;
b.add('<path d="M' +(cx-40)+ ' 486 L' +(cx-40)+ ' ' +(cy+34)+ ' A40 36 0 0 1 ' +(cx+40)+ ' ' +(cy+34)+ ' L' +(cx+40)+ ' 486 Z" fill="#46300f"/>');
b.add('<path d="M' +(cx-30)+ ' 486 L' +(cx-30)+ ' ' +(cy+40)+ ' A30 27 0 0 1 ' +(cx+30)+ ' ' +(cy+40)+ ' L' +(cx+30)+ ' 486 Z" fill="' +(i===2? '#5d3f1f' : '#2c1e08')+ '"/>');
if(i!==2)b.add('<circle cx="' +cx+ '" cy="' +(cy+66)+ '" r="9" fill="#ffe9ae" opacity="0.75"/>');
}
b.ground('#9a7c52', '#86694a', '#6b4f30',['#5d4630', '#a5875f', '#c2a878', '#4e3823'],780);
const PIT=[400,838],PR=218;
for(const a of[-64,-32,0,32,64]){
const rad=(a-90)*Math.PI/180,ex=PIT[0]+Math.cos(rad)*560,ey=PIT[1]+Math.sin(rad)*560;
b.add('<path d="M' +PIT[0]+ ' ' +PIT[1]+ ' L' +ex.toFixed(0)+ ' ' +ey.toFixed(0)+ '" stroke="#6e4f30" stroke-width="26" opacity="0.65"/>');
b.add('<path d="M' +PIT[0]+ ' ' +PIT[1]+ ' L' +ex.toFixed(0)+ ' ' +ey.toFixed(0)+ '" stroke="#66757c" stroke-width="4.6"/>');
const rad2=rad+0.035,ex2=PIT[0]+Math.cos(rad2)*560,ey2=PIT[1]+Math.sin(rad2)*560;
b.add('<path d="M' +PIT[0]+ ' ' +PIT[1]+ ' L' +ex2.toFixed(0)+ ' ' +ey2.toFixed(0)+ '" stroke="#66757c" stroke-width="4.6"/>');
}
b.add('<circle cx="' +PIT[0]+ '" cy="' +PIT[1]+ '" r="' +(PR+16)+ '" fill="#5d4630"/>');
{let s= '';for(let i=0;i<36;i++){const a0=i*Math.PI*2/36,a1=a0+Math.PI*2/36*0.86;const p0=polar(PIT[0],PIT[1],PR+14,a0),p1=polar(PIT[0],PIT[1],PR+14,a1),p2=polar(PIT[0],PIT[1],PR-2,a1),p3=polar(PIT[0],PIT[1],PR-2,a0);s+= '<path d="M' +p0[0].toFixed(1)+ ' ' +p0[1].toFixed(1)+ ' L' +p1[0].toFixed(1)+ ' ' +p1[1].toFixed(1)+ ' L' +p2[0].toFixed(1)+ ' ' +p2[1].toFixed(1)+ ' L' +p3[0].toFixed(1)+ ' ' +p3[1].toFixed(1)+ ' Z" fill="' +(i%2? '#9c7c50' : '#8a6a42')+ '" stroke="#5d4630" stroke-width="2"/>';}b.add(s);}
b.add('<circle cx="' +PIT[0]+ '" cy="' +PIT[1]+ '" r="' +(PR-4)+ '" fill="#86694a"/>');
b.add('<circle cx="' +PIT[0]+ '" cy="' +PIT[1]+ '" r="' +(PR-4)+ '" fill="none" stroke="#5d4630" stroke-width="3" opacity="0.6"/>');
b.add('<g transform="rotate(-18 400 838)">');
b.add('<rect x="176" y="812" width="448" height="52" rx="10" fill="#6e4f30" stroke="#543e20" stroke-width="4"/>');
for(let x=196;x<610;x+=26)b.add('<rect x="' +x+ '" y="818" width="15" height="40" rx="3" fill="#86643f"/>');
b.add('<rect x="182" y="826" width="436" height="7" fill="#66757c"/><rect x="182" y="843" width="436" height="7" fill="#66757c"/>');
b.add('</g>');
b.add('<g transform="rotate(-18 400 838)">');
b.add('<rect x="300" y="726" width="200" height="62" rx="12" fill="' +tealG+ '" stroke="' +TEAL_D+ '" stroke-width="5"/>');
b.add('<rect x="452" y="676" width="66" height="112" rx="10" fill="' +tealG+ '" stroke="' +TEAL_D+ '" stroke-width="5"/>');
b.add('<rect x="466" y="690" width="38" height="36" rx="5" fill="#ffe9ae" stroke="' +TEAL_D+ '" stroke-width="3.4"/>');
b.add('<path d="M318 726 L330 690 L366 690 L378 726 Z" fill="#20565e" stroke="' +TEAL_D+ '" stroke-width="4"/>');
b.add('<ellipse cx="348" cy="688" rx="22" ry="7" fill="#2c6a72" stroke="' +TEAL_D+ '" stroke-width="3.4"/>');
b.add('<path d="M292 788 L526 788 L526 806 L292 806 Z" fill="#a03e22"/>');
for(const wx of[336,404,478]){
b.add('<circle cx="' +wx+ '" cy="806" r="24" fill="#2c3438" stroke="#171d20" stroke-width="4"/>');
for(let i=0;i<6;i++){const q=polar(wx,806,18,i*Math.PI/3);b.add('<path d="M' +wx+ ' 806 L' +q[0].toFixed(1)+ ' ' +q[1].toFixed(1)+ '" stroke="#7e8c93" stroke-width="4.6"/>');}
}
for(let i=0;i<5;i++)b.add('<circle cx="' +(338+i*8)+ '" cy="' +(664-i*15)+ '" r="' +(8+i*3)+ '" fill="#ffffff" opacity="' +(0.55-i*0.07)+ '"/>');
b.add('</g>');
b.add('<circle cx="400" cy="838" r="34" fill="' +brass+ '" stroke="#8f4f16" stroke-width="4"/>');
b.add('<circle cx="400" cy="838" r="18" fill="#86643f" stroke="#8f4f16" stroke-width="3"/>');
b.add('<path d="M36 1150 Q110 1064 190 1150 Z" fill="#2c3438"/><path d="M60 1120 Q110 1076 160 1120" stroke="#4c5a60" stroke-width="5" fill="none" opacity="0.8"/>');
for(let i=0;i<26;i++)b.add('<circle cx="' +b.rr(60,170).toFixed(0)+ '" cy="' +b.rr(1100,1146).toFixed(0)+ '" r="' +b.rr(4,9).toFixed(1)+ '" fill="#4c5a60" opacity="0.7"/>');
for(const[ox,oy]of[[648,1080],[700,1104],[664,1136]])b.add('<rect x="' +ox+ '" y="' +oy+ '" width="30" height="44" rx="7" fill="' +brass+ '" stroke="#8f4f16" stroke-width="3.4"/><rect x="' +(ox+9)+ '" y="' +(oy-9)+ '" width="12" height="10" rx="3" fill="#c06f1d"/>');
b.add('<path d="' +gearD(120,1006,26,19,8,0.3)+ '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3.4"/><circle cx="120" cy="1006" r="8" fill="#86643f" stroke="#4c5a60" stroke-width="2.6"/>');
b.grass(22,(x,y)=>Math.hypot(x-400,y-838)<260);
b.grain(560);
b.vignette();
return b.svg();
}
function scene231(){
const b=new Scene(231240, 'd');
const wood=b.lin('wood',[[0, '#bd8b52'],[0.55, '#a9743f'],[1, '#7d5027']],0.25);
const kilnG=b.lin('kiln',[[0, '#d98a68'],[0.55, '#c06544'],[1, '#9a4a2e']],0.3);
b.sky('#ffe3c2', '#f7bd7e', '#eda54e',396,224,90, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M8 478 L8 372 L130 322 L252 372 L252 478 Z"/><path d="M-2 378 L130 318 L262 378 L248 396 L130 346 L22 396 Z" fill="#75512c"/></g>');
b.add('<g fill="#8a6238"><path d="M560 478 L560 366 L676 320 L792 366 L792 478 Z"/><path d="M550 372 L676 316 L802 372 L788 390 L676 344 L574 390 Z" fill="#75512c"/></g>');
for(const wx of[56,176])b.add('<rect x="' +wx+ '" y="398" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
for(const wx of[610,716])b.add('<rect x="' +wx+ '" y="394" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.add('<rect x="356" y="352" width="88" height="126" fill="#e8cf9e" stroke="' +INK+ '" stroke-width="3.6"/><path d="M344 356 L400 306 L456 356 L444 368 L400 328 L356 368 Z" fill="' +PLUM+ '"/>');
for(const[dx,dy]of[[378,392],[410,392],[378,428],[410,428]])b.add('<circle cx="' +dx+ '" cy="' +dy+ '" r="9" fill="#46300f"/><circle cx="' +dx+ '" cy="' +(dy-3)+ '" r="3" fill="#f3e3bd"/>');
b.ground('#a08059', '#8a6c46', '#6e5133',['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'],430);
b.cobbles(566, '#9c7c50', '#8a6a42', '#5d4630');
const shelf=(x,w)=>{
let s= '';
for(let r=0;r<3;r++){
const y=620+r*108;
s+= '<rect x="' +(x-8)+ '" y="' +(y+44)+ '" width="' +(w+16)+ '" height="13" rx="5" fill="' +wood+ '" stroke="#543e20" stroke-width="3.4"/>';
const cols=['#c06544', '#7a3b8f', '#14666b', '#e8a13a', '#b4482e', '#5d8a4a'];
for(let i=0;i<5;i++){
const px=x+12+i*(w-24)/4,c=cols[(r*5+i)%6];
s+= '<path d="M' +(px-15)+ ' ' +(y+44)+ ' Q' +(px-17)+ ' ' +(y+12)+ ' ' +(px-8)+ ' ' +(y+6)+ ' L' +(px+8)+ ' ' +(y+6)+ ' Q' +(px+17)+ ' ' +(y+12)+ ' ' +(px+15)+ ' ' +(y+44)+ ' Z" fill="' +c+ '" stroke="' +INK+ '" stroke-width="2.8"/>';
s+= '<rect x="' +(px-9)+ '" y="' +(y+1)+ '" width="18" height="7" rx="3" fill="' +c+ '" stroke="' +INK+ '" stroke-width="2.4"/>';
}
}
s+= '<rect x="' +x+ '" y="586" width="12" height="330" fill="#543e20"/><rect x="' +(x+w-12)+ '" y="586" width="12" height="330" fill="#543e20"/>';
return s;
};
b.add(shelf(28,168));b.add(shelf(604,168));
b.add('<ellipse cx="400" cy="1010" rx="230" ry="28" fill="#3d2c16" opacity="0.28"/>');
b.add('<path d="M268 1006 L282 760 Q286 640 400 622 Q514 640 518 760 L532 1006 Z" fill="' +kilnG+ '" stroke="#6e2a14" stroke-width="6"/>');
{let s= '';for(let r=0;r<9;r++){const y=668+r*38,half=118-Math.pow(Math.abs(r-2),2)*2.2-(r>5?(r-5)*9:0);const n=Math.max(4,Math.floor(half/17));for(let i=-n;i<=n;i++){if((i+r)%2)continue;s+= '<rect x="' +(400+i*17-7)+ '" y="' +y+ '" width="14" height="24" rx="3" fill="' +(b.R()<0.5? '#b85a3a' : '#a8502f')+ '" opacity="0.75"/>';}}b.add(s);}
for(const y of[724,812,904])b.add('<path d="M' +(400-(118-(y-668)*0.09))+ ' ' +y+ ' L' +(400+(118-(y-668)*0.09))+ ' ' +y+ '" stroke="#37474e" stroke-width="7" opacity="0.85"/>');
b.add('<rect x="372" y="556" width="56" height="76" rx="8" fill="#9a4a2e" stroke="#6e2a14" stroke-width="5"/>');
b.add('<rect x="362" y="544" width="76" height="18" rx="5" fill="#6e2a14"/>');
for(let i=0;i<6;i++)b.add('<ellipse cx="' +(404+i*9)+ '" cy="' +(506-i*26)+ '" rx="' +(13+i*4.4)+ '" ry="' +(8+i*2.2)+ '" fill="none" stroke="#fff3d0" stroke-width="' +(5-i*0.4)+ '" opacity="' +(0.6-i*0.07)+ '"/>');
b.add('<path d="M336 1006 L336 884 A64 58 0 0 1 464 884 L464 1006 Z" fill="#2c1e08"/>');
b.add('<path d="M350 1006 L350 892 A50 46 0 0 1 450 892 L450 1006 Z" fill="url(#' + 'd' + 'fire)"/>');
b.defs('<radialGradient id="dfire" cx="0.5" cy="0.85" r="0.75"><stop offset="0" stop-color="#fff3cf"/><stop offset="0.45" stop-color="#f5b82e"/><stop offset="0.8" stop-color="#e8572a"/><stop offset="1" stop-color="#b4482e"/></radialGradient>');
for(let i=0;i<5;i++){const fx=366+i*15;b.add('<path d="M' +fx+ ' 1004 Q' +(fx+7)+ ' ' +(962-(i%3)*12)+ ' ' +(fx+3)+ ' ' +(938-(i%2)*14)+ ' Q' +(fx+13)+ ' ' +(968-(i%3)*8)+ ' ' +(fx+11)+ ' 1004 Z" fill="' +(i%2? '#f5b82e' : '#e8572a')+ '" opacity="0.9"/>');}
for(let i=0;i<4;i++)b.add('<rect x="' +(352+(i%2)*8)+ '" y="' +(986+Math.floor(i/2)*12)+ '" width="92" height="11" rx="5" fill="#7d5027" transform="rotate(' +(i%2?3:-3)+ ' 400 992)"/>');
for(const[gx,gy,c]of[[238,1030, '#14666b'],[536,1030, '#7a3b8f'],[268,1108, '#e8a13a']]){
b.add('<path d="M' +gx+ ' ' +gy+ ' L' +(gx+58)+ ' ' +gy+ ' L' +(gx+52)+ ' ' +(gy+52)+ ' L' +(gx+6)+ ' ' +(gy+52)+ ' Z" fill="' +c+ '" stroke="' +INK+ '" stroke-width="3.6"/>');
b.add('<ellipse cx="' +(gx+29)+ '" cy="' +gy+ '" rx="29" ry="8" fill="' +c+ '" stroke="' +INK+ '" stroke-width="3"/>');
b.add('<ellipse cx="' +(gx+29)+ '" cy="' +gy+ '" rx="20" ry="5" fill="#ffffff" opacity="0.35"/>');
}
b.add('<path d="M470 1108 Q520 1068 576 1108 Q520 1126 470 1108 Z" fill="#c9a184"/><ellipse cx="522" cy="1096" rx="26" ry="9" fill="#dcbda6"/>');
for(const[px,py,c]of[[96,986, '#c06544'],[664,972, '#5d8a4a'],[120,1064, '#14666b']])b.add('<path d="M' +(px-22)+ ' ' +(py+40)+ ' Q' +(px-25)+ ' ' +(py+4)+ ' ' +(px-11)+ ' ' +(py-4)+ ' L' +(px+11)+ ' ' +(py-4)+ ' Q' +(px+25)+ ' ' +(py+4)+ ' ' +(px+22)+ ' ' +(py+40)+ ' Z" fill="' +c+ '" stroke="' +INK+ '" stroke-width="3.2"/><rect x="' +(px-13)+ '" y="' +(py-10)+ '" width="26" height="9" rx="4" fill="' +c+ '" stroke="' +INK+ '" stroke-width="2.6"/>');
b.grain(560);
b.vignette();
return b.svg();
}
function scene241(){
const b=new Scene(241250, 'e');
const brass=b.lin('brass',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']],0.45);
const tankG=b.lin('tank',[[0, '#9fb3ba'],[0.5, '#7e8c93'],[1, '#5d6d74']],0.2);
b.sky('#ffe9ad', '#f9c168', '#f2a83e',398,228,95, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M20 478 L20 366 L210 312 L400 366 L400 478 Z"/><path d="M6 372 L210 308 L414 372 L400 390 L210 338 L34 390 Z" fill="#75512c"/></g>');
b.add('<path d="M96 478 L96 410 A40 34 0 0 1 176 410 L176 478 Z" fill="#46300f" opacity="0.9"/>');
for(const wx of[252,322])b.add('<rect x="' +wx+ '" y="396" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.add('<g stroke="#3c4a50" stroke-width="9" stroke-linecap="round"><path d="M486 478 L486 318"/><path d="M730 478 L730 318"/><path d="M470 318 L746 318"/></g>');
for(let x=500;x<736;x+=34)b.add('<path d="M' +x+ ' 318 L' +(x+30)+ ' 344" stroke="#3c4a50" stroke-width="3.4" opacity="0.85"/>');
b.add('<path d="M608 318 L608 366" stroke="#3c4a50" stroke-width="5"/><circle cx="608" cy="378" r="9" fill="none" stroke="#3c4a50" stroke-width="4.6"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30',['#5d4630', '#a5875f', '#c2a878', '#4e3823'],800);
b.track(400,98,17);b.track(52,62,13);b.track(748,62,13);
b.add('<g transform="rotate(-2 300 700)">');
b.add('<rect x="112" y="612" width="376" height="150" rx="70" fill="' +tankG+ '" stroke="#37474e" stroke-width="6"/>');
b.add('<rect x="112" y="652" width="376" height="16" fill="#37474e" opacity="0.55"/>');
for(const rx of[150,300,450])b.add('<path d="M' +rx+ ' 614 L' +rx+ ' 760" stroke="#37474e" stroke-width="5" opacity="0.6"/>');
b.add('<rect x="272" y="576" width="56" height="40" rx="9" fill="#7e8c93" stroke="#37474e" stroke-width="5"/>');
b.add('<rect x="128" y="762" width="344" height="18" rx="6" fill="#26333a"/>');
for(const wx of[180,420]){b.add('<circle cx="' +wx+ '" cy="800" r="36" fill="#2c3438" stroke="#171d20" stroke-width="5"/>');for(let i=0;i<6;i++){const q=polar(wx,800,27,i*Math.PI/3);b.add('<path d="M' +wx+ ' 800 L' +q[0].toFixed(1)+ ' ' +q[1].toFixed(1)+ '" stroke="#7e8c93" stroke-width="5.4"/>');}}
b.add('<rect x="238" y="648" width="58" height="38" rx="6" fill="' +CREAM+ '" stroke="#37474e" stroke-width="3.4" opacity="0.92"/>');
b.add('</g>');
const pipe=(cx,cy,r)=> '<circle cx="' +cx+ '" cy="' +cy+ '" r="' +r+ '" fill="#c9c2b4" stroke="#8d8574" stroke-width="6"/><circle cx="' +cx+ '" cy="' +cy+ '" r="' +(r*0.66)+ '" fill="#6e675a"/><circle cx="' +cx+ '" cy="' +cy+ '" r="' +(r*0.66)+ '" fill="none" stroke="#57534a" stroke-width="3.4"/>';
b.add(pipe(636,838,62)+pipe(742,838,62)+pipe(689,748,62));
b.add('<path d="M600 906 L778 906 L778 922 L600 922 Z" fill="#543e20"/>');
b.add('<ellipse cx="400" cy="1096" rx="215" ry="26" fill="#3d2c16" opacity="0.3"/>');
for(const sgn of[-1,1]){
const x0=400+sgn*118,x1=400+sgn*62;
b.add('<path d="M' +x0+ ' 1090 L' +x1+ ' 884 L' +(x1+sgn*26)+ ' 884 L' +(x0+sgn*30)+ ' 1090 Z" fill="#37474e" stroke="#1d292e" stroke-width="5"/>');
for(let i=0;i<5;i++){const t=i/4,bx=x0+(x1-x0)*t;b.add('<circle cx="' +(bx+sgn*13)+ '" cy="' +(1052-t*150)+ '" r="5" fill="#141f24"/>');}
b.add('<path d="M' +(x0+sgn*44)+ ' 1010 L' +(x1+sgn*44)+ ' 940" stroke="#26333a" stroke-width="10"/>');
}
b.add('<rect x="246" y="834" width="308" height="66" rx="11" fill="url(#' + 'e' + 'rust2)"/>');
b.defs('<linearGradient id="erust2" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#d9754a"/><stop offset="0.55" stop-color="#c65a35"/><stop offset="1" stop-color="#a03e22"/></linearGradient>');
b.add('<rect x="246" y="834" width="308" height="66" rx="11" fill="none" stroke="#6e2a14" stroke-width="6"/>');
for(let i=0;i<6;i++)b.add('<path d="M' +(278+i*48)+ ' 842 L' +(264+i*48)+ ' 892" stroke="#fff6df" stroke-width="13" opacity="0.92"/>');
for(const bx of[298,400,502])b.add('<circle cx="' +bx+ '" cy="867" r="10" fill="#26333a"/><circle cx="' +(bx-3)+ '" cy="863" r="3.4" fill="#d7e3e8"/>');
b.add('<rect x="392" y="742" width="16" height="102" fill="#26333a"/>');
b.add('<circle cx="400" cy="724" r="42" fill="#ffd98a" opacity="0.3"/>');
b.add('<rect x="378" y="700" width="44" height="50" rx="9" fill="' +brass+ '" stroke="#8f4f16" stroke-width="4.4"/>');
b.add('<circle cx="400" cy="725" r="14" fill="#fff3cf"/>');
b.add('<path d="M120 1086 L196 1086 L196 1118 L120 1118 Z" fill="#7d5027"/><path d="M120 1086 L196 1118" stroke="#543e20" stroke-width="5"/>');
{let s= '';for(let i=0;i<5;i++)s+= '<ellipse cx="640" cy="' +(1062+i*15)+ '" rx="' +(44-i*4)+ '" ry="11" fill="none" stroke="#4c5a60" stroke-width="6"/>';b.add(s);}
for(const[cx,cy]of[[92,950],[716,986]]){
b.add('<path d="M' +cx+ ' ' +cy+ ' L' +(cx+20)+ ' ' +(cy-52)+ ' L' +(cx+40)+ ' ' +cy+ ' Z" fill="#e8572a" stroke="#a03e22" stroke-width="3.6"/>');
b.add('<path d="M' +(cx+8)+ ' ' +(cy-26)+ ' L' +(cx+32)+ ' ' +(cy-26)+ '" stroke="#fff6df" stroke-width="8"/>');
b.add('<rect x="' +(cx-6)+ '" y="' +cy+ '" width="52" height="10" rx="4" fill="#a03e22"/>');
}
b.grass(20,(x,y)=>(x>100&&x<510&&y>540&&y<850)||(x>570&&y>640&&y<930)||(x>180&&x<620&&y>700&&y<1110));
b.grain(560);
b.vignette();
return b.svg();
}
function scene251(){
const b=new Scene(251260, 'f');
const wood=b.lin('wood',[[0, '#bd8b52'],[0.55, '#a9743f'],[1, '#7d5027']],0.25);
const steel=b.lin('steel',[[0, '#9fb3ba'],[0.5, '#7e8c93'],[1, '#5d6d74']],0.2);
b.sky('#ffe3c2', '#f7bd7e', '#eda54e',398,222,90, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M10 478 L10 368 L140 316 L270 368 L270 478 Z"/><path d="M0 374 L140 312 L280 374 L266 392 L140 342 L24 392 Z" fill="#75512c"/></g>');
b.add('<g fill="#8a6238"><path d="M540 478 L540 362 L668 314 L796 362 L796 478 Z"/><path d="M530 368 L668 310 L806 368 L792 386 L668 340 L554 386 Z" fill="#75512c"/></g>');
for(const wx of[70,190])b.add('<rect x="' +wx+ '" y="394" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
for(const wx of[606,722])b.add('<rect x="' +wx+ '" y="392" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.ground('#a08059', '#8a6c46', '#6e5133',['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'],430);
b.cobbles(566, '#9c7c50', '#8a6a42', '#5d4630');
b.bricks(268,470,264,300,25,6,['#9c7c50', '#8a6a42', '#a5875f', '#7d6242'],INK);
b.add('<path d="M248 478 L400 386 L552 478 L520 500 L400 420 L280 500 Z" fill="#6e5133" stroke="' +INK+ '" stroke-width="4" stroke-linejoin="round"/>');
b.add('<rect x="356" y="404" width="88" height="66" rx="7" fill="#8a6a42" stroke="' +INK+ '" stroke-width="4"/>');
for(let i=0;i<5;i++)b.add('<circle cx="' +(402+i*7)+ '" cy="' +(372-i*20)+ '" r="' +(7+i*2.6)+ '" fill="#fff3d0" opacity="' +(0.5-i*0.05)+ '"/>');
b.add('<path d="M316 770 L316 636 A84 70 0 0 1 484 636 L484 770 Z" fill="#2c1e08"/>');
b.add('<path d="M332 770 L332 646 A68 56 0 0 1 468 646 L468 770 Z" fill="url(#ffire)"/>');
b.defs('<radialGradient id="ffire" cx="0.5" cy="0.88" r="0.78"><stop offset="0" stop-color="#fff3cf"/><stop offset="0.45" stop-color="#f5b82e"/><stop offset="0.8" stop-color="#e8572a"/><stop offset="1" stop-color="#b4482e"/></radialGradient>');
for(let i=0;i<6;i++){const fx=352+i*16;b.add('<path d="M' +fx+ ' 768 Q' +(fx+8)+ ' ' +(706-(i%3)*13)+ ' ' +(fx+4)+ ' ' +(676-(i%2)*16)+ ' Q' +(fx+15)+ ' ' +(712-(i%3)*9)+ ' ' +(fx+12)+ ' 768 Z" fill="' +(i%2? '#f5b82e' : '#e8572a')+ '" opacity="0.92"/>');}
for(let i=0;i<22;i++)b.add('<circle cx="' +b.rr(344,456).toFixed(0)+ '" cy="' +b.rr(700,762).toFixed(0)+ '" r="' +b.rr(2,4.4).toFixed(1)+ '" fill="#ffd98a" opacity="' +b.rr(0.4,0.85).toFixed(2)+ '"/>');
b.add('<rect x="52" y="540" width="168" height="236" rx="8" fill="' +wood+ '" stroke="#543e20" stroke-width="4.4"/>');
for(let r=0;r<3;r++)for(let i=0;i<4;i++)b.add('<circle cx="' +(82+i*38)+ '" cy="' +(576+r*74)+ '" r="4" fill="#543e20"/>');
const tool=(x,y,k)=>{
if(k===0)return '<path d="M' +x+ ' ' +y+ ' l6 34 l-5 26 l-9 0 l-5 -26 Z" fill="' +steel+ '"/><rect x="' +(x-3)+ '" y="' +(y-14)+ '" width="8" height="16" rx="3" fill="#543e20"/>';
if(k===1)return '<circle cx="' +x+ '" cy="' +(y+26)+ '" r="17" fill="none" stroke="' +steel+ '" stroke-width="6"/><path d="M' +x+ ' ' +y+ ' L' +x+ ' ' +(y+10)+ '" stroke="#543e20" stroke-width="6"/>';
return '<path d="M' +(x-12)+ ' ' +(y+8)+ ' L' +(x+12)+ ' ' +(y+8)+ ' L' +(x+6)+ ' ' +(y+52)+ ' L' +(x-6)+ ' ' +(y+52)+ ' Z" fill="' +steel+ '"/><rect x="' +(x-3)+ '" y="' +(y-12)+ '" width="7" height="20" rx="3" fill="#543e20"/>';
};
[[84,586,0],[122,586,1],[160,586,2],[84,660,2],[122,660,0],[160,660,1],[84,734,1],[122,734,2],[160,734,0]].forEach(t=>b.add(tool(t[0],t[1],t[2])));
b.add('<g transform="rotate(8 640 640)"><path d="M586 596 Q700 560 724 640 Q700 720 586 684 Q566 640 586 596 Z" fill="#b4482e" stroke="#6e2a14" stroke-width="5"/><path d="M586 596 Q566 640 586 684" fill="none" stroke="#6e2a14" stroke-width="5"/><path d="M600 600 Q640 690 700 676" fill="none" stroke="#6e2a14" stroke-width="5" opacity="0.7"/><path d="M586 640 Q660 622 716 640" fill="none" stroke="#e8a13a" stroke-width="4" opacity="0.65"/><circle cx="640" cy="640" r="11" fill="#e79a3c" stroke="#8f4f16" stroke-width="3.4"/><path d="M724 640 L762 652 L724 664" fill="#37474e"/><path d="M600 690 L588 736 M690 690 L702 736" stroke="#543e20" stroke-width="7" stroke-linecap="round"/></g>');
b.add('<ellipse cx="400" cy="1092" rx="200" ry="24" fill="#3d2c16" opacity="0.3"/>');
b.add('<path d="M322 1090 L334 962 L466 962 L478 1090 Z" fill="#6e4f30" stroke="#543e20" stroke-width="5"/>');
for(let i=0;i<4;i++)b.add('<ellipse cx="400" cy="' +(990+i*28)+ '" rx="' +(66-i*3)+ '" ry="7" fill="none" stroke="#543e20" stroke-width="2.4" opacity="0.6"/>');
b.add('<path d="M268 962 L532 962 L516 922 L284 922 Z" fill="' +steel+ '" stroke="#37474e" stroke-width="5"/>');
b.add('<path d="M300 922 L306 856 Q400 830 494 856 L500 922 Z" fill="' +steel+ '" stroke="#37474e" stroke-width="5"/>');
b.add('<path d="M494 856 Q586 862 620 830 Q584 896 500 892 Z" fill="' +steel+ '" stroke="#37474e" stroke-width="5" stroke-linejoin="round"/>');
b.add('<path d="M306 856 Q400 832 494 856" fill="none" stroke="#d7e3e8" stroke-width="5" opacity="0.8"/>');
b.add('<rect x="356" y="884" width="30" height="22" rx="4" fill="#37474e"/>');
b.add('<rect x="360" y="838" width="86" height="13" rx="6" fill="#ffd98a"/><rect x="360" y="838" width="86" height="13" rx="6" fill="none" stroke="#e8572a" stroke-width="3"/>');
for(let i=0;i<14;i++){const a=b.rr(-2.6,-0.5),l=b.rr(18,52);b.add('<path d="M403 836 L' +(403+Math.cos(a)*l).toFixed(0)+ ' ' +(836+Math.sin(a)*l).toFixed(0)+ '" stroke="#ffd98a" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>');}
b.add('<path d="M70 1010 L220 1010 L204 1084 L86 1084 Z" fill="' +wood+ '" stroke="#543e20" stroke-width="4.4"/><ellipse cx="145" cy="1010" rx="75" ry="13" fill="#7ec3d8"/><ellipse cx="145" cy="1008" rx="58" ry="8" fill="#bfe6f2" opacity="0.8"/>');
const shoe=(x,y,r,rot)=> '<path d="' +(()=>{let d= '';for(let deg=40;deg<=320;deg+=8){const q=polar(x,y,r,deg*Math.PI/180+rot);d+=(deg===40? 'M' : 'L')+q[0].toFixed(1)+ ' ' +q[1].toFixed(1);}return d;})()+ '" fill="none" stroke="#5d6d74" stroke-width="8" stroke-linecap="round"/>';
b.add(shoe(620,1010,26,0.4)+shoe(684,1052,22,-0.5)+shoe(596,1086,19,1.2));
b.add('<path d="M596 1150 Q668 1078 744 1150 Z" fill="#2c3438"/>');
for(let i=0;i<20;i++)b.add('<circle cx="' +b.rr(620,724).toFixed(0)+ '" cy="' +b.rr(1112,1146).toFixed(0)+ '" r="' +b.rr(4,8).toFixed(1)+ '" fill="#4c5a60" opacity="0.7"/>');
b.grain(560);
b.vignette();
return b.svg();
}
function scene261(){
const b=new Scene(261270, 'g');
const brass=b.lin('brass',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']],0.45);
const tealG=b.lin('teal',[[0, '#2b9aa4'],[0.55, '#1b7f86'],[1, '#14666b']],0.35);
b.sky('#dfeef5', '#bcd9e8', '#9fc3d8',392,220,84, '#ffffff');
b.add('<g fill="#7d6242"><path d="M20 478 L20 362 L160 314 L300 362 L300 478 Z"/><path d="M6 368 L160 310 L314 368 L300 386 L160 340 L34 386 Z" fill="#5d4630"/></g>');
b.add('<path d="M4 366 L160 306 L316 366 L300 380 L160 328 L20 380 Z" fill="#ffffff" opacity="0.92"/>');
b.add('<path d="M104 478 L104 410 A56 46 0 0 1 216 410 L216 478 Z" fill="#46300f" opacity="0.9"/>');
b.add('<g stroke="#5d4630" stroke-width="7" stroke-linecap="round"><path d="M606 478 L626 380"/><path d="M722 478 L702 380"/><path d="M632 478 L648 380"/><path d="M696 478 L680 380"/></g>');
b.add('<path d="M588 380 L588 326 Q588 310 604 310 L724 310 Q740 310 740 326 L740 380 Q664 396 588 380 Z" fill="#7d6242"/>');
b.add('<path d="M576 312 L664 268 L752 312 L736 322 L664 282 L592 322 Z" fill="#5d4630"/><path d="M576 312 L664 268 L752 312 L742 318 L664 278 L586 318 Z" fill="#ffffff" opacity="0.9"/>');
b.add('<circle cx="664" cy="338" r="11" fill="#ffe9ae" opacity="0.9"/>');
b.add('<rect x="0" y="452" width="800" height="748" fill="url(#' + 'g' + 'snow)"/>');
b.defs('<linearGradient id="gsnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eef0"/><stop offset="0.4" stop-color="#d3dee2"/><stop offset="1" stop-color="#b9c9cf"/></linearGradient>');
for(let i=0;i<26;i++)b.add('<ellipse cx="' +b.rr(20,780).toFixed(0)+ '" cy="' +b.rr(500,1180).toFixed(0)+ '" rx="' +b.rr(40,130).toFixed(0)+ '" ry="' +b.rr(10,28).toFixed(0)+ '" fill="#ffffff" opacity="' +b.rr(0.2,0.42).toFixed(2)+ '"/>');
b.track(400,96,17);b.track(56,64,13);b.track(744,64,13);
for(const sgn of[-1,1]){let s= '';for(let i=0;i<16;i++){const y=560+i*40,x=400+sgn*(150-i*4)+b.rr(-9,9);s+= '<ellipse cx="' +x.toFixed(0)+ '" cy="' +y+ '" rx="' +b.rr(20,38).toFixed(0)+ '" ry="' +b.rr(8,13).toFixed(0)+ '" fill="#ffffff" opacity="0.92"/>';}b.add(s);}
b.add('<ellipse cx="560" cy="986" rx="218" ry="26" fill="#8fa5ae" opacity="0.5"/>');
b.add('<rect x="408" y="756" width="308" height="16" rx="4" fill="#5d4630"/>');
b.bricks(414,668,296,92,23,7,['#c9a184', '#bd9273', '#d3af92', '#b3855f'],INK);
b.add('<rect x="398" y="566" width="316" height="106" fill="#f3e3bd" stroke="' +INK+ '" stroke-width="4.4"/>');
b.add('<rect x="410" y="578" width="292" height="82" fill="url(#gwin)"/>');
b.defs('<linearGradient id="gwin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9ae"/><stop offset="1" stop-color="#f5b82e"/></linearGradient>');
for(let i=0;i<=6;i++)b.add('<rect x="' +(410+i*48.6)+ '" y="578" width="5.4" height="82" fill="' +TEAL+ '"/>');
b.add('<rect x="410" y="614" width="292" height="5.4" fill="' +TEAL+ '"/>');
for(let i=0;i<5;i++)b.add('<path d="M' +(434+i*52)+ ' 658 L' +(441+i*52)+ ' 628" stroke="#7a4d16" stroke-width="4.4" stroke-linecap="round"/><circle cx="' +(442+i*52)+ '" cy="625" r="4.8" fill="#b4482e"/>');
b.add('<path d="M386 570 L556 524 L726 570 L710 588 L556 548 L402 588 Z" fill="' +TEAL+ '" stroke="' +TEAL_D+ '" stroke-width="4.4" stroke-linejoin="round"/>');
b.add('<path d="M386 570 L556 524 L726 570 L716 580 L556 540 L396 580 Z" fill="#ffffff" opacity="0.9"/>');
b.add('<rect x="540" y="492" width="24" height="40" rx="5" fill="' +TEAL_D+ '"/><ellipse cx="552" cy="490" rx="17" ry="6" fill="#ffffff"/>');
b.add('<rect x="618" y="690" width="34" height="66" rx="4" fill="' +TEAL+ '" stroke="' +TEAL_D+ '" stroke-width="3.4"/><circle cx="644" cy="722" r="3.4" fill="' +brass+ '"/>');
b.add('<path d="' +gearD(458,716,17,12.4,8,0.3)+ '" fill="' +brass+ '" stroke="#8f4f16" stroke-width="3.2"/><circle cx="458" cy="716" r="5.4" fill="#c9a184" stroke="#8f4f16" stroke-width="2.4"/>');
for(let i=0;i<5;i++)b.add('<rect x="' +(356-i*4)+ '" y="' +(724+i*10)+ '" width="' +(58-i*6)+ '" height="10" rx="3" fill="#7d5027"/><rect x="' +(356-i*4)+ '" y="' +(722+i*10)+ '" width="' +(58-i*6)+ '" height="4" rx="2" fill="#ffffff"/>');
b.add('<ellipse cx="196" cy="952" rx="150" ry="22" fill="#8fa5ae" opacity="0.5"/>');
b.add('<path d="M52 946 L196 786 L340 946 Z" fill="url(#gplow)" stroke="#6e2a14" stroke-width="6" stroke-linejoin="round"/>');
b.add('<path d="M196 786 L196 946" stroke="#6e2a14" stroke-width="7"/>');
b.add('<path d="M52 946 L196 786 L340 946" fill="none" stroke="#ffffff" stroke-width="12" opacity="0.92"/>');
b.add('<path d="M120 946 Q196 884 272 946" fill="none" stroke="#8f3a20" stroke-width="5" opacity="0.7"/>');
for(let i=0;i<9;i++)b.add('<ellipse cx="' +(66+i*33)+ '" cy="' +(958+(i%3)*7)+ '" rx="' +b.rr(14,24).toFixed(0)+ '" ry="' +b.rr(6,10).toFixed(0)+ '" fill="#ffffff" opacity="0.95"/>');
b.defs('<linearGradient id="gplow" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#d9754a"/><stop offset="0.55" stop-color="#c65a35"/><stop offset="1" stop-color="#a03e22"/></linearGradient>');
for(const px of[130,262])b.add('<circle cx="' +px+ '" cy="918" r="8" fill="#37474e"/>');
b.add('<rect x="150" y="946" width="92" height="18" rx="6" fill="#26333a"/>');
b.add('<rect x="96" y="830" width="11" height="196" fill="#26333a"/>');
b.add('<rect x="76" y="762" width="52" height="76" rx="11" fill="#26333a" stroke="#141f24" stroke-width="3.4"/>');
b.add('<circle cx="102" cy="782" r="14" fill="#e5484d" opacity="0.3"/><circle cx="102" cy="782" r="7" fill="#e5484d"/><circle cx="100" cy="780" r="2.4" fill="#fff"/>');
b.add('<circle cx="102" cy="812" r="7" fill="#10181c"/>');
b.add('<path d="M70 762 L134 762 L128 748 L76 748 Z" fill="#ffffff"/>');
{let s= '';for(let i=0;i<340;i++)s+= '<circle cx="' +b.rr(4,796).toFixed(0)+ '" cy="' +b.rr(4,1196).toFixed(0)+ '" r="' +b.rr(1.6,4).toFixed(1)+ '" fill="#ffffff" opacity="' +b.rr(0.3,0.75).toFixed(2)+ '"/>';b.add(s);}
b.grain(560);
b.vignette();
return b.svg();
}
function scene271(){
const b=new Scene(271280, 'h');
const wood=b.lin('wood',[[0, '#bd8b52'],[0.55, '#a9743f'],[1, '#7d5027']],0.25);
const plumG=b.lin('plum',[[0, '#9a5bb0'],[0.55, '#7a3b8f'],[1, '#5d2c70']],0.35);
b.sky('#ffe3c2', '#f7bd7e', '#eda54e',398,224,90, '#ffedb8');
const cottage=(x,y,w,h,roof)=>{
let s= '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" fill="#e8cf9e" stroke="' +INK+ '" stroke-width="3.6"/>';
s+= '<path d="M' +(x-10)+ ' ' +y+ ' L' +(x+w/2)+ ' ' +(y-h*0.52)+ ' L' +(x+w+10)+ ' ' +y+ ' Z" fill="' +roof+ '" stroke="' +INK+ '" stroke-width="3.6" stroke-linejoin="round"/>';
s+= '<path d="M' +(x+12)+ ' ' +y+ ' L' +(x+w-12)+ ' ' +(y+h)+ ' M' +(x+w-12)+ ' ' +y+ ' L' +(x+12)+ ' ' +(y+h)+ '" stroke="#8a6238" stroke-width="3" opacity="0.5"/>';
s+= '<rect x="' +(x+w*0.14)+ '" y="' +(y+h*0.36)+ '" width="' +(w*0.24)+ '" height="' +(h*0.3)+ '" rx="3" fill="#ffe9ae" stroke="' +INK+ '" stroke-width="3"/>';
s+= '<rect x="' +(x+w*0.6)+ '" y="' +(y+h*0.36)+ '" width="' +(w*0.24)+ '" height="' +(h*0.3)+ '" rx="3" fill="#ffe9ae" stroke="' +INK+ '" stroke-width="3"/>';
return s;
};
b.add(cottage(14,360,158,118,TEAL));
b.add(cottage(628,356,158,122, '#b4482e'));
b.add(cottage(316,338,168,104,PLUM));
for(const[sx,sc]of[[196, '#e8572a'],[540, '#39d353']]){
b.add('<rect x="' +sx+ '" y="420" width="12" height="66" fill="#543e20"/><rect x="' +(sx+76)+ '" y="420" width="12" height="66" fill="#543e20"/>');
b.add('<path d="M' +(sx-12)+ ' 428 L' +(sx+44)+ ' 396 L' +(sx+100)+ ' 428 Z" fill="' +sc+ '" stroke="' +INK+ '" stroke-width="3.2" stroke-linejoin="round"/>');
for(let i=0;i<4;i++)b.add('<circle cx="' +(sx+12+i*22)+ '" cy="452" r="9" fill="' +['#d94f3d', '#e8a13a', '#5d8a4a'][i%3]+ '"/>');
}
b.ground('#a08059', '#8a6c46', '#6e5133',['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'],400);
b.cobbles(540, '#9c7c50', '#8a6a42', '#5d4630');
for(let r=208;r>40;r-=28){let s= '';const n=Math.floor(r/9);for(let i=0;i<n;i++){const q=polar(400,900,r,i*Math.PI*2/n);s+= '<ellipse cx="' +q[0].toFixed(1)+ '" cy="' +(900+(q[1]-900)*0.36).toFixed(1)+ '" rx="13" ry="6" fill="' +(i%2? '#a5875f' : '#8a6a42')+ '" stroke="#5d4630" stroke-width="1.4"/>';}b.add(s);}
b.add('<ellipse cx="400" cy="1036" rx="216" ry="27" fill="#3d2c16" opacity="0.28"/>');
{let s= '';for(let r=0;r<6;r++){const y=836+r*32,wHalf=148-r*2;for(let i=-3;i<3;i++){const bw=(wHalf*2)/6;s+= '<rect x="' +(400+i*bw+(r%2)*bw*0.5-(r%2)*bw*0.5)+ '" y="' +y+ '" width="' +(bw-4)+ '" height="27" rx="7" fill="' +(b.R()<0.5? '#9c8468' : '#8a7458')+ '" stroke="#5d4a33" stroke-width="2.4"/>';}}b.add(s);}
b.add('<ellipse cx="400" cy="838" rx="150" ry="30" fill="#6e5a41"/>');
b.add('<ellipse cx="400" cy="834" rx="128" ry="23" fill="#241a10"/>');
b.add('<ellipse cx="400" cy="832" rx="104" ry="17" fill="#3d5a66"/><ellipse cx="372" cy="828" rx="30" ry="5" fill="#bfe6f2" opacity="0.65"/>');
b.add('<rect x="272" y="586" width="24" height="252" rx="7" fill="' +wood+ '" stroke="#543e20" stroke-width="4.4"/>');
b.add('<rect x="504" y="586" width="24" height="252" rx="7" fill="' +wood+ '" stroke="#543e20" stroke-width="4.4"/>');
b.add('<path d="M238 596 L400 486 L562 596 L530 620 L400 522 L270 620 Z" fill="' +plumG+ '" stroke="' +PLUM_D+ '" stroke-width="5" stroke-linejoin="round"/>');
{let s= '';for(let r=0;r<3;r++)for(let i=0;i<9;i++)s+= '<path d="M' +(272+i*28)+ ' ' +(578-r*4)+ ' L' +(286+i*28)+ ' ' +(560-r*4)+ '" stroke="' +PLUM_D+ '" stroke-width="3" opacity="0.5"/>';b.add(s);}
b.add('<rect x="282" y="618" width="236" height="24" rx="11" fill="' +wood+ '" stroke="#543e20" stroke-width="4"/>');
for(let i=0;i<6;i++)b.add('<ellipse cx="' +(306+i*38)+ '" cy="630" rx="9" ry="12" fill="none" stroke="#543e20" stroke-width="2.4" opacity="0.65"/>');
b.add('<path d="M528 630 L560 630 L560 654 L544 654 L544 642 L528 642 Z" fill="#37474e"/>');
b.add('<path d="M400 642 L400 736" stroke="#8a6a42" stroke-width="5"/>');
b.add('<path d="M362 742 L438 742 L428 806 L372 806 Z" fill="#8a5a2e" stroke="#543e20" stroke-width="4.4"/>');
for(const by of[760,782])b.add('<path d="M366 ' +by+ ' L434 ' +by+ '" stroke="#3f2c12" stroke-width="4.6"/>');
b.add('<path d="M362 742 Q400 716 438 742" fill="none" stroke="#37474e" stroke-width="5"/>');
b.add('<ellipse cx="400" cy="744" rx="37" ry="7" fill="#7ec3d8"/>');
for(const fx of[238,500])b.add('<rect x="' +fx+ '" y="1014" width="62" height="22" rx="5" fill="#7d5027"/>' +[0,1,2,3].map(i=> '<circle cx="' +(fx+10+i*15)+ '" cy="1010" r="7" fill="' +['#e5484d', '#f5b82e', '#f3e3bd'][i%3]+ '"/><circle cx="' +(fx+10+i*15)+ '" cy="1010" r="2.6" fill="#c06f1d"/>').join(''));
b.add('<g><ellipse cx="636" cy="986" rx="42" ry="26" fill="#f8f4ea" stroke="#cbb894" stroke-width="3"/><path d="M668 972 Q692 940 684 916" fill="none" stroke="#f8f4ea" stroke-width="13" stroke-linecap="round"/><circle cx="682" cy="912" r="12" fill="#f8f4ea" stroke="#cbb894" stroke-width="3"/><path d="M692 910 L708 916 L692 922 Z" fill="#e79a3c"/><circle cx="686" cy="909" r="2.4" fill="#26333a"/><path d="M612 1006 L606 1022 M640 1010 L638 1026" stroke="#e79a3c" stroke-width="4.4" stroke-linecap="round"/></g>');
b.add('<path d="M96 1036 L236 1036 L224 1092 L108 1092 Z" fill="' +wood+ '" stroke="#543e20" stroke-width="4.2"/><ellipse cx="166" cy="1036" rx="70" ry="12" fill="#7ec3d8"/><ellipse cx="166" cy="1034" rx="52" ry="7" fill="#bfe6f2" opacity="0.8"/>');
b.grain(560);
b.vignette();
return b.svg();
}
function scene281(){
const b=new Scene(281290, 'i');
const brass=b.lin('brass',[[0, '#f6cd7d'],[0.55, '#e79a3c'],[1, '#c06f1d']],0.45);
const rollerG=b.lin('roll',[[0, '#f0a04a'],[0.55, '#e8853a'],[1, '#cf6a26']],0.3);
b.sky('#ffe9ad', '#f9c168', '#f2a83e',400,230,94, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M16 478 L16 360 L180 308 L344 360 L344 478 Z"/><path d="M2 366 L180 304 L358 366 L344 384 L180 334 L30 384 Z" fill="#75512c"/></g>');
b.add('<path d="M120 478 L120 408 A60 50 0 0 1 240 408 L240 478 Z" fill="#46300f" opacity="0.9"/>');
for(const wx of[52,272])b.add('<rect x="' +wx+ '" y="394" width="21" height="27" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.add('<rect x="520" y="330" width="24" height="148" fill="#8a6238"/><rect x="516" y="320" width="32" height="14" rx="3" fill="#75512c"/>');
for(let i=0;i<5;i++)b.add('<circle cx="' +(534+i*6)+ '" cy="' +(292-i*18)+ '" r="' +(7+i*2.6)+ '" fill="#fff3d0" opacity="' +(0.48-i*0.05)+ '"/>');
b.add('<g stroke="#75512c" stroke-width="7" stroke-linecap="round"><path d="M640 478 L656 344"/><path d="M656 344 L786 322"/><path d="M742 330 L742 386"/></g><circle cx="742" cy="398" r="9" fill="none" stroke="#75512c" stroke-width="4.6"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30',['#5d4630', '#a5875f', '#c2a878', '#4e3823'],620);
b.add('<path d="M330 1200 L392 470 L560 470 L760 1200 Z" fill="#4c4a48"/>');
for(let i=0;i<12;i++){const t=i/12,y=1200-(1200-486)*Math.pow(t,1.25);b.add('<path d="M' +(330+(392-330)*(1-Math.pow(t,1.25)))+ ' ' +y+ ' L' +(760-(760-560)*(1-Math.pow(t,1.25)))+ ' ' +y+ '" stroke="#3d3b39" stroke-width="' +(2+t*2)+ '" opacity="0.5"/>');}
for(let i=0;i<7;i++){const t=Math.pow(i/7,1.3),y=1180-(1180-500)*t,w=7+t*-4,h=64*(1-t)+8,cx=545-75*t;b.add('<rect x="' +(cx-Math.max(2.4,w/2))+ '" y="' +(y-h)+ '" width="' +Math.max(4.6,w)+ '" height="' +h+ '" rx="3" fill="#f5b82e" opacity="0.92"/>');}
b.track(96,54,12);
b.add('<path d="M648 690 L796 672 L796 776 L648 790 Z" fill="#8d6b42" stroke="#5d3f1f" stroke-width="4"/>');
for(let i=0;i<5;i++)b.add('<path d="M' +(664+i*28)+ ' 688 L' +(664+i*28)+ ' 784" stroke="#5d3f1f" stroke-width="3" opacity="0.5"/>');
const crateS=(x,y,w,h)=> '<rect x="' +x+ '" y="' +y+ '" width="' +w+ '" height="' +h+ '" rx="6" fill="#a9743f" stroke="#5d3a1a" stroke-width="4"/><path d="M' +x+ ' ' +(y+h/2)+ ' L' +(x+w)+ ' ' +(y+h/2)+ ' M' +(x+w/2)+ ' ' +y+ ' L' +(x+w/2)+ ' ' +(y+h)+ '" stroke="#5d3a1a" stroke-width="3.2" opacity="0.6"/>';
b.add(crateS(664,596,104,78));b.add(crateS(684,526,82,70));
b.add('<ellipse cx="330" cy="1052" rx="212" ry="27" fill="#3d2c16" opacity="0.3"/>');
for(const wx of[196,452]){
b.add('<circle cx="' +wx+ '" cy="966" r="58" fill="#2c3438" stroke="#171d20" stroke-width="6"/>');
for(let i=0;i<8;i++){const q=polar(wx,966,46,i*Math.PI/4+0.2);b.add('<path d="M' +wx+ ' 966 L' +q[0].toFixed(1)+ ' ' +q[1].toFixed(1)+ '" stroke="#7e8c93" stroke-width="7"/>');}
b.add('<circle cx="' +wx+ '" cy="966" r="15" fill="#66757c" stroke="#171d20" stroke-width="4"/>');
for(let i=0;i<10;i++){const q=polar(wx,966,55,i*Math.PI*2/10);b.add('<circle cx="' +q[0].toFixed(1)+ '" cy="' +q[1].toFixed(1)+ '" r="3.4" fill="#171d20"/>');}
}
b.add('<path d="M238 966 L262 742 L398 742 L424 966 L380 966 L366 800 L292 800 L282 966 Z" fill="' +rollerG+ '" stroke="#8f4f16" stroke-width="5.4"/>');
b.add('<rect x="262" y="742" width="136" height="20" rx="8" fill="#cf6a26"/>');
for(let i=0;i<4;i++)b.add('<rect x="' +(282+i*4)+ '" y="' +(776+i*26)+ '" width="96" height="10" rx="5" fill="#8f4f16" opacity="0.55"/>');
b.add('<g stroke="#37474e" stroke-width="9" stroke-linecap="round"><path d="M252 742 L252 620"/><path d="M412 742 L412 620"/><path d="M238 620 L426 620"/></g>');
b.add('<path d="M226 620 L438 620 L426 596 L238 596 Z" fill="#37474e"/>');
b.add('<rect x="306" y="676" width="56" height="34" rx="9" fill="#26333a"/>');
b.add('<circle cx="392" cy="682" r="17" fill="none" stroke="#26333a" stroke-width="6"/><path d="M392 682 L372 706" stroke="#26333a" stroke-width="6" stroke-linecap="round"/>');
b.add('<rect x="284" y="560" width="15" height="42" rx="5" fill="#26333a"/>');
for(let i=0;i<4;i++)b.add('<circle cx="' +(294+i*6)+ '" cy="' +(536-i*17)+ '" r="' +(6+i*2.4)+ '" fill="#fff3d0" opacity="' +(0.5-i*0.06)+ '"/>');
b.add('<rect x="176" y="986" width="308" height="86" rx="40" fill="url(#idrum)"/>');
b.defs('<linearGradient id="idrum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7d2d8"/><stop offset="0.45" stop-color="#93a5ad"/><stop offset="1" stop-color="#66757c"/></linearGradient>');
b.add('<rect x="176" y="986" width="308" height="86" rx="40" fill="none" stroke="#37474e" stroke-width="5.4"/>');
b.add('<rect x="196" y="1002" width="268" height="17" rx="8" fill="#ffffff" opacity="0.5"/>');
b.add('<ellipse cx="176" cy="1029" rx="13" ry="42" fill="#7e8c93" stroke="#37474e" stroke-width="4"/>');
b.add('<ellipse cx="484" cy="1029" rx="13" ry="42" fill="#7e8c93" stroke="#37474e" stroke-width="4"/>');
b.add('<path d="M238 966 L196 1000 M424 966 L462 1000" stroke="#37474e" stroke-width="11" stroke-linecap="round"/>');
b.add('<circle cx="330" cy="726" r="30" fill="#ffd98a" opacity="0.32"/>');
b.add('<rect x="312" y="706" width="36" height="38" rx="8" fill="' +brass+ '" stroke="#8f4f16" stroke-width="3.8"/><circle cx="330" cy="725" r="11" fill="#fff3cf"/>');
for(const[cx,cy,s]of[[548,1006,1],[612,1086,1.25],[516,900,0.8]]){
b.add('<path d="M' +cx+ ' ' +cy+ ' L' +(cx+18*s)+ ' ' +(cy-48*s)+ ' L' +(cx+36*s)+ ' ' +cy+ ' Z" fill="#e8572a" stroke="#a03e22" stroke-width="3.4"/>');
b.add('<path d="M' +(cx+7*s)+ ' ' +(cy-24*s)+ ' L' +(cx+29*s)+ ' ' +(cy-24*s)+ '" stroke="#fff6df" stroke-width="' +(7*s)+ '"/>');
b.add('<rect x="' +(cx-5*s)+ '" y="' +cy+ '" width="' +(46*s)+ '" height="' +(9*s)+ '" rx="4" fill="#a03e22"/>');
}
for(const[dx,dy]of[[96,1052],[140,1110]])b.add('<path d="M' +dx+ ' ' +dy+ ' Q' +(dx-10)+ ' ' +(dy+44)+ ' ' +dx+ ' ' +(dy+88)+ ' L' +(dx+52)+ ' ' +(dy+88)+ ' Q' +(dx+62)+ ' ' +(dy+44)+ ' ' +(dx+52)+ ' ' +dy+ ' Z" fill="#14666b" stroke="' +TEAL_D+ '" stroke-width="4"/><path d="M' +(dx-4)+ ' ' +(dy+30)+ ' L' +(dx+56)+ ' ' +(dy+30)+ ' M' +(dx-4)+ ' ' +(dy+60)+ ' L' +(dx+56)+ ' ' +(dy+60)+ '" stroke="' +TEAL_D+ '" stroke-width="4.4"/>');
b.grass(18,(x,y)=>x>300&&y>460);
b.grain(560);
b.vignette();
return b.svg();
}
function scene291(){
const b=new Scene(291300, 'j');
const plumG=b.lin('plum',[[0, '#9a5bb0'],[0.55, '#7a3b8f'],[1, '#5d2c70']],0.35);
const wood=b.lin('wood',[[0, '#bd8b52'],[0.55, '#a9743f'],[1, '#7d5027']],0.25);
const bootG=b.lin('boot',[[0, '#c98a4b'],[0.55, '#a96f35'],[1, '#855522']],0.3);
b.sky('#ffe3c2', '#f7bd7e', '#eda54e',398,222,90, '#ffedb8');
const shop=(x,w,wall,roof,awn)=>{
let s= '<rect x="' +x+ '" y="352" width="' +w+ '" height="128" fill="' +wall+ '" stroke="' +INK+ '" stroke-width="3.6"/>';
s+= '<path d="M' +(x-10)+ ' 356 L' +(x+w/2)+ ' ' +(352-w*0.3)+ ' L' +(x+w+10)+ ' 356 Z" fill="' +roof+ '" stroke="' +INK+ '" stroke-width="3.6" stroke-linejoin="round"/>';
s+= '<path d="M' +(x+12)+ ' 480 L' +(x+22)+ ' 428 L' +(x+w-22)+ ' 428 L' +(x+w-12)+ ' 480 Z" fill="' +awn+ '" opacity="0.95"/>';
for(let i=0;i<5;i++)s+= '<path d="M' +(x+22+i*(w-44)/4)+ ' 428 L' +(x+16+i*(w-44)/4)+ ' 480" stroke="#00000022" stroke-width="4"/>';
s+= '<rect x="' +(x+w*0.12)+ '" y="382" width="' +(w*0.3)+ '" height="34" rx="4" fill="#ffe9ae" stroke="' +INK+ '" stroke-width="3"/>';
s+= '<rect x="' +(x+w*0.58)+ '" y="382" width="' +(w*0.3)+ '" height="34" rx="4" fill="#ffe9ae" stroke="' +INK+ '" stroke-width="3"/>';
return s;
};
b.add(shop(8,216, '#e8cf9e',PLUM, '#e8572a'));
b.add(shop(584,208, '#e8cf9e',TEAL, '#39d353'));
b.add(shop(300,200, '#f3e3bd', '#b4482e', '#f5b82e'));
for(const y0 of[452,492]){
b.add('<path d="M16 ' +y0+ ' Q400 ' +(y0+44)+ ' 784 ' +y0+ '" fill="none" stroke="#5d3f1f" stroke-width="3" opacity="0.7"/>');
const cols=['#e5484d', '#f5b82e', '#39d353', '#14666b', '#e8572a', '#9a5bb0'];
for(let i=0;i<11;i++){const t=(i+0.5)/11,x=16+(784-16)*t,y=y0+Math.sin(t*Math.PI)*40;b.add('<path d="M' +(x-11)+ ' ' +y+ ' L' +(x+11)+ ' ' +y+ ' L' +x+ ' ' +(y+24)+ ' Z" fill="' +cols[i%6]+ '"/>');}
}
b.ground('#a08059', '#8a6c46', '#6e5133',['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'],400);
b.cobbles(560, '#9c7c50', '#8a6a42', '#5d4630');
b.add('<rect x="238" y="540" width="324" height="240" fill="#f3e3bd" stroke="' +INK+ '" stroke-width="5"/>');
b.bricks(238,540,324,46,23,8,['#c9a184', '#bd9273', '#d3af92'],INK);
b.add('<rect x="266" y="606" width="268" height="128" rx="8" fill="url(#jwin)" stroke="' +INK+ '" stroke-width="4.6"/>');
b.defs('<linearGradient id="jwin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9ae"/><stop offset="1" stop-color="#f5b82e"/></linearGradient>');
b.add('<rect x="394" y="606" width="12" height="128" fill="' +INK+ '" opacity="0.75"/>');
const shoeIcon=(x,y,s,c)=> '<path d="M' +x+ ' ' +y+ ' L' +x+ ' ' +(y-26*s)+ ' Q' +(x+2*s)+ ' ' +(y-34*s)+ ' ' +(x+10*s)+ ' ' +(y-33*s)+ ' L' +(x+26*s)+ ' ' +(y-12*s)+ ' Q' +(x+40*s)+ ' ' +(y-4*s)+ ' ' +(x+38*s)+ ' ' +y+ ' Z" fill="' +c+ '"/><rect x="' +(x-2*s)+ '" y="' +y+ '" width="' +(44*s)+ '" height="' +(5*s)+ '" rx="2" fill="#543e20"/>';
b.add(shoeIcon(292,700,1, '#b4482e')+shoeIcon(336,700,1, '#14666b')+shoeIcon(424,700,1, '#7a3b8f')+shoeIcon(468,700,1, '#5d8a4a'));
for(const sx of[292,336,424,468])b.add('<rect x="' +(sx-4)+ '" y="706" width="52" height="8" rx="3" fill="#7d5027"/>');
b.add('<rect x="486" y="640" width="58" height="140" rx="6" fill="' +TEAL+ '" stroke="' +TEAL_D+ '" stroke-width="4"/><circle cx="500" cy="714" r="4.6" fill="#f6cd7d"/>');
b.add('<rect x="252" y="780" width="296" height="18" rx="5" fill="#9c8468" stroke="#5d4a33" stroke-width="3"/>');
b.add('<rect x="238" y="798" width="324" height="18" rx="5" fill="#8a7458" stroke="#5d4a33" stroke-width="3"/>');
b.add('<path d="M400 540 L400 470" stroke="#37474e" stroke-width="9"/>');
b.add('<path d="M330 470 L470 470" stroke="#37474e" stroke-width="9" stroke-linecap="round"/>');
b.add('<path d="M330 470 L330 492 M470 470 L470 492" stroke="#37474e" stroke-width="6"/>');
b.add('<g transform="rotate(-6 400 380)">');
b.add('<path d="M322 268 L322 420 Q322 452 356 458 L470 470 Q516 474 514 444 Q512 420 478 408 L420 388 Q402 382 400 362 L398 300 Q398 268 366 268 Z" fill="' +bootG+ '" stroke="#543e20" stroke-width="6" stroke-linejoin="round"/>');
b.add('<path d="M322 420 Q322 452 356 458 L470 470 Q516 474 514 444 L514 428 L322 428 Z" fill="#7d5027"/>');
b.add('<rect x="316" y="470" width="204" height="20" rx="8" fill="#543e20"/>');
b.add('<rect x="322" y="486" width="52" height="22" rx="5" fill="#543e20"/>');
b.add('<path d="M452 396 Q500 410 512 428 L452 428 Q446 412 452 396 Z" fill="#855522" opacity="0.8"/>');
b.add('<path d="M398 300 Q398 268 366 268 L340 268 Q356 330 352 388" fill="none" stroke="#543e20" stroke-width="4" opacity="0.65"/>');
for(let i=0;i<5;i++){const ey=306+i*17;b.add('<circle cx="392" cy="' +ey+ '" r="5" fill="#543e20"/><circle cx="368" cy="' +ey+ '" r="5" fill="#543e20"/>');b.add('<path d="M368 ' +ey+ ' L392 ' +(ey+8)+ ' M392 ' +ey+ ' L368 ' +(ey+8)+ '" stroke="#f3e3bd" stroke-width="4.4" stroke-linecap="round"/>');}
b.add('<path d="M330 268 Q300 240 322 214 Q348 236 340 268 Z" fill="#855522" stroke="#543e20" stroke-width="4.4"/>');
b.add('</g>');
for(const lx of[238,562]){
b.add('<path d="M' +lx+ ' 470 L' +lx+ ' 500" stroke="#37474e" stroke-width="5"/>');
b.add('<circle cx="' +lx+ '" cy="528" r="34" fill="#ffd98a" opacity="0.3"/>');
b.add('<rect x="' +(lx-14)+ '" y="504" width="28" height="36" rx="7" fill="' +wood+ '" stroke="' +INK+ '" stroke-width="3.4"/>');
b.add('<circle cx="' +lx+ '" cy="522" r="9" fill="#fff3cf"/>');
}
b.add(shoeIcon(286,856,1.35, '#b4482e')+shoeIcon(452,862,1.35, '#14666b'));
for(const[tx,ty,c]of[[352,872, '#37474e'],[392,878, '#7a3b8f'],[560,838, '#b4482e']])b.add('<circle cx="' +tx+ '" cy="' +ty+ '" r="15" fill="' +c+ '" stroke="' +INK+ '" stroke-width="3"/><ellipse cx="' +tx+ '" cy="' +(ty-4)+ '" rx="8" ry="4.4" fill="#ffffff" opacity="0.4"/>');
b.add('<rect x="96" y="872" width="104" height="16" rx="6" fill="' +wood+ '" stroke="#543e20" stroke-width="3.6"/>');
b.add('<path d="M108 888 L120 936 M188 888 L176 936" stroke="#543e20" stroke-width="7" stroke-linecap="round"/>');
b.add(shoeIcon(112,866,1.1, '#5d8a4a'));
for(const fx of[60,636])b.add('<rect x="' +fx+ '" y="492" width="104" height="20" rx="5" fill="#7d5027"/>' +[0,1,2,3,4].map(i=> '<circle cx="' +(fx+12+i*20)+ '" cy="488" r="7.6" fill="' +['#e5484d', '#f5b82e', '#f3e3bd', '#e8572a'][i%4]+ '"/><circle cx="' +(fx+12+i*20)+ '" cy="488" r="2.8" fill="#c06f1d"/>').join(''));
b.grain(560);
b.vignette();
return b.svg();
}
M['mural-201-210']=scene201().svg;
M['mural-211-220']=scene211().svg;
M['mural-221-230']=scene221().svg;
M['mural-231-240']=scene231().svg;
M['mural-241-250']=scene241().svg;
M['mural-251-260']=scene251().svg;
M['mural-261-270']=scene261().svg;
M['mural-271-280']=scene271().svg;
M['mural-281-290']=scene281().svg;
M['mural-291-300']=scene291().svg;
})();
(function(){
function rng(seed) { let t = seed >>> 0; return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; }; }
function polar(cx, cy, r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
function gearD(cx, cy, rTip, rRoot, teeth, rot) {
const pitch = Math.PI * 2 / teeth;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let d = '';
for (let deg = 0; deg < 360; deg += 1) {
const th = deg * Math.PI / 180 + (rot || 0), ph = ((th % pitch) + pitch) % pitch / pitch;
const dist = Math.abs(ph - 0.5) * 2;
const r = rRoot + (rTip - rRoot) * (1 - sstep(0.34, 0.58, dist));
const p = polar(cx, cy, r, th - Math.PI / 2);
d += (deg === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
}
return d + 'Z';
}

// Scene builder: collects defs + body, seeded rng per scene.
function Scene(seed, p) {
this.R = rng(seed); this.p = p; this.S = ''; this.DEFS = '';
const b = this; this.rr = (a, c) => a + b.R() * (c - a);
}
Scene.prototype.add = function (s) { this.S += s; };
Scene.prototype.defs = function (s) { this.DEFS += s; };
Scene.prototype.lin = function (id, stops, x2, y2) {
this.defs('<linearGradient id="' + this.p + id + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 === undefined ? 1 : y2) + '">' +
stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>').join('') + '</linearGradient>');
return 'url(#' + this.p + id + ')';
};
Scene.prototype.rad = function (id, stops) {
this.defs('<radialGradient id="' + this.p + id + '" cx="0.5" cy="0.5" r="0.5">' +
stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + s[2] + '"/>').join('') + '</radialGradient>');
return 'url(#' + this.p + id + ')';
};
// sky band (deliberately calm top ~38%; payoff lives below y=430)
Scene.prototype.sky = function (top, mid, bot, sunX, sunY, sunR, sunCol) {
const g = this.lin('sky', [[0, top], [0.55, mid], [1, bot]]);
this.add('<rect x="0" y="0" width="800" height="480" fill="' + g + '"/>');
const glow = this.rad('sunG', [[0, '#fff3cf', 0.85], [1, '#fff3cf', 0]]);
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + (sunR * 1.55) + '" fill="' + glow + '"/>');
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + sunR + '" fill="' + sunCol + '"/>');
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + (sunR * 0.8) + '" fill="#fff6d8" opacity="0.65"/>');
const cloud = (cx, cy, sc, op) => {
let s = '<g fill="#fff3d0" opacity="' + op + '">';
const puffs = [[-70, 6, 42], [-34, -12, 52], [14, -16, 58], [58, -2, 44], [88, 10, 30], [-2, 10, 62]];
for (const q of puffs) s += '<ellipse cx="' + (cx + q[0] * sc) + '" cy="' + (cy + q[1] * sc) + '" rx="' + q[2] * sc + '" ry="' + (q[2] * 0.52 * sc) + '"/>';
s += '<rect x="' + (cx - 105 * sc) + '" y="' + cy + '" width="' + 210 * sc + '" height="' + 14 * sc + '" rx="' + 7 * sc + '"/></g>';
this.add(s);
};
cloud(140, 120, 0.8, 0.8); cloud(650, 88, 0.62, 0.75); cloud(690, 200, 0.48, 0.6); cloud(100, 250, 0.52, 0.55);
const bird = (x, y, sc, op) => '<path d="M' + (x - 13 * sc) + ' ' + y + ' Q' + (x - 5 * sc) + ' ' + (y - 9 * sc) + ' ' + x + ' ' + y +
' Q' + (x + 5 * sc) + ' ' + (y - 9 * sc) + ' ' + (x + 13 * sc) + ' ' + y + '" fill="none" stroke="#7a4d16" stroke-width="' + (3 * sc) + '" stroke-linecap="round" opacity="' + op + '"/>';
this.add(bird(170, 165, 1, 0.5) + bird(215, 138, 0.7, 0.42) + bird(610, 150, 0.85, 0.48) + bird(655, 122, 0.6, 0.38));
};
// dusk/night sky: deep band, moon, stars (for time-of-day variety)
Scene.prototype.nightSky = function (top, mid, bot, moonX, moonY) {
const g = this.lin('sky', [[0, top], [0.55, mid], [1, bot]]);
this.add('<rect x="0" y="0" width="800" height="480" fill="' + g + '"/>');
const glow = this.rad('moonG', [[0, '#fdf6d8', 0.5], [1, '#fdf6d8', 0]]);
this.add('<circle cx="' + moonX + '" cy="' + moonY + '" r="120" fill="' + glow + '"/>');
this.add('<circle cx="' + moonX + '" cy="' + moonY + '" r="52" fill="#fdf6d8"/>');
this.add('<circle cx="' + (moonX - 18) + '" cy="' + (moonY - 10) + '" r="9" fill="#e8dcbc" opacity="0.7"/><circle cx="' + (moonX + 14) + '" cy="' + (moonY + 16) + '" r="6" fill="#e8dcbc" opacity="0.6"/>');
let s = '';
for (let i = 0; i < 90; i++) {
const x = this.rr(10, 790), y = this.rr(14, 400), r = this.rr(1.2, 3);
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + r.toFixed(1) + '" fill="#fffbe8" opacity="' + this.rr(0.35, 0.9).toFixed(2) + '"/>';
if (i % 14 === 0) s += '<path d="M' + x.toFixed(0) + ' ' + (y - 7) + ' L' + x.toFixed(0) + ' ' + (y + 7) + ' M' + (x - 7) + ' ' + y + ' L' + (x + 7) + ' ' + y + '" stroke="#fffbe8" stroke-width="1.6" opacity="0.55"/>';
}
this.add(s);
};
// ground base + shading patches + dense stone speckle (texture richness)
Scene.prototype.ground = function (top, mid, bot, speckleCols, nStones) {
const g = this.lin('gnd', [[0, top], [0.4, mid], [1, bot]]);
this.add('<rect x="0" y="452" width="800" height="748" fill="' + g + '"/>');
for (let i = 0; i < 24; i++) {
this.add('<ellipse cx="' + this.rr(20, 780).toFixed(0) + '" cy="' + this.rr(500, 1180).toFixed(0) + '" rx="' + this.rr(40, 130).toFixed(0) + '" ry="' + this.rr(10, 30).toFixed(0) + '" fill="#3d2c16" opacity="' + this.rr(0.04, 0.11).toFixed(2) + '"/>');
}
let s = '';
const n = nStones || 820;
for (let i = 0; i < n; i++) {
const y = 490 + Math.pow(this.R(), 0.8) * 700, x = this.rr(8, 792);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + this.rr(1.6, 5.2).toFixed(1) + '" ry="' + this.rr(1, 3).toFixed(1) + '" fill="' + speckleCols[(this.R() * speckleCols.length) | 0] + '" opacity="' + this.rr(0.22, 0.48).toFixed(2) + '"/>';
}
this.add(s);
};
// cobblestone field for Old Town scenes (drawn over ground base)
Scene.prototype.cobbles = function (y0, colA, colB, ink) {
let s = '';
let row = 0;
for (let y = y0; y < 1196; y += 33, row++) {
const off = (row % 2) * 30;
for (let x = -20 + off; x < 820; x += 59) {
const w = this.rr(24, 30), h = this.rr(9, 12.5);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + w.toFixed(1) + '" ry="' + h.toFixed(1) + '" fill="' + (this.R() < 0.5 ? colA : colB) + '" stroke="' + ink + '" stroke-width="1.6" opacity="0.9"/>';
}
}
this.add(s);
};
// perspective track pair converging to VP
Scene.prototype.track = function (bx, hw, n, vp, rail, tie, tieTop) {
const VP = vp || [400, 474];
let g = '';
g += '<path d="M' + (bx - hw * 1.62) + ' 1200 L' + (VP[0] - 13) + ' ' + VP[1] + ' L' + (VP[0] + 13) + ' ' + VP[1] + ' L' + (bx + hw * 1.62) + ' 1200 Z" fill="#7d6242" opacity="0.85"/>';
for (let i = 0; i < n; i++) {
const t = Math.pow(i / n, 1.32), y = 1200 - (1200 - VP[1]) * t;
const x = bx + (VP[0] - bx) * t, halfW = hw * (1 - t) + 3, hgt = Math.max(2.4, 15 * (1 - t) + 2), w = halfW * 1.52;
g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + hgt.toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="' + tie + '"/>';
g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + (hgt * 0.38).toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="' + tieTop + '" opacity="0.8"/>';
}
for (const sgn of [-1, 1]) {
const bxr = bx + sgn * hw, vxr = VP[0] + sgn * 5, wBot = 8.5, wTop = 1.6;
g += '<path d="M' + (bxr - wBot / 2) + ' 1200 L' + (bxr + wBot / 2) + ' 1200 L' + (vxr + wTop / 2) + ' ' + VP[1] + ' L' + (vxr - wTop / 2) + ' ' + VP[1] + ' Z" fill="' + rail + '"/>';
g += '<path d="M' + (bxr - wBot * 0.22) + ' 1200 L' + (bxr + wBot * 0.1) + ' 1200 L' + (vxr + wTop * 0.1) + ' ' + VP[1] + ' L' + (vxr - wTop * 0.22) + ' ' + VP[1] + ' Z" fill="#d7e3e8" opacity="0.8"/>';
}
this.add(g);
};
// brick wall with per-brick variation (architecture texture)
Scene.prototype.bricks = function (x, y, w, h, bh, cols, palette, ink) {
let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + palette[0] + '"/>';
const rows = Math.floor(h / bh), bw = w / cols;
for (let r = 0; r < rows; r++) {
const off = (r % 2) * bw * 0.5;
for (let c = -1; c < cols + 1; c++) {
const bx = x + c * bw + off; if (bx + bw < x || bx > x + w) continue;
s += '<rect x="' + bx.toFixed(1) + '" y="' + (y + r * bh + 1.4) + '" width="' + (bw - 2.6).toFixed(1) + '" height="' + (bh - 2.8).toFixed(1) + '" rx="2" fill="' + palette[(this.R() * palette.length) | 0] + '" opacity="0.92"/>';
}
}
s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + ink + '" stroke-width="4"/>';
this.add(s);
};
Scene.prototype.grass = function (n, avoid) {
let s = '<g stroke="#3e7d4c" stroke-linecap="round" fill="none">';
let placed = 0, guard = 0;
while (placed < n && guard++ < n * 8) {
const x = this.rr(16, 784), y = this.rr(540, 1180);
if (avoid && avoid(x, y)) continue;
const sc = this.rr(0.7, 1.25);
for (let b = -2; b <= 2; b++) s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' Q' + (x + b * 5 * sc).toFixed(0) + ' ' + (y - 9 * sc).toFixed(0) + ' ' + (x + b * 8.5 * sc).toFixed(0) + ' ' + (y - 15 * sc).toFixed(0) + '" stroke-width="' + (2.6 * sc).toFixed(1) + '" opacity="0.8"/>';
placed++;
}
this.add(s + '</g>');
};
// fine micro-texture over the ground plane (stone flecks + worn flecks)
Scene.prototype.grain = function (n) {
const cols = ['#5d4630', '#a5875f', '#c2a878', '#4e3823', '#8a6a42'];
let s = '';
for (let i = 0; i < n; i++) {
const y = 470 + Math.pow(this.R(), 0.75) * 720, x = this.rr(6, 794);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + this.rr(1.4, 4.6).toFixed(1) + '" ry="' + this.rr(0.9, 2.6).toFixed(1) + '" fill="' + cols[(this.R() * cols.length) | 0] + '" opacity="' + this.rr(0.18, 0.4).toFixed(2) + '"/>';
}
for (let i = 0; i < Math.floor(n / 2); i++) {
const x = this.rr(10, 780), y = this.rr(500, 1180), a = this.rr(0, 3.14), l = this.rr(8, 26);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + (x + Math.cos(a) * l).toFixed(0) + ' ' + (y + Math.sin(a) * l).toFixed(0) + '" stroke="#3d2c16" stroke-width="1.6" opacity="0.16"/>';
}
this.add(s);
};
// water band at the foot of the frame (Ferry-opening blocks borrow it):
// layered waves, sparkles, an optional tiny boat silhouette.
Scene.prototype.water = function (y0, deep, lite, boatX) {
let s = '<rect x="0" y="' + y0 + '" width="800" height="' + (1200 - y0) + '" fill="' + deep + '"/>';
s += '<path d="M0 ' + (y0 + 6) + ' Q100 ' + (y0 - 8) + ' 200 ' + (y0 + 6) + ' T400 ' + (y0 + 6) + ' T600 ' + (y0 + 6) + ' T800 ' + (y0 + 6) + ' L800 ' + y0 + ' L0 ' + y0 + ' Z" fill="' + lite + '" opacity="0.55"/>';
for (let i = 0; i < 46; i++) {
const x = this.rr(14, 786), y = this.rr(y0 + 16, 1186), w = this.rr(16, 52);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -7 ' + w.toFixed(0) + ' 0" stroke="' + lite + '" stroke-width="3.4" fill="none" stroke-linecap="round" opacity="' + this.rr(0.3, 0.6).toFixed(2) + '"/>';
}
for (let i = 0; i < 26; i++) s += '<circle cx="' + this.rr(10, 790).toFixed(0) + '" cy="' + this.rr(y0 + 10, 1190).toFixed(0) + '" r="' + this.rr(1.2, 2.8).toFixed(1) + '" fill="#ffffff" opacity="' + this.rr(0.25, 0.55).toFixed(2) + '"/>';
if (boatX) {
const by = y0 + 44;
s += '<g><path d="M' + (boatX - 44) + ' ' + by + ' L' + (boatX + 44) + ' ' + by + ' L' + (boatX + 30) + ' ' + (by + 20) + ' L' + (boatX - 30) + ' ' + (by + 20) + ' Z" fill="#a03e22"/>' +
'<rect x="' + (boatX - 3) + '" y="' + (by - 44) + '" width="6" height="44" fill="#5d3f1f"/>' +
'<path d="M' + (boatX + 3) + ' ' + (by - 42) + ' L' + (boatX + 34) + ' ' + (by - 4) + ' L' + (boatX + 3) + ' ' + (by - 4) + ' Z" fill="#fff6df"/>' +
'<path d="M' + (boatX - 3) + ' ' + (by - 36) + ' L' + (boatX - 26) + ' ' + (by - 4) + ' L' + (boatX - 3) + ' ' + (by - 4) + ' Z" fill="#f3e3bd"/></g>';
}
this.add(s);
};
// a hanging/swinging lantern with glow (reusable storytelling prop)
Scene.prototype.lantern = function (x, y, sc, brass) {
let s = '<circle cx="' + x + '" cy="' + y + '" r="' + (26 * sc) + '" fill="#ffd98a" opacity="0.28"/>';
s += '<rect x="' + (x - 10 * sc) + '" y="' + (y - 12 * sc) + '" width="' + (20 * sc) + '" height="' + (25 * sc) + '" rx="' + (5 * sc) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="' + (3 * sc) + '"/>';
s += '<circle cx="' + x + '" cy="' + y + '" r="' + (5.6 * sc) + '" fill="#fff3cf"/>';
s += '<rect x="' + (x - 5 * sc) + '" y="' + (y - 19 * sc) + '" width="' + (10 * sc) + '" height="' + (7 * sc) + '" rx="' + (3 * sc) + '" fill="#8f4f16"/>';
this.add(s);
};
Scene.prototype.vignette = function () {
const v = this.rad('vig', [[0.62, '#3c2208', 0], [1, '#3c2208', 0.16]]);
this.add('<rect x="0" y="0" width="800" height="1200" fill="' + v + '"/>');
};
Scene.prototype.svg = function () {
const out = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>' + this.DEFS + '</defs>' + this.S + '</svg>';
return { svg: out, elements: (out.match(/<(path|circle|ellipse|rect|line|polyline|polygon)\b/g) || []).length };
};

const INK = '#4a3418';
const TEAL_D = '#0d4a50', TEAL = '#14666b', TEAL_L = '#1b7f86';
const PLUM_D = '#4c2560', PLUM = '#7a3b8f', PLUM_L = '#9a5bb0';
const CREAM = '#fff6df';

// ================================================================
// 301-310 · SPLITWORKS GATE (L310) — the Engine & Wheel Works:
// a chunky engine block on a chain hoist, tyre stacks, rim racks;
// flower crates from the block's Market half in the foreground.
// ================================================================
function scene301() {
const b = new Scene(301310, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const rust = b.lin('rust', [[0, '#d9754a'], [0.55, '#c65a35'], [1, '#a03e22']], 0.3);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const iron = b.lin('iron', [[0, '#5d6d74'], [0.55, '#43545c'], [1, '#2e3d44']], 0.3);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 622, 218, 84, '#ffedb8');
// skyline: works shed left with big sliding door, chimney, low stores
b.add('<g fill="#8a6238"><path d="M8 478 L8 348 L168 296 L328 348 L328 478 Z"/><path d="M-4 354 L168 292 L340 354 L326 372 L168 322 L10 372 Z" fill="#75512c"/></g>');
b.add('<rect x="120" y="378" width="96" height="100" fill="#5d3f1f"/><rect x="132" y="390" width="72" height="88" fill="#46300f" opacity="0.85"/>');
for (const wx of [44, 262]) b.add('<rect x="' + wx + '" y="392" width="22" height="28" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.add('<rect x="392" y="330" width="26" height="148" fill="#8a6238"/><rect x="388" y="320" width="34" height="14" rx="3" fill="#75512c"/>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (408 + i * 6) + '" cy="' + (292 - i * 18) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.48 - i * 0.05) + '"/>');
b.add('<g fill="#8a6238"><rect x="560" y="404" width="232" height="74"/><path d="M548 408 L676 372 L804 408 L792 420 L676 390 L560 420 Z" fill="#75512c"/></g>');
for (const wx of [600, 668, 736]) b.add('<rect x="' + wx + '" y="420" width="20" height="24" rx="3" fill="#ffe9ae" opacity="0.8"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 800);
b.track(400, 92, 16);
// tyre stacks, left (vehicle-parts stock)
const tyre = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#2b2f33"/><circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.94) + '" fill="none" stroke="#454d52" stroke-width="' + (r * 0.16) + '"/><circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.52) + '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3.4"/><circle cx="' + x + '" cy="' + y + '" r="' + (r * 0.2) + '" fill="#4c5a60"/>';
for (let i = 0; i < 4; i++) b.add(tyre(118, 640 + i * 56, 62));
for (let i = 0; i < 3; i++) b.add(tyre(196, 690 + i * 56, 52));
b.add(tyre(96, 932, 58));
// rim rack, right: posts + a row of shiny wheel rims
b.add('<rect x="612" y="586" width="12" height="330" fill="#5d3f1f"/><rect x="756" y="586" width="12" height="330" fill="#5d3f1f"/>');
for (let rI = 0; rI < 3; rI++) {
b.add('<rect x="606" y="' + (640 + rI * 96) + '" width="168" height="10" rx="4" fill="#5d3f1f"/>');
for (let cI = 0; cI < 3; cI++) {
const cx = 646 + cI * 48, cy = 616 + rI * 96;
b.add('<circle cx="' + cx + '" cy="' + cy + '" r="21" fill="#aeb9be" stroke="#66757c" stroke-width="4"/>');
for (let sI = 0; sI < 5; sI++) { const q = polar(cx, cy, 13, sI * Math.PI * 2 / 5 + 0.4); b.add('<path d="M' + cx + ' ' + cy + ' L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#66757c" stroke-width="4"/>'); }
b.add('<circle cx="' + cx + '" cy="' + cy + '" r="4.6" fill="#4c5a60"/>');
}
}
// GANTRY + HOIST + ENGINE BLOCK hero (centre)
b.add('<ellipse cx="400" cy="1052" rx="215" ry="28" fill="#3d2c16" opacity="0.3"/>');
b.add('<g stroke="#37474e" stroke-linecap="round"><path d="M238 1010 L262 556 M562 1010 L538 556" stroke-width="17"/><path d="M246 830 L554 830" stroke-width="10" opacity="0.85"/><path d="M250 660 L550 660" stroke-width="8" opacity="0.6"/><path d="M226 548 L574 548" stroke-width="19"/></g>');
for (const gx of [252, 548]) b.add('<rect x="' + (gx - 26) + '" y="1004" width="52" height="18" rx="6" fill="#26333a"/>');
// chain from beam to block (links)
for (let i = 0; i < 7; i++) b.add('<ellipse cx="400" cy="' + (566 + i * 17) + '" rx="7" ry="10" fill="none" stroke="#26333a" stroke-width="4.4"/>');
b.add('<rect x="376" y="668" width="48" height="26" rx="7" fill="' + iron + '" stroke="#1d292e" stroke-width="4"/>'); // hoist drum
// the engine block: chunky, rounded, teal with brass and steel
b.add('<g>');
const tealG = b.lin('aTeal', [[0, '#2b9aa4'], [0.55, TEAL_L], [1, TEAL]], 0.35);
b.add('<path d="M306 730 L494 730 L512 770 L512 918 Q512 946 484 946 L316 946 Q288 946 288 918 L288 770 Z" fill="' + tealG + '" stroke="' + TEAL_D + '" stroke-width="6"/>');
// cylinder head + rounded rocker cover
b.add('<path d="M318 730 L318 700 Q318 678 340 678 L460 678 Q482 678 482 700 L482 730 Z" fill="' + TEAL_D + '"/>');
b.add('<ellipse cx="400" cy="680" rx="66" ry="15" fill="' + TEAL_L + '" stroke="' + TEAL_D + '" stroke-width="4"/>');
for (let i = 0; i < 4; i++) b.add('<circle cx="' + (346 + i * 36) + '" cy="706" r="6" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.6"/>');
// round side covers + bolts
for (const cc of [[338, 838], [462, 838]]) {
b.add('<circle cx="' + cc[0] + '" cy="' + cc[1] + '" r="34" fill="' + TEAL_D + '" opacity="0.55"/><circle cx="' + cc[0] + '" cy="' + cc[1] + '" r="34" fill="none" stroke="' + TEAL_D + '" stroke-width="4"/>');
for (let i = 0; i < 6; i++) { const q = polar(cc[0], cc[1], 26, i * Math.PI / 3 + 0.3); b.add('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.4" fill="#0b3238"/>'); }
b.add('<circle cx="' + cc[0] + '" cy="' + cc[1] + '" r="9" fill="' + brass + '" stroke="#8f4f16" stroke-width="3"/>');
}
// front pulley wheel
b.add('<circle cx="400" cy="852" r="47" fill="#2c3438" stroke="#171d20" stroke-width="5"/>');
for (let i = 0; i < 6; i++) { const q = polar(400, 852, 37, i * Math.PI / 3 + 0.2); b.add('<path d="M400 852 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#7e8c93" stroke-width="7"/>'); }
b.add('<circle cx="400" cy="852" r="14" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/>');
// exhaust manifold curls, left side
for (let i = 0; i < 3; i++) b.add('<path d="M290 ' + (772 + i * 40) + ' q-34 6 -30 40" fill="none" stroke="#8a5a2e" stroke-width="13" stroke-linecap="round"/>');
// lifting eyes
b.add('<path d="M352 678 q6 -22 24 -22 M448 678 q-6 -22 -24 -22" fill="none" stroke="#26333a" stroke-width="7" stroke-linecap="round"/>');
b.add('</g>');
// flower crates from the Market half, foreground corners
const flowers = (x, y, w, h) => {
let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>';
s += '<path d="M' + x + ' ' + (y + h * 0.5) + ' L' + (x + w) + ' ' + (y + h * 0.5) + '" stroke="#5d3a1a" stroke-width="3.2" opacity="0.6"/>';
const cols = ['#e86a8a', '#f2a83e', '#d94f3d', '#9a5bb0', '#fff3d0'];
for (let i = 0; i < 9; i++) {
const fx = x + 16 + (i % 3) * (w - 32) / 2 + b.rr(-4, 4), fy = y - 4 - Math.floor(i / 3) * 7;
s += '<circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="' + b.rr(8, 12).toFixed(0) + '" fill="' + cols[i % 5] + '"/><circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="3.4" fill="#fff6df"/>';
s += '<path d="M' + fx.toFixed(0) + ' ' + (fy + 8) + ' L' + fx.toFixed(0) + ' ' + (y + 8) + '" stroke="#3e7d4c" stroke-width="3.4"/>';
}
return s;
};
b.add(flowers(28, 1058, 176, 96));
b.add(flowers(600, 1066, 172, 92));
// oil drum + loose gear/bolts
b.add('<path d="M512 1046 Q501 1090 512 1134 L560 1134 Q571 1090 560 1046 Z" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="4"/>');
for (const by of [1066, 1092, 1118]) b.add('<path d="M506 ' + by + ' L566 ' + by + '" stroke="' + TEAL_D + '" stroke-width="4.4"/>');
b.add('<path d="' + gearD(452, 1118, 24, 17.6, 8, 0.4) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/><circle cx="452" cy="1118" r="7.6" fill="#86643f" stroke="#8f4f16" stroke-width="2.8"/>');
for (const bt of [[238, 1126], [264, 1150], [488, 1158]]) b.add('<circle cx="' + bt[0] + '" cy="' + bt[1] + '" r="5.4" fill="#4c5a60"/><circle cx="' + bt[0] + '" cy="' + bt[1] + '" r="2.1" fill="#26333a"/>');
b.grass(24, (x, y) => x > 210 && x < 590 && y > 530 && y < 1070);
b.grain(540);
b.vignette();
return b.svg();
}

// ================================================================
// 311-320 · OLD TOWN GATE (L320) — the Old Bakery: a domed bread
// oven with a glowing mouth, loaf shelves, flour sacks, a cat on
// the warm ledge; the block's Ferry half leaves water at the foot.
// ================================================================
function scene311() {
const b = new Scene(311320, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const glow = b.rad('fire', [[0, '#fff3cf', 1], [0.55, '#ffb84d', 0.95], [1, '#e06a1e', 0.9]]);
b.sky('#ffedb8', '#fbc98a', '#f0a35e', 168, 208, 76, '#ffedb8');
// rooftops skyline with chimneys and smoke curls
b.add('<g fill="#9a6a44"><path d="M0 470 L0 386 L92 348 L196 386 L196 470 Z"/><path d="M560 470 L560 372 L676 330 L792 372 L792 470 Z"/></g>');
b.add('<g fill="#7d5636"><path d="M-8 392 L92 342 L204 392 L192 406 L92 360 L4 406 Z"/><path d="M552 378 L676 324 L800 378 L788 392 L676 342 L564 392 Z"/></g>');
for (const wx of [52, 128, 616, 716]) b.add('<rect x="' + wx + '" y="402" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
for (const ch of [[330, 356], [452, 336]]) {
b.add('<rect x="' + ch[0] + '" y="' + ch[1] + '" width="24" height="' + (470 - ch[1]) + '" fill="#9a6a44"/><rect x="' + (ch[0] - 4) + '" y="' + (ch[1] - 10) + '" width="32" height="13" rx="3" fill="#7d5636"/>');
for (let i = 0; i < 4; i++) b.add('<circle cx="' + (ch[0] + 14 + i * 5) + '" cy="' + (ch[1] - 26 - i * 19) + '" r="' + (6.6 + i * 2.6) + '" fill="#fff6e6" opacity="' + (0.5 - i * 0.06) + '"/>');
}
b.ground('#a8845c', '#93744c', '#77572f', ['#6b4f30', '#c2a878', '#a5875f', '#543e20'], 620);
b.cobbles(470, '#b08b5a', '#9a7748', '#6e4f30');
// bakery shopfront, left: awning, window with loaves, blank sign
b.add('<rect x="36" y="540" width="196" height="330" fill="#e8cf9e" stroke="' + INK + '" stroke-width="4"/>');
b.add('<path d="M24 540 L122 486 L244 540 L232 556 L122 504 L36 556 Z" fill="#a03e22"/>');
b.add('<path d="M36 586 L232 586 L218 636 L50 636 Z" fill="#c65a35"/>');
for (let i = 0; i < 6; i++) b.add('<path d="M' + (52 + i * 30) + ' 588 L' + (58 + i * 30) + ' 634" stroke="#fff3d0" stroke-width="7" opacity="0.75"/>');
b.add('<rect x="58" y="656" width="152" height="120" rx="6" fill="#f7e7c0" stroke="' + INK + '" stroke-width="3.6"/>');
for (let rI = 0; rI < 2; rI++) for (let cI = 0; cI < 3; cI++) {
const lx = 84 + cI * 46, ly = 692 + rI * 44;
b.add('<ellipse cx="' + lx + '" cy="' + ly + '" rx="19" ry="12" fill="#e0aa54"/><path d="M' + (lx - 9) + ' ' + (ly - 7) + ' l6 5 M' + lx + ' ' + (ly - 9) + ' l6 5 M' + (lx + 9) + ' ' + (ly - 7) + ' l6 5" stroke="#b57e2e" stroke-width="2.6" fill="none"/>');
}
b.add('<path d="M58 724 L210 724" stroke="#8a5a2e" stroke-width="5"/>');
b.add('<rect x="86" y="496" width="96" height="34" rx="8" fill="#f8efdb" stroke="' + INK + '" stroke-width="3.2"/>'); // blank hanging sign
b.add('<path d="M96 496 L96 470 M172 496 L172 470" stroke="' + INK + '" stroke-width="3.4"/>');
// THE OVEN hero (centre-right): stone dome, glowing mouth, ledge
b.add('<ellipse cx="478" cy="1006" rx="252" ry="30" fill="#3d2c16" opacity="0.3"/>');
b.add('<path d="M252 1000 L252 800 Q252 588 478 588 Q704 588 704 800 L704 1000 Z" fill="#b08b5a"/>');
// stone courses on the dome
for (let rI = 0; rI < 7; rI++) {
const y = 660 + rI * 48, wHalf = 226 - Math.abs(rI - 2.2) * 26;
for (let cI = 0; cI < 6; cI++) {
const x = 478 - wHalf + cI * (2 * wHalf / 6) + (rI % 2) * 16;
if (x > 478 + wHalf - 30) continue;
b.add('<rect x="' + x.toFixed(0) + '" y="' + y + '" width="' + (2 * wHalf / 6 - 5).toFixed(0) + '" height="40" rx="7" fill="' + (b.R() < 0.5 ? '#bd9868' : '#a37c4c') + '" opacity="0.85"/>');
}
}
b.add('<path d="M252 1000 L252 800 Q252 588 478 588 Q704 588 704 800 L704 1000" fill="none" stroke="#6e4f30" stroke-width="6"/>');
// chimney stack on the dome + smoke
b.add('<rect x="452" y="512" width="52" height="86" rx="8" fill="#9a6a44" stroke="#6e4f30" stroke-width="4"/>');
for (let i = 0; i < 6; i++) b.add('<circle cx="' + (478 + i * 8 + b.rr(-4, 4)) + '" cy="' + (486 - i * 26) + '" r="' + (10 + i * 3.6) + '" fill="#fffaf0" opacity="' + (0.62 - i * 0.07) + '"/>');
// glowing mouth + iron door swung open + firewood
b.add('<path d="M386 1000 L386 856 A92 84 0 0 1 570 856 L570 1000 Z" fill="#3a2410"/>');
b.add('<path d="M404 1000 L404 866 A74 66 0 0 1 552 866 L552 1000 Z" fill="' + glow + '"/>');
for (let i = 0; i < 5; i++) b.add('<path d="M' + (428 + i * 24) + ' 1000 q6 -34 14 -52 q10 20 8 52" fill="#e06a1e" opacity="0.85"/>');
b.add('<path d="M552 862 L616 838 L626 986 L560 1000 Z" fill="#37474e" stroke="#1d292e" stroke-width="4"/>'); // open door leaf
b.add('<circle cx="606" cy="918" r="7" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.6"/>');
for (let i = 0; i < 4; i++) b.add('<rect x="' + (300 + (i % 2) * 26) + '" y="' + (934 + Math.floor(i / 2) * 26) + '" width="74" height="20" rx="9" fill="#7d5027" stroke="#543e20" stroke-width="3" transform="rotate(' + (i % 2 ? -4 : 3) + ' 330 960)"/>');
// warm ledge with a resting peel (long paddle) + the cat asleep on top of the dome foot
b.add('<rect x="368" y="996" width="220" height="14" rx="6" fill="#8a5a2e"/>');
b.add('<path d="M600 950 L716 906" stroke="#8a5a2e" stroke-width="9" stroke-linecap="round"/><ellipse cx="724" cy="902" rx="26" ry="17" fill="#a9743f" stroke="#5d3a1a" stroke-width="3.4"/>');
b.add('<g fill="#e8e2d4"><ellipse cx="330" cy="986" rx="30" ry="13"/><circle cx="304" cy="978" r="12.5"/><path d="M295 970 L292 958 L303 965 Z"/><path d="M312 969 L316 958 L320 967 Z"/><path d="M358 990 Q376 986 372 972" fill="none" stroke="#e8e2d4" stroke-width="6.5" stroke-linecap="round"/></g>');
b.add('<path d="M298 978 Q303 981 308 978" fill="none" stroke="#5a5348" stroke-width="2.2" stroke-linecap="round"/>');
// loaf shelves, right of the oven
b.add('<rect x="716" y="640" width="10" height="330" fill="#5d3f1f"/><rect x="716" y="640" width="72" height="10" fill="#5d3f1f"/>');
for (let rI = 0; rI < 3; rI++) {
b.add('<rect x="700" y="' + (706 + rI * 92) + '" width="92" height="10" rx="4" fill="#5d3f1f"/>');
for (let cI = 0; cI < 2; cI++) {
const lx = 724 + cI * 40, ly = 692 + rI * 92;
b.add('<ellipse cx="' + lx + '" cy="' + ly + '" rx="17" ry="11" fill="#e0aa54"/><path d="M' + (lx - 8) + ' ' + (ly - 6) + ' l5 4 M' + lx + ' ' + (ly - 8) + ' l5 4" stroke="#b57e2e" stroke-width="2.4" fill="none"/>');
}
}
// flour sacks at the oven foot
for (const sk of [[238, 1040], [300, 1066], [648, 1052]]) {
b.add('<path d="M' + sk[0] + ' ' + sk[1] + ' q-8 -34 10 -44 q20 -8 34 4 q12 12 4 40 q-22 10 -46 0 Z" fill="#f3e9d2" stroke="#cbb894" stroke-width="3.4"/>');
b.add('<path d="M' + (sk[0] + 6) + ' ' + (sk[1] - 40) + ' q14 8 28 0" stroke="#cbb894" stroke-width="3" fill="none"/>');
}
b.lantern(258, 566, 1, brass);
b.lantern(706, 566, 1, brass);
// Ferry half: water at the foot with the tiny boat
b.water(1088, '#2e6f79', '#57a7b0', 400);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 321-330 · SPLITWORKS GATE (L330) — the Night Depot: a moonlit
// carriage shed, a sleeping train in the open arch, spare
// wheelsets on the siding, lanterns glowing in the dark.
// ================================================================
function scene321() {
const b = new Scene(321330, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const teal = b.lin('teal', [[0, '#2b9aa4'], [0.55, TEAL_L], [1, TEAL]], 0.35);
b.nightSky('#232c52', '#37406e', '#5a5480', 640, 150);
// shed skyline: long roof, water tower silhouette, chimney
b.add('<g fill="#2c3350"><path d="M0 478 L0 360 L400 300 L800 360 L800 478 Z"/></g>');
b.add('<path d="M-10 366 L400 292 L810 366 L796 384 L400 314 L4 384 Z" fill="#1e2440"/>');
b.add('<g stroke="#1e2440" stroke-width="7" stroke-linecap="round"><path d="M96 478 L112 386"/><path d="M176 478 L160 386"/><path d="M120 478 L132 386"/><path d="M164 478 L152 386"/></g>');
b.add('<path d="M84 386 L84 340 Q84 326 100 326 L172 326 Q188 326 188 340 L188 386 Q136 396 84 386 Z" fill="#2c3350"/>');
b.add('<circle cx="136" cy="356" r="9" fill="#ffe9ae" opacity="0.9"/>');
b.add('<rect x="700" y="356" width="22" height="122" fill="#2c3350"/>');
b.ground('#5d5148', '#4c4238', '#38302a', ['#2e2822', '#7a6a52', '#96835f', '#211c16'], 760);
b.track(400, 92, 16, [400, 474], '#8d9aa0', '#4a3a28', '#5d4a32');
b.track(66, 60, 12, [400, 474], '#8d9aa0', '#4a3a28', '#5d4a32');
// shed face with three arches; the centre arch is open, train asleep inside
b.add('<rect x="150" y="478" width="500" height="300" fill="#3a4266"/>');
b.bricks(150, 478, 500, 300, 25, 10, ['#454e75', '#3d4568', '#4d5680'], '#232842');
for (const ax of [212, 588]) {
b.add('<path d="M' + (ax - 44) + ' 778 L' + (ax - 44) + ' 620 A44 40 0 0 1 ' + (ax + 44) + ' 620 L' + (ax + 44) + ' 778 Z" fill="#ffe9ae" opacity="0.92"/>');
b.add('<path d="M' + ax + ' 580 L' + ax + ' 778 M' + (ax - 44) + ' 660 L' + (ax + 44) + ' 660" stroke="#3a4266" stroke-width="5"/>');
}
b.add('<path d="M400 778 L400 566 A86 78 0 0 1 486 644 L486 778 Z" fill="#141a2e"/>'); // right half of centre arch (door leaf)
b.add('<path d="M314 778 L314 644 A86 78 0 0 1 400 566 L400 778 Z" fill="#1a2138"/>');
// the sleeping train inside: rounded nose, one lit window, sleep bubbles
b.add('<g>');
b.add('<path d="M322 778 L322 668 Q322 620 372 616 L428 616 Q470 620 474 660 L474 778 Z" fill="' + teal + '" stroke="' + TEAL_D + '" stroke-width="5"/>');
b.add('<rect x="342" y="640" width="52" height="40" rx="9" fill="#ffe9ae"/>');
b.add('<rect x="410" y="640" width="40" height="40" rx="9" fill="#8fb6ba" opacity="0.5"/>');
b.add('<circle cx="368" cy="716" r="14" fill="#ffd98a" opacity="0.35"/><circle cx="368" cy="716" r="8" fill="#ffe9ae"/>');
b.add('<circle cx="446" cy="716" r="8" fill="#5a7a80"/>');
b.add('<rect x="330" y="752" width="140" height="14" rx="6" fill="#a03e22"/>');
for (let i = 0; i < 4; i++) b.add('<circle cx="' + (452 + i * 13) + '" cy="' + (586 - i * 21) + '" r="' + (4.6 + i * 2.2) + '" fill="#dfe9f5" opacity="' + (0.75 - i * 0.13) + '"/>');
b.add('</g>');
// shed roof sign board (blank) + hanging lanterns along the face
b.add('<rect x="316" y="500" width="168" height="36" rx="9" fill="#f8efdb" opacity="0.92"/>');
b.add('<circle cx="400" cy="518" r="11" fill="#e8a33d"/><circle cx="404.5" cy="514" r="8.6" fill="#f8efdb"/>');
b.add('<circle cx="332" cy="518" r="2.8" fill="#8a6a42"/><circle cx="468" cy="518" r="2.8" fill="#8a6a42"/>');
b.lantern(196, 540, 0.95, brass); b.lantern(604, 540, 0.95, brass); b.lantern(400, 540, 0.8, brass);
// spare wheelsets (bogies) on the left siding
for (const wx of [86, 168]) {
b.add('<circle cx="' + wx + '" cy="912" r="42" fill="#23282c" stroke="#10141a" stroke-width="5"/>');
for (let i = 0; i < 6; i++) { const q = polar(wx, 912, 32, i * Math.PI / 3 + 0.3); b.add('<path d="M' + wx + ' 912 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#66757c" stroke-width="6"/>'); }
b.add('<circle cx="' + wx + '" cy="912" r="11" fill="#4c5a60"/>');
}
b.add('<path d="M44 884 L210 884" stroke="#66757c" stroke-width="7" stroke-linecap="round"/>');
b.add('<rect x="52" y="966" width="150" height="16" rx="6" fill="#37474e"/>');
// stacked spare wheels, right
for (let i = 0; i < 3; i++) b.add('<circle cx="690" cy="' + (872 + i * 44) + '" r="40" fill="#23282c"/><circle cx="690" cy="' + (872 + i * 44) + '" r="24" fill="none" stroke="#454d52" stroke-width="6"/><circle cx="690" cy="' + (872 + i * 44) + '" r="10" fill="#4c5a60"/>');
// crates + a dozing cat on a bench, lower right
b.add('<rect x="540" y="1006" width="212" height="14" rx="6" fill="#5d3f1f"/><rect x="556" y="1020" width="12" height="34" fill="#5d3f1f"/><rect x="724" y="1020" width="12" height="34" fill="#5d3f1f"/>');
b.add('<g fill="#33565e"><ellipse cx="646" cy="998" rx="31" ry="13"/><circle cx="619" cy="990" r="12.5"/><path d="M610 982 L607 970 L618 977 Z"/><path d="M627 981 L631 970 L635 979 Z"/><path d="M675 1002 Q693 998 689 984" fill="none" stroke="#33565e" stroke-width="6.5" stroke-linecap="round"/></g>');
// flower crates from the Market half, moonlit, foreground left
b.add('<rect x="36" y="1058" width="168" height="90" rx="6" fill="#6e4f30" stroke="#46300f" stroke-width="4"/>');
const cols = ['#e86a8a', '#f2a83e', '#c9a0e8', '#fff3d0'];
for (let i = 0; i < 8; i++) { const fx = 58 + (i % 4) * 40, fy = 1052 - Math.floor(i / 4) * 8; b.add('<circle cx="' + fx + '" cy="' + fy + '" r="10" fill="' + cols[i % 4] + '" opacity="0.9"/><circle cx="' + fx + '" cy="' + fy + '" r="3.2" fill="#fff6df"/>'); }
b.lantern(120, 1010, 1.05, brass);
b.grain(480);
b.vignette();
return b.svg();
}

// ================================================================
// 331-340 · OLD TOWN GATE (L340) — the Great Cauldron: a huge
// stew pot over a fire ring in the square, a long trestle table,
// vegetable crates; Ferry water at the foot.
// ================================================================
function scene331() {
const b = new Scene(331340, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const iron = b.lin('iron', [[0, '#5d6d74'], [0.55, '#43545c'], [1, '#2e3d44']], 0.3);
const fire = b.rad('fire', [[0, '#fff3cf', 1], [0.55, '#ffb84d', 0.95], [1, '#e06a1e', 0.85]]);
b.sky('#ffe3ae', '#f9bc72', '#ee9a48', 400, 216, 88, '#ffedb8');
// rooftops + a clockless tower silhouette (blank round face)
b.add('<g fill="#9a6a44"><path d="M0 470 L0 392 L104 352 L214 392 L214 470 Z"/><path d="M586 470 L586 386 L690 348 L800 386 L800 470 Z"/></g>');
b.add('<rect x="352" y="330" width="96" height="140" fill="#9a6a44"/><path d="M340 334 L400 292 L460 334 L448 348 L400 312 L352 348 Z" fill="#7d5636"/>');
b.add('<circle cx="400" cy="392" r="26" fill="#f8efdb" stroke="#7d5636" stroke-width="5"/><path d="M400 392 L400 374 M400 392 L412 400" stroke="#7d5636" stroke-width="4.4" stroke-linecap="round"/>');
for (const wx of [58, 142, 640, 726]) b.add('<rect x="' + wx + '" y="408" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.ground('#a8845c', '#93744c', '#77572f', ['#6b4f30', '#c2a878', '#a5875f', '#543e20'], 600);
b.cobbles(470, '#b08b5a', '#9a7748', '#6e4f30');
// bunting + lantern strings across the square
for (const sw of [[30, 520, 400, 574], [400, 574, 770, 520]]) {
b.add('<path d="M' + sw[0] + ' ' + sw[1] + ' Q' + ((sw[0] + sw[2]) / 2) + ' ' + (sw[3] + 34) + ' ' + sw[2] + ' ' + sw[3] + '" fill="none" stroke="#5d3f1f" stroke-width="3"/>');
const cols = ['#d94f3d', '#f2a83e', '#39d353', '#57a7b0', '#e86a8a'];
for (let i = 1; i < 8; i++) {
const t = i / 8, x = sw[0] + (sw[2] - sw[0]) * t, y = sw[1] + (sw[3] - sw[1]) * t + Math.sin(t * Math.PI) * 26;
b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l10 4 l-4 17 l-12 -8 Z" fill="' + cols[i % 5] + '"/>');
}
}
// long trestle table, left, with bowls and a bread basket
b.add('<g>');
b.add('<path d="M36 880 L300 880 L284 906 L52 906 Z" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>');
for (const tx of [70, 258]) b.add('<path d="M' + tx + ' 906 L' + (tx + 12) + ' 972 M' + (tx + 24) + ' 906 L' + tx + ' 972" stroke="#5d3a1a" stroke-width="7"/>');
for (let i = 0; i < 4; i++) {
const bx = 76 + i * 56;
b.add('<path d="M' + bx + ' 880 a24 13 0 0 1 48 0 Z" fill="' + (i % 2 ? '#57a7b0' : '#d94f3d') + '"/><ellipse cx="' + (bx + 24) + '" cy="880" rx="24" ry="6" fill="#fff3d0" opacity="0.75"/>');
}
b.add('<ellipse cx="252" cy="866" rx="30" ry="13" fill="#a9743f" stroke="#5d3a1a" stroke-width="3.4"/>');
for (let i = 0; i < 3; i++) b.add('<ellipse cx="' + (238 + i * 15) + '" cy="858" rx="11" ry="7" fill="#e0aa54"/>');
b.add('</g>');
// vegetable crates, right: carrots and cabbages
const veg = (x, y, kind) => {
let s = '<rect x="' + x + '" y="' + y + '" width="128" height="80" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>';
s += '<path d="M' + x + ' ' + (y + 40) + ' L' + (x + 128) + ' ' + (y + 40) + '" stroke="#5d3a1a" stroke-width="3.2" opacity="0.6"/>';
if (kind === 'carrot') for (let i = 0; i < 5; i++) { const cx = x + 18 + i * 24; s += '<path d="M' + cx + ' ' + (y - 2) + ' L' + (cx + 7) + ' ' + (y + 26) + ' L' + (cx + 13) + ' ' + (y - 2) + ' Z" fill="#e8792e"/><path d="M' + (cx + 6) + ' ' + (y - 4) + ' q-4 -12 -10 -14 M' + (cx + 7) + ' ' + (y - 4) + ' q2 -13 8 -15" stroke="#3e7d4c" stroke-width="3.4" fill="none"/>'; }
else for (let i = 0; i < 4; i++) { const cx = x + 20 + i * 30; s += '<circle cx="' + cx + '" cy="' + (y - 2) + '" r="14" fill="#7fae56"/><circle cx="' + cx + '" cy="' + (y - 2) + '" r="8.6" fill="#a8cc7e"/>'; }
return s;
};
b.add(veg(560, 902, 'carrot'));
b.add(veg(600, 820, 'cabbage'));
b.add('<rect x="516" y="946" width="52" height="66" rx="9" fill="#8a5a2e" stroke="#543e20" stroke-width="3.6"/>'); // stool barrel
// THE CAULDRON hero (centre): stone fire ring, iron pot, steam
b.add('<ellipse cx="400" cy="1030" rx="230" ry="30" fill="#3d2c16" opacity="0.3"/>');
for (let i = 0; i < 9; i++) { const q = polar(400, 986, 168, Math.PI * (0.08 + i * 0.105)); b.add('<ellipse cx="' + q[0].toFixed(0) + '" cy="' + (986 + (q[1] - 986) * 0.24).toFixed(0) + '" rx="34" ry="19" fill="#8d8578" stroke="#5d564a" stroke-width="3.4"/>'); }
b.add('<ellipse cx="400" cy="984" rx="150" ry="26" fill="' + fire + '" opacity="0.9"/>');
for (let i = 0; i < 6; i++) b.add('<path d="M' + (322 + i * 27) + ' 992 q5 -30 13 -44 q9 18 7 44" fill="#e06a1e" opacity="0.9"/>');
for (let i = 0; i < 4; i++) b.add('<rect x="' + (330 + i * 40) + '" y="972" width="66" height="17" rx="8" fill="#7d5027" stroke="#543e20" stroke-width="3" transform="rotate(' + (i % 2 ? -5 : 4) + ' 400 980)"/>');
// pot body: big rounded belly, rim, stew surface with veg, handles, legs
b.add('<path d="M252 800 Q252 968 400 968 Q548 968 548 800 Q548 764 512 758 L288 758 Q252 764 252 800 Z" fill="' + iron + '" stroke="#1d292e" stroke-width="6"/>');
b.add('<path d="M252 812 Q258 900 316 940" fill="none" stroke="#8d9aa0" stroke-width="9" opacity="0.35" stroke-linecap="round"/>');
b.add('<ellipse cx="400" cy="760" rx="150" ry="30" fill="#26333a"/>');
b.add('<ellipse cx="400" cy="756" rx="138" ry="25" fill="#c96a2e"/>');
for (let i = 0; i < 12; i++) { const q = polar(400, 756, b.rr(46, 118), b.rr(0, 6.28)); b.add('<circle cx="' + q[0].toFixed(0) + '" cy="' + (756 + (q[1] - 756) * 0.24).toFixed(0) + '" r="' + b.rr(5, 10).toFixed(0) + '" fill="' + (i % 3 ? '#e8a13a' : '#7fae56') + '"/>'); }
for (const hx of [238, 562]) b.add('<path d="M' + hx + ' 800 q' + (hx < 400 ? -26 : 26) + ' -6 ' + (hx < 400 ? -8 : 8) + ' -34" fill="none" stroke="#1d292e" stroke-width="11" stroke-linecap="round"/>');
// the great ladle resting across the rim
b.add('<path d="M486 742 L612 622" stroke="#8a5a2e" stroke-width="11" stroke-linecap="round"/>');
b.add('<path d="M612 622 a26 20 0 1 1 -12 34 a26 20 0 1 1 12 -34" fill="#7e8c93" stroke="#4c5a60" stroke-width="3.6"/>');
// steam curls (soft irregular puffs)
{
const puffs = [[352, 690, 20, .6], [388, 650, 27, .55], [356, 606, 24, .48], [398, 566, 32, .42], [362, 520, 27, .35], [410, 486, 30, .28], [448, 664, 18, .5], [470, 622, 22, .4]];
for (const p of puffs) b.add('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="#fffaf0" opacity="' + p[3] + '"/>');
}
// a goose watching the pot, lower left of the hero
b.add('<g><ellipse cx="196" cy="1014" rx="30" ry="19" fill="#f4efe2"/><path d="M218 1004 q16 -26 8 -40" fill="none" stroke="#f4efe2" stroke-width="11" stroke-linecap="round"/><circle cx="228" cy="962" r="10.6" fill="#f4efe2"/><path d="M237 960 l14 4 l-13 6 Z" fill="#e8792e"/><circle cx="231" cy="959" r="1.9" fill="#26333a"/><path d="M182 1032 l-3 10 M206 1032 l3 10" stroke="#e8792e" stroke-width="3.4"/></g>');
b.lantern(66, 660, 1, brass); b.lantern(734, 660, 1, brass);
b.water(1092, '#2e6f79', '#57a7b0', 168);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 341-350 · SPLITWORKS GATE (L350) — the Diesel Shunter: a round,
// friendly front-on diesel with a parts wagon, spring shelves;
// flower crates from the Market half in the foreground.
// ================================================================
function scene341() {
const b = new Scene(341350, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const rust = b.lin('rust', [[0, '#d9754a'], [0.55, '#c65a35'], [1, '#a03e22']], 0.3);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 176, 214, 80, '#ffedb8');
// depot skyline: long shed, signal post, chimney
b.add('<g fill="#8a6238"><path d="M470 478 L470 368 L640 322 L800 368 L800 478 Z"/><path d="M458 374 L640 318 L812 374 L800 390 L640 340 L482 390 Z" fill="#75512c"/></g>');
b.add('<path d="M560 478 L560 416 A34 30 0 0 1 628 416 L628 478 Z" fill="#46300f" opacity="0.9"/>');
for (const wx of [676, 736]) b.add('<rect x="' + wx + '" y="402" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.add('<rect x="66" y="330" width="24" height="148" fill="#8a6238"/><rect x="62" y="320" width="32" height="14" rx="3" fill="#75512c"/>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (82 + i * 6) + '" cy="' + (292 - i * 18) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.48 - i * 0.05) + '"/>');
b.add('<rect x="300" y="356" width="10" height="122" fill="#75512c"/><circle cx="305" cy="344" r="13" fill="#e5484d" stroke="#75512c" stroke-width="4"/><circle cx="305" cy="344" r="5" fill="#ffb3b5"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 800);
b.track(400, 96, 17); b.track(70, 62, 13);
// parts wagon, left: open wagon stacked with wheelsets and axles
b.add('<g>');
b.add('<path d="M30 690 L238 690 L252 800 L44 800 Z" fill="' + wood + '" stroke="#5d3a1a" stroke-width="5"/>');
for (let i = 0; i < 4; i++) b.add('<path d="M40 ' + (716 + i * 22) + ' L244 ' + (716 + i * 22) + '" stroke="#5d3a1a" stroke-width="3.4" opacity="0.55"/>');
for (const wx of [86, 176]) {
b.add('<circle cx="' + wx + '" cy="668" r="34" fill="#2c3438" stroke="#171d20" stroke-width="4.6"/>');
for (let i = 0; i < 6; i++) { const q = polar(wx, 668, 25, i * Math.PI / 3 + 0.3); b.add('<path d="M' + wx + ' 668 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#7e8c93" stroke-width="5.6"/>'); }
b.add('<circle cx="' + wx + '" cy="668" r="9.6" fill="#66757c"/>');
}
b.add('<path d="M84 668 L178 668" stroke="#66757c" stroke-width="9"/>');
b.add('<circle cx="70" cy="818" r="24" fill="#33393d"/><circle cx="196" cy="818" r="24" fill="#33393d"/>');
b.add('</g>');
// spring + parts shelves, right
b.add('<rect x="596" y="560" width="11" height="330" fill="#5d3f1f"/><rect x="772" y="560" width="11" height="330" fill="#5d3f1f"/>');
for (let rI = 0; rI < 3; rI++) {
b.add('<rect x="590" y="' + (636 + rI * 92) + '" width="200" height="10" rx="4" fill="#5d3f1f"/>');
// coil springs
for (let cI = 0; cI < 3; cI++) {
const sx = 624 + cI * 58, sy = 596 + rI * 92;
let coil = '';
for (let k = 0; k < 5; k++) coil += '<path d="M' + (sx - 13) + ' ' + (sy + k * 8) + ' L' + (sx + 13) + ' ' + (sy + k * 8 + 4) + '" stroke="#66757c" stroke-width="4.4"/>';
b.add(coil);
}
b.add('<rect x="742" y="' + (600 + rI * 92) + '" width="34" height="26" rx="5" fill="' + brass + '" stroke="#8f4f16" stroke-width="3"/>');
}
// THE SHUNTER hero (front view, centre): round coral diesel
b.add('<ellipse cx="400" cy="1010" rx="225" ry="30" fill="#3d2c16" opacity="0.3"/>');
// exhaust puffs
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (472 + i * 10) + '" cy="' + (486 - i * 26) + '" r="' + (9 + i * 3.4) + '" fill="#fffaf0" opacity="' + (0.6 - i * 0.08) + '"/>');
b.add('<rect x="452" y="492" width="30" height="42" rx="7" fill="#37474e"/>'); // exhaust stack
// bonnet + cab body, one rounded shell
b.add('<path d="M286 980 L286 668 Q286 636 318 632 L336 632 L336 560 Q336 524 372 524 L428 524 Q464 524 464 560 L464 632 L482 632 Q514 636 514 668 L514 980 Z" fill="' + rust + '" stroke="#6e2a14" stroke-width="6"/>');
b.add('<path d="M286 700 L514 700" stroke="#6e2a14" stroke-width="4" opacity="0.5"/>');
b.add('<rect x="286" y="742" width="228" height="20" fill="#fff3d0" opacity="0.85"/>'); // cream stripe
// cab windows (two round-corner panes with sky shine)
for (const wx of [352, 448]) {
b.add('<rect x="' + (wx - 34) + '" y="548" width="68" height="66" rx="16" fill="#bfe6ea" stroke="#6e2a14" stroke-width="5"/>');
b.add('<path d="M' + (wx - 24) + ' 606 L' + (wx + 6) + ' 556" stroke="#ffffff" stroke-width="8" opacity="0.65" stroke-linecap="round"/>');
}
b.add('<rect x="392" y="548" width="16" height="66" fill="#6e2a14"/>'); // centre pillar
// round headlamps + grille
for (const lx of [322, 478]) {
b.add('<circle cx="' + lx + '" cy="676" r="27" fill="#ffd98a" opacity="0.3"/>');
b.add('<circle cx="' + lx + '" cy="676" r="19" fill="' + brass + '" stroke="#8f4f16" stroke-width="4"/>');
b.add('<circle cx="' + lx + '" cy="676" r="10" fill="#fff3cf"/>');
}
for (let i = 0; i < 5; i++) b.add('<rect x="368" y="' + (648 + i * 15) + '" width="64" height="8" rx="4" fill="#6e2a14" opacity="0.75"/>');
// blank plate
b.add('<rect x="368" y="788" width="64" height="38" rx="7" fill="' + CREAM + '" stroke="#6e2a14" stroke-width="3.4" opacity="0.95"/>');
// lower skirt, buffers, coupling
b.add('<rect x="272" y="918" width="256" height="26" rx="7" fill="#37474e" stroke="#1d292e" stroke-width="4"/>');
b.add('<rect x="284" y="944" width="232" height="38" rx="8" fill="#26333a"/>');
for (const bx of [318, 482]) { b.add('<rect x="' + (bx - 15) + '" y="950" width="30" height="22" rx="5" fill="#26333a"/><circle cx="' + bx + '" cy="961" r="14.6" fill="#8d9aa0" stroke="#26333a" stroke-width="3.6"/><circle cx="' + (bx - 4) + '" cy="956" r="4.6" fill="#e8f0f2"/>'); }
b.add('<path d="M386 982 L414 982 L408 1006 L392 1006 Z" fill="#37474e"/>');
for (const wx of [300, 500]) { b.add('<circle cx="' + wx + '" cy="992" r="34" fill="#2c3438" stroke="#171d20" stroke-width="4.6"/><circle cx="' + wx + '" cy="992" r="10" fill="#66757c"/>'); }
// side handrails
for (const hx of [296, 504]) b.add('<path d="M' + hx + ' 716 L' + hx + ' 880" stroke="#d7e3e8" stroke-width="5" stroke-linecap="round" opacity="0.85"/>');
// flower crates (Market half) + loose gear, foreground
const flowers = (x, y, w, h) => {
let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>';
const cols = ['#e86a8a', '#f2a83e', '#d94f3d', '#9a5bb0', '#fff3d0'];
for (let i = 0; i < 9; i++) { const fx = x + 16 + (i % 3) * (w - 32) / 2 + b.rr(-4, 4), fy = y - 4 - Math.floor(i / 3) * 7; s += '<circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="' + b.rr(8, 12).toFixed(0) + '" fill="' + cols[i % 5] + '"/><circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="3.4" fill="#fff6df"/><path d="M' + fx.toFixed(0) + ' ' + (fy + 8) + ' L' + fx.toFixed(0) + ' ' + (y + 8) + '" stroke="#3e7d4c" stroke-width="3.4"/>'; }
return s;
};
b.add(flowers(36, 1070, 168, 92));
b.add(flowers(612, 1078, 160, 88));
b.add('<path d="' + gearD(486, 1120, 25, 18.4, 8, 0.9) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/><circle cx="486" cy="1120" r="8" fill="#86643f" stroke="#8f4f16" stroke-width="2.8"/>');
b.grass(22, (x, y) => x > 250 && x < 560 && y > 500 && y < 1040);
b.grain(540);
b.vignette();
return b.svg();
}

// ================================================================
// 351-360 · OLD TOWN GATE (L360) — the Watermill: a stone mill
// with a great turning wheel in a stream, ducks, flour sacks;
// the block opens on the Ferry shore, so water runs through it.
// ================================================================
function scene351() {
const b = new Scene(351360, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffedb8', '#fcd49a', '#f2b06a', 648, 200, 78, '#ffedb8');
// soft hills + a far cottage
b.add('<path d="M0 470 Q140 380 320 442 Q520 372 800 448 L800 480 L0 480 Z" fill="#7fae56" opacity="0.55"/>');
b.add('<g fill="#9a6a44"><rect x="596" y="404" width="86" height="52"/><path d="M588 408 L639 380 L690 408 L682 418 L639 392 L596 418 Z" fill="#7d5636"/></g>');
b.add('<rect x="626" y="420" width="16" height="20" rx="2" fill="#ffe9ae" opacity="0.9"/>');
// leafy trees flanking
const tree = (x, y, sc) => {
let s = '<path d="M' + x + ' ' + y + ' L' + (x + 4 * sc) + ' ' + (y - 66 * sc) + '" stroke="#6e4f30" stroke-width="' + (11 * sc) + '" stroke-linecap="round"/>';
const blobs = [[0, -96, 52], [-38, -74, 38], [38, -78, 40], [-14, -116, 40], [20, -118, 36]];
for (const q of blobs) s += '<circle cx="' + (x + q[0] * sc) + '" cy="' + (y + q[1] * sc) + '" r="' + (q[2] * sc) + '" fill="' + (b.R() < 0.5 ? '#5d9c48' : '#6fae56') + '"/>';
s += '<circle cx="' + (x - 10 * sc) + '" cy="' + (y - 104 * sc) + '" r="' + (20 * sc) + '" fill="#86c168" opacity="0.8"/>';
return s;
};
b.add(tree(86, 560, 1.15)); b.add(tree(722, 548, 1.0));
b.ground('#8fae5e', '#7d9c4e', '#5f7d3a', ['#4c6b2e', '#a8cc7e', '#86a860', '#3e5a24'], 560);
// the mill race: a channel leading to the wheel, drawn over the grass
b.add('<path d="M0 900 L252 900 L252 1200 L0 1200 Z" fill="#57a7b0"/>');
b.add('<path d="M252 884 L252 1200" stroke="#c2a878" stroke-width="14"/>');
for (let i = 0; i < 22; i++) { const x = b.rr(12, 236), y = b.rr(916, 1184), w = b.rr(16, 46); b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -6 ' + w.toFixed(0) + ' 0" stroke="#bfe6ea" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.55"/>'); }
// THE MILL (centre): stone walls, steep roof, glowing windows
b.add('<ellipse cx="478" cy="906" rx="250" ry="28" fill="#3d2c16" opacity="0.26"/>');
b.bricks(300, 560, 356, 330, 26, 8, ['#b09a78', '#a38c66', '#bfa87f'], '#6e5a3c');
b.add('<path d="M282 566 L478 452 L674 566 L656 586 L478 478 L300 586 Z" fill="#7d4030"/>');
b.add('<path d="M310 566 L478 466 L646 566" fill="none" stroke="#5f2c1e" stroke-width="7"/>');
b.add('<rect x="452" y="470" width="52" height="60" rx="7" fill="#9a6a44" stroke="#6e4f30" stroke-width="4"/>'); // chimney
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (480 + i * 7) + '" cy="' + (444 - i * 24) + '" r="' + (8 + i * 3) + '" fill="#fffaf0" opacity="' + (0.58 - i * 0.07) + '"/>');
for (const wx of [344, 560]) { b.add('<rect x="' + wx + '" y="612" width="44" height="56" rx="7" fill="#ffe9ae" stroke="#6e5a3c" stroke-width="4"/><path d="M' + (wx + 22) + ' 612 L' + (wx + 22) + ' 668 M' + wx + ' 640 L' + (wx + 44) + ' 640" stroke="#6e5a3c" stroke-width="3.6"/>'); }
b.add('<rect x="560" y="740" width="52" height="66" rx="7" fill="#f7e7c0" stroke="#6e5a3c" stroke-width="4"/>');
// door + step + sacks on the dock side
b.add('<path d="M330 890 L330 776 A34 30 0 0 1 398 776 L398 890 Z" fill="#5d3f1f"/>');
b.add('<circle cx="388" cy="836" r="4" fill="' + brass + '"/>');
b.add('<rect x="318" y="890" width="92" height="12" rx="5" fill="#8a5a2e"/>');
// THE WHEEL hero (centre-left of the mill, over the race): rim, spokes, paddles
b.add('<g>');
b.add('<circle cx="478" cy="880" r="128" fill="none" stroke="#5d3a1a" stroke-width="17"/>');
b.add('<circle cx="478" cy="880" r="96" fill="none" stroke="#7d5027" stroke-width="9"/>');
for (let i = 0; i < 12; i++) { const q = polar(478, 880, 122, i * Math.PI / 6); b.add('<path d="M478 880 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#7d5027" stroke-width="10"/>'); }
for (let i = 0; i < 12; i++) { const q = polar(478, 880, 133, i * Math.PI / 6 + 0.13); b.add('<rect x="' + (q[0] - 17).toFixed(1) + '" y="' + (q[1] - 8).toFixed(1) + '" width="34" height="16" rx="4" fill="#a9743f" stroke="#5d3a1a" stroke-width="3" transform="rotate(' + (i * 30 + 8) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')"/>'); }
b.add('<circle cx="478" cy="880" r="27" fill="' + wood + '" stroke="#5d3a1a" stroke-width="5"/><circle cx="478" cy="880" r="10" fill="#4c5a60"/>');
// water spilling under the wheel + foam
b.add('<path d="M352 986 Q478 950 604 986 L604 1014 Q478 982 352 1014 Z" fill="#bfe6ea" opacity="0.75"/>');
for (let i = 0; i < 16; i++) b.add('<circle cx="' + b.rr(366, 590).toFixed(0) + '" cy="' + b.rr(972, 1010).toFixed(0) + '" r="' + b.rr(2.4, 6).toFixed(1) + '" fill="#ffffff" opacity="' + b.rr(0.4, 0.8).toFixed(2) + '"/>');
b.add('</g>');
// millstones leaning by the door + flour sacks on a cart
b.add('<circle cx="676" cy="872" r="40" fill="#a8a094" stroke="#6e675a" stroke-width="4.4"/><circle cx="676" cy="872" r="9" fill="#6e675a"/><path d="M646 846 Q676 862 706 846" stroke="#6e675a" stroke-width="3" fill="none" opacity="0.7"/>');
b.add('<circle cx="716" cy="884" r="30" fill="#989084" stroke="#6e675a" stroke-width="4"/>');
b.add('<rect x="252" y="1052" width="190" height="16" rx="6" fill="#5d3f1f"/>');
for (const wx of [286, 408]) b.add('<circle cx="' + wx + '" cy="1096" r="26" fill="#2c3438"/><circle cx="' + wx + '" cy="1096" r="9" fill="#66757c"/>');
b.add('<path d="M262 1052 L286 990 L408 990 L432 1052 Z" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>');
for (const sk of [[292, 1006], [348, 998]]) b.add('<path d="M' + sk[0] + ' ' + sk[1] + ' q-7 -30 9 -38 q17 -7 29 3 q10 10 3 34 q-19 9 -39 0 Z" fill="#f3e9d2" stroke="#cbb894" stroke-width="3.2"/>');
// ducks on the stream (faces allowed: animals)
const duck = (x, y, sc) => '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')"><ellipse cx="0" cy="0" rx="26" ry="15" fill="#f4efe2"/><path d="M18 -6 q14 -20 6 -32" fill="none" stroke="#f4efe2" stroke-width="10" stroke-linecap="round"/><circle cx="26" cy="-38" r="10" fill="#f4efe2"/><path d="M35 -39 l13 3 l-12 6 Z" fill="#e8792e"/><circle cx="29" cy="-40" r="1.8" fill="#26333a"/><path d="M-24 -2 q-10 -8 -6 -16" fill="none" stroke="#e2dcc8" stroke-width="5" stroke-linecap="round"/></g>';
b.add(duck(120, 1010, 1)); b.add(duck(176, 1064, 0.78)); b.add(duck(84, 1120, 0.9));
// flowers along the bank + a lantern by the door
for (let i = 0; i < 10; i++) { const fx = b.rr(268, 760), fy = b.rr(1030, 1170); if (fx > 320 && fx < 640 && fy < 1090) continue; b.add('<circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="' + b.rr(5, 9).toFixed(0) + '" fill="' + (i % 2 ? '#e86a8a' : '#f2a83e') + '"/><path d="M' + fx.toFixed(0) + ' ' + (fy + 6) + ' L' + fx.toFixed(0) + ' ' + (fy + 18) + '" stroke="#3e7d4c" stroke-width="3"/>'); }
b.lantern(428, 760, 0.95, brass);
b.grass(20, (x, y) => (x > 280 && x < 690 && y > 540 && y < 1030) || x < 260);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 361-370 · SPLITWORKS GATE (L370) — the Container Yard: a reach
// stacker lifting a bright box between container canyon walls.
// ================================================================
function scene361() {
const b = new Scene(361370, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 400, 210, 84, '#ffedb8');
// far gantry crane silhouette spanning the yard
b.add('<g stroke="#75512c" stroke-width="9" stroke-linecap="round" fill="none"><path d="M60 478 L84 330 M740 478 L716 330 M84 330 L716 330 M84 330 L150 478 M716 330 L650 478"/></g>');
b.add('<rect x="368" y="312" width="64" height="26" rx="5" fill="#75512c"/>');
b.add('<path d="M400 338 L400 372" stroke="#75512c" stroke-width="5"/>');
b.ground('#9a8a72', '#887a60', '#6e604a', ['#5d5040', '#b3a284', '#c9ba98', '#463c2e'], 780);
// painted guide lines on the concrete (blank, worn)
for (let i = 0; i < 4; i++) b.add('<path d="M' + (90 + i * 200) + ' 1180 L' + (330 + i * 46) + ' 560" stroke="#f2e3ae" stroke-width="7" opacity="0.28"/>');
// container stacks: corrugated boxes with corner castings
const box = (x, y, w, h, col, colD) => {
let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + col + '" stroke="' + colD + '" stroke-width="4.4"/>';
const ribs = Math.floor(w / 26);
for (let i = 1; i < ribs; i++) s += '<path d="M' + (x + i * 26) + ' ' + (y + 6) + ' L' + (x + i * 26) + ' ' + (y + h - 6) + '" stroke="' + colD + '" stroke-width="3.4" opacity="0.55"/>';
for (const cx of [x + 3, x + w - 15]) for (const cy of [y + 3, y + h - 15]) s += '<rect x="' + cx + '" y="' + cy + '" width="12" height="12" fill="' + colD + '"/>';
return s;
};
// left canyon wall (3 high), right wall (2 high), stepped
b.add(box(8, 838, 218, 118, '#c65a35', '#8f3a20')); b.add(box(8, 716, 218, 118, '#2b7a8c', '#1d5566')); b.add(box(8, 594, 218, 118, '#7fae56', '#557a38'));
b.add(box(574, 838, 218, 118, '#e8a13a', '#b57e2e')); b.add(box(574, 716, 218, 118, '#9a5bb0', '#6c3f80'));
b.add(box(596, 594, 196, 118, '#d94f3d', '#a33327'));
// THE STACKER hero (centre): chunky body, big wheels, boom + box aloft
b.add('<ellipse cx="400" cy="1058" rx="225" ry="28" fill="#3d2c16" opacity="0.3"/>');
// boom (behind body), angled up to the right, spreader holding a box
b.add('<path d="M436 760 L640 566" stroke="#e8a13a" stroke-width="34" stroke-linecap="round"/>');
b.add('<path d="M436 760 L640 566" stroke="#b57e2e" stroke-width="10" stroke-linecap="round" opacity="0.7"/>');
b.add('<g transform="rotate(24 640 560)">');
b.add('<rect x="556" y="512" width="168" height="66" rx="5" fill="#39d353" stroke="#277a38" stroke-width="4.4" transform="rotate(0)"/>');
for (let i = 1; i < 6; i++) b.add('<path d="M' + (556 + i * 28) + ' 518 L' + (556 + i * 28) + ' 572" stroke="#277a38" stroke-width="3.4" opacity="0.55"/>');
b.add('</g>');
b.add('<rect x="618" y="540" width="44" height="18" rx="5" fill="#37474e" transform="rotate(24 640 549)"/>');
// body
b.add('<path d="M252 1050 L252 836 Q252 806 282 802 L330 796 L344 726 Q348 700 374 700 L452 700 Q478 700 482 726 L494 796 L520 802 Q548 806 548 836 L548 1050 Z" fill="#e8a13a" stroke="#b57e2e" stroke-width="6"/>');
b.add('<rect x="356" y="716" width="104" height="62" rx="13" fill="#bfe6ea" stroke="#b57e2e" stroke-width="5"/>'); // cab glass
b.add('<path d="M368 770 L398 724" stroke="#ffffff" stroke-width="8" opacity="0.65" stroke-linecap="round"/>');
b.add('<rect x="252" y="856" width="296" height="17" fill="#fff3d0" opacity="0.8"/>'); // cream band
b.add('<circle cx="292" cy="830" r="13" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/><circle cx="292" cy="830" r="6" fill="#fff3cf"/>'); // beacon lamp
b.add('<circle cx="400" cy="566" r="0" fill="none"/>');
// exhaust + grille low
b.add('<rect x="500" y="660" width="22" height="44" rx="6" fill="#37474e"/>');
for (let i = 0; i < 3; i++) b.add('<circle cx="' + (516 + i * 8) + '" cy="' + (640 - i * 22) + '" r="' + (7 + i * 2.6) + '" fill="#fffaf0" opacity="' + (0.55 - i * 0.08) + '"/>');
for (let i = 0; i < 4; i++) b.add('<rect x="368" y="' + (902 + i * 14) + '" width="64" height="7" rx="3.5" fill="#8a6420" opacity="0.8"/>');
// big wheels
for (const wx of [302, 498]) {
b.add('<circle cx="' + wx + '" cy="1018" r="52" fill="#23282c" stroke="#10141a" stroke-width="5.4"/>');
b.add('<circle cx="' + wx + '" cy="1018" r="27" fill="#aeb9be" stroke="#66757c" stroke-width="4.4"/>');
for (let i = 0; i < 6; i++) { const q = polar(wx, 1018, 19, i * Math.PI / 3 + 0.3); b.add('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.6" fill="#4c5a60"/>'); }
b.add('<circle cx="' + wx + '" cy="1018" r="7" fill="#4c5a60"/>');
}
b.add('<rect x="330" y="1046" width="140" height="13" rx="6" fill="#26333a"/>');
// foreground: an open low container being packed with crates + cones
b.add(box(238, 1086, 330, 96, '#2b7a8c', '#1d5566'));
b.add('<rect x="252" y="1096" width="86" height="64" rx="5" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.6"/>');
b.add('<rect x="352" y="1108" width="70" height="52" rx="5" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.6"/>');
for (const cn of [[196, 1096], [596, 1104]]) {
b.add('<path d="M' + cn[0] + ' ' + cn[1] + ' L' + (cn[0] + 15) + ' ' + (cn[1] - 38) + ' L' + (cn[0] + 30) + ' ' + cn[1] + ' Z" fill="#e8792e"/><rect x="' + (cn[0] - 3) + '" y="' + cn[1] + '" width="36" height="9" rx="4" fill="#c65a35"/><path d="M' + (cn[0] + 4) + ' ' + (cn[1] - 14) + ' L' + (cn[0] + 26) + ' ' + (cn[1] - 14) + '" stroke="#fff3d0" stroke-width="5"/>');
}
// flower crate (Market half) tucked by the left stack
b.add('<rect x="36" y="986" width="120" height="66" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.6"/>');
const cols = ['#e86a8a', '#f2a83e', '#fff3d0'];
for (let i = 0; i < 6; i++) { const fx = 56 + (i % 3) * 38, fy = 982 - Math.floor(i / 3) * 6; b.add('<circle cx="' + fx + '" cy="' + fy + '" r="9" fill="' + cols[i % 3] + '"/><circle cx="' + fx + '" cy="' + fy + '" r="3" fill="#fff6df"/>'); }
b.add('<path d="' + gearD(664, 1006, 22, 16.2, 8, 0.4) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.2"/><circle cx="664" cy="1006" r="7" fill="#86643f" stroke="#8f4f16" stroke-width="2.6"/>');
b.grass(14, (x, y) => x > 230 && x < 580 && y > 540 && y < 1080);
b.grain(520);
b.vignette();
return b.svg();
}

// ================================================================
// 371-380 · OLD TOWN GATE (L380) — the Fireside Inn: a timbered
// inn with a great chimney, glowing windows, a kettle sign,
// tea tables out front; Ferry water at the foot.
// ================================================================
function scene371() {
const b = new Scene(371380, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffd9a0', '#f7ab63', '#e07f3e', 168, 226, 72, '#ffedb8');
// neighbouring rooftops
b.add('<g fill="#9a6a44"><path d="M0 470 L0 398 L84 362 L176 398 L176 470 Z"/><path d="M624 470 L624 392 L712 356 L800 392 L800 470 Z"/></g>');
for (const wx of [52, 676, 742]) b.add('<rect x="' + wx + '" y="412" width="19" height="25" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.ground('#a8845c', '#93744c', '#77572f', ['#6b4f30', '#c2a878', '#a5875f', '#543e20'], 600);
b.cobbles(486, '#b08b5a', '#9a7748', '#6e4f30');
// THE INN (centre): cream plaster, dark timbers, steep roof
b.add('<ellipse cx="400" cy="906" rx="262" ry="30" fill="#3d2c16" opacity="0.3"/>');
b.add('<rect x="196" y="520" width="408" height="380" fill="#f3e3bd"/>');
b.add('<g stroke="#5d3f1f" stroke-width="9"><path d="M196 600 L604 600 M196 700 L604 700 M196 800 L604 800"/><path d="M268 520 L268 900 M400 520 L400 900 M532 520 L532 900"/><path d="M196 600 L268 700 M604 600 L532 700 M268 800 L196 900 M532 800 L604 900"/></g>');
b.add('<rect x="196" y="520" width="408" height="380" fill="none" stroke="#5d3f1f" stroke-width="6"/>');
b.add('<path d="M168 528 L400 404 L632 528 L612 550 L400 432 L188 550 Z" fill="#7a3b8f"/>'); // plum roof
b.add('<path d="M196 528 L400 420 L604 528" fill="none" stroke="' + PLUM_D + '" stroke-width="6"/>');
// the great chimney + smoke curls
b.add('<rect x="512" y="352" width="58" height="130" rx="6" fill="#a3703f" stroke="#6e4f30" stroke-width="4"/>');
b.add('<rect x="504" y="338" width="74" height="18" rx="5" fill="#7d5636"/>');
for (let i = 0; i < 6; i++) b.add('<circle cx="' + (544 + i * 9 + b.rr(-4, 4)) + '" cy="' + (318 - i * 27) + '" r="' + (10 + i * 3.8) + '" fill="#fffaf0" opacity="' + (0.62 - i * 0.07) + '"/>');
// glowing windows with flower boxes
for (const wx of [238, 330, 470, 540]) {
b.add('<rect x="' + wx + '" y="622" width="52" height="62" rx="7" fill="#ffd98a" stroke="#5d3f1f" stroke-width="4.4"/>');
b.add('<path d="M' + (wx + 26) + ' 622 L' + (wx + 26) + ' 684 M' + wx + ' 653 L' + (wx + 52) + ' 653" stroke="#5d3f1f" stroke-width="3.6"/>');
b.add('<rect x="' + (wx - 3) + '" y="688" width="58" height="15" rx="6" fill="#7d4030"/>');
for (let f = 0; f < 4; f++) b.add('<circle cx="' + (wx + 6 + f * 14) + '" cy="690" r="5.6" fill="' + (f % 2 ? '#e86a8a' : '#d94f3d') + '"/>');
}
for (const wx of [296, 452]) { b.add('<rect x="' + wx + '" y="540" width="40" height="46" rx="6" fill="#ffd98a" stroke="#5d3f1f" stroke-width="4"/>'); }
// door with lantern + warm light pool
b.add('<ellipse cx="400" cy="912" rx="86" ry="14" fill="#ffd98a" opacity="0.35"/>');
b.add('<path d="M366 900 L366 762 A34 30 0 0 1 434 762 L434 900 Z" fill="#5d3f1f"/>');
b.add('<rect x="378" y="788" width="44" height="52" rx="5" fill="#ffd98a" opacity="0.92"/>');
b.add('<circle cx="424" cy="842" r="4.2" fill="' + brass + '"/>');
b.lantern(336, 748, 1, brass); b.lantern(464, 748, 1, brass);
// hanging inn sign: bracket + board with a painted kettle (no letters)
b.add('<path d="M196 566 L116 566" stroke="#26333a" stroke-width="7" stroke-linecap="round"/><path d="M196 566 L140 600" stroke="#26333a" stroke-width="5"/>');
b.add('<path d="M128 566 L128 584 M168 566 L168 584" stroke="#26333a" stroke-width="4"/>');
b.add('<rect x="100" y="584" width="96" height="86" rx="10" fill="#f8efdb" stroke="#5d3f1f" stroke-width="4.4"/>');
b.add('<g fill="#37474e"><path d="M118 640 q-4 -26 14 -30 l32 0 q18 4 14 30 q-3 16 -30 16 q-27 0 -30 -16 Z"/><rect x="140" y="598" width="16" height="10" rx="4"/><path d="M132 616 q-14 -4 -16 -16" fill="none" stroke="#37474e" stroke-width="6"/><path d="M164 616 q13 -6 12 -18" fill="none" stroke="#37474e" stroke-width="6"/></g>');
b.add('<path d="M126 628 q4 -8 10 -4 M170 626 q6 -6 10 -2" stroke="#ffd98a" stroke-width="3" fill="none" opacity="0.8"/>');
// tea tables out front: round tops, teapots, cups, benches
const table = (x, y, sc) => {
let s = '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (52 * sc) + '" ry="' + (13 * sc) + '" fill="#f8efdb" stroke="#8a5a2e" stroke-width="' + (3.6 * sc) + '"/>';
s += '<rect x="' + (x - 5 * sc) + '" y="' + y + '" width="' + (10 * sc) + '" height="' + (44 * sc) + '" fill="#5d3f1f"/>';
s += '<g transform="translate(' + (x - 18 * sc) + ' ' + (y - 16 * sc) + ') scale(' + (0.62 * sc) + ')"><path d="M-16 0 q-3 -15 10 -18 l20 0 q13 3 10 18 q-2 9 -20 9 q-18 0 -20 -9 Z" fill="#57a7b0"/><path d="M-6 -20 q-10 -3 -12 -12" fill="none" stroke="#57a7b0" stroke-width="5.4"/><path d="M14 -19 q10 -4 10 -13" fill="none" stroke="#57a7b0" stroke-width="5.4"/><rect x="-4" y="-27" width="10" height="7" rx="3" fill="#57a7b0"/></g>';
s += '<g fill="#fff6df" stroke="#cbb894" stroke-width="2"><rect x="' + (x + 12 * sc) + '" y="' + (y - 12 * sc) + '" width="' + (15 * sc) + '" height="' + (11 * sc) + '" rx="3"/><rect x="' + (x + 30 * sc) + '" y="' + (y - 10 * sc) + '" width="' + (13 * sc) + '" height="' + (10 * sc) + '" rx="3"/></g>';
return s;
};
b.add(table(150, 1006, 1)); b.add(table(650, 1006, 1)); b.add(table(400, 1080, 1.12));
for (const bn of [[86, 1052], [586, 1052]]) b.add('<rect x="' + bn[0] + '" y="' + bn[1] + '" width="128" height="13" rx="6" fill="#7d5027"/><rect x="' + (bn[0] + 10) + '" y="' + (bn[1] + 13) + '" width="11" height="26" fill="#5d3f1f"/><rect x="' + (bn[0] + 107) + '" y="' + (bn[1] + 13) + '" width="11" height="26" fill="#5d3f1f"/>');
// barrels + the inn cat on the right bench
b.add('<path d="M706 942 Q695 984 706 1026 L754 1026 Q765 984 754 942 Z" fill="#8a5a2e" stroke="#543e20" stroke-width="3.8"/>');
for (const by of [960, 984, 1008]) b.add('<path d="M700 ' + by + ' L760 ' + by + '" stroke="#3f2c12" stroke-width="4.6"/>');
b.add('<g fill="#e8792e"><ellipse cx="650" cy="1044" rx="29" ry="12"/><circle cx="624" cy="1036" r="12"/><path d="M615 1028 L612 1016 L623 1023 Z"/><path d="M632 1027 L636 1016 L640 1025 Z"/><path d="M677 1048 Q695 1044 691 1030" fill="none" stroke="#e8792e" stroke-width="6.2" stroke-linecap="round"/></g>');
b.add('<path d="M618 1036 Q623 1039 628 1036" fill="none" stroke="#7a3a10" stroke-width="2.1" stroke-linecap="round"/>');
b.water(1104, '#2e6f79', '#57a7b0', 620);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 381-390 · SPLITWORKS GATE (L390) — the Viaduct: a long brick
// viaduct with a little train crossing, a river below, sheep
// in the meadow, a scaffold on the last pier.
// ================================================================
function scene381() {
const b = new Scene(381390, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const teal = b.lin('teal', [[0, '#2b9aa4'], [0.55, TEAL_L], [1, TEAL]], 0.35);
b.sky('#ffe9ad', '#fbc98a', '#f2a35e', 150, 200, 74, '#ffedb8');
b.add('<path d="M0 480 Q200 396 430 452 Q640 400 800 458 L800 492 L0 492 Z" fill="#7fae56" opacity="0.5"/>');
b.ground('#8fae5e', '#7d9c4e', '#5f7d3a', ['#4c6b2e', '#a8cc7e', '#86a860', '#3e5a24'], 520);
// river running through the lower third
b.add('<path d="M0 940 Q200 906 400 940 Q600 974 800 936 L800 1200 L0 1200 Z" fill="#57a7b0"/>');
b.add('<path d="M0 940 Q200 906 400 940 Q600 974 800 936" fill="none" stroke="#bfe6ea" stroke-width="7" opacity="0.7"/>');
for (let i = 0; i < 34; i++) { const x = b.rr(12, 788), y = b.rr(972, 1180), w = b.rr(16, 50); b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -6 ' + w.toFixed(0) + ' 0" stroke="#bfe6ea" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.5"/>'); }
// THE VIADUCT (centre band): brick piers + four arches + parapet
b.add('<ellipse cx="400" cy="700" rx="390" ry="22" fill="#3d2c16" opacity="0.2"/>');
b.bricks(28, 470, 744, 260, 24, 16, ['#b08a68', '#a37c58', '#bd9872'], '#6e5138');
// arches cut back in: meadow/sky showing through, with inner shadow rim
for (const ax of [118, 308, 498, 688]) {
b.add('<path d="M' + (ax - 62) + ' 730 L' + (ax - 62) + ' 596 A62 56 0 0 1 ' + (ax + 62) + ' 596 L' + (ax + 62) + ' 730 Z" fill="#86b364"/>');
b.add('<path d="M' + (ax - 62) + ' 730 L' + (ax - 62) + ' 596 A62 56 0 0 1 ' + (ax + 62) + ' 596 L' + (ax + 62) + ' 730" fill="none" stroke="#543e20" stroke-width="9"/>');
b.add('<path d="M' + (ax - 48) + ' 730 L' + (ax - 48) + ' 606 A48 44 0 0 1 ' + (ax + 48) + ' 606 L' + (ax + 48) + ' 730 Z" fill="#9cc474" opacity="0.8"/>');
}
// the river arch (centre) shows water instead
b.add('<path d="M436 730 L436 596 A62 56 0 0 1 560 596 L560 730 Z" fill="#57a7b0"/>');
b.add('<path d="M436 730 L436 596 A62 56 0 0 1 560 596 L560 730" fill="none" stroke="#543e20" stroke-width="9"/>');
// parapet + track bed on top
b.add('<rect x="16" y="436" width="768" height="36" rx="7" fill="#8d6b42" stroke="#5d3f1f" stroke-width="4"/>');
for (let i = 0; i < 24; i++) b.add('<rect x="' + (28 + i * 31) + '" y="444" width="15" height="20" rx="3" fill="#5d3f1f" opacity="0.65"/>');
b.add('<path d="M16 436 L784 436" stroke="#d7e3e8" stroke-width="5"/>');
// the little train crossing: loco + two coaches, side view
b.add('<g>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (252 + i * 9) + '" cy="' + (330 - i * 22) + '" r="' + (8 + i * 3) + '" fill="#fffaf0" opacity="' + (0.6 - i * 0.07) + '"/>');
b.add('<rect x="196" y="356" width="26" height="34" rx="5" fill="#37474e"/>'); // stack
b.add('<path d="M168 436 L168 372 Q168 356 184 356 L268 356 Q284 356 284 372 L300 390 L300 436 Z" fill="' + teal + '" stroke="' + TEAL_D + '" stroke-width="4.4"/>');
b.add('<circle cx="252" cy="382" r="17" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/>'); // dome
b.add('<rect x="238" y="366" width="40" height="34" rx="6" fill="#bfe6ea" stroke="' + TEAL_D + '" stroke-width="3.6"/>'); // cab glass
b.add('<rect x="182" y="398" width="52" height="24" rx="5" fill="#ffd98a" opacity="0.9"/>'); // lit cab side
for (const cx of [316, 452]) {
b.add('<rect x="' + cx + '" y="362" width="124" height="74" rx="10" fill="' + (cx === 316 ? '#c65a35' : '#7a3b8f') + '" stroke="#4a2c14" stroke-width="4"/>');
for (let wI = 0; wI < 3; wI++) b.add('<rect x="' + (cx + 14 + wI * 38) + '" y="376" width="26" height="26" rx="5" fill="#ffe9ae"/>');
b.add('<rect x="' + cx + '" y="352" width="124" height="12" rx="6" fill="#37474e"/>');
}
for (const wx of [192, 258, 348, 410, 484, 546]) b.add('<circle cx="' + wx + '" cy="436" r="13" fill="#2c3438"/>');
b.add('</g>');
// scaffold on the last pier (works in progress) + planks + a hanging bucket
b.add('<g stroke="#8a5a2e" stroke-width="7" stroke-linecap="round"><path d="M612 730 L612 560 M700 730 L700 560 M612 560 L700 560 M612 640 L700 640 M612 560 L700 640 M700 560 L612 640"/></g>');
b.add('<rect x="600" y="548" width="112" height="11" rx="4" fill="#a9743f"/>');
b.add('<path d="M656 571 L656 606" stroke="#5d3f1f" stroke-width="3.4"/><path d="M642 606 L670 606 L664 630 L648 630 Z" fill="#66757c"/>');
// meadow storytelling: sheep (faces ok), a fence, hay cart
const sheep = (x, y, sc) => '<g transform="translate(' + x + ' ' + y + ') scale(' + sc + ')"><ellipse cx="0" cy="0" rx="26" ry="17" fill="#f4efe2"/><circle cx="-16" cy="-12" r="12" fill="#f4efe2"/><circle cx="10" cy="-14" r="13" fill="#f4efe2"/><circle cx="24" cy="-4" r="10.4" fill="#4a4238"/><path d="M20 -12 q-3 -6 -8 -6 M29 -13 q1 -6 6 -7" stroke="#4a4238" stroke-width="3.4" fill="none"/><circle cx="27" cy="-5" r="1.7" fill="#f4efe2"/><path d="M-14 14 l0 12 M12 14 l0 12" stroke="#4a4238" stroke-width="4"/></g>';
b.add(sheep(150, 830, 1)); b.add(sheep(232, 862, 0.8)); b.add(sheep(664, 846, 0.92));
b.add('<g stroke="#6e4f30" stroke-width="6" stroke-linecap="round"><path d="M60 792 L60 736 M150 792 L150 736 M240 792 L240 736 M60 752 L240 752 M60 776 L240 776"/></g>');
// tiny boat under the river arch + a fisherman-less rod rest (keep it simple: boat only)
b.add('<g><path d="M452 1010 L548 1010 L530 1034 L470 1034 Z" fill="#a03e22"/><rect x="494" y="972" width="6" height="38" fill="#5d3f1f"/><path d="M500 976 L528 1004 L500 1004 Z" fill="#fff6df"/></g>');
// flower tufts on the banks + parts crate by the scaffold
for (let i = 0; i < 12; i++) { const fx = b.rr(30, 770), fy = b.rr(770, 920); if (fx > 580 && fx < 730 && fy < 760) continue; b.add('<circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="' + b.rr(4.6, 8).toFixed(0) + '" fill="' + (i % 2 ? '#fff3d0' : '#e86a8a') + '"/>'); }
b.add('<rect x="724" y="876" width="62" height="48" rx="5" fill="#a9743f" stroke="#5d3a1a" stroke-width="3.6"/>');
b.add('<path d="' + gearD(754, 872, 15, 11, 8, 0.4) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.8"/>');
b.grass(18, (x, y) => y > 930 || (x > 20 && x < 790 && y > 420 && y < 750));
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 391-400 · OLD TOWN GATE (L400) — the Glasshouse: an arched
// glass roof over a brick base, plant silhouettes inside,
// vegetable rows and pots in the garden; Ferry water at the foot.
// ================================================================
function scene391() {
const b = new Scene(391400, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const glass = b.lin('glass', [[0, '#dff4f2'], [0.5, '#a8d8d2'], [1, '#7fb8ae']], 0.2);
b.sky('#ffedb8', '#fcd49a', '#f2b06a', 176, 196, 76, '#ffedb8');
b.add('<path d="M0 478 Q220 404 470 448 Q660 412 800 452 L800 486 L0 486 Z" fill="#7fae56" opacity="0.5"/>');
const tree = (x, y, sc) => {
let s = '<path d="M' + x + ' ' + y + ' L' + (x + 4 * sc) + ' ' + (y - 60 * sc) + '" stroke="#6e4f30" stroke-width="' + (10 * sc) + '" stroke-linecap="round"/>';
const blobs = [[0, -88, 46], [-34, -68, 34], [34, -70, 36], [-10, -106, 36], [18, -108, 32]];
for (const q of blobs) s += '<circle cx="' + (x + q[0] * sc) + '" cy="' + (y + q[1] * sc) + '" r="' + (q[2] * sc) + '" fill="' + (b.R() < 0.5 ? '#5d9c48' : '#6fae56') + '"/>';
return s;
};
b.add(tree(64, 566, 1.05)); b.add(tree(742, 556, 0.95));
b.ground('#8fae5e', '#7d9c4e', '#5f7d3a', ['#4c6b2e', '#a8cc7e', '#86a860', '#3e5a24'], 540);
// THE GLASSHOUSE (centre): brick base, arched glass roof, finial
b.add('<ellipse cx="400" cy="912" rx="258" ry="28" fill="#3d2c16" opacity="0.26"/>');
b.bricks(196, 720, 408, 178, 24, 10, ['#c08552', '#b57a48', '#cb9160'], '#7d5636');
// glass arch: nested arch bands with pane divisions
b.add('<path d="M196 730 L196 620 A204 150 0 0 1 604 620 L604 730 Z" fill="' + glass + '" stroke="#eef7f2" stroke-width="7"/>');
for (let i = 1; i < 5; i++) {
const inset = i * 34;
b.add('<path d="M' + (196 + inset) + ' 730 L' + (196 + inset) + ' ' + (620 + i * 8) + ' A' + (204 - inset) + ' ' + (150 - i * 16) + ' 0 0 1 ' + (604 - inset) + ' ' + (620 + i * 8) + ' L' + (604 - inset) + ' 730" fill="none" stroke="#eef7f2" stroke-width="4.4" opacity="0.85"/>');
}
for (let i = 0; i < 7; i++) { const x = 244 + i * 52; b.add('<path d="M' + x + ' ' + (560 - Math.abs(i - 3) * -8) + ' L' + x + ' 730" stroke="#eef7f2" stroke-width="4" opacity="0.7"/>'); }
b.add('<path d="M196 730 L196 620 A204 150 0 0 1 604 620 L604 730" fill="none" stroke="#5d7d74" stroke-width="5" opacity="0.5"/>');
b.add('<circle cx="400" cy="452" r="11" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.2"/><path d="M400 463 L400 482" stroke="#8f4f16" stroke-width="4"/>'); // finial
// plant silhouettes inside the glass (big friendly leaves)
const plantIn = (x, y, sc, col) => {
let s = '<g fill="' + col + '">';
for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.5; const q = polar(x, y, 44 * sc, a); s += '<ellipse cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" rx="' + (13 * sc) + '" ry="' + (24 * sc) + '" transform="rotate(' + ((i - 2) * 28) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')"/>'; }
s += '<path d="M' + x + ' ' + y + ' L' + x + ' ' + (y + 34 * sc) + '" stroke="' + col + '" stroke-width="' + (6 * sc) + '"/></g>';
return s;
};
b.add(plantIn(292, 660, 1.05, '#3e7d4c')); b.add(plantIn(508, 652, 1.2, '#35703f')); b.add(plantIn(400, 676, 0.85, '#4c8a50'));
b.add('<ellipse cx="330" cy="600" rx="15" ry="10" fill="#d94f3d" opacity="0.85"/><ellipse cx="486" cy="586" rx="13" ry="9" fill="#d94f3d" opacity="0.85"/>'); // tomato glints
// door centre + step
b.add('<path d="M364 898 L364 786 A36 32 0 0 1 436 786 L436 898 Z" fill="#5d3f1f"/>');
b.add('<path d="M376 890 L376 792 A24 22 0 0 1 424 792 L424 890 Z" fill="#a8d8d2" opacity="0.85"/>');
b.add('<circle cx="424" cy="846" r="3.8" fill="' + brass + '"/>');
b.add('<rect x="352" y="898" width="96" height="11" rx="5" fill="#8a5a2e"/>');
// staging benches with pots either side of the door
for (const bx of [222, 470]) {
b.add('<rect x="' + bx + '" y="838" width="108" height="10" rx="4" fill="#5d3f1f"/>');
for (let i = 0; i < 3; i++) {
const px = bx + 16 + i * 36;
b.add('<path d="M' + px + ' 838 L' + (px + 4) + ' 806 L' + (px + 24) + ' 806 L' + (px + 28) + ' 838 Z" fill="#c65a35"/>');
b.add('<circle cx="' + (px + 14) + '" cy="798" r="10" fill="#5d9c48"/><circle cx="' + (px + 6) + '" cy="804" r="7" fill="#6fae56"/><circle cx="' + (px + 22) + '" cy="804" r="7" fill="#4c8a50"/>');
}
}
// vegetable rows in the foreground garden (cabbage dots, carrot tops)
for (let rI = 0; rI < 3; rI++) {
const y = 972 + rI * 44;
b.add('<path d="M60 ' + y + ' L740 ' + y + '" stroke="#6e5138" stroke-width="9" opacity="0.55"/>');
for (let i = 0; i < 9; i++) {
const x = 92 + i * 78 + (rI % 2) * 30;
if (rI === 1) b.add('<circle cx="' + x + '" cy="' + (y - 8) + '" r="13" fill="#7fae56"/><circle cx="' + x + '" cy="' + (y - 8) + '" r="7.6" fill="#a8cc7e"/>');
else b.add('<path d="M' + x + ' ' + (y - 6) + ' q-5 -14 -11 -17 M' + x + ' ' + (y - 6) + ' q1 -15 7 -19 M' + x + ' ' + (y - 6) + ' q6 -13 12 -15" stroke="#3e7d4c" stroke-width="3.6" fill="none"/>');
}
}
// wheelbarrow with pumpkins, right
b.add('<g><path d="M596 1010 L716 1010 L696 1052 L616 1052 Z" fill="#39a04c"/><circle cx="622" cy="1066" r="15" fill="#2c3438"/><path d="M716 1016 L752 996 M616 1052 L590 1070" stroke="#2e7d3a" stroke-width="6" stroke-linecap="round"/>');
for (const pk of [[624, 992], [664, 984], [700, 994]]) { b.add('<ellipse cx="' + pk[0] + '" cy="' + pk[1] + '" rx="19" ry="15" fill="#e8792e"/><path d="M' + pk[0] + ' ' + (pk[1] - 14) + ' q3 -7 8 -7" stroke="#3e7d4c" stroke-width="3.6" fill="none"/><path d="M' + (pk[0] - 8) + ' ' + (pk[1] - 12) + ' L' + (pk[0] - 8) + ' ' + (pk[1] + 12) + ' M' + (pk[0] + 8) + ' ' + (pk[1] - 12) + ' L' + (pk[0] + 8) + ' ' + (pk[1] + 12) + '" stroke="#c65a1e" stroke-width="2.6" opacity="0.7"/>'); }
b.add('</g>');
// watering cans by the rows
for (const wc of [[150, 1108], [540, 1120]]) {
b.add('<path d="M' + wc[0] + ' ' + wc[1] + ' l6 -26 l30 0 l6 26 Z" fill="#57a7b0"/><path d="M' + (wc[0] + 40) + ' ' + (wc[1] - 20) + ' l20 -8 M' + (wc[0] + 2) + ' ' + (wc[1] - 18) + ' l-16 -10" stroke="#57a7b0" stroke-width="6" stroke-linecap="round"/><circle cx="' + (wc[0] + 62) + '" cy="' + (wc[1] - 30) + '" r="6" fill="#57a7b0"/>');
}
b.lantern(176, 700, 0.95, brass); b.lantern(624, 700, 0.95, brass);
b.water(1128, '#2e6f79', '#57a7b0', 250);
b.grain(420);
b.vignette();
return b.svg();
}

// ================================================================
// 401-410 · SPLITWORKS GATE (L410) — the Big Dig: a chunky
// excavator digging a trench, a tipper behind, barriers and
// cones; a picnic blanket on the grass verge (Market half).
// ================================================================
function scene401() {
const b = new Scene(401410, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const amber = b.lin('amber', [[0, '#f2b04a'], [0.55, '#e89a2e'], [1, '#c87a1c']], 0.3);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 648, 206, 82, '#ffedb8');
// site hoarding silhouette (plain boards — no letters, ever) + far crane jib
b.add('<g fill="#8a6238"><rect x="0" y="404" width="800" height="74"/></g>');
for (let i = 0; i < 13; i++) b.add('<path d="M' + (30 + i * 62) + ' 404 L' + (30 + i * 62) + ' 478" stroke="#75512c" stroke-width="4" opacity="0.6"/>');
b.add('<g stroke="#75512c" stroke-width="8" stroke-linecap="round"><path d="M716 404 L716 300 M716 300 L560 268 M716 300 L786 404" opacity="0.9"/></g>');
b.add('<path d="M600 276 L600 306" stroke="#75512c" stroke-width="4"/><rect x="584" y="306" width="32" height="20" rx="4" fill="#75512c"/>');
b.ground('#a8895c', '#93744c', '#77572f', ['#6b4f30', '#c2a878', '#a5875f', '#543e20'], 700);
// tyre-track arcs in the dirt
for (let i = 0; i < 5; i++) b.add('<path d="M' + (60 + i * 8) + ' ' + (1080 - i * 26) + ' Q400 ' + (990 - i * 30) + ' ' + (740 - i * 8) + ' ' + (1086 - i * 24) + '" fill="none" stroke="#6e5138" stroke-width="13" opacity="0.16"/>');
// the trench (hero's work, lower centre) + earth pile
b.add('<path d="M238 1200 L330 1006 L470 1006 L562 1200 Z" fill="#5d4226"/>');
b.add('<path d="M262 1200 L344 1024 L456 1024 L538 1200 Z" fill="#4a3319"/>');
for (let i = 0; i < 26; i++) b.add('<ellipse cx="' + b.rr(280, 520).toFixed(0) + '" cy="' + b.rr(1040, 1180).toFixed(0) + '" rx="' + b.rr(6, 15).toFixed(0) + '" ry="' + b.rr(4, 8).toFixed(0) + '" fill="#6e5138" opacity="0.7"/>');
b.add('<path d="M556 1010 Q640 924 724 1010 Z" fill="#86643f"/>');
for (let i = 0; i < 12; i++) b.add('<ellipse cx="' + b.rr(580, 706).toFixed(0) + '" cy="' + b.rr(962, 1004).toFixed(0) + '" rx="' + b.rr(6, 13).toFixed(0) + '" ry="' + b.rr(4, 7).toFixed(0) + '" fill="#6e5138" opacity="0.75"/>');
// tipper truck behind-left, bed raised, load of earth
b.add('<g>');
b.add('<path d="M52 796 L236 742 L248 780 L64 830 Z" fill="#7d8a90" stroke="#4c5a60" stroke-width="4.4"/>');
b.add('<path d="M66 788 Q150 748 232 748 L236 764 Q150 762 70 800 Z" fill="#86643f"/>');
b.add('<path d="M96 830 L110 884 M210 818 L216 876" stroke="#37474e" stroke-width="9"/>');
b.add('<rect x="52" y="830" width="212" height="52" rx="8" fill="#37474e"/>');
b.add('<path d="M264 800 L330 800 Q352 800 356 822 L362 872 L264 872 Z" fill="#c65a35" stroke="#8f3a20" stroke-width="4.4"/>');
b.add('<rect x="306" y="812" width="42" height="32" rx="6" fill="#bfe6ea" stroke="#8f3a20" stroke-width="3.6"/>');
for (const wx of [104, 218, 322]) b.add('<circle cx="' + wx + '" cy="890" r="25" fill="#23282c"/><circle cx="' + wx + '" cy="890" r="10" fill="#66757c"/>');
b.add('</g>');
// THE EXCAVATOR hero (centre-right): tracks, cab, boom, bucket in the trench
b.add('<ellipse cx="440" cy="986" rx="215" ry="26" fill="#3d2c16" opacity="0.3"/>');
// boom + stick + bucket (behind cab), reaching down into the trench
b.add('<path d="M470 668 L636 540" stroke="' + '#e89a2e' + '" stroke-width="40" stroke-linecap="round"/>');
b.add('<path d="M636 540 L560 830" stroke="#e89a2e" stroke-width="30" stroke-linecap="round"/>');
b.add('<path d="M636 540 L560 830" stroke="#c87a1c" stroke-width="9" stroke-linecap="round" opacity="0.7"/>');
b.add('<circle cx="636" cy="540" r="21" fill="#37474e"/><circle cx="636" cy="540" r="9" fill="#8d9aa0"/>');
b.add('<circle cx="470" cy="668" r="19" fill="#37474e"/><circle cx="470" cy="668" r="8" fill="#8d9aa0"/>');
b.add('<path d="M560 830 L596 906 Q560 934 522 916 L536 856 Z" fill="#37474e" stroke="#1d292e" stroke-width="4.4"/>'); // bucket
for (let i = 0; i < 4; i++) b.add('<path d="M' + (532 + i * 15) + ' 916 l4 14 l8 -12" fill="#1d292e"/>');
b.add('<ellipse cx="560" cy="946" rx="42" ry="11" fill="#6e5138"/>'); // bucket's earth
// tracks base
b.add('<rect x="296" y="918" width="272" height="62" rx="29" fill="#2e3d44"/>');
b.add('<rect x="312" y="932" width="240" height="34" rx="17" fill="none" stroke="#66757c" stroke-width="5"/>');
for (let i = 0; i < 7; i++) b.add('<circle cx="' + (336 + i * 32) + '" cy="949" r="9.6" fill="#4c5a60"/>');
// rotating body + cab
b.add('<path d="M318 918 L318 800 Q318 772 346 770 L520 770 Q548 772 548 800 L548 918 Z" fill="' + amber + '" stroke="#a8641a" stroke-width="5.4"/>');
b.add('<rect x="330" y="706" width="118" height="86" rx="13" fill="' + amber + '" stroke="#a8641a" stroke-width="5.4"/>'); // cab
b.add('<rect x="342" y="718" width="72" height="54" rx="9" fill="#bfe6ea" stroke="#a8641a" stroke-width="4"/>');
b.add('<path d="M352 764 L382 726" stroke="#ffffff" stroke-width="7" opacity="0.65" stroke-linecap="round"/>');
b.add('<rect x="462" y="792" width="72" height="58" rx="8" fill="#c87a1c"/>'); // counterweight
for (let i = 0; i < 3; i++) b.add('<path d="M470 ' + (806 + i * 15) + ' L526 ' + (806 + i * 15) + '" stroke="#a8641a" stroke-width="4.4" opacity="0.8"/>');
b.add('<circle cx="352" cy="694" r="17" fill="#ffd98a" opacity="0.3"/><rect x="342" y="682" width="20" height="22" rx="5" fill="' + brass + '" stroke="#8f4f16" stroke-width="3"/><circle cx="352" cy="693" r="5.6" fill="#fff3cf"/>'); // work lamp
b.add('<rect x="470" y="726" width="20" height="34" rx="6" fill="#37474e"/>'); // exhaust
for (let i = 0; i < 3; i++) b.add('<circle cx="' + (484 + i * 7) + '" cy="' + (706 - i * 19) + '" r="' + (6 + i * 2.4) + '" fill="#fffaf0" opacity="' + (0.55 - i * 0.09) + '"/>');
// barriers + cones guarding the dig
const barrier = (x, y, w) => '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="26" rx="6" fill="#f4efe2" stroke="#c65a35" stroke-width="4"/><path d="M' + (x + 10) + ' ' + (y + 22) + ' L' + (x + 34) + ' ' + (y + 3) + ' M' + (x + 44) + ' ' + (y + 22) + ' L' + (x + 68) + ' ' + (y + 3) + ' M' + (x + 78) + ' ' + (y + 22) + ' L' + (x + 102) + ' ' + (y + 3) + '" stroke="#d94f3d" stroke-width="9"/><path d="M' + (x + 8) + ' ' + (y + 26) + ' L' + (x + 2) + ' ' + (y + 52) + ' M' + (x + w - 8) + ' ' + (y + 26) + ' L' + (x + w - 2) + ' ' + (y + 52) + '" stroke="#37474e" stroke-width="6"/></g>';
b.add(barrier(56, 952, 150)); b.add(barrier(596, 952, 150));
for (const cn of [[238, 1030], [640, 1064]]) b.add('<path d="M' + cn[0] + ' ' + cn[1] + ' L' + (cn[0] + 14) + ' ' + (cn[1] - 36) + ' L' + (cn[0] + 28) + ' ' + cn[1] + ' Z" fill="#e8792e"/><rect x="' + (cn[0] - 3) + '" y="' + cn[1] + '" width="34" height="9" rx="4" fill="#c65a35"/><path d="M' + (cn[0] + 4) + ' ' + (cn[1] - 13) + ' L' + (cn[0] + 24) + ' ' + (cn[1] - 13) + '" stroke="#fff3d0" stroke-width="5"/>');
// picnic on the grass verge (Market half): blanket, basket, thermos shapes
b.add('<g transform="rotate(-4 150 1130)"><rect x="66" y="1096" width="172" height="76" rx="8" fill="#d94f3d"/><path d="M66 1115 L238 1115 M66 1134 L238 1134 M66 1153 L238 1153 M109 1096 L109 1172 M152 1096 L152 1172 M195 1096 L195 1172" stroke="#fff3d0" stroke-width="5" opacity="0.75"/></g>');
b.add('<path d="M104 1096 L150 1096 L144 1064 L110 1064 Z" fill="#a9743f"/><path d="M110 1064 Q127 1046 144 1064" fill="none" stroke="#7d5027" stroke-width="5"/>');
for (const tm of [[176, 1086], [200, 1092]]) b.add('<rect x="' + tm[0] + '" y="' + tm[1] + '" width="15" height="24" rx="5" fill="#57a7b0"/><rect x="' + (tm[0] + 3) + '" y="' + (tm[1] - 6) + '" width="9" height="7" rx="3" fill="#37474e"/>');
b.add('<ellipse cx="222" cy="1122" rx="15" ry="9" fill="#e0aa54"/><ellipse cx="90" cy="1136" rx="13" ry="8" fill="#e0aa54"/>');
b.grass(16, (x, y) => y < 1000 || x > 560);
b.grain(520);
b.vignette();
return b.svg();
}

// ================================================================
// 411-420 · OLD TOWN GATE (L420) — the Music Shop: a giant brass
// gramophone horn over the window, instruments on display,
// a cat listening on the step; Ferry water at the foot.
// ================================================================
function scene411() {
const b = new Scene(411420, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const horn = b.rad('horn', [[0, '#f6cd7d', 1], [0.6, '#e79a3c', 1], [1, '#b56f1d', 1]]);
b.sky('#ffe3ae', '#f9bc72', '#ee9a48', 640, 200, 78, '#ffedb8');
// neighbouring shopfronts
b.add('<g fill="#9a6a44"><rect x="0" y="470" width="130" height="330"/><rect x="670" y="470" width="130" height="330"/></g>');
b.add('<path d="M0 540 L130 540 L118 584 L12 584 Z" fill="#7a9c48"/><path d="M670 540 L800 540 L788 584 L682 584 Z" fill="#57a7b0"/>');
for (const wx of [40, 712]) b.add('<rect x="' + wx + '" y="606" width="52" height="90" rx="5" fill="#f7e7c0" stroke="#6e4f30" stroke-width="3.6"/>');
b.ground('#a8845c', '#93744c', '#77572f', ['#6b4f30', '#c2a878', '#a5875f', '#543e20'], 600);
b.cobbles(500, '#b08b5a', '#9a7748', '#6e4f30');
// THE SHOP (centre): deep teal front, big window, door
b.add('<ellipse cx="400" cy="918" rx="252" ry="28" fill="#3d2c16" opacity="0.3"/>');
b.add('<rect x="168" y="486" width="464" height="424" fill="' + TEAL + '"/>');
b.add('<rect x="168" y="486" width="464" height="424" fill="none" stroke="' + TEAL_D + '" stroke-width="6"/>');
b.add('<path d="M152 492 L400 396 L648 492 L632 514 L400 424 L168 514 Z" fill="#a03e22"/>'); // roof board
b.add('<rect x="300" y="440" width="200" height="40" rx="10" fill="#f8efdb" stroke="' + INK + '" stroke-width="3.6"/>'); // blank fascia board
// awning over the window
b.add('<path d="M196 640 L604 640 L580 700 L220 700 Z" fill="#d94f3d"/>');
for (let i = 0; i < 8; i++) b.add('<path d="M' + (216 + i * 48) + ' 642 L' + (224 + i * 48) + ' 698" stroke="#fff3d0" stroke-width="10" opacity="0.8"/>');
// the great window with instruments on stands
b.add('<rect x="212" y="706" width="376" height="168" rx="8" fill="#f7e7c0" stroke="' + TEAL_D + '" stroke-width="5"/>');
b.add('<path d="M212 790 L588 790" stroke="' + TEAL_D + '" stroke-width="4"/>');
// violin on a stand (left pane)
b.add('<g transform="translate(292 786) rotate(-14)"><path d="M0 -44 q20 -8 24 10 q10 4 4 18 q12 16 -2 28 q-10 12 -26 12 q-16 0 -26 -12 q-14 -12 -2 -28 q-6 -14 4 -18 q4 -18 24 -10 Z" fill="#a8542a"/><circle cx="0" cy="-2" r="7" fill="#5d3a1a"/><path d="M0 -40 L0 22 M-5 -38 L-5 20 M5 -38 L5 20" stroke="#2e1c0c" stroke-width="1.8"/><rect x="-4" y="-56" width="8" height="20" rx="3" fill="#2e1c0c"/></g>');
b.add('<path d="M262 874 L292 800 L322 874" fill="none" stroke="#5d3f1f" stroke-width="5"/>');
// trumpet (centre pane): tube, valves, bell
b.add('<g transform="translate(400 792)"><path d="M-58 6 L30 6" stroke="' + '#c06f1d' + '" stroke-width="9" stroke-linecap="round"/><path d="M30 -16 L58 6 L30 28 Z" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/><ellipse cx="60" cy="6" rx="7" ry="23" fill="#e79a3c" stroke="#8f4f16" stroke-width="3"/>');
for (let i = 0; i < 3; i++) b.add('<rect x="' + (-26 + i * 17) + '" y="-12" width="9" height="18" rx="3" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.6"/>');
b.add('<path d="M-58 6 q-14 2 -12 14" fill="none" stroke="#c06f1d" stroke-width="7"/></g>');
b.add('<path d="M372 874 L400 812 L428 874" fill="none" stroke="#5d3f1f" stroke-width="5"/>');
// little drum (right pane)
b.add('<g transform="translate(508 800)"><ellipse cx="0" cy="-24" rx="30" ry="9" fill="#f8efdb"/><path d="M-30 -24 L-30 22 Q0 32 30 22 L30 -24 Q0 -15 -30 -24 Z" fill="#d94f3d"/><path d="M-30 -8 L30 14 M30 -8 L-30 14" stroke="#f8efdb" stroke-width="3.4"/><path d="M-16 -44 L8 2 M22 -46 L34 -4" stroke="#8a5a2e" stroke-width="4.6" stroke-linecap="round"/><circle cx="-19" cy="-47" r="4.6" fill="#e0aa54"/><circle cx="37" cy="-49" r="4.6" fill="#e0aa54"/></g>');
b.add('<path d="M480 874 L508 822 L536 874" fill="none" stroke="#5d3f1f" stroke-width="5"/>');
// door, right of window? window is wide; door at far right of the front
b.add('<rect x="606" y="706" width="0" height="0" fill="none"/>');
// THE GRAMOPHONE hero (above the awning): cabinet, crank, giant horn
b.add('<g>');
b.add('<rect x="330" y="556" width="140" height="86" rx="9" fill="' + wood + '" stroke="#5d3a1a" stroke-width="5"/>');
b.add('<circle cx="400" cy="599" r="30" fill="#26333a"/><circle cx="400" cy="599" r="24" fill="#37474e"/><circle cx="400" cy="599" r="8" fill="' + brass + '"/>');
for (let i = 0; i < 10; i++) { const q = polar(400, 599, 27, i * Math.PI / 5); b.add('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="1.8" fill="#8d9aa0"/>'); }
b.add('<path d="M470 586 q26 -4 24 16 q-2 14 -18 12" fill="none" stroke="#8f4f16" stroke-width="6"/>'); // crank
b.add('<circle cx="492" cy="604" r="7" fill="#5d3a1a"/>');
// horn: sweeping neck into a huge flared bell facing the street
b.add('<path d="M392 556 Q360 470 420 420 Q470 380 540 396" fill="none" stroke="#c06f1d" stroke-width="17" stroke-linecap="round"/>');
b.add('<path d="M540 396 m-58 -64 a86 86 0 1 1 116 128 a86 86 0 1 1 -116 -128" fill="' + horn + '" stroke="#8f4f16" stroke-width="5"/>');
b.add('<ellipse cx="540" cy="396" rx="62" ry="62" fill="#8f4f16" opacity="0.28"/>');
b.add('<ellipse cx="540" cy="396" rx="47" ry="47" fill="#6e4514" opacity="0.35"/>');
b.add('<path d="M492 340 A62 62 0 0 1 566 330" fill="none" stroke="#ffe9ae" stroke-width="7" opacity="0.8" stroke-linecap="round"/>');
b.add('</g>');
// bunting + lanterns across the street
b.add('<path d="M20 500 Q400 580 780 500" fill="none" stroke="#5d3f1f" stroke-width="3"/>');
{ const cols = ['#d94f3d', '#f2a83e', '#39d353', '#57a7b0', '#e86a8a']; for (let i = 1; i < 12; i++) { const t = i / 12, x = 20 + 760 * t, y = 500 + Math.sin(t * Math.PI) * 62; b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l10 4 l-4 17 l-12 -8 Z" fill="' + cols[i % 5] + '"/>'); } }
b.lantern(150, 660, 1, brass); b.lantern(650, 660, 1, brass);
// the listening cat on the step + a dropped bow
b.add('<rect x="330" y="906" width="140" height="12" rx="5" fill="#8a5a2e"/>');
b.add('<g fill="#4a4238"><ellipse cx="530" cy="898" rx="27" ry="12"/><circle cx="506" cy="890" r="11.6"/><path d="M497 882 L494 870 L505 877 Z"/><path d="M514 881 L518 870 L522 879 Z"/><path d="M555 902 Q573 898 569 884" fill="none" stroke="#4a4238" stroke-width="6" stroke-linecap="round"/></g>');
b.add('<path d="M500 890 Q505 893 510 890" fill="none" stroke="#17130e" stroke-width="2" stroke-linecap="round"/>');
b.add('<path d="M470 916 L540 904" stroke="#8a5a2e" stroke-width="4" stroke-linecap="round"/><path d="M476 908 L534 898" stroke="#d8cdb2" stroke-width="1.8"/>');
b.water(1096, '#2e6f79', '#57a7b0', 130);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 421-430 · SPLITWORKS GATE (L430) — the Bridge Building: a steel
// span reaching across a river gorge, a deck crane lifting the
// next girder, a barge below; picnic on the near bank.
// ================================================================
function scene421() {
const b = new Scene(421430, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const rust = b.lin('rust', [[0, '#d9754a'], [0.55, '#c65a35'], [1, '#a03e22']], 0.3);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 170, 208, 80, '#ffedb8');
// gorge: two grassy banks, river in the lower third
b.add('<path d="M0 470 L0 760 Q120 800 240 780 L240 1200 L0 1200 Z" fill="#7fae56"/>');
b.add('<path d="M800 470 L800 760 Q680 800 560 780 L560 1200 L800 1200 Z" fill="#7fae56"/>');
b.add('<path d="M240 780 Q400 830 560 780 L560 1200 L240 1200 Z" fill="#57a7b0"/>');
for (let i = 0; i < 26; i++) { const x = b.rr(258, 542), y = b.rr(830, 1180), w = b.rr(16, 48); b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -6 ' + w.toFixed(0) + ' 0" stroke="#bfe6ea" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.5"/>'); }
b.add('<path d="M0 470 L800 470 L800 500 L0 500 Z" fill="#86a860"/>'); // far meadow strip
// the gorge back wall between the piers (shadowed cliff dropping to the river)
b.add('<path d="M0 500 L800 500 L800 758 Q680 798 560 778 Q400 828 240 778 Q120 798 0 758 Z" fill="#6f6350"/>');
b.add('<path d="M196 540 L604 540 L548 762 Q400 806 252 762 Z" fill="#655a46" opacity="0.7"/>');
b.add('<ellipse cx="330" cy="600" rx="190" ry="26" fill="#4e4638" opacity="0.35"/>');
for (let i = 0; i < 7; i++) { const y = 548 + i * 32, inset = (y - 500) * 0.32; b.add('<path d="M' + (168 + inset).toFixed(0) + ' ' + y + ' L' + (632 - inset).toFixed(0) + ' ' + (y + 6) + '" stroke="' + (i % 2 ? '#7d7260' : '#5a5040') + '" stroke-width="4" opacity="0.55" stroke-linecap="round"/>'); }
for (let i = 0; i < 34; i++) b.add('<circle cx="' + b.rr(210, 590).toFixed(0) + '" cy="' + b.rr(520, 770).toFixed(0) + '" r="' + b.rr(1.8, 4).toFixed(1) + '" fill="' + (i % 2 ? '#7d7260' : '#544b3a') + '" opacity="0.6"/>');
// piers: left pier complete, right pier waiting with its cap
b.bricks(64, 560, 92, 240, 24, 3, ['#b08a68', '#a37c58', '#bd9872'], '#6e5138');
b.bricks(644, 560, 92, 240, 24, 3, ['#b08a68', '#a37c58', '#bd9872'], '#6e5138');
b.add('<rect x="52" y="540" width="116" height="22" rx="5" fill="#8d8578"/>');
b.add('<rect x="632" y="540" width="116" height="22" rx="5" fill="#8d8578"/>');
// THE SPAN (upper-middle): finished truss from the left, reaching past centre
b.add('<g stroke="' + '#a03e22' + '" stroke-linecap="round">');
b.add('<path d="M40 560 L560 560" stroke-width="17"/><path d="M40 470 L560 470" stroke-width="13"/>');
for (let i = 0; i < 8; i++) { const x = 56 + i * 64; b.add('<path d="M' + x + ' 560 L' + x + ' 470" stroke-width="9"/>'); }
for (let i = 0; i < 7; i++) { const x = 56 + i * 64; b.add('<path d="M' + x + ' 560 L' + (x + 64) + ' 470 M' + x + ' 470 L' + (x + 64) + ' 560" stroke-width="6" opacity="0.85"/>'); }
b.add('</g>');
b.add('<rect x="40" y="560" width="520" height="15" fill="#37474e"/>'); // deck plate
for (let i = 0; i < 16; i++) b.add('<circle cx="' + (66 + i * 31) + '" cy="515" r="4" fill="#6e2a14"/>'); // rivet rows
// deck crane at the growing end, lifting the next girder
b.add('<g stroke="#37474e" stroke-linecap="round"><path d="M470 560 L486 428 M486 428 L560 470 M486 428 L428 470" stroke-width="9"/></g>');
b.add('<rect x="440" y="548" width="66" height="16" rx="5" fill="#26333a"/>');
b.add('<path d="M560 470 L560 512" stroke="#26333a" stroke-width="3.6"/>');
b.add('<g transform="rotate(4 560 540)"><rect x="486" y="516" width="148" height="24" rx="5" fill="' + rust + '" stroke="#6e2a14" stroke-width="4"/><path d="M500 540 L620 540" stroke="#6e2a14" stroke-width="4" opacity="0.6"/></g>');
b.add('<path d="M516 512 L540 516 M604 512 L580 516" stroke="#26333a" stroke-width="3.2"/>');
// scaffold hanging under the finished span + a hanging bucket
b.add('<g stroke="#8a5a2e" stroke-width="6" stroke-linecap="round"><path d="M150 640 L150 575 M300 640 L300 575 M150 640 L300 640 M150 575 L300 640 M300 575 L150 640"/></g>');
b.add('<rect x="138" y="640" width="174" height="10" rx="4" fill="#a9743f"/>');
b.add('<path d="M226 650 L226 676" stroke="#5d3f1f" stroke-width="3.2"/><path d="M212 676 L240 676 L234 698 L218 698 Z" fill="#66757c"/>');
// the barge below with spare girders
b.add('<g><path d="M286 1052 L514 1052 L486 1100 L314 1100 Z" fill="#37474e"/><rect x="300" y="1028" width="200" height="24" rx="5" fill="' + rust + '"/><path d="M316 1010 L484 1010" stroke="#a03e22" stroke-width="11" stroke-linecap="round"/><path d="M330 990 L470 990" stroke="#a03e22" stroke-width="9" stroke-linecap="round" opacity="0.85"/><rect x="380" y="1058" width="40" height="26" rx="4" fill="#26333a"/></g>');
for (let i = 0; i < 8; i++) b.add('<ellipse cx="' + b.rr(286, 514).toFixed(0) + '" cy="' + b.rr(1110, 1146).toFixed(0) + '" rx="' + b.rr(14, 30).toFixed(0) + '" ry="5" fill="#bfe6ea" opacity="0.4"/>');
// near-bank storytelling: picnic blanket (Market), cones, a parts crate
b.add('<g transform="rotate(3 130 940)"><rect x="52" y="906" width="156" height="68" rx="8" fill="#d94f3d"/><path d="M52 923 L208 923 M52 940 L208 940 M52 957 L208 957 M104 906 L104 974 M156 906 L156 974" stroke="#fff3d0" stroke-width="4.6" opacity="0.75"/></g>');
b.add('<path d="M84 906 L124 906 L119 882 L89 882 Z" fill="#a9743f"/><path d="M90 882 Q104 866 118 882" fill="none" stroke="#7d5027" stroke-width="4.6"/>');
b.add('<ellipse cx="168" cy="928" rx="14" ry="8" fill="#e0aa54"/><ellipse cx="70" cy="950" rx="12" ry="7" fill="#e0aa54"/>');
for (const cn of [[612, 872], [688, 916]]) b.add('<path d="M' + cn[0] + ' ' + cn[1] + ' L' + (cn[0] + 14) + ' ' + (cn[1] - 36) + ' L' + (cn[0] + 28) + ' ' + cn[1] + ' Z" fill="#e8792e"/><rect x="' + (cn[0] - 3) + '" y="' + cn[1] + '" width="34" height="9" rx="4" fill="#c65a35"/><path d="M' + (cn[0] + 4) + ' ' + (cn[1] - 13) + ' L' + (cn[0] + 24) + ' ' + (cn[1] - 13) + '" stroke="#fff3d0" stroke-width="5"/>');
b.add('<rect x="596" y="1006" width="120" height="76" rx="6" fill="#a9743f" stroke="#5d3a1a" stroke-width="3.8"/>');
b.add('<path d="' + gearD(656, 1044, 24, 17.6, 8, 0.4) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/><circle cx="656" cy="1044" r="7.6" fill="#86643f" stroke="#8f4f16" stroke-width="2.8"/>');
// flowers on both banks
for (let i = 0; i < 14; i++) { const fx = i % 2 ? b.rr(580, 780) : b.rr(24, 220), fy = b.rr(820, 1160); b.add('<circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="' + b.rr(4.6, 8.4).toFixed(0) + '" fill="' + (i % 2 ? '#e86a8a' : '#fff3d0') + '"/>'); }
b.grass(20, (x, y) => (x > 240 && x < 560) || y < 520);
// second-attempt density pass: more river life, bank tufts, waterline pebbles
for (let i = 0; i < 30; i++) { const x = b.rr(256, 544), y = b.rr(806, 1186), w = b.rr(14, 44); b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -6 ' + w.toFixed(0) + ' 0" stroke="#bfe6ea" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.45"/>'); }
b.grass(80, (x, y) => (x > 230 && x < 570) || y < 520);
for (let i = 0; i < 26; i++) { const side = i % 2 ? 552 : 248, y = b.rr(800, 1170); b.add('<ellipse cx="' + (side + b.rr(-9, 9)).toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + b.rr(4, 9).toFixed(0) + '" ry="' + b.rr(2.6, 4.6).toFixed(0) + '" fill="#8d8578" opacity="0.75"/>'); }
for (let i = 0; i < 14; i++) { const fx = i % 2 ? b.rr(586, 782) : b.rr(18, 224), fy = b.rr(816, 1166); b.add('<circle cx="' + fx.toFixed(0) + '" cy="' + fy.toFixed(0) + '" r="' + b.rr(4.4, 8).toFixed(0) + '" fill="' + (i % 2 ? '#fff3d0' : '#e86a8a') + '"/><path d="M' + fx.toFixed(0) + ' ' + (fy + 5) + ' L' + fx.toFixed(0) + ' ' + (fy + 13) + '" stroke="#3e7d4c" stroke-width="2.8"/>'); }
b.add('<g><path d="M196 1120 L292 1120 L276 1152 L212 1152 Z" fill="#5d4a32"/><rect x="216" y="1100" width="52" height="20" rx="4" fill="#a9743f" stroke="#5d3a1a" stroke-width="3"/><circle cx="242" cy="1106" r="4.6" fill="#e8a33d"/></g>');
b.grain(600);
b.vignette();
return b.svg();
}

// ================================================================
// 431-440 · OLD TOWN GATE (L440) — the Bandstand: a domed
// gazebo on the green with instruments waiting, benches in a
// semicircle, a dog listening; Ferry water at the foot.
// ================================================================
function scene431() {
const b = new Scene(431440, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffd9a0', '#f7ab63', '#e07f3e', 648, 214, 74, '#ffedb8');
// rooftops behind the green
b.add('<g fill="#9a6a44"><path d="M0 470 L0 400 L88 366 L184 400 L184 470 Z"/><path d="M616 470 L616 394 L706 360 L800 394 L800 470 Z"/></g>');
for (const wx of [56, 672, 738]) b.add('<rect x="' + wx + '" y="414" width="19" height="25" rx="3" fill="#ffe9ae" opacity="0.85"/>');
const tree = (x, y, sc) => {
let s = '<path d="M' + x + ' ' + y + ' L' + (x + 4 * sc) + ' ' + (y - 62 * sc) + '" stroke="#6e4f30" stroke-width="' + (10 * sc) + '" stroke-linecap="round"/>';
const blobs = [[0, -92, 48], [-36, -70, 36], [36, -72, 38], [-12, -110, 38], [20, -112, 34]];
for (const q of blobs) s += '<circle cx="' + (x + q[0] * sc) + '" cy="' + (y + q[1] * sc) + '" r="' + (q[2] * sc) + '" fill="' + (b.R() < 0.5 ? '#5d9c48' : '#6fae56') + '"/>';
return s;
};
b.add(tree(96, 620, 1.1)); b.add(tree(712, 606, 1.0));
b.ground('#8fae5e', '#7d9c4e', '#5f7d3a', ['#4c6b2e', '#a8cc7e', '#86a860', '#3e5a24'], 540);
// curving path to the bandstand
b.add('<path d="M340 1200 L386 920 L414 920 L470 1200 Z" fill="#cbb894" opacity="0.8"/>');
// THE BANDSTAND (centre): stepped base, slim pillars, domed roof
b.add('<ellipse cx="400" cy="936" rx="248" ry="30" fill="#3d2c16" opacity="0.26"/>');
b.add('<ellipse cx="400" cy="918" rx="216" ry="34" fill="#a8a094"/>');
b.add('<ellipse cx="400" cy="902" rx="192" ry="30" fill="#bcb2a0"/>');
b.add('<rect x="216" y="876" width="368" height="16" rx="6" fill="#8d8578"/>');
// floor boards inside
for (let i = 0; i < 6; i++) b.add('<path d="M' + (240 + i * 54) + ' 876 L' + (252 + i * 54) + ' 838" stroke="#7d6a4c" stroke-width="4" opacity="0.5"/>');
// pillars
for (const px of [238, 316, 484, 562]) {
b.add('<rect x="' + (px - 7) + '" y="618" width="14" height="226" rx="6" fill="#f8efdb" stroke="#b8a888" stroke-width="3"/>');
b.add('<circle cx="' + px + '" cy="612" r="9" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.6"/>');
b.add('<rect x="' + (px - 11) + '" y="838" width="22" height="10" rx="4" fill="#b8a888"/>');
}
// railing between pillars (low, with a gap at the front centre)
for (const rx of [252, 330, 398, 470]) { if (rx > 380 && rx < 430) continue; b.add('<path d="M' + rx + ' 800 L' + (rx + 62) + ' 800" stroke="#f8efdb" stroke-width="7" stroke-linecap="round"/><path d="M' + (rx + 16) + ' 800 L' + (rx + 16) + ' 838 M' + (rx + 44) + ' 800 L' + (rx + 44) + ' 838" stroke="#f8efdb" stroke-width="5"/>'); }
// dome roof: scalloped tiers + finial + bunting under the rim
b.add('<path d="M196 626 Q400 470 604 626 Q400 574 196 626 Z" fill="' + PLUM + '"/>');
b.add('<path d="M196 626 Q400 470 604 626" fill="none" stroke="' + PLUM_D + '" stroke-width="6"/>');
b.add('<path d="M262 566 Q400 486 538 566" fill="none" stroke="' + PLUM_L + '" stroke-width="6" opacity="0.8"/>');
b.add('<circle cx="400" cy="478" r="12" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.2"/><path d="M400 490 L400 506" stroke="#8f4f16" stroke-width="4.4"/>');
{ const cols = ['#d94f3d', '#f2a83e', '#39d353', '#57a7b0', '#e86a8a']; for (let i = 0; i < 11; i++) { const t = i / 10, x = 216 + 368 * t, y = 622 - Math.sin(t * Math.PI) * 20 + 8; b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l9 4 l-3 15 l-11 -7 Z" fill="' + cols[i % 5] + '"/>'); } }
// instruments waiting inside: tuba, big drum, double bass
b.add('<g transform="translate(300 800)"><path d="M0 30 L0 -34" stroke="#8f4f16" stroke-width="10"/><ellipse cx="0" cy="-52" rx="26" ry="17" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6" transform="rotate(-24)"/><path d="M0 30 q-22 4 -20 20 l40 0 q2 -16 -20 -20" fill="#c06f1d"/></g>');
b.add('<g transform="translate(400 806)"><ellipse cx="0" cy="-30" rx="34" ry="11" fill="#f8efdb"/><path d="M-34 -30 L-34 26 Q0 36 34 26 L34 -30 Q0 -20 -34 -30 Z" fill="#7a3b8f"/><path d="M-34 -12 L34 12 M34 -12 L-34 12" stroke="#f8efdb" stroke-width="3.6"/></g>');
b.add('<g transform="translate(502 792) rotate(10)"><path d="M0 -58 q17 -6 20 8 q9 4 3 15 q10 14 -2 24 q-8 10 -21 10 q-13 0 -21 -10 q-12 -10 -2 -24 q-6 -11 3 -15 q3 -14 20 -8 Z" fill="#7d4a24"/><rect x="-3.4" y="-84" width="7" height="30" rx="3" fill="#2e1c0c"/><path d="M0 -52 L0 6" stroke="#2e1c0c" stroke-width="2.2"/></g>');
// music stands (blank boards on tripods)
for (const mx of [262, 538]) b.add('<g transform="rotate(' + (mx < 400 ? -6 : 6) + ' ' + mx + ' 760)"><rect x="' + (mx - 17) + '" y="724" width="34" height="26" rx="4" fill="#37474e"/><path d="M' + mx + ' 750 L' + mx + ' 792 M' + mx + ' 792 L' + (mx - 13) + ' 820 M' + mx + ' 792 L' + (mx + 13) + ' 820" stroke="#37474e" stroke-width="4.4"/></g>');
// semicircle of benches + lantern posts
for (const bn of [[128, 1006, -8], [544, 1006, 8], [336, 1064, 0]]) {
b.add('<g transform="rotate(' + bn[2] + ' ' + bn[0] + ' ' + bn[1] + ')"><rect x="' + bn[0] + '" y="' + bn[1] + '" width="128" height="13" rx="6" fill="#7d5027"/><rect x="' + (bn[0] + 10) + '" y="' + (bn[1] + 13) + '" width="11" height="26" fill="#5d3f1f"/><rect x="' + (bn[0] + 107) + '" y="' + (bn[1] + 13) + '" width="11" height="26" fill="#5d3f1f"/><rect x="' + bn[0] + '" y="' + (bn[1] - 26) + '" width="128" height="11" rx="5" fill="#7d5027"/></g>');
}
for (const lp of [[196, 956], [604, 956]]) { b.add('<rect x="' + (lp[0] - 4) + '" y="' + (lp[1] - 66) + '" width="8" height="66" fill="#26333a"/>'); b.lantern(lp[0], lp[1] - 78, 0.95, brass); }
// flower beds flanking the path
for (const fb of [[238, 1030], [500, 1030]]) {
b.add('<ellipse cx="' + (fb[0] + 30) + '" cy="' + fb[1] + '" rx="66" ry="17" fill="#5d7d3a"/>');
for (let i = 0; i < 8; i++) b.add('<circle cx="' + (fb[0] + 6 + i * 15) + '" cy="' + (fb[1] - 4 + (i % 2) * 7) + '" r="6.4" fill="' + (i % 3 ? '#e86a8a' : '#f2a83e') + '"/>');
}
// the listening dog (faces ok: animal), sitting by the centre bench
b.add('<g transform="translate(492 1052)"><ellipse cx="0" cy="10" rx="21" ry="15" fill="#c98d54"/><circle cx="17" cy="-8" r="12.6" fill="#c98d54"/><path d="M10 -17 q-9 -13 -16 -9 q-5 3 -1 11" fill="#a8743f"/><path d="M24 -18 q10 -10 14 -4 q3 5 -5 10" fill="#a8743f"/><circle cx="21" cy="-9" r="1.9" fill="#26333a"/><ellipse cx="29" cy="-3" rx="4.6" ry="3.4" fill="#7d4a24"/><path d="M-18 16 q-13 3 -15 -6" fill="none" stroke="#c98d54" stroke-width="6" stroke-linecap="round"/><path d="M-8 24 l0 9 M10 24 l0 9" stroke="#a8743f" stroke-width="4.6"/></g>');
b.water(1112, '#2e6f79', '#57a7b0', 700);
b.grass(16, (x, y) => (x > 190 && x < 620 && y > 460 && y < 950) || y > 1090);
b.grain(420);
b.vignette();
return b.svg();
}

// ================================================================
// 441-450 · SPLITWORKS GATE (L450) — the Cement Works: a mixer
// truck with a striped drum, a tall silo, a fresh pour with a
// wheelbarrow; flower crates from the Market half.
// ================================================================
function scene441() {
const b = new Scene(441450, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 176, 210, 80, '#ffedb8');
// skyline: the silo (left, behind hero), batching plant, chimney
b.add('<g><rect x="84" y="330" width="104" height="150" rx="14" fill="#aeb9be"/><path d="M84 344 a52 20 0 0 1 104 0 Z" fill="#8d9aa0"/><rect x="126" y="288" width="20" height="48" fill="#8d9aa0"/><path d="M104 480 L136 560 L168 480" fill="none" stroke="#8d9aa0" stroke-width="9"/></g>');
b.add('<g fill="#8a6238"><rect x="560" y="398" width="226" height="82"/><path d="M548 402 L673 366 L798 402 L786 414 L673 384 L560 414 Z" fill="#75512c"/></g>');
for (const wx of [606, 668, 730]) b.add('<rect x="' + wx + '" y="416" width="20" height="24" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.add('<rect x="420" y="352" width="24" height="128" fill="#8a6238"/><rect x="416" y="342" width="32" height="14" rx="3" fill="#75512c"/>');
for (let i = 0; i < 4; i++) b.add('<circle cx="' + (436 + i * 6) + '" cy="' + (314 - i * 18) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.48 - i * 0.05) + '"/>');
b.ground('#a39a8a', '#8f8672', '#6e6450', ['#5d5040', '#c9ba98', '#b3a284', '#463c2e'], 760);
// aggregate piles: sand + gravel cones
for (const pl of [[92, 1010, '#d9b878'], [212, 1040, '#9a958a'], [640, 1030, '#c9a86a']]) {
b.add('<path d="M' + (pl[0] - 74) + ' 1080 Q' + pl[0] + ' ' + (pl[1] - 66) + ' ' + (pl[0] + 74) + ' 1080 Z" fill="' + pl[2] + '"/>');
for (let i = 0; i < 8; i++) b.add('<ellipse cx="' + b.rr(pl[0] - 52, pl[0] + 52).toFixed(0) + '" cy="' + b.rr(pl[1] + 6, 1072).toFixed(0) + '" rx="' + b.rr(4, 9).toFixed(0) + '" ry="' + b.rr(2.6, 5).toFixed(0) + '" fill="#00000022"/>');
}
// THE MIXER hero (centre): cab front-left, great drum behind-right
b.add('<ellipse cx="410" cy="934" rx="248" ry="29" fill="#3d2c16" opacity="0.3"/>');
// drum: big rounded barrel with a spiral stripe, on a cradle
b.add('<g transform="rotate(-7 520 700)">');
b.add('<path d="M392 700 m0 -104 a128 104 0 1 1 0 208 a128 104 0 1 1 0 -208" fill="#e8e2d4"/>');
b.add('<path d="M392 700 a128 104 0 0 1 256 0 a128 104 0 0 1 -256 0" fill="none" stroke="#b8b0a0" stroke-width="5"/>');
b.add('<path d="M404 622 Q520 660 636 618" stroke="#d94f3d" stroke-width="21" fill="none"/>');
b.add('<path d="M398 700 Q520 742 642 696" stroke="#d94f3d" stroke-width="21" fill="none"/>');
b.add('<path d="M412 776 Q520 812 628 772" stroke="#d94f3d" stroke-width="19" fill="none"/>');
b.add('<ellipse cx="520" cy="700" rx="128" ry="104" fill="none" stroke="#989084" stroke-width="6"/>');
b.add('</g>');
b.add('<path d="M392 812 L648 812 L668 856 L372 856 Z" fill="#37474e"/>'); // cradle frame
b.add('<circle cx="430" cy="836" r="13" fill="#26333a"/><circle cx="610" cy="836" r="13" fill="#26333a"/>'); // drum rollers
// discharge chute at the drum's rear (right), dripping a grey ribbon
b.add('<path d="M640 640 L742 700 L730 722 L632 668 Z" fill="#8d9aa0" stroke="#66757c" stroke-width="3.6"/>');
b.add('<path d="M726 706 q8 26 -2 44" fill="none" stroke="#b8b4a8" stroke-width="9" stroke-linecap="round"/>');
// cab (front, left of drum): rounded, teal, big glass
b.add('<path d="M176 906 L176 700 Q176 664 212 660 L268 654 Q300 652 306 684 L316 760 L330 906 Z" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="5.6"/>');
b.add('<path d="M196 754 L196 700 Q196 682 214 680 L262 676 Q282 676 286 696 L292 754 Z" fill="#bfe6ea" stroke="' + TEAL_D + '" stroke-width="4.4"/>');
b.add('<path d="M206 744 L238 690" stroke="#ffffff" stroke-width="7" opacity="0.65" stroke-linecap="round"/>');
b.add('<rect x="182" y="772" width="140" height="15" fill="#fff3d0" opacity="0.85"/>');
for (const lx of [204, 292]) { b.add('<circle cx="' + lx + '" cy="818" r="16" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/><circle cx="' + lx + '" cy="818" r="8" fill="#fff3cf"/>'); }
for (let i = 0; i < 3; i++) b.add('<rect x="226" y="' + (806 + i * 13) + '" width="52" height="7" rx="3.5" fill="' + TEAL_D + '" opacity="0.8"/>');
b.add('<rect x="216" y="852" width="56" height="32" rx="6" fill="' + CREAM + '" stroke="' + TEAL_D + '" stroke-width="3.2" opacity="0.95"/>'); // blank plate
// chassis + wheels
b.add('<rect x="168" y="906" width="520" height="22" rx="7" fill="#26333a"/>');
for (const wx of [238, 420, 596]) {
b.add('<circle cx="' + wx + '" cy="950" r="40" fill="#23282c" stroke="#10141a" stroke-width="5"/>');
b.add('<circle cx="' + wx + '" cy="950" r="19" fill="#aeb9be" stroke="#66757c" stroke-width="4"/>');
b.add('<circle cx="' + wx + '" cy="950" r="6.4" fill="#4c5a60"/>');
}
b.add('<path d="M640 906 L700 906 L692 928 L648 928 Z" fill="#37474e"/>'); // mudflap
// the fresh pour: a bright slab with trowel arcs + a wheelbarrow of mix
b.add('<path d="M96 1130 L470 1130 L520 1200 L46 1200 Z" fill="#c9c2b2"/>');
b.add('<path d="M96 1130 L470 1130 L520 1200 L46 1200 Z" fill="none" stroke="#989084" stroke-width="4"/>');
for (let i = 0; i < 5; i++) b.add('<path d="M' + (120 + i * 66) + ' 1186 a30 12 0 0 1 52 -6" fill="none" stroke="#a39a86" stroke-width="4.4" opacity="0.8"/>');
b.add('<path d="M110 1130 L120 1096 L452 1096 L462 1130" fill="none" stroke="#8a5a2e" stroke-width="7"/>'); // formwork edge
b.add('<g><path d="M556 1086 L660 1086 L640 1124 L576 1124 Z" fill="#66757c"/><circle cx="580" cy="1138" r="14" fill="#2c3438"/><path d="M660 1094 L700 1076 M576 1124 L544 1140" stroke="#4c5a60" stroke-width="6" stroke-linecap="round"/><ellipse cx="608" cy="1084" rx="46" ry="10" fill="#b8b4a8"/></g>');
// flower crates (Market half) + cones
b.add('<rect x="36" y="952" width="118" height="70" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.8"/>');
const cols = ['#e86a8a', '#f2a83e', '#fff3d0'];
for (let i = 0; i < 6; i++) { const fx = 56 + (i % 3) * 36, fy = 948 - Math.floor(i / 3) * 6; b.add('<circle cx="' + fx + '" cy="' + fy + '" r="9" fill="' + cols[i % 3] + '"/><circle cx="' + fx + '" cy="' + fy + '" r="3" fill="#fff6df"/>'); }
for (const cn of [[724, 1150], [770, 1086]]) b.add('<path d="M' + cn[0] + ' ' + cn[1] + ' L' + (cn[0] + 14) + ' ' + (cn[1] - 36) + ' L' + (cn[0] + 28) + ' ' + cn[1] + ' Z" fill="#e8792e"/><rect x="' + (cn[0] - 3) + '" y="' + cn[1] + '" width="34" height="9" rx="4" fill="#c65a35"/><path d="M' + (cn[0] + 4) + ' ' + (cn[1] - 13) + ' L' + (cn[0] + 24) + ' ' + (cn[1] - 13) + '" stroke="#fff3d0" stroke-width="5"/>');
b.grass(12, (x, y) => x > 150 && x < 700 && y > 560 && y < 960);
b.grain(520);
b.vignette();
return b.svg();
}

// ================================================================
// 451-460 · OLD TOWN GATE (L460) — the Piano Workshop: a glossy
// upright piano in the square with its lid up, a golden harp
// frame on the bench, stools and tools; Ferry water at the foot.
// ================================================================
function scene451() {
const b = new Scene(451460, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const gloss = b.lin('gloss', [[0, '#4a4238'], [0.5, '#33291f'], [1, '#241b12']], 0.25);
b.sky('#ffe3ae', '#f9bc72', '#ee9a48', 176, 204, 76, '#ffedb8');
b.add('<g fill="#9a6a44"><path d="M0 470 L0 396 L92 360 L196 396 L196 470 Z"/><path d="M604 470 L604 390 L700 354 L800 390 L800 470 Z"/></g>');
for (const wx of [52, 660, 736]) b.add('<rect x="' + wx + '" y="410" width="19" height="25" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.ground('#a8845c', '#93744c', '#77572f', ['#6b4f30', '#c2a878', '#a5875f', '#543e20'], 600);
b.cobbles(490, '#b08b5a', '#9a7748', '#6e4f30');
// workbench, left: a piano leg, felt strips, small tools (no blades)
b.add('<g>');
b.add('<rect x="36" y="770" width="196" height="16" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.6"/>');
for (const lx of [52, 200]) b.add('<rect x="' + lx + '" y="786" width="14" height="86" fill="#5d3f1f"/>');
b.add('<path d="M66 872 L74 800 L94 800 L100 872 Z" fill="' + gloss + '"/>'); // spare piano leg
b.add('<path d="M118 800 L196 800 L190 826 L124 826 Z" fill="#d94f3d" opacity="0.9"/>'); // red felt cloth
for (let i = 0; i < 3; i++) b.add('<rect x="' + (126 + i * 22) + '" y="806" width="13" height="13" rx="3" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.4"/>');
b.add('<path d="M52 872 L216 872" stroke="#5d3a1a" stroke-width="5"/>');
b.add('</g>');
// the golden harp frame leaning on the bench end (strings, no letters)
b.add('<g transform="rotate(9 268 800)">');
b.add('<path d="M238 872 L238 700 Q238 676 262 676 L286 676 Q300 676 298 694 L292 872 Z" fill="none" stroke="' + '#c06f1d' + '" stroke-width="11"/>');
for (let i = 0; i < 9; i++) { const x = 248 + i * 5.4; b.add('<path d="M' + x.toFixed(0) + ' 700 L' + (x + 2).toFixed(0) + ' 866" stroke="#e8cf9e" stroke-width="1.9" opacity="0.9"/>'); }
b.add('</g>');
// THE PIANO hero (centre-right): glossy upright, lid up, keys out
b.add('<ellipse cx="520" cy="986" rx="238" ry="29" fill="#3d2c16" opacity="0.32"/>');
// body
b.add('<path d="M356 978 L356 640 Q356 612 384 612 L656 612 Q684 612 684 640 L684 978 Z" fill="' + gloss + '"/>');
b.add('<path d="M356 660 L684 660" stroke="#0f0b06" stroke-width="5" opacity="0.7"/>');
// gloss shine sweep
b.add('<path d="M386 630 L470 630 L410 960 L366 960 Z" fill="#ffffff" opacity="0.07"/>');
// raised top lid on its prop stick
b.add('<path d="M356 612 L684 612 L716 548 L388 548 Z" fill="#33291f" stroke="#0f0b06" stroke-width="4"/>');
b.add('<path d="M640 612 L676 556" stroke="#8a5a2e" stroke-width="6" stroke-linecap="round"/>');
b.add('<path d="M388 548 L716 548" stroke="#57493a" stroke-width="4"/>');
// soundboard glow inside the top + string lines
b.add('<path d="M400 600 L640 600 L640 612 L400 612 Z" fill="#c9962e" opacity="0.85"/>');
// upper panel with two candle sconces (unlit, brass) + a blank music desk
b.add('<rect x="452" y="676" width="136" height="86" rx="7" fill="#241b12" stroke="#57493a" stroke-width="3.6"/>');
b.add('<rect x="466" y="688" width="108" height="62" rx="4" fill="#f8efdb"/>');
for (let i = 0; i < 4; i++) b.add('<path d="M478 ' + (702 + i * 11) + ' L562 ' + (702 + i * 11) + '" stroke="#cbb894" stroke-width="3"/>'); // staff lines only, no notes
for (const sx of [392, 648]) { b.add('<path d="M' + sx + ' 700 q-8 -18 0 -30" fill="none" stroke="' + '#c06f1d' + '" stroke-width="5"/><rect x="' + (sx - 5) + '" y="656" width="10" height="14" rx="4" fill="#f8efdb"/>'); }
// fallboard + the keys
b.add('<rect x="370" y="790" width="300" height="26" rx="6" fill="#241b12"/>');
b.add('<rect x="362" y="816" width="316" height="40" rx="5" fill="#f8f4e8" stroke="#0f0b06" stroke-width="3.4"/>');
for (let i = 0; i < 22; i++) b.add('<rect x="' + (366 + i * 14.2) + '" y="816" width="7.6" height="24" rx="2" fill="#241b12"/>');
// lower panel + brass pedals + casters
b.add('<rect x="392" y="880" width="256" height="70" rx="8" fill="none" stroke="#57493a" stroke-width="4"/>');
for (const px of [486, 520, 554]) b.add('<path d="M' + px + ' 956 l0 14" stroke="' + '#c06f1d' + '" stroke-width="7" stroke-linecap="round"/>');
for (const cx of [380, 660]) b.add('<circle cx="' + cx + '" cy="986" r="11" fill="#17130e" stroke="#57493a" stroke-width="3"/>');
// piano stool in front
b.add('<ellipse cx="520" cy="1052" rx="62" ry="14" fill="#7a3b8f"/>');
b.add('<ellipse cx="520" cy="1044" rx="62" ry="14" fill="' + PLUM_L + '"/>');
for (const lx of [478, 552]) b.add('<path d="M' + lx + ' 1054 L' + (lx - 4) + ' 1096 M' + lx + ' 1054 L' + (lx + 4) + ' 1096" stroke="#4a2c14" stroke-width="6"/>');
// a second keyboard on a hand cart, right (the workshop's next job)
b.add('<g transform="rotate(-3 736 940)">');
b.add('<rect x="690" y="896" width="104" height="66" rx="7" fill="' + gloss + '"/>');
b.add('<rect x="696" y="930" width="92" height="17" fill="#f8f4e8"/>');
for (let i = 0; i < 7; i++) b.add('<rect x="' + (699 + i * 12.6) + '" y="930" width="6.4" height="10" fill="#241b12"/>');
b.add('<path d="M700 962 L690 994 M784 962 L794 994" stroke="#4a2c14" stroke-width="6"/>');
b.add('<circle cx="688" cy="1000" r="10" fill="#17130e"/><circle cx="796" cy="1000" r="10" fill="#17130e"/>');
b.add('</g>');
// scattered workshop storytelling: tuning fork on a cushion, cloth, casters bin
b.add('<ellipse cx="300" cy="1010" rx="40" ry="11" fill="#7a3b8f"/>');
b.add('<path d="M292 1004 L292 972 M308 1004 L308 972 M292 972 q8 7 16 0" fill="none" stroke="#8d9aa0" stroke-width="4.6"/>');
b.add('<rect x="120" y="986" width="86" height="52" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.6"/>');
for (let i = 0; i < 3; i++) b.add('<circle cx="' + (140 + i * 24) + '" cy="982" r="8" fill="#17130e" stroke="#57493a" stroke-width="2.4"/>');
b.lantern(96, 620, 0.95, brass); b.lantern(724, 620, 0.95, brass);
b.water(1104, '#2e6f79', '#57a7b0', 420);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 461-470 · SPLITWORKS GATE (L470) — the Tunnel Portal: a stone
// face in the hill, a little train rolling out into the light,
// works huts and a spoil heap; flower crates (Market half).
// ================================================================
function scene461() {
const b = new Scene(461470, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const teal = b.lin('teal', [[0, '#2b9aa4'], [0.55, TEAL_L], [1, TEAL]], 0.35);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 648, 198, 80, '#ffedb8');
// THE HILL (upper-middle): grassy mound with rocky patches
b.add('<path d="M60 560 Q110 300 400 268 Q690 300 740 560 L740 640 L60 640 Z" fill="#6fae56"/>');
b.add('<path d="M60 560 Q110 300 400 268 Q690 300 740 560" fill="none" stroke="#557a38" stroke-width="7"/>');
for (let i = 0; i < 16; i++) { const x = b.rr(110, 690), y = b.rr(310, 540); if (x > 268 && x < 532 && y > 380) continue; b.add('<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + b.rr(14, 34).toFixed(0) + '" ry="' + b.rr(8, 16).toFixed(0) + '" fill="#8d8578" opacity="0.55"/>'); }
for (let i = 0; i < 22; i++) { const x = b.rr(90, 710), y = b.rr(300, 580); if (x > 250 && x < 550 && y > 360) continue; b.add('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(3.6, 7).toFixed(0) + '" fill="' + (i % 3 ? '#e86a8a' : '#fff3d0') + '"/>'); }
// a tree and a signal on the hill shoulder
b.add('<path d="M150 330 L154 268" stroke="#6e4f30" stroke-width="10" stroke-linecap="round"/><circle cx="152" cy="238" r="42" fill="#5d9c48"/><circle cx="120" cy="256" r="30" fill="#6fae56"/><circle cx="184" cy="256" r="30" fill="#4c8a50"/>');
b.add('<rect x="636" y="330" width="9" height="86" fill="#37474e"/><circle cx="640" cy="318" r="12" fill="#39d353" stroke="#37474e" stroke-width="4"/><circle cx="640" cy="318" r="4.4" fill="#d8ffd8"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 720);
b.track(400, 96, 17, [400, 560]);
// THE PORTAL (centre): stone face with a keystone arch, black mouth
b.add('<ellipse cx="400" cy="660" rx="216" ry="24" fill="#3d2c16" opacity="0.3"/>');
b.bricks(238, 430, 324, 226, 25, 8, ['#a8a094', '#989084', '#b5ab9c'], '#6e675a');
b.add('<path d="M286 656 L286 540 A114 104 0 0 1 514 540 L514 656 Z" fill="#100d0a"/>');
b.add('<path d="M286 656 L286 540 A114 104 0 0 1 514 540 L514 656" fill="none" stroke="#543e20" stroke-width="13"/>');
b.add('<path d="M392 424 L408 424 L404 452 L396 452 Z" fill="#c9c2b2" stroke="#6e675a" stroke-width="3"/>'); // keystone
b.add('<rect x="238" y="404" width="324" height="28" rx="7" fill="#8d8578"/>'); // parapet cap
b.add('<circle cx="400" cy="382" r="17" fill="#c9c2b2" stroke="#6e675a" stroke-width="3.6"/>'); // blank round plaque
// wing walls angling out
b.add('<path d="M238 470 L120 540 L120 656 L238 656 Z" fill="#989084"/><path d="M562 470 L680 540 L680 656 L562 656 Z" fill="#989084"/>');
// THE TRAIN rolling out (front three-quarter, lower centre, in the light)
b.add('<g>');
b.add('<ellipse cx="400" cy="986" rx="196" ry="27" fill="#3d2c16" opacity="0.32"/>');
b.add('<path d="M298 972 L298 726 Q298 690 334 686 L466 686 Q502 690 502 726 L502 972 Z" fill="' + teal + '" stroke="' + TEAL_D + '" stroke-width="6"/>');
b.add('<path d="M298 760 L502 760" stroke="' + TEAL_D + '" stroke-width="4.4" opacity="0.55"/>');
b.add('<rect x="318" y="706" width="70" height="52" rx="11" fill="#bfe6ea" stroke="' + TEAL_D + '" stroke-width="4.4"/>');
b.add('<rect x="412" y="706" width="70" height="52" rx="11" fill="#8fb6ba" stroke="' + TEAL_D + '" stroke-width="4.4" opacity="0.8"/>');
b.add('<path d="M330 748 L362 716" stroke="#ffffff" stroke-width="7" opacity="0.65" stroke-linecap="round"/>');
// glowing headlamp + halo
b.add('<circle cx="400" cy="806" r="42" fill="#ffd98a" opacity="0.32"/>');
b.add('<circle cx="400" cy="806" r="24" fill="' + brass + '" stroke="#8f4f16" stroke-width="4.4"/>');
b.add('<circle cx="400" cy="806" r="13" fill="#fff3cf"/>');
b.add('<circle cx="395" cy="801" r="4.4" fill="#ffffff"/>');
// dome + stack + side lamps
b.add('<path d="M400 686 m-26 0 a26 22 0 0 1 52 0 Z" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/>');
b.add('<rect x="452" y="640" width="26" height="48" rx="6" fill="#37474e"/>');
for (let i = 0; i < 4; i++) b.add('<circle cx="' + (470 + i * 8) + '" cy="' + (618 - i * 23) + '" r="' + (7.6 + i * 3) + '" fill="#fffaf0" opacity="' + (0.6 - i * 0.08) + '"/>');
for (const lx of [312, 488]) { b.add('<rect x="' + (lx - 9) + '" y="838" width="18" height="22" rx="5" fill="' + brass + '" stroke="#8f4f16" stroke-width="3"/><circle cx="' + lx + '" cy="849" r="5" fill="#fff3cf"/>'); }
// buffer beam + buffers + cowcatcher hint
b.add('<rect x="310" y="906" width="180" height="34" rx="8" fill="#c65a35" stroke="#8f3a20" stroke-width="4.4"/>');
for (const bx of [338, 462]) { b.add('<circle cx="' + bx + '" cy="923" r="13.6" fill="#8d9aa0" stroke="#26333a" stroke-width="3.4"/>'); }
b.add('<path d="M330 940 L470 940 L404 984 L396 984 Z" fill="#a03e22" opacity="0.85"/>');
b.add('</g>');
// works hut left, spoil heap right, small crane
b.add('<g><rect x="36" y="760" width="128" height="96" fill="#a9743f" stroke="#5d3a1a" stroke-width="4"/><path d="M26 764 L100 716 L174 764 L162 776 L100 734 L38 776 Z" fill="#7d4030"/><rect x="78" y="796" width="42" height="60" fill="#5d3f1f"/><rect x="126" y="782" width="28" height="28" rx="4" fill="#ffe9ae"/></g>');
b.add('<path d="M596 900 Q676 806 756 900 Z" fill="#86643f"/>');
for (let i = 0; i < 10; i++) b.add('<ellipse cx="' + b.rr(620, 736).toFixed(0) + '" cy="' + b.rr(852, 894).toFixed(0) + '" rx="' + b.rr(6, 13).toFixed(0) + '" ry="' + b.rr(4, 7).toFixed(0) + '" fill="#6e5138" opacity="0.8"/>');
b.add('<g stroke="#75512c" stroke-width="7" stroke-linecap="round"><path d="M700 806 L700 700 M700 700 L612 668 M700 700 L756 760"/></g>');
b.add('<path d="M612 668 L612 700" stroke="#75512c" stroke-width="3.6"/><path d="M600 700 L624 700 L620 720 L604 720 Z" fill="#66757c"/>');
// striped works barrier (blank stripes, no letters) + cones
b.add('<g><rect x="52" y="956" width="140" height="24" rx="6" fill="#f4efe2" stroke="#c65a35" stroke-width="4"/><path d="M62 976 L86 960 M96 976 L120 960 M130 976 L154 960" stroke="#d94f3d" stroke-width="9"/><path d="M60 980 L54 1006 M184 980 L190 1006" stroke="#37474e" stroke-width="6"/></g>');
for (const cn of [[238, 1058], [586, 1030]]) b.add('<path d="M' + cn[0] + ' ' + cn[1] + ' L' + (cn[0] + 14) + ' ' + (cn[1] - 36) + ' L' + (cn[0] + 28) + ' ' + cn[1] + ' Z" fill="#e8792e"/><rect x="' + (cn[0] - 3) + '" y="' + cn[1] + '" width="34" height="9" rx="4" fill="#c65a35"/><path d="M' + (cn[0] + 4) + ' ' + (cn[1] - 13) + ' L' + (cn[0] + 24) + ' ' + (cn[1] - 13) + '" stroke="#fff3d0" stroke-width="5"/>');
// flower crates (Market half) foreground
b.add('<rect x="596" y="1064" width="160" height="88" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>');
const cols = ['#e86a8a', '#f2a83e', '#d94f3d', '#fff3d0'];
for (let i = 0; i < 8; i++) { const fx = 618 + (i % 4) * 36, fy = 1060 - Math.floor(i / 4) * 7; b.add('<circle cx="' + fx + '" cy="' + fy + '" r="10" fill="' + cols[i % 4] + '"/><circle cx="' + fx + '" cy="' + fy + '" r="3.2" fill="#fff6df"/><path d="M' + fx + ' ' + (fy + 8) + ' L' + fx + ' 1072" stroke="#3e7d4c" stroke-width="3.2"/>'); }
b.lantern(196, 720, 0.95, brass); b.lantern(604, 720, 0.95, brass);
b.grass(18, (x, y) => x > 250 && x < 560 && y > 640 && y < 1010);
b.grain(500);
b.vignette();
return b.svg();
}

// ================================================================
// 471-480 · OLD TOWN GATE (L480) — the Maypole Green: a tall
// ribboned pole with a flower crown, picnic blankets, garlands
// between the trees, a rabbit by its mound; Ferry water below.
// ================================================================
function scene471() {
const b = new Scene(471480, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffedb8', '#fcd49a', '#f2b06a', 400, 196, 80, '#ffedb8');
// cottage row behind the green
b.add('<g fill="#9a6a44"><path d="M0 470 L0 402 L80 368 L168 402 L168 470 Z"/><path d="M632 470 L632 398 L716 364 L800 398 L800 470 Z"/></g>');
b.add('<g fill="#7d5636"><path d="M-6 406 L80 362 L176 406 L164 418 L80 378 L4 418 Z"/><path d="M626 402 L716 358 L806 402 L794 414 L716 374 L638 414 Z"/></g>');
for (const wx of [52, 676, 742]) b.add('<rect x="' + wx + '" y="416" width="18" height="24" rx="3" fill="#ffe9ae" opacity="0.85"/>');
const tree = (x, y, sc) => {
let s = '<path d="M' + x + ' ' + y + ' L' + (x + 4 * sc) + ' ' + (y - 64 * sc) + '" stroke="#6e4f30" stroke-width="' + (10 * sc) + '" stroke-linecap="round"/>';
const blobs = [[0, -96, 50], [-38, -74, 37], [38, -76, 39], [-12, -114, 39], [20, -116, 35]];
for (const q of blobs) s += '<circle cx="' + (x + q[0] * sc) + '" cy="' + (y + q[1] * sc) + '" r="' + (q[2] * sc) + '" fill="' + (b.R() < 0.5 ? '#5d9c48' : '#6fae56') + '"/>';
return s;
};
b.add(tree(120, 640, 1.15)); b.add(tree(688, 628, 1.05));
// garland swag between the trees, over the green
b.add('<path d="M150 520 Q400 610 660 512" fill="none" stroke="#3e7d4c" stroke-width="5"/>');
for (let i = 0; i < 16; i++) { const t = i / 15, x = 150 + 510 * t, y = 520 + Math.sin(t * Math.PI) * 62 - 8 * t; b.add('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(5, 8.4).toFixed(0) + '" fill="' + (i % 3 ? '#e86a8a' : '#fff3d0') + '"/>'); }
b.ground('#8fae5e', '#7d9c4e', '#5f7d3a', ['#4c6b2e', '#a8cc7e', '#86a860', '#3e5a24'], 520);
// dancing circle: a worn ring in the grass
b.add('<ellipse cx="400" cy="930" rx="215" ry="62" fill="none" stroke="#cbb894" stroke-width="13" opacity="0.5"/>');
b.add('<ellipse cx="400" cy="930" rx="168" ry="44" fill="none" stroke="#cbb894" stroke-width="7" opacity="0.35"/>');
// THE MAYPOLE (centre): striped pole, flower crown, swirling ribbons
b.add('<ellipse cx="400" cy="1010" rx="66" ry="13" fill="#3d2c16" opacity="0.28"/>');
for (let i = 0; i < 9; i++) b.add('<path d="M388 ' + (1004 - i * 62) + ' L412 ' + (1004 - i * 62) + ' L412 ' + (972 - i * 62) + ' L388 ' + (972 - i * 62) + ' Z" fill="' + (i % 2 ? '#d94f3d' : '#f8efdb') + '"/>');
b.add('<rect x="386" y="440" width="28" height="570" fill="none" stroke="#a33327" stroke-width="3" opacity="0.5"/>');
// crown of flowers at the top
b.add('<circle cx="400" cy="428" r="34" fill="none" stroke="#3e7d4c" stroke-width="9"/>');
for (let i = 0; i < 9; i++) { const q = polar(400, 428, 35, i * Math.PI * 2 / 9 + 0.3); b.add('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="9.6" fill="' + (i % 2 ? '#e86a8a' : '#f2a83e') + '"/><circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.4" fill="#fff6df"/>'); }
b.add('<circle cx="400" cy="392" r="10" fill="' + brass + '" stroke="#8f4f16" stroke-width="3"/>');
// ribbons: long curves from the crown down to ground pegs around the ring
const ribCols = ['#d94f3d', '#f2a83e', '#39d353', '#57a7b0', '#e86a8a', '#9a5bb0'];
for (let i = 0; i < 6; i++) {
const a = i * Math.PI / 3 + 0.5, gx = 400 + Math.cos(a) * 196, gy = 930 + Math.sin(a) * 56;
const mx = 400 + Math.cos(a + 0.62) * 120, my = 660 + Math.sin(a) * 30;
b.add('<path d="M400 448 Q' + mx.toFixed(0) + ' ' + my.toFixed(0) + ' ' + gx.toFixed(0) + ' ' + gy.toFixed(0) + '" fill="none" stroke="' + ribCols[i] + '" stroke-width="10" stroke-linecap="round" opacity="0.92"/>');
b.add('<path d="M' + gx.toFixed(0) + ' ' + gy.toFixed(0) + ' L' + (gx + 4).toFixed(0) + ' ' + (gy + 17).toFixed(0) + '" stroke="#5d3f1f" stroke-width="5.4"/>');
}
// picnic blankets with a fiddle and a drum resting (Market-style picnic from the day)
const blanket = (x, y, rot) => {
let s = '<g transform="rotate(' + rot + ' ' + x + ' ' + y + ')"><rect x="' + (x - 78) + '" y="' + (y - 34) + '" width="156" height="68" rx="8" fill="#57a7b0"/><path d="M' + (x - 78) + ' ' + (y - 17) + ' L' + (x + 78) + ' ' + (y - 17) + ' M' + (x - 78) + ' ' + y + ' L' + (x + 78) + ' ' + y + ' M' + (x - 78) + ' ' + (y + 17) + ' L' + (x + 78) + ' ' + (y + 17) + ' M' + (x - 39) + ' ' + (y - 34) + ' L' + (x - 39) + ' ' + (y + 34) + ' M' + x + ' ' + (y - 34) + ' L' + x + ' ' + (y + 34) + ' M' + (x + 39) + ' ' + (y - 34) + ' L' + (x + 39) + ' ' + (y + 34) + '" stroke="#fff3d0" stroke-width="4.4" opacity="0.7"/></g>';
return s;
};
b.add(blanket(168, 1010, -5)); b.add(blanket(636, 1024, 4));
b.add('<g transform="translate(150 996) rotate(-16) scale(0.8)"><path d="M0 -44 q20 -8 24 10 q10 4 4 18 q12 16 -2 28 q-10 12 -26 12 q-16 0 -26 -12 q-14 -12 -2 -28 q-6 -14 4 -18 q4 -18 24 -10 Z" fill="#a8542a"/><circle cx="0" cy="-2" r="7" fill="#5d3a1a"/><rect x="-4" y="-56" width="8" height="20" rx="3" fill="#2e1c0c"/></g>');
b.add('<g transform="translate(668 1012)"><ellipse cx="0" cy="-16" rx="24" ry="8" fill="#f8efdb"/><path d="M-24 -16 L-24 12 Q0 20 24 12 L24 -16 Q0 -9 -24 -16 Z" fill="#d94f3d"/><path d="M-24 -4 L24 10 M24 -4 L-24 10" stroke="#f8efdb" stroke-width="3"/></g>');
for (const bs of [[96, 1086], [716, 1096]]) { b.add('<path d="M' + bs[0] + ' ' + bs[1] + ' L' + (bs[0] + 42) + ' ' + bs[1] + ' L' + (bs[0] + 36) + ' ' + (bs[1] + 22) + ' L' + (bs[0] + 6) + ' ' + (bs[1] + 22) + ' Z" fill="#a9743f"/><path d="M' + (bs[0] + 4) + ' ' + bs[1] + ' Q' + (bs[0] + 21) + ' ' + (bs[1] - 15) + ' ' + (bs[0] + 38) + ' ' + bs[1] + '" fill="none" stroke="#7d5027" stroke-width="4.6"/>'); }
// flower beds + the rabbit by its mound (face ok: animal)
for (const fb of [[248, 1096], [492, 1108]]) { b.add('<ellipse cx="' + (fb[0] + 30) + '" cy="' + fb[1] + '" rx="62" ry="15" fill="#5d7d3a"/>'); for (let i = 0; i < 7; i++) b.add('<circle cx="' + (fb[0] + 6 + i * 16) + '" cy="' + (fb[1] - 3 + (i % 2) * 6) + '" r="6" fill="' + (i % 3 ? '#e86a8a' : '#f2a83e') + '"/>'); }
b.add('<ellipse cx="112" cy="884" rx="46" ry="15" fill="#6e5138"/>');
b.add('<ellipse cx="112" cy="880" rx="26" ry="10" fill="#4a3319"/>');
b.add('<g transform="translate(176 872)"><ellipse cx="0" cy="6" rx="19" ry="12" fill="#d8cfc0"/><circle cx="15" cy="-2" r="9.6" fill="#d8cfc0"/><path d="M10 -10 q-3 -17 3 -21 q6 -3 7 7 q1 9 -3 14 M19 -11 q3 -16 10 -18 q6 -1 4 9 q-2 9 -8 12" fill="#d8cfc0"/><circle cx="18" cy="-3" r="1.7" fill="#26333a"/><circle cx="24" cy="1" r="2.6" fill="#e8a0a8"/><path d="M-16 10 q-8 2 -9 -4" fill="none" stroke="#d8cfc0" stroke-width="5" stroke-linecap="round"/></g>');
b.lantern(238, 700, 0.92, brass); b.lantern(562, 700, 0.92, brass);
b.water(1120, '#2e6f79', '#57a7b0', 330);
b.grass(14, (x, y) => (x > 170 && x < 640 && y > 420 && y < 1030) || y > 1100);
b.grain(400);
b.vignette();
return b.svg();
}

// ================================================================
// 481-490 · SPLITWORKS GATE (L490) — the Grader at Sunset: a
// long road grader smoothing a fresh strip, steam off the new
// tarmac, a roller behind; flower crates (Market half).
// ================================================================
function scene481() {
const b = new Scene(481490, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const amber = b.lin('amber', [[0, '#f2b04a'], [0.55, '#e89a2e'], [1, '#c87a1c']], 0.3);
b.sky('#ffd9a0', '#f78d4a', '#e06a2e', 400, 250, 92, '#ffedb8');
// low sun band + distant depot silhouettes
b.add('<g fill="#7d4a2a"><rect x="0" y="416" width="180" height="62"/><rect x="620" y="410" width="180" height="68"/><path d="M60 416 L60 372 L150 372 L150 416 Z"/></g>');
for (const wx of [36, 96, 660, 724]) b.add('<rect x="' + wx + '" y="428" width="19" height="24" rx="3" fill="#ffe9ae" opacity="0.9"/>');
b.ground('#a8895c', '#93744c', '#77572f', ['#6b4f30', '#c2a878', '#a5875f', '#543e20'], 700);
// the fresh tarmac strip sweeping diagonally through the lower centre
b.add('<path d="M286 1200 L386 760 L470 760 L620 1200 Z" fill="#4c4a48"/>');
b.add('<path d="M300 1200 L394 776 L462 776 L606 1200 Z" fill="#5a5754"/>');
for (let i = 0; i < 7; i++) { const y = 806 + i * 54, cx = 428 + (y - 760) * 0.057; b.add('<path d="M' + cx.toFixed(0) + ' ' + y + ' L' + (cx + 2).toFixed(0) + ' ' + (y + 30) + '" stroke="#f2e3ae" stroke-width="6" opacity="0.4" stroke-linecap="round"/>'); }
// steam wisps off the hot strip
for (let i = 0; i < 8; i++) { const x = 420 + (i % 3) * 40 + b.rr(-8, 8), y = 830 + Math.floor(i / 3) * 110; b.add('<path d="M' + x.toFixed(0) + ' ' + y + ' q10 -22 -2 -40 q-10 -16 2 -30" fill="none" stroke="#fffaf0" stroke-width="5.4" opacity="' + b.rr(0.3, 0.5).toFixed(2) + '" stroke-linecap="round"/>'); }
// loose gravel shoulders either side of the strip
for (let i = 0; i < 30; i++) { const side = i % 2 ? 1 : -1, x = 430 + side * b.rr(96, 190), y = b.rr(790, 1180); b.add('<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + b.rr(5, 12).toFixed(0) + '" ry="' + b.rr(3, 6).toFixed(0) + '" fill="#8d8578" opacity="0.8"/>'); }
// THE GRADER hero (centre, side three-quarter): long frame, cab, blade
b.add('<ellipse cx="400" cy="742" rx="262" ry="24" fill="#3d2c16" opacity="0.3"/>');
// rear tandem wheels + front wheel
for (const wx of [238, 316]) { b.add('<circle cx="' + wx + '" cy="690" r="52" fill="#23282c" stroke="#10141a" stroke-width="5.4"/><circle cx="' + wx + '" cy="690" r="24" fill="#aeb9be" stroke="#66757c" stroke-width="4.4"/><circle cx="' + wx + '" cy="690" r="7" fill="#4c5a60"/>'); }
b.add('<circle cx="618" cy="706" r="38" fill="#23282c" stroke="#10141a" stroke-width="5"/><circle cx="618" cy="706" r="16" fill="#aeb9be" stroke="#66757c" stroke-width="4"/>');
// long frame beam from rear unit to the front wheel
b.add('<path d="M250 640 L600 668" stroke="#c87a1c" stroke-width="21" stroke-linecap="round"/>');
b.add('<path d="M250 640 L600 668" stroke="#e89a2e" stroke-width="8" stroke-linecap="round" opacity="0.8"/>');
// rear engine unit + cab
b.add('<path d="M150 668 L150 560 Q150 534 176 532 L268 532 Q294 534 294 560 L294 668 Z" fill="' + amber + '" stroke="#a8641a" stroke-width="5.4"/>');
for (let i = 0; i < 4; i++) b.add('<path d="M166 ' + (576 + i * 17) + ' L214 ' + (576 + i * 17) + '" stroke="#a8641a" stroke-width="5" opacity="0.85"/>'); // grille slats
b.add('<rect x="238" y="548" width="42" height="40" rx="7" fill="#bfe6ea" stroke="#a8641a" stroke-width="4"/>');
b.add('<rect x="330" y="520" width="104" height="96" rx="13" fill="' + amber + '" stroke="#a8641a" stroke-width="5.4"/>'); // cab
b.add('<rect x="342" y="532" width="80" height="56" rx="9" fill="#bfe6ea" stroke="#a8641a" stroke-width="4.2"/>');
b.add('<path d="M352 580 L382 540" stroke="#ffffff" stroke-width="7" opacity="0.65" stroke-linecap="round"/>');
b.add('<rect x="352" y="492" width="60" height="14" rx="7" fill="#37474e"/>'); // cab roof light bar
b.add('<circle cx="366" cy="499" r="5" fill="#ffd98a"/><circle cx="398" cy="499" r="5" fill="#ffd98a"/>');
b.add('<rect x="446" y="540" width="18" height="40" rx="6" fill="#37474e"/>'); // exhaust
for (let i = 0; i < 3; i++) b.add('<circle cx="' + (458 + i * 7) + '" cy="' + (522 - i * 19) + '" r="' + (6 + i * 2.4) + '" fill="#fffaf0" opacity="' + (0.5 - i * 0.08) + '"/>');
// the blade, angled under the frame's middle, scraping the strip
b.add('<g transform="rotate(13 440 716)">');
b.add('<path d="M352 690 L528 690 L528 730 Q440 748 352 730 Z" fill="#8d9aa0" stroke="#4c5a60" stroke-width="4.6"/>');
b.add('<path d="M352 726 Q440 742 528 726" fill="none" stroke="#37474e" stroke-width="5"/>');
b.add('</g>');
b.add('<path d="M404 664 L428 700 M476 668 L462 702" stroke="#37474e" stroke-width="8" stroke-linecap="round"/>'); // blade arms
b.add('<ellipse cx="452" cy="756" rx="86" ry="13" fill="#8d8578"/>'); // windrow of gravel at the blade
for (let i = 0; i < 8; i++) b.add('<ellipse cx="' + b.rr(380, 528).toFixed(0) + '" cy="' + b.rr(748, 764).toFixed(0) + '" rx="' + b.rr(5, 10).toFixed(0) + '" ry="' + b.rr(3, 5).toFixed(0) + '" fill="#6e675a"/>');
// scarifier teeth marks behind the blade
for (let i = 0; i < 6; i++) b.add('<path d="M' + (330 + i * 30) + ' 800 L' + (322 + i * 30) + ' 850" stroke="#6e5138" stroke-width="4.4" opacity="0.5"/>');
// the roller waiting behind (right), small
b.add('<g><circle cx="688" cy="712" r="34" fill="#2c3438"/><path d="M640 736 L640 660 Q640 644 656 644 L700 644" fill="none" stroke="#37474e" stroke-width="10"/><rect x="648" y="668" width="86" height="52" rx="20" fill="#66757c" stroke="#37474e" stroke-width="4.4"/><rect x="700" y="620" width="52" height="34" rx="7" fill="#c65a35"/><rect x="708" y="626" width="26" height="18" rx="4" fill="#bfe6ea"/></g>');
// cones + flower crates (Market half)
for (const cn of [[150, 880], [216, 956], [660, 900]]) b.add('<path d="M' + cn[0] + ' ' + cn[1] + ' L' + (cn[0] + 14) + ' ' + (cn[1] - 36) + ' L' + (cn[0] + 28) + ' ' + cn[1] + ' Z" fill="#e8792e"/><rect x="' + (cn[0] - 3) + '" y="' + cn[1] + '" width="34" height="9" rx="4" fill="#c65a35"/><path d="M' + (cn[0] + 4) + ' ' + (cn[1] - 13) + ' L' + (cn[0] + 24) + ' ' + (cn[1] - 13) + '" stroke="#fff3d0" stroke-width="5"/>');
b.add('<rect x="52" y="1030" width="150" height="84" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>');
const cols = ['#e86a8a', '#f2a83e', '#d94f3d', '#fff3d0'];
for (let i = 0; i < 8; i++) { const fx = 72 + (i % 4) * 34, fy = 1026 - Math.floor(i / 4) * 7; b.add('<circle cx="' + fx + '" cy="' + fy + '" r="9.6" fill="' + cols[i % 4] + '"/><circle cx="' + fx + '" cy="' + fy + '" r="3.1" fill="#fff6df"/><path d="M' + fx + ' ' + (fy + 8) + ' L' + fx + ' 1038" stroke="#3e7d4c" stroke-width="3.2"/>'); }
b.lantern(96, 800, 0.95, brass);
b.grass(14, (x, y) => (x > 130 && x < 700 && y > 500 && y < 770) || (x > 270 && x < 640 && y > 750));
b.grain(500);
b.vignette();
return b.svg();
}

// ================================================================
// 491-500 · OLD TOWN GATE (L500) — THE CASTLE, the game's
// halfway gate: a blush-pink castle on its hill at dusk,
// fireworks, a moat with swans, a drawbridge of lanterns
// leading down to the player. (A scene, not the L500 icon:
// new composition — castle on the horizon, bridge foreground.)
// ================================================================
function scene491() {
const b = new Scene(491500, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const stone = b.lin('stone', [[0, '#f2c4ce'], [0.55, '#e8a7b4'], [1, '#d98a9c']], 0.2);
// celebration dusk sky: plum into amber, early stars, fireworks
const skyg = b.lin('sky', [[0, '#4c3a6e'], [0.5, '#9a5b8f'], [0.8, '#e88a5f'], [1, '#f7ab63']]);
b.add('<rect x="0" y="0" width="800" height="592" fill="' + skyg + '"/>');
for (let i = 0; i < 60; i++) { const x = b.rr(10, 790), y = b.rr(12, 260); b.add('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(1.1, 2.6).toFixed(1) + '" fill="#fffbe8" opacity="' + b.rr(0.3, 0.8).toFixed(2) + '"/>'); }
b.add('<circle cx="692" cy="120" r="40" fill="#fdf6d8" opacity="0.92"/><circle cx="678" cy="110" r="7" fill="#e8dcbc" opacity="0.7"/>'); // moon
const burst = (cx, cy, r, col) => {
let s = '';
for (let i = 0; i < 12; i++) { const q = polar(cx, cy, r, i * Math.PI / 6 + 0.2); s += '<path d="M' + (cx + (q[0] - cx) * 0.34).toFixed(1) + ' ' + (cy + (q[1] - cy) * 0.34).toFixed(1) + ' L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="' + col + '" stroke-width="4.6" stroke-linecap="round"/>'; s += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.6" fill="' + col + '"/>'; }
s += '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="#fff6df"/>';
return s;
};
b.add(burst(150, 128, 62, '#f6cd7d')); b.add(burst(618, 216, 46, '#e86a8a')); b.add(burst(238, 268, 38, '#7fd8dc'));
// the castle hill
b.add('<path d="M0 560 Q400 420 800 560 L800 640 L0 640 Z" fill="#5d8a44"/>');
b.add('<path d="M0 560 Q400 420 800 560" fill="none" stroke="#4c7038" stroke-width="6"/>');
for (let i = 0; i < 18; i++) { const x = b.rr(20, 780), y = b.rr(520, 620); if (x > 190 && x < 610 && y < 590) continue; b.add('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(3.6, 7).toFixed(0) + '" fill="' + (i % 3 ? '#e86a8a' : '#fff3d0') + '"/>'); }
// THE CASTLE (horizon centre): twin round towers, taller keep
b.add('<ellipse cx="400" cy="520" rx="240" ry="20" fill="#3d5a28" opacity="0.5"/>');
const tower = (x, top, w, roofCol) => {
let s = '<rect x="' + (x - w / 2) + '" y="' + top + '" width="' + w + '" height="' + (520 - top) + '" rx="' + (w * 0.18) + '" fill="' + stone + '" stroke="#b56a80" stroke-width="4"/>';
for (let rI = 0; rI < 3; rI++) s += '<path d="M' + (x - w / 2 + 8) + ' ' + (top + 44 + rI * 40) + ' L' + (x + w / 2 - 8) + ' ' + (top + 44 + rI * 40) + '" stroke="#c47e90" stroke-width="3" opacity="0.6"/>';
s += '<path d="M' + (x - w / 2 - 8) + ' ' + (top + 4) + ' L' + x + ' ' + (top - 52) + ' L' + (x + w / 2 + 8) + ' ' + (top + 4) + ' Z" fill="' + roofCol + '" stroke="' + PLUM_D + '" stroke-width="4"/>';
s += '<path d="M' + x + ' ' + (top - 52) + ' L' + x + ' ' + (top - 76) + '" stroke="#8f4f16" stroke-width="3.6"/>';
s += '<path d="M' + x + ' ' + (top - 76) + ' l24 7 l-24 7 Z" fill="#e8a13a"/>';
s += '<circle cx="' + x + '" cy="' + (top + 66) + '" r="11" fill="#ffd98a" stroke="#b56a80" stroke-width="3.2"/>'; // round lit window
return s;
};
b.add(tower(252, 330, 92, PLUM)); b.add(tower(548, 330, 92, PLUM));
// curtain wall + keep
b.add('<rect x="252" y="404" width="296" height="116" fill="' + stone + '" stroke="#b56a80" stroke-width="4"/>');
for (let i = 0; i < 7; i++) b.add('<rect x="' + (262 + i * 40) + '" y="388" width="24" height="18" rx="4" fill="' + stone + '" stroke="#b56a80" stroke-width="3"/>'); // battlements
b.add('<rect x="330" y="300" width="140" height="220" rx="12" fill="' + stone + '" stroke="#b56a80" stroke-width="4.4"/>');
for (let i = 0; i < 5; i++) b.add('<rect x="' + (340 + i * 26) + '" y="284" width="18" height="17" rx="4" fill="' + stone + '" stroke="#b56a80" stroke-width="3"/>');
b.add('<path d="M318 302 L400 236 L482 302 L470 316 L400 254 L330 316 Z" fill="' + PLUM + '" stroke="' + PLUM_D + '" stroke-width="4"/>'); // keep roof
b.add('<path d="M400 236 L400 206" stroke="#8f4f16" stroke-width="3.8"/><path d="M400 206 l27 8 l-27 8 Z" fill="#e8a13a"/>');
// keep windows + the heart window over the gate
for (const wx of [368, 432]) b.add('<path d="M' + wx + ' 372 L' + wx + ' 344 A11 10 0 0 1 ' + (wx + 22) + ' 344 L' + (wx + 22) + ' 372 Z" fill="#ffd98a" stroke="#b56a80" stroke-width="3"/>');
b.add('<path d="M400 428 c-4 -13 -26 -13 -26 1 c0 11 14 17 26 26 c12 -9 26 -15 26 -26 c0 -14 -22 -14 -26 -1 Z" fill="#ffd98a" stroke="#b56a80" stroke-width="3.4"/>');
for (const wx of [290, 488]) b.add('<circle cx="' + wx + '" cy="452" r="9.6" fill="#ffd98a" stroke="#b56a80" stroke-width="3"/>');
// the gate arch (warm light, doors open)
b.add('<path d="M362 520 L362 470 A38 34 0 0 1 438 470 L438 520 Z" fill="#3a2410"/>');
b.add('<path d="M374 520 L374 476 A26 24 0 0 1 426 476 L426 520 Z" fill="#ffb84d"/>');
b.add('<path d="M374 520 L374 476 A26 24 0 0 1 400 452 L400 520 Z" fill="#ffd98a" opacity="0.8"/>');
// banners hanging either side of the gate (blank, gold-fringed)
for (const bx of [306, 462]) { b.add('<rect x="' + bx + '" y="420" width="30" height="64" rx="4" fill="#7a3b8f"/><path d="M' + bx + ' 484 l15 12 l15 -12 Z" fill="#7a3b8f"/><circle cx="' + (bx + 15) + '" cy="444" r="8" fill="' + brass + '"/>'); }
// the moat (lower third): reflections, ripples, lily pads, swans
b.add('<path d="M0 640 L800 640 L800 1200 L0 1200 Z" fill="#3a6f8c"/>');
b.add('<path d="M0 640 L800 640 L800 664 L0 664 Z" fill="#57a7b0" opacity="0.45"/>');
// castle reflection: soft flipped shapes, broken by ripple cuts
b.add('<g opacity="0.20" fill="#e8a7b4"><rect x="252" y="668" width="92" height="90" rx="14"/><rect x="456" y="668" width="92" height="90" rx="14"/><rect x="330" y="668" width="140" height="120" rx="12"/><rect x="252" y="668" width="296" height="44"/></g>');
for (let i = 0; i < 9; i++) { const x = b.rr(258, 520), y = b.rr(682, 782), w = b.rr(22, 52); b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -6 ' + w.toFixed(0) + ' 0" stroke="#3a6f8c" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.55"/>'); }
b.add('<ellipse cx="400" cy="700" rx="30" ry="9" fill="#ffd98a" opacity="0.4"/>');
for (let i = 0; i < 40; i++) { const x = b.rr(14, 786), y = b.rr(690, 1180), w = b.rr(16, 54); if (x > 320 && x < 480 && y < 1060) continue; b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -6 ' + w.toFixed(0) + ' 0" stroke="#8fd0dc" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="' + b.rr(0.3, 0.55).toFixed(2) + '"/>'); }
for (const lp of [[150, 900], [648, 960], [220, 1060]]) { b.add('<ellipse cx="' + lp[0] + '" cy="' + lp[1] + '" rx="24" ry="8" fill="#4c8a50"/><path d="M' + lp[0] + ' ' + lp[1] + ' L' + (lp[0] + 20) + ' ' + (lp[1] - 3) + '" stroke="#3a6f8c" stroke-width="3"/>'); b.add('<circle cx="' + (lp[0] + 4) + '" cy="' + (lp[1] - 9) + '" r="6.4" fill="#e86a8a"/>'); }
const swan = (x, y, sc, flip) => '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -sc : sc) + ' ' + sc + ')"><ellipse cx="0" cy="0" rx="30" ry="15" fill="#f8f5ec"/><path d="M-26 -4 q-12 -10 -6 -20" fill="none" stroke="#f8f5ec" stroke-width="6" stroke-linecap="round"/><path d="M22 -6 q14 -24 6 -38" fill="none" stroke="#f8f5ec" stroke-width="9" stroke-linecap="round"/><circle cx="29" cy="-44" r="9.4" fill="#f8f5ec"/><path d="M37 -45 l13 3 l-12 6 Z" fill="#e8792e"/><circle cx="32" cy="-46" r="1.7" fill="#26333a"/><ellipse cx="-4" cy="16" rx="24" ry="4.6" fill="#8fd0dc" opacity="0.5"/></g>';
b.add(swan(196, 830, 1, false)); b.add(swan(614, 884, 0.88, true));
// THE DRAWBRIDGE (centre, leading from the gate down to the viewer)
b.add('<path d="M356 1200 L382 660 L418 660 L444 1200 Z" fill="#a9743f"/>');
for (let i = 0; i < 8; i++) { const y = 700 + i * 62, wdt = 26 + i * 4.4; b.add('<path d="M' + (400 - wdt) + ' ' + y + ' L' + (400 + wdt) + ' ' + y + '" stroke="#7d5027" stroke-width="6"/>'); }
b.add('<path d="M356 1200 L382 660 M444 1200 L418 660" stroke="#5d3a1a" stroke-width="8"/>');
// bridge chains + lantern posts + bunting
b.add('<path d="M382 668 Q330 800 322 940 M418 668 Q470 800 478 940" fill="none" stroke="#37474e" stroke-width="5"/>');
for (const lp of [[330, 950], [470, 950], [352, 800], [448, 800]]) { b.add('<rect x="' + (lp[0] - 4) + '" y="' + (lp[1] - 52) + '" width="8" height="52" fill="#5d3f1f"/>'); b.lantern(lp[0], lp[1] - 64, 0.92, brass); }
{ const cols = ['#d94f3d', '#f2a83e', '#39d353', '#57a7b0', '#e86a8a']; for (let i = 1; i < 7; i++) { const t = i / 7, x = 330 + 140 * t, y = 950 - t * 150 + Math.sin(t * Math.PI) * 12; b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l9 4 l-3 14 l-11 -7 Z" fill="' + cols[i % 5] + '"/>'); } }
// flower meadows on both banks at the foot
for (let i = 0; i < 20; i++) { const x = i % 2 ? b.rr(560, 786) : b.rr(14, 240), y = b.rr(1020, 1180); b.add('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(4.6, 8.6).toFixed(0) + '" fill="' + (i % 3 ? '#e86a8a' : '#fff3d0') + '"/><path d="M' + x.toFixed(0) + ' ' + (y + 6) + ' L' + x.toFixed(0) + ' ' + (y + 16) + '" stroke="#3e7d4c" stroke-width="3"/>'); }
for (let i = 0; i < 16; i++) { const x = b.rr(16, 784), y = b.rr(920, 1180), w = b.rr(16, 50); if (x > 322 && x < 478) continue; b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q' + (w / 2).toFixed(0) + ' -6 ' + w.toFixed(0) + ' 0" stroke="#8fd0dc" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="' + b.rr(0.3, 0.5).toFixed(2) + '"/>'); }
b.grain(640);
b.vignette();
return b.svg();
}
M['mural-301-310']=scene301().svg;
M['mural-311-320']=scene311().svg;
M['mural-321-330']=scene321().svg;
M['mural-331-340']=scene331().svg;
M['mural-341-350']=scene341().svg;
M['mural-351-360']=scene351().svg;
M['mural-361-370']=scene361().svg;
M['mural-371-380']=scene371().svg;
M['mural-381-390']=scene381().svg;
M['mural-391-400']=scene391().svg;
M['mural-401-410']=scene401().svg;
M['mural-411-420']=scene411().svg;
M['mural-421-430']=scene421().svg;
M['mural-431-440']=scene431().svg;
M['mural-441-450']=scene441().svg;
M['mural-451-460']=scene451().svg;
M['mural-461-470']=scene461().svg;
M['mural-471-480']=scene471().svg;
M['mural-481-490']=scene481().svg;
M['mural-491-500']=scene491().svg;
})();
(function(){
// ---------- shared helpers (same machinery family as designs-mural.js) ----------
function rng(seed) { let t = seed >>> 0; return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; }; }
function polar(cx, cy, r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
function gearD(cx, cy, rTip, rRoot, teeth, rot) {
const pitch = Math.PI * 2 / teeth;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let d = '';
for (let deg = 0; deg < 360; deg += 1) {
const th = deg * Math.PI / 180 + (rot || 0), ph = ((th % pitch) + pitch) % pitch / pitch;
const dist = Math.abs(ph - 0.5) * 2;
const r = rRoot + (rTip - rRoot) * (1 - sstep(0.34, 0.58, dist));
const p = polar(cx, cy, r, th - Math.PI / 2);
d += (deg === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
}
return d + 'Z';
}

// Scene builder: collects defs + body, seeded rng per scene.
function Scene(seed, p) {
this.R = rng(seed); this.p = p; this.S = ''; this.DEFS = '';
const b = this; this.rr = (a, c) => a + b.R() * (c - a);
}
Scene.prototype.add = function (s) { this.S += s; };
Scene.prototype.defs = function (s) { this.DEFS += s; };
Scene.prototype.lin = function (id, stops, x2, y2) {
this.defs('<linearGradient id="' + this.p + id + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 === undefined ? 1 : y2) + '">' +
stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>').join('') + '</linearGradient>');
return 'url(#' + this.p + id + ')';
};
Scene.prototype.rad = function (id, stops) {
this.defs('<radialGradient id="' + this.p + id + '" cx="0.5" cy="0.5" r="0.5">' +
stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + s[2] + '"/>').join('') + '</radialGradient>');
return 'url(#' + this.p + id + ')';
};
// sky band (deliberately calm top ~38%; payoff lives below y=430)
Scene.prototype.sky = function (top, mid, bot, sunX, sunY, sunR, sunCol) {
const g = this.lin('sky', [[0, top], [0.55, mid], [1, bot]]);
this.add('<rect x="0" y="0" width="800" height="480" fill="' + g + '"/>');
const glow = this.rad('sunG', [[0, '#fff3cf', 0.85], [1, '#fff3cf', 0]]);
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + (sunR * 1.55) + '" fill="' + glow + '"/>');
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + sunR + '" fill="' + sunCol + '"/>');
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + (sunR * 0.8) + '" fill="#fff6d8" opacity="0.65"/>');
const cloud = (cx, cy, sc, op) => {
let s = '<g fill="#fff3d0" opacity="' + op + '">';
const puffs = [[-70, 6, 42], [-34, -12, 52], [14, -16, 58], [58, -2, 44], [88, 10, 30], [-2, 10, 62]];
for (const q of puffs) s += '<ellipse cx="' + (cx + q[0] * sc) + '" cy="' + (cy + q[1] * sc) + '" rx="' + q[2] * sc + '" ry="' + (q[2] * 0.52 * sc) + '"/>';
s += '<rect x="' + (cx - 105 * sc) + '" y="' + cy + '" width="' + 210 * sc + '" height="' + 14 * sc + '" rx="' + 7 * sc + '"/></g>';
this.add(s);
};
cloud(140, 120, 0.8, 0.8); cloud(650, 88, 0.62, 0.75); cloud(690, 200, 0.48, 0.6); cloud(100, 250, 0.52, 0.55);
const bird = (x, y, sc, op) => '<path d="M' + (x - 13 * sc) + ' ' + y + ' Q' + (x - 5 * sc) + ' ' + (y - 9 * sc) + ' ' + x + ' ' + y +
' Q' + (x + 5 * sc) + ' ' + (y - 9 * sc) + ' ' + (x + 13 * sc) + ' ' + y + '" fill="none" stroke="#7a4d16" stroke-width="' + (3 * sc) + '" stroke-linecap="round" opacity="' + op + '"/>';
this.add(bird(170, 165, 1, 0.5) + bird(215, 138, 0.7, 0.42) + bird(610, 150, 0.85, 0.48) + bird(655, 122, 0.6, 0.38));
};
// dusk/night sky: gradient, moon, stars, one calm cloud band
Scene.prototype.duskSky = function (top, mid, bot, moonX, moonY) {
const g = this.lin('sky', [[0, top], [0.55, mid], [1, bot]]);
this.add('<rect x="0" y="0" width="800" height="480" fill="' + g + '"/>');
const glow = this.rad('moonG', [[0, '#fdf6d8', 0.5], [1, '#fdf6d8', 0]]);
this.add('<circle cx="' + moonX + '" cy="' + moonY + '" r="105" fill="' + glow + '"/>');
this.add('<circle cx="' + moonX + '" cy="' + moonY + '" r="52" fill="#fdf3cf"/>');
this.add('<circle cx="' + (moonX - 20) + '" cy="' + (moonY - 10) + '" r="9" fill="#e8d9ae" opacity="0.7"/>');
this.add('<circle cx="' + (moonX + 14) + '" cy="' + (moonY + 16) + '" r="6.5" fill="#e8d9ae" opacity="0.6"/>');
let s = '';
for (let i = 0; i < 70; i++) {
const x = this.rr(14, 786), y = this.rr(16, 380), r = this.rr(1.4, 3.4);
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + r.toFixed(1) + '" fill="#fff6d8" opacity="' + this.rr(0.35, 0.9).toFixed(2) + '"/>';
if (i % 9 === 0) s += '<path d="M' + x.toFixed(0) + ' ' + (y - 7) + ' L' + x.toFixed(0) + ' ' + (y + 7) + ' M' + (x - 7) + ' ' + y + ' L' + (x + 7) + ' ' + y + '" stroke="#fff6d8" stroke-width="1.6" opacity="0.5"/>';
}
this.add(s);
this.add('<g fill="#e9d9f2" opacity="0.35"><ellipse cx="150" cy="300" rx="120" ry="20"/><ellipse cx="640" cy="250" rx="140" ry="22"/></g>');
};
// ground base + shading patches + dense stone speckle (texture richness)
Scene.prototype.ground = function (top, mid, bot, speckleCols, nStones) {
const g = this.lin('gnd', [[0, top], [0.4, mid], [1, bot]]);
this.add('<rect x="0" y="452" width="800" height="748" fill="' + g + '"/>');
for (let i = 0; i < 24; i++) {
this.add('<ellipse cx="' + this.rr(20, 780).toFixed(0) + '" cy="' + this.rr(500, 1180).toFixed(0) + '" rx="' + this.rr(40, 130).toFixed(0) + '" ry="' + this.rr(10, 30).toFixed(0) + '" fill="#3d2c16" opacity="' + this.rr(0.04, 0.11).toFixed(2) + '"/>');
}
let s = '';
const n = nStones || 820;
for (let i = 0; i < n; i++) {
const y = 490 + Math.pow(this.R(), 0.8) * 700, x = this.rr(8, 792);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + this.rr(1.6, 5.2).toFixed(1) + '" ry="' + this.rr(1, 3).toFixed(1) + '" fill="' + speckleCols[(this.R() * speckleCols.length) | 0] + '" opacity="' + this.rr(0.22, 0.48).toFixed(2) + '"/>';
}
this.add(s);
};
// cobblestone field for Old Town scenes (drawn over ground base)
Scene.prototype.cobbles = function (y0, colA, colB, ink) {
let s = '';
let row = 0;
for (let y = y0; y < 1196; y += 33, row++) {
const off = (row % 2) * 30;
for (let x = -20 + off; x < 820; x += 59) {
const w = this.rr(24, 30), h = this.rr(9, 12.5);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + w.toFixed(1) + '" ry="' + h.toFixed(1) + '" fill="' + (this.R() < 0.5 ? colA : colB) + '" stroke="' + ink + '" stroke-width="1.6" opacity="0.9"/>';
}
}
this.add(s);
};
// perspective track pair converging to VP
Scene.prototype.track = function (bx, hw, n, vp, rail, tie, tieTop) {
const VP = vp || [400, 474];
let g = '';
g += '<path d="M' + (bx - hw * 1.62) + ' 1200 L' + (VP[0] - 13) + ' ' + VP[1] + ' L' + (VP[0] + 13) + ' ' + VP[1] + ' L' + (bx + hw * 1.62) + ' 1200 Z" fill="#7d6242" opacity="0.85"/>';
for (let i = 0; i < n; i++) {
const t = Math.pow(i / n, 1.32), y = 1200 - (1200 - VP[1]) * t;
const x = bx + (VP[0] - bx) * t, halfW = hw * (1 - t) + 3, hgt = Math.max(2.4, 15 * (1 - t) + 2), w = halfW * 1.52;
g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + hgt.toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="' + tie + '"/>';
g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + (hgt * 0.38).toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="' + tieTop + '" opacity="0.8"/>';
}
for (const sgn of [-1, 1]) {
const bxr = bx + sgn * hw, vxr = VP[0] + sgn * 5, wBot = 8.5, wTop = 1.6;
g += '<path d="M' + (bxr - wBot / 2) + ' 1200 L' + (bxr + wBot / 2) + ' 1200 L' + (vxr + wTop / 2) + ' ' + VP[1] + ' L' + (vxr - wTop / 2) + ' ' + VP[1] + ' Z" fill="' + rail + '"/>';
g += '<path d="M' + (bxr - wBot * 0.22) + ' 1200 L' + (bxr + wBot * 0.1) + ' 1200 L' + (vxr + wTop * 0.1) + ' ' + VP[1] + ' L' + (vxr - wTop * 0.22) + ' ' + VP[1] + ' Z" fill="#d7e3e8" opacity="0.8"/>';
}
this.add(g);
};
// brick wall with per-brick variation (architecture texture)
Scene.prototype.bricks = function (x, y, w, h, bh, cols, palette, ink) {
let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + palette[0] + '"/>';
const rows = Math.floor(h / bh), bw = w / cols;
for (let r = 0; r < rows; r++) {
const off = (r % 2) * bw * 0.5;
for (let c = -1; c < cols + 1; c++) {
const bx = x + c * bw + off; if (bx + bw < x || bx > x + w) continue;
s += '<rect x="' + bx.toFixed(1) + '" y="' + (y + r * bh + 1.4) + '" width="' + (bw - 2.6).toFixed(1) + '" height="' + (bh - 2.8).toFixed(1) + '" rx="2" fill="' + palette[(this.R() * palette.length) | 0] + '" opacity="0.92"/>';
}
}
s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + ink + '" stroke-width="4"/>';
this.add(s);
};
Scene.prototype.grass = function (n, avoid) {
let s = '<g stroke="#3e7d4c" stroke-linecap="round" fill="none">';
let placed = 0, guard = 0;
while (placed < n && guard++ < n * 8) {
const x = this.rr(16, 784), y = this.rr(540, 1180);
if (avoid && avoid(x, y)) continue;
const sc = this.rr(0.7, 1.25);
for (let b = -2; b <= 2; b++) s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' Q' + (x + b * 5 * sc).toFixed(0) + ' ' + (y - 9 * sc).toFixed(0) + ' ' + (x + b * 8.5 * sc).toFixed(0) + ' ' + (y - 15 * sc).toFixed(0) + '" stroke-width="' + (2.6 * sc).toFixed(1) + '" opacity="0.8"/>';
placed++;
}
this.add(s + '</g>');
};
// fine micro-texture over the ground plane (stone flecks + worn flecks)
Scene.prototype.grain = function (n) {
const cols = ['#5d4630', '#a5875f', '#c2a878', '#4e3823', '#8a6a42'];
let s = '';
for (let i = 0; i < n; i++) {
const y = 470 + Math.pow(this.R(), 0.75) * 720, x = this.rr(6, 794);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + this.rr(1.4, 4.6).toFixed(1) + '" ry="' + this.rr(0.9, 2.6).toFixed(1) + '" fill="' + cols[(this.R() * cols.length) | 0] + '" opacity="' + this.rr(0.18, 0.4).toFixed(2) + '"/>';
}
for (let i = 0; i < Math.floor(n / 2); i++) {
const x = this.rr(10, 780), y = this.rr(500, 1180), a = this.rr(0, 3.14), l = this.rr(8, 26);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + (x + Math.cos(a) * l).toFixed(0) + ' ' + (y + Math.sin(a) * l).toFixed(0) + '" stroke="#3d2c16" stroke-width="1.6" opacity="0.16"/>';
}
this.add(s);
};
Scene.prototype.vignette = function () {
const v = this.rad('vig', [[0.62, '#3c2208', 0], [1, '#3c2208', 0.16]]);
this.add('<rect x="0" y="0" width="800" height="1200" fill="' + v + '"/>');
};
Scene.prototype.svg = function () {
const out = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>' + this.DEFS + '</defs>' + this.S + '</svg>';
return { svg: out, elements: (out.match(/<(path|circle|ellipse|rect|line|polyline|polygon)\b/g) || []).length };
};
// ---- small shared props (all return closed groups) ----
Scene.prototype.bunting = function (x0, y0, x1, y1, n, cols, drop) {
let s = '<path d="M' + x0 + ' ' + y0 + ' Q' + ((x0 + x1) / 2) + ' ' + (Math.max(y0, y1) + (drop || 46)) + ' ' + x1 + ' ' + y1 + '" fill="none" stroke="#5d3f1f" stroke-width="3"/>';
for (let i = 1; i <= n; i++) {
const t = i / (n + 1), mt = 1 - t;
const x = mt * mt * x0 + 2 * mt * t * ((x0 + x1) / 2) + t * t * x1;
const y = mt * mt * y0 + 2 * mt * t * (Math.max(y0, y1) + (drop || 46)) + t * t * y1;
s += '<path d="M' + (x - 11) + ' ' + y.toFixed(0) + ' L' + (x + 11) + ' ' + y.toFixed(0) + ' L' + x + ' ' + (y + 24) + ' Z" fill="' + cols[i % cols.length] + '"/>';
}
return s;
};
Scene.prototype.lampPost = function (x, y, s, lit) {
let g = '<rect x="' + (x - 3.4 * s) + '" y="' + (y - 96 * s) + '" width="' + (6.8 * s) + '" height="' + (96 * s) + '" rx="' + (3 * s) + '" fill="#37474e"/>';
g += '<circle cx="' + x + '" cy="' + (y - 104 * s) + '" r="' + (17 * s) + '" fill="#ffd98a" opacity="' + (lit ? 0.3 : 0.12) + '"/>';
g += '<rect x="' + (x - 9 * s) + '" y="' + (y - 118 * s) + '" width="' + (18 * s) + '" height="' + (24 * s) + '" rx="' + (6 * s) + '" fill="#26333a"/>';
g += '<circle cx="' + x + '" cy="' + (y - 106 * s) + '" r="' + (6 * s) + '" fill="' + (lit ? '#fff3cf' : '#ffd98a') + '"/>';
g += '<path d="M' + (x - 12 * s) + ' ' + (y - 118 * s) + ' L' + x + ' ' + (y - 130 * s) + ' L' + (x + 12 * s) + ' ' + (y - 118 * s) + ' Z" fill="#26333a"/>';
return g;
};
Scene.prototype.crate = function (x, y, w, col, ink) {
let g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (w * 0.78) + '" rx="5" fill="' + col + '" stroke="' + ink + '" stroke-width="3.6"/>';
g += '<path d="M' + x + ' ' + (y + w * 0.39) + ' L' + (x + w) + ' ' + (y + w * 0.39) + ' M' + (x + w / 2) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y + w * 0.78) + '" stroke="' + ink + '" stroke-width="3" opacity="0.55"/>';
g += '<path d="M' + (x + 5) + ' ' + (y + 5) + ' L' + (x + w - 5) + ' ' + (y + w * 0.73) + ' M' + (x + w - 5) + ' ' + (y + 5) + ' L' + (x + 5) + ' ' + (y + w * 0.73) + '" stroke="' + ink + '" stroke-width="2.4" opacity="0.35"/>';
return g;
};
Scene.prototype.pumpkin = function (x, y, r, col) {
let g = '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 0.82) + '" fill="' + col + '"/>';
for (const k of [-0.55, 0, 0.55]) g += '<path d="M' + (x + k * r) + ' ' + (y - r * 0.8) + ' Q' + (x + k * r * 1.25) + ' ' + y + ' ' + (x + k * r) + ' ' + (y + r * 0.8) + '" fill="none" stroke="#a03e22" stroke-width="2.6" opacity="0.55"/>';
g += '<path d="M' + (x - 4) + ' ' + (y - r * 0.82) + ' Q' + x + ' ' + (y - r * 1.14) + ' ' + (x + 9) + ' ' + (y - r * 0.98) + '" fill="none" stroke="#3e7d4c" stroke-width="5" stroke-linecap="round"/>';
g += '<ellipse cx="' + (x - r * 0.34) + '" cy="' + (y - r * 0.3) + '" rx="' + (r * 0.2) + '" ry="' + (r * 0.13) + '" fill="#ffb37a" opacity="0.65"/>';
return g;
};
Scene.prototype.barrel = function (x, y, w, col, ink) {
const h = w * 1.18;
let g = '<path d="M' + x + ' ' + y + ' Q' + (x - w * 0.09) + ' ' + (y + h / 2) + ' ' + x + ' ' + (y + h) + ' L' + (x + w) + ' ' + (y + h) + ' Q' + (x + w * 1.09) + ' ' + (y + h / 2) + ' ' + (x + w) + ' ' + y + ' Z" fill="' + col + '" stroke="' + ink + '" stroke-width="3.4"/>';
for (const t of [0.2, 0.52, 0.84]) g += '<path d="M' + (x - w * 0.05) + ' ' + (y + h * t) + ' L' + (x + w * 1.05) + ' ' + (y + h * t) + '" stroke="' + ink + '" stroke-width="4" opacity="0.75"/>';
for (let i = 1; i < 4; i++) g += '<path d="M' + (x + w * i / 4) + ' ' + (y + 3) + ' L' + (x + w * i / 4) + ' ' + (y + h - 3) + '" stroke="' + ink + '" stroke-width="2" opacity="0.4"/>';
return g;
};
Scene.prototype.tree = function (x, y, s, leaf, leafD) {
let g = '<path d="M' + (x - 7 * s) + ' ' + y + ' L' + (x - 4 * s) + ' ' + (y - 62 * s) + ' L' + (x + 4 * s) + ' ' + (y - 62 * s) + ' L' + (x + 7 * s) + ' ' + y + ' Z" fill="#6e4f30"/>';
g += '<path d="M' + x + ' ' + (y - 52 * s) + ' L' + (x - 30 * s) + ' ' + (y - 92 * s) + ' M' + x + ' ' + (y - 58 * s) + ' L' + (x + 28 * s) + ' ' + (y - 96 * s) + '" stroke="#6e4f30" stroke-width="' + (6 * s) + '" stroke-linecap="round" fill="none"/>';
const blobs = [[0, -118, 52], [-42, -94, 38], [42, -96, 40], [-16, -140, 36], [24, -138, 34]];
for (const q of blobs) g += '<circle cx="' + (x + q[0] * s) + '" cy="' + (y + q[1] * s) + '" r="' + (q[2] * s) + '" fill="' + leaf + '"/>';
for (const q of blobs) g += '<circle cx="' + (x + q[0] * s - 10 * s) + '" cy="' + (y + q[1] * s - 9 * s) + '" r="' + (q[2] * 0.42 * s) + '" fill="' + leafD + '" opacity="0.75"/>';
return g;
};

const INK = '#4a3418';
const TEAL_D = '#0d4a50', TEAL = '#14666b', TEAL_L = '#1b7f86';
const PLUM_D = '#4c2560', PLUM = '#7a3b8f', PLUM_L = '#9a5bb0';
const CREAM = '#fff6df';
void INK; void TEAL_D; void TEAL; void TEAL_L; void PLUM_D; void PLUM; void PLUM_L; void CREAM;

// ================================================================
// 501-510 · SPLITWORKS GATE (L510) — harvest tram depot: a plump
// front-on tram at the depot arch, catenary wires, pumpkin crates
// and hay from the block's Market half in the foreground.
// ================================================================
function scene501() {
const b = new Scene(501510, 'a');
const tramG = b.lin('tram', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']], 0.35);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 268, 226, 92, '#ffedb8');
// skyline: depot shed left, chimneys, water tower right
b.add('<g fill="#8a6238"><path d="M8 478 L8 360 L148 308 L288 360 L288 478 Z"/><path d="M-4 366 L148 304 L300 366 L286 384 L148 332 L10 384 Z" fill="#75512c"/></g>');
b.add('<path d="M102 478 L102 410 A46 40 0 0 1 194 410 L194 478 Z" fill="#46300f" opacity="0.9"/>');
b.add('<rect x="330" y="336" width="24" height="142" fill="#8a6238"/><rect x="326" y="326" width="32" height="14" rx="3" fill="#75512c"/>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (346 + i * 6) + '" cy="' + (298 - i * 18) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.48 - i * 0.05) + '"/>');
b.add('<g stroke="#75512c" stroke-width="7" stroke-linecap="round"><path d="M612 478 L632 380"/><path d="M724 478 L704 380"/><path d="M620 436 L716 436" stroke-width="5"/></g>');
b.add('<path d="M592 380 L592 322 Q592 306 608 306 L728 306 Q744 306 744 322 L744 380 Q668 396 592 380 Z" fill="#8a6238"/>');
b.add('<path d="M580 308 L668 264 L756 308 L740 318 L668 278 L596 318 Z" fill="#75512c"/>');
b.add('<circle cx="668" cy="338" r="11" fill="#ffe9ae" opacity="0.9"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 780);
b.track(400, 96, 17);
b.track(46, 60, 13); b.track(754, 60, 13);
// catenary: poles + contact wire + droppers
b.add('<g stroke="#37474e" stroke-linecap="round"><path d="M64 880 L64 452 M736 880 L736 452" stroke-width="9"/><path d="M64 470 L400 452 L736 470" stroke-width="4.4" fill="none"/><path d="M40 452 L760 452" stroke-width="3.4"/></g>');
for (let i = 0; i < 9; i++) { const x = 96 + i * 76; b.add('<path d="M' + x + ' 452 L' + x + ' ' + (466 - Math.abs(i - 4) * 2) + '" stroke="#37474e" stroke-width="2.6"/>'); }
// TRAM hero, front-on, centre
b.add('<ellipse cx="400" cy="992" rx="225" ry="29" fill="#3d2c16" opacity="0.3"/>');
// pantograph (behind body, up to the wire)
b.add('<g stroke="#26333a" stroke-width="6" stroke-linecap="round"><path d="M352 566 L400 486 L448 566 M352 566 L448 512 M448 566 L352 512"/><path d="M366 478 L434 478" stroke-width="7"/></g>');
// body: plump rounded car
b.add('<path d="M252 664 Q252 586 330 566 L470 566 Q548 586 548 664 L548 918 Q548 952 514 952 L286 952 Q252 952 252 918 Z" fill="' + tramG + '" stroke="#0d4a50" stroke-width="6"/>');
// cream roof band + blank route disc
b.add('<path d="M252 664 Q252 586 330 566 L470 566 Q548 586 548 664 L548 690 L252 690 Z" fill="' + CREAM + '" opacity="0.92"/>');
b.add('<circle cx="400" cy="606" r="27" fill="' + CREAM + '" stroke="' + brass + '" stroke-width="0"/>');
b.add('<circle cx="400" cy="604" r="26" fill="#fdf3da" stroke="#c06f1d" stroke-width="5"/>');
b.add('<path d="M400 584 L406 598 L421 599 L410 608 L414 622 L400 614 L386 622 L390 608 L379 599 L394 598 Z" fill="#e79a3c"/>');
// windshield with mullions
b.add('<rect x="298" y="706" width="204" height="118" rx="26" fill="' + winG + '" stroke="#0d4a50" stroke-width="6"/>');
b.add('<path d="M400 706 L400 824 M298 765 L502 765" stroke="#0d4a50" stroke-width="5" opacity="0.75"/>');
b.add('<path d="M318 726 L392 726 L360 806 L318 806 Z" fill="#fff8e2" opacity="0.5"/>');
// brass bell on the roof centre
b.add('<path d="M386 560 Q400 528 414 560 L420 574 L380 574 Z" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/>');
b.add('<circle cx="400" cy="578" r="5" fill="#8f4f16"/>');
// side ribs + door seams
for (const rx of [272, 522]) b.add('<path d="M' + rx + ' 700 L' + rx + ' 930" stroke="#0d4a50" stroke-width="4" opacity="0.55"/>');
for (let i = 0; i < 3; i++) b.add('<path d="M252 ' + (856 + i * 26) + ' L548 ' + (856 + i * 26) + '" stroke="#0d4a50" stroke-width="3" opacity="0.4"/>');
// headlights + glow
for (const hx of [302, 498]) {
b.add('<circle cx="' + hx + '" cy="872" r="30" fill="#ffd98a" opacity="0.3"/>');
b.add('<circle cx="' + hx + '" cy="872" r="19" fill="#fdf3da" stroke="' + brass + '" stroke-width="0"/>');
b.add('<circle cx="' + hx + '" cy="872" r="18" fill="#fff8e2" stroke="#c06f1d" stroke-width="4"/>');
b.add('<circle cx="' + (hx - 5) + '" cy="866" r="5.4" fill="#ffffff"/>');
}
// skirt + wheels + coupler
b.add('<rect x="262" y="928" width="276" height="26" rx="9" fill="#37474e"/>');
for (const wx of [316, 484]) b.add('<circle cx="' + wx + '" cy="972" r="33" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="' + wx + '" cy="972" r="12" fill="#66757c"/>');
b.add('<path d="M382 954 L418 954 L410 984 L390 984 Z" fill="#37474e"/>');
// foreground: pumpkin crates left, hay bale + pumpkins right, signal disc
b.add(b.crate(56, 986, 104, '#a9743f', '#5d3a1a') + b.crate(76, 902, 96, '#b5854e', '#5d3a1a'));
b.add(b.pumpkin(96, 972, 30, '#e8762a') + b.pumpkin(140, 984, 24, '#f08a35') + b.pumpkin(112, 890, 25, '#e8762a'));
b.add('<g><rect x="616" y="946" width="128" height="66" rx="30" fill="#e8c268" stroke="#b98d3e" stroke-width="4"/><path d="M640 950 Q636 978 640 1008 M680 946 L680 1012 M720 950 Q724 978 720 1008" stroke="#b98d3e" stroke-width="4" fill="none" opacity="0.7"/><path d="M628 962 L732 996 M732 962 L628 996" stroke="#c99b45" stroke-width="3.4" opacity="0.6"/></g>');
b.add(b.pumpkin(648, 1064, 27, '#e8762a') + b.pumpkin(706, 1080, 21, '#f5a83e'));
b.add('<rect x="566" y="1024" width="30" height="16" rx="4" fill="#37474e"/><rect x="577" y="962" width="8" height="66" fill="#37474e"/><circle cx="581" cy="942" r="19" fill="' + CREAM + '" stroke="#26333a" stroke-width="4"/><path d="M562 942 A19 19 0 0 1 600 942 Z" fill="#e5484d"/>');
b.add('<path d="' + gearD(238, 1096, 27, 20, 8, 0.4) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/><circle cx="238" cy="1096" r="8.6" fill="#86643f" stroke="#8f4f16" stroke-width="3"/>');
b.add(b.barrel(452, 1052, 56, '#8a5a2e', '#543e20'));
b.grass(22, (x, y) => x > 210 && x < 590 && y > 520 && y < 1030);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 511-520 · OLD TOWN GATE (L520) — the toy workshop: a storybook
// toyshop with a glowing toy-filled window, a giant wooden
// rainbow stacker by the door, bunting borrowed from the pier fair.
// ================================================================
function scene511() {
const b = new Scene(511520, 'a');
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
b.sky('#ffedbe', '#f9c98e', '#f0a35e', 618, 210, 84, '#fff0c0');
// storybook rooftops silhouette
b.add('<g fill="#7a4a63"><path d="M0 478 L0 396 L86 356 L172 396 L172 478 Z"/><path d="M628 478 L628 384 L716 340 L800 384 L800 478 Z"/><path d="M-6 402 L86 350 L178 402 L164 416 L86 372 L8 416 Z" fill="#5d3750"/><path d="M622 390 L716 334 L806 390 L792 404 L716 356 L636 404 Z" fill="#5d3750"/></g>');
for (const wx of [66, 700]) b.add('<rect x="' + wx + '" y="408" width="18" height="24" rx="3" fill="#ffe9ae" opacity="0.85"/>');
b.add('<rect x="742" y="298" width="17" height="52" fill="#7a4a63"/><rect x="738" y="290" width="25" height="11" rx="3" fill="#5d3750"/>');
b.ground('#8a6a52', '#75543e', '#5d4030', ['#4e3823', '#8a6a42', '#a5875f', '#3d2c16'], 560);
b.cobbles(706, '#9a7c66', '#86644e', '#5d4030');
// SHOPFRONT hero
b.add('<ellipse cx="400" cy="986" rx="272" ry="26" fill="#2e1f14" opacity="0.28"/>');
b.bricks(168, 512, 464, 448, 26, 10, ['#a55a78', '#b4688a', '#9a4f6e', '#bb7694'], '#5d2f42');
// roof: pitched plum with scalloped tile rows
b.add('<path d="M138 522 L400 396 L662 522 L630 548 L400 432 L170 548 Z" fill="' + PLUM + '" stroke="' + PLUM_D + '" stroke-width="5" stroke-linejoin="round"/>');
for (let i = 0; i < 12; i++) b.add('<path d="M' + (196 + i * 34) + ' ' + (486 - Math.abs(i - 5.5) * 9) + ' a17 12 0 0 1 34 0" fill="none" stroke="' + PLUM_D + '" stroke-width="3.4" opacity="0.6"/>');
b.add('<rect x="386" y="382" width="28" height="34" rx="5" fill="#8a4a5e"/><rect x="381" y="374" width="38" height="12" rx="4" fill="#5d2f42"/>');
// hanging sign: bracket + disc with a star (no letters)
b.add('<path d="M632 560 L700 560 L700 596" fill="none" stroke="#37474e" stroke-width="7" stroke-linecap="round"/>');
b.add('<circle cx="700" cy="628" r="31" fill="#fdf3da" stroke="#c06f1d" stroke-width="5"/>');
b.add('<path d="M700 606 L706 620 L721 621 L710 631 L714 646 L700 638 L686 646 L690 631 L679 621 L694 620 Z" fill="#e79a3c"/>');
// big glowing window with toys inside
b.add('<rect x="206" y="612" width="252" height="272" rx="16" fill="' + winG + '" stroke="#5d2f42" stroke-width="7"/>');
b.add('<path d="M206 748 L458 748 M332 612 L332 884" stroke="#5d2f42" stroke-width="6" opacity="0.8"/>');
// toy train inside the window (lower pane)
b.add('<g><rect x="238" y="806" width="82" height="42" rx="9" fill="#c65a35"/><rect x="252" y="782" width="34" height="26" rx="6" fill="#a03e22"/><rect x="330" y="818" width="52" height="30" rx="8" fill="#14666b"/><rect x="392" y="818" width="52" height="30" rx="8" fill="#e79a3c"/><circle cx="262" cy="856" r="11" fill="#26333a"/><circle cx="300" cy="856" r="11" fill="#26333a"/><circle cx="356" cy="856" r="9" fill="#26333a"/><circle cx="418" cy="856" r="9" fill="#26333a"/><rect x="232" y="864" width="218" height="7" rx="3" fill="#5d3f1f"/></g>');
// blocks stack + teddy in the upper panes
b.add('<g stroke="#5d3f1f" stroke-width="3"><rect x="238" y="694" width="40" height="40" rx="7" fill="#e5484d"/><rect x="282" y="694" width="40" height="40" rx="7" fill="#39d353"/><rect x="260" y="654" width="40" height="40" rx="7" fill="#f5b82e"/></g>');
b.add('<path d="M258 674 L278 714 L238 714 Z" fill="#fdf3da" opacity="0.85"/><circle cx="302" cy="714" r="12" fill="#fdf3da" opacity="0.85"/>');
b.add('<g fill="#b5854e"><ellipse cx="404" cy="716" rx="24" ry="20"/><circle cx="404" cy="688" r="17"/><circle cx="388" cy="674" r="7"/><circle cx="420" cy="674" r="7"/><ellipse cx="404" cy="692" rx="9" ry="7" fill="#e8cf9e"/><circle cx="398" cy="686" r="2.4" fill="#26333a"/><circle cx="410" cy="686" r="2.4" fill="#26333a"/></g>');
// door with arch + step
b.add('<path d="M500 884 L500 668 A42 40 0 0 1 584 668 L584 884 Z" fill="' + TEAL + '" stroke="#0d4a50" stroke-width="6"/>');
b.add('<path d="M516 700 A26 24 0 0 1 568 700 L568 760 L516 760 Z" fill="#ffe9ae" opacity="0.9"/>');
b.add('<circle cx="572" cy="796" r="5.4" fill="#f6cd7d"/>');
b.add('<rect x="486" y="884" width="112" height="16" rx="5" fill="#8d6b42"/>');
b.add('<rect x="476" y="900" width="132" height="15" rx="5" fill="#77572f"/>');
// window boxes with flowers under the side windows
for (const wx of [228, 512]) {
b.add('<rect x="' + wx + '" y="556" width="56" height="40" rx="8" fill="#ffe9ae" stroke="#5d2f42" stroke-width="4" opacity="0.95"/>');
}
// bunting across the shop top (pier-fair borrow)
b.add(b.bunting(150, 540, 650, 540, 11, ['#e5484d', '#f5b82e', '#39d353', '#4aa3e0', '#e88bb0'], 40));
// giant wooden rainbow stacker, right of the door
{
const arcs = [['#e5484d', 118], ['#f08a35', 98], ['#f5b82e', 79], ['#39d353', 61], ['#4aa3e0', 44], ['#9a5bb0', 28]];
let g = '<rect x="618" y="906" width="150" height="18" rx="7" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.4"/>';
for (const a of arcs) g += '<path d="M' + (693 - a[1]) + ' 906 A' + a[1] + ' ' + a[1] + ' 0 0 1 ' + (693 + a[1]) + ' 906 Z" fill="' + a[0] + '" stroke="#5d3f1f" stroke-width="3" opacity="0.96"/>';
b.add(g);
}
// foreground: scattered toys, spinning top, ball, sleeping cat on a cushion
b.add('<g stroke="#5d3f1f" stroke-width="3"><rect x="88" y="1010" width="46" height="46" rx="8" fill="#4aa3e0"/><rect x="140" y="1022" width="42" height="42" rx="8" fill="#e88bb0"/></g>');
b.add('<path d="M111 1033 L134 1033 L111 1056 Z" fill="#fdf3da" opacity="0.85"/>');
b.add('<g><path d="M238 1052 L292 1052 L265 1096 Z" fill="#e5484d"/><path d="M252 1036 L278 1036 L265 1054 Z" fill="#f5b82e"/><rect x="261" y="1018" width="8" height="20" rx="4" fill="#5d3f1f"/><circle cx="265" cy="1014" r="7" fill="#c06f1d"/></g>');
b.add('<circle cx="352" cy="1064" r="27" fill="#f5b82e"/><path d="M328 1050 A27 27 0 0 1 376 1050 L370 1064 A27 12 0 0 0 334 1064 Z" fill="#e5484d" opacity="0.85"/>');
b.add('<g><rect x="560" y="1068" width="128" height="30" rx="14" fill="#9a5bb0"/><ellipse cx="624" cy="1068" rx="52" ry="17" fill="#33565e"/><circle cx="592" cy="1060" r="13" fill="#33565e"/><path d="M583 1052 L580 1040 L591 1047 Z" fill="#33565e"/><path d="M600 1051 L604 1040 L608 1050 Z" fill="#33565e"/><path d="M586 1060 Q592 1063 598 1060" fill="none" stroke="#12262b" stroke-width="2.2" stroke-linecap="round"/><path d="M672 1072 Q692 1068 688 1052" fill="none" stroke="#33565e" stroke-width="6.5" stroke-linecap="round"/></g>');
b.add(b.crate(66, 1096, 84, '#a9743f', '#5d3a1a'));
b.add('<circle cx="108" cy="1096" r="17" fill="#39d353"/><circle cx="128" cy="1100" r="13" fill="#e5484d"/>');
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 521-530 · SPLITWORKS GATE (L530) — a side-on tram crossing the
// market square, stalls and pumpkins on both sides, one wire above.
// ================================================================
function scene521() {
const b = new Scene(521530, 'a');
const tramG = b.lin('tram', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']], 0.3);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 400, 218, 96, '#ffedb8');
// town skyline: rooftops + plain clock tower (ticks, no numerals)
b.add('<g fill="#8a6238"><path d="M0 478 L0 402 L110 362 L220 402 L220 478 Z"/><path d="M580 478 L580 396 L694 352 L800 396 L800 478 Z"/><path d="M-6 408 L110 356 L226 408 L212 422 L110 378 L8 422 Z" fill="#75512c"/><path d="M574 402 L694 346 L806 402 L792 416 L694 368 L588 416 Z" fill="#75512c"/></g>');
b.add('<rect x="368" y="300" width="64" height="178" fill="#8a6238"/><path d="M356 304 L400 262 L444 304 Z" fill="#75512c"/>');
b.add('<circle cx="400" cy="338" r="21" fill="#fdf3da" stroke="#75512c" stroke-width="4"/>');
b.add('<path d="M400 338 L400 324 M400 338 L410 344" stroke="#75512c" stroke-width="3.6" stroke-linecap="round"/>');
for (let i = 0; i < 12; i++) b.add('<circle cx="' + (400 + (i - 5.5) * 5.4) + '" cy="' + (338 + (i % 2 ? 8 : -8)) + '" r="0.1" fill="none"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 760);
// side track band across the lower third
b.add('<rect x="0" y="872" width="800" height="86" fill="#7d6242" opacity="0.9"/>');
for (let x = 14; x < 800; x += 46) b.add('<rect x="' + x + '" y="880" width="26" height="70" rx="5" fill="#6e4f30"/>');
b.add('<rect x="0" y="892" width="800" height="9" fill="#66757c"/><rect x="0" y="924" width="800" height="9" fill="#66757c"/>');
b.add('<rect x="0" y="894" width="800" height="3" fill="#d7e3e8" opacity="0.8"/>');
// catenary poles + wire
b.add('<g stroke="#37474e" stroke-linecap="round"><path d="M96 880 L96 520 M704 880 L704 520" stroke-width="9"/><path d="M0 548 L800 548" stroke-width="4"/><path d="M96 540 L704 566" stroke-width="3" opacity="0.7"/></g>');
// market stalls, both sides
const stall = (x, flip) => {
let g = '<g transform="translate(' + x + ' 0) scale(' + flip + ' 1)">';
g += '<rect x="0" y="742" width="10" height="150" fill="#5d3f1f"/><rect x="140" y="742" width="10" height="150" fill="#5d3f1f"/>';
g += '<path d="M-14 748 L164 748 L140 690 L10 690 Z" fill="#c65a35"/>';
for (let i = 0; i < 6; i++) g += '<path d="M' + (2 + i * 26) + ' 692 L' + (12 + i * 26) + ' 746" stroke="#fdf3da" stroke-width="11" opacity="0.85"/>';
g += '<rect x="-6" y="800" width="162" height="20" rx="5" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.4"/>';
g += '</g>';
return g;
};
b.add(stall(28, 1)); b.add(stall(772, -1));
b.add(b.pumpkin(58, 846, 24, '#e8762a') + b.pumpkin(104, 852, 19, '#f08a35') + b.pumpkin(742, 846, 24, '#e8762a') + b.pumpkin(696, 852, 19, '#f5a83e'));
b.add('<g fill="#7fb069"><circle cx="52" cy="782" r="15"/><circle cx="76" cy="776" r="18"/><circle cx="100" cy="782" r="14"/></g><g fill="#7fb069"><circle cx="748" cy="782" r="15"/><circle cx="724" cy="776" r="18"/><circle cx="700" cy="782" r="14"/></g>');
// TRAM hero, side view, centre
b.add('<ellipse cx="400" cy="902" rx="248" ry="24" fill="#3d2c16" opacity="0.3"/>');
b.add('<g stroke="#26333a" stroke-width="6" stroke-linecap="round"><path d="M400 614 L452 556 M400 614 L356 560"/><path d="M338 550 L470 550" stroke-width="7"/></g>');
b.add('<path d="M206 668 Q206 606 268 600 L532 600 Q594 606 594 668 L594 838 Q594 872 560 872 L240 872 Q206 872 206 838 Z" fill="' + tramG + '" stroke="#0d4a50" stroke-width="6"/>');
b.add('<path d="M206 668 Q206 606 268 600 L532 600 Q594 606 594 668 L594 706 L206 706 Z" fill="' + CREAM + '" opacity="0.94"/>');
// windows row (glowing) + doors
for (let i = 0; i < 4; i++) b.add('<rect x="' + (238 + i * 66) + '" y="636" width="50" height="58" rx="12" fill="' + winG + '" stroke="#0d4a50" stroke-width="4.4"/>');
for (const dx of [516]) {
b.add('<rect x="' + dx + '" y="636" width="52" height="196" rx="12" fill="#0f5a61" stroke="#0d4a50" stroke-width="4.4"/>');
b.add('<rect x="' + (dx + 9) + '" y="648" width="34" height="52" rx="8" fill="' + winG + '" opacity="0.9"/>');
}
b.add('<path d="M206 790 L594 790" stroke="#0d4a50" stroke-width="4" opacity="0.5"/>');
b.add('<circle cx="400" cy="622" r="17" fill="#fdf3da" stroke="#c06f1d" stroke-width="4"/>');
b.add('<path d="M400 610 L403 619 L412 620 L405 626 L407 635 L400 630 L393 635 L395 626 L388 620 L397 619 Z" fill="#e79a3c"/>');
for (const hx of [226, 574]) b.add('<circle cx="' + hx + '" cy="742" r="13" fill="#fff8e2" stroke="#c06f1d" stroke-width="3.6"/>');
// bogies + wheels
for (const bx of [286, 514]) {
b.add('<rect x="' + (bx - 52) + '" y="852" width="104" height="26" rx="10" fill="#26333a"/>');
for (const wx of [bx - 30, bx + 30]) b.add('<circle cx="' + wx + '" cy="892" r="21" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="' + wx + '" cy="892" r="8" fill="#66757c"/>');
}
// foreground: hay cart left, crossing signal right, loose pumpkins
b.add('<g><rect x="52" y="1010" width="128" height="52" rx="8" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3.6"/><path d="M58 1014 L174 1058 M174 1014 L58 1058" stroke="#5d3a1a" stroke-width="3" opacity="0.4"/><ellipse cx="88" cy="1000" rx="42" ry="20" fill="#e8c268"/><ellipse cx="140" cy="996" rx="36" ry="18" fill="#dcb154"/><circle cx="80" cy="1086" r="24" fill="#5d3f1f"/><circle cx="80" cy="1086" r="9" fill="#c2a878"/><circle cx="168" cy="1086" r="24" fill="#5d3f1f"/><circle cx="168" cy="1086" r="9" fill="#c2a878"/><path d="M180 1036 L226 1066" stroke="#5d3f1f" stroke-width="7" stroke-linecap="round"/></g>');
b.add('<rect x="668" y="1010" width="30" height="16" rx="4" fill="#37474e"/><rect x="679" y="934" width="8" height="80" fill="#37474e"/><rect x="662" y="876" width="42" height="62" rx="10" fill="#26333a"/><circle cx="683" cy="896" r="8.4" fill="#e5484d"/><circle cx="683" cy="918" r="8.4" fill="#39d353"/><circle cx="680" cy="893" r="2.6" fill="#fff" opacity="0.85"/>');
b.add(b.pumpkin(300, 1068, 26, '#e8762a') + b.pumpkin(500, 1084, 22, '#f08a35') + b.pumpkin(452, 1052, 17, '#e8762a'));
b.grass(20, (x, y) => y > 840 && y < 990);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 531-540 · OLD TOWN GATE (L540) — teddy bears' picnic on the
// village green: a checked blanket hero, two teddies, a tea set,
// toy blocks, a kite, and a candyfloss cart borrowed from the pier.
// ================================================================
function scene531() {
const b = new Scene(531540, 'a');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
b.sky('#fff3cf', '#fbd9a0', '#f5b96e', 150, 200, 78, '#fff6d8');
// rolling hill band + storybook houses
b.add('<path d="M0 480 Q200 420 420 462 Q640 500 800 448 L800 520 L0 520 Z" fill="#7fae56"/>');
b.add('<path d="M0 520 Q260 478 520 506 Q680 522 800 500 L800 560 L0 560 Z" fill="#6d9a48"/>');
b.add('<g fill="#8a5a70"><path d="M52 452 L52 402 L96 376 L140 402 L140 452 Z"/><path d="M44 406 L96 370 L148 406 L136 416 L96 388 L56 416 Z" fill="#5d3750"/><path d="M636 446 L636 392 L686 364 L736 392 L736 446 Z"/><path d="M628 396 L686 358 L744 396 L732 406 L686 376 L640 406 Z" fill="#5d3750"/></g>');
b.add('<rect x="88" y="416" width="16" height="20" rx="3" fill="#ffe9ae" opacity="0.9"/><rect x="672" y="408" width="16" height="20" rx="3" fill="#ffe9ae" opacity="0.9"/>');
b.add(b.tree(238, 520, 0.9, '#5d9a44', '#7fb069'));
b.add(b.tree(586, 512, 0.78, '#5d9a44', '#7fb069'));
b.ground('#7d9a52', '#688344', '#55703a', ['#47632f', '#93b06a', '#a9c184', '#3d5527'], 620);
// kite in the sky with bow tail (string runs down to the blanket)
b.add('<path d="M560 128 Q520 260 470 420 Q448 500 442 560" fill="none" stroke="#5d3f1f" stroke-width="2.2" opacity="0.55"/>');
b.add('<g><path d="M560 62 L606 128 L560 196 L514 128 Z" fill="#e5484d"/><path d="M560 62 L560 196 M514 128 L606 128" stroke="#a03e22" stroke-width="3"/><path d="M560 62 L606 128 L560 128 Z" fill="#f5b82e" opacity="0.85"/></g>');
for (let i = 0; i < 4; i++) { const kx = 548 - i * 26, ky = 220 + i * 52; b.add('<path d="M' + kx + ' ' + ky + ' l-13 -7 l3 13 l-3 13 Z M' + kx + ' ' + ky + ' l13 -7 l-3 13 l3 13 Z" fill="' + (i % 2 ? '#4aa3e0' : '#e88bb0') + '"/>'); }
// bunting between the trees
b.add(b.bunting(238, 428, 586, 420, 9, ['#e5484d', '#f5b82e', '#4aa3e0', '#e88bb0'], 34));
// PICNIC BLANKET hero — second attempt: the first trapezoid was
// wider at the far edge than the near edge (inverted perspective,
// read as a standing board). Now: narrow far edge, wide near edge,
// checks as true perspective quads, rows compressing upward.
b.defs('<clipPath id="aBlk"><path d="M252 842 L548 842 L682 1086 L118 1086 Z"/></clipPath>');
b.add('<ellipse cx="400" cy="1064" rx="310" ry="34" fill="#3d5527" opacity="0.28"/>');
b.add('<path d="M252 842 L548 842 L682 1086 L118 1086 Z" fill="#fdf3da"/>');
{
const topL = 252, topR = 548, botL = 118, botR = 682, yT = 842, yB = 1086, COLS = 10, ROWS = 6;
const px = (f, t) => { const top = topL + (topR - topL) * f, bot = botL + (botR - botL) * f; return bot + (top - bot) * t; };
const py = t => yB - (yB - yT) * Math.pow(t, 1.35);
let s = '<g clip-path="url(#aBlk)">';
for (let r2 = 0; r2 < ROWS; r2++) for (let c2 = 0; c2 < COLS; c2++) {
if ((r2 + c2) % 2) continue;
const t0 = r2 / ROWS, t1 = (r2 + 1) / ROWS, f0 = c2 / COLS, f1 = (c2 + 1) / COLS;
s += '<path d="M' + px(f0, t0).toFixed(0) + ' ' + py(t0).toFixed(0) + ' L' + px(f1, t0).toFixed(0) + ' ' + py(t0).toFixed(0) + ' L' + px(f1, t1).toFixed(0) + ' ' + py(t1).toFixed(0) + ' L' + px(f0, t1).toFixed(0) + ' ' + py(t1).toFixed(0) + ' Z" fill="#e5484d" opacity="0.8"/>';
}
s += '</g><path d="M252 842 L548 842 L682 1086 L118 1086 Z" fill="none" stroke="#c23b41" stroke-width="6"/>';
b.add(s);
}
// teddies (faces allowed: plush animals) — local helper
const teddy = (x, y, s, col, colD) => {
let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
g += '<ellipse cx="-30" cy="30" rx="17" ry="11" fill="' + colD + '"/><ellipse cx="30" cy="30" rx="17" ry="11" fill="' + colD + '"/>';
g += '<ellipse cx="0" cy="6" rx="31" ry="36" fill="' + col + '"/>';
g += '<ellipse cx="0" cy="14" rx="19" ry="24" fill="#e8cf9e"/>';
g += '<ellipse cx="-30" cy="-8" rx="10" ry="20" fill="' + col + '" transform="rotate(24 -30 -8)"/><ellipse cx="30" cy="-8" rx="10" ry="20" fill="' + col + '" transform="rotate(-24 30 -8)"/>';
g += '<circle cx="-20" cy="-66" r="11" fill="' + col + '"/><circle cx="20" cy="-66" r="11" fill="' + col + '"/>';
g += '<circle cx="-20" cy="-66" r="5.4" fill="#e8cf9e"/><circle cx="20" cy="-66" r="5.4" fill="#e8cf9e"/>';
g += '<circle cx="0" cy="-46" r="27" fill="' + col + '"/>';
g += '<ellipse cx="0" cy="-38" rx="12.5" ry="9.5" fill="#e8cf9e"/>';
g += '<ellipse cx="0" cy="-42" rx="5" ry="3.8" fill="#5d3f1f"/>';
g += '<path d="M0 -38 L0 -33 M0 -33 Q-5 -29 -10 -32 M0 -33 Q5 -29 10 -32" stroke="#5d3f1f" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
g += '<circle cx="-9" cy="-50" r="2.7" fill="#26333a"/><circle cx="9" cy="-50" r="2.7" fill="#26333a"/>';
g += '</g>';
return g;
};
b.add(teddy(268, 968, 1.06, '#b5854e', '#96683a'));
b.add(teddy(528, 958, 0.94, '#c99a68', '#a9743f'));
// tea set between them: pot, cups, scones, jam pot
b.add('<g><ellipse cx="400" cy="1006" rx="66" ry="16" fill="#ffffff" opacity="0.85"/><path d="M372 962 Q400 938 428 962 L424 996 Q400 1006 376 996 Z" fill="#4aa3e0"/><path d="M428 966 Q448 968 442 982 Q436 992 424 986" fill="none" stroke="#4aa3e0" stroke-width="7"/><path d="M376 968 Q356 972 364 984" fill="none" stroke="#4aa3e0" stroke-width="6" stroke-linecap="round"/><circle cx="400" cy="940" r="8" fill="#35709c"/><rect x="394" y="928" width="12" height="10" rx="4" fill="#35709c"/></g>');
b.add('<g fill="#ffffff"><path d="M318 1000 L350 1000 L346 1020 Q332 1028 322 1020 Z"/><path d="M450 1000 L482 1000 L478 1020 Q464 1028 454 1020 Z"/></g><ellipse cx="334" cy="1001" rx="15" ry="4.4" fill="#8a5a2e"/><ellipse cx="466" cy="1001" rx="15" ry="4.4" fill="#8a5a2e"/>');
b.add('<g><ellipse cx="400" cy="1058" rx="40" ry="10" fill="#ffffff"/><circle cx="382" cy="1046" r="13" fill="#dcb154"/><circle cx="404" cy="1042" r="14" fill="#e8c268"/><circle cx="416" cy="1050" r="11" fill="#dcb154"/><circle cx="398" cy="1032" r="5" fill="#e5484d"/></g>');
b.add('<g><rect x="288" y="1028" width="30" height="36" rx="7" fill="#e5484d" opacity="0.9"/><rect x="288" y="1028" width="30" height="10" rx="5" fill="#fdf3da"/><circle cx="303" cy="1048" r="7" fill="#fdf3da" opacity="0.8"/></g>');
// toy blocks at the blanket corners
b.add('<g stroke="#5d3f1f" stroke-width="3"><rect x="176" y="1076" width="40" height="40" rx="7" fill="#f5b82e"/><rect x="592" y="1068" width="40" height="40" rx="7" fill="#39d353"/><rect x="612" y="1032" width="38" height="38" rx="7" fill="#4aa3e0"/></g>');
b.add('<circle cx="196" cy="1096" r="11" fill="#fdf3da" opacity="0.9"/><path d="M612 1088 L632 1088 L622 1072 Z" fill="#fdf3da" opacity="0.9"/>');
// candyfloss cart, right edge (pier-fair borrow)
b.add('<g><rect x="676" y="896" width="96" height="66" rx="9" fill="#e88bb0" stroke="#b95f83" stroke-width="4"/><rect x="688" y="912" width="72" height="12" rx="5" fill="#fdf3da" opacity="0.7"/><circle cx="700" cy="978" r="17" fill="#26333a"/><circle cx="752" cy="978" r="17" fill="#26333a"/><path d="M724 896 L724 838" stroke="#5d3f1f" stroke-width="5"/><ellipse cx="724" cy="806" rx="34" ry="38" fill="#f7c6da"/><ellipse cx="712" cy="790" rx="16" ry="18" fill="#fbe0ec"/></g>');
// flowers + grass texture on the green
{
let s = '';
const cols = ['#ffffff', '#f5b82e', '#e88bb0', '#c39bd8'];
for (let i = 0; i < 130; i++) {
const x = b.rr(18, 782), y = b.rr(600, 1184);
if (x > 120 && x < 680 && y > 830 && y < 1100) continue;
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(2, 3.8).toFixed(1) + '" fill="' + cols[(b.R() * 4) | 0] + '" opacity="0.85"/>';
}
b.add(s);
}
b.grass(30, (x, y) => x > 120 && x < 680 && y > 830 && y < 1100);
b.grain(240);
b.vignette();
return b.svg();
}

// ================================================================
// 541-550 · SPLITWORKS GATE (L550) — the tram loop: a three-quarter
// tram on a turning circle, points hut, stacked rails and sleepers.
// ================================================================
function scene541() {
const b = new Scene(541550, 'a');
const tramG = b.lin('tram', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']], 0.3);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 622, 214, 88, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M4 478 L4 372 L140 322 L276 372 L276 478 Z"/><path d="M-6 378 L140 318 L286 378 L272 396 L140 348 L10 396 Z" fill="#75512c"/></g>');
b.add('<path d="M96 478 L96 414 A44 38 0 0 1 184 414 L184 478 Z" fill="#46300f" opacity="0.9"/>');
b.add('<rect x="520" y="330" width="24" height="148" fill="#8a6238"/><rect x="516" y="320" width="32" height="14" rx="3" fill="#75512c"/>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (536 - i * 5) + '" cy="' + (292 - i * 18) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.48 - i * 0.05) + '"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 760);
// the loop: big ring track with radial sleepers + inner disc
b.add('<ellipse cx="400" cy="896" rx="308" ry="152" fill="#7d6242"/>');
b.add('<ellipse cx="400" cy="896" rx="252" ry="118" fill="#86694a"/>');
for (let i = 0; i < 40; i++) {
const a = i / 40 * Math.PI * 2, x0 = 400 + Math.cos(a) * 252, y0 = 896 + Math.sin(a) * 118, x1 = 400 + Math.cos(a) * 308, y1 = 896 + Math.sin(a) * 152;
b.add('<path d="M' + x0.toFixed(0) + ' ' + y0.toFixed(0) + ' L' + x1.toFixed(0) + ' ' + y1.toFixed(0) + '" stroke="#6e4f30" stroke-width="9" stroke-linecap="round"/>');
}
b.add('<ellipse cx="400" cy="896" rx="308" ry="152" fill="none" stroke="#66757c" stroke-width="10"/>');
b.add('<ellipse cx="400" cy="896" rx="252" ry="118" fill="none" stroke="#66757c" stroke-width="8"/>');
b.add('<ellipse cx="400" cy="896" rx="308" ry="152" fill="none" stroke="#d7e3e8" stroke-width="2.6" opacity="0.7"/>');
// entry track from the bottom
b.track(400, 62, 10, [400, 896]);
// centre island: grass disc, lamp, flower ring
b.add('<ellipse cx="400" cy="896" rx="196" ry="88" fill="#6d9a48"/>');
for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; b.add('<circle cx="' + (400 + Math.cos(a) * 168).toFixed(0) + '" cy="' + (896 + Math.sin(a) * 70).toFixed(0) + '" r="6.4" fill="' + (i % 2 ? '#e88bb0' : '#f5b82e') + '"/>'); }
b.add(b.lampPost(400, 922, 1.15, true));
// TRAM on the loop, three-quarter front (offset left, big)
b.add('<ellipse cx="238" cy="796" rx="168" ry="22" fill="#3d2c16" opacity="0.3"/>');
b.add('<g stroke="#26333a" stroke-width="5.4" stroke-linecap="round"><path d="M238 512 L286 448 M238 512 L196 452"/><path d="M182 442 L300 442" stroke-width="6.4"/></g>');
b.add('<path d="M96 560 Q96 492 158 482 L306 482 Q352 492 352 548 L366 742 Q366 782 326 782 L140 782 Q100 782 100 736 Z" fill="' + tramG + '" stroke="#0d4a50" stroke-width="6"/>');
b.add('<path d="M96 560 Q96 492 158 482 L306 482 Q352 492 352 548 L354 596 L100 596 Z" fill="' + CREAM + '" opacity="0.94"/>');
b.add('<rect x="128" y="540" width="86" height="76" rx="14" fill="' + winG + '" stroke="#0d4a50" stroke-width="4.6"/>');
b.add('<rect x="228" y="540" width="100" height="76" rx="14" fill="' + winG + '" stroke="#0d4a50" stroke-width="4.6"/>');
b.add('<path d="M140 552 L196 552 L168 604 L140 604 Z" fill="#fff8e2" opacity="0.5"/>');
for (let i = 0; i < 3; i++) b.add('<rect x="' + (126 + i * 8) + '" y="0" width="0" height="0" fill="none"/>');
b.add('<path d="M104 690 L362 690" stroke="#0d4a50" stroke-width="4" opacity="0.5"/>');
for (const hx of [122, 344]) b.add('<circle cx="' + hx + '" cy="716" r="14" fill="#fff8e2" stroke="#c06f1d" stroke-width="3.6"/>');
b.add('<circle cx="238" cy="520" r="15" fill="#fdf3da" stroke="#c06f1d" stroke-width="4"/>');
b.add('<path d="M238 509 L241 517 L249 518 L243 523 L245 531 L238 527 L231 531 L233 523 L227 518 L235 517 Z" fill="#e79a3c"/>');
for (const wx of [168, 300]) b.add('<circle cx="' + wx + '" cy="786" r="26" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="' + wx + '" cy="786" r="10" fill="#66757c"/>');
// points hut, right
b.add('<g><rect x="592" y="668" width="128" height="96" fill="#e8cf9e" stroke="' + INK + '" stroke-width="4"/><path d="M578 672 L656 622 L734 672 L720 686 L656 642 L592 686 Z" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="4" stroke-linejoin="round"/><rect x="640" y="700" width="34" height="64" rx="5" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="3"/><rect x="606" y="690" width="30" height="34" rx="4" fill="' + winG + '" stroke="' + INK + '" stroke-width="3"/></g>');
// stacked rails + sleepers, right foreground
for (let i = 0; i < 3; i++) b.add('<rect x="' + (566 + i * 6) + '" y="' + (1052 - i * 17) + '" width="196" height="13" rx="6" fill="#66757c" stroke="#4c5a60" stroke-width="2.6"/>');
for (let i = 0; i < 4; i++) { const y = 1096 + i * 24, x = 560 + (i % 2) * 12; b.add('<rect x="' + x + '" y="' + y + '" width="168" height="21" rx="5" fill="' + (i % 2 ? '#77572f' : '#86643f') + '" stroke="#543e20" stroke-width="3"/>'); }
// pumpkins + crates left foreground (harvest borrow)
b.add(b.crate(52, 1036, 92, '#a9743f', '#5d3a1a'));
b.add(b.pumpkin(84, 1024, 25, '#e8762a') + b.pumpkin(126, 1032, 20, '#f08a35'));
b.add('<path d="' + gearD(474, 1108, 24, 17.6, 8, 0.4) + '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3.2"/><circle cx="474" cy="1108" r="7.4" fill="#86643f" stroke="#4c5a60" stroke-width="2.6"/>');
b.grass(18, (x, y) => x > 80 && x < 720 && y > 720 && y < 1080);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 551-560 · OLD TOWN GATE (L560) — the clockwork parade: wind-up
// toys marching down the high street under one great turning key,
// paper boats from the block's Ferry half in the street channel.
// ================================================================
function scene551() {
const b = new Scene(551560, 'a');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
b.sky('#ffedbe', '#f9c98e', '#f0a35e', 168, 204, 80, '#fff0c0');
// shopfront skyline both sides (street perspective)
b.add('<g fill="#7a4a63"><path d="M0 500 L0 380 L120 340 L240 380 L240 500 Z"/><path d="M560 500 L560 372 L686 330 L800 372 L800 500 Z"/><path d="M-6 386 L120 334 L246 386 L232 400 L120 356 L8 400 Z" fill="#5d3750"/><path d="M554 378 L686 324 L806 378 L792 392 L686 346 L568 392 Z" fill="#5d3750"/></g>');
for (const wx of [52, 150, 610, 716]) b.add('<rect x="' + wx + '" y="404" width="19" height="26" rx="3" fill="#ffe9ae" opacity="0.88"/>');
b.ground('#8a6a52', '#75543e', '#5d4030', ['#4e3823', '#8a6a42', '#a5875f', '#3d2c16'], 520);
b.cobbles(560, '#9a7c66', '#86644e', '#5d4030');
// street channel with paper boats (ferry borrow), bottom band
b.add('<path d="M0 1128 L800 1128 L800 1200 L0 1200 Z" fill="#4aa3e0" opacity="0.55"/>');
for (const bx of [150, 620]) {
b.add('<g transform="translate(' + bx + ' 1152)"><path d="M-34 14 L34 14 L22 30 L-22 30 Z" fill="#fdf3da"/><path d="M0 14 L0 -22 L24 14 Z" fill="#ffffff"/><path d="M0 14 L0 -14 L-18 14 Z" fill="#f7c6da"/></g>');
}
// THE GREAT KEY — third attempt: the flat ellipse bow read as a
// lollipop at 1x and a donut at 1.5x. Redrawn as the classic
// wind-up key silhouette: two round lobes (butterfly bow) on a
// short chunky stem, tilted, floating over the street.
b.add('<g transform="rotate(-16 400 440)">'
+ '<rect x="386" y="462" width="28" height="72" rx="11" fill="' + brass + '" stroke="#8f4f16" stroke-width="4"/>'
+ '<rect x="368" y="526" width="64" height="17" rx="8" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/>'
+ '<circle cx="356" cy="418" r="45" fill="' + brass + '" stroke="#8f4f16" stroke-width="4.4"/>'
+ '<circle cx="444" cy="418" r="45" fill="' + brass + '" stroke="#8f4f16" stroke-width="4.4"/>'
+ '<circle cx="356" cy="418" r="19" fill="#c06f1d"/>'
+ '<circle cx="444" cy="418" r="19" fill="#c06f1d"/>'
+ '<circle cx="400" cy="428" r="16" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/>'
+ '<circle cx="400" cy="428" r="6.4" fill="#8f4f16"/>'
+ '</g>');
// toy band: drum tortoise? keep to toys — drum bus? No vehicles with faces.
// marching toys: big drum, trumpet toy train, cymbal monkey is a toy (face ok? it is a toy animal — keep eyes only, simple)
// drum (centre-left)
b.add('<g><ellipse cx="252" cy="806" rx="86" ry="24" fill="#fdf3da"/><path d="M166 806 L166 906 A86 24 0 0 0 338 906 L338 806 Z" fill="#e5484d"/><ellipse cx="252" cy="906" rx="86" ry="24" fill="#c23b41"/><path d="M166 830 L338 880 M338 830 L166 880" stroke="#fdf3da" stroke-width="6" opacity="0.8"/><path d="M196 742 L238 800 M308 742 L266 800" stroke="#5d3f1f" stroke-width="8" stroke-linecap="round"/><circle cx="192" cy="736" r="11" fill="#f5b82e"/><circle cx="312" cy="736" r="11" fill="#f5b82e"/></g>');
// toy train (centre-right), clockwork, with its own small key
b.add('<g><rect x="452" y="800" width="150" height="76" rx="12" fill="#14666b"/><rect x="470" y="762" width="52" height="42" rx="8" fill="#0f5a61"/><rect x="478" y="770" width="36" height="26" rx="5" fill="' + winG + '"/><rect x="556" y="782" width="34" height="94" rx="8" fill="#c65a35"/><path d="M548 782 L598 782 L590 758 L556 758 Z" fill="#26333a"/><circle cx="492" cy="884" r="21" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="560" cy="884" r="21" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="492" cy="884" r="8" fill="#e5484d"/><circle cx="560" cy="884" r="8" fill="#e5484d"/><g transform="rotate(24 640 800)"><rect x="634" y="800" width="11" height="34" rx="5" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.6"/><path d="M640 766 m-24 0 a24 19 0 1 1 48 0 a24 19 0 1 1 -48 0 M640 766 m-12 0 a12 9 0 1 0 24 0 a12 9 0 1 0 -24 0" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.6" fill-rule="evenodd"/></g></g>');
// cymbal toy monkey (a toy animal: simple face, eyes only + ears)
b.add('<g><ellipse cx="400" cy="918" rx="40" ry="34" fill="#b5854e"/><circle cx="400" cy="872" r="27" fill="#b5854e"/><circle cx="374" cy="862" r="10" fill="#b5854e"/><circle cx="426" cy="862" r="10" fill="#b5854e"/><circle cx="374" cy="862" r="5" fill="#e8cf9e"/><circle cx="426" cy="862" r="5" fill="#e8cf9e"/><ellipse cx="400" cy="880" rx="14" ry="11" fill="#e8cf9e"/><circle cx="391" cy="868" r="2.8" fill="#26333a"/><circle cx="409" cy="868" r="2.8" fill="#26333a"/><ellipse cx="400" cy="876" rx="4.6" ry="3.4" fill="#5d3f1f"/><ellipse cx="352" cy="896" rx="17" ry="15" fill="#f5b82e" stroke="#c06f1d" stroke-width="3" transform="rotate(-18 352 896)"/><ellipse cx="448" cy="896" rx="17" ry="15" fill="#f5b82e" stroke="#c06f1d" stroke-width="3" transform="rotate(18 448 896)"/><path d="M368 902 L354 896 M432 902 L446 896" stroke="#96683a" stroke-width="9" stroke-linecap="round"/></g>');
// confetti in the air + on the cobbles
{
const cols = ['#e5484d', '#f5b82e', '#39d353', '#4aa3e0', '#e88bb0'];
let s = '';
for (let i = 0; i < 90; i++) {
const x = b.rr(30, 770), y = b.rr(300, 640);
s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + b.rr(7, 13).toFixed(0) + '" height="' + b.rr(3, 5).toFixed(0) + '" rx="2" fill="' + cols[(b.R() * 5) | 0] + '" opacity="0.8" transform="rotate(' + b.rr(0, 180).toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"/>';
}
for (let i = 0; i < 60; i++) {
const x = b.rr(20, 780), y = b.rr(980, 1120);
s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + b.rr(7, 12).toFixed(0) + '" height="' + b.rr(3, 5).toFixed(0) + '" rx="2" fill="' + cols[(b.R() * 5) | 0] + '" opacity="0.7" transform="rotate(' + b.rr(0, 180).toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"/>';
}
b.add(s);
}
// bunting over the street + lamps
b.add(b.bunting(30, 470, 330, 440, 7, ['#e5484d', '#f5b82e', '#39d353', '#4aa3e0'], 36));
b.add(b.bunting(470, 440, 770, 470, 7, ['#e88bb0', '#f5b82e', '#4aa3e0', '#39d353'], 36));
b.add(b.lampPost(64, 1010, 1.05, false) + b.lampPost(736, 1010, 1.05, false));
b.grain(400);
b.vignette();
return b.svg();
}

// ================================================================
// 561-570 · SPLITWORKS GATE (L570) — tram shed wash day: a tram
// inside the open shed under a wash-brush arch, bubbles everywhere,
// spare wheels and corn sheaves from the block's Market half.
// ================================================================
function scene561() {
const b = new Scene(561570, 'a');
const tramG = b.lin('tram', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']], 0.3);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 168, 216, 86, '#ffedb8');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 760);
b.track(400, 88, 16);
// THE SHED: two posts + pitched roof, open front
b.add('<rect x="128" y="470" width="30" height="420" fill="#6e4f30"/><rect x="642" y="470" width="30" height="420" fill="#6e4f30"/>');
b.add('<path d="M84 486 L400 336 L716 486 L684 520 L400 382 L116 520 Z" fill="#a03e22" stroke="#6e2a14" stroke-width="5" stroke-linejoin="round"/>');
for (let i = 0; i < 13; i++) b.add('<path d="M' + (128 + i * 46) + ' ' + (452 - Math.abs(i - 6) * 12) + ' a23 15 0 0 1 46 0" fill="none" stroke="#6e2a14" stroke-width="3.2" opacity="0.55"/>');
b.add('<rect x="382" y="322" width="36" height="42" rx="6" fill="#6e2a14"/>');
// hanging sign disc under the apex (blank, gear emblem)
b.add('<path d="M400 420 L400 452" stroke="#37474e" stroke-width="5"/>');
b.add('<circle cx="400" cy="482" r="29" fill="#fdf3da" stroke="#c06f1d" stroke-width="5"/>');
b.add('<path d="' + gearD(400, 482, 17, 12.6, 8, 0.3) + '" fill="#e79a3c"/><circle cx="400" cy="482" r="5" fill="#fdf3da"/>');
// TRAM inside, front three-quarter (smaller than depot hero, framed by shed)
b.add('<ellipse cx="400" cy="912" rx="196" ry="24" fill="#3d2c16" opacity="0.3"/>');
b.add('<path d="M258 622 Q258 548 322 534 L478 534 Q542 548 542 622 L542 856 Q542 890 508 890 L292 890 Q258 890 258 856 Z" fill="' + tramG + '" stroke="#0d4a50" stroke-width="6"/>');
b.add('<path d="M258 622 Q258 548 322 534 L478 534 Q542 548 542 622 L542 652 L258 652 Z" fill="' + CREAM + '" opacity="0.94"/>');
b.add('<rect x="300" y="668" width="200" height="104" rx="24" fill="' + winG + '" stroke="#0d4a50" stroke-width="5.4"/>');
b.add('<path d="M400 668 L400 772 M300 720 L500 720" stroke="#0d4a50" stroke-width="4.6" opacity="0.75"/>');
for (const hx of [306, 494]) b.add('<circle cx="' + hx + '" cy="818" r="17" fill="#fff8e2" stroke="#c06f1d" stroke-width="3.8"/>');
b.add('<path d="M258 800 L542 800" stroke="#0d4a50" stroke-width="4" opacity="0.5"/>');
for (const wx of [326, 474]) b.add('<circle cx="' + wx + '" cy="898" r="29" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="' + wx + '" cy="898" r="10.4" fill="#66757c"/>');
// WASH ARCH: frame in front of the tram with two big rotary brushes
b.add('<path d="M196 890 L196 560 Q196 516 240 516 L560 516 Q604 516 604 560 L604 890" fill="none" stroke="#37474e" stroke-width="17"/>');
b.add('<path d="M196 560 Q196 516 240 516 L560 516 Q604 516 604 560" fill="none" stroke="#66757c" stroke-width="5" opacity="0.6"/>');
for (const bx of [238, 562]) {
let brush = '<g>';
for (let i = 0; i < 22; i++) { const y = 600 + i * 13; brush += '<path d="M' + bx + ' ' + y + ' l' + (bx < 400 ? -26 : 26) + ' 7 M' + bx + ' ' + y + ' l' + (bx < 400 ? -8 : 8) + ' -9 M' + bx + ' ' + y + ' l' + (bx < 400 ? -10 : 10) + ' 20" stroke="#4aa3e0" stroke-width="5" stroke-linecap="round" opacity="0.85"/>'; }
brush += '<rect x="' + (bx - 7) + '" y="586" width="14" height="290" rx="7" fill="#35709c"/>';
b.add(brush + '</g>');
}
// foam + bubbles around the tram and brushes
{
let s = '';
for (let i = 0; i < 110; i++) {
const zone = b.R();
const x = zone < 0.6 ? b.rr(190, 610) : b.rr(30, 770), y = zone < 0.6 ? b.rr(520, 900) : b.rr(700, 1120);
const r = b.rr(4, 15);
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + r.toFixed(1) + '" fill="#ffffff" opacity="' + b.rr(0.35, 0.8).toFixed(2) + '"/>';
s += '<circle cx="' + (x - r * 0.3).toFixed(0) + '" cy="' + (y - r * 0.3).toFixed(0) + '" r="' + (r * 0.32).toFixed(1) + '" fill="#ffffff" opacity="0.9"/>';
}
b.add(s);
}
b.add('<ellipse cx="400" cy="1006" rx="230" ry="26" fill="#bfe3ea" opacity="0.4"/>');
b.add('<ellipse cx="330" cy="998" rx="90" ry="12" fill="#e8f6f9" opacity="0.55"/>');
// buckets + spare wheel, left; corn sheaves, right (harvest borrow)
b.add('<g><path d="M96 1052 L148 1052 L140 1104 L104 1104 Z" fill="#e5484d"/><path d="M96 1052 L148 1052" stroke="#c23b41" stroke-width="6"/><path d="M100 1054 Q122 1028 144 1054" fill="none" stroke="#26333a" stroke-width="4"/></g>');
b.add('<g><path d="M170 1060 L214 1060 L207 1100 L177 1100 Z" fill="#4aa3e0"/><path d="M174 1062 Q192 1040 210 1062" fill="none" stroke="#26333a" stroke-width="4"/></g>');
b.add('<circle cx="252" cy="1072" r="42" fill="#2c3438" stroke="#171d20" stroke-width="5"/><circle cx="252" cy="1072" r="16" fill="#66757c"/>');
for (let i = 0; i < 8; i++) { const q = polar(252, 1072, 32, i * Math.PI / 4 + 0.2); b.add('<path d="M252 1072 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#7e8c93" stroke-width="6"/>'); }
for (const sx of [664, 716]) {
let sheaf = '<g stroke="#dcb154" stroke-width="4.4" stroke-linecap="round">';
for (let k = -3; k <= 3; k++) sheaf += '<path d="M' + sx + ' 1096 Q' + (sx + k * 9) + ' 1030 ' + (sx + k * 15) + ' 986"/>';
sheaf += '</g>';
for (let k = -3; k <= 3; k++) sheaf += '<ellipse cx="' + (sx + k * 15) + '" cy="' + 980 + '" rx="6.4" ry="11" fill="#e8c268"/>';
sheaf += '<path d="M' + (sx - 20) + ' 1058 L' + (sx + 20) + ' 1058" stroke="#c65a35" stroke-width="7"/>';
sheaf += '<path d="M' + (sx - 15) + ' 1096 L' + (sx + 15) + ' 1096 L' + (sx + 9) + ' 1120 L' + (sx - 9) + ' 1120 Z" fill="#a9743f"/>';
b.add(sheaf);
}
b.grass(16, (x, y) => x > 170 && x < 630 && y > 480 && y < 960);
b.grain(420);
b.vignette();
return b.svg();
}

// ================================================================
// 571-580 · OLD TOWN GATE (L580) — the nursery garden: a giant
// toy-block tower (shapes only, never letters), a wheelbarrow
// with a plush bunny, picket fence, and a stripy windbreak
// borrowed from the block's Ferry beach half.
// ================================================================
function scene571() {
const b = new Scene(571580, 'a');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
b.sky('#fff3cf', '#fbd9a0', '#f5b96e', 640, 196, 76, '#fff6d8');
b.add('<path d="M0 486 Q220 430 460 466 Q660 494 800 452 L800 540 L0 540 Z" fill="#7fae56"/>');
// cottage behind the fence, left
b.add('<g><path d="M36 520 L36 428 L116 388 L196 428 L196 520 Z" fill="#e8cf9e" stroke="' + INK + '" stroke-width="4"/><path d="M26 434 L116 380 L206 434 L192 450 L116 402 L40 450 Z" fill="' + PLUM + '" stroke="' + PLUM_D + '" stroke-width="4" stroke-linejoin="round"/><rect x="96" y="458" width="38" height="62" rx="6" fill="' + TEAL + '"/><rect x="52" y="440" width="26" height="30" rx="4" fill="' + winG + '" stroke="' + INK + '" stroke-width="3"/></g>');
b.add(b.tree(706, 540, 0.95, '#5d9a44', '#7fb069'));
b.ground('#7d9a52', '#688344', '#55703a', ['#47632f', '#93b06a', '#a9c184', '#3d5527'], 600);
// picket fence across the middle (gaps at the gate)
{
let s = '<g fill="#fdf3da" stroke="#cbb894" stroke-width="2.4">';
for (let x = 8; x < 800; x += 37) {
if (x > 316 && x < 452) continue;
s += '<path d="M' + x + ' 640 L' + x + ' 566 L' + (x + 11) + ' 552 L' + (x + 22) + ' 566 L' + (x + 22) + ' 640 Z"/>';
}
s += '</g><rect x="0" y="592" width="800" height="9" fill="#e8dcc0"/><rect x="0" y="620" width="800" height="9" fill="#e8dcc0"/>';
b.add(s);
}
// BLOCK TOWER hero, centre (shapes only on the faces)
b.add('<ellipse cx="400" cy="1080" rx="215" ry="24" fill="#3d5527" opacity="0.3"/>');
const block = (x, y, w, col, deco) => {
let g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + w + '" rx="' + (w * 0.12) + '" fill="' + col + '" stroke="#5d3f1f" stroke-width="4"/>';
g += '<rect x="' + (x + w * 0.1) + '" y="' + (y + w * 0.1) + '" width="' + (w * 0.8) + '" height="' + (w * 0.8) + '" rx="' + (w * 0.09) + '" fill="none" stroke="#fdf3da" stroke-width="3" opacity="0.65"/>';
g += deco(x + w / 2, y + w / 2, w);
return g;
};
const star = (cx, cy, w) => '<path d="M' + cx + ' ' + (cy - w * 0.26) + ' L' + (cx + w * 0.07) + ' ' + (cy - w * 0.08) + ' L' + (cx + w * 0.27) + ' ' + (cy - w * 0.06) + ' L' + (cx + w * 0.12) + ' ' + (cy + w * 0.06) + ' L' + (cx + w * 0.16) + ' ' + (cy + w * 0.25) + ' L' + cx + ' ' + (cy + w * 0.14) + ' L' + (cx - w * 0.16) + ' ' + (cy + w * 0.25) + ' L' + (cx - w * 0.12) + ' ' + (cy + w * 0.06) + ' L' + (cx - w * 0.27) + ' ' + (cy - w * 0.06) + ' L' + (cx - w * 0.07) + ' ' + (cy - w * 0.08) + ' Z" fill="#fdf3da" opacity="0.92"/>';
const circ = (cx, cy, w) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + (w * 0.21) + '" fill="#fdf3da" opacity="0.92"/>';
const tri = (cx, cy, w) => '<path d="M' + cx + ' ' + (cy - w * 0.24) + ' L' + (cx + w * 0.25) + ' ' + (cy + w * 0.2) + ' L' + (cx - w * 0.25) + ' ' + (cy + w * 0.2) + ' Z" fill="#fdf3da" opacity="0.92"/>';
const heart = (cx, cy, w) => '<path d="M' + cx + ' ' + (cy + w * 0.24) + ' C' + (cx - w * 0.34) + ' ' + (cy - w * 0.02) + ' ' + (cx - w * 0.16) + ' ' + (cy - w * 0.26) + ' ' + cx + ' ' + (cy - w * 0.08) + ' C' + (cx + w * 0.16) + ' ' + (cy - w * 0.26) + ' ' + (cx + w * 0.34) + ' ' + (cy - w * 0.02) + ' ' + cx + ' ' + (cy + w * 0.24) + ' Z" fill="#fdf3da" opacity="0.92"/>';
b.add(block(316, 968, 168, '#e5484d', star));
b.add(block(268, 806, 150, '#4aa3e0', circ));
b.add(block(386, 806, 150, '#f5b82e', tri));
b.add(block(330, 652, 140, '#39d353', heart));
// roof block: triangle prism on top
b.add('<path d="M322 652 L400 552 L478 652 Z" fill="#e88bb0" stroke="#5d3f1f" stroke-width="4" stroke-linejoin="round"/>');
b.add('<circle cx="400" cy="618" r="15" fill="#fdf3da" opacity="0.92"/>');
// a ball resting against the tower + a hoop
b.add('<circle cx="540" cy="1034" r="34" fill="#f5b82e"/><path d="M510 1020 A34 34 0 0 1 570 1020 L562 1036 A34 13 0 0 0 518 1036 Z" fill="#e5484d" opacity="0.85"/>');
b.add('<path d="M196 1080 A52 52 0 0 1 300 1080" fill="none" stroke="#9a5bb0" stroke-width="13" stroke-linecap="round"/>');
// WHEELBARROW with plush bunny, left foreground
b.add('<g><path d="M66 1006 L226 1006 L198 1072 L94 1072 Z" fill="#39d353" stroke="#2c7a3f" stroke-width="4" stroke-linejoin="round"/><path d="M226 1014 L272 986 M94 1072 L66 1106 M198 1072 L214 1106" stroke="#5d3f1f" stroke-width="7" stroke-linecap="round"/><circle cx="146" cy="1100" r="21" fill="#26333a"/><circle cx="146" cy="1100" r="8" fill="#c2a878"/></g>');
b.add('<g><ellipse cx="146" cy="972" rx="30" ry="24" fill="#e8e4f2"/><ellipse cx="128" cy="928" rx="9" ry="30" fill="#e8e4f2" transform="rotate(-12 128 928)"/><ellipse cx="164" cy="928" rx="9" ry="30" fill="#e8e4f2" transform="rotate(12 164 928)"/><ellipse cx="128" cy="930" rx="4.4" ry="19" fill="#e88bb0" transform="rotate(-12 128 930)"/><ellipse cx="164" cy="930" rx="4.4" ry="19" fill="#e88bb0" transform="rotate(12 164 930)"/><circle cx="146" cy="962" r="19" fill="#f2effa"/><circle cx="139" cy="960" r="2.5" fill="#26333a"/><circle cx="153" cy="960" r="2.5" fill="#26333a"/><ellipse cx="146" cy="967" rx="4" ry="3" fill="#e88bb0"/></g>');
// watering can + flower pots, right foreground
b.add('<g><path d="M612 1036 L684 1036 L676 1096 L620 1096 Z" fill="#4aa3e0"/><path d="M684 1046 L716 1030 L722 1042 L690 1062 Z" fill="#35709c"/><path d="M612 1050 Q584 1046 590 1072" fill="none" stroke="#35709c" stroke-width="7"/><circle cx="586" cy="1074" r="8" fill="#35709c"/></g>');
for (const px of [716, 758]) {
b.add('<g><path d="M' + px + ' 1078 L' + (px + 34) + ' 1078 L' + (px + 29) + ' 1112 L' + (px + 5) + ' 1112 Z" fill="#c65a35"/><rect x="' + (px - 3) + '" y="1068" width="40" height="12" rx="4" fill="#a03e22"/><circle cx="' + (px + 17) + '" cy="1056" r="12" fill="#e88bb0"/><circle cx="' + (px + 6) + '" cy="1062" r="8" fill="#f5b82e"/><circle cx="' + (px + 28) + '" cy="1062" r="8" fill="#e5484d"/></g>');
}
// stripy windbreak panel, far right (beach borrow)
b.add('<g><rect x="742" y="700" width="9" height="150" fill="#5d3f1f"/><rect x="742" y="706" width="52" height="100" fill="#e5484d"/><rect x="742" y="731" width="52" height="25" fill="#fdf3da"/><rect x="742" y="781" width="52" height="25" fill="#fdf3da"/></g>');
// flowers + grass
{
let s = '';
const cols = ['#ffffff', '#f5b82e', '#e88bb0', '#c39bd8'];
for (let i = 0; i < 110; i++) {
const x = b.rr(16, 784), y = b.rr(660, 1184);
if (x > 240 && x < 560 && y > 620 && y < 1100) continue;
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(2, 3.8).toFixed(1) + '" fill="' + cols[(b.R() * 4) | 0] + '" opacity="0.85"/>';
}
b.add(s);
}
b.grass(26, (x, y) => x > 240 && x < 560 && y > 620 && y < 1100);
b.grain(400);
b.vignette();
return b.svg();
}

// ================================================================
// 581-590 · SPLITWORKS GATE (L590) — the night tram: dusk sky,
// a lit front-on tram under string lights, plain pumpkins with
// lanterns (no carved faces, ever), moon over the depot roof.
// ================================================================
function scene581() {
const b = new Scene(581590, 'a');
const tramG = b.lin('tram', [[0, '#1f7a80'], [0.55, '#175f66'], [1, '#11494f']], 0.3);
const winG = b.lin('win', [[0, '#ffedb8'], [1, '#f5a83e']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.duskSky('#3a2a5e', '#5d3a6e', '#8a4a5e', 622, 148);
// depot roofline silhouette against the dusk
b.add('<g fill="#2c1e42"><path d="M0 478 L0 386 L150 330 L300 386 L300 478 Z"/><path d="M-8 392 L150 324 L308 392 L294 408 L150 352 L6 408 Z" fill="#21142f"/><rect x="540" y="352" width="22" height="126"/><rect x="700" y="330" width="26" height="148"/></g>');
b.add('<rect x="66" y="402" width="19" height="25" rx="3" fill="#ffd98a" opacity="0.9"/><rect x="216" y="402" width="19" height="25" rx="3" fill="#ffd98a" opacity="0.75"/>');
b.ground('#5d4a63', '#4c3a52', '#3a2c42', ['#2e2138', '#6b5673', '#7d6685', '#241a2e'], 720);
b.track(400, 92, 17, [400, 474], '#8d9aa0', '#463452', '#574a66');
// string lights: two catenaries with glowing bulbs
for (const pts of [[30, 470, 400, 560, 770, 470], [30, 560, 400, 640, 770, 560]]) {
let s = '<path d="M' + pts[0] + ' ' + pts[1] + ' Q' + pts[2] + ' ' + pts[3] + ' ' + pts[4] + ' ' + pts[5] + '" fill="none" stroke="#241a2e" stroke-width="3"/>';
for (let i = 1; i <= 11; i++) {
const t = i / 12, mt = 1 - t;
const x = mt * mt * pts[0] + 2 * mt * t * pts[2] + t * t * pts[4];
const y = mt * mt * pts[1] + 2 * mt * t * pts[3] + t * t * pts[5];
s += '<circle cx="' + x.toFixed(0) + '" cy="' + (y + 9) + '" r="10" fill="#ffd98a" opacity="0.28"/><circle cx="' + x.toFixed(0) + '" cy="' + (y + 9) + '" r="4.6" fill="#ffedb8"/>';
}
b.add(s);
}
// TRAM hero at dusk, front-on, lit
b.add('<ellipse cx="400" cy="990" rx="228" ry="29" fill="#1c1226" opacity="0.45"/>');
b.add('<ellipse cx="400" cy="986" rx="150" ry="20" fill="#ffd98a" opacity="0.16"/>');
b.add('<g stroke="#1c2e33" stroke-width="6" stroke-linecap="round"><path d="M352 566 L400 486 L448 566 M352 566 L448 512 M448 566 L352 512"/><path d="M366 478 L434 478" stroke-width="7"/></g>');
b.add('<path d="M252 664 Q252 586 330 566 L470 566 Q548 586 548 664 L548 918 Q548 952 514 952 L286 952 Q252 952 252 918 Z" fill="' + tramG + '" stroke="#0a3238" stroke-width="6"/>');
b.add('<path d="M252 664 Q252 586 330 566 L470 566 Q548 586 548 664 L548 690 L252 690 Z" fill="#e8cf9e" opacity="0.92"/>');
b.add('<circle cx="400" cy="604" r="26" fill="#fdf3da" stroke="#c06f1d" stroke-width="5"/>');
b.add('<path d="M400 584 L406 598 L421 599 L410 608 L414 622 L400 614 L386 622 L390 608 L379 599 L394 598 Z" fill="#e79a3c"/>');
b.add('<rect x="298" y="706" width="204" height="118" rx="26" fill="' + winG + '" stroke="#0a3238" stroke-width="6"/>');
b.add('<path d="M400 706 L400 824 M298 765 L502 765" stroke="#0a3238" stroke-width="5" opacity="0.75"/>');
// driver silhouette? No figures. Warm interior shapes only:
b.add('<rect x="322" y="748" width="52" height="76" rx="10" fill="#c47b2a" opacity="0.55"/><rect x="426" y="748" width="52" height="76" rx="10" fill="#c47b2a" opacity="0.55"/>');
for (const rx of [272, 522]) b.add('<path d="M' + rx + ' 700 L' + rx + ' 930" stroke="#0a3238" stroke-width="4" opacity="0.55"/>');
// headlights with beams pooling on the ground
for (const hx of [302, 498]) {
b.add('<path d="M' + hx + ' 880 L' + (hx - 44) + ' 1010 L' + (hx + 44) + ' 1010 Z" fill="#ffd98a" opacity="0.14"/>');
b.add('<circle cx="' + hx + '" cy="872" r="31" fill="#ffd98a" opacity="0.4"/>');
b.add('<circle cx="' + hx + '" cy="872" r="18" fill="#fff8e2" stroke="#c06f1d" stroke-width="4"/>');
b.add('<circle cx="' + (hx - 5) + '" cy="866" r="5.4" fill="#ffffff"/>');
}
b.add('<rect x="262" y="928" width="276" height="26" rx="9" fill="#26333a"/>');
for (const wx of [316, 484]) b.add('<circle cx="' + wx + '" cy="972" r="33" fill="#1e2427" stroke="#0d1113" stroke-width="4"/><circle cx="' + wx + '" cy="972" r="12" fill="#4c5a60"/>');
// plain pumpkins + lanterns foreground (no carved faces)
b.add(b.pumpkin(96, 1024, 30, '#c65f1e') + b.pumpkin(150, 1042, 23, '#d9752a'));
b.add(b.pumpkin(668, 1036, 27, '#c65f1e') + b.pumpkin(716, 1052, 20, '#d9752a'));
for (const lx of [196, 604]) {
b.add('<circle cx="' + lx + '" cy="1006" r="26" fill="#ffd98a" opacity="0.25"/>');
b.add('<rect x="' + (lx - 13) + '" y="982" width="26" height="34" rx="7" fill="#26333a"/>');
b.add('<rect x="' + (lx - 8) + '" y="989" width="16" height="20" rx="4" fill="#ffcf7a"/>');
b.add('<path d="M' + (lx - 15) + ' 982 L' + lx + ' 968 L' + (lx + 15) + ' 982 Z" fill="#26333a"/>');
}
b.add('<path d="' + gearD(262, 1106, 24, 17.6, 8, 0.9) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.2" opacity="0.9"/><circle cx="262" cy="1106" r="7.4" fill="#574a66" stroke="#8f4f16" stroke-width="2.6"/>');
b.grain(380);
b.vignette();
return b.svg();
}

// ================================================================
// 591-600 · OLD TOWN GATE (L600) — the grand toyshop: the wave's
// biggest shopfront, a toy train circling a rooftop track, a
// tick-only clock, a rainbow arch over the door, evening lanterns.
// ================================================================
function scene591() {
const b = new Scene(591600, 'a');
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffe3ae', '#f7b978', '#e88a4e', 132, 196, 74, '#ffedb8');
b.add('<g fill="#7a4a63"><path d="M0 486 L0 404 L80 368 L160 404 L160 486 Z"/><path d="M640 486 L640 396 L722 356 L800 396 L800 486 Z"/><path d="M-6 410 L80 362 L166 410 L152 424 L80 384 L8 424 Z" fill="#5d3750"/><path d="M634 402 L722 350 L806 402 L792 416 L722 372 L648 416 Z" fill="#5d3750"/></g>');
for (const wx of [60, 706]) b.add('<rect x="' + wx + '" y="420" width="17" height="23" rx="3" fill="#ffe9ae" opacity="0.88"/>');
b.ground('#8a6a52', '#75543e', '#5d4030', ['#4e3823', '#8a6a42', '#a5875f', '#3d2c16'], 540);
b.cobbles(690, '#9a7c66', '#86644e', '#5d4030');
// GRAND SHOP hero
b.add('<ellipse cx="400" cy="992" rx="290" ry="27" fill="#2e1f14" opacity="0.3"/>');
b.bricks(150, 500, 500, 470, 26, 11, ['#a55a78', '#b4688a', '#9a4f6e', '#bb7694'], '#5d2f42');
// roof + rooftop train track loop
b.add('<path d="M118 512 L400 382 L682 512 L648 540 L400 424 L152 540 Z" fill="' + PLUM + '" stroke="' + PLUM_D + '" stroke-width="5" stroke-linejoin="round"/>');
b.add('<ellipse cx="400" cy="428" rx="196" ry="34" fill="none" stroke="#5d3f1f" stroke-width="7"/>');
b.add('<ellipse cx="400" cy="428" rx="196" ry="34" fill="none" stroke="#c2a878" stroke-width="2.4" opacity="0.7"/>');
b.add('<g><rect x="508" y="392" width="58" height="30" rx="7" fill="#c65a35"/><rect x="520" y="374" width="24" height="20" rx="5" fill="#a03e22"/><rect x="572" y="400" width="38" height="22" rx="6" fill="#14666b"/><circle cx="526" cy="426" r="8" fill="#26333a"/><circle cx="552" cy="426" r="8" fill="#26333a"/><circle cx="590" cy="426" r="7" fill="#26333a"/><path d="M516 374 L512 356" stroke="#26333a" stroke-width="4" stroke-linecap="round"/><circle cx="508" cy="350" r="7" fill="#ffffff" opacity="0.75"/><circle cx="498" cy="334" r="9" fill="#ffffff" opacity="0.55"/></g>');
// clock gable (ticks only, no numerals)
b.add('<path d="M346 500 L346 420 L400 388 L454 420 L454 500 Z" fill="#8a4a5e" stroke="#5d2f42" stroke-width="4"/>');
b.add('<circle cx="400" cy="452" r="27" fill="#fdf3da" stroke="' + brass + '" stroke-width="0"/>');
b.add('<circle cx="400" cy="452" r="26" fill="#fdf3da" stroke="#c06f1d" stroke-width="4.4"/>');
for (let i = 0; i < 12; i++) { const q = polar(400, 452, 20, i * Math.PI / 6); b.add('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="1.9" fill="#8f4f16"/>'); }
b.add('<path d="M400 452 L400 434 M400 452 L412 458" stroke="#8f4f16" stroke-width="3.6" stroke-linecap="round"/>');
// two glowing windows with toys + centre door under a rainbow arch
for (const wx of [182, 486]) {
b.add('<rect x="' + wx + '" y="640" width="132" height="216" rx="14" fill="' + winG + '" stroke="#5d2f42" stroke-width="6"/>');
b.add('<path d="M' + wx + ' 748 L' + (wx + 132) + ' 748" stroke="#5d2f42" stroke-width="5" opacity="0.8"/>');
}
// window toys: left = drum + blocks; right = rocking horse silhouette + ball
b.add('<g><ellipse cx="248" cy="716" rx="34" ry="10" fill="#fdf3da"/><path d="M214 716 L214 744 A34 10 0 0 0 282 744 L282 716 Z" fill="#e5484d"/><rect x="206" y="776" width="30" height="30" rx="6" fill="#39d353" stroke="#5d3f1f" stroke-width="3"/><rect x="242" y="776" width="30" height="30" rx="6" fill="#f5b82e" stroke="#5d3f1f" stroke-width="3"/><circle cx="290" cy="792" r="15" fill="#4aa3e0"/></g>');
b.add('<g fill="#b5854e"><path d="M516 806 L516 762 Q516 742 538 740 L566 740 Q584 740 590 756 L612 742 L618 754 L596 776 L596 806 L582 806 L580 784 L532 784 L530 806 Z"/><circle cx="606" cy="730" r="13"/><path d="M596 722 L592 708 L604 716 Z"/><path d="M512 812 Q552 826 592 812" stroke="#8a5a2e" stroke-width="7" fill="none" stroke-linecap="round"/></g>');
// rainbow arch over the door
{
const arcs = [['#e5484d', 86], ['#f08a35', 70], ['#f5b82e', 55], ['#39d353', 41], ['#4aa3e0', 28]];
let g = '';
for (const a of arcs) g += '<path d="M' + (400 - a[1]) + ' 700 A' + a[1] + ' ' + a[1] + ' 0 0 1 ' + (400 + a[1]) + ' 700" fill="none" stroke="' + a[0] + '" stroke-width="13"/>';
b.add(g);
}
b.add('<path d="M352 966 L352 716 A48 44 0 0 1 448 716 L448 966 Z" fill="' + TEAL + '" stroke="#0d4a50" stroke-width="6"/>');
b.add('<path d="M368 736 A32 30 0 0 1 432 736 L432 800 L368 800 Z" fill="#ffe9ae" opacity="0.92"/>');
b.add('<circle cx="434" cy="852" r="5.4" fill="#f6cd7d"/>');
b.add('<rect x="336" y="966" width="128" height="16" rx="5" fill="#8d6b42"/><rect x="326" y="982" width="148" height="15" rx="5" fill="#77572f"/>');
// hanging sign discs both sides (star + moon, no letters)
for (const sx of [128, 672]) {
b.add('<path d="M' + sx + ' 586 L' + (sx + (sx < 400 ? 34 : -34)) + ' 586" stroke="#37474e" stroke-width="6" stroke-linecap="round"/>');
b.add('<circle cx="' + (sx + (sx < 400 ? 34 : -34)) + '" cy="620" r="24" fill="#fdf3da" stroke="#c06f1d" stroke-width="4.4"/>');
}
b.add('<path d="M162 602 L166 613 L178 614 L169 622 L172 634 L162 627 L152 634 L155 622 L146 614 L158 613 Z" fill="#e79a3c"/>');
b.add('<path d="M646 604 a15 15 0 1 0 12 24 a12.5 12.5 0 1 1 -12 -24 Z" fill="#e79a3c"/>');
// bunting + lanterns + foreground toys
b.add(b.bunting(140, 556, 660, 556, 11, ['#e5484d', '#f5b82e', '#39d353', '#4aa3e0', '#e88bb0'], 38));
b.add(b.lampPost(96, 1010, 1.1, true) + b.lampPost(704, 1010, 1.1, true));
b.add('<g stroke="#5d3f1f" stroke-width="3"><rect x="196" y="1052" width="42" height="42" rx="7" fill="#e5484d"/><rect x="566" y="1052" width="42" height="42" rx="7" fill="#39d353"/></g>');
b.add('<circle cx="217" cy="1073" r="10" fill="#fdf3da" opacity="0.9"/><path d="M587 1094 L587 1066 M573 1080 L601 1080" stroke="#fdf3da" stroke-width="4" opacity="0.9"/>');
b.add('<circle cx="400" cy="1086" r="24" fill="#f5b82e"/><path d="M378 1072 A24 24 0 0 1 422 1072 L416 1086 A24 11 0 0 0 384 1086 Z" fill="#9a5bb0" opacity="0.9"/>');
b.grain(420);
b.vignette();
return b.svg();
}

// ================================================================
// 601-610 · SPLITWORKS GATE (L610) — the great viaduct: a stone
// viaduct carrying a little train over a river gorge, a tunnel
// mouth in the right hill, a baker's cart on the approach road.
// ================================================================
function scene601() {
const b = new Scene(601610, 'a');
const stone = b.lin('stone', [[0, '#b09a78'], [1, '#8a7350']], 0.2);
const water = b.lin('water', [[0, '#5ea8c9'], [1, '#35709c']]);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 190, 210, 84, '#ffedb8');
// hills: left shoulder, right hill with the tunnel mouth
b.add('<path d="M0 478 L0 330 Q120 290 240 340 L300 478 Z" fill="#7fae56"/>');
b.add('<path d="M470 478 Q560 268 800 300 L800 478 Z" fill="#749e4e"/>');
b.add('<path d="M470 478 Q560 268 800 300" fill="none" stroke="#5d8a3e" stroke-width="6" opacity="0.6"/>');
// tunnel mouth in the right hill (dark opening, wing walls — never a gatehouse)
b.add('<path d="M612 478 L612 402 A62 58 0 0 1 736 402 L736 478 Z" fill="#2e2620"/>');
b.add('<path d="M600 478 L600 396 A74 70 0 0 1 748 396 L748 478 L724 478 L724 404 A50 46 0 0 0 624 404 L624 478 Z" fill="#8a7350"/>');
b.add('<path d="M560 478 L612 420 L612 478 Z M800 478 L748 414 L800 430 Z" fill="#6d9a48"/>');
b.add(b.tree(540, 360, 0.7, '#5d9a44', '#7fb069'));
b.add(b.tree(120, 356, 0.8, '#5d9a44', '#7fb069'));
// VIADUCT: deck + stone band + arch voids + piers
b.add('<ellipse cx="400" cy="900" rx="330" ry="30" fill="#2c4a5e" opacity="0.35"/>');
b.add('<rect x="0" y="486" width="800" height="396" fill="' + stone + '"/>');
for (let r = 0; r < 9; r++) b.add('<path d="M0 ' + (530 + r * 40) + ' L800 ' + (530 + r * 40) + '" stroke="#6d573c" stroke-width="2.6" opacity="0.5"/>');
for (const px of [196, 402, 608]) b.add('<rect x="' + px + '" y="486" width="52" height="396" fill="#9a8262"/>');
const archVoid = (x0, x1) => {
const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2;
return '<path d="M' + x0 + ' 882 L' + x0 + ' ' + (700) + ' A' + rx + ' 92 0 0 1 ' + x1 + ' 700 L' + x1 + ' 882 Z" fill="url(#aWater)"/>' +
'<path d="M' + (x0 + 12) + ' 882 L' + (x0 + 12) + ' ' + 706 + ' A' + (rx - 12) + ' 80 0 0 1 ' + (x1 - 12) + ' 706 L' + (x1 - 12) + ' 882 Z" fill="#2c4a5e" opacity="0.45"/>';
};
b.defs('<linearGradient id="aWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fc4dd"/><stop offset="1" stop-color="#35709c"/></linearGradient>');
b.add(archVoid(-6, 196) + archVoid(248, 402) + archVoid(454, 608) + archVoid(660, 806));
// parapet + deck + track on top
b.add('<rect x="0" y="452" width="800" height="36" rx="6" fill="#c2a878" stroke="#6d573c" stroke-width="3.4"/>');
for (let x = 16; x < 800; x += 44) b.add('<rect x="' + x + '" y="436" width="9" height="20" rx="3" fill="#c2a878"/>');
b.add('<rect x="0" y="428" width="800" height="8" fill="#c2a878"/>');
// little train crossing the deck
b.add('<g><rect x="296" y="382" width="86" height="44" rx="9" fill="#14666b"/><rect x="308" y="360" width="36" height="26" rx="6" fill="#0f5a61"/><rect x="314" y="366" width="24" height="16" rx="4" fill="' + winG + '"/><rect x="388" y="392" width="56" height="34" rx="7" fill="#c65a35"/><rect x="450" y="392" width="56" height="34" rx="7" fill="#e79a3c"/><path d="M282 382 L296 382 L290 362 Z" fill="#26333a"/><circle cx="284" cy="352" r="8" fill="#ffffff" opacity="0.7"/><circle cx="322" cy="430" r="10" fill="#26333a"/><circle cx="356" cy="430" r="10" fill="#26333a"/><circle cx="414" cy="430" r="9" fill="#26333a"/><circle cx="478" cy="430" r="9" fill="#26333a"/><rect x="288" y="424" width="226" height="6" rx="3" fill="#5d3f1f"/></g>');
// river below
b.add('<rect x="0" y="882" width="800" height="318" fill="' + water + '"/>');
{
let s = '';
for (let i = 0; i < 60; i++) {
const x = b.rr(10, 700), y = b.rr(906, 1170), w = b.rr(26, 90);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + y.toFixed(0) + '" stroke="#bfe3ea" stroke-width="' + b.rr(2, 4).toFixed(1) + '" opacity="' + b.rr(0.25, 0.55).toFixed(2) + '" stroke-linecap="round"/>';
}
b.add(s);
}
// reflections of the arches
for (const cx of [325, 531]) b.add('<path d="M' + (cx - 52) + ' 896 Q' + cx + ' 936 ' + (cx + 52) + ' 896 L' + (cx + 40) + ' 896 Q' + cx + ' 922 ' + (cx - 40) + ' 896 Z" fill="#fdf3da" opacity="0.18"/>');
// rowboat with bread crates (bakery borrow), lower-left water
b.add('<g><path d="M120 1032 L268 1032 L238 1070 L150 1070 Z" fill="#a9743f" stroke="#5d3a1a" stroke-width="4" stroke-linejoin="round"/><path d="M138 1032 L250 1032" stroke="#5d3a1a" stroke-width="4"/><rect x="158" y="998" width="42" height="32" rx="5" fill="#bd8b52" stroke="#5d3a1a" stroke-width="3.2"/><ellipse cx="170" cy="1000" rx="9" ry="12" fill="#e8c268"/><ellipse cx="188" cy="1000" rx="9" ry="12" fill="#dcb154"/><rect x="206" y="1004" width="34" height="26" rx="5" fill="#a9743f" stroke="#5d3a1a" stroke-width="3"/><path d="M268 1040 L312 1012" stroke="#5d3f1f" stroke-width="6" stroke-linecap="round"/></g>');
// approach bank + baker's cart, bottom-right foreground
b.add('<path d="M520 1200 L800 1200 L800 1050 Q660 1090 520 1200 Z" fill="#6d9a48"/>');
b.add('<g><rect x="592" y="1076" width="128" height="56" rx="8" fill="#a9743f" stroke="#5d3a1a" stroke-width="3.6"/><path d="M598 1080 L714 1128 M714 1080 L598 1128" stroke="#5d3a1a" stroke-width="3" opacity="0.4"/><path d="M584 1080 L728 1080 L706 1042 L606 1042 Z" fill="#e5484d"/><path d="M590 1044 L722 1044" stroke="#fdf3da" stroke-width="9" opacity="0.85"/><ellipse cx="624" cy="1062" rx="15" ry="17" fill="#e8c268"/><ellipse cx="656" cy="1058" rx="15" ry="18" fill="#dcb154"/><ellipse cx="688" cy="1062" rx="15" ry="17" fill="#e8c268"/><circle cx="624" cy="1146" r="19" fill="#5d3f1f"/><circle cx="688" cy="1146" r="19" fill="#5d3f1f"/></g>');
// stone flecks across the viaduct band (ashlar texture at phone size)
{
let s = '';
for (let i = 0; i < 170; i++) {
const x = b.rr(6, 794), y = b.rr(492, 872);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + b.rr(2, 5).toFixed(1) + '" ry="' + b.rr(1.2, 2.8).toFixed(1) + '" fill="' + (b.R() < 0.5 ? '#6d573c' : '#c9b088') + '" opacity="' + b.rr(0.2, 0.42).toFixed(2) + '"/>';
}
b.add(s);
}
b.grass(16, (x, y) => y < 880);
b.grain(680);
b.vignette();
return b.svg();
}

// ================================================================
// 611-620 · OLD TOWN GATE (L620) — pet corner by the marina: a
// pet shop with a paw-disc sign, a row of doghouses, and a big
// sitting dog; yacht masts rise behind the rooftops.
// ================================================================
function scene611() {
const b = new Scene(611620, 'a');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffedbe', '#f9c98e', '#f0a35e', 168, 198, 78, '#fff0c0');
// marina masts + sails behind the rooftops (ferry borrow)
b.add('<g stroke="#7a5a48" stroke-width="5" stroke-linecap="round"><path d="M556 470 L556 300"/><path d="M648 470 L648 276"/><path d="M736 470 L736 316"/></g>');
b.add('<path d="M562 306 L562 420 L612 420 Z" fill="#fdf3da" opacity="0.95"/><path d="M654 282 L654 428 L712 428 Z" fill="#f7c6da" opacity="0.95"/><path d="M742 322 L742 424 L784 424 Z" fill="#bfe3ea" opacity="0.95"/>');
b.add('<g fill="#7a4a63"><path d="M520 486 L520 420 L800 420 L800 486 Z"/><path d="M512 424 L660 372 L806 424 L792 438 L660 394 L526 438 Z" fill="#5d3750"/></g>');
b.ground('#8a6a52', '#75543e', '#5d4030', ['#4e3823', '#8a6a42', '#a5875f', '#3d2c16'], 540);
b.cobbles(640, '#9a7c66', '#86644e', '#5d4030');
// PET SHOP, left-centre
b.add('<ellipse cx="272" cy="976" rx="196" ry="22" fill="#2e1f14" opacity="0.26"/>');
b.bricks(96, 516, 352, 436, 26, 8, ['#a55a78', '#b4688a', '#9a4f6e', '#bb7694'], '#5d2f42');
b.add('<path d="M72 526 L272 420 L472 526 L444 550 L272 452 L100 550 Z" fill="' + PLUM + '" stroke="' + PLUM_D + '" stroke-width="5" stroke-linejoin="round"/>');
// paw-disc sign on a bracket
b.add('<path d="M448 566 L496 566 L496 596" fill="none" stroke="#37474e" stroke-width="7" stroke-linecap="round"/>');
b.add('<circle cx="496" cy="626" r="29" fill="#fdf3da" stroke="#c06f1d" stroke-width="5"/>');
b.add('<g fill="#b4688a"><ellipse cx="496" cy="634" rx="10.4" ry="8.6"/><circle cx="480" cy="620" r="4.8"/><circle cx="490" cy="614" r="4.8"/><circle cx="502" cy="614" r="4.8"/><circle cx="512" cy="620" r="4.8"/></g>');
// striped awning + window with bowls and jars (silhouettes, no labels)
b.add('<path d="M120 668 L424 668 L398 606 L146 606 Z" fill="#39a86b"/>');
for (let i = 0; i < 7; i++) b.add('<path d="M' + (140 + i * 40) + ' 608 L' + (152 + i * 40) + ' 666" stroke="#fdf3da" stroke-width="15" opacity="0.9"/>');
b.add('<rect x="136" y="690" width="272" height="180" rx="13" fill="' + winG + '" stroke="#5d2f42" stroke-width="6"/>');
b.add('<path d="M136 780 L408 780" stroke="#5d2f42" stroke-width="5" opacity="0.8"/>');
b.add('<g fill="#7a4a3a"><path d="M168 748 a26 14 0 0 0 52 0 Z"/><path d="M238 748 a26 14 0 0 0 52 0 Z" fill="#4aa3e0"/><path d="M308 748 a26 14 0 0 0 52 0 Z" fill="#39a86b"/></g>');
b.add('<g><rect x="176" y="806" width="34" height="48" rx="8" fill="#e88bb0"/><rect x="222" y="798" width="30" height="56" rx="8" fill="#f5b82e"/><rect x="264" y="810" width="36" height="44" rx="8" fill="#4aa3e0"/><circle cx="330" cy="824" r="21" fill="#e5484d"/><path d="M312 812 A21 21 0 0 1 348 812" stroke="#fdf3da" stroke-width="5" fill="none"/></g>');
b.add('<rect x="120" y="884" width="304" height="15" rx="5" fill="#8d6b42"/><rect x="110" y="899" width="324" height="14" rx="5" fill="#77572f"/>');
// doghouses row, right
const doghouse = (x, y, s, col, roofCol) => {
let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
g += '<rect x="-52" y="-58" width="104" height="86" rx="7" fill="' + col + '"/>';
g += '<path d="M-64 -52 L0 -102 L64 -52 L52 -40 L0 -82 L-52 -40 Z" fill="' + roofCol + '"/>';
g += '<path d="M-24 28 L-24 -18 A24 22 0 0 1 24 -18 L24 28 Z" fill="#3a2a20"/>';
g += '<path d="M-70 28 L70 28 L64 40 L-64 40 Z" fill="#5d3f1f"/>';
g += '</g>';
return g;
};
b.add(doghouse(560, 830, 0.92, '#a9743f', '#c65a35'));
b.add(doghouse(682, 856, 0.78, '#7fb069', '#39a86b'));
b.add('<path d="M516 902 a20 11 0 0 0 40 0 Z" fill="#e5484d"/><path d="M640 922 a18 10 0 0 0 36 0 Z" fill="#4aa3e0"/>');
// THE DOG, sitting, front view (animal: face allowed)
b.add('<ellipse cx="600" cy="1108" rx="128" ry="19" fill="#2e1f14" opacity="0.28"/>');
b.add('<g transform="translate(600 986)">');
b.add('<path d="M52 96 Q104 108 96 62 Q90 30 58 44 Q82 66 62 88 Z" fill="#96683a"/>');
b.add('<ellipse cx="-46" cy="72" rx="25" ry="36" fill="#a9743f"/><ellipse cx="46" cy="72" rx="25" ry="36" fill="#a9743f"/>');
b.add('<ellipse cx="0" cy="34" rx="46" ry="58" fill="#b5854e"/>');
b.add('<ellipse cx="0" cy="48" rx="27" ry="38" fill="#e8cf9e"/>');
b.add('<rect x="-27" y="52" width="15" height="52" rx="7.5" fill="#b5854e"/><rect x="12" y="52" width="15" height="52" rx="7.5" fill="#b5854e"/>');
b.add('<ellipse cx="-20" cy="108" rx="17" ry="9" fill="#b5854e"/><ellipse cx="20" cy="108" rx="17" ry="9" fill="#b5854e"/>');
b.add('<ellipse cx="-42" cy="-44" rx="15" ry="36" fill="#96683a" transform="rotate(14 -42 -44)"/>');
b.add('<ellipse cx="42" cy="-44" rx="15" ry="36" fill="#96683a" transform="rotate(-14 42 -44)"/>');
b.add('<circle cx="0" cy="-52" r="37" fill="#b5854e"/>');
b.add('<ellipse cx="0" cy="-38" rx="18" ry="14" fill="#e8cf9e"/>');
b.add('<ellipse cx="0" cy="-44" rx="8.4" ry="6.4" fill="#3a2a20"/>');
b.add('<path d="M0 -38 L0 -31 M0 -31 Q-6 -26 -12 -30 M0 -31 Q6 -26 12 -30" stroke="#3a2a20" stroke-width="2.6" fill="none" stroke-linecap="round"/>');
b.add('<circle cx="-14" cy="-60" r="3.6" fill="#26333a"/><circle cx="14" cy="-60" r="3.6" fill="#26333a"/>');
b.add('<circle cx="-15.4" cy="-61.6" r="1.2" fill="#ffffff"/><circle cx="12.6" cy="-61.6" r="1.2" fill="#ffffff"/>');
b.add('<path d="M-30 -22 Q0 -12 30 -22 L30 -10 Q0 0 -30 -10 Z" fill="#e5484d"/>');
b.add('<circle cx="0" cy="-8" r="8.4" fill="#f6cd7d" stroke="#c06f1d" stroke-width="2.6"/>');
b.add('</g>');
// foreground: bone treat, ball, coiled lead, bowls
b.add('<g transform="rotate(-18 210 1064)"><path d="M170 1052 a13 13 0 1 1 10 -16 a13 13 0 1 1 16 -8 l34 22 a13 13 0 1 1 8 16 a13 13 0 1 1 -12 12 Z" fill="#fdf3da" stroke="#cbb894" stroke-width="3"/></g>');
b.add('<circle cx="330" cy="1086" r="21" fill="#b5cc18"/><path d="M312 1072 A21 21 0 0 1 348 1100" stroke="#fdf3da" stroke-width="4.4" fill="none"/>');
b.add('<path d="M420 1096 a34 15 0 1 1 68 0 a34 15 0 1 1 -68 0" fill="none" stroke="#e5484d" stroke-width="6"/><path d="M486 1088 L516 1064" stroke="#e5484d" stroke-width="6" stroke-linecap="round"/><rect x="512" y="1052" width="10" height="18" rx="4" fill="#c06f1d"/>');
b.add('<path d="M96 1110 a24 13 0 0 0 48 0 Z" fill="#39a86b"/><ellipse cx="120" cy="1108" rx="24" ry="5.4" fill="#2c7a4b"/>');
b.grain(400);
b.vignette();
return b.svg();
}

// ================================================================
// 621-630 · SPLITWORKS GATE (L630) — bridge building day: a
// cable-stay bridge half-built over the river, a crane setting a
// deck segment, scaffolding, and a baker's van on the near bank.
// ================================================================
function scene621() {
const b = new Scene(621630, 'a');
const stone = b.lin('stone', [[0, '#b09a78'], [1, '#8a7350']], 0.2);
const water = b.lin('water', [[0, '#5ea8c9'], [1, '#35709c']]);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 636, 200, 82, '#ffedb8');
// far bank hills
b.add('<path d="M0 560 L0 470 Q180 430 340 470 L340 560 Z" fill="#7fae56"/><path d="M560 560 L560 452 Q690 420 800 458 L800 560 Z" fill="#749e4e"/>');
b.add(b.tree(120, 486, 0.66, '#5d9a44', '#7fb069'));
b.add(b.tree(724, 472, 0.6, '#5d9a44', '#7fb069'));
// river
b.add('<rect x="0" y="700" width="800" height="500" fill="' + water + '"/>');
{
let s = '';
for (let i = 0; i < 54; i++) {
const x = b.rr(10, 700), y = b.rr(730, 1050), w = b.rr(26, 86);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + y.toFixed(0) + '" stroke="#bfe3ea" stroke-width="' + b.rr(2, 4).toFixed(1) + '" opacity="' + b.rr(0.22, 0.5).toFixed(2) + '" stroke-linecap="round"/>';
}
b.add(s);
}
// banks (foreground ground wedges)
b.add('<path d="M0 1200 L0 700 L120 700 Q60 960 0 1200 Z" fill="#86694a"/>');
b.add('<path d="M800 1200 L800 700 L680 700 Q740 960 800 1200 Z" fill="#86694a"/>');
b.add('<path d="M0 1200 L0 1080 Q200 1030 330 1200 Z" fill="#7d6242"/>');
b.add('<path d="M800 1200 L800 1060 Q620 1010 480 1200 Z" fill="#7d6242"/>');
// PYLONS (two, the near one taller in frame)
for (const px of [268, 556]) {
b.add('<path d="M' + (px - 17) + ' 712 L' + (px - 10) + ' 300 L' + (px + 10) + ' 300 L' + (px + 17) + ' 712 Z" fill="' + stone + '" stroke="#6d573c" stroke-width="3.4"/>');
b.add('<rect x="' + (px - 15) + '" y="282" width="30" height="20" rx="6" fill="#c2a878" stroke="#6d573c" stroke-width="3"/>');
b.add('<circle cx="' + px + '" cy="318" r="6" fill="#ffd98a"/>');
}
// DECK: left complete, right stub, gap in the middle
b.add('<rect x="0" y="656" width="452" height="30" rx="6" fill="#c2a878" stroke="#6d573c" stroke-width="3.4"/>');
b.add('<rect x="612" y="656" width="188" height="30" rx="6" fill="#c2a878" stroke="#6d573c" stroke-width="3.4"/>');
b.add('<rect x="0" y="640" width="452" height="16" fill="#8a7350"/>');
b.add('<rect x="612" y="640" width="188" height="16" fill="#8a7350"/>');
for (let x = 14; x < 440; x += 42) b.add('<rect x="' + x + '" y="622" width="8" height="20" rx="3" fill="#c2a878"/>');
// fan cables from both pylons
{
let s = '<g stroke="#5d4a38" stroke-width="3" opacity="0.85">';
for (const dx of [60, 140, 220, 330, 420]) s += '<path d="M268 316 L' + dx + ' 646"/>';
for (const dx of [352, 452]) s += '<path d="M556 316 L' + dx + ' 646"/>';
for (const dx of [640, 720, 786]) s += '<path d="M556 316 L' + dx + ' 646"/>';
s += '</g>';
b.add(s);
}
// lifted deck segment, hanging at a tilt in the gap
b.add('<g transform="rotate(-7 532 600)"><rect x="456" y="586" width="152" height="28" rx="6" fill="#c2a878" stroke="#6d573c" stroke-width="3.4"/><rect x="456" y="572" width="152" height="14" fill="#8a7350"/></g>');
b.add('<path d="M470 560 L700 420 M594 566 L706 428" stroke="#37474e" stroke-width="3.2"/>');
// CRANE on the right bank
b.add('<g stroke="#c65a35" stroke-linecap="round"><path d="M700 700 L700 420" stroke-width="11"/><path d="M700 420 L556 400" stroke-width="9"/><path d="M700 420 L772 448" stroke-width="8"/><path d="M712 700 L676 560 M688 700 L724 560" stroke-width="5" opacity="0.8"/><path d="M700 560 L664 560 M700 500 L668 500" stroke-width="4" opacity="0.7"/></g>');
b.add('<rect x="676" y="688" width="52" height="18" rx="5" fill="#37474e"/>');
b.add('<rect x="664" y="392" width="30" height="26" rx="5" fill="' + winG + '" stroke="#a03e22" stroke-width="3.4"/>');
// works trolley on the finished deck + cones
b.add('<g><rect x="120" y="606" width="72" height="30" rx="6" fill="#e79a3c"/><circle cx="138" cy="642" r="10" fill="#26333a"/><circle cx="174" cy="642" r="10" fill="#26333a"/><rect x="146" y="580" width="10" height="28" fill="#37474e"/><circle cx="151" cy="574" r="7" fill="#ffd98a"/></g>');
// scaffolding under the left deck
b.add('<g stroke="#77572f" stroke-width="6" opacity="0.9"><path d="M70 690 L70 800 M160 690 L160 810 M250 690 L250 800 M70 740 L250 740 M70 690 L250 800 M250 690 L70 800" /></g>');
// near-bank foreground: hut, baker's van, crates of loaves
b.add('<g><rect x="52" y="986" width="112" height="80" fill="#e8cf9e" stroke="' + INK + '" stroke-width="4"/><path d="M42 990 L108 946 L174 990 L162 1002 L108 964 L54 1002 Z" fill="#a03e22" stroke="#6e2a14" stroke-width="3.6" stroke-linejoin="round"/><rect x="92" y="1014" width="32" height="52" rx="5" fill="' + TEAL + '"/><rect x="60" y="996" width="26" height="30" rx="4" fill="' + winG + '" stroke="' + INK + '" stroke-width="3"/></g>');
b.add('<g><path d="M520 1030 Q520 986 566 982 L648 982 Q686 986 700 1016 L712 1052 Q714 1072 694 1072 L540 1072 Q520 1072 520 1050 Z" fill="#fdf3da" stroke="#c9a86a" stroke-width="4"/><path d="M520 1030 Q520 986 566 982 L648 982 Q686 986 700 1016 L702 1030 Z" fill="#e5484d" opacity="0.9"/><rect x="556" y="1000" width="40" height="30" rx="6" fill="' + winG + '" stroke="#c9a86a" stroke-width="3"/><rect x="610" y="1000" width="34" height="30" rx="6" fill="' + winG + '" stroke="#c9a86a" stroke-width="3"/><circle cx="566" cy="1076" r="17" fill="#26333a"/><circle cx="668" cy="1076" r="17" fill="#26333a"/><circle cx="566" cy="1076" r="7" fill="#c2a878"/><circle cx="668" cy="1076" r="7" fill="#c2a878"/></g>');
b.add(b.crate(196, 1052, 84, '#a9743f', '#5d3a1a'));
b.add('<ellipse cx="222" cy="1052" rx="13" ry="15" fill="#e8c268"/><ellipse cx="248" cy="1050" rx="13" ry="16" fill="#dcb154"/><ellipse cx="236" cy="1040" rx="12" ry="14" fill="#e8c268"/>');
b.add(b.barrel(716, 1058, 52, '#8a5a2e', '#543e20'));
// rivet rows along both deck edges + speckle on the near banks
{
let s = '';
for (let x = 12; x < 448; x += 22) { s += '<circle cx="' + x + '" cy="664" r="2.6" fill="#6d573c"/><circle cx="' + x + '" cy="678" r="2.6" fill="#6d573c"/>'; }
for (let x = 624; x < 796; x += 22) { s += '<circle cx="' + x + '" cy="664" r="2.6" fill="#6d573c"/><circle cx="' + x + '" cy="678" r="2.6" fill="#6d573c"/>'; }
for (let i = 0; i < 240; i++) {
const left = b.R() < 0.5, x = left ? b.rr(6, 320) : b.rr(480, 794), y = b.rr(990, 1190);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + b.rr(1.6, 4.6).toFixed(1) + '" ry="' + b.rr(1, 2.6).toFixed(1) + '" fill="' + (b.R() < 0.5 ? '#5d4630' : '#a5875f') + '" opacity="' + b.rr(0.2, 0.42).toFixed(2) + '"/>';
}
b.add(s);
}
b.grass(14, (x, y) => y < 700);
b.grain(560);
b.vignette();
return b.svg();
}

// ================================================================
// 631-640 · OLD TOWN GATE (L640) — duck pond pets: a village pond
// with a duck family, a rabbit hutch, a small sitting dog, and
// moored boats on the inlet behind the hedge.
// ================================================================
function scene631() {
const b = new Scene(631640, 'a');
const water = b.lin('water', [[0, '#7fc4dd'], [1, '#4aa3c9']]);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#fff3cf', '#fbd9a0', '#f5b96e', 150, 196, 76, '#fff6d8');
// rooftops + masts along the horizon (marina behind the hedge)
b.add('<g fill="#8a5a70"><path d="M0 452 L0 398 L70 372 L140 398 L140 452 Z"/><path d="M660 452 L660 392 L732 364 L800 392 L800 452 Z"/><path d="M-6 404 L70 366 L146 404 L134 416 L70 384 L6 416 Z" fill="#5d3750"/><path d="M654 398 L732 358 L806 398 L794 410 L732 378 L666 410 Z" fill="#5d3750"/></g>');
b.add('<g stroke="#7a5a48" stroke-width="4.6" stroke-linecap="round"><path d="M300 452 L300 330"/><path d="M420 452 L420 312"/><path d="M520 452 L520 344"/></g>');
b.add('<path d="M306 336 L306 424 L348 424 Z" fill="#fdf3da" opacity="0.95"/><path d="M426 318 L426 430 L474 430 Z" fill="#f7c6da" opacity="0.95"/>');
b.add('<path d="M0 470 Q400 436 800 470 L800 516 L0 516 Z" fill="#5d8a3e"/>');
b.ground('#7d9a52', '#688344', '#55703a', ['#47632f', '#93b06a', '#a9c184', '#3d5527'], 560);
// cobble apron around the pond
b.add('<ellipse cx="400" cy="892" rx="330" ry="168" fill="#9a7c66"/>');
b.add('<ellipse cx="400" cy="892" rx="330" ry="168" fill="none" stroke="#86644e" stroke-width="6"/>');
// THE POND
b.add('<ellipse cx="400" cy="892" rx="292" ry="140" fill="' + water + '"/>');
for (const rr2 of [0.55, 0.75, 0.92]) b.add('<ellipse cx="400" cy="892" rx="' + (292 * rr2) + '" ry="' + (140 * rr2) + '" fill="none" stroke="#bfe3ea" stroke-width="3" opacity="0.5"/>');
// lily pads + one flower
for (const lp of [[238, 838, 26], [300, 928, 20], [540, 842, 23], [492, 940, 17]]) {
b.add('<path d="M' + lp[0] + ' ' + lp[1] + ' m' + (-lp[2]) + ' 0 a' + lp[2] + ' ' + (lp[2] * 0.62) + ' 0 1 1 ' + (lp[2] * 2) + ' 0 l' + (-lp[2] * 0.4) + ' ' + (lp[2] * 0.3) + ' Z" fill="#3e8a4c"/>');
}
b.add('<g fill="#e88bb0"><circle cx="540" cy="834" r="6.4"/><circle cx="530" cy="842" r="5.4"/><circle cx="550" cy="842" r="5.4"/><circle cx="540" cy="846" r="5" fill="#f5b82e"/></g>');
// duck family (animals: faces allowed) — mother + three ducklings
const duck = (x, y, s, col, bill) => {
let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
g += '<path d="M-38 6 Q-52 -8 -44 -20 Q-30 -12 -26 2 Z" fill="' + col + '"/>';
g += '<ellipse cx="0" cy="0" rx="40" ry="24" fill="' + col + '"/>';
g += '<ellipse cx="-4" cy="4" rx="24" ry="14" fill="#ffffff" opacity="0.35"/>';
g += '<circle cx="30" cy="-22" r="16" fill="' + col + '"/>';
g += '<path d="M42 -24 L62 -19 L42 -13 Z" fill="' + bill + '"/>';
g += '<circle cx="34" cy="-26" r="2.8" fill="#26333a"/>';
g += '<path d="M-52 14 Q-30 22 0 20" stroke="#bfe3ea" stroke-width="3.4" fill="none" opacity="0.8"/>';
g += '</g>';
return g;
};
b.add(duck(400, 856, 1.06, '#fdf6e3', '#f08a35'));
b.add(duck(292, 902, 0.55, '#f5d76e', '#f08a35'));
b.add(duck(352, 930, 0.5, '#f5d76e', '#f08a35'));
b.add(duck(508, 916, 0.52, '#f5d76e', '#f08a35'));
// reeds + cattails at the pond edges
{
let s = '<g stroke="#3e7d4c" stroke-linecap="round">';
for (const rx of [128, 150, 640, 664]) {
for (let k = -2; k <= 2; k++) s += '<path d="M' + (rx + k * 9) + ' 830 Q' + (rx + k * 13) + ' 780 ' + (rx + k * 16) + ' 742" stroke-width="4.4" fill="none"/>';
s += '<rect x="' + (rx - 6) + '" y="726" width="12" height="34" rx="6" fill="#7a4a2a"/>';
}
b.add(s + '</g>');
}
// rabbit hutch, left (a rabbit face peeks out — animal)
b.add('<g><rect x="60" y="880" width="150" height="104" rx="8" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/><path d="M48 886 L135 830 L222 886 L208 900 L135 852 L62 900 Z" fill="#c65a35" stroke="#6e2a14" stroke-width="3.6" stroke-linejoin="round"/><rect x="76" y="902" width="66" height="66" rx="6" fill="#8a97a0" opacity="0.5"/>');
for (let i = 0; i < 4; i++) b.add('<path d="M' + (88 + i * 14) + ' 902 L' + (88 + i * 14) + ' 968 M76 ' + (914 + i * 14) + ' L142 ' + (914 + i * 14) + '" stroke="#5d6a70" stroke-width="2.6"/>');
b.add('<ellipse cx="176" cy="934" rx="7" ry="24" fill="#e8e4f2" transform="rotate(-8 176 934)"/><ellipse cx="192" cy="934" rx="7" ry="24" fill="#e8e4f2" transform="rotate(8 192 934)"/><circle cx="184" cy="952" r="15" fill="#f2effa"/><circle cx="179" cy="950" r="2.2" fill="#26333a"/><circle cx="189" cy="950" r="2.2" fill="#26333a"/><ellipse cx="184" cy="956" rx="3.4" ry="2.6" fill="#e88bb0"/><rect x="150" y="902" width="52" height="66" rx="6" fill="none" stroke="#5d3a1a" stroke-width="3.4"/></g>');
// small sitting dog, right, on a lead tied to a post
b.add('<rect x="700" y="906" width="10" height="66" rx="4" fill="#5d3f1f"/><circle cx="705" cy="900" r="8" fill="#5d3f1f"/>');
b.add('<path d="M700 930 Q664 918 646 940" fill="none" stroke="#e5484d" stroke-width="4.4"/>');
b.add('<g transform="translate(618 966) scale(0.62)">');
b.add('<ellipse cx="-46" cy="72" rx="25" ry="36" fill="#8a97a0"/><ellipse cx="46" cy="72" rx="25" ry="36" fill="#8a97a0"/>');
b.add('<ellipse cx="0" cy="34" rx="46" ry="58" fill="#a8b4ba"/>');
b.add('<ellipse cx="0" cy="48" rx="27" ry="38" fill="#eef2f4"/>');
b.add('<rect x="-27" y="52" width="15" height="52" rx="7.5" fill="#a8b4ba"/><rect x="12" y="52" width="15" height="52" rx="7.5" fill="#a8b4ba"/>');
b.add('<ellipse cx="-42" cy="-44" rx="15" ry="36" fill="#7d8a91" transform="rotate(14 -42 -44)"/>');
b.add('<ellipse cx="42" cy="-44" rx="15" ry="36" fill="#7d8a91" transform="rotate(-14 42 -44)"/>');
b.add('<circle cx="0" cy="-52" r="37" fill="#a8b4ba"/>');
b.add('<ellipse cx="0" cy="-38" rx="18" ry="14" fill="#eef2f4"/>');
b.add('<ellipse cx="0" cy="-44" rx="8.4" ry="6.4" fill="#3a2a20"/>');
b.add('<circle cx="-14" cy="-60" r="3.6" fill="#26333a"/><circle cx="14" cy="-60" r="3.6" fill="#26333a"/>');
b.add('<path d="M-30 -22 Q0 -12 30 -22 L30 -10 Q0 0 -30 -10 Z" fill="#4aa3e0"/>');
b.add('</g>');
// robin on the fence post, far left
b.add('<rect x="36" y="776" width="9" height="58" rx="4" fill="#5d3f1f"/>');
b.add('<g><ellipse cx="40" cy="762" rx="15" ry="13" fill="#7d8a91"/><path d="M28 758 a13 12 0 0 1 24 4 a13 12 0 0 1 -24 -4" fill="#e8762a"/><circle cx="48" cy="752" r="8.6" fill="#7d8a91"/><path d="M55 752 L66 755 L55 758 Z" fill="#3a2a20"/><circle cx="50" cy="750" r="1.8" fill="#12262b"/><path d="M28 770 L14 782" stroke="#5d6a70" stroke-width="4" stroke-linecap="round"/></g>');
// flowers + grass
{
let s = '';
const cols = ['#ffffff', '#f5b82e', '#e88bb0'];
for (let i = 0; i < 90; i++) {
const x = b.rr(14, 786), y = b.rr(560, 1184);
if (x > 60 && x < 740 && y > 700 && y < 1080) continue;
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(2, 3.6).toFixed(1) + '" fill="' + cols[(b.R() * 3) | 0] + '" opacity="0.85"/>';
}
b.add(s);
}
b.grass(24, (x, y) => x > 60 && x < 740 && y > 700 && y < 1080);
b.grain(430);
b.vignette();
return b.svg();
}

// ================================================================
// 641-650 · SPLITWORKS GATE (L650) — out of the tunnel: a great
// grassy hill with a stone-rimmed tunnel mouth, a locomotive
// nosing out into the light, lamp dots along the arch, and a
// breakfast halt hut steaming beside the line.
// ================================================================
function scene641() {
const b = new Scene(641650, 'a');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 168, 204, 82, '#ffedb8');
// THE HILL
b.add('<path d="M0 1200 L0 560 Q60 380 400 348 Q740 380 800 560 L800 1200 Z" fill="#749e4e"/>');
b.add('<path d="M0 560 Q60 380 400 348 Q740 380 800 560" fill="none" stroke="#5d8a3e" stroke-width="7" opacity="0.55"/>');
// hill texture: grass strokes + dots
{
let s = '<g stroke="#5d8a3e" stroke-linecap="round" opacity="0.7">';
for (let i = 0; i < 175; i++) {
const x = b.rr(16, 784), y = b.rr(392, 700);
if (x > 268 && x < 532 && y > 420) continue;
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l' + b.rr(-4, 4).toFixed(0) + ' ' + b.rr(-13, -8).toFixed(0) + '" stroke-width="2.8"/>';
}
b.add(s + '</g>');
}
b.add(b.tree(128, 470, 0.72, '#5d9a44', '#7fb069'));
b.add(b.tree(688, 486, 0.64, '#5d9a44', '#7fb069'));
// vent shaft on the hilltop
b.add('<rect x="560" y="330" width="30" height="66" rx="5" fill="#8a7350" stroke="#6d573c" stroke-width="3.4"/><rect x="552" y="318" width="46" height="15" rx="5" fill="#6d573c"/><path d="M566 396 L566 430" stroke="#6d573c" stroke-width="4"/>');
// TUNNEL MOUTH: stone rim + dark opening + lamp dots inside the rim
b.add('<path d="M236 800 L236 560 A164 150 0 0 1 564 560 L564 800 Z" fill="#9a8262"/>');
b.add('<path d="M252 800 L252 566 A148 134 0 0 1 548 566 L548 800 Z" fill="#8a7350"/>');
for (let r = 0; r < 5; r++) b.add('<path d="M' + (252 + r * 4) + ' 800 L' + (252 + r * 4) + ' ' + (580 - r * 8) + ' A' + (148 - r * 9) + ' ' + (134 - r * 8) + ' 0 0 1 ' + (548 - r * 4) + ' ' + (580 - r * 8) + ' L' + (548 - r * 4) + ' 800" fill="none" stroke="#6d573c" stroke-width="2.4" opacity="0.55"/>');
b.add('<path d="M276 800 L276 578 A124 112 0 0 1 524 578 L524 800 Z" fill="#241c26"/>');
b.add('<path d="M276 800 L276 578 A124 112 0 0 1 524 578 L524 800 Z" fill="#3a2c33" opacity="0.45"/>');
for (let i = 0; i < 9; i++) {
const a = Math.PI * (0.08 + i * 0.105), q = polar(400, 800, 1, 0);
const lx = 400 + Math.cos(a) * -124 * Math.cos(a) * 0 + Math.sin(a) * 0; // placeholder replaced below
void q; void lx;
const ex = 400 - Math.cos(i / 8 * Math.PI) * 112, ey = 800 - Math.sin(i / 8 * Math.PI) * 218;
b.add('<circle cx="' + ex.toFixed(0) + '" cy="' + ey.toFixed(0) + '" r="9" fill="#ffd98a" opacity="0.3"/><circle cx="' + ex.toFixed(0) + '" cy="' + ey.toFixed(0) + '" r="4.4" fill="#ffedb8"/>');
}
// ground apron + tracks out of the mouth
b.add('<path d="M0 1200 L0 800 L800 800 L800 1200 Z" fill="#86694a"/>');
b.add('<rect x="0" y="788" width="800" height="14" fill="#6d573c" opacity="0.7"/>');
b.track(400, 84, 15, [400, 800], '#66757c', '#6e4f30', '#86643f');
// LOCOMOTIVE nosing out (front view, lower half in daylight)
b.add('<ellipse cx="400" cy="1004" rx="196" ry="25" fill="#3d2c16" opacity="0.35"/>');
b.add('<path d="M400 668 m-30 0 a30 26 0 0 1 60 0 Z" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/>');
b.add('<path d="M374 622 L426 622 L419 672 L381 672 Z" fill="#20565e" stroke="#0b3238" stroke-width="4.6" stroke-linejoin="round"/>');
b.add('<ellipse cx="400" cy="620" rx="32" ry="9" fill="#2c6a72" stroke="#0b3238" stroke-width="3.6"/>');
b.add('<ellipse cx="400" cy="618" rx="21" ry="5.4" fill="#10181c"/>');
b.add('<circle cx="400" cy="806" r="118" fill="#2c4a52" stroke="#16323a" stroke-width="6"/>');
b.add('<circle cx="400" cy="806" r="96" fill="url(#aTeal)"/>');
b.defs('<linearGradient id="aTeal" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#2b9aa4"/><stop offset="0.55" stop-color="#1b7f86"/><stop offset="1" stop-color="#14666b"/></linearGradient>');
b.add('<circle cx="400" cy="806" r="96" fill="none" stroke="#0d4a50" stroke-width="4.6"/>');
for (let i = 0; i < 24; i++) { const q = polar(400, 806, 106, i * Math.PI * 2 / 24); b.add('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3" fill="#0b3238"/>'); }
b.add('<circle cx="400" cy="806" r="19" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/>');
for (let i = 0; i < 3; i++) { const q = polar(400, 806, 39, i * Math.PI * 2 / 3 - Math.PI / 2); b.add('<path d="M400 806 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#e79a3c" stroke-width="6.4" stroke-linecap="round"/>'); }
b.add('<path d="M312 806 L488 806" stroke="#d7e3e8" stroke-width="4.6" stroke-linecap="round" opacity="0.9"/>');
// headlamp + glow spilling out of the dark
b.add('<circle cx="400" cy="692" r="42" fill="#ffd98a" opacity="0.35"/>');
b.add('<rect x="377" y="664" width="46" height="52" rx="9" fill="' + brass + '" stroke="#8f4f16" stroke-width="4"/>');
b.add('<circle cx="400" cy="690" r="15" fill="#fff8e2"/>');
b.add('<path d="M352 1004 L448 1004 L400 936 Z" fill="#ffd98a" opacity="0.13"/>');
// side tanks + buffer beam + cowcatcher
for (const sx of [238, 508]) b.add('<rect x="' + sx + '" y="724" width="46" height="150" rx="11" fill="url(#aTeal)" stroke="#0d4a50" stroke-width="4.4"/>');
b.add('<rect x="226" y="902" width="348" height="19" rx="6" fill="#37474e"/>');
b.add('<rect x="238" y="921" width="324" height="36" rx="8" fill="#c65a35" stroke="#6e2a14" stroke-width="4.4"/>');
for (const bx of [290, 510]) b.add('<circle cx="' + bx + '" cy="939" r="14" fill="#8d9aa0" stroke="#26333a" stroke-width="3.6"/>');
for (let i = 0; i <= 7; i++) { const tx = 262 + i * 39.4, bx2 = 400 + (tx - 400) * 0.18; b.add('<path d="M' + tx + ' 960 L' + bx2.toFixed(1) + ' 1024" stroke="#c65a35" stroke-width="10" stroke-linecap="round"/>'); }
// steam curls drifting from the chimney into the light
for (const p of [[378, 580, 17, 0.7], [398, 548, 22, 0.62], [372, 512, 26, 0.52], [344, 478, 21, 0.44], [356, 440, 27, 0.36]]) b.add('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="#fffaf0" opacity="' + p[3] + '"/>');
// breakfast halt hut, left (market borrow): stove + cocoa pot steam outside
b.add('<g><rect x="52" y="880" width="118" height="92" fill="#e8cf9e" stroke="' + INK + '" stroke-width="4"/><path d="M40 884 L111 834 L182 884 L168 898 L111 852 L54 898 Z" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="4" stroke-linejoin="round"/><rect x="94" y="916" width="34" height="56" rx="5" fill="' + TEAL + '"/><rect x="62" y="896" width="28" height="32" rx="4" fill="' + winG + '" stroke="' + INK + '" stroke-width="3"/></g>');
b.add('<g><rect x="196" y="934" width="44" height="40" rx="6" fill="#37474e"/><circle cx="218" cy="928" r="17" fill="#26333a"/><ellipse cx="218" cy="924" rx="11" ry="5" fill="#6e4f30"/><path d="M206 900 Q212 884 206 868 M224 902 Q230 884 224 866" stroke="#ffffff" stroke-width="4.6" fill="none" opacity="0.75" stroke-linecap="round"/><rect x="188" y="974" width="60" height="9" rx="4" fill="#26333a"/></g>');
b.add('<g><rect x="252" y="952" width="30" height="26" rx="5" fill="#fdf3da"/><path d="M258 952 a9 9 0 0 1 18 0" fill="none" stroke="#8a5a2e" stroke-width="3.4"/><path d="M282 958 Q294 960 292 970" fill="none" stroke="#8a5a2e" stroke-width="3.4"/></g>');
// signal + stacked sleepers right
b.add('<rect x="636" y="1010" width="30" height="16" rx="4" fill="#37474e"/><rect x="647" y="934" width="8" height="80" fill="#37474e"/><rect x="630" y="876" width="42" height="62" rx="10" fill="#26333a"/><circle cx="651" cy="896" r="8.4" fill="#e5484d"/><circle cx="651" cy="918" r="8.4" fill="#39d353"/>');
for (let i = 0; i < 4; i++) { const y = 1052 + i * 25, x = 560 + (i % 2) * 12; b.add('<rect x="' + x + '" y="' + y + '" width="172" height="22" rx="5" fill="' + (i % 2 ? '#77572f' : '#86643f') + '" stroke="#543e20" stroke-width="3"/>'); }
// ballast speckle across the apron (kept off the rails' shine)
{
let s = '';
for (let i = 0; i < 190; i++) {
const x = b.rr(6, 794), y = b.rr(806, 1190);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + b.rr(1.6, 5).toFixed(1) + '" ry="' + b.rr(1, 2.8).toFixed(1) + '" fill="' + (b.R() < 0.5 ? '#5d4630' : '#a5875f') + '" opacity="' + b.rr(0.2, 0.44).toFixed(2) + '"/>';
}
b.add(s);
}
b.grass(20, (x, y) => x > 220 && x < 580 && y > 400 && y < 830);
b.grain(570);
b.vignette();
return b.svg();
}

// ================================================================
// 651-660 · OLD TOWN GATE (L660) — the pet parade: three front-on
// dogs in bows marching down the high street, a cat in a trolley,
// a hamster in its ball, masts above the rooftops.
// ================================================================
function scene651() {
const b = new Scene(651660, 'a');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
b.sky('#ffedbe', '#f9c98e', '#f0a35e', 622, 192, 76, '#fff0c0');
b.add('<g stroke="#7a5a48" stroke-width="4.6" stroke-linecap="round"><path d="M120 470 L120 330"/><path d="M690 470 L690 318"/></g>');
b.add('<path d="M126 336 L126 428 L166 428 Z" fill="#fdf3da" opacity="0.95"/><path d="M696 324 L696 420 L740 420 Z" fill="#bfe3ea" opacity="0.95"/>');
b.add('<g fill="#7a4a63"><path d="M0 500 L0 392 L130 350 L260 392 L260 500 Z"/><path d="M540 500 L540 386 L672 342 L800 386 L800 500 Z"/><path d="M-6 398 L130 344 L266 398 L252 412 L130 366 L8 412 Z" fill="#5d3750"/><path d="M534 392 L672 336 L806 392 L792 406 L672 358 L548 406 Z" fill="#5d3750"/></g>');
for (const wx of [56, 160, 596, 716]) b.add('<rect x="' + wx + '" y="416" width="18" height="25" rx="3" fill="#ffe9ae" opacity="0.88"/>');
b.ground('#8a6a52', '#75543e', '#5d4030', ['#4e3823', '#8a6a42', '#a5875f', '#3d2c16'], 520);
b.cobbles(540, '#9a7c66', '#86644e', '#5d4030');
b.add(b.bunting(24, 486, 330, 452, 7, ['#e5484d', '#f5b82e', '#39d353', '#4aa3e0'], 34));
b.add(b.bunting(470, 452, 776, 486, 7, ['#e88bb0', '#f5b82e', '#4aa3e0', '#39d353'], 34));
// parade banner across the middle band (second attempt: the band
// between bunting and dogs was dead cobbles) — cream cloth, one
// big paw print, no lettering
b.add('<g><rect x="86" y="556" width="9" height="216" rx="4" fill="#5d3f1f"/><rect x="705" y="556" width="9" height="216" rx="4" fill="#5d3f1f"/><circle cx="90" cy="549" r="8.4" fill="#f5b82e"/><circle cx="709" cy="549" r="8.4" fill="#f5b82e"/><path d="M95 566 L705 566 L705 664 Q400 698 95 664 Z" fill="#fdf3da" stroke="#c9b088" stroke-width="4"/><path d="M95 566 L705 566" stroke="#e5484d" stroke-width="7"/><g fill="#c65a35"><ellipse cx="400" cy="626" rx="17.6" ry="15"/><circle cx="371" cy="605" r="8.2"/><circle cx="390" cy="594" r="8.8"/><circle cx="410" cy="594" r="8.8"/><circle cx="429" cy="605" r="8.2"/></g></g>');
// standing front-on dog helper (parade pose)
const dogF = (x, y, s, col, colD, bow) => {
let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
g += '<path d="M40 60 Q78 66 74 30 Q70 2 44 12 Q62 34 48 52 Z" fill="' + colD + '"/>';
for (const lx of [-31, -11, 11, 31]) g += '<rect x="' + (lx - 7) + '" y="34" width="14" height="58" rx="7" fill="' + col + '"/>';
for (const lx of [-31, -11, 11, 31]) g += '<ellipse cx="' + lx + '" cy="94" rx="10.4" ry="6.4" fill="' + col + '"/>';
g += '<ellipse cx="0" cy="6" rx="43" ry="50" fill="' + col + '"/>';
g += '<ellipse cx="0" cy="20" rx="26" ry="34" fill="#e8cf9e" opacity="0.85"/>';
g += '<ellipse cx="-38" cy="-52" rx="14" ry="33" fill="' + colD + '" transform="rotate(13 -38 -52)"/>';
g += '<ellipse cx="38" cy="-52" rx="14" ry="33" fill="' + colD + '" transform="rotate(-13 38 -52)"/>';
g += '<circle cx="0" cy="-58" r="34" fill="' + col + '"/>';
g += '<ellipse cx="0" cy="-44" rx="17" ry="13" fill="#e8cf9e"/>';
g += '<ellipse cx="0" cy="-49" rx="8" ry="6" fill="#3a2a20"/>';
g += '<path d="M0 -43 L0 -37 M0 -37 Q-5 -33 -10 -36 M0 -37 Q5 -33 10 -36" stroke="#3a2a20" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
g += '<circle cx="-13" cy="-65" r="3.4" fill="#26333a"/><circle cx="13" cy="-65" r="3.4" fill="#26333a"/>';
g += '<circle cx="-14.3" cy="-66.4" r="1.1" fill="#fff"/><circle cx="11.7" cy="-66.4" r="1.1" fill="#fff"/>';
g += '<path d="M-26 -26 Q0 -17 26 -26 L26 -15 Q0 -6 -26 -15 Z" fill="' + bow + '"/>';
g += '<path d="M0 -20 l-13 -8 l2 10 l-2 10 Z M0 -20 l13 -8 l-2 10 l2 10 Z" fill="' + bow + '"/>';
g += '<circle cx="0" cy="-20" r="4.6" fill="' + bow + '"/>';
g += '</g>';
return g;
};
b.add('<ellipse cx="212" cy="1018" rx="92" ry="15" fill="#2e1f14" opacity="0.26"/>');
b.add('<ellipse cx="400" cy="1058" rx="124" ry="18" fill="#2e1f14" opacity="0.3"/>');
b.add('<ellipse cx="592" cy="1008" rx="76" ry="13" fill="#2e1f14" opacity="0.26"/>');
b.add(dogF(212, 905, 1.05, '#a8b4ba', '#7d8a91', '#4aa3e0'));
b.add(dogF(592, 915, 0.85, '#5d4a38', '#453523', '#e88bb0'));
b.add(dogF(400, 920, 1.35, '#b5854e', '#96683a', '#e5484d'));
// cat in a trolley, right foreground (animal in a cart)
b.add('<g><rect x="636" y="1030" width="118" height="58" rx="10" fill="#e5484d"/><path d="M636 1044 L754 1044" stroke="#c23b41" stroke-width="5"/><circle cx="664" cy="1100" r="16" fill="#26333a"/><circle cx="728" cy="1100" r="16" fill="#26333a"/><path d="M754 1044 L786 1018" stroke="#5d3f1f" stroke-width="6" stroke-linecap="round"/></g>');
b.add('<g><ellipse cx="695" cy="1022" rx="27" ry="17" fill="#e8762a"/><circle cx="672" cy="1008" r="14.6" fill="#e8762a"/><path d="M661 998 L657 984 L669 992 Z" fill="#e8762a"/><path d="M682 997 L687 984 L692 994 Z" fill="#e8762a"/><circle cx="667" cy="1006" r="2.3" fill="#26333a"/><circle cx="678" cy="1006" r="2.3" fill="#26333a"/><ellipse cx="672" cy="1012" rx="4" ry="3" fill="#f7c6da"/><path d="M700 1026 Q716 1030 720 1018" fill="none" stroke="#e8762a" stroke-width="5.4" stroke-linecap="round"/></g>');
// hamster in its ball, left foreground
b.add('<g><circle cx="112" cy="1072" r="40" fill="#bfe3ea" opacity="0.45"/><circle cx="112" cy="1072" r="40" fill="none" stroke="#8fc3d4" stroke-width="3.4"/><ellipse cx="112" cy="1082" rx="19" ry="15" fill="#dcb154"/><circle cx="98" cy="1066" r="11" fill="#dcb154"/><circle cx="89" cy="1058" r="4.6" fill="#dcb154"/><circle cx="107" cy="1058" r="4.6" fill="#dcb154"/><circle cx="95" cy="1065" r="1.9" fill="#26333a"/><circle cx="102" cy="1065" r="1.9" fill="#26333a"/><ellipse cx="98" cy="1070" rx="3.4" ry="2.6" fill="#e88bb0"/><ellipse cx="126" cy="1078" rx="8" ry="6" fill="#e8c268"/><path d="M84 1046 A40 40 0 0 1 128 1036" stroke="#ffffff" stroke-width="5" fill="none" opacity="0.7" stroke-linecap="round"/></g>');
// confetti on the cobbles
{
const cols = ['#e5484d', '#f5b82e', '#39d353', '#4aa3e0', '#e88bb0'];
let s = '';
for (let i = 0; i < 56; i++) {
const x = b.rr(20, 780), y = b.rr(960, 1140);
s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + b.rr(7, 12).toFixed(0) + '" height="4" rx="2" fill="' + cols[(b.R() * 5) | 0] + '" opacity="0.7" transform="rotate(' + b.rr(0, 180).toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"/>';
}
b.add(s);
}
b.add(b.lampPost(52, 1080, 1.0, false) + b.lampPost(748, 1080, 1.0, false));
b.grain(380);
b.vignette();
return b.svg();
}

// ================================================================
// 661-670 · SPLITWORKS GATE (L670) — the arch bridge: one great
// stone arch over the river, scaffolding beneath it, a tram on
// the deck, swans below, and a picnic on the near bank.
// ================================================================
function scene661() {
const b = new Scene(661670, 'a');
const stone = b.lin('stone', [[0, '#b09a78'], [1, '#8a7350']], 0.2);
const water = b.lin('water', [[0, '#5ea8c9'], [1, '#35709c']]);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 628, 196, 80, '#ffedb8');
// far bank strip
b.add('<path d="M0 690 L0 620 Q400 590 800 620 L800 690 Z" fill="#7fae56"/>');
b.add(b.tree(96, 640, 0.6, '#5d9a44', '#7fb069'));
b.add(b.tree(706, 636, 0.56, '#5d9a44', '#7fb069'));
// river
b.add('<rect x="0" y="690" width="800" height="510" fill="' + water + '"/>');
{
let s = '';
for (let i = 0; i < 50; i++) {
const x = b.rr(10, 700), y = b.rr(720, 1080), w = b.rr(26, 86);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + y.toFixed(0) + '" stroke="#bfe3ea" stroke-width="' + b.rr(2, 4).toFixed(1) + '" opacity="' + b.rr(0.22, 0.5).toFixed(2) + '" stroke-linecap="round"/>';
}
b.add(s);
}
// through-arch backdrop — second attempt: without it the opening
// showed sky, then the green far bank, then river, stacked like a
// flag. A hazy distant-water panel behind the arch makes the
// opening read as looking through to more river.
b.add('<rect x="182" y="470" width="436" height="220" fill="#a8cede"/>');
b.add('<path d="M182 636 Q400 618 618 636 L618 690 L182 690 Z" fill="#5b96b5"/>');
b.add('<path d="M250 664 L330 664 M420 656 L520 656 M300 678 L380 678" stroke="#dff0f2" stroke-width="3.4" opacity="0.6" stroke-linecap="round"/>');
// THE BRIDGE: abutments + spandrel + one great arch
b.add('<path d="M-10 690 L-10 470 L810 470 L810 690 L618 690 A218 190 0 0 0 182 690 Z" fill="' + stone + '"/>');
for (let r = 0; r < 4; r++) b.add('<path d="M-10 ' + (520 + r * 42) + ' L810 ' + (520 + r * 42) + '" stroke="#6d573c" stroke-width="2.6" opacity="0.45"/>');
b.add('<path d="M182 690 A218 190 0 0 1 618 690" fill="none" stroke="#6d573c" stroke-width="10"/>');
b.add('<path d="M196 690 A204 176 0 0 1 604 690" fill="none" stroke="#c2a878" stroke-width="5" opacity="0.8"/>');
// voussoir ticks around the arch
for (let i = 0; i <= 12; i++) {
const a = Math.PI * (i / 12), x = 400 - Math.cos(a) * 218, y = 690 - Math.sin(a) * 190;
const x2 = 400 - Math.cos(a) * 200, y2 = 690 - Math.sin(a) * 174;
b.add('<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + x2.toFixed(0) + ' ' + y2.toFixed(0) + '" stroke="#6d573c" stroke-width="3.4"/>');
}
// deck + parapet + lamps
b.add('<rect x="-10" y="436" width="820" height="36" rx="6" fill="#c2a878" stroke="#6d573c" stroke-width="3.4"/>');
for (let x = 22; x < 800; x += 52) b.add('<rect x="' + x + '" y="420" width="9" height="18" rx="3" fill="#c2a878"/>');
b.add(b.lampPost(150, 436, 0.72, false) + b.lampPost(650, 436, 0.72, false));
// tram crossing the deck (small side view)
b.add('<g><path d="M330 372 Q330 342 362 340 L470 340 Q502 342 502 372 L502 420 L330 420 Z" fill="#14666b"/><path d="M330 372 Q330 342 362 340 L470 340 Q502 342 502 372 L502 386 L330 386 Z" fill="' + CREAM + '" opacity="0.94"/>');
for (let i = 0; i < 3; i++) b.add('<rect x="' + (348 + i * 40) + '" y="356" width="30" height="24" rx="6" fill="' + winG + '"/>');
b.add('<circle cx="368" cy="424" r="11" fill="#26333a"/><circle cx="464" cy="424" r="11" fill="#26333a"/><path d="M416 340 L438 314 M416 340 L398 316" stroke="#26333a" stroke-width="4" stroke-linecap="round"/></g>');
// scaffolding under the arch, right side
b.add('<g stroke="#77572f" stroke-width="7" opacity="0.92"><path d="M520 690 L520 880 M610 690 L610 880 M520 780 L610 780 M520 690 L610 880 M610 690 L520 880"/></g>');
b.add('<rect x="506" y="876" width="118" height="13" rx="5" fill="#77572f"/>');
// swans on the river (animals: simple faces)
const swan = (x, y, s, flip) => {
let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + (s * flip) + ' ' + s + ')">';
g += '<ellipse cx="0" cy="0" rx="42" ry="20" fill="#fdf6e3"/>';
g += '<path d="M-34 -6 Q-50 -20 -40 -32 Q-26 -22 -22 -6 Z" fill="#fdf6e3"/>';
g += '<path d="M26 -8 Q40 -34 30 -52" fill="none" stroke="#fdf6e3" stroke-width="11" stroke-linecap="round"/>';
g += '<circle cx="31" cy="-54" r="9.4" fill="#fdf6e3"/>';
g += '<path d="M38 -56 L52 -51 L38 -46 Z" fill="#f08a35"/>';
g += '<circle cx="33" cy="-56" r="1.9" fill="#26333a"/>';
g += '<path d="M-48 14 Q-24 22 8 20" stroke="#bfe3ea" stroke-width="3.2" fill="none" opacity="0.85"/>';
g += '</g>';
return g;
};
b.add(swan(268, 830, 1.0, 1));
b.add(swan(420, 886, 0.78, -1));
// near bank foreground + picnic (bakery borrow)
b.add('<path d="M0 1200 L0 1020 Q240 960 420 1200 Z" fill="#6d9a48"/>');
b.add('<path d="M800 1200 L800 1060 Q640 1010 520 1200 Z" fill="#688344"/>');
b.add('<g><path d="M96 1120 L252 1120 L272 1072 L76 1072 Z" fill="#fdf3da"/><path d="M96 1120 L252 1120 L272 1072 L76 1072 Z" fill="none" stroke="#c23b41" stroke-width="4"/>');
for (let x = 96; x < 260; x += 32) b.add('<path d="M' + x + ' 1074 L' + (x - 12) + ' 1118" stroke="#e5484d" stroke-width="7" opacity="0.65"/>');
b.add('<ellipse cx="150" cy="1066" rx="34" ry="12" fill="#a9743f"/><ellipse cx="140" cy="1058" rx="10" ry="13" fill="#e8c268"/><ellipse cx="162" cy="1057" rx="10" ry="14" fill="#dcb154"/><circle cx="216" cy="1062" r="13" fill="#e88bb0"/><path d="M206 1054 a13 10 0 0 1 20 0" fill="none" stroke="#b95f83" stroke-width="3.4"/></g>');
// stone flecks across the spandrel band + extra river sparkle
{
let s = '';
for (let i = 0; i < 240; i++) {
const x = b.rr(4, 796), y = b.rr(478, 684);
if (x > 190 && x < 610 && y > 520) continue;
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + b.rr(2, 5).toFixed(1) + '" ry="' + b.rr(1.2, 2.8).toFixed(1) + '" fill="' + (b.R() < 0.5 ? '#6d573c' : '#c9b088') + '" opacity="' + b.rr(0.2, 0.42).toFixed(2) + '"/>';
}
for (let i = 0; i < 36; i++) {
const x = b.rr(10, 700), y = b.rr(716, 1000), w = b.rr(20, 60);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + y.toFixed(0) + '" stroke="#bfe3ea" stroke-width="2.6" opacity="' + b.rr(0.2, 0.45).toFixed(2) + '" stroke-linecap="round"/>';
}
b.add(s);
}
b.grass(18, (x, y) => y < 1010);
b.grain(700);
b.vignette();
return b.svg();
}

// ================================================================
// 671-680 · OLD TOWN GATE (L680) — the kitten garden: scratching
// posts, yarn trails, a playpen arc, three kittens, and sail
// covers over the back fence from the block's marina half.
// ================================================================
function scene671() {
const b = new Scene(671680, 'a');
b.sky('#fff3cf', '#fbd9a0', '#f5b96e', 636, 190, 74, '#fff6d8');
// back fence + masts and sail covers behind it (marina borrow)
b.add('<g stroke="#7a5a48" stroke-width="4.6" stroke-linecap="round"><path d="M150 500 L150 350"/><path d="M660 500 L660 336"/></g>');
b.add('<path d="M156 356 L156 448 L196 448 Z" fill="#fdf3da" opacity="0.95"/><path d="M666 342 L666 442 L710 442 Z" fill="#bfe3ea" opacity="0.95"/>');
b.add('<g><rect x="86" y="452" width="150" height="52" rx="16" fill="#4aa3e0"/><rect x="580" y="446" width="160" height="54" rx="16" fill="#39a86b"/><path d="M86 470 L236 470 M580 464 L740 464" stroke="#2c6a8a" stroke-width="4" opacity="0.6"/></g>');
{
let s = '<g fill="#c9a06a">';
for (let x = 6; x < 800; x += 34) s += '<path d="M' + x + ' 560 L' + x + ' 492 L' + (x + 10) + ' 480 L' + (x + 20) + ' 492 L' + (x + 20) + ' 560 Z"/>';
s += '</g><rect x="0" y="516" width="800" height="8" fill="#a9824f"/><rect x="0" y="542" width="800" height="8" fill="#a9824f"/>';
b.add(s);
}
b.ground('#7d9a52', '#688344', '#55703a', ['#47632f', '#93b06a', '#a9c184', '#3d5527'], 580);
// sitting kitten helper (animal: face allowed)
const kitten = (x, y, s, col, colD, closed) => {
let g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">';
g += '<path d="M30 34 Q58 30 54 2 Q52 -16 36 -12 Q48 6 38 22 Z" fill="' + colD + '"/>';
g += '<ellipse cx="-20" cy="40" rx="15" ry="8" fill="' + col + '"/><ellipse cx="20" cy="40" rx="15" ry="8" fill="' + col + '"/>';
g += '<ellipse cx="0" cy="8" rx="27" ry="32" fill="' + col + '"/>';
g += '<ellipse cx="0" cy="16" rx="16" ry="21" fill="#ffffff" opacity="0.4"/>';
g += '<path d="M-24 -52 L-20 -76 L-4 -60 Z" fill="' + col + '"/><path d="M24 -52 L20 -76 L4 -60 Z" fill="' + col + '"/>';
g += '<path d="M-20 -58 L-18 -68 L-10 -60 Z" fill="#e88bb0"/><path d="M20 -58 L18 -68 L10 -60 Z" fill="#e88bb0"/>';
g += '<circle cx="0" cy="-42" r="24" fill="' + col + '"/>';
if (closed) {
g += '<path d="M-13 -44 Q-8 -40 -3 -44 M3 -44 Q8 -40 13 -44" stroke="#26333a" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
} else {
g += '<circle cx="-8.4" cy="-44" r="2.9" fill="#26333a"/><circle cx="8.4" cy="-44" r="2.9" fill="#26333a"/>';
g += '<circle cx="-9.4" cy="-45.2" r="1" fill="#fff"/><circle cx="7.4" cy="-45.2" r="1" fill="#fff"/>';
}
g += '<ellipse cx="0" cy="-35" rx="3.8" ry="2.8" fill="#e88bb0"/>';
g += '<path d="M-20 -32 L-34 -34 M-20 -27 L-33 -25 M20 -32 L34 -34 M20 -27 L33 -25" stroke="#cbb894" stroke-width="1.7" stroke-linecap="round"/>';
g += '</g>';
return g;
};
// scratching post with a kitten on top, left
b.add('<ellipse cx="196" cy="986" rx="86" ry="13" fill="#3d5527" opacity="0.3"/>');
b.add('<rect x="120" y="972" width="152" height="17" rx="8" fill="#a9743f"/>');
b.add('<rect x="182" y="742" width="28" height="236" rx="9" fill="#c9a06a"/>');
for (let y = 752; y < 966; y += 15) b.add('<path d="M182 ' + y + ' L210 ' + y + '" stroke="#a9824f" stroke-width="3.4"/>');
b.add('<rect x="146" y="716" width="100" height="17" rx="8" fill="#a9743f"/>');
b.add('<ellipse cx="196" cy="712" rx="52" ry="10" fill="#e88bb0" opacity="0.55"/>');
b.add(kitten(196, 664, 0.92, '#e8762a', '#c65f1e', false));
// playpen arc, centre foreground: low fence + cushion
b.add('<ellipse cx="430" cy="1058" rx="196" ry="52" fill="#688344"/>');
{
let s = '<g fill="#fdf3da" stroke="#cbb894" stroke-width="2.2">';
for (let i = 0; i < 13; i++) {
const a = Math.PI * (0.06 + i * 0.0735), x = 430 - Math.cos(a) * 196, y = 1058 - Math.sin(a) * 52;
s += '<path d="M' + x.toFixed(0) + ' ' + (y + 26) + ' L' + x.toFixed(0) + ' ' + (y - 16) + ' L' + (x + 8) + ' ' + (y - 23) + ' L' + (x + 16) + ' ' + (y - 16) + ' L' + (x + 16) + ' ' + (y + 26) + ' Z"/>';
}
b.add(s + '</g>');
}
b.add('<rect x="356" y="1030" width="148" height="34" rx="16" fill="#9a5bb0"/>');
b.add(kitten(430, 986, 1.0, '#5d6a70', '#47525a', true));
// yarn ball + trail to a playful kitten, right
b.add('<path d="M560 1096 Q620 1040 668 1052 Q716 1064 724 1010" fill="none" stroke="#e5484d" stroke-width="4.4"/>');
b.add('<g><circle cx="556" cy="1100" r="30" fill="#e5484d"/><path d="M530 1086 A30 30 0 0 1 582 1086 M528 1106 A30 30 0 0 0 584 1106 M540 1076 A30 30 0 0 1 548 1126" stroke="#c23b41" stroke-width="3.6" fill="none"/></g>');
b.add(kitten(724, 956, 0.96, '#e8e4f2', '#c9c2dd', false));
b.add('<ellipse cx="690" cy="1010" rx="17" ry="9" fill="#e8e4f2" transform="rotate(-24 690 1010)"/>');
// second yarn ball + toy fish on a string
b.add('<g><circle cx="252" cy="1112" r="22" fill="#4aa3e0"/><path d="M234 1100 A22 22 0 0 1 270 1100 M232 1118 A22 22 0 0 0 272 1118" stroke="#35709c" stroke-width="3" fill="none"/></g>');
b.add('<path d="M640 700 Q660 780 640 850" fill="none" stroke="#5d3f1f" stroke-width="3.4"/>');
b.add('<g transform="translate(640 866)"><path d="M-22 0 Q0 -14 22 0 Q0 14 -22 0 Z" fill="#f5b82e"/><path d="M22 0 L34 -9 L34 9 Z" fill="#e79a3c"/><circle cx="-12" cy="-2" r="2.4" fill="#26333a"/></g>');
// flowers + grass
{
let s = '';
const cols = ['#ffffff', '#f5b82e', '#e88bb0', '#c39bd8'];
for (let i = 0; i < 100; i++) {
const x = b.rr(14, 786), y = b.rr(600, 1184);
if (x > 320 && x < 560 && y > 940 && y < 1130) continue;
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(2, 3.6).toFixed(1) + '" fill="' + cols[(b.R() * 4) | 0] + '" opacity="0.85"/>';
}
b.add(s);
}
b.grass(26, (x, y) => x > 320 && x < 560 && y > 940 && y < 1130);
b.grain(400);
b.vignette();
return b.svg();
}

// ================================================================
// 681-690 · SPLITWORKS GATE (L690) — cable-stay at dusk: one tall
// pylon, a fan of cables, a lit tram crossing, lamp reflections
// shimmering on the river below.
// ================================================================
function scene681() {
const b = new Scene(681690, 'a');
const winG = b.lin('win', [[0, '#ffedb8'], [1, '#f5a83e']]);
b.duskSky('#3c2a5e', '#63386b', '#9a4a63', 168, 140);
// far shore silhouette
b.add('<path d="M0 700 L0 640 Q200 612 420 634 Q640 654 800 628 L800 700 Z" fill="#2c1e42"/>');
b.add('<g fill="#241832"><rect x="60" y="596" width="52" height="52"/><rect x="660" y="588" width="64" height="60"/><path d="M52 598 L86 572 L120 598 Z"/><path d="M652 590 L692 562 L732 590 Z"/></g>');
b.add('<rect x="80" y="612" width="11" height="14" rx="2" fill="#ffd98a" opacity="0.85"/><rect x="684" y="604" width="11" height="14" rx="2" fill="#ffd98a" opacity="0.85"/>');
// river
b.add('<rect x="0" y="700" width="800" height="500" fill="#2e3a63"/>');
b.add('<rect x="0" y="700" width="800" height="500" fill="url(#aWaterD)"/>');
b.defs('<linearGradient id="aWaterD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a7d"/><stop offset="1" stop-color="#232038"/></linearGradient>');
// moon path on the water
{
let s = '';
for (let i = 0; i < 26; i++) {
const y = 730 + i * 17, w = b.rr(14, 54) * (1 + i * 0.05), x = 168 - w / 2 + b.rr(-9, 9);
s += '<path d="M' + x.toFixed(0) + ' ' + y + ' L' + (x + w).toFixed(0) + ' ' + y + '" stroke="#fdf3cf" stroke-width="3" opacity="' + (0.4 - i * 0.011).toFixed(2) + '" stroke-linecap="round"/>';
}
b.add(s);
}
// PYLON hero, centre
b.add('<path d="M362 726 L374 268 Q380 246 386 268 L398 726 Z" fill="#8a7a96"/>');
b.add('<path d="M362 726 L374 268 Q380 246 386 268 L398 726 Z" fill="none" stroke="#574a66" stroke-width="3.6"/>');
b.add('<circle cx="380" cy="252" r="17" fill="#ffd98a" opacity="0.35"/>');
b.add('<circle cx="380" cy="252" r="8" fill="#ffedb8"/>');
b.add('<rect x="352" y="700" width="56" height="30" rx="6" fill="#574a66"/>');
// fan cables
{
let s = '<g stroke="#d9c8e8" stroke-width="2.8" opacity="0.8">';
for (const dx of [36, 108, 180, 252, 318]) s += '<path d="M378 300 L' + dx + ' 688"/>';
for (const dx of [442, 508, 580, 652, 724]) s += '<path d="M382 300 L' + dx + ' 688"/>';
for (const dx of [70, 160, 250]) s += '<path d="M378 380 L' + dx + ' 688"/>';
for (const dx of [510, 600, 690]) s += '<path d="M382 380 L' + dx + ' 688"/>';
s += '</g>';
b.add(s);
}
// DECK + parapet lamps
b.add('<rect x="0" y="688" width="800" height="26" rx="5" fill="#6b5a78"/>');
b.add('<rect x="0" y="676" width="800" height="12" fill="#574a66"/>');
for (let x = 30; x < 800; x += 62) {
b.add('<circle cx="' + x + '" cy="662" r="9" fill="#ffd98a" opacity="0.3"/><circle cx="' + x + '" cy="662" r="4.2" fill="#ffedb8"/>');
b.add('<path d="M' + x + ' 700 L' + x + ' ' + b.rr(760, 830).toFixed(0) + '" stroke="#ffd98a" stroke-width="3" opacity="0.16" stroke-linecap="round"/>');
}
// lit tram crossing, right of the pylon
b.add('<g><path d="M486 606 Q486 572 518 570 L640 570 Q672 572 672 606 L672 662 L486 662 Z" fill="#175f66"/>');
b.add('<path d="M486 606 Q486 572 518 570 L640 570 Q672 572 672 606 L672 620 L486 620 Z" fill="#e8cf9e" opacity="0.92"/>');
for (let i = 0; i < 3; i++) b.add('<rect x="' + (504 + i * 42) + '" y="584" width="32" height="26" rx="6" fill="' + winG + '"/>');
b.add('<circle cx="530" cy="668" r="10" fill="#1e2427"/><circle cx="628" cy="668" r="10" fill="#1e2427"/>');
b.add('<path d="M560 570 L584 542 M590 570 L574 544" stroke="#d9c8e8" stroke-width="3" stroke-linecap="round"/></g>');
// small boat with a lantern passing under the bridge
b.add('<g><path d="M120 940 L236 940 L214 968 L142 968 Z" fill="#4a3418"/><rect x="160" y="916" width="36" height="24" rx="5" fill="#5d4030"/><circle cx="252" cy="922" r="12" fill="#ffd98a" opacity="0.3"/><rect x="246" y="910" width="12" height="17" rx="4" fill="#26333a"/><circle cx="252" cy="918" r="4.4" fill="#ffedb8"/><path d="M108 986 Q178 974 248 986" stroke="#8fa8d8" stroke-width="3.4" fill="none" opacity="0.5"/></g>');
// near banks: dark wedges with one lit lamp each
b.add('<path d="M0 1200 L0 1010 Q130 1050 190 1200 Z" fill="#241832"/>');
b.add('<path d="M800 1200 L800 1030 Q680 1064 610 1200 Z" fill="#241832"/>');
b.add(b.lampPost(86, 1096, 1.0, true));
b.add(b.lampPost(716, 1112, 1.0, true));
// extra stars + water shimmer speckle (dusk scenes carry no stone field)
{
let s = '';
for (let i = 0; i < 64; i++) {
const x = b.rr(12, 788), y = b.rr(14, 400);
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(1.2, 3).toFixed(1) + '" fill="#fff6d8" opacity="' + b.rr(0.3, 0.85).toFixed(2) + '"/>';
}
for (let i = 0; i < 230; i++) {
const x = b.rr(8, 792), y = b.rr(716, 1190), w = b.rr(8, 34);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + y.toFixed(0) + '" stroke="' + (b.R() < 0.6 ? '#8fa8d8' : '#c8b8e8') + '" stroke-width="' + b.rr(1.6, 3).toFixed(1) + '" opacity="' + b.rr(0.14, 0.34).toFixed(2) + '" stroke-linecap="round"/>';
}
b.add(s);
}
b.grain(600);
b.vignette();
return b.svg();
}

// ================================================================
// 691-700 · OLD TOWN GATE (L700) — the grand pet corner: the
// wave's widest pet shop, a goldfish-bowl fountain as the hero,
// and the whole menagerie gathered round it under festoon lights.
// ================================================================
function scene691() {
const b = new Scene(691700, 'a');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5a83e']]);
const glass = b.lin('glass', [[0, '#cfeef7'], [1, '#7fc4dd']]);
b.sky('#ffe3ae', '#f7b978', '#e88a4e', 648, 186, 72, '#ffedb8');
b.add('<g stroke="#7a5a48" stroke-width="4.6" stroke-linecap="round"><path d="M96 470 L96 322"/><path d="M712 470 L712 330"/></g>');
b.add('<path d="M102 328 L102 420 L142 420 Z" fill="#fdf3da" opacity="0.95"/><path d="M718 336 L718 424 L758 424 Z" fill="#f7c6da" opacity="0.95"/>');
b.ground('#8a6a52', '#75543e', '#5d4030', ['#4e3823', '#8a6a42', '#a5875f', '#3d2c16'], 540);
b.cobbles(660, '#9a7c66', '#86644e', '#5d4030');
// GRAND PET SHOP
b.add('<ellipse cx="400" cy="906" rx="330" ry="24" fill="#2e1f14" opacity="0.28"/>');
b.bricks(84, 486, 632, 404, 26, 14, ['#a55a78', '#b4688a', '#9a4f6e', '#bb7694'], '#5d2f42');
b.add('<path d="M54 498 L400 366 L746 498 L712 524 L400 402 L88 524 Z" fill="' + PLUM + '" stroke="' + PLUM_D + '" stroke-width="5" stroke-linejoin="round"/>');
b.add('<rect x="384" y="352" width="32" height="36" rx="5" fill="#8a4a5e"/><rect x="379" y="344" width="42" height="12" rx="4" fill="#5d2f42"/>');
// big paw disc at the gable
b.add('<circle cx="400" cy="470" r="30" fill="#fdf3da" stroke="#c06f1d" stroke-width="5"/>');
b.add('<g fill="#b4688a"><ellipse cx="400" cy="478" rx="10.8" ry="9"/><circle cx="383" cy="463" r="5"/><circle cx="394" cy="456" r="5"/><circle cx="406" cy="456" r="5"/><circle cx="417" cy="463" r="5"/></g>');
// two windows: pet silhouettes inside (doghouse, bowls, jars)
for (const wx of [116, 518]) {
b.add('<rect x="' + wx + '" y="600" width="166" height="196" rx="13" fill="' + winG + '" stroke="#5d2f42" stroke-width="6"/>');
b.add('<path d="M' + wx + ' 698 L' + (wx + 166) + ' 698" stroke="#5d2f42" stroke-width="5" opacity="0.8"/>');
}
b.add('<g fill="#7a4a3a"><path d="M150 664 L150 630 L186 606 L222 630 L222 664 Z"/><path d="M168 664 L168 642 A18 16 0 0 1 204 642 L204 664 Z" fill="#46300f"/><path d="M238 656 a22 12 0 0 0 44 0 Z" fill="#4aa3e0"/></g>');
b.add('<g><rect x="548" y="630" width="30" height="42" rx="7" fill="#e88bb0"/><rect x="588" y="622" width="28" height="50" rx="7" fill="#f5b82e"/><rect x="626" y="634" width="32" height="38" rx="7" fill="#39a86b"/><path d="M536 700 a24 13 0 0 0 48 0 Z" fill="#e5484d"/><path d="M606 700 a24 13 0 0 0 48 0 Z" fill="#4aa3e0"/></g>');
// centre door + awning
b.add('<path d="M352 890 L352 640 A48 44 0 0 1 448 640 L448 890 Z" fill="' + TEAL + '" stroke="#0d4a50" stroke-width="6"/>');
b.add('<path d="M330 618 L470 618 L448 566 L352 566 Z" fill="#39a86b"/>');
for (let i = 0; i < 5; i++) b.add('<path d="M' + (346 + i * 26) + ' 568 L' + (354 + i * 26) + ' 616" stroke="#fdf3da" stroke-width="11" opacity="0.9"/>');
b.add('<circle cx="434" cy="782" r="5.4" fill="#f6cd7d"/>');
// festoon lights across the front
for (const y0 of [540]) {
let s = '<path d="M96 ' + y0 + ' Q400 ' + (y0 + 74) + ' 704 ' + y0 + '" fill="none" stroke="#5d3f1f" stroke-width="3"/>';
for (let i = 1; i <= 13; i++) {
const t = i / 14, mt = 1 - t;
const x = mt * mt * 96 + 2 * mt * t * 400 + t * t * 704;
const y = mt * mt * y0 + 2 * mt * t * (y0 + 74) + t * t * y0;
s += '<circle cx="' + x.toFixed(0) + '" cy="' + (y + 10) + '" r="10" fill="#ffd98a" opacity="0.3"/><circle cx="' + x.toFixed(0) + '" cy="' + (y + 10) + '" r="4.6" fill="#ffedb8"/>';
}
b.add(s);
}
// THE GOLDFISH-BOWL FOUNTAIN, centre foreground
b.add('<ellipse cx="400" cy="1130" rx="196" ry="20" fill="#2e1f14" opacity="0.3"/>');
b.add('<path d="M330 1130 L470 1130 L448 1064 L352 1064 Z" fill="#8a7350"/>');
b.add('<rect x="316" y="1128" width="168" height="16" rx="6" fill="#6d573c"/>');
b.add('<path d="M368 1064 L432 1064 L424 1006 L376 1006 Z" fill="#9a8262"/>');
// the bowl: glass sphere-ish bowl with water, fish, bubbles
b.add('<circle cx="400" cy="906" r="118" fill="' + glass + '" opacity="0.5"/>');
b.add('<path d="M290 878 A118 118 0 0 0 510 878 Z" fill="#4aa3c9" opacity="0.75"/>');
b.add('<ellipse cx="400" cy="878" rx="110" ry="15" fill="#7fc4dd"/>');
// goldfish (animal: face allowed) + tail + fin
b.add('<g><path d="M448 916 Q486 896 480 872 Q462 884 452 892 Q466 906 452 928 Q472 930 484 944 Q488 918 448 916 Z" fill="#f08a35"/><ellipse cx="404" cy="916" rx="52" ry="34" fill="#f08a35"/><ellipse cx="392" cy="906" rx="26" ry="17" fill="#ffb37a" opacity="0.8"/><path d="M396 884 Q408 866 424 878 Q410 886 408 896 Z" fill="#e8762a"/><circle cx="368" cy="908" r="5" fill="#26333a"/><circle cx="366.6" cy="906.6" r="1.7" fill="#fff"/><path d="M352 922 Q358 928 366 924" stroke="#c65f1e" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M402 934 Q414 948 402 956 Q392 946 402 934" fill="#e8762a" opacity="0.85"/></g>');
for (const bb of [[452, 862, 5.4], [466, 838, 4], [440, 830, 3.2], [356, 850, 3.6]]) b.add('<circle cx="' + bb[0] + '" cy="' + bb[1] + '" r="' + bb[2] + '" fill="#ffffff" opacity="0.75"/>');
b.add('<path d="M282 906 A118 118 0 0 1 400 788" fill="none" stroke="#ffffff" stroke-width="7" opacity="0.55" stroke-linecap="round"/>');
b.add('<ellipse cx="400" cy="1024" rx="126" ry="13" fill="#7fc4dd" opacity="0.5"/>');
// the menagerie: sitting dog left, kitten right, rabbit front-left
b.add('<g transform="translate(168 1030) scale(0.6)">');
b.add('<ellipse cx="-46" cy="72" rx="25" ry="36" fill="#a9743f"/><ellipse cx="46" cy="72" rx="25" ry="36" fill="#a9743f"/>');
b.add('<ellipse cx="0" cy="34" rx="46" ry="58" fill="#b5854e"/><ellipse cx="0" cy="48" rx="27" ry="38" fill="#e8cf9e"/>');
b.add('<rect x="-27" y="52" width="15" height="52" rx="7.5" fill="#b5854e"/><rect x="12" y="52" width="15" height="52" rx="7.5" fill="#b5854e"/>');
b.add('<ellipse cx="-42" cy="-44" rx="15" ry="36" fill="#96683a" transform="rotate(14 -42 -44)"/>');
b.add('<ellipse cx="42" cy="-44" rx="15" ry="36" fill="#96683a" transform="rotate(-14 42 -44)"/>');
b.add('<circle cx="0" cy="-52" r="37" fill="#b5854e"/>');
b.add('<ellipse cx="0" cy="-38" rx="18" ry="14" fill="#e8cf9e"/><ellipse cx="0" cy="-44" rx="8.4" ry="6.4" fill="#3a2a20"/>');
b.add('<circle cx="-14" cy="-60" r="3.6" fill="#26333a"/><circle cx="14" cy="-60" r="3.6" fill="#26333a"/>');
b.add('<path d="M-30 -22 Q0 -12 30 -22 L30 -10 Q0 0 -30 -10 Z" fill="#39a86b"/>');
b.add('</g>');
b.add('<g transform="translate(640 1010) scale(0.88)">');
b.add('<path d="M30 34 Q58 30 54 2 Q52 -16 36 -12 Q48 6 38 22 Z" fill="#c65f1e"/>');
b.add('<ellipse cx="-20" cy="40" rx="15" ry="8" fill="#e8762a"/><ellipse cx="20" cy="40" rx="15" ry="8" fill="#e8762a"/>');
b.add('<ellipse cx="0" cy="8" rx="27" ry="32" fill="#e8762a"/>');
b.add('<path d="M-24 -52 L-20 -76 L-4 -60 Z" fill="#e8762a"/><path d="M24 -52 L20 -76 L4 -60 Z" fill="#e8762a"/>');
b.add('<path d="M-20 -58 L-18 -68 L-10 -60 Z" fill="#e88bb0"/><path d="M20 -58 L18 -68 L10 -60 Z" fill="#e88bb0"/>');
b.add('<circle cx="0" cy="-42" r="24" fill="#e8762a"/>');
b.add('<circle cx="-8.4" cy="-44" r="2.9" fill="#26333a"/><circle cx="8.4" cy="-44" r="2.9" fill="#26333a"/>');
b.add('<ellipse cx="0" cy="-35" rx="3.8" ry="2.8" fill="#e88bb0"/>');
b.add('<path d="M-20 -32 L-34 -34 M-20 -27 L-33 -25 M20 -32 L34 -34 M20 -27 L33 -25" stroke="#cbb894" stroke-width="1.7" stroke-linecap="round"/>');
b.add('</g>');
b.add('<g transform="translate(268 1108) scale(0.8)"><ellipse cx="0" cy="0" rx="26" ry="19" fill="#e8e4f2"/><ellipse cx="-14" cy="-24" rx="6.4" ry="21" fill="#e8e4f2" transform="rotate(-9 -14 -24)"/><ellipse cx="2" cy="-26" rx="6.4" ry="22" fill="#e8e4f2" transform="rotate(5 2 -26)"/><ellipse cx="-14" cy="-25" rx="3" ry="13" fill="#e88bb0" transform="rotate(-9 -14 -25)"/><ellipse cx="2" cy="-27" rx="3" ry="13" fill="#e88bb0" transform="rotate(5 2 -27)"/><circle cx="-4" cy="-8" r="14.6" fill="#f2effa"/><circle cx="-9" cy="-10" r="2.1" fill="#26333a"/><ellipse cx="-5" cy="-5" rx="3.2" ry="2.4" fill="#e88bb0"/><circle cx="24" cy="4" r="7.4" fill="#f2effa"/></g>');
// bowls + confetti at the fountain base
b.add('<path d="M520 1120 a22 12 0 0 0 44 0 Z" fill="#e5484d"/><path d="M226 1140 a20 11 0 0 0 40 0 Z" fill="#4aa3e0"/>');
{
const cols = ['#e5484d', '#f5b82e', '#39d353', '#4aa3e0', '#e88bb0'];
let s = '';
for (let i = 0; i < 44; i++) {
const x = b.rr(20, 780), y = b.rr(940, 1160);
if (x > 270 && x < 530 && y > 960) continue;
s += '<rect x="' + x.toFixed(0) + '" y="' + y.toFixed(0) + '" width="' + b.rr(7, 12).toFixed(0) + '" height="4" rx="2" fill="' + cols[(b.R() * 5) | 0] + '" opacity="0.7" transform="rotate(' + b.rr(0, 180).toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')"/>';
}
b.add(s);
}
b.grain(400);
b.vignette();
return b.svg();
}
M['mural-501-510']=scene501().svg;
M['mural-511-520']=scene511().svg;
M['mural-521-530']=scene521().svg;
M['mural-531-540']=scene531().svg;
M['mural-541-550']=scene541().svg;
M['mural-551-560']=scene551().svg;
M['mural-561-570']=scene561().svg;
M['mural-571-580']=scene571().svg;
M['mural-581-590']=scene581().svg;
M['mural-591-600']=scene591().svg;
M['mural-601-610']=scene601().svg;
M['mural-611-620']=scene611().svg;
M['mural-621-630']=scene621().svg;
M['mural-631-640']=scene631().svg;
M['mural-641-650']=scene641().svg;
M['mural-651-660']=scene651().svg;
M['mural-661-670']=scene661().svg;
M['mural-671-680']=scene671().svg;
M['mural-681-690']=scene681().svg;
M['mural-691-700']=scene691().svg;
})();
(function(){
// ---------- shared helpers (same machinery family as designs-mural.js) ----------
function rng(seed) { let t = seed >>> 0; return () => { t = (t * 1664525 + 1013904223) >>> 0; return t / 4294967296; }; }
function polar(cx, cy, r, a) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
function gearD(cx, cy, rTip, rRoot, teeth, rot) {
const pitch = Math.PI * 2 / teeth;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let d = '';
for (let deg = 0; deg < 360; deg += 1) {
const th = deg * Math.PI / 180 + (rot || 0), ph = ((th % pitch) + pitch) % pitch / pitch;
const dist = Math.abs(ph - 0.5) * 2;
const r = rRoot + (rTip - rRoot) * (1 - sstep(0.34, 0.58, dist));
const p = polar(cx, cy, r, th - Math.PI / 2);
d += (deg === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
}
return d + 'Z';
}

// Scene builder: collects defs + body, seeded rng per scene.
function Scene(seed, p) {
this.R = rng(seed); this.p = p; this.S = ''; this.DEFS = '';
const b = this; this.rr = (a, c) => a + b.R() * (c - a);
}
Scene.prototype.add = function (s) { this.S += s; };
Scene.prototype.defs = function (s) { this.DEFS += s; };
Scene.prototype.lin = function (id, stops, x2, y2) {
this.defs('<linearGradient id="' + this.p + id + '" x1="0" y1="0" x2="' + (x2 || 0) + '" y2="' + (y2 === undefined ? 1 : y2) + '">' +
stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>').join('') + '</linearGradient>');
return 'url(#' + this.p + id + ')';
};
Scene.prototype.rad = function (id, stops) {
this.defs('<radialGradient id="' + this.p + id + '" cx="0.5" cy="0.5" r="0.5">' +
stops.map(s => '<stop offset="' + s[0] + '" stop-color="' + s[1] + '" stop-opacity="' + s[2] + '"/>').join('') + '</radialGradient>');
return 'url(#' + this.p + id + ')';
};
// sky band (deliberately calm top ~38%; payoff lives below y=430)
Scene.prototype.sky = function (top, mid, bot, sunX, sunY, sunR, sunCol) {
const g = this.lin('sky', [[0, top], [0.55, mid], [1, bot]]);
this.add('<rect x="0" y="0" width="800" height="480" fill="' + g + '"/>');
const glow = this.rad('sunG', [[0, '#fff3cf', 0.85], [1, '#fff3cf', 0]]);
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + (sunR * 1.55) + '" fill="' + glow + '"/>');
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + sunR + '" fill="' + sunCol + '"/>');
this.add('<circle cx="' + sunX + '" cy="' + sunY + '" r="' + (sunR * 0.8) + '" fill="#fff6d8" opacity="0.65"/>');
const cloud = (cx, cy, sc, op) => {
let s = '<g fill="#fff3d0" opacity="' + op + '">';
const puffs = [[-70, 6, 42], [-34, -12, 52], [14, -16, 58], [58, -2, 44], [88, 10, 30], [-2, 10, 62]];
for (const q of puffs) s += '<ellipse cx="' + (cx + q[0] * sc) + '" cy="' + (cy + q[1] * sc) + '" rx="' + q[2] * sc + '" ry="' + (q[2] * 0.52 * sc) + '"/>';
s += '<rect x="' + (cx - 105 * sc) + '" y="' + cy + '" width="' + 210 * sc + '" height="' + 14 * sc + '" rx="' + 7 * sc + '"/></g>';
this.add(s);
};
cloud(140, 120, 0.8, 0.8); cloud(650, 88, 0.62, 0.75); cloud(690, 200, 0.48, 0.6); cloud(100, 250, 0.52, 0.55);
const bird = (x, y, sc, op) => '<path d="M' + (x - 13 * sc) + ' ' + y + ' Q' + (x - 5 * sc) + ' ' + (y - 9 * sc) + ' ' + x + ' ' + y +
' Q' + (x + 5 * sc) + ' ' + (y - 9 * sc) + ' ' + (x + 13 * sc) + ' ' + y + '" fill="none" stroke="#7a4d16" stroke-width="' + (3 * sc) + '" stroke-linecap="round" opacity="' + op + '"/>';
this.add(bird(170, 165, 1, 0.5) + bird(215, 138, 0.7, 0.42) + bird(610, 150, 0.85, 0.48) + bird(655, 122, 0.6, 0.38));
};
// dusk/night sky: gradient, moon, stars, one calm cloud band
Scene.prototype.duskSky = function (top, mid, bot, moonX, moonY) {
const g = this.lin('sky', [[0, top], [0.55, mid], [1, bot]]);
this.add('<rect x="0" y="0" width="800" height="480" fill="' + g + '"/>');
const glow = this.rad('moonG', [[0, '#fdf6d8', 0.5], [1, '#fdf6d8', 0]]);
this.add('<circle cx="' + moonX + '" cy="' + moonY + '" r="105" fill="' + glow + '"/>');
this.add('<circle cx="' + moonX + '" cy="' + moonY + '" r="52" fill="#fdf3cf"/>');
this.add('<circle cx="' + (moonX - 20) + '" cy="' + (moonY - 10) + '" r="9" fill="#e8d9ae" opacity="0.7"/>');
this.add('<circle cx="' + (moonX + 14) + '" cy="' + (moonY + 16) + '" r="6.5" fill="#e8d9ae" opacity="0.6"/>');
let s = '';
for (let i = 0; i < 70; i++) {
const x = this.rr(14, 786), y = this.rr(16, 380), r = this.rr(1.4, 3.4);
s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + r.toFixed(1) + '" fill="#fff6d8" opacity="' + this.rr(0.35, 0.9).toFixed(2) + '"/>';
if (i % 9 === 0) s += '<path d="M' + x.toFixed(0) + ' ' + (y - 7) + ' L' + x.toFixed(0) + ' ' + (y + 7) + ' M' + (x - 7) + ' ' + y + ' L' + (x + 7) + ' ' + y + '" stroke="#fff6d8" stroke-width="1.6" opacity="0.5"/>';
}
this.add(s);
this.add('<g fill="#e9d9f2" opacity="0.35"><ellipse cx="150" cy="300" rx="120" ry="20"/><ellipse cx="640" cy="250" rx="140" ry="22"/></g>');
};
// ground base + shading patches + dense stone speckle (texture richness)
Scene.prototype.ground = function (top, mid, bot, speckleCols, nStones) {
const g = this.lin('gnd', [[0, top], [0.4, mid], [1, bot]]);
this.add('<rect x="0" y="452" width="800" height="748" fill="' + g + '"/>');
for (let i = 0; i < 24; i++) {
this.add('<ellipse cx="' + this.rr(20, 780).toFixed(0) + '" cy="' + this.rr(500, 1180).toFixed(0) + '" rx="' + this.rr(40, 130).toFixed(0) + '" ry="' + this.rr(10, 30).toFixed(0) + '" fill="#3d2c16" opacity="' + this.rr(0.04, 0.11).toFixed(2) + '"/>');
}
let s = '';
const n = nStones || 820;
for (let i = 0; i < n; i++) {
const y = 490 + Math.pow(this.R(), 0.8) * 700, x = this.rr(8, 792);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + this.rr(1.6, 5.2).toFixed(1) + '" ry="' + this.rr(1, 3).toFixed(1) + '" fill="' + speckleCols[(this.R() * speckleCols.length) | 0] + '" opacity="' + this.rr(0.22, 0.48).toFixed(2) + '"/>';
}
this.add(s);
};
// cobblestone field for Old Town scenes (drawn over ground base)
Scene.prototype.cobbles = function (y0, colA, colB, ink) {
let s = '';
let row = 0;
for (let y = y0; y < 1196; y += 33, row++) {
const off = (row % 2) * 30;
for (let x = -20 + off; x < 820; x += 59) {
const w = this.rr(24, 30), h = this.rr(9, 12.5);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + w.toFixed(1) + '" ry="' + h.toFixed(1) + '" fill="' + (this.R() < 0.5 ? colA : colB) + '" stroke="' + ink + '" stroke-width="1.6" opacity="0.9"/>';
}
}
this.add(s);
};
// perspective track pair converging to VP
Scene.prototype.track = function (bx, hw, n, vp, rail, tie, tieTop) {
const VP = vp || [400, 474];
let g = '';
g += '<path d="M' + (bx - hw * 1.62) + ' 1200 L' + (VP[0] - 13) + ' ' + VP[1] + ' L' + (VP[0] + 13) + ' ' + VP[1] + ' L' + (bx + hw * 1.62) + ' 1200 Z" fill="#7d6242" opacity="0.85"/>';
for (let i = 0; i < n; i++) {
const t = Math.pow(i / n, 1.32), y = 1200 - (1200 - VP[1]) * t;
const x = bx + (VP[0] - bx) * t, halfW = hw * (1 - t) + 3, hgt = Math.max(2.4, 15 * (1 - t) + 2), w = halfW * 1.52;
g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + hgt.toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="' + tie + '"/>';
g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + (hgt * 0.38).toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="' + tieTop + '" opacity="0.8"/>';
}
for (const sgn of [-1, 1]) {
const bxr = bx + sgn * hw, vxr = VP[0] + sgn * 5, wBot = 8.5, wTop = 1.6;
g += '<path d="M' + (bxr - wBot / 2) + ' 1200 L' + (bxr + wBot / 2) + ' 1200 L' + (vxr + wTop / 2) + ' ' + VP[1] + ' L' + (vxr - wTop / 2) + ' ' + VP[1] + ' Z" fill="' + rail + '"/>';
g += '<path d="M' + (bxr - wBot * 0.22) + ' 1200 L' + (bxr + wBot * 0.1) + ' 1200 L' + (vxr + wTop * 0.1) + ' ' + VP[1] + ' L' + (vxr - wTop * 0.22) + ' ' + VP[1] + ' Z" fill="#d7e3e8" opacity="0.8"/>';
}
this.add(g);
};
// brick wall with per-brick variation (architecture texture)
Scene.prototype.bricks = function (x, y, w, h, bh, cols, palette, ink) {
let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + palette[0] + '"/>';
const rows = Math.floor(h / bh), bw = w / cols;
for (let r = 0; r < rows; r++) {
const off = (r % 2) * bw * 0.5;
for (let c = -1; c < cols + 1; c++) {
const bx = x + c * bw + off; if (bx + bw < x || bx > x + w) continue;
s += '<rect x="' + bx.toFixed(1) + '" y="' + (y + r * bh + 1.4) + '" width="' + (bw - 2.6).toFixed(1) + '" height="' + (bh - 2.8).toFixed(1) + '" rx="2" fill="' + palette[(this.R() * palette.length) | 0] + '" opacity="0.92"/>';
}
}
s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + ink + '" stroke-width="4"/>';
this.add(s);
};
Scene.prototype.grass = function (n, avoid) {
let s = '<g stroke="#3e7d4c" stroke-linecap="round" fill="none">';
let placed = 0, guard = 0;
while (placed < n && guard++ < n * 8) {
const x = this.rr(16, 784), y = this.rr(540, 1180);
if (avoid && avoid(x, y)) continue;
const sc = this.rr(0.7, 1.25);
for (let b = -2; b <= 2; b++) s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' Q' + (x + b * 5 * sc).toFixed(0) + ' ' + (y - 9 * sc).toFixed(0) + ' ' + (x + b * 8.5 * sc).toFixed(0) + ' ' + (y - 15 * sc).toFixed(0) + '" stroke-width="' + (2.6 * sc).toFixed(1) + '" opacity="0.8"/>';
placed++;
}
this.add(s + '</g>');
};
// fine micro-texture over the ground plane (stone flecks + worn flecks)
Scene.prototype.grain = function (n) {
const cols = ['#5d4630', '#a5875f', '#c2a878', '#4e3823', '#8a6a42'];
let s = '';
for (let i = 0; i < n; i++) {
const y = 470 + Math.pow(this.R(), 0.75) * 720, x = this.rr(6, 794);
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + this.rr(1.4, 4.6).toFixed(1) + '" ry="' + this.rr(0.9, 2.6).toFixed(1) + '" fill="' + cols[(this.R() * cols.length) | 0] + '" opacity="' + this.rr(0.18, 0.4).toFixed(2) + '"/>';
}
for (let i = 0; i < Math.floor(n / 2); i++) {
const x = this.rr(10, 780), y = this.rr(500, 1180), a = this.rr(0, 3.14), l = this.rr(8, 26);
s += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + (x + Math.cos(a) * l).toFixed(0) + ' ' + (y + Math.sin(a) * l).toFixed(0) + '" stroke="#3d2c16" stroke-width="1.6" opacity="0.16"/>';
}
this.add(s);
};
Scene.prototype.vignette = function () {
const v = this.rad('vig', [[0.62, '#3c2208', 0], [1, '#3c2208', 0.16]]);
this.add('<rect x="0" y="0" width="800" height="1200" fill="' + v + '"/>');
};
Scene.prototype.svg = function () {
const out = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>' + this.DEFS + '</defs>' + this.S + '</svg>';
return { svg: out, elements: (out.match(/<(path|circle|ellipse|rect|line|polyline|polygon)\b/g) || []).length };
};
// ---- small shared props (all return closed groups) ----
Scene.prototype.bunting = function (x0, y0, x1, y1, n, cols, drop) {
let s = '<path d="M' + x0 + ' ' + y0 + ' Q' + ((x0 + x1) / 2) + ' ' + (Math.max(y0, y1) + (drop || 46)) + ' ' + x1 + ' ' + y1 + '" fill="none" stroke="#5d3f1f" stroke-width="3"/>';
for (let i = 1; i <= n; i++) {
const t = i / (n + 1), mt = 1 - t;
const x = mt * mt * x0 + 2 * mt * t * ((x0 + x1) / 2) + t * t * x1;
const y = mt * mt * y0 + 2 * mt * t * (Math.max(y0, y1) + (drop || 46)) + t * t * y1;
s += '<path d="M' + (x - 11) + ' ' + y.toFixed(0) + ' L' + (x + 11) + ' ' + y.toFixed(0) + ' L' + x + ' ' + (y + 24) + ' Z" fill="' + cols[i % cols.length] + '"/>';
}
return s;
};
Scene.prototype.lampPost = function (x, y, s, lit) {
let g = '<rect x="' + (x - 3.4 * s) + '" y="' + (y - 96 * s) + '" width="' + (6.8 * s) + '" height="' + (96 * s) + '" rx="' + (3 * s) + '" fill="#37474e"/>';
g += '<circle cx="' + x + '" cy="' + (y - 104 * s) + '" r="' + (17 * s) + '" fill="#ffd98a" opacity="' + (lit ? 0.3 : 0.12) + '"/>';
g += '<rect x="' + (x - 9 * s) + '" y="' + (y - 118 * s) + '" width="' + (18 * s) + '" height="' + (24 * s) + '" rx="' + (6 * s) + '" fill="#26333a"/>';
g += '<circle cx="' + x + '" cy="' + (y - 106 * s) + '" r="' + (6 * s) + '" fill="' + (lit ? '#fff3cf' : '#ffd98a') + '"/>';
g += '<path d="M' + (x - 12 * s) + ' ' + (y - 118 * s) + ' L' + x + ' ' + (y - 130 * s) + ' L' + (x + 12 * s) + ' ' + (y - 118 * s) + ' Z" fill="#26333a"/>';
return g;
};
Scene.prototype.crate = function (x, y, w, col, ink) {
let g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (w * 0.78) + '" rx="5" fill="' + col + '" stroke="' + ink + '" stroke-width="3.6"/>';
g += '<path d="M' + x + ' ' + (y + w * 0.39) + ' L' + (x + w) + ' ' + (y + w * 0.39) + ' M' + (x + w / 2) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y + w * 0.78) + '" stroke="' + ink + '" stroke-width="3" opacity="0.55"/>';
g += '<path d="M' + (x + 5) + ' ' + (y + 5) + ' L' + (x + w - 5) + ' ' + (y + w * 0.73) + ' M' + (x + w - 5) + ' ' + (y + 5) + ' L' + (x + 5) + ' ' + (y + w * 0.73) + '" stroke="' + ink + '" stroke-width="2.4" opacity="0.35"/>';
return g;
};
Scene.prototype.pumpkin = function (x, y, r, col) {
let g = '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 0.82) + '" fill="' + col + '"/>';
for (const k of [-0.55, 0, 0.55]) g += '<path d="M' + (x + k * r) + ' ' + (y - r * 0.8) + ' Q' + (x + k * r * 1.25) + ' ' + y + ' ' + (x + k * r) + ' ' + (y + r * 0.8) + '" fill="none" stroke="#a03e22" stroke-width="2.6" opacity="0.55"/>';
g += '<path d="M' + (x - 4) + ' ' + (y - r * 0.82) + ' Q' + x + ' ' + (y - r * 1.14) + ' ' + (x + 9) + ' ' + (y - r * 0.98) + '" fill="none" stroke="#3e7d4c" stroke-width="5" stroke-linecap="round"/>';
g += '<ellipse cx="' + (x - r * 0.34) + '" cy="' + (y - r * 0.3) + '" rx="' + (r * 0.2) + '" ry="' + (r * 0.13) + '" fill="#ffb37a" opacity="0.65"/>';
return g;
};
Scene.prototype.barrel = function (x, y, w, col, ink) {
const h = w * 1.18;
let g = '<path d="M' + x + ' ' + y + ' Q' + (x - w * 0.09) + ' ' + (y + h / 2) + ' ' + x + ' ' + (y + h) + ' L' + (x + w) + ' ' + (y + h) + ' Q' + (x + w * 1.09) + ' ' + (y + h / 2) + ' ' + (x + w) + ' ' + y + ' Z" fill="' + col + '" stroke="' + ink + '" stroke-width="3.4"/>';
for (const t of [0.2, 0.52, 0.84]) g += '<path d="M' + (x - w * 0.05) + ' ' + (y + h * t) + ' L' + (x + w * 1.05) + ' ' + (y + h * t) + '" stroke="' + ink + '" stroke-width="4" opacity="0.75"/>';
for (let i = 1; i < 4; i++) g += '<path d="M' + (x + w * i / 4) + ' ' + (y + 3) + ' L' + (x + w * i / 4) + ' ' + (y + h - 3) + '" stroke="' + ink + '" stroke-width="2" opacity="0.4"/>';
return g;
};
Scene.prototype.tree = function (x, y, s, leaf, leafD) {
let g = '<path d="M' + (x - 7 * s) + ' ' + y + ' L' + (x - 4 * s) + ' ' + (y - 62 * s) + ' L' + (x + 4 * s) + ' ' + (y - 62 * s) + ' L' + (x + 7 * s) + ' ' + y + ' Z" fill="#6e4f30"/>';
g += '<path d="M' + x + ' ' + (y - 52 * s) + ' L' + (x - 30 * s) + ' ' + (y - 92 * s) + ' M' + x + ' ' + (y - 58 * s) + ' L' + (x + 28 * s) + ' ' + (y - 96 * s) + '" stroke="#6e4f30" stroke-width="' + (6 * s) + '" stroke-linecap="round" fill="none"/>';
const blobs = [[0, -118, 52], [-42, -94, 38], [42, -96, 40], [-16, -140, 36], [24, -138, 34]];
for (const q of blobs) g += '<circle cx="' + (x + q[0] * s) + '" cy="' + (y + q[1] * s) + '" r="' + (q[2] * s) + '" fill="' + leaf + '"/>';
for (const q of blobs) g += '<circle cx="' + (x + q[0] * s - 10 * s) + '" cy="' + (y + q[1] * s - 9 * s) + '" r="' + (q[2] * 0.42 * s) + '" fill="' + leafD + '" opacity="0.75"/>';
return g;
};

const INK = '#4a3418';
const TEAL_D = '#0d4a50', TEAL = '#14666b', TEAL_L = '#1b7f86';
const PLUM_D = '#4c2560', PLUM = '#7a3b8f', PLUM_L = '#9a5bb0';
const CREAM = '#fff6df';
void INK; void TEAL_D; void TEAL; void TEAL_L; void PLUM_D; void PLUM; void PLUM_L; void CREAM;

// ================================================================
// 701-710 · SPLITWORKS GATE (L710) — the roundhouse doors: a fan
// of three brick bays at dawn, a plump loco nose peeking from
// each arched doorway, fan tracks and Market flower crates below.
// ================================================================
function scene701() {
const b = new Scene(701710, 'f701');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 640, 210, 84, '#ffedb8');
// roundhouse facade: three bays
b.add('<path d="M40 486 L40 300 Q400 218 760 300 L760 486 Z" fill="#8a5a34"/>');
b.add('<path d="M28 306 Q400 210 772 306 L772 330 Q400 240 28 330 Z" fill="#6e4525"/>');
b.bricks(52, 330, 696, 150, 25, 14, ['#96683c', '#a9743f', '#8a5a34', '#b5854e'], '#543e20');
for (const bx of [148, 400, 652]) {
b.add('<path d="M' + (bx - 86) + ' 486 L' + (bx - 86) + ' 396 A86 74 0 0 1 ' + (bx + 86) + ' 396 L' + (bx + 86) + ' 486 Z" fill="#2e1f0e"/>');
b.add('<path d="M' + (bx - 86) + ' 486 L' + (bx - 86) + ' 396 A86 74 0 0 1 ' + (bx + 86) + ' 396" fill="none" stroke="#5d3a1a" stroke-width="10"/>');
}
// loco noses peeking out (teal, plum, coral)
const noses = [[148, '#1b7f86', '#0d4a50'], [400, '#7a3b8f', '#4c2560'], [652, '#d95f43', '#93381f']];
for (const nz of noses) {
b.add('<circle cx="' + nz[0] + '" cy="452" r="46" fill="' + nz[1] + '" stroke="' + nz[2] + '" stroke-width="6"/>');
b.add('<circle cx="' + nz[0] + '" cy="452" r="30" fill="' + nz[2] + '" opacity="0.35"/>');
b.add('<circle cx="' + nz[0] + '" cy="428" r="10" fill="' + winG + '" stroke="' + brass + '" stroke-width="0"/>');
b.add('<circle cx="' + nz[0] + '" cy="428" r="9" fill="#fff8e2" stroke="#c06f1d" stroke-width="3"/>');
for (let rvt = 0; rvt < 8; rvt++) { const a = rvt / 8 * Math.PI * 2; b.add('<circle cx="' + (nz[0] + 38 * Math.cos(a)).toFixed(0) + '" cy="' + (452 + 38 * Math.sin(a)).toFixed(0) + '" r="3" fill="#2c1c08" opacity="0.7"/>'); }
}
b.add('<circle cx="400" cy="300" r="17" fill="#fdf3da" stroke="#c06f1d" stroke-width="4"/><path d="M400 288 L400 300 L409 305" stroke="#8f4f16" stroke-width="3.4" fill="none" stroke-linecap="round"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 760);
b.track(148, 62, 13); b.track(400, 66, 14); b.track(652, 62, 13);
// spare wheels + flower crates (Market foreground)
for (const wx of [86, 714]) b.add('<circle cx="' + wx + '" cy="1066" r="40" fill="#2c3438" stroke="#171d20" stroke-width="5"/><circle cx="' + wx + '" cy="1066" r="15" fill="#66757c"/>');
b.add(b.crate(228, 1006, 92, '#a9743f', '#5d3a1a') + b.crate(492, 1006, 92, '#b5854e', '#5d3a1a'));
for (const fl of [[250, 990], [272, 982], [516, 990], [540, 984]]) b.add('<circle cx="' + fl[0] + '" cy="' + fl[1] + '" r="11" fill="#e8572a"/><circle cx="' + fl[0] + '" cy="' + fl[1] + '" r="4.6" fill="#ffd21f"/>');
b.add(b.barrel(610, 1030, 52, '#8a5a2e', '#543e20'));
b.grass(20, (x, y) => y < 1010 && x > 110 && x < 690);
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 711-720 · OLD TOWN GATE (L720) — the lighthouse square: the
// block opens on Ferry Pier, so a lighthouse stands on its pier
// beyond the town square; cobbles, a fountain edge, gulls.
// ================================================================
function scene711() {
const b = new Scene(711720, 'f711');
const sea = b.lin('sea', [[0, '#7ec3e8'], [0.5, '#3f8fd2'], [1, '#1673b8']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 180, 200, 78, '#ffedb8');
// sea band + pier
b.add('<rect x="0" y="392" width="800" height="96" fill="' + sea + '"/>');
for (let i = 0; i < 46; i++) b.add('<path d="M' + b.rr(6, 770).toFixed(0) + ' ' + b.rr(404, 476).toFixed(0) + ' q10 -5 20 0" stroke="#eaf7ff" stroke-width="2.6" fill="none" opacity="0.65"/>');
b.add('<path d="M470 488 L470 452 L800 452 L800 488 Z" fill="#7d6242"/>');
for (let i = 0; i < 9; i++) b.add('<rect x="' + (486 + i * 36) + '" y="436" width="9" height="34" fill="#5d4630"/>');
// lighthouse (plump, coral bands)
b.add('<path d="M612 452 L626 218 L682 218 L696 452 Z" fill="#fdf3da"/>');
b.add('<path d="M618 380 L690 380 L694 452 L614 452 Z" fill="#e5484d"/>');
b.add('<path d="M624 292 L684 292 L686 330 L622 330 Z" fill="#e5484d"/>');
b.add('<rect x="618" y="196" width="72" height="24" rx="6" fill="#37474e"/>');
b.add('<circle cx="654" cy="182" r="30" fill="#ffd98a" opacity="0.35"/>');
b.add('<rect x="636" y="160" width="36" height="34" rx="8" fill="#ffe9ae" stroke="#37474e" stroke-width="4"/>');
b.add('<path d="M628 160 L654 138 L680 160 Z" fill="#26333a"/>');
b.add('<path d="M636 400 L654 372 L672 400 L672 452 L636 452 Z" fill="#37474e"/>');
// little ferry crossing
b.add('<g><path d="M96 452 L240 452 L224 476 L112 476 Z" fill="#c94f2e"/><rect x="126" y="424" width="86" height="28" rx="6" fill="#fdf3da"/><rect x="140" y="430" width="16" height="13" rx="3" fill="#ffe9ae"/><rect x="164" y="430" width="16" height="13" rx="3" fill="#ffe9ae"/><rect x="188" y="430" width="14" height="13" rx="3" fill="#ffe9ae"/><rect x="160" y="402" width="13" height="24" fill="#37474e"/></g>');
for (let i = 0; i < 7; i++) b.add('<path d="M' + (60 + i * 26) + ' ' + (150 + (i % 3) * 26) + ' q7 -7 14 0 q7 -7 14 0" stroke="#7a4d16" stroke-width="2.8" fill="none" opacity="0.55"/>');
// town rooftops left
b.add('<g fill="#7a3b8f"><path d="M16 452 L16 372 L84 372 L84 452 Z"/><path d="M4 376 L50 338 L96 376 Z" fill="#4c2560"/><path d="M104 452 L104 392 L168 392 L168 452 Z"/><path d="M94 396 L136 362 L178 396 Z" fill="#4c2560"/></g>');
b.add('<rect x="34" y="402" width="18" height="22" rx="4" fill="#ffe9ae"/><rect x="122" y="412" width="16" height="20" rx="4" fill="#ffe9ae"/>');
// square: cobbles + fountain edge + lamps
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 420);
b.cobbles(500, '#a08b62', '#8f7752', '#5d4630');
b.add('<ellipse cx="400" cy="1120" rx="330" ry="96" fill="#3f8fd2"/>');
b.add('<ellipse cx="400" cy="1104" rx="330" ry="92" fill="#7ec3e8"/>');
for (let i = 0; i < 30; i++) b.add('<path d="M' + b.rr(110, 690).toFixed(0) + ' ' + b.rr(1050, 1170).toFixed(0) + ' q9 -4 18 0" stroke="#eaf7ff" stroke-width="2.4" fill="none" opacity="0.7"/>');
b.add('<path d="M352 1010 Q400 950 448 1010 L440 1046 Q400 1024 360 1046 Z" fill="#66757c"/>');
b.add('<circle cx="400" cy="946" r="13" fill="#aebfca"/><path d="M388 958 Q400 986 412 958" stroke="#aebfca" stroke-width="6" fill="none"/>');
b.add(b.lampPost(120, 760, 1.15, true) + b.lampPost(680, 760, 1.15, true));
b.add(b.bunting(120, 640, 680, 640, 9, ['#e8572a', '#ffd21f', '#1b7f86', '#e5484d'], 60));
b.add(b.crate(560, 830, 84, '#a9743f', '#5d3a1a') + b.barrel(196, 856, 50, '#8a5a2e', '#543e20'));
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 721-730 · SPLITWORKS GATE (L730) — the hump yard: wagons
// sorted over a gravity hump under a lattice signal gantry,
// fan tracks spreading to the viewer.
// ================================================================
function scene721() {
const b = new Scene(721730, 'f721');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 400, 196, 88, '#ffedb8');
// hump silhouette + skyline sheds
b.add('<path d="M0 486 Q150 356 300 420 Q430 470 560 452 L800 452 L800 486 Z" fill="#8a6238"/>');
b.add('<g fill="#75512c"><path d="M596 452 L596 372 L700 340 L800 372 L800 452 Z"/><rect x="336" y="392" width="20" height="60"/><rect x="332" y="382" width="28" height="13" rx="3"/></g>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (352 + i * 6) + '\" cy="' + (366 - i * 17) + '" r="' + (6 + i * 2.4) + '" fill="#fff3d0" opacity="' + (0.46 - i * 0.05) + '"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 760);
b.track(400, 92, 17); b.track(120, 58, 12); b.track(680, 58, 12);
// signal gantry across
b.add('<g fill="#37474e"><rect x="88" y="486" width="14" height="212"/><rect x="698" y="486" width="14" height="212"/><rect x="80" y="472" width="640" height="15" rx="5"/></g>');
b.add('<g stroke="#37474e" stroke-width="4"><path d="M102 487 L698 640 M102 640 L698 487" opacity="0.6"/></g>');
for (const hx of [226, 400, 574]) {
b.add('<rect x="' + (hx - 17) + '" y="492" width="34" height="52" rx="9" fill="#26333a"/>');
b.add('<circle cx="' + hx + '" cy="508" r="7" fill="' + (hx === 400 ? '#e5484d' : '#57c46a') + '"/><circle cx="' + hx + '" cy="528" r="7" fill="' + (hx === 400 ? '#3a4650' : '#e5484d') + '" opacity="' + (hx === 400 ? 1 : 0.35) + '"/>');
}
// wagons sorted on the fan (plump boxes, game colours)
const wagon = (x, y, w, col, ink) => '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (w * 0.52) + '" rx="10" fill="' + col + '" stroke="' + ink + '" stroke-width="4"/><path d="M' + x + ' ' + (y + w * 0.26) + ' L' + (x + w) + ' ' + (y + w * 0.26) + '" stroke="' + ink + '" stroke-width="3" opacity="0.5"/><circle cx="' + (x + w * 0.24) + '" cy="' + (y + w * 0.58) + '" r="' + (w * 0.09) + '" fill="#2c3438"/><circle cx="' + (x + w * 0.76) + '" cy="' + (y + w * 0.58) + '" r="' + (w * 0.09) + '" fill="#2c3438"/></g>';
b.add(wagon(84, 700, 150, '#e8572a', '#93381f') + wagon(566, 700, 150, '#1b7f86', '#0d4a50'));
b.add(wagon(300, 640, 128, '#7a3b8f', '#4c2560'));
b.add(wagon(176, 830, 168, '#f5b82e', '#a8741a') + wagon(456, 830, 168, '#3f8fd2', '#1d5c96'));
// loose gear + bolts on the ballast
b.add('<path d="' + gearD(400, 1052, 30, 22, 8, 0.3) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/><circle cx="400" cy="1052" r="9" fill="#86643f" stroke="#8f4f16" stroke-width="3"/>');
b.add(b.crate(96, 1010, 88, '#a9743f', '#5d3a1a') + b.barrel(648, 1036, 52, '#8a5a2e', '#543e20'));
b.grass(18, (x, y) => x > 90 && x < 710 && y > 600 && y < 1000);
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 731-740 · OLD TOWN GATE (L740) — the clockmaker's lane,
// REBUILT Dec 28, 2026 after J's verdict on the first version
// ("pretty lame, doesn't even look like anything"). One strong
// hero now: a plum clock tower with a single huge friendly
// tick-only clock face, flanked by two smaller clock shops, and
// the lower two-thirds filled with a clock-repair stall row —
// a pendulum workbench with the cat asleep on it, a pocket-
// watch stall under the tower, a gear stall — plus a giant
// dropped pocket watch in the foreground. Interest lives
// below y=480 by design; the hero stays dead centre for the
// cover-fit crop.
// ================================================================
function scene731() {
const b = new Scene(731740, 'f731');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const copper = b.lin('copper', [[0, '#f2a56b'], [0.55, '#cf6f35'], [1, '#9c4a1e']], 0.45);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const halo = b.rad('halo', [[0, '#ffe9ae', 0.38], [1, '#ffe9ae', 0]]);
b.duskSky('#35255c', '#63396f', '#a8556f', 556, 116);
// ---- back skyline to the very top edge (Dec 28, 2026, J:
// no pale band at the top of the lot): a rear rooftop band
// spans the whole width with its tops at y 2-96, so the
// scene's top edge is rooftops, chimneys and bunting on
// every lot, however tall its window runs. It dips to y=190
// across x 470-650 so the moon keeps its bay, and the front
// skyline and the tower paint over it.
let bk = '<g fill="#241539">';
bk += '<path d="M-6 480 L-6 60 L40 22 L86 60 L86 30 L150 30 L150 66 L196 40 L196 96 L252 52 L308 96 L308 24 L372 24 L372 70 L428 44 L428 120 L470 190 L650 190 L668 84 L724 40 L724 78 L762 30 L806 64 L806 480 Z"/>';
bk += '<rect x="104" y="6" width="12" height="30"/><rect x="326" y="2" width="11" height="26"/><rect x="690" y="52" width="11" height="36"/>';
bk += '</g>';
let bw = '';
for (const wpos of [[30, 120], [120, 84], [228, 130], [338, 92], [398, 150], [688, 140], [742, 120], [180, 190], [262, 210], [356, 190]]) {
bw += '<rect x="' + wpos[0] + '" y="' + wpos[1] + '" width="11" height="15" rx="3" fill="#ffd98a" opacity="0.55"/>';
}
b.add(bk + bw);
b.add(b.bunting(-4, 64, 428, 48, 9, ['#f6cd7d', '#e8572a', '#1b7f86', '#e5484d'], 26));
b.add(b.bunting(664, 88, 804, 66, 4, ['#f6cd7d', '#e8572a', '#1b7f86', '#e5484d'], 22));
// ---- far skyline: a rooftop band across the WHOLE width, tops
// reaching y~140-250, so the top of every crop window lands on
// rooftops, chimneys and lit windows, never bare sky (revision
// pass, Dec 28, 2026: J — "empty spots on the top"). Bodies run
// to y=480, behind the ground horizon.
let sk = '<g fill="#2c1a44">';
sk += '<path d="M-6 480 L-6 300 L45 238 L96 300 L96 480 Z"/>';
sk += '<rect x="88" y="210" width="108" height="270"/>';
sk += '<path d="M188 480 L188 252 L237 176 L286 252 L286 480 Z"/>';
sk += '<path d="M514 480 L514 258 L563 188 L612 258 L612 480 Z"/>';
sk += '<rect x="604" y="226" width="102" height="254"/>';
sk += '<path d="M698 480 L698 306 L752 246 L806 306 L806 480 Z"/>';
sk += '<rect x="64" y="192" width="13" height="54"/><rect x="148" y="164" width="12" height="50"/>';
sk += '<rect x="256" y="138" width="11" height="46"/><rect x="526" y="146" width="11" height="46"/>';
sk += '<rect x="664" y="180" width="12" height="50"/><rect x="714" y="200" width="13" height="52"/>';
sk += '</g>';
sk += '<g fill="#e9d9f2" opacity="0.20"><circle cx="72" cy="182" r="7"/><circle cx="80" cy="168" r="9"/><circle cx="90" cy="152" r="11"/><circle cx="672" cy="170" r="7"/><circle cx="680" cy="156" r="9"/><circle cx="690" cy="140" r="11"/></g>';
let lw = '';
for (const wpos of [[30, 330], [58, 392], [118, 268], [158, 330], [128, 402], [222, 300], [246, 372], [540, 300], [574, 368], [636, 282], [668, 348], [640, 410], [730, 344], [762, 398]]) {
lw += '<rect x="' + wpos[0] + '" y="' + wpos[1] + '" width="13" height="17" rx="3" fill="#ffd98a" opacity="' + (wpos[0] % 3 ? 0.85 : 0.6) + '"/>';
}
b.add(sk + lw);
// ground + cobbles: the lane's buildings sit ON the plane
b.ground('#6d5570', '#584562', '#463650', ['#3c2c42', '#8a7694', '#a08bb0', '#2e2133'], 380);
b.cobbles(500, '#8f7ba0', '#7a688c', '#463650');
// warm light pools under the three stalls
for (const px of [146, 400, 654]) b.add('<ellipse cx="' + px + '" cy="992" rx="140" ry="24" fill="#ffd98a" opacity="0.10"/>');

// ---- shared clock props (ticks only, never numerals) ----
const clockF = (cx, cy, r, hA, mA) => {
let s = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 9) + '" fill="' + brass + '"/>';
s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 9) + '" fill="none" stroke="#8f4f16" stroke-width="3"/>';
s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fdf3da"/>';
s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.8).toFixed(1) + '" fill="none" stroke="#e8cf9e" stroke-width="2.4"/>';
for (let i = 0; i < 12; i++) {
const a = i / 12 * Math.PI * 2, big = i % 3 === 0, rl = big ? 15 : 10;
s += '<path d="M' + (cx + (r - rl) * Math.cos(a)).toFixed(1) + ' ' + (cy + (r - rl) * Math.sin(a)).toFixed(1) + ' L' + (cx + (r - 3) * Math.cos(a)).toFixed(1) + ' ' + (cy + (r - 3) * Math.sin(a)).toFixed(1) + '" stroke="#8f4f16" stroke-width="' + (big ? 5 : 3) + '" stroke-linecap="round"/>';
}
s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + r * 0.5 * Math.cos(hA)).toFixed(1) + ' ' + (cy + r * 0.5 * Math.sin(hA)).toFixed(1) + '" stroke="#4a3418" stroke-width="' + Math.max(5, r * 0.09).toFixed(1) + '" stroke-linecap="round"/>';
s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + r * 0.76 * Math.cos(mA)).toFixed(1) + ' ' + (cy + r * 0.76 * Math.sin(mA)).toFixed(1) + '" stroke="#4a3418" stroke-width="' + Math.max(4, r * 0.06).toFixed(1) + '" stroke-linecap="round"/>';
s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.max(4.5, r * 0.08).toFixed(1) + '" fill="#c06f1d" stroke="#8f4f16" stroke-width="2"/>';
return s;
};
const gear = (cx, cy, rT, teeth, fill, hub) =>
'<path d="' + gearD(cx, cy, rT, rT * 0.78, teeth, 0.3) + '" fill="' + fill + '" stroke="#5d3a10" stroke-width="3"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (rT * 0.34).toFixed(1) + '" fill="' + hub + '"/>';
const watch = (x, y, r, caseCol, hA, mA) => {
let s = '<circle cx="' + x + '" cy="' + (y - r - 8) + '" r="7.5" fill="none" stroke="' + caseCol + '" stroke-width="4"/>';
s += '<rect x="' + (x - 6) + '" y="' + (y - r - 7) + '" width="12" height="10" rx="3" fill="' + caseCol + '"/>';
s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + caseCol + '"/>';
s += '<circle cx="' + x + '" cy="' + y + '" r="' + (r - 5) + '" fill="#fdf3da"/>';
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s += '<path d="M' + (x + (r - 12) * Math.cos(a)).toFixed(1) + ' ' + (y + (r - 12) * Math.sin(a)).toFixed(1) + ' L' + (x + (r - 7) * Math.cos(a)).toFixed(1) + ' ' + (y + (r - 7) * Math.sin(a)).toFixed(1) + '" stroke="#8f4f16" stroke-width="2.4"/>'; }
s += '<path d="M' + x + ' ' + y + ' L' + (x + r * 0.48 * Math.cos(hA)).toFixed(1) + ' ' + (y + r * 0.48 * Math.sin(hA)).toFixed(1) + ' M' + x + ' ' + y + ' L' + (x + r * 0.7 * Math.cos(mA)).toFixed(1) + ' ' + (y + r * 0.7 * Math.sin(mA)).toFixed(1) + '" stroke="#4a3418" stroke-width="3.4" stroke-linecap="round"/>';
s += '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="#c06f1d"/>';
return s;
};

// ---- side clock shops, taller and pushed out to the edges
// (roofs peak at y=128, bodies run 214-815, two lit window rows
// so no blank wall band survives in any crop window) ----
// dir: -1 for the left shop, +1 for the right — "outer" is the
// body's edge away from the tower, "inner" faces the tower.
const sideShop = (cx, dir, awnCol, hA, mA) => {
let s = '<path d="M' + (cx - 104) + ' 222 L' + cx + ' 128 L' + (cx + 104) + ' 222 Z" fill="#4c2560" stroke="#33173f" stroke-width="4"/>';
s += '<rect x="' + (cx - 92) + '" y="214" width="184" height="601" fill="#7a3b8f"/>';
s += '<rect x="' + (cx - 100) + '" y="206" width="200" height="13" rx="5" fill="#4c2560"/>';
s += clockF(cx, 348, 40, hA, mA);
// ---- wall fill (Dec 28, 2026, J's gap fix): the wall beside
// and below the shop clock was still flat empty purple in the
// gate window. Now the outer top corner carries a pocket
// watch on a chain, the inner top corner a gear cluster, and
// the band below the clock (y 408-505) a pendulum glowing in
// an arched window, a small lit window, and a wall shelf with
// two standing watches, a gear and a chain swag — no flat
// wall band left anywhere on the shop face.
const ox = cx + dir * 70;
s += '<path d="M' + ox + ' 219 L' + ox + ' 268" stroke="#8f4f16" stroke-width="3.2" stroke-dasharray="5.5 4"/>';
s += '<circle cx="' + ox + '" cy="222" r="4.4" fill="' + brass + '" stroke="#8f4f16" stroke-width="2"/>';
s += watch(ox, 300, 17, brass, 4.1, 1.4);
// left-strip fill (Dec 28, 2026): two gears stacked on the
// outer wall strip below the corner watch — the last plain
// patch on the shop face (x ox±13, y 355-411), clear of the
// clock rim, the shelf row and the pendulum window.
s += gear(ox, 368, 13, 8, copper, '#7c3c14') + gear(ox, 402, 8.5, 8, brass, '#8f4f16');
s += gear(cx - dir * 64, 282, 15, 8, brass, '#8f4f16') + gear(cx - dir * 52, 306, 11, 8, copper, '#7c3c14');
const pw = cx + dir * 66;
s += '<path d="M' + (pw - 19) + ' 500 L' + (pw - 19) + ' 438 A19 17 0 0 1 ' + (pw + 19) + ' 438 L' + (pw + 19) + ' 500 Z" fill="' + winG + '" stroke="#4c2560" stroke-width="4.6"/>';
s += '<path d="M' + pw + ' 430 L' + (pw - dir * 5) + ' 476" stroke="#7a4d16" stroke-width="3.2" stroke-linecap="round"/><circle cx="' + (pw - dir * 5) + '" cy="480" r="8.6" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.2"/><circle cx="' + pw + '" cy="429" r="3.2" fill="#7a4d16"/>';
s += '<path d="M' + (pw - 19) + ' 466 L' + (pw + 19) + ' 466" stroke="#4c2560" stroke-width="2.6" opacity="0.5"/>';
const lw2 = cx - dir * 58;
s += '<rect x="' + (lw2 - 17) + '" y="418" width="34" height="46" rx="6" fill="' + winG + '" stroke="#4c2560" stroke-width="4.4"/>';
s += '<path d="M' + lw2 + ' 418 L' + lw2 + ' 464 M' + (lw2 - 17) + ' 441 L' + (lw2 + 17) + ' 441" stroke="#4c2560" stroke-width="2.6" opacity="0.6"/>';
s += '<rect x="' + (cx - 52) + '" y="484" width="104" height="9" rx="4" fill="#54341c"/>';
s += '<path d="M' + (cx - 40) + ' 493 L' + (cx - 40) + ' 502 L' + (cx - 31) + ' 493 Z" fill="#54341c"/><path d="M' + (cx + 40) + ' 493 L' + (cx + 40) + ' 502 L' + (cx + 31) + ' 493 Z" fill="#54341c"/>';
s += watch(cx - 30, 470, 12, brass, 5.3, 2.0) + watch(cx + 32, 471, 11, copper, 3.6, -0.8);
s += gear(cx + 1, 472, 10, 8, brass, '#8f4f16');
s += '<path d="M' + (cx - 44) + ' 500 Q' + cx + ' 512 ' + (cx + 44) + ' 500" fill="none" stroke="' + brass + '" stroke-width="3"/>';
// shop awning, striped with a scalloped hem
for (let i = 0; i < 6; i++) {
const t0 = i / 6, t1 = (i + 1) / 6;
s += '<path d="M' + (cx - 100 + 200 * t0).toFixed(1) + ' 512 L' + (cx - 100 + 200 * t1).toFixed(1) + ' 512 L' + (cx - 107 + 214 * t1).toFixed(1) + ' 546 L' + (cx - 107 + 214 * t0).toFixed(1) + ' 546 Z" fill="' + (i % 2 ? '#fff6df' : awnCol) + '"/>';
}
for (let i = 0; i < 8; i++) s += '<circle cx="' + (cx - 94 + i * 27) + '" cy="548" r="7.5" fill="' + (i % 2 ? awnCol : '#fff6df') + '"/>';
// two lit window rows, a gear turning in one, a watch in another
for (const wy of [596, 706]) {
for (const wx of [cx - 64, cx + 20]) {
s += '<rect x="' + wx + '" y="' + wy + '" width="44" height="76" rx="7" fill="' + winG + '" stroke="#4c2560" stroke-width="4.6"/>';
s += '<path d="M' + (wx + 22) + ' ' + wy + ' L' + (wx + 22) + ' ' + (wy + 76) + ' M' + wx + ' ' + (wy + 38) + ' L' + (wx + 44) + ' ' + (wy + 38) + '" stroke="#4c2560" stroke-width="3" opacity="0.65"/>';
}
}
s += gear(cx - 42, 634, 15, 8, '#7a4d16', '#5d3a10');
s += '<path d="M' + (cx + 42) + ' 708 L' + (cx + 42) + ' 722" stroke="#7a4d16" stroke-width="2.4"/><circle cx="' + (cx + 42) + '" cy="738" r="12" fill="#7a4d16"/><circle cx="' + (cx + 42) + '" cy="738" r="7.5" fill="#fdf3da"/><path d="M' + (cx + 42) + ' 738 L' + (cx + 46) + ' 733 M' + (cx + 42) + ' 738 L' + (cx + 38) + ' 742" stroke="#7a4d16" stroke-width="2"/>';
s += '<rect x="' + (cx - 52) + '" y="800" width="104" height="11" rx="4" fill="#584562"/>';
return s;
};
b.add(sideShop(134, -1, '#1b7f86', 5.0, 0.8) + sideShop(666, 1, '#e5484d', 1.1, 3.9));

// ---- HERO: the clock tower, stretched up so its roof and
// finial reach the top edge; the great face (r=96, centre
// y=404) now sits WHOLE inside the wide gate lot's crop
// window (y 287-913) instead of losing its top rim ----
b.add('<path d="M400 66 L292 158 L508 158 Z" fill="#4c2560" stroke="#33173f" stroke-width="4"/>');
b.add('<circle cx="400" cy="56" r="10" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.6"/><rect x="396" y="62" width="8" height="12" fill="#c06f1d"/>');
b.add('<circle cx="374" cy="124" r="8" fill="' + winG + '" stroke="#33173f" stroke-width="3"/><circle cx="426" cy="124" r="8" fill="' + winG + '" stroke="#33173f" stroke-width="3"/>');
b.bricks(280, 152, 240, 648, 30, 5, ['#7a3b8f', '#83459c', '#71358a', '#8d4fa8'], '#3c1c4e');
b.add('<rect x="268" y="140" width="264" height="17" rx="6" fill="#4c2560"/>');
b.add('<circle cx="400" cy="404" r="148" fill="' + halo + '"/>');
b.add(clockF(400, 404, 96, 2.2, -1.1));
b.add('<rect x="272" y="524" width="256" height="12" rx="5" fill="#4c2560"/>');
// tall glowing storefront: gears turning up top, watches below
b.add('<path d="M336 800 L336 580 A64 54 0 0 1 464 580 L464 800 Z" fill="' + winG + '" stroke="#4c2560" stroke-width="6"/>');
b.add(gear(388, 598, 33, 9, '#7a4d16', '#5d3a10') + gear(428, 628, 21, 8, '#7a4d16', '#5d3a10'));
for (const wx of [368, 400, 432]) {
b.add('<path d="M' + wx + ' 662 L' + wx + ' 678" stroke="#7a4d16" stroke-width="2.6"/>');
b.add('<circle cx="' + wx + '" cy="694" r="14" fill="#7a4d16"/><circle cx="' + wx + '" cy="694" r="9" fill="#fdf3da" opacity="0.9"/><path d="M' + wx + ' 694 L' + (wx + 5) + ' 688 M' + wx + ' 694 L' + (wx - 6) + ' 698" stroke="#7a4d16" stroke-width="2.2"/>');
}
b.add('<path d="M400 530 L400 800 M336 664 L464 664" stroke="#4c2560" stroke-width="4" opacity="0.7"/>');
b.add('<rect x="270" y="800" width="260" height="15" rx="6" fill="#4c2560"/>');
b.add('<ellipse cx="400" cy="830" rx="72" ry="10" fill="#ffd98a" opacity="0.16"/>');
// hanging sign-watches in the dark strips flanking the great
// face (the exact spot J marked on the gate board): an iron
// bracket arm off each tower edge, a short chain, and a lit
// pocket watch at face height between face and side shops.
for (const sd of [-1, 1]) {
const edge = 400 + sd * 120, wx2 = 400 + sd * 148;
b.add('<path d="M' + edge + ' 436 L' + (400 + sd * 138) + ' 436" stroke="#33173f" stroke-width="5.4" stroke-linecap="round"/>');
b.add('<path d="M' + edge + ' 452 L' + (400 + sd * 140) + ' 438" stroke="#33173f" stroke-width="4.4" stroke-linecap="round"/>');
b.add('<path d="M' + wx2 + ' 436 L' + wx2 + ' 442" stroke="#8f4f16" stroke-width="3"/>');
b.add(watch(wx2, 462, 14, brass, 2.6, -1.9));
}
// bunting: finial to the side-shop peaks, peaks out to the
// skyline rooftops, so strings of flags cross the whole top
b.add(b.bunting(400, 64, 134, 140, 7, ['#f6cd7d', '#e8572a', '#1b7f86', '#e5484d'], 34));
b.add(b.bunting(400, 64, 666, 140, 7, ['#f6cd7d', '#e8572a', '#1b7f86', '#e5484d'], 34));
b.add(b.bunting(134, 140, 45, 240, 4, ['#f6cd7d', '#e8572a', '#1b7f86', '#e5484d'], 24));
b.add(b.bunting(666, 140, 752, 248, 4, ['#f6cd7d', '#e8572a', '#1b7f86', '#e5484d'], 24));

// ---- forecourt repaint (Dec 28, 2026, J: "the cream colour
// itself is the gap — I don't want to see that cream pavement
// anywhere in the lot"): the street in front of the stall row
// is repainted over the pale cobble wash in the lane's own
// deep cobble tones, with a curb line at its top edge so it
// reads as the lane's street. Drawn BEFORE the stall row, so
// the counters stand on it and every stall good and
// foreground prop paints over it, unmoved.
b.add('<rect x="0" y="840" width="800" height="360" fill="#463650"/>');
b.add('<rect x="0" y="840" width="800" height="9" fill="#3a2a46"/>');
let fb = '';
{ let row = 0; for (let y = 862; y < 1196; y += 33, row++) { const off = (row % 2) * 30; for (let x = -20 + off; x < 820; x += 59) { const w = b.rr(24, 30), h = b.rr(9, 12.5); fb += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y + '" rx="' + w.toFixed(1) + '" ry="' + h.toFixed(1) + '" fill="' + (b.R() < 0.5 ? '#6f5a82' : '#5d4a6e') + '" stroke="#3a2a46" stroke-width="1.6" opacity="0.95"/>'; } } }
b.add(fb);
for (const px of [146, 400, 654]) b.add('<ellipse cx="' + px + '" cy="992" rx="140" ry="24" fill="#ffd98a" opacity="0.06"/>');

// ---- the clock-repair stall row, lowered (base y=968) so the
// counters and goods carry the bottom of the gate window and
// the foreground below them fills the taller lots ----
const stallFrame = (cx, awnCol, withBack) => {
const x = cx - 112, w = 224, base = 968;
let s = '';
if (withBack) {
s += '<rect x="' + (x + 10) + '" y="' + (base - 148) + '" width="' + (w - 20) + '" height="82" rx="6" fill="#54341c"/>';
s += '<rect x="' + (x + 14) + '" y="' + (base - 106) + '" width="' + (w - 28) + '" height="7" rx="3" fill="#a9743f"/>';
}
s += '<rect x="' + (x + 2) + '" y="' + (base - 150) + '" width="9" height="86" fill="#5d3a1a"/>';
s += '<rect x="' + (x + w - 11) + '" y="' + (base - 150) + '" width="9" height="86" fill="#5d3a1a"/>';
const fx0 = x - 12, fx1 = x + w + 12, fy = base - 146, bx0 = x + 8, bx1 = x + w - 8, by = base - 192;
for (let i = 0; i < 8; i++) {
const t0 = i / 8, t1 = (i + 1) / 8;
s += '<path d="M' + (fx0 + (fx1 - fx0) * t0).toFixed(1) + ' ' + fy + ' L' + (fx0 + (fx1 - fx0) * t1).toFixed(1) + ' ' + fy + ' L' + (bx0 + (bx1 - bx0) * t1).toFixed(1) + ' ' + by + ' L' + (bx0 + (bx1 - bx0) * t0).toFixed(1) + ' ' + by + ' Z" fill="' + (i % 2 ? '#fff6df' : awnCol) + '"/>';
}
for (let i = 0; i < 8; i++) s += '<circle cx="' + (fx0 + (fx1 - fx0) * (i + 0.5) / 8).toFixed(1) + '" cy="' + (fy + 2) + '" r="9" fill="' + (i % 2 ? awnCol : '#fff6df') + '"/>';
s += '<circle cx="' + bx0 + '" cy="' + (by - 4) + '" r="6" fill="' + brass + '"/><circle cx="' + bx1 + '" cy="' + (by - 4) + '" r="6" fill="' + brass + '"/>';
s += '<rect x="' + (x - 4) + '" y="' + (base - 64) + '" width="' + (w + 8) + '" height="64" rx="5" fill="#8a5a2e" stroke="#543e20" stroke-width="3.4"/>';
s += '<rect x="' + (x - 8) + '" y="' + (base - 74) + '" width="' + (w + 16) + '" height="13" rx="5" fill="#a9743f" stroke="#543e20" stroke-width="3"/>';
for (let i = 1; i < 4; i++) s += '<path d="M' + (x + w * i / 4) + ' ' + (base - 58) + ' L' + (x + w * i / 4) + ' ' + (base - 6) + '" stroke="#543e20" stroke-width="2.4" opacity="0.5"/>';
return s;
};
// LEFT stall: the repair bench — a longcase clock stands behind
// it, its pendulum swinging; the cat sleeps on the workbench.
b.add(stallFrame(146, '#1b7f86', false));
b.add('<rect x="104" y="728" width="84" height="176" fill="#6e4525" stroke="#46300f" stroke-width="4"/>');
b.add('<rect x="98" y="720" width="96" height="12" rx="4" fill="#54341c"/>');
b.add(clockF(148, 766, 27, 3.4, -2.2));
b.add('<rect x="116" y="810" width="60" height="84" rx="4" fill="#2e1f0e" stroke="#46300f" stroke-width="3.4"/>');
b.add('<path d="M148 818 L137 874" stroke="#c06f1d" stroke-width="3.4"/><circle cx="136" cy="880" r="10" fill="' + brass + '" stroke="#8f4f16" stroke-width="2.4"/>');
b.add('<rect x="124" y="824" width="7" height="24" rx="3" fill="#8d9aa5"/><rect x="161" y="824" width="7" height="24" rx="3" fill="#8d9aa5"/>');
// bench-top clutter: a clock face laid flat, loose gear, magnifier
b.add('<ellipse cx="88" cy="886" rx="23" ry="9" fill="none" stroke="' + brass + '" stroke-width="5"/>');
b.add(gear(54, 878, 13, 8, brass, '#8f4f16'));
b.add('<circle cx="82" cy="858" r="11" fill="#cfe8f5" opacity="0.75" stroke="#37474e" stroke-width="3.4"/><path d="M90 866 L102 880" stroke="#37474e" stroke-width="5" stroke-linecap="round"/>');
// the cat, asleep on the workbench, breath bubbles rising
b.add('<g><ellipse cx="192" cy="882" rx="31" ry="12" fill="#e8762a"/><circle cx="220" cy="874" r="11.5" fill="#e8762a"/><path d="M212 864 L209 854 L217 860 M228 864 L231 854 L223 860" fill="#e8762a"/><path d="M164 880 Q146 870 152 856" stroke="#e8762a" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="M182 878 q5 4 10 0 M202 878 q5 4 10 0" stroke="#7a3410" stroke-width="2.2" fill="none"/><circle cx="234" cy="854" r="3" fill="#e9d9f2" opacity="0.55"/><circle cx="243" cy="841" r="4" fill="#e9d9f2" opacity="0.45"/><circle cx="254" cy="826" r="5" fill="#e9d9f2" opacity="0.35"/></g>');
// CENTRE stall: pocket watches, under the great clock itself
b.add(stallFrame(400, '#e5484d', true));
b.add(watch(356, 848, 13, '#c7ced6', 1.9, -0.6) + watch(400, 845, 16, brass, 4.4, 1.2) + watch(444, 848, 13, copper, 2.8, 5.3));
for (const hx of [322, 478]) {
b.add('<path d="M' + hx + ' 824 L' + hx + ' 840" stroke="#8f4f16" stroke-width="2.6"/>');
b.add(watch(hx, 858, 12, hx < 400 ? brass : copper, 0.7, 3.1));
}
b.add(watch(330, 877, 15, brass, 5.6, 2.2) + watch(392, 874, 18, '#c7ced6', 3.3, -1.4));
b.add('<path d="M428 882 Q452 900 478 880" fill="none" stroke="' + brass + '" stroke-width="3.4"/>');
b.add(gear(488, 878, 12, 8, brass, '#8f4f16'));
// RIGHT stall: gears of every size, one hanging by its chain
b.add(stallFrame(654, '#9a5bb0', true));
b.add(gear(600, 846, 17, 9, brass, '#8f4f16') + gear(654, 842, 21, 10, copper, '#7c3c14') + gear(708, 846, 17, 9, '#8d9aa5', '#5d6a72'));
b.add('<path d="M564 824 L564 848" stroke="#8f4f16" stroke-width="2.8"/>');
b.add(gear(564, 868, 16, 8, brass, '#8f4f16'));
b.add(gear(616, 874, 18, 9, copper, '#7c3c14') + gear(646, 882, 13, 8, brass, '#8f4f16'));
b.add('<g transform="rotate(24 698 866)"><rect x="694" y="858" width="7" height="36" rx="3" fill="#8a5a2e"/><rect x="683" y="844" width="30" height="15" rx="4" fill="#8d9aa5" stroke="#5d6a72" stroke-width="2.6"/></g>');

// ---- foreground, extended to the bottom edge: lamps whose
// heads rise into the gate window, stacked crates, a barrel,
// chain swags down to the giant dropped pocket watch, and a
// scatter of gears touching y~1180 ----
b.add(b.lampPost(40, 1030, 1.15, true) + b.lampPost(760, 1030, 1.15, true));
b.add(b.crate(52, 1022, 88, '#6e4525', '#46300f'));
b.add(b.crate(64, 977, 58, '#8a5a2e', '#543e20'));
b.add(gear(196, 1096, 30, 9, copper, '#7c3c14') + gear(242, 1118, 20, 8, brass, '#8f4f16'));
b.add(b.barrel(676, 1024, 56, '#8a5a2e', '#543e20'));
b.add(b.crate(590, 1038, 62, '#6e4525', '#46300f'));
b.add(gear(616, 1112, 24, 9, brass, '#8f4f16'));
b.add('<path d="M348 958 Q246 910 152 940" fill="none" stroke="' + brass + '" stroke-width="4"/>');
b.add('<path d="M452 958 Q554 910 648 940" fill="none" stroke="' + brass + '" stroke-width="4"/>');
b.add('<circle cx="286" cy="928" r="5" fill="' + brass + '"/><circle cx="222" cy="934" r="5" fill="' + brass + '"/><circle cx="514" cy="928" r="5" fill="' + brass + '"/><circle cx="578" cy="934" r="5" fill="' + brass + '"/>');
b.add(watch(400, 1016, 58, brass, 5.6, 2.4));
b.add(gear(118, 1150, 14, 8, brass, '#8f4f16') + gear(688, 1146, 15, 8, copper, '#7c3c14') + gear(300, 1172, 11, 8, '#8d9aa5', '#5d6a72') + gear(516, 1162, 12, 8, brass, '#8f4f16') + gear(66, 1122, 10, 8, copper, '#7c3c14') + gear(738, 1124, 10, 8, brass, '#8f4f16'));
b.grain(280); b.vignette();
return b.svg();
}

// ================================================================
// 741-750 · THE PHOENIX (L750) — the wave's signature scene.
// A friendly phoenix rises over the harbour at dusk: layered
// coral-and-gold wings, a plump round body, a gentle face,
// sparks and feather-motes drifting down to the water, where a
// small ferry waits and a signal gantry nods to Splitworks.
// Radiant, never scary: no flames near anything that burns.
// ================================================================
function scene741() {
const b = new Scene(741750, 'f741');
const gold = b.lin('gold', [[0, '#ffe9a3'], [0.5, '#f9b53e'], [1, '#e8762a']], 0.3);
const coral = b.lin('coral', [[0, '#ffb37a'], [0.45, '#f97b4a'], [1, '#e5484d']], 0.3);
const sea = b.lin('sea', [[0, '#5e6fb8'], [0.55, '#3a4a8c'], [1, '#232c5c']]);
const glow = b.rad('pglow', [[0, '#ffd98a', 0.95], [0.55, '#f9a53e', 0.45], [1, '#f97b4a', 0]]);
b.duskSky('#2c2350', '#5e2f68', '#c65b6e', 128, 150);
// harbour silhouette: roofs left, signal gantry right
b.add('<g fill="#241a3e"><path d="M0 486 L0 408 L70 408 L70 486 Z"/><path d="M-6 412 L35 378 L76 412 Z"/><path d="M84 486 L84 428 L150 428 L150 486 Z"/><path d="M76 432 L117 402 L158 432 Z"/></g>');
b.add('<g fill="#241a3e"><rect x="700" y="352" width="11" height="134"/><rect x="762" y="352" width="11" height="134"/><rect x="694" y="344" width="86" height="11" rx="4"/></g>');
b.add('<circle cx="706" cy="376" r="6" fill="#57c46a"/><circle cx="736" cy="376" r="6" fill="#e5484d"/><circle cx="766" cy="376" r="6" fill="#3a4650"/>');
b.add('<rect x="30" y="438" width="14" height="18" rx="3" fill="#ffd98a" opacity="0.9"/><rect x="104" y="452" width="12" height="15" rx="3" fill="#ffd98a" opacity="0.8"/>');
// sea
b.add('<rect x="0" y="480" width="800" height="720" fill="' + sea + '"/>');
// phoenix glow halo
b.add('<circle cx="400" cy="620" r="330" fill="' + glow + '"/>');
// tail ribbons: long layered plumes sweeping down to the water
const plume = (x0, y0, x1, y1, x2, y2, col, w) => '<path d="M' + x0 + ' ' + y0 + ' Q' + x1 + ' ' + y1 + ' ' + x2 + ' ' + y2 + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round"/>';
b.add(plume(372, 742, 300, 880, 238, 1052, '#e5484d', 26) + plume(388, 756, 356, 900, 330, 1086, '#f97b4a', 24) + plume(412, 756, 448, 902, 472, 1088, '#f97b4a', 24) + plume(430, 740, 502, 878, 566, 1050, '#e5484d', 26));
b.add(plume(380, 748, 322, 884, 282, 1036, '#f9b53e', 13) + plume(420, 748, 480, 884, 522, 1038, '#f9b53e', 13));
// wings: three layered feather arcs per side
const wing = (sgn) => {
let s = '';
const rows = [[0, 0, 218, '#e5484d'], [-6, 26, 186, '#f97b4a'], [-10, 52, 152, '#f9b53e']];
for (const rw of rows) {
for (let i = 0; i < 7; i++) {
const t = i / 6, ang = (-0.32 - t * 0.85), len = rw[2] * (1 - t * 0.22);
const bx = 400 + sgn * (52 + rw[0]), by = 592 + rw[1];
const tx = bx + sgn * len * Math.cos(ang) * 1.0, ty = by + len * Math.sin(ang) - 26 * t;
s += '<path d="M' + bx.toFixed(0) + ' ' + by + ' Q' + (bx + sgn * len * 0.55).toFixed(0) + ' ' + (by - 44 - t * 18).toFixed(0) + ' ' + tx.toFixed(0) + ' ' + ty.toFixed(0) + ' Q' + (bx + sgn * len * 0.5).toFixed(0) + ' ' + (by + 30).toFixed(0) + ' ' + bx.toFixed(0) + ' ' + (by + 16) + ' Z" fill="' + rw[3] + '" opacity="0.96"/>';
}
}
return s;
};
b.add(wing(-1) + wing(1));
// body: plump teardrop, gold breast
b.add('<path d="M400 520 Q478 560 472 668 Q466 762 400 782 Q334 762 328 668 Q322 560 400 520 Z" fill="' + coral + '"/>');
b.add('<path d="M400 596 Q448 622 444 690 Q440 748 400 762 Q360 748 356 690 Q352 622 400 596 Z" fill="' + gold + '" opacity="0.95"/>');
for (let i = 0; i < 5; i++) b.add('<path d="M' + (366 + i * 4) + ' ' + (640 + i * 24) + ' Q400 ' + (656 + i * 24) + ' ' + (434 - i * 4) + ' ' + (640 + i * 24) + '" fill="none" stroke="#e8762a" stroke-width="4" opacity="0.55"/>');
// head: round, crest plumes, gentle face
b.add('<circle cx="400" cy="492" r="66" fill="' + coral + '"/>');
b.add('<ellipse cx="400" cy="516" rx="40" ry="30" fill="' + gold + '" opacity="0.9"/>');
for (const cr of [[-26, -58, -52, -104], [0, -66, 0, -118], [26, -58, 52, -104]]) {
b.add('<path d="M' + (400 + cr[0]) + ' ' + (492 + cr[1]) + ' Q' + (400 + cr[2] * 0.7) + ' ' + (492 + cr[3] * 0.7) + ' ' + (400 + cr[2]) + ' ' + (492 + cr[3]) + '" fill="none" stroke="#f9b53e" stroke-width="11" stroke-linecap="round"/>');
b.add('<circle cx="' + (400 + cr[2]) + '" cy="' + (492 + cr[3]) + '" r="8" fill="#e5484d"/>');
}
b.add('<path d="M372 488 q12 10 24 0 M404 488 q12 10 24 0" stroke="#5e2410" stroke-width="4.6" fill="none" stroke-linecap="round"/>');
b.add('<path d="M388 512 L412 512 L400 528 Z" fill="#e79a3c" stroke="#c06f1d" stroke-width="2.6"/>');
b.add('<circle cx="356" cy="508" r="9" fill="#f97b6a" opacity="0.65"/><circle cx="444" cy="508" r="9" fill="#f97b6a" opacity="0.65"/>');
// little feet tucked under
b.add('<path d="M368 778 l-8 14 M384 782 l-3 14 M416 782 l3 14 M432 778 l8 14" stroke="#e79a3c" stroke-width="6" stroke-linecap="round"/>');
// drifting sparks + feather motes
let sp = '';
for (let i = 0; i < 170; i++) { const x = b.rr(40, 760), y = b.rr(430, 1130); sp += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(1.6, 4).toFixed(1) + '" fill="' + (b.R() < 0.5 ? '#ffd98a' : '#f9a53e') + '" opacity="' + b.rr(0.35, 0.9).toFixed(2) + '"/>'; }
for (let i = 0; i < 30; i++) { const x = b.rr(90, 710), y = b.rr(700, 1120), a = b.rr(0, 180); sp += '<path d="M0 -11 Q7 0 0 11 Q-7 0 0 -11 Z" fill="' + (b.R() < 0.5 ? '#f97b4a' : '#f9b53e') + '" opacity="0.8" transform="translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ') rotate(' + a.toFixed(0) + ')"/>'; }
b.add(sp);
// ferry waiting below, small and calm
b.add('<g><path d="M84 1036 L236 1036 L220 1064 L100 1064 Z" fill="#123a6e"/><rect x="112" y="1006" width="94" height="30" rx="7" fill="#fdf3da"/><rect x="126" y="1012" width="15" height="12" rx="3" fill="#ffd98a"/><rect x="150" y="1012" width="15" height="12" rx="3" fill="#ffd98a"/><rect x="174" y="1012" width="15" height="12" rx="3" fill="#ffd98a"/><rect x="152" y="984" width="12" height="24" fill="#241a3e"/><circle cx="158" cy="978" r="5" fill="#ffd98a"/></g>');
b.add('<g><circle cx="676" cy="1066" r="17" fill="#e5484d"/><rect x="660" y="1062" width="32" height="7" fill="#fdf3da"/><path d="M676 1032 L676 1049" stroke="#241a3e" stroke-width="4"/></g>');
// water sparkle + phoenix reflection shimmer
let w = '';
for (let i = 0; i < 200; i++) { const x = b.rr(10, 790), y = b.rr(880, 1180); w += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q8 -4 16 0" stroke="' + (b.R() < 0.4 ? '#f9a53e' : '#aec6f5') + '" stroke-width="2.4" fill="none" opacity="' + b.rr(0.3, 0.75).toFixed(2) + '"/>'; }
for (let i = 0; i < 26; i++) { const x = 400 + b.rr(-90, 90), y = b.rr(820, 1140); w += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q12 -5 24 0" stroke="#f97b4a" stroke-width="3.4" fill="none" opacity="' + b.rr(0.4, 0.8).toFixed(2) + '"/>'; }
b.add(w);
b.grain(520); b.vignette();
return b.svg();
}
// ================================================================
// 751-760 · OLD TOWN GATE (L760) — the ferry landing: a big
// friendly ferry nosing into the Old Town landing, bunting over
// the quay, market carts waiting, water at the foot.
// ================================================================
function scene751() {
const b = new Scene(751760, 'f751');
const sea = b.lin('sea', [[0, '#7ec3e8'], [0.5, '#3f8fd2'], [1, '#1673b8']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 620, 196, 80, '#ffedb8');
b.add('<g fill="#7a3b8f"><path d="M8 452 L8 366 L96 366 L96 452 Z"/><path d="M-2 370 L52 330 L106 370 Z" fill="#4c2560"/><path d="M640 452 L640 380 L724 380 L724 452 Z"/><path d="M630 384 L682 348 L734 384 Z" fill="#4c2560"/></g>');
b.add('<rect x="34" y="396" width="17" height="21" rx="4" fill="#ffe9ae"/><rect x="662" y="408" width="16" height="20" rx="4" fill="#ffe9ae"/>');
b.add('<rect x="0" y="430" width="800" height="58" fill="' + sea + '"/>');
for (let i = 0; i < 40; i++) b.add('<path d="M' + b.rr(6, 770).toFixed(0) + ' ' + b.rr(440, 480).toFixed(0) + ' q10 -5 20 0" stroke="#eaf7ff" stroke-width="2.6" fill="none" opacity="0.65"/>');
// quay
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 420);
b.cobbles(520, '#a08b62', '#8f7752', '#5d4630');
b.add('<rect x="0" y="486" width="800" height="26" fill="#5d4630"/>');
for (let i = 0; i < 11; i++) b.add('<rect x="' + (16 + i * 74) + '" y="470" width="11" height="44" rx="4" fill="#4e3823"/>');
// FERRY hero, front-on
b.add('<ellipse cx="400" cy="986" rx="238" ry="26" fill="#0d3a5e" opacity="0.35"/>');
b.add('<path d="M196 830 L604 830 L566 958 Q400 984 234 958 Z" fill="#c94f2e"/>');
b.add('<path d="M196 830 L604 830 L596 872 L204 872 Z" fill="#fdf3da"/>');
for (let i = 0; i < 7; i++) b.add('<circle cx="' + (252 + i * 50) + '" cy="916" r="11" fill="#ffe9ae" stroke="#93381f" stroke-width="3"/>');
b.add('<rect x="238" y="668" width="324" height="164" rx="20" fill="#fdf3da" stroke="#b8a888" stroke-width="4"/>');
for (let i = 0; i < 4; i++) b.add('<rect x="' + (266 + i * 76) + '" y="700" width="56" height="66" rx="10" fill="' + winG + '" stroke="#37474e" stroke-width="4"/>');
b.add('<rect x="252" y="588" width="296" height="82" rx="18" fill="#fdf3da" stroke="#b8a888" stroke-width="4"/>');
for (let i = 0; i < 3; i++) b.add('<rect x="' + (300 + i * 76) + '" y="608" width="52" height="44" rx="9" fill="' + winG + '" stroke="#37474e" stroke-width="4"/>');
b.add('<path d="M226 588 Q400 540 574 588 L574 606 L226 606 Z" fill="#e5484d"/>');
b.add('<rect x="382" y="496" width="36" height="58" rx="7" fill="#37474e"/>');
b.add('<circle cx="400" cy="486" r="9" fill="#ffd98a"/>');
for (let i = 0; i < 4; i++) b.add('<circle cx="' + (404 + i * 7) + '" cy="' + (466 - i * 16) + '" r="' + (6 + i * 2.2) + '" fill="#fff3d0" opacity="' + (0.5 - i * 0.06) + '"/>');
b.add('<path d="M238 588 L168 520 M562 588 L632 520" stroke="#37474e" stroke-width="5"/>');
b.add('<circle cx="168" cy="512" r="13" fill="#e5484d"/><circle cx="632" cy="512" r="13" fill="#57c46a"/>');
b.add(b.bunting(238, 560, 562, 560, 8, ['#e8572a', '#ffd21f', '#1b7f86', '#e5484d'], 44));
// market carts waiting on the quay
const cart = (x, y, col) => '<g><rect x="' + x + '" y="' + y + '" width="104" height="58" rx="9" fill="' + col + '" stroke="#5d3a1a" stroke-width="4"/><path d="M' + x + ' ' + y + ' L' + (x + 104) + ' ' + y + '" stroke="#5d3a1a" stroke-width="4"/><circle cx="' + (x + 24) + '" cy="' + (y + 66) + '" r="13" fill="#4a3418"/><circle cx="' + (x + 80) + '" cy="' + (y + 66) + '" r="13" fill="#4a3418"/><path d="M' + (x + 104) + ' ' + (y + 16) + ' L' + (x + 128) + ' ' + (y + 44) + '" stroke="#5d3a1a" stroke-width="6"/></g>';
b.add(cart(66, 900, '#f5b82e') + cart(630, 900, '#1b7f86'));
b.add(b.pumpkin(104, 884, 22, '#e8762a') + b.pumpkin(140, 890, 17, '#f08a35') + b.pumpkin(676, 884, 21, '#e8762a'));
b.add(b.lampPost(150, 700, 1.1, true) + b.lampPost(650, 700, 1.1, true));
// water at the foot with sparkle
b.add('<rect x="0" y="1050" width="800" height="150" fill="' + sea + '"/>');
for (let i = 0; i < 44; i++) b.add('<path d="M' + b.rr(8, 770).toFixed(0) + ' ' + b.rr(1066, 1180).toFixed(0) + ' q10 -5 20 0" stroke="#eaf7ff" stroke-width="2.6" fill="none" opacity="0.7"/>');
b.grain(380); b.vignette();
return b.svg();
}

// ================================================================
// 761-770 · SPLITWORKS GATE (L770) — the breakdown crane: a
// great lattice rail crane lifting a wagon body clear of its
// bogies, works hut and tool crates below.
// ================================================================
function scene761() {
const b = new Scene(761770, 'f761');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const steel = b.lin('steel', [[0, '#8fa5ae'], [1, '#54666e']], 0.2);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 190, 214, 82, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M600 478 L600 372 L706 340 L800 372 L800 478 Z"/><path d="M588 378 L706 334 L812 378 L798 394 L706 356 L614 394 Z" fill="#75512c"/><rect x="96" y="398" width="20" height="80"/><rect x="92" y="388" width="28" height="13" rx="3"/></g>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (112 + i * 6) + '" cy="' + (372 - i * 17) + '" r="' + (6 + i * 2.4) + '" fill="#fff3d0" opacity="' + (0.46 - i * 0.05) + '"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 780);
b.track(400, 96, 17); b.track(70, 56, 12); b.track(730, 56, 12);
// crane: carrier + lattice jib angled up-left, hook + chains
b.add('<ellipse cx="470" cy="1000" rx="215" ry="24" fill="#3d2c16" opacity="0.3"/>');
b.add('<rect x="330" y="918" width="280" height="64" rx="14" fill="' + steel + '" stroke="#37474e" stroke-width="5"/>');
for (const wx of [376, 452, 528, 576]) b.add('<circle cx="' + wx + '" cy="992" r="25" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="' + wx + '" cy="992" r="9" fill="#66757c"/>');
b.add('<rect x="428" y="836" width="96" height="84" rx="12" fill="#54666e" stroke="#37474e" stroke-width="5"/>');
b.add('<rect x="446" y="852" width="60" height="40" rx="8" fill="#ffe9ae" stroke="#37474e" stroke-width="4"/>');
let jib = '<g stroke="#37474e" stroke-width="9" stroke-linecap="round">';
jib += '<path d="M470 842 L196 486"/><path d="M516 842 L262 486"/>';
jib += '</g><g stroke="#37474e" stroke-width="4.4">';
for (let i = 1; i < 7; i++) { const t = i / 7; jib += '<path d="M' + (470 - 274 * t).toFixed(0) + ' ' + (842 - 356 * t).toFixed(0) + ' L' + (516 - 254 * t).toFixed(0) + ' ' + (842 - 356 * t).toFixed(0) + '"/>'; }
for (let i = 0; i < 6; i++) { const t0 = i / 7, t1 = (i + 1) / 7; jib += '<path d="M' + (470 - 274 * t0).toFixed(0) + ' ' + (842 - 356 * t0).toFixed(0) + ' L' + (516 - 254 * t1).toFixed(0) + ' ' + (842 - 356 * t1).toFixed(0) + ' M' + (516 - 254 * t0).toFixed(0) + ' ' + (842 - 356 * t0).toFixed(0) + ' L' + (470 - 274 * t1).toFixed(0) + ' ' + (842 - 356 * t1).toFixed(0) + '"/>'; }
jib += '</g>';
jib += '<path d="M228 486 L228 566" stroke="#26333a" stroke-width="5"/>';
jib += '<path d="M228 566 L176 640 M228 566 L280 640" stroke="#26333a" stroke-width="4.4"/>';
b.add(jib);
// lifted wagon body (no bogies — they sit below, waiting)
b.add('<g><rect x="120" y="640" width="216" height="104" rx="14" fill="#e8572a" stroke="#93381f" stroke-width="5"/><path d="M120 692 L336 692" stroke="#93381f" stroke-width="4" opacity="0.55"/><rect x="146" y="664" width="52" height="40" rx="8" fill="#ffe9ae" stroke="#93381f" stroke-width="4"/><rect x="258" y="664" width="52" height="40" rx="8" fill="#ffe9ae" stroke="#93381f" stroke-width="4"/></g>');
b.add('<g fill="#2c3438"><rect x="140" y="906" width="80" height="26" rx="8"/><rect x="248" y="906" width="80" height="26" rx="8"/><circle cx="162" cy="946" r="17"/><circle cx="198" cy="946" r="17"/><circle cx="270" cy="946" r="17"/><circle cx="306" cy="946" r="17"/></g>');
// works hut + crates + spare gear
b.add('<g><path d="M636 1010 L636 924 L716 924 L716 1010 Z" fill="#8a5a34"/><path d="M626 928 L676 892 L726 928 Z" fill="#5d3a1a"/><rect x="658" y="952" width="34" height="58" rx="6" fill="#ffe9ae" stroke="#5d3a1a" stroke-width="4"/></g>');
b.add(b.crate(84, 1030, 84, '#a9743f', '#5d3a1a') + b.crate(452, 1058, 76, '#b5854e', '#5d3a1a'));
b.add('<path d="' + gearD(560, 1086, 26, 19, 8, 0.2) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/><circle cx="560" cy="1086" r="8" fill="#86643f" stroke="#8f4f16" stroke-width="3"/>');
b.grass(16, (x, y) => x > 280 && x < 640 && y > 800);
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 771-780 · OLD TOWN GATE (L780) — the winter market: snow-
// dusted stalls, strings of lanterns, a big fir with a star,
// a cocoa cart breathing steam curls, dusk sky.
// ================================================================
function scene771() {
const b = new Scene(771780, 'f771');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.duskSky('#2e2a55', '#5e3f7d', '#a85c78', 150, 150);
// rooftops with snow caps
b.add('<g fill="#4c2560"><path d="M10 486 L10 396 L110 396 L110 486 Z"/><path d="M0 400 L60 362 L120 400 Z"/><path d="M640 486 L640 388 L750 388 L750 486 Z"/><path d="M628 392 L695 350 L762 392 Z"/></g>');
b.add('<g fill="#fdf6ec"><path d="M0 400 L60 362 L120 400 L104 402 L60 374 L16 402 Z"/><path d="M628 392 L695 350 L762 392 L746 394 L695 362 L644 394 Z"/></g>');
b.add('<rect x="38" y="424" width="16" height="20" rx="4" fill="#ffe9ae"/><rect x="668" y="418" width="16" height="20" rx="4" fill="#ffe9ae"/>');
// snow ground
b.add('<rect x="0" y="452" width="800" height="748" fill="#e9eef7"/>');
for (let i = 0; i < 38; i++) b.add('<ellipse cx="' + b.rr(20, 780).toFixed(0) + '" cy="' + b.rr(500, 1180).toFixed(0) + '" rx="' + b.rr(40, 120).toFixed(0) + '" ry="' + b.rr(9, 24).toFixed(0) + '" fill="#ffffff" opacity="' + b.rr(0.35, 0.7).toFixed(2) + '"/>');
let sn = '';
for (let i = 0; i < 700; i++) sn += '<circle cx="' + b.rr(6, 794).toFixed(0) + '" cy="' + b.rr(470, 1190).toFixed(0) + '" r="' + b.rr(1.4, 4).toFixed(1) + '" fill="#ffffff" opacity="' + b.rr(0.3, 0.75).toFixed(2) + '"/>';
b.add(sn);
let snf = '';
for (let i = 0; i < 260; i++) snf += '<ellipse cx="' + b.rr(6, 794).toFixed(0) + '" cy="' + b.rr(470, 1190).toFixed(0) + '" rx="' + b.rr(1.4, 3.4).toFixed(1) + '" ry="' + b.rr(0.9, 2).toFixed(1) + '" fill="' + (b.R() < 0.6 ? '#ffffff' : '#cdd9ec') + '" opacity="' + b.rr(0.3, 0.6).toFixed(2) + '"/>';
b.add(snf);
// the great fir, centre-back
b.add('<rect x="388" y="700" width="24" height="96" rx="6" fill="#6e4f30"/>');
const tier = (cy, w, col) => '<path d="M' + (400 - w) + ' ' + cy + ' Q400 ' + (cy - w * 0.85) + ' ' + (400 + w) + ' ' + cy + ' Q400 ' + (cy + w * 0.30) + ' ' + (400 - w) + ' ' + cy + ' Z" fill="' + col + '"/>';
b.add(tier(716, 218, '#2e6b46') + tier(618, 178, '#357a50') + tier(524, 136, '#2e6b46') + tier(440, 94, '#357a50'));
b.add('<path d="M400 300 L409 324 L434 325 L415 340 L422 364 L400 350 L378 364 L385 340 L366 325 L391 324 Z" fill="#ffd21f" stroke="#e79a3c" stroke-width="3"/>');
for (const tg of [[716, 218], [618, 178], [524, 136], [440, 94]]) { for (let i = 0; i < 9; i++) { const a = b.rr(0, 6.28), fr = Math.sqrt(b.R()); const x = 400 + Math.cos(a) * tg[1] * 0.8 * fr, y = tg[0] - 2 + Math.sin(a) * tg[1] * 0.19 * fr; b.add('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + b.rr(4, 7).toFixed(0) + '" fill="' + ['#e5484d', '#ffd21f', '#3f8fd2', '#f9a53e'][(b.R() * 4) | 0] + '"/>'); } }
b.add('<path d="M196 690 Q400 760 604 690" stroke="#f6cd7d" stroke-width="3" fill="none"/>');
for (let i = 0; i < 9; i++) { const t = (i + 1) / 10, x = 196 + 408 * t, y = 690 + 44 * Math.sin(t * Math.PI); b.add('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="7" fill="#ffd98a" opacity="0.95"/>'); }
// stalls left and right with snowy awnings
const stall = (x, col) => '<g><ellipse cx="' + (x + 84) + '" cy="916" rx="102" ry="11" fill="#c9d4e6" opacity="0.85"/><rect x="' + (x + 8) + '" y="812" width="11" height="96" fill="#54381c"/><rect x="' + (x + 149) + '" y="812" width="11" height="96" fill="#54381c"/><rect x="' + x + '" y="806" width="168" height="12" rx="5" fill="#e8eef7"/><path d="M' + x + ' 806 L' + (x + 84) + ' 748 L' + (x + 168) + ' 806 Z" fill="' + col + '"/><rect x="' + (x + 10) + '" y="818" width="148" height="88" rx="8" fill="#6e4525"/><rect x="' + (x + 22) + '" y="832" width="124" height="40" rx="7" fill="' + winG + '" opacity="0.92"/></g>';
b.add(stall(52, '#e5484d') + stall(580, '#1b7f86'));
b.add(b.pumpkin(96, 940, 20, '#e8762a') + b.pumpkin(640, 940, 20, '#e8762a'));
// cocoa cart centre-front with steam curls
b.add('<g><rect x="316" y="952" width="168" height="86" rx="12" fill="#8a4aa3" stroke="#4c2560" stroke-width="5"/><rect x="316" y="952" width="168" height="26" rx="12" fill="#fdf3da"/><circle cx="348" cy="1052" r="16" fill="#37474e"/><circle cx="452" cy="1052" r="16" fill="#37474e"/><rect x="356" y="896" width="88" height="58" rx="10" fill="#c0ccd2" stroke="#66757c" stroke-width="4"/><path d="M372 896 Q366 866 380 850 M400 896 Q394 862 410 844 M428 896 Q424 868 436 852" stroke="#ffffff" stroke-width="6" fill="none" opacity="0.75" stroke-linecap="round"/></g>');
b.add(b.lampPost(240, 900, 1.15, true) + b.lampPost(560, 900, 1.15, true));
// falling snow over everything
let sf = '';
for (let i = 0; i < 190; i++) sf += '<circle cx="' + b.rr(4, 796).toFixed(0) + '" cy="' + b.rr(10, 1150).toFixed(0) + '" r="' + b.rr(1.6, 3.8).toFixed(1) + '" fill="#ffffff" opacity="' + b.rr(0.35, 0.85).toFixed(2) + '"/>';
b.add(sf);
b.vignette();
return b.svg();
}

// ================================================================
// 781-790 · SPLITWORKS GATE (L790) — the mail train at dusk:
// a coral mail van front-on with glowing windows, sacks and
// trolleys on the platform, pigeons settling on the gantry.
// ================================================================
function scene781() {
const b = new Scene(781790, 'f781');
const coral = b.lin('coral', [[0, '#ffb37a'], [0.45, '#f97b4a'], [1, '#d94f43']], 0.3);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.duskSky('#33254f', '#6d3560', '#c65b6e', 660, 158);
b.add('<g fill="#241a3e"><path d="M0 486 L0 400 L96 400 L96 486 Z"/><path d="M-4 404 L48 368 L100 404 Z"/><rect x="700" y="330" width="11" height="156"/><rect x="760" y="330" width="11" height="156"/><rect x="694" y="322" width="84" height="11" rx="4"/></g>');
for (let i = 0; i < 5; i++) b.add('<ellipse cx="' + (716 + i * 13) + '" cy="' + (312 - (i % 2) * 7) + '" rx="9" ry="6" fill="#241a3e"/>');
b.add('<circle cx="706" cy="352" r="6" fill="#57c46a"/><circle cx="736" cy="352" r="6" fill="#e5484d"/>');
b.ground('#7a5a70', '#654a5e', '#4e3846', ['#3d2c36', '#9a7c8c', '#b094a4', '#2e2130'], 760);
b.track(400, 96, 17);
b.add('<rect x="0" y="880" width="196" height="320" fill="#5e4453"/><rect x="604" y="880" width="196" height="320" fill="#5e4453"/>');
b.add('<rect x="0" y="880" width="196" height="12" fill="#ffd98a" opacity="0.5"/><rect x="604" y="880" width="196" height="12" fill="#ffd98a" opacity="0.5"/>');
// MAIL VAN hero, front-on (blank roundel — no lettering)
b.add('<ellipse cx="400" cy="992" rx="222" ry="27" fill="#241a30" opacity="0.35"/>');
b.add('<path d="M256 640 Q256 566 332 546 L468 546 Q544 566 544 640 L544 916 Q544 950 510 950 L290 950 Q256 950 256 916 Z" fill="' + coral + '" stroke="#93381f" stroke-width="6"/>');
b.add('<path d="M256 640 Q256 566 332 546 L468 546 Q544 566 544 640 L544 668 L256 668 Z" fill="#fdf3da" opacity="0.94"/>');
b.add('<circle cx="400" cy="600" r="25" fill="#fdf3da" stroke="#c06f1d" stroke-width="5"/>');
b.add('<path d="M400 582 L405 594 L418 595 L408 603 L411 616 L400 609 L389 616 L392 603 L382 595 L395 594 Z" fill="#e79a3c"/>');
b.add('<rect x="300" y="692" width="200" height="112" rx="24" fill="' + winG + '" stroke="#93381f" stroke-width="6"/>');
b.add('<path d="M400 692 L400 804 M300 748 L500 748" stroke="#93381f" stroke-width="5" opacity="0.7"/>');
for (const hx of [304, 496]) { b.add('<circle cx="' + hx + '" cy="866" r="28" fill="#ffd98a" opacity="0.32"/>'); b.add('<circle cx="' + hx + '" cy="866" r="17" fill="#fff8e2" stroke="#c06f1d" stroke-width="4"/>'); }
b.add('<rect x="264" y="926" width="272" height="25" rx="9" fill="#37474e"/>');
for (const wx of [318, 482]) b.add('<circle cx="' + wx + '" cy="968" r="31" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="' + wx + '" cy="968" r="11" fill="#66757c"/>');
// mail sacks + trolleys on both platforms
const sack = (x, y, s, col) => '<path d="M' + x + ' ' + y + ' Q' + (x - 20 * s) + ' ' + (y - 44 * s) + ' ' + (x - 4 * s) + ' ' + (y - 58 * s) + ' Q' + (x + 4 * s) + ' ' + (y - 66 * s) + ' ' + (x + 10 * s) + ' ' + (y - 56 * s) + ' Q' + (x + 24 * s) + ' ' + (y - 40 * s) + ' ' + x + ' ' + y + ' Z" fill="' + col + '" stroke="#5d3a1a" stroke-width="3"/>';
b.add(sack(96, 1006, 1.1, '#c9a86a') + sack(140, 1014, 0.9, '#b8945a') + sack(690, 1006, 1.05, '#c9a86a') + sack(646, 1016, 0.85, '#b8945a'));
const trolley = (x, y) => '<g><rect x="' + x + '" y="' + y + '" width="96" height="12" rx="5" fill="#66757c"/><rect x="' + (x + 6) + '" y="' + (y - 34) + '" width="10" height="36" fill="#66757c"/><rect x="' + (x + 80) + '" y="' + (y - 34) + '" width="10" height="36" fill="#66757c"/><circle cx="' + (x + 18) + '" cy="' + (y + 22) + '" r="10" fill="#37474e"/><circle cx="' + (x + 78) + '" cy="' + (y + 22) + '" r="10" fill="#37474e"/></g>';
b.add(trolley(52, 1080) + trolley(652, 1080));
b.add('<rect x="66" y="1022" width="66" height="30" rx="8" fill="#e8c268" stroke="#b98d3e" stroke-width="3.4"/><rect x="666" y="1022" width="66" height="30" rx="8" fill="#e8c268" stroke="#b98d3e" stroke-width="3.4"/>');
b.add(b.lampPost(216, 900, 1.1, true) + b.lampPost(584, 900, 1.1, true));
b.add('<path d="' + gearD(400, 1086, 24, 17, 8, 0.5) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.2"/>');
b.grain(420); b.vignette();
return b.svg();
}

// ================================================================
// 791-800 · OLD TOWN GATE (L800) — the bookbinder's row: arched
// shopfronts at dusk, stacks of blank-covered books, a cat
// reading the light in a glowing window, lanterns, cobbles.
// ================================================================
function scene791() {
const b = new Scene(791800, 'f791');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.duskSky('#37264f', '#63396b', '#b85c7e', 140, 156);
const shop = (x, w, h, col, dark) => '<rect x="' + x + '" y="' + (486 - h) + '" width="' + w + '" height="' + h + '" fill="' + col + '"/><path d="M' + (x - 8) + ' ' + (486 - h) + ' L' + (x + w / 2) + ' ' + (452 - h) + ' L' + (x + w + 8) + ' ' + (486 - h) + ' Z" fill="' + dark + '"/>';
b.add(shop(24, 158, 296, '#8a4aa3', '#54296e') + shop(196, 168, 340, '#7a3b8f', '#4c2560') + shop(378, 172, 308, '#9a5bb0', '#5e2f78') + shop(564, 156, 288, '#7a3b8f', '#4c2560'));
// arched glowing windows
for (const wx of [66, 240, 424, 606]) {
b.add('<path d="M' + wx + ' 486 L' + wx + ' 402 A37 34 0 0 1 ' + (wx + 74) + ' 402 L' + (wx + 74) + ' 486 Z" fill="' + winG + '" stroke="#4c2560" stroke-width="5"/>');
b.add('<path d="M' + (wx + 37) + ' 372 L' + (wx + 37) + ' 486 M' + wx + ' 436 L' + (wx + 74) + ' 436" stroke="#4c2560" stroke-width="3.6" opacity="0.65"/>');
}
// cat silhouette in the second window, book stacks in the third
b.add('<g fill="#4a2a10"><ellipse cx="277" cy="452" rx="21" ry="12"/><circle cx="294" cy="442" r="9"/><path d="M287 435 L285 426 L293 432 M300 435 L303 426 L295 432 Z"/><path d="M258 450 Q246 442 250 432" stroke="#4a2a10" stroke-width="5" fill="none" stroke-linecap="round"/></g>');
b.add('<g><rect x="440" y="446" width="42" height="11" rx="3" fill="#e5484d"/><rect x="444" y="435" width="36" height="11" rx="3" fill="#1b7f86"/><rect x="448" y="424" width="30" height="11" rx="3" fill="#f5b82e"/></g>');
b.ground('#6d5570', '#584562', '#463650', ['#3c2c42', '#8a7694', '#a08bb0', '#2e2133'], 380);
b.cobbles(500, '#8f7ba0', '#7a688c', '#463650');
// foreground book stacks (blank covers, ribbon markers)
const stack = (x, y, n) => {
let s = '';
for (let i = 0; i < n; i++) { const w = 92 - i * 9, col = ['#e5484d', '#1b7f86', '#f5b82e', '#7a3b8f', '#3f8fd2'][i % 5]; s += '<rect x="' + (x - w / 2) + '" y="' + (y - i * 21) + '" width="' + w + '" height="19" rx="5" fill="' + col + '" stroke="#3a2410" stroke-width="2.6"/><rect x="' + (x - w / 2 + 7) + '" y="' + (y - i * 21) + '" width="6" height="19" fill="#fdf3da" opacity="0.75"/>'; }
return s;
};
b.add(stack(150, 1060, 5) + stack(652, 1060, 4) + stack(400, 1108, 3));
b.add('<path d="M376 1010 L424 1010 L416 1052 L384 1052 Z" fill="' + brass + '" opacity="0.9"/>');
b.add(b.lampPost(268, 830, 1.2, true) + b.lampPost(532, 830, 1.2, true));
b.add(b.bunting(268, 700, 532, 700, 6, ['#f6cd7d', '#e79a3c', '#e8572a'], 46));
b.grain(400); b.vignette();
return b.svg();
}
// ================================================================
// 801-810 · SPLITWORKS GATE (L810) — the sleeper works: great
// stacks of timber sleepers under a spanning gantry crane,
// rail lengths, sawdust mounds, Market flower crates in front.
// ================================================================
function scene801() {
const b = new Scene(801810, 'f801');
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 250, 208, 84, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M612 478 L612 380 L714 348 L800 380 L800 478 Z"/><path d="M600 386 L714 342 L812 386 L798 400 L714 362 L614 400 Z" fill="#75512c"/><rect x="330" y="400" width="19" height="78"/><rect x="326" y="390" width="27" height="13" rx="3"/></g>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (345 + i * 6) + '" cy="' + (374 - i * 17) + '" r="' + (6 + i * 2.4) + '" fill="#fff3d0" opacity="' + (0.46 - i * 0.05) + '"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 780);
b.track(400, 84, 15);
// gantry crane spanning the yard
b.add('<g fill="#37474e"><rect x="96" y="470" width="16" height="330"/><rect x="688" y="470" width="16" height="330"/><rect x="84" y="452" width="632" height="20" rx="6"/></g>');
b.add('<g stroke="#37474e" stroke-width="4.4"><path d="M112 472 L688 700 M112 700 L688 472" opacity="0.55"/></g>');
b.add('<rect x="368" y="472" width="64" height="34" rx="7" fill="#54666e" stroke="#37474e" stroke-width="4"/>');
b.add('<path d="M400 506 L400 560" stroke="#26333a" stroke-width="5"/>');
b.add('<path d="M400 560 L356 606 M400 560 L444 606" stroke="#26333a" stroke-width="4.4"/>');
// sleeper stacks: neat timber piles left, centre (one lifted), right
const pile = (x, y, rows, w) => {
let s = '';
for (let r = 0; r < rows; r++) { const n = 5 - (r > 2 ? r - 2 : 0); for (let i = 0; i < n; i++) s += '<rect x="' + (x + i * (w / 5) + (r % 2) * 6) + '" y="' + (y - r * 27) + '" width="' + (w / 5 - 7) + '" height="24" rx="5" fill="' + wood + '" stroke="#5d3a1a" stroke-width="2.8"/>'; }
return s;
};
b.add(pile(66, 1006, 5, 250) + pile(492, 1006, 5, 250));
b.add('<g transform="rotate(-4 400 620)">' + pile(286, 648, 2, 228) + '</g>');
// rail lengths laid out + sawdust mounds
for (let i = 0; i < 4; i++) b.add('<rect x="' + (120 + i * 8) + '" y="' + (1052 + i * 22) + '" width="560" height="9" rx="4" fill="#8fa5ae"/>');
b.add('<path d="M120 1150 Q180 1086 240 1150 Z" fill="#d9b878"/><path d="M566 1156 Q620 1100 674 1156 Z" fill="#d9b878"/>');
// flower crates (Market foreground)
b.add(b.crate(300, 1064, 84, '#a9743f', '#5d3a1a') + b.crate(420, 1064, 84, '#b5854e', '#5d3a1a'));
for (const fl of [[322, 1048], [346, 1040], [444, 1048], [468, 1042]]) b.add('<circle cx="' + fl[0] + '" cy="' + fl[1] + '" r="11" fill="#e8572a"/><circle cx="' + fl[0] + '" cy="' + fl[1] + '" r="4.6" fill="#ffd21f"/>');
b.add('<path d="' + gearD(110, 880, 24, 17, 8, 0.3) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.2"/>');
b.grass(18, (x, y) => y > 1010);
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 811-820 · OLD TOWN GATE (L820) — the marina promenade: town
// wall and lamps, yacht masts and sails beyond, an ice-cream
// cart on the cobbles, gulls over sparkling water.
// ================================================================
function scene811() {
const b = new Scene(811820, 'f811');
const sea = b.lin('sea', [[0, '#7ec3e8'], [0.5, '#3f8fd2'], [1, '#1673b8']]);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 300, 190, 82, '#ffedb8');
// water + yachts beyond the wall
b.add('<rect x="0" y="356" width="800" height="132" fill="' + sea + '"/>');
const yacht = (x, s, sail) => '<g><path d="M' + x + ' 452 L' + x + ' ' + (452 - 128 * s) + '" stroke="#5d4630" stroke-width="' + (4.4 * s) + '"/><path d="M' + (x + 4 * s) + ' ' + (452 - 122 * s) + ' L' + (x + 52 * s) + ' 446 L' + (x + 4 * s) + ' 446 Z" fill="' + sail + '"/><path d="M' + (x - 4 * s) + ' ' + (452 - 108 * s) + ' L' + (x - 38 * s) + ' 446 L' + (x - 4 * s) + ' 446 Z" fill="#fdf3da"/><path d="M' + (x - 30 * s) + ' 452 L' + (x + 34 * s) + ' 452 L' + (x + 24 * s) + ' 466 L' + (x - 20 * s) + ' 466 Z" fill="#c94f2e"/></g>';
b.add(yacht(150, 1, '#ffffff') + yacht(330, 0.78, '#ffe9ae') + yacht(520, 0.9, '#ffffff') + yacht(680, 0.7, '#ffd6dd'));
for (let i = 0; i < 34; i++) b.add('<path d="M' + b.rr(6, 770).toFixed(0) + ' ' + b.rr(380, 470).toFixed(0) + ' q10 -5 20 0" stroke="#eaf7ff" stroke-width="2.6" fill="none" opacity="0.6"/>');
for (let i = 0; i < 6; i++) b.add('<path d="M' + (90 + i * 40) + ' ' + (140 + (i % 3) * 30) + ' q7 -7 14 0 q7 -7 14 0" stroke="#7a4d16" stroke-width="2.8" fill="none" opacity="0.55"/>');
// promenade wall + cobbles
b.add('<rect x="0" y="486" width="800" height="40" fill="#7a688c"/>');
for (let i = 0; i < 12; i++) b.add('<rect x="' + (10 + i * 68) + '" y="494" width="46" height="24" rx="5" fill="#8f7ba0"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 380);
b.cobbles(540, '#a08b62', '#8f7752', '#5d4630');
b.add(b.lampPost(110, 760, 1.2, true) + b.lampPost(690, 760, 1.2, true) + b.lampPost(400, 720, 1.05, true));
// ice-cream cart (cones drawn, never lettered)
b.add('<g><path d="M316 830 L484 830 L452 776 L348 776 Z" fill="#e5484d"/><path d="M330 776 L470 776 L470 792 L330 792 Z" fill="#fdf3da"/><rect x="330" y="830" width="140" height="76" rx="11" fill="#fdf3da" stroke="#b8a888" stroke-width="4"/><circle cx="356" cy="922" r="17" fill="#37474e"/><circle cx="444" cy="922" r="17" fill="#37474e"/><path d="M386 830 L400 786 L414 830 Z" fill="#e8c268"/><circle cx="400" cy="778" r="14" fill="#f97b9e"/><path d="M368 830 L376 796 L390 830 Z" fill="#e8c268"/><circle cx="379" cy="790" r="11" fill="#a9743f"/><path d="M422 830 L430 796 L444 830 Z" fill="#e8c268"/><circle cx="433" cy="790" r="11" fill="#fdf3da"/></g>');
b.add(b.bunting(110, 626, 400, 596, 5, ['#e8572a', '#ffd21f', '#1b7f86'], 40) + b.bunting(400, 596, 690, 626, 5, ['#e5484d', '#ffd21f', '#3f8fd2'], 40));
b.add(b.crate(120, 1010, 82, '#a9743f', '#5d3a1a') + b.barrel(610, 1036, 50, '#8a5a2e', '#543e20'));
b.grain(400); b.vignette();
return b.svg();
}

// ================================================================
// 821-830 · SPLITWORKS GATE (L830) — the circus train: striped
// wagons rolling side-on across the frame under bunting, a
// star-topped wagon, balloons tied to a crate. No cages, no
// acts — just the train, dressed for the fair.
// ================================================================
function scene821() {
const b = new Scene(821830, 'f821');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 660, 200, 80, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M16 478 L16 386 L118 354 L220 386 L220 478 Z"/><path d="M4 392 L118 346 L232 392 L218 406 L118 364 L18 406 Z" fill="#75512c"/><rect x="586" y="404" width="19" height="74"/><rect x="582" y="394" width="27" height="13" rx="3"/></g>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (601 + i * 6) + '" cy="' + (378 - i * 17) + '" r="' + (6 + i * 2.4) + '" fill="#fff3d0" opacity="' + (0.46 - i * 0.05) + '"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 780);
// side track: two long rails + sleepers
let tr = '<rect x="0" y="872" width="800" height="15" fill="#7d6242"/>';
for (let i = 0; i < 15; i++) tr += '<rect x="' + (8 + i * 54) + '" y="860" width="34" height="38" rx="4" fill="#6e4f30"/>';
tr += '<rect x="0" y="866" width="800" height="7" fill="#8fa5ae"/><rect x="0" y="884" width="800" height="7" fill="#8fa5ae"/>';
b.add(tr);
// loco (side-on, plump) pulling right
b.add('<g><path d="M496 862 L496 742 Q496 716 522 716 L560 716 L560 862 Z" fill="#14666b"/><rect x="560" y="762" width="150" height="100" rx="14" fill="#1b7f86"/><circle cx="610" cy="742" r="24" fill="#14666b"/><rect x="600" y="690" width="20" height="34" fill="#0d4a50"/><path d="M596 690 Q610 668 624 690 Z" fill="#0d4a50"/><path d="M700 800 L742 862 L700 862 Z" fill="#93381f"/><rect x="492" y="850" width="252" height="16" rx="6" fill="#e5484d"/><circle cx="540" cy="884" r="27" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="648" cy="884" r="27" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="712" cy="888" r="19" fill="#2c3438" stroke="#171d20" stroke-width="4"/><rect x="572" y="724" width="34" height="30" rx="7" fill="#ffe9ae" stroke="#0d4a50" stroke-width="4"/><path d="M520 706 Q560 660 640 668" stroke="#fff3d0" stroke-width="9" fill="none" opacity="0.55" stroke-linecap="round"/></g>');
// wagons (striped, star-topped)
const cwag = (x, colA, colB, star) => {
let s = '<g><rect x="' + x + '" y="742" width="196" height="120" rx="14" fill="' + colA + '"/>';
for (let i = 0; i < 4; i++) s += '<rect x="' + (x + 12 + i * 48) + '" y="742" width="24" height="120" fill="' + colB + '" opacity="0.85"/>';
s += '<rect x="' + x + '" y="742" width="196" height="120" rx="14" fill="none" stroke="#5d3a1a" stroke-width="4.4"/>';
s += '<circle cx="' + (x + 42) + '" cy="884" r="23" fill="#2c3438" stroke="#171d20" stroke-width="4"/><circle cx="' + (x + 154) + '" cy="884" r="23" fill="#2c3438" stroke="#171d20" stroke-width="4"/>';
if (star) s += '<path d="M' + (x + 98) + ' 690 L106 716 L133 717 L112 733 L119 759 L98 744 L77 759 L84 733 L63 717 L90 716 Z" fill="#ffd21f" stroke="#e79a3c" stroke-width="3" transform="translate(0 6)"/>';
return s + '</g>';
};
b.add(cwag(56, '#e5484d', '#fdf3da', true) + cwag(272, '#3f8fd2', '#fdf3da', false));
b.add('<rect x="252" y="806" width="22" height="10" fill="#37474e"/><rect x="468" y="806" width="30" height="10" fill="#37474e"/>');
b.add(b.bunting(40, 520, 760, 520, 13, ['#e5484d', '#ffd21f', '#1b7f86', '#e8572a'], 66));
b.add(b.bunting(40, 600, 760, 600, 13, ['#ffd21f', '#1b7f86', '#e5484d', '#e8572a'], 60));
// balloons on a crate + hay
b.add(b.crate(96, 1010, 86, '#a9743f', '#5d3a1a'));
for (const bl of [[120, 920, '#e5484d'], [152, 898, '#ffd21f'], [184, 922, '#3f8fd2']]) { b.add('<path d="M139 1010 Q' + bl[0] + ' ' + (bl[1] + 44) + ' ' + bl[0] + ' ' + (bl[1] + 22) + '" stroke="#5d3a1a" stroke-width="2.2" fill="none"/><ellipse cx="' + bl[0] + '" cy="' + bl[1] + '" rx="17" ry="21" fill="' + bl[2] + '"/>'); }
b.add('<g><rect x="600" y="976" width="122" height="62" rx="29" fill="#e8c268" stroke="#b98d3e" stroke-width="4"/><path d="M624 980 Q620 1006 624 1034 M661 976 L661 1038 M698 980 Q702 1006 698 1034" stroke="#b98d3e" stroke-width="4" fill="none" opacity="0.7"/></g>');
b.grass(20, (x, y) => y < 850 || y > 940);
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 831-840 · OLD TOWN GATE (L840) — the market hall: a great
// arched glass hall in morning light, cheese wheels and milk
// churns on the stalls, pigeons over the square.
// ================================================================
function scene831() {
const b = new Scene(831840, 'f831');
const glass = b.lin('glass', [[0, '#cfeef7'], [0.55, '#8fd0e8'], [1, '#5aa8cf']], 0.3);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#fff0bd', '#f9c168', '#f2a83e', 400, 186, 86, '#ffedb8');
// hall: brick ends + glass arch
b.add('<path d="M120 486 L120 330 Q400 190 680 330 L680 486 Z" fill="' + glass + '"/>');
for (let i = 0; i < 5; i++) b.add('<path d="M' + (168 + i * 6) + ' ' + (330 - i * 22) + ' Q400 ' + (196 - i * 8) + ' ' + (632 - i * 6) + ' ' + (330 - i * 22) + '" fill="none" stroke="#fdf3da" stroke-width="7" opacity="0.8"/>');
b.add('<path d="M120 486 L120 330 Q400 190 680 330 L680 486" fill="none" stroke="#7a3b8f" stroke-width="12"/>');
b.add('<rect x="84" y="330" width="52" height="156" fill="#7a3b8f"/><rect x="664" y="330" width="52" height="156" fill="#7a3b8f"/>');
b.add('<circle cx="400" cy="252" r="21" fill="#fdf3da" stroke="#c06f1d" stroke-width="4.6"/>');
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.add('<path d="M' + (400 + 13 * Math.cos(a)).toFixed(0) + ' ' + (252 + 13 * Math.sin(a)).toFixed(0) + ' L' + (400 + 18 * Math.cos(a)).toFixed(0) + ' ' + (252 + 18 * Math.sin(a)).toFixed(0) + '" stroke="#8f4f16" stroke-width="2.4"/>'); }
// grand doorway with glow
b.add('<path d="M336 486 L336 396 A64 54 0 0 1 464 396 L464 486 Z" fill="' + winG + '" stroke="#4c2560" stroke-width="6"/>');
b.add('<path d="M400 348 L400 486" stroke="#4c2560" stroke-width="4" opacity="0.6"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 420);
b.cobbles(520, '#a08b62', '#8f7752', '#5d4630');
// stalls: cheese wheels left, churns right
b.add('<g><rect x="66" y="806" width="180" height="13" rx="5" fill="#7a3b8f"/><path d="M66 806 L156 748 L246 806 Z" fill="#e5484d"/><rect x="80" y="820" width="152" height="92" rx="8" fill="#6e4525"/></g>');
for (const ch of [[112, 866, 34], [168, 866, 30], [140, 824, 27]]) b.add('<circle cx="' + ch[0] + '" cy="' + ch[1] + '" r="' + ch[2] + '" fill="#f5c542" stroke="#d19a26" stroke-width="4"/><circle cx="' + ch[0] + '" cy="' + ch[1] + '" r="' + (ch[2] * 0.55) + '" fill="none" stroke="#d19a26" stroke-width="3" opacity="0.7"/>');
b.add('<g><rect x="554" y="806" width="180" height="13" rx="5" fill="#7a3b8f"/><path d="M554 806 L644 748 L734 806 Z" fill="#1b7f86"/><rect x="568" y="820" width="152" height="92" rx="8" fill="#6e4525"/></g>');
const churn = (x, y, s) => '<g><path d="M' + x + ' ' + y + ' L' + (x + 8 * s) + ' ' + (y - 52 * s) + ' L' + (x + 40 * s) + ' ' + (y - 52 * s) + ' L' + (x + 48 * s) + ' ' + y + ' Z" fill="#c0ccd2" stroke="#66757c" stroke-width="3.4"/><rect x="' + (x + 4 * s) + '" y="' + (y - 60 * s) + '" width="' + (40 * s) + '" height="' + (10 * s) + '" rx="4" fill="#8fa5ae"/></g>';
b.add(churn(584, 908, 1) + churn(648, 908, 0.88) + churn(612, 972, 1.05));
// pigeons
for (const pg of [[300, 1010], [340, 1030], [486, 1006]]) b.add('<g><ellipse cx="' + pg[0] + '" cy="' + pg[1] + '" rx="15" ry="10" fill="#8fa5ae"/><circle cx="' + (pg[0] + 13) + '" cy="' + (pg[1] - 7) + '" r="6.4" fill="#66757c"/><path d="M' + (pg[0] - 13) + ' ' + pg[1] + ' l-11 -4 M' + pg[0] + ' ' + (pg[1] + 10) + ' l0 6 M' + (pg[0] + 6) + ' ' + (pg[1] + 10) + ' l0 6" stroke="#54666e" stroke-width="2.2"/></g>');
b.add(b.lampPost(286, 800, 1.1, true) + b.lampPost(514, 800, 1.1, true));
b.add(b.crate(356, 1058, 84, '#a9743f', '#5d3a1a'));
b.grain(400); b.vignette();
return b.svg();
}

// ================================================================
// 841-850 · SPLITWORKS GATE (L850) — the coaling tower: a tall
// timber tower, a loco waiting beneath the chute, coal wagons
// and sacks, amber light.
// ================================================================
function scene841() {
const b = new Scene(841850, 'f841');
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 620, 206, 82, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M30 478 L30 392 L128 360 L226 392 L226 478 Z"/><path d="M18 398 L128 352 L238 398 L224 412 L128 370 L32 412 Z" fill="#75512c"/></g>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 780);
b.track(400, 92, 16);
// tower: braced timber legs + hopper house
b.add('<g stroke="#5d3a1a" stroke-width="13" stroke-linecap="round"><path d="M292 940 L330 560 M508 940 L470 560 M292 940 L470 560 M508 940 L330 560"/></g>');
b.add('<g stroke="#5d3a1a" stroke-width="9"><path d="M306 800 L494 800 M322 680 L478 680"/></g>');
b.add('<path d="M282 560 L282 400 Q282 372 310 372 L490 372 Q518 372 518 400 L518 560 Z" fill="' + wood + '" stroke="#5d3a1a" stroke-width="5"/>');
b.add('<path d="M262 378 L400 318 L538 378 L522 398 L400 342 L278 398 Z" fill="#543e20"/>');
b.add('<rect x="368" y="412" width="64" height="56" rx="9" fill="' + winG + '" stroke="#5d3a1a" stroke-width="4"/>');
for (let i = 0; i < 5; i++) b.add('<path d="M282 ' + (492 + i * 14) + ' L518 ' + (492 + i * 14) + '" stroke="#5d3a1a" stroke-width="3.4" opacity="0.5"/>');
// chute + coal stream to the tender
b.add('<path d="M368 560 L432 560 L416 640 L384 640 Z" fill="#543e20"/>');
b.add('<path d="M386 640 L414 640 L408 716 L392 716 Z" fill="#2b2b30"/>');
for (let i = 0; i < 12; i++) b.add('<circle cx="' + b.rr(388, 412).toFixed(0) + '" cy="' + b.rr(648, 712).toFixed(0) + '" r="' + b.rr(2.4, 4.6).toFixed(1) + '" fill="#17171c"/>');
// loco front under the tower (cab + tender top visible)
b.add('<ellipse cx="400" cy="986" rx="200" ry="24" fill="#3d2c16" opacity="0.3"/>');
b.add('<path d="M292 950 L292 800 Q292 770 322 770 L478 770 Q508 770 508 800 L508 950 Z" fill="#37474e"/>');
b.add('<path d="M312 770 Q400 724 488 770 L488 800 Q400 762 312 800 Z" fill="#17171c"/>');
for (let i = 0; i < 16; i++) b.add('<circle cx="' + b.rr(330, 470).toFixed(0) + '" cy="' + b.rr(742, 772).toFixed(0) + '" r="' + b.rr(5, 10).toFixed(0) + '" fill="#232328"/>');
b.add('<rect x="330" y="824" width="140" height="66" rx="12" fill="' + winG + '" stroke="#171d20" stroke-width="5"/>');
b.add('<path d="M400 824 L400 890" stroke="#171d20" stroke-width="4" opacity="0.7"/>');
b.add('<rect x="282" y="936" width="236" height="22" rx="8" fill="#e5484d"/>');
// coal wagons + sacks at the sides
const cwag = (x, col) => '<g><rect x="' + x + '" y="880" width="130" height="66" rx="10" fill="' + col + '" stroke="#37474e" stroke-width="4"/><path d="M' + x + ' 880 Q' + (x + 65) + ' 852 ' + (x + 130) + ' 880 Z" fill="#232328"/><circle cx="' + (x + 30) + '" cy="958" r="15" fill="#2c3438"/><circle cx="' + (x + 100) + '" cy="958" r="15" fill="#2c3438"/></g>';
b.add(cwag(56, '#54666e') + cwag(614, '#54666e'));
b.add('<path d="M96 1064 Q76 1018 92 1000 Q104 986 116 1002 Q130 1020 118 1064 Z" fill="#4a3b2c"/><path d="M676 1072 Q658 1030 672 1012 Q684 998 696 1014 Q708 1032 698 1072 Z" fill="#4a3b2c"/>');
b.add(b.barrel(240, 1040, 50, '#8a5a2e', '#543e20') + b.crate(520, 1030, 78, '#a9743f', '#5d3a1a'));
b.grass(16, (x, y) => x < 240 || x > 560);
b.grain(430); b.vignette();
return b.svg();
}
// ================================================================
// 851-860 · OLD TOWN GATE (L860) — the rooftop gardens: Old
// Town rooftops at dusk, curling chimney smoke, potted plants
// and washing lines, cats walking the ridges, swallows.
// ================================================================
function scene851() {
const b = new Scene(851860, 'f851');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.duskSky('#37264f', '#63396b', '#c66a72', 400, 140);
// town-mass backdrop: the gaps between roof planes are never unpainted
b.add('<rect x="0" y="470" width="800" height="730" fill="#33244e"/>');
// roof field: big overlapping roof planes
const roof = (x, y, w, h, col, dark) => '<g><path d="M' + x + ' ' + y + ' L' + (x + w / 2) + ' ' + (y - h) + ' L' + (x + w) + ' ' + y + ' Z" fill="' + col + '"/><path d="M' + x + ' ' + y + ' L' + (x + w / 2) + ' ' + (y - h) + ' L' + (x + w / 2) + ' ' + (y + 26) + ' L' + x + ' ' + (y + 26) + ' Z" fill="' + dark + '" opacity="0.55"/></g>';
b.add(roof(-30, 640, 420, 210, '#8a4aa3', '#5e2f78'));
b.add(roof(330, 610, 500, 240, '#7a3b8f', '#4c2560'));
b.add(roof(120, 800, 560, 230, '#9a5bb0', '#6d3f7d'));
b.add(roof(-40, 1010, 470, 200, '#7a3b8f', '#4c2560'));
b.add(roof(400, 1040, 460, 210, '#8a4aa3', '#5e2f78'));
// shingle rows on the front roofs
let sh = '';
for (let r = 0; r < 8; r++) for (let i = 0; i < 14; i++) sh += '<path d="M' + (140 + i * 44 + (r % 2) * 20) + ' ' + (700 + r * 26) + ' q11 9 22 0" stroke="#4c2560" stroke-width="3" fill="none" opacity="0.5"/>';
for (let r = 0; r < 7; r++) for (let i = 0; i < 10; i++) sh += '<path d="M' + (30 + i * 42 + (r % 2) * 18) + ' ' + (916 + r * 24) + ' q10 8 20 0" stroke="#3a1c4e" stroke-width="3" fill="none" opacity="0.5"/>';
for (let r = 0; r < 5; r++) for (let i = 0; i < 11; i++) sh += '<path d="M' + (360 + i * 42 + (r % 2) * 18) + ' ' + (478 + r * 25) + ' q10 8 20 0" stroke="#3a1c4e" stroke-width="3" fill="none" opacity="0.45"/>';
for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) sh += '<path d="M' + (450 + i * 40 + (r % 2) * 18) + ' ' + (862 + r * 24) + ' q10 8 20 0" stroke="#4c2560" stroke-width="3" fill="none" opacity="0.45"/>';
b.add(sh);
// chimneys with curling smoke
const chim = (x, y) => {
let s = '<rect x="' + x + '" y="' + (y - 74) + '" width="34" height="78" rx="5" fill="#a9743f"/><rect x="' + (x - 5) + '" y="' + (y - 84) + '" width="44" height="14" rx="4" fill="#7d5027"/>';
for (let i = 0; i < 4; i++) s += '<circle cx="' + (x + 17 + Math.sin(i * 1.4) * 12) + '" cy="' + (y - 104 - i * 26) + '" r="' + (8 + i * 3.4) + '" fill="#e9d9f2" opacity="' + (0.5 - i * 0.07) + '"/>';
return s;
};
b.add(chim(196, 560) + chim(560, 520) + chim(300, 730) + chim(640, 880));
// dormer windows glowing
for (const dw of [[210, 660], [470, 700], [150, 880], [560, 940]]) {
b.add('<g><path d="M' + dw[0] + ' ' + dw[1] + ' L' + (dw[0] + 26) + ' ' + (dw[1] - 26) + ' L' + (dw[0] + 52) + ' ' + dw[1] + ' Z" fill="#4c2560"/><rect x="' + (dw[0] + 9) + '" y="' + (dw[1] - 4) + '" width="34" height="34" rx="5" fill="' + winG + '" stroke="#4c2560" stroke-width="3.6"/></g>');
}
// potted plants on the ridges
const pot = (x, y, s) => '<g><path d="M' + (x - 13 * s) + ' ' + y + ' L' + (x + 13 * s) + ' ' + y + ' L' + (x + 9 * s) + ' ' + (y + 18 * s) + ' L' + (x - 9 * s) + ' ' + (y + 18 * s) + ' Z" fill="#c94f2e"/><path d="M' + x + ' ' + y + ' Q' + (x - 16 * s) + ' ' + (y - 20 * s) + ' ' + (x - 20 * s) + ' ' + (y - 6 * s) + ' M' + x + ' ' + y + ' L' + x + ' ' + (y - 22 * s) + ' M' + x + ' ' + y + ' Q' + (x + 16 * s) + ' ' + (y - 20 * s) + ' ' + (x + 20 * s) + ' ' + (y - 6 * s) + '" stroke="#357a50" stroke-width="' + (4.4 * s) + '" fill="none" stroke-linecap="round"/><circle cx="' + (x - 14 * s) + '" cy="' + (y - 14 * s) + '" r="' + (4.6 * s) + '" fill="#e5484d"/><circle cx="' + (x + 13 * s) + '" cy="' + (y - 16 * s) + '" r="' + (4.6 * s) + '" fill="#f97b9e"/></g>';
b.add(pot(120, 620, 1) + pot(700, 606, 1.1) + pot(430, 800, 0.95) + pot(96, 990, 1.05));
// washing lines between roofs
const line = (x0, y0, x1, y1, cols) => {
let s = '<path d="M' + x0 + ' ' + y0 + ' Q' + ((x0 + x1) / 2) + ' ' + (Math.max(y0, y1) + 34) + ' ' + x1 + ' ' + y1 + '" stroke="#e9d9f2" stroke-width="2.6" fill="none" opacity="0.8"/>';
for (let i = 0; i < cols.length; i++) { const t = (i + 1) / (cols.length + 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + 30 * Math.sin(t * Math.PI); s += '<rect x="' + (x - 13).toFixed(0) + '" y="' + y.toFixed(0) + '" width="26" height="30" rx="4" fill="' + cols[i] + '" opacity="0.92"/>'; }
return s;
};
b.add(line(230, 520, 540, 490, ['#fdf3da', '#e5484d', '#3f8fd2']) + line(90, 760, 400, 720, ['#ffd21f', '#fdf3da', '#1b7f86']));
// cats on the ridges
const rcat = (x, y, col) => '<g fill="' + col + '"><ellipse cx="' + x + '" cy="' + y + '" rx="21" ry="10"/><circle cx="' + (x + 19) + '" cy="' + (y - 6) + '" r="8.4"/><path d="M' + (x + 13) + ' ' + (y - 12) + ' L' + (x + 11) + ' ' + (y - 20) + ' L' + (x + 19) + ' ' + (y - 15) + ' M' + (x + 22) + ' ' + (y - 13) + ' L' + (x + 25) + ' ' + (y - 20) + ' L' + (x + 26) + ' ' + (y - 12) + ' Z"/><path d="M' + (x - 19) + ' ' + (y - 2) + ' Q' + (x - 32) + ' ' + (y - 14) + ' ' + (x - 26) + ' ' + (y - 22) + '" stroke="' + col + '" stroke-width="5" fill="none" stroke-linecap="round"/></g>';
b.add(rcat(300, 646, '#2e2133') + rcat(600, 728, '#e8762a') + rcat(520, 924, '#2e2133'));
// swallows
for (let i = 0; i < 6; i++) b.add('<path d="M' + (120 + i * 34) + ' ' + (300 + (i % 3) * 34) + ' q7 -8 14 0 q7 -8 14 0" stroke="#241a3e" stroke-width="3" fill="none" opacity="0.7"/>');
b.grain(700); b.vignette();
return b.svg();
}

// ================================================================
// 861-870 · SPLITWORKS GATE (L870) — the level crossing: gates
// down on Market Lane, a horse cart and apple stall waiting,
// the signal box watching, a loco steaming through behind.
// ================================================================
function scene861() {
const b = new Scene(861870, 'f861');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 300, 200, 84, '#ffedb8');
// signal box on the left bank
b.add('<g><path d="M36 486 L36 356 L164 356 L164 486 Z" fill="#8a5a34"/><path d="M24 360 L100 318 L176 360 Z" fill="#5d3a1a"/><rect x="52" y="376" width="96" height="52" rx="7" fill="' + winG + '" stroke="#5d3a1a" stroke-width="4"/><path d="M84 376 L84 428 M116 376 L116 428" stroke="#5d3a1a" stroke-width="3.4"/><rect x="86" y="440" width="28" height="46" rx="5" fill="#5d3a1a"/></g>');
b.add('<g fill="#8a6238"><path d="M640 478 L640 392 L736 362 L800 392 L800 478 Z"/></g>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 740);
// road crossing the tracks (Market lane, left-right)
b.add('<path d="M0 700 L800 700 L800 800 L0 800 Z" fill="#66757c"/>');
for (let i = 0; i < 9; i++) b.add('<rect x="' + (20 + i * 92) + '" y="742" width="46" height="9" rx="4" fill="#fdf3da" opacity="0.85"/>');
b.track(400, 92, 16);
b.add('<path d="M310 800 L490 800 L520 872 L280 872 Z" fill="#7d6242" opacity="0.7"/>');
// loco steaming through behind the gates (side-on, mid-frame)
b.add('<g opacity="0.96"><path d="M470 690 L470 596 Q470 572 494 572 L524 572 L524 690 Z" fill="#7a3b8f"/><rect x="524" y="612" width="128" height="78" rx="12" fill="#9a5bb0"/><circle cx="566" cy="596" r="19" fill="#7a3b8f"/><rect x="556" y="552" width="17" height="28" fill="#4c2560"/><rect x="536" y="580" width="28" height="24" rx="6" fill="#ffe9ae" stroke="#4c2560" stroke-width="3.6"/><path d="M646 656 L680 690 L646 690 Z" fill="#93381f"/><rect x="466" y="680" width="218" height="13" rx="5" fill="#e5484d"/><circle cx="506" cy="700" r="21" fill="#2c3438"/><circle cx="590" cy="700" r="21" fill="#2c3438"/><circle cx="652" cy="703" r="15" fill="#2c3438"/><path d="M500 552 Q540 516 610 524" stroke="#fff3d0" stroke-width="9" fill="none" opacity="0.6" stroke-linecap="round"/></g>');
// crossing gates down (both sides)
const gate = (x, sgn) => '<g><rect x="' + x + '" y="636" width="13" height="86" rx="4" fill="#37474e"/><circle cx="' + (x + 6) + '" cy="640" r="9" fill="#e5484d"/><path d="M' + (x + 6) + ' 652 L' + (x + sgn * 168) + ' 700" stroke="#fdf3da" stroke-width="13"/><path d="M' + (x + 6) + ' 652 L' + (x + sgn * 168) + ' 700" stroke="#e5484d" stroke-width="13" stroke-dasharray="26 22"/></g>';
b.add(gate(120, 1) + gate(667, -1));
// horse cart waiting (cute horse, cart of apples)
b.add('<g><ellipse cx="196" cy="952" rx="52" ry="30" fill="#a9743f"/><circle cx="246" cy="918" r="19" fill="#a9743f"/><path d="M232 904 Q246 884 254 902 Q262 886 262 908 L252 924 Z" fill="#7d5027"/><path d="M262 912 L272 920 L260 928" fill="#a9743f"/><circle cx="252" cy="914" r="3.4" fill="#2e1f0e"/><path d="M168 978 L162 1014 M224 978 L230 1014" stroke="#7d5027" stroke-width="8" stroke-linecap="round"/><path d="M148 946 Q128 920 140 900" stroke="#7d5027" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M196 930 L120 916" stroke="#5d3a1a" stroke-width="6"/></g>');
b.add('<g><path d="M36 916 L124 916 L112 976 L48 976 Z" fill="#8a5a34"/><circle cx="58" cy="986" r="14" fill="#4a3418"/><circle cx="102" cy="986" r="14" fill="#4a3418"/>');
for (const ap of [[58, 902], [82, 896], [104, 904], [70, 884], [94, 880]]) b.add('<circle cx="' + ap[0] + '" cy="' + ap[1] + '" r="11" fill="#e5484d"/><path d="M' + ap[0] + ' ' + (ap[1] - 10) + ' q3 -6 8 -5" stroke="#357a50" stroke-width="2.6" fill="none"/>');
b.add('</g>');
// apple stall right
b.add('<g><rect x="600" y="906" width="150" height="12" rx="5" fill="#e8572a"/><path d="M600 906 L675 856 L750 906 Z" fill="#f5b82e"/><rect x="612" y="920" width="126" height="66" rx="8" fill="#6e4525"/>');
for (const ap of [[636, 946], [664, 940], [694, 946], [650, 962], [682, 962]]) b.add('<circle cx="' + ap[0] + '" cy="' + ap[1] + '" r="11" fill="#57c46a"/><path d="M' + ap[0] + ' ' + (ap[1] - 10) + ' q3 -6 8 -5" stroke="#357a50" stroke-width="2.6" fill="none"/>');
b.add('</g>');
b.grass(16, (x, y) => y > 830);
b.grain(420); b.vignette();
return b.svg();
}

// ================================================================
// 871-880 · OLD TOWN GATE (L880) — the lantern festival: a
// night square strung with round paper lanterns, the fountain
// in moonlight, stall canopies below, one calm moon.
// ================================================================
function scene871() {
const b = new Scene(871880, 'f871');
const glowR = b.rad('lglow', [[0, '#ffd98a', 0.55], [1, '#ffd98a', 0]]);
b.duskSky('#241c44', '#463064', '#8a4a72', 400, 132);
// roofline silhouettes
b.add('<g fill="#2e2148"><path d="M0 486 L0 402 L90 402 L90 486 Z"/><path d="M-4 406 L45 370 L94 406 Z"/><path d="M104 486 L104 424 L176 424 L176 486 Z"/><path d="M624 486 L624 418 L706 418 L706 486 Z"/><path d="M618 422 L665 388 L712 422 Z"/><path d="M716 486 L716 398 L800 398 L800 486 Z"/><path d="M710 402 L758 364 L806 402 Z"/></g>');
b.add('<rect x="30" y="432" width="14" height="17" rx="3" fill="#ffd98a" opacity="0.9"/><rect x="128" y="446" width="12" height="15" rx="3" fill="#ffd98a" opacity="0.8"/><rect x="742" y="428" width="14" height="17" rx="3" fill="#ffd98a" opacity="0.85"/>');
b.ground('#4a3a5e', '#3e304e', '#322740', ['#241b33', '#6a5a80', '#7d6a94', '#1c1428'], 380);
b.cobbles(520, '#5e4e75', '#4e4066', '#322740');
// lantern strings (three catenaries of glowing orbs)
const lstring = (x0, y0, x1, y1, n, cols) => {
let s = '<path d="M' + x0 + ' ' + y0 + ' Q' + ((x0 + x1) / 2) + ' ' + (Math.max(y0, y1) + 66) + ' ' + x1 + ' ' + y1 + '" stroke="#1c1428" stroke-width="3" fill="none"/>';
for (let i = 1; i <= n; i++) {
const t = i / (n + 1), mt = 1 - t;
const x = mt * mt * x0 + 2 * mt * t * ((x0 + x1) / 2) + t * t * x1;
const y = mt * mt * y0 + 2 * mt * t * (Math.max(y0, y1) + 66) + t * t * y1;
s += '<circle cx="' + x.toFixed(0) + '" cy="' + (y + 17).toFixed(0) + '" r="26" fill="' + glowR + '"/>';
s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + (y + 17).toFixed(0) + '" rx="12.5" ry="15" fill="' + cols[i % cols.length] + '"/><path d="M' + (x - 12.5).toFixed(0) + ' ' + (y + 17).toFixed(0) + ' L' + (x + 12.5).toFixed(0) + ' ' + (y + 17).toFixed(0) + '" stroke="#00000033" stroke-width="2"/><rect x="' + (x - 4).toFixed(0) + '" y="' + (y - 1).toFixed(0) + '" width="8" height="5" fill="#c06f1d"/>';
}
return s;
};
b.add(lstring(60, 470, 740, 470, 9, ['#e5484d', '#f9a53e', '#f97b9e', '#ffd21f']));
b.add(lstring(30, 600, 770, 600, 11, ['#f9a53e', '#e5484d', '#ffd21f', '#f97b9e']));
b.add(lstring(90, 726, 710, 726, 9, ['#ffd21f', '#f97b9e', '#e5484d', '#f9a53e']));
// fountain in moonlight (centre)
b.add('<ellipse cx="400" cy="1030" rx="180" ry="46" fill="#5e7fb8"/>');
b.add('<ellipse cx="400" cy="1018" rx="180" ry="44" fill="#8fb0e8"/>');
for (let i = 0; i < 22; i++) b.add('<path d="M' + b.rr(240, 560).toFixed(0) + ' ' + b.rr(990, 1046).toFixed(0) + ' q9 -4 18 0" stroke="#eaf2ff" stroke-width="2.4" fill="none" opacity="0.75"/>');
b.add('<path d="M368 1014 L376 924 L424 924 L432 1014 Z" fill="#7d6a94"/>');
b.add('<ellipse cx="400" cy="918" rx="44" ry="13" fill="#8f7ba8"/>');
b.add('<path d="M400 906 Q372 866 344 872 M400 906 Q400 858 400 850 M400 906 Q428 866 456 872" stroke="#aec6f5" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.85"/>');
b.add('<circle cx="400" cy="842" r="8" fill="#eaf2ff"/>');
// stall canopies at the edges
b.add('<g><path d="M40 1080 L180 1080 L156 1018 L64 1018 Z" fill="#63396b"/><path d="M52 1020 L168 1020" stroke="#f9a53e" stroke-width="6"/></g>');
b.add('<g><path d="M620 1080 L760 1080 L736 1018 L644 1018 Z" fill="#63396b"/><path d="M632 1020 L748 1020" stroke="#f9a53e" stroke-width="6"/></g>');
b.add(b.lampPost(240, 900, 1.1, true) + b.lampPost(560, 900, 1.1, true));
b.grain(360); b.vignette();
return b.svg();
}

// ================================================================
// 881-890 · SPLITWORKS GATE (L890) — the goods shed: a long
// brick shed with a loading dock, a jib crane, stacks of
// crates and barrels, a horse cart, pigeons on the ridge.
// ================================================================
function scene881() {
const b = new Scene(881890, 'f881');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 210, 202, 84, '#ffedb8');
// the long shed
b.add('<path d="M60 486 L60 320 L740 320 L740 486 Z" fill="#96683c"/>');
b.add('<path d="M40 326 L400 252 L760 326 L744 348 L400 278 L56 348 Z" fill="#5d3a1a"/>');
b.bricks(72, 336, 656, 144, 24, 15, ['#96683c', '#a9743f', '#8a5a34', '#b5854e'], '#543e20');
for (const dx of [140, 330, 520]) {
b.add('<rect x="' + dx + '" y="392" width="104" height="94" rx="7" fill="#46300f"/>');
b.add('<path d="M' + dx + ' 416 L' + (dx + 104) + ' 416 M' + dx + ' 442 L' + (dx + 104) + ' 442 M' + dx + ' 468 L' + (dx + 104) + ' 468" stroke="#2e1f0e" stroke-width="4"/>');
b.add('<rect x="' + (dx + 40) + '" y="352" width="24" height="22" rx="4" fill="' + winG + '" stroke="#543e20" stroke-width="3.4"/>');
}
for (let i = 0; i < 6; i++) b.add('<ellipse cx="' + (180 + i * 76) + '" cy="262" rx="10" ry="6.4" fill="#66757c"/><circle cx="' + (192 + i * 76) + '" cy="256" r="5.6" fill="#54666e"/>');
// dock platform
b.add('<rect x="40" y="486" width="720" height="34" fill="#7d6242"/>');
b.add('<rect x="40" y="486" width="720" height="9" fill="#5d4630"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 760);
b.track(400, 88, 15);
// jib crane on the dock
b.add('<g stroke="#37474e" stroke-linecap="round"><path d="M620 830 L620 560" stroke-width="12"/><path d="M620 566 L452 640" stroke-width="8"/><path d="M620 566 L700 640" stroke-width="6"/><path d="M540 602 L540 668" stroke-width="4.4"/></g>');
b.add(b.crate(492, 668, 96, '#b5854e', '#5d3a1a'));
// crate + barrel stacks on the dock and ground
b.add(b.crate(96, 560, 92, '#a9743f', '#5d3a1a') + b.crate(110, 480, 80, '#b5854e', '#5d3a1a') + b.barrel(232, 566, 54, '#8a5a2e', '#543e20'));
b.add(b.crate(120, 1010, 92, '#a9743f', '#5d3a1a') + b.crate(226, 1036, 78, '#b5854e', '#5d3a1a') + b.barrel(560, 1040, 54, '#8a5a2e', '#543e20'));
// horse cart right
b.add('<g><ellipse cx="676" cy="946" rx="46" ry="27" fill="#8a5a34"/><circle cx="720" cy="916" r="17" fill="#8a5a34"/><path d="M708 902 Q718 884 726 900 Q734 886 734 906 L726 920 Z" fill="#5d3a1a"/><circle cx="724" cy="912" r="3.2" fill="#2e1f0e"/><path d="M650 970 L644 1004 M702 970 L708 1004" stroke="#5d3a1a" stroke-width="7.4" stroke-linecap="round"/><path d="M632 940 Q614 916 624 898" stroke="#5d3a1a" stroke-width="6.4" fill="none" stroke-linecap="round"/><path d="M640 928 L566 918" stroke="#5d3a1a" stroke-width="5.6"/></g>');
b.add('<g><path d="M486 918 L570 918 L560 972 L496 972 Z" fill="#a9743f"/><circle cx="504" cy="982" r="13" fill="#4a3418"/><circle cx="552" cy="982" r="13" fill="#4a3418"/><rect x="498" y="884" width="60" height="34" rx="7" fill="#c9a86a"/></g>');
b.add('<path d="' + gearD(330, 1090, 26, 19, 8, 0.4) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/>');
b.grass(18, (x, y) => y > 990);
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 891-900 · OLD TOWN GATE (L900) — the grand staircase: a wide
// ceremonial stair climbing to a tiered fountain and the town
// gate arch, flower parterres and lantern posts flanking.
// ================================================================
function scene891() {
const b = new Scene(891900, 'f891');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#fff0bd', '#f9c168', '#f2a83e', 400, 176, 88, '#ffedb8');
// gate arch on the hilltop
b.add('<path d="M0 420 Q400 330 800 420 L800 486 L0 486 Z" fill="#8f7ba0"/>');
b.add('<g fill="#7a688c"><rect x="252" y="238" width="36" height="150"/><rect x="512" y="238" width="36" height="150"/><path d="M236 252 Q400 176 564 252 L564 282 Q400 210 236 282 Z"/></g>');
b.add('<path d="M330 388 L330 316 A70 58 0 0 1 470 316 L470 388 Z" fill="#463650"/>');
b.add('<path d="M330 388 L330 316 A70 58 0 0 1 470 316" fill="none" stroke="' + brass + '" stroke-width="0"/>');
b.add('<circle cx="400" cy="238" r="17" fill="#fdf3da" stroke="#c06f1d" stroke-width="4.4"/>');
b.add('<path d="M400 226 L400 238 L409 243" stroke="#8f4f16" stroke-width="3.2" fill="none" stroke-linecap="round"/>');
// tiered fountain above the stair
b.add('<ellipse cx="400" cy="430" rx="86" ry="17" fill="#8fb0e8"/>');
b.add('<path d="M376 428 L382 388 L418 388 L424 428 Z" fill="#a08bb8"/>');
b.add('<ellipse cx="400" cy="384" rx="34" ry="9" fill="#8fb0e8"/>');
b.add('<path d="M400 380 Q382 350 362 356 M400 380 Q400 344 400 338 M400 380 Q418 350 438 356" stroke="#7ec3e8" stroke-width="5.4" fill="none" stroke-linecap="round"/>');
// ground FIRST (an earlier draft painted it after the steps and buried them)
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 700);
b.cobbles(1080, '#a08b62', '#8f7752', '#5d4630');
// the staircase: wide steps converging up
let st = '';
for (let i = 0; i < 9; i++) { const y = 1050 - i * 62, w = 560 - i * 44; st += '<rect x="' + (400 - w / 2) + '" y="' + y + '" width="' + w + '" height="34" rx="7" fill="' + (i % 2 ? '#a08bb8' : '#8f7ba0') + '" stroke="#6d5570" stroke-width="2.6"/>'; }
b.add(st);
b.add('<path d="M96 1090 L272 528 L300 528 L124 1090 Z" fill="#7a688c"/>');
b.add('<path d="M704 1090 L528 528 L500 528 L676 1090 Z" fill="#7a688c"/>');
b.add('<circle cx="286" cy="514" r="13" fill="#a08bb8" stroke="#6d5570" stroke-width="3"/><circle cx="514" cy="514" r="13" fill="#a08bb8" stroke="#6d5570" stroke-width="3"/>');
// red carpet down the middle
b.add('<path d="M352 1050 L448 1050 L418 486 L382 486 Z" fill="#c94f6e" opacity="0.92"/>');
// parterres
const parterre = (x, y, col) => {
let s = '<ellipse cx="' + x + '" cy="' + y + '" rx="86" ry="30" fill="#357a50"/>';
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s += '<circle cx="' + (x + 62 * Math.cos(a)).toFixed(0) + '" cy="' + (y + 20 * Math.sin(a)).toFixed(0) + '" r="8" fill="' + col + '"/>'; }
s += '<circle cx="' + x + '" cy="' + y + '" r="10" fill="' + col + '"/>';
return s;
};
b.add(parterre(140, 700, '#e5484d') + parterre(660, 700, '#f97b9e') + parterre(140, 900, '#ffd21f') + parterre(660, 900, '#e8572a'));
b.add(b.lampPost(226, 640, 1.15, true) + b.lampPost(574, 640, 1.15, true) + b.lampPost(196, 1010, 1.25, true) + b.lampPost(604, 1010, 1.25, true));
b.add(b.bunting(226, 520, 574, 520, 7, ['#e5484d', '#ffd21f', '#1b7f86'], 46));
b.grain(520); b.vignette();
return b.svg();
}
// ================================================================
// 901-910 · SPLITWORKS GATE (L910) — the harvest special: a
// plump loco with grain wagons, a hay field beyond the fence,
// sunflowers and apple crates from the Market half in front.
// ================================================================
function scene901() {
const b = new Scene(901910, 'f901');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#fff0bd', '#f9c168', '#f2a83e', 250, 196, 88, '#ffedb8');
// hay field band + haystacks
b.add('<rect x="0" y="392" width="800" height="96" fill="#e8c268"/>');
for (let i = 0; i < 130; i++) b.add('<path d="M' + b.rr(4, 792).toFixed(0) + ' ' + b.rr(404, 478).toFixed(0) + ' l4 -12" stroke="#c99b45" stroke-width="2.6" opacity="0.8"/>');
const stack = (x, y, s) => '<g><path d="M' + (x - 44 * s) + ' ' + y + ' Q' + x + ' ' + (y - 74 * s) + ' ' + (x + 44 * s) + ' ' + y + ' Z" fill="#f0cd72"/><path d="M' + x + ' ' + (y - 70 * s) + ' L' + x + ' ' + y + '" stroke="#c99b45" stroke-width="3.4"/><path d="M' + (x - 26 * s) + ' ' + (y - 8 * s) + ' Q' + x + ' ' + (y + 4 * s) + ' ' + (x + 26 * s) + ' ' + (y - 8 * s) + '" stroke="#c99b45" stroke-width="3" fill="none"/></g>';
b.add(stack(120, 470, 1) + stack(660, 462, 1.15) + stack(540, 476, 0.8));
b.add('<g fill="#8a6238"><path d="M700 470 L700 396 L762 372 L800 396 L800 470 Z"/></g>');
// fence line
let fc = '';
for (let i = 0; i < 13; i++) fc += '<rect x="' + (12 + i * 64) + '" y="452" width="9" height="42" rx="3" fill="#6e4f30"/>';
fc += '<rect x="0" y="462" width="800" height="7" fill="#6e4f30"/><rect x="0" y="478" width="800" height="7" fill="#6e4f30"/>';
b.add(fc);
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 760);
b.track(400, 92, 16);
// LOCO hero front-on (harvest green)
b.add('<ellipse cx="400" cy="990" rx="218" ry="26" fill="#3d2c16" opacity="0.3"/>');
b.add('<path d="M400 520 L400 640" stroke="#fff3d0" stroke-width="10" opacity="0.5" stroke-linecap="round"/>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (406 + i * 7) + '" cy="' + (500 - i * 22) + '" r="' + (7 + i * 2.8) + '" fill="#fff3d0" opacity="' + (0.5 - i * 0.06) + '"/>');
b.add('<rect x="382" y="512" width="36" height="52" rx="7" fill="#2e5e3a"/>');
b.add('<path d="M368 570 L432 570 L424 606 L376 606 Z" fill="' + brass + '"/>');
b.add('<path d="M282 700 L282 640 Q282 606 316 606 L484 606 Q518 606 518 640 L518 700 Z" fill="#2e5e3a"/>');
b.add('<rect x="322" y="628" width="64" height="46" rx="9" fill="' + winG + '" stroke="#1d4023" stroke-width="4.4"/><rect x="414" y="628" width="64" height="46" rx="9" fill="' + winG + '" stroke="#1d4023" stroke-width="4.4"/>');
b.add('<path d="M258 950 L258 700 L542 700 L542 950 Q542 968 524 968 L276 968 Q258 968 258 950 Z" fill="#357a50"/>');
b.add('<circle cx="400" cy="800" r="88" fill="#2e5e3a" stroke="#1d4023" stroke-width="6"/>');
b.add('<circle cx="400" cy="800" r="62" fill="#3c8a58"/>');
for (let rvt = 0; rvt < 10; rvt++) { const a = rvt / 10 * Math.PI * 2; b.add('<circle cx="' + (400 + 76 * Math.cos(a)).toFixed(0) + '" cy="' + (800 + 76 * Math.sin(a)).toFixed(0) + '" r="4.4" fill="#1d4023"/>'); }
b.add('<circle cx="400" cy="772" r="17" fill="#fff8e2" stroke="#c06f1d" stroke-width="4"/>');
b.add('<path d="M262 950 L538 950" stroke="#e5484d" stroke-width="17"/>');
for (const bx of [300, 500]) b.add('<circle cx="' + bx + '" cy="950" r="13" fill="#c0ccd2" stroke="#66757c" stroke-width="3.4"/>');
// grain wagon side (left) with wheat sheaves
b.add('<g><rect x="52" y="820" width="150" height="86" rx="11" fill="#a9743f" stroke="#5d3a1a" stroke-width="4.4"/><circle cx="86" cy="922" r="17" fill="#2c3438"/><circle cx="168" cy="922" r="17" fill="#2c3438"/>');
for (let i = 0; i < 5; i++) b.add('<path d="M' + (76 + i * 26) + ' 822 L' + (82 + i * 26) + ' 772 M' + (82 + i * 26) + ' 772 L' + (70 + i * 26) + ' 786 M' + (82 + i * 26) + ' 772 L' + (94 + i * 26) + ' 786" stroke="#e8c268" stroke-width="4.4" stroke-linecap="round"/>');
b.add('</g>');
// sunflowers + apple crates foreground
const sunf = (x, y, s) => '<g><path d="M' + x + ' ' + (y + 64 * s) + ' Q' + (x + 6 * s) + ' ' + (y + 30 * s) + ' ' + x + ' ' + y + '" stroke="#357a50" stroke-width="' + (5 * s) + '" fill="none"/><circle cx="' + x + '" cy="' + y + '" r="' + (17 * s) + '" fill="#f9b53e"/><circle cx="' + x + '" cy="' + y + '" r="' + (9.4 * s) + '" fill="#7d5027"/></g>';
b.add(sunf(636, 900, 1.1) + sunf(690, 940, 0.9) + sunf(600, 962, 0.8));
b.add(b.crate(96, 1030, 86, '#a9743f', '#5d3a1a'));
for (const ap of [[120, 1016], [146, 1010], [132, 998]]) b.add('<circle cx="' + ap[0] + '" cy="' + ap[1] + '" r="11" fill="#e5484d"/><path d="M' + ap[0] + ' ' + (ap[1] - 10) + ' q3 -6 8 -5" stroke="#357a50" stroke-width="2.6" fill="none"/>');
b.add(b.barrel(620, 1046, 52, '#8a5a2e', '#543e20'));
b.grass(22, (x, y) => x > 220 && x < 580 && y > 540 && y < 990);
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 911-920 · OLD TOWN GATE (L920) — the shipwright's yard: a
// boat hull on stocks with its ribs showing, timber stacks, a
// sheer crane, the town wall behind and water at the foot.
// ================================================================
function scene911() {
const b = new Scene(911920, 'f911');
const sea = b.lin('sea', [[0, '#7ec3e8'], [0.5, '#3f8fd2'], [1, '#1673b8']]);
const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 620, 196, 80, '#ffedb8');
// town wall + roofs behind
b.add('<rect x="0" y="420" width="800" height="66" fill="#7a688c"/>');
for (let i = 0; i < 12; i++) b.add('<rect x="' + (10 + i * 68) + '" y="428" width="46" height="26" rx="5" fill="#8f7ba0"/>');
b.add('<g fill="#7a3b8f"><path d="M60 424 L60 356 L140 356 L140 424 Z"/><path d="M50 360 L100 324 L150 360 Z" fill="#4c2560"/><path d="M620 424 L620 366 L700 366 L700 424 Z"/><path d="M610 370 L660 334 L710 370 Z" fill="#4c2560"/></g>');
b.add('<rect x="86" y="382" width="15" height="19" rx="4" fill="#ffe9ae"/><rect x="646" y="390" width="15" height="19" rx="4" fill="#ffe9ae"/>');
for (let i = 0; i < 5; i++) b.add('<path d="M' + (200 + i * 44) + ' ' + (150 + (i % 3) * 28) + ' q7 -7 14 0 q7 -7 14 0" stroke="#7a4d16" stroke-width="2.8" fill="none" opacity="0.55"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 720);
// hull on stocks, centre: keel, ribs, partial planking
b.add('<ellipse cx="400" cy="1006" rx="252" ry="24" fill="#3d2c16" opacity="0.3"/>');
for (const sx of [236, 330, 470, 564]) b.add('<path d="M' + sx + ' 1000 L' + (sx + 14) + ' 924 L' + (sx + 40) + ' 924 L' + (sx + 30) + ' 1000 Z" fill="#5d3a1a"/>');
b.add('<path d="M170 924 L630 924 L606 962 L194 962 Z" fill="#543e20"/>');
for (let i = 0; i < 7; i++) {
const t = i / 6, x = 196 + t * 408;
b.add('<path d="M' + x + ' 930 Q' + (x + (400 - x) * 0.14) + ' ' + (770 - Math.sin(t * Math.PI) * 26) + ' ' + (x + (400 - x) * 0.3) + ' ' + (668 - Math.sin(t * Math.PI) * 40) + '" fill="none" stroke="#7d5027" stroke-width="13" stroke-linecap="round"/>');
}
b.add('<path d="M196 668 Q400 616 604 668 L596 700 Q400 652 204 700 Z" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>');
// planked lower hull (finished part, coral paint)
b.add('<path d="M196 700 Q400 652 604 700 L588 838 Q400 884 212 838 Z" fill="#c94f2e"/>');
for (let i = 0; i < 4; i++) b.add('<path d="M' + (206 + i * 4) + ' ' + (724 + i * 34) + ' Q400 ' + (684 + i * 34) + ' ' + (594 - i * 4) + ' ' + (724 + i * 34) + '" fill="none" stroke="#93381f" stroke-width="3.6" opacity="0.6"/>');
b.add('<path d="M196 700 Q400 652 604 700" fill="none" stroke="#fdf3da" stroke-width="9"/>');
// sheer crane with a hanging plank
b.add('<g stroke="#37474e" stroke-linecap="round"><path d="M672 1000 L672 560" stroke-width="12"/><path d="M672 570 L496 640" stroke-width="8"/><path d="M584 606 L584 690" stroke-width="4.4"/></g>');
b.add('<g transform="rotate(7 584 716)"><rect x="520" y="692" width="128" height="17" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="3"/></g>');
// timber stacks + tools
const pile = (x, y, rows) => { let s = ''; for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) s += '<rect x="' + (x + i * 44) + '" y="' + (y - r * 25) + '" width="38" height="22" rx="5" fill="' + wood + '" stroke="#5d3a1a" stroke-width="2.6"/>'; return s; };
b.add(pile(52, 1080, 4) + pile(596, 1086, 3));
b.add(b.barrel(268, 1052, 50, '#8a5a2e', '#543e20') + b.crate(452, 1046, 76, '#a9743f', '#5d3a1a'));
// water strip at the foot
b.add('<rect x="0" y="1108" width="800" height="92" fill="' + sea + '"/>');
for (let i = 0; i < 30; i++) b.add('<path d="M' + b.rr(8, 770).toFixed(0) + ' ' + b.rr(1122, 1184).toFixed(0) + ' q10 -5 20 0" stroke="#eaf7ff" stroke-width="2.6" fill="none" opacity="0.7"/>');
b.grain(400); b.vignette();
return b.svg();
}

// ================================================================
// 921-930 · SPLITWORKS GATE (L930) — the semaphore forest: a
// stand of tall semaphore signals at sunset along the junction,
// a small cabin, rabbits in the long grass.
// ================================================================
function scene921() {
const b = new Scene(921930, 'f921');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#ffd9a0', '#f79e4e', '#e8762a', 400, 226, 96, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M620 478 L620 398 L716 366 L800 398 L800 478 Z"/><path d="M608 404 L716 358 L812 404 L798 418 L716 378 L622 418 Z" fill="#75512c"/></g>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 740);
b.track(400, 88, 16); b.track(96, 54, 12);
// semaphore posts: white posts, red arms, spectacle glasses
const sema = (x, yBase, s, armA, lamp) => {
let g = '<rect x="' + (x - 5 * s) + '" y="' + (yBase - 300 * s) + '" width="' + (10 * s) + '" height="' + (300 * s) + '" fill="#e8e4da" stroke="#8a8a80" stroke-width="2.4"/>';
for (let i = 0; i < 5; i++) g += '<path d="M' + (x - 14 * s) + ' ' + (yBase - (52 + i * 52) * s) + ' L' + (x + 14 * s) + ' ' + (yBase - (52 + i * 52) * s) + '" stroke="#8a8a80" stroke-width="' + (3.4 * s) + '"/>';
g += '<circle cx="' + x + '" cy="' + (yBase - 292 * s) + '" r="' + (10 * s) + '" fill="#37474e"/>';
g += '<g transform="rotate(' + armA + ' ' + x + ' ' + (yBase - 292 * s) + ')"><path d="M' + x + ' ' + (yBase - 300 * s) + ' L' + (x + 86 * s) + ' ' + (yBase - 300 * s) + ' L' + (x + 86 * s) + ' ' + (yBase - 282 * s) + ' L' + x + ' ' + (yBase - 282 * s) + ' Z" fill="#e5484d"/><rect x="' + (x + 58 * s) + '" y="' + (yBase - 300 * s) + '" width="' + (14 * s) + '" height="' + (18 * s) + '" fill="#fdf3da"/></g>';
g += '<circle cx="' + x + '" cy="' + (yBase - 258 * s) + '" r="' + (7.4 * s) + '" fill="' + lamp + '"/>';
return g;
};
b.add(sema(150, 900, 1.06, -38, '#57c46a') + sema(310, 860, 0.92, 0, '#e5484d') + sema(520, 880, 1.0, -38, '#57c46a') + sema(668, 920, 1.12, 0, '#e5484d'));
// junction cabin
b.add('<g><path d="M60 1010 L60 922 L156 922 L156 1010 Z" fill="#8a5a34"/><path d="M50 926 L108 890 L166 926 Z" fill="#5d3a1a"/><rect x="78" y="942" width="60" height="40" rx="6" fill="' + winG + '" stroke="#5d3a1a" stroke-width="3.6"/></g>');
// rabbits in the grass
const rab = (x, y, s) => '<g fill="#c9b8a6"><ellipse cx="' + x + '" cy="' + y + '" rx="' + (21 * s) + '" ry="' + (13 * s) + '"/><circle cx="' + (x + 19 * s) + '" cy="' + (y - 8 * s) + '" r="' + (9.4 * s) + '"/><path d="M' + (x + 14 * s) + ' ' + (y - 15 * s) + ' L' + (x + 12 * s) + ' ' + (y - 36 * s) + ' M' + (x + 21 * s) + ' ' + (y - 16 * s) + ' L' + (x + 23 * s) + ' ' + (y - 37 * s) + '" stroke="#c9b8a6" stroke-width="' + (5.4 * s) + '" stroke-linecap="round"/><circle cx="' + (x + 22 * s) + '" cy="' + (y - 9 * s) + '" r="' + (1.9 * s) + '" fill="#2e1f0e"/><circle cx="' + (x - 21 * s) + '" cy="' + (y - 3 * s) + '" r="' + (6 * s) + '" fill="#efe6da"/></g>';
b.add(rab(268, 1050, 1) + rab(560, 1086, 0.85) + rab(640, 1020, 0.7));
b.add(b.crate(420, 1058, 78, '#a9743f', '#5d3a1a'));
b.grass(34, (x, y) => (x > 120 && x < 200) || (x > 640 && x < 720));
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 931-940 · OLD TOWN GATE (L940) — the parcel office and
// pigeon loft: a plum mail coach heaped with parcels, the loft
// with pigeons looping home, sacks and cobbles.
// ================================================================
function scene931() {
const b = new Scene(931940, 'f931');
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
b.sky('#ffe9ad', '#f9c168', '#f2a83e', 250, 200, 82, '#ffedb8');
// office + loft skyline
b.add('<g><path d="M36 486 L36 340 L220 340 L220 486 Z" fill="#7a3b8f"/><path d="M24 346 L128 296 L232 346 Z" fill="#4c2560"/><rect x="66" y="386" width="52" height="64" rx="8" fill="' + winG + '" stroke="#4c2560" stroke-width="4.4"/><rect x="140" y="386" width="52" height="64" rx="8" fill="' + winG + '" stroke="#4c2560" stroke-width="4.4"/><path d="M118 450 L118 486" stroke="#4c2560" stroke-width="5"/></g>');
b.add('<g><rect x="586" y="330" width="150" height="156" fill="#8a5a34"/><path d="M574 336 L661 288 L748 336 Z" fill="#5d3a1a"/><rect x="612" y="356" width="98" height="66" rx="8" fill="#6e4525"/>');
for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) b.add('<rect x="' + (622 + j * 23) + '" y="' + (364 + i * 19) + '" width="16" height="13" rx="3" fill="#2e1f0e"/>');
b.add('<path d="M622 448 L700 448" stroke="#5d3a1a" stroke-width="6"/>');
for (const pg of [[630, 440], [664, 436], [696, 441]]) b.add('<ellipse cx="' + pg[0] + '" cy="' + pg[1] + '" rx="9" ry="6" fill="#8fa5ae"/><circle cx="' + (pg[0] + 8) + '" cy="' + (pg[1] - 4) + '" r="4" fill="#66757c"/>');
b.add('</g>');
// pigeons looping home
for (let i = 0; i < 7; i++) { const x = 330 + i * 30, y = 190 + Math.sin(i * 1.1) * 36; b.add('<path d="M' + x + ' ' + y + ' q8 -9 16 0 q8 -9 16 0" stroke="#54666e" stroke-width="3.2" fill="none" opacity="0.8"/>'); }
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 420);
b.cobbles(520, '#a08b62', '#8f7752', '#5d4630');
// MAIL COACH hero (horse-drawn, plum + brass)
b.add('<ellipse cx="400" cy="996" rx="240" ry="24" fill="#3d2c16" opacity="0.28"/>');
b.add('<g><path d="M238 950 L238 756 Q238 716 278 716 L470 716 Q510 716 510 756 L510 950 Z" fill="#7a3b8f" stroke="#4c2560" stroke-width="6"/><path d="M238 800 L510 800" stroke="#4c2560" stroke-width="5" opacity="0.6"/><rect x="300" y="742" width="148" height="86" rx="14" fill="' + winG + '" stroke="#4c2560" stroke-width="5"/><path d="M374 742 L374 828" stroke="#4c2560" stroke-width="4" opacity="0.65"/><circle cx="374" cy="700" r="24" fill="#fdf3da" stroke="#c06f1d" stroke-width="5"/><path d="M374 684 L378 696 L391 697 L381 705 L384 718 L374 711 L364 718 L367 705 L357 697 L370 696 Z" fill="#e79a3c"/><rect x="238" y="930" width="272" height="24" rx="8" fill="#4c2560"/></g>');
for (const wx of [286, 462]) b.add('<circle cx="' + wx + '" cy="986" r="34" fill="none" stroke="#4a3418" stroke-width="8"/><circle cx="' + wx + '" cy="986" r="7" fill="#4a3418"/>');
// parcels heaped on the roof + beside
const parcel = (x, y, w, col) => '<g><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (w * 0.66) + '" rx="6" fill="' + col + '" stroke="#5d3a1a" stroke-width="3.2"/><path d="M' + (x + w / 2) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y + w * 0.66) + ' M' + x + ' ' + (y + w * 0.33) + ' L' + (x + w) + ' ' + (y + w * 0.33) + '" stroke="#5d3a1a" stroke-width="2.6" opacity="0.55"/></g>';
b.add(parcel(286, 664, 76, '#c9a86a') + parcel(366, 656, 84, '#b5854e') + parcel(120, 1006, 88, '#c9a86a') + parcel(586, 1014, 80, '#b5854e') + parcel(606, 952, 64, '#c9a86a'));
// horse waiting right
b.add('<g><ellipse cx="690" cy="900" rx="42" ry="25" fill="#8a5a34"/><circle cx="728" cy="872" r="16" fill="#8a5a34"/><path d="M716 860 Q724 842 732 858 Q740 844 740 864 L732 878 Z" fill="#5d3a1a"/><circle cx="732" cy="868" r="3" fill="#2e1f0e"/><path d="M664 922 L658 952 M716 922 L722 952" stroke="#5d3a1a" stroke-width="7" stroke-linecap="round"/><path d="M650 894 Q634 872 644 856" stroke="#5d3a1a" stroke-width="6.4" fill="none" stroke-linecap="round"/></g>');
b.add(b.lampPost(180, 800, 1.1, true));
b.add('<path d="' + gearD(520, 1096, 24, 17, 8, 0.2) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.2"/>');
b.grain(400); b.vignette();
return b.svg();
}

// ================================================================
// 941-950 · SPLITWORKS GATE (L950) — the works open day: the
// depot dressed for visitors, a loco on a display plinth,
// bunting, stalls and balloon bunches, the roundhouse behind.
// ================================================================
function scene941() {
const b = new Scene(941950, 'f941');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#fff0bd', '#f9c168', '#f2a83e', 400, 184, 88, '#ffedb8');
// roundhouse arc behind
b.add('<path d="M60 486 L60 316 Q400 224 740 316 L740 486 Z" fill="#8a5a34"/>');
b.add('<path d="M48 322 Q400 214 752 322 L752 346 Q400 244 48 346 Z" fill="#6e4525"/>');
for (const bx of [190, 400, 610]) b.add('<path d="M' + (bx - 64) + ' 486 L' + (bx - 64) + ' 404 A64 54 0 0 1 ' + (bx + 64) + ' 404 L' + (bx + 64) + ' 486 Z" fill="#2e1f0e"/>');
b.add('<circle cx="190" cy="452" r="34" fill="#1b7f86"/><circle cx="610" cy="452" r="34" fill="#e8572a"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 760);
// display plinth + loco (front-on, polished teal)
b.add('<rect x="216" y="952" width="368" height="30" rx="8" fill="#66757c"/>');
b.add('<rect x="196" y="982" width="408" height="24" rx="8" fill="#54666e"/>');
b.add('<ellipse cx="400" cy="1014" rx="230" ry="20" fill="#3d2c16" opacity="0.3"/>');
b.add('<path d="M400 556 L400 640" stroke="#fff3d0" stroke-width="9" opacity="0.5" stroke-linecap="round"/>');
for (let i = 0; i < 4; i++) b.add('<circle cx="' + (405 + i * 6) + '" cy="' + (540 - i * 20) + '" r="' + (6 + i * 2.4) + '" fill="#fff3d0" opacity="' + (0.48 - i * 0.05) + '"/>');
b.add('<rect x="384" y="548" width="32" height="46" rx="6" fill="#0d4a50"/>');
b.add('<path d="M372 600 L428 600 L420 632 L380 632 Z" fill="' + brass + '"/>');
b.add('<path d="M292 716 L292 660 Q292 628 326 628 L474 628 Q508 628 508 660 L508 716 Z" fill="#0d4a50"/>');
b.add('<rect x="330" y="648" width="58" height="42" rx="8" fill="' + winG + '" stroke="#082c30" stroke-width="4.2"/><rect x="412" y="648" width="58" height="42" rx="8" fill="' + winG + '" stroke="#082c30" stroke-width="4.2"/>');
b.add('<path d="M270 944 L270 716 L530 716 L530 944 Q530 960 514 960 L286 960 Q270 960 270 944 Z" fill="#14666b"/>');
b.add('<circle cx="400" cy="812" r="82" fill="#0d4a50" stroke="#082c30" stroke-width="6"/>');
b.add('<circle cx="400" cy="812" r="57" fill="#1b7f86"/>');
for (let rvt = 0; rvt < 10; rvt++) { const a = rvt / 10 * Math.PI * 2; b.add('<circle cx="' + (400 + 70 * Math.cos(a)).toFixed(0) + '" cy="' + (812 + 70 * Math.sin(a)).toFixed(0) + '" r="4.2" fill="#082c30"/>'); }
b.add('<circle cx="400" cy="786" r="16" fill="#fff8e2" stroke="#c06f1d" stroke-width="4"/>');
b.add('<path d="M274 944 L526 944" stroke="#e5484d" stroke-width="16"/>');
// bunting swags + balloons + stalls
b.add(b.bunting(50, 520, 750, 520, 13, ['#e5484d', '#ffd21f', '#1b7f86', '#e8572a'], 70));
b.add(b.bunting(50, 620, 750, 620, 13, ['#ffd21f', '#1b7f86', '#e5484d', '#e8572a'], 60));
for (const bl of [[120, 830, '#e5484d'], [150, 806, '#ffd21f'], [652, 818, '#3f8fd2'], [682, 842, '#f97b9e']]) b.add('<path d="M' + bl[0] + ' ' + (bl[1] + 26) + ' L' + (bl[0] + 6) + ' 1010" stroke="#5d3a1a" stroke-width="2.2"/><ellipse cx="' + bl[0] + '" cy="' + bl[1] + '" rx="17" ry="21" fill="' + bl[2] + '"/>');
const stall = (x, col) => '<g><rect x="' + x + '" y="912" width="130" height="11" rx="5" fill="#5d3a1a"/><path d="M' + x + ' 912 L' + (x + 65) + ' 862 L' + (x + 130) + ' 912 Z" fill="' + col + '"/><rect x="' + (x + 9) + '" y="924" width="112" height="62" rx="7" fill="#6e4525"/></g>';
b.add(stall(52, '#e5484d') + stall(618, '#1b7f86'));
b.add(b.pumpkin(104, 1006, 19, '#e8762a') + b.pumpkin(676, 1006, 19, '#e8762a'));
b.grass(18, (x, y) => y > 1020);
b.grain(430); b.vignette();
return b.svg();
}
// ================================================================
// 951-960 · OLD TOWN GATE (L960) — the observatory hill: a
// domed observatory over the sleeping town, its telescope
// poking from the slit, a shooting star, lit windows below.
// ================================================================
function scene951() {
const b = new Scene(951960, 'f951');
const dome = b.lin('dome', [[0, '#aebfca'], [0.55, '#7e97a6'], [1, '#54666e']], 0.3);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.duskSky('#1f1838', '#3a2a5e', '#6d3f7d', 640, 128);
// deep-night backdrop: the band between sky and hill is never unpainted
b.add('<rect x="0" y="470" width="800" height="730" fill="#241a40"/>');
// shooting star, clear of the moon: bright head, tapering trail, sparkle cross
b.add('<path d="M150 96 L100 62" stroke="#fff6d8" stroke-width="5" stroke-linecap="round" opacity="0.9"/><path d="M160 108 L118 76" stroke="#fff6d8" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/><circle cx="152" cy="98" r="5.4" fill="#fff8e0"/><path d="M152 84 L152 112 M138 98 L166 98" stroke="#fff8e0" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>');
// hill
b.add('<path d="M0 1200 L0 700 Q400 560 800 700 L800 1200 Z" fill="#2e2148"/>');
for (let i = 0; i < 560; i++) b.add('<circle cx="' + b.rr(6, 794).toFixed(0) + '" cy="' + b.rr(700, 1180).toFixed(0) + '" r="' + b.rr(1.2, 3.4).toFixed(1) + '" fill="#574a75" opacity="' + b.rr(0.25, 0.6).toFixed(2) + '"/>');
// observatory: drum + dome + telescope
b.add('<rect x="286" y="476" width="228" height="120" rx="10" fill="#4e4066"/>');
for (let i = 0; i < 4; i++) b.add('<rect x="' + (306 + i * 52) + '" y="512" width="30" height="42" rx="6" fill="' + winG + '" opacity="0.92"/>');
b.add('<path d="M278 482 A122 104 0 0 1 522 482 Z" fill="' + dome + '"/>');
b.add('<path d="M386 388 L414 388 L410 478 L390 478 Z" fill="#241c44"/>');
b.add('<g transform="rotate(24 400 420)"><rect x="392" y="252" width="17" height="150" rx="8" fill="#c0ccd2" stroke="#66757c" stroke-width="3.4"/><rect x="386" y="238" width="29" height="24" rx="7" fill="#37474e"/></g>');
b.add('<path d="M278 482 L522 482" stroke="#37474e" stroke-width="7"/>');
// fir silhouettes on the hill shoulders
const fir9 = (x, y, s) => '<g fill="#1c1428"><path d="M' + x + ' ' + (y - 64 * s) + ' L' + (x + 26 * s) + ' ' + (y - 18 * s) + ' L' + (x + 12 * s) + ' ' + (y - 18 * s) + ' L' + (x + 32 * s) + ' ' + (y + 22 * s) + ' L' + (x - 32 * s) + ' ' + (y + 22 * s) + ' L' + (x - 12 * s) + ' ' + (y - 18 * s) + ' L' + (x - 26 * s) + ' ' + (y - 18 * s) + ' Z"/><rect x="' + (x - 4 * s) + '" y="' + (y + 22 * s) + '" width="' + (8 * s) + '" height="' + (13 * s) + '" fill="#140e20"/></g>';
b.add(fir9(92, 760, 1.1) + fir9(246, 836, 0.85) + fir9(664, 770, 1.15) + fir9(726, 824, 0.9) + fir9(58, 880, 1.3) + fir9(752, 930, 1.35));
// winding path with lanterns down the hill
b.add('<path d="M400 596 Q330 700 420 790 Q510 880 420 970 Q350 1040 400 1120" fill="none" stroke="#6a5a80" stroke-width="17" opacity="0.75"/>');
for (const lp of [[352, 690], [452, 800], [386, 916], [430, 1030]]) b.add('<circle cx="' + lp[0] + '" cy="' + lp[1] + '" r="12" fill="#ffd98a" opacity="0.3"/><circle cx="' + lp[0] + '" cy="' + lp[1] + '" r="5.4" fill="#ffe9ae"/>');
// sleeping town below (roofs + lit windows)
b.add('<g fill="#241a3e"><path d="M16 1200 L16 1052 L130 1052 L130 1200 Z"/><path d="M6 1056 L73 1014 L140 1056 Z"/><path d="M640 1200 L640 1066 L770 1066 L770 1200 Z"/><path d="M630 1070 L705 1026 L780 1070 Z"/><path d="M470 1200 L470 1100 L580 1100 L580 1200 Z"/><path d="M460 1104 L525 1068 L590 1104 Z"/></g>');
for (const wn of [[44, 1090], [84, 1120], [668, 1104], [716, 1134], [496, 1130], [536, 1152]]) b.add('<rect x="' + wn[0] + '" y="' + wn[1] + '" width="15" height="18" rx="3.4" fill="#ffd98a" opacity="0.92"/>');
// owl on a branch, watching the sky
b.add('<g><path d="M120 830 Q180 806 236 826" stroke="#1c1428" stroke-width="8" fill="none" stroke-linecap="round"/><ellipse cx="182" cy="796" rx="19" ry="24" fill="#8a6a9e"/><circle cx="182" cy="778" r="14" fill="#a587b8"/><circle cx="176" cy="776" r="4.6" fill="#241a3e"/><circle cx="188" cy="776" r="4.6" fill="#241a3e"/><circle cx="176" cy="776" r="1.8" fill="#ffd98a"/><circle cx="188" cy="776" r="1.8" fill="#ffd98a"/><path d="M179 784 L185 784 L182 790 Z" fill="#e79a3c"/><path d="M166 758 L162 746 L172 754 M198 758 L202 746 L192 754" fill="#8a6a9e"/></g>');
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 961-970 · SPLITWORKS GATE (L970) — the sunset freightliner:
// a long container train side-on across the frame at sunset,
// a gantry silhouette, a river sparkle strip at the foot.
// ================================================================
function scene961() {
const b = new Scene(961970, 'f961');
const sea = b.lin('sea', [[0, '#f2a83e'], [0.5, '#c65b6e'], [1, '#63396b']]);
b.sky('#ffd9a0', '#f79e4e', '#e8762a', 400, 240, 104, '#ffedb8');
b.add('<g fill="#7a4030"><path d="M30 478 L30 398 L120 366 L210 398 L210 478 Z"/><path d="M18 404 L120 358 L222 404 L208 418 L120 376 L32 418 Z" fill="#5e2f22"/><rect x="600" y="412" width="18" height="66"/><rect x="596" y="402" width="26" height="12" rx="3"/></g>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (615 + i * 6) + '" cy="' + (386 - i * 16) + '" r="' + (6 + i * 2.3) + '" fill="#ffe3c2" opacity="' + (0.44 - i * 0.05) + '"/>');
b.ground('#8a5a44', '#744a38', '#5c3a2c', ['#46302a', '#a87c5f', '#c2a878', '#38241e'], 740);
// embankment + track
b.add('<path d="M0 690 L800 690 L800 760 L0 760 Z" fill="#6e4525"/>');
let tr = '';
for (let i = 0; i < 15; i++) tr += '<rect x="' + (8 + i * 54) + '" y="700" width="34" height="36" rx="4" fill="#543e20"/>';
tr += '<rect x="0" y="706" width="800" height="7" fill="#c0ccd2"/><rect x="0" y="724" width="800" height="7" fill="#c0ccd2"/>';
b.add(tr);
// gantry silhouette
b.add('<g fill="#46302a"><rect x="96" y="470" width="13" height="226"/><rect x="690" y="470" width="13" height="226"/><rect x="88" y="458" width="622" height="14" rx="5"/></g>');
b.add('<circle cx="240" cy="492" r="6.4" fill="#57c46a"/><circle cx="560" cy="492" r="6.4" fill="#e5484d"/>');
// long train: loco + five containers
b.add('<g><path d="M24 690 L24 580 Q24 556 48 556 L76 556 L76 690 Z" fill="#93381f"/><rect x="76" y="592" width="104" height="98" rx="11" fill="#c94f2e"/><circle cx="118" cy="576" r="17" fill="#93381f"/><rect x="110" y="532" width="16" height="28" fill="#5e2f22"/><rect x="88" y="566" width="26" height="22" rx="5" fill="#ffe9ae" stroke="#93381f" stroke-width="3.4"/><rect x="20" y="678" width="164" height="13" rx="5" fill="#5e2f22"/><circle cx="52" cy="700" r="20" fill="#2c2226"/><circle cx="140" cy="700" r="20" fill="#2c2226"/><path d="M60 540 Q110 500 190 508" stroke="#ffe3c2" stroke-width="9" fill="none" opacity="0.6" stroke-linecap="round"/></g>');
const cont = (x, col, ink) => '<g><rect x="' + x + '" y="586" width="118" height="102" rx="8" fill="' + col + '" stroke="' + ink + '" stroke-width="3.6"/>' + [0.2, 0.42, 0.64, 0.86].map(t => '<path d="M' + (x + 118 * t) + ' 590 L' + (x + 118 * t) + ' 684" stroke="' + ink + '" stroke-width="3" opacity="0.5"/>').join('') + '<circle cx="' + (x + 28) + '" cy="700" r="16" fill="#2c2226"/><circle cx="' + (x + 90) + '" cy="700" r="16" fill="#2c2226"/></g>';
b.add(cont(196, '#1b7f86', '#0d4a50') + cont(322, '#f5b82e', '#a8741a') + cont(448, '#7a3b8f', '#4c2560') + cont(574, '#3f8fd2', '#1d5c96') + cont(700, '#e8572a', '#93381f'));
// river sparkle at the foot
b.add('<rect x="0" y="1010" width="800" height="190" fill="' + sea + '"/>');
for (let i = 0; i < 60; i++) b.add('<path d="M' + b.rr(8, 760).toFixed(0) + ' ' + b.rr(1030, 1180).toFixed(0) + ' q11 -5 22 0" stroke="' + (b.R() < 0.45 ? '#ffd98a' : '#e8b7c2') + '" stroke-width="2.8" fill="none" opacity="' + b.rr(0.35, 0.8).toFixed(2) + '"/>');
b.add('<g><path d="M96 1096 L188 1096 L176 1116 L108 1116 Z" fill="#46302a"/><rect x="126" y="1074" width="34" height="22" rx="5" fill="#5e2f22"/><rect x="140" y="1058" width="8" height="17" fill="#46302a"/><circle cx="144" cy="1052" r="4.6" fill="#ffd98a"/></g>');
b.grass(14, (x, y) => y > 780 && y < 1000);
b.grain(400); b.vignette();
return b.svg();
}

// ================================================================
// 971-980 · OLD TOWN GATE (L980) — the frozen fountain rink:
// an ice rink ringed round the town fountain, penguins and
// ducks in scarves gliding, snow falling, lantern light.
// ================================================================
function scene971() {
const b = new Scene(971980, 'f971');
b.duskSky('#2c2a55', '#563a6e', '#9a5a78', 668, 146);
b.add('<g fill="#3a2a55"><path d="M8 486 L8 402 L100 402 L100 486 Z"/><path d="M-2 406 L54 368 L110 406 Z"/><path d="M646 486 L646 394 L752 394 L752 486 Z"/><path d="M634 398 L699 356 L764 398 Z"/></g>');
b.add('<g fill="#fdf6ec"><path d="M-2 406 L54 368 L110 406 L94 408 L54 380 L14 408 Z"/><path d="M634 398 L699 356 L764 398 L748 400 L699 368 L650 400 Z"/></g>');
b.add('<rect x="36" y="430" width="15" height="19" rx="3.4" fill="#ffd98a" opacity="0.92"/><rect x="676" y="424" width="15" height="19" rx="3.4" fill="#ffd98a" opacity="0.9"/>');
// snowfield
b.add('<rect x="0" y="452" width="800" height="748" fill="#dfe8f5"/>');
for (let i = 0; i < 36; i++) b.add('<ellipse cx="' + b.rr(20, 780).toFixed(0) + '" cy="' + b.rr(500, 1180).toFixed(0) + '" rx="' + b.rr(40, 120).toFixed(0) + '" ry="' + b.rr(9, 24).toFixed(0) + '" fill="#ffffff" opacity="' + b.rr(0.3, 0.65).toFixed(2) + '"/>');
let spk9 = '';
for (let i = 0; i < 820; i++) spk9 += '<circle cx="' + b.rr(6, 794).toFixed(0) + '" cy="' + b.rr(466, 1190).toFixed(0) + '" r="' + b.rr(0.9, 2.4).toFixed(1) + '" fill="' + (b.R() < 0.55 ? '#ffffff' : '#b9d2ee') + '" opacity="' + b.rr(0.25, 0.6).toFixed(2) + '"/>';
b.add(spk9);
// a snowman and snowy firs keep the quiet band behind the rink company
const fir7 = (x, y, s) => '<g><path d="M' + x + ' ' + (y - 62 * s) + ' L' + (x + 25 * s) + ' ' + (y - 16 * s) + ' L' + (x + 11 * s) + ' ' + (y - 16 * s) + ' L' + (x + 30 * s) + ' ' + (y + 20 * s) + ' L' + (x - 30 * s) + ' ' + (y + 20 * s) + ' L' + (x - 11 * s) + ' ' + (y - 16 * s) + ' L' + (x - 25 * s) + ' ' + (y - 16 * s) + ' Z" fill="#2e6b46"/><path d="M' + x + ' ' + (y - 62 * s) + ' L' + (x + 25 * s) + ' ' + (y - 16 * s) + ' L' + (x + 11 * s) + ' ' + (y - 16 * s) + ' L' + (x + 30 * s) + ' ' + (y + 20 * s) + ' L' + (x - 30 * s) + ' ' + (y + 20 * s) + ' L' + (x - 11 * s) + ' ' + (y - 16 * s) + ' L' + (x - 25 * s) + ' ' + (y - 16 * s) + ' Z" fill="#ffffff" opacity="0.30"/><rect x="' + (x - 4 * s) + '" y="' + (y + 20 * s) + '" width="' + (8 * s) + '" height="' + (12 * s) + '" fill="#5d4126"/></g>';
b.add(fir7(648, 592, 1.15) + fir7(720, 636, 0.9) + fir7(64, 646, 0.95));
b.add('<g><ellipse cx="150" cy="664" rx="56" ry="9" fill="#c9d8ec" opacity="0.9"/><circle cx="150" cy="642" r="24" fill="#ffffff"/><circle cx="150" cy="604" r="19" fill="#ffffff"/><circle cx="150" cy="574" r="14.5" fill="#ffffff"/><path d="M133 586 Q150 595 167 586 L167 597 Q150 605 133 597 Z" fill="#e5484d"/><path d="M163 594 L176 616 L166 619 L156 600 Z" fill="#e5484d"/><circle cx="145" cy="570" r="2.4" fill="#2b2b33"/><circle cx="155" cy="570" r="2.4" fill="#2b2b33"/><path d="M156 577 L167 580 L156 583 Z" fill="#e8762a"/><circle cx="150" cy="600" r="2.5" fill="#2b2b33"/><circle cx="150" cy="613" r="2.5" fill="#2b2b33"/><circle cx="150" cy="636" r="2.5" fill="#2b2b33"/><path d="M137 604 L112 588 M163 604 L188 590" stroke="#7d5027" stroke-width="4.2" stroke-linecap="round" fill="none"/></g>');
// the rink: a great ice ellipse
b.add('<ellipse cx="400" cy="880" rx="330" ry="215" fill="#bcd8f2"/>');
b.add('<ellipse cx="400" cy="872" rx="330" ry="215" fill="#d6ebfc"/>');
let skate = '';
for (let i = 0; i < 60; i++) { const x = b.rr(120, 680), y = b.rr(720, 1060); skate += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' q26 10 52 2" stroke="#ffffff" stroke-width="2.6" fill="none" opacity="0.65"/>'; }
b.add(skate);
// fountain, frozen mid-spray (ice sculpture heart)
b.add('<ellipse cx="400" cy="906" rx="86" ry="19" fill="#a8c8ec"/>');
b.add('<path d="M372 902 L380 812 L420 812 L428 902 Z" fill="#647d9e" stroke="#4a5f7c" stroke-width="3"/>');
b.add('<path d="M400 812 Q356 762 372 724 Q384 696 400 716 Q416 696 428 724 Q444 762 400 812 Z" fill="#a5d3f7" stroke="#ffffff" stroke-width="3.4"/>');
b.add('<path d="M400 812 Q372 776 380 744" stroke="#ffffff" stroke-width="5" fill="none" opacity="0.8"/>');
// skating penguins (scarved) + ducks
const peng = (x, y, s, scarf) => '<g><ellipse cx="' + x + '" cy="' + y + '" rx="' + (21 * s) + '" ry="' + (27 * s) + '" fill="#2e3440"/><ellipse cx="' + x + '" cy="' + (y + 6 * s) + '" rx="' + (12.4 * s) + '" ry="' + (17 * s) + '" fill="#fdf6ec"/><circle cx="' + (x - 5 * s) + '" cy="' + (y - 12 * s) + '" r="' + (2.4 * s) + '" fill="#fdf6ec"/><circle cx="' + (x + 5 * s) + '" cy="' + (y - 12 * s) + '" r="' + (2.4 * s) + '" fill="#fdf6ec"/><path d="M' + (x - 4 * s) + ' ' + (y - 5 * s) + ' L' + (x + 4 * s) + ' ' + (y - 5 * s) + ' L' + x + ' ' + (y + 1 * s) + ' Z" fill="#f9a53e"/><path d="M' + (x - 21 * s) + ' ' + (y - 2 * s) + ' Q' + (x - 34 * s) + ' ' + (y - 14 * s) + ' ' + (x - 30 * s) + ' ' + (y - 24 * s) + ' M' + (x + 21 * s) + ' ' + (y - 2 * s) + ' Q' + (x + 34 * s) + ' ' + (y - 14 * s) + ' ' + (x + 30 * s) + ' ' + (y - 24 * s) + '" stroke="#2e3440" stroke-width="' + (6 * s) + '" fill="none" stroke-linecap="round"/><path d="M' + (x - 13 * s) + ' ' + (y + 28 * s) + ' L' + (x - 4 * s) + ' ' + (y + 28 * s) + ' M' + (x + 4 * s) + ' ' + (y + 28 * s) + ' L' + (x + 13 * s) + ' ' + (y + 28 * s) + '" stroke="#8fa5ae" stroke-width="' + (3.4 * s) + '" stroke-linecap="round"/><path d="M' + (x - 14 * s) + ' ' + (y - 18 * s) + ' Q' + x + ' ' + (y - 11 * s) + ' ' + (x + 14 * s) + ' ' + (y - 18 * s) + ' L' + (x + 14 * s) + ' ' + (y - 10 * s) + ' Q' + x + ' ' + (y - 3 * s) + ' ' + (x - 14 * s) + ' ' + (y - 10 * s) + ' Z" fill="' + scarf + '"/></g>';
b.add(peng(216, 830, 1.05, '#e5484d') + peng(586, 856, 0.92, '#1b7f86') + peng(310, 990, 0.8, '#f5b82e') + peng(520, 1006, 0.72, '#e5484d'));
const duck = (x, y, s, scarf) => '<g><ellipse cx="' + x + '" cy="' + y + '" rx="' + (20 * s) + '" ry="' + (13 * s) + '" fill="#fdf6ec"/><circle cx="' + (x + 16 * s) + '" cy="' + (y - 10 * s) + '" r="' + (9 * s) + '" fill="#fdf6ec"/><circle cx="' + (x + 18 * s) + '" cy="' + (y - 12 * s) + '" r="' + (1.9 * s) + '" fill="#2e1f0e"/><path d="M' + (x + 23 * s) + ' ' + (y - 9 * s) + ' L' + (x + 31 * s) + ' ' + (y - 6 * s) + ' L' + (x + 23 * s) + ' ' + (y - 3 * s) + ' Z" fill="#f9a53e"/><path d="M' + (x - 18 * s) + ' ' + (y - 4 * s) + ' L' + (x - 28 * s) + ' ' + (y - 12 * s) + '" stroke="#e8e0cc" stroke-width="' + (4.4 * s) + '" stroke-linecap="round"/><path d="M' + (x + 8 * s) + ' ' + (y - 16 * s) + ' Q' + (x + 16 * s) + ' ' + (y - 12 * s) + ' ' + (x + 24 * s) + ' ' + (y - 15 * s) + ' L' + (x + 23 * s) + ' ' + (y - 8 * s) + ' Q' + (x + 15 * s) + ' ' + (y - 5 * s) + ' ' + (x + 8 * s) + ' ' + (y - 9 * s) + ' Z" fill="' + scarf + '"/></g>';
b.add(duck(528, 796, 0.95, '#3f8fd2') + duck(150, 950, 0.8, '#e5484d'));
b.add(b.lampPost(96, 800, 1.15, true) + b.lampPost(704, 800, 1.15, true));
b.add(b.bunting(96, 668, 704, 668, 10, ['#e5484d', '#ffd21f', '#3f8fd2', '#f97b9e'], 56));
let sf = '';
for (let i = 0; i < 200; i++) sf += '<circle cx="' + b.rr(4, 796).toFixed(0) + '" cy="' + b.rr(10, 1150).toFixed(0) + '" r="' + b.rr(1.6, 3.8).toFixed(1) + '" fill="#ffffff" opacity="' + b.rr(0.35, 0.85).toFixed(2) + '"/>';
b.add(sf);
b.vignette();
return b.svg();
}

// ================================================================
// 981-990 · SPLITWORKS GATE (L990) — the festival of engines:
// three plump locos front-on under a bunting gantry (teal,
// plum, coral), lamps lit, petal confetti, the whole yard
// dressed for the last celebration before the finale.
// ================================================================
function scene981() {
const b = new Scene(981990, 'f981');
const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
const winG = b.lin('win', [[0, '#ffe9ae'], [1, '#f5b82e']]);
b.sky('#fff0bd', '#f9c168', '#f2a83e', 400, 188, 90, '#ffedb8');
b.add('<g fill="#8a6238"><path d="M24 478 L24 392 L110 362 L196 392 L196 478 Z"/><path d="M12 398 L110 354 L208 398 L194 412 L110 372 L26 412 Z" fill="#75512c"/><rect x="640" y="398" width="19" height="80"/><rect x="636" y="388" width="27" height="13" rx="3"/></g>');
for (let i = 0; i < 5; i++) b.add('<circle cx="' + (655 + i * 6) + '" cy="' + (372 - i * 17) + '" r="' + (6 + i * 2.4) + '" fill="#fff3d0" opacity="' + (0.46 - i * 0.05) + '"/>');
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 780);
b.track(148, 60, 13); b.track(400, 68, 14); b.track(652, 60, 13);
// gantry dressed with bunting + lamps
b.add('<g fill="#37474e"><rect x="66" y="470" width="14" height="200"/><rect x="720" y="470" width="14" height="200"/><rect x="58" y="456" width="684" height="15" rx="5"/></g>');
b.add(b.bunting(80, 478, 720, 478, 12, ['#e5484d', '#ffd21f', '#1b7f86', '#e8572a'], 52));
for (const hx of [148, 400, 652]) { b.add('<circle cx="' + hx + '" cy="500" r="16" fill="#ffd98a" opacity="0.4"/><circle cx="' + hx + '" cy="500" r="8" fill="#fff3cf"/>'); }
// three locos front-on
const loco = (cx, body, dark, light) => {
let s = '<ellipse cx="' + cx + '" cy="986" rx="118" ry="20" fill="#3d2c16" opacity="0.3"/>';
s += '<rect x="' + (cx - 15) + '" y="560" width="30" height="42" rx="6" fill="' + dark + '"/>';
s += '<path d="M' + (cx - 24) + ' 612 L' + (cx + 24) + ' 612 L' + (cx + 17) + ' 642 L' + (cx - 17) + ' 642 Z" fill="' + brass + '"/>';
s += '<path d="M' + (cx - 78) + ' 726 L' + (cx - 78) + ' 668 Q' + (cx - 78) + ' 640 ' + (cx - 50) + ' 640 L' + (cx + 50) + ' 640 Q' + (cx + 78) + ' 640 ' + (cx + 78) + ' 668 L' + (cx + 78) + ' 726 Z" fill="' + dark + '"/>';
s += '<rect x="' + (cx - 56) + '" y="656" width="112" height="40" rx="9" fill="' + winG + '" stroke="' + dark + '" stroke-width="4.2"/>';
s += '<path d="M' + (cx - 92) + ' 950 L' + (cx - 92) + ' 726 L' + (cx + 92) + ' 726 L' + (cx + 92) + ' 950 Q' + (cx + 92) + ' 966 ' + (cx + 76) + ' 966 L' + (cx - 76) + ' 966 Q' + (cx - 92) + ' 966 ' + (cx - 92) + ' 950 Z" fill="' + body + '"/>';
s += '<circle cx="' + cx + '" cy="830" r="56" fill="' + dark + '"/><circle cx="' + cx + '" cy="830" r="38" fill="' + light + '"/>';
for (let rvt = 0; rvt < 8; rvt++) { const a = rvt / 8 * Math.PI * 2; s += '<circle cx="' + (cx + 47 * Math.cos(a)).toFixed(0) + '" cy="' + (830 + 47 * Math.sin(a)).toFixed(0) + '" r="3.6" fill="' + dark + '"/>'; }
s += '<circle cx="' + cx + '" cy="806" r="12.4" fill="#fff8e2" stroke="#c06f1d" stroke-width="3.4"/>';
s += '<path d="M' + (cx - 92) + ' 944 L' + (cx + 92) + ' 944" stroke="#e5484d" stroke-width="14"/>';
for (const bx of [cx - 62, cx + 62]) s += '<circle cx="' + bx + '" cy="944" r="10.4" fill="#c0ccd2" stroke="#66757c" stroke-width="3"/>';
s += '<path d="M' + (cx - 60) + ' 566 Q' + (cx - 30) + ' 528 ' + (cx + 16) + ' 534" stroke="#fff3d0" stroke-width="8" fill="none" opacity="0.5" stroke-linecap="round"/>';
return s;
};
b.add(loco(148, '#14666b', '#0d4a50', '#1b7f86') + loco(400, '#7a3b8f', '#4c2560', '#9a5bb0') + loco(652, '#d95f43', '#93381f', '#f97b4a'));
// foreground: crates, a buoy nod to the Ferry, petal confetti
b.add(b.crate(56, 1040, 80, '#a9743f', '#5d3a1a') + b.barrel(668, 1052, 50, '#8a5a2e', '#543e20'));
b.add('<g><circle cx="400" cy="1076" r="19" fill="#e5484d"/><rect x="382" y="1071" width="36" height="9" fill="#fdf3da"/><path d="M400 1044 L400 1058" stroke="#37474e" stroke-width="4.4"/></g>');
let cf = '';
for (let i = 0; i < 60; i++) { const x = b.rr(16, 784), y = b.rr(500, 1150), a = b.rr(0, 180); cf += '<path d="M0 -8 Q5 0 0 8 Q-5 0 0 -8 Z" fill="' + ['#e5484d', '#ffd21f', '#f97b9e', '#e8572a'][(b.R() * 4) | 0] + '" opacity="' + b.rr(0.5, 0.9).toFixed(2) + '" transform="translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ') rotate(' + a.toFixed(0) + ')"/>'; }
b.add(cf);
b.grass(16, (x, y) => y > 1000);
b.grain(430); b.vignette();
return b.svg();
}

// ================================================================
// 991-1000 · THE FINALE (L1000) — the journey's end: a great
// golden trophy on a stepped plinth at golden dusk, red carpet
// running to the viewer, petal confetti in the air, and the
// whole journey nodding from the skyline — castle hill, a tiny
// train on its viaduct, the harbour and ferry, market stalls
// at the edges. One hero, everything else in support.
// ================================================================
function scene991() {
const b = new Scene(991000, 'f991');
const gold = b.lin('gold', [[0, '#ffeeb0'], [0.35, '#f9cd5e'], [0.7, '#eda62e'], [1, '#c97a1a']], 0.25);
const goldD = b.lin('goldD', [[0, '#f9cd5e'], [1, '#b96f16']], 0.3);
const sea = b.lin('sea', [[0, '#7ec3e8'], [0.55, '#3f8fd2'], [1, '#1673b8']]);
const glow = b.rad('fglow', [[0, '#fff3cf', 0.9], [1, '#fff3cf', 0]]);
b.sky('#fff0bd', '#f9c168', '#f2a83e', 400, 208, 96, '#ffedb8');
b.add('<circle cx="400" cy="640" r="330" fill="' + glow + '"/>');
// skyline collage: castle hill left, viaduct + tiny train centre, harbour right
b.add('<path d="M0 486 Q120 396 260 440 L260 486 Z" fill="#8f7ba0"/>');
b.add('<g fill="#7a3b8f"><rect x="66" y="368" width="30" height="66"/><rect x="118" y="348" width="36" height="86"/><rect x="170" y="368" width="30" height="66"/><path d="M60 372 L81 344 L102 372 Z M110 352 L136 320 L162 352 Z M164 372 L185 344 L206 372 Z" fill="#4c2560"/><rect x="128" y="392" width="14" height="24" rx="6" fill="#2e1f0e"/></g>');
b.add('<path d="M114 322 L136 300 L136 330" fill="none" stroke="#4c2560" stroke-width="3.4"/><path d="M136 300 L162 308 L136 318 Z" fill="#e5484d"/>');
b.add('<g fill="#8a6238"><rect x="300" y="428" width="16" height="58"/><rect x="484" y="428" width="16" height="58"/><path d="M292 428 Q400 396 508 428 L508 442 Q400 412 292 442 Z"/></g>');
b.add('<g><rect x="346" y="382" width="74" height="32" rx="8" fill="#1b7f86"/><rect x="388" y="362" width="30" height="24" rx="6" fill="#1b7f86"/><rect x="356" y="364" width="12" height="20" rx="4" fill="#0d4a50"/><circle cx="376" cy="376" r="7.4" fill="#ffd98a"/><rect x="428" y="388" width="50" height="26" rx="6" fill="#e8762a"/><circle cx="364" cy="420" r="8" fill="#2c3438"/><circle cx="390" cy="420" r="8" fill="#2c3438"/><circle cx="442" cy="420" r="8" fill="#2c3438"/><circle cx="466" cy="420" r="8" fill="#2c3438"/></g>');
b.add('<rect x="560" y="430" width="240" height="58" fill="' + sea + '"/>');
b.add('<g><path d="M636 430 L724 430 L714 448 L646 448 Z" fill="#c94f2e"/><rect x="656" y="410" width="48" height="20" rx="5" fill="#fdf3da"/><rect x="676" y="394" width="9" height="17" fill="#37474e"/></g>');
b.add('<path d="M580 430 L580 372" stroke="#5d4630" stroke-width="5"/><path d="M584 376 L616 424 L584 424 Z" fill="#fdf3da"/>');
for (let i = 0; i < 20; i++) b.add('<path d="M' + b.rr(566, 786).toFixed(0) + ' ' + b.rr(440, 480).toFixed(0) + ' q9 -4 18 0" stroke="#eaf7ff" stroke-width="2.4" fill="none" opacity="0.65"/>');
// square ground + carpet
b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 420);
b.cobbles(540, '#a08b62', '#8f7752', '#5d4630');
b.add('<path d="M330 1200 L368 830 L432 830 L470 1200 Z" fill="#c22e4e"/>');
b.add('<path d="M330 1200 L368 830 L380 830 L348 1200 Z" fill="#a82440"/>');
b.add('<path d="M470 1200 L432 830 L420 830 L452 1200 Z" fill="#a82440"/>');
for (let i = 0; i < 7; i++) { const y = 880 + i * 48, w = 76 + i * 7; b.add('<path d="M' + (400 - w / 2) + ' ' + y + ' L' + (400 + w / 2) + ' ' + y + '" stroke="#eda62e" stroke-width="3.4" opacity="0.7"/>'); }
// plinth: three steps
b.add('<rect x="252" y="792" width="296" height="34" rx="8" fill="#8f7ba0"/>');
b.add('<rect x="276" y="760" width="248" height="34" rx="8" fill="#a08bb8"/>');
b.add('<rect x="302" y="728" width="196" height="34" rx="8" fill="#8f7ba0"/>');
// THE TROPHY
b.add('<path d="M316 560 Q316 700 400 706 Q484 700 484 560 L484 540 L316 540 Z" fill="' + gold + '" stroke="#a86a12" stroke-width="5"/>');
b.add('<path d="M316 566 Q238 560 240 632 Q242 692 330 690" fill="none" stroke="' + goldD + '" stroke-width="21" stroke-linecap="round"/>');
b.add('<path d="M484 566 Q562 560 560 632 Q558 692 470 690" fill="none" stroke="' + goldD + '" stroke-width="21" stroke-linecap="round"/>');
b.add('<ellipse cx="400" cy="540" rx="86" ry="15" fill="#ffeeb0" stroke="#a86a12" stroke-width="4.4"/>');
b.add('<path d="M340 570 Q336 660 372 690" stroke="#fff6d8" stroke-width="13" fill="none" opacity="0.55" stroke-linecap="round"/>');
b.add('<path d="M400 592 L409 614 L432 615 L414 629 L420 651 L400 638 L380 651 L386 629 L368 615 L391 614 Z" fill="#c22e4e" stroke="#8f1f36" stroke-width="2.6"/>');
b.add('<rect x="382" y="704" width="36" height="26" fill="' + goldD + '"/>');
b.add('<path d="M352 730 L448 730 L440 762 L360 762 Z" fill="' + gold + '" stroke="#a86a12" stroke-width="4"/>');
// sparkles around the cup
let spk = '';
for (const s4 of [[286, 520], [516, 500], [262, 640], [540, 626], [400, 452], [330, 470], [474, 462]]) {
spk += '<path d="M' + s4[0] + ' ' + (s4[1] - 15) + ' L' + (s4[0] + 4) + ' ' + (s4[1] - 4) + ' L' + (s4[0] + 15) + ' ' + s4[1] + ' L' + (s4[0] + 4) + ' ' + (s4[1] + 4) + ' L' + s4[0] + ' ' + (s4[1] + 15) + ' L' + (s4[0] - 4) + ' ' + (s4[1] + 4) + ' L' + (s4[0] - 15) + ' ' + s4[1] + ' L' + (s4[0] - 4) + ' ' + (s4[1] - 4) + ' Z" fill="#fff6d8"/>';
}
for (let i = 0; i < 26; i++) spk += '<circle cx="' + b.rr(180, 620).toFixed(0) + '" cy="' + b.rr(430, 720).toFixed(0) + '" r="' + b.rr(1.8, 3.6).toFixed(1) + '" fill="#fff6d8" opacity="' + b.rr(0.4, 0.9).toFixed(2) + '"/>';
b.add(spk);
// bunting + lanterns + market stalls at the edges
b.add(b.bunting(40, 520, 330, 470, 6, ['#e5484d', '#ffd21f', '#1b7f86'], 44) + b.bunting(470, 470, 760, 520, 6, ['#ffd21f', '#e5484d', '#1b7f86'], 44));
b.add(b.lampPost(120, 900, 1.25, true) + b.lampPost(680, 900, 1.25, true));
const stall = (x, col) => '<g><rect x="' + x + '" y="972" width="128" height="11" rx="5" fill="#5d3a1a"/><path d="M' + x + ' 972 L' + (x + 64) + ' 920 L' + (x + 128) + ' 972 Z" fill="' + col + '"/><rect x="' + (x + 9) + '" y="984" width="110" height="58" rx="7" fill="#6e4525"/></g>';
b.add(stall(36, '#e5484d') + stall(636, '#1b7f86'));
b.add(b.pumpkin(84, 1058, 19, '#e8762a') + b.pumpkin(690, 1058, 19, '#e8762a'));
// petal confetti in the air and on the carpet
let cf = '';
for (let i = 0; i < 80; i++) { const x = b.rr(16, 784), y = b.rr(430, 1160), a = b.rr(0, 180); cf += '<path d="M0 -8 Q5 0 0 8 Q-5 0 0 -8 Z" fill="' + ['#e5484d', '#ffd21f', '#f97b9e', '#e8572a'][(b.R() * 4) | 0] + '" opacity="' + b.rr(0.45, 0.9).toFixed(2) + '" transform="translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ') rotate(' + a.toFixed(0) + ')"/>'; }
b.add(cf);
b.grain(380); b.vignette();
return b.svg();
}
M['mural-701-710']=scene701().svg;
M['mural-711-720']=scene711().svg;
M['mural-721-730']=scene721().svg;
M['mural-731-740']=scene731().svg;
M['mural-741-750']=scene741().svg;
M['mural-751-760']=scene751().svg;
M['mural-761-770']=scene761().svg;
M['mural-771-780']=scene771().svg;
M['mural-781-790']=scene781().svg;
M['mural-791-800']=scene791().svg;
M['mural-801-810']=scene801().svg;
M['mural-811-820']=scene811().svg;
M['mural-821-830']=scene821().svg;
M['mural-831-840']=scene831().svg;
M['mural-841-850']=scene841().svg;
M['mural-851-860']=scene851().svg;
M['mural-861-870']=scene861().svg;
M['mural-871-880']=scene871().svg;
M['mural-881-890']=scene881().svg;
M['mural-891-900']=scene891().svg;
M['mural-901-910']=scene901().svg;
M['mural-911-920']=scene911().svg;
M['mural-921-930']=scene921().svg;
M['mural-931-940']=scene931().svg;
M['mural-941-950']=scene941().svg;
M['mural-951-960']=scene951().svg;
M['mural-961-970']=scene961().svg;
M['mural-971-980']=scene971().svg;
M['mural-981-990']=scene981().svg;
M['mural-991-1000']=scene991().svg;
})();
 return M;
})();
// Graffiti conversion table, blocks 1-300 (Workstream A prep, Dec 29, 2026;
// mural-161-170 wall strip + fit recomputed per J's decision, same method).
// strip = exact top-level SVG elements removed at paint build (background
// layers only; subjects untouched); fit = largest-component bbox of the
// stripped scene at 1200x1800, the contain-fit source box.
const FLOOR_GRAFFITI={"mural-1-10":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#a1sky)\"/>","<rect x=\"0\" y=\"400\" width=\"800\" height=\"800\" fill=\"url(#a1grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[10,493,1192,1388]},"mural-11-20":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"420\" fill=\"url(#a2sky)\"/>","<rect x=\"0\" y=\"392\" width=\"800\" height=\"808\" fill=\"url(#a2grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,702,1199,1799]},"mural-21-30":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"440\" fill=\"url(#a3sky)\"/>","<rect x=\"0\" y=\"440\" width=\"800\" height=\"760\" fill=\"url(#a3grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,483,1199,1504]},"mural-31-40":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"420\" fill=\"url(#a4sky)\"/>","<rect x=\"0\" y=\"440\" width=\"800\" height=\"760\" fill=\"url(#a4grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,522,1199,1799]},"mural-41-50":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#a5sky)\"/>","<rect x=\"0\" y=\"420\" width=\"800\" height=\"780\" fill=\"url(#a5grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,477,1199,1799]},"mural-51-60":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#a6sky)\"/>","<rect x=\"0\" y=\"420\" width=\"800\" height=\"780\" fill=\"url(#a6grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[1,249,1199,1787]},"mural-61-70":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#a7sky)\"/>","<rect x=\"0\" y=\"420\" width=\"800\" height=\"780\" fill=\"url(#a7grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[111,522,1088,1519]},"mural-71-80":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"420\" fill=\"url(#a8sky)\"/>","<rect x=\"0\" y=\"400\" width=\"800\" height=\"800\" fill=\"url(#a8grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[3,1015,1199,1799]},"splitworks":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"490\" fill=\"url(#sky)\"/>","<rect x=\"0\" y=\"462\" width=\"800\" height=\"738\" fill=\"url(#ground)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,205,1199,1799]},"mural-91-100":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"460\" fill=\"url(#a9sky)\"/>","<rect x=\"0\" y=\"430\" width=\"800\" height=\"770\" fill=\"url(#a9grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,1193,1199,1799]},"mural-101-110":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"470\" fill=\"url(#m110sky)\"/>","<rect x=\"0\" y=\"446\" width=\"800\" height=\"754\" fill=\"url(#m110gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m110vig)\"/>"],"fit":[0,435,1199,1799]},"mural-111-120":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#m120sky)\"/>","<rect x=\"0\" y=\"424\" width=\"800\" height=\"776\" fill=\"url(#m120gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m120vig)\"/>"],"fit":[7,61,864,1064]},"mural-121-130":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"460\" fill=\"url(#m130sky)\"/>","<rect x=\"0\" y=\"436\" width=\"800\" height=\"764\" fill=\"url(#m130gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m130vig)\"/>"],"fit":[30,141,1199,1730]},"mural-131-140":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"440\" fill=\"url(#m140sky)\"/>","<rect x=\"0\" y=\"430\" width=\"800\" height=\"770\" fill=\"url(#m140gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m140vig)\"/>"],"fit":[44,891,947,1371]},"mural-141-150":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"730\" fill=\"url(#m150sky)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m150vig)\"/>"],"fit":[0,183,1199,1799]},"mural-151-160":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"470\" fill=\"url(#m160sky)\"/>","<rect x=\"0\" y=\"462\" width=\"800\" height=\"738\" fill=\"url(#m160gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m160vig)\"/>"],"fit":[17,320,1199,1604]},"mural-161-170":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"860\" fill=\"#a05a38\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"860\" fill=\"#7a3c1e\" opacity=\"0.18\"/>","<rect x=\"0\" y=\"860\" width=\"800\" height=\"340\" fill=\"#5d5148\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m170vig)\"/>"],"fit":[0,0,1199,1538]},"mural-171-180":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"560\" fill=\"url(#m180sky)\"/>","<rect x=\"0\" y=\"520\" width=\"800\" height=\"560\" fill=\"url(#m180gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m180vig)\"/>"],"fit":[0,222,1199,995]},"mural-181-190":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#m190sky)\"/>","<path d=\"M0 430 L800 430 L800 1200 L0 1200 Z\" fill=\"#6a5638\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m190vig)\"/>"],"fit":[0,357,1199,1799]},"mural-191-200":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"560\" fill=\"url(#m200sky)\"/>","<rect x=\"0\" y=\"656\" width=\"800\" height=\"424\" fill=\"url(#m200gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m200vig)\"/>"],"fit":[0,191,1199,1799]},"mural-201-210":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,711,1199,1799]},"mural-211-220":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#bsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#bgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#bvig)\"/>"],"fit":[0,727,1199,1650]},"mural-221-230":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#csky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#cgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#cvig)\"/>"],"fit":[0,204,1199,1609]},"mural-231-240":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#dsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#dgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#dvig)\"/>"],"fit":[0,816,1199,1755]},"mural-241-250":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#esky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#egnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#evig)\"/>"],"fit":[0,462,1199,1799]},"mural-251-260":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#fsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#fgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#fvig)\"/>"],"fit":[0,465,1199,1214]},"mural-261-270":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#gsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#gsnow)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#gvig)\"/>"],"fit":[0,711,1199,1799]},"mural-271-280":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#hsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#hgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#hvig)\"/>"],"fit":[65,725,1121,1670]},"mural-281-290":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#isky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#ignd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#ivig)\"/>"],"fit":[13,480,1196,1799]},"mural-291-300":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#jsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#jgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#jvig)\"/>"],"fit":[0,198,1199,1352]},"mural-301-310":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[82,480,874,1799]},"mural-311-320":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,513,1199,1614]},"mural-321-330":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,438,1199,1799]},"mural-331-340":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,922,1199,1582]},"mural-341-350":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,477,1199,1799]},"mural-351-360":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,570,1199,1799]},"mural-361-370":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[353,722,1192,1776]},"mural-371-380":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[106,507,1164,1391]},"mural-381-390":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,528,1199,1101]},"mural-391-400":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,625,1199,1367]},"mural-401-410":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[74,778,1121,1563]},"mural-411-420":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,461,1199,1417]},"mural-421-430":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,635,1199,1799]},"mural-431-440":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,817,1199,1799]},"mural-441-450":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[252,887,1152,1488]},"mural-451-460":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,813,1199,1595]},"mural-461-470":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[85,397,1114,1799]},"mural-471-480":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,537,1199,1574]},"mural-481-490":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[212,794,1141,1799]},"mural-491-500":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"592\" fill=\"url(#asky)\"/>","<path d=\"M0 640 L800 640 L800 1200 L0 1200 Z\" fill=\"#3a6f8c\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,309,1199,1799]},"mural-501-510":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,711,1199,1799]},"mural-511-520":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,561,1199,1522]},"mural-521-530":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,773,1199,1544]},"mural-531-540":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,89,1199,839]},"mural-541-550":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,477,1162,1799]},"mural-551-560":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,486,1199,765]},"mural-561-570":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[255,630,1150,1799]},"mural-571-580":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,559,1199,813]},"mural-581-590":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,486,1154,1799]},"mural-591-600":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[59,561,1199,1548]},"mural-601-610":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"486\" width=\"800\" height=\"396\" fill=\"url(#astone)\"/>","<rect x=\"0\" y=\"882\" width=\"800\" height=\"318\" fill=\"url(#awater)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,125,1199,1337]},"mural-611-620":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[16,626,1199,1721]},"mural-621-630":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"700\" width=\"800\" height=\"500\" fill=\"url(#awater)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,421,1199,1799]},"mural-631-640":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[69,1081,1099,1595]},"mural-641-650":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,477,1199,1799]},"mural-651-660":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,791,1199,1174]},"mural-661-670":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"690\" width=\"800\" height=\"510\" fill=\"url(#awater)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,468,1199,1333]},"mural-671-680":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,500,1199,854]},"mural-681-690":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"700\" width=\"800\" height=\"500\" fill=\"#2e3a63\"/>","<rect x=\"0\" y=\"700\" width=\"800\" height=\"500\" fill=\"url(#aWaterD)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,366,1199,1094]},"mural-691-700":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,516,1199,1748]},"mural-701-710":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f701sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f701gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f701vig)\"/>"],"fit":[3,189,1192,1799]},"mural-711-720":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f711sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f711gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f711vig)\"/>"],"fit":[0,1470,1199,1799]},"mural-721-730":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f721sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f721gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f721vig)\"/>"],"fit":[0,510,1199,1799]},"mural-731-740":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f731sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f731gnd)\"/>","<rect x=\"0\" y=\"840\" width=\"800\" height=\"360\" fill=\"#463650\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f731vig)\"/>"],"fit":[0,3,1199,1799]},"mural-741-750":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f741sky)\"/>","<rect x=\"0\" y=\"480\" width=\"800\" height=\"720\" fill=\"url(#f741sea)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f741vig)\"/>"],"fit":[126,549,987,1649]},"mural-751-760":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f751sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f751gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f751vig)\"/>"],"fit":[0,495,1199,1502]},"mural-761-770":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f761sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f761gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f761vig)\"/>"],"fit":[0,711,1199,1799]},"mural-771-780":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f771sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"#e9eef7\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f771vig)\"/>"],"fit":[0,699,1199,1443]},"mural-781-790":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f781sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f781gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f781vig)\"/>"],"fit":[367,711,832,1799]},"mural-791-800":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f791sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f791gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f791vig)\"/>"],"fit":[25,156,556,767]},"mural-801-810":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f801sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f801gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f801vig)\"/>"],"fit":[126,513,1199,1799]},"mural-811-820":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f811sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f811gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f811vig)\"/>"],"fit":[0,486,1199,829]},"mural-821-830":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f821sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f821gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f821vig)\"/>"],"fit":[0,1018,1199,1411]},"mural-831-840":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f831sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f831gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f831vig)\"/>"],"fit":[126,150,1073,733]},"mural-841-850":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f841sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f841gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f841vig)\"/>"],"fit":[347,477,903,1799]},"mural-851-860":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f851sky)\"/>","<rect x=\"0\" y=\"470\" width=\"800\" height=\"730\" fill=\"#33244e\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f851vig)\"/>"],"fit":[0,555,1199,1598]},"mural-861-870":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f861sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f861gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f861vig)\"/>"],"fit":[0,711,1199,1799]},"mural-871-880":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f871sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f871gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f871vig)\"/>"],"fit":[283,1251,1199,1639]},"mural-881-890":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f881sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f881gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f881vig)\"/>"],"fit":[42,376,1153,1799]},"mural-891-900":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f891sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f891gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f891vig)\"/>"],"fit":[0,132,1199,1644]},"mural-901-910":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f901sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f901gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f901vig)\"/>"],"fit":[0,558,1199,1799]},"mural-911-920":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f911sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f911gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f911vig)\"/>"],"fit":[255,831,1016,1508]},"mural-921-930":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f921sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f921gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f921vig)\"/>"],"fit":[13,711,813,1799]},"mural-931-940":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f931sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f931gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f931vig)\"/>"],"fit":[60,959,1199,1640]},"mural-941-950":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f941sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f941gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f941vig)\"/>"],"fit":[72,144,1127,728]},"mural-951-960":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f951sky)\"/>","<rect x=\"0\" y=\"470\" width=\"800\" height=\"730\" fill=\"#241a40\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f951vig)\"/>"],"fit":[0,375,1199,1799]},"mural-961-970":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f961sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f961gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f961vig)\"/>"],"fit":[0,537,1199,1157]},"mural-971-980":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f971sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"#dfe8f5\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f971vig)\"/>"],"fit":[0,839,1199,1656]},"mural-981-990":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f981sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f981gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f981vig)\"/>"],"fit":[18,531,1153,1799]},"mural-991-1000":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#f991sky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#f991gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#f991vig)\"/>"],"fit":[59,543,1159,1799]}};
