// ===== floor designs: painted art on the lot floor, revealed as cars clear =====
// Purely aesthetic (J, Dec 28, 2026: "no impact to the game"). Guarantees:
//  - render-only: pixels in the cached background canvas, painted once per
//    level load inside drawBg; not a game object, nothing reads it back.
//  - pointer-transparent: tap handling works from vehicle/level data, never
//    from the background canvas; hit areas are untouched by construction.
//  - zero save writes: the assignment is a deterministic hash of the level
//    number, recomputed on the fly; no save fields, no format change.
//  - no mechanics/solving effect: level data, car placement, the solver and
//    difficulty tuning never see the design.
//  - no per-frame cost and no downloads: subjects are vector path data in
//    code, rasterized once at boot into small offscreen canvases.
// Adding a subject is a data-only append: one entry in the FLOOR_SUBJECTS
// builder plus its name in the FLOOR_POOLS lists (pools name the full
// planned library; the picker filters to the subjects that exist).
//
// Subject art: the canonical floor-design subjects module (Dec 28, 2026),
// built to J's quality bar ("like the quality we made for the victory
// screens but more simple"): layered vector illustration — a real drawn
// silhouette, two-tone gradient base, a darker shade pass, a soft highlight
// pass, one consistent darker-hue outline weight, minimal internal detail,
// one subject, reads instantly at phone size. The gear / whale / crown
// samples are the exact set J approved.

// ---------- shared path helpers (canonical subjects module) ----------
function floorPolar(cx,cy,r,a){return[cx+r*Math.cos(a),cy+r*Math.sin(a)]}
function floorSmoothClosed(pts){
 const n=pts.length;let d='M'+pts[0][0].toFixed(1)+' '+pts[0][1].toFixed(1);
 for(let i=0;i<n;i++){
  const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n],p3=pts[(i+2)%n];
  const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6];
  const c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
  d+='C'+c1[0].toFixed(1)+' '+c1[1].toFixed(1)+' '+c2[0].toFixed(1)+' '+c2[1].toFixed(1)+' '+p2[0].toFixed(1)+' '+p2[1].toFixed(1);
 }
 return d+'Z';
}
function floorGearOutline(){
 // sample a gear radius function (flat tip plateau, smoothstep flanks, flat
 // root) every 0.5 degrees, so the silhouette is a real gear with slightly
 // rounded tooth corners (a spline through the corners melts into a flower)
 const cx=120,cy=122,rTip=106,rRoot=84,teeth=8,pitch=Math.PI*2/teeth;
 const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
 let d='';
 for(let deg=0;deg<360;deg+=0.5){
  const th=deg*Math.PI/180,ph=(((th%pitch)+pitch)%pitch)/pitch;
  const dist=Math.abs(ph-0.5)*2; // 0 at tooth centre, 1 at valley centre
  const r=rRoot+(rTip-rRoot)*(1-sstep(0.34,0.58,dist));
  const p=floorPolar(cx,cy,r,th-Math.PI/2);
  d+=(deg===0?'M':'L')+p[0].toFixed(1)+' '+p[1].toFixed(1);
 }
 return d+'Z';
}
function floorRR(x,y,w,h,r){
 return 'M'+(x+r)+' '+y+' h'+(w-2*r)+' a'+r+' '+r+' 0 0 1 '+r+' '+r+
  ' v'+(h-2*r)+' a'+r+' '+r+' 0 0 1 '+(-r)+' '+r+' h'+(-(w-2*r))+
  ' a'+r+' '+r+' 0 0 1 '+(-r)+' '+(-r)+' v'+(-(h-2*r))+
  ' a'+r+' '+r+' 0 0 1 '+r+' '+(-r)+' Z';
}
function floorCirc(cx,cy,r){
 return 'M'+(cx-r)+' '+cy+' a'+r+' '+r+' 0 1 0 '+(2*r)+' 0 a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0 Z';
}
// standard layered-illustration builder: o = { d silhouette path, c0/c1/c2
// base gradient stops, outline, shadeC/shadeAt/shadeOp, gx gradient tilt,
// sw stroke width, hl highlight [cx,cy,rx,ry,rot,opacity], defs, behind,
// inside (clipped, under the shade), shadeExtra (clipped, over the shade),
// clipExtra, extra (unclipped detail on top) }
function floorStd(o){
 const hl=o.hl||[86,78,38,17,-24,0.20];
 return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">'+
 '<defs>'+
  '<linearGradient id="base" x1="0" y1="0" x2="'+(o.gx!=null?o.gx:0.35)+'" y2="1">'+
   '<stop offset="0" stop-color="'+o.c0+'"/><stop offset="0.55" stop-color="'+o.c1+'"/><stop offset="1" stop-color="'+o.c2+'"/></linearGradient>'+
  '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">'+
   '<stop offset="'+(o.shadeAt!=null?o.shadeAt:0.55)+'" stop-color="'+(o.shadeC||'#10222e')+'" stop-opacity="0"/>'+
   '<stop offset="1" stop-color="'+(o.shadeC||'#10222e')+'" stop-opacity="'+(o.shadeOp!=null?o.shadeOp:0.30)+'"/></linearGradient>'+
  (o.defs||'')+
  '<clipPath id="clip"><path d="'+o.d+'"/>'+(o.clipExtra||'')+'</clipPath>'+
 '</defs>'+
 (o.behind||'')+
 '<path d="'+o.d+'" fill="url(#base)" stroke="'+o.outline+'" stroke-width="'+(o.sw||5)+'" stroke-linejoin="round"/>'+
 '<g clip-path="url(#clip)">'+(o.inside||'')+
  '<rect x="0" y="0" width="240" height="240" fill="url(#shade)"/>'+(o.shadeExtra||'')+
  '<ellipse cx="'+hl[0]+'" cy="'+hl[1]+'" rx="'+hl[2]+'" ry="'+hl[3]+'" transform="rotate('+hl[4]+' '+hl[0]+' '+hl[1]+')" fill="#ffffff" opacity="'+hl[5]+'"/>'+
 '</g>'+
 (o.extra||'')+
 '</svg>';
}
function floorPart(outline,sw){return 'fill="url(#base)" stroke="'+outline+'" stroke-width="'+(sw||5)+'" stroke-linejoin="round"'}

// ---------- the subjects ----------
const FLOOR_SUBJECTS=(function(){
 const SVG={};
 const GEAR_D=floorGearOutline();
 const WHALE_D='M34 82 C40 92 48 99 57 103 C49 110 42 119 36 132 C48 139 60 141 70 143 '+
  'C88 168 122 184 152 180 C186 176 208 158 211 130 C213 104 200 80 168 68 '+
  'C134 55 96 60 74 76 C62 85 50 89 42 88 C38 87 35 85 34 82 Z';
 const CROWN_D='M40 172 L34 82 Q33 70 43 75 L80 106 Q84 110 88 105 L111 54 Q120 40 129 54 '+
  'L152 105 Q156 110 160 106 L197 75 Q207 70 206 82 L200 172 Q200 180 192 180 L48 180 Q40 180 40 172 Z';

 // approved samples (J, Dec 28, 2026)
 SVG.gear=
 '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">'+
 '<defs>'+
   '<linearGradient id="base" x1="0" y1="0" x2="0.55" y2="1">'+
     '<stop offset="0" stop-color="#f6cd7d"/><stop offset="0.55" stop-color="#e79a3c"/><stop offset="1" stop-color="#c06f1d"/></linearGradient>'+
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">'+
     '<stop offset="0.52" stop-color="#783c00" stop-opacity="0"/><stop offset="1" stop-color="#783c00" stop-opacity="0.34"/></linearGradient>'+
   '<clipPath id="clip"><path d="'+GEAR_D+'"/></clipPath>'+
 '</defs>'+
 '<path d="'+GEAR_D+'" fill="url(#base)" stroke="#8f4f16" stroke-width="5" stroke-linejoin="round"/>'+
 '<g clip-path="url(#clip)">'+
   '<rect x="0" y="0" width="240" height="240" fill="url(#shade)"/>'+
   '<ellipse cx="86" cy="80" rx="38" ry="17" transform="rotate(-24 86 80)" fill="#ffffff" opacity="0.20"/>'+
 '</g>'+
 '<circle cx="120" cy="122" r="41" fill="#dda04a" stroke="#8f4f16" stroke-width="5"/>'+
 '<circle cx="120" cy="122" r="22" fill="#b96a24" stroke="#8f4f16" stroke-width="4"/>'+
 '<path d="M106 112 A17 17 0 0 1 128 106" fill="none" stroke="#ffffff" stroke-opacity="0.4" stroke-width="4" stroke-linecap="round"/>'+
 '</svg>';
 SVG.whale=
 '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">'+
 '<defs>'+
   '<linearGradient id="base" x1="0" y1="0" x2="0.25" y2="1">'+
     '<stop offset="0" stop-color="#63d6ea"/><stop offset="0.55" stop-color="#27b3cf"/><stop offset="1" stop-color="#148bab"/></linearGradient>'+
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">'+
     '<stop offset="0.55" stop-color="#06465f" stop-opacity="0"/><stop offset="1" stop-color="#06465f" stop-opacity="0.30"/></linearGradient>'+
   '<clipPath id="clip"><path d="'+WHALE_D+'"/></clipPath>'+
 '</defs>'+
 '<g fill="#7fdcf2" stroke="#38b6d4" stroke-width="3" stroke-linejoin="round">'+
   '<path d="M186 10 C195 23 199 30 199 37 a13 12.5 0 1 1 -26 0 C173 30 177 23 186 10 Z"/>'+
   '<path transform="translate(160 44) rotate(-18) scale(0.68)" d="M0 -34 C9 -21 13 -14 13 -7 a13 12.5 0 1 1 -26 0 C-13 -14 -9 -21 0 -34 Z"/>'+
   '<path transform="translate(213 44) rotate(18) scale(0.68)" d="M0 -34 C9 -21 13 -14 13 -7 a13 12.5 0 1 1 -26 0 C-13 -14 -9 -21 0 -34 Z"/>'+
 '</g>'+
 '<path d="'+WHALE_D+'" fill="url(#base)" stroke="#0b6a85" stroke-width="5" stroke-linejoin="round"/>'+
 '<g clip-path="url(#clip)">'+
   '<rect x="0" y="0" width="240" height="240" fill="url(#shade)"/>'+
   '<path d="M28 148 C80 198 162 200 216 146 L216 240 L28 240 Z" fill="#d8f6fa" opacity="0.55"/>'+
   '<ellipse cx="116" cy="72" rx="60" ry="15" transform="rotate(-6 116 72)" fill="#ffffff" opacity="0.22"/>'+
 '</g>'+
 '<path d="M100 154 C106 169 118 177 131 176 C124 164 113 156 100 154 Z" fill="#0e7d9c" opacity="0.65"/>'+
 '<circle cx="184" cy="114" r="6.6" fill="#0d3542"/>'+
 '<circle cx="181.8" cy="111.4" r="2.2" fill="#ffffff"/>'+
 '<path d="M182 137 Q193 144 203 139" fill="none" stroke="#0d3542" stroke-opacity="0.45" stroke-width="5" stroke-linecap="round"/>'+
 '</svg>';
 SVG.crown=
 '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">'+
 '<defs>'+
   '<linearGradient id="base" x1="0" y1="0" x2="0.45" y2="1">'+
     '<stop offset="0" stop-color="#ffe066"/><stop offset="0.55" stop-color="#f5b82e"/><stop offset="1" stop-color="#e09e12"/></linearGradient>'+
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">'+
     '<stop offset="0.55" stop-color="#925c00" stop-opacity="0"/><stop offset="1" stop-color="#925c00" stop-opacity="0.30"/></linearGradient>'+
   '<clipPath id="clip"><path d="'+CROWN_D+'"/></clipPath>'+
 '</defs>'+
 '<path d="'+CROWN_D+'" fill="url(#base)" stroke="#9a6a06" stroke-width="5" stroke-linejoin="round"/>'+
 '<g clip-path="url(#clip)">'+
   '<rect x="0" y="0" width="240" height="240" fill="url(#shade)"/>'+
   '<rect x="30" y="146" width="180" height="13" fill="#ffe082" opacity="0.85"/>'+
   '<ellipse cx="70" cy="98" rx="19" ry="8" transform="rotate(-32 70 98)" fill="#ffffff" opacity="0.22"/>'+
 '</g>'+
 '<path d="M120 76 L134 95 L120 119 L106 95 Z" fill="#c39bf0" stroke="#8e5fc0" stroke-width="3.5" stroke-linejoin="round"/>'+
 '<path d="M120 76 L134 95 L120 95 Z" fill="#ffffff" opacity="0.45"/>'+
 '<g fill="#f5b82e" stroke="#9a6a06" stroke-width="4.5">'+
   '<circle cx="37" cy="62" r="11"/><circle cx="120" cy="36" r="13"/><circle cx="203" cy="62" r="11"/>'+
 '</g>'+
 '<g fill="#ffffff" opacity="0.5"><circle cx="33" cy="58" r="3.4"/><circle cx="115" cy="31" r="4"/><circle cx="199" cy="58" r="3.4"/></g>'+
 '<g fill="#ff5d73" stroke="#d63a52" stroke-width="3">'+
   '<circle cx="78" cy="167" r="6.5"/><circle cx="120" cy="167" r="7.5"/><circle cx="162" cy="167" r="6.5"/>'+
 '</g>'+
 '</svg>';

 // anchor — Ferry Pier
 SVG.anchor=floorStd({
  d:'M112 56 L128 56 L128 158 C146 154 160 144 168 128 L192 140 C186 168 168 190 146 200 '+
    'C138 204 129 206 120 206 C111 206 102 204 94 200 C72 190 54 168 48 140 L72 128 '+
    'C80 144 94 154 112 158 Z',
  c0:'#9cc8ec',c1:'#4a86c2',c2:'#2f639c',outline:'#1e4a73',shadeC:'#0d2f4d',
  clipExtra:'<rect x="54" y="74" width="132" height="22" rx="11"/>',
  hl:[99,112,26,11,-32,0.16],
  extra:
   '<rect x="54" y="74" width="132" height="22" rx="11" '+floorPart('#1e4a73')+'/>'+
   '<rect x="60" y="86" width="120" height="7" rx="3.5" fill="#0d2f4d" opacity="0.20"/>'+
   '<circle cx="120" cy="40" r="16" fill="none" stroke="#1e4a73" stroke-width="13"/>'+
   '<circle cx="120" cy="40" r="16" fill="none" stroke="#4a86c2" stroke-width="8"/>'
 });

 // lighthouse — Ferry Pier
 SVG.lighthouse=floorStd({
  d:'M100 202 L107 86 L97 86 L97 66 L105 66 L105 46 L109 46 L120 28 L131 46 L135 46 '+
    'L135 66 L143 66 L143 86 L133 86 L140 202 Z',
  c0:'#ffffff',c1:'#e9eff5',c2:'#bfcfdd',outline:'#274b63',shadeC:'#274b63',shadeOp:0.20,
  behind:
   '<path d="M103 48 L18 28 L18 72 L103 62 Z" fill="#ffe98a" opacity="0.38"/>'+
   '<path d="M137 48 L222 28 L222 72 L137 62 Z" fill="#ffe98a" opacity="0.38"/>',
  inside:
   '<rect x="88" y="106" width="64" height="19" fill="#e23b3b"/>'+
   '<rect x="88" y="142" width="64" height="19" fill="#e23b3b"/>'+
   '<rect x="88" y="177" width="64" height="15" fill="#e23b3b"/>',
  hl:[113,96,17,8,-8,0.30],
  extra:
   '<path d="M103 47 L120 26 L137 47 Z" fill="#e23b3b" stroke="#274b63" stroke-width="4" stroke-linejoin="round"/>'+
   '<rect x="108" y="47" width="24" height="17" rx="3" fill="#ffd94d" stroke="#274b63" stroke-width="3.5"/>'+
   '<rect x="94" y="63" width="52" height="9" rx="4" fill="#33475c" stroke="#274b63" stroke-width="3"/>'+
   '<path d="M112 202 L112 180 a8 8 0 0 1 16 0 L128 202 Z" fill="#33475c"/>'+
   '<path d="M60 212 q10 -9 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.75"/>'+
   '<path d="M90 224 q10 -9 20 0 t20 0 t20 0" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.55"/>'
 });

 // fishpair — Ferry Pier (Tandem Pier): a tandem pair, one each way
 SVG.fishpair=(function(){
  const BODY='M-80 0 C-44 -30 28 -38 64 -14 C82 -2 90 3 94 8 C90 13 82 19 64 30 C28 48 -44 36 -80 0 Z';
  const TAIL='M-74 0 L-104 -25 C-97 -9 -97 9 -104 25 Z';
  function fish(grad,outline,belly,fin,gill){
   return '<path d="'+TAIL+'" fill="url(#'+grad+')" stroke="'+outline+'" stroke-width="5" stroke-linejoin="round"/>'+
    '<path d="'+BODY+'" fill="url(#'+grad+')" stroke="'+outline+'" stroke-width="5" stroke-linejoin="round"/>'+
    '<path d="'+BODY+'" fill="url(#shadeN)"/>'+
    '<path d="M-62 13 C-24 33 38 35 72 11 C42 40 -28 41 -62 13 Z" fill="'+belly+'" opacity="0.5"/>'+
    '<path d="M-6 -27 C4 -39 18 -41 28 -35 C18 -29 6 -25 -6 -27 Z" fill="'+fin+'" opacity="0.85"/>'+
    '<path d="M34 -20 C26 -6 26 10 34 24" fill="none" stroke="'+gill+'" stroke-opacity="0.35" stroke-width="4" stroke-linecap="round"/>'+
    '<circle cx="58" cy="-3" r="6" fill="#0d3542"/><circle cx="56" cy="-5.4" r="2" fill="#ffffff"/>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">'+
  '<defs>'+
   '<linearGradient id="gT" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#63d6ea"/><stop offset="0.55" stop-color="#27b3cf"/><stop offset="1" stop-color="#148bab"/></linearGradient>'+
   '<linearGradient id="gC" x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#ffab7a"/><stop offset="0.55" stop-color="#f2762e"/><stop offset="1" stop-color="#d3541e"/></linearGradient>'+
   '<linearGradient id="shadeN" x1="0" y1="0" x2="0" y2="1"><stop offset="0.5" stop-color="#06222e" stop-opacity="0"/><stop offset="1" stop-color="#06222e" stop-opacity="0.22"/></linearGradient>'+
  '</defs>'+
  '<g transform="translate(126 158) rotate(5) scale(-0.92 0.92)">'+fish('gC','#9a3d12','#ffe3d3','#d3541e','#9a3d12')+'</g>'+
  '<g transform="translate(114 84) rotate(-5) scale(0.92)">'+fish('gT','#0b6a85','#eafafd','#148bab','#0b6a85')+'</g>'+
  '</svg>';
 })();

 // ferry — Ferry Pier (Pier Finale)
 SVG.ferry=floorStd({
  d:'M34 148 L206 148 L190 186 C187 194 180 198 170 198 L70 198 C60 198 53 194 50 186 Z',
  c0:'#fdfdff',c1:'#e8eff5',c2:'#c3d2de',outline:'#1d4468',shadeC:'#1d4468',shadeOp:0.20,
  behind:
   '<g fill="#aebfd0"><circle cx="172" cy="38" r="10" opacity="0.55"/><circle cx="192" cy="26" r="13" opacity="0.40"/></g>',
  inside:
   '<rect x="0" y="150" width="240" height="6" fill="#e23b3b"/>'+
   '<rect x="0" y="172" width="240" height="30" fill="#e23b3b" opacity="0.92"/>',
  hl:[92,160,32,9,-5,0.16],
  extra:
   '<rect x="58" y="114" width="124" height="36" rx="8" fill="#f7fafc" stroke="#1d4468" stroke-width="5"/>'+
   '<g fill="#2c5d84"><rect x="68" y="125" width="13" height="13" rx="3"/><rect x="91" y="125" width="13" height="13" rx="3"/><rect x="114" y="125" width="13" height="13" rx="3"/><rect x="137" y="125" width="13" height="13" rx="3"/><rect x="160" y="125" width="13" height="13" rx="3"/></g>'+
   '<rect x="80" y="86" width="82" height="30" rx="8" fill="#f7fafc" stroke="#1d4468" stroke-width="5"/>'+
   '<g fill="#2c5d84"><rect x="90" y="95" width="11" height="11" rx="3"/><rect x="110" y="95" width="11" height="11" rx="3"/><rect x="130" y="95" width="11" height="11" rx="3"/></g>'+
   '<path d="M140 86 L140 56 L162 56 L162 86 Z" fill="#33475c" stroke="#1d4468" stroke-width="4.5" stroke-linejoin="round"/>'+
   '<rect x="137" y="49" width="28" height="11" rx="4" fill="#e23b3b" stroke="#1d4468" stroke-width="3.5"/>'+
   '<path d="M70 114 L70 82" stroke="#1d4468" stroke-width="5" stroke-linecap="round"/>'+
   '<path d="M70 82 L90 89 L70 96 Z" fill="#e23b3b" stroke="#1d4468" stroke-width="3" stroke-linejoin="round"/>'+
   '<path d="M52 214 q10 -9 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'
 });

 // key — Old Town (Lost & Found): a lost key, drawn diagonal
 SVG.key=
  '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">'+
  '<defs>'+
   '<linearGradient id="base" x1="0" y1="0" x2="0.45" y2="1">'+
    '<stop offset="0" stop-color="#ffe066"/><stop offset="0.55" stop-color="#f5b82e"/><stop offset="1" stop-color="#e09e12"/></linearGradient>'+
  '</defs>'+
  '<g transform="rotate(40 120 120)">'+
   '<path fill-rule="evenodd" d="M38 74 a36 36 0 1 0 72 0 a36 36 0 1 0 -72 0 Z M56 74 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0 Z" fill="url(#base)" stroke="#9a6a06" stroke-width="5"/>'+
   '<rect x="98" y="66" width="112" height="16" rx="8" fill="url(#base)" stroke="#9a6a06" stroke-width="5"/>'+
   '<rect x="98" y="76" width="112" height="6" fill="#925c00" opacity="0.22"/>'+
   '<rect x="148" y="59" width="14" height="30" rx="5" fill="url(#base)" stroke="#9a6a06" stroke-width="4.5"/>'+
   '<rect x="176" y="82" width="13" height="24" rx="4" fill="url(#base)" stroke="#9a6a06" stroke-width="4.5"/>'+
   '<rect x="197" y="82" width="13" height="34" rx="4" fill="url(#base)" stroke="#9a6a06" stroke-width="4.5"/>'+
   '<ellipse cx="64" cy="54" rx="15" ry="7" transform="rotate(-24 64 54)" fill="#ffffff" opacity="0.35"/>'+
  '</g></svg>';

 // pretzel — Old Town (Smooth Turns): all twists and turns
 SVG.pretzel=(function(){
  const P='M120 196 C70 160 52 128 60 96 C66 70 92 60 108 76 C118 86 120 100 120 108 '+
          'C120 100 122 86 132 76 C148 60 174 70 180 96 C188 128 170 160 120 196 Z';
  const salt=[[80,84,-30],[105,68,20],[140,70,-15],[165,94,35],[68,126,10],
              [174,128,-25],[100,146,40],[142,148,-40],[120,182,15],[88,104,55]]
   .map(s=>'<ellipse cx="'+s[0]+'" cy="'+s[1]+'" rx="4.6" ry="2.8" transform="rotate('+s[2]+' '+s[0]+' '+s[1]+')"/>').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">'+
  '<defs>'+
   '<linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">'+
    '<stop offset="0" stop-color="#e8b76a"/><stop offset="0.55" stop-color="#c07f33"/><stop offset="1" stop-color="#96621f"/></linearGradient>'+
  '</defs>'+
  '<path d="'+P+'" fill="none" stroke="#7a4a16" stroke-width="41" stroke-linecap="round"/>'+
  '<path d="'+P+'" fill="none" stroke="url(#base)" stroke-width="31" stroke-linecap="round"/>'+
  '<path d="'+P+'" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" opacity="0.13" transform="translate(0 -6)"/>'+
  '<g fill="#fff8ea" opacity="0.9">'+salt+'</g>'+
  '</svg>';
 })();

 // bicycle — Old Town (Scattered Streets)
 SVG.bicycle=(function(){
  const FRAME='M62 166 L100 102 L158 108 L116 160 Z M100 102 L116 160 M158 108 L178 166';
  return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">'+
  '<g fill="none" stroke="#39434f"><circle cx="62" cy="166" r="41" stroke-width="11"/><circle cx="178" cy="166" r="41" stroke-width="11"/></g>'+
  '<g fill="none" stroke="#9fb0c0" stroke-width="3"><circle cx="62" cy="166" r="34"/><circle cx="178" cy="166" r="34"/></g>'+
  '<path d="'+FRAME+'" fill="none" stroke="#8f2f14" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>'+
  '<path d="'+FRAME+'" fill="none" stroke="#e8572a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'+
  '<path d="M89 100 L113 100" stroke="#39434f" stroke-width="8" stroke-linecap="round"/>'+
  '<path d="M149 105 C154 94 167 91 175 98" fill="none" stroke="#39434f" stroke-width="7" stroke-linecap="round"/>'+
  '<path d="M116 160 L129 174" stroke="#39434f" stroke-width="6" stroke-linecap="round"/>'+
  '<circle cx="62" cy="166" r="6.5" fill="#39434f"/><circle cx="178" cy="166" r="6.5" fill="#39434f"/><circle cx="116" cy="160" r="7.5" fill="#39434f"/>'+
  '</svg>';
 })();

 // moviecamera — Old Town (Bonus Breather): a movie break
 SVG.moviecamera=floorStd({
  d:floorRR(52,94,124,68,10),
  c0:'#a89cc4',c1:'#77689c',c2:'#554a73',outline:'#3d3650',shadeC:'#241d38',shadeOp:0.32,
  behind:
   '<g stroke="#333e4e" stroke-width="5"><circle cx="82" cy="72" r="26" fill="#7d8ca0"/><circle cx="150" cy="66" r="30" fill="#7d8ca0"/></g>'+
   '<g fill="#333e4e"><circle cx="82" cy="59" r="4.5"/><circle cx="93" cy="78" r="4.5"/><circle cx="71" cy="78" r="4.5"/>'+
   '<circle cx="150" cy="51" r="5"/><circle cx="163" cy="74" r="5"/><circle cx="137" cy="74" r="5"/>'+
   '<circle cx="82" cy="72" r="6"/><circle cx="150" cy="66" r="6.5"/></g>',
  hl:[82,110,26,10,-15,0.18],
  extra:
   '<circle cx="88" cy="128" r="17" fill="#8d81ab" stroke="#3d3650" stroke-width="4"/>'+
   '<circle cx="88" cy="128" r="5.5" fill="#3d3650"/>'+
   '<path d="M176 110 L208 121 L208 141 L176 152 Z" fill="#2e2a3d" stroke="#3d3650" stroke-width="4" stroke-linejoin="round"/>'+
   '<rect x="204" y="119" width="11" height="24" rx="5" fill="#7fd4e8" stroke="#3d3650" stroke-width="3.5"/>'+
   '<circle cx="150" cy="140" r="5.5" fill="#f5b82e" stroke="#3d3650" stroke-width="2.5"/>'+
   '<path d="M88 162 L70 208 M142 162 L160 208" stroke="#3d3650" stroke-width="10" stroke-linecap="round"/>'
 });

 // ================= market pool (Harbor Market) =================
 SVG.apple = floorStd({
   d: 'M120 74 C110 58 88 52 72 64 C52 79 48 108 56 140 C64 176 84 198 104 194 C112 192 128 192 136 194 ' +
      'C156 198 176 176 184 140 C192 108 188 79 168 64 C152 52 130 58 120 74 Z',
   c0: '#ff9a7a', c1: '#f2543a', c2: '#cf2f1d', outline: '#8f1f16', shadeC: '#7c1408',
   hl: [88, 96, 30, 13, -25, 0.22],
   extra:
     '<path d="M120 66 C120 52 126 42 138 36" fill="none" stroke="#7c4f1a" stroke-width="7" stroke-linecap="round"/>' +
     '<ellipse cx="150" cy="48" rx="15" ry="8" transform="rotate(-30 150 48)" fill="#57a85a" stroke="#35704a" stroke-width="3.5"/>'
 });
 SVG.bread = floorStd({
   d: 'M44 168 L44 128 C44 88 78 62 120 62 C162 62 196 88 196 128 L196 168 C196 178 188 184 178 184 ' +
      'L62 184 C52 184 44 178 44 168 Z',
   c0: '#eec27f', c1: '#d99a4e', c2: '#b57e35', outline: '#7c4f1a', shadeC: '#6b4210',
   hl: [88, 88, 32, 12, -18, 0.20],
   extra: '<path d="M78 96 l18 14 M114 88 l18 14 M150 96 l18 14" stroke="#f7e3ba" stroke-width="7" stroke-linecap="round" opacity="0.85"/>'
 });
 SVG.cheese = floorStd({
   d: 'M36 176 L204 176 L204 84 C204 78 198 76 193 80 L40 164 C34 168 32 176 36 176 Z',
   c0: '#ffe066', c1: '#ffd21f', c2: '#f0a818', outline: '#a87408', shadeC: '#8a5f06',
   hl: [90, 120, 30, 12, -30, 0.18],
   extra:
     '<g fill="#e8a91c"><circle cx="150" cy="140" r="13"/><circle cx="108" cy="156" r="9"/><circle cx="176" cy="114" r="8"/><circle cx="82" cy="166" r="6"/></g>'
 });
 SVG.carrot =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#ffab5e"/><stop offset="0.55" stop-color="#f2762e"/><stop offset="1" stop-color="#d95d14"/></linearGradient>' +
     '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
       '<stop offset="0.55" stop-color="#8a3a08" stop-opacity="0"/><stop offset="1" stop-color="#8a3a08" stop-opacity="0.28"/></linearGradient></defs>' +
   '<g transform="rotate(24 120 120)">' +
     '<g fill="#57a85a" stroke="#35704a" stroke-width="4" stroke-linejoin="round">' +
       '<ellipse cx="100" cy="54" rx="9" ry="25" transform="rotate(-24 100 54)"/>' +
       '<ellipse cx="121" cy="46" rx="9" ry="27"/>' +
       '<ellipse cx="142" cy="54" rx="9" ry="25" transform="rotate(24 142 54)"/></g>' +
     '<path d="M96 86 C96 74 144 74 144 86 C144 130 132 180 124 210 C122 218 118 218 116 210 C108 180 96 130 96 86 Z" fill="url(#base)" stroke="#9a4a10" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M96 86 C96 74 144 74 144 86 C144 130 132 180 124 210 C122 218 118 218 116 210 C108 180 96 130 96 86 Z" fill="url(#shade)"/>' +
     '<path d="M104 122 h14 M110 154 h13 M105 108 h10" stroke="#b34a0e" stroke-width="5" stroke-linecap="round" opacity="0.6"/>' +
   '</g></svg>';
 SVG.grapes = floorStd({
   d: floorSmoothClosed([[120, 66], [152, 74], [176, 96], [182, 128], [168, 162], [146, 190], [120, 204], [94, 190], [72, 162], [58, 128], [64, 96], [88, 74]]),
   c0: '#c39bf0', c1: '#9a5fd0', c2: '#7a3b8f', outline: '#4e2560', shadeC: '#341748',
   hl: [92, 92, 26, 12, -25, 0.20],
   extra:
     '<path d="M120 64 C120 52 124 44 132 38" fill="none" stroke="#7c4f1a" stroke-width="6" stroke-linecap="round"/>' +
     '<path d="M120 62 C104 44 82 42 68 52 C78 68 100 72 120 62 Z" fill="#57a85a" stroke="#35704a" stroke-width="4" stroke-linejoin="round"/>' +
     '<g fill="#ffffff" opacity="0.07" stroke="#4e2560" stroke-opacity="0.28" stroke-width="3">' +
       '<circle cx="96" cy="106" r="15"/><circle cx="144" cy="106" r="15"/><circle cx="120" cy="134" r="16"/>' +
       '<circle cx="86" cy="142" r="14"/><circle cx="154" cy="142" r="14"/><circle cx="108" cy="168" r="14"/><circle cx="134" cy="168" r="14"/></g>'
 });
 SVG.mushroom = floorStd({
   d: 'M36 118 C36 76 74 44 120 44 C166 44 204 76 204 118 C204 128 196 134 186 132 L54 132 C44 134 36 128 36 118 Z',
   c0: '#ff7a5c', c1: '#e23b3b', c2: '#c22e2e', outline: '#8f1f16', shadeC: '#701209',
   behind: '<path d="M98 130 L94 176 C93 190 102 198 120 198 C138 198 147 190 146 176 L142 130 Z" fill="#f7ead0" stroke="#8f1f16" stroke-width="5" stroke-linejoin="round"/>',
   hl: [84, 70, 30, 12, -20, 0.20],
   extra: '<g fill="#ffffff" opacity="0.88"><circle cx="84" cy="86" r="10"/><circle cx="128" cy="70" r="8"/><circle cx="162" cy="96" r="11"/><circle cx="106" cy="108" r="7"/></g>'
 });
 SVG.honeypot = floorStd({
   d: floorSmoothClosed([[120, 70], [168, 86], [186, 124], [168, 172], [120, 192], [72, 172], [54, 124], [72, 86]]),
   c0: '#f7cd6a', c1: '#eda92c', c2: '#cf8414', outline: '#8a5f06', shadeC: '#7c5410',
   hl: [90, 110, 28, 13, -25, 0.20],
   extra:
     '<rect x="64" y="62" width="112" height="21" rx="10" fill="#d99a26" stroke="#8a5f06" stroke-width="4.5"/>' +
     '<path d="M96 83 C96 99 100 107 104 107 C108 107 112 99 112 83 Z" fill="#ffd94d"/>' +
     '<rect x="150" y="16" width="13" height="56" rx="6" transform="rotate(28 156 44)" fill="#d99a4e" stroke="#7c4f1a" stroke-width="4"/>' +
     '<circle cx="176" cy="66" r="10" fill="#eda92c" stroke="#8a5f06" stroke-width="4"/>'
 });
 SVG.pear = floorStd({
   d: 'M120 66 C132 66 140 76 142 88 C160 100 172 122 172 146 C172 178 150 200 120 200 ' +
      'C90 200 68 178 68 146 C68 122 80 100 98 88 C100 76 108 66 120 66 Z',
   c0: '#d7ec8a', c1: '#a8cc4e', c2: '#7fb069', outline: '#4e7a2e', shadeC: '#3c5f1e',
   hl: [94, 148, 26, 12, -20, 0.20],
   extra:
     '<path d="M120 64 C120 52 125 44 134 38" fill="none" stroke="#7c4f1a" stroke-width="6.5" stroke-linecap="round"/>' +
     '<ellipse cx="150" cy="50" rx="14" ry="7" transform="rotate(-28 150 50)" fill="#57a85a" stroke="#35704a" stroke-width="3.5"/>'
 });

 // ================= signal pool (Signal Yards / Splitworks) =================
 SVG.wrench =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#e3ebf2"/><stop offset="0.55" stop-color="#aebfd0"/><stop offset="1" stop-color="#8296ab"/></linearGradient></defs>' +
   '<g transform="rotate(35 120 120)">' +
     '<rect x="110" y="84" width="20" height="118" rx="9" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5"/>' +
     '<path d="M124.1 32.2 L126.4 58.3 L152.5 56.1 A34 34 0 1 1 124.1 32.2 Z" fill="url(#base)" stroke="#4c5f73" stroke-width="5" stroke-linejoin="round"/>' +
     '<ellipse cx="102" cy="72" rx="13" ry="7" transform="rotate(-32 102 72)" fill="#ffffff" opacity="0.35"/>' +
   '</g></svg>';
 SVG.trafficlight = floorStd({
   d: floorRR(72, 26, 96, 188, 20),
   c0: '#5a6b7d', c1: '#3c4656', c2: '#2b333f', outline: '#1d242e', shadeC: '#0d1117',
   hl: [96, 44, 22, 9, -12, 0.15],
   extra:
     '<circle cx="120" cy="66" r="21" fill="#ff5d5d" stroke="#1d242e" stroke-width="4"/><circle cx="113" cy="59" r="6" fill="#ffffff" opacity="0.5"/>' +
     '<circle cx="120" cy="120" r="21" fill="#ffd21f" stroke="#1d242e" stroke-width="4"/><circle cx="113" cy="113" r="6" fill="#ffffff" opacity="0.5"/>' +
     '<circle cx="120" cy="174" r="21" fill="#3ddc74" stroke="#1d242e" stroke-width="4"/><circle cx="113" cy="167" r="6" fill="#ffffff" opacity="0.5"/>'
 });
 SVG.train = floorStd({
   d: floorRR(58, 36, 124, 168, 18),
   c0: '#ffc95e', c1: '#f0a020', c2: '#d98a00', outline: '#7c5410', shadeC: '#6b4210',
   hl: [86, 60, 26, 11, -18, 0.18],
   extra:
     '<rect x="106" y="24" width="28" height="13" rx="5" fill="#e23b3b" stroke="#7c5410" stroke-width="3.5"/>' +
     '<rect x="76" y="56" width="88" height="40" rx="9" fill="#bfe6f2" stroke="#7c5410" stroke-width="4"/>' +
     '<path d="M120 56 L120 96" stroke="#7c5410" stroke-width="4"/>' +
     '<circle cx="84" cy="128" r="11" fill="#fff3b0" stroke="#7c5410" stroke-width="4"/>' +
     '<circle cx="156" cy="128" r="11" fill="#fff3b0" stroke="#7c5410" stroke-width="4"/>' +
     '<rect x="96" y="152" width="48" height="17" rx="6" fill="#7c5410" opacity="0.35"/>' +
     '<path d="M52 222 L188 222 M66 222 L86 206 M174 222 L154 206" stroke="#5a6b7d" stroke-width="6" stroke-linecap="round"/>'
 });
 SVG.lightning = floorStd({
   d: 'M134 18 L60 140 L108 140 L92 222 L182 92 L128 92 Z',
   c0: '#ffe873', c1: '#ffd21f', c2: '#f0a818', outline: '#9a6a06', shadeC: '#8a5f06',
   hl: [112, 60, 16, 26, 12, 0.22]
 });
 SVG.magnet =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<path d="M78 196 L78 116 A42 42 0 0 1 162 116 L162 196" fill="none" stroke="#7c1f1f" stroke-width="40" stroke-linecap="butt"/>' +
   '<path d="M78 196 L78 116 A42 42 0 0 1 162 116 L162 196" fill="none" stroke="#e23b3b" stroke-width="30"/>' +
   '<path d="M66 108 A42 42 0 0 1 108 62" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity="0.20" transform="translate(-4 -2)"/>' +
   '<rect x="61" y="166" width="34" height="32" rx="4" fill="#d7dee6" stroke="#5a6b7d" stroke-width="4"/>' +
   '<rect x="145" y="166" width="34" height="32" rx="4" fill="#d7dee6" stroke="#5a6b7d" stroke-width="4"/>' +
   '</svg>';
 SVG.hammer =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#e3ebf2"/><stop offset="0.55" stop-color="#aebfd0"/><stop offset="1" stop-color="#8296ab"/></linearGradient></defs>' +
   '<g transform="rotate(-32 120 120)">' +
     '<rect x="111" y="90" width="18" height="118" rx="9" fill="#c98a52" stroke="#7c4f1a" stroke-width="4.5"/>' +
     '<path d="M60 58 C40 60 28 74 30 96 L50 96 C47 82 51 74 62 72 Z" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<rect x="56" y="58" width="128" height="29" rx="8" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5"/>' +
     '<rect x="104" y="52" width="32" height="42" rx="6" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5"/>' +
   '</g></svg>';
 SVG.hardhat = floorStd({
   d: 'M44 158 C44 96 78 62 120 62 C162 62 196 96 196 158 Z',
   c0: '#ffe873', c1: '#ffd21f', c2: '#f0a818', outline: '#9a6a06', shadeC: '#8a5f06',
   clipExtra: '<rect x="28" y="152" width="184" height="20" rx="10"/><rect x="106" y="46" width="28" height="28" rx="9"/>',
   hl: [88, 92, 28, 12, -22, 0.22],
   extra:
     '<rect x="106" y="46" width="28" height="28" rx="9" ' + floorPart('#9a6a06') + '/>' +
     '<rect x="28" y="152" width="184" height="20" rx="10" ' + floorPart('#9a6a06') + '/>'
 });

 // ================= ferry pool additions (Ferry Pier / Ferry Yards) =================
 SVG.sailboat = floorStd({
   d: 'M52 168 L188 168 L172 198 L68 198 Z',
   c0: '#ff8a6a', c1: '#e8572a', c2: '#cf3f1a', outline: '#8f2f14', shadeC: '#701c08',
   hl: [92, 178, 26, 8, -4, 0.18],
   extra:
     '<path d="M128 52 L128 160 L186 160 Z" fill="#fdfdff" stroke="#5a6b7d" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M112 66 L112 160 L66 160 Z" fill="#ffd94d" stroke="#9a6a06" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M120 168 L120 44" stroke="#7c4f1a" stroke-width="6" stroke-linecap="round"/>' +
     '<path d="M120 44 L141 50 L120 57 Z" fill="#e23b3b"/>' +
     '<path d="M56 216 q10 -9 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'
 });
 SVG.lifebuoy = (function () {
   const D = floorCirc(120, 124, 84) + ' ' + floorCirc(120, 124, 40);
   const strap = (cx, cy, a) => '<rect x="' + (cx - 17) + '" y="' + (cy - 15) + '" width="34" height="30" rx="7" transform="rotate(' + a + ' ' + cx + ' ' + cy + ')" fill="#e23b3b" stroke="#8f1f16" stroke-width="4"/>';
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs>' +
     '<linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
       '<stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#eef3f7"/><stop offset="1" stop-color="#ccd8e2"/></linearGradient>' +
     '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
       '<stop offset="0.55" stop-color="#5a6b7d" stop-opacity="0"/><stop offset="1" stop-color="#5a6b7d" stop-opacity="0.25"/></linearGradient>' +
   '</defs>' +
   '<path fill-rule="evenodd" d="' + D + '" fill="url(#base)" stroke="#7c8a99" stroke-width="5"/>' +
   '<path fill-rule="evenodd" d="' + D + '" fill="url(#shade)"/>' +
   strap(179, 65, 45) + strap(179, 183, -45) + strap(61, 183, 45) + strap(61, 65, -45) +
   '<ellipse cx="88" cy="62" rx="20" ry="9" transform="rotate(-32 88 62)" fill="#ffffff" opacity="0.5"/>' +
   '</svg>';
 })();
 SVG.shell = floorStd({
   d: floorSmoothClosed([[120, 196], [76, 178], [52, 140], [58, 96], [84, 66], [120, 56], [156, 66], [182, 96], [188, 140], [164, 178]]),
   c0: '#ffd3b8', c1: '#ffb59d', c2: '#f28b6c', outline: '#a34a2e', shadeC: '#8a3a20',
   inside: '<path d="M120 188 L76 84 M120 188 L120 62 M120 188 L164 84 M120 188 L58 128 M120 188 L182 128" stroke="#d96f4a" stroke-width="5" opacity="0.45" stroke-linecap="round"/>',
   hl: [92, 84, 24, 11, -24, 0.22],
   extra: '<path d="M97 194 L143 194 L135 212 L105 212 Z" fill="#f28b6c" stroke="#a34a2e" stroke-width="4.5" stroke-linejoin="round"/>'
 });
 SVG.octopus = floorStd({
   d: floorSmoothClosed([[64, 120], [72, 74], [120, 48], [168, 74], [176, 120], [168, 148], [150, 138], [138, 156], [120, 146], [102, 156], [90, 138], [72, 148]]),
   c0: '#c39bf0', c1: '#9a5fd0', c2: '#7a3b8f', outline: '#4e2560', shadeC: '#341748',
   hl: [94, 70, 26, 11, -20, 0.20],
   extra:
     '<circle cx="96" cy="106" r="12" fill="#ffffff"/><circle cx="144" cy="106" r="12" fill="#ffffff"/>' +
     '<circle cx="97" cy="108" r="6" fill="#2a1240"/><circle cx="143" cy="108" r="6" fill="#2a1240"/>' +
     '<circle cx="95" cy="105" r="2.2" fill="#ffffff"/><circle cx="141" cy="105" r="2.2" fill="#ffffff"/>' +
     '<g fill="#ffffff" opacity="0.25"><circle cx="76" cy="86" r="7"/><circle cx="164" cy="86" r="7"/><circle cx="120" cy="64" r="6"/></g>' +
     '<path d="M110 128 Q120 136 130 128" fill="none" stroke="#341748" stroke-opacity="0.45" stroke-width="4" stroke-linecap="round"/>'
 });

 // ================= terminus pool additions (Grand Terminus / Old Town) =================
 SVG.clock = floorStd({
   d: floorCirc(120, 124, 86),
   c0: '#ffe066', c1: '#f5b82e', c2: '#e09e12', outline: '#9a6a06', shadeC: '#925c00',
   behind: '<circle cx="120" cy="29" r="13" fill="none" stroke="#9a6a06" stroke-width="9"/>',
   hl: [84, 70, 26, 12, -24, 0.20],
   extra:
     '<circle cx="120" cy="124" r="66" fill="#fff6e0" stroke="#9a6a06" stroke-width="4"/>' +
     '<g fill="#7c6a9a"><circle cx="120" cy="72" r="4.5"/><circle cx="120" cy="176" r="4.5"/><circle cx="68" cy="124" r="4.5"/><circle cx="172" cy="124" r="4.5"/></g>' +
     '<path d="M120 124 L120 90 M120 124 L150 137" stroke="#3d3650" stroke-width="9" stroke-linecap="round"/>' +
     '<circle cx="120" cy="124" r="8" fill="#3d3650"/><circle cx="120" cy="124" r="3" fill="#f5b82e"/>'
 });
 SVG.lamppost =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<circle cx="120" cy="84" r="42" fill="#ffd94d" opacity="0.18"/>' +
   '<rect x="114" y="116" width="12" height="76" fill="#3d3650"/>' +
   '<path d="M96 62 L144 62 L136 108 L104 108 Z" fill="#ffe98a" stroke="#3d3650" stroke-width="4.5" stroke-linejoin="round"/>' +
   '<ellipse cx="120" cy="82" rx="9" ry="14" fill="#ffffff" opacity="0.55"/>' +
   '<path d="M120 62 L120 108" stroke="#3d3650" stroke-width="4"/>' +
   '<path d="M88 62 L152 62 L120 32 Z" fill="#3d3650" stroke="#3d3650" stroke-width="4" stroke-linejoin="round"/>' +
   '<circle cx="120" cy="27" r="7" fill="#3d3650"/>' +
   '<rect x="92" y="108" width="56" height="10" rx="4" fill="#3d3650"/>' +
   '<path d="M98 208 L142 208 L132 192 L108 192 Z" fill="#3d3650"/>' +
   '</svg>';
 SVG.umbrella = floorStd({
   d: 'M28 128 C28 76 72 44 120 44 C168 44 212 76 212 128 C196 114 184 114 172 128 C160 114 148 114 136 128 ' +
      'C124 114 116 114 104 128 C92 114 80 114 68 128 C56 114 44 114 28 128 Z',
   c0: '#b07fd4', c1: '#7a3b8f', c2: '#5d2a6e', outline: '#3c1c4d', shadeC: '#2a1240',
   inside: '<path d="M120 50 L66 126 M120 50 L174 126 M120 50 L120 124" stroke="#3c1c4d" stroke-width="4" opacity="0.30" stroke-linecap="round"/>',
   hl: [84, 66, 28, 11, -22, 0.20],
   extra:
     '<path d="M120 44 L120 28" stroke="#3c1c4d" stroke-width="6" stroke-linecap="round"/><circle cx="120" cy="24" r="5.5" fill="#3c1c4d"/>' +
     '<path d="M120 128 L120 176 C120 192 106 200 96 192 C88 186 88 174 96 168" fill="none" stroke="#4a3826" stroke-width="9" stroke-linecap="round"/>'
 });
 SVG.teacup = floorStd({
   d: 'M56 92 L184 92 L176 156 C173 180 156 194 120 194 C84 194 67 180 64 156 Z',
   c0: '#ffffff', c1: '#efe9f7', c2: '#d5cbe8', outline: '#5d5470', shadeC: '#4a3f63', shadeOp: 0.22,
   inside:
     '<ellipse cx="120" cy="93" rx="61" ry="9" fill="#b57e35"/>' +
     '<rect x="0" y="140" width="240" height="12" fill="#7a3b8f" opacity="0.85"/>',
   hl: [88, 112, 24, 10, -18, 0.25],
   extra:
     '<ellipse cx="120" cy="207" rx="76" ry="12" fill="#efe9f7" stroke="#5d5470" stroke-width="4.5"/>' +
     '<path d="M184 104 C206 104 214 122 206 138 C200 150 188 152 178 148" fill="none" stroke="#5d5470" stroke-width="10" stroke-linecap="round"/>' +
     '<path d="M100 64 C94 52 106 46 100 32 M138 64 C132 52 144 46 138 32" fill="none" stroke="#9a8fb5" stroke-width="6" stroke-linecap="round" opacity="0.7"/>'
 });

 // ================= general pool (landmarks / famous things / food / movies / animals) =================
 // eiffeltower: literal string, not floorStd — the library art uses an evenodd
 // arch cutout (fillRule) that floorStd does not take; bytes are the library's own
 SVG.eiffeltower=
 '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
 '<defs>' +
 '<linearGradient id="base" x1="0" y1="0" x2="0.35" y2="1">' +
 '<stop offset="0" stop-color="#b8b0cc"/>' +
 '<stop offset="0.55" stop-color="#8a7fa8"/>' +
 '<stop offset="1" stop-color="#6a5d8a"/>' +
 '</linearGradient>' +
 '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
 '<stop offset="0.55" stop-color="#2a2140" stop-opacity="0"/>' +
 '<stop offset="1" stop-color="#2a2140" stop-opacity="0.3"/>' +
 '</linearGradient>' +
 '<clipPath id="clip">' +
 '<path clip-rule="evenodd" d="M86 206 L108 84 L104 84 L112 40 L120 22 L128 40 L136 84 L132 84 L154 206 Z M102 206 C102 178 138 178 138 206 Z"/>' +
 '</clipPath>' +
 '</defs>' +
 '<path d="M86 206 L108 84 L104 84 L112 40 L120 22 L128 40 L136 84 L132 84 L154 206 Z M102 206 C102 178 138 178 138 206 Z" fill-rule="evenodd" fill="url(#base)" stroke="#3d3650" stroke-width="5" stroke-linejoin="round"/>' +
 '<g clip-path="url(#clip)">' +
 '<rect x="0" y="0" width="240" height="240" fill="url(#shade)"/>' +
 '<ellipse cx="110" cy="60" rx="13" ry="22" transform="rotate(-6 110 60)" fill="#ffffff" opacity="0.18"/>' +
 '</g>' +
 '<rect x="102" y="76" width="36" height="9" rx="3" fill="#4a4066"/>' +
 '<rect x="94" y="116" width="52" height="10" rx="3" fill="#4a4066"/>' +
 '<circle cx="120" cy="17" r="5.5" fill="#3d3650"/>' +
 '</svg>';
 SVG.pyramid = floorStd({
   d: 'M120 52 L216 196 L24 196 Z',
   c0: '#f2d492', c1: '#e0b96a', c2: '#c99e52', outline: '#8a6a2e', shadeC: '#7c5a1e',
   behind: '<circle cx="194" cy="50" r="16" fill="#ffd94d" stroke="#d99a26" stroke-width="4"/>',
   inside: '<path d="M120 52 L216 196 L120 196 Z" fill="#8a6a2e" opacity="0.26"/>',
   hl: [88, 110, 24, 11, -32, 0.20]
 });
 SVG.torii =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<path d="M28 62 C80 50 160 50 212 62 L206 82 C156 72 84 72 34 82 Z" fill="#e23b3b" stroke="#7c1616" stroke-width="4.5" stroke-linejoin="round"/>' +
   '<path d="M34 66 C84 56 156 56 206 66" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.25"/>' +
   '<rect x="112" y="80" width="16" height="30" fill="#c22e2e" stroke="#7c1616" stroke-width="4"/>' +
   '<rect x="44" y="88" width="152" height="16" rx="6" fill="#e23b3b" stroke="#7c1616" stroke-width="4.5"/>' +
   '<rect x="66" y="104" width="17" height="102" rx="4" fill="#e23b3b" stroke="#7c1616" stroke-width="4.5"/>' +
   '<rect x="157" y="104" width="17" height="102" rx="4" fill="#e23b3b" stroke="#7c1616" stroke-width="4.5"/>' +
   '</svg>';
 SVG.windmill = floorStd({
   d: 'M92 206 L104 84 L136 84 L148 206 Z',
   c0: '#fdf6e8', c1: '#f0e2c4', c2: '#d9c294', outline: '#8a6a3e', shadeC: '#7c5a1e',
   hl: [110, 120, 13, 26, -4, 0.20],
   extra:
     '<path d="M100 86 L140 86 L120 62 Z" fill="#c22e2e" stroke="#7c1616" stroke-width="4" stroke-linejoin="round"/>' +
     '<g transform="rotate(45 120 72)"><g fill="#fdfdff" stroke="#8a6a3e" stroke-width="4">' +
       '<rect x="113" y="6" width="14" height="58" rx="6"/><rect x="113" y="6" width="14" height="58" rx="6" transform="rotate(90 120 72)"/>' +
       '<rect x="113" y="6" width="14" height="58" rx="6" transform="rotate(180 120 72)"/><rect x="113" y="6" width="14" height="58" rx="6" transform="rotate(270 120 72)"/></g></g>' +
     '<circle cx="120" cy="72" r="10" fill="#c22e2e" stroke="#7c1616" stroke-width="4"/>' +
     '<rect x="113" y="118" width="14" height="16" rx="4" fill="#7fb2d9"/>' +
     '<path d="M110 206 L110 168 a10 10 0 0 1 20 0 L130 206 Z" fill="#8a5a2e"/>'
 });
 SVG.balloon = floorStd({
   d: 'M120 16 C162 16 190 48 190 88 C190 124 158 152 132 168 L108 168 C82 152 50 124 50 88 C50 48 78 16 120 16 Z',
   c0: '#ffffff', c1: '#e8e2f2', c2: '#c9bfe0', outline: '#5d5470', shadeC: '#4a3f63',
   inside:
     '<rect x="84" y="0" width="21" height="175" fill="#e23b3b" opacity="0.85"/>' +
     '<rect x="135" y="0" width="21" height="175" fill="#e23b3b" opacity="0.85"/>' +
     '<rect x="105" y="0" width="30" height="175" fill="#ffd21f" opacity="0.5"/>',
   hl: [88, 52, 24, 12, -24, 0.22],
   extra:
     '<path d="M102 168 L108 192 M138 168 L132 192" stroke="#5d5470" stroke-width="5"/>' +
     '<path d="M104 192 L136 192 L131 216 L109 216 Z" fill="#b57e35" stroke="#7c4f1a" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<rect x="102" y="192" width="36" height="8" fill="#8a5a2e"/>'
 });
 SVG.rocket = floorStd({
   d: 'M120 14 C146 38 156 74 156 116 L156 150 L84 150 L84 116 C84 74 94 38 120 14 Z',
   c0: '#ffffff', c1: '#eef2f6', c2: '#ccd6e0', outline: '#4c5f73', shadeC: '#33475c', shadeOp: 0.22,
   inside: '<rect x="80" y="138" width="80" height="12" fill="#e23b3b" opacity="0.9"/>',
   hl: [102, 52, 15, 24, -8, 0.20],
   extra:
     '<path d="M84 128 C64 148 56 172 58 192 L84 176 Z" fill="#e23b3b" stroke="#8f1f16" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M156 128 C176 148 184 172 182 192 L156 176 Z" fill="#e23b3b" stroke="#8f1f16" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M104 152 C104 172 112 186 120 200 C128 186 136 172 136 152 C128 160 112 160 104 152 Z" fill="#f2762e" stroke="#d3541e" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M112 156 C112 168 116 176 120 184 C124 176 128 168 128 156 C122 161 118 161 112 156 Z" fill="#ffd21f"/>' +
     '<circle cx="120" cy="92" r="17" fill="#7fd4e8" stroke="#4c5f73" stroke-width="4.5"/>' +
     '<circle cx="113" cy="85" r="5" fill="#ffffff" opacity="0.7"/>'
 });
 SVG.icecream = floorStd({
   d: 'M78 118 L162 118 L120 214 Z',
   c0: '#f2cd8a', c1: '#e0aa5e', c2: '#c98f3f', outline: '#8a5a1e', shadeC: '#7c4f1a',
   inside: '<path d="M84 140 L150 196 M156 140 L90 196 M96 124 L162 180 M144 124 L78 180" stroke="#a87408" stroke-width="4" opacity="0.45"/>',
   hl: [102, 140, 14, 22, 10, 0.16],
   extra:
     '<circle cx="120" cy="82" r="40" fill="#9fe8c9" stroke="#3d8a68" stroke-width="5"/>' +
     '<circle cx="120" cy="104" r="42" fill="#ffb3cd" stroke="#c25e84" stroke-width="5"/>' +
     '<g fill="#ffb3cd"><circle cx="92" cy="138" r="7"/><circle cx="120" cy="144" r="7"/><circle cx="148" cy="138" r="7"/></g>' +
     '<g stroke-linecap="round" stroke-width="4"><path d="M98 88 l10 6" stroke="#e23b3b"/><path d="M126 78 l10 6" stroke="#4a86c2"/><path d="M140 100 l10 6" stroke="#f5b82e"/><path d="M104 112 l10 6" stroke="#3ddc74"/></g>' +
     '<circle cx="120" cy="50" r="10" fill="#e23b3b" stroke="#8f1f16" stroke-width="3.5"/>' +
     '<path d="M124 42 C128 34 134 30 140 28" fill="none" stroke="#7c4f1a" stroke-width="4" stroke-linecap="round"/>'
 });
 SVG.donut = (function () {
   const D = floorCirc(120, 118, 82) + ' ' + floorCirc(120, 118, 32);
   const FROST = 'M38 118 C38 72 74 36 120 36 C166 36 202 72 202 118 C202 128 194 132 186 128 ' +
     'C178 124 176 114 166 116 C156 118 152 128 142 126 C132 124 130 112 120 112 C110 112 106 124 96 126 ' +
     'C86 128 82 116 72 116 C60 116 56 128 48 126 C42 124 38 124 38 118 Z';
   const spr = [[84, 66, 20, '#ffffff'], [120, 54, -15, '#4a86c2'], [156, 68, 40, '#ffd21f'], [70, 96, -30, '#3ddc74'],
                [172, 98, 15, '#ffffff'], [104, 84, 55, '#e23b3b'], [140, 88, -50, '#ff8fb5'], [92, 128, 30, '#ffd21f']]
     .map(s => '<rect x="' + (s[0] - 7) + '" y="' + (s[1] - 2.5) + '" width="14" height="5" rx="2.5" transform="rotate(' + s[2] + ' ' + s[0] + ' ' + s[1] + ')" fill="' + s[3] + '"/>').join('');
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs>' +
     '<linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
       '<stop offset="0" stop-color="#f2cd8a"/><stop offset="0.55" stop-color="#e0aa5e"/><stop offset="1" stop-color="#c98f3f"/></linearGradient>' +
     '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
       '<stop offset="0.55" stop-color="#7c4f1a" stop-opacity="0"/><stop offset="1" stop-color="#7c4f1a" stop-opacity="0.26"/></linearGradient>' +
   '</defs>' +
   '<path fill-rule="evenodd" d="' + D + '" fill="url(#base)" stroke="#8a5a1e" stroke-width="5"/>' +
   '<path fill-rule="evenodd" d="' + D + '" fill="url(#shade)"/>' +
   '<path d="' + FROST + '" fill="#ff8fb5" stroke="#c25e84" stroke-width="4.5" stroke-linejoin="round"/>' +
   spr + '</svg>';
 })();
 SVG.clapperboard =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><clipPath id="sl"><rect x="44" y="64" width="152" height="30" rx="7"/></clipPath></defs>' +
   '<rect x="44" y="102" width="152" height="88" rx="8" fill="#39434f" stroke="#1d242e" stroke-width="5"/>' +
   '<g fill="#f2f5f8" opacity="0.55"><rect x="60" y="126" width="90" height="9" rx="4"/><rect x="60" y="146" width="120" height="9" rx="4"/><rect x="60" y="166" width="70" height="9" rx="4"/></g>' +
   '<g transform="rotate(-14 52 98)">' +
     '<rect x="44" y="64" width="152" height="30" rx="7" fill="#39434f" stroke="#1d242e" stroke-width="5"/>' +
     '<g clip-path="url(#sl)"><path d="M58 94 L78 64 L94 64 L74 94 Z M98 94 L118 64 L134 64 L114 94 Z M138 94 L158 64 L174 64 L154 94 Z M178 94 L198 64 L206 64 L206 94 Z" fill="#f2f5f8"/></g>' +
   '</g>' +
   '<circle cx="52" cy="100" r="7" fill="#9fb0c0" stroke="#1d242e" stroke-width="3.5"/>' +
   '</svg>';
 SVG.star = floorStd({
   d: 'M120 30 L142 91 L207 94 L156 134 L174 196 L120 160 L66 196 L84 134 L33 94 L98 91 Z',
   c0: '#ffe066', c1: '#f5b82e', c2: '#e09e12', outline: '#9a6a06', shadeC: '#925c00',
   hl: [104, 62, 15, 22, -14, 0.22],
   extra: '<path d="M120 34 L120 158" stroke="#d99a26" stroke-width="4" opacity="0.5"/>'
 });
 SVG.cat = floorStd({
   d: 'M52 96 L44 44 C43 36 50 32 56 37 L92 62 C100 56 140 56 148 62 L184 37 C190 32 197 36 196 44 ' +
      'L188 96 C196 112 198 128 192 148 C180 186 152 204 120 204 C88 204 60 186 48 148 C42 128 44 112 52 96 Z',
   c0: '#ffb066', c1: '#f59a3c', c2: '#e07f1e', outline: '#9a5a10', shadeC: '#8a4d08',
   hl: [84, 84, 26, 12, -22, 0.20],
   extra:
     '<path d="M57 53 L63 84 L77 66 Z" fill="#ffb3cd"/><path d="M183 53 L177 84 L163 66 Z" fill="#ffb3cd"/>' +
     '<path d="M100 68 v13 M120 64 v15 M140 68 v13" stroke="#d97a1e" stroke-width="6" stroke-linecap="round" opacity="0.7"/>' +
     '<ellipse cx="88" cy="128" rx="8" ry="11" fill="#2e4a34"/><ellipse cx="152" cy="128" rx="8" ry="11" fill="#2e4a34"/>' +
     '<circle cx="85" cy="124" r="2.6" fill="#ffffff"/><circle cx="149" cy="124" r="2.6" fill="#ffffff"/>' +
     '<path d="M113 152 L127 152 L120 161 Z" fill="#e86a7a" stroke="#c24a5a" stroke-width="3" stroke-linejoin="round"/>' +
     '<path d="M120 161 C114 168 106 168 102 164 M120 161 C126 168 134 168 138 164" fill="none" stroke="#9a5a10" stroke-width="3.5" stroke-linecap="round"/>' +
     '<path d="M28 138 L62 144 M30 160 L62 154 M212 138 L178 144 M210 160 L178 154" stroke="#9a5a10" stroke-width="4" stroke-linecap="round" opacity="0.55"/>'
 });
 SVG.owl = floorStd({
   d: 'M64 62 C60 44 70 34 84 44 C96 34 144 34 156 44 C170 34 180 44 176 62 C186 84 186 108 184 130 ' +
      'C180 174 154 204 120 204 C86 204 60 174 56 130 C54 108 54 84 64 62 Z',
   c0: '#5ec8bb', c1: '#2a9d8f', c2: '#1f7a6d', outline: '#0f5a4e', shadeC: '#0a3f36',
   hl: [88, 60, 24, 11, -20, 0.20],
   extra:
     '<ellipse cx="120" cy="160" rx="36" ry="33" fill="#e8f7f0" opacity="0.85"/>' +
     '<path d="M58 116 C48 140 52 168 66 182 C60 156 60 136 58 116 Z" fill="#1f7a6d"/>' +
     '<path d="M182 116 C192 140 188 168 174 182 C180 156 180 136 182 116 Z" fill="#1f7a6d"/>' +
     '<circle cx="94" cy="102" r="17" fill="#ffffff" stroke="#0f5a4e" stroke-width="4"/>' +
     '<circle cx="146" cy="102" r="17" fill="#ffffff" stroke="#0f5a4e" stroke-width="4"/>' +
     '<circle cx="95" cy="104" r="8" fill="#22303a"/><circle cx="145" cy="104" r="8" fill="#22303a"/>' +
     '<circle cx="92" cy="100" r="2.6" fill="#ffffff"/><circle cx="142" cy="100" r="2.6" fill="#ffffff"/>' +
     '<path d="M111 122 L129 122 L120 134 Z" fill="#f5b82e" stroke="#9a6a06" stroke-width="3" stroke-linejoin="round"/>'
 });
 SVG.penguin = floorStd({
   d: 'M120 30 C156 30 178 68 178 122 C178 172 154 208 120 208 C86 208 62 172 62 122 C62 68 84 30 120 30 Z',
   c0: '#5a6b7d', c1: '#39434f', c2: '#272f3a', outline: '#161c24', shadeC: '#0d1117',
   inside: '<ellipse cx="120" cy="142" rx="40" ry="57" fill="#fdfdff" opacity="0.95"/>',
   hl: [92, 52, 20, 10, -22, 0.22],
   extra:
     '<path d="M64 108 C48 128 46 156 56 172 C64 150 66 128 64 108 Z" fill="#272f3a"/>' +
     '<path d="M176 108 C192 128 194 156 184 172 C176 150 174 128 176 108 Z" fill="#272f3a"/>' +
     '<circle cx="100" cy="84" r="7" fill="#ffffff"/><circle cx="140" cy="84" r="7" fill="#ffffff"/>' +
     '<circle cx="101" cy="85" r="3.4" fill="#161c24"/><circle cx="141" cy="85" r="3.4" fill="#161c24"/>' +
     '<path d="M108 100 L132 100 L120 112 Z" fill="#f59a3c" stroke="#c26a14" stroke-width="3" stroke-linejoin="round"/>' +
     '<ellipse cx="94" cy="211" rx="17" ry="7" fill="#f59a3c"/><ellipse cx="146" cy="211" rx="17" ry="7" fill="#f59a3c"/>'
 });
 SVG.elephant = floorStd({
   d: 'M196 96 C196 60 168 36 132 36 C104 36 82 52 74 76 C68 94 72 112 78 124 C70 140 62 162 64 182 ' +
      'C65 196 74 204 84 200 C94 196 96 184 94 168 C92 154 94 142 100 132 C106 146 120 154 138 154 ' +
      'L186 154 C193 138 196 118 196 96 Z',
   c0: '#c3cedb', c1: '#9fb0c3', c2: '#7e93a8', outline: '#4c5f73', shadeC: '#3c4c5e',
   hl: [140, 58, 28, 12, -18, 0.20],
   extra:
     '<path d="M138 62 C162 62 178 80 178 106 C178 130 164 146 146 148 C152 128 152 88 138 62 Z" fill="#8fa0b3" opacity="0.8"/>' +
     '<circle cx="108" cy="92" r="6" fill="#22303a"/><circle cx="106" cy="90" r="2" fill="#ffffff"/>' +
     '<path d="M98 148 C92 160 92 170 98 177 C102 166 104 157 106 150 Z" fill="#fdfdff"/>'
 });
 SVG.tophat = floorStd({
   d: 'M84 36 L156 36 L152 148 L88 148 Z',
   c0: '#6a5d8a', c1: '#4a4066', c2: '#352c4e', outline: '#241d38', shadeC: '#171126',
   behind: '<ellipse cx="120" cy="152" rx="88" ry="17" fill="#4a4066" stroke="#241d38" stroke-width="5"/>',
   hl: [103, 68, 13, 26, -6, 0.20],
   extra: '<path d="M85.5 116 L154.5 116 L152 148 L88 148 Z" fill="#e23b3b"/>'
 });
 SVG.guitar =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#e8b76a"/><stop offset="0.55" stop-color="#c98f3f"/><stop offset="1" stop-color="#a86f2a"/></linearGradient>' +
     '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
       '<stop offset="0.55" stop-color="#6b4210" stop-opacity="0"/><stop offset="1" stop-color="#6b4210" stop-opacity="0.28"/></linearGradient></defs>' +
   '<g transform="rotate(32 120 120)">' +
     '<rect x="112" y="30" width="16" height="74" fill="#8a5a2e" stroke="#5d3a0e" stroke-width="4"/>' +
     '<path d="M115 48 h10 M115 64 h10 M115 80 h10" stroke="#d9c9a8" stroke-width="3"/>' +
     '<rect x="109" y="6" width="22" height="28" rx="5" fill="#5d3a0e" stroke="#3c2408" stroke-width="4"/>' +
     '<path d="M120 96 C146 96 162 112 162 134 C162 152 152 162 140 168 C150 176 156 188 156 200 C156 218 142 230 124 230 L116 230 ' +
       'C98 230 84 218 84 200 C84 188 90 176 100 168 C88 162 78 152 78 134 C78 112 94 96 120 96 Z" fill="url(#base)" stroke="#6b4210" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M120 96 C146 96 162 112 162 134 C162 152 152 162 140 168 C150 176 156 188 156 200 C156 218 142 230 124 230 L116 230 ' +
       'C98 230 84 218 84 200 C84 188 90 176 100 168 C88 162 78 152 78 134 C78 112 94 96 120 96 Z" fill="url(#shade)"/>' +
     '<circle cx="120" cy="140" r="22" fill="none" stroke="#f3d9ae" stroke-width="3" opacity="0.8"/>' +
     '<circle cx="120" cy="140" r="16" fill="#4a2f10"/>' +
     '<rect x="102" y="188" width="36" height="10" rx="3" fill="#4a2f10"/>' +
     '<path d="M117 36 L117 192 M124 36 L124 192" stroke="#f7ead0" stroke-width="2" opacity="0.55"/>' +
   '</g></svg>';

 return SVG;
})();

// Subject pools by district family (districtStyleFor(n).k), keyed to the
// game's real district families: market = Harbor Market, signal = Signal
// Yards + Splitworks, ferry = Ferry Pier + Ferry Yards, terminus = Grand
// Terminus + Old Town; general = no strong district theme (J's categories:
// landmarks, famous things, food, movies, animals). The pools name the full
// planned ~48-60 library; the picker filters to subjects present in
// FLOOR_SUBJECTS, so unlanded art is skipped automatically.
const FLOOR_POOLS={
 market:['apple','bread','cheese','carrot','grapes','mushroom','honeypot','pear'],
 signal:['gear','wrench','trafficlight','train','lightning','magnet','hammer','hardhat'],
 ferry:['anchor','lighthouse','fishpair','whale','ferry','sailboat','lifebuoy','shell','octopus'],
 terminus:['crown','key','pretzel','bicycle','moviecamera','clock','lamppost','umbrella','teacup'],
 general:['eiffeltower','pyramid','torii','windmill','balloon','rocket','icecream','donut','clapperboard','star','cat','owl','penguin','elephant','tophat','guitar']
};

function floorHash(n){let h=(n*2654435761)>>>0;h^=h>>>13;h=Math.imul(h,2246822519);h^=h>>>15;return h>>>0}
function floorPoolFor(n){
 let k=null;try{const d=districtStyleFor(n);if(d)k=d.k}catch(e){}
 const pool=(k&&FLOOR_POOLS[k])||FLOOR_POOLS.general;
 let avail=pool.filter(x=>FLOOR_SUBJECTS[x]);
 if(!avail.length&&pool!==FLOOR_POOLS.general)avail=FLOOR_POOLS.general.filter(x=>FLOOR_SUBJECTS[x]);
 // until a pool's own art lands, fall back to every landed subject so no
 // level is left bare; district theming takes over as the library fills in
 if(!avail.length)avail=Object.keys(FLOOR_SUBJECTS);
 return avail;
}
// The level's final (post-bump) subject key: the raw hash pick, bumped one
// step inside the pool whenever it would repeat the previous level's final
// pick, so two neighbouring levels never show the same subject (a pool with
// a single landed subject is the only exception). Memoized per session; the
// value is a pure function of the level number, nothing is stored.
const FLOOR_FINAL={};
function floorFinalKey(n){
 if(FLOOR_FINAL[n])return FLOOR_FINAL[n];
 const p=floorPoolFor(n);if(!p.length)return null;
 let idx=floorHash(n^0xF100)%p.length,key=p[idx];
 if(n>1&&p.length>1){const prev=floorFinalKey(n-1);if(prev&&prev===key){idx=(idx+1)%p.length;key=p[idx]}}
 FLOOR_FINAL[n]=key;return key;
}
// The level's floor design (Parkle 1's styleOf chassis): theme first (the
// district pool), then the seeded pick above; the same hash family gives a
// small rotation and scale jitter so a repeated subject never looks stamped
// identically.
function floorFor(n){
 if(!n||n<1)return null;
 const key=floorFinalKey(n);if(!key)return null;
 return{key,rot:((floorHash(n^0x51ab)%100)/100-0.5)*0.09,scl:0.90+((floorHash(n^0x9e37)%100)/100)*0.12};
}

// ---- illustration -> worn floor paint, rasterized once at boot ----
const FLOOR_PAINTS={};let FLOOR_READY=false;
function floorBuildPaint(key,img){
 const S=720,cv=document.createElement('canvas');cv.width=S;cv.height=S;
 const g=cv.getContext('2d');g.drawImage(img,0,0,S,S);
 // wear: erode speckles and a few scratches so it reads as worn paint,
 // then chalk dust back over the top (seeded per subject, deterministic)
 let seed=4000+key.length*131+key.charCodeAt(0);for(let i=1;i<key.length;i++)seed=(seed*31+key.charCodeAt(i))>>>0;
 const r=mulberry32(seed);
 g.globalCompositeOperation='destination-out';
 for(let i=0;i<1500;i++){g.fillStyle='rgba(0,0,0,'+(0.05+r()*0.13)+')';g.beginPath();g.arc(r()*S,r()*S,0.8+r()*3.6,0,7);g.fill()}
 g.strokeStyle='rgba(0,0,0,0.10)';g.lineCap='round';
 for(let i=0;i<22;i++){g.lineWidth=1+r()*2.2;g.beginPath();const x=r()*S,y=r()*S,a=r()*Math.PI,l=12+r()*46;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 g.globalCompositeOperation='source-over';
 for(let i=0;i<420;i++){g.fillStyle='rgba(255,252,240,'+(0.03+r()*0.05)+')';g.beginPath();g.arc(r()*S,r()*S,0.8+r()*2.4,0,7);g.fill()}
 FLOOR_PAINTS[key]=cv;
}
(function floorInit(){
 try{
  if(typeof document==='undefined'||typeof Image==='undefined')return;
  const keys=Object.keys(FLOOR_SUBJECTS);let pending=keys.length;
  if(!pending){FLOOR_READY=true;return}
  const done=()=>{if(--pending===0){FLOOR_READY=true;try{bg=null;nextBg=null}catch(e){}}};
  for(const key of keys){
   const img=new Image();
   img.onload=()=>{try{floorBuildPaint(key,img)}catch(e){}done()};
   img.onerror=()=>done();
   img.src='data:image/svg+xml;utf8,'+encodeURIComponent(FLOOR_SUBJECTS[key]);
  }
 }catch(e){}
})();

// Paint the current level's design into the background canvas. Called from
// drawBg right after the yard fill, before the stall markings, so the yard's
// painted lines stay crisp on top of the design. The context arrives already
// transformed into game coordinates, exactly like the rest of drawBg.
function floorPaintBg(g){
 try{
  if(!lv||!lv.n)return;
  const f=floorFor(lv.n);if(!f)return;
  const cv=FLOOR_PAINTS[f.key];if(!cv)return;
  const x0=L.rx0+6,x1=L.rx1-6,y0=L.ry0+6,y1=L.ry1-6;
  if(x1-x0<80||y1-y0<80)return;
  const cx=(x0+x1)/2,cy=(y0+y1)/2,S=Math.min(x1-x0,y1-y0)*0.95*f.scl;
  g.save();g.beginPath();g.rect(x0,y0,x1-x0,y1-y0);g.clip();
  g.translate(cx,cy);g.rotate(f.rot);g.globalAlpha=0.66;
  g.drawImage(cv,-S/2,-S/2,S,S);
  g.restore();
 }catch(e){}
}
