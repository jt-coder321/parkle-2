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
