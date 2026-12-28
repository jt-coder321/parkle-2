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
// Unique-per-level art (batches of 100 levels) layers on top via
// FLOOR_UNIQUE below: a level with a unique entry always paints its own
// subject, and claimed subjects are retired from the pools so they can
// never appear anywhere else.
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

 SVG.sun = (function () {
   let rays = '';
   for (let i = 0; i < 8; i++) {
     const a = i * Math.PI / 4;
     const p1 = floorPolar(120, 122, 66, a - 0.16), p2 = floorPolar(120, 122, 66, a + 0.16), tip = floorPolar(120, 122, 98, a);
     rays += '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L' + tip[0].toFixed(1) + ' ' + tip[1].toFixed(1) + ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + ' Z" fill="url(#base)" stroke="#9a6a06" stroke-width="5" stroke-linejoin="round"/>';
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.4" y2="1">' +
     '<stop offset="0" stop-color="#ffe873"/><stop offset="0.55" stop-color="#ffd21f"/><stop offset="1" stop-color="#f0a818"/></linearGradient>' +
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
     '<stop offset="0.55" stop-color="#925c00" stop-opacity="0"/><stop offset="1" stop-color="#925c00" stop-opacity="0.26"/></linearGradient>' +
   '<clipPath id="clip"><path d="' + floorCirc(120, 122, 58) + '"/></clipPath></defs>' +
   rays +
   '<path d="' + floorCirc(120, 122, 58) + '" fill="url(#base)" stroke="#9a6a06" stroke-width="5"/>' +
   '<g clip-path="url(#clip)"><rect x="0" y="0" width="240" height="240" fill="url(#shade)"/>' +
   '<ellipse cx="98" cy="94" rx="26" ry="12" transform="rotate(-24 98 94)" fill="#ffffff" opacity="0.22"/></g>' +
   '<circle cx="100" cy="116" r="5.5" fill="#7c5410"/><circle cx="140" cy="116" r="5.5" fill="#7c5410"/>' +
   '<path d="M104 134 Q120 148 136 134" fill="none" stroke="#7c5410" stroke-width="5" stroke-linecap="round"/>' +
   '</svg>';
 })();

 // kite — L2 Warm-up
 SVG.kite = floorStd({
   d: 'M120 26 L182 104 L120 208 L58 104 Z',
   c0: '#ff9a7a', c1: '#f2543a', c2: '#cf2f1d', outline: '#8f1f16', shadeC: '#7c1408',
   inside:
     '<path d="M120 26 L182 104 L120 104 Z" fill="#ffd21f" opacity="0.85"/>' +
     '<path d="M120 26 L58 104 L120 104 Z" fill="#4a86c2" opacity="0.85"/>' +
     '<path d="M120 104 L120 208 L58 104 Z" fill="#3ddc74" opacity="0.75"/>',
   hl: [96, 62, 18, 10, -20, 0.18],
   extra:
     '<path d="M120 26 L120 208 M58 104 L182 104" stroke="#8f1f16" stroke-width="3.5" opacity="0.5"/>' +
     '<path d="M120 208 C112 222 132 224 126 234" fill="none" stroke="#5a6b7d" stroke-width="4" stroke-linecap="round"/>' +
     '<path d="M113 218 l10 -3 -2 9 Z" fill="#f5b82e" stroke="#9a6a06" stroke-width="2.5" stroke-linejoin="round"/>'
 });

 // pinwheel — L4 Warm-up: four curved blades on a stick
 SVG.pinwheel = (function () {
   const cols = [['#f2543a', '#8f1f16'], ['#ffd21f', '#9a6a06'], ['#27b3cf', '#0b6a85'], ['#3ddc74', '#1d7a3a']];
   let blades = '';
   for (let i = 0; i < 4; i++) {
     blades += '<g transform="rotate(' + (i * 90) + ' 120 104)"><path d="M120 104 C104 78 106 48 128 30 C146 48 142 84 120 104 Z" fill="' + cols[i][0] + '" stroke="' + cols[i][1] + '" stroke-width="4.5" stroke-linejoin="round"/></g>';
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<path d="M120 104 L112 216" stroke="#7c4f1a" stroke-width="9" stroke-linecap="round"/>' +
   blades +
   '<circle cx="120" cy="104" r="13" fill="#f7ead0" stroke="#7c4f1a" stroke-width="4.5"/>' +
   '<circle cx="120" cy="104" r="5" fill="#b57e35"/>' +
   '</svg>';
 })();

 // magnifier — L5 Mystery Vehicles
 SVG.magnifier =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="glass" x1="0" y1="0" x2="0.4" y2="1">' +
     '<stop offset="0" stop-color="#d9f4fb"/><stop offset="1" stop-color="#9fd8ea"/></linearGradient></defs>' +
   '<path d="M138 138 L196 196" stroke="#7c4f1a" stroke-width="26" stroke-linecap="round"/>' +
   '<path d="M138 138 L196 196" stroke="#b57e35" stroke-width="17" stroke-linecap="round"/>' +
   '<circle cx="102" cy="102" r="66" fill="url(#glass)" stroke="#4c5f73" stroke-width="13"/>' +
   '<path d="M62 84 A48 48 0 0 1 96 56" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" opacity="0.75"/>' +
   '<circle cx="128" cy="128" r="66" fill="none" stroke="#33475c" stroke-width="3" opacity="0.35"/>' +
   '</svg>';

 // house — L6 Garages: a home with a garage door
 SVG.house = floorStd({
   d: 'M44 206 L44 108 L120 44 L196 108 L196 206 Z',
   c0: '#fdf3df', c1: '#f0dcba', c2: '#dcc294', outline: '#8a6a3e', shadeC: '#7c5a1e',
   hl: [80, 130, 24, 11, -18, 0.18],
   extra:
     '<path d="M32 112 L120 36 L208 112 L192 112 L120 52 L48 112 Z" fill="#c2543a" stroke="#8f2f14" stroke-width="4" stroke-linejoin="round"/>' +
     '<rect x="66" y="140" width="62" height="66" rx="4" fill="#aebfd0" stroke="#5a6b7d" stroke-width="4.5"/>' +
     '<path d="M66 157 L128 157 M66 174 L128 174 M66 191 L128 191" stroke="#5a6b7d" stroke-width="4"/>' +
     '<rect x="97" y="140" width="7" height="66" fill="#5a6b7d" opacity="0.5"/>' +
     '<rect x="152" y="128" width="28" height="34" rx="3" fill="#bfe6f2" stroke="#5a6b7d" stroke-width="4"/>' +
     '<path d="M166 128 L166 162 M152 145 L180 145" stroke="#5a6b7d" stroke-width="3"/>' +
     '<rect x="150" y="176" width="32" height="30" rx="3" fill="#8a5a2e" stroke="#5d3f16" stroke-width="4"/>' +
     '<circle cx="175" cy="191" r="3" fill="#ffd21f"/>'
 });

 // ghost — L7 Mystery Vehicles: who is that vehicle?
 SVG.ghost = floorStd({
   d: floorSmoothClosed([[120, 34], [168, 52], [186, 104], [184, 168], [186, 200], [164, 186], [146, 202], [128, 186], [112, 202], [94, 186], [76, 202], [54, 200], [56, 168], [54, 104], [72, 52]]),
   c0: '#ffffff', c1: '#eef3f7', c2: '#ccd8e2', outline: '#7c8a99', shadeC: '#5a6b7d', shadeOp: 0.22,
   hl: [88, 66, 24, 11, -22, 0.25],
   extra:
     '<ellipse cx="94" cy="108" rx="9" ry="13" fill="#2b3a4a"/><ellipse cx="146" cy="108" rx="9" ry="13" fill="#2b3a4a"/>' +
     '<circle cx="91" cy="103" r="3" fill="#ffffff"/><circle cx="143" cy="103" r="3" fill="#ffffff"/>' +
     '<ellipse cx="120" cy="140" rx="8" ry="11" fill="#2b3a4a"/>' +
     '<circle cx="72" cy="134" r="8" fill="#ffb3cd" opacity="0.7"/><circle cx="168" cy="134" r="8" fill="#ffb3cd" opacity="0.7"/>'
 });

 // steeringwheel — L8 Turning Vehicles
 SVG.steeringwheel = (function () {
   const D = floorCirc(120, 120, 84) + ' ' + floorCirc(120, 120, 58);
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#5a6b7d"/><stop offset="0.55" stop-color="#39434f"/><stop offset="1" stop-color="#2b333f"/></linearGradient></defs>' +
   '<path d="M120 120 L62 84 M120 120 L178 84 M120 120 L120 196" stroke="#2b333f" stroke-width="17" stroke-linecap="round"/>' +
   '<path fill-rule="evenodd" d="' + D + '" fill="url(#base)" stroke="#1d242e" stroke-width="5"/>' +
   '<circle cx="120" cy="120" r="24" fill="#39434f" stroke="#1d242e" stroke-width="5"/>' +
   '<circle cx="120" cy="120" r="9" fill="#9fb0c0"/>' +
   '<path d="M52 78 A84 84 0 0 1 104 40" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity="0.28"/>' +
   '</svg>';
 })();

 // trafficcone — L9 Barriers
 SVG.trafficcone = floorStd({
   d: 'M96 66 L144 66 L158 168 L82 168 Z',
   c0: '#ffab5e', c1: '#f2762e', c2: '#d95d14', outline: '#9a4a10', shadeC: '#8a3a08',
   inside: '<rect x="0" y="102" width="240" height="24" fill="#ffffff" opacity="0.92"/>',
   hl: [106, 84, 13, 8, -14, 0.20],
   extra:
     '<rect x="56" y="168" width="128" height="20" rx="7" fill="#e06a1e" stroke="#9a4a10" stroke-width="4.5"/>' +
     '<ellipse cx="120" cy="63" rx="25" ry="8" fill="#b34a0e"/>'
 });

 // toolbox — L10 Garages
 SVG.toolbox = floorStd({
   d: floorRR(38, 92, 164, 96, 12),
   c0: '#ff7a5c', c1: '#e23b3b', c2: '#c22e2e', outline: '#8f1f16', shadeC: '#701209',
   hl: [76, 112, 28, 11, -20, 0.20],
   extra:
     '<path d="M84 92 C84 62 156 62 156 92" fill="none" stroke="#7c8a99" stroke-width="11" stroke-linecap="round"/>' +
     '<rect x="38" y="126" width="164" height="11" fill="#8f1f16" opacity="0.45"/>' +
     '<rect x="104" y="120" width="32" height="24" rx="5" fill="#d7dee6" stroke="#7c8a99" stroke-width="4"/>' +
     '<rect x="114" y="128" width="12" height="8" rx="2" fill="#5a6b7d"/>'
 });

 // scissors — L11 Split Cars: the split itself
 SVG.scissors =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#e3ebf2"/><stop offset="0.55" stop-color="#aebfd0"/><stop offset="1" stop-color="#8296ab"/></linearGradient></defs>' +
   '<g transform="rotate(18 120 120)">' +
     '<path d="M118 112 L196 34 L202 40 C188 74 158 104 126 120 Z" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M122 128 L200 206 L194 212 C178 178 152 146 120 132 Z" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M112 118 C84 104 58 106 46 124 C34 142 46 164 66 166 C84 168 100 148 112 130 Z" fill="none" stroke="#e23b3b" stroke-width="11"/>' +
     '<path d="M112 122 C86 132 66 150 64 168" fill="none" stroke="#e23b3b" stroke-width="11" stroke-linecap="round"/>' +
     '<circle cx="118" cy="120" r="9" fill="#5a6b7d" stroke="#33475c" stroke-width="3.5"/><circle cx="118" cy="120" r="3" fill="#d7dee6"/>' +
   '</g></svg>';

 // limo — L12 Limo Parade: a long side-profile limousine
 SVG.limo =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.2" y2="1">' +
     '<stop offset="0" stop-color="#5a6b7d"/><stop offset="0.55" stop-color="#39434f"/><stop offset="1" stop-color="#2b333f"/></linearGradient>' +
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
     '<stop offset="0.55" stop-color="#0d1117" stop-opacity="0"/><stop offset="1" stop-color="#0d1117" stop-opacity="0.3"/></linearGradient></defs>' +
   '<path d="M14 158 L14 138 C14 130 20 126 30 124 L52 120 C66 98 88 88 118 88 L156 88 C178 88 194 100 206 120 L218 124 C226 126 228 131 228 138 L228 158 C228 164 224 167 218 167 L202 167 A24 24 0 0 0 154 167 L86 167 A24 24 0 0 0 38 167 L22 167 C17 167 14 164 14 158 Z" fill="url(#base)" stroke="#1d242e" stroke-width="5" stroke-linejoin="round"/>' +
   '<path d="M14 158 L14 138 C14 130 20 126 30 124 L52 120 C66 98 88 88 118 88 L156 88 C178 88 194 100 206 120 L218 124 C226 126 228 131 228 138 L228 158 C228 164 224 167 218 167 L202 167 A24 24 0 0 0 154 167 L86 167 A24 24 0 0 0 38 167 L22 167 C17 167 14 164 14 158 Z" fill="url(#shade)"/>' +
   '<g fill="#bfe6f2"><rect x="66" y="102" width="24" height="17" rx="4"/><rect x="98" y="102" width="24" height="17" rx="4"/><rect x="130" y="102" width="24" height="17" rx="4"/><rect x="162" y="102" width="24" height="17" rx="4"/></g>' +
   '<path d="M20 140 L222 140" stroke="#ffd21f" stroke-width="4" opacity="0.85"/>' +
   '<circle cx="62" cy="167" r="17" fill="#1d242e"/><circle cx="62" cy="167" r="8" fill="#9fb0c0"/>' +
   '<circle cx="178" cy="167" r="17" fill="#1d242e"/><circle cx="178" cy="167" r="8" fill="#9fb0c0"/>' +
   '<path d="M60 96 C84 90 108 89 128 90" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.3"/>' +
   '</svg>';

 // ufo — L13 Mystery Vehicles
 SVG.ufo = floorStd({
   d: 'M20 148 C20 124 96 108 120 108 C144 108 220 124 220 148 C220 168 172 182 120 182 C68 182 20 168 20 148 Z',
   c0: '#c3d2de', c1: '#93a9bc', c2: '#6d869c', outline: '#42566b', shadeC: '#2b3d4f',
   hl: [84, 140, 30, 9, -6, 0.20],
   extra:
     '<path d="M84 110 C84 76 98 58 120 58 C142 58 156 76 156 110 C140 102 100 102 84 110 Z" fill="#7fd4e8" stroke="#42566b" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<ellipse cx="106" cy="80" rx="10" ry="14" transform="rotate(-18 106 80)" fill="#ffffff" opacity="0.5"/>' +
     '<g fill="#ffd21f" stroke="#9a6a06" stroke-width="2.5"><circle cx="66" cy="152" r="7"/><circle cx="98" cy="160" r="7"/><circle cx="130" cy="160" r="7"/><circle cx="162" cy="152" r="7"/></g>' +
     '<path d="M92 184 L84 208 M120 186 L120 212 M148 184 L156 208" stroke="#7fd4e8" stroke-width="6" stroke-linecap="round" opacity="0.55"/>'
 });

 // puzzle — L14 Split Lot: one piece that has to fit
 SVG.puzzle = floorStd({
   d: 'M64 52 L108 52 C108 40 114 34 122 34 C132 34 136 42 136 50 C136 58 140 52 152 52 L180 52 ' +
      'C188 52 192 58 192 66 L192 106 C180 106 174 112 174 120 C174 128 180 134 192 134 L192 172 ' +
      'C192 182 186 188 176 188 L136 188 C136 176 130 170 122 170 C114 170 108 176 108 188 L68 188 ' +
      'C58 188 52 182 52 172 L52 128 C64 128 70 122 70 114 C70 106 64 100 52 100 L52 68 C52 58 56 52 64 52 Z',
   c0: '#7fd4a8', c1: '#3db87c', c2: '#2a9463', outline: '#17603d', shadeC: '#0d4530',
   hl: [84, 76, 24, 11, -22, 0.20],
   extra: '<circle cx="122" cy="112" r="15" fill="#ffffff" opacity="0.18"/>'
 });

 // oilcan — L15 Garages
 SVG.oilcan =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#ff8a6a"/><stop offset="0.55" stop-color="#e8572a"/><stop offset="1" stop-color="#cf3f1a"/></linearGradient></defs>' +
   '<path d="M128 96 L196 34 L204 42 L146 108 Z" fill="#8296ab" stroke="#4c5f73" stroke-width="4.5" stroke-linejoin="round"/>' +
   '<path d="M196 34 L214 22 L218 30 L206 46 Z" fill="#5a6b7d" stroke="#4c5f73" stroke-width="3.5" stroke-linejoin="round"/>' +
   '<path d="M150 108 C168 100 182 110 184 128 L186 150" fill="none" stroke="#4c5f73" stroke-width="9" stroke-linecap="round"/>' +
   '<path d="M62 204 L66 116 C67 104 74 96 86 96 L128 96 C140 96 147 104 148 116 L152 204 C152 210 148 214 142 214 L72 214 C66 214 62 210 62 204 Z" fill="url(#base)" stroke="#8f2f14" stroke-width="5" stroke-linejoin="round"/>' +
   '<rect x="80" y="130" width="54" height="40" rx="7" fill="#f7ead0" stroke="#8f2f14" stroke-width="3.5"/>' +
   '<path d="M90 162 C96 148 104 140 108 132 C112 140 120 148 124 162 C118 170 96 170 90 162 Z" fill="#4a86c2"/>' +
   '<ellipse cx="84" cy="112" rx="12" ry="6" transform="rotate(-14 84 112)" fill="#ffffff" opacity="0.3"/>' +
   '</svg>';

 // padlock — L17 Locked Vans
 SVG.padlock = floorStd({
   d: floorRR(58, 104, 124, 100, 14),
   c0: '#ffe066', c1: '#f5b82e', c2: '#e09e12', outline: '#9a6a06', shadeC: '#925c00',
   hl: [84, 126, 26, 11, -20, 0.20],
   extra:
     '<path d="M82 106 L82 74 A38 38 0 0 1 158 74 L158 106" fill="none" stroke="#7c8a99" stroke-width="17"/>' +
     '<path d="M82 106 L82 74 A38 38 0 0 1 158 74 L158 106" fill="none" stroke="#aebfd0" stroke-width="9"/>' +
     '<circle cx="120" cy="142" r="13" fill="#7c5410"/>' +
     '<path d="M120 150 L120 170" stroke="#7c5410" stroke-width="9" stroke-linecap="round"/>'
 });

 // zipper — L18 Split Cars: two halves, one pull
 SVG.zipper =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<rect x="88" y="18" width="26" height="118" rx="6" fill="#4a86c2"/>' +
   '<rect x="126" y="18" width="26" height="118" rx="6" fill="#e23b3b"/>' +
   '<g fill="#d7dee6" stroke="#7c8a99" stroke-width="2.5">' +
     '<rect x="106" y="26" width="13" height="8" rx="2"/><rect x="121" y="40" width="13" height="8" rx="2"/>' +
     '<rect x="106" y="54" width="13" height="8" rx="2"/><rect x="121" y="68" width="13" height="8" rx="2"/>' +
     '<rect x="106" y="82" width="13" height="8" rx="2"/><rect x="121" y="96" width="13" height="8" rx="2"/>' +
     '<rect x="106" y="110" width="13" height="8" rx="2"/></g>' +
   '<path d="M101 136 L139 136 L146 168 C147 176 142 180 134 180 L106 180 C98 180 93 176 94 168 Z" fill="#aebfd0" stroke="#4c5f73" stroke-width="4.5" stroke-linejoin="round"/>' +
   '<path d="M108 180 L108 202 A12 12 0 0 0 132 202 L132 180 Z" fill="#8296ab" stroke="#4c5f73" stroke-width="4.5"/>' +
   '<circle cx="120" cy="192" r="4.5" fill="#4c5f73"/>' +
   '</svg>';

 // camera — L19 Tour Groups: the tourist's camera
 SVG.camera = floorStd({
   d: floorRR(36, 84, 168, 108, 14),
   c0: '#7d8ca0', c1: '#5a6b7d', c2: '#42566b', outline: '#2b3d4f', shadeC: '#1d2c3d',
   hl: [70, 104, 26, 10, -16, 0.18],
   extra:
     '<path d="M88 84 L100 62 L140 62 L152 84 Z" fill="#42566b" stroke="#2b3d4f" stroke-width="4" stroke-linejoin="round"/>' +
     '<rect x="52" y="70" width="26" height="14" rx="4" fill="#e23b3b" stroke="#2b3d4f" stroke-width="3.5"/>' +
     '<circle cx="120" cy="140" r="36" fill="#2b3d4f"/>' +
     '<circle cx="120" cy="140" r="27" fill="#7fd4e8" stroke="#9fd8ea" stroke-width="4"/>' +
     '<circle cx="120" cy="140" r="14" fill="#1d4468"/>' +
     '<circle cx="110" cy="130" r="6" fill="#ffffff" opacity="0.8"/>' +
     '<circle cx="178" cy="106" r="7" fill="#ffd21f" stroke="#2b3d4f" stroke-width="3"/>'
 });

 // tire — L20 Garages (Super)
 SVG.tire = (function () {
   const D = floorCirc(120, 120, 86) + ' ' + floorCirc(120, 120, 40);
   let spokes = '';
   for (let i = 0; i < 5; i++) {
     const p = floorPolar(120, 120, 30, i * Math.PI * 2 / 5 - Math.PI / 2);
     spokes += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="7.5" fill="#5a6b7d"/>';
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#4a5563"/><stop offset="0.55" stop-color="#2e3641"/><stop offset="1" stop-color="#1d242e"/></linearGradient>' +
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
     '<stop offset="0.55" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity="0.3"/></linearGradient></defs>' +
   '<path fill-rule="evenodd" d="' + D + '" fill="url(#base)" stroke="#12181f" stroke-width="5"/>' +
   '<path fill-rule="evenodd" d="' + D + '" fill="url(#shade)"/>' +
   '<circle cx="120" cy="120" r="38" fill="#aebfd0" stroke="#5a6b7d" stroke-width="4.5"/>' +
   spokes +
   '<circle cx="120" cy="120" r="10" fill="#8296ab" stroke="#5a6b7d" stroke-width="3.5"/>' +
   '<path d="M52 74 A86 86 0 0 1 96 40" fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity="0.22"/>' +
   '</svg>';
 })();

 // moon — L21 Mystery Vehicles: the night shift
 // attempt 2: a real crescent via mask (attempt 1's evenodd pair of circles
 // stroked both rings and read as an eclipse, not a moon)
 SVG.moon =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.35" y2="1">' +
     '<stop offset="0" stop-color="#fdf3df"/><stop offset="0.55" stop-color="#f0dcba"/><stop offset="1" stop-color="#dcc294"/></linearGradient>' +
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
     '<stop offset="0.55" stop-color="#8a6a3e" stop-opacity="0"/><stop offset="1" stop-color="#8a6a3e" stop-opacity="0.25"/></linearGradient>' +
   '<mask id="mm"><circle cx="112" cy="120" r="84" fill="#ffffff"/><circle cx="150" cy="102" r="68" fill="#000000"/></mask></defs>' +
   '<g mask="url(#mm)">' +
     '<circle cx="112" cy="120" r="84" fill="url(#base)"/>' +
     '<rect x="0" y="0" width="240" height="240" fill="url(#shade)"/>' +
     '<circle cx="76" cy="92" r="9" fill="#d9bd85" opacity="0.85"/><circle cx="64" cy="138" r="6" fill="#d9bd85" opacity="0.85"/><circle cx="88" cy="170" r="7" fill="#d9bd85" opacity="0.8"/>' +
     '<ellipse cx="66" cy="66" rx="20" ry="10" transform="rotate(-30 66 66)" fill="#ffffff" opacity="0.35"/>' +
   '</g>' +
   '<path d="M128.2 37.5 A84 84 0 1 0 186 159.7" fill="none" stroke="#a8842e" stroke-width="5" stroke-linecap="round"/>' +
   '<g fill="#ffd21f"><path d="M196 44 l3.5 8.5 8.5 3.5 -8.5 3.5 -3.5 8.5 -3.5 -8.5 -8.5 -3.5 8.5 -3.5 Z"/><path d="M210 100 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" opacity="0.85"/></g>' +
   '</svg>';

 // compass — L22 Lost & Found: find your way back
 SVG.compass = floorStd({
   d: floorCirc(120, 122, 84),
   c0: '#fdfdff', c1: '#e8eff5', c2: '#c3d2de', outline: '#8a5f06', shadeC: '#7c5410', shadeOp: 0.18,
   hl: [84, 68, 26, 12, -24, 0.20],
   extra:
     '<circle cx="120" cy="34" r="11" fill="none" stroke="#9a6a06" stroke-width="8"/>' +
     '<g fill="#7c6a9a"><circle cx="120" cy="66" r="4.5"/><circle cx="120" cy="178" r="4.5"/><circle cx="64" cy="122" r="4.5"/><circle cx="176" cy="122" r="4.5"/></g>' +
     '<path d="M120 62 L138 122 L120 182 L102 122 Z" fill="#aebfd0" stroke="#5a6b7d" stroke-width="3.5" stroke-linejoin="round"/>' +
     '<path d="M120 62 L138 122 L102 122 Z" fill="#e23b3b"/>' +
     '<path d="M120 182 L102 122 L138 122 Z" fill="#5a6b7d"/>' +
     '<circle cx="120" cy="122" r="9" fill="#f5b82e" stroke="#9a6a06" stroke-width="3.5"/>'
 });

 // footprints — L23 Mystery Vehicles: someone was here
 SVG.footprints = (function () {
   function print(g, fill, outline) {
     return '<g transform="' + g + '">' +
       '<path d="M0 -52 C20 -52 30 -34 28 -12 C26 12 14 30 0 30 C-14 30 -26 12 -28 -12 C-30 -34 -20 -52 0 -52 Z" fill="' + fill + '" stroke="' + outline + '" stroke-width="4.5"/>' +
       '<ellipse cx="-24" cy="-58" rx="7" ry="9" fill="' + fill + '" stroke="' + outline + '" stroke-width="3.5"/>' +
       '<ellipse cx="-8" cy="-64" rx="7.5" ry="10" fill="' + fill + '" stroke="' + outline + '" stroke-width="3.5"/>' +
       '<ellipse cx="9" cy="-64" rx="7" ry="9.5" fill="' + fill + '" stroke="' + outline + '" stroke-width="3.5"/>' +
       '<ellipse cx="24" cy="-57" rx="6" ry="8" fill="' + fill + '" stroke="' + outline + '" stroke-width="3.5"/>' +
       '<ellipse cx="-6" cy="-24" rx="13" ry="20" fill="#ffffff" opacity="0.14"/></g>';
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   print('translate(84 92) rotate(-14)', '#c98a5e', '#8a5a2e') +
   print('translate(158 168) rotate(14)', '#c98a5e', '#8a5a2e') +
   '</svg>';
 })();

 // peapod — L24 Split Cars: split open, peas in a row
 SVG.peapod = floorStd({
   d: 'M36 148 C36 108 92 74 140 82 C178 88 204 112 206 128 C180 160 128 178 88 168 C58 161 36 158 36 148 Z',
   c0: '#a8e063', c1: '#6ab04c', c2: '#4e8a38', outline: '#2f6624', shadeC: '#1e4d18',
   hl: [90, 104, 26, 10, -14, 0.20],
   extra:
     '<g fill="#8fd45e" stroke="#2f6624" stroke-width="4"><circle cx="84" cy="128" r="17"/><circle cx="122" cy="118" r="18"/><circle cx="160" cy="118" r="17"/></g>' +
     '<g fill="#ffffff" opacity="0.35"><circle cx="78" cy="121" r="5"/><circle cx="116" cy="111" r="5.5"/><circle cx="154" cy="111" r="5"/></g>' +
     '<path d="M196 96 C204 84 214 78 224 76 C222 90 214 100 202 106 Z" fill="#57a85a" stroke="#2f6624" stroke-width="3.5" stroke-linejoin="round"/>'
 });

 // fuelpump — L25 Garages
 SVG.fuelpump = floorStd({
   d: floorRR(66, 44, 108, 164, 12),
   c0: '#ff7a5c', c1: '#e23b3b', c2: '#c22e2e', outline: '#8f1f16', shadeC: '#701209',
   hl: [88, 130, 22, 12, -20, 0.18],
   extra:
     '<rect x="84" y="62" width="72" height="48" rx="8" fill="#eafafd" stroke="#8f1f16" stroke-width="4"/>' +
     '<path d="M96 78 L118 78 M96 94 L132 94" stroke="#5a6b7d" stroke-width="6" stroke-linecap="round"/>' +
     '<circle cx="142" cy="86" r="6" fill="#3ddc74" stroke="#8f1f16" stroke-width="3"/>' +
     '<path d="M174 84 C196 92 200 116 196 140 L192 158" fill="none" stroke="#39434f" stroke-width="9" stroke-linecap="round"/>' +
     '<path d="M186 152 L202 148 L206 168 L192 174 Z" fill="#5a6b7d" stroke="#2b333f" stroke-width="3.5" stroke-linejoin="round"/>' +
     '<rect x="84" y="150" width="72" height="34" rx="6" fill="#f7ead0" stroke="#8f1f16" stroke-width="3.5"/>' +
     '<path d="M96 176 L100 160 L108 172 L116 158 L124 176 L132 162 L140 174 L146 164" fill="none" stroke="#e8572a" stroke-width="4" stroke-linejoin="round"/>'
 });

 // paintpalette — L26 Paint Party
 SVG.paintpalette = floorStd({
   d: floorSmoothClosed([[120, 40], [176, 52], [202, 96], [190, 148], [156, 162], [138, 188], [96, 196], [56, 172], [42, 122], [58, 72], [88, 46]]),
   c0: '#e8c07a', c1: '#d9a958', c2: '#bd8c3e', outline: '#7c5410', shadeC: '#6b4210',
   hl: [86, 70, 26, 11, -22, 0.18],
   extra:
     '<g stroke="#7c5410" stroke-width="3.5"><circle cx="88" cy="82" r="13" fill="#e23b3b"/><circle cx="128" cy="66" r="13" fill="#ffd21f"/><circle cx="164" cy="88" r="13" fill="#4a86c2"/><circle cx="86" cy="126" r="13" fill="#3ddc74"/><circle cx="160" cy="128" r="12" fill="#9a5fd0"/></g>' +
     '<ellipse cx="118" cy="146" rx="14" ry="18" fill="#a87c34" stroke="#7c5410" stroke-width="3.5"/>'
 });

 // spiral — L27 Turning Vehicles: round and round
 SVG.spiral = (function () {
   function sp(cx, cy, turns, rMax, w0) {
     let d = '';
     const steps = 130;
     for (let i = 0; i <= steps; i++) {
       const t = i / steps, a = t * turns * Math.PI * 2 - Math.PI / 2, r = 8 + t * (rMax - 8);
       const p = floorPolar(cx, cy, r, a);
       d += (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
     }
     return '<path d="' + d + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<g stroke="#7a3b8f">' + sp(120, 120, 2.6, 88).replace('stroke-linecap', 'stroke-width="21" stroke-linecap') + '</g>' +
   '<g stroke="#b07fd4">' + sp(120, 120, 2.6, 88).replace('stroke-linecap', 'stroke-width="13" stroke-linecap') + '</g>' +
   '<circle cx="120" cy="120" r="9" fill="#e3c2ef"/>' +
   '</svg>';
 })();

 // mittens — L28 Tandem Pairs: a pair, side by side
 SVG.mittens = (function () {
   function mitten(g) {
     return '<g transform="' + g + '">' +
       '<path d="M-34 30 L-34 -34 C-34 -58 -20 -72 0 -72 C20 -72 34 -58 34 -34 L34 -6 C46 -14 56 -8 56 4 C56 18 46 30 34 30 Z" fill="url(#base)" stroke="#8f1f16" stroke-width="4.5" stroke-linejoin="round"/>' +
       '<path d="M-34 30 L-34 -34 C-34 -58 -20 -72 0 -72 C20 -72 34 -58 34 -34 L34 -6 C46 -14 56 -8 56 4 C56 18 46 30 34 30 Z" fill="url(#shade)"/>' +
       '<rect x="-36" y="30" width="74" height="24" rx="8" fill="#f7ead0" stroke="#8f1f16" stroke-width="4"/>' +
       '<path d="M-36 42 L38 42" stroke="#e23b3b" stroke-width="4"/>' +
       '<path d="M-18 -44 l6 10 10 -13 8 12 9 -9" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.6"/></g>';
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#ff7a5c"/><stop offset="0.55" stop-color="#e23b3b"/><stop offset="1" stop-color="#c22e2e"/></linearGradient>' +
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
     '<stop offset="0.55" stop-color="#701209" stop-opacity="0"/><stop offset="1" stop-color="#701209" stop-opacity="0.28"/></linearGradient></defs>' +
   mitten('translate(74 118) rotate(-7)') +
   mitten('translate(168 118) scale(-1 1) rotate(-7)') +
   '<path d="M74 176 C96 196 144 196 166 176" fill="none" stroke="#f5b82e" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 10"/>' +
   '</svg>';
 })();

 // bat — L29 Mystery Vehicles: out at night
 SVG.bat = floorStd({
   d: 'M120 96 C128 78 142 68 154 72 C168 60 196 62 210 74 C202 84 200 92 202 100 C192 96 184 98 178 104 ' +
      'C180 112 180 118 182 124 C168 118 156 122 148 132 C138 144 130 150 120 150 C110 150 102 144 92 132 ' +
      'C84 122 72 118 58 124 C60 118 60 112 62 104 C56 98 48 96 38 100 C40 92 38 84 30 74 C44 62 72 60 86 72 ' +
      'C98 68 112 78 120 96 Z',
   c0: '#5a5470', c1: '#3d3650', c2: '#2b2438', outline: '#1d1830', shadeC: '#120e20', shadeOp: 0.25,
   hl: [104, 84, 22, 9, -14, 0.15],
   extra:
     '<path d="M106 76 L102 60 L114 70 Z" fill="#3d3650" stroke="#1d1830" stroke-width="3" stroke-linejoin="round"/>' +
     '<path d="M134 76 L138 60 L126 70 Z" fill="#3d3650" stroke="#1d1830" stroke-width="3" stroke-linejoin="round"/>' +
     '<circle cx="110" cy="102" r="4" fill="#ffd21f"/><circle cx="130" cy="102" r="4" fill="#ffd21f"/>' +
     '<path d="M114 116 L118 124 L122 116 L126 124" fill="none" stroke="#e8e2f2" stroke-width="3" stroke-linecap="round"/>'
 });

 // car — L30 Garages (Super): the toy car, front view
 SVG.car = floorStd({
   d: 'M36 196 L36 146 C36 134 42 128 54 124 L66 96 C70 84 80 78 94 78 L146 78 C160 78 170 84 174 96 ' +
      'L186 124 C198 128 204 134 204 146 L204 196 C204 204 198 208 190 208 L50 208 C42 208 36 204 36 196 Z',
   c0: '#ff8a6a', c1: '#e8572a', c2: '#cf3f1a', outline: '#8f2f14', shadeC: '#701c08',
   hl: [78, 140, 26, 10, -14, 0.18],
   extra:
     '<path d="M74 100 C78 92 86 88 96 88 L144 88 C154 88 162 92 166 100 L172 118 L68 118 Z" fill="#bfe6f2" stroke="#8f2f14" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M120 88 L120 118" stroke="#8f2f14" stroke-width="4"/>' +
     '<circle cx="60" cy="152" r="11" fill="#fff3b0" stroke="#8f2f14" stroke-width="4"/>' +
     '<circle cx="180" cy="152" r="11" fill="#fff3b0" stroke="#8f2f14" stroke-width="4"/>' +
     '<rect x="88" y="146" width="64" height="17" rx="8" fill="#8f2f14" opacity="0.55"/>' +
     '<rect x="52" y="182" width="136" height="12" rx="6" fill="#5a6b7d"/>' +
     '<path d="M44 116 L30 108 M196 116 L210 108" stroke="#8f2f14" stroke-width="7" stroke-linecap="round"/>'
 });

 // telescope — L34 Mystery Vehicles: look closer
 SVG.telescope =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#c39bf0"/><stop offset="0.55" stop-color="#9a5fd0"/><stop offset="1" stop-color="#7a3b8f"/></linearGradient></defs>' +
   '<g transform="rotate(-24 120 110)">' +
     '<path d="M28 84 L168 84 L176 106 L36 106 Z" fill="#5a6b7d" stroke="#33475c" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M44 88 L172 88 L168 102 L48 102 Z" fill="#7fd4e8"/>' +
     '<rect x="52" y="106" width="128" height="26" rx="6" fill="url(#base)" stroke="#4e2560" stroke-width="4.5"/>' +
     '<rect x="160" y="106" width="20" height="26" fill="#ffd21f" stroke="#4e2560" stroke-width="4"/>' +
     '<rect x="66" y="106" width="12" height="26" fill="#4e2560" opacity="0.35"/>' +
   '</g>' +
   '<path d="M104 128 L76 208 M128 132 L132 210 M118 130 L168 202" stroke="#39434f" stroke-width="9" stroke-linecap="round"/>' +
   '<circle cx="118" cy="128" r="10" fill="#5a6b7d" stroke="#33475c" stroke-width="3.5"/>' +
   '<g fill="#ffd21f"><path d="M196 36 l3 7.5 7.5 3 -7.5 3 -3 7.5 -3 -7.5 -7.5 -3 7.5 -3 Z"/><path d="M52 44 l2.4 6 6 2.4 -6 2.4 -2.4 6 -2.4 -6 -6 -2.4 6 -2.4 Z" opacity="0.8"/></g>' +
   '</svg>';

 // van — L35 Garages: the boxy one
 SVG.van =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.2" y2="1">' +
     '<stop offset="0" stop-color="#63d6ea"/><stop offset="0.55" stop-color="#27b3cf"/><stop offset="1" stop-color="#148bab"/></linearGradient>' +
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
     '<stop offset="0.55" stop-color="#06465f" stop-opacity="0"/><stop offset="1" stop-color="#06465f" stop-opacity="0.28"/></linearGradient></defs>' +
   '<path d="M26 168 L26 84 C26 76 30 72 38 72 L140 72 C152 72 160 78 168 90 L196 128 C208 134 214 142 214 152 L214 168 C214 173 210 176 205 176 L188 176 A22 22 0 0 0 144 176 L92 176 A22 22 0 0 0 48 176 L34 176 C29 176 26 173 26 168 Z" fill="url(#base)" stroke="#0b6a85" stroke-width="5" stroke-linejoin="round"/>' +
   '<path d="M26 168 L26 84 C26 76 30 72 38 72 L140 72 C152 72 160 78 168 90 L196 128 C208 134 214 142 214 152 L214 168 C214 173 210 176 205 176 L188 176 A22 22 0 0 0 144 176 L92 176 A22 22 0 0 0 48 176 L34 176 C29 176 26 173 26 168 Z" fill="url(#shade)"/>' +
   '<rect x="42" y="88" width="40" height="30" rx="5" fill="#eafafd" opacity="0.9"/>' +
   '<rect x="92" y="88" width="40" height="30" rx="5" fill="#eafafd" opacity="0.9"/>' +
   '<path d="M146 92 L164 92 C172 92 178 96 184 106 L194 124 L146 124 Z" fill="#eafafd"/>' +
   '<path d="M26 140 L214 140" stroke="#0b6a85" stroke-width="4" opacity="0.5"/>' +
   '<circle cx="70" cy="176" r="16" fill="#1d242e"/><circle cx="70" cy="176" r="7.5" fill="#9fb0c0"/>' +
   '<circle cx="166" cy="176" r="16" fill="#1d242e"/><circle cx="166" cy="176" r="7.5" fill="#9fb0c0"/>' +
   '</svg>';

 // barrier — L36 Barriers: the striped board
 SVG.barrier =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><clipPath id="bd"><rect x="26" y="86" width="188" height="42" rx="9"/></clipPath></defs>' +
   '<rect x="44" y="128" width="16" height="66" fill="#5a6b7d"/>' +
   '<rect x="180" y="128" width="16" height="66" fill="#5a6b7d"/>' +
   '<rect x="30" y="192" width="44" height="12" rx="5" fill="#39434f"/>' +
   '<rect x="166" y="192" width="44" height="12" rx="5" fill="#39434f"/>' +
   '<rect x="26" y="86" width="188" height="42" rx="9" fill="#f7ead0"/>' +
   '<g clip-path="url(#bd)"><path d="M20 128 L58 86 L84 86 L46 128 Z M86 128 L124 86 L150 86 L112 128 Z M152 128 L190 86 L216 86 L178 128 Z" fill="#e23b3b"/></g>' +
   '<rect x="26" y="86" width="188" height="42" rx="9" fill="none" stroke="#8f1f16" stroke-width="5"/>' +
   '<circle cx="120" cy="66" r="13" fill="#e23b3b" stroke="#8f1f16" stroke-width="4"/>' +
   '<circle cx="116" cy="62" r="4" fill="#ffffff" opacity="0.6"/>' +
   '<path d="M120 79 L120 86" stroke="#39434f" stroke-width="6"/>' +
   '</svg>';

 // truck — L33 Heavy Haul
 SVG.truck =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.2" y2="1">' +
     '<stop offset="0" stop-color="#7fb2d9"/><stop offset="0.55" stop-color="#4a86c2"/><stop offset="1" stop-color="#2f639c"/></linearGradient>' +
   '<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">' +
     '<stop offset="0.55" stop-color="#0d2f4d" stop-opacity="0"/><stop offset="1" stop-color="#0d2f4d" stop-opacity="0.28"/></linearGradient></defs>' +
   '<path d="M18 64 L128 64 L128 168 L18 168 Z" fill="#e8eff5" stroke="#5a6b7d" stroke-width="5" stroke-linejoin="round"/>' +
   '<path d="M18 150 L128 150 L128 168 L18 168 Z" fill="#c3d2de"/>' +
   '<path d="M128 108 L162 108 C172 108 180 113 186 124 L202 148 C210 152 214 158 214 164 L214 168 L128 168 Z" fill="url(#base)" stroke="#1e4a73" stroke-width="5" stroke-linejoin="round"/>' +
   '<path d="M128 108 L162 108 C172 108 180 113 186 124 L202 148 C210 152 214 158 214 164 L214 168 L128 168 Z" fill="url(#shade)"/>' +
   '<path d="M140 116 L160 116 C166 116 171 119 175 126 L184 140 L140 140 Z" fill="#bfe6f2"/>' +
   '<circle cx="52" cy="176" r="17" fill="#1d242e"/><circle cx="52" cy="176" r="8" fill="#9fb0c0"/>' +
   '<circle cx="104" cy="176" r="17" fill="#1d242e"/><circle cx="104" cy="176" r="8" fill="#9fb0c0"/>' +
   '<circle cx="178" cy="176" r="17" fill="#1d242e"/><circle cx="178" cy="176" r="8" fill="#9fb0c0"/>' +
   '<rect x="30" y="80" width="86" height="12" rx="5" fill="#ffd21f" opacity="0.9"/>' +
   '</svg>';

 // seagull — L37 Ferry Dock: first hint of the sea
 SVG.seagull =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<path d="M120 128 C90 92 52 78 22 92 C46 100 62 116 76 136 C60 130 46 134 34 144 C62 152 96 146 120 128 Z" fill="#eef3f7" stroke="#7c8a99" stroke-width="4.5" stroke-linejoin="round"/>' +
   '<path d="M120 128 C150 92 188 78 218 92 C194 100 178 116 164 136 C180 130 194 134 206 144 C178 152 144 146 120 128 Z" fill="#e8eff5" stroke="#7c8a99" stroke-width="4.5" stroke-linejoin="round"/>' +
   '<path d="M104 118 C104 104 110 94 120 94 C130 94 136 104 136 118 C136 136 130 150 120 150 C110 150 104 136 104 118 Z" fill="#ffffff" stroke="#7c8a99" stroke-width="4.5"/>' +
   '<circle cx="120" cy="86" r="13" fill="#ffffff" stroke="#7c8a99" stroke-width="4.5"/>' +
   '<path d="M131 84 L150 90 L131 96 Z" fill="#f2762e" stroke="#9a4a10" stroke-width="3" stroke-linejoin="round"/>' +
   '<circle cx="124" cy="84" r="2.8" fill="#2b3a4a"/>' +
   '<path d="M112 150 L106 168 M128 150 L134 168" stroke="#f2762e" stroke-width="5" stroke-linecap="round"/>' +
   '<path d="M52 200 q10 -9 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.75"/>' +
   '</svg>';

 // cherries — L38 Split Cars: two on one stem
 SVG.cherries =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><radialGradient id="ch1" cx="0.35" cy="0.3" r="0.9">' +
     '<stop offset="0" stop-color="#ff8a8a"/><stop offset="0.55" stop-color="#e23b3b"/><stop offset="1" stop-color="#b3242a"/></radialGradient>' +
   '<radialGradient id="ch2" cx="0.35" cy="0.3" r="0.9">' +
     '<stop offset="0" stop-color="#ff7a7a"/><stop offset="0.55" stop-color="#d92e35"/><stop offset="1" stop-color="#a31f26"/></radialGradient></defs>' +
   '<path d="M84 148 C88 96 108 62 142 44 M150 156 C148 108 146 76 142 44" fill="none" stroke="#4e7a2e" stroke-width="7" stroke-linecap="round"/>' +
   '<path d="M142 44 C158 26 184 22 202 32 C194 52 168 60 142 44 Z" fill="#57a85a" stroke="#35704a" stroke-width="4" stroke-linejoin="round"/>' +
   '<circle cx="142" cy="42" r="6" fill="#7c4f1a"/>' +
   '<circle cx="82" cy="164" r="42" fill="url(#ch1)" stroke="#7c1616" stroke-width="5"/>' +
   '<circle cx="156" cy="172" r="46" fill="url(#ch2)" stroke="#7c1616" stroke-width="5"/>' +
   '<ellipse cx="66" cy="146" rx="12" ry="8" transform="rotate(-28 66 146)" fill="#ffffff" opacity="0.5"/>' +
   '<ellipse cx="138" cy="152" rx="13" ry="9" transform="rotate(-28 138 152)" fill="#ffffff" opacity="0.5"/>' +
   '</svg>';

 // gate — L39 Second Gate: an arched garden gate
 SVG.gate =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#8a6844"/><stop offset="0.55" stop-color="#6e4f2a"/><stop offset="1" stop-color="#54390f"/></linearGradient></defs>' +
   '<rect x="34" y="66" width="17" height="140" rx="5" fill="url(#base)" stroke="#3d2a10" stroke-width="4"/>' +
   '<rect x="189" y="66" width="17" height="140" rx="5" fill="url(#base)" stroke="#3d2a10" stroke-width="4"/>' +
   '<circle cx="42" cy="58" r="10" fill="#54390f" stroke="#3d2a10" stroke-width="3.5"/>' +
   '<circle cx="198" cy="58" r="10" fill="#54390f" stroke="#3d2a10" stroke-width="3.5"/>' +
   '<path d="M51 92 C80 62 160 62 189 92 L189 206 L51 206 Z" fill="#7fb069" opacity="0.25"/>' +
   '<path d="M57 98 C82 72 158 72 183 98 L183 200 L57 200 Z" fill="none" stroke="#3d2a10" stroke-width="6"/>' +
   '<g stroke="#54390f" stroke-width="7"><path d="M78 84 L78 200 M99 74 L99 200 M120 70 L120 200 M141 74 L141 200 M162 84 L162 200"/></g>' +
   '<path d="M57 128 L183 128 M57 168 L183 168" stroke="#54390f" stroke-width="7"/>' +
   '<path d="M120 70 L120 200" stroke="#3d2a10" stroke-width="5"/>' +
   '<circle cx="112" cy="148" r="5" fill="#ffd21f" stroke="#3d2a10" stroke-width="2.5"/>' +
   '<circle cx="128" cy="148" r="5" fill="#ffd21f" stroke="#3d2a10" stroke-width="2.5"/>' +
   '</svg>';

 // bus — L40 Garages (Super): the game's own bus, front view
 SVG.bus = floorStd({
   d: floorRR(44, 40, 152, 168, 20),
   c0: '#ffe873', c1: '#ffd21f', c2: '#f0a818', outline: '#9a6a06', shadeC: '#8a5f06',
   hl: [76, 120, 26, 11, -18, 0.16],
   extra:
     '<path d="M60 62 L180 62 L180 108 L60 108 Z" fill="#bfe6f2" stroke="#9a6a06" stroke-width="4.5"/>' +
     '<path d="M120 62 L120 108" stroke="#9a6a06" stroke-width="4.5"/>' +
     '<rect x="86" y="46" width="68" height="13" rx="6" fill="#39434f"/>' +
     '<circle cx="74" cy="140" r="12" fill="#fff3b0" stroke="#9a6a06" stroke-width="4"/>' +
     '<circle cx="166" cy="140" r="12" fill="#fff3b0" stroke="#9a6a06" stroke-width="4"/>' +
     '<rect x="94" y="130" width="52" height="22" rx="6" fill="#9a6a06" opacity="0.4"/>' +
     '<rect x="60" y="176" width="120" height="13" rx="6" fill="#5a6b7d"/>' +
     '<path d="M44 84 L28 76 M196 84 L212 76" stroke="#9a6a06" stroke-width="7" stroke-linecap="round"/>' +
     '<circle cx="74" cy="122" r="4" fill="#e23b3b"/><circle cx="166" cy="122" r="4" fill="#e23b3b"/>'
 });

 // ================= Signal Yards / Splitworks (new) =================
 // lightbulb — L47 Tandem Lights
 SVG.lightbulb = floorStd({
   d: 'M120 30 C158 30 182 58 182 92 C182 114 170 128 160 142 C152 152 148 160 148 170 L92 170 ' +
      'C92 160 88 152 80 142 C70 128 58 114 58 92 C58 58 82 30 120 30 Z',
   c0: '#fff3b0', c1: '#ffd94d', c2: '#f5b82e', outline: '#9a6a06', shadeC: '#925c00', shadeOp: 0.22,
   hl: [92, 62, 22, 12, -24, 0.30],
   extra:
     '<path d="M96 178 L144 178 M96 192 L144 192" stroke="#7c8a99" stroke-width="9" stroke-linecap="round"/>' +
     '<path d="M106 204 L134 204" stroke="#5a6b7d" stroke-width="9" stroke-linecap="round"/>' +
     '<path d="M120 106 C112 94 112 82 120 72 C128 82 128 94 120 106 Z" fill="#ffffff" opacity="0.55"/>' +
     '<g stroke="#f5b82e" stroke-width="6" stroke-linecap="round"><path d="M34 62 L46 74 M206 62 L194 74 M120 8 L120 20" opacity="0.9"/></g>'
 });

 // gantry — L50 Locked Garage Gate: the Signal Yards sign itself
 SVG.gantry =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<rect x="34" y="66" width="14" height="140" fill="#5a6b7d"/>' +
   '<rect x="192" y="66" width="14" height="140" fill="#5a6b7d"/>' +
   '<path d="M34 206 L192 66 M206 206 L48 66" stroke="#5a6b7d" stroke-width="7"/>' +
   '<rect x="22" y="38" width="196" height="30" rx="7" fill="#39434f" stroke="#1d242e" stroke-width="5"/>' +
   '<path d="M30 38 L64 68 M76 38 L110 68 M122 38 L156 68 M168 38 L202 68" stroke="#9fb0c0" stroke-width="5"/>' +
   '<g><rect x="56" y="76" width="30" height="44" rx="7" fill="#2b333f" stroke="#1d242e" stroke-width="4"/>' +
   '<rect x="105" y="76" width="30" height="44" rx="7" fill="#2b333f" stroke="#1d242e" stroke-width="4"/>' +
   '<rect x="154" y="76" width="30" height="44" rx="7" fill="#2b333f" stroke="#1d242e" stroke-width="4"/></g>' +
   '<circle cx="71" cy="98" r="10" fill="#3ddc74"/><circle cx="120" cy="98" r="10" fill="#3ddc74"/><circle cx="169" cy="98" r="10" fill="#e23b3b"/>' +
   '<circle cx="67" cy="94" r="3.4" fill="#ffffff" opacity="0.6"/><circle cx="116" cy="94" r="3.4" fill="#ffffff" opacity="0.6"/><circle cx="165" cy="94" r="3.4" fill="#ffffff" opacity="0.6"/>' +
   '<path d="M71 76 L71 68 M120 76 L120 68 M169 76 L169 68" stroke="#1d242e" stroke-width="5"/>' +
   '</svg>';

 // chain — L67 Locked Split
 SVG.chain = (function () {
   function link(g, fill, outline) {
     return '<g transform="' + g + '"><rect x="-52" y="-24" width="104" height="48" rx="24" fill="none" stroke="' + outline + '" stroke-width="17"/>' +
       '<rect x="-52" y="-24" width="104" height="48" rx="24" fill="none" stroke="' + fill + '" stroke-width="10"/></g>';
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   link('translate(76 74) rotate(38)', '#aebfd0', '#4c5f73') +
   link('translate(124 122) rotate(-52)', '#c3d2de', '#4c5f73') +
   link('translate(168 168) rotate(38)', '#aebfd0', '#4c5f73') +
   '<path d="M52 44 A40 40 0 0 1 76 34" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" opacity="0.4"/>' +
   '</svg>';
 })();

 // spring — L68 Split Shift
 SVG.spring = (function () {
   let d = '';
   const x0 = 62, x1 = 178, y0 = 52, coils = 6, step = 150 / (coils * 2);
   d = 'M' + x0 + ' ' + y0;
   for (let i = 1; i <= coils * 2; i++) {
     const y = y0 + i * step, x = i % 2 ? x1 : x0;
     d += ' L' + x + ' ' + y.toFixed(1);
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<rect x="46" y="28" width="148" height="17" rx="7" fill="#5a6b7d"/>' +
   '<rect x="46" y="200" width="148" height="17" rx="7" fill="#5a6b7d"/>' +
   '<path d="' + d + '" fill="none" stroke="#4c5f73" stroke-width="17" stroke-linejoin="round" stroke-linecap="round" transform="translate(0 4)"/>' +
   '<path d="' + d + '" fill="none" stroke="#aebfd0" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"/>' +
   '</svg>';
 })();

 // crane — L69 Limo Parade: the works crane
 SVG.crane =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<g stroke="#b26a00" stroke-width="9"><path d="M66 214 L66 44 M66 44 L196 44 M66 44 L40 66"/></g>' +
   '<g stroke="#d98a00" stroke-width="5"><path d="M66 120 L120 44 M66 176 L150 44 M96 44 L66 90 M126 44 L66 140 M156 44 L66 190"/></g>' +
   '<rect x="30" y="38" width="26" height="22" rx="4" fill="#7c5410"/>' +
   '<rect x="182" y="36" width="22" height="18" rx="4" fill="#5a6b7d"/>' +
   '<path d="M168 44 L168 96" stroke="#39434f" stroke-width="5"/>' +
   '<path d="M168 96 C168 108 158 110 154 102" fill="none" stroke="#39434f" stroke-width="7" stroke-linecap="round"/>' +
   '<rect x="120" y="150" width="52" height="34" rx="5" fill="#e8572a" stroke="#8f2f14" stroke-width="4.5"/>' +
   '<path d="M168 130 L146 150" stroke="#39434f" stroke-width="4"/>' +
   '<rect x="46" y="210" width="176" height="11" rx="5" fill="#5a6b7d"/>' +
   '</svg>';

 // clamp — L87 Locked Split
 SVG.clamp =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#e3ebf2"/><stop offset="0.55" stop-color="#aebfd0"/><stop offset="1" stop-color="#8296ab"/></linearGradient></defs>' +
   '<path d="M158 40 C96 30 44 74 44 128 C44 176 82 208 128 212 L128 178 C102 174 84 154 84 128 C84 98 112 74 150 76 Z" fill="url(#base)" stroke="#4c5f73" stroke-width="5" stroke-linejoin="round"/>' +
   '<rect x="140" y="58" width="52" height="30" rx="8" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5"/>' +
   '<rect x="140" y="168" width="52" height="30" rx="8" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5"/>' +
   '<path d="M166 88 L166 132" stroke="#5a6b7d" stroke-width="13"/>' +
   '<path d="M166 96 L166 126" stroke="#8296ab" stroke-width="6"/>' +
   '<rect x="146" y="128" width="40" height="15" rx="7" fill="#39434f"/>' +
   '<path d="M88 66 A78 78 0 0 1 128 48" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.4"/>' +
   '</svg>';

 // piston — L88 Split Shift
 SVG.piston =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#e3ebf2"/><stop offset="0.55" stop-color="#aebfd0"/><stop offset="1" stop-color="#8296ab"/></linearGradient></defs>' +
   '<g transform="rotate(24 120 120)">' +
     '<rect x="76" y="30" width="88" height="76" rx="10" fill="url(#base)" stroke="#4c5f73" stroke-width="5"/>' +
     '<path d="M76 48 L164 48 M76 64 L164 64" stroke="#4c5f73" stroke-width="5" opacity="0.6"/>' +
     '<path d="M108 106 L96 168 A14 14 0 0 0 124 178 L144 116" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<circle cx="120" cy="152" r="13" fill="#5a6b7d" stroke="#33475c" stroke-width="4"/>' +
     '<circle cx="120" cy="152" r="5" fill="#d7dee6"/>' +
     '<rect x="88" y="196" width="64" height="20" rx="9" fill="url(#base)" stroke="#4c5f73" stroke-width="4.5"/>' +
     '<ellipse cx="96" cy="42" rx="18" ry="7" transform="rotate(-16 96 42)" fill="#ffffff" opacity="0.35"/>' +
   '</g></svg>';

 // anvil — L89 Limo Parade: heavy industry on parade
 SVG.anvil = floorStd({
   d: 'M28 84 L128 84 C158 84 188 76 208 58 C212 54 218 58 216 66 C210 92 186 108 152 112 L138 114 ' +
      'L138 138 C138 148 144 154 154 158 L168 164 L168 184 L72 184 L72 164 L86 158 C96 154 102 148 102 138 ' +
      'L102 114 L44 114 C34 114 28 106 28 96 Z',
   c0: '#8fa2b5', c1: '#5f7488', c2: '#42566b', outline: '#2b3d4f', shadeC: '#1d2c3d',
   hl: [70, 92, 26, 9, -10, 0.20],
   extra: '<rect x="60" y="184" width="120" height="13" rx="5" fill="#33475c"/>'
 });

 // beacon — L90 Splitworks Gate: the gate light
 SVG.beacon = floorStd({
   d: 'M74 150 C74 104 92 66 120 66 C148 66 166 104 166 150 Z',
   c0: '#ffb066', c1: '#f2762e', c2: '#d95d14', outline: '#9a4a10', shadeC: '#8a3a08',
   behind:
     '<g fill="#ffd21f" opacity="0.5"><path d="M30 66 L52 88 L40 96 L18 78 Z"/><path d="M210 66 L188 88 L200 96 L222 78 Z"/><path d="M112 14 L128 14 L126 40 L114 40 Z"/></g>',
   hl: [102, 92, 16, 22, -10, 0.30],
   extra:
     '<rect x="58" y="150" width="124" height="17" rx="7" fill="#39434f" stroke="#1d242e" stroke-width="4"/>' +
     '<rect x="76" y="167" width="88" height="34" rx="7" fill="#5a6b7d" stroke="#1d242e" stroke-width="4.5"/>' +
     '<circle cx="120" cy="184" r="7" fill="#3ddc74" stroke="#1d242e" stroke-width="3"/>'
 });

 // ================= Ferry Pier / Ferry Yards (new) =================
 // crab — L52 Locked Scatter
 SVG.crab = floorStd({
   d: floorSmoothClosed([[120, 84], [168, 92], [188, 122], [180, 158], [148, 176], [92, 176], [60, 158], [52, 122], [72, 92]]),
   c0: '#ff8a6a', c1: '#e8572a', c2: '#cf3f1a', outline: '#8f2f14', shadeC: '#701c08',
   hl: [92, 104, 26, 11, -20, 0.20],
   extra:
     '<path d="M64 96 C44 78 30 76 18 86 C28 92 30 100 26 110 C38 112 52 106 62 114 Z" fill="#e8572a" stroke="#8f2f14" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M176 96 C196 78 210 76 222 86 C212 92 210 100 214 110 C202 112 188 106 178 114 Z" fill="#e8572a" stroke="#8f2f14" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M58 158 L34 176 M62 168 L44 190 M178 158 L206 176 M178 168 L196 190" stroke="#8f2f14" stroke-width="8" stroke-linecap="round"/>' +
     '<path d="M104 84 L100 62 M136 84 L140 62" stroke="#8f2f14" stroke-width="6" stroke-linecap="round"/>' +
     '<circle cx="99" cy="58" r="9" fill="#ffffff" stroke="#8f2f14" stroke-width="3.5"/><circle cx="141" cy="58" r="9" fill="#ffffff" stroke="#8f2f14" stroke-width="3.5"/>' +
     '<circle cx="100" cy="59" r="4" fill="#2b1408"/><circle cx="140" cy="59" r="4" fill="#2b1408"/>' +
     '<path d="M104 148 Q120 158 136 148" fill="none" stroke="#701c08" stroke-width="4.5" stroke-linecap="round" opacity="0.6"/>'
 });

 // starfish — L53 Split Lights
 SVG.starfish = (function () {
   const pts = [];
   for (let i = 0; i < 10; i++) {
     const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 === 0 ? 88 : 40;
     pts.push(floorPolar(120, 122, r, a));
   }
   return floorStd({
     d: floorSmoothClosed(pts),
     c0: '#ffb066', c1: '#f59a3c', c2: '#e07f1e', outline: '#9a5a10', shadeC: '#8a4d08',
     hl: [104, 84, 20, 10, -18, 0.20],
     extra:
       '<g fill="#ffffff" opacity="0.4"><circle cx="120" cy="66" r="5"/><circle cx="120" cy="92" r="5.5"/><circle cx="120" cy="120" r="6"/>' +
       '<circle cx="84" cy="140" r="5"/><circle cx="156" cy="140" r="5"/><circle cx="66" cy="102" r="4.5"/><circle cx="174" cy="102" r="4.5"/><circle cx="100" cy="168" r="4.5"/><circle cx="140" cy="168" r="4.5"/></g>'
   });
 })();

 // seahorse — L72 Mystery Pier
 SVG.seahorse = floorStd({
   d: 'M150 36 C162 36 170 44 172 54 L186 48 C188 58 184 68 174 72 C178 88 176 106 166 120 ' +
      'C180 128 188 142 186 158 C184 182 164 198 140 196 C118 194 104 180 106 162 C107 148 118 140 128 142 ' +
      'C136 144 138 152 132 156 C124 161 116 154 118 144 C112 124 114 100 126 84 C118 74 118 58 128 48 ' +
      'C134 40 142 36 150 36 Z',
   c0: '#ffd98a', c1: '#f5a83c', c2: '#e07f1e', outline: '#9a5a10', shadeC: '#8a4d08',
   hl: [140, 66, 14, 9, -20, 0.22],
   extra:
     '<path d="M128 52 L118 34 L132 44 L138 28 L146 44 L158 32 L158 50 C148 42 138 44 128 52 Z" fill="#f2762e" stroke="#9a5a10" stroke-width="3.5" stroke-linejoin="round"/>' +
     '<path d="M124 92 C110 104 106 122 112 138 C122 128 124 108 124 92 Z" fill="#e07f1e" stroke="#9a5a10" stroke-width="3.5" stroke-linejoin="round"/>' +
     '<circle cx="152" cy="58" r="4.5" fill="#5d3f16"/>' +
     '<path d="M138 96 C148 100 154 108 156 118 M134 122 C144 126 150 134 152 144 M132 148 C140 152 146 158 148 166" fill="none" stroke="#9a5a10" stroke-width="4" stroke-linecap="round" opacity="0.55"/>'
 });

 // pelican — L73 Tandem Pier
 SVG.pelican = floorStd({
   d: floorSmoothClosed([[96, 108], [76, 140], [88, 178], [126, 192], [168, 178], [182, 140], [168, 112], [138, 100], [116, 100]]),
   c0: '#ffffff', c1: '#eef3f7', c2: '#ccd8e2', outline: '#7c8a99', shadeC: '#5a6b7d', shadeOp: 0.20,
   hl: [104, 122, 24, 11, -20, 0.22],
   extra:
     '<path d="M96 108 C76 88 74 62 90 48 C100 40 114 44 118 56 C121 66 116 76 108 84 L150 118 C138 128 116 124 102 116 Z" fill="#fdfdff" stroke="#7c8a99" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M118 56 L188 108 C196 114 192 124 182 124 L132 122 C118 110 112 84 118 56 Z" fill="#f5b82e" stroke="#9a6a06" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M126 118 C146 128 168 128 184 120 C170 134 142 136 126 118 Z" fill="#f2762e" opacity="0.85"/>' +
     '<circle cx="102" cy="60" r="4" fill="#2b3a4a"/>'
 });

 // turtle — L74 Heavy Haul: heavy shell, slow and steady
 SVG.turtle = floorStd({
   d: 'M44 138 C44 92 78 60 120 60 C162 60 196 92 196 138 C196 150 188 156 176 156 L64 156 C52 156 44 150 44 138 Z',
   c0: '#8fd45e', c1: '#57a83c', c2: '#3f8a2a', outline: '#256b1a', shadeC: '#1a5210',
   hl: [88, 84, 28, 11, -20, 0.20],
   extra:
     '<path d="M120 66 L146 92 L134 128 L106 128 L94 92 Z" fill="#6fc24e" stroke="#256b1a" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M94 92 L64 96 M146 92 L176 96 M106 128 L88 150 M134 128 L152 150" stroke="#256b1a" stroke-width="4" opacity="0.6"/>' +
     '<circle cx="204" cy="112" r="17" fill="#a8d88a" stroke="#256b1a" stroke-width="4.5"/>' +
     '<circle cx="209" cy="108" r="3" fill="#1a3d10"/>' +
     '<path d="M48 150 C34 156 28 168 32 180 L56 176 C60 164 56 154 48 150 Z" fill="#a8d88a" stroke="#256b1a" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M192 150 C206 156 212 168 208 180 L184 176 C180 164 184 154 192 150 Z" fill="#a8d88a" stroke="#256b1a" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M84 176 L96 160 L110 176 M130 176 L144 160 L156 176" fill="none" stroke="#256b1a" stroke-width="5" stroke-linecap="round"/>'
 });

 // shipwheel — L75 Pier Finale: the captain's wheel
 SVG.shipwheel = (function () {
   let spokes = '';
   for (let i = 0; i < 8; i++) {
     const a = i * Math.PI / 4;
     const p1 = floorPolar(120, 120, 30, a), p2 = floorPolar(120, 120, 104, a);
     spokes += '<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + '" stroke="#7c4f1a" stroke-width="11" stroke-linecap="round"/>' +
       '<circle cx="' + p2[0].toFixed(1) + '" cy="' + p2[1].toFixed(1) + '" r="8" fill="#a87408" stroke="#7c4f1a" stroke-width="3.5"/>';
   }
   const D = floorCirc(120, 120, 78) + ' ' + floorCirc(120, 120, 58);
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#d99a4e"/><stop offset="0.55" stop-color="#b57e35"/><stop offset="1" stop-color="#96621f"/></linearGradient></defs>' +
   spokes +
   '<path fill-rule="evenodd" d="' + D + '" fill="url(#base)" stroke="#7c4f1a" stroke-width="5"/>' +
   '<circle cx="120" cy="120" r="21" fill="url(#base)" stroke="#7c4f1a" stroke-width="5"/>' +
   '<circle cx="120" cy="120" r="8" fill="#7c4f1a"/>' +
   '<path d="M58 66 A78 78 0 0 1 92 46" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.3"/>' +
   '</svg>';
 })();

 // buoy — L91 Ferry Dock: the channel marker
 SVG.buoy = floorStd({
   d: 'M84 196 L96 92 L144 92 L156 196 Z',
   c0: '#ff7a5c', c1: '#e23b3b', c2: '#c22e2e', outline: '#8f1f16', shadeC: '#701209',
   inside: '<rect x="0" y="126" width="240" height="26" fill="#ffffff" opacity="0.92"/>',
   hl: [106, 108, 12, 8, -12, 0.20],
   extra:
     '<rect x="104" y="66" width="32" height="28" rx="5" fill="#39434f" stroke="#1d242e" stroke-width="4"/>' +
     '<circle cx="120" cy="52" r="13" fill="#e23b3b" stroke="#8f1f16" stroke-width="4"/>' +
     '<circle cx="116" cy="48" r="4" fill="#ffffff" opacity="0.6"/>' +
     '<path d="M120 66 L120 92" stroke="#1d242e" stroke-width="6"/>' +
     '<path d="M52 214 q10 -9 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'
 });

 // jellyfish — L92 Mystery Pier
 SVG.jellyfish = floorStd({
   d: 'M48 116 C48 66 80 36 120 36 C160 36 192 66 192 116 C192 126 184 130 174 126 C164 122 158 124 150 130 ' +
      'C142 124 134 122 126 128 C118 122 110 122 102 128 C94 122 86 124 78 129 C68 124 58 128 52 126 C48 124 48 121 48 116 Z',
   c0: '#ffb3cd', c1: '#f28bb4', c2: '#dd6a9c', outline: '#a83e6b', shadeC: '#8a2c54', shadeOp: 0.24,
   hl: [90, 62, 26, 12, -22, 0.28],
   extra:
     '<path d="M78 130 C72 152 84 166 78 188 M104 132 C100 154 110 168 104 192 M130 132 C134 154 124 168 132 190 M156 130 C162 150 150 164 158 186" fill="none" stroke="#dd6a9c" stroke-width="9" stroke-linecap="round"/>' +
     '<path d="M92 130 C90 144 96 152 93 166 M146 130 C148 144 142 152 146 166" fill="none" stroke="#f28bb4" stroke-width="6" stroke-linecap="round"/>' +
     '<circle cx="96" cy="86" r="7" fill="#ffffff" opacity="0.4"/><circle cx="140" cy="76" r="9" fill="#ffffff" opacity="0.35"/><circle cx="122" cy="100" r="5.5" fill="#ffffff" opacity="0.4"/>'
 });

 // seal — L93 Tandem Pier
 SVG.seal = floorStd({
   d: floorSmoothClosed([[52, 150], [64, 108], [104, 82], [150, 84], [178, 108], [186, 140], [204, 128], [212, 138], [200, 162], [176, 168], [140, 178], [92, 176], [62, 166]]),
   c0: '#b8c9d9', c1: '#8fa8bd', c2: '#6d8aa3', outline: '#42566b', shadeC: '#2b3d4f',
   hl: [96, 102, 26, 11, -20, 0.22],
   extra:
     '<circle cx="88" cy="112" r="5" fill="#1d2c3d"/><circle cx="86" cy="110" r="1.8" fill="#ffffff"/>' +
     '<ellipse cx="70" cy="126" rx="6" ry="4" fill="#42566b"/>' +
     '<path d="M58 138 L40 134 M58 146 L42 148 M60 130 L46 122" stroke="#42566b" stroke-width="3" stroke-linecap="round" opacity="0.7"/>' +
     '<path d="M120 158 C130 148 144 146 154 152 C146 162 132 164 120 158 Z" fill="#6d8aa3" stroke="#42566b" stroke-width="3.5" stroke-linejoin="round"/>' +
     '<circle cx="150" cy="96" r="6" fill="#ffffff" opacity="0.3"/>'
 });

 // submarine — L94 Heavy Haul: the heavy one, underwater
 SVG.submarine = floorStd({
   d: 'M28 124 C28 100 52 84 92 84 L156 84 C188 84 212 102 212 124 C212 146 188 164 156 164 L92 164 C52 164 28 148 28 124 Z',
   c0: '#ffe873', c1: '#ffd21f', c2: '#f0a818', outline: '#9a6a06', shadeC: '#8a5f06',
   hl: [76, 104, 28, 10, -8, 0.20],
   extra:
     '<path d="M104 84 L108 58 L152 58 L158 84 Z" fill="#f0a818" stroke="#9a6a06" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M130 58 L130 40 L146 40" fill="none" stroke="#9a6a06" stroke-width="6" stroke-linecap="round"/>' +
     '<rect x="116" y="66" width="10" height="10" rx="2" fill="#7fd4e8"/><rect x="134" y="66" width="10" height="10" rx="2" fill="#7fd4e8"/>' +
     '<g fill="#7fd4e8" stroke="#9a6a06" stroke-width="3.5"><circle cx="76" cy="124" r="11"/><circle cx="112" cy="124" r="11"/><circle cx="148" cy="124" r="11"/></g>' +
     '<path d="M30 108 L12 92 M30 140 L12 156" stroke="#9a6a06" stroke-width="8" stroke-linecap="round"/>' +
     '<path d="M64 190 q9 -8 18 0 t18 0 t18 0 t18 0 t18 0 t18 0" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.7"/>' +
     '<circle cx="188" cy="66" r="5" fill="#bfe6f2" opacity="0.8"/><circle cx="202" cy="50" r="3.6" fill="#bfe6f2" opacity="0.7"/>'
 });

 // wave — L95 Pier Finale: the big one
 SVG.wave = floorStd({
   d: 'M28 196 C24 140 44 92 84 66 C118 44 158 46 182 70 C196 84 200 100 194 112 C188 100 178 92 166 90 ' +
      'C176 104 178 118 172 130 C162 112 146 102 128 104 C146 116 154 132 152 148 C138 132 118 126 100 132 ' +
      'C112 144 116 158 110 170 C96 152 74 146 58 156 C70 168 74 182 68 196 Z',
   c0: '#7fd4f2', c1: '#2a9fd8', c2: '#1673b8', outline: '#0d4d7a', shadeC: '#083a5e',
   hl: [84, 84, 24, 11, -22, 0.22],
   extra:
     '<g fill="#ffffff"><circle cx="180" cy="66" r="8"/><circle cx="196" cy="80" r="6"/><circle cx="164" cy="54" r="6.5"/><circle cx="146" cy="62" r="5"/></g>' +
     '<path d="M44 196 L196 196" stroke="#0d4d7d" stroke-width="0" fill="none"/>' +
     '<g fill="#ffffff" opacity="0.85"><circle cx="66" cy="188" r="5"/><circle cx="96" cy="192" r="4"/><circle cx="150" cy="190" r="5"/><circle cx="180" cy="186" r="4"/></g>'
 });

 // ================= Harbor Market / Market (new) =================
 // croissant — L61 Market Morning
 SVG.croissant = floorStd({
   d: floorSmoothClosed([[120, 66], [158, 74], [188, 100], [196, 134], [180, 158], [166, 138], [150, 160], [120, 170], [90, 160], [74, 138], [60, 158], [44, 134], [52, 100], [82, 74]]),
   c0: '#f2cd8a', c1: '#e0aa5e', c2: '#c98f3f', outline: '#8a5a1e', shadeC: '#7c4f1a',
   hl: [96, 92, 26, 11, -20, 0.20],
   extra:
     '<path d="M84 84 C78 108 80 132 90 152 M120 72 C114 102 114 134 122 160 M156 84 C162 108 160 132 150 152" fill="none" stroke="#a87408" stroke-width="5" stroke-linecap="round" opacity="0.55"/>'
 });

 // shoppingbag — L62 Tour Group
 SVG.shoppingbag = floorStd({
   d: 'M58 84 L182 84 L190 196 C190 204 184 208 176 208 L64 208 C56 208 50 204 50 196 Z',
   c0: '#7fd4a8', c1: '#3db87c', c2: '#2a9463', outline: '#17603d', shadeC: '#0d4530',
   hl: [84, 116, 24, 12, -18, 0.18],
   extra:
     '<path d="M88 84 C88 52 152 52 152 84" fill="none" stroke="#17603d" stroke-width="10" stroke-linecap="round"/>' +
     '<path d="M58 108 L182 108" stroke="#17603d" stroke-width="4" opacity="0.4"/>' +
     '<path d="M120 126 L129 144 L148 148 L133 160 L137 178 L120 168 L103 178 L107 160 L92 148 L111 144 Z" fill="#ffd21f" stroke="#9a6a06" stroke-width="3" stroke-linejoin="round"/>'
 });

 // strawberry — L63 Paint Party
 SVG.strawberry = floorStd({
   d: 'M120 84 C150 66 186 84 188 116 C190 152 156 190 120 206 C84 190 50 152 52 116 C54 84 90 66 120 84 Z',
   c0: '#ff7a7a', c1: '#e83a3a', c2: '#c22424', outline: '#8f1616', shadeC: '#701010',
   hl: [88, 104, 22, 11, -22, 0.22],
   extra:
     '<path d="M120 82 C104 62 78 56 58 66 C72 80 96 86 120 82 C144 86 168 80 182 66 C162 56 136 62 120 82 Z" fill="#3d9e4d" stroke="#256b1a" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M120 78 C120 64 126 54 136 48" fill="none" stroke="#256b1a" stroke-width="6" stroke-linecap="round"/>' +
     '<g fill="#ffe9c9" opacity="0.9"><ellipse cx="88" cy="116" rx="3.4" ry="5.4"/><ellipse cx="120" cy="108" rx="3.4" ry="5.4"/><ellipse cx="152" cy="116" rx="3.4" ry="5.4"/><ellipse cx="102" cy="146" rx="3.4" ry="5.4"/><ellipse cx="138" cy="146" rx="3.4" ry="5.4"/><ellipse cx="120" cy="172" rx="3.4" ry="5.4"/></g>'
 });

 // sausages — L64 Chain Lane: a chain of links, literally
 SVG.sausages = (function () {
   function link(g) {
     return '<g transform="' + g + '"><rect x="-46" y="-21" width="92" height="42" rx="21" fill="url(#base)" stroke="#8f2f14" stroke-width="4.5"/>' +
       '<ellipse cx="-24" cy="-8" rx="13" ry="6" transform="rotate(-18 -24 -8)" fill="#ffffff" opacity="0.3"/></g>';
   }
   return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><linearGradient id="base" x1="0" y1="0" x2="0.3" y2="1">' +
     '<stop offset="0" stop-color="#e88a5e"/><stop offset="0.55" stop-color="#cf6a35"/><stop offset="1" stop-color="#b34f1e"/></linearGradient></defs>' +
   '<path d="M40 66 C80 40 160 40 200 74 C214 120 190 168 140 186 C100 200 52 186 38 150" fill="none" stroke="#8f2f14" stroke-width="4" stroke-dasharray="3 9" opacity="0.0"/>' +
   link('translate(66 62) rotate(24)') +
   link('translate(128 48) rotate(-6)') +
   link('translate(182 76) rotate(38)') +
   link('translate(178 134) rotate(96)') +
   link('translate(120 162) rotate(172)') +
   link('translate(60 140) rotate(112)') +
   '</svg>';
 })();

 // cart — L65 Market Rush: full speed
 SVG.cart =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<path d="M18 62 L44 62 L58 148 L188 148 L202 84 L52 84" fill="none" stroke="#4c5f73" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>' +
   '<g stroke="#8296ab" stroke-width="5"><path d="M66 100 L194 100 M72 122 L190 122 M84 84 L76 148 M120 84 L118 148 M156 84 L162 148"/></g>' +
   '<g fill="#f7ead0" stroke="#b57e35" stroke-width="3.5"><rect x="76" y="44" width="40" height="30" rx="6" transform="rotate(-8 96 59)"/><circle cx="146" cy="56" r="19"/></g>' +
   '<circle cx="146" cy="56" r="19" fill="#f2543a" stroke="#8f1f16" stroke-width="3.5"/>' +
   '<path d="M58 148 L54 168 L186 168" fill="none" stroke="#4c5f73" stroke-width="7" stroke-linecap="round"/>' +
   '<circle cx="82" cy="192" r="14" fill="#39434f"/><circle cx="82" cy="192" r="6" fill="#9fb0c0"/>' +
   '<circle cx="168" cy="192" r="14" fill="#39434f"/><circle cx="168" cy="192" r="6" fill="#9fb0c0"/>' +
   '<path d="M206 108 L226 104 M202 128 L220 128" stroke="#f5b82e" stroke-width="6" stroke-linecap="round"/>' +
   '</svg>';

 // lemon — L81 Market Morning
 SVG.lemon = floorStd({
   d: floorSmoothClosed([[52, 120], [66, 84], [104, 56], [148, 54], [178, 78], [190, 112], [178, 152], [144, 180], [100, 184], [66, 162], [52, 132]]),
   c0: '#fff3b0', c1: '#ffe14d', c2: '#f5c81e', outline: '#a8842e', shadeC: '#8a6a1e', shadeOp: 0.20,
   hl: [92, 88, 28, 12, -22, 0.25],
   extra:
     '<circle cx="56" cy="118" r="7" fill="#f5c81e" stroke="#a8842e" stroke-width="3.5"/>' +
     '<circle cx="186" cy="112" r="7" fill="#f5c81e" stroke="#a8842e" stroke-width="3.5"/>' +
     '<path d="M84 84 C96 72 116 66 134 70" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.5"/>'
 });

 // watermelon — L82 Tour Group: one big slice for the group
 SVG.watermelon = floorStd({
   d: 'M32 84 L208 84 C208 146 170 196 120 196 C70 196 32 146 32 84 Z',
   c0: '#57b84e', c1: '#3d9e3a', c2: '#2a7d28', outline: '#1d5c1a', shadeC: '#14400f',
   inside:
     '<path d="M48 88 L192 88 C192 138 160 178 120 178 C80 178 48 138 48 88 Z" fill="#f7ead0"/>' +
     '<path d="M58 90 L182 90 C182 132 156 166 120 166 C84 166 58 132 58 90 Z" fill="#f2543a"/>',
   hl: [80, 130, 22, 10, -16, 0.15],
   extra:
     '<g fill="#2b2b26"><ellipse cx="92" cy="116" rx="4" ry="6.4"/><ellipse cx="120" cy="108" rx="4" ry="6.4"/><ellipse cx="148" cy="116" rx="4" ry="6.4"/><ellipse cx="106" cy="140" rx="4" ry="6.4"/><ellipse cx="134" cy="140" rx="4" ry="6.4"/><ellipse cx="120" cy="156" rx="4" ry="6.4"/></g>' +
     '<path d="M32 84 L208 84" stroke="#1d5c1a" stroke-width="5" stroke-linecap="round"/>'
 });

 // peach — L83 Paint Party
 SVG.peach = floorStd({
   d: 'M120 62 C136 50 168 58 182 84 C196 110 192 148 172 172 C156 192 136 200 120 194 C104 200 84 192 68 172 ' +
      'C48 148 44 110 58 84 C72 58 104 50 120 62 Z',
   c0: '#ffc49a', c1: '#ff9a66', c2: '#f2762e', outline: '#a34a10', shadeC: '#8a3a08',
   hl: [88, 92, 26, 12, -22, 0.22],
   extra:
     '<path d="M120 66 C112 100 112 150 122 190" fill="none" stroke="#d95d14" stroke-width="5" stroke-linecap="round" opacity="0.6"/>' +
     '<path d="M122 58 C124 44 132 34 144 30" fill="none" stroke="#7c4f1a" stroke-width="6" stroke-linecap="round"/>' +
     '<ellipse cx="156" cy="42" rx="15" ry="8" transform="rotate(-26 156 42)" fill="#57a85a" stroke="#35704a" stroke-width="3.5"/>' +
     '<circle cx="82" cy="120" r="16" fill="#ff8a7a" opacity="0.45"/>'
 });

 // corn — L84 Chain Lane
 SVG.corn = floorStd({
   d: floorRR(88, 34, 64, 150, 30),
   c0: '#ffe873', c1: '#ffd21f', c2: '#f0a818', outline: '#9a6a06', shadeC: '#8a5f06',
   inside:
     '<g stroke="#d99a26" stroke-width="3.5" opacity="0.7"><path d="M104 40 L104 178 M120 34 L120 184 M136 40 L136 178 M90 66 L150 66 M90 92 L150 92 M90 118 L150 118 M90 144 L150 144"/></g>',
   hl: [104, 66, 12, 26, -6, 0.20],
   extra:
     '<path d="M92 150 C70 168 62 192 68 214 C88 206 98 184 96 162 Z" fill="#57a85a" stroke="#35704a" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M148 150 C170 168 178 192 172 214 C152 206 142 184 144 162 Z" fill="#57a85a" stroke="#35704a" stroke-width="4" stroke-linejoin="round"/>'
 });

 // stall — L85 Market Rush (Finale): the market stall itself
 SVG.stall =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<defs><clipPath id="aw"><path d="M28 58 L212 58 L196 104 C186 94 174 94 164 104 C154 94 142 94 132 104 C122 94 110 94 100 104 C90 94 78 94 68 104 C58 94 46 94 36 104 Z"/></clipPath></defs>' +
   '<rect x="44" y="104" width="13" height="96" fill="#8a5a2e"/>' +
   '<rect x="183" y="104" width="13" height="96" fill="#8a5a2e"/>' +
   '<path d="M28 58 L212 58 L196 104 C186 94 174 94 164 104 C154 94 142 94 132 104 C122 94 110 94 100 104 C90 94 78 94 68 104 C58 94 46 94 36 104 Z" fill="#f7ead0"/>' +
   '<g clip-path="url(#aw)"><g fill="#e23b3b"><rect x="52" y="52" width="24" height="58"/><rect x="100" y="52" width="24" height="58"/><rect x="148" y="52" width="24" height="58"/><rect x="196" y="52" width="20" height="58"/></g></g>' +
   '<path d="M28 58 L212 58 L196 104 C186 94 174 94 164 104 C154 94 142 94 132 104 C122 94 110 94 100 104 C90 94 78 94 68 104 C58 94 46 94 36 104 Z" fill="none" stroke="#8f1f16" stroke-width="4.5" stroke-linejoin="round"/>' +
   '<rect x="36" y="156" width="168" height="16" rx="5" fill="#b57e35" stroke="#7c4f1a" stroke-width="4"/>' +
   '<rect x="36" y="172" width="168" height="30" rx="5" fill="#96621f" stroke="#7c4f1a" stroke-width="4"/>' +
   '<g><circle cx="70" cy="140" r="13" fill="#f2543a" stroke="#8f1f16" stroke-width="3.5"/><circle cx="98" cy="142" r="12" fill="#f59a3c" stroke="#9a5a10" stroke-width="3.5"/><circle cx="124" cy="140" r="13" fill="#e23b3b" stroke="#8f1f16" stroke-width="3.5"/><circle cx="152" cy="142" r="12" fill="#a8cc4e" stroke="#4e7a2e" stroke-width="3.5"/><circle cx="178" cy="140" r="12" fill="#f5b82e" stroke="#9a6a06" stroke-width="3.5"/></g>' +
   '</svg>';

 // ================= Grand Terminus / Old Town (new) =================
 // suitcase — L59 Heavy Split Barriers: terminus luggage
 SVG.suitcase = floorStd({
   d: floorRR(44, 66, 152, 138, 14),
   c0: '#d98a4e', c1: '#b56a35', c2: '#96621f', outline: '#66400f', shadeC: '#54330a',
   hl: [76, 92, 28, 11, -18, 0.18],
   extra:
     '<path d="M92 66 L92 46 C92 36 100 30 120 30 C140 30 148 36 148 46 L148 66" fill="none" stroke="#66400f" stroke-width="10" stroke-linecap="round"/>' +
     '<rect x="66" y="66" width="13" height="138" fill="#7c4f1a" opacity="0.65"/>' +
     '<rect x="161" y="66" width="13" height="138" fill="#7c4f1a" opacity="0.65"/>' +
     '<rect x="44" y="122" width="152" height="10" fill="#66400f" opacity="0.4"/>' +
     '<circle cx="128" cy="160" r="14" fill="#4a86c2" stroke="#ffffff" stroke-width="3.5"/>' +
     '<rect x="150" y="88" width="26" height="18" rx="4" fill="#e23b3b" transform="rotate(12 163 97)"/>' +
     '<circle cx="112" cy="94" r="4" fill="#66400f"/><circle cx="128" cy="94" r="4" fill="#66400f"/>'
 });

 // map — L78 Scattered Streets: the street map, unfolded
 SVG.map =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<path d="M36 56 L84 40 L120 56 L156 40 L204 56 L204 184 L156 168 L120 184 L84 168 L36 184 Z" fill="#f7f0d8" stroke="#8a7a4a" stroke-width="5" stroke-linejoin="round"/>' +
   '<path d="M84 40 L84 168 M120 56 L120 184 M156 40 L156 168" stroke="#c9b98a" stroke-width="4"/>' +
   '<g stroke="#a8cc4e" stroke-width="9" opacity="0.55"><path d="M36 92 L204 76 M36 140 L204 150"/></g>' +
   '<g stroke="#f2cd8a" stroke-width="8" opacity="0.8"><path d="M60 184 L96 56 M140 178 L168 46"/></g>' +
   '<path d="M56 156 C84 128 104 138 122 112 C136 92 152 88 176 78" fill="none" stroke="#e23b3b" stroke-width="5" stroke-dasharray="10 8" stroke-linecap="round"/>' +
   '<path d="M176 78 C176 62 164 54 156 54 C146 54 138 62 138 72 C138 86 156 100 156 100 C156 100 176 88 176 78 Z" fill="#e23b3b" stroke="#8f1f16" stroke-width="3.5" stroke-linejoin="round" transform="translate(20 -2)"/>' +
   '<circle cx="176" cy="72" r="5.5" fill="#ffffff"/>' +
   '<circle cx="56" cy="156" r="7" fill="#4a86c2" stroke="#1e4a73" stroke-width="3.5"/>' +
   '</svg>';

 // fountain — L80 Old Town Gate: the town square fountain
 SVG.fountain =
   '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 240 240">' +
   '<path d="M120 22 C126 34 126 44 120 54 C114 44 114 34 120 22 Z" fill="#7fd4e8" stroke="#2a7d9c" stroke-width="3.5" stroke-linejoin="round"/>' +
   '<path d="M84 66 C96 50 108 44 120 44 C132 44 144 50 156 66" fill="none" stroke="#7fd4e8" stroke-width="6" stroke-linecap="round"/>' +
   '<path d="M66 96 C84 74 100 68 120 68 C140 68 156 74 174 96" fill="none" stroke="#7fd4e8" stroke-width="6" stroke-linecap="round" opacity="0.75"/>' +
   '<path d="M84 108 L156 108 L148 128 L92 128 Z" fill="#aebfd0" stroke="#5a6b7d" stroke-width="4.5" stroke-linejoin="round"/>' +
   '<rect x="112" y="128" width="16" height="26" fill="#8296ab" stroke="#5a6b7d" stroke-width="3.5"/>' +
   '<path d="M40 178 C40 158 62 148 84 154 L156 154 C178 148 200 158 200 178 C200 194 164 204 120 204 C76 204 40 194 40 178 Z" fill="#aebfd0" stroke="#5a6b7d" stroke-width="5" stroke-linejoin="round"/>' +
   '<ellipse cx="120" cy="176" rx="66" ry="13" fill="#7fd4e8"/>' +
   '<path d="M66 170 C84 162 100 166 120 166" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.5"/>' +
   '<g fill="#bfe6f2"><circle cx="96" cy="86" r="4"/><circle cx="144" cy="86" r="4"/><circle cx="78" cy="112" r="3.6"/><circle cx="162" cy="112" r="3.6"/></g>' +
   '</svg>';

 // scarf — L96 Lost & Found: someone lost it
 // attempt 2: a flat wavy band with two hanging tails and fringe
 // (attempt 1's stroked blob read as a mask, not a scarf)
 SVG.scarf = floorStd({
   d: 'M30 92 C58 70 94 68 122 84 C148 99 178 100 210 82 L215 112 C184 132 150 130 120 114 ' +
      'C94 100 64 100 36 120 Z',
   c0: '#b07fd4', c1: '#7a3b8f', c2: '#5d2a6e', outline: '#3c1c4d', shadeC: '#2a1240',
   hl: [80, 84, 26, 10, -14, 0.20],
   extra:
     '<path d="M186 102 L214 106 L208 172 L178 166 Z" fill="url(#base)" stroke="#3c1c4d" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M40 106 L68 112 L62 168 L36 160 Z" fill="url(#base)" stroke="#3c1c4d" stroke-width="4.5" stroke-linejoin="round"/>' +
     '<path d="M84 80 L90 106 M130 94 L136 118 M172 92 L176 114" stroke="#f5b82e" stroke-width="6" stroke-linecap="round" opacity="0.85"/>' +
     '<g stroke="#f5b82e" stroke-width="5" stroke-linecap="round"><path d="M184 168 L182 186 M196 170 L196 188 M206 172 L208 188 M42 162 L40 180 M52 164 L52 184"/></g>'
 });

 // boomerang — L97 Smooth Turns: it always comes back
 // attempt 2: two tapered arms with a real elbow kink (attempt 1's
 // over-smoothed blob read as a heart)
 SVG.boomerang = floorStd({
   d: 'M28 62 L106 100 Q120 107 134 100 L212 62 Q222 58 218 74 L208 106 Q205 118 192 122 ' +
      'L138 142 Q120 148 102 142 L48 122 Q35 118 32 106 L22 74 Q18 58 28 62 Z',
   c0: '#f2cd8a', c1: '#e0aa5e', c2: '#c98f3f', outline: '#8a5a1e', shadeC: '#7c4f1a',
   hl: [76, 82, 22, 9, -18, 0.20],
   extra:
     '<path d="M52 82 L62 108" stroke="#e23b3b" stroke-width="7" stroke-linecap="round" opacity="0.85"/>' +
     '<path d="M188 82 L178 108" stroke="#4a86c2" stroke-width="7" stroke-linecap="round" opacity="0.85"/>' +
     '<circle cx="120" cy="122" r="5.5" fill="#8a5a1e" opacity="0.6"/>'
 });

 // postbox — L98 Scattered Streets
 SVG.postbox = floorStd({
   d: 'M62 206 L62 96 C62 62 86 40 120 40 C154 40 178 62 178 96 L178 206 Z',
   c0: '#ff7a5c', c1: '#e23b3b', c2: '#c22e2e', outline: '#8f1f16', shadeC: '#701209',
   hl: [88, 76, 22, 12, -22, 0.20],
   extra:
     '<rect x="82" y="86" width="76" height="15" rx="7.5" fill="#5a2015"/>' +
     '<rect x="82" y="86" width="76" height="7" rx="3.5" fill="#2b1408"/>' +
     '<path d="M120 40 L120 30" stroke="#8f1f16" stroke-width="7" stroke-linecap="round"/>' +
     '<path d="M120 30 L146 36 L120 44 Z" fill="#ffd21f" stroke="#9a6a06" stroke-width="3" stroke-linejoin="round"/>' +
     '<rect x="86" y="126" width="68" height="40" rx="6" fill="#f7ead0" opacity="0.28"/>' +
     '<path d="M52 206 L188 206" stroke="#701209" stroke-width="7" stroke-linecap="round"/>'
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
 market:['bread','mushroom','pear'],
 signal:['gear'],
 ferry:['anchor','lighthouse','fishpair','whale','ferry'],
 terminus:['crown','key','pretzel','bicycle','moviecamera'],
 general:['eiffeltower','pyramid','windmill','rocket','donut','star','penguin','elephant']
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

// Per-level UNIQUE overrides (unique-per-level program, J, Dec 28, 2026):
// batch 1 claims levels 1-100. A claimed subject belongs to exactly one
// level game-wide, so every claimed key is retired from FLOOR_POOLS above
// and pool-drawn levels can never show it. Later batches append here.
const FLOOR_UNIQUE={1:'sun',2:'kite',3:'balloon',4:'pinwheel',5:'magnifier',6:'house',7:'ghost',8:'steeringwheel',9:'trafficcone',10:'toolbox',11:'scissors',12:'limo',13:'ufo',14:'puzzle',15:'oilcan',16:'owl',17:'padlock',18:'zipper',19:'camera',20:'tire',21:'moon',22:'compass',23:'footprints',24:'peapod',25:'fuelpump',26:'paintpalette',27:'spiral',28:'mittens',29:'bat',30:'car',31:'trafficlight',32:'cat',33:'truck',34:'telescope',35:'van',36:'barrier',37:'seagull',38:'cherries',39:'gate',40:'bus',41:'apple',42:'cheese',43:'carrot',44:'grapes',45:'honeypot',46:'train',47:'lightbulb',48:'magnet',49:'hammer',50:'gantry',51:'sailboat',52:'crab',53:'starfish',54:'octopus',55:'shell',56:'teacup',57:'tophat',58:'lamppost',59:'suitcase',60:'clock',61:'croissant',62:'shoppingbag',63:'strawberry',64:'sausages',65:'cart',66:'wrench',67:'chain',68:'spring',69:'crane',70:'lightning',71:'lifebuoy',72:'seahorse',73:'pelican',74:'turtle',75:'shipwheel',76:'umbrella',77:'icecream',78:'map',79:'clapperboard',80:'fountain',81:'lemon',82:'watermelon',83:'peach',84:'corn',85:'stall',86:'hardhat',87:'clamp',88:'piston',89:'anvil',90:'beacon',91:'buoy',92:'jellyfish',93:'seal',94:'submarine',95:'wave',96:'scarf',97:'boomerang',98:'postbox',99:'guitar',100:'torii'};
function floorFinalKey(n){
 if(FLOOR_FINAL[n])return FLOOR_FINAL[n];
 const u=FLOOR_UNIQUE[n];if(u&&FLOOR_SUBJECTS[u]){FLOOR_FINAL[n]=u;return u;}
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
