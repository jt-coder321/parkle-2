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
 return M;
})();
// Graffiti conversion table, blocks 1-300 (Workstream A prep, Dec 29, 2026;
// mural-161-170 wall strip + fit recomputed per J's decision, same method).
// strip = exact top-level SVG elements removed at paint build (background
// layers only; subjects untouched); fit = largest-component bbox of the
// stripped scene at 1200x1800, the contain-fit source box.
const FLOOR_GRAFFITI={"mural-1-10":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#a1sky)\"/>","<rect x=\"0\" y=\"400\" width=\"800\" height=\"800\" fill=\"url(#a1grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[10,493,1192,1388]},"mural-11-20":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"420\" fill=\"url(#a2sky)\"/>","<rect x=\"0\" y=\"392\" width=\"800\" height=\"808\" fill=\"url(#a2grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,702,1199,1799]},"mural-21-30":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"440\" fill=\"url(#a3sky)\"/>","<rect x=\"0\" y=\"440\" width=\"800\" height=\"760\" fill=\"url(#a3grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,483,1199,1504]},"mural-31-40":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"420\" fill=\"url(#a4sky)\"/>","<rect x=\"0\" y=\"440\" width=\"800\" height=\"760\" fill=\"url(#a4grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,522,1199,1799]},"mural-41-50":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#a5sky)\"/>","<rect x=\"0\" y=\"420\" width=\"800\" height=\"780\" fill=\"url(#a5grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,477,1199,1799]},"mural-51-60":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#a6sky)\"/>","<rect x=\"0\" y=\"420\" width=\"800\" height=\"780\" fill=\"url(#a6grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[1,249,1199,1787]},"mural-61-70":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#a7sky)\"/>","<rect x=\"0\" y=\"420\" width=\"800\" height=\"780\" fill=\"url(#a7grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[111,522,1088,1519]},"mural-71-80":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"420\" fill=\"url(#a8sky)\"/>","<rect x=\"0\" y=\"400\" width=\"800\" height=\"800\" fill=\"url(#a8grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[3,1015,1199,1799]},"splitworks":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"490\" fill=\"url(#sky)\"/>","<rect x=\"0\" y=\"462\" width=\"800\" height=\"738\" fill=\"url(#ground)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,205,1199,1799]},"mural-91-100":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"460\" fill=\"url(#a9sky)\"/>","<rect x=\"0\" y=\"430\" width=\"800\" height=\"770\" fill=\"url(#a9grn)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#vig)\"/>"],"fit":[0,1193,1199,1799]},"mural-101-110":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"470\" fill=\"url(#m110sky)\"/>","<rect x=\"0\" y=\"446\" width=\"800\" height=\"754\" fill=\"url(#m110gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m110vig)\"/>"],"fit":[0,435,1199,1799]},"mural-111-120":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#m120sky)\"/>","<rect x=\"0\" y=\"424\" width=\"800\" height=\"776\" fill=\"url(#m120gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m120vig)\"/>"],"fit":[7,61,864,1064]},"mural-121-130":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"460\" fill=\"url(#m130sky)\"/>","<rect x=\"0\" y=\"436\" width=\"800\" height=\"764\" fill=\"url(#m130gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m130vig)\"/>"],"fit":[30,141,1199,1730]},"mural-131-140":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"440\" fill=\"url(#m140sky)\"/>","<rect x=\"0\" y=\"430\" width=\"800\" height=\"770\" fill=\"url(#m140gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m140vig)\"/>"],"fit":[44,891,947,1371]},"mural-141-150":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"730\" fill=\"url(#m150sky)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m150vig)\"/>"],"fit":[0,183,1199,1799]},"mural-151-160":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"470\" fill=\"url(#m160sky)\"/>","<rect x=\"0\" y=\"462\" width=\"800\" height=\"738\" fill=\"url(#m160gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m160vig)\"/>"],"fit":[17,320,1199,1604]},"mural-161-170":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"860\" fill=\"#a05a38\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"860\" fill=\"#7a3c1e\" opacity=\"0.18\"/>","<rect x=\"0\" y=\"860\" width=\"800\" height=\"340\" fill=\"#5d5148\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m170vig)\"/>"],"fit":[0,0,1199,1538]},"mural-171-180":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"560\" fill=\"url(#m180sky)\"/>","<rect x=\"0\" y=\"520\" width=\"800\" height=\"560\" fill=\"url(#m180gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m180vig)\"/>"],"fit":[0,222,1199,995]},"mural-181-190":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"430\" fill=\"url(#m190sky)\"/>","<path d=\"M0 430 L800 430 L800 1200 L0 1200 Z\" fill=\"#6a5638\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m190vig)\"/>"],"fit":[0,357,1199,1799]},"mural-191-200":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"560\" fill=\"url(#m200sky)\"/>","<rect x=\"0\" y=\"656\" width=\"800\" height=\"424\" fill=\"url(#m200gnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#m200vig)\"/>"],"fit":[0,191,1199,1799]},"mural-201-210":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#asky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#agnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#avig)\"/>"],"fit":[0,711,1199,1799]},"mural-211-220":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#bsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#bgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#bvig)\"/>"],"fit":[0,727,1199,1650]},"mural-221-230":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#csky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#cgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#cvig)\"/>"],"fit":[0,204,1199,1609]},"mural-231-240":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#dsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#dgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#dvig)\"/>"],"fit":[0,816,1199,1755]},"mural-241-250":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#esky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#egnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#evig)\"/>"],"fit":[0,462,1199,1799]},"mural-251-260":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#fsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#fgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#fvig)\"/>"],"fit":[0,465,1199,1214]},"mural-261-270":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#gsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#gsnow)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#gvig)\"/>"],"fit":[0,711,1199,1799]},"mural-271-280":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#hsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#hgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#hvig)\"/>"],"fit":[65,725,1121,1670]},"mural-281-290":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#isky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#ignd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#ivig)\"/>"],"fit":[13,480,1196,1799]},"mural-291-300":{"strip":["<rect x=\"0\" y=\"0\" width=\"800\" height=\"480\" fill=\"url(#jsky)\"/>","<rect x=\"0\" y=\"452\" width=\"800\" height=\"748\" fill=\"url(#jgnd)\"/>","<rect x=\"0\" y=\"0\" width=\"800\" height=\"1200\" fill=\"url(#jvig)\"/>"],"fit":[0,198,1199,1352]}};
