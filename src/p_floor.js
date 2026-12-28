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

 // ================= UNIQUE BATCH 2 (levels 101-200, new subjects) =================
 // Scripted transform of unique/subjects-batch2.js (helper names renamed
 // to the game's floor-prefixed ones); evaluated strings byte-identical
 // to the canonical art module (equivalence harness in the PR).
 // ================= BATCH 2 SUBJECTS =================
 // ---- Market 3: bakery & breakfast ----
 // milkbottle — L101 Market Morning
 SVG.milkbottle = floorStd({
   d: 'M92 206 L92 112 Q92 88 106 76 L108 54 L132 54 L134 76 Q148 88 148 112 L148 206 Q148 212 142 212 L98 212 Q92 212 92 206 Z',
   c0: '#ffffff', c1: '#f4ecd8', c2: '#d9cdb2', outline: '#8a7a52', shadeC: '#8a7a52',
   inside: '<rect x="92" y="146" width="56" height="26" fill="#e2574c" opacity="0.85"/>' +
     '<rect x="92" y="120" width="56" height="8" fill="#bfe6f2" opacity="0.5"/>',
   extra: '<path d="' + floorRR(102, 30, 36, 26, 7) + '" fill="#e23b2a" stroke="#8f1f16" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M106 43 L134 43" stroke="#ffb3a3" stroke-width="4" stroke-linecap="round"/>'
 });

 // jamjar — L103 Paint Party
 SVG.jamjar = floorStd({
   d: floorRR(76, 84, 88, 122, 20),
   c0: '#f06a8a', c1: '#c21847', c2: '#8e0f33', outline: '#5f0a22', shadeC: '#4a0819',
   inside: '<circle cx="102" cy="140" r="13" fill="#e2486b" opacity="0.8"/><circle cx="134" cy="164" r="15" fill="#e2486b" opacity="0.7"/>' +
     '<circle cx="98" cy="178" r="10" fill="#d12a55" opacity="0.8"/><circle cx="140" cy="112" r="9" fill="#e2486b" opacity="0.6"/>',
   extra: '<path d="' + floorRR(68, 54, 104, 32, 10) + '" fill="#f2b234" stroke="#8a5f10" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M84 58 L84 82 M104 58 L104 82 M124 58 L124 82 M144 58 L144 82" stroke="#fff3d6" stroke-width="5" opacity="0.65"/>'
 });

 // eggcarton — L104 Chain Lane
 SVG.eggcarton = floorStd({
   d: 'M50 110 L190 110 L178 188 Q176 204 160 204 L80 204 Q64 204 62 188 Z',
   c0: '#e8c48e', c1: '#c99a58', c2: '#a97a3e', outline: '#6e4c1e', shadeC: '#6e4c1e',
   behind: '<path d="M54 110 L64 56 Q66 44 78 44 L162 44 Q174 44 176 56 L186 110 Z" fill="#d9b57e" stroke="#6e4c1e" stroke-width="5" stroke-linejoin="round"/>' +
     '<ellipse cx="78" cy="106" rx="15" ry="20" fill="#fff6da" stroke="#a98a54" stroke-width="4"/>' +
     '<ellipse cx="109" cy="102" rx="15" ry="20" fill="#ffeec4" stroke="#a98a54" stroke-width="4"/>' +
     '<ellipse cx="140" cy="102" rx="15" ry="20" fill="#fff6da" stroke="#a98a54" stroke-width="4"/>' +
     '<ellipse cx="168" cy="106" rx="14" ry="19" fill="#ffeec4" stroke="#a98a54" stroke-width="4"/>',
   inside: '<path d="M56 148 L184 148" stroke="#6e4c1e" stroke-width="4" opacity="0.45"/>' +
     '<path d="M62 176 L178 176" stroke="#6e4c1e" stroke-width="4" opacity="0.3"/>'
 });

 // cupcake — L105 Market Rush (finale)
 SVG.cupcake = floorStd({
   d: 'M64 134 C54 102 78 82 96 74 C96 50 110 34 120 34 C130 34 144 50 144 74 C162 82 186 102 176 134 C160 146 140 138 120 143 C100 138 80 146 64 134 Z',
   c0: '#ffd7e8', c1: '#ff8fb8', c2: '#e2578a', outline: '#93355c', shadeC: '#93355c',
   behind: '<path d="M78 128 L162 128 L150 204 Q149 214 139 214 L101 214 Q91 214 90 204 Z" fill="#e8a33d" stroke="#8a5a10" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M96 136 L100 206 M112 136 L114 208 M128 136 L126 208 M144 136 L140 206" stroke="#b97a1e" stroke-width="4" opacity="0.7"/>',
   inside: '<path d="M84 96 Q104 78 128 92 M96 66 Q112 54 130 64" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.55"/>',
   extra: '<circle cx="120" cy="30" r="14" fill="#e23b3b" stroke="#8e1420" stroke-width="5"/>' +
     '<path d="M124 18 Q134 4 146 6" fill="none" stroke="#3fae5a" stroke-width="5" stroke-linecap="round"/>' +
     '<circle cx="114" cy="25" r="4" fill="#ffb3a3"/>'
 });

 // ---- Splitworks 3: hand tools ----
 // screwdriver — L106 Split Cars
 SVG.screwdriver = floorStd({
   d: floorRR(94, 112, 52, 100, 22),
   c0: '#ff9a7a', c1: '#e84b32', c2: '#b92c17', outline: '#6e1508', shadeC: '#6e1508',
   behind: '<path d="M112 116 L112 40 L128 40 L128 116 Z" fill="#c3ccd4" stroke="#5d6a74" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M113 40 L127 40 L125 16 L115 16 Z" fill="#9fb0bc" stroke="#5d6a74" stroke-width="5" stroke-linejoin="round"/>',
   inside: '<path d="M108 128 L108 196 M132 128 L132 196" stroke="#6e1508" stroke-width="5" opacity="0.4" stroke-linecap="round"/>'
 });

 // pliers — L107 Locked Split
 SVG.pliers = floorStd({
   d: floorSmoothClosed([[108, 26], [128, 28], [132, 82], [144, 96], [174, 186], [164, 206], [140, 198], [121, 134], [103, 198], [86, 206], [70, 190], [96, 98], [99, 80], [95, 42]]),
   c0: '#d7e0e6', c1: '#9fb0bc', c2: '#71808d', outline: '#3d4a54', shadeC: '#2c3944',
   inside: '<path d="M138 118 L162 186 M102 118 L78 186" stroke="#e84b32" stroke-width="13" opacity="0.75" stroke-linecap="round"/>' +
     '<path d="M104 44 L124 44 M103 58 L126 58" stroke="#3d4a54" stroke-width="4" opacity="0.6"/>',
   extra: '<circle cx="120" cy="102" r="11" fill="#5d6e7a" stroke="#2c3944" stroke-width="4"/><circle cx="120" cy="102" r="4" fill="#2c3944"/>'
 });

 // saw — L108 Split Shift
 SVG.saw = floorStd({
   d: 'M26 74 L166 74 L166 148 L40 156 Q26 156 26 142 Z',
   c0: '#eef3f6', c1: '#b9c6cf', c2: '#8fa1ad', outline: '#4c5c66', shadeC: '#4c5c66',
   inside: '<path d="M34 138 L160 132" stroke="#4c5c66" stroke-width="5" stroke-dasharray="6 5" opacity="0.75"/>' +
     '<path d="M34 88 L158 88" stroke="#4c5c66" stroke-width="3" opacity="0.35"/>',
   extra: '<path d="M162 62 L204 62 Q218 62 218 76 L218 140 Q218 160 198 160 L176 160 Q162 160 162 146 Z" fill="#d99a4e" stroke="#7a4a16" stroke-width="5" stroke-linejoin="round"/>' +
     '<ellipse cx="188" cy="112" rx="13" ry="24" fill="#8a5a20" opacity="0.55"/>'
 });

 // drill — L109 Limo Parade
 SVG.drill = floorStd({
   d: 'M40 86 Q40 64 60 64 L148 64 Q168 64 170 84 L172 96 L196 100 L196 118 L170 121 Q168 134 154 135 L133 137 L137 194 Q138 210 122 210 L93 210 Q78 210 79 194 L84 141 L59 139 Q40 137 40 117 Z',
   c0: '#57e6c9', c1: '#17b898', c2: '#0d8567', outline: '#06503d', shadeC: '#06503d',
   inside: '<path d="M56 84 L56 120 M68 84 L68 121 M80 84 L80 122" stroke="#06503d" stroke-width="5" opacity="0.45" stroke-linecap="round"/>' +
     '<rect x="96" y="86" width="34" height="20" rx="5" fill="#06503d" opacity="0.35"/>',
   extra: '<path d="M170 97 L204 101 Q212 102 212 109 Q212 116 204 117 L170 121 Z" fill="#9fb0bc" stroke="#4c5c66" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="' + floorRR(74, 206, 68, 18, 6) + '" fill="#37424a" stroke="#1d262d" stroke-width="4"/>'
 });

 // ---- Ferry Pier 3: sea creatures & shore ----
 // dolphin — L111 Ferry Dock
 SVG.dolphin = floorStd({
   d: floorSmoothClosed([[16, 127], [46, 97], [72, 72], [100, 58], [115, 35], [131, 56], [168, 72], [201, 65], [207, 84], [197, 95], [211, 112], [178, 107], [150, 125], [140, 153], [152, 173], [128, 158], [108, 139], [66, 145], [36, 139]]),
   c0: '#bfe0f7', c1: '#5b9bd5', c2: '#3574ad', outline: '#1d4e79', shadeC: '#1d4e79',
   inside: '<path d="M44 132 Q100 150 172 118" fill="none" stroke="#ffffff" stroke-width="7" opacity="0.4" stroke-linecap="round"/>',
   extra: '<circle cx="54" cy="117" r="5" fill="#123c5e"/>' +
     '<path d="M20 130 Q34 134 48 130" fill="none" stroke="#1d4e79" stroke-width="3.5" opacity="0.6"/>'
 });

 // treasurechest — L112 Mystery Pier
 SVG.treasurechest = floorStd({
   d: 'M56 202 L56 124 Q56 58 120 58 Q184 58 184 124 L184 202 Q184 212 174 212 L66 212 Q56 212 56 202 Z',
   c0: '#d99e57', c1: '#a5662c', c2: '#7d4a1a', outline: '#4c2c0c', shadeC: '#4c2c0c',
   inside: '<rect x="86" y="60" width="15" height="150" fill="#f2b234" opacity="0.9"/>' +
     '<rect x="139" y="60" width="15" height="150" fill="#f2b234" opacity="0.9"/>' +
     '<path d="M56 126 L184 126" stroke="#4c2c0c" stroke-width="5" opacity="0.7"/>',
   extra: '<path d="' + floorRR(104, 112, 32, 38, 7) + '" fill="#f2b234" stroke="#8a5f10" stroke-width="5"/>' +
     '<circle cx="120" cy="126" r="6" fill="#4c2c0c"/><path d="M117 130 L123 130 L125 142 L115 142 Z" fill="#4c2c0c"/>'
 });

 // flippers — L113 Tandem Pier
 SVG.flippers = floorStd({
   d: 'M62 62 Q62 42 82 42 Q102 42 102 62 L109 148 Q112 198 82 202 Q52 198 55 148 Z',
   c0: '#ffe873', c1: '#ffd21f', c2: '#f0a818', outline: '#9a6a06', shadeC: '#9a6a06',
   inside: '<path d="M82 84 L82 178 M68 92 L70 168 M96 92 L94 168" stroke="#9a6a06" stroke-width="4" opacity="0.45" stroke-linecap="round"/>',
   extra: '<path d="M134 70 Q134 50 154 50 Q174 50 174 70 L181 152 Q184 200 154 204 Q124 200 127 152 Z" fill="#2ec4b6" stroke="#14706a" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M154 92 L154 180 M140 100 L142 172 M168 100 L166 172" stroke="#14706a" stroke-width="4" opacity="0.55" stroke-linecap="round"/>' +
     '<ellipse cx="82" cy="64" rx="13" ry="9" fill="#9a6a06" opacity="0.5"/><ellipse cx="154" cy="72" rx="13" ry="9" fill="#14706a" opacity="0.5"/>'
 });

 // tugboat — L114 Heavy Haul
 SVG.tugboat = floorStd({
   d: 'M34 146 L206 146 L190 194 Q187 206 174 206 L66 206 Q53 206 50 194 Z',
   c0: '#ff9a7a', c1: '#e84b32', c2: '#b92c17', outline: '#6e1508', shadeC: '#6e1508',
   behind: '<path d="' + floorRR(86, 100, 54, 50, 6) + '" fill="#f4f6f7" stroke="#5d6e7a" stroke-width="5"/>' +
     '<path d="' + floorRR(146, 70, 28, 46, 5) + '" fill="#37424a" stroke="#1d262d" stroke-width="5"/>' +
     '<rect x="146" y="70" width="28" height="12" fill="#e23b2a"/>' +
     '<rect x="98" y="112" width="30" height="20" rx="4" fill="#bfe6f2"/>',
   inside: '<circle cx="76" cy="172" r="8" fill="#fff6da"/><circle cx="108" cy="172" r="8" fill="#fff6da"/><circle cx="140" cy="172" r="8" fill="#fff6da"/><circle cx="168" cy="172" r="8" fill="#fff6da"/>',
   extra: '<path d="M30 218 Q52 208 74 218 Q96 228 118 218 Q140 208 162 218 Q184 228 206 218" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'
 });

 // tallship — L115 Pier Finale
 SVG.tallship = floorStd({
   d: 'M42 166 L198 166 L182 202 Q178 212 166 212 L74 212 Q62 212 58 202 Z',
   c0: '#c98a6a', c1: '#a56644', c2: '#7d4a2a', outline: '#4c2c12', shadeC: '#4c2c12',
   behind: '<path d="M100 34 L100 168 M150 54 L150 168" stroke="#7a4a16" stroke-width="7" stroke-linecap="round"/>' +
     '<path d="M100 40 Q150 88 100 144 Z" fill="#fdf6e0" stroke="#a68d54" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M100 40 Q52 84 100 144 Z" fill="#f3e5c0" stroke="#a68d54" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M150 60 Q192 98 150 148 Z" fill="#fdf6e0" stroke="#a68d54" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M150 60 Q112 94 150 148 Z" fill="#f3e5c0" stroke="#a68d54" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M56 164 L98 116 L98 164 Z" fill="#fdf6e0" stroke="#a68d54" stroke-width="4" stroke-linejoin="round"/>',
   inside: '<path d="M52 182 L188 182" stroke="#4c2c12" stroke-width="4" opacity="0.5"/>',
   extra: '<path d="M100 34 L122 41 L100 49 Z" fill="#e23b2a"/>' +
     '<circle cx="88" cy="194" r="5" fill="#ffd94d"/><circle cx="120" cy="194" r="5" fill="#ffd94d"/><circle cx="152" cy="194" r="5" fill="#ffd94d"/>'
 });

 // ---- Old Town 3: lost property ----
 // envelope — L116 Lost & Found
 SVG.envelope = floorStd({
   d: floorRR(42, 64, 156, 110, 10),
   c0: '#fffdf4', c1: '#f7efdb', c2: '#e3d3ac', outline: '#8a7a52', shadeC: '#8a7a52',
   inside: '<path d="M46 68 L120 130 L194 68" fill="none" stroke="#8a7a52" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M46 170 L104 116 M194 170 L136 116" fill="none" stroke="#8a7a52" stroke-width="4" opacity="0.5"/>',
   extra: '<path d="' + floorRR(158, 76, 28, 34, 3) + '" fill="#7ab8f5" stroke="#3a629e" stroke-width="4" stroke-dasharray="5 4"/>'
 });

 // hourglass — L117 Smooth Turns
 SVG.hourglass = floorStd({
   d: 'M58 38 L182 38 L182 56 L141 107 Q134 118 141 129 L182 180 L182 202 L58 202 L58 180 L99 129 Q106 118 99 107 L58 56 Z',
   c0: '#e0aa5e', c1: '#b97a2e', c2: '#8f5a1c', outline: '#5d3a0e', shadeC: '#5d3a0e',
   inside: '<path d="M86 62 Q120 68 154 62 L129 104 Q120 110 111 104 Z" fill="#ffe9a8" opacity="0.95"/>' +
     '<path d="M94 176 Q120 152 146 176 L146 182 L94 182 Z" fill="#ffe9a8" opacity="0.95"/>' +
     '<path d="M120 112 L120 158" stroke="#ffe9a8" stroke-width="4" stroke-linecap="round"/>'
 });

 // phonebooth — L118 Scattered Streets
 SVG.phonebooth = floorStd({
   d: floorRR(70, 28, 100, 184, 9),
   c0: '#ff8a75', c1: '#e23b2a', c2: '#b02113', outline: '#5f0f08', shadeC: '#5f0f08',
   inside: '<rect x="82" y="42" width="76" height="24" rx="4" fill="#fff6da" opacity="0.95"/>' +
     '<rect x="84" y="78" width="20" height="30" fill="#bfe6f2" opacity="0.9"/><rect x="110" y="78" width="20" height="30" fill="#bfe6f2" opacity="0.9"/><rect x="136" y="78" width="20" height="30" fill="#bfe6f2" opacity="0.9"/>' +
     '<rect x="84" y="114" width="20" height="30" fill="#bfe6f2" opacity="0.9"/><rect x="110" y="114" width="20" height="30" fill="#bfe6f2" opacity="0.9"/><rect x="136" y="114" width="20" height="30" fill="#bfe6f2" opacity="0.9"/>' +
     '<rect x="84" y="152" width="72" height="46" rx="4" fill="#b02113" opacity="0.55"/>',
   extra: '<circle cx="148" cy="172" r="4.5" fill="#ffd94d"/>'
 });

 // gramophone — L119 Bonus Breather
 SVG.gramophone = floorStd({
   d: floorRR(64, 156, 112, 54, 8),
   c0: '#d99e57', c1: '#a5662c', c2: '#7d4a1a', outline: '#4c2c0c', shadeC: '#4c2c0c',
   behind: '<path d="M126 160 C112 132 100 114 90 98" fill="none" stroke="#c98f1d" stroke-width="14" stroke-linecap="round"/>' +
     '<ellipse cx="82" cy="68" rx="47" ry="53" transform="rotate(-16 82 68)" fill="#f2b234" stroke="#8a5f10" stroke-width="5"/>' +
     '<ellipse cx="78" cy="64" rx="30" ry="37" transform="rotate(-16 78 64)" fill="#a86e12"/>' +
     '<ellipse cx="74" cy="58" rx="19" ry="24" transform="rotate(-16 74 58)" fill="#7c5410"/>',
   inside: '<rect x="80" y="168" width="80" height="30" rx="5" fill="#4c2c0c" opacity="0.3"/>',
   extra: '<ellipse cx="120" cy="156" rx="36" ry="8" fill="#2b2b30" stroke="#101014" stroke-width="3"/>' +
     '<circle cx="120" cy="155" r="4" fill="#f2b234"/>' +
     '<path d="M182 172 L196 172 M196 165 L196 179" stroke="#4c2c0c" stroke-width="5" stroke-linecap="round"/>'
 });

 // ---- Market 4: drinks & deli ----
 // coffee — L121 Market Morning
 SVG.coffee = floorStd({
   d: 'M62 90 L178 90 L170 166 Q168 184 150 184 L90 184 Q72 184 70 166 Z',
   c0: '#ffffff', c1: '#f4ecd8', c2: '#d9cdb2', outline: '#8a7a52', shadeC: '#8a7a52',
   behind: '<ellipse cx="120" cy="198" rx="78" ry="13" fill="#e3d3ac" stroke="#8a7a52" stroke-width="4"/>',
   inside: '<ellipse cx="120" cy="93" rx="55" ry="10" fill="#7a4a21"/>' +
     '<ellipse cx="104" cy="91" rx="18" ry="4" fill="#a5713d" opacity="0.8"/>',
   extra: '<path d="M176 102 Q208 106 206 128 Q204 152 168 154 L166 138 Q188 136 188 128 Q188 118 174 116 Z" fill="#f4ecd8" stroke="#8a7a52" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M100 66 Q92 50 100 36 M128 66 Q120 50 128 36" fill="none" stroke="#b9c6cf" stroke-width="5" stroke-linecap="round" opacity="0.75"/>'
 });

 // teapot — L122 Tour Group
 SVG.teapot = floorStd({
   d: 'M120 64 C160 64 190 94 190 130 C190 166 158 190 120 190 C82 190 50 166 50 130 C50 94 80 64 120 64 Z',
   c0: '#ffc48e', c1: '#f07f2e', c2: '#c25a12', outline: '#6e3408', shadeC: '#6e3408',
   behind: '<path d="M60 102 C38 96 26 82 28 60 C40 66 54 68 62 78 C68 86 68 96 60 102 Z" ' + floorPart('#6e3408') + '/>',
   inside: '<path d="M62 148 Q120 162 178 148" fill="none" stroke="#6e3408" stroke-width="4" opacity="0.4"/>',
   extra: '<path d="M178 102 C200 96 210 110 206 128 C202 146 186 152 174 148 L176 134 C186 136 192 132 192 126 C192 118 186 114 176 116 Z" ' + floorPart('#6e3408') + '/>' +
     '<path d="M94 66 Q120 48 146 66" fill="none" stroke="#6e3408" stroke-width="6" stroke-linecap="round"/>' +
     '<circle cx="120" cy="52" r="9" fill="#c25a12" stroke="#6e3408" stroke-width="4"/>'
 });

 // blueberries — L123 Paint Party
 SVG.blueberries = floorStd({
   d: floorSmoothClosed([[120, 50], [160, 62], [184, 94], [180, 136], [152, 170], [114, 184], [76, 168], [54, 130], [62, 88], [90, 58]]),
   c0: '#a9c2f5', c1: '#5b7fd9', c2: '#3a5cb8', outline: '#22386e', shadeC: '#22386e',
   inside: '<circle cx="97" cy="97" r="21" fill="#6f97e8" stroke="#2c4a8a" stroke-width="3.5"/>' +
     '<circle cx="141" cy="89" r="19" fill="#7ba2ec" stroke="#2c4a8a" stroke-width="3.5"/>' +
     '<circle cx="163" cy="126" r="20" fill="#6f97e8" stroke="#2c4a8a" stroke-width="3.5"/>' +
     '<circle cx="119" cy="130" r="22" fill="#7ba2ec" stroke="#2c4a8a" stroke-width="3.5"/>' +
     '<circle cx="84" cy="138" r="18" fill="#6f97e8" stroke="#2c4a8a" stroke-width="3.5"/>' +
     '<circle cx="141" cy="162" r="17" fill="#6f97e8" stroke="#2c4a8a" stroke-width="3.5"/>' +
     '<circle cx="97" cy="97" r="4" fill="#22386e"/><circle cx="119" cy="130" r="4.5" fill="#22386e"/><circle cx="163" cy="126" r="4" fill="#22386e"/>',
   extra: '<path d="M118 52 Q128 24 158 20 Q160 46 132 56 Q122 58 118 52 Z" fill="#3fae5a" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>'
 });

 // butter — L124 Chain Lane
 SVG.butter = floorStd({
   d: 'M68 142 L68 96 L148 76 Q162 73 162 88 L162 142 Z',
   c0: '#fff6c0', c1: '#ffe873', c2: '#f7cf3f', outline: '#9a7a10', shadeC: '#c99700',
   behind: '<ellipse cx="118" cy="156" rx="86" ry="14" fill="#c3ccd4" stroke="#5d6e7a" stroke-width="4"/>',
   inside: '<path d="M68 96 L148 76 L162 88 L84 108 Z" fill="#fffbe0" opacity="0.65"/>',
   extra: '<path d="M162 94 L188 102 Q192 104 192 110 L192 140 Q192 148 184 147 L162 142 Z" fill="#ffec8a" stroke="#9a7a10" stroke-width="5" stroke-linejoin="round"/>'
 });

 // cake — L125 Market Rush (finale)
 SVG.cake = floorStd({
   d: floorRR(56, 94, 128, 98, 10),
   c0: '#ffd7e8', c1: '#ff9ec4', c2: '#e26a9c', outline: '#8e2f56', shadeC: '#8e2f56',
   inside: '<rect x="56" y="124" width="128" height="15" fill="#ffffff" opacity="0.85"/>' +
     '<rect x="56" y="156" width="128" height="14" fill="#7a4a21" opacity="0.85"/>' +
     '<path d="M56 100 Q72 116 88 100 Q104 116 120 100 Q136 116 152 100 Q168 116 184 100 L184 94 L56 94 Z" fill="#ffffff" opacity="0.9"/>',
   extra: '<rect x="82" y="64" width="8" height="30" fill="#7ab8f5"/><rect x="116" y="60" width="8" height="34" fill="#ffd21f"/><rect x="150" y="64" width="8" height="30" fill="#3ddc74"/>' +
     '<ellipse cx="86" cy="56" rx="5" ry="9" fill="#ff9417"/><ellipse cx="120" cy="52" rx="5" ry="9" fill="#ff9417"/><ellipse cx="154" cy="56" rx="5" ry="9" fill="#ff9417"/>' +
     '<circle cx="76" cy="106" r="7" fill="#e23b3b"/><circle cx="120" cy="110" r="7" fill="#e23b3b"/><circle cx="164" cy="106" r="7" fill="#e23b3b"/>'
 });

 // ---- Splitworks 4: heavy machines ----
 // forklift — L126 Split Cars
 SVG.forklift = floorStd({
   d: 'M34 168 L34 106 Q34 94 46 94 L116 94 Q128 94 130 106 L134 126 L168 126 L168 168 Z',
   c0: '#ffc48e', c1: '#f07f2e', c2: '#c25a12', outline: '#6e3408', shadeC: '#6e3408',
   behind: '<rect x="188" y="48" width="13" height="128" fill="#37424a"/>' +
     '<path d="M188 176 L228 176 L228 186 L182 186 Z" fill="#37424a"/>',
   inside: '<path d="M82 102 L116 102 L122 124 L82 124 Z" fill="#bfe6f2" opacity="0.95"/>' +
     '<path d="M48 132 L126 132" stroke="#6e3408" stroke-width="4" opacity="0.45"/>',
   extra: '<circle cx="64" cy="172" r="21" fill="#2b2b30" stroke="#101014" stroke-width="4"/><circle cx="64" cy="172" r="8" fill="#9fb0bc"/>' +
     '<circle cx="140" cy="172" r="21" fill="#2b2b30" stroke="#101014" stroke-width="4"/><circle cx="140" cy="172" r="8" fill="#9fb0bc"/>' +
     '<path d="M128 96 L188 52" stroke="#6e3408" stroke-width="6" stroke-linecap="round" opacity="0.8"/>'
 });

 // mixer — L127 Locked Split (cement mixer)
 SVG.mixer = floorStd({
   d: 'M72 62 Q120 38 168 62 L152 148 Q120 170 88 148 Z',
   c0: '#ffe873', c1: '#ffd21f', c2: '#f0a818', outline: '#9a6a06', shadeC: '#9a6a06',
   inside: '<path d="M76 92 Q120 74 164 92 M82 122 Q120 104 158 122" fill="none" stroke="#9a6a06" stroke-width="5" opacity="0.55"/>',
   extra: '<ellipse cx="120" cy="58" rx="34" ry="10" fill="#b97a1e" stroke="#7c5410" stroke-width="4"/>' +
     '<path d="M84 152 L62 202 M156 152 L178 202" stroke="#4c5c66" stroke-width="8" stroke-linecap="round"/>' +
     '<path d="' + floorRR(44, 198, 152, 13, 6) + '" fill="#4c5c66"/>' +
     '<path d="M64 96 L38 118 L52 128 L72 112 Z" fill="#9fb0bc" stroke="#5d6e7a" stroke-width="4" stroke-linejoin="round"/>'
 });

 // excavator — L128 Split Shift
 SVG.excavator = floorStd({
   d: floorRR(48, 116, 88, 44, 9),
   c0: '#ffe873', c1: '#ffd21f', c2: '#e8a90c', outline: '#8a6204', shadeC: '#8a6204',
   behind: '<path d="M128 122 L186 62" stroke="#e8a90c" stroke-width="17" stroke-linecap="round"/>' +
     '<path d="M186 62 L208 112" stroke="#e8a90c" stroke-width="14" stroke-linecap="round"/>' +
     '<path d="M196 108 Q224 112 220 136 Q216 154 196 150 Q186 130 196 108 Z" fill="#5d6e7a" stroke="#37424a" stroke-width="4"/>',
   inside: '<path d="M88 122 L122 122 L126 148 L88 148 Z" fill="#bfe6f2" opacity="0.95"/>',
   extra: '<path d="' + floorRR(36, 156, 128, 28, 14) + '" fill="#37424a" stroke="#1d262d" stroke-width="4"/>' +
     '<circle cx="62" cy="170" r="6" fill="#9fb0bc"/><circle cx="88" cy="170" r="6" fill="#9fb0bc"/><circle cx="114" cy="170" r="6" fill="#9fb0bc"/><circle cx="140" cy="170" r="6" fill="#9fb0bc"/>'
 });

 // roller — L129 Limo Parade (road roller)
 SVG.roller = floorStd({
   d: floorCirc(82, 142, 54),
   c0: '#e8eef2', c1: '#aebcc6', c2: '#8296a3', outline: '#46545f', shadeC: '#46545f',
   behind: '<path d="' + floorRR(118, 92, 88, 56, 8) + '" fill="#f07f2e" stroke="#6e3408" stroke-width="5"/>' +
     '<path d="M132 92 L132 62 M196 92 L196 62 M126 62 L202 62" stroke="#6e3408" stroke-width="6" stroke-linecap="round" fill="none"/>' +
     '<rect x="140" y="104" width="34" height="26" rx="4" fill="#bfe6f2"/>',
   inside: '<circle cx="82" cy="142" r="36" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.5"/>',
   extra: '<circle cx="82" cy="142" r="13" fill="#5d6e7a" stroke="#37424a" stroke-width="4"/>' +
     '<circle cx="182" cy="168" r="23" fill="#2b2b30" stroke="#101014" stroke-width="4"/><circle cx="182" cy="168" r="9" fill="#9fb0bc"/>'
 });

 // semaphore — L130 Splitworks Gate
 SVG.semaphore = floorStd({
   d: floorRR(111, 58, 18, 156, 7),
   c0: '#aebcc6', c1: '#5d6e7a', c2: '#3d4a54', outline: '#232e35', shadeC: '#141c22',
   inside: '<path d="M115 84 L125 84 M115 116 L125 116 M115 148 L125 148 M115 180 L125 180" stroke="#232e35" stroke-width="4" opacity="0.6"/>',
   extra: '<path d="M124 68 L208 50 L208 72 L124 92 Z" fill="#e23b2a" stroke="#7c1408" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M158 61 L174 58 L174 76 L158 79 Z" fill="#ffffff"/>' +
     '<circle cx="120" cy="80" r="11" fill="#f4f6f7" stroke="#232e35" stroke-width="4"/>' +
     '<circle cx="120" cy="112" r="7" fill="#e23b2a" stroke="#232e35" stroke-width="3"/>' +
     '<circle cx="120" cy="134" r="7" fill="#3ddc74" stroke="#232e35" stroke-width="3"/>' +
     '<path d="' + floorRR(90, 206, 60, 13, 6) + '" fill="#37424a"/>'
 });

 // ---- Ferry Pier 4: boats & beach kit ----
 // kayak — L131 Ferry Dock
 SVG.kayak = floorStd({
   d: 'M26 150 Q108 106 212 90 Q220 89 216 99 Q164 158 62 170 Q26 170 26 150 Z',
   c0: '#ffb08a', c1: '#f2543a', c2: '#cf2f1d', outline: '#8f1f16', shadeC: '#8f1f16',
   inside: '<ellipse cx="122" cy="126" rx="24" ry="9" transform="rotate(-9 122 126)" fill="#5d1408"/>' +
     '<path d="M44 152 Q110 122 196 104" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.45" stroke-linecap="round"/>',
   extra: '<path d="M66 52 L172 148" stroke="#8a5a20" stroke-width="6" stroke-linecap="round"/>' +
     '<path d="M66 52 C50 44 44 30 50 20 C64 24 74 36 76 50 Z" fill="#ffd21f" stroke="#9a6a06" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M172 148 C188 156 194 170 188 180 C174 176 164 164 162 150 Z" fill="#ffd21f" stroke="#9a6a06" stroke-width="4" stroke-linejoin="round"/>'
 });

 // bottle — L132 Mystery Pier (message in a bottle)
 SVG.bottle = floorStd({
   d: 'M56 92 L164 92 Q180 92 186 103 L204 107 Q212 109 212 118 Q212 127 204 129 L186 133 Q180 144 164 144 L56 144 Q36 144 36 118 Q36 92 56 92 Z',
   c0: '#c9eedd', c1: '#6fc7a5', c2: '#3f9a76', outline: '#1d5c40', shadeC: '#1d5c40',
   inside: '<path d="' + floorRR(62, 103, 78, 30, 9) + '" fill="#fff6da" opacity="0.95"/>' +
     '<path d="M84 103 L84 133 M118 103 L118 133" stroke="#d9b57e" stroke-width="4"/>',
   extra: '<path d="' + floorRR(192, 106, 22, 24, 4) + '" fill="#d99a4e" stroke="#7a4a16" stroke-width="4"/>' +
     '<path d="M28 196 Q50 186 72 196 Q94 206 116 196 Q138 186 160 196 Q182 206 204 196" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'
 });

 // surfboard — L133 Tandem Pier
 SVG.surfboard = floorStd({
   d: 'M120 20 C147 58 157 118 149 176 C143 207 132 220 120 220 C108 220 97 207 91 176 C83 118 93 58 120 20 Z',
   c0: '#8fe8dc', c1: '#2ec4b6', c2: '#149a8c', outline: '#0b5a52', shadeC: '#0b5a52',
   inside: '<path d="M120 42 C133 76 138 120 132 170 C129 190 125 200 120 202 C115 200 111 190 108 170 C102 120 107 76 120 42 Z" fill="#ffd21f" opacity="0.8"/>' +
     '<path d="M120 58 C127 88 129 124 125 162" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.5"/>'
 });

 // cargoship — L134 Heavy Haul
 SVG.cargoship = floorStd({
   d: 'M26 154 L214 154 L200 194 Q196 206 184 206 L56 206 Q44 206 40 194 Z',
   c0: '#7ba2ec', c1: '#35549e', c2: '#22386e', outline: '#16264d', shadeC: '#101c38',
   behind: '<rect x="54" y="114" width="44" height="40" fill="#e84b32" stroke="#37424a" stroke-width="3.5"/>' +
     '<rect x="102" y="114" width="44" height="40" fill="#17b898" stroke="#37424a" stroke-width="3.5"/>' +
     '<rect x="150" y="114" width="40" height="40" fill="#f07f2e" stroke="#37424a" stroke-width="3.5"/>' +
     '<rect x="78" y="80" width="44" height="34" fill="#3ddc74" stroke="#37424a" stroke-width="3.5"/>' +
     '<rect x="126" y="80" width="44" height="34" fill="#8e5bb5" stroke="#37424a" stroke-width="3.5"/>' +
     '<path d="' + floorRR(186, 66, 24, 88, 4) + '" fill="#f4f6f7" stroke="#37424a" stroke-width="3.5"/>' +
     '<rect x="192" y="80" width="12" height="12" fill="#35549e"/><rect x="192" y="100" width="12" height="12" fill="#35549e"/>',
   inside: '<circle cx="70" cy="180" r="5" fill="#fff6da"/><circle cx="96" cy="180" r="5" fill="#fff6da"/><circle cx="122" cy="180" r="5" fill="#fff6da"/><circle cx="148" cy="180" r="5" fill="#fff6da"/>',
   extra: '<path d="M26 220 Q48 210 70 220 Q92 230 114 220 Q136 210 158 220 Q180 230 202 220" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'
 });

 // cruiseship — L135 Pier Finale
 SVG.cruiseship = floorStd({
   d: 'M30 160 L210 160 L196 196 Q192 208 180 208 L60 208 Q48 208 44 196 Z',
   c0: '#6f97e8', c1: '#2c4a8a', c2: '#1a3263', outline: '#0f2145', shadeC: '#0a1730',
   behind: '<path d="' + floorRR(50, 94, 140, 68, 9) + '" fill="#f7fafc" stroke="#5d6e7a" stroke-width="5"/>' +
     '<path d="' + floorRR(148, 60, 32, 38, 7) + '" fill="#e23b2a" stroke="#7c1408" stroke-width="4"/>' +
     '<rect x="148" y="60" width="32" height="11" fill="#2b2b30"/>' +
     '<circle cx="72" cy="112" r="4.5" fill="#35549e"/><circle cx="92" cy="112" r="4.5" fill="#35549e"/><circle cx="112" cy="112" r="4.5" fill="#35549e"/><circle cx="132" cy="112" r="4.5" fill="#35549e"/>' +
     '<circle cx="72" cy="132" r="4.5" fill="#35549e"/><circle cx="92" cy="132" r="4.5" fill="#35549e"/><circle cx="112" cy="132" r="4.5" fill="#35549e"/><circle cx="132" cy="132" r="4.5" fill="#35549e"/>' +
     '<rect x="156" y="112" width="22" height="34" rx="3" fill="#bfe6f2"/>',
   inside: '<path d="M40 178 L200 178" stroke="#e23b2a" stroke-width="6" opacity="0.85"/>',
   extra: '<path d="M30 222 Q52 212 74 222 Q96 232 118 222 Q140 212 162 222 Q184 232 206 222" fill="none" stroke="#4a86c2" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'
 });

 // ---- Old Town 4: keepsakes & music ----
 // ring — L136 Lost & Found
 SVG.ring = floorStd({
   d: floorCirc(120, 142, 56),
   c0: '#ffe873', c1: '#ffd21f', c2: '#e8a90c', outline: '#9a6a06', shadeC: '#9a6a06',
   inside: '<circle cx="120" cy="142" r="37" fill="#efe6cc"/>',
   extra: '<path d="M95 62 L120 28 L145 62 L120 82 Z" fill="#8fe8f7" stroke="#1d6a8a" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M95 62 L145 62 M120 28 L108 62 L120 82 L132 62" fill="none" stroke="#1d6a8a" stroke-width="3.5"/>' +
     '<path d="M99 84 L92 66 M141 84 L148 66" stroke="#9a6a06" stroke-width="7" stroke-linecap="round"/>'
 });

 // yoyo — L137 Smooth Turns
 SVG.yoyo = floorStd({
   d: floorCirc(120, 140, 48),
   c0: '#ff9a7a', c1: '#f2543a', c2: '#cf2f1d', outline: '#8f1f16', shadeC: '#8f1f16',
   behind: '<ellipse cx="140" cy="140" rx="48" ry="48" fill="#a32c18"/>',
   inside: '<circle cx="120" cy="140" r="31" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.55"/>' +
     '<circle cx="120" cy="140" r="17" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.45"/>',
   extra: '<path d="M120 92 L120 30" stroke="#5d6e7a" stroke-width="4"/>' +
     '<circle cx="120" cy="24" r="10" fill="none" stroke="#5d6e7a" stroke-width="4.5"/>' +
     '<circle cx="120" cy="140" r="8" fill="#ffd21f" stroke="#8f1f16" stroke-width="3.5"/>'
 });

 // newspaper — L138 Scattered Streets
 SVG.newspaper = floorStd({
   d: floorRR(50, 56, 140, 128, 7),
   c0: '#ffffff', c1: '#f2ede0', c2: '#ddd2b8', outline: '#6e6250', shadeC: '#6e6250',
   inside: '<rect x="62" y="66" width="116" height="20" fill="#37424a"/>' +
     '<rect x="62" y="94" width="52" height="44" fill="#bfe6f2"/>' +
     '<circle cx="80" cy="108" r="7" fill="#ffd21f"/><path d="M62 138 L88 116 L100 128 L114 112 L114 138 Z" fill="#3fae5a"/>' +
     '<rect x="124" y="96" width="54" height="7" fill="#9aa7b0"/><rect x="124" y="109" width="54" height="7" fill="#9aa7b0"/><rect x="124" y="122" width="40" height="7" fill="#9aa7b0"/>' +
     '<rect x="62" y="148" width="116" height="7" fill="#9aa7b0"/><rect x="62" y="161" width="116" height="7" fill="#9aa7b0"/><rect x="62" y="174" width="84" height="7" fill="#9aa7b0"/>',
   extra: '<path d="M120 56 L120 184" stroke="#6e6250" stroke-width="3" opacity="0.4"/>'
 });

 // violin — L139 Bonus Breather
 SVG.violin = floorStd({
   d: 'M120 94 C139 94 149 107 149 121 C149 133 143 140 137 146 C151 152 159 164 159 179 C159 199 141 213 120 213 C99 213 81 199 81 179 C81 164 89 152 103 146 C97 140 91 133 91 121 C91 107 101 94 120 94 Z',
   c0: '#f2bc66', c1: '#c97a24', c2: '#9a5510', outline: '#5d3206', shadeC: '#5d3206',
   behind: '<rect x="112" y="34" width="16" height="64" fill="#5d3206"/>' +
     '<circle cx="120" cy="30" r="11" fill="#5d3206"/>',
   inside: '<path d="M99 138 Q108 152 99 168 M141 138 Q132 152 141 168" fill="none" stroke="#5d3206" stroke-width="4" stroke-linecap="round" opacity="0.8"/>' +
     '<path d="M113 100 L113 196 M120 98 L120 200 M127 100 L127 196" stroke="#3a2002" stroke-width="1.8" opacity="0.65"/>',
   extra: '<rect x="106" y="160" width="28" height="9" rx="3" fill="#8a5a20"/>' +
     '<path d="M182 52 L200 206" stroke="#5d3206" stroke-width="5" stroke-linecap="round"/>' +
     '<path d="M174 54 L190 204" stroke="#f7efdb" stroke-width="2.5" stroke-linecap="round" opacity="0.85"/>'
 });

 // carousel — L140 Old Town Gate
 SVG.carousel = floorStd({
   d: 'M46 98 Q120 34 194 98 L180 112 Q120 90 60 112 Z',
   c0: '#ffb8d2', c1: '#e84b7d', c2: '#b92c58', outline: '#6e1430', shadeC: '#6e1430',
   behind: '<rect x="64" y="106" width="112" height="82" fill="#fdf6e0" stroke="#a68d54" stroke-width="4"/>' +
     '<ellipse cx="92" cy="150" rx="15" ry="11" fill="#5b9bd5"/><circle cx="105" cy="140" r="7" fill="#5b9bd5"/><path d="M104 146 L112 132" stroke="#5b9bd5" stroke-width="5" stroke-linecap="round"/><path d="M84 158 L84 172 M100 158 L100 172" stroke="#5b9bd5" stroke-width="4" stroke-linecap="round"/>' +
     '<ellipse cx="146" cy="150" rx="15" ry="11" fill="#f2543a"/><circle cx="159" cy="140" r="7" fill="#f2543a"/><path d="M158 146 L166 132" stroke="#f2543a" stroke-width="5" stroke-linecap="round"/><path d="M138 158 L138 172 M154 158 L154 172" stroke="#f2543a" stroke-width="4" stroke-linecap="round"/>' +
     '<path d="M84 110 L84 186 M120 106 L120 188 M156 110 L156 186" stroke="#d99a26" stroke-width="4"/>',
   inside: '<path d="M120 52 L120 96 M88 66 L96 100 M152 66 L144 100" stroke="#ffffff" stroke-width="6" opacity="0.5"/>',
   extra: '<path d="' + floorRR(54, 186, 132, 15, 7) + '" fill="#f2b234" stroke="#8a5f10" stroke-width="4"/>' +
     '<circle cx="120" cy="38" r="8" fill="#ffd21f" stroke="#8a5f10" stroke-width="4"/>' +
     '<path d="M120 30 L120 12 L138 17 L120 23" fill="#e23b2a"/>'
 });

 // ---- Market 5: orchard ----
 // banana — L142 Tour Group
 SVG.banana = floorStd({
   d: 'M62 48 C68 128 118 180 198 190 C205 191 206 199 199 202 C148 218 56 158 44 64 C42 48 56 38 62 48 Z',
   c0: '#fff3b0', c1: '#ffe873', c2: '#f7cf3f', outline: '#9a7a10', shadeC: '#c99700',
   inside: '<path d="M64 66 C76 128 118 168 182 180" fill="none" stroke="#d9a812" stroke-width="5" opacity="0.6" stroke-linecap="round"/>',
   extra: '<path d="' + floorRR(52, 32, 17, 20, 5) + '" fill="#7a9a3d" stroke="#476314" stroke-width="4"/>' +
     '<circle cx="196" cy="196" r="5" fill="#6e4c1e"/>'
 });

 // orange — L143 Paint Party
 SVG.orange = floorStd({
   d: floorCirc(120, 130, 73),
   c0: '#ffcf87', c1: '#ff9417', c2: '#e06f00', outline: '#8a4a00', shadeC: '#8a4a00',
   inside: '<circle cx="92" cy="104" r="3.5" fill="#c25a12" opacity="0.5"/><circle cx="150" cy="96" r="3" fill="#c25a12" opacity="0.45"/>' +
     '<circle cx="164" cy="140" r="3.5" fill="#c25a12" opacity="0.5"/><circle cx="82" cy="152" r="3" fill="#c25a12" opacity="0.45"/>' +
     '<circle cx="128" cy="168" r="3.5" fill="#c25a12" opacity="0.5"/>',
   extra: '<path d="M120 58 Q124 40 140 34" fill="none" stroke="#7a4a16" stroke-width="6" stroke-linecap="round"/>' +
     '<path d="M124 52 Q152 24 176 40 Q166 68 130 64 Q120 60 124 52 Z" fill="#3fae5a" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>'
 });

 // avocado — L144 Chain Lane
 SVG.avocado = floorStd({
   d: 'M120 42 C147 42 159 71 163 100 C167 130 173 145 173 162 C173 193 149 210 120 210 C91 210 67 193 67 162 C67 145 73 130 77 100 C81 71 93 42 120 42 Z',
   c0: '#5da244', c1: '#3f7d2c', c2: '#2c5c1e', outline: '#1d4013', shadeC: '#1d4013',
   inside: '<path d="M120 62 C139 62 147 85 150 107 C153 131 157 144 157 159 C157 181 141 194 120 194 C99 194 83 181 83 159 C83 144 87 131 90 107 C93 85 101 62 120 62 Z" fill="#d8ec8a"/>' +
     '<circle cx="120" cy="156" r="23" fill="#a5662c" stroke="#6e4212" stroke-width="4"/>' +
     '<circle cx="112" cy="148" r="6" fill="#c98a4b"/>'
 });

 // pineapple — L145 Market Rush (finale)
 SVG.pineapple = floorStd({
   d: 'M120 82 C153 82 169 115 169 152 C169 191 147 212 120 212 C93 212 71 191 71 152 C71 115 87 82 120 82 Z',
   c0: '#ffdf6b', c1: '#f7b81f', c2: '#dd8f06', outline: '#8a5f10', shadeC: '#8a5f10',
   behind: '<path d="M120 86 L102 30 L120 74 L134 24 L136 76 L158 40 L140 84 Z" fill="#3fae5a" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>',
   inside: '<path d="M78 116 L162 176 M78 152 L150 206 M162 116 L78 176 M162 152 L90 206" stroke="#b57f10" stroke-width="4" opacity="0.5"/>'
 });

 // ---- Splitworks 5: electrical ----
 // battery — L146 Split Cars
 SVG.battery = floorStd({
   d: floorRR(54, 82, 122, 88, 15),
   c0: '#e8eef2', c1: '#aebcc6', c2: '#8296a3', outline: '#46545f', shadeC: '#46545f',
   inside: '<rect x="66" y="94" width="76" height="64" rx="8" fill="#3ddc74" opacity="0.9"/>' +
     '<path d="M126 102 L100 140 L115 140 L106 160 L136 118 L119 118 Z" fill="#ffffff" opacity="0.95"/>',
   extra: '<path d="' + floorRR(176, 106, 18, 40, 5) + '" fill="#8296a3" stroke="#46545f" stroke-width="5"/>'
 });

 // plug — L147 Locked Split
 SVG.plug = floorStd({
   d: floorRR(82, 94, 76, 68, 17),
   c0: '#ffffff', c1: '#f4ecd8', c2: '#d9cdb2', outline: '#8a7a52', shadeC: '#8a7a52',
   behind: '<rect x="97" y="56" width="11" height="42" fill="#c3ccd4" stroke="#5d6e7a" stroke-width="4"/>' +
     '<rect x="132" y="56" width="11" height="42" fill="#c3ccd4" stroke="#5d6e7a" stroke-width="4"/>',
   inside: '<path d="M103 114 L103 130 M137 114 L137 130" stroke="#8a7a52" stroke-width="5" stroke-linecap="round"/>' +
     '<circle cx="120" cy="140" r="5" fill="#8a7a52"/>',
   extra: '<path d="M120 162 C120 188 148 184 156 208" fill="none" stroke="#5d6e7a" stroke-width="9" stroke-linecap="round"/>'
 });

 // chip — L148 Split Shift (microchip)
 SVG.chip = floorStd({
   d: floorRR(74, 74, 92, 92, 11),
   c0: '#5a6d7d', c1: '#2e3d49', c2: '#1a2833', outline: '#0c141b', shadeC: '#060b0f',
   behind: '<path d="M92 74 L92 52 M120 74 L120 52 M148 74 L148 52 M92 188 L92 166 M120 188 L120 166 M148 188 L148 166 M74 92 L52 92 M74 120 L52 120 M74 148 L52 148 M188 92 L166 92 M188 120 L166 120 M188 148 L166 148" stroke="#b9c6cf" stroke-width="9"/>',
   inside: '<rect x="92" y="92" width="56" height="56" rx="7" fill="none" stroke="#57e6c9" stroke-width="3.5" opacity="0.85"/>' +
     '<circle cx="120" cy="120" r="11" fill="#57e6c9" opacity="0.9"/>' +
     '<path d="M120 92 L120 109 M120 131 L120 148 M92 120 L109 120 M131 120 L148 120" stroke="#57e6c9" stroke-width="3.5" opacity="0.8"/>'
 });

 // robot — L149 Limo Parade
 SVG.robot = floorStd({
   d: floorRR(74, 126, 92, 70, 13),
   c0: '#bfe0f7', c1: '#5b9bd5', c2: '#3574ad', outline: '#1d4e79', shadeC: '#1d4e79',
   behind: '<path d="' + floorRR(56, 132, 16, 44, 8) + '" ' + floorPart('#1d4e79') + '/>' +
     '<path d="' + floorRR(168, 132, 16, 44, 8) + '" ' + floorPart('#1d4e79') + '/>',
   inside: '<rect x="90" y="140" width="60" height="30" rx="6" fill="#1d4e79" opacity="0.35"/>' +
     '<circle cx="104" cy="155" r="6" fill="#e23b2a"/><circle cx="120" cy="155" r="6" fill="#ffd21f"/><circle cx="136" cy="155" r="6" fill="#3ddc74"/>',
   extra: '<path d="' + floorRR(82, 56, 76, 60, 13) + '" ' + floorPart('#1d4e79') + '/>' +
     '<path d="M120 56 L120 34" stroke="#1d4e79" stroke-width="6" stroke-linecap="round"/>' +
     '<circle cx="120" cy="28" r="8" fill="#e23b2a" stroke="#7c1408" stroke-width="3.5"/>' +
     '<circle cx="102" cy="82" r="8" fill="#57e6c9"/><circle cx="138" cy="82" r="8" fill="#57e6c9"/>' +
     '<path d="M102 100 L138 100" stroke="#1d4e79" stroke-width="5" stroke-linecap="round"/>' +
     '<rect x="66" y="76" width="12" height="22" rx="4" fill="#3574ad" stroke="#1d4e79" stroke-width="4"/>' +
     '<rect x="162" y="76" width="12" height="22" rx="4" fill="#3574ad" stroke="#1d4e79" stroke-width="4"/>'
 });

 // radiotower — L150 Splitworks Gate
 SVG.radiotower = floorStd({
   d: 'M94 212 L111 58 L129 58 L146 212 Z',
   c0: '#ff9a7a', c1: '#e84b32', c2: '#b92c17', outline: '#6e1508', shadeC: '#6e1508',
   inside: '<path d="M102 168 L138 168 M106 128 L134 128 M109 94 L131 94 M102 168 L134 128 M138 168 L106 128 M106 128 L131 94 M134 128 L109 94" stroke="#6e1508" stroke-width="4" opacity="0.65"/>',
   extra: '<path d="M120 58 L120 30" stroke="#6e1508" stroke-width="6" stroke-linecap="round"/>' +
     '<circle cx="120" cy="24" r="8" fill="#e23b2a" stroke="#7c1408" stroke-width="3.5"/>' +
     '<path d="M88 44 Q64 74 88 104 M152 44 Q176 74 152 104 M72 30 Q36 74 72 118 M168 30 Q204 74 168 118" fill="none" stroke="#e84b32" stroke-width="5" stroke-linecap="round" opacity="0.75"/>'
 });

 // ---- Ferry Pier 5: deep water ----
 // divinghelmet — L152 Mystery Pier
 SVG.divinghelmet = floorStd({
   d: 'M50 150 C50 74 84 42 120 42 C156 42 190 74 190 150 L190 152 L50 152 Z',
   c0: '#ffdf6b', c1: '#d99a26', c2: '#a86e12', outline: '#6e4c1e', shadeC: '#6e4c1e',
   inside: '<circle cx="120" cy="114" r="35" fill="#bfe6f2" stroke="#6e4c1e" stroke-width="7"/>' +
     '<path d="M120 79 L120 149 M85 114 L155 114" stroke="#6e4c1e" stroke-width="5" opacity="0.65"/>' +
     '<circle cx="63" cy="122" r="13" fill="#bfe6f2" stroke="#6e4c1e" stroke-width="5"/>' +
     '<circle cx="177" cy="122" r="13" fill="#bfe6f2" stroke="#6e4c1e" stroke-width="5"/>',
   extra: '<path d="M38 198 L50 150 L190 150 L202 198 Q203 208 192 208 L48 208 Q37 208 38 198 Z" ' + floorPart('#6e4c1e') + '/>' +
     '<path d="M96 42 Q120 22 144 42" fill="none" stroke="#6e4c1e" stroke-width="7" stroke-linecap="round"/>' +
     '<circle cx="76" cy="178" r="6" fill="#6e4c1e"/><circle cx="164" cy="178" r="6" fill="#6e4c1e"/>'
 });

 // snorkel — L153 Tandem Pier
 SVG.snorkel = floorStd({
   d: 'M54 94 Q54 70 84 70 L156 70 Q186 70 186 94 L178 138 Q174 162 148 161 L92 161 Q66 162 62 138 Z',
   c0: '#8fe8dc', c1: '#2ec4b6', c2: '#149a8c', outline: '#0b5a52', shadeC: '#0b5a52',
   behind: '<rect x="50" y="82" width="140" height="17" fill="#0d8567"/>',
   inside: '<path d="M70 96 Q70 84 88 84 L152 84 Q170 84 170 96 L164 130 Q161 146 146 145 L94 145 Q79 146 76 130 Z" fill="#bfe6f2" opacity="0.92"/>' +
     '<path d="M104 145 L110 116 Q120 108 130 116 L136 145 Z" fill="#149a8c" opacity="0.6"/>',
   extra: '<path d="M178 82 C202 76 208 54 198 34" fill="none" stroke="#f2543a" stroke-width="14" stroke-linecap="round"/>' +
     '<path d="M190 30 L208 30" stroke="#b92c17" stroke-width="9" stroke-linecap="round"/>'
 });

 // lobster — L154 Heavy Haul
 SVG.lobster = floorStd({
   d: 'M120 58 C141 58 151 83 151 115 L151 166 C151 191 138 205 120 205 C102 205 89 191 89 166 L89 115 C89 83 99 58 120 58 Z',
   c0: '#ffb08a', c1: '#f2543a', c2: '#cf2f1d', outline: '#8f1f16', shadeC: '#8f1f16',
   behind: '<path d="M60 26 C86 26 96 50 86 74 L100 98 L64 110 C42 96 34 58 60 26 Z" ' + floorPart('#8f1f16') + '/>' +
     '<path d="M180 26 C154 26 144 50 154 74 L140 98 L176 110 C198 96 206 58 180 26 Z" ' + floorPart('#8f1f16') + '/>',
   inside: '<path d="M92 104 Q120 114 148 104 M90 134 Q120 144 150 134 M92 164 Q120 174 148 164" fill="none" stroke="#8f1f16" stroke-width="4" opacity="0.5"/>',
   extra: '<path d="M104 56 Q88 30 66 24 M136 56 Q152 30 174 24" fill="none" stroke="#8f1f16" stroke-width="4.5" stroke-linecap="round"/>' +
     '<path d="M89 150 L64 162 M89 172 L66 186 M151 150 L176 162 M151 172 L174 186" stroke="#8f1f16" stroke-width="5" stroke-linecap="round"/>'
 });

 // narwhal — L155 Pier Finale
 SVG.narwhal = floorStd({
   d: floorSmoothClosed([[40, 142], [68, 104], [112, 84], [158, 88], [194, 108], [204, 124], [188, 133], [198, 151], [179, 153], [159, 139], [147, 161], [151, 179], [129, 165], [111, 147], [73, 153], [47, 151]]),
   c0: '#dcecf9', c1: '#8fb8dd', c2: '#5b8ac2', outline: '#2c5a8a', shadeC: '#2c5a8a',
   behind: '<path d="M52 110 L8 62 Q2 55 9 52 L60 124 Z" fill="#fdf6e0" stroke="#a68d54" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M18 76 L32 88 M28 66 L42 78 M39 57 L52 68" stroke="#c9a86a" stroke-width="3.5"/>',
   inside: '<path d="M56 144 Q104 158 172 128" fill="none" stroke="#ffffff" stroke-width="7" opacity="0.45" stroke-linecap="round"/>' +
     '<circle cx="128" cy="104" r="4" fill="#2c5a8a" opacity="0.5"/><circle cx="152" cy="112" r="3.2" fill="#2c5a8a" opacity="0.45"/><circle cx="112" cy="96" r="3" fill="#2c5a8a" opacity="0.4"/>',
   extra: '<circle cx="62" cy="124" r="5" fill="#173c5e"/>'
 });

 // ---- Old Town 5: parlour & street ----
 // handbag — L156 Lost & Found
 SVG.handbag = floorStd({
   d: 'M62 102 L178 102 L188 194 Q189 208 175 208 L65 208 Q51 208 52 194 Z',
   c0: '#f0b8d6', c1: '#c25b96', c2: '#96386e', outline: '#571f3e', shadeC: '#571f3e',
   behind: '<path d="M84 104 C84 50 156 50 156 104 L141 104 C141 67 99 67 99 104 Z" ' + floorPart('#571f3e') + '/>',
   inside: '<path d="M66 130 L182 178 M174 130 L58 178" stroke="#571f3e" stroke-width="3.5" opacity="0.3"/>',
   extra: '<path d="' + floorRR(106, 96, 28, 15, 5) + '" fill="#f2b234" stroke="#8a5f10" stroke-width="4"/>'
 });

 // dominoes — L157 Smooth Turns
 SVG.dominoes = floorStd({
   d: floorRR(58, 48, 58, 124, 11),
   c0: '#ffffff', c1: '#f2ede0', c2: '#ddd2b8', outline: '#37424a', shadeC: '#6e6250',
   inside: '<path d="M64 110 L110 110" stroke="#37424a" stroke-width="4"/>',
   extra: '<circle cx="74" cy="72" r="7" fill="#37424a"/><circle cx="100" cy="92" r="7" fill="#37424a"/>' +
     '<circle cx="74" cy="130" r="7" fill="#37424a"/><circle cx="100" cy="130" r="7" fill="#e23b2a"/><circle cx="87" cy="150" r="7" fill="#37424a"/>' +
     '<g transform="rotate(11 152 124)"><path d="' + floorRR(124, 62, 58, 124, 11) + '" fill="#f7f2df" stroke="#37424a" stroke-width="5"/>' +
     '<path d="M130 124 L176 124" stroke="#37424a" stroke-width="4"/>' +
     '<circle cx="140" cy="86" r="7" fill="#37424a"/><circle cx="166" cy="86" r="7" fill="#37424a"/><circle cx="153" cy="106" r="7" fill="#37424a"/>' +
     '<circle cx="140" cy="162" r="7" fill="#37424a"/><circle cx="166" cy="144" r="7" fill="#37424a"/></g>'
 });

 // trumpet — L159 Bonus Breather
 SVG.trumpet = floorStd({
   d: 'M30 78 L86 100 L198 100 L198 110 L208 110 L208 130 L198 130 L198 140 L86 140 L30 162 Q19 164 19 120 Q19 76 30 78 Z',
   c0: '#ffe873', c1: '#ffd21f', c2: '#e8a90c', outline: '#9a6a06', shadeC: '#9a6a06',
   inside: '<ellipse cx="30" cy="120" rx="8" ry="34" fill="#c99700" opacity="0.65"/>',
   extra: '<path d="' + floorRR(114, 76, 15, 28, 5) + '" ' + floorPart('#9a6a06') + '/>' +
     '<path d="' + floorRR(139, 76, 15, 28, 5) + '" ' + floorPart('#9a6a06') + '/>' +
     '<path d="' + floorRR(164, 76, 15, 28, 5) + '" ' + floorPart('#9a6a06') + '/>' +
     '<path d="M96 140 Q124 172 156 140" fill="none" stroke="#c99700" stroke-width="8" stroke-linecap="round"/>'
 });

 // ferriswheel — L160 Old Town Gate
 SVG.ferriswheel = floorStd({
   d: floorCirc(120, 110, 85),
   c0: '#fdf3e3', c1: '#f7e3c2', c2: '#ecd3a0', outline: '#8a5a20', shadeC: '#c9a86a', shadeOp: 0.18,
   inside: '<circle cx="120" cy="110" r="66" fill="none" stroke="#e2574c" stroke-width="4" opacity="0.7"/>' +
     '<path d="M120 25 L120 195 M60 68 L180 152 M180 68 L60 152 M45 110 L195 110" stroke="#e2574c" stroke-width="4.5" opacity="0.75"/>',
   extra: '<path d="M120 182 L88 214 M120 182 L152 214 M74 214 L166 214" stroke="#8a5a20" stroke-width="7" stroke-linecap="round" fill="none"/>' +
     '<circle cx="120" cy="110" r="13" fill="#e2574c" stroke="#8e2f26" stroke-width="4"/>' +
     '<path d="' + floorRR(109, 12, 22, 19, 6) + '" fill="#e84b32" stroke="#7c2a22" stroke-width="3.5"/>' +
     '<path d="' + floorRR(168, 44, 22, 19, 6) + '" fill="#3fae5a" stroke="#1d6a34" stroke-width="3.5"/>' +
     '<path d="' + floorRR(193, 101, 22, 19, 6) + '" fill="#5b9bd5" stroke="#1d4e79" stroke-width="3.5"/>' +
     '<path d="' + floorRR(168, 158, 22, 19, 6) + '" fill="#f2b234" stroke="#8a5f10" stroke-width="3.5"/>' +
     '<path d="' + floorRR(109, 188, 22, 19, 6) + '" fill="#8e5bb5" stroke="#4c2c66" stroke-width="3.5"/>' +
     '<path d="' + floorRR(50, 158, 22, 19, 6) + '" fill="#17b898" stroke="#06503d" stroke-width="3.5"/>' +
     '<path d="' + floorRR(25, 101, 22, 19, 6) + '" fill="#f2548a" stroke="#8f1f42" stroke-width="3.5"/>' +
     '<path d="' + floorRR(50, 44, 22, 19, 6) + '" fill="#f07f2e" stroke="#6e3408" stroke-width="3.5"/>'
 });

 // ---- Market 6: garden vegetables ----
 // tomato — L161 Market Morning
 SVG.tomato = floorStd({
   d: floorCirc(120, 132, 74),
   c0: '#ffab91', c1: '#f2543a', c2: '#d42e1a', outline: '#8f1f16', shadeC: '#8f1f16',
   inside: '<path d="M66 92 Q90 70 124 66" fill="none" stroke="#ffffff" stroke-width="8" opacity="0.35" stroke-linecap="round"/>',
   extra: '<path d="M120 40 L129 56 L148 49 L136 62 L143 77 L121 66 L99 77 L106 62 L94 49 L113 56 Z" fill="#3fae5a" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M120 58 L120 44" stroke="#2c7a3d" stroke-width="6" stroke-linecap="round"/>'
 });

 // chili — L163 Paint Party
 SVG.chili = floorStd({
   d: 'M68 42 C122 38 170 84 178 142 C182 174 168 200 146 208 C156 168 138 118 100 92 C74 75 58 60 68 42 Z',
   c0: '#ff8a75', c1: '#e8321e', c2: '#b01c0c', outline: '#6e0f04', shadeC: '#6e0f04',
   inside: '<path d="M92 62 C128 76 152 112 156 156" fill="none" stroke="#ffffff" stroke-width="7" opacity="0.35" stroke-linecap="round"/>',
   extra: '<path d="M70 44 Q50 28 66 14 Q86 24 84 44 Q78 52 70 44 Z" fill="#3fae5a" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>'
 });

 // pumpkin — L164 Chain Lane
 SVG.pumpkin = floorStd({
   d: 'M120 64 C159 64 186 95 186 134 C186 173 159 202 120 202 C81 202 54 173 54 134 C54 95 81 64 120 64 Z',
   c0: '#ffc48e', c1: '#f07f2e', c2: '#d96208', outline: '#8a4206', shadeC: '#8a4206',
   inside: '<path d="M120 66 C102 92 98 158 120 200 M120 66 C138 92 142 158 120 200 M88 74 C68 100 66 160 84 192 M152 74 C172 100 174 160 156 192" fill="none" stroke="#b85c08" stroke-width="4" opacity="0.55"/>',
   extra: '<path d="M111 66 Q114 42 138 36 Q148 50 131 61 Q120 69 111 66 Z" fill="#7a9a3d" stroke="#476314" stroke-width="4" stroke-linejoin="round"/>'
 });

 // wheat — L165 Market Rush (finale)
 SVG.wheat = floorStd({
   d: 'M120 28 C135 58 137 96 129 128 L139 190 Q120 201 101 190 L111 128 C103 96 105 58 120 28 Z',
   c0: '#ffedb5', c1: '#ffd94d', c2: '#e8b01f', outline: '#9a7a10', shadeC: '#9a7a10',
   behind: '<path d="M82 42 C92 70 92 104 86 132 L90 190 Q76 194 66 182 L74 130 C66 100 68 66 82 42 Z" ' + floorPart('#9a7a10') + '/>' +
     '<path d="M158 42 C148 70 148 104 154 132 L150 190 Q164 194 174 182 L166 130 C174 100 172 66 158 42 Z" ' + floorPart('#9a7a10') + '/>',
   inside: '<path d="M108 66 L128 80 M107 94 L129 108 M108 122 L128 136 M132 66 L112 80 M133 94 L111 108 M132 122 L112 136" stroke="#c99700" stroke-width="4.5" stroke-linecap="round"/>',
   extra: '<path d="M112 30 L92 8 M128 32 L142 6 M120 26 L120 4" stroke="#d9a812" stroke-width="4" stroke-linecap="round"/>' +
     '<path d="M72 66 L88 78 M71 92 L88 104 M73 118 L87 130 M168 66 L152 78 M169 92 L152 104 M167 118 L153 130" stroke="#c99700" stroke-width="4" stroke-linecap="round"/>' +
     '<path d="M78 40 L70 18 M166 40 L174 16" stroke="#d9a812" stroke-width="3.5" stroke-linecap="round"/>' +
     '<path d="' + floorRR(92, 182, 56, 17, 6) + '" fill="#e2574c" stroke="#8e2f26" stroke-width="4"/>'
 });

 // ---- Splitworks 6: measure & workshop ----
 // tapemeasure — L166 Split Cars
 SVG.tapemeasure = floorStd({
   d: floorRR(48, 82, 100, 88, 18),
   c0: '#ff9a7a', c1: '#e84b32', c2: '#b92c17', outline: '#6e1508', shadeC: '#6e1508',
   inside: '<circle cx="98" cy="126" r="27" fill="#37424a"/>' +
     '<circle cx="98" cy="126" r="12" fill="#9fb0bc"/>',
   extra: '<rect x="148" y="94" width="66" height="27" fill="#ffe873" stroke="#9a6a06" stroke-width="4.5"/>' +
     '<path d="M160 94 L160 106 M174 94 L174 109 M188 94 L188 106 M202 94 L202 109" stroke="#9a6a06" stroke-width="3.5"/>' +
     '<rect x="140" y="90" width="12" height="35" fill="#5d6e7a" stroke="#37424a" stroke-width="3.5"/>'
 });

 // spiritlevel — L167 Locked Split
 SVG.spiritlevel = floorStd({
   d: floorRR(30, 94, 180, 50, 13),
   c0: '#ffe873', c1: '#ffd21f', c2: '#f0a818', outline: '#9a6a06', shadeC: '#9a6a06',
   inside: '<path d="' + floorRR(52, 108, 36, 22, 10) + '" fill="#3ddc74" opacity="0.85"/>' +
     '<path d="' + floorRR(102, 106, 36, 26, 11) + '" fill="#3ddc74" opacity="0.85"/>' +
     '<path d="' + floorRR(152, 108, 36, 22, 10) + '" fill="#3ddc74" opacity="0.85"/>' +
     '<ellipse cx="120" cy="119" rx="8" ry="6" fill="#eafff2"/>',
   extra: '<path d="' + floorRR(30, 94, 20, 50, 10) + '" fill="#37424a"/>' +
     '<path d="' + floorRR(190, 94, 20, 50, 10) + '" fill="#37424a"/>'
 });

 // blueprint — L168 Split Shift
 SVG.blueprint = floorStd({
   d: 'M60 176 L148 58 Q157 48 168 57 L179 69 Q188 79 179 90 L94 198 Q85 206 74 199 L64 189 Q56 183 60 176 Z',
   c0: '#8fb8ec', c1: '#3a74c9', c2: '#26539c', outline: '#16355f', shadeC: '#16355f',
   inside: '<path d="M92 148 L128 102 M104 162 L146 108" stroke="#ffffff" stroke-width="4" opacity="0.65"/>' +
     '<rect x="106" y="120" width="34" height="26" fill="none" stroke="#ffffff" stroke-width="3.5" opacity="0.7"/>' +
     '<circle cx="98" cy="166" r="10" fill="none" stroke="#ffffff" stroke-width="3.5" opacity="0.7"/>',
   extra: '<ellipse cx="169" cy="64" rx="17" ry="11" transform="rotate(50 169 64)" fill="#dbeeff" stroke="#16355f" stroke-width="4"/>' +
     '<ellipse cx="169" cy="64" rx="7" ry="4.5" transform="rotate(50 169 64)" fill="#3a74c9"/>'
 });

 // blowtorch — L169 Limo Parade
 SVG.blowtorch = floorStd({
   d: floorRR(86, 108, 54, 90, 15),
   c0: '#8fb8ec', c1: '#3a86e8', c2: '#1f5fc4', outline: '#123f7c', shadeC: '#123f7c',
   behind: '<path d="M126 114 L170 72 L183 85 L142 128 Z" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>',
   inside: '<rect x="86" y="138" width="54" height="26" fill="#ffffff" opacity="0.5"/>',
   extra: '<path d="M184 76 C204 58 205 38 193 22 C209 38 213 62 200 82 C192 93 180 88 184 76 Z" fill="#ff9417" stroke="#b85c08" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M188 74 C196 64 196 52 191 44 C199 54 200 66 194 76 C191 80 186 79 188 74 Z" fill="#ffd21f"/>' +
     '<circle cx="113" cy="100" r="9" fill="#37424a" stroke="#1d262d" stroke-width="3.5"/>' +
     '<path d="M113 108 L113 96" stroke="#1d262d" stroke-width="4"/>'
 });

 // gauge — L170 Splitworks Gate (generated ticks)
 SVG.gauge = (function () {
   let ticks = '';
   for (let i = 0; i <= 10; i++) {
     const a = (135 + i * 27) * Math.PI / 180, r1 = 50, r2 = i % 5 === 0 ? 63 : 58;
     const x1 = 120 + r1 * Math.cos(a), y1 = 124 + r1 * Math.sin(a);
     const x2 = 120 + r2 * Math.cos(a), y2 = 124 + r2 * Math.sin(a);
     ticks += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="#37424a" stroke-width="' + (i % 5 === 0 ? 5 : 3.5) + '" stroke-linecap="round"/>';
   }
   const na = (135 + 0.68 * 270) * Math.PI / 180;
   const nx = 120 + 46 * Math.cos(na), ny = 124 + 46 * Math.sin(na);
   return floorStd({
     d: floorCirc(120, 124, 84),
     c0: '#e8eef2', c1: '#aebcc6', c2: '#8296a3', outline: '#46545f', shadeC: '#46545f',
     inside: '<circle cx="120" cy="124" r="65" fill="#fffdf4"/>' +
       '<path d="M 74 84 A 65 65 0 0 1 166 84" fill="none" stroke="#e23b2a" stroke-width="7" opacity="0.8"/>' + ticks +
       '<path d="M120 124 L' + nx.toFixed(1) + ' ' + ny.toFixed(1) + '" stroke="#e23b2a" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="120" cy="124" r="10" fill="#37424a"/>',
     hl: [92, 84, 30, 13, -24, 0.18]
   });
 })();

 // ---- Ferry Pier 6: shoreline finds ----
 // stingray — L171 Ferry Dock
 SVG.stingray = floorStd({
   d: floorSmoothClosed([[120, 48], [170, 76], [210, 126], [162, 164], [133, 172], [107, 172], [78, 164], [30, 126], [70, 76]]),
   c0: '#cdd9e2', c1: '#8499ab', c2: '#5d7285', outline: '#33424f', shadeC: '#33424f',
   inside: '<path d="M70 138 Q120 156 170 138" fill="none" stroke="#ffffff" stroke-width="6" opacity="0.35" stroke-linecap="round"/>',
   extra: '<path d="M120 170 C128 192 108 204 118 226" fill="none" stroke="#33424f" stroke-width="5" stroke-linecap="round"/>' +
     '<circle cx="102" cy="86" r="4.5" fill="#1d262d"/><circle cx="138" cy="86" r="4.5" fill="#1d262d"/>'
 });

 // pearl — L172 Mystery Pier (clam with pearl)
 SVG.pearl = floorStd({
   d: 'M42 148 C42 106 79 86 120 86 C161 86 198 106 198 148 C198 179 161 198 120 198 C79 198 42 179 42 148 Z',
   c0: '#ffd7e8', c1: '#f2a0c4', c2: '#d973a6', outline: '#8e2f56', shadeC: '#8e2f56',
   behind: '<path d="M50 116 C58 62 94 40 120 40 C146 40 182 62 190 116 C160 96 80 96 50 116 Z" fill="#e88ab4" stroke="#8e2f56" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M84 62 Q74 88 76 106 M120 50 L120 92 M156 62 Q166 88 164 106" fill="none" stroke="#c25b8a" stroke-width="4" opacity="0.7"/>',
   inside: '<ellipse cx="120" cy="150" rx="58" ry="26" fill="#ffeef6" opacity="0.55"/>',
   extra: '<circle cx="120" cy="140" r="21" fill="#fff8ee" stroke="#b8a888" stroke-width="4"/>' +
     '<circle cx="112" cy="132" r="6" fill="#ffffff"/>'
 });

 // flipflops — L173 Tandem Pier
 SVG.flipflops = floorStd({
   d: 'M84 40 C103 40 111 63 109 95 C107 127 113 159 105 187 C99 209 69 209 63 185 C57 159 61 127 61 95 C61 63 65 40 84 40 Z',
   c0: '#8fe8dc', c1: '#2ec4b6', c2: '#149a8c', outline: '#0b5a52', shadeC: '#0b5a52',
   inside: '<path d="M85 62 L69 108 M85 62 L101 108" stroke="#0b5a52" stroke-width="7" stroke-linecap="round" opacity="0.75"/>',
   extra: '<path d="M156 40 C175 40 183 63 181 95 C179 127 185 159 177 187 C171 209 141 209 135 185 C129 159 133 127 133 95 C133 63 137 40 156 40 Z" fill="#ff9a7a" stroke="#8f1f16" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M157 62 L141 108 M157 62 L173 108" stroke="#8f1f16" stroke-width="7" stroke-linecap="round" opacity="0.75"/>' +
     '<circle cx="85" cy="62" r="5.5" fill="#0b5a52"/><circle cx="157" cy="62" r="5.5" fill="#8f1f16"/>'
 });

 // squid — L174 Heavy Haul
 SVG.squid = floorStd({
   d: 'M120 26 C147 26 159 61 157 101 L153 140 C131 128 109 128 87 140 L83 101 C81 61 93 26 120 26 Z',
   c0: '#f2b8e6', c1: '#c25bc0', c2: '#8e2f96', outline: '#571f5c', shadeC: '#571f5c',
   behind: '<path d="M86 84 L48 108 L88 118 Z" ' + floorPart('#571f5c') + '/>' +
     '<path d="M154 84 L192 108 L152 118 Z" ' + floorPart('#571f5c') + '/>',
   inside: '<circle cx="99" cy="106" r="9" fill="#2b1030"/><circle cx="141" cy="106" r="9" fill="#2b1030"/>' +
     '<circle cx="102" cy="103" r="3" fill="#ffffff"/><circle cx="144" cy="103" r="3" fill="#ffffff"/>' +
     '<circle cx="112" cy="66" r="4" fill="#ffffff" opacity="0.4"/><circle cx="134" cy="80" r="3.2" fill="#ffffff" opacity="0.35"/>',
   extra: '<path d="M94 138 C86 160 100 174 90 198 C104 196 114 172 106 148 Z" fill="#c25bc0" stroke="#571f5c" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M114 142 C110 164 120 178 114 200 C126 196 130 170 124 146 Z" fill="#c25bc0" stroke="#571f5c" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M140 138 C148 160 134 174 144 198 C130 196 120 172 128 148 Z" fill="#c25bc0" stroke="#571f5c" stroke-width="4" stroke-linejoin="round"/>'
 });

 // palmtree — L175 Pier Finale
 SVG.palmtree = floorStd({
   d: 'M102 212 C106 162 116 118 136 80 L152 88 C134 126 126 168 124 212 Z',
   c0: '#e0aa5e', c1: '#b97a2e', c2: '#8f5a1c', outline: '#5d3a0e', shadeC: '#5d3a0e',
   behind: '<path d="M142 80 C112 44 74 38 46 58 C76 62 110 74 134 90 Z" fill="#4cc25e" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M142 80 C140 36 164 12 192 10 C174 38 158 62 150 86 Z" fill="#3fae5a" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M142 80 C170 46 206 44 224 64 C194 66 164 76 148 90 Z" fill="#4cc25e" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M142 80 C114 58 82 58 62 74 C90 76 118 84 136 94 Z" fill="#3fae5a" stroke="#1d6a34" stroke-width="4" stroke-linejoin="round"/>',
   inside: '<path d="M112 168 Q124 164 134 158 M116 138 Q128 134 138 128" fill="none" stroke="#5d3a0e" stroke-width="4" opacity="0.55"/>',
   extra: '<circle cx="128" cy="92" r="11" fill="#8a5a20" stroke="#5d3a0e" stroke-width="4"/>' +
     '<circle cx="148" cy="98" r="10" fill="#a5662c" stroke="#5d3a0e" stroke-width="4"/>'
 });

 // ---- Old Town 6: curios ----
 // wallet — L176 Lost & Found
 SVG.wallet = floorStd({
   d: floorRR(46, 76, 148, 94, 15),
   c0: '#d99e7a', c1: '#a56644', c2: '#7d4a2a', outline: '#4c2c12', shadeC: '#4c2c12',
   behind: '<path d="' + floorRR(62, 54, 66, 30, 5) + '" fill="#7ed491" stroke="#2c7a3d" stroke-width="4"/>' +
     '<path d="' + floorRR(122, 48, 56, 34, 5) + '" fill="#7ab8f5" stroke="#3a629e" stroke-width="4"/>',
   inside: '<path d="M60 108 L180 108" stroke="#4c2c12" stroke-width="3.5" stroke-dasharray="7 6" opacity="0.6"/>' +
     '<path d="' + floorRR(140, 122, 42, 32, 7) + '" fill="#7d4a2a" opacity="0.55"/>',
   extra: '<circle cx="161" cy="138" r="7" fill="#f2b234" stroke="#8a5f10" stroke-width="3.5"/>'
 });

 // weathervane — L177 Smooth Turns
 SVG.weathervane = floorStd({
   d: floorSmoothClosed([[56, 28], [72, 42], [64, 56], [82, 63], [102, 57], [110, 33], [119, 45], [128, 29], [135, 43], [147, 38], [166, 48], [154, 58], [151, 72], [147, 87], [118, 92], [94, 84], [80, 76]]),
   c0: '#ffdf6b', c1: '#d99a26', c2: '#a86e12', outline: '#6e4c1e', shadeC: '#6e4c1e',
   inside: '<circle cx="130" cy="54" r="4" fill="#6e4c1e"/>' +
     '<path d="M96 66 Q84 52 66 46" fill="none" stroke="#6e4c1e" stroke-width="3.5" opacity="0.55"/>',
   extra: '<path d="M48 108 L176 108" stroke="#6e4c1e" stroke-width="7" stroke-linecap="round"/>' +
     '<path d="M176 108 L158 98 L158 118 Z" fill="#a86e12" stroke="#6e4c1e" stroke-width="3.5" stroke-linejoin="round"/>' +
     '<path d="M52 108 L66 98 L66 118 Z" fill="#a86e12" stroke="#6e4c1e" stroke-width="3.5" stroke-linejoin="round"/>' +
     '<path d="M112 108 L112 128 M128 108 L128 128" stroke="#6e4c1e" stroke-width="6"/>' +
     '<circle cx="86" cy="140" r="7" fill="#a86e12" stroke="#6e4c1e" stroke-width="3.5"/><circle cx="154" cy="140" r="7" fill="#a86e12" stroke="#6e4c1e" stroke-width="3.5"/>' +
     '<path d="M120 128 L120 196" stroke="#6e4c1e" stroke-width="7"/>' +
     '<path d="' + floorRR(88, 196, 64, 13, 6) + '" fill="#8a6a20" stroke="#6e4c1e" stroke-width="3.5"/>'
 });

 // book — L179 Bonus Breather (open book)
 SVG.book = floorStd({
   d: 'M120 82 C100 64 72 58 46 64 L46 176 C72 170 100 176 120 192 C140 176 168 170 194 176 L194 64 C168 58 140 64 120 82 Z',
   c0: '#fffdf4', c1: '#f7efdb', c2: '#e3d3ac', outline: '#8a7a52', shadeC: '#8a7a52',
   behind: '<path d="M120 90 C98 70 66 62 38 70 L38 184 C66 178 98 184 120 200 C142 184 174 178 202 184 L202 70 C174 62 142 70 120 90 Z" fill="#b03a2e" stroke="#6e1f16" stroke-width="5" stroke-linejoin="round"/>',
   inside: '<path d="M120 84 L120 190" stroke="#8a7a52" stroke-width="4"/>' +
     '<path d="M60 84 L104 78 M60 104 L104 98 M60 124 L104 118 M60 144 L104 138 M136 78 L180 84 M136 98 L180 104 M136 118 L180 124 M136 138 L180 144" stroke="#b3a888" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'
 });

 // ---- Market 7: sweets ----
 // candy — L181 Market Morning
 SVG.candy = floorStd({
   d: floorCirc(120, 120, 53),
   c0: '#ffb8d2', c1: '#f2548a', c2: '#cf2f66', outline: '#8f1f42', shadeC: '#8f1f42',
   behind: '<path d="M74 120 L26 86 L36 120 L26 154 Z" ' + floorPart('#8f1f42') + '/>' +
     '<path d="M166 120 L214 86 L204 120 L214 154 Z" ' + floorPart('#8f1f42') + '/>',
   inside: '<path d="M92 92 Q120 108 148 92 M84 124 Q112 142 152 122" fill="none" stroke="#ffffff" stroke-width="7" opacity="0.5" stroke-linecap="round"/>'
 });

 // lollipop — L182 Tour Group
 SVG.lollipop = floorStd({
   d: floorCirc(104, 98, 67),
   c0: '#ffb8d2', c1: '#e84b7d', c2: '#b92c58', outline: '#6e1430', shadeC: '#6e1430',
   behind: '<rect x="97" y="142" width="14" height="82" rx="6" fill="#f7efdb" stroke="#8a7a52" stroke-width="4"/>',
   inside: '<path d="M104 98 L170 98 A66 66 0 0 1 137 155 Z" fill="#ffffff" opacity="0.38"/>' +
     '<path d="M104 98 L71 155 A66 66 0 0 1 38 98 Z" fill="#ffffff" opacity="0.38"/>' +
     '<path d="M104 98 L137 41 A66 66 0 0 1 170 98 Z" fill="#ffffff" opacity="0.38"/>' +
     '<path d="M104 98 L38 98 A66 66 0 0 1 71 41 Z" fill="#ffffff" opacity="0.38"/>' +
     '<circle cx="104" cy="98" r="13" fill="#ffffff" opacity="0.5"/>'
 });

 // popcorn — L184 Chain Lane
 SVG.popcorn = floorStd({
   d: 'M70 106 L170 106 L159 200 Q158 211 147 211 L93 211 Q82 211 81 200 Z',
   c0: '#ffffff', c1: '#f2ede0', c2: '#ddd2b8', outline: '#7c2a22', shadeC: '#8a7a52',
   behind: '<circle cx="82" cy="100" r="17" fill="#fff3c4" stroke="#c99700" stroke-width="4"/>' +
     '<circle cx="108" cy="88" r="20" fill="#fff8dc" stroke="#c99700" stroke-width="4"/>' +
     '<circle cx="135" cy="86" r="19" fill="#fff3c4" stroke="#c99700" stroke-width="4"/>' +
     '<circle cx="159" cy="100" r="16" fill="#fff8dc" stroke="#c99700" stroke-width="4"/>' +
     '<circle cx="121" cy="102" r="17" fill="#fff3c4" stroke="#c99700" stroke-width="4"/>',
   inside: '<path d="M94 108 L98 209 M120 108 L120 211 M146 108 L142 209" stroke="#e84b32" stroke-width="13" opacity="0.85"/>',
   extra: '<circle cx="112" cy="94" r="4" fill="#ffd21f"/><circle cx="140" cy="98" r="4" fill="#ffd21f"/>'
 });

 // ---- Splitworks 7: rigging ----
 // pulley — L186 Split Cars
 SVG.pulley = floorStd({
   d: floorCirc(120, 98, 55),
   c0: '#bfe0f7', c1: '#5b9bd5', c2: '#3574ad', outline: '#1d4e79', shadeC: '#1d4e79',
   behind: '<path d="M168 44 L168 158" stroke="#8a5a20" stroke-width="6" stroke-linecap="round"/>',
   inside: '<circle cx="120" cy="98" r="38" fill="none" stroke="#1d4e79" stroke-width="5" opacity="0.6"/>' +
     '<circle cx="120" cy="98" r="12" fill="#3574ad"/>',
   extra: '<path d="M82 98 L78 40 M158 98 L162 40" stroke="#1d4e79" stroke-width="9" stroke-linecap="round"/>' +
     '<circle cx="120" cy="30" r="13" fill="none" stroke="#1d4e79" stroke-width="7"/>' +
     '<path d="M120 153 L120 170 C120 188 103 192 95 181" fill="none" stroke="#1d4e79" stroke-width="8" stroke-linecap="round"/>'
 });

 // bolt — L187 Locked Split
 SVG.bolt = floorStd({
   d: 'M136 148 L114 186 L70 186 L48 148 L70 110 L114 110 Z',
   c0: '#e8eef2', c1: '#aebcc6', c2: '#8296a3', outline: '#46545f', shadeC: '#46545f',
   behind: '<path d="M116 116 L172 60 L198 86 L142 142 Z" fill="#b9c6cf" stroke="#5d6e7a" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M136 122 L158 100 M148 134 L170 112 M160 146 L182 124" stroke="#5d6e7a" stroke-width="5" stroke-linecap="round"/>',
   inside: '<path d="M114 124 L124 148 L114 172 L70 172 L60 148 L70 124 Z" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.55"/>' +
     '<circle cx="92" cy="148" r="13" fill="#8296a3" opacity="0.7"/>'
 });

 // valve — L188 Split Shift (handwheel valve)
 SVG.valve = floorStd({
   d: floorCirc(120, 82, 57),
   c0: '#ff9a7a', c1: '#e84b32', c2: '#b92c17', outline: '#6e1508', shadeC: '#6e1508',
   inside: '<circle cx="120" cy="82" r="40" fill="#efe6cc"/>' +
     '<path d="' + floorRR(82, 76, 76, 13, 6) + '" fill="#e84b32"/>' +
     '<path d="M92 128 L112 88 L124 88 L112 128 Z" fill="#e84b32"/>' +
     '<path d="M148 128 L128 88 L116 88 L128 128 Z" fill="#e84b32"/>' +
     '<circle cx="120" cy="82" r="13" fill="#e84b32" stroke="#6e1508" stroke-width="4"/>',
   extra: '<rect x="111" y="139" width="18" height="30" fill="#8296a3" stroke="#46545f" stroke-width="4"/>' +
     '<path d="M74 204 L82 168 L158 168 L166 204 Q166 213 157 213 L83 213 Q74 213 74 204 Z" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
     '<path d="M74 188 L166 188" stroke="#46545f" stroke-width="4" opacity="0.6"/>'
 });

 // weldingmask — L189 Limo Parade
 SVG.weldingmask = floorStd({
   d: 'M70 38 L170 38 Q180 38 180 50 L180 148 Q180 198 120 210 Q60 198 60 148 L60 50 Q60 38 70 38 Z',
   c0: '#8499ab', c1: '#3d4f61', c2: '#28394a', outline: '#141f29', shadeC: '#0a1118',
   inside: '<path d="' + floorRR(87, 74, 66, 46, 9) + '" fill="#22303c"/>' +
     '<path d="M94 112 L146 82" stroke="#ffffff" stroke-width="6" opacity="0.4" stroke-linecap="round"/>',
   extra: '<path d="M188 168 L193 182 L207 184 L195 193 L199 207 L188 198 L177 207 L181 184 L167 184 L179 175 Z" fill="#ffd21f" stroke="#c99700" stroke-width="3" stroke-linejoin="round"/>'
 });
 // ================= TRANSITIONAL FILLERS (unclaimed pool stock) =================
 // 24 subjects drawn only for the district pools, never claimed by any
 // level (unique/subjects-filler.js + filler-notes.md). Scripted transform,
 // same as the batches; evaluated strings byte-identical to the art module.
 // ================= MARKET =================
 // sack — burlap produce sack, tied at the neck, produce peeking over the top
 SVG.sack = floorStd({
   d: 'M104 54 Q120 44 136 54 L142 76 C168 94 178 122 174 156 C170 192 148 208 120 208 C92 208 70 192 66 156 C62 122 72 94 98 76 Z',
   c0: '#e3c48c', c1: '#c49a58', c2: '#9c7434', outline: '#6b4a1c', shadeC: '#54380e',
   behind: '<g stroke="#6b4a1c" stroke-width="4"><circle cx="94" cy="58" r="14" fill="#d94f3d"/><circle cx="121" cy="50" r="15" fill="#7cb350"/><circle cx="147" cy="58" r="14" fill="#f2a03d"/></g>',
   inside: '<path d="M70 128 Q120 142 170 128 M74 164 Q120 178 166 164" stroke="#6b4a1c" stroke-width="4" fill="none" opacity="0.4"/>',
   extra: '<path d="M97 68 L143 68 L145 84 L95 84 Z" fill="#8a5f24" stroke="#6b4a1c" stroke-width="4" stroke-linejoin="round"/>' +
     '<path d="M104 54 Q120 66 136 54" stroke="#6b4a1c" stroke-width="5" fill="none" stroke-linecap="round"/>',
   hl: [96, 108, 30, 14, -24, 0.16]
 });

 // woodcrates — stack of slatted wooden crates (one behind, one in front)
 SVG.woodcrates = floorStd({
   d: floorRR(46, 96, 148, 108, 6),
   c0: '#dcb078', c1: '#bd8a44', c2: '#96682a', outline: '#66431a', shadeC: '#4a2f0c',
   behind: '<path d="' + floorRR(64, 44, 112, 54, 5) + '" ' + floorPart('#66431a') + '/>' +
     '<path d="M70 71 L170 71" stroke="#66431a" stroke-width="4" opacity="0.55"/>',
   inside: '<path d="M46 132 L194 132 M46 168 L194 168" stroke="#66431a" stroke-width="6" opacity="0.5"/>' +
     '<path d="M82 96 L82 204 M120 96 L120 204 M158 96 L158 204" stroke="#66431a" stroke-width="4" opacity="0.35"/>',
   hl: [88, 116, 34, 13, -24, 0.16]
 });

 // barrel — wooden barrel with two steel hoops
 SVG.barrel = floorStd({
   d: 'M78 44 C64 84 64 156 78 196 Q120 208 162 196 C176 156 176 84 162 44 Q120 34 78 44 Z',
   c0: '#cf9a52', c1: '#a8742f', c2: '#7d531d', outline: '#4f3410', shadeC: '#3d280a',
   inside: '<ellipse cx="120" cy="45" rx="41" ry="8" fill="#5d3d16"/>' +
     '<path d="M97 40 C88 84 88 156 97 200 M143 40 C152 84 152 156 143 200" stroke="#4f3410" stroke-width="4" fill="none" opacity="0.4"/>' +
     '<rect x="58" y="72" width="124" height="13" fill="#3d4f61"/>' +
     '<rect x="58" y="158" width="124" height="13" fill="#3d4f61"/>',
   hl: [98, 104, 26, 13, -24, 0.15]
 });

 // milkcan — steel milk churn with domed lid and side handles
 SVG.milkcan = floorStd({
   d: 'M94 68 L94 56 Q94 44 106 44 L134 44 Q146 44 146 56 L146 68 C160 86 168 106 168 134 L168 186 Q168 202 152 202 L88 202 Q72 202 72 186 L72 134 C72 106 80 86 94 68 Z',
   c0: '#d7dee2', c1: '#a7bcc4', c2: '#7d99a4', outline: '#3d545e', shadeC: '#26333a',
   inside: '<rect x="70" y="60" width="100" height="11" fill="#3d545e" opacity="0.55"/>' +
     '<path d="M74 150 L166 150" stroke="#3d545e" stroke-width="4" opacity="0.35"/>',
   extra: '<path d="M73 108 Q50 118 73 144 M167 108 Q190 118 167 144" stroke="#3d545e" stroke-width="7" fill="none" stroke-linecap="round"/>',
   hl: [98, 96, 26, 13, -24, 0.22]
 });

 // cabbage — round cabbage with curling leaf veins
 (function () {
   const pts = [];
   for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const r = 78 + (i % 2 ? -5 : 5); pts.push([120 + r * Math.cos(a), 124 + r * Math.sin(a)]); }
   let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
   for (let i = 0; i < 10; i++) { const p = pts[(i + 1) % 10], q = pts[(i + 2) % 10]; d += 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + ((p[0] + q[0]) / 2).toFixed(1) + ' ' + ((p[1] + q[1]) / 2).toFixed(1); }
   d += 'Z';
   SVG.cabbage = floorStd({
     d: d,
     c0: '#bfe3a8', c1: '#8cc873', c2: '#5da24c', outline: '#35702c', shadeC: '#26541f',
     inside: '<path d="M120 66 Q96 110 104 182 M120 66 Q144 110 136 182 M120 60 Q120 130 120 190 M66 108 Q104 128 174 104 M66 148 Q106 132 174 152" stroke="#35702c" stroke-width="4.5" fill="none" opacity="0.45"/>',
     hl: [94, 88, 30, 14, -24, 0.18]
   });
 })();

 // beetroot — round beet with a root tail and leafy top
 SVG.beetroot = floorStd({
   d: 'M120 92 C152 92 174 114 174 144 C174 172 152 192 132 202 C126 210 122 220 120 226 C118 220 114 210 108 202 C88 192 66 172 66 144 C66 114 88 92 120 92 Z',
   c0: '#e0527e', c1: '#bc2a58', c2: '#8c1740', outline: '#5c0d29', shadeC: '#470a20',
   inside: '<path d="M84 132 Q120 148 156 132 M88 162 Q120 176 152 162" stroke="#f2a0bb" stroke-width="4.5" fill="none" opacity="0.5"/>',
   extra: '<g fill="#57a657" stroke="#2f6b2c" stroke-width="4" stroke-linejoin="round">' +
     '<path d="M120 94 C104 74 102 52 110 30 C126 44 128 70 120 94 Z"/>' +
     '<path d="M122 94 C128 68 142 52 160 46 C162 68 148 88 122 94 Z"/>' +
     '<path d="M118 94 C110 70 96 56 78 52 C78 74 94 90 118 94 Z"/></g>',
   hl: [96, 116, 28, 13, -24, 0.18]
 });

 // ================= SIGNAL =================
 // signalflag — yard signal flag on a pole
 SVG.signalflag = floorStd({
   d: 'M86 38 C112 27 134 42 164 33 L164 86 C134 95 112 80 86 90 Z',
   c0: '#ffb066', c1: '#f5821f', c2: '#d96a08', outline: '#8f4a08', shadeC: '#6e3804',
   inside: '<path d="M86 56 C112 46 134 58 164 51 L164 68 C134 76 112 63 86 73 Z" fill="#ffffff" opacity="0.75"/>',
   extra: '<rect x="79" y="30" width="9" height="180" rx="4" fill="#7d5a38" stroke="#54380e" stroke-width="3.5"/>' +
     '<circle cx="83" cy="26" r="8" fill="#f2c14e" stroke="#8f4a08" stroke-width="3.5"/>',
   hl: [108, 52, 24, 10, -18, 0.2]
 });

 // pallet — bare wooden pallet (deck boards over three blocks)
 SVG.pallet = floorStd({
   d: floorRR(42, 116, 156, 70, 4),
   c0: '#e0b87e', c1: '#c29452', c2: '#9c7434', outline: '#66431a', shadeC: '#4a2f0c',
   behind: '<path d="' + floorRR(56, 84, 128, 30, 4) + '" ' + floorPart('#66431a') + '/>',
   inside: '<rect x="58" y="128" width="26" height="46" fill="#66431a" opacity="0.45"/>' +
     '<rect x="107" y="128" width="26" height="46" fill="#66431a" opacity="0.45"/>' +
     '<rect x="156" y="128" width="26" height="46" fill="#66431a" opacity="0.45"/>' +
     '<path d="M42 126 L198 126" stroke="#66431a" stroke-width="5" opacity="0.6"/>',
   hl: [84, 130, 34, 11, -24, 0.15]
 });

 // sawhorse — work sawhorse with hazard-striped beam
 SVG.sawhorse = floorStd({
   d: 'M50 82 L190 82 L190 108 L166 108 L180 202 L157 202 L143 118 L97 118 L83 202 L60 202 L74 108 L50 108 Z',
   c0: '#f7cd55', c1: '#eab54a', c2: '#cf9527', outline: '#7d5a10', shadeC: '#5f430a',
   inside: '<path d="M66 82 L92 108 M104 82 L130 108 M142 82 L168 108" stroke="#37474f" stroke-width="9" opacity="0.8"/>',
   hl: [86, 128, 26, 12, -24, 0.14]
 });

 // paintcan — open paint can, teal paint inside, one drip down the front
 SVG.paintcan = floorStd({
   d: floorRR(74, 84, 92, 120, 9),
   c0: '#d7dee2', c1: '#a7bcc4', c2: '#7d99a4', outline: '#3d545e', shadeC: '#26333a',
   inside: '<ellipse cx="120" cy="88" rx="43" ry="10" fill="#2aa198"/>' +
     '<rect x="72" y="118" width="96" height="15" fill="#e2574c" opacity="0.9"/>' +
     '<path d="M104 133 L104 168 Q104 178 109 178 Q114 178 114 168 L114 133 Z" fill="#2aa198"/>',
   extra: '<path d="M76 86 Q120 34 164 86" stroke="#3d545e" stroke-width="6" fill="none" stroke-linecap="round"/>',
   hl: [96, 150, 24, 12, -24, 0.18]
 });

 // safetyvest — hi-vis vest with reflective bands
 SVG.safetyvest = floorStd({
   d: 'M86 38 L110 30 Q120 44 130 30 L154 38 L174 84 L159 97 L159 206 L81 206 L81 97 L66 84 Z',
   c0: '#e6ee7a', c1: '#ccd64a', c2: '#a8b82e', outline: '#5f6b12', shadeC: '#47510c',
   inside: '<rect x="79" y="128" width="82" height="14" fill="#eceff1" opacity="0.95"/>' +
     '<rect x="79" y="168" width="82" height="14" fill="#eceff1" opacity="0.95"/>' +
     '<rect x="98" y="52" width="11" height="154" fill="#eceff1" opacity="0.8"/>' +
     '<rect x="131" y="52" width="11" height="154" fill="#eceff1" opacity="0.8"/>',
   hl: [98, 76, 24, 11, -24, 0.16]
 });

 // generator — portable generator with panel, outlets and carry handle
 SVG.generator = floorStd({
   d: floorRR(54, 74, 132, 108, 10),
   c0: '#f2705f', c1: '#d63c2e', c2: '#ab2418', outline: '#5f130c', shadeC: '#4a0e08',
   inside: '<rect x="70" y="92" width="58" height="52" rx="6" fill="#37474f" opacity="0.85"/>' +
     '<circle cx="88" cy="112" r="8" fill="#eceff1"/><circle cx="110" cy="112" r="8" fill="#eceff1"/>' +
     '<circle cx="99" cy="132" r="5" fill="#f2c14e"/>' +
     '<path d="M142 100 L172 100 M142 116 L172 116 M142 132 L172 132" stroke="#5f130c" stroke-width="6" opacity="0.55"/>',
   extra: '<path d="M84 74 Q120 44 156 74" stroke="#37474f" stroke-width="9" fill="none" stroke-linecap="round"/>' +
     '<path d="M62 182 L62 198 M178 182 L178 198" stroke="#37474f" stroke-width="10" stroke-linecap="round"/>',
   hl: [84, 92, 26, 11, -24, 0.15]
 });

 // ================= FERRY =================
 // fishnet — draped fishing net with cork floats along the top rope
 SVG.fishnet = floorStd({
   d: floorRR(50, 62, 140, 126, 12),
   c0: '#e2d0a4', c1: '#c8ad74', c2: '#a5854e', outline: '#6e5830', shadeC: '#54421f',
   inside: (function () {
     let s = '';
     for (let x = -160; x < 260; x += 24) {
       s += '<path d="M' + x + ' 56 L' + (x + 70) + ' 194 M' + (x + 70) + ' 56 L' + x + ' 194" stroke="#4d7d8c" stroke-width="3.4" opacity="0.55"/>';
     }
     return s;
   })(),
   extra: '<path d="M46 62 Q120 44 194 62" stroke="#6e5830" stroke-width="7" fill="none" stroke-linecap="round"/>' +
     '<g fill="#f5821f" stroke="#8f4a08" stroke-width="3.5"><circle cx="66" cy="56" r="10"/><circle cx="102" cy="50" r="10"/><circle cx="138" cy="50" r="10"/><circle cx="174" cy="56" r="10"/></g>' +
     '<g fill="#546e7a" stroke="#37474f" stroke-width="3"><circle cx="78" cy="190" r="7"/><circle cx="120" cy="194" r="7"/><circle cx="162" cy="190" r="7"/></g>',
   hl: [88, 84, 30, 12, -24, 0.13]
 });

 // glassfloat — round glass fishing float in a rope net
 SVG.glassfloat = floorStd({
   d: floorCirc(120, 124, 78),
   c0: '#8fe0c8', c1: '#45b394', c2: '#26856a', outline: '#14523e', shadeC: '#0d3d2d',
   inside: '<path d="M52 92 Q120 122 188 92 M52 156 Q120 126 188 156 M92 52 Q108 124 92 196 M148 52 Q132 124 148 196" stroke="#8a744a" stroke-width="6.5" fill="none" opacity="0.8"/>',
   extra: '<circle cx="120" cy="38" r="11" fill="none" stroke="#8a744a" stroke-width="6"/>',
   hl: [92, 88, 32, 15, -24, 0.22]
 });

 // sailbundle — furled sail lashed to its boom
 SVG.sailbundle = floorStd({
   d: 'M40 104 C72 88 168 88 200 104 C205 121 200 138 187 147 C148 161 92 161 53 147 C40 138 35 121 40 104 Z',
   c0: '#f6ecd8', c1: '#e0cda6', c2: '#c2a678', outline: '#7d6540', shadeC: '#5f4c2a',
   inside: '<path d="M48 122 Q120 138 192 122" stroke="#7d6540" stroke-width="4" fill="none" opacity="0.4"/>',
   extra: '<g fill="#7d5a38" stroke="#54380e" stroke-width="3.5"><rect x="80" y="94" width="11" height="58" rx="4"/><rect x="115" y="90" width="11" height="66" rx="4"/><rect x="150" y="94" width="11" height="58" rx="4"/></g>' +
     '<rect x="34" y="168" width="172" height="11" rx="5" fill="#a8742f" stroke="#54380e" stroke-width="3.5"/>',
   hl: [88, 106, 32, 11, -16, 0.16]
 });

 // pilings — three pier pilings with a rope swag, waterline at the base
 SVG.pilings = floorStd({
   d: 'M56 54 L88 54 L88 172 L108 172 L108 42 L140 42 L140 172 L160 172 L160 54 L192 54 L192 198 L56 198 Z',
   c0: '#bb9264', c1: '#96703f', c2: '#75552a', outline: '#453114', shadeC: '#33240d',
   inside: '<rect x="50" y="166" width="148" height="34" fill="#2e8ba8" opacity="0.6"/>' +
     '<path d="M64 84 L80 84 M64 120 L80 120 M116 74 L132 74 M116 116 L132 116 M168 84 L184 84 M168 120 L184 120" stroke="#453114" stroke-width="4" opacity="0.4"/>',
   extra: '<path d="M72 88 Q124 122 176 88" stroke="#d9c39a" stroke-width="8" fill="none" stroke-linecap="round"/>' +
     '<path d="M72 88 Q124 122 176 88" stroke="#8a744a" stroke-width="2.6" fill="none" stroke-dasharray="5 6"/>',
   hl: [76, 70, 20, 10, -24, 0.13]
 });

 // pennant — a string of triangular pennant flags (scaffolding bunting)
 (function () {
   const cols = ['#e2574c', '#f2a03d', '#2aa198', '#7d5fc0', '#57a657'];
   const top = function (t) { return 58 + 30 * (1 - Math.pow(2 * t - 1, 2)); }; // catenary y at t
   let d = '', extras = '';
   for (let i = 0; i < 5; i++) {
     const t0 = 0.06 + i * 0.176, t1 = t0 + 0.15, tm = (t0 + t1) / 2;
     const x0 = 36 + t0 * 168, x1 = 36 + t1 * 168;
     const y0 = top(t0), y1 = top(t1);
     const tipx = 36 + tm * 168, tipy = top(tm) + 44;
     d += 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L' + tipx.toFixed(1) + ' ' + tipy.toFixed(1) + ' Z';
     extras += '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L' + tipx.toFixed(1) + ' ' + tipy.toFixed(1) + ' Z" fill="' + cols[i] + '" stroke="#54421f" stroke-width="3.4" stroke-linejoin="round"/>';
   }
   // pennant tips reach ~y130; add a hanging second row? no: single row, add tail ribbons
   SVG.pennant = floorStd({
     d: d,
     c0: '#e8e3d5', c1: '#cfc7ae', c2: '#b0a67f', outline: '#54421f', shadeC: '#54421f', shadeOp: 0.12,
     extra: '<path d="M34 60 Q120 96 206 60" stroke="#8a744a" stroke-width="6" fill="none" stroke-linecap="round"/>' + extras +
       '<rect x="30" y="34" width="8" height="150" rx="4" fill="#7d5a38" stroke="#54380e" stroke-width="3"/>' +
       '<rect x="202" y="34" width="8" height="150" rx="4" fill="#7d5a38" stroke="#54380e" stroke-width="3"/>',
     hl: [90, 70, 26, 10, -24, 0.1]
   });
 })();

 // kelp — kelp fronds rising from a holdfast, one float bulb
 SVG.kelp = floorStd({
   d: 'M103 212 C91 172 117 150 105 112 C97 85 109 58 120 32 C133 58 145 85 137 112 C125 150 151 172 139 212 Q121 220 103 212 Z',
   c0: '#63cc96', c1: '#37a96c', c2: '#1f7a49', outline: '#0f4d2c', shadeC: '#0a3820',
   inside: '<path d="M121 44 C112 90 130 130 121 206" stroke="#0f4d2c" stroke-width="4.5" fill="none" opacity="0.45"/>',
   extra: '<path d="M100 214 C84 184 96 160 86 132 C80 114 88 96 96 84 C108 102 106 124 100 142 C94 164 108 188 104 214 Z" fill="#2e9e66" stroke="#0f4d2c" stroke-width="4" stroke-linejoin="round" opacity="0.9"/>' +
     '<path d="M142 214 C158 184 146 160 156 132 C162 114 154 96 146 84 C134 102 136 124 142 142 C148 164 134 188 138 214 Z" fill="#2e9e66" stroke="#0f4d2c" stroke-width="4" stroke-linejoin="round" opacity="0.9"/>' +
     '<circle cx="120" cy="30" r="13" fill="#f2a03d" stroke="#8f4a08" stroke-width="4"/>',
   hl: [108, 84, 20, 11, -24, 0.16]
 });

 // ================= TERMINUS =================
 // bench — green park bench: two backrest slats with a real gap, seat slat,
 // armrests and legs as separate subpaths (attempt 1 was one solid block and
 // read as a torii gate, which is a claimed subject — redrawn slatted)
 SVG.bench = floorStd({
   d: floorRR(58, 50, 124, 17, 7) + ' ' + floorRR(58, 79, 124, 15, 7) + ' ' +
      floorRR(48, 128, 144, 17, 8) + ' ' + floorRR(50, 102, 13, 30, 6) + ' ' + floorRR(177, 102, 13, 30, 6) + ' ' +
      floorRR(64, 145, 15, 61, 5) + ' ' + floorRR(161, 145, 15, 61, 5),
   c0: '#7cc47f', c1: '#4caf50', c2: '#35823a', outline: '#1d5621', shadeC: '#143d17',
   hl: [84, 56, 30, 9, -24, 0.14]
 });

 // hydrant — fire hydrant with side caps and top nut
 SVG.hydrant = floorStd({
   d: 'M97 86 L97 72 Q97 57 109 55 L109 45 Q109 35 120 35 Q131 35 131 45 L131 55 Q143 57 143 72 L143 86 C155 98 162 113 162 133 L162 187 Q162 201 148 201 L92 201 Q78 201 78 187 L78 133 C78 113 85 98 97 86 Z',
   c0: '#f2705f', c1: '#d63c2e', c2: '#ab2418', outline: '#5f130c', shadeC: '#4a0e08',
   inside: '<path d="M80 150 L160 150 M82 176 L158 176" stroke="#5f130c" stroke-width="4.5" opacity="0.4"/>',
   extra: '<circle cx="72" cy="122" r="13" fill="#cfd8dc" stroke="#37474f" stroke-width="4"/>' +
     '<circle cx="168" cy="122" r="13" fill="#cfd8dc" stroke="#37474f" stroke-width="4"/>' +
     '<circle cx="120" cy="112" r="14" fill="#cfd8dc" stroke="#37474f" stroke-width="4"/>' +
     '<circle cx="120" cy="30" r="7" fill="#f2c14e" stroke="#5f130c" stroke-width="3.5"/>',
   hl: [102, 92, 22, 11, -24, 0.16]
 });

 // awning — striped shop awning with a scalloped edge
 SVG.awning = floorStd({
   d: 'M46 82 Q120 28 194 82 L194 110 C182 97 170 97 160 110 C148 97 136 97 128 110 C116 97 104 97 96 110 C84 97 72 97 64 110 C54 97 46 97 46 110 Z',
   c0: '#f28b7d', c1: '#e2574c', c2: '#c53a30', outline: '#7d1f16', shadeC: '#5f130c',
   inside: '<path d="M76 52 L84 108 M104 40 L108 110 M136 40 L132 110 M164 52 L156 108" stroke="#ffffff" stroke-width="13" opacity="0.55"/>',
   extra: '<path d="M58 118 L44 168 M182 118 L196 168" stroke="#37474f" stroke-width="6" stroke-linecap="round"/>',
   hl: [88, 58, 30, 10, -24, 0.14]
 });

 // signpost — post with two blank direction boards (no words, arrows only)
 SVG.signpost = floorStd({
   d: 'M114 30 L126 30 L126 50 L184 50 L201 64 L184 78 L126 78 L126 100 L64 100 L47 114 L64 128 L114 128 Z',
   c0: '#66bb6a', c1: '#43a047', c2: '#2e7d32', outline: '#1b4d1e', shadeC: '#123615',
   inside: '<path d="M134 64 L176 64 M106 114 L72 114" stroke="#ffffff" stroke-width="5" opacity="0.55"/>',
   extra: '<path d="M114 128 L126 128 L126 208 L114 208 Z" ' + floorPart('#1b4d1e', 4) + '/>' +
     '<circle cx="120" cy="24" r="8" fill="#f2c14e" stroke="#1b4d1e" stroke-width="3.5"/>',
   hl: [140, 56, 22, 9, -24, 0.15]
 });

 // manhole — round iron manhole cover with ring and dot pattern
 SVG.manhole = floorStd({
   d: floorCirc(120, 120, 84),
   c0: '#aebec6', c1: '#7d99a4', c2: '#546e7a', outline: '#26333a', shadeC: '#1a242a',
   inside: (function () {
     let s = '<circle cx="120" cy="120" r="62" fill="none" stroke="#26333a" stroke-width="5" opacity="0.55"/>' +
       '<circle cx="120" cy="120" r="34" fill="none" stroke="#26333a" stroke-width="4.5" opacity="0.5"/>';
     const pts = [[120, 78], [156, 92], [170, 128], [156, 162], [120, 176], [84, 162], [70, 128], [84, 92]];
     for (const p of pts) s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="#26333a" opacity="0.5"/>';
     return s;
   })(),
   hl: [92, 84, 32, 14, -24, 0.16]
 });

 // litterbin — slatted street litter bin with a dark top opening
 SVG.litterbin = floorStd({
   d: 'M76 68 L164 68 L157 194 Q156 208 142 208 L98 208 Q84 208 83 194 Z',
   c0: '#7cc47f', c1: '#4caf50', c2: '#35823a', outline: '#1d5621', shadeC: '#143d17',
   inside: '<ellipse cx="120" cy="72" rx="42" ry="9" fill="#143d17"/>' +
     '<path d="M94 76 L97 204 M120 78 L120 206 M146 76 L143 204" stroke="#1d5621" stroke-width="5" opacity="0.5"/>' +
     '<rect x="74" y="98" width="92" height="11" fill="#eceff1" opacity="0.85"/>',
   hl: [96, 130, 24, 12, -24, 0.14]
 });

 // ================= UNIQUE BATCH 3 (levels 201-300, new subjects) =================
 // Scripted transform of unique/subjects-batch3.js (helper names renamed
 // to the game's floor-prefixed ones); evaluated strings byte-identical
 // to the canonical art module (equivalence harness in the PR).
   // ================= BATCH 3 SUBJECTS =================
   // ---- Market 8-12: orchard & grove ----
   // sunflower — L202 Market Morning (a flower; distinct from batch 1's `sun`)
   (function () {
     let petals = '';
     for (let i = 0; i < 12; i++) {
       petals += '<ellipse cx="120" cy="52" rx="11" ry="26" transform="rotate(' + (i * 30) + ' 120 92)" fill="#f7b731" stroke="#b57f14" stroke-width="3.5"/>';
     }
     SVG.sunflower = floorStd({
       d: floorCirc(120, 92, 30),
       c0: '#8a5a28', c1: '#6e4520', c2: '#4d2f14', outline: '#33200c', shadeC: '#33200c',
       behind: petals,
       inside: '<circle cx="108" cy="84" r="3.4" fill="#3a2410"/><circle cx="126" cy="80" r="3.4" fill="#3a2410"/><circle cx="136" cy="94" r="3.4" fill="#3a2410"/><circle cx="114" cy="100" r="3.4" fill="#3a2410"/><circle cx="98" cy="98" r="3" fill="#3a2410"/><circle cx="128" cy="106" r="3" fill="#3a2410"/>',
       extra: '<path d="M120 122 Q116 168 122 210" stroke="#3f9142" stroke-width="9" fill="none" stroke-linecap="round"/>' +
         '<path d="M120 168 Q88 160 74 138 Q100 134 120 152 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M122 186 Q152 176 164 156 Q138 152 122 170 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>',
       hl: [108, 82, 20, 10, -24, 0.14]
     });
   })();

   // wateringcan — L203 Tour Group
   SVG.wateringcan = floorStd({
     d: 'M84 106 L156 106 L150 198 Q149 208 139 208 L101 208 Q91 208 90 198 Z',
     c0: '#7cc47f', c1: '#58b368', c2: '#3c8a4c', outline: '#256b2c', shadeC: '#1d4d24',
     behind: '<path d="M86 124 L42 96 L32 118 L78 152 Z" fill="#58b368" stroke="#256b2c" stroke-width="5" stroke-linejoin="round"/>' +
       '<ellipse cx="36" cy="106" rx="10" ry="17" transform="rotate(-38 36 106)" fill="#3c8a4c" stroke="#256b2c" stroke-width="4"/>',
     inside: '<path d="M92 150 L148 150" stroke="#256b2c" stroke-width="4" opacity="0.4"/>',
     extra: '<path d="M94 106 Q120 62 146 106" stroke="#256b2c" stroke-width="8" fill="none" stroke-linecap="round"/>' +
       '<circle cx="30" cy="134" r="3" fill="#7fc4de"/><circle cx="22" cy="148" r="2.6" fill="#7fc4de"/><circle cx="38" cy="150" r="2.6" fill="#7fc4de"/>'
   });

   // flowerpot — L204 Paint Party
   SVG.flowerpot = floorStd({
     d: 'M84 126 L156 126 L148 202 Q147 212 137 212 L103 212 Q93 212 92 202 Z',
     c0: '#e8895a', c1: '#d96c3a', c2: '#b34d20', outline: '#6e2a10', shadeC: '#571f0a',
     behind: '<path d="M120 108 L120 74" stroke="#3f9142" stroke-width="7" stroke-linecap="round"/>' +
       '<path d="M104 80 Q102 50 120 40 Q138 50 136 80 Q128 88 120 88 Q112 88 104 80 Z" fill="#e2486b" stroke="#8e2440" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M118 74 Q96 66 90 48 Q112 50 120 64 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="3.5" stroke-linejoin="round"/>',
     inside: '<path d="M94 168 L146 168" stroke="#6e2a10" stroke-width="4" opacity="0.35"/>',
     extra: '<path d="' + floorRR(74, 104, 92, 26, 9) + '" fill="#c85a28" stroke="#6e2a10" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M84 117 L156 117" stroke="#ffb98a" stroke-width="4" opacity="0.6"/>'
   });

   // basket — L205 Chain Lane
   SVG.basket = floorStd({
     d: 'M60 114 L180 114 L168 196 Q166 210 152 210 L88 210 Q74 210 72 196 Z',
     c0: '#e3b96e', c1: '#c99a58', c2: '#a97a3e', outline: '#5f3d12', shadeC: '#5f3d12',
     behind: '<circle cx="94" cy="102" r="16" fill="#e23b2a" stroke="#8f1f16" stroke-width="4"/>' +
       '<circle cx="128" cy="94" r="17" fill="#f28c28" stroke="#9a5410" stroke-width="4"/>' +
       '<circle cx="158" cy="104" r="15" fill="#e23b2a" stroke="#8f1f16" stroke-width="4"/>' +
       '<path d="M128 78 Q132 64 146 60" stroke="#3f9142" stroke-width="5" fill="none" stroke-linecap="round"/>',
     inside: '<path d="M64 142 L176 142 M68 172 L172 172" stroke="#5f3d12" stroke-width="4" opacity="0.4"/>' +
       '<path d="M92 116 L96 208 M120 116 L120 208 M148 116 L144 208" stroke="#5f3d12" stroke-width="3.5" opacity="0.3"/>',
     extra: '<path d="M68 114 Q120 52 172 114" stroke="#8a5c22" stroke-width="9" fill="none" stroke-linecap="round"/>'
   });

   // ciderpress — L206 Market Rush (finale)
   SVG.ciderpress = floorStd({
     d: 'M92 146 L148 146 L144 206 Q143 214 135 214 L105 214 Q97 214 96 206 Z',
     c0: '#c99a58', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     inside: '<path d="M94 172 L146 172 M95 194 L145 194" stroke="#5f3d12" stroke-width="4" opacity="0.45"/>',
     extra: '<rect x="72" y="66" width="13" height="146" fill="#8a5a28" stroke="#5f3d12" stroke-width="4"/>' +
       '<rect x="155" y="66" width="13" height="146" fill="#8a5a28" stroke="#5f3d12" stroke-width="4"/>' +
       '<path d="' + floorRR(60, 48, 120, 22, 7) + '" fill="#a5713d" stroke="#5f3d12" stroke-width="5" stroke-linejoin="round"/>' +
       '<rect x="113" y="70" width="14" height="42" fill="#8296a3" stroke="#46545f" stroke-width="4"/>' +
       '<path d="M84 88 L156 88" stroke="#46545f" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="82" cy="88" r="8" fill="#2f3e46"/><circle cx="158" cy="88" r="8" fill="#2f3e46"/>' +
       '<path d="' + floorRR(94, 128, 52, 14, 5) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="66" cy="204" r="9" fill="#e23b2a"/><circle cx="176" cy="204" r="9" fill="#f28c28"/>'
   });

   // beehive — L222 Market Morning
   SVG.beehive = floorStd({
     d: 'M62 206 Q56 118 84 82 Q104 56 120 54 Q136 56 156 82 Q184 118 178 206 Z',
     c0: '#f7cd63', c1: '#f2b234', c2: '#d99a1e', outline: '#7a5410', shadeC: '#7a5410',
     inside: '<path d="M64 108 Q120 92 176 108 M60 140 Q120 124 180 140 M60 172 Q120 156 180 172" stroke="#a87414" stroke-width="5" fill="none" opacity="0.55"/>',
     extra: '<path d="M104 206 Q106 178 120 178 Q134 178 136 206 Z" fill="#4a2f0c"/>' +
       '<circle cx="66" cy="66" r="7" fill="#3a3a42"/><ellipse cx="58" cy="58" rx="7" ry="4.4" fill="#ffffff" opacity="0.75" transform="rotate(-30 58 58)"/>' +
       '<circle cx="176" cy="84" r="6" fill="#3a3a42"/><ellipse cx="184" cy="77" rx="6" ry="4" fill="#ffffff" opacity="0.75" transform="rotate(-24 184 77)"/>'
   });

   // scarecrow — L223 Tour Group
   SVG.scarecrow = floorStd({
     d: 'M95 106 L145 106 L153 210 L87 210 Z',
     c0: '#7ea6dd', c1: '#5b84c4', c2: '#3f66a3', outline: '#2c4a78', shadeC: '#223a5e',
     behind: '<rect x="48" y="110" width="144" height="13" rx="6" fill="#5b84c4" stroke="#2c4a78" stroke-width="4"/>' +
       '<path d="M48 116 L34 104 M48 118 L36 124 M192 116 L206 104 M192 118 L204 124" stroke="#f2c14e" stroke-width="5" stroke-linecap="round"/>',
     inside: '<path d="M120 108 L120 208 M97 156 L143 156" stroke="#2c4a78" stroke-width="4" opacity="0.4"/>' +
       '<rect x="102" y="168" width="17" height="17" fill="#e2574c" opacity="0.85"/>',
     extra: '<circle cx="120" cy="76" r="21" fill="#f2c14e" stroke="#a87414" stroke-width="4"/>' +
       '<circle cx="113" cy="73" r="2.6" fill="#3a2a10"/><circle cx="127" cy="73" r="2.6" fill="#3a2a10"/>' +
       '<path d="M108 84 Q120 90 132 84" stroke="#3a2a10" stroke-width="3" fill="none" stroke-linecap="round"/>' +
       '<ellipse cx="120" cy="52" rx="34" ry="7" fill="#b0502f" stroke="#6e2a10" stroke-width="4"/>' +
       '<path d="M98 52 L104 26 Q105 20 112 20 L128 20 Q135 20 136 26 L142 52 Z" fill="#c85a28" stroke="#6e2a10" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M94 204 L88 218 M146 204 L152 218" stroke="#f2c14e" stroke-width="5" stroke-linecap="round"/>'
   });

   // gardenfork — L224 Paint Party
   SVG.gardenfork = floorStd({
     d: 'M100 82 Q100 42 120 42 Q140 42 140 82 L127 82 Q127 58 120 58 Q113 58 113 82 Z M113 82 L127 82 L127 176 Q127 184 120 184 Q113 184 113 176 Z',
     c0: '#d9b57e', c1: '#c99a58', c2: '#a97a3e', outline: '#6e4c1e', shadeC: '#6e4c1e',
     extra: '<path d="' + floorRR(92, 176, 56, 11, 4) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<rect x="94" y="187" width="8" height="36" fill="#b9c6cf" stroke="#46545f" stroke-width="3.5"/>' +
       '<rect x="108" y="187" width="8" height="40" fill="#b9c6cf" stroke="#46545f" stroke-width="3.5"/>' +
       '<rect x="122" y="187" width="8" height="40" fill="#b9c6cf" stroke="#46545f" stroke-width="3.5"/>' +
       '<rect x="136" y="187" width="8" height="36" fill="#b9c6cf" stroke="#46545f" stroke-width="3.5"/>'
   });

   // hoe — L225 Chain Lane
   SVG.hoe = floorStd({
     d: 'M140 26 L156 36 L98 148 L84 140 Z',
     c0: '#d9b57e', c1: '#c99a58', c2: '#a97a3e', outline: '#6e4c1e', shadeC: '#6e4c1e',
     extra: '<path d="M86 138 L100 146 L78 192 Q74 202 64 197 L40 184 Q32 179 37 169 L54 134 Z" fill="#b9c6cf" stroke="#5f7280" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(76, 128, 26, 15, 5) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round" transform="rotate(48 89 135)"/>'
   });

   // greenhouse — L226 Market Rush (finale)
   SVG.greenhouse = floorStd({
     d: 'M52 210 L52 116 L120 64 L188 116 L188 210 Z',
     c0: '#dff4f7', c1: '#a8d8e8', c2: '#7fb8cc', outline: '#3e6b7a', shadeC: '#3e6b7a', shadeOp: 0.18,
     inside: '<path d="M86 88 L86 210 M154 88 L154 210 M120 64 L120 146 M52 150 L188 150 M52 182 L188 182" stroke="#3e6b7a" stroke-width="4" opacity="0.5"/>' +
       '<circle cx="76" cy="196" r="13" fill="#4f9e57" opacity="0.85"/><circle cx="164" cy="196" r="13" fill="#4f9e57" opacity="0.85"/><circle cx="94" cy="200" r="10" fill="#69b96a" opacity="0.85"/><circle cx="146" cy="200" r="10" fill="#69b96a" opacity="0.85"/>',
     extra: '<path d="' + floorRR(105, 158, 30, 52, 4) + '" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="56" r="7" fill="#f2b234" stroke="#8a5f10" stroke-width="3.5"/>'
   });

   // grapevine — L242 Market Morning (a trellised vine; distinct from batch 1's `grapes`)
   SVG.grapevine = floorStd({
     d: 'M120 92 Q160 106 154 142 Q150 170 130 180 Q121 198 111 180 Q90 170 86 142 Q80 106 120 92 Z',
     c0: '#a37fd1', c1: '#7d4fb3', c2: '#5b2f8a', outline: '#3a1c5c', shadeC: '#2c1247',
     behind: '<rect x="113" y="26" width="14" height="76" fill="#8a5a28" stroke="#5f3d12" stroke-width="4"/>' +
       '<path d="' + floorRR(58, 30, 124, 13, 6) + '" fill="#a5713d" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>',
     inside: '<circle cx="104" cy="126" r="10" fill="#9668cc" opacity="0.8"/><circle cx="130" cy="118" r="10" fill="#9668cc" opacity="0.7"/><circle cx="118" cy="142" r="10" fill="#9668cc" opacity="0.8"/><circle cx="100" cy="152" r="9" fill="#8a55c2" opacity="0.8"/><circle cx="138" cy="146" r="9" fill="#8a55c2" opacity="0.7"/>',
     extra: '<path d="M96 66 Q64 58 52 34 Q82 30 98 48 Q104 60 96 66 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M146 62 Q176 50 184 28 Q156 28 142 44 Q138 58 146 62 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M128 44 Q146 30 160 38" stroke="#5f3d12" stroke-width="4" fill="none" stroke-linecap="round"/>'
   });

   // seedpacket — L243 Tour Group
   SVG.seedpacket = floorStd({
     d: floorRR(74, 54, 92, 138, 10),
     c0: '#f2715c', c1: '#e2574c', c2: '#c23b2e', outline: '#8f241a', shadeC: '#701a12',
     inside: '<circle cx="120" cy="106" r="24" fill="#fff6da"/>' +
       '<path d="M104 118 Q108 92 120 86 Q132 92 136 118 Q128 124 120 124 Q112 124 104 118 Z" fill="#f2b234"/>' +
       '<path d="M120 124 L120 134" stroke="#3f9142" stroke-width="4" stroke-linecap="round"/>' +
       '<path d="M86 168 L154 168 M86 180 L140 180" stroke="#fff6da" stroke-width="5" opacity="0.55"/>',
     extra: '<path d="M78 62 L92 52 L104 62 L116 52 L128 62 L140 52 L152 62 L162 54" stroke="#8f241a" stroke-width="4" fill="none" stroke-linejoin="round"/>' +
       '<circle cx="176" cy="196" r="4" fill="#8a5a28"/><circle cx="188" cy="206" r="3.4" fill="#8a5a28"/><circle cx="164" cy="208" r="3.4" fill="#8a5a28"/>'
   });

   // herbs — L244 Paint Party (attempt 2: individual sprigs fanning from
   // a twine tie, so it reads as a bundle, not a topiary ball)
   SVG.herbs = floorStd({
     d: 'M120 16 Q139 58 129 106 Q120 122 111 106 Q101 58 120 16 Z',
     c0: '#8fd18b', c1: '#69b96a', c2: '#43914a', outline: '#256b2c', shadeC: '#1d4d24',
     inside: '<path d="M120 26 L120 104" stroke="#2c6b34" stroke-width="3.5" opacity="0.6"/>',
     behind: '<path d="M92 30 Q104 74 100 112 Q92 124 86 108 Q78 62 92 30 Z" fill="#5da85e" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M148 30 Q162 62 154 108 Q148 124 140 112 Q136 74 148 30 Z" fill="#5da85e" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M66 62 Q82 92 84 118 Q74 128 66 112 Q56 84 66 62 Z" fill="#7cc47f" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M174 62 Q184 84 174 112 Q166 128 156 118 Q158 92 174 62 Z" fill="#7cc47f" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>',
     extra: '<path d="M102 116 L108 158 M120 118 L120 162 M138 116 L132 158" stroke="#7ba05b" stroke-width="6" stroke-linecap="round"/>' +
       '<path d="' + floorRR(97, 156, 46, 17, 6) + '" fill="#e2574c" stroke="#8f241a" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M143 164 Q158 158 162 146" stroke="#8f241a" stroke-width="4" fill="none" stroke-linecap="round"/>' +
       '<path d="M108 186 Q112 198 106 206 M124 188 Q128 200 122 208" stroke="#b8a67e" stroke-width="4" fill="none" stroke-linecap="round"/>'
   });

   // garlic — L245 Chain Lane
   SVG.garlic = floorStd({
     d: 'M120 58 Q129 82 147 98 Q168 117 161 152 Q154 191 120 197 Q86 191 79 152 Q72 117 93 98 Q111 82 120 58 Z',
     c0: '#fbf7ea', c1: '#f1e8d2', c2: '#d8c9a6', outline: '#9a8a68', shadeC: '#9a8a68', shadeOp: 0.22,
     inside: '<path d="M120 66 Q112 120 118 192 M96 92 Q100 140 106 184 M144 92 Q140 140 134 184" stroke="#c4b28c" stroke-width="4" fill="none" opacity="0.7"/>',
     extra: '<path d="M104 198 L108 210 M120 200 L120 213 M136 198 L132 210" stroke="#b8a67e" stroke-width="4" stroke-linecap="round"/>'
   });

   // appletree — L246 Market Rush (finale) (a tree; distinct from batch 1's `apple`)
   SVG.appletree = floorStd({
     d: floorSmoothClosed([[120, 18], [158, 26], [184, 54], [188, 92], [170, 122], [140, 138], [104, 138], [72, 124], [52, 94], [56, 54], [84, 26]]),
     c0: '#7cc47f', c1: '#4f9e57', c2: '#2f7a3c', outline: '#1f4d26', shadeC: '#173d1e',
     inside: '<circle cx="88" cy="60" r="17" fill="#43914a" opacity="0.65"/><circle cx="152" cy="66" r="15" fill="#43914a" opacity="0.6"/><circle cx="120" cy="106" r="16" fill="#43914a" opacity="0.55"/>',
     extra: '<path d="M112 132 L115 208 Q115 214 121 214 L124 214 Q130 214 129 206 L128 132 Q120 124 112 132 Z" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M116 156 Q96 144 88 128 M126 150 Q146 140 154 122" stroke="#5f3d12" stroke-width="6" fill="none" stroke-linecap="round"/>' +
       '<circle cx="92" cy="88" r="9" fill="#e23b2a" stroke="#8f1f16" stroke-width="3.5"/><circle cx="140" cy="46" r="9" fill="#e23b2a" stroke="#8f1f16" stroke-width="3.5"/><circle cx="162" cy="100" r="9" fill="#e23b2a" stroke="#8f1f16" stroke-width="3.5"/><circle cx="76" cy="46" r="8" fill="#e23b2a" stroke="#8f1f16" stroke-width="3.5"/><circle cx="126" cy="82" r="8" fill="#f28c28" stroke="#9a5410" stroke-width="3.5"/>',
     hl: [92, 44, 34, 15, -24, 0.16]
   });

   // olivebranch — L262 Market Morning
   SVG.olivebranch = floorStd({
     d: 'M66 176 Q78 82 172 48 Q188 43 186 58 Q178 146 94 186 Q72 194 66 176 Z',
     c0: '#bcd2ae', c1: '#93b57f', c2: '#6d9159', outline: '#476b35', shadeC: '#38542a',
     inside: '<path d="M80 168 Q104 92 172 60" stroke="#5d8147" stroke-width="4.5" fill="none" opacity="0.65"/>',
     extra: '<path d="M96 132 Q66 128 52 106 Q80 102 96 116 Z" fill="#7ba05b" stroke="#476b35" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="128" cy="112" r="11" fill="#5b4a8a" stroke="#372a55" stroke-width="4"/>' +
       '<circle cx="152" cy="92" r="10" fill="#7ba05b" stroke="#476b35" stroke-width="4"/>' +
       '<circle cx="112" cy="140" r="9" fill="#6d9159" stroke="#476b35" stroke-width="4"/>'
   });

   // birdhouse — L263 Tour Group
   SVG.birdhouse = floorStd({
     d: 'M78 94 L162 94 L162 176 Q162 186 152 186 L88 186 Q78 186 78 176 Z',
     c0: '#8fc1ee', c1: '#6db3e8', c2: '#4a8fc9', outline: '#2c5a85', shadeC: '#22486b',
     behind: '<rect x="111" y="186" width="18" height="28" fill="#8a5a28" stroke="#5f3d12" stroke-width="4"/>' +
       '<path d="' + floorRR(84, 208, 72, 10, 4) + '" fill="#a5713d" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>',
     inside: '<path d="M78 150 L162 150" stroke="#2c5a85" stroke-width="4" opacity="0.4"/>',
     extra: '<path d="M64 100 L120 48 L176 100 L158 100 L120 64 L82 100 Z" fill="#b0502f" stroke="#6e2a10" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="124" r="15" fill="#20303c" stroke="#2c5a85" stroke-width="4"/>' +
       '<rect x="112" y="146" width="16" height="6" rx="3" fill="#5f3d12"/>'
   });

   // plum — L264 Paint Party
   SVG.plum = floorStd({
     d: 'M118 74 Q158 74 163 116 Q167 158 132 176 Q98 192 74 162 Q54 136 68 102 Q82 74 118 74 Z',
     c0: '#9a6bc0', c1: '#74419e', c2: '#4f256e', outline: '#331647', shadeC: '#24103a',
     inside: '<path d="M104 78 Q96 118 106 168" stroke="#4f256e" stroke-width="5" fill="none" opacity="0.6"/>',
     extra: '<circle cx="172" cy="172" r="25" fill="#5f3291" stroke="#331647" stroke-width="5"/>' +
       '<path d="M120 74 Q122 56 136 48" stroke="#5f3d12" stroke-width="6" fill="none" stroke-linecap="round"/>' +
       '<path d="M136 50 Q160 38 176 48 Q164 66 142 62 Q134 56 136 50 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>',
     hl: [94, 96, 26, 12, -24, 0.22]
   });

   // chestnut — L265 Chain Lane
   SVG.chestnut = floorStd({
     d: floorSmoothClosed([[120, 62], [140, 70], [162, 66], [166, 88], [182, 100], [172, 118], [182, 138], [160, 148], [156, 170], [134, 164], [118, 180], [102, 162], [80, 168], [76, 146], [58, 134], [70, 116], [58, 96], [78, 86], [82, 64], [102, 72]]),
     c0: '#93b57f', c1: '#7ba05b', c2: '#5d8147', outline: '#476b35', shadeC: '#38542a',
     inside: '<ellipse cx="120" cy="128" rx="31" ry="27" fill="#a85f28" stroke="#6e3a12" stroke-width="4.5"/>' +
       '<ellipse cx="108" cy="118" rx="10" ry="6" fill="#e8b07a" opacity="0.8" transform="rotate(-24 108 118)"/>',
     extra: '<path d="M120 66 Q124 52 136 46" stroke="#5f3d12" stroke-width="5" fill="none" stroke-linecap="round"/>'
   });

   // wheelbarrow — L266 Market Rush (finale)
   SVG.wheelbarrow = floorStd({
     d: 'M50 116 L190 116 L173 166 Q170 178 158 178 L82 178 Q70 178 67 166 Z',
     c0: '#f2715c', c1: '#e2574c', c2: '#c23b2e', outline: '#8f241a', shadeC: '#701a12',
     behind: '<circle cx="88" cy="104" r="15" fill="#f28c28" stroke="#9a5410" stroke-width="4"/>' +
       '<circle cx="121" cy="96" r="17" fill="#e8890c" stroke="#9a5410" stroke-width="4"/>' +
       '<circle cx="154" cy="104" r="15" fill="#f28c28" stroke="#9a5410" stroke-width="4"/>',
     inside: '<path d="M58 146 L182 146" stroke="#8f241a" stroke-width="4" opacity="0.4"/>',
     extra: '<circle cx="120" cy="198" r="17" fill="#2f3e46" stroke="#121c22" stroke-width="4"/>' +
       '<circle cx="120" cy="198" r="6" fill="#8296a3"/>' +
       '<path d="M84 178 L112 192 M156 178 L128 192 M64 122 L34 104 M176 122 L206 104" stroke="#8f241a" stroke-width="7" stroke-linecap="round"/>' +
       '<rect x="70" y="178" width="9" height="18" fill="#5f3d12"/><rect x="161" y="178" width="9" height="18" fill="#5f3d12"/>'
   });

   // fig — L282 Market Morning
   SVG.fig = floorStd({
     d: 'M84 92 Q106 74 117 94 Q128 114 118 148 Q108 178 84 178 Q60 178 50 148 Q40 114 50 94 Q62 74 84 92 Z',
     c0: '#8a6bc0', c1: '#64419e', c2: '#422463', outline: '#2a1745', shadeC: '#1d0f33',
     inside: '<path d="M84 96 Q78 130 84 168" stroke="#422463" stroke-width="4" fill="none" opacity="0.6"/>',
     extra: '<path d="M168 84 Q196 118 188 156 Q180 190 160 190 Q140 190 132 156 Q124 118 152 84 Q160 76 168 84 Z" fill="#5b3a7d" stroke="#2a1745" stroke-width="5" stroke-linejoin="round"/>' +
       '<ellipse cx="160" cy="140" rx="21" ry="32" fill="#c23b5e"/>' +
       '<ellipse cx="160" cy="140" rx="12" ry="22" fill="#e88aa5"/>' +
       '<circle cx="154" cy="124" r="2.2" fill="#ffe9c9"/><circle cx="166" cy="138" r="2.2" fill="#ffe9c9"/><circle cx="156" cy="156" r="2.2" fill="#ffe9c9"/><circle cx="165" cy="118" r="1.8" fill="#ffe9c9"/>' +
       '<path d="M84 78 Q96 58 118 54 Q114 76 94 84 Q84 86 84 78 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>',
     hl: [70, 108, 18, 10, -24, 0.18]
   });

   // almond — L283 Tour Group
   SVG.almond = floorStd({
     d: 'M120 54 Q148 94 148 138 Q148 180 120 192 Q92 180 92 138 Q92 94 120 54 Z',
     c0: '#e8c48e', c1: '#d9b57e', c2: '#bd9250', outline: '#6e4c1e', shadeC: '#6e4c1e',
     inside: '<path d="M108 84 Q102 130 108 168 M132 84 Q138 130 132 168" stroke="#a97a3e" stroke-width="3.5" fill="none" opacity="0.55"/>',
     behind: '<path d="M120 58 Q96 30 62 26" stroke="#5f3d12" stroke-width="7" fill="none" stroke-linecap="round"/>' +
       '<path d="M120 58 Q148 28 182 28" stroke="#5f3d12" stroke-width="7" fill="none" stroke-linecap="round"/>',
     extra: '<path d="M74 40 Q48 36 36 18 Q62 12 78 26 Q82 36 74 40 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M168 42 Q194 36 204 20 Q180 14 164 28 Q160 38 168 42 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<ellipse cx="66" cy="196" rx="17" ry="12" transform="rotate(-24 66 196)" fill="#c99a58" stroke="#6e4c1e" stroke-width="4"/>' +
       '<ellipse cx="176" cy="196" rx="17" ry="12" transform="rotate(24 176 196)" fill="#c99a58" stroke="#6e4c1e" stroke-width="4"/>'
   });

   // honeydipper — L284 Paint Party (a dipper wand; distinct from jamjar L103 / honeypot L45)
   SVG.honeydipper = floorStd({
     d: 'M95 82 Q95 94 105 99 Q93 104 93 117 Q93 130 105 135 Q92 141 94 155 Q96 172 108 177 Q100 186 108 194 Q120 202 132 194 Q140 186 132 177 Q144 172 146 155 Q148 141 135 135 Q147 130 147 117 Q147 104 135 99 Q145 94 145 82 Q138 68 120 68 Q102 68 95 82 Z',
     c0: '#f9c74f', c1: '#f5a623', c2: '#dd8506', outline: '#9a5a06', shadeC: '#7a4704',
     inside: '<path d="M96 100 Q120 108 144 100 M94 136 Q120 144 146 136" stroke="#c77405" stroke-width="4" fill="none" opacity="0.6"/>',
     extra: '<path d="M131 66 L170 24 Q177 16 186 22 Q194 28 187 38 L144 76 Z" fill="#c99a58" stroke="#6e4c1e" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M104 200 Q100 214 108 218 Q116 214 112 200 Z" fill="#f5a623" opacity="0.9"/>' +
       '<path d="M132 198 Q129 208 134 212 Q140 208 137 197 Z" fill="#f5a623" opacity="0.75"/>'
   });

   // ladder — L285 Chain Lane
   SVG.ladder = floorStd({
     d: floorRR(82, 34, 15, 182, 6),
     c0: '#e0b273', c1: '#c98d4b', c2: '#a5713d', outline: '#7a4d1c', shadeC: '#7a4d1c',
     extra: '<path d="' + floorRR(143, 34, 15, 182, 6) + '" fill="#c98d4b" stroke="#7a4d1c" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(89, 62, 62, 11, 5) + '" fill="#d9b57e" stroke="#7a4d1c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(89, 94, 62, 11, 5) + '" fill="#d9b57e" stroke="#7a4d1c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(89, 126, 62, 11, 5) + '" fill="#d9b57e" stroke="#7a4d1c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(89, 158, 62, 11, 5) + '" fill="#d9b57e" stroke="#7a4d1c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(89, 190, 62, 11, 5) + '" fill="#d9b57e" stroke="#7a4d1c" stroke-width="4" stroke-linejoin="round"/>'
   });

   // gnome — L286 Market Rush (finale)
   SVG.gnome = floorStd({
     d: 'M83 130 L157 130 L167 210 L73 210 Z',
     c0: '#7ea6dd', c1: '#4a7ec2', c2: '#35619e', outline: '#274a7a', shadeC: '#1d3a61',
     inside: '<path d="' + floorRR(104, 172, 32, 14, 4) + '" fill="#2f3e46"/>' +
       '<path d="' + floorRR(112, 175, 16, 8, 2) + '" fill="#f2b234"/>',
     extra: '<path d="M120 14 L154 106 L86 106 Z" fill="#e2574c" stroke="#8f241a" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(80, 100, 80, 15, 7) + '" fill="#c23b2e" stroke="#8f241a" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="126" r="17" fill="#f2c9a0" stroke="#c99a6a" stroke-width="3.5"/>' +
       '<path d="M97 128 Q120 182 143 128 Q142 160 120 166 Q98 160 97 128 Z" fill="#f4f4f4" stroke="#c9c9c9" stroke-width="3.5" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="134" r="6.5" fill="#e8a58c"/>' +
       '<path d="M84 210 L80 222 L104 222 L102 210 Z M136 210 L138 222 L160 222 L156 210 Z" fill="#5f3d12"/>'
   });

   // ---- Splitworks 8-12: rail & road freight ----
   // gondola — L207 Split Cars (open freight wagon)
   SVG.gondola = floorStd({
     d: 'M46 114 L194 114 L186 174 Q184 186 172 186 L68 186 Q56 186 54 174 Z',
     c0: '#c96f4a', c1: '#b0502f', c2: '#8a3a20', outline: '#57230f', shadeC: '#401a0a',
     behind: '<path d="' + floorSmoothClosed([[66, 114], [86, 88], [116, 78], [148, 84], [172, 100], [176, 114]]) + '" fill="#4a4a52" stroke="#2c2c33" stroke-width="4" stroke-linejoin="round"/>',
     inside: '<path d="M54 142 L186 142 M76 116 L84 184 M120 116 L120 184 M164 116 L156 184" stroke="#57230f" stroke-width="4" opacity="0.45"/>',
     extra: '<circle cx="84" cy="198" r="13" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="156" cy="198" r="13" fill="#2f3e46" stroke="#121c22" stroke-width="4"/>' +
       '<path d="M30 210 L210 210" stroke="#46545f" stroke-width="6" stroke-linecap="round"/>'
   });

   // switchstand — L208 Locked Split
   SVG.switchstand = floorStd({
     d: floorRR(86, 34, 68, 54, 9),
     c0: '#f2715c', c1: '#e23b2a', c2: '#b02a1c', outline: '#701a12', shadeC: '#571209',
     inside: '<circle cx="120" cy="61" r="15" fill="#fff6da"/>',
     extra: '<rect x="113" y="88" width="14" height="82" fill="#3d4f61" stroke="#141f29" stroke-width="4"/>' +
       '<path d="' + floorRR(90, 170, 60, 15, 6) + '" fill="#2f3e46" stroke="#141f29" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M126 150 L162 118" stroke="#8296a3" stroke-width="8" stroke-linecap="round"/>' +
       '<circle cx="166" cy="114" r="9" fill="#e23b2a" stroke="#701a12" stroke-width="4"/>'
   });

   // handtruck — L209 Split Shift (two-wheel dolly; distinct from batch 1's `cart`)
   SVG.handtruck = floorStd({
     d: floorRR(102, 82, 76, 86, 6),
     c0: '#e3b96e', c1: '#c99a58', c2: '#a97a3e', outline: '#6e4c1e', shadeC: '#6e4c1e',
     inside: '<path d="M110 112 L170 112 M110 140 L170 140" stroke="#6e4c1e" stroke-width="4" opacity="0.45"/>',
     extra: '<rect x="84" y="28" width="11" height="146" fill="#e2574c" stroke="#8f241a" stroke-width="4"/>' +
       '<path d="M84 34 Q84 20 98 20 L112 20" stroke="#8f241a" stroke-width="8" fill="none" stroke-linecap="round"/>' +
       '<path d="' + floorRR(84, 168, 66, 11, 4) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="93" cy="192" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="93" cy="192" r="5.5" fill="#8296a3"/>' +
       '<path d="M102 96 L178 96" stroke="#6e4c1e" stroke-width="5" opacity="0.6"/>'
   });

   // pickup — L210 Limo Parade (open-bed truck; distinct from batch 1's `truck`/`van`)
   SVG.pickup = floorStd({
     d: 'M32 146 L32 114 Q32 104 42 102 L82 98 L100 70 Q104 62 114 62 L148 62 Q158 62 164 70 L180 96 L196 100 Q206 102 206 112 L206 146 Q206 154 198 154 L40 154 Q32 154 32 146 Z',
     c0: '#4db3a8', c1: '#2e8f86', c2: '#1f6b64', outline: '#17524c', shadeC: '#113d39',
     inside: '<path d="M108 72 L146 72 L158 94 L102 98 Z" fill="#dff4f7" opacity="0.9"/>' +
       '<path d="M40 108 L82 104" stroke="#17524c" stroke-width="4" opacity="0.5"/>' +
       '<path d="M150 100 L200 104 L200 120 L150 120 Z" fill="#14423e" opacity="0.65"/>' +
       '<path d="M150 120 L200 120" stroke="#0f2f2c" stroke-width="4" opacity="0.7"/>' +
       '<path d="M168 104 L168 152" stroke="#17524c" stroke-width="4" opacity="0.45"/>',
     extra: '<circle cx="74" cy="156" r="17" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="74" cy="156" r="7" fill="#b9c6cf"/>' +
       '<circle cx="168" cy="156" r="17" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="168" cy="156" r="7" fill="#b9c6cf"/>'
   });

   // boxcar — L211 Splitworks Gate (GATE)
   SVG.boxcar = floorStd({
     d: floorRR(36, 64, 168, 106, 6),
     c0: '#bd6a44', c1: '#a34a2e', c2: '#7e3520', outline: '#4d1f10', shadeC: '#3a170b',
     inside: '<path d="M64 66 L64 168 M176 66 L176 168" stroke="#4d1f10" stroke-width="4" opacity="0.4"/>' +
       '<path d="' + floorRR(94, 76, 52, 94, 3) + '" fill="#8a3a20" stroke="#4d1f10" stroke-width="4.5"/>' +
       '<path d="M100 82 L140 164 M140 82 L100 164" stroke="#4d1f10" stroke-width="4" opacity="0.55"/>',
     extra: '<path d="' + floorRR(30, 50, 180, 17, 8) + '" fill="#6e3524" stroke="#4d1f10" stroke-width="4" stroke-linejoin="round"/>' +
       '<rect x="54" y="176" width="46" height="17" rx="4" fill="#2f3e46"/><rect x="140" y="176" width="46" height="17" rx="4" fill="#2f3e46"/>' +
       '<path d="M24 202 L216 202" stroke="#46545f" stroke-width="6" stroke-linecap="round"/>' +
       '<path d="M196 84 L196 160 M189 92 L203 92 M189 152 L203 152" stroke="#4d1f10" stroke-width="4" opacity="0.6"/>'
   });

   // container — L227 Split Cars
   (function () {
     let ribs = '';
     for (let x = 48; x <= 186; x += 13) ribs += '<path d="M' + x + ' 82 L' + x + ' 170" stroke="#1d4258" stroke-width="4" opacity="0.4"/>';
     SVG.container = floorStd({
       d: floorRR(32, 76, 176, 98, 4),
       c0: '#5b97bd', c1: '#3a7ca5', c2: '#2c5f80', outline: '#1d4258', shadeC: '#16303f',
       inside: ribs + '<path d="M116 78 L116 172 M124 78 L124 172" stroke="#1d4258" stroke-width="4" opacity="0.55"/>',
       extra: '<rect x="34" y="66" width="172" height="10" fill="#2c5f80"/>' +
         '<rect x="36" y="80" width="10" height="10" fill="#1d4258"/><rect x="194" y="80" width="10" height="10" fill="#1d4258"/><rect x="36" y="160" width="10" height="10" fill="#1d4258"/><rect x="194" y="160" width="10" height="10" fill="#1d4258"/>'
     });
   })();

   // palletjack — L228 Locked Split
   SVG.palletjack = floorStd({
     d: floorRR(98, 60, 80, 56, 5),
     c0: '#e3b96e', c1: '#c99a58', c2: '#a97a3e', outline: '#6e4c1e', shadeC: '#6e4c1e',
     inside: '<path d="M106 86 L170 86" stroke="#6e4c1e" stroke-width="4" opacity="0.45"/>',
     extra: '<rect x="92" y="118" width="92" height="9" fill="#8a5a28"/><rect x="92" y="131" width="92" height="9" fill="#8a5a28"/>' +
       '<path d="M22 148 L104 148 L104 161 L22 161 Z" fill="#e23b2a" stroke="#8f1f16" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M100 152 L64 82" stroke="#b02a1c" stroke-width="9" stroke-linecap="round"/>' +
       '<path d="M64 82 Q48 62 62 52 Q76 62 70 80" stroke="#8f1f16" stroke-width="7" fill="none" stroke-linecap="round"/>' +
       '<circle cx="42" cy="168" r="8" fill="#2f3e46"/><circle cx="94" cy="146" r="9" fill="#2f3e46"/>'
   });

   // cablereel — L229 Split Shift
   SVG.cablereel = floorStd({
     d: floorCirc(120, 120, 76),
     c0: '#e0b273', c1: '#c98d4b', c2: '#a5713d', outline: '#7a4d1c', shadeC: '#7a4d1c',
     inside: '<circle cx="120" cy="120" r="46" fill="#3d4f61"/>' +
       '<path d="M82 96 Q120 82 158 96 M78 124 Q120 110 162 124 M86 150 Q120 138 154 150" stroke="#5b7285" stroke-width="5" fill="none" opacity="0.8"/>' +
       '<circle cx="120" cy="120" r="15" fill="#8a5a28" stroke="#5f3d12" stroke-width="4"/>',
     extra: '<path d="M160 176 Q196 190 204 214" stroke="#3d4f61" stroke-width="9" fill="none" stroke-linecap="round"/>'
   });

   // towtruck — L230 Limo Parade
   SVG.towtruck = floorStd({
     d: 'M32 148 L32 110 Q32 100 42 98 L76 94 L90 70 Q94 62 104 62 L130 62 Q140 62 144 70 L154 94 L196 98 Q206 100 206 110 L206 148 Q206 156 198 156 L40 156 Q32 156 32 148 Z',
     c0: '#f5a85c', c1: '#e8823a', c2: '#c9641f', outline: '#8f4a16', shadeC: '#6e3710',
     inside: '<path d="M98 72 L128 72 L136 92 L94 96 Z" fill="#dff4f7" opacity="0.9"/>',
     extra: '<path d="M150 96 L198 48" stroke="#5f3d12" stroke-width="10" stroke-linecap="round"/>' +
       '<path d="M196 50 L196 84" stroke="#2f3e46" stroke-width="4"/>' +
       '<path d="M196 84 Q196 98 186 98 Q176 98 177 88 L186 88 Q186 94 190 92 L190 84 Z" fill="#2f3e46"/>' +
       '<circle cx="72" cy="158" r="17" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="72" cy="158" r="7" fill="#b9c6cf"/>' +
       '<circle cx="168" cy="158" r="17" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="168" cy="158" r="7" fill="#b9c6cf"/>'
   });

   // turntable — L231 Splitworks Gate (GATE)
   SVG.turntable = floorStd({
     d: floorCirc(120, 122, 80),
     c0: '#9fb2ba', c1: '#8296a3', c2: '#64798a', outline: '#46545f', shadeC: '#37434d',
     inside: '<circle cx="120" cy="122" r="64" fill="none" stroke="#46545f" stroke-width="4" opacity="0.55"/>' +
       '<path d="' + floorRR(42, 108, 156, 28, 5) + '" fill="#b0502f" stroke="#57230f" stroke-width="4"/>' +
       '<path d="M50 122 L190 122" stroke="#2f3e46" stroke-width="5"/>' +
       '<path d="M62 108 L74 136 M90 108 L98 136 M118 108 L118 136 M146 108 L138 136 M172 108 L162 136" stroke="#57230f" stroke-width="3.5" opacity="0.7"/>',
     extra: '<path d="' + floorRR(196, 96, 26, 34, 4) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="122" r="9" fill="#2f3e46"/>'
   });

   // tanker — L247 Split Cars
   SVG.tanker = floorStd({
     d: floorRR(48, 82, 144, 56, 28),
     c0: '#eef2f4', c1: '#cfd8dc', c2: '#9fb2ba', outline: '#5f7280', shadeC: '#5f7280', shadeOp: 0.25,
     inside: '<path d="M84 84 L84 136 M120 84 L120 136 M156 84 L156 136" stroke="#7e939e" stroke-width="4" opacity="0.55"/>' +
       '<path d="M56 104 L184 104" stroke="#7e939e" stroke-width="3.5" opacity="0.4"/>',
     extra: '<path d="' + floorRR(104, 68, 30, 14, 5) + '" fill="#8296a3" stroke="#5f7280" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M190 96 L216 96 Q226 96 226 108 L226 150 L190 150 Z" fill="#e23b2a" stroke="#8f1f16" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M196 104 L218 104 L218 122 L196 122 Z" fill="#dff4f7"/>' +
       '<rect x="52" y="142" width="140" height="10" fill="#46545f"/>' +
       '<circle cx="78" cy="160" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="124" cy="160" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="202" cy="160" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/>'
   });

   // fueldrum — L248 Locked Split
   SVG.fueldrum = floorStd({
     d: floorRR(82, 50, 76, 144, 11),
     c0: '#5b97bd', c1: '#2c5f9e', c2: '#1f4a7d', outline: '#14304f', shadeC: '#0f2440',
     inside: '<rect x="82" y="88" width="76" height="13" fill="#14304f" opacity="0.4"/>' +
       '<rect x="82" y="136" width="76" height="13" fill="#14304f" opacity="0.4"/>' +
       '<ellipse cx="120" cy="54" rx="34" ry="7" fill="#7fb8cc" opacity="0.5"/>',
     extra: '<circle cx="102" cy="68" r="6" fill="#8296a3" stroke="#46545f" stroke-width="3.5"/>' +
       '<path d="M138 158 Q150 172 138 182 Q126 172 138 158 Z" fill="#f5a623" opacity="0.9"/>'
   });

   // steelbeam — L249 Split Shift
   SVG.steelbeam = floorStd({
     d: 'M46 82 L194 82 L194 101 L139 101 L139 139 L194 139 L194 158 L46 158 L46 139 L101 139 L101 101 L46 101 Z',
     c0: '#cf8a52', c1: '#b06a3a', c2: '#8a4f28', outline: '#572f12', shadeC: '#40220c',
     inside: '<path d="M52 91 L188 91 M52 149 L188 149" stroke="#7a421e" stroke-width="4" opacity="0.5"/>',
     extra: '<circle cx="120" cy="120" r="4.5" fill="#572f12"/><circle cx="66" cy="91" r="4" fill="#572f12" opacity="0.7"/><circle cx="174" cy="91" r="4" fill="#572f12" opacity="0.7"/><circle cx="66" cy="149" r="4" fill="#572f12" opacity="0.7"/><circle cx="174" cy="149" r="4" fill="#572f12" opacity="0.7"/>',
     hl: [80, 92, 30, 10, 0, 0.15]
   });

   // cementpipe — L250 Limo Parade
   SVG.cementpipe = floorStd({
     d: floorCirc(120, 118, 78),
     c0: '#dde1e5', c1: '#c9cdd2', c2: '#a8adb5', outline: '#6e747c', shadeC: '#6e747c', shadeOp: 0.2,
     inside: '<circle cx="120" cy="118" r="54" fill="#596066"/>' +
       '<path d="M74 92 A54 54 0 0 1 150 70" stroke="#454b52" stroke-width="7" fill="none" opacity="0.7"/>' +
       '<path d="M84 52 L98 74 M168 66 L156 84" stroke="#8a9096" stroke-width="3.5" opacity="0.8"/>',
     extra: '<ellipse cx="120" cy="206" rx="72" ry="9" fill="#000000" opacity="0.12"/>',
     hl: [92, 66, 30, 13, -24, 0.16]
   });

   // bufferstop — L251 Splitworks Gate (GATE)
   SVG.bufferstop = floorStd({
     d: 'M62 198 L107 90 L133 90 L178 198 L149 198 L120 126 L91 198 Z',
     c0: '#c9503a', c1: '#b03a2a', c2: '#8a2a1e', outline: '#5f1d12', shadeC: '#47150c',
     inside: '<path d="M96 160 L144 160 M104 128 L136 128" stroke="#5f1d12" stroke-width="5" opacity="0.55"/>',
     extra: '<path d="' + floorRR(84, 58, 72, 28, 7) + '" fill="#3d4f61" stroke="#141f29" stroke-width="5" stroke-linejoin="round"/>' +
       '<circle cx="103" cy="72" r="9" fill="#8296a3" stroke="#141f29" stroke-width="3.5"/><circle cx="137" cy="72" r="9" fill="#8296a3" stroke="#141f29" stroke-width="3.5"/>' +
       '<path d="M52 214 L104 200 M188 214 L136 200" stroke="#46545f" stroke-width="6" stroke-linecap="round"/>' +
       '<path d="M66 204 L174 204" stroke="#5f3d12" stroke-width="6" opacity="0.8"/>'
   });

   // snowplow — L267 Split Cars
   SVG.snowplow = floorStd({
     d: 'M120 92 L198 172 Q204 188 188 188 L52 188 Q36 188 42 172 Z',
     c0: '#f5a85c', c1: '#e8823a', c2: '#c9641f', outline: '#8f4a16', shadeC: '#6e3710',
     behind: '<path d="' + floorRR(82, 48, 76, 52, 9) + '" fill="#3a7ca5" stroke="#1d4258" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(92, 58, 56, 24, 5) + '" fill="#dff4f7"/>' +
       '<rect x="96" y="34" width="48" height="12" rx="5" fill="#f2b234" stroke="#8a5f10" stroke-width="3.5"/>',
     inside: '<path d="M120 96 L120 186" stroke="#8f4a16" stroke-width="6" opacity="0.6"/>' +
       '<path d="M64 150 L104 150 M136 150 L176 150" stroke="#ffffff" stroke-width="5" opacity="0.35"/>',
     extra: '<circle cx="40" cy="196" r="13" fill="#ffffff" opacity="0.9"/><circle cx="66" cy="204" r="10" fill="#ffffff" opacity="0.8"/><circle cx="200" cy="196" r="13" fill="#ffffff" opacity="0.9"/><circle cx="174" cy="204" r="10" fill="#ffffff" opacity="0.8"/>'
   });

   // milestone — L268 Locked Split (blank plaque, no numerals)
   SVG.milestone = floorStd({
     d: 'M86 208 L86 98 Q86 50 120 50 Q154 50 154 98 L154 208 Z',
     c0: '#e8eaec', c1: '#c9cdd2', c2: '#a8adb5', outline: '#6e747c', shadeC: '#6e747c', shadeOp: 0.22,
     inside: '<ellipse cx="120" cy="106" rx="21" ry="27" fill="#f7f1de" stroke="#8a9096" stroke-width="4"/>' +
       '<circle cx="120" cy="106" r="5" fill="#b9bfc5"/>',
     extra: '<path d="M70 208 L170 208" stroke="#596066" stroke-width="7" stroke-linecap="round"/>' +
       '<path d="M66 208 Q60 192 50 188 Q62 178 72 190 Q76 200 66 208 Z" fill="#4f9e57"/>' +
       '<path d="M174 208 Q180 192 190 188 Q178 178 168 190 Q164 200 174 208 Z" fill="#4f9e57"/>'
   });

   // lantern — L269 Split Shift (railway lantern; replaces the outline's depot clock, too near `clock` L60)
   SVG.lantern = floorStd({
     d: 'M90 82 L150 82 L143 174 Q142 186 131 186 L109 186 Q98 186 97 174 Z',
     c0: '#c23b2e', c1: '#a52a1e', c2: '#7e1f16', outline: '#571209', shadeC: '#3d0b06',
     inside: '<path d="' + floorRR(103, 98, 34, 54, 7) + '" fill="#ffd21f"/>' +
       '<path d="M120 138 Q110 124 120 112 Q130 124 120 138 Z" fill="#f2762e"/>' +
       '<path d="M112 146 L128 146" stroke="#ffffff" stroke-width="4" opacity="0.6" stroke-linecap="round"/>',
     extra: '<path d="M98 82 L106 58 L134 58 L142 82 Z" fill="#7e1f16" stroke="#571209" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M102 58 Q120 30 138 58" stroke="#571209" stroke-width="7" fill="none" stroke-linecap="round"/>' +
       '<path d="' + floorRR(84, 186, 72, 12, 5) + '" fill="#571209"/>' +
       '<path d="M90 96 L84 168 M150 96 L156 168" stroke="#571209" stroke-width="4" opacity="0.6"/>'
   });

   // streetsweeper — L270 Limo Parade
   SVG.streetsweeper = floorStd({
     d: 'M38 146 L38 102 Q38 92 48 90 L90 86 L106 64 Q110 56 120 56 L146 56 Q156 56 162 64 L176 86 L192 90 Q200 92 200 102 L200 146 Q200 154 192 154 L46 154 Q38 154 38 146 Z',
     c0: '#f7cd63', c1: '#f2b234', c2: '#d99a1e', outline: '#8a5f10', shadeC: '#7a5410',
     inside: '<path d="M112 66 L142 66 L152 84 L108 86 Z" fill="#dff4f7" opacity="0.92"/>' +
       '<path d="M48 116 L88 112 M160 112 L192 114" stroke="#8a5f10" stroke-width="4" opacity="0.45"/>',
     extra: '<circle cx="198" cy="166" r="17" fill="#e8890c" stroke="#8a5f10" stroke-width="4"/>' +
       '<path d="M186 154 L210 178 M210 154 L186 178 M198 150 L198 182" stroke="#8a5f10" stroke-width="3.5"/>' +
       '<ellipse cx="118" cy="164" rx="26" ry="9" fill="#e8890c" stroke="#8a5f10" stroke-width="3.5"/>' +
       '<circle cx="70" cy="158" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="162" cy="158" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/>'
   });

   // signalbox — L271 Splitworks Gate (GATE)
   SVG.signalbox = floorStd({
     d: floorRR(62, 56, 116, 66, 8),
     c0: '#f4ead2', c1: '#e8dcc0', c2: '#d3c096', outline: '#7a6742', shadeC: '#7a6742', shadeOp: 0.2,
     inside: '<path d="M84 58 L84 120 M106 58 L106 120 M128 58 L128 120 M150 58 L150 120 M64 88 L176 88" stroke="#7a6742" stroke-width="4" opacity="0.6"/>' +
       '<path d="M92 120 L96 104 M112 120 L114 106 M132 120 L130 104 M148 120 L144 106" stroke="#3a3a42" stroke-width="4.5"/>',
     extra: '<path d="' + floorRR(56, 122, 128, 62, 4) + '" fill="#b0502f" stroke="#6e2a10" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M64 142 L176 142 M64 162 L176 162" stroke="#6e2a10" stroke-width="3.5" opacity="0.5"/>' +
       '<path d="' + floorRR(52, 40, 136, 17, 7) + '" fill="#3d4f61" stroke="#141f29" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M184 122 L214 184 M184 140 L200 140 M190 158 L206 158" stroke="#46545f" stroke-width="5" fill="none"/>'
   });

   // garbagetruck — L287 Split Cars
   SVG.garbagetruck = floorStd({
     d: 'M94 60 L198 60 Q208 60 208 70 L208 154 Q208 164 198 164 L102 164 Q94 164 94 154 Z',
     c0: '#7cc47f', c1: '#4f9e57', c2: '#357a3e', outline: '#2c5f34', shadeC: '#1d4224',
     inside: '<path d="M108 84 L194 84 M108 138 L194 138" stroke="#2c5f34" stroke-width="4" opacity="0.45"/>' +
       '<path d="M196 92 Q186 112 196 132" stroke="#2c5f34" stroke-width="4" fill="none" opacity="0.5"/>',
     behind: '<path d="M30 164 L30 106 Q30 96 40 94 L56 90 L70 68 Q74 60 84 60 L94 60 L94 164 Z" fill="#eef2f4" stroke="#5f7280" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M62 76 L82 72 L88 90 L58 94 Z" fill="#7fc4de"/>',
     extra: '<path d="' + floorRR(202, 116, 27, 36, 5) + '" fill="#2f7a3c" stroke="#1d4224" stroke-width="4" stroke-linejoin="round" transform="rotate(16 215 134)"/>' +
       '<circle cx="62" cy="168" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="124" cy="168" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/><circle cx="180" cy="168" r="15" fill="#2f3e46" stroke="#121c22" stroke-width="4"/>'
   });

   // barrierarm — L288 Locked Split
   (function () {
     let stripes = '';
     for (let i = 0; i < 4; i++) {
       const x = 84 + i * 30;
       stripes += '<path d="M' + x + ' 138 L' + (x + 16) + ' 124 L' + (x + 26) + ' 138 L' + (x + 10) + ' 152 Z" fill="#e23b2a" opacity="0.9"/>';
     }
     SVG.barrierarm = floorStd({
       d: 'M62 148 L194 58 L208 74 L76 164 Z',
       c0: '#ffffff', c1: '#f4f4f4', c2: '#d9d9d9', outline: '#5f7280', shadeC: '#5f7280', shadeOp: 0.18,
       inside: stripes,
       extra: '<rect x="42" y="116" width="25" height="84" fill="#8296a3" stroke="#46545f" stroke-width="4"/>' +
         '<circle cx="62" cy="140" r="10" fill="#3d4f61" stroke="#141f29" stroke-width="3.5"/>' +
         '<path d="' + floorRR(32, 196, 46, 13, 5) + '" fill="#46545f"/>' +
         '<rect x="66" y="158" width="20" height="13" fill="#3d4f61" stroke="#141f29" stroke-width="3.5"/>' +
         '<circle cx="120" cy="112" r="6" fill="#e23b2a"/><circle cx="168" cy="84" r="6" fill="#e23b2a"/>',
       hl: [100, 110, 26, 9, -32, 0.12]
     });
   })();

   // crossbuck — L289 Split Shift
   SVG.crossbuck = floorStd({
     d: 'M62 50 L82 38 L178 130 L158 142 Z',
     c0: '#ffffff', c1: '#f4f4f4', c2: '#d9d9d9', outline: '#5f7280', shadeC: '#5f7280', shadeOp: 0.15,
     extra: '<path d="M178 50 L158 38 L62 130 L82 142 Z" fill="#f4f4f4" stroke="#5f7280" stroke-width="5" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="90" r="8" fill="#8296a3" stroke="#46545f" stroke-width="3.5"/>' +
       '<rect x="113" y="140" width="14" height="62" fill="#8296a3" stroke="#46545f" stroke-width="4"/>' +
       '<path d="' + floorRR(96, 200, 48, 11, 5) + '" fill="#46545f"/>',
     hl: [90, 60, 22, 8, -32, 0.12]
   });

   // loadingdock — L290 Limo Parade
   SVG.loadingdock = floorStd({
     d: floorRR(42, 46, 156, 124, 4),
     c0: '#9fb2ba', c1: '#8296a3', c2: '#64798a', outline: '#46545f', shadeC: '#37434d',
     inside: '<path d="' + floorRR(72, 80, 76, 90, 3) + '" fill="#cfd8dc" stroke="#46545f" stroke-width="4.5"/>' +
       '<path d="M76 98 L144 98 M76 116 L144 116 M76 134 L144 134 M76 152 L144 152" stroke="#7e939e" stroke-width="4"/>' +
       '<path d="M52 66 L188 66" stroke="#46545f" stroke-width="4" opacity="0.5"/>',
     extra: '<path d="' + floorRR(34, 168, 172, 15, 4) + '" fill="#596066"/>' +
       '<rect x="86" y="160" width="14" height="10" fill="#2f3e46"/><rect x="120" y="160" width="14" height="10" fill="#2f3e46"/>' +
       '<path d="' + floorRR(156, 128, 30, 30, 3) + '" fill="#c99a58" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(162, 102, 24, 26, 3) + '" fill="#d9b57e" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="58" cy="60" r="6" fill="#ffd21f" stroke="#8a5f10" stroke-width="3"/>'
   });

   // paver — L291 Splitworks Gate (GATE)
   SVG.paver = floorStd({
     d: 'M50 82 L170 82 L190 108 L190 146 L50 146 Z',
     c0: '#f5a85c', c1: '#e8823a', c2: '#c9641f', outline: '#8f4a16', shadeC: '#6e3710',
     inside: '<path d="M58 96 L120 96 L120 146 M58 122 L190 122" stroke="#8f4a16" stroke-width="4" opacity="0.45"/>' +
       '<path d="M66 88 L92 140 M84 88 L104 140" stroke="#8f4a16" stroke-width="3.5" opacity="0.4"/>',
     extra: '<rect x="92" y="44" width="9" height="40" fill="#8f4a16"/><rect x="140" y="44" width="9" height="40" fill="#8f4a16"/>' +
       '<path d="' + floorRR(80, 32, 84, 14, 6) + '" fill="#3d4f61" stroke="#141f29" stroke-width="4" stroke-linejoin="round"/>' +
       '<rect x="176" y="52" width="10" height="32" fill="#2f3e46"/>' +
       '<path d="' + floorRR(34, 146, 172, 15, 5) + '" fill="#2f3e46"/>' +
       '<path d="' + floorRR(58, 161, 54, 21, 9) + '" fill="#3d4f61" stroke="#141f29" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(128, 161, 54, 21, 9) + '" fill="#3d4f61" stroke="#141f29" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="85" cy="171" r="7" fill="#8296a3"/><circle cx="155" cy="171" r="7" fill="#8296a3"/>'
   });

   // ---- Ferry Pier 8-12: harbor work ----
   // bollard — L212 Ferry Dock
   SVG.bollard = floorStd({
     d: 'M93 208 L93 130 Q93 113 79 105 Q66 97 70 82 Q74 67 92 65 L148 65 Q166 67 170 82 Q174 97 161 105 Q147 113 147 130 L147 208 Z',
     c0: '#5d7285', c1: '#3d4f61', c2: '#2a3947', outline: '#141f29', shadeC: '#0a1118',
     inside: '<path d="M104 130 L104 200" stroke="#141f29" stroke-width="5" opacity="0.4"/>',
     extra: '<path d="' + floorRR(74, 198, 92, 15, 6) + '" fill="#2f3e46" stroke="#141f29" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M84 108 Q120 92 156 108 M86 124 Q120 110 154 124" stroke="#c99a58" stroke-width="7" fill="none" stroke-linecap="round"/>'
   });

   // foghorn — L213 Mystery Pier
   SVG.foghorn = floorStd({
     d: 'M50 82 L100 102 L100 138 L50 158 Q41 120 50 82 Z',
     c0: '#f2715c', c1: '#d94f3d', c2: '#b02a1c', outline: '#701a12', shadeC: '#571209',
     extra: '<path d="M96 62 L146 82 L146 112 L96 122 Z" fill="#e8823a" stroke="#8f4a16" stroke-width="5" stroke-linejoin="round"/>' +
       '<rect x="86" y="140" width="13" height="52" fill="#3d4f61" stroke="#141f29" stroke-width="4"/>' +
       '<path d="' + floorRR(66, 190, 56, 13, 5) + '" fill="#2f3e46"/>' +
       '<path d="M168 84 Q182 102 168 120 M184 72 Q206 102 184 132" stroke="#7fc4de" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.8"/>'
   });

   // ropecoil — L214 Tandem Pier
   SVG.ropecoil = floorStd({
     d: floorCirc(120, 122, 72),
     c0: '#e3b96e', c1: '#c99a58', c2: '#a97a3e', outline: '#6e4c1e', shadeC: '#6e4c1e',
     inside: '<circle cx="120" cy="122" r="52" fill="none" stroke="#8a5c22" stroke-width="7" opacity="0.65"/>' +
       '<circle cx="120" cy="122" r="34" fill="none" stroke="#8a5c22" stroke-width="7" opacity="0.65"/>' +
       '<circle cx="120" cy="122" r="17" fill="none" stroke="#8a5c22" stroke-width="6" opacity="0.6"/>',
     extra: '<path d="M168 168 Q196 184 192 208" stroke="#c99a58" stroke-width="11" fill="none" stroke-linecap="round"/>' +
       '<path d="M186 200 L200 214 M200 200 L186 214" stroke="#8a5c22" stroke-width="4" stroke-linecap="round"/>'
   });

   // trawler — L215 Heavy Haul
   SVG.trawler = floorStd({
     d: 'M42 136 L198 136 L184 176 Q181 188 169 188 L71 188 Q59 188 56 176 Z',
     c0: '#4db3a8', c1: '#2e8f86', c2: '#1f6b64', outline: '#17524c', shadeC: '#113d39',
     inside: '<path d="M48 152 L192 152" stroke="#17524c" stroke-width="4" opacity="0.5"/>',
     extra: '<path d="' + floorRR(94, 90, 46, 46, 5) + '" fill="#f4f4f4" stroke="#5f7280" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(102, 98, 30, 16, 3) + '" fill="#7fc4de"/>' +
       '<path d="M117 90 L117 44 M117 50 L64 92 M117 50 L176 92" stroke="#2f3e46" stroke-width="4.5" fill="none"/>' +
       '<circle cx="160" cy="122" r="13" fill="#3d4f61" stroke="#141f29" stroke-width="4"/>' +
       '<path d="M52 204 Q72 194 92 204 Q112 214 132 204 Q152 194 172 204 Q186 210 198 204" stroke="#4a90c2" stroke-width="6" fill="none" stroke-linecap="round"/>'
   });

   // lifeboat — L216 Pier Finale (finale) (attempt 3: shallow-keel side
   // profile, outward-leaning gravity davits, no top bar)
   SVG.lifeboat = floorStd({
     d: 'M42 124 L198 124 Q193 150 170 161 L70 161 Q47 150 42 124 Z',
     c0: '#f5a85c', c1: '#e8823a', c2: '#c9641f', outline: '#8f4a16', shadeC: '#6e3710',
     inside: '<path d="' + floorRR(48, 129, 144, 9, 4) + '" fill="#fff3d6" opacity="0.55"/>' +
       '<path d="M84 126 L84 154 M120 126 L120 158 M156 126 L156 154" stroke="#8f4a16" stroke-width="4" opacity="0.45"/>',
     extra: '<path d="M58 124 L49 72 Q47 59 59 57 L74 57 M182 124 L191 72 Q193 59 181 57 L166 57" stroke="#46545f" stroke-width="8" fill="none" stroke-linecap="round"/>' +
       '<path d="M61 84 L61 120 M179 84 L179 120" stroke="#2f3e46" stroke-width="4"/>' +
       '<circle cx="61" cy="80" r="4.5" fill="#2f3e46"/><circle cx="179" cy="80" r="4.5" fill="#2f3e46"/>' +
       '<path d="M56 196 Q76 186 96 196 Q116 206 136 196 Q156 186 176 196 Q188 201 198 196" stroke="#4a90c2" stroke-width="6" fill="none" stroke-linecap="round"/>'
   });

   // capstan — L232 Ferry Dock
   SVG.capstan = floorStd({
     d: 'M87 68 L153 68 L147 118 Q145 133 153 145 L157 208 L83 208 L87 145 Q95 133 93 118 Z',
     c0: '#bd6a44', c1: '#a34a2e', c2: '#7e3520', outline: '#4d1f10', shadeC: '#3a170b',
     inside: '<path d="M102 74 L100 140 M120 74 L120 142 M138 74 L140 140" stroke="#4d1f10" stroke-width="4.5" opacity="0.5"/>',
     extra: '<ellipse cx="120" cy="64" rx="36" ry="11" fill="#7e3520" stroke="#4d1f10" stroke-width="4"/>' +
       '<path d="' + floorRR(70, 200, 100, 13, 6) + '" fill="#57230f"/>' +
       '<path d="M92 84 L52 62 M148 84 L188 62" stroke="#5f3d12" stroke-width="9" stroke-linecap="round"/>'
   });

   // tideboard — L233 Mystery Pier (tide-gauge board; distinct from batch 2's round `gauge`)
   (function () {
     let ticks = '';
     for (let i = 0; i < 7; i++) {
       const y = 62 + i * 19, w = i % 2 === 0 ? 26 : 16;
       ticks += '<path d="M99 ' + y + ' L' + (99 + w) + ' ' + y + '" stroke="#2f3e46" stroke-width="4.5"/>';
     }
     SVG.tideboard = floorStd({
       d: floorRR(95, 34, 50, 152, 6),
       c0: '#fbf7ea', c1: '#f4ead2', c2: '#e0d0a8', outline: '#7a6742', shadeC: '#7a6742', shadeOp: 0.18,
       inside: ticks + '<path d="M141 100 L126 106 L141 112 Z" fill="#e23b2a"/>',
       extra: '<rect x="84" y="120" width="11" height="92" fill="#8a5a28" stroke="#5f3d12" stroke-width="3.5"/>' +
         '<rect x="145" y="120" width="11" height="92" fill="#8a5a28" stroke="#5f3d12" stroke-width="3.5"/>' +
         '<path d="M60 216 Q80 207 100 216 Q120 225 140 216 Q160 207 180 216" stroke="#4a90c2" stroke-width="6" fill="none" stroke-linecap="round"/>'
     });
   })();

   // oars — L234 Tandem Pier
   SVG.oars = floorStd({
     d: 'M148 24 L163 32 L127 126 L137 180 Q140 199 127 203 Q114 206 110 189 L99 130 Z',
     c0: '#e0b273', c1: '#c98d4b', c2: '#a5713d', outline: '#7a4d1c', shadeC: '#7a4d1c',
     behind: '<path d="M92 24 L77 32 L113 126 L103 180 Q100 199 113 203 Q126 206 130 189 L141 130 Z" fill="#a5713d" stroke="#7a4d1c" stroke-width="5" stroke-linejoin="round"/>',
     extra: '<path d="M104 118 L136 118" stroke="#e23b2a" stroke-width="9" stroke-linecap="round" opacity="0.85"/>'
   });

   // pilotboat — L235 Heavy Haul
   SVG.pilotboat = floorStd({
     d: 'M44 138 L196 138 L182 174 Q179 186 167 186 L73 186 Q61 186 58 174 Z',
     c0: '#5b97bd', c1: '#2c5f9e', c2: '#1f4a7d', outline: '#14304f', shadeC: '#0f2440',
     inside: '<rect x="48" y="146" width="144" height="11" fill="#f28c28" opacity="0.9"/>',
     extra: '<path d="' + floorRR(90, 92, 54, 46, 5) + '" fill="#f4f4f4" stroke="#5f7280" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(98, 100, 38, 15, 3) + '" fill="#20303c"/>' +
       '<path d="M117 92 L117 58 M104 64 L130 64" stroke="#2f3e46" stroke-width="5" stroke-linecap="round"/>' +
       '<circle cx="66" cy="128" r="7" fill="#2f3e46"/><circle cx="174" cy="128" r="7" fill="#2f3e46"/>' +
       '<path d="M52 202 Q72 192 92 202 Q112 212 132 202 Q152 192 172 202 Q186 208 198 202" stroke="#4a90c2" stroke-width="6" fill="none" stroke-linecap="round"/>'
   });

   // drydock — L236 Pier Finale (finale)
   SVG.drydock = floorStd({
     d: 'M38 58 L82 58 L82 148 L158 148 L158 58 L202 58 L202 210 L38 210 Z',
     c0: '#b9bfc5', c1: '#a8adb5', c2: '#8a9096', outline: '#596066', shadeC: '#596066', shadeOp: 0.22,
     inside: '<path d="M46 92 L74 92 M46 128 L74 128 M166 92 L194 92 M166 128 L194 128" stroke="#6e747c" stroke-width="4" opacity="0.6"/>',
     extra: '<path d="M90 104 L150 104 L143 136 L97 136 Z" fill="#b03a2a" stroke="#5f1d12" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M97 136 L97 122 L143 122" stroke="#5f1d12" stroke-width="3.5" fill="none" opacity="0.6"/>' +
       '<rect x="102" y="140" width="10" height="10" fill="#5f3d12"/><rect x="128" y="140" width="10" height="10" fill="#5f3d12"/>' +
       '<path d="M38 178 L202 178" stroke="#596066" stroke-width="5" opacity="0.6"/>'
   });

   // propeller — L252 Ferry Dock
   (function () {
     const blade = 'M120 116 Q154 84 148 46 Q146 30 130 37 Q103 50 111 94 Q113 108 120 116 Z';
     let blades = '';
     for (let i = 0; i < 3; i++) blades += '<path d="' + blade + '" fill="#d9a441" stroke="#6e4c1e" stroke-width="4.5" stroke-linejoin="round" transform="rotate(' + (i * 120) + ' 120 120)"/>';
     SVG.propeller = floorStd({
       d: floorCirc(120, 120, 21),
       c0: '#e8c48e', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
       behind: blades,
       extra: '<circle cx="120" cy="120" r="7.5" fill="#8a5a28"/>'
     });
   })();

   // windsock — L253 Mystery Pier
   SVG.windsock = floorStd({
     d: 'M98 64 Q142 54 178 72 Q190 78 185 90 Q180 101 162 103 L102 97 Q91 80 98 64 Z',
     c0: '#f5a85c', c1: '#f28c28', c2: '#dd7506', outline: '#9a5410', shadeC: '#7a4704',
     inside: '<path d="M126 60 L130 100 M154 64 L156 102" stroke="#fff6da" stroke-width="11" opacity="0.85"/>',
     extra: '<rect x="86" y="56" width="10" height="156" fill="#8296a3" stroke="#46545f" stroke-width="3.5"/>' +
       '<ellipse cx="99" cy="81" rx="8" ry="18" fill="none" stroke="#46545f" stroke-width="4.5"/>' +
       '<path d="M90 66 L64 44 M90 96 L64 116" stroke="#46545f" stroke-width="3.5"/>'
   });

   // gangway — L254 Tandem Pier
   (function () {
     let cleats = '';
     for (let i = 0; i < 5; i++) {
       const x = 66 + i * 24, y = 152 - i * 17;
       cleats += '<path d="M' + x + ' ' + y + ' L' + (x + 14) + ' ' + (y + 16) + '" stroke="#7a4d1c" stroke-width="4.5"/>';
     }
     SVG.gangway = floorStd({
       d: 'M42 166 L166 80 L182 100 L58 186 Z',
       c0: '#e0b273', c1: '#c98d4b', c2: '#a5713d', outline: '#7a4d1c', shadeC: '#7a4d1c',
       inside: cleats,
       extra: '<path d="M52 148 Q112 96 172 62 M66 168 Q120 122 178 84" stroke="#c99a58" stroke-width="5" fill="none"/>' +
         '<path d="M84 122 L88 146 M118 98 L122 122 M150 76 L154 98" stroke="#8a5a28" stroke-width="5"/>' +
         '<path d="M52 204 Q72 194 92 204 Q112 214 132 204 Q152 194 172 204 Q186 210 198 204" stroke="#4a90c2" stroke-width="6" fill="none" stroke-linecap="round"/>',
       hl: [90, 120, 26, 9, -32, 0.13]
     });
   })();

   // crabtrap — L255 Heavy Haul (a trap cage; distinct from batch 1's `crab`)
   (function () {
     let mesh = '';
     for (let x = 76; x <= 152; x += 19) mesh += '<path d="M' + x + ' 96 L' + x + ' 176" stroke="#2c4638" stroke-width="3.5" opacity="0.7"/>';
     for (let y = 112; y <= 160; y += 16) mesh += '<path d="M60 ' + y + ' L180 ' + y + '" stroke="#2c4638" stroke-width="3.5" opacity="0.7"/>';
     SVG.crabtrap = floorStd({
       d: floorRR(56, 92, 128, 88, 10),
       c0: '#6d8f7b', c1: '#4c7263', c2: '#3a5a4c', outline: '#22392e', shadeC: '#1a2c23',
       inside: mesh + '<path d="M96 96 L120 124 L144 96" stroke="#22392e" stroke-width="4.5" fill="none" opacity="0.8"/>',
       extra: '<path d="M120 92 L120 56" stroke="#22392e" stroke-width="4.5"/>' +
         '<circle cx="128" cy="44" r="13" fill="#f28c28" stroke="#9a5410" stroke-width="4"/>' +
         '<path d="M84 92 Q120 76 156 92" stroke="#22392e" stroke-width="5" fill="none"/>'
     });
   })();

   // telegraph — L256 Pier Finale (finale) (engine-order telegraph; replaces captain's wheel, too near `shipwheel` L75)
   (function () {
     let ticks = '';
     for (let i = 0; i < 7; i++) {
       const a = (-120 + i * 40) * Math.PI / 180;
       const x1 = 120 + 24 * Math.cos(a), y1 = 70 + 24 * Math.sin(a);
       const x2 = 120 + 30 * Math.cos(a), y2 = 70 + 30 * Math.sin(a);
       ticks += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" stroke="#6e4c1e" stroke-width="3.5"/>';
     }
     SVG.telegraph = floorStd({
       d: 'M91 106 L149 106 L143 204 Q142 212 134 212 L106 212 Q98 212 97 204 Z',
       c0: '#e8c48e', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
       behind: '<circle cx="120" cy="70" r="40" fill="#d9a441" stroke="#6e4c1e" stroke-width="5"/>' +
         '<circle cx="120" cy="70" r="31" fill="#fff6da"/>' + ticks +
         '<path d="M120 70 L138 54" stroke="#b02a1c" stroke-width="5" stroke-linecap="round"/>' +
         '<circle cx="120" cy="70" r="5.5" fill="#6e4c1e"/>',
       inside: '<path d="M100 150 L140 150" stroke="#6e4c1e" stroke-width="4" opacity="0.45"/>',
       extra: '<path d="M146 128 L172 106" stroke="#8a5a28" stroke-width="8" stroke-linecap="round"/>' +
         '<circle cx="177" cy="101" r="9" fill="#2f3e46" stroke="#121c22" stroke-width="3.5"/>' +
         '<path d="' + floorRR(80, 210, 80, 11, 5) + '" fill="#8a5a28"/>'
     });
   })();

   // winch — L272 Ferry Dock
   SVG.winch = floorStd({
     d: floorRR(74, 94, 92, 58, 11),
     c0: '#c9503a', c1: '#b03a2a', c2: '#8a2a1e', outline: '#5f1d12', shadeC: '#47150c',
     inside: '<path d="M94 96 L94 150 M112 96 L112 150 M130 96 L130 150 M146 96 L146 150" stroke="#5f1d12" stroke-width="4.5" opacity="0.5"/>',
     extra: '<ellipse cx="74" cy="123" rx="12" ry="35" fill="#7e1f16" stroke="#47150c" stroke-width="4"/>' +
       '<ellipse cx="166" cy="123" rx="12" ry="35" fill="#7e1f16" stroke="#47150c" stroke-width="4"/>' +
       '<path d="' + floorRR(60, 152, 120, 17, 5) + '" fill="#3d4f61" stroke="#141f29" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(170, 100, 34, 52, 6) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M178 86 L178 100 M178 86 L192 74" stroke="#46545f" stroke-width="6" stroke-linecap="round"/>'
   });

   // portholes — L273 Mystery Pier
   (function () {
     let bolts = '';
     for (let i = 0; i < 8; i++) {
       const a = i * Math.PI / 4, x = 106 + 44 * Math.cos(a), y = 120 + 44 * Math.sin(a);
       bolts += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.6" fill="#8a5a28"/>';
     }
     SVG.portholes = floorStd({
       d: floorCirc(106, 120, 54),
       c0: '#e8c48e', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
       behind: '<circle cx="164" cy="66" r="35" fill="#d9a441" stroke="#6e4c1e" stroke-width="5"/>' +
         '<circle cx="164" cy="66" r="24" fill="#7fc4de" stroke="#6e4c1e" stroke-width="4"/>',
       inside: '<circle cx="106" cy="120" r="39" fill="#7fc4de" stroke="#6e4c1e" stroke-width="4.5"/>' + bolts +
         '<path d="M82 104 A39 39 0 0 1 112 84" stroke="#ffffff" stroke-width="6" fill="none" opacity="0.65" stroke-linecap="round"/>',
       extra: '<circle cx="176" cy="168" r="24" fill="#d9a441" stroke="#6e4c1e" stroke-width="5"/>' +
         '<circle cx="176" cy="168" r="15" fill="#5da8c9" stroke="#6e4c1e" stroke-width="3.5"/>',
       hl: [84, 92, 24, 11, -24, 0.15]
     });
   })();

   // slipway — L274 Tandem Pier
   SVG.slipway = floorStd({
     d: 'M62 56 L148 56 L198 170 L112 170 Z',
     c0: '#b9bfc5', c1: '#a8adb5', c2: '#8a9096', outline: '#596066', shadeC: '#596066', shadeOp: 0.22,
     behind: '<rect x="30" y="168" width="180" height="46" fill="#4a90c2"/>' +
       '<path d="M30 182 Q56 172 82 182 Q108 192 134 182 Q160 172 186 182 Q200 187 210 182" stroke="#7fc4de" stroke-width="5" fill="none"/>',
     inside: '<path d="M88 58 L128 168 M132 58 L158 168" stroke="#596066" stroke-width="5" opacity="0.65"/>' +
       '<path d="M76 92 L172 92 M90 124 L184 124" stroke="#6e4c1e" stroke-width="6" opacity="0.7"/>',
     extra: '<path d="' + floorRR(84, 38, 52, 16, 4) + '" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>'
   });

   // icecrate — L275 Heavy Haul
   SVG.icecrate = floorStd({
     d: 'M56 120 L184 120 L173 196 Q171 208 159 208 L81 208 Q69 208 67 196 Z',
     c0: '#c99a58', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     behind: '<path d="' + floorRR(72, 78, 42, 44, 6) + '" fill="#dff4f7" stroke="#7fb8cc" stroke-width="4.5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(122, 70, 46, 52, 6) + '" fill="#cdeef7" stroke="#7fb8cc" stroke-width="4.5" stroke-linejoin="round"/>' +
       '<path d="M84 90 L102 108 M136 84 L152 102" stroke="#ffffff" stroke-width="4" opacity="0.8"/>',
     inside: '<path d="M62 148 L178 148 M66 176 L174 176" stroke="#5f3d12" stroke-width="4" opacity="0.45"/>',
     extra: '<path d="M56 132 Q38 140 46 154 M184 132 Q202 140 194 154" stroke="#5f3d12" stroke-width="6" fill="none" stroke-linecap="round"/>'
   });

   // harborbell — L276 Pier Finale (finale) (the program's only loose bell)
   SVG.harborbell = floorStd({
     d: 'M120 58 Q152 58 156 94 Q158 120 170 138 Q175 147 164 147 L76 147 Q65 147 70 138 Q82 120 84 94 Q88 58 120 58 Z',
     c0: '#f2cd6b', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
     behind: '<path d="M58 190 L96 44 L108 44 L84 190 Z" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M182 190 L144 44 L132 44 L156 190 Z" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(44, 30, 152, 15, 6) + '" fill="#a5713d" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>',
     inside: '<path d="M92 108 Q120 118 148 108" stroke="#8a5a28" stroke-width="4" fill="none" opacity="0.5"/>',
     extra: '<circle cx="120" cy="156" r="8.5" fill="#8a5a28"/>' +
       '<path d="M126 62 Q146 44 138 34" stroke="#c99a58" stroke-width="5" fill="none" stroke-linecap="round"/>'
   });

   // cranehook — L292 Ferry Dock (a hook block; distinct from batch 1's whole `crane`)
   SVG.cranehook = floorStd({
     d: 'M111 92 L141 92 L141 124 Q141 134 148 142 Q156 152 151 166 Q146 182 129 186 Q105 190 93 172 Q83 156 93 140 Q101 129 114 131 L111 147 Q103 149 105 158 Q107 168 119 168 Q131 166 131 152 Q131 140 124 134 Q113 126 111 114 Z',
     c0: '#f7cd63', c1: '#f2b234', c2: '#d99a1e', outline: '#8a5f10', shadeC: '#7a5410',
     behind: '<path d="' + floorRR(90, 30, 60, 46, 9) + '" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M102 38 L102 68 M120 38 L120 68 M138 38 L138 68" stroke="#46545f" stroke-width="4" opacity="0.6"/>' +
       '<path d="M106 30 L106 8 M134 30 L134 8" stroke="#2f3e46" stroke-width="5"/>',
     inside: '<path d="M118 100 L118 118" stroke="#8a5f10" stroke-width="4" opacity="0.5"/>',
     hl: [112, 130, 20, 10, -24, 0.16]
   });

   // dryingrack — L293 Mystery Pier
   (function () {
     function fish(x, y, s) {
       return '<path d="M' + x + ' ' + y + ' Q' + (x + 24 * s) + ' ' + (y - 9 * s) + ' ' + (x + 42 * s) + ' ' + y + ' Q' + (x + 24 * s) + ' ' + (y + 10 * s) + ' ' + x + ' ' + y + ' Z" fill="#7fc4de" stroke="#3e6b7a" stroke-width="3.5" stroke-linejoin="round"/>' +
         '<path d="M' + x + ' ' + y + ' L' + (x - 9 * s) + ' ' + (y - 8 * s) + ' L' + (x - 9 * s) + ' ' + (y + 8 * s) + ' Z" fill="#5da8c9" stroke="#3e6b7a" stroke-width="3.5" stroke-linejoin="round"/>' +
         '<circle cx="' + (x + 32 * s) + '" cy="' + (y - 2) + '" r="2" fill="#20303c"/>';
     }
     SVG.dryingrack = floorStd({
       d: floorRR(48, 56, 144, 11, 5),
       c0: '#c99a58', c1: '#a5713d', c2: '#8a5a28', outline: '#5f3d12', shadeC: '#5f3d12',
       extra: '<path d="' + floorRR(48, 122, 144, 10, 5) + '" fill="#a5713d" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
         '<rect x="50" y="56" width="10" height="140" fill="#8a5a28" stroke="#5f3d12" stroke-width="3.5"/>' +
         '<rect x="180" y="56" width="10" height="140" fill="#8a5a28" stroke="#5f3d12" stroke-width="3.5"/>' +
         '<path d="M84 67 L84 82 M126 67 L126 82 M168 67 L168 82" stroke="#5f3d12" stroke-width="3.5"/>' +
         fish(76, 96, 1) + fish(118, 98, 1) + fish(158, 94, 0.9) +
         '<path d="M96 132 L96 144 M146 132 L146 144" stroke="#5f3d12" stroke-width="3.5"/>' +
         fish(88, 158, 1) + fish(134, 160, 0.95)
     });
   })();

   // ferryramp — L294 Tandem Pier
   SVG.ferryramp = floorStd({
     d: 'M46 94 L178 94 L194 148 L62 148 Z',
     c0: '#7ea0b8', c1: '#5b84a3', c2: '#42657f', outline: '#2c4a63', shadeC: '#1f3648',
     behind: '<rect x="30" y="148" width="180" height="56" fill="#4a90c2"/>' +
       '<path d="M30 164 Q56 154 82 164 Q108 174 134 164 Q160 154 186 164 Q200 169 210 164" stroke="#7fc4de" stroke-width="5" fill="none"/>',
     inside: '<path d="M58 112 L182 112 M54 130 L190 130" stroke="#2c4a63" stroke-width="4" opacity="0.55"/>' +
       '<path d="M84 94 L96 148 M140 94 L128 148" stroke="#2c4a63" stroke-width="4" opacity="0.45"/>',
     extra: '<rect x="52" y="40" width="11" height="56" fill="#42657f" stroke="#2c4a63" stroke-width="3.5"/>' +
       '<rect x="161" y="40" width="11" height="56" fill="#42657f" stroke="#2c4a63" stroke-width="3.5"/>' +
       '<path d="' + floorRR(44, 28, 136, 13, 6) + '" fill="#5b84a3" stroke="#2c4a63" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="58" cy="96" r="6" fill="#2f3e46"/><circle cx="166" cy="96" r="6" fill="#2f3e46"/>'
   });

   // rowboat — L295 Heavy Haul
   SVG.rowboat = floorStd({
     d: 'M42 114 L198 114 Q192 154 159 165 L81 165 Q48 154 42 114 Z',
     c0: '#5da583', c1: '#2f6b4f', c2: '#1f4d38', outline: '#143527', shadeC: '#0f2a1e',
     inside: '<path d="' + floorRR(58, 122, 124, 11, 4) + '" fill="#c99a58" opacity="0.9"/>' +
       '<path d="' + floorRR(66, 142, 108, 10, 4) + '" fill="#c99a58" opacity="0.75"/>',
     extra: '<path d="M42 114 L198 114" stroke="#f4f4f4" stroke-width="7" stroke-linecap="round"/>' +
       '<path d="M84 96 L168 150" stroke="#c99a58" stroke-width="8" stroke-linecap="round"/>' +
       '<path d="M168 150 L186 162 Q192 168 184 172 L164 164 Q158 158 168 150 Z" fill="#a5713d" stroke="#5f3d12" stroke-width="3.5" stroke-linejoin="round"/>' +
       '<path d="M52 196 Q72 186 92 196 Q112 206 132 196 Q152 186 172 196 Q186 202 198 196" stroke="#4a90c2" stroke-width="6" fill="none" stroke-linecap="round"/>'
   });

   // boathouse — L296 Pier Finale (finale) (a waterside house; distinct from batch 1's `house`)
   SVG.boathouse = floorStd({
     d: 'M62 94 L178 94 L178 184 L62 184 Z',
     c0: '#6d9dab', c1: '#4a7d8c', c2: '#35606e', outline: '#23424c', shadeC: '#183038',
     behind: '<path d="M48 100 L120 48 L192 100 L172 100 L120 64 L68 100 Z" fill="#5a4632" stroke="#33261a" stroke-width="4" stroke-linejoin="round"/>',
     inside: '<path d="' + floorRR(90, 112, 60, 72, 4) + '" fill="#35606e" stroke="#23424c" stroke-width="4.5"/>' +
       '<path d="M96 118 L144 178 M144 118 L96 178" stroke="#23424c" stroke-width="4" opacity="0.6"/>' +
       '<path d="M62 122 L178 122" stroke="#23424c" stroke-width="3.5" opacity="0.4"/>',
     extra: '<rect x="78" y="184" width="10" height="22" fill="#5a4632"/><rect x="152" y="184" width="10" height="22" fill="#5a4632"/>' +
       '<path d="M40 210 Q64 200 88 210 Q112 220 136 210 Q160 200 184 210 Q196 214 204 210" stroke="#4a90c2" stroke-width="6" fill="none" stroke-linecap="round"/>' +
       '<path d="' + floorRR(158, 104, 14, 14, 2) + '" fill="#dff4f7" stroke="#23424c" stroke-width="3"/>'
   });

   // ---- Old Town 7-12: crafts & trades ----
   // printingpress — L201 Old Town Gate (GATE)
   SVG.printingpress = floorStd({
     d: 'M74 58 L166 58 L166 198 Q166 210 154 210 L86 210 Q74 210 74 198 Z',
     c0: '#4a5a66', c1: '#2f3e46', c2: '#1d2930', outline: '#0d151a', shadeC: '#060b0e',
     inside: '<path d="' + floorRR(93, 94, 54, 66, 4) + '" fill="#141f29"/>' +
       '<path d="' + floorRR(100, 102, 40, 50, 3) + '" fill="#f7f1de"/>' +
       '<path d="M106 112 L134 112 M106 122 L134 122 M106 132 L128 132" stroke="#b9bfc5" stroke-width="3.5"/>',
     extra: '<rect x="111" y="30" width="18" height="30" fill="#2f3e46" stroke="#0d151a" stroke-width="4"/>' +
       '<path d="M88 40 L152 40" stroke="#0d151a" stroke-width="8" stroke-linecap="round"/>' +
       '<circle cx="86" cy="40" r="8" fill="#b03a2a"/><circle cx="154" cy="40" r="8" fill="#b03a2a"/>' +
       '<circle cx="180" cy="86" r="19" fill="none" stroke="#b03a2a" stroke-width="7"/>' +
       '<path d="M180 86 L192 74" stroke="#b03a2a" stroke-width="6" stroke-linecap="round"/>' +
       '<path d="M74 176 L44 200 L52 210 L82 190 Z" fill="#5a4632" stroke="#33261a" stroke-width="4" stroke-linejoin="round"/>'
   });

   // shoelast — L217 Lost & Found (attempt 4: the read lives in the
   // concave waist between the ankle dome and the toe box)
   SVG.shoelast = floorStd({
     d: 'M44 180 L44 130 Q44 108 62 102 Q84 95 94 82 Q102 68 120 70 Q136 72 142 86 Q146 96 138 104 Q132 112 142 118 Q160 128 176 140 Q194 154 192 168 Q190 180 172 180 Z',
     c0: '#e0b273', c1: '#c98d4b', c2: '#a5713d', outline: '#7a4d1c', shadeC: '#7a4d1c',
     inside: '<path d="M50 164 L188 164" stroke="#7a4d1c" stroke-width="4.5" opacity="0.55"/>' +
       '<path d="M70 106 L70 162" stroke="#7a4d1c" stroke-width="4" opacity="0.45"/>' +
       '<circle cx="88" cy="172" r="3.2" fill="#7a4d1c"/><circle cx="120" cy="172" r="3.2" fill="#7a4d1c"/><circle cx="152" cy="172" r="3.2" fill="#7a4d1c"/>',
     extra: '<ellipse cx="118" cy="76" rx="14" ry="5" fill="#8296a3" stroke="#46545f" stroke-width="3.5"/>' +
       '<path d="' + floorRR(34, 180, 172, 12, 5) + '" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>',
     hl: [86, 100, 24, 10, -24, 0.18]
   });

   // spinningwheel — L218 Smooth Turns (a textile wheel; distinct from shipwheel L75 / ferriswheel L160)
   (function () {
     let spokes = '';
     for (let i = 0; i < 6; i++) {
       const a = i * Math.PI / 3, x = 94 + 40 * Math.cos(a), y = 116 + 40 * Math.sin(a);
       spokes += '<path d="M94 116 L' + x.toFixed(1) + ' ' + y.toFixed(1) + '" stroke="#e8dcc0" stroke-width="4.5" opacity="0.85"/>';
     }
     SVG.spinningwheel = floorStd({
       d: floorCirc(94, 116, 52),
       c0: '#c98d4b', c1: '#a5713d', c2: '#8a5a28', outline: '#5f3d12', shadeC: '#4a2f0c',
       inside: spokes + '<circle cx="94" cy="116" r="10" fill="#5f3d12"/>',
       extra: '<path d="M52 192 L158 158 L164 172 L60 208 Z" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M70 196 L64 214 M148 168 L146 188" stroke="#5f3d12" stroke-width="7" stroke-linecap="round"/>' +
         '<path d="M140 158 L168 84" stroke="#5f3d12" stroke-width="7" stroke-linecap="round"/>' +
         '<path d="' + floorRR(158, 62, 15, 30, 6) + '" fill="#e8dcc0" stroke="#8a6f3e" stroke-width="4" stroke-linejoin="round" transform="rotate(14 165 77)"/>' +
         '<path d="M146 108 Q120 96 104 74" stroke="#f7f1de" stroke-width="3" fill="none" opacity="0.8"/>'
     });
   })();

   // easel — L219 Scattered Streets
   SVG.easel = floorStd({
     d: floorRR(74, 42, 92, 106, 4),
     c0: '#fbf7ea', c1: '#f7f1de', c2: '#e8dcc0', outline: '#8a6a30', shadeC: '#8a6a30', shadeOp: 0.15,
     inside: '<rect x="78" y="46" width="84" height="46" fill="#a8d8e8"/>' +
       '<circle cx="140" cy="64" r="9" fill="#ffd21f"/>' +
       '<path d="M78 92 Q106 66 126 84 Q144 98 162 86 L162 144 L78 144 Z" fill="#69b96a"/>',
     extra: '<path d="M84 148 L66 214 M156 148 L174 214 M120 148 L120 182" stroke="#7a4d1c" stroke-width="8" stroke-linecap="round"/>' +
       '<path d="' + floorRR(64, 146, 112, 11, 4) + '" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(106, 30, 28, 13, 4) + '" fill="#8a5a28" stroke="#5f3d12" stroke-width="3.5" stroke-linejoin="round"/>'
   });

   // quill — L220 Bonus Breather
   SVG.quill = floorStd({
     d: 'M86 202 Q72 92 138 40 Q172 14 202 22 Q204 66 172 106 Q136 152 98 174 Q90 190 86 202 Z',
     c0: '#ffffff', c1: '#f7f1de', c2: '#e0d5b8', outline: '#9a8a68', shadeC: '#9a8a68', shadeOp: 0.2,
     inside: '<path d="M92 192 Q116 104 184 34" stroke="#c4b28c" stroke-width="4.5" fill="none"/>' +
       '<path d="M118 128 L146 122 M128 104 L158 96 M142 80 L172 70 M106 154 L132 148" stroke="#c4b28c" stroke-width="3.5" opacity="0.8"/>',
     extra: '<path d="' + floorRR(50, 172, 44, 34, 7) + '" fill="#2f3e46" stroke="#121c22" stroke-width="4" stroke-linejoin="round"/>' +
       '<ellipse cx="72" cy="174" rx="19" ry="6" fill="#141f29"/>' +
       '<path d="M86 202 L72 182" stroke="#9a8a68" stroke-width="5" stroke-linecap="round"/>'
   });

   // loom — L221 Old Town Gate (GATE)
   (function () {
     let warp = '';
     for (let x = 84; x <= 152; x += 9) warp += '<path d="M' + x + ' 66 L' + x + ' 128" stroke="#f7f1de" stroke-width="3" opacity="0.75"/>';
     SVG.loom = floorStd({
       d: 'M54 42 L78 42 L78 198 L54 198 Z M162 42 L186 42 L186 198 L162 198 Z M54 42 L186 42 L186 64 L54 64 Z',
       c0: '#c98d4b', c1: '#a5713d', c2: '#8a5a28', outline: '#5f3d12', shadeC: '#4a2f0c',
       extra: warp +
         '<path d="' + floorRR(78, 130, 84, 52, 3) + '" fill="#b03a2a"/>' +
         '<path d="M78 143 L162 143 M78 156 L162 156 M78 169 L162 169" stroke="#f2b234" stroke-width="5" opacity="0.85"/>' +
         '<path d="M78 86 L162 86" stroke="#5f3d12" stroke-width="6"/>' +
         '<path d="M150 108 L176 118 L150 128 Q144 118 150 108 Z" fill="#8a5a28" stroke="#5f3d12" stroke-width="3.5" stroke-linejoin="round"/>' +
         '<path d="' + floorRR(54, 190, 132, 10, 4) + '" fill="#8a5a28"/>'
     });
   })();

   // mannequin — L237 Lost & Found
   SVG.mannequin = floorStd({
     d: 'M120 42 Q147 42 151 68 Q153 87 143 99 Q151 115 149 139 Q147 168 129 179 L111 179 Q93 168 91 139 Q89 115 97 99 Q87 87 89 68 Q93 42 120 42 Z',
     c0: '#efdfba', c1: '#e3d3ae', c2: '#c9b183', outline: '#8a6f3e', shadeC: '#8a6f3e', shadeOp: 0.22,
     inside: '<path d="M120 50 L120 172 M94 128 Q120 140 146 128" stroke="#b39b62" stroke-width="3.5" fill="none" stroke-dasharray="7 6" opacity="0.8"/>',
     extra: '<path d="' + floorRR(110, 26, 20, 15, 5) + '" fill="#5a4632" stroke="#33261a" stroke-width="3.5" stroke-linejoin="round"/>' +
       '<rect x="115" y="179" width="10" height="22" fill="#5a4632"/>' +
       '<path d="M120 201 L88 220 M120 201 L120 222 M120 201 L152 220" stroke="#5a4632" stroke-width="7" stroke-linecap="round"/>'
   });

   // sewingmachine — L238 Smooth Turns (replaces scissors & thread; scissors claimed L11)
   SVG.sewingmachine = floorStd({
     d: 'M62 106 L62 82 Q62 70 74 70 L148 70 Q160 70 160 82 L160 94 Q160 102 152 102 L131 102 L131 122 Q131 130 123 130 L105 130 L105 102 L74 102 Q62 102 62 106 Z',
     c0: '#4a5a66', c1: '#2f3e46', c2: '#1d2930', outline: '#0d151a', shadeC: '#060b0e',
     inside: '<path d="M70 84 L120 84" stroke="#f2b234" stroke-width="3.5" opacity="0.8"/>' +
       '<path d="M112 102 L112 124" stroke="#b9c6cf" stroke-width="3.5"/>',
     extra: '<rect x="88" y="52" width="9" height="18" fill="#2f3e46"/>' +
       '<path d="' + floorRR(82, 40, 20, 14, 4) + '" fill="#e2574c" stroke="#8f241a" stroke-width="3.5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(46, 130, 148, 13, 4) + '" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M58 143 L52 196 M182 143 L188 196" stroke="#5f3d12" stroke-width="8" stroke-linecap="round"/>' +
       '<path d="' + floorRR(86, 178, 68, 13, 5) + '" fill="#5f3d12"/>' +
       '<circle cx="186" cy="162" r="15" fill="none" stroke="#2f3e46" stroke-width="6"/>'
   });

   // scales — L239 Scattered Streets
   SVG.scales = floorStd({
     d: 'M113 74 L127 74 L131 196 L109 196 Z',
     c0: '#e8c48e', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
     extra: '<path d="' + floorRR(42, 58, 156, 11, 5) + '" fill="#d9a441" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="52" r="8" fill="#b57f36" stroke="#6e4c1e" stroke-width="3.5"/>' +
       '<path d="M56 69 L42 112 M56 69 L70 112 M184 69 L170 112 M184 69 L198 112" stroke="#8a5a28" stroke-width="3.5"/>' +
       '<path d="M34 112 Q56 132 78 112 Q56 122 34 112 Z" fill="#d9a441" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M162 112 Q184 132 206 112 Q184 122 162 112 Z" fill="#d9a441" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(82, 194, 76, 13, 6) + '" fill="#b57f36" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M176 178 L190 178 L186 194 L180 194 Z M160 184 L172 184 L169 194 L163 194 Z" fill="#8296a3" stroke="#46545f" stroke-width="3"/>'
   });

   // abacus — L240 Bonus Breather
   (function () {
     let beads = '';
     const rows = [82, 110, 138], cols = [78, 102, 126, 150, 174];
     const offs = [[0, 1, 0, 2, 1], [2, 0, 1, 0, 2], [1, 2, 0, 1, 0]];
     rows.forEach((y, r) => {
       beads += '<path d="M62 ' + y + ' L178 ' + y + '" stroke="#5f3d12" stroke-width="4"/>';
       cols.forEach((x, c) => {
         const bx = x + (offs[r][c] - 1) * 7;
         beads += '<ellipse cx="' + bx + '" cy="' + y + '" rx="10.5" ry="8" fill="' + (r % 2 ? '#e8890c' : '#d94f3d') + '" stroke="#6e2a10" stroke-width="3"/>';
       });
     });
     SVG.abacus = floorStd({
       d: floorRR(54, 50, 132, 124, 8),
       c0: '#c98d4b', c1: '#a5713d', c2: '#8a5a28', outline: '#5f3d12', shadeC: '#4a2f0c',
       inside: '<rect x="62" y="58" width="116" height="108" fill="#7a4d1c" opacity="0.35"/>' + beads
     });
   })();

   // kiln — L241 Old Town Gate (GATE)
   SVG.kiln = floorStd({
     d: 'M82 208 L82 152 Q82 96 102 78 Q110 42 120 38 Q130 42 138 78 Q158 96 158 152 L158 208 Z',
     c0: '#cf7a52', c1: '#b0502f', c2: '#8a3a20', outline: '#57230f', shadeC: '#401a0a',
     inside: '<path d="M86 128 Q120 118 154 128 M84 168 Q120 158 156 168" stroke="#7e3520" stroke-width="4.5" fill="none" opacity="0.6"/>',
     extra: '<path d="M102 208 L102 162 Q120 142 138 162 L138 208 Z" fill="#2b1408"/>' +
       '<path d="M120 196 Q106 178 114 162 Q120 172 124 162 Q134 178 120 196 Z" fill="#f2762e"/>' +
       '<path d="M120 188 Q113 178 119 168 Q127 178 120 188 Z" fill="#ffd21f"/>' +
       '<path d="M112 30 Q100 16 112 6 M130 32 Q142 18 130 6" stroke="#c9cdd2" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.75"/>'
   });

   // bellows — L257 Lost & Found
   SVG.bellows = floorStd({
     d: 'M120 34 Q159 82 153 138 Q149 182 120 197 Q91 182 87 138 Q81 82 120 34 Z',
     c0: '#c98d5f', c1: '#a5713d', c2: '#845726', outline: '#5f3a14', shadeC: '#452a0e',
     inside: '<path d="M120 52 Q143 90 139 134 Q136 166 120 178 Q104 166 101 134 Q97 90 120 52 Z" fill="none" stroke="#7a4d1c" stroke-width="4" opacity="0.6"/>' +
       '<circle cx="120" cy="76" r="4" fill="#5f3a14"/><circle cx="104" cy="150" r="3.4" fill="#5f3a14"/><circle cx="136" cy="150" r="3.4" fill="#5f3a14"/>',
     extra: '<path d="M107 197 L133 197 L125 226 L115 226 Z" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M106 36 L92 12 M134 36 L148 12" stroke="#7a4d1c" stroke-width="9" stroke-linecap="round"/>' +
       '<circle cx="120" cy="30" r="7" fill="none" stroke="#5f3a14" stroke-width="4.5"/>'
   });

   // potterswheel — L258 Smooth Turns
   SVG.potterswheel = floorStd({
     d: 'M60 146 a60 17 0 1 0 120 0 a60 17 0 1 0 -120 0 Z',
     c0: '#9fb2ba', c1: '#8296a3', c2: '#64798a', outline: '#46545f', shadeC: '#37434d',
     inside: '<ellipse cx="120" cy="146" rx="38" ry="10" fill="none" stroke="#46545f" stroke-width="3.5" opacity="0.6"/>',
     extra: '<path d="M95 144 Q90 106 107 94 Q102 74 120 72 Q138 74 133 94 Q150 106 145 144 Q120 154 95 144 Z" fill="#d97c4a" stroke="#8a4520" stroke-width="4.5" stroke-linejoin="round"/>' +
       '<ellipse cx="120" cy="76" rx="13" ry="4.5" fill="#8a4520"/>' +
       '<rect x="112" y="160" width="16" height="22" fill="#46545f"/>' +
       '<ellipse cx="120" cy="192" rx="42" ry="12" fill="#64798a" stroke="#37434d" stroke-width="4"/>' +
       '<path d="M84 182 L76 206 M156 182 L164 206" stroke="#37434d" stroke-width="7" stroke-linecap="round"/>',
     hl: [92, 140, 26, 8, 0, 0.15]
   });

   // bucket — L259 Scattered Streets
   SVG.bucket = floorStd({
     d: 'M74 82 L166 82 L157 194 Q156 206 144 206 L96 206 Q84 206 83 194 Z',
     c0: '#d9b57e', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     inside: '<ellipse cx="120" cy="86" rx="40" ry="9" fill="#7fc4de" opacity="0.85"/>' +
       '<path d="M80 118 L160 118 M78 164 L162 164" stroke="#3d4f61" stroke-width="7" opacity="0.75"/>' +
       '<path d="M96 86 L100 204 M120 86 L120 204 M144 86 L140 204" stroke="#5f3d12" stroke-width="3.5" opacity="0.35"/>',
     extra: '<path d="M76 84 Q120 30 164 84" stroke="#3d4f61" stroke-width="7" fill="none" stroke-linecap="round"/>'
   });

   // soap — L260 Bonus Breather
   SVG.soap = floorStd({
     d: floorRR(62, 148, 116, 42, 11),
     c0: '#a8d8b9', c1: '#7fb98f', c2: '#5da573', outline: '#356b47', shadeC: '#2a5539',
     inside: '<ellipse cx="120" cy="169" rx="34" ry="9" fill="none" stroke="#e6f4ea" stroke-width="4" opacity="0.7"/>',
     extra: '<path d="' + floorRR(82, 110, 100, 40, 10) + '" fill="#f2a7bb" stroke="#a34a63" stroke-width="4.5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(102, 78, 66, 34, 9) + '" fill="#fdf3d8" stroke="#b39b62" stroke-width="4.5" stroke-linejoin="round"/>' +
       '<circle cx="52" cy="84" r="10" fill="none" stroke="#7fc4de" stroke-width="4" opacity="0.85"/>' +
       '<circle cx="192" cy="102" r="8" fill="none" stroke="#7fc4de" stroke-width="4" opacity="0.85"/>' +
       '<circle cx="66" cy="52" r="6.5" fill="none" stroke="#7fc4de" stroke-width="3.5" opacity="0.8"/>' +
       '<circle cx="182" cy="56" r="5.5" fill="none" stroke="#7fc4de" stroke-width="3.5" opacity="0.8"/>'
   });

   // forge — L261 Old Town Gate (GATE) (replaces anvil seed; anvil claimed L89)
   SVG.forge = floorStd({
     d: 'M54 208 L54 114 L86 114 L86 60 Q86 46 100 46 L140 46 Q154 46 154 60 L154 114 L186 114 L186 208 Z',
     c0: '#b3a08c', c1: '#96836c', c2: '#776652', outline: '#55483a', shadeC: '#3d332a',
     inside: '<path d="M94 208 L94 152 Q120 128 146 152 L146 208 Z" fill="#241207"/>' +
       '<path d="M120 200 Q100 176 110 154 Q116 168 121 152 Q124 166 131 156 Q140 178 120 200 Z" fill="#f2762e"/>' +
       '<path d="M120 192 Q110 178 118 164 Q129 178 120 192 Z" fill="#ffd21f"/>' +
       '<path d="M62 140 L78 140 M162 140 L178 140 M62 176 L78 176 M162 176 L178 176" stroke="#55483a" stroke-width="4" opacity="0.55"/>',
     extra: '<path d="M104 208 Q120 196 136 208 Z" fill="#2f2f36"/>' +
       '<path d="M64 208 L176 208" stroke="#3d332a" stroke-width="6" stroke-linecap="round"/>'
   });

   // hideframe — L277 Lost & Found
   (function () {
     let lacing = '';
     for (let i = 0; i < 4; i++) {
       const y = 76 + i * 32;
       lacing += '<path d="M64 ' + y + ' L82 ' + (y + 8) + ' M176 ' + y + ' L158 ' + (y + 8) + '" stroke="#8a6a30" stroke-width="3.5"/>';
     }
     for (let i = 0; i < 3; i++) {
       const x = 92 + i * 28;
       lacing += '<path d="M' + x + ' 54 L' + (x + 6) + ' 72 M' + x + ' 186 L' + (x + 6) + ' 170" stroke="#8a6a30" stroke-width="3.5"/>';
     }
     SVG.hideframe = floorStd({
       d: floorRR(56, 46, 128, 150, 6),
       c0: '#c98d4b', c1: '#a5713d', c2: '#8a5a28', outline: '#5f3d12', shadeC: '#4a2f0c',
       inside: '<path d="M84 74 Q120 60 156 74 Q168 118 158 168 Q120 182 82 168 Q72 118 84 74 Z" fill="#e8c48e" stroke="#9a7434" stroke-width="4"/>' + lacing +
         '<path d="M100 104 Q120 96 140 104 M98 140 Q118 132 142 140" stroke="#c49a58" stroke-width="3.5" fill="none" opacity="0.8"/>'
     });
   })();

   // trowel — L278 Smooth Turns
   SVG.trowel = floorStd({
     d: 'M62 148 L148 90 Q159 83 167 92 Q175 101 165 111 L92 169 Q79 179 67 168 Q58 159 62 148 Z',
     c0: '#d5dde2', c1: '#b9c6cf', c2: '#93a7b3', outline: '#5f7280', shadeC: '#5f7280', shadeOp: 0.22,
     inside: '<path d="M76 148 L148 100" stroke="#7e939e" stroke-width="4" opacity="0.6"/>',
     extra: '<path d="M140 84 L172 50" stroke="#8296a3" stroke-width="9" stroke-linecap="round"/>' +
       '<path d="M164 56 L186 34 Q193 27 201 33 Q209 40 202 49 L180 72 Z" fill="#c98d4b" stroke="#7a4d1c" stroke-width="4.5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(52, 182, 86, 30, 4) + '" fill="#b0502f" stroke="#6e2a10" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M58 197 L132 197" stroke="#e8dcc0" stroke-width="4" opacity="0.7"/>' +
       '<path d="M96 158 Q110 146 124 152 Q112 162 98 162 Z" fill="#c9cdd2"/>'
   });

   // chimneys — L279 Scattered Streets
   SVG.chimneys = floorStd({
     d: 'M70 208 L70 106 L170 106 L170 208 Z',
     c0: '#bd6a44', c1: '#a34a2e', c2: '#7e3520', outline: '#4d1f10', shadeC: '#3a170b',
     inside: '<path d="M74 138 L166 138 M74 168 L166 168 M96 108 L96 136 M130 108 L130 136 M108 140 L108 166 M142 140 L142 166" stroke="#57230f" stroke-width="3.5" opacity="0.45"/>',
     extra: '<path d="' + floorRR(78, 62, 23, 46, 3) + '" fill="#d97c4a" stroke="#6e2a10" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(108, 52, 24, 56, 3) + '" fill="#d97c4a" stroke="#6e2a10" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(139, 62, 23, 46, 3) + '" fill="#d97c4a" stroke="#6e2a10" stroke-width="4" stroke-linejoin="round"/>' +
       '<ellipse cx="89" cy="63" rx="9" ry="3.6" fill="#33261a"/><ellipse cx="120" cy="53" rx="9.5" ry="3.8" fill="#33261a"/><ellipse cx="150" cy="63" rx="9" ry="3.6" fill="#33261a"/>' +
       '<path d="M126 44 Q114 28 126 16 Q136 26 128 40" stroke="#c9cdd2" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.7"/>'
   });

   // candledip — L280 Bonus Breather
   (function () {
     let tapers = '';
     for (let i = 0; i < 4; i++) {
       const x = 88 + i * 21;
       tapers += '<rect x="' + x + '" y="54" width="7.5" height="62" rx="3.5" fill="#fdf6e0" stroke="#b8a67e" stroke-width="2.8"/>' +
         '<path d="M' + (x + 3.7) + ' 54 L' + (x + 3.7) + ' 46" stroke="#5f4a2a" stroke-width="2.8"/>';
     }
     SVG.candledip = floorStd({
       d: 'M62 38 L76 38 L76 202 L62 202 Z M164 38 L178 38 L178 202 L164 202 Z M62 38 L178 38 L178 52 L62 52 Z',
       c0: '#a5713d', c1: '#8a5a28', c2: '#6e4520', outline: '#4a2f0c', shadeC: '#38230a',
       extra: tapers +
         '<path d="' + floorRR(62, 168, 116, 9, 4) + '" fill="#8a5a28"/>' +
         '<path d="M92 196 Q96 204 92 210 M124 196 Q128 204 124 210 M152 196 Q156 204 152 210" stroke="#e8dcc0" stroke-width="4" fill="none" opacity="0.8"/>'
     });
   })();

   // well — L281 Old Town Gate (GATE) (a whole well; distinct from batch 2's `pulley`)
   SVG.well = floorStd({
     d: 'M56 138 L184 138 L184 198 Q184 210 172 210 L68 210 Q56 210 56 198 Z',
     c0: '#b9bfc5', c1: '#a8adb5', c2: '#8a9096', outline: '#596066', shadeC: '#596066', shadeOp: 0.22,
     inside: '<ellipse cx="120" cy="140" rx="60" ry="11" fill="#37434d"/>' +
       '<path d="M60 168 L180 168 M84 142 L84 206 M120 142 L120 208 M156 142 L156 206" stroke="#6e747c" stroke-width="3.5" opacity="0.5"/>',
     extra: '<rect x="62" y="62" width="13" height="78" fill="#8a5a28" stroke="#5f3d12" stroke-width="3.5"/>' +
       '<rect x="165" y="62" width="13" height="78" fill="#8a5a28" stroke="#5f3d12" stroke-width="3.5"/>' +
       '<path d="M44 68 L120 26 L196 68 L178 68 L120 42 L62 68 Z" fill="#b0502f" stroke="#6e2a10" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M68 84 L172 84" stroke="#5f3d12" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="178" cy="84" r="8" fill="#5f3d12"/>' +
       '<path d="M120 84 L120 112" stroke="#8a6a30" stroke-width="4"/>' +
       '<path d="' + floorRR(108, 112, 24, 18, 4) + '" fill="#b57f36" stroke="#5f3d12" stroke-width="3.5" stroke-linejoin="round"/>'
   });

   // sundial — L297 Lost & Found (distinct from batch 2's `hourglass`)
   (function () {
     let ticks = '';
     for (let i = 0; i < 7; i++) {
       const a = Math.PI * (0.15 + i * 0.116), x = 120 + 44 * Math.cos(a), y = 106 + 15 * Math.sin(a);
       ticks += '<path d="M120 106 L' + x.toFixed(1) + ' ' + y.toFixed(1) + '" stroke="#8a5a28" stroke-width="3" opacity="0.7"/>';
     }
     SVG.sundial = floorStd({
       d: 'M52 106 a68 25 0 1 0 136 0 a68 25 0 1 0 -136 0 Z',
       c0: '#e8c48e', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
       inside: ticks,
       extra: '<path d="M120 106 L120 62 L156 100 Q138 110 120 106 Z" fill="#b57f36" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M99 126 L141 126 L149 204 L91 204 Z" fill="#a8adb5" stroke="#6e747c" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="' + floorRR(79, 202, 82, 12, 4) + '" fill="#8a9096" stroke="#6e747c" stroke-width="4" stroke-linejoin="round"/>',
       hl: [88, 96, 26, 8, 0, 0.15]
     });
   })();

   // typewriter — L298 Smooth Turns
   (function () {
     let keys = '';
     for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
       keys += '<circle cx="' + (82 + c * 13 + (r % 2) * 6) + '" cy="' + (164 + r * 13) + '" r="4.2" fill="#d9d9d9" opacity="0.85"/>';
     }
     SVG.typewriter = floorStd({
       d: 'M58 138 L182 138 L190 194 Q191 206 179 206 L61 206 Q49 206 50 194 Z',
       c0: '#4a5a66', c1: '#37474f', c2: '#26343c', outline: '#121e24', shadeC: '#0a1216',
       behind: '<path d="' + floorRR(82, 26, 76, 78, 4) + '" fill="#f7f1de" stroke="#b8a67e" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M94 48 L146 48 M94 62 L146 62 M94 76 L132 76 M94 90 L140 90" stroke="#b9bfc5" stroke-width="4.5"/>',
       inside: keys,
       extra: '<path d="' + floorRR(62, 94, 116, 13, 6) + '" fill="#1d2930" stroke="#0d151a" stroke-width="4" stroke-linejoin="round"/>' +
         '<circle cx="56" cy="100" r="9" fill="#1d2930" stroke="#0d151a" stroke-width="3.5"/><circle cx="184" cy="100" r="9" fill="#1d2930" stroke="#0d151a" stroke-width="3.5"/>' +
         '<circle cx="98" cy="126" r="10" fill="#141f29" stroke="#0d151a" stroke-width="3"/><circle cx="142" cy="126" r="10" fill="#141f29" stroke="#0d151a" stroke-width="3"/>' +
         '<path d="' + floorRR(84, 196, 72, 9, 4) + '" fill="#141f29"/>'
     });
   })();

   // brooms — L299 Scattered Streets
   SVG.brooms = floorStd({
     d: 'M95 118 L145 118 L163 208 L77 208 Z',
     c0: '#f2d492', c1: '#e8c48e', c2: '#c99a58', outline: '#6e4c1e', shadeC: '#6e4c1e',
     behind: '<path d="M74 118 L96 118 L88 190 L60 196 Z" fill="#c99a58" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M166 118 L144 118 L152 190 L180 196 Z" fill="#c99a58" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<rect x="76" y="36" width="9" height="86" fill="#8a5a28" transform="rotate(9 80 80)"/>' +
       '<rect x="155" y="36" width="9" height="86" fill="#8a5a28" transform="rotate(-9 159 80)"/>',
     inside: '<path d="M100 128 L96 200 M120 128 L120 202 M140 128 L144 200" stroke="#a97a3e" stroke-width="3.5" opacity="0.6"/>',
     extra: '<rect x="114" y="52" width="12" height="70" fill="#a5713d" stroke="#5f3d12" stroke-width="3.5"/>' +
       '<path d="' + floorRR(92, 112, 56, 13, 5) + '" fill="#b03a2a" stroke="#5f1d12" stroke-width="4" stroke-linejoin="round"/>'
   });

   // bootsign — L300 Bonus Breather (gilded guild sign)
   SVG.bootsign = floorStd({
     d: 'M90 82 L130 82 L130 138 L174 156 Q189 162 185 177 Q182 190 165 190 L90 190 Z',
     c0: '#f2cd6b', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
     inside: '<path d="M92 168 L182 168" stroke="#8a5a28" stroke-width="5" opacity="0.55"/>' +
       '<path d="' + floorRR(90, 176, 20, 14, 3) + '" fill="#b57f36"/>',
     extra: '<rect x="30" y="40" width="128" height="11" rx="5" fill="#2f3e46"/>' +
       '<path d="M30 34 L30 62 M36 40 Q52 26 66 36" stroke="#2f3e46" stroke-width="6" fill="none" stroke-linecap="round"/>' +
       '<path d="M66 51 L92 78 M138 51 L132 78" stroke="#2f3e46" stroke-width="4" stroke-dasharray="6 5"/>',
     hl: [104, 100, 24, 11, -24, 0.18]
   });
 // ================= UNIQUE BATCH 4 (levels 301-400, new subjects) =================
 // Scripted transform of unique/subjects-batch4.js (helper names renamed
 // to the game's floor-prefixed ones); evaluated strings byte-identical
 // to the canonical art module (equivalence harness in the PR).
 // Batch 4's art module changed two builder defaults for the cuter pass
 // (highlight [92,80,48,24,-24,0.26], shade opacity 0.26) and added a
 // ring helper, so its subjects build through the batch-local floorStd4
 // and floorRingD below, which reproduce those defaults exactly on top
 // of floorStd.
   function floorStd4(o){
     const q=Object.assign({},o);
     if(q.hl==null)q.hl=[92,80,48,24,-24,0.26];
     if(q.shadeOp==null)q.shadeOp=0.26;
     return floorStd(q);
   }
   function floorRingD(cx,cy,ro,ri){
     return 'M'+(cx-ro)+' '+cy+' a'+ro+' '+ro+' 0 1 0 '+(2*ro)+' 0 a'+ro+' '+ro+' 0 1 0 '+(-2*ro)+' 0 Z '+
       'M'+(cx-ri)+' '+cy+' a'+ri+' '+ri+' 0 1 1 '+(2*ri)+' 0 a'+ri+' '+ri+' 0 1 1 '+(-2*ri)+' 0 Z';
   }

   // ================= BATCH 4 SUBJECTS (cuter pass) =================
   // ---- Market 13-17: flower stall ----
   // bouquet — L301 Market Morning (batch opener emblem: plump blooms in a paper cone)
   (function () {
     const bloom = (cx, cy, r, fill, out) =>
       '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + out + '" stroke-width="4"/>' +
       '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.45) + '" fill="' + out + '" opacity="0.35"/>';
     SVG.bouquet = floorStd4({
       d: 'M82 116 L158 116 L130 204 Q120 216 110 204 Z',
       c0: '#fdf3d8', c1: '#f7e3b0', c2: '#eecf8d', outline: '#a8792c', shadeC: '#a8792c',
       behind: '<path d="M96 118 L88 78 M120 120 L120 66 M144 118 L152 78" stroke="#3f9142" stroke-width="7" stroke-linecap="round"/>',
       inside: '<path d="M92 150 L148 150 M100 180 L140 180" stroke="#d9b96a" stroke-width="4" opacity="0.6"/>',
       extra: bloom(84, 88, 21, '#f78fb0', '#b84a72') + bloom(120, 70, 24, '#f26d8d', '#a83250') +
         bloom(156, 88, 21, '#ffb3c8', '#c25e7e') + bloom(102, 100, 18, '#ffd166', '#b57f14') +
         bloom(140, 102, 18, '#c39bd3', '#7d4f96') +
         '<path d="M104 132 Q120 122 136 132 Q128 146 120 146 Q112 146 104 132 Z" fill="#e2486b" stroke="#8e2440" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M120 146 L112 168 M120 146 L128 168" stroke="#8e2440" stroke-width="4" stroke-linecap="round"/>',
       hl: [108, 140, 30, 13, -24, 0.2]
     });
   })();

   // rose — L302 Tour Group (one plump rose, spiral heart)
   SVG.rose = floorStd4({
     d: floorSmoothClosed([[120, 34], [152, 46], [164, 76], [152, 106], [120, 114], [88, 106], [76, 76], [88, 46]]),
     c0: '#fb8fa8', c1: '#f26d8d', c2: '#d14e6e', outline: '#8e2440', shadeC: '#7c1d36',
     inside: '<path d="M120 58 Q140 62 138 78 Q136 92 120 92 Q104 92 102 78 Q100 64 112 60 Q122 57 126 66 Q129 74 120 76" stroke="#a83250" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.7"/>',
     extra: '<path d="M120 114 Q118 168 122 208" stroke="#3f9142" stroke-width="9" fill="none" stroke-linecap="round"/>' +
       '<path d="M120 164 Q86 158 70 132 Q100 128 120 148 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M122 184 Q154 176 168 152 Q140 150 122 168 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>',
     hl: [102, 62, 26, 13, -24, 0.3]
   });

   // tulips — L303 Paint Party (three chubby tulip cups)
   (function () {
     const tulip = (cx, cy, s, fill, out) =>
       '<path d="M' + (cx - 20 * s) + ' ' + cy + ' Q' + (cx - 20 * s) + ' ' + (cy + 34 * s) + ' ' + cx + ' ' + (cy + 36 * s) +
       ' Q' + (cx + 20 * s) + ' ' + (cy + 34 * s) + ' ' + (cx + 20 * s) + ' ' + cy +
       ' L' + (cx + 10 * s) + ' ' + (cy + 12 * s) + ' L' + cx + ' ' + (cy - 2 * s) + ' L' + (cx - 10 * s) + ' ' + (cy + 12 * s) + ' Z" fill="' + fill + '" stroke="' + out + '" stroke-width="4" stroke-linejoin="round"/>';
     SVG.tulips = floorStd4({
       d: 'M104 128 L136 128 L132 196 Q131 206 121 206 L119 206 Q109 206 108 196 Z',
       c0: '#7cc47f', c1: '#58b368', c2: '#3c8a4c', outline: '#256b2c', shadeC: '#1d4d24',
       behind: '<path d="M92 132 Q66 92 84 52 Q104 88 100 130 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M148 132 Q174 92 156 52 Q136 88 140 130 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
         tulip(72, 62, 0.95, '#ffb3c8', '#c25e7e') + tulip(168, 62, 0.95, '#ffd166', '#b57f14'),
       extra: tulip(120, 44, 1.15, '#f26d8d', '#a83250'),
       hl: [114, 156, 18, 10, -24, 0.22]
     });
   })();

   // daisy — L304 Chain Lane (round friendly daisy)
   (function () {
     let petals = '';
     for (let i = 0; i < 10; i++) {
       petals += '<ellipse cx="120" cy="52" rx="14" ry="30" transform="rotate(' + (i * 36) + ' 120 96)" fill="#ffffff" stroke="#cbbfa4" stroke-width="3.5"/>';
     }
     SVG.daisy = floorStd4({
       d: floorCirc(120, 96, 30),
       c0: '#ffd94d', c1: '#ffc93c', c2: '#f0a81e', outline: '#a87414', shadeC: '#a87414',
       behind: petals,
       inside: '<circle cx="108" cy="88" r="3.2" fill="#c07f10"/><circle cx="126" cy="84" r="3.2" fill="#c07f10"/><circle cx="134" cy="100" r="3.2" fill="#c07f10"/><circle cx="114" cy="106" r="3.2" fill="#c07f10"/><circle cx="100" cy="100" r="2.8" fill="#c07f10"/>',
       extra: '<path d="M120 126 Q117 172 121 210" stroke="#3f9142" stroke-width="9" fill="none" stroke-linecap="round"/>' +
         '<path d="M120 172 Q90 164 76 142 Q102 138 120 156 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>',
       hl: [106, 84, 18, 9, -24, 0.3]
     });
   })();

   // flowercart — L305 Market Rush finale (tiered cart heaped with blooms)
   (function () {
     const bloom = (cx, cy, r, fill, out) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3.5"/>';
     SVG.flowercart = floorStd4({
       d: 'M56 128 L184 128 L176 178 Q174 190 162 190 L78 190 Q66 190 64 178 Z',
       c0: '#c98d5f', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
       inside: '<path d="M62 156 L178 156" stroke="#5f3d12" stroke-width="4" opacity="0.4"/>',
       extra: '<circle cx="84" cy="200" r="17" fill="#5a4632" stroke="#33241a" stroke-width="5"/><circle cx="84" cy="200" r="6" fill="#c9a876"/>' +
         '<circle cx="160" cy="200" r="17" fill="#5a4632" stroke="#33241a" stroke-width="5"/><circle cx="160" cy="200" r="6" fill="#c9a876"/>' +
         '<path d="M184 138 L206 122" stroke="#5f3d12" stroke-width="8" stroke-linecap="round"/>' +
         '<path d="' + floorRR(66, 100, 46, 30, 8) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="' + floorRR(128, 100, 46, 30, 8) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="' + floorRR(97, 78, 46, 30, 8) + '" fill="#96a9b5" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
         bloom(78, 92, 13, '#f26d8d', '#a83250') + bloom(100, 86, 12, '#ffd166', '#b57f14') + bloom(140, 86, 12, '#ffb3c8', '#c25e7e') +
         bloom(162, 92, 13, '#c39bd3', '#7d4f96') + bloom(108, 66, 13, '#f78fb0', '#b84a72') + bloom(132, 64, 12, '#ff9d5c', '#b85c14'),
       hl: [92, 140, 34, 14, -24, 0.2]
     });
   })();

   // wreath — L321 Market Morning (plump leafy ring with bow)
   (function () {
     let leaves = '';
     for (let i = 0; i < 12; i++) {
       const a = i * Math.PI / 6, x = 120 + 62 * Math.cos(a), y = 112 + 62 * Math.sin(a);
       leaves += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="15" ry="9" transform="rotate(' + (i * 30 + 90) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')" fill="#58b368" opacity="0.85"/>';
     }
     SVG.wreath = floorStd4({
       d: floorRingD(120, 112, 74, 40),
       c0: '#69bd74', c1: '#4f9e57', c2: '#35793d', outline: '#256b2c', shadeC: '#1d4d24',
       inside: leaves +
         '<circle cx="76" cy="66" r="7" fill="#e2486b"/><circle cx="168" cy="76" r="7" fill="#e2486b"/><circle cx="172" cy="152" r="7" fill="#e2486b"/><circle cx="70" cy="156" r="7" fill="#e2486b"/><circle cx="120" cy="40" r="7" fill="#ffd166"/>',
       extra: '<path d="M120 176 L96 152 Q112 138 120 152 Q128 138 144 152 L120 176 Z" fill="#e2486b" stroke="#8e2440" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M114 172 L104 202 M126 172 L136 202" stroke="#8e2440" stroke-width="5" stroke-linecap="round"/>',
       hl: [88, 66, 30, 13, -30, 0.22]
     });
   })();

   // lavender — L322 Tour Group (tied bunch of purple spikes)
   (function () {
     let spikes = '';
     const xs = [84, 102, 120, 138, 156];
     xs.forEach((x, i) => {
       const top = 44 + Math.abs(i - 2) * 10;
       spikes += '<path d="M' + x + ' 130 L' + x + ' ' + (top + 26) + '" stroke="#3f9142" stroke-width="6" stroke-linecap="round"/>';
       for (let j = 0; j < 4; j++) {
         const y = top + j * 9;
         spikes += '<ellipse cx="' + (x - 6) + '" cy="' + y + '" rx="6.5" ry="8" fill="#9b7ed9"/><ellipse cx="' + (x + 6) + '" cy="' + (y + 4) + '" rx="6.5" ry="8" fill="#8a68c8"/>';
       }
       spikes += '<ellipse cx="' + x + '" cy="' + (top - 4) + '" rx="7" ry="9" fill="#a98fe0"/>';
     });
     SVG.lavender = floorStd4({
       d: 'M96 128 L144 128 L128 208 Q120 216 112 208 Z',
       c0: '#7cc47f', c1: '#58b368', c2: '#3c8a4c', outline: '#256b2c', shadeC: '#1d4d24',
       behind: spikes,
       extra: '<path d="M96 140 Q120 128 144 140 L144 156 Q120 146 96 156 Z" fill="#f2b8c6" stroke="#c25e7e" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M120 150 L108 128 M120 150 L134 130" stroke="#c25e7e" stroke-width="4" stroke-linecap="round"/>',
       hl: [110, 168, 16, 12, -24, 0.2]
     });
   })();

   // daffodil — L323 Paint Party (plump trumpet bloom)
   (function () {
     let petals = '';
     for (let i = 0; i < 6; i++) {
       petals += '<ellipse cx="120" cy="56" rx="13" ry="26" transform="rotate(' + (i * 60 + 30) + ' 120 92)" fill="#fff3b0" stroke="#d9b84a" stroke-width="3.5"/>';
     }
     SVG.daffodil = floorStd4({
       d: 'M96 66 L144 66 L134 106 Q120 116 106 106 Z',
       c0: '#ffd94d', c1: '#ffc93c', c2: '#f5a623', outline: '#a87414', shadeC: '#a87414',
       behind: petals,
       inside: '<path d="M104 74 Q120 82 136 74" stroke="#d98a00" stroke-width="4" fill="none" opacity="0.6"/>',
       extra: '<path d="M100 66 Q120 54 140 66" stroke="#f5a623" stroke-width="7" fill="none" stroke-linecap="round"/>' +
         '<path d="M120 112 Q118 168 122 210" stroke="#3f9142" stroke-width="9" fill="none" stroke-linecap="round"/>' +
         '<path d="M120 168 Q88 162 72 138 Q100 132 120 152 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M122 186 Q152 178 166 156 Q140 152 122 170 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>',
       hl: [108, 80, 18, 9, -24, 0.3]
     });
   })();

   // violetpot — L324 Chain Lane (small pot, round violet blooms)
   (function () {
     const bloom = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#8a68c8" stroke="#5f3d96" stroke-width="3.5"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.32) + '" fill="#ffd166"/>';
     const leaf = (cx, cy, a) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="15" ry="10" transform="rotate(' + a + ' ' + cx + ' ' + cy + ')" fill="#4f9e57" stroke="#256b2c" stroke-width="3.5"/>';
     SVG.violetpot = floorStd4({
       d: 'M86 134 L154 134 L147 198 Q146 208 136 208 L104 208 Q94 208 93 198 Z',
       c0: '#e8895a', c1: '#d96c3a', c2: '#b34d20', outline: '#6e2a10', shadeC: '#571f0a',
       behind: leaf(86, 116, -24) + leaf(154, 116, 24) + leaf(120, 108, 0) +
         bloom(94, 92, 14) + bloom(122, 80, 16) + bloom(148, 94, 13),
       extra: '<path d="' + floorRR(76, 116, 88, 22, 9) + '" fill="#c85a28" stroke="#6e2a10" stroke-width="5" stroke-linejoin="round"/>',
       hl: [106, 158, 20, 11, -24, 0.22]
     });
   })();

   // trellisheart — L325 Market Rush finale (heart trellis with climbing roses)
   (function () {
     const heart = 'M120 196 Q58 148 54 100 Q52 62 86 56 Q110 52 120 76 Q130 52 154 56 Q188 62 186 100 Q182 148 120 196 Z';
     const rose = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#f26d8d" stroke="#a83250" stroke-width="3.5"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.4) + '" fill="#a83250" opacity="0.4"/>';
     SVG.trellisheart = floorStd4({
       d: heart,
       c0: '#d9b98a', c1: '#c99a58', c2: '#a97a3e', outline: '#5f3d12', shadeC: '#5f3d12',
       inside: '<path d="M84 70 L168 178 M156 70 L72 178 M66 108 L180 108 M84 148 L162 148" stroke="#8a5c22" stroke-width="4" opacity="0.45"/>',
       extra: '<path d="M62 196 L178 196" stroke="#5f3d12" stroke-width="7" stroke-linecap="round"/>' +
         '<path d="M70 210 L70 196 M170 210 L170 196" stroke="#5f3d12" stroke-width="7" stroke-linecap="round"/>' +
         rose(74, 84, 12) + rose(168, 92, 12) + rose(120, 58, 13) + rose(92, 158, 11) + rose(150, 160, 11) +
         '<ellipse cx="96" cy="112" rx="11" ry="7" transform="rotate(-30 96 112)" fill="#4f9e57"/>' +
         '<ellipse cx="146" cy="120" rx="11" ry="7" transform="rotate(30 146 120)" fill="#4f9e57"/>',
       hl: [92, 84, 26, 12, -24, 0.2]
     });
   })();

   // lily — L341 Market Morning (soft six-tepal lily)
   (function () {
     let tepals = '';
     for (let i = 0; i < 6; i++) {
       tepals += '<ellipse cx="120" cy="54" rx="14" ry="32" transform="rotate(' + (i * 60) + ' 120 98)" fill="#fdfdff" stroke="#d9a7bd" stroke-width="3.5"/>';
     }
     SVG.lily = floorStd4({
       d: floorCirc(120, 98, 17),
       c0: '#ffe3ee', c1: '#ffb3c8', c2: '#f78fb0', outline: '#b84a72', shadeC: '#b84a72',
       behind: tepals +
         '<path d="M120 130 Q118 176 122 212" stroke="#3f9142" stroke-width="9" fill="none" stroke-linecap="round"/>' +
         '<path d="M120 176 Q90 168 76 146 Q102 142 120 160 Z" fill="#4f9e57" stroke="#256b2c" stroke-width="4" stroke-linejoin="round"/>',
       inside: '<circle cx="112" cy="94" r="2.6" fill="#b84a72"/><circle cx="128" cy="94" r="2.6" fill="#b84a72"/><circle cx="120" cy="104" r="2.6" fill="#b84a72"/>',
       extra: '<path d="M104 82 L96 62 M136 82 L144 62 M120 78 L120 54" stroke="#e8a13c" stroke-width="4" stroke-linecap="round"/>' +
         '<circle cx="96" cy="60" r="4.5" fill="#e8a13c"/><circle cx="144" cy="60" r="4.5" fill="#e8a13c"/><circle cx="120" cy="52" r="4.5" fill="#e8a13c"/>',
       hl: [108, 88, 12, 7, -24, 0.3]
     });
   })();

   // iris — L342 Tour Group (plump purple iris)
   (function () {
     const std3 = (cx, cy, s, fill, out) =>
       '<path d="M' + cx + ' ' + (cy - 34 * s) + ' Q' + (cx + 16 * s) + ' ' + (cy - 6 * s) + ' ' + cx + ' ' + (cy + 14 * s) +
       ' Q' + (cx - 16 * s) + ' ' + (cy - 6 * s) + ' ' + cx + ' ' + (cy - 34 * s) + ' Z" fill="' + fill + '" stroke="' + out + '" stroke-width="3.5" stroke-linejoin="round"/>';
     SVG.iris = floorStd4({
       d: floorSmoothClosed([[120, 96], [150, 106], [158, 132], [140, 152], [120, 156], [100, 152], [82, 132], [90, 106]]),
       c0: '#b79ced', c1: '#9b7ed9', c2: '#7c5cc4', outline: '#4c3485', shadeC: '#3a2566',
       behind: std3(96, 74, 0.9, '#8a68c8', '#4c3485') + std3(144, 74, 0.9, '#8a68c8', '#4c3485') + std3(120, 62, 1.05, '#a98fe0', '#4c3485') +
         '<path d="M120 152 Q118 184 121 212" stroke="#3f9142" stroke-width="9" fill="none" stroke-linecap="round"/>' +
         '<path d="M118 150 Q84 168 66 150 Q70 122 96 116 Q112 128 118 150 Z" fill="#9b7ed9" stroke="#4c3485" stroke-width="3.5" stroke-linejoin="round"/>' +
         '<path d="M122 150 Q156 168 174 150 Q170 122 144 116 Q128 128 122 150 Z" fill="#9b7ed9" stroke="#4c3485" stroke-width="3.5" stroke-linejoin="round"/>',
       inside: '<path d="M108 116 Q120 124 132 116" stroke="#ffd94d" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.85"/>',
       hl: [104, 108, 18, 10, -24, 0.28]
     });
   })();

   // poppy — L343 Paint Party (plump red petals, dark heart)
   SVG.poppy = floorStd4({
     d: floorSmoothClosed([[120, 48], [156, 60], [168, 92], [152, 122], [120, 130], [88, 122], [72, 92], [84, 60]]),
     c0: '#ff7a66', c1: '#f4533f', c2: '#d63a28', outline: '#8f1f16', shadeC: '#701812',
     inside: '<path d="M92 66 Q120 84 148 66 M88 104 Q120 118 152 104" stroke="#c93324" stroke-width="4" fill="none" opacity="0.5"/>',
     extra: '<circle cx="120" cy="92" r="15" fill="#3a3a42"/>' +
       '<circle cx="106" cy="80" r="3" fill="#3a3a42"/><circle cx="134" cy="80" r="3" fill="#3a3a42"/><circle cx="104" cy="102" r="3" fill="#3a3a42"/><circle cx="136" cy="102" r="3" fill="#3a3a42"/><circle cx="120" cy="74" r="3" fill="#3a3a42"/>' +
       '<path d="M120 130 Q118 176 122 212" stroke="#3f9142" stroke-width="9" fill="none" stroke-linecap="round"/>' +
       '<ellipse cx="150" cy="168" rx="15" ry="10" transform="rotate(38 150 168)" fill="#7fae6b" stroke="#4a7038" stroke-width="3.5"/>',
     hl: [98, 68, 24, 12, -24, 0.28]
   });

   // fern — L344 Chain Lane (arching plump fronds)
   (function () {
     const frond = (rot, len, fill) => {
       let leaflets = '';
       for (let i = 0; i < 6; i++) {
         const y = 196 - i * (len / 6), w = 26 - i * 3.4;
         leaflets += '<ellipse cx="' + (120 - w) + '" cy="' + y + '" rx="' + w + '" ry="8" fill="' + fill + '"/>' +
           '<ellipse cx="' + (120 + w) + '" cy="' + y + '" rx="' + w + '" ry="8" fill="' + fill + '"/>';
       }
       return '<g transform="rotate(' + rot + ' 120 204)"><path d="M120 204 L120 ' + (204 - len) + '" stroke="#2f7031" stroke-width="7" stroke-linecap="round"/>' + leaflets + '</g>';
     };
     SVG.fern = floorStd4({
       d: floorSmoothClosed([[120, 182], [142, 192], [144, 210], [120, 218], [96, 210], [98, 192]]),
       c0: '#a5713d', c1: '#8a5a28', c2: '#6e4520', outline: '#4a2f0c', shadeC: '#4a2f0c',
       behind: frond(-38, 128, '#3c8a4c') + frond(38, 128, '#3c8a4c') + frond(-16, 152, '#4f9e57') + frond(16, 152, '#4f9e57') + frond(0, 164, '#58b368'),
       hl: [108, 196, 16, 8, -24, 0.2]
     });
   })();

   // orchidpot — L345 Market Rush finale (pot with arching orchid stem)
   (function () {
     const bloom = (cx, cy, r, fill, out) =>
       '<g><ellipse cx="' + cx + '" cy="' + (cy - r) + '" rx="' + (r * 0.62) + '" ry="' + r + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3.2"/>' +
       '<ellipse cx="' + (cx - r) + '" cy="' + cy + '" rx="' + r + '" ry="' + (r * 0.62) + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3.2"/>' +
       '<ellipse cx="' + (cx + r) + '" cy="' + cy + '" rx="' + r + '" ry="' + (r * 0.62) + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3.2"/>' +
       '<ellipse cx="' + cx + '" cy="' + (cy + r * 0.7) + '" rx="' + (r * 0.8) + '" ry="' + (r * 0.55) + '" fill="' + out + '"/>' +
       '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.3) + '" fill="#ffd166"/></g>';
     SVG.orchidpot = floorStd4({
       d: 'M84 146 L156 146 L149 202 Q148 212 138 212 L102 212 Q92 212 91 202 Z',
       c0: '#fdf3d8', c1: '#f2e3c2', c2: '#e0cda0', outline: '#a8895a', shadeC: '#a8895a',
       behind: '<path d="M120 148 Q116 84 84 58" stroke="#3f9142" stroke-width="7" fill="none" stroke-linecap="round"/>' +
         '<path d="M120 148 Q150 128 176 132" stroke="#3f9142" stroke-width="6" fill="none" stroke-linecap="round"/>' +
         '<ellipse cx="164" cy="140" rx="17" ry="10" transform="rotate(24 164 140)" fill="#4f9e57" stroke="#256b2c" stroke-width="3.5"/>' +
         '<ellipse cx="88" cy="140" rx="16" ry="9" transform="rotate(-28 88 140)" fill="#4f9e57" stroke="#256b2c" stroke-width="3.5"/>',
       extra: '<path d="' + floorRR(74, 130, 92, 22, 9) + '" fill="#e8dcc0" stroke="#a8895a" stroke-width="5" stroke-linejoin="round"/>' +
         bloom(62, 50, 19, '#f5c6e0', '#b84a72') + bloom(104, 36, 16, '#f5c6e0', '#b84a72') +
         '<circle cx="142" cy="50" r="10" fill="#e8a7cc" stroke="#b84a72" stroke-width="3.5"/>',
       hl: [104, 168, 22, 11, -24, 0.22]
     });
   })();

   // garland — L361 Market Morning (plump swag with blooms)
   (function () {
     const bloom = (cx, cy, r, fill, out) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3.2"/>';
     SVG.garland = floorStd4({
       d: 'M36 62 Q120 150 204 62 L204 92 Q120 182 36 92 Z',
       c0: '#69bd74', c1: '#4f9e57', c2: '#35793d', outline: '#256b2c', shadeC: '#1d4d24',
       inside: '<circle cx="70" cy="98" r="5" fill="#2f7031"/><circle cx="120" cy="128" r="5" fill="#2f7031"/><circle cx="170" cy="98" r="5" fill="#2f7031"/>',
       extra: '<path d="M36 62 L36 40 M204 62 L204 40" stroke="#256b2c" stroke-width="6" stroke-linecap="round"/>' +
         bloom(58, 82, 12, '#f26d8d', '#a83250') + bloom(96, 114, 13, '#ffd166', '#b57f14') +
         bloom(144, 114, 13, '#ffb3c8', '#c25e7e') + bloom(182, 82, 12, '#c39bd3', '#7d4f96') +
         bloom(120, 128, 12, '#ff9d5c', '#b85c14') +
         '<path d="M108 150 Q120 138 132 150 Q126 164 120 164 Q114 164 108 150 Z" fill="#e2486b" stroke="#8e2440" stroke-width="3.5" stroke-linejoin="round"/>',
       hl: [80, 84, 30, 12, -10, 0.2]
     });
   })();

   // ribbonspool — L362 Tour Group (chubby spool with a curl of ribbon)
   SVG.ribbonspool = floorStd4({
     d: 'M84 78 L156 78 L156 162 L84 162 Z',
     c0: '#fb8fa8', c1: '#f26d8d', c2: '#d14e6e', outline: '#8e2440', shadeC: '#7c1d36',
     inside: '<path d="M84 102 L156 102 M84 126 L156 126 M84 150 L156 150" stroke="#d14e6e" stroke-width="5" opacity="0.55"/>',
     extra: '<path d="' + floorRR(66, 54, 108, 24, 12) + '" fill="#d9b98a" stroke="#8a5c22" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(66, 162, 108, 24, 12) + '" fill="#d9b98a" stroke="#8a5c22" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M156 108 Q196 118 190 152 Q186 176 164 172" stroke="#f26d8d" stroke-width="11" fill="none" stroke-linecap="round"/>' +
       '<path d="M164 172 L152 160 M164 172 L178 162" stroke="#d14e6e" stroke-width="5" stroke-linecap="round"/>',
     hl: [102, 96, 22, 12, -24, 0.3]
   });

   // seedlingtray — L363 Paint Party (tray of six sprouts)
   (function () {
     let sprouts = '';
     [86, 120, 154].forEach(x => {
       sprouts += '<path d="M' + x + ' 128 L' + x + ' 104" stroke="#3f9142" stroke-width="6" stroke-linecap="round"/>' +
         '<ellipse cx="' + (x - 10) + '" cy="98" rx="11" ry="7" transform="rotate(-28 ' + (x - 10) + ' 98)" fill="#58b368" stroke="#256b2c" stroke-width="3"/>' +
         '<ellipse cx="' + (x + 10) + '" cy="98" rx="11" ry="7" transform="rotate(28 ' + (x + 10) + ' 98)" fill="#58b368" stroke="#256b2c" stroke-width="3"/>';
     });
     SVG.seedlingtray = floorStd4({
       d: 'M52 130 L188 130 L178 190 Q176 202 164 202 L76 202 Q64 202 62 190 Z',
       c0: '#8a5a28', c1: '#6e4520', c2: '#54330f', outline: '#33200c', shadeC: '#241503',
       behind: sprouts,
       inside: '<path d="M60 158 L180 158" stroke="#33200c" stroke-width="4" opacity="0.45"/>' +
         '<ellipse cx="86" cy="140" rx="17" ry="6" fill="#4a2f0c"/><ellipse cx="120" cy="140" rx="17" ry="6" fill="#4a2f0c"/><ellipse cx="154" cy="140" rx="17" ry="6" fill="#4a2f0c"/>',
       extra: '<path d="' + floorRR(44, 116, 152, 20, 10) + '" fill="#a5713d" stroke="#33200c" stroke-width="5" stroke-linejoin="round"/>',
       hl: [84, 168, 30, 11, -24, 0.18]
     });
   })();

   // sprayer — L364 Chain Lane (trigger sprayer, never a plain bottle)
   SVG.sprayer = floorStd4({
     d: floorSmoothClosed([[94, 108], [146, 108], [158, 140], [156, 196], [144, 210], [96, 210], [84, 196], [82, 140]]),
     c0: '#a8d8de', c1: '#7fc4de', c2: '#57a8c4', outline: '#2c6e8a', shadeC: '#1d4d63',
     inside: '<path d="M112 116 L112 196" stroke="#2c6e8a" stroke-width="5" opacity="0.45"/>' +
       '<path d="M90 168 Q120 158 150 168" stroke="#ffffff" stroke-width="5" fill="none" opacity="0.5"/>',
     extra: '<path d="M92 108 L92 84 L150 84 L150 108" fill="#57a8c4" stroke="#2c6e8a" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M88 84 L88 58 Q88 48 98 48 L168 48 Q178 48 176 60 L172 76 Q170 84 160 84 L92 84" fill="#f28c28" stroke="#9a5410" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M168 52 L196 44 Q204 42 203 52 L200 62 Q198 68 190 66 L170 62" fill="#f28c28" stroke="#9a5410" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M104 84 Q100 106 112 116" stroke="#e8762a" stroke-width="7" fill="none" stroke-linecap="round"/>' +
       '<circle cx="206" cy="46" r="3" fill="#7fc4de"/><circle cx="216" cy="56" r="2.6" fill="#7fc4de"/><circle cx="212" cy="36" r="2.4" fill="#7fc4de"/>',
     hl: [102, 140, 20, 13, -24, 0.3]
   });

   // vase — L365 Market Rush finale (tall plump vase, three blooms)
   (function () {
     const bloom = (cx, cy, r, fill, out) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3.5"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.4) + '" fill="' + out + '" opacity="0.35"/>';
     SVG.vase = floorStd4({
       d: floorSmoothClosed([[102, 84], [138, 84], [142, 116], [160, 152], [156, 196], [140, 212], [100, 212], [84, 196], [80, 152], [98, 116]]),
       c0: '#a8d8de', c1: '#7fc4de', c2: '#4f96b8', outline: '#2c6e8a', shadeC: '#1d4d63',
       behind: '<path d="M110 88 L92 56 M120 86 L120 44 M130 88 L150 58" stroke="#3f9142" stroke-width="6" stroke-linecap="round"/>',
       inside: '<path d="M88 158 Q120 148 152 158" stroke="#2c6e8a" stroke-width="4" fill="none" opacity="0.45"/>',
       extra: '<path d="' + floorRR(96, 72, 48, 15, 7) + '" fill="#57a8c4" stroke="#2c6e8a" stroke-width="4" stroke-linejoin="round"/>' +
         bloom(84, 46, 15, '#f26d8d', '#a83250') + bloom(120, 34, 16, '#ffd166', '#b57f14') + bloom(156, 48, 14, '#c39bd3', '#7d4f96'),
       hl: [102, 128, 20, 14, -24, 0.3]
     });
   })();

   // blossom — L381 Market Morning (cherry branch, one big bloom)
   (function () {
     const bloom = (cx, cy, r, fill, out) => {
       let p = '';
       for (let i = 0; i < 5; i++) {
         const a = i * Math.PI * 2 / 5 - Math.PI / 2, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
         p += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (r * 0.72) + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3"/>';
       }
       return p + '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.34) + '" fill="#ffd166"/>';
     };
     SVG.blossom = floorStd4({
       d: floorCirc(96, 88, 34),
       c0: '#ffd3e2', c1: '#ffb3c8', c2: '#f78fb0', outline: '#c25e7e', shadeC: '#c25e7e',
       behind: '<path d="M30 196 Q90 150 128 108" stroke="#6e4520" stroke-width="10" fill="none" stroke-linecap="round"/>' +
         '<path d="M128 108 Q168 76 206 66" stroke="#6e4520" stroke-width="8" fill="none" stroke-linecap="round"/>' +
         bloom(168, 62, 20, '#ffb3c8', '#c25e7e') + bloom(196, 108, 15, '#ffd3e2', '#c25e7e') + bloom(56, 140, 14, '#ffb3c8', '#c25e7e'),
       inside: '<circle cx="88" cy="82" r="2.6" fill="#e2486b"/><circle cx="102" cy="90" r="2.6" fill="#e2486b"/><circle cx="94" cy="96" r="2.6" fill="#e2486b"/>',
       hl: [82, 72, 18, 10, -24, 0.32]
     });
   })();

   // wateringjug — L382 Tour Group (open pitcher jug, no spout-and-rose)
   SVG.wateringjug = floorStd4({
     d: floorSmoothClosed([[84, 92], [148, 92], [160, 130], [154, 192], [138, 208], [94, 208], [78, 192], [74, 130]]),
     c0: '#f2b8c6', c1: '#e88ca4', c2: '#d16a88', outline: '#96405e', shadeC: '#701f3d',
     inside: '<ellipse cx="116" cy="94" rx="30" ry="8" fill="#7fc4de" opacity="0.85"/>',
     extra: '<path d="M152 108 Q196 116 188 152 Q182 178 152 176" stroke="#96405e" stroke-width="10" fill="none" stroke-linecap="round"/>' +
       '<path d="M84 108 Q66 128 76 150" stroke="#ffffff" stroke-width="5" fill="none" opacity="0.4" stroke-linecap="round"/>',
     hl: [96, 130, 20, 14, -24, 0.3]
   });

   // corsage — L383 Paint Party (little pinned cluster with ribbon tails)
   (function () {
     const bloom = (cx, cy, r, fill, out) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3.5"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.4) + '" fill="' + out + '" opacity="0.35"/>';
     SVG.corsage = floorStd4({
       d: floorCirc(120, 100, 30),
       c0: '#fb8fa8', c1: '#f26d8d', c2: '#d14e6e', outline: '#8e2440', shadeC: '#7c1d36',
       behind: '<ellipse cx="76" cy="118" rx="17" ry="10" transform="rotate(-32 76 118)" fill="#4f9e57" stroke="#256b2c" stroke-width="3.5"/>' +
         '<ellipse cx="164" cy="118" rx="17" ry="10" transform="rotate(32 164 118)" fill="#4f9e57" stroke="#256b2c" stroke-width="3.5"/>',
       extra: bloom(88, 84, 15, '#ffb3c8', '#c25e7e') + bloom(150, 82, 14, '#ffd166', '#b57f14') +
         '<path d="M104 126 L92 190 L110 178 L120 196 L130 178 L148 190 L136 126" fill="#c39bd3" stroke="#7d4f96" stroke-width="4" stroke-linejoin="round"/>',
       hl: [106, 86, 17, 9, -24, 0.3]
     });
   })();

   // driedflowers — L384 Chain Lane (hanging bunch, heads down; attempt 3:
   // fan stems drawn from the tie band straight to each head)
   (function () {
     const head = (cx, cy, r, fill, out) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + out + '" stroke-width="3.2"/>' +
       '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.38) + '" fill="' + out + '" opacity="0.35"/>';
     SVG.driedflowers = floorStd4({
       d: 'M96 88 L144 88 L136 138 Q120 148 104 138 Z',
       c0: '#d9b96a', c1: '#c9a44e', c2: '#a97f2e', outline: '#6e5410', shadeC: '#6e5410',
       behind: '<path d="M120 88 L120 44" stroke="#a97a3e" stroke-width="7" stroke-linecap="round"/>' +
         '<path d="M108 88 L92 52 M132 88 L148 52" stroke="#a97a3e" stroke-width="6" stroke-linecap="round"/>',
       extra: '<path d="M120 44 Q102 28 120 18 Q138 28 120 44" stroke="#8a5a28" stroke-width="5" fill="none"/>' +
         '<path d="M120 96 L78 148 M120 96 L100 156 M120 96 L120 164 M120 96 L140 156 M120 96 L162 148" stroke="#a97a3e" stroke-width="6" stroke-linecap="round"/>' +
         '<path d="' + floorRR(86, 78, 68, 16, 8) + '" fill="#b03a2a" stroke="#5f1d12" stroke-width="4" stroke-linejoin="round"/>' +
         head(76, 156, 17, '#e8c48e', '#a97a3e') + head(164, 156, 17, '#c9a44e', '#6e5410') +
         head(99, 164, 16, '#e0a899', '#96503c') + head(141, 164, 16, '#e8c48e', '#a97a3e') +
         head(120, 176, 18, '#d98a5c', '#96501f'),
       hl: [106, 104, 14, 9, -24, 0.22]
     });
   })();

   // petalbasket — L385 Market Rush finale (shallow wide basket of petals)
   (function () {
     let petals = '';
     const cols = [['#f78fb0', 78, 108], ['#ffb3c8', 106, 98], ['#f26d8d', 134, 100], ['#ffd3e2', 160, 108], ['#f5c6e0', 94, 116], ['#fb8fa8', 122, 112], ['#ffb3c8', 148, 118]];
     cols.forEach(c => { petals += '<ellipse cx="' + c[1] + '" cy="' + c[2] + '" rx="15" ry="10" fill="' + c[0] + '" stroke="#c25e7e" stroke-width="3"/>'; });
     SVG.petalbasket = floorStd4({
       d: 'M48 124 L192 124 L180 182 Q177 198 160 198 L80 198 Q63 198 60 182 Z',
       c0: '#e3b96e', c1: '#c99a58', c2: '#a97a3e', outline: '#5f3d12', shadeC: '#5f3d12',
       behind: petals,
       inside: '<path d="M56 152 L184 152 M62 176 L178 176" stroke="#5f3d12" stroke-width="4" opacity="0.4"/>',
       extra: '<path d="' + floorRR(40, 110, 160, 20, 10) + '" fill="#c99a58" stroke="#5f3d12" stroke-width="5" stroke-linejoin="round"/>',
       hl: [84, 140, 34, 12, -24, 0.2]
     });
   })();

   // ---- Splitworks 13-17: vehicle parts ----
   // engineblock — L306 Split Cars (chunky plump block, four cylinder bumps)
   (function () {
     let bumps = '';
     [78, 109, 140, 171].forEach(x => { bumps += '<circle cx="' + x + '" cy="66" r="15" fill="#96a9b5" stroke="#46545f" stroke-width="4"/><circle cx="' + x + '" cy="66" r="6.5" fill="#5a6d7a"/>'; });
     SVG.engineblock = floorStd4({
       d: floorRR(52, 84, 176, 118, 18),
       c0: '#aebfcc', c1: '#8296a3', c2: '#5f7684', outline: '#37474f', shadeC: '#26343c',
       behind: bumps,
       inside: '<path d="M52 128 L228 128" stroke="#37474f" stroke-width="5" opacity="0.4"/>' +
         '<circle cx="84" cy="162" r="17" fill="#5f7684"/><circle cx="84" cy="162" r="8" fill="#37474f"/>' +
         '<circle cx="196" cy="162" r="17" fill="#5f7684"/><circle cx="196" cy="162" r="8" fill="#37474f"/>' +
         '<circle cx="140" cy="162" r="10" fill="#5f7684"/>',
       extra: '<circle cx="66" cy="98" r="4" fill="#37474f"/><circle cx="214" cy="98" r="4" fill="#37474f"/><circle cx="66" cy="188" r="4" fill="#37474f"/><circle cx="214" cy="188" r="4" fill="#37474f"/>',
       hl: [88, 106, 40, 15, -24, 0.26]
     });
   })();

   // sparkplug — L307 Locked Split (plump ribbed plug)
   SVG.sparkplug = floorStd4({
     d: 'M104 84 L136 84 L140 140 L100 140 Z',
     c0: '#fdfdff', c1: '#eef1f4', c2: '#ccd4da', outline: '#7d8891', shadeC: '#7d8891',
     inside: '<path d="M102 102 L138 102 M101 120 L139 120" stroke="#b9c2c9" stroke-width="5"/>',
     extra: '<path d="' + floorRR(108, 34, 24, 34, 10) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M96 140 L144 140 L140 168 L100 168 Z" fill="#96a9b5" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M102 176 L138 176 M104 188 L136 188 M106 200 L134 200" stroke="#7d8891" stroke-width="5" stroke-linecap="round"/>' +
       '<path d="M136 192 Q158 192 156 210" stroke="#46545f" stroke-width="6" fill="none" stroke-linecap="round"/>' +
       '<path d="M96 58 L78 44" stroke="#f2b234" stroke-width="4" stroke-linecap="round" opacity="0.8"/>',
     hl: [110, 96, 12, 16, -24, 0.3]
   });

   // fanbelt — L308 Split Shift (plump rubber belt loop with a pulley)
   SVG.fanbelt = floorStd4({
     d: floorRingD(120, 116, 76, 52),
     c0: '#5a5a64', c1: '#43434c', c2: '#2e2e35', outline: '#17171c', shadeC: '#0c0c10',
     inside: '<path d="M62 84 Q120 56 178 84 M56 128 Q120 168 184 128" stroke="#6d6d78" stroke-width="4" fill="none" opacity="0.6"/>',
     extra: '<circle cx="120" cy="116" r="30" fill="#96a9b5" stroke="#46545f" stroke-width="5"/>' +
       '<circle cx="120" cy="116" r="11" fill="#5a6d7a"/>' +
       '<path d="M120 92 L120 140 M96 116 L144 116" stroke="#46545f" stroke-width="5"/>',
     hl: [88, 66, 30, 12, -30, 0.22]
   });

   // carhorn — L309 Limo Parade (round red trumpet horn)
   SVG.carhorn = floorStd4({
     d: 'M96 84 L96 156 L176 196 Q196 204 196 184 L196 56 Q196 36 176 44 Z',
     c0: '#ff8a75', c1: '#f26d5c', c2: '#d14a38', outline: '#8f2718', shadeC: '#701c10',
     behind: '<circle cx="76" cy="120" r="34" fill="#d14a38" stroke="#8f2718" stroke-width="5"/>' +
       '<circle cx="76" cy="120" r="18" fill="#b03a2a"/>',
     inside: '<ellipse cx="188" cy="120" rx="7" ry="52" fill="#8f2718" opacity="0.35"/>',
     extra: '<path d="' + floorRR(88, 106, 16, 28, 6) + '" fill="#5a4632" stroke="#33241a" stroke-width="4" stroke-linejoin="round"/>',
     hl: [130, 76, 30, 16, -24, 0.26]
   });

   // differential — L310 Splitworks Gate (plump pumpkin housing, axle stubs)
   SVG.differential = floorStd4({
     d: floorCirc(120, 122, 52),
     c0: '#aebfcc', c1: '#8296a3', c2: '#5f7684', outline: '#37474f', shadeC: '#26343c',
     behind: '<path d="' + floorRR(16, 106, 56, 32, 14) + '" fill="#8296a3" stroke="#37474f" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(168, 106, 56, 32, 14) + '" fill="#8296a3" stroke="#37474f" stroke-width="5" stroke-linejoin="round"/>',
     inside: '<circle cx="120" cy="122" r="30" fill="#5f7684" opacity="0.55"/>' +
       '<circle cx="98" cy="96" r="4.5" fill="#37474f"/><circle cx="142" cy="96" r="4.5" fill="#37474f"/><circle cx="98" cy="148" r="4.5" fill="#37474f"/><circle cx="142" cy="148" r="4.5" fill="#37474f"/>',
     extra: '<circle cx="120" cy="122" r="13" fill="#96a9b5" stroke="#37474f" stroke-width="4"/>',
     hl: [98, 92, 24, 13, -24, 0.28]
   });

   // radiator — L326 Split Cars (rounded core, friendly cap)
   SVG.radiator = floorStd4({
     d: floorRR(56, 66, 128, 128, 20),
     c0: '#c3d3dd', c1: '#a8bcc9', c2: '#8296a3', outline: '#46545f', shadeC: '#37474f',
     inside: '<path d="M80 84 L80 176 M104 84 L104 176 M128 84 L128 176 M152 84 L152 176" stroke="#6d8799" stroke-width="6" opacity="0.65"/>' +
       '<path d="M56 104 L184 104 M56 156 L184 156" stroke="#6d8799" stroke-width="4" opacity="0.4"/>',
     extra: '<path d="' + floorRR(48, 48, 144, 24, 12) + '" fill="#96a9b5" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(48, 178, 144, 24, 12) + '" fill="#96a9b5" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
       '<circle cx="158" cy="40" r="11" fill="#f2b234" stroke="#a87414" stroke-width="4"/>',
     hl: [84, 88, 30, 14, -24, 0.28]
   });

   // sidemirror — L327 Locked Split (plump mirror on a friendly arm)
   SVG.sidemirror = floorStd4({
     d: floorRR(78, 62, 118, 96, 30),
     c0: '#7fc4de', c1: '#57a8c4', c2: '#3d84a3', outline: '#1d4d63', shadeC: '#14384a',
     inside: '<path d="' + floorRR(94, 78, 86, 64, 22) + '" fill="#dff3f9" opacity="0.9"/>' +
       '<path d="M104 132 L156 88" stroke="#a8d8de" stroke-width="9" stroke-linecap="round" opacity="0.8"/>',
     extra: '<path d="M96 158 Q84 190 58 196" stroke="#1d4d63" stroke-width="11" fill="none" stroke-linecap="round"/>' +
       '<path d="' + floorRR(34, 188, 52, 18, 9) + '" fill="#37474f" stroke="#1d2930" stroke-width="4" stroke-linejoin="round"/>',
     hl: [106, 84, 30, 13, -24, 0.3]
   });

   // wiperblade — L328 Split Shift (curved blade, diagonal)
   SVG.wiperblade = floorStd4({
     d: 'M44 178 Q110 96 196 66 Q206 62 208 72 Q209 81 200 86 Q122 122 62 192 Q54 200 47 193 Q41 187 44 178 Z',
     c0: '#5a5a64', c1: '#43434c', c2: '#2e2e35', outline: '#17171c', shadeC: '#0c0c10',
     extra: '<path d="M58 182 Q118 106 192 76" stroke="#23232a" stroke-width="7" fill="none" stroke-linecap="round"/>' +
       '<path d="M112 118 L88 92" stroke="#8296a3" stroke-width="9" stroke-linecap="round"/>' +
       '<circle cx="110" cy="120" r="10" fill="#96a9b5" stroke="#46545f" stroke-width="4"/>' +
       '<path d="M88 92 L64 66" stroke="#8296a3" stroke-width="8" stroke-linecap="round"/>' +
       '<circle cx="180" cy="160" r="3.4" fill="#7fc4de"/><circle cx="196" cy="178" r="3" fill="#7fc4de"/><circle cx="164" cy="182" r="2.8" fill="#7fc4de"/>',
     hl: [120, 96, 34, 10, -38, 0.2]
   });

   // muffler — L329 Limo Parade (plump oval canister)
   SVG.muffler = floorStd4({
     d: floorSmoothClosed([[72, 88], [168, 88], [188, 120], [168, 152], [72, 152], [52, 120]]),
     c0: '#c3d3dd', c1: '#a8bcc9', c2: '#7d97a8', outline: '#46545f', shadeC: '#37474f',
     inside: '<path d="M88 92 L84 148 M152 92 L156 148" stroke="#6d8799" stroke-width="5" opacity="0.55"/>',
     extra: '<path d="M56 108 L28 96 Q20 93 22 104 L24 114 Q26 122 34 120 L54 128" fill="#96a9b5" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M184 128 L210 138 Q218 141 216 130 L214 120 Q212 112 204 114 L186 112" fill="#96a9b5" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="104" cy="120" r="4" fill="#6d8799"/><circle cx="124" cy="120" r="4" fill="#6d8799"/><circle cx="144" cy="120" r="4" fill="#6d8799"/>',
     hl: [96, 102, 34, 13, -24, 0.28]
   });

   // axle — L330 Splitworks Gate (bar with two hub discs)
   SVG.axle = floorStd4({
     d: floorRR(30, 104, 180, 30, 15),
     c0: '#aebfcc', c1: '#8296a3', c2: '#5f7684', outline: '#37474f', shadeC: '#26343c',
     extra: '<circle cx="46" cy="119" r="34" fill="#96a9b5" stroke="#37474f" stroke-width="5"/><circle cx="46" cy="119" r="13" fill="#5f7684"/>' +
       '<circle cx="194" cy="119" r="34" fill="#96a9b5" stroke="#37474f" stroke-width="5"/><circle cx="194" cy="119" r="13" fill="#5f7684"/>' +
       '<path d="M96 104 Q120 76 144 104 L144 134 Q120 148 96 134 Z" fill="#8296a3" stroke="#37474f" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="46" cy="100" r="4" fill="#37474f"/><circle cx="46" cy="138" r="4" fill="#37474f"/><circle cx="194" cy="100" r="4" fill="#37474f"/><circle cx="194" cy="138" r="4" fill="#37474f"/>',
     hl: [84, 110, 30, 8, 0, 0.24]
   });

   // headlight — L346 Split Cars (big round friendly lamp)
   SVG.headlight = floorStd4({
     d: floorCirc(120, 120, 74),
     c0: '#d9dee3', c1: '#b9c2c9', c2: '#96a0a8', outline: '#5f6a72', shadeC: '#4a545c',
     inside: '<circle cx="120" cy="120" r="54" fill="#fdf6d8"/>' +
       '<circle cx="120" cy="120" r="54" fill="none" stroke="#d9c98a" stroke-width="4"/>' +
       '<circle cx="120" cy="120" r="26" fill="#ffe9a3"/>' +
       '<path d="M84 92 L156 148 M156 92 L84 148" stroke="#efe0a0" stroke-width="6" opacity="0.8"/>',
     extra: '<circle cx="98" cy="94" r="11" fill="#ffffff" opacity="0.85"/>' +
       '<path d="' + floorRR(100, 28, 40, 20, 9) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>',
     hl: [92, 84, 30, 15, -24, 0.3]
   });

   // oilfilter — L347 Locked Split (squat ribbed canister)
   SVG.oilfilter = floorStd4({
     d: floorRR(76, 84, 88, 108, 20),
     c0: '#7ea6dd', c1: '#5b84c4', c2: '#3f66a3', outline: '#2c4a78', shadeC: '#223a5e',
     inside: '<path d="M76 112 L164 112 M76 140 L164 140 M76 168 L164 168" stroke="#2c4a78" stroke-width="5" opacity="0.45"/>',
     extra: '<path d="' + floorRR(88, 56, 64, 28, 12) + '" fill="#96a9b5" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M104 70 L136 70" stroke="#5a6d7a" stroke-width="6" stroke-linecap="round"/>' +
       '<path d="' + floorRR(92, 116, 56, 34, 10) + '" fill="#f7f1de" opacity="0.9"/>',
     hl: [96, 100, 20, 14, -24, 0.28]
   });

   // airfilter — L348 Split Shift (round chrome air cleaner)
   SVG.airfilter = floorStd4({
     d: floorCirc(120, 122, 72),
     c0: '#d9dee3', c1: '#b9c2c9', c2: '#8f9aa3', outline: '#5f6a72', shadeC: '#4a545c',
     inside: '<circle cx="120" cy="122" r="52" fill="none" stroke="#7d8891" stroke-width="7" stroke-dasharray="7 6" opacity="0.7"/>' +
       '<circle cx="120" cy="122" r="34" fill="#aeb8bf"/>',
     extra: '<path d="M120 104 L132 122 L120 140 L108 122 Z" fill="#f2b234" stroke="#a87414" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="122" r="6" fill="#7d5a10"/>',
     hl: [90, 84, 32, 15, -24, 0.3]
   });

   // fuelcan — L349 Limo Parade (flat jerry can, X-stamped face)
   SVG.fuelcan = floorStd4({
     d: floorRR(66, 62, 108, 132, 18),
     c0: '#e8736a', c1: '#d9534a', c2: '#b03a32', outline: '#701f1a', shadeC: '#571712',
     inside: '<path d="M84 108 L156 168 M156 108 L84 168" stroke="#a8322b" stroke-width="7" opacity="0.65"/>',
     extra: '<path d="' + floorRR(84, 34, 72, 26, 13) + '" fill="#c9453d" stroke="#701f1a" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M102 47 L138 47" stroke="#701f1a" stroke-width="6" stroke-linecap="round"/>' +
       '<circle cx="182" cy="76" r="12" fill="#f2b234" stroke="#a87414" stroke-width="4"/>' +
       '<path d="M172 66 L160 56" stroke="#a87414" stroke-width="7" stroke-linecap="round"/>',
     hl: [92, 88, 24, 14, -24, 0.26]
   });

   // alloywheel — L350 Splitworks Gate (bare five-spoke rim in a plump tire)
   (function () {
     let spokes = '';
     for (let i = 0; i < 5; i++) {
       const a = i * Math.PI * 2 / 5 - Math.PI / 2;
       const x = 120 + 34 * Math.cos(a), y = 120 + 34 * Math.sin(a);
       spokes += '<path d="M120 120 L' + x.toFixed(0) + ' ' + y.toFixed(0) + '" stroke="#aebfcc" stroke-width="17" stroke-linecap="round"/>';
     }
     SVG.alloywheel = floorStd4({
       d: floorRingD(120, 120, 80, 56),
       c0: '#5a5a64', c1: '#43434c', c2: '#2b2b31', outline: '#141418', shadeC: '#0a0a0d',
       inside: '<path d="M52 88 Q120 52 188 88" stroke="#6d6d78" stroke-width="5" fill="none" opacity="0.6"/>',
       extra: '<circle cx="120" cy="120" r="55" fill="#d9dee3"/>' + spokes +
         '<circle cx="120" cy="120" r="55" fill="none" stroke="#7d8891" stroke-width="5"/>' +
         '<circle cx="120" cy="120" r="16" fill="#b9c2c9" stroke="#7d8891" stroke-width="4"/>' +
         '<circle cx="120" cy="120" r="5.5" fill="#5f6a72"/>',
       hl: [84, 70, 30, 12, -30, 0.22]
     });
   })();

   // carseat — L366 Split Cars (plump bucket seat)
   SVG.carseat = floorStd4({
     d: 'M84 40 Q84 30 96 30 L136 30 Q150 30 150 44 L150 118 Q150 128 158 134 L176 148 Q186 156 180 168 L174 182 Q170 192 158 192 L92 192 Q78 192 78 178 L78 128 Q78 118 80 108 Z',
     c0: '#c39bd3', c1: '#a678bd', c2: '#855a9e', outline: '#54386b', shadeC: '#3e2850',
     inside: '<path d="M92 74 L142 74 M90 108 L144 108" stroke="#54386b" stroke-width="4" opacity="0.4"/>' +
       '<path d="M84 152 L168 152" stroke="#54386b" stroke-width="4" opacity="0.4"/>',
     extra: '<path d="' + floorRR(94, 14, 46, 22, 10) + '" fill="#a678bd" stroke="#54386b" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M78 196 L182 196" stroke="#37474f" stroke-width="8" stroke-linecap="round"/>',
     hl: [98, 56, 22, 13, -24, 0.26]
   });

   // jackstand — L367 Locked Split (static A-frame stand)
   SVG.jackstand = floorStd4({
     d: 'M92 96 L148 96 L168 200 L72 200 Z',
     c0: '#f28c28', c1: '#e8762a', c2: '#c85a14', outline: '#7a3c08', shadeC: '#5f2d05',
     inside: '<path d="M120 104 L120 192" stroke="#7a3c08" stroke-width="5" opacity="0.45"/>' +
       '<path d="M88 156 L152 156" stroke="#7a3c08" stroke-width="5" opacity="0.45"/>',
     extra: '<path d="' + floorRR(106, 44, 28, 52, 8) + '" fill="#96a9b5" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M100 44 L112 30 L120 42 L128 30 L140 44 Z" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M134 66 L158 58" stroke="#46545f" stroke-width="7" stroke-linecap="round"/>' +
       '<path d="M52 204 L188 204" stroke="#37474f" stroke-width="9" stroke-linecap="round"/>',
     hl: [102, 116, 18, 13, -24, 0.26]
   });

   // creeper — L368 Split Shift (long plump board on casters)
   SVG.creeper = floorStd4({
     d: floorRR(46, 84, 148, 66, 32),
     c0: '#e8736a', c1: '#d9534a', c2: '#b03a32', outline: '#701f1a', shadeC: '#571712',
     inside: '<path d="' + floorRR(60, 96, 54, 42, 18) + '" fill="#c9453d"/>',
     extra: '<circle cx="66" cy="162" r="10" fill="#37474f"/><circle cx="174" cy="162" r="10" fill="#37474f"/>' +
       '<circle cx="66" cy="72" r="10" fill="#37474f"/><circle cx="174" cy="72" r="10" fill="#37474f"/>' +
       '<path d="M128 104 L180 104 M128 118 L180 118" stroke="#ffffff" stroke-width="5" opacity="0.35" stroke-linecap="round"/>',
     hl: [80, 98, 34, 12, -10, 0.24]
   });

   // towstrap — L369 Limo Parade (coiled flat webbing, two hooks)
   SVG.towstrap = floorStd4({
     d: floorRingD(108, 112, 60, 33),
     c0: '#ffb03a', c1: '#f59c1e', c2: '#d97f0a', outline: '#8f5410', shadeC: '#7a4508',
     inside: '<path d="M56 88 Q108 58 160 88" stroke="#e08a06" stroke-width="5" fill="none" opacity="0.6"/>',
     extra: '<path d="M148 148 Q176 160 168 184 Q162 202 142 198" stroke="#f59c1e" stroke-width="12" fill="none" stroke-linecap="round"/>' +
       '<path d="M142 198 L128 214 Q120 222 112 214 Q106 207 114 200 L128 190 Z" fill="#96a9b5" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>',
     hl: [80, 72, 26, 12, -30, 0.26]
   });

   // brakedisc — L370 Splitworks Gate (big drilled disc, red caliper)
   (function () {
     let holes = '';
     for (let i = 0; i < 8; i++) {
       const a = i * Math.PI / 4, x = 120 + 46 * Math.cos(a), y = 120 + 46 * Math.sin(a);
       holes += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="6" fill="#5f6a72"/>';
     }
     SVG.brakedisc = floorStd4({
       d: floorCirc(120, 120, 76),
       c0: '#d9dee3', c1: '#b9c2c9', c2: '#8f9aa3', outline: '#5f6a72', shadeC: '#4a545c',
       inside: '<circle cx="120" cy="120" r="58" fill="none" stroke="#7d8891" stroke-width="4" opacity="0.6"/>' + holes +
         '<circle cx="120" cy="120" r="24" fill="#aeb8bf"/>',
       extra: '<path d="' + floorRR(168, 76, 34, 88, 15) + '" fill="#d9534a" stroke="#701f1a" stroke-width="5" stroke-linejoin="round"/>' +
         '<circle cx="120" cy="120" r="8" fill="#5f6a72"/>',
       hl: [88, 78, 30, 14, -24, 0.3]
     });
   })();

   // grille — L386 Split Cars (chrome-bar grille, round badge)
   SVG.grille = floorStd4({
     d: floorRR(48, 70, 144, 100, 34),
     c0: '#d9dee3', c1: '#b9c2c9', c2: '#8f9aa3', outline: '#5f6a72', shadeC: '#4a545c',
     inside: '<path d="M60 96 L180 96 M60 120 L180 120 M60 144 L180 144" stroke="#7d8891" stroke-width="8" opacity="0.75"/>',
     extra: '<circle cx="120" cy="120" r="19" fill="#f2b234" stroke="#a87414" stroke-width="4.5"/>' +
       '<path d="M110 120 L118 128 L132 110" stroke="#7a5410" stroke-width="5" fill="none" stroke-linecap="round"/>',
     hl: [80, 86, 34, 12, -24, 0.28]
   });

   // jumpercables — L387 Locked Split (two tidy coils, clamp on each)
   (function () {
     const clamp = (x, y, rot, fill, out) =>
       '<g transform="rotate(' + rot + ' ' + x + ' ' + y + ')"><path d="M' + x + ' ' + y + ' L' + (x + 36) + ' ' + (y - 9) + ' L' + (x + 40) + ' ' + (y + 3) + ' L' + (x + 6) + ' ' + (y + 11) + ' Z" fill="' + fill + '" stroke="' + out + '" stroke-width="3.5" stroke-linejoin="round"/>' +
       '<path d="M' + (x + 25) + ' ' + (y - 4) + ' L' + (x + 31) + ' ' + (y + 2) + ' M' + (x + 30) + ' ' + (y - 5) + ' L' + (x + 35) + ' ' + (y + 1) + '" stroke="#d9dee3" stroke-width="3"/></g>';
     SVG.jumpercables = floorStd4({
       d: floorRingD(104, 118, 56, 32),
       c0: '#e8736a', c1: '#d9534a', c2: '#b03a32', outline: '#701f1a', shadeC: '#571712',
       behind: '<path d="' + floorRingD(158, 84, 40, 22) + '" fill="#54545e" stroke="#17171c" stroke-width="5" stroke-linejoin="round"/>',
       inside: '<path d="M58 92 Q104 66 150 92" stroke="#c9453d" stroke-width="5" fill="none" opacity="0.6"/>',
       extra: clamp(118, 182, 6, '#d9534a', '#701f1a') + clamp(182, 26, -18, '#54545e', '#17171c'),
       hl: [78, 84, 24, 12, -30, 0.24]
     });
   })();

   // shockabsorber — L388 Split Shift (full damper assembly, not a bare spring)
   SVG.shockabsorber = floorStd4({
     d: floorRR(100, 84, 40, 104, 18),
     c0: '#7ea6dd', c1: '#5b84c4', c2: '#3f66a3', outline: '#2c4a78', shadeC: '#223a5e',
     inside: '<path d="M100 116 L140 116" stroke="#2c4a78" stroke-width="5" opacity="0.5"/>',
     extra: '<path d="M120 84 L120 44" stroke="#96a9b5" stroke-width="11" stroke-linecap="round"/>' +
       '<circle cx="120" cy="36" r="12" fill="none" stroke="#46545f" stroke-width="7"/>' +
       '<circle cx="120" cy="202" r="12" fill="none" stroke="#46545f" stroke-width="7"/>' +
       '<path d="M96 100 Q138 112 96 126 Q138 140 96 154 Q138 168 96 182" stroke="#f2b234" stroke-width="9" fill="none" stroke-linecap="round"/>',
     hl: [108, 100, 12, 18, -24, 0.28]
   });

   // exhaustpipe — L389 Limo Parade (plump bent pipe, flared tip)
   SVG.exhaustpipe = floorStd4({
     d: 'M36 84 Q34 62 56 60 L120 60 Q146 60 152 84 L162 128 Q166 148 184 146 L196 145 Q210 144 209 158 L208 172 Q207 184 193 183 L172 182 Q138 180 132 148 L124 104 Q122 92 110 92 L58 92 Q38 92 36 84 Z',
     c0: '#c3d3dd', c1: '#a8bcc9', c2: '#7d97a8', outline: '#46545f', shadeC: '#37474f',
     inside: '<ellipse cx="190" cy="163" rx="10" ry="12" fill="#37474f"/>',
     extra: '<path d="M70 60 L74 30 M76 30 L96 30" stroke="#46545f" stroke-width="7" fill="none" stroke-linecap="round"/>' +
       '<path d="M52 70 Q90 64 118 70" stroke="#ffffff" stroke-width="5" fill="none" opacity="0.5" stroke-linecap="round"/>',
     hl: [70, 68, 26, 9, -10, 0.28]
   });

   // driveshaft — L390 Splitworks Gate (long shaft, two yoke crosses)
   (function () {
     const yoke = (cx, cy) =>
       '<circle cx="' + cx + '" cy="' + cy + '" r="17" fill="#96a9b5" stroke="#46545f" stroke-width="4.5"/>' +
       '<path d="M' + cx + ' ' + (cy - 11) + ' L' + cx + ' ' + (cy + 11) + ' M' + (cx - 11) + ' ' + cy + ' L' + (cx + 11) + ' ' + cy + '" stroke="#46545f" stroke-width="5"/>';
     SVG.driveshaft = floorStd4({
       d: 'M62 106 L178 106 L178 134 L62 134 Z',
       c0: '#aebfcc', c1: '#8296a3', c2: '#5f7684', outline: '#37474f', shadeC: '#26343c',
       inside: '<path d="' + floorRR(104, 100, 32, 40, 10) + '" fill="#5f7684" opacity="0.7"/>',
       extra: yoke(44, 120) + yoke(196, 120) +
         '<path d="M70 112 L170 112" stroke="#ffffff" stroke-width="5" opacity="0.4" stroke-linecap="round"/>',
       hl: [90, 110, 30, 7, 0, 0.24]
     });
   })();

   // ---- Ferry Pier 13-17: sailing & navigation ----
   // sextant — L311 Ferry Dock (brass sector, plump arc)
   (function () {
     let ticks = '';
     for (let i = 0; i <= 6; i++) {
       const a = Math.PI * (0.15 + i * 0.116), x = 120 + 62 * Math.cos(a), y = 66 + 62 * Math.sin(a);
       const x2 = 120 + 52 * Math.cos(a), y2 = 66 + 52 * Math.sin(a);
       ticks += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' L' + x2.toFixed(0) + ' ' + y2.toFixed(0) + '" stroke="#8a5a28" stroke-width="3.5"/>';
     }
     SVG.sextant = floorStd4({
       d: 'M58 66 L182 66 Q186 128 120 138 Q54 128 58 66 Z',
       c0: '#f2cd6b', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
       inside: ticks + '<path d="M120 66 L120 128 M120 66 L74 118 M120 66 L166 118" stroke="#a8792c" stroke-width="4" opacity="0.55"/>',
       extra: '<path d="M120 66 L162 34" stroke="#6e4c1e" stroke-width="8" stroke-linecap="round"/>' +
         '<circle cx="168" cy="30" r="9" fill="#37474f"/>' +
         '<path d="M86 82 L150 118" stroke="#8a5a28" stroke-width="7" stroke-linecap="round"/>' +
         '<path d="' + floorRR(104, 140, 32, 34, 10) + '" fill="#8a5a28" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>',
       hl: [88, 84, 26, 12, -24, 0.26]
     });
   })();

   // barometer — L312 Mystery Pier (round dial on a shaped wall plate)
   SVG.barometer = floorStd4({
     d: floorSmoothClosed([[120, 26], [158, 40], [172, 78], [160, 122], [136, 152], [128, 196], [112, 196], [104, 152], [80, 122], [68, 78], [82, 40]]),
     c0: '#a5713d', c1: '#8a5a28', c2: '#6e4520', outline: '#4a2f0c', shadeC: '#33200c',
     inside: '<circle cx="120" cy="86" r="40" fill="#f7f1de"/>' +
       '<path d="M92 66 L96 72 M120 52 L120 60 M148 66 L144 72 M86 92 L94 92 M154 92 L146 92" stroke="#8a5a28" stroke-width="3.5"/>' +
       '<path d="M120 86 L140 66" stroke="#b03a2a" stroke-width="5" stroke-linecap="round"/>' +
       '<circle cx="120" cy="86" r="6" fill="#4a2f0c"/>' +
       '<circle cx="120" cy="168" r="9" fill="#d9a441" stroke="#6e4c1e" stroke-width="3.5"/>',
     extra: '<circle cx="120" cy="86" r="43" fill="none" stroke="#d9a441" stroke-width="5"/>' +
       '<circle cx="120" cy="18" r="7" fill="none" stroke="#4a2f0c" stroke-width="4.5"/>',
     hl: [96, 60, 24, 13, -24, 0.24]
   });

   // cleat — L313 Tandem Pier (horned cleat with a rope wrap)
   SVG.cleat = floorStd4({
     d: 'M52 92 Q46 76 62 74 L104 74 L104 62 L136 62 L136 74 L178 74 Q194 76 188 92 Q184 104 168 102 L138 98 L138 118 L102 118 L102 98 L72 102 Q56 104 52 92 Z',
     c0: '#c3d3dd', c1: '#a8bcc9', c2: '#7d97a8', outline: '#46545f', shadeC: '#37474f',
     extra: '<path d="' + floorRR(66, 118, 108, 22, 10) + '" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M92 96 Q84 128 96 148 M120 100 L120 150 M148 96 Q156 128 144 148" stroke="#c9a44e" stroke-width="9" fill="none" stroke-linecap="round"/>',
     hl: [88, 80, 30, 10, -24, 0.28]
   });

   // shackle — L314 Heavy Haul (plump D-shackle with pin)
   SVG.shackle = floorStd4({
     d: 'M78 66 L162 66 L162 128 Q162 176 120 176 Q78 176 78 128 Z',
     c0: '#aebfcc', c1: '#8296a3', c2: '#5f7684', outline: '#37474f', shadeC: '#26343c',
     clipExtra: '<path d="' + floorCirc(120, 122, 26) + '" fill-rule="evenodd"/>',
     inside: '<path d="' + floorCirc(120, 122, 26) + '" fill="#f7f1de"/>',
     extra: '<path d="' + floorRR(58, 44, 124, 30, 15) + '" fill="#96a9b5" stroke="#37474f" stroke-width="5" stroke-linejoin="round"/>' +
       '<circle cx="172" cy="59" r="13" fill="#f2b234" stroke="#a87414" stroke-width="4"/>',
     hl: [94, 96, 18, 14, -24, 0.26]
   });

   // spinnaker — L315 Pier Finale (plump balloon sail)
   SVG.spinnaker = floorStd4({
     d: floorSmoothClosed([[120, 34], [168, 58], [184, 108], [158, 138], [120, 128], [82, 138], [56, 108], [72, 58]]),
     c0: '#ff9d5c', c1: '#f28c28', c2: '#d96f14', outline: '#8f4a0c', shadeC: '#7a3c08',
     inside: '<path d="M64 84 Q120 104 176 84 M74 116 Q120 132 166 116" stroke="#d96f14" stroke-width="5" fill="none" opacity="0.55"/>' +
       '<path d="M120 40 L120 126" stroke="#d96f14" stroke-width="4" opacity="0.4"/>',
     extra: '<path d="M82 138 L62 196 M158 138 L178 196" stroke="#5a4632" stroke-width="5" stroke-linecap="round"/>' +
       '<circle cx="62" cy="200" r="5" fill="#5a4632"/><circle cx="178" cy="200" r="5" fill="#5a4632"/>',
     hl: [94, 62, 30, 15, -24, 0.3]
   });

   // mainsail — L331 Ferry Dock (bellied triangle on mast and boom)
   SVG.mainsail = floorStd4({
     d: 'M96 34 Q150 84 148 168 L96 168 Z',
     c0: '#fdfdff', c1: '#eef3f6', c2: '#d3dde3', outline: '#7d97a8', shadeC: '#7d97a8',
     inside: '<path d="M98 76 Q124 92 146 104 M98 116 Q122 128 147 136" stroke="#b9c9d4" stroke-width="4" fill="none" opacity="0.8"/>' +
       '<circle cx="122" cy="140" r="9" fill="#7fc4de" opacity="0.65"/>',
     extra: '<path d="M88 22 L88 196" stroke="#8a5a28" stroke-width="10" stroke-linecap="round"/>' +
       '<path d="M84 178 L168 178" stroke="#8a5a28" stroke-width="9" stroke-linecap="round"/>' +
       '<circle cx="88" cy="18" r="7" fill="#a87414"/>',
     hl: [106, 70, 16, 22, -18, 0.24]
   });

   // boathook — L332 Mystery Pier (long pole, brass hook)
   SVG.boathook = floorStd4({
     d: 'M96 210 L128 66 Q131 54 142 56 L148 57 Q158 59 155 69 L128 208 Q126 218 116 219 L108 219 Q98 219 96 210 Z',
     c0: '#c99a58', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     extra: '<path d="M138 52 Q146 14 176 12 Q198 11 196 32 Q194 50 178 48 Q166 46 168 34" fill="#d9a441" stroke="#8a5a28" stroke-width="4" stroke-linejoin="round"/>',
     hl: [110, 120, 10, 34, -12, 0.24]
   });

   // tiller — L333 Tandem Pier (sweeping wooden arm, rudder head)
   SVG.tiller = floorStd4({
     d: 'M30 148 Q100 92 168 84 L186 82 Q198 81 197 93 L196 102 Q195 112 184 113 L172 114 Q110 122 52 172 Q42 180 34 171 L29 164 Q24 156 30 148 Z',
     c0: '#c98d5f', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     extra: '<path d="' + floorRR(158, 108, 40, 62, 12) + '" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
       '<circle cx="178" cy="126" r="5.5" fill="#37474f"/><circle cx="178" cy="150" r="5.5" fill="#37474f"/>',
     hl: [80, 118, 30, 9, -18, 0.26]
   });

   // sailbag — L334 Heavy Haul (plump drawstring duffel)
   SVG.sailbag = floorStd4({
     d: floorSmoothClosed([[88, 84], [152, 84], [168, 128], [160, 188], [136, 206], [104, 206], [80, 188], [72, 128]]),
     c0: '#fdf3d8', c1: '#f2e3c2', c2: '#ddc491', outline: '#a8895a', shadeC: '#a8895a',
     inside: '<path d="M78 138 Q120 152 162 138" stroke="#c9b183" stroke-width="5" fill="none" opacity="0.7"/>' +
       '<circle cx="94" cy="168" r="4.5" fill="#a8895a"/><circle cx="120" cy="174" r="4.5" fill="#a8895a"/><circle cx="146" cy="168" r="4.5" fill="#a8895a"/>',
     extra: '<path d="M92 84 Q96 58 120 56 Q144 58 148 84 Q132 74 120 74 Q108 74 92 84 Z" fill="#e8dcc0" stroke="#a8895a" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M96 62 Q120 48 144 62" stroke="#b03a2a" stroke-width="6" fill="none" stroke-linecap="round"/>' +
       '<path d="M144 62 L158 82" stroke="#b03a2a" stroke-width="5" stroke-linecap="round"/>',
     hl: [100, 110, 26, 14, -24, 0.26]
   });

   // rudder — L335 Pier Finale (plump blade under a transom block)
   SVG.rudder = floorStd4({
     d: 'M92 84 L140 84 L148 168 Q150 196 124 202 L112 202 Q88 200 88 172 Z',
     c0: '#e8736a', c1: '#d9534a', c2: '#b03a32', outline: '#701f1a', shadeC: '#571712',
     inside: '<path d="M96 128 L144 128" stroke="#a8322b" stroke-width="5" opacity="0.6"/>',
     extra: '<path d="' + floorRR(72, 52, 96, 34, 12) + '" fill="#8a5a28" stroke="#5f3d12" stroke-width="5" stroke-linejoin="round"/>' +
       '<circle cx="94" cy="69" r="5" fill="#37474f"/><circle cx="146" cy="69" r="5" fill="#37474f"/>' +
       '<path d="M118 52 L118 26" stroke="#5f3d12" stroke-width="8" stroke-linecap="round"/>' +
       '<path d="M52 214 Q76 204 100 214 Q124 224 148 214 Q172 204 196 214" stroke="#7fc4de" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.8"/>',
     hl: [102, 108, 18, 14, -24, 0.26]
   });

   // jibsail — L351 Ferry Dock (small fore triangle, curved foot)
   SVG.jibsail = floorStd4({
     d: 'M84 36 Q140 110 152 176 L84 176 Z',
     c0: '#ffe3ee', c1: '#ffd3e2', c2: '#f7a8c4', outline: '#c25e7e', shadeC: '#c25e7e',
     inside: '<path d="M86 92 Q116 116 138 140 M86 132 Q110 148 146 162" stroke="#e88ca4" stroke-width="4" fill="none" opacity="0.7"/>',
     extra: '<path d="M76 24 L76 196" stroke="#8a5a28" stroke-width="7" stroke-linecap="round" opacity="0"/>' +
       '<path d="M80 30 L164 190" stroke="#7d8891" stroke-width="4" stroke-linecap="round"/>' +
       '<path d="M152 176 L188 196" stroke="#5a4632" stroke-width="5" stroke-linecap="round"/>' +
       '<circle cx="94" cy="66" r="4" fill="#c25e7e"/><circle cx="106" cy="94" r="4" fill="#c25e7e"/><circle cx="118" cy="122" r="4" fill="#c25e7e"/>',
     hl: [98, 80, 13, 24, -20, 0.26]
   });

   // bosunchair — L352 Mystery Pier (seat board on a rope bridle)
   SVG.bosunchair = floorStd4({
     d: floorRR(66, 150, 108, 22, 10),
     c0: '#c99a58', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     extra: '<path d="M74 150 L114 66 M166 150 L126 66" stroke="#c9a44e" stroke-width="8" stroke-linecap="round"/>' +
       '<circle cx="120" cy="56" r="13" fill="none" stroke="#8296a3" stroke-width="7"/>' +
       '<path d="M84 150 L88 118 M156 150 L152 118" stroke="#a97f2e" stroke-width="5" stroke-linecap="round"/>' +
       '<path d="' + floorRR(96, 178, 48, 30, 9) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>',
     hl: [92, 156, 26, 7, 0, 0.22]
   });

   // marlinspike — L353 Tandem Pier (tapered spike with a rope knot)
   SVG.marlinspike = floorStd4({
     d: 'M84 196 Q78 204 88 206 Q104 208 112 196 L168 84 Q176 66 162 58 Q148 50 138 66 L84 196 Z',
     c0: '#c3d3dd', c1: '#a8bcc9', c2: '#7d97a8', outline: '#46545f', shadeC: '#37474f',
     extra: '<path d="M138 66 Q128 44 142 34 Q154 26 164 38 Q172 50 158 62" fill="none" stroke="#c9a44e" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="70" cy="150" r="17" fill="#c9a44e" stroke="#8a6a1e" stroke-width="4"/>' +
       '<circle cx="70" cy="150" r="8" fill="#a97f2e"/>',
     hl: [120, 110, 10, 30, -38, 0.26]
   });

   // sailcloth — L354 Heavy Haul (rolled bolt standing, loose flap)
   SVG.sailcloth = floorStd4({
     d: 'M82 60 Q82 34 120 34 Q158 34 158 60 L158 196 Q158 212 142 212 L98 212 Q82 212 82 196 Z',
     c0: '#fdf3d8', c1: '#f2e3c2', c2: '#ddc491', outline: '#a8895a', shadeC: '#a8895a',
     inside: '<ellipse cx="120" cy="56" rx="26" ry="11" fill="#e8dcc0"/>' +
       '<ellipse cx="120" cy="56" rx="13" ry="5.5" fill="#c9b183"/>',
     extra: '<path d="M158 92 Q186 108 178 140 Q172 164 152 160 L158 130 Z" fill="#e8dcc0" stroke="#a8895a" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M82 128 L158 128 M82 168 L158 168" stroke="#b03a2a" stroke-width="6" opacity="0.75"/>',
     hl: [100, 96, 18, 22, -24, 0.26]
   });

   // keel — L355 Pier Finale (attempt 3: curved hull crescent over the
   // fin and bulb — the hull curve is what makes it read as a keel)
   SVG.keel = floorStd4({
     d: 'M84 108 L108 108 L114 172 L76 172 Z',
     c0: '#e8736a', c1: '#d9534a', c2: '#b03a32', outline: '#701f1a', shadeC: '#571712',
     extra: '<path d="M24 78 Q120 116 216 78 L216 96 Q120 134 24 96 Z" fill="#d9534a" stroke="#701f1a" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(48, 168, 92, 27, 13) + '" fill="#c9453d" stroke="#701f1a" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M40 84 Q120 120 200 84" stroke="#f2a56b" stroke-width="4" fill="none" opacity="0.6"/>',
     hl: [88, 122, 9, 22, -6, 0.22]
   });

   // mast — L371 Ferry Dock (tall spar, boom and spreaders)
   SVG.mast = floorStd4({
     d: 'M112 22 L128 22 L126 196 L114 196 Z',
     c0: '#c98d5f', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     extra: '<path d="M84 84 L156 84 M92 128 L148 128" stroke="#8a5a28" stroke-width="7" stroke-linecap="round"/>' +
       '<path d="M114 186 L196 186" stroke="#8a5a28" stroke-width="9" stroke-linecap="round"/>' +
       '<circle cx="120" cy="16" r="8" fill="#f2b234" stroke="#a87414" stroke-width="3.5"/>' +
       '<path d="M126 30 Q168 90 172 178" stroke="#7d8891" stroke-width="3.5" fill="none"/>',
     hl: [116, 60, 5, 26, 0, 0.24]
   });

   // charttube — L372 Mystery Pier (leather tube, chart peeking out)
   SVG.charttube = floorStd4({
     d: 'M84 208 L140 52 Q144 40 156 44 L168 48 Q180 52 176 64 L124 210 Q120 220 110 218 L96 216 Q84 218 84 208 Z',
     c0: '#b07a45', c1: '#96622f', c2: '#754a1e', outline: '#4a2f0c', shadeC: '#33200c',
     inside: '<path d="M102 128 L162 142" stroke="#4a2f0c" stroke-width="5" opacity="0.4"/>',
     extra: '<path d="' + floorRR(138, 30, 44, 34, 12) + '" fill="#f7f1de" stroke="#b8a67e" stroke-width="4" stroke-linejoin="round" transform="rotate(18 160 47)"/>' +
       '<path d="M146 78 L182 90" stroke="#b8a67e" stroke-width="4" transform="rotate(0)"/>' +
       '<path d="M96 190 Q60 150 84 96" stroke="#5f3d12" stroke-width="7" fill="none" stroke-linecap="round"/>' +
       '<circle cx="128" cy="196" r="7" fill="#d9a441" stroke="#6e4c1e" stroke-width="3"/>',
     hl: [110, 100, 12, 30, -18, 0.24]
   });

   // dividers — L373 Tandem Pier (hinged pair of legs)
   SVG.dividers = floorStd4({
     d: 'M112 58 L126 58 L132 196 Q133 206 126 206 Q120 206 118 198 Z',
     c0: '#f2cd6b', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
     extra: '<path d="M112 58 L84 200 Q82 208 90 208 Q97 208 99 200 L118 84 Z" fill="#d9a441" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="52" r="15" fill="#b57f36" stroke="#6e4c1e" stroke-width="4.5"/>' +
       '<circle cx="120" cy="52" r="5" fill="#6e4c1e"/>' +
       '<path d="M96 128 Q120 140 142 128" stroke="#8a5a28" stroke-width="5" fill="none"/>',
     hl: [116, 100, 7, 26, -8, 0.26]
   });

   // logline — L374 Heavy Haul (attempt 2: open double-bend knotted line,
   // wooden chip hanging from the lower end)
   (function () {
     let knots = '';
     [[52, 66], [88, 52], [126, 54], [156, 74], [150, 104], [118, 122], [88, 124]].forEach(p => {
       knots += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6.5" fill="#a97f2e"/>';
     });
     SVG.logline = floorStd4({
       d: 'M64 128 L112 128 L104 196 Q88 208 72 196 Z',
       c0: '#c98d5f', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
       behind: '<path d="M40 72 Q84 38 128 50 Q176 62 168 96 Q160 128 108 130 Q76 131 88 128" stroke="#c9a44e" stroke-width="10" fill="none" stroke-linecap="round"/>' + knots,
       inside: '<path d="M74 162 L102 162" stroke="#5f3d12" stroke-width="4" opacity="0.5"/>',
       extra: '<circle cx="88" cy="142" r="6" fill="#5f3d12"/>',
       hl: [76, 146, 13, 9, -24, 0.24]
     });
   })();

   // binnacle — L375 Pier Finale (plump pedestal, compass glass on top)
   SVG.binnacle = floorStd4({
     d: 'M86 108 L154 108 L162 200 Q163 212 150 212 L90 212 Q77 212 78 200 Z',
     c0: '#b07a45', c1: '#96622f', c2: '#754a1e', outline: '#4a2f0c', shadeC: '#33200c',
     inside: '<path d="M84 150 L156 150" stroke="#4a2f0c" stroke-width="4" opacity="0.4"/>',
     extra: '<ellipse cx="120" cy="104" rx="42" ry="16" fill="#8a5a28" stroke="#4a2f0c" stroke-width="4"/>' +
       '<ellipse cx="120" cy="98" rx="34" ry="20" fill="#dff3f9" stroke="#7d97a8" stroke-width="4"/>' +
       '<path d="M120 84 L132 100 L120 108 L110 94 Z" fill="#b03a2a"/>' +
       '<path d="M120 84 L108 98 L120 108 L130 94 Z" fill="#37474f" opacity="0.85"/>' +
       '<circle cx="76" cy="140" r="6" fill="#f2b234"/><circle cx="164" cy="140" r="6" fill="#f2b234"/>',
     hl: [100, 130, 22, 14, -24, 0.26]
   });

   // binoculars — L391 Ferry Dock (two plump barrels)
   (function () {
     const barrel = (x) =>
       '<path d="M' + x + ' 84 L' + (x + 44) + ' 84 L' + (x + 40) + ' 168 Q' + (x + 38) + ' 182 ' + (x + 22) + ' 182 Q' + (x + 4) + ' 182 ' + (x + 2) + ' 168 Z" fill="url(#base)" stroke="#37474f" stroke-width="5" stroke-linejoin="round"/>' +
       '<ellipse cx="' + (x + 22) + '" cy="88" rx="17" ry="8" fill="#dff3f9" stroke="#7d97a8" stroke-width="3.5"/>' +
       '<path d="' + floorRR(x + 8, 118, 28, 16, 7) + '" fill="#5f7684"/>';
     SVG.binoculars = floorStd4({
       d: 'M96 108 L144 108 L144 140 L96 140 Z',
       c0: '#5a6d7a', c1: '#46545f', c2: '#37474f', outline: '#232f38', shadeC: '#171f26',
       behind: barrel(48) + barrel(148),
       extra: '<path d="' + floorRR(104, 62, 32, 24, 10) + '" fill="#37474f" stroke="#1d2930" stroke-width="4" stroke-linejoin="round"/>' +
         '<path d="M60 186 Q120 214 180 186" stroke="#8a5a28" stroke-width="7" fill="none" stroke-linecap="round"/>',
       hl: [112, 116, 16, 10, -24, 0.22]
     });
   })();

   // paddle — L392 Mystery Pier (one blade, one hand — never a pair)
   SVG.paddle = floorStd4({
     d: 'M112 66 L126 66 L124 120 Q138 138 136 168 Q134 204 119 206 Q104 204 102 168 Q100 138 114 120 Z',
     c0: '#e8b06a', c1: '#d99a4a', c2: '#b57a2e', outline: '#6e4c1e', shadeC: '#6e4c1e',
     inside: '<path d="M119 132 L119 192" stroke="#b57a2e" stroke-width="4" opacity="0.55"/>',
     extra: '<path d="' + floorRR(100, 44, 38, 20, 9) + '" fill="#b57f36" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M119 64 L119 44" stroke="#6e4c1e" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="66" cy="196" r="3.4" fill="#7fc4de"/><circle cx="172" cy="186" r="3" fill="#7fc4de"/><circle cx="60" cy="168" r="2.6" fill="#7fc4de"/>',
     hl: [110, 90, 10, 20, -24, 0.26]
   });

   // telltales — L393 Tandem Pier (shroud line with fluttering ribbons)
   (function () {
     const ribbon = (x, y, rot, fill) =>
       '<path d="M0 0 Q16 -7 30 0 Q16 9 0 4 Z" transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')" fill="' + fill + '" stroke="#8e2440" stroke-width="0"/>';
     SVG.telltales = floorStd4({
       d: 'M60 30 L76 30 L196 206 L182 214 Z',
       c0: '#96a9b5', c1: '#8296a3', c2: '#5f7684', outline: '#46545f', shadeC: '#37474f',
       extra: ribbon(96, 66, 18, '#f26d8d') + ribbon(122, 106, 24, '#f2b234') + ribbon(148, 146, 14, '#f26d8d') + ribbon(168, 178, 22, '#7fc4de'),
       hl: [110, 90, 8, 30, -40, 0.2]
     });
   })();

   // burgee — L394 Heavy Haul (one triangular burgee on a staff)
   SVG.burgee = floorStd4({
     d: 'M84 44 L188 76 L84 112 Z',
     c0: '#ff8a75', c1: '#f26d5c', c2: '#d14a38', outline: '#8f2718', shadeC: '#701c10',
     inside: '<circle cx="112" cy="74" r="9" fill="#f7f1de" opacity="0.9"/>',
     extra: '<path d="M76 26 L76 214" stroke="#8a5a28" stroke-width="9" stroke-linecap="round"/>' +
       '<circle cx="76" cy="20" r="8" fill="#f2b234" stroke="#a87414" stroke-width="3.5"/>' +
       '<path d="M188 76 L172 84 L186 92" fill="#d14a38"/>',
     hl: [104, 60, 22, 10, -14, 0.26]
   });

   // racingmark — L395 Pier Finale (conical mark with a topmark ball)
   SVG.racingmark = floorStd4({
     d: 'M84 108 L156 108 L138 196 Q120 208 102 196 Z',
     c0: '#ffb03a', c1: '#f59c1e', c2: '#d97f0a', outline: '#8f5410', shadeC: '#7a4508',
     inside: '<path d="M76 140 L164 140" stroke="#f7f1de" stroke-width="13" opacity="0.9"/>',
     extra: '<path d="M120 108 L120 66" stroke="#5a4632" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="120" cy="54" r="13" fill="#d9534a" stroke="#701f1a" stroke-width="4"/>' +
       '<path d="M56 216 Q80 206 104 216 Q128 226 152 216 Q176 206 200 216" stroke="#7fc4de" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.85"/>',
     hl: [102, 122, 18, 12, -24, 0.28]
   });


   // ---- Old Town 13-17: kitchen & hearth ----
   // kettle — L316 Lost & Found (squat stovetop kettle, whistle cap)
   SVG.kettle = floorStd4({
     d: floorSmoothClosed([[76, 116], [92, 92], [148, 92], [164, 116], [160, 176], [140, 196], [100, 196], [80, 176]]),
     c0: '#c3d3dd', c1: '#a8bcc9', c2: '#7d97a8', outline: '#46545f', shadeC: '#37474f',
     inside: '<path d="M84 158 Q120 168 156 158" stroke="#6d8799" stroke-width="5" fill="none" opacity="0.6"/>',
     extra: '<path d="M82 108 L52 84 Q44 77 52 69 L60 62 Q68 56 74 64 L92 92" fill="#96a9b5" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="52" cy="64" r="8" fill="#f2b234" stroke="#a87414" stroke-width="3.5"/>' +
       '<path d="M88 92 Q120 48 152 92" stroke="#37474f" stroke-width="9" fill="none" stroke-linecap="round"/>' +
       '<path d="' + floorRR(104, 74, 32, 18, 8) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="120" cy="70" r="6" fill="#37474f"/>' +
       '<path d="M60 44 Q54 34 62 28 M76 40 Q70 30 78 24" stroke="#b9c9d4" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.8"/>',
     hl: [96, 116, 24, 14, -24, 0.3]
   });

   // clothesiron — L317 Smooth Turns (plump vintage iron)
   SVG.clothesiron = floorStd4({
     d: 'M52 168 Q50 140 78 128 L150 104 Q178 96 186 122 Q192 142 178 156 Q160 172 120 174 L72 176 Q54 176 52 168 Z',
     c0: '#aebfcc', c1: '#8296a3', c2: '#5f7684', outline: '#37474f', shadeC: '#26343c',
     inside: '<path d="M66 158 L176 154" stroke="#37474f" stroke-width="5" opacity="0.45"/>',
     extra: '<path d="M84 122 Q92 78 128 76 Q160 75 166 112" stroke="#37474f" stroke-width="10" fill="none" stroke-linecap="round"/>' +
       '<path d="M96 118 L100 92 M148 112 L146 88" stroke="#26343c" stroke-width="7" stroke-linecap="round"/>' +
       '<path d="M52 182 L192 178" stroke="#26343c" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="86" cy="66" r="3" fill="#b9c9d4"/><circle cx="104" cy="56" r="2.6" fill="#b9c9d4"/>',
     hl: [88, 128, 28, 11, -18, 0.28]
   });

   // washboard — L318 Scattered Streets (ribbed board in a frame)
   (function () {
     let ribs = '';
     for (let i = 0; i < 6; i++) {
       const y = 92 + i * 15;
       ribs += '<path d="M84 ' + y + ' Q102 ' + (y - 7) + ' 120 ' + y + ' Q138 ' + (y + 7) + ' 156 ' + y + '" stroke="#7d97a8" stroke-width="5" fill="none"/>';
     }
     SVG.washboard = floorStd4({
       d: floorRR(66, 44, 108, 156, 14),
       c0: '#d9b98a', c1: '#c99a58', c2: '#a97a3e', outline: '#5f3d12', shadeC: '#5f3d12',
       inside: '<path d="' + floorRR(78, 76, 84, 106, 9) + '" fill="#a8bcc9"/>' + ribs,
       extra: '<circle cx="120" cy="60" r="7" fill="none" stroke="#5f3d12" stroke-width="4.5"/>' +
         '<path d="M80 200 L76 214 M160 200 L164 214" stroke="#5f3d12" stroke-width="7" stroke-linecap="round"/>',
       hl: [88, 66, 24, 12, -24, 0.22]
     });
   })();

   // mortar — L319 Bonus Breather (thick bowl, leaning pestle)
   SVG.mortar = floorStd4({
     d: 'M62 108 L178 108 Q176 168 146 188 Q120 202 94 188 Q64 168 62 108 Z',
     c0: '#b9c2c9', c1: '#96a0a8', c2: '#78838c', outline: '#4a545c', shadeC: '#394147',
     inside: '<ellipse cx="120" cy="110" rx="52" ry="13" fill="#78838c"/>',
     extra: '<path d="' + floorRR(96, 192, 48, 14, 6) + '" fill="#78838c" stroke="#4a545c" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M158 116 L186 52 Q190 40 180 36 L168 32 Q158 29 154 40 L132 104" fill="#a8bcc9" stroke="#4a545c" stroke-width="4" stroke-linejoin="round"/>' +
       '<ellipse cx="94" cy="96" rx="12" ry="8" fill="#7fae6b" transform="rotate(-20 94 96)"/><ellipse cx="112" cy="90" rx="10" ry="7" fill="#4f9e57" transform="rotate(14 112 90)"/>',
     hl: [92, 128, 26, 13, -24, 0.28]
   });

   // dutchoven — L320 Old Town Gate (black iron pot on little feet)
   SVG.dutchoven = floorStd4({
     d: 'M64 116 L176 116 L170 182 Q168 198 152 198 L88 198 Q72 198 70 182 Z',
     c0: '#5a5a64', c1: '#43434c', c2: '#2e2e35', outline: '#141418', shadeC: '#0a0a0d',
     inside: '<path d="M70 150 L170 150" stroke="#23232a" stroke-width="5" opacity="0.7"/>',
     extra: '<path d="M60 116 Q60 92 88 90 L152 90 Q180 92 180 116 Z" fill="#43434c" stroke="#141418" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M96 90 Q120 62 144 90" stroke="#23232a" stroke-width="8" fill="none" stroke-linecap="round"/>' +
       '<circle cx="100" cy="104" r="4" fill="#23232a"/><circle cx="140" cy="104" r="4" fill="#23232a"/>' +
       '<path d="M84 198 L78 214 M156 198 L162 214" stroke="#141418" stroke-width="8" stroke-linecap="round"/>' +
       '<circle cx="106" cy="82" r="4.5" fill="#f28c28"/><circle cx="134" cy="80" r="4" fill="#f2b234"/>',
     hl: [90, 126, 28, 13, -24, 0.24]
   });

   // butterchurn — L336 Lost & Found (staved churn, dasher pole)
   SVG.butterchurn = floorStd4({
     d: 'M84 96 L156 96 L166 196 Q167 208 154 208 L86 208 Q73 208 74 196 Z',
     c0: '#c98d5f', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     inside: '<path d="M96 100 L92 204 M120 100 L120 206 M144 100 L148 204" stroke="#5f3d12" stroke-width="4" opacity="0.4"/>' +
       '<path d="M80 132 L160 132 M76 172 L164 172" stroke="#37474f" stroke-width="6" opacity="0.55"/>',
     extra: '<path d="' + floorRR(76, 76, 88, 22, 10) + '" fill="#a5713d" stroke="#5f3d12" stroke-width="5" stroke-linejoin="round"/>' +
       '<path d="M120 76 L120 34" stroke="#8a5a28" stroke-width="8" stroke-linecap="round"/>' +
       '<path d="M96 34 L144 34" stroke="#8a5a28" stroke-width="9" stroke-linecap="round"/>',
     hl: [98, 116, 20, 16, -24, 0.24]
   });

   // ladle — L337 Smooth Turns (round cup, long handle)
   SVG.ladle = floorStd4({
     d: floorCirc(88, 156, 40),
     c0: '#c3d3dd', c1: '#a8bcc9', c2: '#7d97a8', outline: '#46545f', shadeC: '#37474f',
     inside: '<circle cx="88" cy="152" r="26" fill="#dff3f9" opacity="0.85"/>',
     extra: '<path d="M112 128 L172 44 Q178 34 188 38 L194 41 Q202 45 197 54 L138 142" fill="#a8bcc9" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="192" cy="36" r="6" fill="none" stroke="#46545f" stroke-width="4"/>',
     hl: [74, 138, 18, 12, -30, 0.3]
   });

   // colander — L338 Scattered Streets (holey bowl, two handles)
   (function () {
     let holes = '';
     [[92, 128], [120, 122], [148, 128], [104, 150], [134, 150], [120, 168], [88, 162], [152, 162]].forEach(p => {
       holes += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5" fill="#7d97a8"/>';
     });
     SVG.colander = floorStd4({
       d: 'M58 104 L182 104 Q178 158 148 178 Q120 194 92 178 Q62 158 58 104 Z',
       c0: '#ffd3e2', c1: '#ffb3c8', c2: '#f78fb0', outline: '#b84a72', shadeC: '#96405e',
       inside: holes,
       extra: '<path d="M58 108 Q34 100 38 84 Q42 70 58 76" fill="none" stroke="#b84a72" stroke-width="8" stroke-linecap="round"/>' +
         '<path d="M182 108 Q206 100 202 84 Q198 70 182 76" fill="none" stroke="#b84a72" stroke-width="8" stroke-linecap="round"/>' +
         '<path d="' + floorRR(92, 186, 56, 14, 7) + '" fill="#e88ca4" stroke="#b84a72" stroke-width="4" stroke-linejoin="round"/>',
       hl: [88, 118, 26, 12, -24, 0.28]
     });
   })();

   // grater — L339 Bonus Breather (plump box grater)
   (function () {
     let holes = '';
     for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
       holes += '<circle cx="' + (102 + c * 19) + '" cy="' + (104 + r * 20) + '" r="4.6" fill="#7d8891"/>';
     }
     SVG.grater = floorStd4({
       d: 'M88 76 L152 76 L164 198 Q165 210 152 210 L88 210 Q75 210 76 198 Z',
       c0: '#d9dee3', c1: '#b9c2c9', c2: '#8f9aa3', outline: '#5f6a72', shadeC: '#4a545c',
       inside: holes,
       extra: '<path d="M94 76 Q96 46 120 44 Q144 46 146 76" stroke="#5f6a72" stroke-width="9" fill="none" stroke-linecap="round"/>' +
         '<path d="' + floorRR(80, 204, 80, 12, 6) + '" fill="#8f9aa3" stroke="#5f6a72" stroke-width="4" stroke-linejoin="round"/>',
       hl: [100, 96, 18, 16, -24, 0.3]
     });
   })();

   // icebox — L340 Old Town Gate (tall two-door cabinet)
   SVG.icebox = floorStd4({
     d: floorRR(66, 36, 108, 160, 14),
     c0: '#cfe3d2', c1: '#a9c8ae', c2: '#83a889', outline: '#48634d', shadeC: '#374d3b',
     inside: '<path d="M66 104 L174 104" stroke="#48634d" stroke-width="5" opacity="0.6"/>' +
       '<path d="' + floorRR(78, 48, 84, 44, 8) + '" fill="none" stroke="#48634d" stroke-width="3.5" opacity="0.5"/>' +
       '<path d="' + floorRR(78, 116, 84, 66, 8) + '" fill="none" stroke="#48634d" stroke-width="3.5" opacity="0.5"/>',
     extra: '<path d="M150 70 L150 88 M150 132 L150 156" stroke="#37474f" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="86" cy="60" r="4" fill="#37474f"/><circle cx="86" cy="126" r="4" fill="#37474f"/>' +
       '<path d="M82 196 L78 212 M158 196 L162 212" stroke="#48634d" stroke-width="8" stroke-linecap="round"/>' +
       '<path d="' + floorRR(92, 206, 56, 10, 5) + '" fill="#8296a3" stroke="#46545f" stroke-width="3.5" stroke-linejoin="round"/>',
     hl: [86, 62, 26, 13, -24, 0.26]
   });

   // rollingpin — L356 Lost & Found (plump pin, flour dust)
   SVG.rollingpin = floorStd4({
     d: floorRR(62, 96, 116, 48, 24),
     c0: '#e8c48e', c1: '#d9a441', c2: '#b57f36', outline: '#6e4c1e', shadeC: '#6e4c1e',
     inside: '<path d="M74 120 L166 120" stroke="#b57f36" stroke-width="5" opacity="0.5"/>',
     extra: '<path d="' + floorRR(28, 106, 36, 28, 13) + '" fill="#b57f36" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(176, 106, 36, 28, 13) + '" fill="#b57f36" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="88" cy="168" r="4" fill="#f7f1de"/><circle cx="120" cy="178" r="5" fill="#f7f1de"/><circle cx="152" cy="166" r="4" fill="#f7f1de"/><circle cx="104" cy="60" r="3.4" fill="#f7f1de"/><circle cx="140" cy="56" r="3" fill="#f7f1de"/>',
     hl: [92, 106, 30, 10, -10, 0.28]
   });

   // whisk — L357 Smooth Turns (balloon of friendly wires)
   (function () {
     let wires = '';
     [-26, -13, 0, 13, 26].forEach(dx => {
       wires += '<path d="M120 84 Q' + (120 + dx * 1.7) + ' 150 120 200" stroke="#96a0a8" stroke-width="4.5" fill="none"/>';
     });
     SVG.whisk = floorStd4({
       d: floorSmoothClosed([[120, 78], [148, 104], [152, 148], [138, 188], [120, 202], [102, 188], [88, 148], [92, 104]]),
       c0: '#eef1f4', c1: '#d9dee3', c2: '#b9c2c9', outline: '#7d8891', shadeC: '#7d8891', shadeOp: 0.18,
       inside: wires,
       extra: '<path d="' + floorRR(106, 30, 28, 52, 12) + '" fill="#d9534a" stroke="#701f1a" stroke-width="4" stroke-linejoin="round"/>' +
         '<circle cx="120" cy="24" r="6" fill="none" stroke="#7d8891" stroke-width="4"/>',
       hl: [104, 116, 18, 20, -24, 0.3]
     });
   })();

   // eggbeater — L358 Scattered Streets (crank, gear, twin loops)
   SVG.eggbeater = floorStd4({
     d: 'M104 66 L136 66 L136 108 L104 108 Z',
     c0: '#96a9b5', c1: '#8296a3', c2: '#5f7684', outline: '#37474f', shadeC: '#26343c',
     extra: '<circle cx="120" cy="118" r="17" fill="#f2b234" stroke="#a87414" stroke-width="4.5"/>' +
       '<circle cx="120" cy="118" r="6" fill="#a87414"/>' +
       '<path d="M136 78 Q168 74 170 52" stroke="#37474f" stroke-width="8" fill="none" stroke-linecap="round"/>' +
       '<path d="' + floorRR(158, 34, 30, 17, 8) + '" fill="#b57f36" stroke="#6e4c1e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M104 108 L96 196 Q95 208 106 208 L110 208 M136 108 L144 196 Q145 208 134 208 L130 208" stroke="#7d8891" stroke-width="7" fill="none" stroke-linecap="round"/>' +
       '<path d="M98 168 Q120 178 142 168" stroke="#7d8891" stroke-width="5" fill="none"/>',
     hl: [112, 78, 12, 10, -24, 0.26]
   });

   // coffeegrinder — L359 Bonus Breather (box machine, crank and drawer)
   SVG.coffeegrinder = floorStd4({
     d: floorRR(74, 108, 92, 88, 10),
     c0: '#b07a45', c1: '#96622f', c2: '#754a1e', outline: '#4a2f0c', shadeC: '#33200c',
     inside: '<path d="' + floorRR(88, 148, 64, 34, 7) + '" fill="none" stroke="#4a2f0c" stroke-width="4" opacity="0.65"/>',
     extra: '<circle cx="120" cy="165" r="6" fill="#d9a441" stroke="#6e4c1e" stroke-width="3"/>' +
       '<path d="M92 108 Q96 76 120 74 Q144 76 148 108 Z" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M120 74 L120 48 M120 48 L152 48" stroke="#37474f" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="158" cy="48" r="9" fill="#b57f36" stroke="#6e4c1e" stroke-width="4"/>',
     hl: [94, 122, 22, 13, -24, 0.26]
   });

   // copperpot — L360 Old Town Gate (lidded saucepan, long handle)
   SVG.copperpot = floorStd4({
     d: 'M56 118 L150 118 L146 182 Q144 198 128 198 L78 198 Q62 198 60 182 Z',
     c0: '#f2a56b', c1: '#e8762a', c2: '#c85a14', outline: '#7a3c08', shadeC: '#5f2d05',
     inside: '<path d="M62 152 L146 152" stroke="#b34d10" stroke-width="5" opacity="0.55"/>',
     extra: '<path d="M52 118 Q50 96 76 92 L130 92 Q156 96 154 118 Z" fill="#f28c4a" stroke="#7a3c08" stroke-width="5" stroke-linejoin="round"/>' +
       '<circle cx="103" cy="84" r="8" fill="#7a3c08"/>' +
       '<path d="M150 128 L204 108 Q214 104 212 116 L210 124 Q208 132 198 130 L152 146" fill="#d96f14" stroke="#7a3c08" stroke-width="4" stroke-linejoin="round"/>' +
       '<circle cx="76" cy="134" r="4" fill="#7a3c08"/><circle cx="132" cy="134" r="4" fill="#7a3c08"/>',
     hl: [80, 130, 22, 13, -24, 0.3]
   });

   // toaster — L376 Lost & Found (plump retro toaster, toast peeking)
   SVG.toaster = floorStd4({
     d: 'M64 108 Q64 76 100 72 L140 72 Q176 76 176 108 L176 176 Q176 192 160 192 L80 192 Q64 192 64 176 Z',
     c0: '#ffd3e2', c1: '#ffb3c8', c2: '#f78fb0', outline: '#b84a72', shadeC: '#96405e',
     behind: '<path d="' + floorRR(88, 30, 40, 44, 12) + '" fill="#f2c14e" stroke="#a87414" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="' + floorRR(122, 38, 36, 40, 11) + '" fill="#eab54e" stroke="#a87414" stroke-width="4" stroke-linejoin="round"/>',
     inside: '<path d="M80 140 Q120 150 160 140" stroke="#e88ca4" stroke-width="5" fill="none" opacity="0.7"/>',
     extra: '<path d="M86 82 L154 82" stroke="#96405e" stroke-width="7" stroke-linecap="round"/>' +
       '<path d="M176 128 L192 128" stroke="#96405e" stroke-width="8" stroke-linecap="round"/>' +
       '<circle cx="194" cy="128" r="8" fill="#96405e"/>' +
       '<path d="M76 192 L164 192" stroke="#96405e" stroke-width="7" stroke-linecap="round"/>',
     hl: [90, 104, 28, 14, -24, 0.3]
   });

   // coalscuttle — L377 Smooth Turns (flared scuttle, coal lumps, shovel)
   (function () {
     const lump = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#43434c" stroke="#17171c" stroke-width="3.5"/>';
     SVG.coalscuttle = floorStd4({
       d: 'M70 108 L170 108 L160 190 Q157 208 138 208 L102 208 Q83 208 80 190 Z',
       c0: '#6d6d78', c1: '#54545e', c2: '#3a3a42', outline: '#1d1d23', shadeC: '#101014',
       behind: lump(96, 96, 15) + lump(124, 88, 17) + lump(150, 98, 14),
       inside: '<ellipse cx="120" cy="110" rx="48" ry="10" fill="#2b2b31"/>',
       extra: '<path d="M74 112 Q120 52 166 112" stroke="#23232a" stroke-width="9" fill="none" stroke-linecap="round"/>' +
         '<path d="M168 140 L196 108" stroke="#8a5a28" stroke-width="8" stroke-linecap="round"/>' +
         '<path d="M196 108 L210 122 L192 134 Z" fill="#96a9b5" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>',
       hl: [94, 130, 22, 14, -24, 0.24]
     });
   })();

   // dishrack — L378 Scattered Streets (rack with three plates and a cup)
   (function () {
     const plate = (cx) => '<circle cx="' + cx + '" cy="96" r="27" fill="#f7f1de" stroke="#b8a67e" stroke-width="4"/><circle cx="' + cx + '" cy="96" r="16" fill="none" stroke="#d9cba6" stroke-width="3.5"/>';
     SVG.dishrack = floorStd4({
       d: 'M52 138 L188 138 L180 188 Q178 200 164 200 L76 200 Q62 200 60 188 Z',
       c0: '#7fc4de', c1: '#57a8c4', c2: '#3d84a3', outline: '#1d4d63', shadeC: '#14384a',
       behind: plate(82) + plate(124) + plate(164) +
         '<path d="' + floorRR(168, 96, 34, 36, 8) + '" fill="#f28c28" stroke="#9a5410" stroke-width="4" stroke-linejoin="round"/>',
       inside: '<path d="M62 162 L178 162" stroke="#1d4d63" stroke-width="4" opacity="0.45"/>' +
         '<path d="M84 140 L88 196 M120 140 L120 198 M156 140 L152 196" stroke="#1d4d63" stroke-width="3.5" opacity="0.35"/>',
       hl: [84, 150, 30, 11, -24, 0.26]
     });
   })();

   // spoonjar — L379 Bonus Breather (jar of wooden spoons; replaced knifeblock)
   (function () {
     const spoon = (x, rot) =>
       '<g transform="rotate(' + rot + ' ' + x + ' 120)"><path d="M' + x + ' 122 L' + x + ' 66" stroke="#b57f36" stroke-width="8" stroke-linecap="round"/>' +
       '<ellipse cx="' + x + '" cy="54" rx="11" ry="16" fill="#c99a58" stroke="#6e4c1e" stroke-width="3.5"/></g>';
     SVG.spoonjar = floorStd4({
       d: 'M78 116 L162 116 L156 196 Q154 210 140 210 L100 210 Q86 210 84 196 Z',
       c0: '#a8d8de', c1: '#7fc4de', c2: '#57a8c4', outline: '#2c6e8a', shadeC: '#1d4d63',
       behind: spoon(96, -13) + spoon(120, 0) + spoon(144, 13),
       inside: '<path d="M84 158 Q120 148 156 158" stroke="#2c6e8a" stroke-width="4" fill="none" opacity="0.4"/>',
       extra: '<path d="' + floorRR(70, 102, 100, 20, 10) + '" fill="#57a8c4" stroke="#2c6e8a" stroke-width="5" stroke-linejoin="round"/>',
       hl: [96, 140, 20, 13, -24, 0.3]
     });
   })();

   // breadbin — L380 Old Town Gate (roll-top bin)
   SVG.breadbin = floorStd4({
     d: floorRR(58, 84, 124, 112, 16),
     c0: '#c98d5f', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
     inside: '<path d="M70 108 L170 108 M70 124 L170 124 M70 140 L170 140" stroke="#8a5c22" stroke-width="5" opacity="0.6"/>' +
       '<path d="' + floorRR(74, 152, 92, 32, 9) + '" fill="#a5713d"/>',
     extra: '<path d="M96 162 L144 162" stroke="#5f3d12" stroke-width="7" stroke-linecap="round"/>' +
       '<path d="M84 196 L80 210 M156 196 L160 210" stroke="#5f3d12" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="90" cy="80" r="11" fill="#e8b06a" stroke="#8a5a28" stroke-width="3.5"/><circle cx="120" cy="72" r="12" fill="#e8b06a" stroke="#8a5a28" stroke-width="3.5"/><circle cx="150" cy="80" r="11" fill="#e8b06a" stroke="#8a5a28" stroke-width="3.5"/>',
     hl: [86, 96, 28, 12, -24, 0.24]
   });

   // waffleiron — L396 Lost & Found (round iron, golden grid)
   (function () {
     let grid = '';
     [88, 112, 136, 160].forEach(p => {
       grid += '<path d="M' + p + ' 62 L' + p + ' 182" stroke="#c47f1e" stroke-width="5" opacity="0.6"/>' +
         '<path d="M62 ' + p + ' L182 ' + p + '" stroke="#c47f1e" stroke-width="5" opacity="0.6"/>';
     });
     SVG.waffleiron = floorStd4({
       d: floorCirc(121, 122, 66),
       c0: '#f7cd63', c1: '#f2b234', c2: '#d99a1e', outline: '#7a5410', shadeC: '#7a5410',
       clipExtra: '',
       inside: grid,
       extra: '<circle cx="121" cy="122" r="66" fill="none" stroke="#5a4632" stroke-width="9"/>' +
         '<path d="M60 66 L34 44 M182 66 L208 44" stroke="#5a4632" stroke-width="10" stroke-linecap="round"/>' +
         '<path d="M76 190 L58 210 M166 190 L184 210" stroke="#5a4632" stroke-width="9" stroke-linecap="round"/>',
       hl: [92, 84, 28, 14, -24, 0.28]
     });
   })();

   // cuttingboard — L397 Smooth Turns (round board, juice groove)
   SVG.cuttingboard = floorStd4({
     d: 'M120 34 Q136 34 138 50 L140 62 Q176 76 176 124 Q176 186 120 186 Q64 186 64 124 Q64 76 100 62 L102 50 Q104 34 120 34 Z',
     c0: '#e3b96e', c1: '#c99a58', c2: '#a97a3e', outline: '#5f3d12', shadeC: '#5f3d12',
     inside: '<path d="M120 84 Q156 96 156 126 Q156 168 120 168 Q84 168 84 126 Q84 96 120 84 Z" fill="none" stroke="#a97a3e" stroke-width="4.5" opacity="0.65"/>',
     extra: '<circle cx="120" cy="50" r="6.5" fill="#f7f1de" stroke="#5f3d12" stroke-width="3.5"/>',
     hl: [92, 96, 26, 14, -24, 0.26]
   });

   // apron — L398 Scattered Streets (bib apron, pocket and ties)
   SVG.apron = floorStd4({
     d: 'M92 62 L148 62 L156 108 L168 196 Q169 208 156 208 L84 208 Q71 208 72 196 L84 108 Z',
     c0: '#7ea6dd', c1: '#5b84c4', c2: '#3f66a3', outline: '#2c4a78', shadeC: '#223a5e',
     inside: '<path d="' + floorRR(96, 148, 48, 38, 8) + '" fill="none" stroke="#2c4a78" stroke-width="4" opacity="0.6"/>',
     extra: '<path d="M98 62 Q120 22 142 62" stroke="#2c4a78" stroke-width="8" fill="none" stroke-linecap="round"/>' +
       '<path d="M84 108 Q52 100 44 122 Q38 140 56 144 M156 108 Q188 100 196 122 Q202 140 184 144" stroke="#3f66a3" stroke-width="8" fill="none" stroke-linecap="round"/>' +
       '<circle cx="120" cy="88" r="7" fill="#f2b234" stroke="#a87414" stroke-width="3"/>',
     hl: [100, 84, 20, 13, -24, 0.26]
   });

   // butterdish — L399 Bonus Breather (butter block under a glass dome)
   SVG.butterdish = floorStd4({
     d: 'M52 168 L188 168 L188 188 Q188 198 176 198 L64 198 Q52 198 52 188 Z',
     c0: '#fdf3d8', c1: '#f2e3c2', c2: '#ddc491', outline: '#a8895a', shadeC: '#a8895a',
     behind: '<path d="M64 168 Q64 84 120 84 Q176 84 176 168" fill="#dff3f9" opacity="0.45"/>',
     inside: '',
     extra: '<path d="' + floorRR(82, 128, 76, 40, 12) + '" fill="#ffd94d" stroke="#d9a41e" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M64 168 Q64 84 120 84 Q176 84 176 168" fill="none" stroke="#9fc6d4" stroke-width="5"/>' +
       '<circle cx="120" cy="76" r="9" fill="#9fc6d4" stroke="#6d9cae" stroke-width="3.5"/>' +
       '<path d="M84 108 Q92 96 104 92" stroke="#ffffff" stroke-width="6" fill="none" opacity="0.7" stroke-linecap="round"/>',
     hl: [84, 176, 30, 8, 0, 0.22]
   });

   // samovar — L400 Old Town Gate (the batch's strongest silhouette: gilded urn)
   SVG.samovar = floorStd4({
     d: floorSmoothClosed([[94, 84], [146, 84], [160, 118], [156, 168], [138, 190], [102, 190], [84, 168], [80, 118]]),
     c0: '#f7cd63', c1: '#eab54e', c2: '#cf9425', outline: '#7a5410', shadeC: '#7a5410',
     inside: '<path d="M84 128 Q120 138 156 128" stroke="#c07f10" stroke-width="5" fill="none" opacity="0.55"/>',
     extra: '<path d="' + floorRR(104, 58, 32, 26, 9) + '" fill="#d99a1e" stroke="#7a5410" stroke-width="4" stroke-linejoin="round"/>' +
       '<path d="M120 58 L120 38" stroke="#7a5410" stroke-width="8" stroke-linecap="round"/>' +
       '<circle cx="120" cy="30" r="8" fill="#b57f36" stroke="#7a5410" stroke-width="3.5"/>' +
       '<path d="M84 108 Q56 112 58 134 Q60 152 80 150 M156 108 Q184 112 182 134 Q180 152 160 150" stroke="#7a5410" stroke-width="8" fill="none" stroke-linecap="round"/>' +
       '<path d="M120 152 L120 168" stroke="#8a5a10" stroke-width="8" stroke-linecap="round"/>' +
       '<path d="M104 168 L136 168" stroke="#8a5a10" stroke-width="7" stroke-linecap="round"/>' +
       '<circle cx="120" cy="178" r="5" fill="#b03a2a"/>' +
       '<path d="M94 190 L88 210 M146 190 L152 210" stroke="#7a5410" stroke-width="8" stroke-linecap="round"/>' +
       '<ellipse cx="120" cy="216" rx="26" ry="6" fill="#c9a44e" opacity="0.8"/>',
     hl: [100, 104, 24, 15, -24, 0.3]
   });

 // ================= UNIQUE BATCH 5 (levels 401-500, new subjects + castle) =================
 // Scripted transform of unique/subjects-batch5.js (helper names renamed
 // to the game's floor-prefixed ones); evaluated strings byte-identical
 // to the canonical art module (equivalence harness in the PR).
 // Batch 5's art module uses the same cuter-pass builder as batch 4 (its
 // std() and ringD() are byte-identical to batch 4's), so its subjects
 // build through the batch-local floorStd5 below, which reproduces those
 // defaults exactly on top of floorStd, plus the shared floorRingD.
 // Batch 5's module adds one helper batches 1-4 did not have, rectRing
 // (a rectangular frame with a true hole), reproduced batch-locally as
 // floorRectRing. Level 500 is the standing castle reservation, drawn
 // fresh in this batch.
   function floorStd5(o){
     const q=Object.assign({},o);
     if(q.hl==null)q.hl=[92,80,48,24,-24,0.26];
     if(q.shadeOp==null)q.shadeOp=0.26;
     return floorStd(q);
   }
   function floorRectRing(x,y,w,h,t){
     return 'M'+x+' '+y+' h'+w+' v'+h+' h'+(-w)+' Z '+
       'M'+(x+t)+' '+(y+t)+' v'+(h-2*t)+' h'+(w-2*t)+' v'+(-(h-2*t))+' Z';
   }

  // ================= BATCH 5 SUBJECTS (cuter pass) =================
  // ---- Market 18-22: picnic & camping stall ----
  // tent — L401 Market Morning (batch opener emblem: plump A-frame tent, flag on top)
  SVG.tent = floorStd5({
    d: 'M120 40 L202 196 Q206 208 192 208 L48 208 Q34 208 38 196 Z',
    c0: '#ffb066', c1: '#ff9440', c2: '#e8731c', outline: '#9c4d0e', shadeC: '#8a4208',
    inside: '<path d="M120 40 L120 208 M62 168 L178 168" stroke="#d97e26" stroke-width="4" opacity="0.45"/>',
    extra: '<path d="M120 96 L156 208 L84 208 Z" fill="#7a4416" stroke="#5f3308" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M120 96 L138 208 L102 208 Z" fill="#96602a" opacity="0.85"/>' +
      '<path d="M120 40 L120 14" stroke="#5f3308" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M120 14 L146 21 L120 30 Z" fill="#e2486b" stroke="#8e2440" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M52 150 L28 196 M188 150 L212 196" stroke="#8a6a42" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="27" cy="199" r="5" fill="#8a6a42"/><circle cx="213" cy="199" r="5" fill="#8a6a42"/>',
    hl: [88, 84, 26, 13, -30, 0.28]
  });

  // cooler — L402 Tour Group (lidded picnic cooler, top handle and latch)
  SVG.cooler = floorStd5({
    d: floorRR(54, 88, 132, 108, 20),
    c0: '#5ec8c0', c1: '#35ada6', c2: '#1f8a86', outline: '#146662', shadeC: '#0f4f4c',
    inside: '<path d="M54 118 L186 118" stroke="#146662" stroke-width="5" opacity="0.5"/>',
    extra: '<path d="' + floorRR(48, 62, 144, 34, 15) + '" fill="#fdf6e0" stroke="#146662" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M92 62 Q120 34 148 62" stroke="#146662" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="' + floorRR(108, 104, 24, 30, 7) + '" fill="#fdf6e0" stroke="#146662" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M66 150 L66 182 M174 150 L174 182" stroke="#146662" stroke-width="5" opacity="0.45" stroke-linecap="round"/>',
    hl: [88, 130, 30, 14, -24, 0.26]
  });

  // picnicblanket — L403 Paint Party (gingham blanket laid diamond-wise, plates on top)
  SVG.picnicblanket = floorStd5({
    d: floorSmoothClosed([[120, 38], [172, 66], [206, 120], [172, 174], [120, 204], [68, 174], [34, 120], [68, 66]]),
    c0: '#fdf6ee', c1: '#fbe9e4', c2: '#f6d3cb', outline: '#b84a5e', shadeC: '#a03c4e',
    inside: '<path d="M52 92 L188 92 M38 120 L202 120 M52 148 L188 148 M92 52 L92 188 M120 40 L120 202 M148 52 L148 188" stroke="#e2486b" stroke-width="7" opacity="0.4"/>' +
      '<path d="M66 66 L174 174 M174 66 L66 174" stroke="#e2486b" stroke-width="3" opacity="0.18"/>',
    extra: '<circle cx="96" cy="104" r="17" fill="#ffffff" stroke="#b9c4c9" stroke-width="4"/><circle cx="96" cy="104" r="9" fill="#eef3f4"/>' +
      '<circle cx="146" cy="140" r="17" fill="#ffffff" stroke="#b9c4c9" stroke-width="4"/><circle cx="146" cy="140" r="9" fill="#eef3f4"/>' +
      '<path d="M84 148 Q96 138 110 146 Q100 158 88 156 Z" fill="#f26d8d" stroke="#a83250" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M132 96 Q144 88 156 94 Q148 106 136 104 Z" fill="#ffd166" stroke="#b57f14" stroke-width="3" stroke-linejoin="round"/>',
    hl: [92, 76, 30, 13, -24, 0.22]
  });

  // backpack — L404 Chain Lane (plump hiking pack, front pocket and bedroll)
  SVG.backpack = floorStd5({
    d: floorSmoothClosed([[84, 58], [156, 58], [172, 96], [170, 188], [152, 204], [88, 204], [70, 188], [68, 96]]),
    c0: '#f78f6b', c1: '#ef6f4c', c2: '#d14e30', outline: '#8e3018', shadeC: '#7c2812',
    inside: '<path d="M70 96 L170 96" stroke="#b8432a" stroke-width="5" opacity="0.55"/>',
    extra: '<path d="' + floorRR(76, 30, 88, 30, 14) + '" fill="#5b84c4" stroke="#2c4a78" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M84 42 L156 42" stroke="#2c4a78" stroke-width="4" opacity="0.5"/>' +
      '<path d="' + floorRR(92, 128, 56, 56, 14) + '" fill="#ffd166" stroke="#b57f14" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M100 146 L140 146" stroke="#b57f14" stroke-width="4" opacity="0.55"/>' +
      '<path d="M70 120 Q48 130 50 156 M170 120 Q192 130 190 156" stroke="#8e3018" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<circle cx="120" cy="76" r="7" fill="#fdf6e0" stroke="#8e3018" stroke-width="3.5"/>',
    hl: [94, 84, 24, 13, -24, 0.26]
  });

  // hammock — L405 Market Rush finale (plump hammock slung between two trees)
  (function () {
    const tree = (x) =>
      '<path d="M' + x + ' 210 L' + x + ' 84" stroke="#7a4a22" stroke-width="15" stroke-linecap="round"/>' +
      '<circle cx="' + x + '" cy="58" r="30" fill="#58b368" stroke="#256b2c" stroke-width="5"/>' +
      '<circle cx="' + (x - 18) + '" cy="76" r="19" fill="#69bd74" stroke="#256b2c" stroke-width="4"/>' +
      '<circle cx="' + (x + 18) + '" cy="76" r="19" fill="#4f9e57" stroke="#256b2c" stroke-width="4"/>';
    SVG.hammock = floorStd5({
      d: 'M44 92 Q120 178 196 92 L196 112 Q120 198 44 112 Z',
      c0: '#ffcf5c', c1: '#ffb52e', c2: '#eda011', outline: '#a87414', shadeC: '#96690e',
      behind: tree(34) + tree(206),
      inside: '<path d="M62 106 Q120 176 178 106 M76 122 Q120 178 164 122" stroke="#e2486b" stroke-width="7" fill="none" opacity="0.55"/>',
      extra: '<path d="M44 92 L34 88 M196 92 L206 88" stroke="#7a4a22" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="' + floorRR(96, 116, 48, 22, 10) + '" fill="#f6f0ff" stroke="#8a76b8" stroke-width="4" stroke-linejoin="round"/>',
      hl: [96, 128, 28, 10, 0, 0.22]
    });
  })();

  // campfire — L421 Market Morning (stone ring, crossed logs, plump friendly flames)
  (function () {
    let stones = '';
    [[62, 192], [88, 200], [116, 203], [144, 200], [170, 192], [52, 176], [182, 176]].forEach(p => {
      stones += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="13" fill="#a8b2b8" stroke="#66727a" stroke-width="4"/>';
    });
    SVG.campfire = floorStd5({
      d: floorSmoothClosed([[120, 36], [142, 74], [158, 108], [150, 148], [120, 160], [90, 148], [82, 108], [98, 74]]),
      c0: '#ffb52e', c1: '#ff8a2a', c2: '#f06818', outline: '#b34a0c', shadeC: '#9c3f08',
      behind: '<path d="M74 176 L166 152 M166 176 L74 152" stroke="#8a5a2a" stroke-width="17" stroke-linecap="round"/>' +
        '<path d="M74 176 L166 152 M166 176 L74 152" stroke="#a8743c" stroke-width="8" stroke-linecap="round"/>',
      inside: '<path d="M120 84 Q134 104 130 128 Q127 144 120 146 Q113 144 110 128 Q106 104 120 84 Z" fill="#ffe9a8" opacity="0.9"/>',
      extra: stones +
        '<circle cx="88" cy="66" r="4" fill="#ffb52e"/><circle cx="156" cy="52" r="3.4" fill="#ffb52e"/><circle cx="168" cy="92" r="3" fill="#ff9440"/>',
      hl: [106, 66, 16, 9, -24, 0.3]
    });
  })();

  // smore — L422 Tour Group (graham crackers, chocolate band, plump marshmallow)
  SVG.smore = floorStd5({
    d: floorSmoothClosed([[76, 88], [164, 88], [176, 118], [164, 146], [76, 146], [64, 118]]),
    c0: '#ffffff', c1: '#fdf6ec', c2: '#f3e3cd', outline: '#c9a876', shadeC: '#b8935c',
    inside: '<ellipse cx="98" cy="104" rx="7" ry="4" fill="#f3e3cd"/><ellipse cx="142" cy="130" rx="7" ry="4" fill="#f3e3cd"/>',
    extra: '<path d="' + floorRR(58, 146, 124, 34, 10) + '" fill="#e8b96e" stroke="#a87414" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(58, 58, 124, 32, 10) + '" fill="#eec27c" stroke="#a87414" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M64 146 L176 146 L176 156 L64 156 Z" fill="#6b4226" stroke="#472a14" stroke-width="3.5"/>' +
      '<circle cx="84" cy="74" r="3" fill="#c99a58"/><circle cx="120" cy="70" r="3" fill="#c99a58"/><circle cx="156" cy="74" r="3" fill="#c99a58"/>' +
      '<circle cx="84" cy="164" r="3" fill="#c99a58"/><circle cx="120" cy="168" r="3" fill="#c99a58"/><circle cx="156" cy="164" r="3" fill="#c99a58"/>',
    hl: [94, 100, 26, 11, -24, 0.3]
  });

  // marshmallowstick — L423 Paint Party (two plump marshmallows on a long stick)
  SVG.marshmallowstick = floorStd5({
    d: floorRR(86, 34, 68, 76, 28),
    c0: '#ffffff', c1: '#fdf6ec', c2: '#f0dfc6', outline: '#c9a876', shadeC: '#b8935c',
    inside: '<ellipse cx="120" cy="52" rx="26" ry="12" fill="#e8b96e" opacity="0.75"/>',
    extra: '<path d="M120 108 L84 226" stroke="#8a5a2a" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="' + floorRR(112, 118, 52, 58, 22) + '" fill="#fdf6ec" stroke="#c9a876" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<ellipse cx="138" cy="132" rx="19" ry="9" fill="#e8b96e" opacity="0.7"/>',
    hl: [104, 56, 18, 10, -24, 0.3]
  });

  // enamelmug — L424 Chain Lane (speckled enamel mug of cocoa, marshmallows on top)
  SVG.enamelmug = floorStd5({
    d: 'M66 84 L174 84 L166 190 Q164 204 150 204 L90 204 Q76 204 74 190 Z',
    c0: '#3f7fbf', c1: '#2f66a3', c2: '#214e80', outline: '#16355c', shadeC: '#122a4a',
    inside: '<circle cx="92" cy="130" r="3" fill="#ffffff" opacity="0.75"/><circle cx="140" cy="150" r="3" fill="#ffffff" opacity="0.75"/><circle cx="112" cy="172" r="2.6" fill="#ffffff" opacity="0.7"/><circle cx="152" cy="118" r="2.6" fill="#ffffff" opacity="0.7"/>',
    extra: '<ellipse cx="120" cy="84" rx="54" ry="13" fill="#6b4226" stroke="#472a14" stroke-width="4"/>' +
      '<circle cx="102" cy="80" r="10" fill="#ffffff" stroke="#e3d3b8" stroke-width="3"/>' +
      '<circle cx="128" cy="76" r="11" fill="#ffffff" stroke="#e3d3b8" stroke-width="3"/>' +
      '<circle cx="146" cy="82" r="8" fill="#ffffff" stroke="#e3d3b8" stroke-width="3"/>' +
      '<path d="M174 104 Q206 110 202 138 Q198 164 170 162" fill="none" stroke="#16355c" stroke-width="11" stroke-linecap="round"/>',
    hl: [94, 122, 22, 12, -24, 0.26]
  });

  // festoonlights — L425 Market Rush finale (strung plump bulbs between two poles)
  (function () {
    const bulb = (cx, cy, r, fill, out) =>
      '<path d="M' + (cx - 6) + ' ' + (cy - r - 8) + ' L' + (cx + 6) + ' ' + (cy - r - 8) + ' L' + (cx + 5) + ' ' + (cy - r + 2) + ' L' + (cx - 5) + ' ' + (cy - r + 2) + ' Z" fill="#5a4632" stroke="' + out + '" stroke-width="2.5"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '" stroke="' + out + '" stroke-width="4"/>' +
      '<ellipse cx="' + (cx - r * 0.35) + '" cy="' + (cy - r * 0.35) + '" rx="' + (r * 0.32) + '" ry="' + (r * 0.2) + '" transform="rotate(-30 ' + (cx - r * 0.35) + ' ' + (cy - r * 0.35) + ')" fill="#ffffff" opacity="0.55"/>';
    SVG.festoonlights = floorStd5({
      d: floorCirc(120, 128, 34),
      c0: '#ffe9a8', c1: '#ffd94d', c2: '#f5b81e', outline: '#b57f14', shadeC: '#a87414',
      behind: '<path d="M30 30 L30 214 M210 30 L210 214" stroke="#7a4a22" stroke-width="11" stroke-linecap="round"/>' +
        '<path d="M30 36 Q120 96 210 36" stroke="#5a4632" stroke-width="5" fill="none"/>' +
        '<path d="M30 40 Q74 118 120 122 Q166 118 210 40" stroke="#5a4632" stroke-width="4" fill="none" opacity="0.0"/>',
      inside: '<ellipse cx="106" cy="112" rx="12" ry="7" transform="rotate(-30 106 112)" fill="#ffffff" opacity="0.65"/>',
      extra: bulb(66, 82, 17, '#f78fb0', '#b84a72') + bulb(174, 82, 17, '#7cc47f', '#256b2c') +
        bulb(92, 104, 15, '#7ec3ee', '#2f66a3') + bulb(148, 104, 15, '#ffb3c8', '#c25e7e'),
      hl: [106, 112, 18, 10, -24, 0.3]
    });
  })();

  // thermos — L441 Market Morning (tall flask with a cup cap)
  SVG.thermos = floorStd5({
    d: floorSmoothClosed([[88, 66], [152, 66], [158, 110], [154, 192], [140, 206], [100, 206], [86, 192], [82, 110]]),
    c0: '#a8c69f', c1: '#84ab74', c2: '#5f8a4e', outline: '#3c5c30', shadeC: '#2f4724',
    inside: '<path d="M84 118 L156 118" stroke="#3c5c30" stroke-width="5" opacity="0.5"/>',
    extra: '<path d="' + floorRR(84, 28, 72, 42, 12) + '" fill="#fdf6e0" stroke="#3c5c30" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M92 148 Q120 138 148 148 L148 158 Q120 148 92 158 Z" fill="#fdf6e0" opacity="0.85"/>' +
      '<circle cx="120" cy="178" r="9" fill="#e2486b" stroke="#8e2440" stroke-width="3.5"/>',
    hl: [100, 92, 20, 12, -24, 0.28]
  });

  // canteen — L442 Tour Group (round strapped canteen with a cap)
  SVG.canteen = floorStd5({
    d: floorSmoothClosed([[120, 52], [168, 76], [182, 124], [164, 172], [120, 188], [76, 172], [58, 124], [72, 76]]),
    c0: '#c9b18a', c1: '#b3986c', c2: '#96794e', outline: '#66502c', shadeC: '#54401f',
    inside: '<path d="M84 92 L156 156 M156 92 L84 156" stroke="#8a6f42" stroke-width="4" opacity="0.4"/>',
    extra: '<path d="' + floorRR(106, 26, 28, 24, 8) + '" fill="#5a4632" stroke="#33241a" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M133 34 Q168 44 178 84" stroke="#66502c" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<path d="M120 84 Q146 120 120 156 Q94 120 120 84 Z" fill="#a8895a" opacity="0.5"/>',
    hl: [94, 88, 24, 13, -24, 0.26]
  });

  // waterjug — L443 Paint Party (big camp jug, cap, handle and spigot)
  SVG.waterjug = floorStd5({
    d: floorSmoothClosed([[88, 62], [152, 62], [170, 104], [166, 178], [148, 200], [92, 200], [74, 178], [70, 104]]),
    c0: '#a8d8f0', c1: '#7ec3ee', c2: '#4f9fd8', outline: '#2b6ea8', shadeC: '#1f5585',
    inside: '<path d="M74 128 Q120 116 166 128 L166 178 Q164 196 148 196 L92 196 Q76 196 74 178 Z" fill="#dff3fd" opacity="0.55"/>',
    extra: '<path d="' + floorRR(102, 34, 36, 26, 9) + '" fill="#e2486b" stroke="#8e2440" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M152 76 Q186 84 184 116" stroke="#2b6ea8" stroke-width="10" fill="none" stroke-linecap="round"/>' +
      '<path d="M88 158 L108 158 L104 176 L92 176 Z" fill="#e2486b" stroke="#8e2440" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="98" cy="186" r="4" fill="#7ec3ee"/>',
    hl: [96, 88, 24, 13, -24, 0.28]
  });

  // trailmix — L444 Chain Lane (jar of trail mix under a screw lid)
  SVG.trailmix = floorStd5({
    d: floorRR(70, 66, 100, 138, 18),
    c0: '#f3e2c2', c1: '#e8d0a4', c2: '#d4b57e', outline: '#96702f', shadeC: '#7c5c24',
    inside: '<ellipse cx="98" cy="112" rx="11" ry="8" fill="#b57f36"/><ellipse cx="132" cy="104" rx="10" ry="7" fill="#8a5a2a"/>' +
      '<ellipse cx="118" cy="130" rx="11" ry="8" fill="#c98d5f"/><ellipse cx="146" cy="128" rx="9" ry="7" fill="#6b4226"/>' +
      '<ellipse cx="94" cy="152" rx="10" ry="7" fill="#8a5a2a"/><ellipse cx="126" cy="156" rx="11" ry="8" fill="#b57f36"/>' +
      '<ellipse cx="148" cy="168" rx="9" ry="6" fill="#c98d5f"/><ellipse cx="106" cy="178" rx="10" ry="7" fill="#6b4226"/>' +
      '<circle cx="140" cy="146" r="5" fill="#a83250"/><circle cx="100" cy="132" r="4.6" fill="#a83250"/><circle cx="122" cy="186" r="4.6" fill="#a83250"/>',
    extra: '<path d="' + floorRR(64, 38, 112, 30, 10) + '" fill="#c0453e" stroke="#7e2a24" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M76 46 L76 60 M96 46 L96 60 M116 46 L116 60 M136 46 L136 60 M156 46 L156 60" stroke="#7e2a24" stroke-width="3.5" opacity="0.6"/>',
    hl: [92, 96, 22, 12, -24, 0.24]
  });

  // picnichamper — L445 Market Rush finale (lidded wicker hamper, split flaps, straps)
  SVG.picnichamper = floorStd5({
    d: floorRR(46, 100, 148, 96, 14),
    c0: '#dcb87e', c1: '#cfa355', c2: '#b8893c', outline: '#7c5c24', shadeC: '#66501e',
    inside: '<path d="M52 128 L188 128 M52 156 L188 156 M52 182 L188 182" stroke="#a87e35" stroke-width="4" opacity="0.55"/>' +
      '<path d="M78 104 L78 192 M120 104 L120 192 M162 104 L162 192" stroke="#a87e35" stroke-width="3.5" opacity="0.4"/>',
    extra: '<path d="' + floorRR(46, 68, 70, 36, 12) + '" fill="#e8c98d" stroke="#7c5c24" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(124, 68, 70, 36, 12) + '" fill="#e8c98d" stroke="#7c5c24" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M96 68 Q120 44 144 68" stroke="#7c5c24" stroke-width="9" fill="none" stroke-linecap="round"/>' +
      '<path d="M84 100 L84 196 M156 100 L156 196" stroke="#6b4226" stroke-width="11" opacity="0.85"/>' +
      '<path d="' + floorRR(76, 138, 16, 20, 4) + '" fill="#c9a44e" stroke="#7c5c24" stroke-width="3"/>' +
      '<path d="' + floorRR(148, 138, 16, 20, 4) + '" fill="#c9a44e" stroke="#7c5c24" stroke-width="3"/>',
    hl: [80, 122, 30, 12, -24, 0.22]
  });

  // campchair — L461 Market Morning (folding camp chair, striped sling seat)
  SVG.campchair = floorStd5({
    d: 'M78 44 L150 44 L158 118 Q159 130 146 130 L84 130 Q71 130 72 118 Z',
    c0: '#f78fb0', c1: '#f26d8d', c2: '#d14e6e', outline: '#8e2440', shadeC: '#7c1d36',
    inside: '<path d="M92 46 L96 128 M114 46 L116 128 M136 46 L134 128" stroke="#ffffff" stroke-width="7" opacity="0.5"/>',
    extra: '<path d="M72 130 L66 196 M158 130 L166 196 M84 132 L168 188 M146 132 L72 188" stroke="#5a4632" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M66 108 L164 108" stroke="#5a4632" stroke-width="8" stroke-linecap="round"/>' +
      '<path d="M60 196 L84 196 M156 196 L180 196" stroke="#5a4632" stroke-width="7" stroke-linecap="round"/>',
    hl: [96, 66, 22, 12, -24, 0.26]
  });

  // sleepingbag — L462 Tour Group (plump quilted sleeping bag with a pillow roll)
  SVG.sleepingbag = floorStd5({
    d: floorRR(74, 52, 92, 156, 42),
    c0: '#b39ddb', c1: '#9575cd', c2: '#7556ad', outline: '#4c3480', shadeC: '#3d2a68',
    inside: '<path d="M78 104 Q120 92 162 104 M78 142 Q120 130 162 142 M78 178 Q120 166 162 178" stroke="#4c3480" stroke-width="5" fill="none" opacity="0.5"/>',
    extra: '<path d="' + floorRR(82, 30, 76, 36, 16) + '" fill="#fdf6e0" stroke="#4c3480" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M166 84 Q182 120 168 158" stroke="#4c3480" stroke-width="5" fill="none" opacity="0.6"/>' +
      '<circle cx="169" cy="104" r="4" fill="#ffd166"/><circle cx="170" cy="126" r="4" fill="#ffd166"/>',
    hl: [96, 84, 22, 13, -24, 0.26]
  });

  // flashlight — L463 Paint Party (chunky torch, lit lens and light cone)
  SVG.flashlight = floorStd5({
    d: 'M92 96 L148 96 L142 196 Q141 208 128 208 L112 208 Q99 208 98 196 Z',
    c0: '#f26d6d', c1: '#e04848', c2: '#c23232', outline: '#7e1f1f', shadeC: '#6b1a1a',
    inside: '<path d="M96 140 L144 140 M97 168 L143 168" stroke="#a02c2c" stroke-width="5" opacity="0.55"/>',
    behind: '<path d="M84 20 L156 20 L148 96 L92 96 Z" fill="#ffe9a8" opacity="0.35"/>',
    extra: '<path d="' + floorRR(82, 58, 76, 40, 12) + '" fill="#5a4632" stroke="#33241a" stroke-width="5" stroke-linejoin="round"/>' +
      '<ellipse cx="120" cy="72" rx="26" ry="11" fill="#ffe9a8" stroke="#d9a41e" stroke-width="4"/>' +
      '<path d="' + floorRR(108, 112, 24, 16, 6) + '" fill="#fdf6e0" stroke="#7e1f1f" stroke-width="3.5" stroke-linejoin="round"/>',
    hl: [106, 116, 16, 10, -24, 0.26]
  });

  // campgrill — L464 Chain Lane (tripod fire grill with a round grate)
  (function () {
    let grid = '';
    for (let i = -2; i <= 2; i++) {
      grid += '<path d="M' + (120 + i * 24 - 34) + ' 96 L' + (120 + i * 24 + 34) + ' 96" stroke="#4a4a52" stroke-width="4" opacity="0.7"/>';
      grid += '<path d="M120 ' + (96 + i * 13) + ' L54 96 M120 ' + (96 + i * 13) + ' L186 96" stroke="#4a4a52" stroke-width="0" fill="none"/>';
    }
    SVG.campgrill = floorStd5({
      d: floorCirc(120, 96, 68),
      c0: '#8a8f98', c1: '#6d7278', c2: '#4f545a', outline: '#33373c', shadeC: '#26292d',
      inside: '<path d="M64 74 L176 118 M64 118 L176 74 M76 58 L164 134 M164 58 L76 134" stroke="#43474d" stroke-width="4.5" opacity="0.65"/>',
      extra: '<path d="M76 146 L56 208 M120 156 L120 212 M164 146 L184 208" stroke="#33373c" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M96 168 Q108 150 120 168 Q132 150 144 168 Q138 186 120 186 Q102 186 96 168 Z" fill="#ff9440" stroke="#b34a0c" stroke-width="4" stroke-linejoin="round"/>' +
        '<circle cx="88" cy="82" r="11" fill="#c96f2e" stroke="#8a4a16" stroke-width="3.5"/>' +
        '<circle cx="150" cy="108" r="11" fill="#c96f2e" stroke="#8a4a16" stroke-width="3.5"/>',
      hl: [92, 70, 26, 12, -24, 0.24]
    });
  })();

  // picnicumbrella — L465 Market Rush finale (tilted picnic umbrella on a spike pole)
  SVG.picnicumbrella = floorStd5({
    d: 'M120 26 Q196 44 210 108 Q176 88 152 106 Q136 88 120 104 Q104 88 88 106 Q64 88 30 108 Q44 44 120 26 Z',
    c0: '#ff8a7a', c1: '#f96a55', c2: '#e04834', outline: '#9c2b1a', shadeC: '#822412',
    inside: '<path d="M120 30 L120 102 M120 30 Q76 52 50 100 M120 30 Q164 52 190 100" stroke="#d14e3a" stroke-width="4.5" fill="none" opacity="0.6"/>',
    extra: '<path d="M120 104 L134 208" stroke="#7a4a22" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M134 208 L128 222 L142 222 Z" fill="#5a4632"/>' +
      '<path d="M52 196 Q120 178 188 196 L188 210 Q120 194 52 210 Z" fill="#5b84c4" stroke="#2c4a78" stroke-width="4" stroke-linejoin="round" opacity="0.9"/>',
    hl: [88, 56, 28, 12, -24, 0.28]
  });

  // frisbee — L481 Market Morning (flying disc in three-quarter view, motion arcs)
  SVG.frisbee = floorStd5({
    d: 'M36 104 Q36 66 120 62 Q204 66 204 104 Q204 140 120 146 Q36 140 36 104 Z',
    c0: '#ff9d5c', c1: '#ff8a3c', c2: '#f06818', outline: '#b34a0c', shadeC: '#9c3f08',
    inside: '<ellipse cx="120" cy="96" rx="58" ry="20" fill="none" stroke="#e8731c" stroke-width="5" opacity="0.6"/>' +
      '<ellipse cx="120" cy="92" rx="30" ry="10" fill="none" stroke="#e8731c" stroke-width="4" opacity="0.5"/>',
    extra: '<path d="M22 132 Q44 148 74 150 M218 76 Q196 62 168 60" stroke="#7ec3ee" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.8"/>',
    hl: [88, 82, 30, 11, -16, 0.3]
  });

  // walkingstick — L482 Tour Group (hiking staff with knob handle and wrist loop)
  SVG.walkingstick = floorStd5({
    d: 'M106 44 L134 44 L130 190 Q129 204 120 204 Q111 204 110 190 Z',
    c0: '#c98d5f', c1: '#b57f36', c2: '#8a5c22', outline: '#5f3d12', shadeC: '#4a2f0c',
    inside: '<path d="M118 84 L126 84 M117 128 L127 128 M118 168 L126 168" stroke="#8a5c22" stroke-width="4" opacity="0.6"/>',
    extra: '<circle cx="120" cy="34" r="17" fill="#a8743c" stroke="#5f3d12" stroke-width="5"/>' +
      '<path d="M136 52 Q172 66 166 100 Q162 122 140 118" fill="none" stroke="#c0453e" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M104 202 L136 202 L133 218 L107 218 Z" fill="#5a4632" stroke="#33241a" stroke-width="3.5" stroke-linejoin="round"/>',
    hl: [114, 80, 9, 22, 0, 0.26]
  });

  // bugspray — L483 Paint Party (capped spray can with a friendly mist puff)
  SVG.bugspray = floorStd5({
    d: floorRR(84, 78, 72, 124, 16),
    c0: '#b5d96e', c1: '#97c24a', c2: '#74a331', outline: '#476b1c', shadeC: '#3a5716',
    inside: '<path d="' + floorRR(94, 116, 52, 52, 10) + '" fill="#fdf6e0" opacity="0.9"/>',
    extra: '<path d="' + floorRR(88, 44, 64, 36, 12) + '" fill="#7ec3ee" stroke="#2b6ea8" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M152 52 Q186 44 196 62" stroke="#b9c4c9" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.85"/>' +
      '<circle cx="202" cy="70" r="4" fill="#b9c4c9"/><circle cx="192" cy="82" r="3" fill="#b9c4c9"/>' +
      '<path d="M106 142 Q120 128 134 142 Q120 154 106 142 Z" fill="#58b368" stroke="#256b2c" stroke-width="3.5" stroke-linejoin="round"/>',
    hl: [100, 100, 20, 12, -24, 0.26]
  });

  // sunscreentube — L484 Chain Lane (squeeze tube standing on its flip cap)
  SVG.sunscreentube = floorStd5({
    d: floorSmoothClosed([[78, 44], [162, 44], [156, 92], [142, 158], [134, 168], [106, 168], [98, 158], [84, 92]]),
    c0: '#ffe9a8', c1: '#ffd94d', c2: '#f5b81e', outline: '#a87414', shadeC: '#96690e',
    inside: '<path d="M84 62 L156 62" stroke="#e8a81c" stroke-width="5" opacity="0.6"/>',
    extra: '<path d="M78 44 L162 44 L162 34 L78 34 Z" fill="#f0a81e" stroke="#a87414" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M86 38 L94 38 M106 38 L114 38 M126 38 L134 38 M146 38 L154 38" stroke="#a87414" stroke-width="3" opacity="0.7"/>' +
      '<path d="' + floorRR(100, 168, 40, 26, 8) + '" fill="#ff8a5c" stroke="#c2531f" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M96 108 Q108 96 120 106 Q132 96 144 108" stroke="#f08a1e" stroke-width="6" fill="none" stroke-linecap="round"/>',
    hl: [100, 84, 20, 12, -24, 0.28]
  });

  // skillet — L485 Market Rush finale (cast-iron skillet with a fried egg)
  SVG.skillet = floorStd5({
    d: floorCirc(112, 122, 78),
    c0: '#6d7278', c1: '#54585e', c2: '#3a3e42', outline: '#22252a', shadeC: '#1a1c1f',
    inside: '<circle cx="112" cy="122" r="62" fill="#2e3236"/>',
    extra: '<path d="M182 106 L226 92 Q236 89 235 100 L232 112 Q231 120 222 120 L186 130 Z" fill="#3a3e42" stroke="#22252a" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="222" cy="104" r="5" fill="#f7f1de" stroke="#22252a" stroke-width="3"/>' +
      '<path d="M78 100 Q96 82 118 92 Q146 84 152 108 Q168 124 150 140 Q156 162 128 162 Q104 176 88 158 Q62 152 68 128 Q58 112 78 100 Z" fill="#ffffff" stroke="#e3d9c8" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="112" cy="124" r="21" fill="#ffb52e" stroke="#e8930c" stroke-width="4"/>' +
      '<ellipse cx="104" cy="116" rx="7" ry="4" fill="#ffe9a8"/>',
    hl: [76, 76, 22, 11, -24, 0.22]
  });

  // ---- Splitworks 18-22: construction & roadworks ----
  // bulldozer — L406 Split Cars (plump dozer, front blade, tracks)
  SVG.bulldozer = floorStd5({
    d: 'M84 84 L176 84 L186 108 L186 168 L74 168 L74 108 Z',
    c0: '#ffd94d', c1: '#f5b81e', c2: '#e8930c', outline: '#8a5c08', shadeC: '#75500a',
    inside: '<path d="M84 120 L186 120" stroke="#d99a1e" stroke-width="5" opacity="0.55"/>',
    extra: '<path d="' + floorRR(104, 36, 62, 50, 10) + '" fill="#ffe9a8" stroke="#8a5c08" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(112, 44, 46, 34, 7) + '" fill="#a8d8f0" stroke="#8a5c08" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M74 108 L34 96 L30 172 Q30 182 42 182 L74 182 Z" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(66, 168, 128, 40, 19) + '" fill="#5a4632" stroke="#33241a" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="92" cy="188" r="11" fill="#8a7a63" stroke="#33241a" stroke-width="3.5"/><circle cx="130" cy="188" r="11" fill="#8a7a63" stroke="#33241a" stroke-width="3.5"/><circle cx="168" cy="188" r="11" fill="#8a7a63" stroke="#33241a" stroke-width="3.5"/>' +
      '<path d="M186 92 L198 92 L198 118" stroke="#8a5c08" stroke-width="8" fill="none" stroke-linecap="round"/>',
    hl: [104, 96, 26, 12, -24, 0.26]
  });

  // dumptruck — L407 Locked Split (ribbed tipping bed, cab, three wheels)
  (function () {
    const wheel = (cx) => '<circle cx="' + cx + '" cy="192" r="19" fill="#3a3e42" stroke="#22252a" stroke-width="5"/><circle cx="' + cx + '" cy="192" r="8" fill="#b9c4c9"/>';
    SVG.dumptruck = floorStd5({
      d: 'M26 76 L142 76 L150 148 L26 148 Z',
      c0: '#7ec3ee', c1: '#4f9fd8', c2: '#2f7fc4', outline: '#1f5585', shadeC: '#1a4870',
      inside: '<path d="M48 80 L52 144 M80 80 L84 144 M112 80 L116 144" stroke="#2b6ea8" stroke-width="6" opacity="0.55"/>',
      extra: '<path d="M150 104 L186 104 Q200 104 206 120 L214 142 Q216 148 208 148 L150 148 Z" fill="#ffb52e" stroke="#b57f14" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M158 110 L182 110 Q192 110 196 122 L200 134 L158 134 Z" fill="#a8d8f0" stroke="#b57f14" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M26 148 L214 148 L214 164 L26 164 Z" fill="#5a4632" stroke="#33241a" stroke-width="4"/>' +
        wheel(58) + wheel(96) + wheel(182) +
        '<path d="M34 76 Q88 52 134 76" fill="#96794e" stroke="#66502c" stroke-width="4" stroke-linejoin="round"/>',
      hl: [58, 92, 26, 11, -24, 0.24]
    });
  })();

  // scaffold — L408 Split Shift (two-level scaffold bay, planks and braces)
  (function () {
    const tube = '#8296a3', out = '#46545f';
    const post = (x) => '<path d="' + floorRR(x, 30, 15, 168, 7) + '" fill="' + tube + '" stroke="' + out + '" stroke-width="4" stroke-linejoin="round"/>';
    SVG.scaffold = floorStd5({
      d: floorRR(24, 108, 192, 20, 9),
      c0: '#dcb87e', c1: '#cfa355', c2: '#b8893c', outline: '#7c5c24', shadeC: '#66501e',
      inside: '<path d="M36 118 L204 118" stroke="#a87e35" stroke-width="4" opacity="0.55"/>',
      behind: post(38) + post(188),
      extra: post(38) + post(188) +
        '<path d="' + floorRR(24, 34, 192, 18, 8) + '" fill="#dcb87e" stroke="#7c5c24" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<path d="M46 52 L194 108 M194 52 L46 108" stroke="' + out + '" stroke-width="6" opacity="0.75"/>' +
        '<path d="M46 128 L194 184 M194 128 L46 184" stroke="' + out + '" stroke-width="6" opacity="0.75"/>' +
        '<path d="' + floorRR(24, 178, 192, 18, 8) + '" fill="#cfa355" stroke="#7c5c24" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<circle cx="46" cy="206" r="10" fill="#3a3e42" stroke="#22252a" stroke-width="3.5"/><circle cx="196" cy="206" r="10" fill="#3a3e42" stroke="#22252a" stroke-width="3.5"/>' +
        '<path d="' + floorRR(96, 66, 40, 34, 6) + '" fill="#c0453e" stroke="#7e2a24" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M104 66 L104 56 M128 66 L128 56" stroke="#7e2a24" stroke-width="5" stroke-linecap="round"/>',
      hl: [70, 114, 26, 7, 0, 0.2]
    });
  })();

  // roadsign — L409 Limo Parade (blank amber diamond sign on a post, no words)
  SVG.roadsign = floorStd5({
    d: floorSmoothClosed([[120, 22], [152, 54], [184, 86], [152, 118], [120, 150], [88, 118], [56, 86], [88, 54]]),
    c0: '#ffcf5c', c1: '#ffb52e', c2: '#eda011', outline: '#8a5c08', shadeC: '#75500a',
    inside: '<path d="' + floorSmoothClosed([[120, 38], [144, 62], [168, 86], [144, 110], [120, 134], [96, 110], [72, 86], [96, 62]]) + '" fill="none" stroke="#d99a1e" stroke-width="5"/>',
    extra: '<path d="M120 150 L120 216" stroke="#66727a" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M96 216 L144 216" stroke="#66727a" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="120" cy="86" r="6" fill="#8a5c08"/>',
    hl: [98, 58, 20, 11, -24, 0.3]
  });

  // mixertruck — L410 Splitworks Gate (truck with a big striped rotating drum)
  (function () {
    const wheel = (cx) => '<circle cx="' + cx + '" cy="194" r="18" fill="#3a3e42" stroke="#22252a" stroke-width="5"/><circle cx="' + cx + '" cy="194" r="7.5" fill="#b9c4c9"/>';
    SVG.mixertruck = floorStd5({
      d: floorSmoothClosed([[62, 62], [118, 48], [152, 74], [150, 122], [116, 148], [64, 140], [44, 112], [46, 80]]),
      c0: '#f6f0ff', c1: '#e3d9f7', c2: '#c3b2e8', outline: '#5e4b9e', shadeC: '#4c3480',
      inside: '<path d="M58 78 Q104 60 148 84 M52 108 Q102 92 150 106" stroke="#e2486b" stroke-width="13" fill="none" opacity="0.75"/>',
      extra: '<path d="M150 118 L196 118 Q208 118 212 132 L216 150 Q217 158 208 158 L148 158 Z" fill="#ffb52e" stroke="#b57f14" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M158 124 L186 124 Q196 124 199 136 L201 146 L158 146 Z" fill="#a8d8f0" stroke="#b57f14" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M40 158 L216 158 L216 172 L40 172 Z" fill="#5a4632" stroke="#33241a" stroke-width="4"/>' +
        wheel(72) + wheel(112) + wheel(184) +
        '<path d="M150 96 L168 74" stroke="#5e4b9e" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M44 128 L26 148" stroke="#5e4b9e" stroke-width="8" stroke-linecap="round"/>',
      hl: [78, 76, 26, 13, -24, 0.26]
    });
  })();

  // frontloader — L426 Split Cars (loader tractor, raised front bucket)
  (function () {
    const wheel = (cx, r) => '<circle cx="' + cx + '" cy="' + (204 - r) + '" r="' + r + '" fill="#3a3e42" stroke="#22252a" stroke-width="5"/><circle cx="' + cx + '" cy="' + (204 - r) + '" r="' + (r * 0.42) + '" fill="#b9c4c9"/>';
    SVG.frontloader = floorStd5({
      d: 'M96 92 L188 92 L196 118 L196 168 L88 168 L88 118 Z',
      c0: '#ffb52e', c1: '#f59d1a', c2: '#dd8308', outline: '#8a5c08', shadeC: '#75500a',
      inside: '<path d="M96 128 L196 128" stroke="#d99a1e" stroke-width="5" opacity="0.5"/>',
      extra: '<path d="' + floorRR(116, 40, 58, 54, 10) + '" fill="#ffcf5c" stroke="#8a5c08" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="' + floorRR(124, 48, 42, 36, 7) + '" fill="#a8d8f0" stroke="#8a5c08" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M96 104 L44 74 M92 128 L40 108" stroke="#8a5c08" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M18 52 L58 58 L52 96 Q51 106 40 105 L24 102 Q14 100 15 88 Z" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
        wheel(178, 24) + wheel(112, 17) +
        '<path d="M188 66 L200 66 L200 96" stroke="#8a5c08" stroke-width="8" fill="none" stroke-linecap="round"/>',
      hl: [118, 104, 24, 12, -24, 0.26]
    });
  })();

  // backhoe — L427 Locked Split (two-ended machine: loader front, digger back)
  (function () {
    const wheel = (cx, r) => '<circle cx="' + cx + '" cy="' + (206 - r) + '" r="' + r + '" fill="#3a3e42" stroke="#22252a" stroke-width="5"/><circle cx="' + cx + '" cy="' + (206 - r) + '" r="' + (r * 0.42) + '" fill="#b9c4c9"/>';
    SVG.backhoe = floorStd5({
      d: 'M84 96 L164 96 L172 122 L172 166 L76 166 L76 122 Z',
      c0: '#ffcf5c', c1: '#ffb52e', c2: '#eda011', outline: '#8a5c08', shadeC: '#75500a',
      inside: '',
      extra: '<path d="' + floorRR(100, 46, 54, 52, 10) + '" fill="#ffe9a8" stroke="#8a5c08" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="' + floorRR(108, 54, 38, 34, 7) + '" fill="#a8d8f0" stroke="#8a5c08" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M84 116 L40 96 M80 142 L36 132" stroke="#8a5c08" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M14 78 L46 84 L40 118 Q39 128 28 126 L18 122 Q9 119 11 106 Z" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M168 108 L204 84 L216 108 L196 122 L206 152" stroke="#8a5c08" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M192 148 L222 148 L218 172 Q217 180 208 179 L198 177 Q190 175 191 165 Z" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
        wheel(146, 22) + wheel(94, 16),
      hl: [104, 108, 22, 11, -24, 0.26]
    });
  })();

  // skipbin — L428 Split Shift (open site skip with plank ends peeking out)
  SVG.skipbin = floorStd5({
    d: 'M28 92 L212 92 L188 192 Q186 204 172 204 L68 204 Q54 204 52 192 Z',
    c0: '#f28c5c', c1: '#ef7434', c2: '#d95a1c', outline: '#96400e', shadeC: '#7c3408',
    inside: '<path d="M40 128 L200 128 M48 162 L192 162" stroke="#c4531a" stroke-width="6" opacity="0.55"/>',
    behind: '<path d="M58 94 L44 52 M96 92 L96 44 M140 92 L152 50 M182 94 L196 58" stroke="#b57f36" stroke-width="11" stroke-linecap="round"/>',
    extra: '<path d="' + floorRR(22, 80, 196, 22, 10) + '" fill="#ffab73" stroke="#96400e" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M28 108 L12 96 M212 108 L228 96" stroke="#96400e" stroke-width="7" stroke-linecap="round"/>',
    hl: [70, 140, 30, 13, -24, 0.24]
  });

  // surveytripod — L429 Limo Parade (survey instrument on a splayed tripod)
  SVG.surveytripod = floorStd5({
    d: floorRR(84, 44, 72, 56, 14),
    c0: '#ffb52e', c1: '#f59d1a', c2: '#dd8308', outline: '#8a5c08', shadeC: '#75500a',
    inside: '',
    extra: '<circle cx="104" cy="72" r="14" fill="#3a6ea8" stroke="#8a5c08" stroke-width="4.5"/><circle cx="104" cy="72" r="6" fill="#a8d8f0"/>' +
      '<path d="' + floorRR(128, 58, 20, 28, 6) + '" fill="#ffcf5c" stroke="#8a5c08" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M120 100 L120 116" stroke="#8a5c08" stroke-width="9"/>' +
      '<path d="M120 114 L66 210 M120 114 L120 214 M120 114 L174 210" stroke="#66727a" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M104 128 L84 168 M136 128 L156 168" stroke="#8a8f98" stroke-width="6" stroke-linecap="round" opacity="0.8"/>',
    hl: [100, 56, 18, 9, -24, 0.26]
  });

  // roadroller — L430 Splitworks Gate (one wide front drum, cab and rear wheels)
  (function () {
    const wheel = (cx) => '<circle cx="' + cx + '" cy="188" r="17" fill="#3a3e42" stroke="#22252a" stroke-width="5"/><circle cx="' + cx + '" cy="188" r="7" fill="#b9c4c9"/>';
    SVG.roadroller = floorStd5({
      d: floorRR(26, 96, 92, 96, 26),
      c0: '#b9c4c9', c1: '#96a3ab', c2: '#748089', outline: '#46545f', shadeC: '#38434b',
      inside: '<path d="M44 108 L44 180 M100 108 L100 180" stroke="#748089" stroke-width="5" opacity="0.6"/>',
      extra: '<path d="M118 116 L150 116 L150 168 L118 168 Z" fill="#e04848" stroke="#7e1f1f" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="' + floorRR(140, 52, 56, 62, 10) + '" fill="#f26d6d" stroke="#7e1f1f" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="' + floorRR(148, 60, 40, 36, 7) + '" fill="#a8d8f0" stroke="#7e1f1f" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M140 40 L196 40" stroke="#7e1f1f" stroke-width="8" stroke-linecap="round"/>' +
        wheel(158) + wheel(190) +
        '<circle cx="72" cy="144" r="15" fill="#d5dde1" opacity="0.55"/>',
      hl: [52, 116, 20, 20, 0, 0.24]
    });
  })();

  // jackhammer — L446 Split Cars (chunky paving breaker, dust puffs at the point)
  SVG.jackhammer = floorStd5({
    d: 'M96 66 L144 66 L150 130 L132 158 L108 158 L90 130 Z',
    c0: '#ffcf5c', c1: '#ffb52e', c2: '#eda011', outline: '#8a5c08', shadeC: '#75500a',
    inside: '<path d="M98 100 L142 100" stroke="#d99a1e" stroke-width="5" opacity="0.55"/>',
    extra: '<path d="M96 66 Q72 44 52 58 M144 66 Q168 44 188 58" stroke="#46545f" stroke-width="11" fill="none" stroke-linecap="round"/>' +
      '<circle cx="50" cy="60" r="9" fill="#5a4632"/><circle cx="190" cy="60" r="9" fill="#5a4632"/>' +
      '<path d="M120 158 L120 196" stroke="#66727a" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M108 196 L132 196 L120 216 Z" fill="#46545f" stroke="#33373c" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="88" cy="206" r="8" fill="#d5c9ae" opacity="0.8"/><circle cx="152" cy="206" r="8" fill="#d5c9ae" opacity="0.8"/><circle cx="120" cy="214" r="6" fill="#d5c9ae" opacity="0.7"/>',
    hl: [108, 84, 18, 11, -24, 0.28]
  });

  // piledriver — L447 Locked Split (mast frame with a plump hammer weight and pile)
  (function () {
    const rail = (x) => '<path d="' + floorRR(x, 26, 14, 168, 6) + '" fill="#8296a3" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>';
    SVG.piledriver = floorStd5({
      d: floorRR(94, 74, 52, 58, 10),
      c0: '#f26d6d', c1: '#e04848', c2: '#c23232', outline: '#7e1f1f', shadeC: '#6b1a1a',
      inside: '<path d="M102 96 L138 96" stroke="#a02c2c" stroke-width="5" opacity="0.6"/>',
      behind: rail(52) + rail(174) +
        '<path d="M52 40 L188 40 M59 120 L181 120" stroke="#46545f" stroke-width="8" stroke-linecap="round"/>',
      extra: '<path d="M59 26 L181 26" stroke="#46545f" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M112 132 L112 210 M128 132 L128 210" stroke="#b57f36" stroke-width="8"/>' +
        '<path d="M88 210 L152 210" stroke="#66727a" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M120 74 L120 52" stroke="#33373c" stroke-width="6"/>',
      hl: [108, 88, 16, 10, -24, 0.26]
    });
  })();

  // sitehoist — L448 Split Shift (caged cabin riding a lattice mast)
  (function () {
    let lattice = '';
    for (let y = 44; y <= 176; y += 22) lattice += '<path d="M186 ' + y + ' L214 ' + (y + 22) + ' M214 ' + y + ' L186 ' + (y + 22) + '" stroke="#46545f" stroke-width="4.5"/>';
    SVG.sitehoist = floorStd5({
      d: floorRR(48, 92, 108, 84, 12),
      c0: '#ffd94d', c1: '#f5b81e', c2: '#e8930c', outline: '#8a5c08', shadeC: '#75500a',
      inside: '<path d="M66 106 L66 162 M88 106 L88 162 M110 106 L110 162 M132 106 L132 162" stroke="#8a5c08" stroke-width="6" opacity="0.65"/>',
      behind: '<path d="' + floorRR(182, 30, 36, 176, 8) + '" fill="#96a3ab" stroke="#46545f" stroke-width="4.5" stroke-linejoin="round"/>' + lattice,
      extra: '<path d="M60 92 L60 62 L186 62" stroke="#46545f" stroke-width="8" fill="none" stroke-linecap="round"/>' +
        '<path d="M40 196 L164 196" stroke="#66727a" stroke-width="9" stroke-linecap="round"/>' +
        '<circle cx="196" cy="52" r="6" fill="#e2486b" stroke="#8e2440" stroke-width="3"/>',
      hl: [72, 108, 22, 12, -24, 0.26]
    });
  })();

  // measurewheel — L449 Limo Parade (single survey wheel, long handle, counter box)
  SVG.measurewheel = floorStd5({
    d: floorRingD(88, 158, 46, 30),
    c0: '#ff9d5c', c1: '#ff8a3c', c2: '#f06818', outline: '#9c4d0e', shadeC: '#822f08',
    inside: '',
    extra: '<circle cx="88" cy="158" r="9" fill="#5a4632" stroke="#33241a" stroke-width="3.5"/>' +
      '<path d="M88 158 L168 52" stroke="#46545f" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="' + floorRR(146, 34, 42, 30, 8) + '" fill="#fdf6e0" stroke="#46545f" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="160" cy="49" r="4.5" fill="#e2486b"/><circle cx="174" cy="49" r="4.5" fill="#7ec3ee"/>' +
      '<path d="M168 52 L188 38" stroke="#33373c" stroke-width="8" stroke-linecap="round"/>',
    hl: [72, 138, 14, 9, -24, 0.26]
  });

  // cherrypicker — L450 Splitworks Gate (truck with an articulated boom and bucket)
  (function () {
    const wheel = (cx) => '<circle cx="' + cx + '" cy="196" r="17" fill="#3a3e42" stroke="#22252a" stroke-width="5"/><circle cx="' + cx + '" cy="196" r="7" fill="#b9c4c9"/>';
    SVG.cherrypicker = floorStd5({
      d: 'M30 148 L168 148 L168 178 L30 178 Z',
      c0: '#7ec3ee', c1: '#4f9fd8', c2: '#2f7fc4', outline: '#1f5585', shadeC: '#1a4870',
      inside: '<path d="M44 162 L154 162" stroke="#2b6ea8" stroke-width="5" opacity="0.5"/>',
      extra: '<path d="M168 132 L196 132 Q206 132 209 144 L211 156 Q212 162 204 162 L168 162 Z" fill="#fdf6e0" stroke="#1f5585" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<path d="M174 137 L192 137 Q199 137 201 145 L202 152 L174 152 Z" fill="#a8d8f0" stroke="#1f5585" stroke-width="3.5" stroke-linejoin="round"/>' +
        wheel(58) + wheel(140) +
        '<path d="M64 148 L96 92 L150 74" stroke="#f5b81e" stroke-width="13" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="96" cy="92" r="9" fill="#8a5c08"/>' +
        '<path d="M150 74 L172 82" stroke="#f5b81e" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M158 78 L158 52 L196 52 L196 82 L186 82 L186 64 L168 64 L168 82 L158 82 Z" fill="#ff8a3c" stroke="#b34a0c" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<path d="M48 178 L36 204 M152 178 L164 204" stroke="#46545f" stroke-width="8" stroke-linecap="round"/>',
      hl: [60, 156, 24, 8, 0, 0.22]
    });
  })();

  // scissorlift — L466 Split Cars (platform basket on an X scissor stack)
  SVG.scissorlift = floorStd5({
    d: floorRR(52, 36, 136, 40, 10),
    c0: '#ffb52e', c1: '#f59d1a', c2: '#dd8308', outline: '#8a5c08', shadeC: '#75500a',
    inside: '<path d="M66 50 L66 72 M92 50 L92 72 M118 50 L118 72 M144 50 L144 72 M170 50 L170 72" stroke="#8a5c08" stroke-width="5" opacity="0.6"/>',
    extra: '<path d="M52 36 L188 36" stroke="#8a5c08" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M76 84 L164 138 M164 84 L76 138" stroke="#c0453e" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M76 122 L164 162 M164 122 L76 162" stroke="#c0453e" stroke-width="11" stroke-linecap="round" opacity="0.9"/>' +
      '<circle cx="120" cy="111" r="7" fill="#5a4632"/><circle cx="120" cy="142" r="7" fill="#5a4632"/>' +
      '<path d="' + floorRR(58, 162, 124, 26, 9) + '" fill="#5a6b75" stroke="#33373c" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="80" cy="196" r="13" fill="#3a3e42" stroke="#22252a" stroke-width="4"/><circle cx="160" cy="196" r="13" fill="#3a3e42" stroke="#22252a" stroke-width="4"/>',
    hl: [76, 48, 24, 9, 0, 0.24]
  });

  // roadgrader — L467 Locked Split (long frame, mid blade, cab at the back)
  (function () {
    const wheel = (cx, r) => '<circle cx="' + cx + '" cy="' + (202 - r) + '" r="' + r + '" fill="#3a3e42" stroke="#22252a" stroke-width="5"/><circle cx="' + cx + '" cy="' + (202 - r) + '" r="' + (r * 0.42) + '" fill="#b9c4c9"/>';
    SVG.roadgrader = floorStd5({
      d: 'M138 92 L196 92 L202 118 L202 158 L132 158 L132 118 Z',
      c0: '#ffcf5c', c1: '#ffb52e', c2: '#eda011', outline: '#8a5c08', shadeC: '#75500a',
      inside: '',
      extra: '<path d="' + floorRR(146, 44, 50, 50, 10) + '" fill="#ffe9a8" stroke="#8a5c08" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="' + floorRR(154, 52, 34, 32, 7) + '" fill="#a8d8f0" stroke="#8a5c08" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M140 108 L44 138" stroke="#8a5c08" stroke-width="11" stroke-linecap="round"/>' +
        '<path d="M96 122 L86 158" stroke="#8a5c08" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M70 150 Q92 142 104 154 L100 172 Q84 178 70 168 Z" fill="#8296a3" stroke="#46545f" stroke-width="5" stroke-linejoin="round"/>' +
        wheel(178, 21) + wheel(150, 21) + wheel(38, 15) +
        '<path d="M196 66 L206 66 L206 92" stroke="#8a5c08" stroke-width="7" fill="none" stroke-linecap="round"/>',
      hl: [152, 104, 20, 11, -24, 0.26]
    });
  })();

  // girderclamp — L468 Split Shift (plump C beam-clamp with a screw pad)
  SVG.girderclamp = floorStd5({
    d: 'M168 52 Q196 88 184 128 Q174 168 128 182 Q84 194 56 162 Q30 132 44 88 Q54 54 92 42 L100 68 Q74 78 68 100 Q62 128 80 148 Q98 166 126 158 Q152 150 158 122 L128 122 Q112 122 112 106 L112 84 Q112 68 128 68 L156 68 Z',
    c0: '#96a3ab', c1: '#748089', c2: '#59636b', outline: '#33373c', shadeC: '#26292d',
    inside: '',
    extra: '<path d="M128 84 L128 106" stroke="#33373c" stroke-width="7"/>' +
      '<path d="' + floorRR(112, 118, 32, 16, 6) + '" fill="#5a4632" stroke="#33241a" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M156 40 L188 40" stroke="#33373c" stroke-width="9" stroke-linecap="round"/>' +
      '<circle cx="196" cy="40" r="8" fill="#5a4632" stroke="#33241a" stroke-width="3.5"/>',
    hl: [66, 66, 20, 12, -30, 0.26]
  });

  // plumbbob — L469 Limo Parade (brass plumb bob on its string, chalk reel above)
  SVG.plumbbob = floorStd5({
    d: floorSmoothClosed([[120, 92], [142, 122], [140, 156], [120, 196], [100, 156], [98, 122]]),
    c0: '#f7cd63', c1: '#eab54e', c2: '#cf9425', outline: '#7a5410', shadeC: '#7a5410',
    inside: '<path d="M100 132 L140 132" stroke="#c07f10" stroke-width="5" opacity="0.6"/>',
    extra: '<path d="M120 92 L120 56" stroke="#5a4632" stroke-width="5"/>' +
      '<path d="' + floorRR(92, 22, 56, 36, 12) + '" fill="#c0453e" stroke="#7e2a24" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="120" cy="40" r="8" fill="#fdf6e0" stroke="#7e2a24" stroke-width="3.5"/>' +
      '<circle cx="120" cy="84" r="7" fill="#b57f36" stroke="#7a5410" stroke-width="3.5"/>',
    hl: [108, 118, 13, 16, 0, 0.3]
  });

  // cementsilo — L470 Splitworks Gate (tall silo, cone roof, cone hopper on legs)
  SVG.cementsilo = floorStd5({
    d: 'M76 66 L164 66 L164 138 L138 176 L102 176 L76 138 Z',
    c0: '#d5dde1', c1: '#b9c4c9', c2: '#96a3ab', outline: '#5a6b75', shadeC: '#46545f',
    inside: '<path d="M76 96 L164 96 M76 124 L164 124" stroke="#96a3ab" stroke-width="5" opacity="0.65"/>',
    extra: '<path d="M64 68 Q120 16 176 68 Z" fill="#e04848" stroke="#7e1f1f" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="120" cy="22" r="7" fill="#7e1f1f"/>' +
      '<path d="M110 176 L110 190 L130 190 L130 176" fill="#748089" stroke="#46545f" stroke-width="4"/>' +
      '<path d="M84 168 L72 214 M156 168 L168 214" stroke="#5a6b75" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M66 214 L174 214" stroke="#5a6b75" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M170 76 L170 168 M162 88 L178 88 M162 108 L178 108 M162 128 L178 128 M162 148 L178 148" stroke="#748089" stroke-width="4.5"/>',
    hl: [96, 86, 20, 14, -24, 0.26]
  });

  // tarkettle — L486 Split Cars (wheeled tar vat with a chimney)
  (function () {
    const wheel = (cx) => '<circle cx="' + cx + '" cy="190" r="16" fill="#3a3e42" stroke="#22252a" stroke-width="5"/><circle cx="' + cx + '" cy="190" r="6.5" fill="#b9c4c9"/>';
    SVG.tarkettle = floorStd5({
      d: floorRR(44, 88, 152, 84, 24),
      c0: '#6d7278', c1: '#54585e', c2: '#3a3e42', outline: '#22252a', shadeC: '#14161a',
      inside: '<ellipse cx="120" cy="106" rx="62" ry="13" fill="#26262b"/>' +
        '<ellipse cx="98" cy="102" rx="20" ry="5" fill="#4a4a55" opacity="0.8"/>',
      extra: '<path d="' + floorRR(146, 44, 26, 46, 8) + '" fill="#54585e" stroke="#22252a" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M138 44 L180 44 L180 56 L138 56 Z" fill="#3a3e42" stroke="#22252a" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M60 66 Q120 48 172 64" stroke="#22252a" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        wheel(76) + wheel(164) +
        '<path d="M44 150 L20 172" stroke="#22252a" stroke-width="9" stroke-linecap="round"/>',
      hl: [76, 128, 26, 12, -24, 0.22]
    });
  })();

  // curbform — L487 Locked Split (curved steel curb form, two stakes, fresh concrete)
  // (attempt 2: attempt 1's polar band rendered as a floating sliver; this is a
  // plain Cartesian crescent — a smile of steel with stakes and a concrete pour)
  SVG.curbform = floorStd5({
    d: floorSmoothClosed([[30, 96], [66, 124], [120, 136], [174, 124], [210, 96], [202, 78], [168, 104], [120, 114], [72, 104], [38, 78]]),
    c0: '#b9c4c9', c1: '#96a3ab', c2: '#748089', outline: '#46545f', shadeC: '#38434b',
    inside: '<path d="M52 96 Q120 124 188 96" stroke="#748089" stroke-width="4" fill="none" opacity="0.6"/>',
    behind: '<path d="M34 138 Q120 172 206 138 L206 158 Q120 194 34 158 Z" fill="#ddd6c2" stroke="#a39a80" stroke-width="4" stroke-linejoin="round"/>',
    extra: '<path d="' + floorRR(56, 44, 13, 96, 6) + '" fill="#8a5a2a" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(171, 44, 13, 96, 6) + '" fill="#8a5a2a" stroke="#5f3d12" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M48 44 L77 44 M163 44 L192 44" stroke="#5a4632" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="96" cy="112" r="4" fill="#46545f"/><circle cx="144" cy="112" r="4" fill="#46545f"/>',
    hl: [76, 96, 24, 9, -12, 0.24]
  });

  // drainagegrate — L488 Split Shift (ground grate in a frame, slot holes)
  (function () {
    let slots = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const x = 66 + c * 30 + r * 6, y = 78 + r * 34;
      slots += '<path d="' + floorRR(x, y, 20, 22, 9) + '" fill="#2e3236"/>';
    }
    SVG.drainagegrate = floorStd5({
      d: floorSmoothClosed([[52, 52], [196, 66], [188, 178], [44, 164]]),
      c0: '#96a3ab', c1: '#748089', c2: '#59636b', outline: '#33373c', shadeC: '#26292d',
      inside: slots + '<path d="M60 62 L188 74 M56 156 L184 168" stroke="#59636b" stroke-width="5" opacity="0.7"/>',
      extra: '',
      hl: [84, 76, 26, 11, -18, 0.24]
    });
  })();

  // wheelstop — L489 Limo Parade (concrete parking stop with striped ends)
  SVG.wheelstop = floorStd5({
    d: 'M40 128 L200 128 L208 168 Q209 180 196 180 L44 180 Q31 180 32 168 Z',
    c0: '#d5d0c2', c1: '#c2bba6', c2: '#a39a80', outline: '#6e6650', shadeC: '#5c543f',
    inside: '<path d="M40 140 L200 140" stroke="#a39a80" stroke-width="5" opacity="0.7"/>',
    extra: '<path d="M44 132 L68 132 L64 176 L40 176 Z" fill="#f5b81e" opacity="0.85"/>' +
      '<path d="M172 132 L196 132 L200 176 L176 176 Z" fill="#f5b81e" opacity="0.85"/>' +
      '<circle cx="92" cy="156" r="5" fill="#6e6650"/><circle cx="148" cy="156" r="5" fill="#6e6650"/>' +
      '<path d="M24 196 L216 196" stroke="#8a8266" stroke-width="6" stroke-linecap="round" opacity="0.7"/>',
    hl: [76, 140, 26, 8, 0, 0.24]
  });

  // sitecabin — L490 Splitworks Gate (portable site cabin on skids)
  SVG.sitecabin = floorStd5({
    d: floorRR(36, 62, 168, 122, 10),
    c0: '#fdf6e0', c1: '#f2e3c2', c2: '#ddc491', outline: '#8a7648', shadeC: '#6e5c36',
    inside: '<path d="M36 96 L204 96 M36 150 L204 150" stroke="#d9c491" stroke-width="5" opacity="0.6"/>',
    extra: '<path d="M28 62 L212 62 L204 44 L36 44 Z" fill="#c0453e" stroke="#7e2a24" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(56, 108, 40, 56, 6) + '" fill="#7ec3ee" stroke="#8a7648" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M76 108 L76 164 M56 136 L96 136" stroke="#8a7648" stroke-width="3.5"/>' +
      '<path d="' + floorRR(140, 104, 44, 80, 6) + '" fill="#b57f36" stroke="#7c4f16" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<circle cx="176" cy="146" r="4" fill="#5a4632"/>' +
      '<path d="M132 184 L192 184 L192 196 L132 196 Z" fill="#96a3ab" stroke="#5a6b75" stroke-width="4"/>' +
      '<path d="M44 196 L196 196" stroke="#5a4632" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="' + floorRR(104, 66, 32, 22, 5) + '" fill="#e8f4fa" stroke="#8a7648" stroke-width="4" stroke-linejoin="round"/>',
    hl: [70, 76, 26, 10, -18, 0.24]
  });

  // ---- Ferry Pier 18-22: beach & tide pools ----
  // beachball — L411 Ferry Dock (big beach ball, curved colour panels)
  SVG.beachball = floorStd5({
    d: floorCirc(120, 122, 84),
    c0: '#fdf6e0', c1: '#f7ecd2', c2: '#ecdcae', outline: '#a8895a', shadeC: '#8a6f42',
    inside: '<path d="M120 38 Q84 84 88 122 Q84 160 120 206 Q100 122 120 38 Z" fill="#f26d6d" opacity="0.9"/>' +
      '<path d="M120 38 Q156 84 152 122 Q156 160 120 206 Q140 122 120 38 Z" fill="#4f9fd8" opacity="0.9"/>' +
      '<path d="M44 84 Q120 116 196 84 Q188 108 176 118 Q120 92 64 118 Q52 108 44 84 Z" fill="#ffd94d" opacity="0.9"/>',
    extra: '<circle cx="120" cy="40" r="10" fill="#ffffff" stroke="#a8895a" stroke-width="4"/>',
    hl: [84, 74, 26, 14, -24, 0.3]
  });

  // sunglasses — L412 Mystery Pier (round shades, twin ring lenses)
  SVG.sunglasses = floorStd5({
    d: floorRingD(82, 118, 42, 31) + ' ' + floorRingD(158, 118, 42, 31),
    c0: '#7ec3ee', c1: '#4f9fd8', c2: '#2f7fc4', outline: '#173f63', shadeC: '#1a4870',
    inside: '',
    extra: '<path d="M112 104 Q120 96 128 104" stroke="#173f63" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<path d="M44 96 L22 74 M196 96 L218 74" stroke="#173f63" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M62 100 L92 132 M146 100 L176 132" stroke="#ffffff" stroke-width="7" opacity="0.4" stroke-linecap="round"/>' +
      '<path d="M40 118 A42 42 0 0 1 124 118" fill="none" stroke="#e2486b" stroke-width="7" opacity="0.9"/>' +
      '<path d="M116 118 A42 42 0 0 1 200 118" fill="none" stroke="#e2486b" stroke-width="7" opacity="0.9"/>',
    hl: [70, 96, 13, 8, -24, 0.3]
  });

  // sunhat — L413 Tandem Pier (wide-brim sun hat with a ribbon band)
  SVG.sunhat = floorStd5({
    d: 'M78 108 Q78 52 120 52 Q162 52 162 108 Z',
    c0: '#f7e3ac', c1: '#eecf8d', c2: '#e0b95e', outline: '#96702f', shadeC: '#7c5c24',
    inside: '',
    behind: '<ellipse cx="120" cy="116" rx="98" ry="30" fill="#f2d894" stroke="#96702f" stroke-width="5"/>',
    extra: '<path d="M76 100 Q120 116 164 100 L166 114 Q120 130 74 114 Z" fill="#e2486b" stroke="#8e2440" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M164 104 Q186 96 192 108 Q186 120 166 116 Z" fill="#f26d8d" stroke="#8e2440" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<ellipse cx="120" cy="118" rx="98" ry="30" fill="none" stroke="#d9b96a" stroke-width="3" opacity="0.6"/>',
    hl: [100, 70, 20, 11, -24, 0.3]
  });

  // beachtowel — L414 Heavy Haul (wavy striped towel with fringe)
  (function () {
    let fringe = '';
    for (let x = 52; x <= 188; x += 12) fringe += '<path d="M' + x + ' 182 L' + x + ' 198" stroke="#2b6ea8" stroke-width="5" stroke-linecap="round"/>';
    SVG.beachtowel = floorStd5({
      d: floorSmoothClosed([[56, 52], [184, 44], [196, 108], [188, 178], [56, 186], [44, 112]]),
      c0: '#a8d8f0', c1: '#7ec3ee', c2: '#4f9fd8', outline: '#2b6ea8', shadeC: '#1f5585',
      inside: '<path d="M50 84 Q120 70 192 78 M48 118 Q120 104 194 112 M50 150 Q120 138 190 146" stroke="#ffffff" stroke-width="11" fill="none" opacity="0.65"/>',
      extra: fringe,
      hl: [84, 70, 28, 11, -14, 0.26]
    });
  })();

  // lifeguardchair — L415 Pier Finale (tall chair, steps, backrest sign disc)
  (function () {
    const leg = (x0, x1) => '<path d="M' + x0 + ' 118 L' + x1 + ' 208" stroke="#b57f36" stroke-width="11" stroke-linecap="round"/>';
    SVG.lifeguardchair = floorStd5({
      d: 'M76 36 L164 36 L164 112 L76 112 Z',
      c0: '#fdf6e0', c1: '#f2e3c2', c2: '#ddc491', outline: '#8a6f42', shadeC: '#6e5a30',
      inside: '<path d="M88 52 L88 96 M110 52 L110 96 M132 52 L132 96 M152 52 L152 96" stroke="#d9c491" stroke-width="6" opacity="0.7"/>',
      behind: leg(84, 66) + leg(156, 174) +
        '<path d="M74 152 L166 152 M68 182 L172 182" stroke="#b57f36" stroke-width="9" stroke-linecap="round"/>',
      extra: '<path d="' + floorRR(64, 106, 112, 18, 8) + '" fill="#c0453e" stroke="#7e2a24" stroke-width="5" stroke-linejoin="round"/>' +
        '<circle cx="120" cy="74" r="17" fill="#e2486b" stroke="#8e2440" stroke-width="4.5"/>' +
        '<path d="M120 62 L120 86 M108 74 L132 74" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M84 132 L60 132 M156 132 L180 132" stroke="#b57f36" stroke-width="8" stroke-linecap="round"/>',
      hl: [94, 52, 22, 10, -18, 0.26]
    });
  })();

  // coral — L431 Ferry Dock (plump branching coral with polyp dots)
  (function () {
    const branch = (d, w) => '<path d="' + d + '" stroke="#e86a92" stroke-width="' + w + '" fill="none" stroke-linecap="round"/>';
    SVG.coral = floorStd5({
      d: floorSmoothClosed([[92, 208], [88, 150], [66, 118], [72, 84], [96, 96], [104, 58], [120, 88], [138, 48], [152, 84], [174, 70], [176, 112], [156, 142], [150, 208]]),
      c0: '#ffb3c8', c1: '#f78fb0', c2: '#e86a92', outline: '#b84a72', shadeC: '#9c3a5e',
      inside: '<circle cx="100" cy="120" r="4" fill="#ffd9e4"/><circle cx="130" cy="100" r="4" fill="#ffd9e4"/><circle cx="150" cy="140" r="4" fill="#ffd9e4"/><circle cx="112" cy="168" r="4" fill="#ffd9e4"/><circle cx="140" cy="180" r="3.4" fill="#ffd9e4"/>',
      extra: branch('M96 130 Q84 108 74 96', 9) + branch('M138 120 Q156 100 168 96', 9) +
        '<path d="M84 210 L156 210" stroke="#b84a72" stroke-width="8" stroke-linecap="round"/>',
      hl: [102, 130, 20, 14, -24, 0.26]
    });
  })();

  // anemone — L432 Mystery Pier (plump tentacle crown on a soft mound)
  (function () {
    let tents = '';
    const tips = [[64, 96], [82, 70], [106, 56], [134, 56], [158, 70], [176, 96], [70, 122], [170, 122]];
    for (const t of tips) {
      tents += '<path d="M120 128 Q' + ((120 + t[0]) / 2 + (t[0] < 120 ? -8 : 8)) + ' ' + ((128 + t[1]) / 2) + ' ' + t[0] + ' ' + t[1] + '" stroke="#c39bd3" stroke-width="17" fill="none" stroke-linecap="round"/>' +
        '<circle cx="' + t[0] + '" cy="' + t[1] + '" r="10" fill="#e3d0f2" stroke="#7d4f96" stroke-width="3.5"/>';
    }
    SVG.anemone = floorStd5({
      d: floorSmoothClosed([[76, 206], [74, 150], [96, 128], [144, 128], [166, 150], [164, 206]]),
      c0: '#b39ddb', c1: '#9575cd', c2: '#7556ad', outline: '#4c3480', shadeC: '#3d2a68',
      inside: '<ellipse cx="120" cy="140" rx="20" ry="9" fill="#e3d0f2" opacity="0.8"/>',
      behind: tents,
      extra: '',
      hl: [98, 162, 22, 12, -24, 0.26]
    });
  })();

  // clownfish — L433 Tandem Pier (plump clownfish, two white bands, friendly eye)
  SVG.clownfish = floorStd5({
    d: floorSmoothClosed([[52, 120], [76, 78], [128, 62], [172, 82], [186, 120], [172, 158], [128, 178], [76, 162]]),
    c0: '#ffb066', c1: '#ff8a3c', c2: '#f06818', outline: '#9c4d0e', shadeC: '#822f08',
    inside: '<path d="M104 66 Q92 120 104 174" stroke="#ffffff" stroke-width="17" fill="none" opacity="0.95"/>' +
      '<path d="M150 74 Q140 120 150 166" stroke="#ffffff" stroke-width="12" fill="none" opacity="0.95"/>' +
      '<path d="M104 66 Q92 120 104 174 M150 74 Q140 120 150 166" stroke="#9c4d0e" stroke-width="3" fill="none" opacity="0.35"/>',
    extra: '<path d="M54 120 L28 92 Q20 120 28 148 Z" fill="#ff8a3c" stroke="#9c4d0e" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M112 64 Q126 40 148 46 Q138 64 124 68 Z" fill="#ff9d5c" stroke="#9c4d0e" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="82" cy="106" r="7" fill="#26262b"/><circle cx="84" cy="103" r="2.4" fill="#ffffff"/>' +
      '<path d="M66 128 Q74 134 84 132" stroke="#9c4d0e" stroke-width="4" fill="none" stroke-linecap="round"/>',
    hl: [110, 84, 26, 12, -24, 0.3]
  });

  // sponge — L434 Heavy Haul (plump sea sponge with pores and tube openings)
  SVG.sponge = floorStd5({
    d: floorSmoothClosed([[70, 200], [58, 130], [72, 74], [104, 48], [142, 52], [168, 84], [176, 140], [166, 200]]),
    c0: '#ffe066', c1: '#ffd93c', c2: '#f0b81e', outline: '#a87414', shadeC: '#96690e',
    inside: '<circle cx="94" cy="104" r="7" fill="#d99a1e" opacity="0.7"/><circle cx="136" cy="88" r="5.4" fill="#d99a1e" opacity="0.7"/><circle cx="148" cy="136" r="7" fill="#d99a1e" opacity="0.7"/><circle cx="102" cy="156" r="5.4" fill="#d99a1e" opacity="0.7"/><circle cx="126" cy="178" r="4.6" fill="#d99a1e" opacity="0.65"/><circle cx="82" cy="140" r="4.2" fill="#d99a1e" opacity="0.6"/>',
    extra: '<ellipse cx="100" cy="52" rx="13" ry="8" fill="#c98f14" stroke="#a87414" stroke-width="3.5"/>' +
      '<ellipse cx="146" cy="62" rx="10" ry="6.5" fill="#c98f14" stroke="#a87414" stroke-width="3.5"/>',
    hl: [92, 92, 24, 14, -24, 0.28]
  });

  // mantaray — L435 Pier Finale (wide wings from above, horns, whip tail, kind eyes)
  SVG.mantaray = floorStd5({
    d: floorSmoothClosed([[120, 52], [168, 66], [216, 108], [222, 128], [168, 138], [140, 168], [120, 176], [100, 168], [72, 138], [18, 128], [24, 108], [72, 66]]),
    c0: '#7d94a8', c1: '#5f7a90', c2: '#42596c', outline: '#2b3d4d', shadeC: '#22303c',
    inside: '<circle cx="86" cy="100" r="5" fill="#dfe9f0" opacity="0.5"/><circle cx="150" cy="92" r="4.2" fill="#dfe9f0" opacity="0.5"/><circle cx="168" cy="118" r="3.6" fill="#dfe9f0" opacity="0.45"/><circle cx="66" cy="120" r="3.6" fill="#dfe9f0" opacity="0.45"/>',
    extra: '<path d="M104 54 Q96 34 82 32 M136 54 Q144 34 158 32" stroke="#2b3d4d" stroke-width="8" fill="none" stroke-linecap="round"/>' +
      '<path d="M120 176 Q132 206 112 224" stroke="#2b3d4d" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<circle cx="104" cy="76" r="5.4" fill="#1d2833"/><circle cx="136" cy="76" r="5.4" fill="#1d2833"/>' +
      '<path d="M110 92 Q120 98 130 92" stroke="#1d2833" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    hl: [88, 84, 28, 12, -24, 0.26]
  });

  // clam — L451 Ferry Dock (open clam, ridged shells, soft inner glow, no pearl)
  SVG.clam = floorStd5({
    d: 'M48 168 Q44 108 92 88 L148 88 Q196 108 192 168 Q196 196 160 200 L80 200 Q44 196 48 168 Z',
    c0: '#cbb8dd', c1: '#b39ddb', c2: '#9575cd', outline: '#5e4390', shadeC: '#4c3480',
    inside: '<path d="M76 188 Q84 128 106 102 M120 196 L120 98 M164 188 Q156 128 134 102" stroke="#8a6bb8" stroke-width="5" fill="none" opacity="0.6"/>' +
      '<ellipse cx="120" cy="168" rx="40" ry="18" fill="#f6e8f7" opacity="0.75"/>',
    extra: '<path d="M58 92 Q120 22 182 92 Q148 66 120 68 Q92 66 58 92 Z" fill="#d9c8ec" stroke="#5e4390" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M84 62 Q120 34 156 62" stroke="#8a6bb8" stroke-width="4" fill="none" opacity="0.6"/>',
    hl: [88, 130, 26, 13, -24, 0.26]
  });

  // scallop — L452 Mystery Pier (fan shell with ridges and hinge ears)
  (function () {
    let ridges = '';
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.26;
      const x = 120 + 62 * Math.cos(a), y = 128 + 62 * Math.sin(a);
      ridges += '<path d="M120 168 L' + x.toFixed(0) + ' ' + y.toFixed(0) + '" stroke="#d98a68" stroke-width="5" opacity="0.6"/>';
    }
    SVG.scallop = floorStd5({
      d: 'M120 172 Q56 158 48 104 Q44 56 92 44 Q120 36 148 44 Q196 56 192 104 Q184 158 120 172 Z',
      c0: '#ffb59d', c1: '#ff9d78', c2: '#f2814f', outline: '#b3502a', shadeC: '#96400e',
      inside: ridges,
      extra: '<path d="M84 168 L64 190 Q60 198 70 198 L96 196 Z" fill="#f2814f" stroke="#b3502a" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M156 168 L176 190 Q180 198 170 198 L144 196 Z" fill="#f2814f" stroke="#b3502a" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="' + floorRR(102, 168, 36, 18, 8) + '" fill="#e8734a" stroke="#b3502a" stroke-width="4" stroke-linejoin="round"/>',
      hl: [92, 76, 26, 13, -24, 0.28]
    });
  })();

  // oyster — L453 Tandem Pier (rough half-open oyster, layered rims, no pearl)
  SVG.oyster = floorStd5({
    d: floorSmoothClosed([[58, 150], [52, 104], [76, 66], [118, 52], [162, 62], [186, 96], [184, 146], [158, 182], [104, 192], [70, 178]]),
    c0: '#b8b0c4', c1: '#9d92b0', c2: '#7e7394', outline: '#554c66', shadeC: '#453e54',
    inside: '<path d="' + floorSmoothClosed([[76, 142], [74, 106], [94, 78], [120, 70], [150, 78], [166, 106], [162, 142], [140, 166], [102, 170], [82, 160]]) + '" fill="#e9e2f2" opacity="0.8"/>' +
      '<path d="' + floorSmoothClosed([[92, 138], [94, 112], [110, 94], [128, 90], [146, 100], [150, 124], [140, 146], [116, 152], [98, 148]]) + '" fill="#f7f0e6" opacity="0.9"/>',
    extra: '<path d="M64 168 Q120 190 178 166" stroke="#554c66" stroke-width="6" fill="none" opacity="0.6"/>',
    hl: [92, 92, 24, 12, -24, 0.26]
  });

  // mussel — L454 Heavy Haul (fan of three glossy mussel shells)
  (function () {
    const shell = (cx, cy, ang, len, wid, fill, out) =>
      '<path d="M0 ' + (-len) + ' Q' + wid + ' ' + (-len * 0.4) + ' ' + (wid * 0.55) + ' ' + (len * 0.25) + ' Q0 ' + (len * 0.5) + ' ' + (-wid * 0.55) + ' ' + (len * 0.25) + ' Q' + (-wid) + ' ' + (-len * 0.4) + ' 0 ' + (-len) + ' Z" transform="translate(' + cx + ' ' + cy + ') rotate(' + ang + ')" fill="' + fill + '" stroke="' + out + '" stroke-width="4.5" stroke-linejoin="round"/>';
    SVG.mussel = floorStd5({
      d: floorSmoothClosed([[96, 190], [88, 140], [104, 108], [136, 108], [152, 140], [144, 190]]),
      c0: '#4a6b8a', c1: '#38536e', c2: '#273c50', outline: '#182836', shadeC: '#101c26',
      inside: '<path d="M104 128 Q120 118 136 128" stroke="#7ea6c9" stroke-width="4" fill="none" opacity="0.6"/>',
      behind: shell(86, 158, -32, 74, 27, '#42596c', '#182836') + shell(154, 158, 32, 74, 27, '#42596c', '#182836'),
      extra: shell(120, 168, 0, 92, 32, '#5f7a90', '#182836') +
        '<path d="M104 196 Q120 186 136 196" stroke="#8a6f42" stroke-width="5" fill="none" stroke-linecap="round"/>',
      hl: [106, 128, 13, 18, 0, 0.3]
    });
  })();

  // swordfish — L455 Pier Finale (long flat bill, big dorsal, friendly eye)
  SVG.swordfish = floorStd5({
    d: floorSmoothClosed([[86, 104], [128, 78], [176, 88], [196, 112], [176, 148], [128, 162], [88, 140]]),
    c0: '#7ea6c9', c1: '#5b84c4', c2: '#3f66a3', outline: '#274a7c', shadeC: '#1f3a63',
    inside: '<path d="M96 138 Q140 150 182 122 Q170 156 128 162 Q100 156 96 138 Z" fill="#e8f1fa" opacity="0.75"/>',
    extra: '<path d="M86 110 L14 118 Q8 120 14 124 L86 128 Z" fill="#a8c4de" stroke="#274a7c" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M124 80 Q132 44 158 38 Q156 68 142 84 Z" fill="#5b84c4" stroke="#274a7c" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M188 96 L210 66 Q216 96 210 128 L188 142 Q198 118 188 96 Z" fill="#5b84c4" stroke="#274a7c" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M118 158 Q124 178 142 182 Q136 162 128 154 Z" fill="#5b84c4" stroke="#274a7c" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="102" cy="106" r="6.4" fill="#1d2c42"/><circle cx="104" cy="103" r="2.2" fill="#ffffff"/>' +
      '<path d="M84 124 Q92 130 100 128" stroke="#274a7c" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    hl: [120, 94, 26, 10, -18, 0.28]
  });

  // tidepool — L471 Ferry Dock (rock ring pool, ripples and pebbles)
  SVG.tidepool = floorStd5({
    d: floorRingD(120, 122, 88, 58),
    c0: '#a39a8d', c1: '#8a7f70', c2: '#6e6355', outline: '#4c4438', shadeC: '#3d372d',
    inside: '',
    extra: '<ellipse cx="120" cy="122" rx="57" ry="57" fill="#7ec3ee"/>' +
      '<ellipse cx="120" cy="122" rx="57" ry="57" fill="none" stroke="#4f9fd8" stroke-width="4"/>' +
      '<path d="M88 106 Q104 96 120 106 M96 140 Q114 130 132 140 M118 92 Q132 84 146 92" stroke="#dff3fd" stroke-width="5" fill="none" opacity="0.85" stroke-linecap="round"/>' +
      '<circle cx="98" cy="126" r="7" fill="#f78fb0" stroke="#b84a72" stroke-width="3"/>' +
      '<circle cx="146" cy="118" r="5.4" fill="#ffd166" stroke="#b57f14" stroke-width="3"/>' +
      '<path d="M128 148 Q140 138 152 148 Q140 156 128 148 Z" fill="#58b368" stroke="#256b2c" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="52" cy="80" r="10" fill="#8a7f70" stroke="#4c4438" stroke-width="3.5"/><circle cx="192" cy="168" r="12" fill="#8a7f70" stroke="#4c4438" stroke-width="3.5"/>',
    hl: [76, 62, 20, 10, -24, 0.24]
  });

  // shrimp — L472 Mystery Pier (curled shrimp, segment bands, long antennae)
  (function () {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI * (0.75 - 1.5 * i / 12); pts.push(floorPolar(120, 118, 74, a)); }
    for (let i = 12; i >= 0; i--) { const a = Math.PI * (0.75 - 1.5 * i / 12); pts.push(floorPolar(120, 118, 40, a)); }
    let bands = '';
    for (let i = 1; i <= 4; i++) {
      const a = Math.PI * (0.75 - 1.5 * i / 6.5);
      const p0 = floorPolar(120, 118, 42, a), p1 = floorPolar(120, 118, 72, a);
      bands += '<path d="M' + p0[0].toFixed(0) + ' ' + p0[1].toFixed(0) + ' L' + p1[0].toFixed(0) + ' ' + p1[1].toFixed(0) + '" stroke="#d95a1c" stroke-width="5" opacity="0.55"/>';
    }
    SVG.shrimp = floorStd5({
      d: floorSmoothClosed(pts),
      c0: '#ffb59d', c1: '#ff8a5c', c2: '#f06818', outline: '#b34a0c', shadeC: '#96400e',
      inside: bands,
      extra: '<path d="M52 78 Q20 40 8 44 Q30 66 40 96 Z" fill="#ff9d78" stroke="#b34a0c" stroke-width="4" stroke-linejoin="round"/>' +
        '<path d="M58 66 Q40 22 18 12 M66 60 Q58 14 40 2" stroke="#e8734a" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
        '<circle cx="62" cy="88" r="6.4" fill="#26262b"/><circle cx="64" cy="85" r="2.2" fill="#ffffff"/>' +
        '<path d="M96 178 Q100 196 92 206 M116 182 Q122 198 116 208 M136 176 Q144 190 140 202" stroke="#e8734a" stroke-width="5" fill="none" stroke-linecap="round"/>',
      hl: [140, 70, 20, 11, -24, 0.28]
    });
  })();

  // angelfish — L473 Tandem Pier (round disc fish, dark bands, flowing fins)
  SVG.angelfish = floorStd5({
    d: floorSmoothClosed([[120, 52], [158, 74], [170, 118], [152, 162], [120, 178], [88, 162], [70, 118], [82, 74]]),
    c0: '#ffe066', c1: '#ffd93c', c2: '#f0b81e', outline: '#a87414', shadeC: '#96690e',
    inside: '<path d="M104 56 Q94 118 104 174" stroke="#3a3e42" stroke-width="13" fill="none" opacity="0.8"/>' +
      '<path d="M138 60 Q148 118 136 172" stroke="#3a3e42" stroke-width="10" fill="none" opacity="0.8"/>',
    extra: '<path d="M96 56 Q104 22 138 16 Q132 44 118 56 Z" fill="#ffd93c" stroke="#a87414" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M92 168 Q92 204 118 216 M140 170 Q146 202 128 218" stroke="#e8a81c" stroke-width="6" fill="none" stroke-linecap="round"/>' +
      '<path d="M70 108 L44 92 Q38 118 46 140 L72 132 Z" fill="#ffd93c" stroke="#a87414" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="140" cy="100" r="6.6" fill="#26262b"/><circle cx="142" cy="97" r="2.2" fill="#ffffff"/>' +
      '<path d="M156 122 Q150 130 142 130" stroke="#a87414" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
    hl: [96, 76, 22, 12, -24, 0.28]
  });

  // poolnet — L474 Heavy Haul (small round hand net on a pole)
  SVG.poolnet = floorStd5({
    d: floorCirc(96, 92, 56),
    c0: '#dff3fd', c1: '#bde2f7', c2: '#93ccef', outline: '#2b6ea8', shadeC: '#1f5585', shadeOp: 0.14,
    inside: '<path d="M52 62 L140 122 M52 122 L140 62 M66 48 L126 136 M126 48 L66 136 M96 36 L96 148 M40 92 L152 92" stroke="#7ab5dd" stroke-width="3.5" opacity="0.8"/>',
    extra: '<circle cx="96" cy="92" r="56" fill="none" stroke="#b57f36" stroke-width="9"/>' +
      '<path d="M140 132 L204 204" stroke="#b57f36" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M196 196 L212 212" stroke="#7c4f16" stroke-width="13" stroke-linecap="round"/>',
    hl: [72, 62, 22, 11, -24, 0.3]
  });

  // sanddollar — L475 Pier Finale (flat disc with a five-petal flower)
  (function () {
    let petals = '';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
      const x = 120 + 30 * Math.cos(a), y = 122 + 30 * Math.sin(a);
      petals += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="11" ry="19" transform="rotate(' + ((a * 180 / Math.PI) + 90) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + ')" fill="none" stroke="#b3a284" stroke-width="4.5"/>';
    }
    SVG.sanddollar = floorStd5({
      d: floorCirc(120, 122, 80),
      c0: '#fdfaf2', c1: '#f3ecd9', c2: '#e2d5b3', outline: '#a8946e', shadeC: '#8a7648',
      inside: petals + '<circle cx="120" cy="122" r="7" fill="none" stroke="#b3a284" stroke-width="4"/>' +
        '<circle cx="76" cy="84" r="2.6" fill="#c9b98f"/><circle cx="168" cy="96" r="2.6" fill="#c9b98f"/><circle cx="98" cy="168" r="2.6" fill="#c9b98f"/><circle cx="150" cy="162" r="2.2" fill="#c9b98f"/>',
      extra: '',
      hl: [88, 76, 28, 13, -24, 0.3]
    });
  })();

  // driftwood — L491 Ferry Dock (weathered bent log with grain and a stub)
  SVG.driftwood = floorStd5({
    d: floorSmoothClosed([[36, 148], [52, 108], [104, 84], [168, 76], [204, 92], [200, 118], [150, 128], [96, 140], [58, 162]]),
    c0: '#cbb99e', c1: '#b3a284', c2: '#96835f', outline: '#665739', shadeC: '#54452c',
    inside: '<path d="M52 132 Q110 106 186 102 M66 148 Q118 126 176 120" stroke="#96835f" stroke-width="4.5" fill="none" opacity="0.65"/>',
    extra: '<path d="M128 82 L142 48 Q144 40 152 44 L162 50 Q168 54 162 62 L146 84 Z" fill="#b3a284" stroke="#665739" stroke-width="4" stroke-linejoin="round"/>' +
      '<ellipse cx="42" cy="128" rx="11" ry="19" transform="rotate(24 42 128)" fill="#e2d5b3" stroke="#665739" stroke-width="4"/>' +
      '<ellipse cx="42" cy="128" rx="5" ry="9" transform="rotate(24 42 128)" fill="none" stroke="#96835f" stroke-width="3"/>',
    hl: [90, 96, 26, 10, -16, 0.26]
  });

  // beachspade — L492 Mystery Pier (chunky spade with a D-grip)
  SVG.beachspade = floorStd5({
    d: 'M84 108 L156 108 L150 168 Q146 204 120 208 Q94 204 90 168 Z',
    c0: '#ffcf5c', c1: '#ffb52e', c2: '#eda011', outline: '#a87414', shadeC: '#96690e',
    inside: '<path d="M104 122 L102 178 M136 122 L138 178" stroke="#e8a81c" stroke-width="4.5" opacity="0.55"/>',
    extra: '<path d="M120 108 L120 66" stroke="#c0453e" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M96 34 L144 34 L144 52 Q144 66 130 66 L110 66 Q96 66 96 52 Z" fill="none" stroke="#c0453e" stroke-width="10" stroke-linejoin="round"/>' +
      '<path d="M84 108 L156 108 L156 94 L84 94 Z" fill="#e2486b" stroke="#8e2440" stroke-width="4" stroke-linejoin="round"/>',
    hl: [102, 128, 18, 12, -24, 0.28]
  });

  // sandpail — L493 Tandem Pier (plain pail, smooth sand dome, NO turrets by the castle ban)
  SVG.sandpail = floorStd5({
    d: 'M64 96 L176 96 L166 190 Q164 204 150 204 L90 204 Q76 204 74 190 Z',
    c0: '#7ec3ee', c1: '#4f9fd8', c2: '#2f7fc4', outline: '#1f5585', shadeC: '#1a4870',
    inside: '<path d="M70 140 L170 140" stroke="#2b6ea8" stroke-width="5" opacity="0.5"/>',
    extra: '<path d="M64 96 Q120 40 176 96 Z" fill="#f2d894" stroke="#c9a44e" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(58, 88, 124, 18, 9) + '" fill="#e2486b" stroke="#8e2440" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M66 92 Q120 30 174 92" stroke="#8e2440" stroke-width="7" fill="none" stroke-linecap="round"/>',
    hl: [92, 124, 24, 13, -24, 0.26]
  });

  // swimring — L494 Heavy Haul (striped ring floatie)
  (function () {
    let bands = '';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const p0 = floorPolar(120, 122, 37, a), p1 = floorPolar(120, 122, 79, a);
      bands += '<path d="M' + p0[0].toFixed(0) + ' ' + p0[1].toFixed(0) + ' L' + p1[0].toFixed(0) + ' ' + p1[1].toFixed(0) + '" stroke="#e2486b" stroke-width="17" opacity="0.85"/>';
    }
    SVG.swimring = floorStd5({
      d: floorRingD(120, 122, 80, 36),
      c0: '#ffffff', c1: '#fdf6ec', c2: '#f0dfc6', outline: '#b8935c', shadeC: '#a8895a',
      inside: bands,
      extra: '',
      hl: [84, 66, 20, 10, -30, 0.3]
    });
  })();

  // snorkelmask — L495 Pier Finale (wide dive mask with a curving snorkel)
  SVG.snorkelmask = floorStd5({
    d: floorSmoothClosed([[52, 84], [188, 84], [196, 118], [178, 158], [138, 168], [120, 152], [102, 168], [62, 158], [44, 118]]),
    c0: '#5ec8c0', c1: '#35ada6', c2: '#1f8a86', outline: '#146662', shadeC: '#0f4f4c',
    inside: '<path d="' + floorSmoothClosed([[66, 96], [174, 96], [180, 116], [164, 144], [134, 150], [120, 136], [106, 150], [76, 144], [60, 116]]) + '" fill="#bde8f7" opacity="0.95"/>' +
      '<path d="M84 104 L128 140 M108 98 L152 134" stroke="#ffffff" stroke-width="8" opacity="0.55" stroke-linecap="round"/>',
    extra: '<path d="M188 92 Q214 88 212 58 L212 40" stroke="#f26d8d" stroke-width="12" fill="none" stroke-linecap="round"/>' +
      '<path d="' + floorRR(200, 24, 24, 20, 7) + '" fill="#e2486b" stroke="#8e2440" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M52 100 L28 92 M188 100 L204 96" stroke="#146662" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M212 108 Q226 130 214 150" stroke="#f26d8d" stroke-width="9" fill="none" stroke-linecap="round"/>',
    hl: [86, 96, 26, 11, -24, 0.28]
  });

  // ---- Old Town 18-22: parlour & music room ----
  // uprightpiano — L416 Lost & Found (parlour upright, keys strip, blank music sheet)
  (function () {
    let keys = '';
    for (let x = 66; x <= 162; x += 12) keys += '<path d="M' + x + ' 138 L' + x + ' 152" stroke="#33373c" stroke-width="5"/>';
    SVG.uprightpiano = floorStd5({
      d: floorRR(48, 40, 144, 164, 10),
      c0: '#9a6a42', c1: '#7c4f16', c2: '#5f3a0e', outline: '#3d2408', shadeC: '#2e1c05',
      inside: '<path d="M48 84 L192 84" stroke="#5f3a0e" stroke-width="5" opacity="0.7"/>',
      extra: '<path d="' + floorRR(88, 52, 64, 30, 4) + '" fill="#fdfaf2" stroke="#3d2408" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M96 62 L144 62 M96 70 L144 70" stroke="#b9c4c9" stroke-width="2.5"/>' +
        '<path d="' + floorRR(56, 128, 128, 28, 5) + '" fill="#fdfaf2" stroke="#3d2408" stroke-width="4" stroke-linejoin="round"/>' + keys +
        '<path d="M56 168 L184 168" stroke="#3d2408" stroke-width="5" opacity="0.7"/>' +
        '<circle cx="92" cy="186" r="6" fill="#c9a44e" stroke="#3d2408" stroke-width="3"/><circle cx="148" cy="186" r="6" fill="#c9a44e" stroke="#3d2408" stroke-width="3"/>' +
        '<path d="M64 196 L64 210 M176 196 L176 210" stroke="#3d2408" stroke-width="8" stroke-linecap="round"/>',
      hl: [76, 62, 26, 11, -18, 0.22]
    });
  })();

  // musicbox — L417 Smooth Turns (open music box, heart finial on a stem)
  SVG.musicbox = floorStd5({
    d: floorRR(52, 118, 136, 76, 12),
    c0: '#c98d5f', c1: '#a8743c', c2: '#845723', outline: '#54401f', shadeC: '#42300f',
    inside: '<path d="M52 148 L188 148" stroke="#845723" stroke-width="4.5" opacity="0.55"/>',
    behind: '<path d="M60 118 L52 52 Q51 40 64 40 L176 40 Q189 40 188 52 L180 118 Z" fill="#e8c98d" stroke="#54401f" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M72 56 L168 56 L164 104 L76 104 Z" fill="#f7e8c4"/>',
    extra: '<path d="M120 118 L120 88" stroke="#c9a44e" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M120 66 Q104 48 92 60 Q82 70 92 84 Q102 96 120 90 Q138 96 148 84 Q158 70 148 60 Q136 48 120 66 Z" fill="#e2486b" stroke="#8e2440" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M188 140 L204 132 L204 152 L188 160 Z" fill="#c9a44e" stroke="#7c5c24" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="120" cy="168" r="7" fill="#c9a44e" stroke="#54401f" stroke-width="3.5"/>' +
      '<path d="M66 194 L174 194" stroke="#54401f" stroke-width="6" stroke-linecap="round" opacity="0.7"/>',
    hl: [80, 132, 26, 11, -24, 0.24]
  });

  // metronome — L418 Scattered Streets (pyramid body, swinging pendulum)
  SVG.metronome = floorStd5({
    d: 'M84 44 L156 44 L178 204 L62 204 Z',
    c0: '#b57f36', c1: '#96602a', c2: '#75501e', outline: '#4a2f0c', shadeC: '#3a2408',
    inside: '<path d="M104 66 L100 182 M136 66 L140 182 M98 96 L142 96 M94 128 L146 128 M90 160 L150 160" stroke="#75501e" stroke-width="4" opacity="0.55"/>',
    extra: '<path d="M120 56 L146 176" stroke="#5a4632" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="' + floorRR(136, 108, 20, 26, 6) + '" fill="#c9a44e" stroke="#4a2f0c" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="120" cy="52" r="6" fill="#5a4632"/>' +
      '<path d="M84 44 Q120 30 156 44 L156 54 Q120 42 84 54 Z" fill="#8a5a2a" stroke="#4a2f0c" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M56 204 L184 204" stroke="#4a2f0c" stroke-width="7" stroke-linecap="round"/>',
    hl: [98, 76, 16, 12, -24, 0.24]
  });

  // tambourine — L419 Bonus Breather (ring frame with jingle discs)
  (function () {
    let jingles = '';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.3;
      const p = floorPolar(120, 120, 66, a);
      jingles += '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="11" fill="#e8e2d2" stroke="#8a8266" stroke-width="3.5"/>' +
        '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="3.6" fill="#8a8266"/>';
    }
    SVG.tambourine = floorStd5({
      d: floorRingD(120, 120, 78, 54),
      c0: '#f28c5c', c1: '#ef7434', c2: '#d95a1c', outline: '#96400e', shadeC: '#7c3408',
      inside: '',
      extra: jingles +
        '<path d="M120 42 A78 78 0 0 1 198 120" fill="none" stroke="#ffab73" stroke-width="6" opacity="0.7"/>',
      hl: [80, 62, 16, 9, -30, 0.28]
    });
  })();

  // harp — L420 Old Town Gate (gilded harp, strings inside the frame)
  (function () {
    let strings = '';
    for (let i = 0; i < 7; i++) {
      const x = 96 + i * 11;
      strings += '<path d="M' + x + ' ' + (58 + i * 5) + ' L' + (x + 16) + ' 176" stroke="#f7e8c4" stroke-width="2.6" opacity="0.85"/>';
    }
    SVG.harp = floorStd5({
      d: 'M84 30 Q150 22 176 62 Q196 94 178 130 Q158 172 148 196 L146 210 L96 210 L94 150 Q92 84 84 30 Z',
      c0: '#f7cd63', c1: '#eab54e', c2: '#cf9425', outline: '#7a5410', shadeC: '#7a5410',
      inside: strings,
      clipExtra: '',
      extra: '<path d="M84 30 Q150 22 176 62" fill="none" stroke="#c07f10" stroke-width="7" stroke-linecap="round"/>' +
        '<path d="M82 210 L168 210" stroke="#7a5410" stroke-width="8" stroke-linecap="round"/>' +
        '<circle cx="90" cy="52" r="6" fill="#b57f36"/><circle cx="88" cy="86" r="6" fill="#b57f36"/><circle cx="89" cy="120" r="6" fill="#b57f36"/>',
      hl: [110, 60, 22, 11, -24, 0.3]
    });
  })();

  // cello — L436 Lost & Found (figure-eight body, f-holes, neck and scroll, bow)
  SVG.cello = floorStd5({
    d: floorSmoothClosed([[120, 78], [152, 92], [146, 122], [160, 148], [150, 186], [120, 200], [90, 186], [80, 148], [94, 122], [88, 92]]),
    c0: '#d98a4a', c1: '#c06a28', c2: '#9c4d0e', outline: '#5f3308', shadeC: '#4a2705',
    inside: '<path d="M98 128 Q108 140 98 152 M142 128 Q132 140 142 152" stroke="#5f3308" stroke-width="4.5" fill="none" opacity="0.8"/>',
    extra: '<path d="M112 80 L114 34 L126 34 L128 80 Z" fill="#7a4416" stroke="#4a2705" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="120" cy="26" r="9" fill="#7a4416" stroke="#4a2705" stroke-width="4"/>' +
      '<path d="M96 138 L144 138" stroke="#4a2705" stroke-width="6"/>' +
      '<path d="M120 92 L120 196" stroke="#f7e8c4" stroke-width="2.6" opacity="0.9"/>' +
      '<path d="M120 200 L120 218" stroke="#4a2705" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M168 84 L186 190" stroke="#5a4632" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M172 96 L188 182" stroke="#e8e2d2" stroke-width="2.6" opacity="0.9"/>',
    hl: [98, 108, 20, 12, -24, 0.28]
  });

  // banjo — L437 Smooth Turns (round drum body, long neck, peg head)
  SVG.banjo = floorStd5({
    d: floorCirc(102, 148, 58),
    c0: '#fdfaf2', c1: '#f3ecd9', c2: '#e2d5b3', outline: '#8a6f42', shadeC: '#6e5a30',
    inside: '<circle cx="102" cy="148" r="44" fill="none" stroke="#d9c491" stroke-width="4"/>',
    extra: '<path d="M138 106 L188 30 L206 40 L152 118 Z" fill="#96602a" stroke="#54401f" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(182, 12, 30, 34, 9) + '" fill="#7c4f16" stroke="#54401f" stroke-width="4" stroke-linejoin="round"/>' +
      '<circle cx="189" cy="22" r="3.6" fill="#c9a44e"/><circle cx="203" cy="30" r="3.6" fill="#c9a44e"/>' +
      '<path d="M84 138 L132 138" stroke="#54401f" stroke-width="5"/>' +
      '<path d="M146 100 L104 146 M152 108 L112 152" stroke="#b9c4c9" stroke-width="2.2" opacity="0.8"/>',
    hl: [80, 118, 22, 12, -24, 0.28]
  });

  // accordion — L438 Scattered Streets (bellows middle, button box, grille box)
  SVG.accordion = floorStd5({
    d: floorRR(46, 70, 148, 100, 12),
    c0: '#e8b4b8', c1: '#d98e96', c2: '#c06a74', outline: '#7e3440', shadeC: '#662a34',
    inside: '<path d="M96 74 L88 166 M112 74 L106 166 M128 74 L134 166 M144 74 L152 166" stroke="#a84e5c" stroke-width="7" opacity="0.7"/>',
    extra: '<path d="' + floorRR(46, 70, 42, 100, 10) + '" fill="#c0453e" stroke="#7e2a24" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="' + floorRR(152, 70, 42, 100, 10) + '" fill="#5b84c4" stroke="#2c4a78" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<circle cx="60" cy="94" r="4.4" fill="#fdf6e0"/><circle cx="60" cy="114" r="4.4" fill="#fdf6e0"/><circle cx="60" cy="134" r="4.4" fill="#fdf6e0"/>' +
      '<circle cx="74" cy="104" r="4.4" fill="#fdf6e0"/><circle cx="74" cy="124" r="4.4" fill="#fdf6e0"/>' +
      '<circle cx="166" cy="94" r="4" fill="#fdf6e0" opacity="0.9"/><circle cx="180" cy="94" r="4" fill="#fdf6e0" opacity="0.9"/><circle cx="166" cy="112" r="4" fill="#fdf6e0" opacity="0.9"/><circle cx="180" cy="112" r="4" fill="#fdf6e0" opacity="0.9"/><circle cx="166" cy="130" r="4" fill="#fdf6e0" opacity="0.9"/><circle cx="180" cy="130" r="4" fill="#fdf6e0" opacity="0.9"/>' +
      '<path d="M46 62 Q120 48 194 62" stroke="#7e2a24" stroke-width="7" fill="none" stroke-linecap="round"/>',
    hl: [76, 88, 24, 11, -24, 0.24]
  });

  // drum — L439 Bonus Breather (rope-tension side drum with crossed sticks)
  (function () {
    const stick = (x0, y0, x1, y1) => '<path d="M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1 + '" stroke="#c9a876" stroke-width="7" stroke-linecap="round"/><circle cx="' + x1 + '" cy="' + y1 + '" r="7" fill="#e8c98d" stroke="#a87414" stroke-width="3"/>';
    SVG.drum = floorStd5({
      d: 'M56 84 L184 84 L184 168 Q184 184 168 184 L72 184 Q56 184 56 168 Z',
      c0: '#fdf6e0', c1: '#f2e3c2', c2: '#ddc491', outline: '#8a6f42', shadeC: '#6e5a30',
      inside: '<path d="M60 104 L180 150 M180 104 L60 150" stroke="#c0453e" stroke-width="6" opacity="0.65"/>',
      extra: '<ellipse cx="120" cy="84" rx="64" ry="14" fill="#ffffff" stroke="#8a6f42" stroke-width="5"/>' +
        '<path d="M56 100 L184 100 M56 156 L184 156" stroke="#c0453e" stroke-width="7"/>' +
        stick(66, 44, 116, 76) + stick(174, 44, 124, 76),
      hl: [88, 118, 26, 12, -24, 0.24]
    });
  })();

  // frenchhorn — L440 Old Town Gate (coiled golden horn with a flared bell)
  SVG.frenchhorn = floorStd5({
    d: floorRingD(128, 138, 62, 38),
    c0: '#f7cd63', c1: '#eab54e', c2: '#cf9425', outline: '#7a5410', shadeC: '#7a5410',
    inside: '',
    extra: '<path d="M84 96 L40 44 Q34 36 44 34 L84 30 Q94 29 94 40 L96 82 Z" fill="#eab54e" stroke="#7a5410" stroke-width="5" stroke-linejoin="round"/>' +
      '<ellipse cx="62" cy="36" rx="24" ry="9" transform="rotate(-8 62 36)" fill="#f9dc8a" stroke="#7a5410" stroke-width="4"/>' +
      '<circle cx="118" cy="128" r="8" fill="#c07f10" stroke="#7a5410" stroke-width="3.5"/>' +
      '<circle cx="140" cy="140" r="8" fill="#c07f10" stroke="#7a5410" stroke-width="3.5"/>' +
      '<circle cx="118" cy="152" r="8" fill="#c07f10" stroke="#7a5410" stroke-width="3.5"/>' +
      '<path d="M168 84 Q186 60 182 40" stroke="#b57f36" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<circle cx="181" cy="34" r="6" fill="#c9a44e" stroke="#7a5410" stroke-width="3"/>',
    hl: [92, 92, 18, 10, -30, 0.3]
  });

  // xylophone — L456 Lost & Found (rainbow bars on a frame, two mallets)
  (function () {
    const cols = ['#f26d6d', '#ff9d5c', '#ffd93c', '#7cc47f', '#4f9fd8', '#9575cd'];
    let bars = '';
    for (let i = 0; i < 6; i++) {
      const w = 116 - i * 9, x = 120 - w / 2, y = 52 + i * 24;
      bars += '<path d="' + floorRR(x, y, w, 17, 8) + '" fill="' + cols[i] + '" stroke="#5a4632" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<circle cx="120" cy="' + (y + 8.5) + '" r="3" fill="#5a4632" opacity="0.55"/>';
    }
    SVG.xylophone = floorStd5({
      d: 'M62 44 L178 44 L196 204 L44 204 Z',
      c0: '#c98d5f', c1: '#a8743c', c2: '#845723', outline: '#54401f', shadeC: '#42300f',
      inside: '',
      extra: bars +
        '<path d="M52 210 L84 128" stroke="#8a5a2a" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="216" r="10" fill="#c0453e" stroke="#7e2a24" stroke-width="3.5"/>' +
        '<path d="M188 210 L156 128" stroke="#8a5a2a" stroke-width="7" stroke-linecap="round"/><circle cx="190" cy="216" r="10" fill="#c0453e" stroke="#7e2a24" stroke-width="3.5"/>',
      hl: [88, 70, 22, 12, -24, 0.2]
    });
  })();

  // inkwell — L457 Smooth Turns (plump ink pot with a tall feather quill)
  SVG.inkwell = floorStd5({
    d: floorSmoothClosed([[82, 128], [158, 128], [168, 168], [156, 198], [84, 198], [72, 168]]),
    c0: '#5b84c4', c1: '#3f66a3', c2: '#2c4a78', outline: '#1c3050', shadeC: '#16263e',
    inside: '<ellipse cx="120" cy="140" rx="30" ry="9" fill="#1d2c42" opacity="0.85"/>',
    extra: '<path d="' + floorRR(78, 112, 84, 20, 9) + '" fill="#7ea6dd" stroke="#1c3050" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M128 116 Q118 62 152 26 Q168 44 160 76 Q152 106 132 120 Z" fill="#f6f0ff" stroke="#8a76b8" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M130 114 Q140 74 156 40" stroke="#8a76b8" stroke-width="3.5" fill="none"/>' +
      '<path d="M138 66 L154 60 M134 84 L152 76 M132 100 L146 92" stroke="#8a76b8" stroke-width="3" opacity="0.7"/>',
    hl: [96, 150, 18, 11, -24, 0.28]
  });

  // pictureframe — L458 Scattered Streets (gilt frame, simple hill-and-sun picture)
  SVG.pictureframe = floorStd5({
    d: floorRectRing(44, 36, 152, 152, 24),
    c0: '#f7cd63', c1: '#e0aa3e', c2: '#c07f10', outline: '#7a5410', shadeC: '#7a5410',
    inside: '',
    extra: '<path d="' + floorRR(70, 62, 100, 100, 6) + '" fill="#bde2f7"/>' +
      '<circle cx="140" cy="88" r="13" fill="#ffd93c"/>' +
      '<path d="M70 132 Q100 100 124 124 Q142 106 170 128 L170 162 L70 162 Z" fill="#7cc47f"/>' +
      '<path d="M70 146 Q104 122 132 140 Q152 128 170 140 L170 162 L70 162 Z" fill="#58b368"/>' +
      '<circle cx="56" cy="48" r="5" fill="#fff3c4"/><circle cx="184" cy="48" r="5" fill="#fff3c4"/><circle cx="56" cy="176" r="5" fill="#fff3c4"/><circle cx="184" cy="176" r="5" fill="#fff3c4"/>',
    hl: [66, 52, 18, 8, -24, 0.26]
  });

  // globe — L459 Bonus Breather (parlour globe on a stand, blob continents)
  SVG.globe = floorStd5({
    d: floorCirc(120, 104, 66),
    c0: '#7ec3ee', c1: '#4f9fd8', c2: '#2f7fc4', outline: '#1f5585', shadeC: '#1a4870',
    inside: '<path d="M76 76 Q96 62 108 78 Q116 92 100 100 Q80 106 72 92 Q68 82 76 76 Z" fill="#7cc47f"/>' +
      '<path d="M128 62 Q152 56 162 74 Q168 90 150 96 Q132 100 126 84 Q122 68 128 62 Z" fill="#7cc47f"/>' +
      '<path d="M96 128 Q116 120 128 134 Q136 150 118 158 Q98 162 90 146 Q86 134 96 128 Z" fill="#7cc47f"/>' +
      '<path d="M148 124 Q162 124 164 138 Q160 150 148 148 Q138 144 140 134 Q142 126 148 124 Z" fill="#7cc47f"/>',
    extra: '<path d="M62 52 Q120 20 178 52" stroke="#8a5a2a" stroke-width="7" fill="none" stroke-linecap="round"/>' +
      '<path d="M120 170 L120 188" stroke="#8a5a2a" stroke-width="9"/>' +
      '<path d="M84 204 L156 204 L148 188 L92 188 Z" fill="#96602a" stroke="#54401f" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<circle cx="172" cy="46" r="6" fill="#c9a44e" stroke="#7c5c24" stroke-width="3"/>',
    hl: [92, 74, 24, 13, -24, 0.3]
  });

  // fireplace — L460 Old Town Gate (brick fireplace, plump flames, garland mantel)
  (function () {
    let bricks = '';
    for (let y = 66; y <= 168; y += 26) bricks += '<path d="M50 ' + y + ' L190 ' + y + '" stroke="#a84e3a" stroke-width="4" opacity="0.5"/>';
    SVG.fireplace = floorStd5({
      d: floorRR(44, 48, 152, 156, 8),
      c0: '#d98a68', c1: '#c96f4a', c2: '#b3502a', outline: '#7c3408', shadeC: '#662a06',
      inside: bricks +
        '<path d="M76 76 L164 76 M84 118 L156 118" stroke="#a84e3a" stroke-width="4" opacity="0.4"/>',
      extra: '<path d="M36 48 L204 48 L204 66 L36 66 Z" fill="#96602a" stroke="#54401f" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M52 84 Q76 66 100 82 Q120 70 140 82 Q164 66 188 84 Q176 100 156 92 Q136 104 120 94 Q104 104 84 92 Q64 100 52 84 Z" fill="#58b368" stroke="#256b2c" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M78 204 L78 138 Q78 106 120 106 Q162 106 162 138 L162 204 Z" fill="#3a2a20"/>' +
        '<path d="M94 186 L146 186" stroke="#5a4632" stroke-width="11" stroke-linecap="round"/>' +
        '<path d="M120 122 Q136 140 132 162 Q129 178 120 180 Q111 178 108 162 Q104 140 120 122 Z" fill="#ff8a2a" stroke="#e8731c" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M120 144 Q129 154 126 166 Q124 174 120 175 Q116 174 114 166 Q111 154 120 144 Z" fill="#ffe9a8"/>' +
        '<path d="M40 204 L200 204 L200 216 L40 216 Z" fill="#8a7f70" stroke="#554c3e" stroke-width="4" stroke-linejoin="round"/>',
      hl: [70, 84, 22, 10, -24, 0.2]
    });
  })();

  // rockingchair — L476 Lost & Found (slatted rocking chair on curved rockers)
  SVG.rockingchair = floorStd5({
    d: 'M84 36 L148 36 L148 108 L84 108 Z',
    c0: '#c98d5f', c1: '#a8743c', c2: '#845723', outline: '#54401f', shadeC: '#42300f',
    inside: '<path d="M98 42 L98 102 M116 42 L116 102 M134 42 L134 102" stroke="#845723" stroke-width="6" opacity="0.65"/>',
    extra: '<path d="' + floorRR(76, 106, 88, 18, 8) + '" fill="#b57f36" stroke="#54401f" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M88 124 L82 168 M144 124 L150 168" stroke="#54401f" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M40 178 Q120 204 200 178" stroke="#54401f" stroke-width="10" fill="none" stroke-linecap="round"/>' +
      '<path d="M84 66 L58 84 M148 66 L174 84" stroke="#54401f" stroke-width="8" stroke-linecap="round"/>' +
      '<circle cx="116" cy="52" r="6" fill="#e2486b" stroke="#8e2440" stroke-width="3"/>',
    hl: [98, 54, 18, 10, -24, 0.24]
  });

  // armchair — L477 Smooth Turns (plump wingback armchair, tufted back)
  SVG.armchair = floorStd5({
    d: floorSmoothClosed([[72, 66], [84, 36], [156, 36], [168, 66], [176, 108], [172, 168], [156, 186], [84, 186], [68, 168], [64, 108]]),
    c0: '#7fb069', c1: '#63954e', c2: '#4c7a3a', outline: '#2f5223', shadeC: '#26421c',
    inside: '<path d="M88 76 L152 76 L152 128 Q152 142 138 142 L102 142 Q88 142 88 128 Z" fill="#8fbc7d"/>' +
      '<circle cx="104" cy="92" r="3.6" fill="#2f5223" opacity="0.6"/><circle cx="136" cy="92" r="3.6" fill="#2f5223" opacity="0.6"/><circle cx="120" cy="108" r="3.6" fill="#2f5223" opacity="0.6"/><circle cx="104" cy="124" r="3.6" fill="#2f5223" opacity="0.6"/><circle cx="136" cy="124" r="3.6" fill="#2f5223" opacity="0.6"/>',
    extra: '<path d="' + floorRR(84, 138, 72, 30, 12) + '" fill="#a5cc92" stroke="#2f5223" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M76 186 L72 204 M164 186 L168 204" stroke="#54401f" stroke-width="9" stroke-linecap="round"/>',
    hl: [94, 62, 24, 13, -24, 0.26]
  });

  // cushions — L478 Scattered Streets (stack of three plump cushions)
  SVG.cushions = floorStd5({
    d: floorRR(56, 138, 128, 58, 24),
    c0: '#7ec3ee', c1: '#4f9fd8', c2: '#2f7fc4', outline: '#1f5585', shadeC: '#1a4870',
    inside: '<path d="M70 152 L170 152" stroke="#2b6ea8" stroke-width="4" opacity="0.45"/>',
    extra: '<path d="' + floorRR(64, 92, 112, 52, 22) + '" fill="#f78fb0" stroke="#b84a72" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M78 106 L162 106" stroke="#d96a92" stroke-width="4" opacity="0.5"/>' +
      '<path d="' + floorRR(78, 48, 84, 48, 20) + '" fill="#ffd166" stroke="#b57f14" stroke-width="5" stroke-linejoin="round"/>' +
      '<circle cx="120" cy="72" r="6" fill="#e8a81c" stroke="#b57f14" stroke-width="3"/>' +
      '<circle cx="120" cy="167" r="6" fill="#2b6ea8"/>',
    hl: [84, 152, 26, 11, -24, 0.26]
  });

  // houseplant — L479 Bonus Breather (potted parlour palm)
  (function () {
    let fronds = '';
    const arcs = [[120, 118, 58, 30], [120, 118, 88, 52], [120, 118, 30, 88], [120, 118, 150, 84], [120, 118, 66, 128], [120, 118, 120, 140]];
    for (const f of arcs) {
      fronds += '<path d="M120 122 Q' + f[2] + ' ' + (f[3] - 26) + ' ' + f[2] + ' ' + f[3] + '" stroke="#4f9e57" stroke-width="11" fill="none" stroke-linecap="round"/>';
    }
    SVG.houseplant = floorStd5({
      d: 'M84 138 L156 138 L148 196 Q146 208 134 208 L106 208 Q94 208 92 196 Z',
      c0: '#e88a5c', c1: '#d96f3a', c2: '#b3502a', outline: '#7c3408', shadeC: '#662a06',
      inside: '<path d="M88 168 L152 168" stroke="#b3502a" stroke-width="4.5" opacity="0.55"/>',
      behind: fronds,
      extra: '<path d="' + floorRR(78, 124, 84, 20, 9) + '" fill="#f2a173" stroke="#7c3408" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<ellipse cx="120" cy="130" rx="34" ry="6" fill="#5a4632"/>',
      hl: [100, 152, 18, 10, -24, 0.26]
    });
  })();

  // bookshelf — L480 Old Town Gate (bookcase with two shelves of plump books)
  (function () {
    const book = (x, y, w, h, fill) => '<path d="' + floorRR(x, y, w, h, 4) + '" fill="' + fill + '"/>';
    let shelf1 = '', shelf2 = '';
    const cols = ['#e2486b', '#ffd166', '#58b368', '#5b84c4', '#f28c5c', '#9575cd', '#35ada6'];
    let x = 66;
    for (let i = 0; i < 7; i++) { const h = 44 + (i % 3) * 5; shelf1 += book(x, 122 - h, 13, h, cols[i]); x += 15.5; }
    x = 66;
    for (let i = 0; i < 6; i++) { const h = 40 + ((i + 1) % 3) * 6; shelf2 += book(x, 178 - h, 13, h, cols[(i + 3) % 7]); x += 15.5; }
    shelf2 += '<path d="M168 146 L182 150 L176 178 L162 174 Z" fill="#f26d8d"/>';
    SVG.bookshelf = floorStd5({
      d: floorRectRing(48, 30, 144, 176, 20),
      c0: '#b57f36', c1: '#96602a', c2: '#75501e', outline: '#4a2f0c', shadeC: '#3a2408',
      inside: '',
      extra: '<path d="M68 78 L172 78 L172 122 L68 122 Z" fill="#f7e8c4"/>' + shelf1 +
        '<path d="M68 134 L172 134 L172 178 L68 178 Z" fill="#f7e8c4"/>' + shelf2 +
        '<path d="M60 122 L180 122 M60 178 L180 178" stroke="#4a2f0c" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M40 30 L200 30 L192 16 L48 16 Z" fill="#96602a" stroke="#4a2f0c" stroke-width="4.5" stroke-linejoin="round"/>',
      hl: [64, 44, 16, 7, -18, 0.24]
    });
  })();

  // readinglamp — L496 Lost & Found (shaded table lamp with a warm glow)
  SVG.readinglamp = floorStd5({
    d: 'M84 44 L156 44 L176 116 L64 116 Z',
    c0: '#ffd98a', c1: '#ffc95e', c2: '#f5ae2e', outline: '#a87414', shadeC: '#96690e',
    inside: '<path d="M76 88 L164 88" stroke="#e8a81c" stroke-width="4.5" opacity="0.55"/>',
    behind: '<ellipse cx="120" cy="86" rx="86" ry="64" fill="#ffe9a8" opacity="0.4"/>',
    extra: '<path d="M64 116 Q120 132 176 116 L176 124 Q120 140 64 124 Z" fill="#fff3d0" opacity="0.9"/>' +
      '<path d="M120 128 L120 178" stroke="#8a5a2a" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M84 196 Q120 178 156 196 L156 206 L84 206 Z" fill="#b57f36" stroke="#7c5c24" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M138 140 Q150 156 142 172" stroke="#7c5c24" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<circle cx="141" cy="176" r="4.4" fill="#c9a44e"/>',
    hl: [100, 66, 24, 11, -24, 0.3]
  });

  // candleholder — L497 Smooth Turns (brass holder, one candle, plump flame)
  SVG.candleholder = floorStd5({
    d: floorRR(104, 78, 32, 76, 10),
    c0: '#fdf6e0', c1: '#f7ecd2', c2: '#ecdcae', outline: '#a8895a', shadeC: '#8a6f42',
    inside: '<path d="M112 96 Q108 118 112 136" stroke="#e3d3a8" stroke-width="5" fill="none" opacity="0.8"/>',
    behind: '<ellipse cx="120" cy="52" rx="34" ry="30" fill="#ffe9a8" opacity="0.45"/>',
    extra: '<path d="M120 30 Q133 44 129 58 Q126 68 120 69 Q114 68 111 58 Q107 44 120 30 Z" fill="#ffb52e" stroke="#e8930c" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M120 46 Q125 52 123 59 Q122 63 120 63 Q118 63 117 59 Q115 52 120 46 Z" fill="#fff3d0"/>' +
      '<path d="M120 78 L120 70" stroke="#5a4632" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M88 154 L152 154 L146 176 Q144 186 132 186 L108 186 Q96 186 94 176 Z" fill="#e0aa3e" stroke="#7a5410" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M152 158 Q176 152 178 168 Q179 182 162 184" fill="none" stroke="#7a5410" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M84 196 L156 196" stroke="#c9a44e" stroke-width="7" stroke-linecap="round"/>',
    hl: [110, 96, 11, 16, 0, 0.28]
  });

  // teatray — L498 Scattered Streets (tray with two steaming cups and a sugar bowl)
  (function () {
    const cup = (cx) =>
      '<path d="M' + (cx - 17) + ' 128 L' + (cx + 17) + ' 128 L' + (cx + 13) + ' 152 Q' + cx + ' 158 ' + (cx - 13) + ' 152 Z" fill="#fdf6e0" stroke="#8a76b8" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M' + (cx - 8) + ' 106 Q' + (cx - 14) + ' 96 ' + (cx - 6) + ' 88 M' + (cx + 8) + ' 106 Q' + (cx + 2) + ' 96 ' + (cx + 10) + ' 88" stroke="#b9c4c9" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.85"/>';
    SVG.teatray = floorStd5({
      d: 'M36 158 L204 158 L196 188 Q194 200 182 200 L58 200 Q46 200 44 188 Z',
      c0: '#d5dde1', c1: '#b9c4c9', c2: '#96a3ab', outline: '#5a6b75', shadeC: '#46545f',
      inside: '<path d="M48 172 L192 172" stroke="#96a3ab" stroke-width="4.5" opacity="0.6"/>',
      extra: '<ellipse cx="120" cy="158" rx="86" ry="13" fill="#e8eef1" stroke="#5a6b75" stroke-width="4.5"/>' +
        cup(84) + cup(156) +
        '<path d="M104 152 Q104 122 120 122 Q136 122 136 152 Z" fill="#f78fb0" stroke="#b84a72" stroke-width="4" stroke-linejoin="round"/>' +
        '<circle cx="120" cy="118" r="6" fill="#e2486b" stroke="#8e2440" stroke-width="3"/>' +
        '<path d="M36 164 L18 156 M204 164 L222 156" stroke="#5a6b75" stroke-width="8" stroke-linecap="round"/>',
      hl: [76, 168, 26, 8, 0, 0.22]
    });
  })();

  // chessboard — L499 Bonus Breather (chunky parlour chess: pawn, knight, king)
  (function () {
    let checks = '';
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      if ((r + c) % 2) continue;
      const x = 62 + c * 29 + r * 3, y = 66 + r * 27;
      checks += '<path d="M' + x + ' ' + y + ' L' + (x + 29) + ' ' + y + ' L' + (x + 32) + ' ' + (y + 27) + ' L' + (x + 3) + ' ' + (y + 27) + ' Z" fill="#8a5a2a" opacity="0.55"/>';
    }
    SVG.chessboard = floorStd5({
      d: floorSmoothClosed([[58, 58], [188, 58], [200, 168], [46, 168]]),
      c0: '#e8c98d', c1: '#dcb87e', c2: '#cfa355', outline: '#7c5c24', shadeC: '#66501e',
      inside: checks,
      extra: '<path d="M84 148 L84 132 Q84 124 92 124 L94 124 Q102 124 102 132 L102 148 Z" fill="#fdf6e0" stroke="#7c5c24" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<circle cx="93" cy="116" r="9" fill="#fdf6e0" stroke="#7c5c24" stroke-width="3.5"/>' +
        '<path d="M126 148 L126 118 Q126 104 138 98 L150 92 Q158 88 158 98 L158 106 L146 106 Q152 118 150 130 L152 148 Z" fill="#5a4632" stroke="#33241a" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<circle cx="146" cy="112" r="2.8" fill="#f7f1de"/>' +
        '<path d="M168 148 L168 124 L176 124 L176 112 L182 112 L182 124 L190 124 L190 148 Z" fill="#fdf6e0" stroke="#7c5c24" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M179 96 L179 106 M174 101 L184 101" stroke="#7c5c24" stroke-width="4" stroke-linecap="round"/>',
      hl: [84, 76, 26, 11, -18, 0.22]
    });
  })();

  // castle — L500 Old Town Gate (RESERVED claim, the batch's strongest silhouette:
  // plump twin-towered castle, plum cone roofs, gold flags, heart window over the door)
  (function () {
    const tower = (x) =>
      '<path d="' + floorRR(x, 84, 44, 108, 14) + '" fill="#f2c4b8" stroke="#a86a5e" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M' + (x - 6) + ' 88 L' + (x + 22) + ' 30 L' + (x + 50) + ' 88 Z" fill="#8a6bb8" stroke="#5e4390" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="M' + (x + 22) + ' 30 L' + (x + 22) + ' 12" stroke="#5e4390" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M' + (x + 22) + ' 12 L' + (x + 42) + ' 18 L' + (x + 22) + ' 25 Z" fill="#ffd166" stroke="#b57f14" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="' + (x + 22) + '" cy="126" r="9" fill="#ffe9a8" stroke="#a86a5e" stroke-width="3.5"/>';
    const merlons = (x0, x1, y) => {
      let s = '';
      for (let x = x0; x <= x1; x += 17) s += '<path d="' + floorRR(x, y, 12, 14, 5) + '" fill="#f6d7cd"/>';
      return s;
    };
    SVG.castle = floorStd5({
      d: 'M52 96 L188 96 L188 192 L52 192 Z',
      c0: '#f9ddd3', c1: '#f2c4b8', c2: '#e3a894', outline: '#a86a5e', shadeC: '#96584a',
      inside: '<path d="M60 128 Q120 118 180 128 M60 160 Q120 150 180 160" stroke="#d99a86" stroke-width="4.5" fill="none" opacity="0.6"/>' +
        merlons(58, 172, 84),
      behind: tower(14) + tower(182),
      extra: '<path d="' + floorRR(88, 52, 64, 140, 12) + '" fill="#f6d7cd" stroke="#a86a5e" stroke-width="5" stroke-linejoin="round"/>' +
        merlons(94, 138, 40) +
        '<path d="M94 54 L120 16 L146 54 Z" fill="#8a6bb8" stroke="#5e4390" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M120 16 L120 2" stroke="#5e4390" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M120 2 L142 8 L120 15 Z" fill="#ffd166" stroke="#b57f14" stroke-width="3" stroke-linejoin="round"/>' +
        '<path d="M96 192 L96 142 Q96 118 120 118 Q144 118 144 142 L144 192 Z" fill="#96602a" stroke="#5f3a0e" stroke-width="5" stroke-linejoin="round"/>' +
        '<path d="M120 122 L120 192 M104 148 L136 148" stroke="#5f3a0e" stroke-width="4" opacity="0.6"/>' +
        '<path d="M120 84 Q108 68 98 76 Q88 84 96 96 Q104 106 120 100 Q136 106 144 96 Q152 84 142 76 Q132 68 120 84 Z" fill="#e2486b" stroke="#8e2440" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<circle cx="104" cy="140" r="3.4" fill="#5f3a0e"/><circle cx="136" cy="140" r="3.4" fill="#5f3a0e"/>' +
        '<path d="M40 192 L200 192 L200 204 L40 204 Z" fill="#c9b8a6" stroke="#a86a5e" stroke-width="4" stroke-linejoin="round"/>',
      hl: [84, 116, 26, 14, -24, 0.24]
    });
  })();

 return SVG;
})();

// Subject pools by district family (districtStyleFor(n).k), keyed to the
// game's real district families: market = Harbor Market, signal = Signal
// Yards + Splitworks, ferry = Ferry Pier + Ferry Yards, terminus = Grand
// Terminus + Old Town; general = no strong district theme (J's categories:
// landmarks, famous things, food, movies, animals). The pools name the full
// planned ~48-60 library; the picker filters to subjects present in
// FLOOR_SUBJECTS, so unlanded art is skipped automatically.
// Batch 2 retires the last 22 unclaimed library subjects (the 11 it claims
// for levels 101-200 plus the pre-claimed 190-200 set), so the v2 library is
// now fully claimed and the pools hold only transitional filler stock
// (unclaimed, drawn for pool use only; see filler-notes).
const FLOOR_POOLS={
 market:['sack','woodcrates','barrel','milkcan','cabbage','beetroot'],
 signal:['signalflag','pallet','sawhorse','paintcan','safetyvest','generator'],
 ferry:['fishnet','glassfloat','sailbundle','pilings','pennant','kelp'],
 terminus:['bench','hydrant','awning','signpost','manhole','litterbin'],
 general:[]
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
// batch 1 claims levels 1-100, batch 2 claims levels 101-200, batch 3
// claims levels 201-300, batch 4 claims levels 301-400. A claimed
// subject belongs to exactly one
// level game-wide, so every claimed key is retired from FLOOR_POOLS above
// and pool-drawn levels can never show it. Later batches append here.
const FLOOR_UNIQUE={1:'sun',2:'kite',3:'balloon',4:'pinwheel',5:'magnifier',6:'house',7:'ghost',8:'steeringwheel',9:'trafficcone',10:'toolbox',11:'scissors',12:'limo',13:'ufo',14:'puzzle',15:'oilcan',16:'owl',17:'padlock',18:'zipper',19:'camera',20:'tire',21:'moon',22:'compass',23:'footprints',24:'peapod',25:'fuelpump',26:'paintpalette',27:'spiral',28:'mittens',29:'bat',30:'car',31:'trafficlight',32:'cat',33:'truck',34:'telescope',35:'van',36:'barrier',37:'seagull',38:'cherries',39:'gate',40:'bus',41:'apple',42:'cheese',43:'carrot',44:'grapes',45:'honeypot',46:'train',47:'lightbulb',48:'magnet',49:'hammer',50:'gantry',51:'sailboat',52:'crab',53:'starfish',54:'octopus',55:'shell',56:'teacup',57:'tophat',58:'lamppost',59:'suitcase',60:'clock',61:'croissant',62:'shoppingbag',63:'strawberry',64:'sausages',65:'cart',66:'wrench',67:'chain',68:'spring',69:'crane',70:'lightning',71:'lifebuoy',72:'seahorse',73:'pelican',74:'turtle',75:'shipwheel',76:'umbrella',77:'icecream',78:'map',79:'clapperboard',80:'fountain',81:'lemon',82:'watermelon',83:'peach',84:'corn',85:'stall',86:'hardhat',87:'clamp',88:'piston',89:'anvil',90:'beacon',91:'buoy',92:'jellyfish',93:'seal',94:'submarine',95:'wave',96:'scarf',97:'boomerang',98:'postbox',99:'guitar',100:'torii',101:'milkbottle',102:'bread',103:'jamjar',104:'eggcarton',105:'cupcake',106:'screwdriver',107:'pliers',108:'saw',109:'drill',110:'rocket',111:'dolphin',112:'treasurechest',113:'flippers',114:'tugboat',115:'tallship',116:'envelope',117:'hourglass',118:'phonebooth',119:'gramophone',120:'eiffeltower',121:'coffee',122:'teapot',123:'blueberries',124:'butter',125:'cake',126:'forklift',127:'mixer',128:'excavator',129:'roller',130:'semaphore',131:'kayak',132:'bottle',133:'surfboard',134:'cargoship',135:'cruiseship',136:'ring',137:'yoyo',138:'newspaper',139:'violin',140:'carousel',141:'pear',142:'banana',143:'orange',144:'avocado',145:'pineapple',146:'battery',147:'plug',148:'chip',149:'robot',150:'radiotower',151:'penguin',152:'divinghelmet',153:'snorkel',154:'lobster',155:'narwhal',156:'handbag',157:'dominoes',158:'windmill',159:'trumpet',160:'ferriswheel',161:'tomato',162:'mushroom',163:'chili',164:'pumpkin',165:'wheat',166:'tapemeasure',167:'spiritlevel',168:'blueprint',169:'blowtorch',170:'gauge',171:'stingray',172:'pearl',173:'flipflops',174:'squid',175:'palmtree',176:'wallet',177:'weathervane',178:'elephant',179:'book',180:'pyramid',181:'candy',182:'lollipop',183:'donut',184:'popcorn',185:'star',186:'pulley',187:'bolt',188:'valve',189:'weldingmask',190:'gear',191:'anchor',192:'lighthouse',193:'fishpair',194:'whale',195:'ferry',196:'key',197:'pretzel',198:'bicycle',199:'moviecamera',200:'crown',201:'printingpress',202:'sunflower',203:'wateringcan',204:'flowerpot',205:'basket',206:'ciderpress',207:'gondola',208:'switchstand',209:'handtruck',210:'pickup',211:'boxcar',212:'bollard',213:'foghorn',214:'ropecoil',215:'trawler',216:'lifeboat',217:'shoelast',218:'spinningwheel',219:'easel',220:'quill',221:'loom',222:'beehive',223:'scarecrow',224:'gardenfork',225:'hoe',226:'greenhouse',227:'container',228:'palletjack',229:'cablereel',230:'towtruck',231:'turntable',232:'capstan',233:'tideboard',234:'oars',235:'pilotboat',236:'drydock',237:'mannequin',238:'sewingmachine',239:'scales',240:'abacus',241:'kiln',242:'grapevine',243:'seedpacket',244:'herbs',245:'garlic',246:'appletree',247:'tanker',248:'fueldrum',249:'steelbeam',250:'cementpipe',251:'bufferstop',252:'propeller',253:'windsock',254:'gangway',255:'crabtrap',256:'telegraph',257:'bellows',258:'potterswheel',259:'bucket',260:'soap',261:'forge',262:'olivebranch',263:'birdhouse',264:'plum',265:'chestnut',266:'wheelbarrow',267:'snowplow',268:'milestone',269:'lantern',270:'streetsweeper',271:'signalbox',272:'winch',273:'portholes',274:'slipway',275:'icecrate',276:'harborbell',277:'hideframe',278:'trowel',279:'chimneys',280:'candledip',281:'well',282:'fig',283:'almond',284:'honeydipper',285:'ladder',286:'gnome',287:'garbagetruck',288:'barrierarm',289:'crossbuck',290:'loadingdock',291:'paver',292:'cranehook',293:'dryingrack',294:'ferryramp',295:'rowboat',296:'boathouse',297:'sundial',298:'typewriter',299:'brooms',300:'bootsign',301:'bouquet',302:'rose',303:'tulips',304:'daisy',305:'flowercart',306:'engineblock',307:'sparkplug',308:'fanbelt',309:'carhorn',310:'differential',311:'sextant',312:'barometer',313:'cleat',314:'shackle',315:'spinnaker',316:'kettle',317:'clothesiron',318:'washboard',319:'mortar',320:'dutchoven',321:'wreath',322:'lavender',323:'daffodil',324:'violetpot',325:'trellisheart',326:'radiator',327:'sidemirror',328:'wiperblade',329:'muffler',330:'axle',331:'mainsail',332:'boathook',333:'tiller',334:'sailbag',335:'rudder',336:'butterchurn',337:'ladle',338:'colander',339:'grater',340:'icebox',341:'lily',342:'iris',343:'poppy',344:'fern',345:'orchidpot',346:'headlight',347:'oilfilter',348:'airfilter',349:'fuelcan',350:'alloywheel',351:'jibsail',352:'bosunchair',353:'marlinspike',354:'sailcloth',355:'keel',356:'rollingpin',357:'whisk',358:'eggbeater',359:'coffeegrinder',360:'copperpot',361:'garland',362:'ribbonspool',363:'seedlingtray',364:'sprayer',365:'vase',366:'carseat',367:'jackstand',368:'creeper',369:'towstrap',370:'brakedisc',371:'mast',372:'charttube',373:'dividers',374:'logline',375:'binnacle',376:'toaster',377:'coalscuttle',378:'dishrack',379:'spoonjar',380:'breadbin',381:'blossom',382:'wateringjug',383:'corsage',384:'driedflowers',385:'petalbasket',386:'grille',387:'jumpercables',388:'shockabsorber',389:'exhaustpipe',390:'driveshaft',391:'binoculars',392:'paddle',393:'telltales',394:'burgee',395:'racingmark',396:'waffleiron',397:'cuttingboard',398:'apron',399:'butterdish',400:'samovar',401:'tent',402:'cooler',403:'picnicblanket',404:'backpack',405:'hammock',406:'bulldozer',407:'dumptruck',408:'scaffold',409:'roadsign',410:'mixertruck',411:'beachball',412:'sunglasses',413:'sunhat',414:'beachtowel',415:'lifeguardchair',416:'uprightpiano',417:'musicbox',418:'metronome',419:'tambourine',420:'harp',421:'campfire',422:'smore',423:'marshmallowstick',424:'enamelmug',425:'festoonlights',426:'frontloader',427:'backhoe',428:'skipbin',429:'surveytripod',430:'roadroller',431:'coral',432:'anemone',433:'clownfish',434:'sponge',435:'mantaray',436:'cello',437:'banjo',438:'accordion',439:'drum',440:'frenchhorn',441:'thermos',442:'canteen',443:'waterjug',444:'trailmix',445:'picnichamper',446:'jackhammer',447:'piledriver',448:'sitehoist',449:'measurewheel',450:'cherrypicker',451:'clam',452:'scallop',453:'oyster',454:'mussel',455:'swordfish',456:'xylophone',457:'inkwell',458:'pictureframe',459:'globe',460:'fireplace',461:'campchair',462:'sleepingbag',463:'flashlight',464:'campgrill',465:'picnicumbrella',466:'scissorlift',467:'roadgrader',468:'girderclamp',469:'plumbbob',470:'cementsilo',471:'tidepool',472:'shrimp',473:'angelfish',474:'poolnet',475:'sanddollar',476:'rockingchair',477:'armchair',478:'cushions',479:'houseplant',480:'bookshelf',481:'frisbee',482:'walkingstick',483:'bugspray',484:'sunscreentube',485:'skillet',486:'tarkettle',487:'curbform',488:'drainagegrate',489:'wheelstop',490:'sitecabin',491:'driftwood',492:'beachspade',493:'sandpail',494:'swimring',495:'snorkelmask',496:'readinglamp',497:'candleholder',498:'teatray',499:'chessboard',500:'castle'};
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
