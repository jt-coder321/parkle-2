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
// Block murals layer on top of the icon system (direction change, J,
// Dec 28, 2026, after player feedback that per-level icons were "too
// much going on" and got ignored): a 10-level block with a mural in
// FLOOR_MURALS paints that one scene on all 10 of its levels instead of
// the per-level icons; blocks without a mural are untouched. See the
// block-murals section below.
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
const FLOOR_UNIQUE={1:'sun',2:'kite',3:'balloon',4:'pinwheel',5:'magnifier',6:'house',7:'ghost',8:'steeringwheel',9:'trafficcone',10:'toolbox',11:'scissors',12:'limo',13:'ufo',14:'puzzle',15:'oilcan',16:'owl',17:'padlock',18:'zipper',19:'camera',20:'tire',21:'moon',22:'compass',23:'footprints',24:'peapod',25:'fuelpump',26:'paintpalette',27:'spiral',28:'mittens',29:'bat',30:'car',31:'trafficlight',32:'cat',33:'truck',34:'telescope',35:'van',36:'barrier',37:'seagull',38:'cherries',39:'gate',40:'bus',41:'apple',42:'cheese',43:'carrot',44:'grapes',45:'honeypot',46:'train',47:'lightbulb',48:'magnet',49:'hammer',50:'gantry',51:'sailboat',52:'crab',53:'starfish',54:'octopus',55:'shell',56:'teacup',57:'tophat',58:'lamppost',59:'suitcase',60:'clock',61:'croissant',62:'shoppingbag',63:'strawberry',64:'sausages',65:'cart',66:'wrench',67:'chain',68:'spring',69:'crane',70:'lightning',71:'lifebuoy',72:'seahorse',73:'pelican',74:'turtle',75:'shipwheel',76:'umbrella',77:'icecream',78:'map',79:'clapperboard',80:'fountain',81:'lemon',82:'watermelon',83:'peach',84:'corn',85:'stall',86:'hardhat',87:'clamp',88:'piston',89:'anvil',90:'beacon',91:'buoy',92:'jellyfish',93:'seal',94:'submarine',95:'wave',96:'scarf',97:'boomerang',98:'postbox',99:'guitar',100:'torii',101:'milkbottle',102:'bread',103:'jamjar',104:'eggcarton',105:'cupcake',106:'screwdriver',107:'pliers',108:'saw',109:'drill',110:'rocket',111:'dolphin',112:'treasurechest',113:'flippers',114:'tugboat',115:'tallship',116:'envelope',117:'hourglass',118:'phonebooth',119:'gramophone',120:'eiffeltower',121:'coffee',122:'teapot',123:'blueberries',124:'butter',125:'cake',126:'forklift',127:'mixer',128:'excavator',129:'roller',130:'semaphore',131:'kayak',132:'bottle',133:'surfboard',134:'cargoship',135:'cruiseship',136:'ring',137:'yoyo',138:'newspaper',139:'violin',140:'carousel',141:'pear',142:'banana',143:'orange',144:'avocado',145:'pineapple',146:'battery',147:'plug',148:'chip',149:'robot',150:'radiotower',151:'penguin',152:'divinghelmet',153:'snorkel',154:'lobster',155:'narwhal',156:'handbag',157:'dominoes',158:'windmill',159:'trumpet',160:'ferriswheel',161:'tomato',162:'mushroom',163:'chili',164:'pumpkin',165:'wheat',166:'tapemeasure',167:'spiritlevel',168:'blueprint',169:'blowtorch',170:'gauge',171:'stingray',172:'pearl',173:'flipflops',174:'squid',175:'palmtree',176:'wallet',177:'weathervane',178:'elephant',179:'book',180:'pyramid',181:'candy',182:'lollipop',183:'donut',184:'popcorn',185:'star',186:'pulley',187:'bolt',188:'valve',189:'weldingmask',190:'gear',191:'anchor',192:'lighthouse',193:'fishpair',194:'whale',195:'ferry',196:'key',197:'pretzel',198:'bicycle',199:'moviecamera',200:'crown',201:'printingpress',202:'sunflower',203:'wateringcan',204:'flowerpot',205:'basket',206:'ciderpress',207:'gondola',208:'switchstand',209:'handtruck',210:'pickup',211:'boxcar',212:'bollard',213:'foghorn',214:'ropecoil',215:'trawler',216:'lifeboat',217:'shoelast',218:'spinningwheel',219:'easel',220:'quill',221:'loom',222:'beehive',223:'scarecrow',224:'gardenfork',225:'hoe',226:'greenhouse',227:'container',228:'palletjack',229:'cablereel',230:'towtruck',231:'turntable',232:'capstan',233:'tideboard',234:'oars',235:'pilotboat',236:'drydock',237:'mannequin',238:'sewingmachine',239:'scales',240:'abacus',241:'kiln',242:'grapevine',243:'seedpacket',244:'herbs',245:'garlic',246:'appletree',247:'tanker',248:'fueldrum',249:'steelbeam',250:'cementpipe',251:'bufferstop',252:'propeller',253:'windsock',254:'gangway',255:'crabtrap',256:'telegraph',257:'bellows',258:'potterswheel',259:'bucket',260:'soap',261:'forge',262:'olivebranch',263:'birdhouse',264:'plum',265:'chestnut',266:'wheelbarrow',267:'snowplow',268:'milestone',269:'lantern',270:'streetsweeper',271:'signalbox',272:'winch',273:'portholes',274:'slipway',275:'icecrate',276:'harborbell',277:'hideframe',278:'trowel',279:'chimneys',280:'candledip',281:'well',282:'fig',283:'almond',284:'honeydipper',285:'ladder',286:'gnome',287:'garbagetruck',288:'barrierarm',289:'crossbuck',290:'loadingdock',291:'paver',292:'cranehook',293:'dryingrack',294:'ferryramp',295:'rowboat',296:'boathouse',297:'sundial',298:'typewriter',299:'brooms',300:'bootsign',301:'bouquet',302:'rose',303:'tulips',304:'daisy',305:'flowercart',306:'engineblock',307:'sparkplug',308:'fanbelt',309:'carhorn',310:'differential',311:'sextant',312:'barometer',313:'cleat',314:'shackle',315:'spinnaker',316:'kettle',317:'clothesiron',318:'washboard',319:'mortar',320:'dutchoven',321:'wreath',322:'lavender',323:'daffodil',324:'violetpot',325:'trellisheart',326:'radiator',327:'sidemirror',328:'wiperblade',329:'muffler',330:'axle',331:'mainsail',332:'boathook',333:'tiller',334:'sailbag',335:'rudder',336:'butterchurn',337:'ladle',338:'colander',339:'grater',340:'icebox',341:'lily',342:'iris',343:'poppy',344:'fern',345:'orchidpot',346:'headlight',347:'oilfilter',348:'airfilter',349:'fuelcan',350:'alloywheel',351:'jibsail',352:'bosunchair',353:'marlinspike',354:'sailcloth',355:'keel',356:'rollingpin',357:'whisk',358:'eggbeater',359:'coffeegrinder',360:'copperpot',361:'garland',362:'ribbonspool',363:'seedlingtray',364:'sprayer',365:'vase',366:'carseat',367:'jackstand',368:'creeper',369:'towstrap',370:'brakedisc',371:'mast',372:'charttube',373:'dividers',374:'logline',375:'binnacle',376:'toaster',377:'coalscuttle',378:'dishrack',379:'spoonjar',380:'breadbin',381:'blossom',382:'wateringjug',383:'corsage',384:'driedflowers',385:'petalbasket',386:'grille',387:'jumpercables',388:'shockabsorber',389:'exhaustpipe',390:'driveshaft',391:'binoculars',392:'paddle',393:'telltales',394:'burgee',395:'racingmark',396:'waffleiron',397:'cuttingboard',398:'apron',399:'butterdish',400:'samovar'};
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
  // ---------- helpers ----------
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
  const R = rng(90210);
  const rr = (a, b) => a + R() * (b - a);

  // ---------- palette (signal family: accent #d98a00, accent2 #14666b) ----------
  const INK = '#4a3418';           // warm dark outline for yard objects
  const TEAL_D = '#0d4a50', TEAL = '#14666b', TEAL_L = '#1b7f86';
  const BRASS_0 = '#f6cd7d', BRASS_1 = '#e79a3c', BRASS_2 = '#c06f1d', BRASS_INK = '#8f4f16';
  const RUST_0 = '#d9754a', RUST_1 = '#c65a35', RUST_2 = '#a03e22', RUST_INK = '#6e2a14';
  const CREAM = '#fff6df';

  let S = '';
  const add = s => { S += s; };

  // ================= SKY =================
  add('<rect x="0" y="0" width="800" height="490" fill="url(#sky)"/>');
  // sun + halo
  add('<circle cx="392" cy="238" r="150" fill="url(#sunGlow)"/>');
  add('<circle cx="392" cy="238" r="98" fill="#ffedb8"/>');
  add('<circle cx="392" cy="238" r="98" fill="none" stroke="#f6b352" stroke-width="7" opacity="0.55"/>');
  add('<circle cx="392" cy="238" r="80" fill="#fff6d8" opacity="0.7"/>');
  // clouds (flat-bottom puffs)
  function cloud(cx, cy, sc, op) {
    let g = '<g fill="#fff3d0" opacity="' + op + '">';
    const puffs = [[-70, 6, 42], [-34, -12, 52], [14, -16, 58], [58, -2, 44], [88, 10, 30], [-2, 10, 62]];
    for (const p of puffs) g += '<ellipse cx="' + (cx + p[0] * sc) + '" cy="' + (cy + p[1] * sc) + '" rx="' + p[2] * sc + '" ry="' + p[2] * 0.52 * sc + '"/>';
    g += '<rect x="' + (cx - 105 * sc) + '" y="' + cy + '" width="' + 210 * sc + '" height="' + 14 * sc + '" rx="' + 7 * sc + '"/></g>';
    return g;
  }
  add(cloud(140, 128, 0.82, 0.85));
  add(cloud(648, 92, 0.66, 0.8));
  add(cloud(700, 205, 0.5, 0.65));
  add(cloud(96, 262, 0.55, 0.6));
  // birds (simple double-arc silhouettes, no letters)
  function bird(x, y, sc, op) {
    return '<path d="M' + (x - 13 * sc) + ' ' + y + ' Q' + (x - 5 * sc) + ' ' + (y - 9 * sc) + ' ' + x + ' ' + y +
      ' Q' + (x + 5 * sc) + ' ' + (y - 9 * sc) + ' ' + (x + 13 * sc) + ' ' + y + '" fill="none" stroke="#7a4d16" stroke-width="' + (3 * sc) + '" stroke-linecap="round" opacity="' + op + '"/>';
  }
  add(bird(150, 168, 1, 0.55) + bird(196, 140, 0.7, 0.45) + bird(628, 150, 0.85, 0.5) + bird(676, 122, 0.6, 0.4));

  // ================= SKYLINE (silhouette band) =================
  const SIL = '#8a6238', SIL_D = '#75512c';
  // engine shed, left
  add('<g fill="' + SIL + '">'
    + '<path d="M28 470 L28 372 L150 322 L272 372 L272 470 Z"/>'
    + '<path d="M14 378 L150 318 L286 378 L272 396 L150 344 L28 396 Z" fill="' + SIL_D + '"/>'
    + '</g>');
  // shed arch doorway + windows
  add('<path d="M104 470 L104 408 A46 40 0 0 1 196 408 L196 470 Z" fill="#5d3f1f"/>');
  add('<path d="M116 470 L116 412 A34 30 0 0 1 184 412 L184 470 Z" fill="#46300f" opacity="0.85"/>');
  for (const wx of [52, 226]) add('<rect x="' + wx + '" y="402" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
  // chimneys + smoke
  function chimney(x, top, w) {
    let g = '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + (470 - top) + '" fill="' + SIL + '"/>' +
      '<rect x="' + (x - 4) + '" y="' + (top - 10) + '" width="' + (w + 8) + '" height="14" rx="3" fill="' + SIL_D + '"/>';
    let sx = x + w / 2, sy = top - 22;
    for (let i = 0; i < 6; i++) { g += '<circle cx="' + (sx + i * rr(-3, 9) + i * 5) + '" cy="' + (sy - i * 17) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.5 - i * 0.05) + '"/>'; }
    return g;
  }
  add(chimney(306, 318, 26));
  add(chimney(508, 288, 30));
  // water tower, right
  add('<g stroke="' + SIL_D + '" stroke-width="7" stroke-linecap="round">'
    + '<path d="M600 470 L622 372"/><path d="M724 470 L702 372"/><path d="M628 470 L646 372"/><path d="M696 470 L678 372"/>'
    + '<path d="M606 428 L718 428" stroke-width="5"/><path d="M612 452 L712 380" stroke-width="4"/><path d="M712 452 L612 380" stroke-width="4"/></g>');
  add('<path d="M584 372 L584 316 Q584 300 600 300 L724 300 Q740 300 740 316 L740 372 Q662 388 584 372 Z" fill="' + SIL + '"/>');
  add('<path d="M572 302 L662 258 L752 302 L736 312 L662 272 L588 312 Z" fill="' + SIL_D + '"/>');
  add('<rect x="654" y="372" width="16" height="66" fill="' + SIL_D + '"/>');
  add('<circle cx="662" cy="330" r="11" fill="#ffe9ae" opacity="0.9"/>');

  // ================= GROUND =================
  add('<rect x="0" y="462" width="800" height="738" fill="url(#ground)"/>');
  // soft ground shading patches
  for (let i = 0; i < 26; i++) {
    add('<ellipse cx="' + rr(20, 780).toFixed(0) + '" cy="' + rr(500, 1180).toFixed(0) + '" rx="' + rr(40, 130).toFixed(0) + '" ry="' + rr(10, 30).toFixed(0) + '" fill="#5d4630" opacity="' + rr(0.05, 0.13).toFixed(2) + '"/>');
  }

  // ================= TRACKS =================
  const VP = [400, 474];
  function track(bx, hw, n, seedSkip) {
    let g = '';
    // ballast bed
    g += '<path d="M' + (bx - hw * 1.62) + ' 1200 L' + (VP[0] - 13) + ' ' + VP[1] + ' L' + (VP[0] + 13) + ' ' + VP[1] + ' L' + (bx + hw * 1.62) + ' 1200 Z" fill="#7d6242"/>';
    g += '<path d="M' + (bx - hw * 1.4) + ' 1200 L' + (VP[0] - 9) + ' ' + VP[1] + ' L' + (VP[0] + 9) + ' ' + VP[1] + ' L' + (bx + hw * 1.4) + ' 1200 Z" fill="#86694a"/>';
    // sleepers
    for (let i = 0; i < n; i++) {
      const t = Math.pow(i / n, 1.32), y = 1200 - (1200 - VP[1]) * t;
      const x = bx + (VP[0] - bx) * t, halfW = hw * (1 - t) + 3, hgt = Math.max(2.4, 15 * (1 - t) + 2);
      const w = halfW * 1.52;
      g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + hgt.toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="#6e4f30"/>';
      g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + (hgt * 0.38).toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="#86643f" opacity="0.8"/>';
    }
    // rails (tapered quads) + top highlight
    for (const sgn of [-1, 1]) {
      const bxr = bx + sgn * hw, vxr = VP[0] + sgn * 5;
      const wBot = 8.5, wTop = 1.6;
      g += '<path d="M' + (bxr - wBot / 2) + ' 1200 L' + (bxr + wBot / 2) + ' 1200 L' + (vxr + wTop / 2) + ' ' + VP[1] + ' L' + (vxr - wTop / 2) + ' ' + VP[1] + ' Z" fill="#66757c"/>';
      g += '<path d="M' + (bxr - wBot * 0.22) + ' 1200 L' + (bxr + wBot * 0.1) + ' 1200 L' + (vxr + wTop * 0.1) + ' ' + VP[1] + ' L' + (vxr - wTop * 0.22) + ' ' + VP[1] + ' Z" fill="#d7e3e8" opacity="0.85"/>';
    }
    return g;
  }
  add(track(52, 74, 15));
  add(track(748, 74, 15));
  add(track(400, 92, 17));
  // ballast speckle texture over the beds
  {
    let g = '';
    for (let i = 0; i < 750; i++) {
      const y = 500 + Math.pow(R(), 0.8) * 690, x = rr(8, 792);
      const cols = ['#5d4630', '#a5875f', '#c2a878', '#4e3823'];
      g += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + rr(1.6, 5.2).toFixed(1) + '" ry="' + rr(1, 3).toFixed(1) + '" fill="' + cols[(R() * 4) | 0] + '" opacity="' + rr(0.25, 0.5).toFixed(2) + '"/>';
    }
    add(g);
  }
  // distant fence rows converging to VP (posts + one wire each side)
  for (const sgn of [-1, 1]) {
    let g = '', prev = null;
    for (let i = 0; i < 7; i++) {
      const t = i / 7, x = (sgn < 0 ? 18 : 782) + (VP[0] + sgn * 30 - (sgn < 0 ? 18 : 782)) * t;
      const y = 486 + (VP[1] + 4 - 486) * t + 26 * (1 - t), h = 34 * (1 - t) + 7;
      g += '<rect x="' + (x - 2.5 * (1 - t) - 1) + '" y="' + (y - h) + '" width="' + (5 * (1 - t) + 2) + '" height="' + h + '" rx="2" fill="#5d3f1f"/>';
      if (prev) g += '<path d="M' + prev[0] + ' ' + (prev[1] - prev[2] * 0.72) + ' L' + x + ' ' + (y - h * 0.72) + '" stroke="#5d3f1f" stroke-width="2.4" opacity="0.65"/>';
      prev = [x, y, h];
    }
    add(g);
  }
  // telegraph poles receding along the right track
  {
    let g = '';
    const poles = [[668, 668, 128], [572, 556, 88], [516, 500, 58]];
    let tops = [];
    for (const p of poles) {
      const [x, y, h] = p, w = h * 0.075;
      g += '<rect x="' + (x - w / 2) + '" y="' + (y - h) + '" width="' + w + '" height="' + h + '" rx="' + w * 0.3 + '" fill="#5d3f1f"/>';
      g += '<rect x="' + (x - h * 0.30) + '" y="' + (y - h + 6) + '" width="' + h * 0.60 + '" height="' + (h * 0.07) + '" rx="3" fill="#5d3f1f"/>';
      g += '<circle cx="' + (x - h * 0.24) + '" cy="' + (y - h + 2) + '" r="' + (h * 0.035 + 1) + '" fill="' + CREAM + '"/>';
      g += '<circle cx="' + (x + h * 0.24) + '" cy="' + (y - h + 2) + '" r="' + (h * 0.035 + 1) + '" fill="' + CREAM + '"/>';
      tops.push([x - h * 0.24, y - h + 2], [x + h * 0.24, y - h + 2]);
    }
    for (let i = 0; i + 2 < tops.length; i += 2) {
      for (const k of [0, 1]) {
        const a = tops[i + k], b = tops[i + 2 + k];
        g += '<path d="M' + a[0] + ' ' + a[1] + ' Q' + ((a[0] + b[0]) / 2) + ' ' + (Math.max(a[1], b[1]) + 13) + ' ' + b[0] + ' ' + b[1] + '" fill="none" stroke="#46300f" stroke-width="2" opacity="0.5"/>';
      }
    }
    add(g);
  }

  // ================= FREIGHT WAGON (left, behind loco) =================
  {
    let g = '<g>';
    g += '<path d="M52 596 L232 584 L244 700 L64 712 Z" fill="url(#wagon)"/>';   // body
    g += '<path d="M40 592 Q146 552 252 580 L246 600 Q146 574 46 610 Z" fill="#7d5027"/>'; // tarp roof
    for (let i = 0; i < 5; i++) { const y = 616 + i * 19; g += '<path d="M58 ' + y + ' L238 ' + (y - 11) + '" stroke="#5d3a1a" stroke-width="3" opacity="0.55"/>'; }
    for (const x of [66, 142, 222]) g += '<path d="M' + x + ' 592 L' + (x + 8) + ' 706" stroke="#5d3a1a" stroke-width="6" opacity="0.6"/>';
    g += '<rect x="128" y="618" width="34" height="52" rx="4" fill="none" stroke="#5d3a1a" stroke-width="4" opacity="0.7"/>';
    g += '<circle cx="96" cy="724" r="25" fill="#33393d"/><circle cx="96" cy="724" r="10" fill="#66757c"/><circle cx="200" cy="718" r="25" fill="#33393d"/><circle cx="200" cy="718" r="10" fill="#66757c"/>';
    g += '<rect x="58" y="700" width="180" height="10" rx="4" fill="#46300f"/>';
    g += '</g>';
    add(g);
  }

  // ================= SIGNAL GANTRY =================
  {
    let g = '<g stroke="#3c4a50" stroke-linecap="round">';
    for (const px of [86, 714]) {
      g += '<path d="M' + (px - 13) + ' 648 L' + (px - 10) + ' 448 M' + (px + 13) + ' 648 L' + (px + 10) + ' 448" stroke-width="8"/>';
      for (let i = 0; i < 5; i++) {
        const y0 = 622 - i * 36, y1 = y0 - 36;
        g += '<path d="M' + (px - 12 + i * 0.7) + ' ' + y0 + ' L' + (px + 12 - i * 0.7) + ' ' + y1 + ' M' + (px + 12 - i * 0.7) + ' ' + y0 + ' L' + (px - 12 + i * 0.7) + ' ' + y1 + '" stroke-width="3.4" opacity="0.85"/>';
      }
    }
    g += '<path d="M73 448 L727 448 M73 420 L727 420" stroke-width="8"/>';
    for (let x = 92; x < 720; x += 36) g += '<path d="M' + x + ' 448 L' + (x + 34) + ' 420" stroke-width="3.2" opacity="0.85"/>';
    g += '<path d="M73 462 L727 462" stroke-width="4" opacity="0.7"/>'; // walkway
    g += '</g>';
    // signal heads: left green lit, centre + right red lit
    const heads = [[238, '#39d353', 2], [400, '#e5484d', 0], [562, '#e5484d', 0]];
    for (const hd of heads) {
      const [hx, lit, li] = hd;
      g += '<rect x="' + (hx - 4) + '" y="448" width="8" height="16" fill="#3c4a50"/>';
      g += '<rect x="' + (hx - 17) + '" y="462" width="34" height="70" rx="10" fill="#26333a" stroke="#141f24" stroke-width="3"/>';
      const lampCols = ['#e5484d', '#f5b82e', '#39d353'];
      for (let i = 0; i < 3; i++) {
        const cy = 478 + i * 20;
        if (i === li) g += '<circle cx="' + hx + '" cy="' + cy + '" r="13" fill="' + lampCols[i] + '" opacity="0.28"/>';
        g += '<circle cx="' + hx + '" cy="' + cy + '" r="6.4" fill="' + (i === li ? lampCols[i] : '#10181c') + '"/>';
        if (i === li) g += '<circle cx="' + (hx - 2) + '" cy="' + (cy - 2) + '" r="2.1" fill="#ffffff" opacity="0.85"/>';
      }
    }
    add(g);
  }

  // ================= SIGNAL BOX (right) =================
  {
    let g = '<g>';
    g += '<rect x="600" y="756" width="164" height="14" rx="4" fill="#5d4630"/>'; // base
    g += '<rect x="606" y="668" width="152" height="92" fill="#e8cf9e"/>';        // lower storey
    g += '<rect x="606" y="668" width="152" height="92" fill="none" stroke="' + INK + '" stroke-width="4"/>';
    for (let i = 1; i < 4; i++) g += '<path d="M606 ' + (668 + i * 23) + ' L758 ' + (668 + i * 23) + '" stroke="#c8a468" stroke-width="2.4" opacity="0.6"/>';
    g += '<rect x="596" y="576" width="172" height="98" fill="#f3e3bd" stroke="' + INK + '" stroke-width="4"/>'; // glazed upper
    g += '<rect x="608" y="588" width="148" height="74" fill="url(#winGlow)"/>';
    for (let i = 0; i <= 4; i++) g += '<rect x="' + (608 + i * 37) + '" y="588" width="5" height="74" fill="' + TEAL + '"/>';
    g += '<rect x="608" y="620" width="148" height="5" fill="' + TEAL + '"/>';
    // tiny lever silhouettes inside the glass
    for (let i = 0; i < 4; i++) g += '<path d="M' + (626 + i * 30) + ' 660 L' + (632 + i * 30) + ' 632" stroke="#7a4d16" stroke-width="4" stroke-linecap="round"/><circle cx="' + (633 + i * 30) + '" cy="630" r="4.4" fill="#b4482e"/>';
    g += '<path d="M586 580 L682 540 L778 580 L764 596 L682 562 L600 596 Z" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="4" stroke-linejoin="round"/>'; // roof
    g += '<rect x="672" y="520" width="20" height="30" rx="4" fill="' + TEAL_D + '"/>'; // chimney pot
    // gear emblem on the lower-storey wall, right of the door
    g += '<path d="' + gearD(716, 716, 16, 11.8, 8, 0.3) + '" fill="url(#brass)" stroke="' + BRASS_INK + '" stroke-width="3"/>';
    g += '<circle cx="716" cy="716" r="5.2" fill="#e8cf9e" stroke="' + BRASS_INK + '" stroke-width="2.4"/>';
    // door + lantern + steps (lower left of the box)
    g += '<rect x="618" y="700" width="30" height="60" rx="4" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="3"/>';
    g += '<circle cx="642" cy="732" r="3" fill="' + BRASS_0 + '"/>';
    g += '<circle cx="668" cy="706" r="17" fill="#ffd98a" opacity="0.3"/>';
    g += '<rect x="660" y="696" width="16" height="21" rx="4" fill="#26333a"/><rect x="664" y="700" width="8" height="10" fill="#ffd98a"/>';
    g += '<path d="M612 760 L652 760 L646 770 L618 770 Z" fill="#86643f"/>';
    // notice board on two posts, blank papers (no letters)
    g += '<rect x="540" y="748" width="7" height="42" fill="#5d3f1f"/><rect x="578" y="748" width="7" height="42" fill="#5d3f1f"/>';
    g += '<g transform="rotate(-2 560 742)"><rect x="528" y="700" width="66" height="50" rx="5" fill="#f8efdb" stroke="' + INK + '" stroke-width="3.4"/>';
    g += '<rect x="537" y="709" width="20" height="26" rx="2" fill="#ffffff" stroke="#cbb894" stroke-width="1.6"/>';
    g += '<rect x="563" y="709" width="20" height="26" rx="2" fill="#fdf3da" stroke="#cbb894" stroke-width="1.6"/>';
    g += '<rect x="550" y="716" width="7" height="7" rx="3.5" fill="' + RUST_1 + '"/></g>';
    g += '</g>';
    add(g);
  }

  // ================= LOCOMOTIVE (hero, front view) =================
  {
    let g = '<g>';
    // ground shadow
    g += '<ellipse cx="400" cy="1006" rx="215" ry="30" fill="#3d2c16" opacity="0.30"/>';
    // side tanks
    for (const sgn of [-1, 1]) {
      const x = sgn < 0 ? 210 : 538;
      g += '<rect x="' + x + '" y="646" width="54" height="192" rx="12" fill="url(#teal)" stroke="' + TEAL_D + '" stroke-width="5"/>';
      g += '<rect x="' + (x + 9) + '" y="660" width="36" height="120" rx="8" fill="none" stroke="' + TEAL_D + '" stroke-width="3" opacity="0.65"/>';
      for (let i = 0; i < 4; i++) g += '<circle cx="' + (x + 27) + '" cy="' + (672 + i * 34) + '" r="3" fill="' + TEAL_D + '" opacity="0.8"/>';
    }
    // wheels peeking behind the pilot
    for (const wx of [272, 528]) {
      g += '<circle cx="' + wx + '" cy="958" r="60" fill="#2c3438" stroke="#171d20" stroke-width="5"/>';
      for (let i = 0; i < 8; i++) { const p = polar(wx, 958, 50, i * Math.PI / 4 + 0.2); g += '<path d="M' + wx + ' 958 L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + '" stroke="#7e8c93" stroke-width="7"/>'; }
      g += '<circle cx="' + wx + '" cy="958" r="15" fill="#66757c" stroke="#171d20" stroke-width="4"/>';
    }
    // chimney + dome (behind boiler face)
    g += '<path d="M400 560 m-34 0 a34 30 0 0 1 68 0 Z" fill="url(#brass)" stroke="' + BRASS_INK + '" stroke-width="4"/>'; // dome
    g += '<path d="M372 512 L428 512 L420 566 L380 566 Z" fill="#20565e" stroke="#0b3238" stroke-width="5" stroke-linejoin="round"/>';
    g += '<ellipse cx="400" cy="510" rx="36" ry="10" fill="#2c6a72" stroke="#0b3238" stroke-width="4"/>';
    g += '<ellipse cx="400" cy="508" rx="24" ry="6" fill="#10181c"/>';
    // boiler / smokebox front
    g += '<circle cx="400" cy="716" r="136" fill="#2c4a52" stroke="#16323a" stroke-width="6"/>';
    g += '<circle cx="400" cy="716" r="112" fill="url(#teal)"/>';
    g += '<circle cx="400" cy="716" r="112" fill="none" stroke="' + TEAL_D + '" stroke-width="5"/>';
    // door rivets
    for (let i = 0; i < 28; i++) { const p = polar(400, 716, 122, i * Math.PI * 2 / 28); g += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.4" fill="#0b3238"/><circle cx="' + (p[0] - 1).toFixed(1) + '" cy="' + (p[1] - 1).toFixed(1) + '" r="1.2" fill="#9fd8dc" opacity="0.8"/>'; }
    // door dart + spokes
    g += '<circle cx="400" cy="716" r="21" fill="url(#brass)" stroke="' + BRASS_INK + '" stroke-width="4"/>';
    for (let i = 0; i < 3; i++) { const p = polar(400, 716, 44, i * Math.PI * 2 / 3 - Math.PI / 2); g += '<path d="M400 716 L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + '" stroke="' + BRASS_1 + '" stroke-width="7" stroke-linecap="round"/>'; }
    g += '<circle cx="400" cy="716" r="9" fill="' + BRASS_2 + '" stroke="' + BRASS_INK + '" stroke-width="3"/>';
    // hinges (right of door)
    for (const hy of [664, 768]) g += '<rect x="496" y="' + hy + '" width="26" height="15" rx="5" fill="#20565e" stroke="#0b3238" stroke-width="3.4"/>';
    // handrail across the door
    g += '<path d="M302 716 L498 716" stroke="#d7e3e8" stroke-width="5" stroke-linecap="round" opacity="0.9"/>';
    for (const hx of [302, 498]) g += '<circle cx="' + hx + '" cy="716" r="6" fill="#9fb3ba" stroke="#0b3238" stroke-width="2.6"/>';
    // blank brass oval plate (no numbers, ever)
    g += '<ellipse cx="400" cy="796" rx="31" ry="18" fill="url(#brass)" stroke="' + BRASS_INK + '" stroke-width="3.6"/>';
    g += '<ellipse cx="400" cy="796" rx="22" ry="11" fill="none" stroke="' + BRASS_INK + '" stroke-width="2" opacity="0.7"/>';
    // headlamp on top of the smokebox
    g += '<circle cx="400" cy="586" r="46" fill="#ffd98a" opacity="0.30"/>';
    g += '<rect x="374" y="556" width="52" height="58" rx="10" fill="url(#brass)" stroke="' + BRASS_INK + '" stroke-width="4.4"/>';
    g += '<circle cx="400" cy="585" r="17" fill="url(#lampGlow)"/>';
    g += '<circle cx="400" cy="585" r="17" fill="none" stroke="' + BRASS_INK + '" stroke-width="3"/>';
    g += '<circle cx="394" cy="579" r="5.4" fill="#ffffff" opacity="0.9"/>';
    g += '<rect x="388" y="544" width="24" height="12" rx="5" fill="' + BRASS_2 + '" stroke="' + BRASS_INK + '" stroke-width="3"/>';
    // running board + buffer beam
    g += '<rect x="192" y="830" width="416" height="20" rx="6" fill="#37474e" stroke="#1d292e" stroke-width="4"/>';
    g += '<rect x="206" y="850" width="388" height="42" rx="8" fill="url(#rust)" stroke="' + RUST_INK + '" stroke-width="5"/>';
    for (const bx of [266, 534]) {
      g += '<rect x="' + (bx - 17) + '" y="858" width="34" height="24" rx="5" fill="#26333a"/>';
      g += '<circle cx="' + bx + '" cy="870" r="16" fill="#8d9aa0" stroke="#26333a" stroke-width="4"/>';
      g += '<circle cx="' + (bx - 4) + '" cy="865" r="5" fill="#e8f0f2"/>';
    }
    // small side lamps on the beam ends
    for (const lx of [212, 588]) {
      g += '<rect x="' + (lx - 10) + '" y="838" width="20" height="24" rx="5" fill="url(#brass)" stroke="' + BRASS_INK + '" stroke-width="3"/>';
      g += '<circle cx="' + lx + '" cy="850" r="5.6" fill="#fff3cf"/>';
    }
    // cowcatcher / pilot: frame + slats
    g += '<path d="M246 892 L554 892 L406 1008 L394 1008 Z" fill="' + RUST_2 + '" opacity="0.28"/>';
    for (let i = 0; i <= 8; i++) {
      const tx = 262 + i * 34.5, bx2 = 400 + (tx - 400) * 0.16;
      g += '<path d="M' + tx + ' 894 L' + bx2.toFixed(1) + ' 1002" stroke="' + RUST_1 + '" stroke-width="11" stroke-linecap="round"/>';
    }
    g += '<path d="M240 890 L560 890 L560 904 L240 904 Z" fill="' + RUST_1 + '"/>';
    g += '<path d="M388 1000 L412 1000 L406 1014 L394 1014 Z" fill="' + RUST_INK + '"/>';
    // cylinder steam wisps
    for (const sgn of [-1, 1]) {
      for (let i = 0; i < 4; i++) g += '<circle cx="' + (400 + sgn * (168 + i * 17)) + '" cy="' + (884 + i * 13) + '" r="' + (9 + i * 3.4) + '" fill="#ffffff" opacity="' + (0.5 - i * 0.09) + '"/>';
    }
    // main steam plume from the chimney
    {
      const puffs = [[388, 464, 21, .78], [408, 440, 27, .72], [382, 408, 33, .66], [352, 372, 26, .6], [368, 332, 38, .52], [322, 298, 30, .45], [338, 256, 36, .37], [296, 222, 27, .3]];
      for (const p of puffs) g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="#fffaf0" opacity="' + p[3] + '"/>';
    }
    g += '</g>';
    add(g);
  }

  // ================= FOREGROUND =================
  {
    let g = '';
    // spare rail lying diagonally, bottom-left
    g += '<path d="M18 1172 L306 1096 L312 1112 L24 1190 Z" fill="#66757c"/>';
    g += '<path d="M22 1176 L308 1101" stroke="#d7e3e8" stroke-width="3.4" opacity="0.8"/>';
    for (const fx of [70, 218]) {
      g += '<rect x="' + fx + '" y="' + (1152 - fx * 0.09) + '" width="34" height="17" rx="4" fill="#4c5a60" transform="rotate(-14 ' + fx + ' 1155)"/>';
      for (const b of [[0, 0], [22, -3]]) g += '<circle cx="' + (fx + 7 + b[0]) + '" cy="' + (1158 - fx * 0.09 + b[1]) + '" r="3.2" fill="#26333a"/>';
    }
    // stacked spare sleepers, bottom-left
    for (let i = 0; i < 4; i++) {
      const y = 1012 + i * 27, x = 38 + (i % 2) * 14;
      g += '<rect x="' + x + '" y="' + y + '" width="176" height="24" rx="5" fill="' + (i % 2 ? '#77572f' : '#86643f') + '" stroke="#543e20" stroke-width="3"/>';
      g += '<ellipse cx="' + (x + 164) + '" cy="' + (y + 12) + '" rx="6" ry="8" fill="none" stroke="#543e20" stroke-width="2.2" opacity="0.7"/>';
    }
    // switch stand, right of the centre track
    g += '<rect x="566" y="1052" width="34" height="18" rx="4" fill="#37474e"/>';
    g += '<rect x="579" y="986" width="8" height="70" fill="#37474e"/>';
    g += '<circle cx="583" cy="968" r="19" fill="' + CREAM + '" stroke="#26333a" stroke-width="4"/>';
    g += '<path d="M564 968 A19 19 0 0 1 602 968 Z" fill="#e5484d"/>';
    g += '<circle cx="583" cy="968" r="4" fill="#26333a"/>';
    g += '<path d="M583 986 L612 1032" stroke="#37474e" stroke-width="6" stroke-linecap="round"/>';
    g += '<circle cx="614" cy="1036" r="7" fill="' + RUST_1 + '" stroke="' + RUST_INK + '" stroke-width="3"/>';
    // crates + barrel + cat, bottom-right
    g += '<rect x="636" y="1024" width="118" height="92" rx="6" fill="#a9743f" stroke="#5d3a1a" stroke-width="4"/>';
    g += '<path d="M636 1070 L754 1070 M695 1024 L695 1116" stroke="#5d3a1a" stroke-width="3.4" opacity="0.65"/>';
    g += '<path d="M642 1030 L748 1110 M748 1030 L642 1110" stroke="#5d3a1a" stroke-width="3" opacity="0.4"/>';
    g += '<rect x="656" y="944" width="100" height="82" rx="6" fill="#b5854e" stroke="#5d3a1a" stroke-width="4"/>';
    g += '<path d="M656 985 L756 985 M706 944 L706 1026" stroke="#5d3a1a" stroke-width="3.4" opacity="0.65"/>';
    // barrel
    g += '<path d="M560 1046 Q548 1090 560 1134 L612 1134 Q624 1090 612 1046 Z" fill="#8a5a2e" stroke="#543e20" stroke-width="4"/>';
    for (const by of [1064, 1090, 1116]) g += '<path d="M' + (by === 1090 ? 550 : 554) + ' ' + by + ' L' + (by === 1090 ? 622 : 618) + ' ' + by + '" stroke="#3f2c12" stroke-width="5"/>';
    for (let i = 0; i < 4; i++) g += '<path d="M' + (568 + i * 12) + ' 1050 L' + (568 + i * 12) + ' 1130" stroke="#543e20" stroke-width="2.2" opacity="0.55"/>';
    // the cat, asleep on the top crate
    g += '<g fill="#33565e">'
      + '<ellipse cx="706" cy="934" rx="30" ry="13"/>'
      + '<circle cx="680" cy="926" r="12.5"/>'
      + '<path d="M671 918 L668 906 L679 913 Z"/><path d="M688 917 L692 906 L696 915 Z"/>'
      + '<path d="M734 938 Q752 934 748 920" fill="none" stroke="#33565e" stroke-width="6.5" stroke-linecap="round"/>'
      + '</g>';
    g += '<path d="M674 926 Q679 929 684 926" fill="none" stroke="#12262b" stroke-width="2.2" stroke-linecap="round"/>';
    // scattered gears + bolts on the ballast
    g += '<path d="' + gearD(298, 1112, 27, 20, 8, 0.4) + '" fill="url(#brass)" stroke="' + BRASS_INK + '" stroke-width="3.6"/>';
    g += '<circle cx="298" cy="1112" r="8.6" fill="#86643f" stroke="' + BRASS_INK + '" stroke-width="3"/>';
    g += '<path d="' + gearD(352, 1140, 17, 12.5, 8, 0.9) + '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3"/>';
    g += '<circle cx="352" cy="1140" r="5.2" fill="#86643f" stroke="#4c5a60" stroke-width="2.4"/>';
    for (const b of [[392, 1126], [420, 1152], [262, 1158]]) g += '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="5.6" fill="#4c5a60"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="2.2" fill="#26333a"/>';
    // puddle with a sun glint, lower-left centre
    g += '<ellipse cx="292" cy="1080" rx="72" ry="17" fill="#ffe1a0" opacity="0.30"/>';
    g += '<ellipse cx="278" cy="1076" rx="38" ry="8" fill="#fff3cf" opacity="0.4"/>';
    add(g);
  }
  // grass tufts along the beds and around the yard furniture
  {
    let g = '<g stroke="#3e7d4c" stroke-linecap="round" fill="none">';
    const spots = [];
    for (let i = 0; i < 90 && spots.length < 30; i++) {
      const x = rr(16, 784), y = rr(520, 1180);
      if (x > 190 && x < 615 && y > 500 && y < 1030) continue;   // keep the hero clear
      if (x > 590 && x < 790 && y > 520 && y < 800) continue;    // keep the signal box clear
      if (x > 30 && x < 265 && y > 545 && y < 745) continue;     // keep the wagon clear
      spots.push([x, y]);
    }
    for (const sp of spots) {
      const [x, y] = sp, sc = rr(0.7, 1.25);
      for (let b = -2; b <= 2; b++) g += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' Q' + (x + b * 5 * sc).toFixed(0) + ' ' + (y - 9 * sc).toFixed(0) + ' ' + (x + b * 8.5 * sc).toFixed(0) + ' ' + (y - 15 * sc).toFixed(0) + '" stroke-width="' + (2.6 * sc).toFixed(1) + '" opacity="0.8"/>';
    }
    add(g + '</g>');
  }
  // unify: soft top light + gentle vignette
  add('<rect x="0" y="0" width="800" height="1200" fill="url(#vig)"/>');

  const DEFS =
    '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#ffe9ad"/><stop offset="0.55" stop-color="#f9c168"/><stop offset="1" stop-color="#f2a83e"/></linearGradient>' +
    '<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#9a7c52"/><stop offset="0.4" stop-color="#86694a"/><stop offset="1" stop-color="#6b4f30"/></linearGradient>' +
    '<linearGradient id="teal" x1="0" y1="0" x2="0.35" y2="1">' +
      '<stop offset="0" stop-color="#2b9aa4"/><stop offset="0.55" stop-color="' + TEAL_L + '"/><stop offset="1" stop-color="' + TEAL + '"/></linearGradient>' +
    '<linearGradient id="brass" x1="0" y1="0" x2="0.45" y2="1">' +
      '<stop offset="0" stop-color="' + BRASS_0 + '"/><stop offset="0.55" stop-color="' + BRASS_1 + '"/><stop offset="1" stop-color="' + BRASS_2 + '"/></linearGradient>' +
    '<linearGradient id="rust" x1="0" y1="0" x2="0.3" y2="1">' +
      '<stop offset="0" stop-color="' + RUST_0 + '"/><stop offset="0.55" stop-color="' + RUST_1 + '"/><stop offset="1" stop-color="' + RUST_2 + '"/></linearGradient>' +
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

  const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200">' +
    '<defs>' + DEFS + '</defs>' + S + '</svg>';
  
  return SVG;
 })();
 // ---- waves A-C: the other 29 murals of levels 1-300, ported
 // byte-identically from the wave art modules (murals-wave-a/b/c.js).
 // Each wave keeps its own shared helpers inside its own block, so a
 // scene builds exactly as it did in its preview module.
 (function(){
  // wave A shared helpers, verbatim from murals-wave-a.js
  // ---------- shared helpers (same toolkit as designs-mural.js) ----------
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
  function cloud(cx, cy, sc, op, fill) {
    let g = '<g fill="' + (fill || '#ffffff') + '" opacity="' + op + '">';
    const puffs = [[-70, 6, 42], [-34, -12, 52], [14, -16, 58], [58, -2, 44], [88, 10, 30], [-2, 10, 62]];
    for (const p of puffs) g += '<ellipse cx="' + (cx + p[0] * sc) + '" cy="' + (cy + p[1] * sc) + '" rx="' + p[2] * sc + '" ry="' + (p[2] * 0.52 * sc) + '"/>';
    g += '<rect x="' + (cx - 105 * sc) + '" y="' + cy + '" width="' + 210 * sc + '" height="' + 14 * sc + '" rx="' + 7 * sc + '"/></g>';
    return g;
  }
  function bird(x, y, sc, op, col) {
    return '<path d="M' + (x - 13 * sc) + ' ' + y + ' Q' + (x - 5 * sc) + ' ' + (y - 9 * sc) + ' ' + x + ' ' + y +
      ' Q' + (x + 5 * sc) + ' ' + (y - 9 * sc) + ' ' + (x + 13 * sc) + ' ' + y + '" fill="none" stroke="' + (col || '#5a6b8c') + '" stroke-width="' + (3 * sc) + '" stroke-linecap="round" opacity="' + op + '"/>';
  }
  // generic texture field of small ellipses (stones, petals, sparkles, stars)
  function speck(R, n, x0, x1, y0, y1, cols, r0, r1, o0, o1, pow) {
    let g = '';
    for (let i = 0; i < n; i++) {
      const y = y0 + Math.pow(R(), pow || 1) * (y1 - y0), x = x0 + R() * (x1 - x0);
      g += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + (r0 + R() * (r1 - r0)).toFixed(1) + '" ry="' + ((r0 + R() * (r1 - r0)) * 0.6).toFixed(1) + '" fill="' + cols[(R() * cols.length) | 0] + '" opacity="' + (o0 + R() * (o1 - o0)).toFixed(2) + '"/>';
    }
    return g;
  }
  // perspective cobble plaza: rows of stones growing toward the viewer
  function cobbles(R, cx, y0, y1, hw0, hw1, cols, rows) {
    let g = '';
    rows = rows || 24;
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1), y = y0 + (y1 - y0) * Math.pow(t, 1.25);
      const hw = hw0 + (hw1 - hw0) * t, sh = 7 + 21 * t, sw = sh * (2.1 + R() * 0.5);
      const n = Math.max(3, Math.round((2 * hw) / (sw * 0.92)));
      for (let j = 0; j < n; j++) {
        const x = cx - hw + (j + 0.5 + (i % 2 ? 0.24 : -0.1)) * (2 * hw / n) + (R() - 0.5) * 3;
        g += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + (sw * 0.46).toFixed(1) + '" ry="' + (sh * 0.42).toFixed(1) + '" fill="' + cols[(R() * cols.length) | 0] + '" opacity="' + (0.5 + R() * 0.4).toFixed(2) + '"/>';
      }
    }
    return g;
  }
  // grass tufts with exclusion rects [x0,y0,x1,y1]
  function grass(R, n, avoid, col) {
    let g = '<g stroke="' + (col || '#3e7d4c') + '" stroke-linecap="round" fill="none">', placed = 0, guard = 0;
    while (placed < n && guard++ < n * 40) {
      const x = 14 + R() * 772, y = 480 + R() * 700;
      if (avoid && avoid.some(a => x > a[0] && x < a[2] && y > a[1] && y < a[3])) continue;
      const sc = 0.7 + R() * 0.55;
      for (let b = -2; b <= 2; b++) g += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' Q' + (x + b * 5 * sc).toFixed(0) + ' ' + (y - 9 * sc).toFixed(0) + ' ' + (x + b * 8.5 * sc).toFixed(0) + ' ' + (y - 15 * sc).toFixed(0) + '" stroke-width="' + (2.6 * sc).toFixed(1) + '" opacity="0.8"/>';
      placed++;
    }
    return g + '</g>';
  }
  function grad(id, stops, vert) {
    let s = '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (vert ? 0 : 0.3) + '" y2="1">';
    for (const st of stops) s += '<stop offset="' + st[0] + '" stop-color="' + st[1] + '"/>';
    return s + '</linearGradient>';
  }
  function rad(id, stops) {
    let s = '<radialGradient id="' + id + '" cx="0.5" cy="0.5" r="0.5">';
    for (const st of stops) s += '<stop offset="' + st[0] + '" stop-color="' + st[1] + '" stop-opacity="' + st[2] + '"/>';
    return s + '</radialGradient>';
  }
  const VIG = '<radialGradient id="vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1c08" stop-opacity="0"/><stop offset="1" stop-color="#2c1c08" stop-opacity="0.15"/></radialGradient>';
  const VIGR = '<rect x="0" y="0" width="800" height="1200" fill="url(#vig)"/>';
  const CREAM = '#fff6df';

  // =====================================================================
  // M1 — levels 1-10, SUNNY TOY TOWN (gate 10: Garages). "The Big Garage":
  // a friendly toy garage at morning, doors open, red toy car nosing out.
  // =====================================================================
function buildM1() {
    const R = rng(11010), rr = (a, b) => a + R() * (b - a);
    const P = 'a1';
    let S = ''; const add = s => { S += s; };
    const INK = '#54432a', WOOD = '#a9743f', WOOD_D = '#7d5027';
    // sky (calm top band) + sun + clouds + birds + kite
    add('<rect x="0" y="0" width="800" height="430" fill="url(#' + P + 'sky)"/>');
    add('<circle cx="128" cy="118" r="104" fill="url(#' + P + 'glow)"/>');
    add('<circle cx="128" cy="118" r="60" fill="#fff3b0"/><circle cx="128" cy="118" r="60" fill="none" stroke="#f6c453" stroke-width="6" opacity="0.6"/>');
    add(cloud(430, 96, 0.8, 0.9) + cloud(668, 150, 0.62, 0.8) + cloud(300, 190, 0.5, 0.6));
    add(bird(560, 120, 0.9, 0.5, '#4a6b8a') + bird(610, 96, 0.65, 0.4, '#4a6b8a'));
    // kite with bow tail, upper right sky
    add('<path d="M648 218 Q600 300 560 372" fill="none" stroke="#8a6b4a" stroke-width="2.4" opacity="0.7"/>');
    add('<path d="M648 168 L684 218 L648 268 L612 218 Z" fill="#e8572a"/><path d="M648 168 L684 218 L648 218 Z" fill="#f5b82e"/><path d="M648 218 L684 218 L648 268 Z" fill="#0e7c7b" opacity="0.85"/>');
    for (let i = 0; i < 4; i++) { const t = i / 4, x = 648 - 22 * t - 30 * t * t, y = 268 + 30 * t; add('<path d="M' + x + ' ' + y + ' l-11 -6 l3 9 l-3 9 Z M' + x + ' ' + y + ' l11 -6 l-3 9 l3 9 Z" fill="' + (i % 2 ? '#e8572a' : '#0e7c7b') + '"/>'); }
    // ground: lawn base
    add('<rect x="0" y="400" width="800" height="800" fill="url(#' + P + 'grn)"/>');
    // skyline: toy houses left + right of the garage, one tree
    function house(x, y, w, h, wall, roof) {
      let g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + wall + '" stroke="' + INK + '" stroke-width="3.4"/>';
      g += '<path d="M' + (x - 10) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y - h * 0.52) + ' L' + (x + w + 10) + ' ' + y + ' L' + (x + w - 4) + ' ' + (y + 10) + ' L' + (x + w / 2) + ' ' + (y - h * 0.38) + ' L' + (x + 4) + ' ' + (y + 10) + ' Z" fill="' + roof + '"/>';
      for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < Math.floor(w / 22); c2++) g += '<path d="M' + (x + 6 + c2 * 22) + ' ' + (y - 6 - r2 * 13) + ' q11 9 22 0" fill="none" stroke="rgba(0,0,0,0.18)" stroke-width="3"/>';
      g += '<circle cx="' + (x + w * 0.3) + '" cy="' + (y + h * 0.42) + '" r="11" fill="#fff3cf" stroke="' + INK + '" stroke-width="3"/>';
      g += '<rect x="' + (x + w * 0.58) + '" y="' + (y + h * 0.3) + '" width="' + w * 0.24 + '" height="' + h * 0.7 + '" rx="6" fill="' + WOOD + '" stroke="' + INK + '" stroke-width="3"/>';
      g += '<rect x="' + (x + w * 0.68) + '" y="' + (y - h * 0.52) + '" width="14" height="26" fill="#c2a878" stroke="' + INK + '" stroke-width="2.6"/>';
      return g;
    }
    add(house(18, 402, 108, 96, '#ffe3ec', '#e8572a'));
    add(house(668, 396, 116, 104, '#e3f2ff', '#0e7c7b'));
    // tree, left
    add('<rect x="146" y="428" width="16" height="58" rx="6" fill="' + WOOD_D + '"/>');
    add('<circle cx="154" cy="392" r="46" fill="#57a85a"/><circle cx="118" cy="416" r="32" fill="#4c9a50"/><circle cx="192" cy="414" r="30" fill="#63b468"/>');
    for (let i = 0; i < 7; i++) add('<circle cx="' + rr(118, 192).toFixed(0) + '" cy="' + rr(366, 424).toFixed(0) + '" r="5.4" fill="#e23b3b"/>');
    // picket fences behind the plaza
    for (const fx of [[8, 492], [600, 492]]) {
      let g = '<g fill="#fff6df" stroke="#cbb894" stroke-width="2">';
      g += '<rect x="' + fx[0] + '" y="' + (fx[1] + 14) + '" width="192" height="7" rx="3"/><rect x="' + fx[0] + '" y="' + (fx[1] + 34) + '" width="192" height="7" rx="3"/>';
      for (let i = 0; i < 12; i++) g += '<path d="M' + (fx[0] + 4 + i * 16) + ' ' + (fx[1] + 48) + ' L' + (fx[0] + 4 + i * 16) + ' ' + fx[1] + ' L' + (fx[0] + 11 + i * 16) + ' ' + (fx[1] - 8) + ' L' + (fx[0] + 18 + i * 16) + ' ' + fx[1] + ' L' + (fx[0] + 18 + i * 16) + ' ' + (fx[1] + 48) + ' Z"/>';
      add(g + '</g>');
    }
    // plaza cobbles in front of the garage
    add(cobbles(R, 400, 660, 1180, 150, 396, ['#d9c39a', '#cbb489', '#e6d3a8', '#bfa87c'], 36));
    add(speck(R, 280, 10, 790, 900, 1190, ['#8a6b4a', '#6e5638', '#a5875f'], 1.6, 4.6, 0.10, 0.22));
    // ---- THE GARAGE (hero) ----
    {
      let g = '';
      g += '<rect x="196" y="452" width="408" height="330" fill="#fff1d6" stroke="' + INK + '" stroke-width="5"/>';
      for (let i = 1; i < 6; i++) g += '<path d="M196 ' + (452 + i * 55) + ' L604 ' + (452 + i * 55) + '" stroke="#e3cf9f" stroke-width="3" opacity="0.7"/>';
      g += '<path d="M194 484 L400 356 L606 484 Z" fill="#fff1d6"/>'; // gable infill
      // roof with tile rows
      g += '<path d="M168 458 L400 356 L632 458 L606 484 L400 388 L194 484 Z" fill="#e8572a" stroke="#b23c14" stroke-width="4" stroke-linejoin="round"/>';
      for (let r2 = 0; r2 < 5; r2++) { const y = 452 - r2 * 17, inset = 26 + r2 * 40; for (let x = 196 + inset; x < 604 - inset; x += 30) g += '<path d="M' + x + ' ' + y + ' q15 11 30 0" fill="none" stroke="rgba(120,40,10,0.35)" stroke-width="4"/>'; }
      g += '<rect x="382" y="330" width="36" height="34" rx="5" fill="#c2a878" stroke="' + INK + '" stroke-width="3"/>'; // chimney
      // blank sign board under the eaves (no letters, ever)
      g += '<rect x="316" y="470" width="168" height="40" rx="12" fill="#0e7c7b" stroke="#0a5a59" stroke-width="4"/>';
      g += '<circle cx="340" cy="490" r="9" fill="#f5b82e"/><circle cx="460" cy="490" r="9" fill="#f5b82e"/>';
      g += '<path d="' + gearD(400, 490, 13, 9.6, 8, 0.3) + '" fill="#ffd98a"/>';
      // doorway: dark interior + swung-open doors
      g += '<rect x="288" y="528" width="224" height="254" fill="#4a3826"/>';
      g += '<rect x="288" y="528" width="224" height="254" fill="none" stroke="' + INK + '" stroke-width="5"/>';
      g += '<path d="M288 528 L238 566 L238 782 L288 782 Z" fill="#c65a35" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>';
      g += '<path d="M512 528 L562 566 L562 782 L512 782 Z" fill="#c65a35" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>';
      for (const dx of [252, 528]) for (let i = 0; i < 3; i++) g += '<rect x="' + dx + '" y="' + (590 + i * 58) + '" width="20" height="40" rx="4" fill="#a03e22" opacity="0.65"/>';
      // interior back wall hint: hanging tools silhouettes
      g += '<circle cx="330" cy="580" r="13" fill="#2e2013"/><rect x="452" y="556" width="10" height="42" rx="4" fill="#2e2013"/><path d="M470 556 l14 0 l0 30 l-14 0 Z" fill="#2e2013"/>';
      // the red toy car nosing out
      g += '<ellipse cx="400" cy="776" rx="118" ry="16" fill="#2e2013" opacity="0.35"/>';
      g += '<path d="M306 782 L306 690 Q306 640 356 628 L444 628 Q494 640 494 690 L494 782 Z" fill="url(#' + P + 'car)"/>';
      g += '<path d="M322 668 Q326 640 356 636 L444 636 Q474 640 478 668 Q400 652 322 668 Z" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3"/>';
      g += '<rect x="394" y="640" width="12" height="22" fill="#7fb6c9"/>';
      for (const hx of [332, 468]) {
        g += '<circle cx="' + hx + '" cy="712" r="24" fill="#ffd98a" opacity="0.35"/>';
        g += '<circle cx="' + hx + '" cy="712" r="16" fill="#fff3cf" stroke="#c98a12" stroke-width="4"/>';
        g += '<circle cx="' + (hx - 4) + '" cy="707" r="5" fill="#ffffff"/>';
      }
      g += '<rect x="362" y="700" width="76" height="26" rx="10" fill="#8d2f24"/>';
      for (let i = 0; i < 5; i++) g += '<rect x="' + (370 + i * 13) + '" y="705" width="6" height="16" rx="3" fill="#d9d9d9" opacity="0.8"/>';
      g += '<rect x="300" y="756" width="200" height="18" rx="9" fill="#e8e8e8" stroke="#9aa4a8" stroke-width="3"/>';
      g += '<rect x="352" y="730" width="96" height="24" rx="8" fill="#fff6df" stroke="#c98a12" stroke-width="3"/>'; // blank plate
      // side windows with flower boxes
      for (const wx of [228, 540]) {
        g += '<rect x="' + wx + '" y="540" width="34" height="44" rx="6" fill="#bfe8f5" stroke="' + INK + '" stroke-width="3.4"/>';
        g += '<path d="M' + wx + ' 562 L' + (wx + 34) + ' 562 M' + (wx + 17) + ' 540 L' + (wx + 17) + ' 584" stroke="' + INK + '" stroke-width="2.6"/>';
        g += '<rect x="' + (wx - 3) + '" y="586" width="40" height="12" rx="5" fill="' + WOOD + '"/>';
        for (let i = 0; i < 4; i++) g += '<circle cx="' + (wx + 4 + i * 9) + '" cy="584" r="4.4" fill="' + (i % 2 ? '#e8572a' : '#f06ba8') + '"/>';
      }
      add(g);
    }
    // tire stack, right foreground
    for (let i = 0; i < 3; i++) {
      const y = 884 - i * 44;
      add('<circle cx="668" cy="' + y + '" r="40" fill="#33393d"/><circle cx="668" cy="' + y + '" r="21" fill="#86694a"/><circle cx="668" cy="' + y + '" r="40" fill="none" stroke="#171d20" stroke-width="4"/>');
      for (let k = 0; k < 8; k++) { const p = polar(668, y, 33, k * Math.PI / 4 + i); add('<path d="M' + p[0].toFixed(0) + ' ' + p[1].toFixed(0) + ' l' + (k % 2 ? 5 : -5) + ' 4" stroke="#4c5a60" stroke-width="4" stroke-linecap="round"/>'); }
    }
    // toolbox + wrench, left foreground
    add('<g><rect x="66" y="930" width="128" height="74" rx="10" fill="#e23b3b" stroke="#8d2f24" stroke-width="4"/>'
      + '<rect x="66" y="930" width="128" height="20" rx="9" fill="#c22e2e"/>'
      + '<path d="M104 930 v-14 a26 14 0 0 1 52 0 v14" fill="none" stroke="#8d2f24" stroke-width="7"/>'
      + '<rect x="118" y="956" width="24" height="16" rx="4" fill="#ffd98a" stroke="#c98a12" stroke-width="3"/>'
      + '<path d="M84 906 l30 22 M96 900 a13 13 0 1 0 12 18 l-8 -12 Z" fill="#8d9aa0" stroke="#4c5a60" stroke-width="3"/></g>');
    // traffic cone + pinwheels
    add('<path d="M566 1004 L586 932 L606 1004 Z" fill="#e8572a"/><rect x="574" y="962" width="24" height="12" fill="#fff6df"/><rect x="556" y="1002" width="60" height="12" rx="5" fill="#c65a35"/>');
    for (const pw of [[238, 872, 0], [586, 838, 1]]) {
      add('<path d="M' + pw[0] + ' ' + pw[1] + ' L' + pw[0] + ' ' + (pw[1] + 66) + '" stroke="' + WOOD_D + '" stroke-width="5" stroke-linecap="round"/>');
      for (let i = 0; i < 4; i++) { const p = polar(pw[0], pw[1], 21, i * Math.PI / 2 + 0.5); add('<path d="M' + pw[0] + ' ' + pw[1] + ' L' + p[0].toFixed(0) + ' ' + p[1].toFixed(0) + ' L' + (pw[0] + (p[1] - pw[1]) * 0.6).toFixed(0) + ' ' + (pw[1] - (p[0] - pw[0]) * 0.6).toFixed(0) + ' Z" fill="' + (i % 2 ? '#f06ba8' : '#f5b82e') + '"/>'); }
      add('<circle cx="' + pw[0] + '" cy="' + pw[1] + '" r="5" fill="#fff6df" stroke="' + INK + '" stroke-width="2.4"/>');
    }
    // toy blocks + ball, bottom foreground (blank faces — no letters)
    for (const b of [[300, 1052, '#0e7c7b'], [356, 1066, '#f5b82e'], [330, 1014, '#e8572a']]) {
      add('<g transform="rotate(' + rr(-9, 9).toFixed(0) + ' ' + b[0] + ' ' + b[1] + ')"><rect x="' + (b[0] - 26) + '" y="' + (b[1] - 26) + '" width="52" height="52" rx="9" fill="' + b[2] + '"/><rect x="' + (b[0] - 15) + '" y="' + (b[1] - 15) + '" width="30" height="30" rx="6" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="4"/></g>');
    }
    add('<circle cx="486" cy="1064" r="27" fill="#f06ba8"/><path d="M462 1052 Q486 1076 510 1052 M470 1044 Q486 1028 502 1044" fill="none" stroke="#fff6df" stroke-width="5"/>');
    // puddle glint
    add('<ellipse cx="560" cy="1112" rx="66" ry="14" fill="#bfe8f5" opacity="0.5"/><ellipse cx="540" cy="1108" rx="30" ry="6" fill="#ffffff" opacity="0.55"/>');
    // flower dots on the lawn + grass
    add(speck(R, 70, 8, 182, 470, 1190, ['#f06ba8', '#f5b82e', '#ffffff', '#e8572a'], 2.2, 4.4, 0.5, 0.95));
    add(speck(R, 70, 618, 792, 470, 1190, ['#f06ba8', '#f5b82e', '#ffffff', '#e8572a'], 2.2, 4.4, 0.5, 0.95));
    add(speck(R, 120, 8, 792, 806, 1190, ['#f06ba8', '#f5b82e', '#ffffff', '#e8572a'], 2.2, 4.4, 0.5, 0.95));
    add(grass(R, 40, [[180, 430, 620, 800], [620, 800, 720, 960], [40, 900, 220, 1030]]));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#8fd0f5'], [0.6, '#c4ecff'], [1, '#eafaff']]) +
      grad(P + 'grn', [[0, '#79c25e'], [0.5, '#5da84c'], [1, '#478a3c']]) +
      grad(P + 'car', [[0, '#f0684e'], [0.55, '#e23b3b'], [1, '#b02a28']]) +
      rad(P + 'glow', [[0, '#fff3cf', 0.9], [1, '#fff3cf', 0]]) + VIG;
    return { defs, body: S };
  }
function buildM2() {
    const R = rng(22020), rr = (a, b) => a + R() * (b - a);
    const P = 'a2';
    let S = ''; const add = s => { S += s; };
    const INK = '#54432a';
    add('<rect x="0" y="0" width="800" height="420" fill="url(#' + P + 'sky)"/>');
    add('<circle cx="688" cy="104" r="88" fill="url(#' + P + 'glow)"/><circle cx="688" cy="104" r="50" fill="#fff3b0"/><circle cx="688" cy="104" r="50" fill="none" stroke="#f6c453" stroke-width="5" opacity="0.6"/>');
    add(cloud(180, 110, 0.75, 0.9) + cloud(430, 76, 0.55, 0.75));
    // bunting strings across the upper scene (flags = elements)
    const flagCols = ['#e8572a', '#f5b82e', '#0e7c7b', '#f06ba8', '#1673b8'];
    function bunt(x0, y0, x1, y1, sag, n, sc) {
      let g = '<path d="M' + x0 + ' ' + y0 + ' Q' + ((x0 + x1) / 2) + ' ' + (Math.max(y0, y1) + sag) + ' ' + x1 + ' ' + y1 + '" fill="none" stroke="#8a6b4a" stroke-width="3"/>';
      for (let i = 1; i < n; i++) {
        const t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
        g += '<path d="M' + (x - 11 * sc) + ' ' + y + ' L' + (x + 11 * sc) + ' ' + y + ' L' + x + ' ' + (y + 26 * sc) + ' Z" fill="' + flagCols[i % 5] + '"/>';
      }
      return g;
    }
    add(bunt(-10, 150, 810, 120, 90, 17, 1) + bunt(-10, 250, 810, 214, 100, 17, 0.9) + bunt(60, 330, 740, 306, 70, 13, 0.75));
    // confetti in the air
    {
      let g = '';
      for (let i = 0; i < 210; i++) g += '<rect x="' + rr(6, 790).toFixed(0) + '" y="' + rr(30, 400).toFixed(0) + '" width="' + rr(5, 9).toFixed(0) + '" height="' + rr(2.4, 4).toFixed(1) + '" rx="1.6" fill="' + flagCols[(R() * 5) | 0] + '" opacity="' + rr(0.5, 0.9).toFixed(2) + '" transform="rotate(' + rr(0, 180).toFixed(0) + ' 400 200)"/>';
      add(g);
    }
    // ground + rooftops band
    add('<rect x="0" y="392" width="800" height="808" fill="url(#' + P + 'grn)"/>');
    for (const h of [[30, 356, '#e8572a'], [150, 368, '#0e7c7b'], [560, 362, '#f5b82e'], [676, 352, '#7a3b8f']]) {
      add('<rect x="' + h[0] + '" y="' + h[1] + '" width="96" height="52" fill="#fff1d6"/><path d="M' + (h[0] - 8) + ' ' + h[1] + ' L' + (h[0] + 48) + ' ' + (h[1] - 40) + ' L' + (h[0] + 104) + ' ' + h[1] + ' Z" fill="' + h[2] + '"/>');
      add('<circle cx="' + (h[0] + 30) + '" cy="' + (h[1] + 24) + '" r="9" fill="#bfe8f5"/><rect x="' + (h[0] + 58) + '" y="' + (h[1] + 14) + '" width="20" height="38" rx="4" fill="#a9743f"/>');
    }
    // street: cobbled sidewalks + perspective road
    add('<ellipse cx="130" cy="880" rx="142" ry="330" fill="#cbb489" opacity="0.3"/><ellipse cx="672" cy="880" rx="142" ry="330" fill="#cbb489" opacity="0.3"/>');
    add(cobbles(R, 130, 560, 1180, 60, 130, ['#d9c39a', '#cbb489', '#e6d3a8'], 30));
    add(cobbles(R, 672, 560, 1180, 60, 130, ['#d9c39a', '#cbb489', '#e6d3a8'], 30));
    add('<path d="M330 470 L470 470 L640 1200 L160 1200 Z" fill="#8d8578"/>');
    add('<path d="M344 470 L456 470 L610 1200 L190 1200 Z" fill="#9a9184"/>');
    for (let i = 0; i < 9; i++) { const t = Math.pow(i / 9, 1.4), y = 500 + t * 660, w = 7 + t * 30, x = 400 + (R() - 0.5) * 4; add('<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + (10 + t * 44) + '" rx="4" fill="#fff6df" opacity="0.85"/>'); }
    // painted star on the road (parade marker)
    add('<path d="M400 986 l17 35 39 5 -28 27 7 39 -35 -19 -35 19 7 -39 -28 -27 39 -5 Z" fill="#f5b82e" opacity="0.55"/>');
    // ---- THE LIMO (hero), crossing lower-middle ----
    {
      let g = '<g>';
      g += '<ellipse cx="400" cy="952" rx="330" ry="26" fill="#3a2c18" opacity="0.28"/>';
      g += '<path d="M96 856 L118 776 Q124 748 158 744 L640 744 Q676 748 686 782 L706 856 Q710 884 682 888 L120 888 Q92 884 96 856 Z" fill="url(#' + P + 'limo)"/>';
      g += '<path d="M150 748 Q400 716 652 748 L646 768 Q400 740 156 768 Z" fill="#fff6df" opacity="0.8"/>'; // roof band
      for (let i = 0; i < 6; i++) { const x = 176 + i * 76; g += '<rect x="' + x + '" y="772" width="56" height="46" rx="14" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3.4"/><circle cx="' + (x + 28) + '" cy="795" r="10" fill="#eafaff" opacity="0.7"/>'; }
      g += '<path d="M104 838 L698 838" stroke="#c98a12" stroke-width="6" opacity="0.85"/>';
      g += '<circle cx="112" cy="812" r="13" fill="#fff3cf" stroke="#c98a12" stroke-width="3.4"/>'; // headlight
      for (const wx of [196, 606]) {
        g += '<circle cx="' + wx + '" cy="892" r="47" fill="#26292c"/><circle cx="' + wx + '" cy="892" r="31" fill="#f3ead2"/><circle cx="' + wx + '" cy="892" r="15" fill="#c98a12"/>';
        for (let k = 0; k < 6; k++) { const p = polar(wx, 892, 24, k * Math.PI / 3 + 0.3); g += '<path d="M' + wx + ' 892 L' + p[0].toFixed(0) + ' ' + p[1].toFixed(0) + '" stroke="#8d9aa0" stroke-width="5"/>'; }
      }
      // little flag on the nose + balloon bunch at the tail
      g += '<path d="M690 744 L690 692" stroke="#8a6b4a" stroke-width="4"/><path d="M690 692 L724 702 L690 714 Z" fill="#e8572a"/>';
      for (let i = 0; i < 5; i++) { const bx = 66 + (i % 3) * 16, by = 700 - ((i / 3) | 0) * 34 - (i % 2) * 10; g += '<path d="M96 770 Q' + bx + ' ' + (by + 30) + ' ' + bx + ' ' + (by + 16) + '" fill="none" stroke="#8a6b4a" stroke-width="2"/><ellipse cx="' + bx + '" cy="' + by + '" rx="17" ry="21" fill="' + flagCols[i % 5] + '"/><path d="M' + bx + ' ' + (by + 21) + ' l-4 7 l8 0 Z" fill="' + flagCols[i % 5] + '"/>'; }
      g += '</g>';
      add(g);
    }
    // tour bus behind, upper right of the road
    add('<g><rect x="556" y="486" width="168" height="96" rx="16" fill="#f5b82e" stroke="#c98a12" stroke-width="4"/>'
      + '<rect x="570" y="500" width="64" height="36" rx="8" fill="#bfe8f5"/><rect x="644" y="500" width="64" height="36" rx="8" fill="#bfe8f5"/>'
      + '<rect x="570" y="546" width="140" height="12" rx="6" fill="#fff6df"/>'
      + '<circle cx="592" cy="586" r="17" fill="#26292c"/><circle cx="688" cy="586" r="17" fill="#26292c"/>'
      + '<circle cx="592" cy="586" r="7" fill="#c98a12"/><circle cx="688" cy="586" r="7" fill="#c98a12"/></g>');
    // toy crowd along the sidewalks
    const skin = ['#f6c89f', '#c98d64', '#8a5a3b', '#ffe0bd'];
    for (let i = 0; i < 15; i++) {
      const left = i % 2 === 0, x = left ? rr(36, 196) : rr(604, 764), y = rr(620, 1120), c = flagCols[(R() * 5) | 0];
      if (x > 80 && x < 720 && y > 690 && y < 965) continue; // keep the crowd off the limo
      let p = '<circle cx="' + x.toFixed(0) + '" cy="' + (y - 34).toFixed(0) + '" r="13" fill="' + skin[(R() * 4) | 0] + '"/>';
      p += '<path d="M' + (x - 15).toFixed(0) + ' ' + (y + 22).toFixed(0) + ' L' + (x - 11).toFixed(0) + ' ' + (y - 20).toFixed(0) + ' Q' + x.toFixed(0) + ' ' + (y - 30).toFixed(0) + ' ' + (x + 11).toFixed(0) + ' ' + (y - 20).toFixed(0) + ' L' + (x + 15).toFixed(0) + ' ' + (y + 22).toFixed(0) + ' Z" fill="' + c + '"/>';
      if (R() < 0.4) { p += '<path d="M' + (x + 14).toFixed(0) + ' ' + (y - 8).toFixed(0) + ' Q' + (x + 30).toFixed(0) + ' ' + (y - 44).toFixed(0) + ' ' + (x + 26).toFixed(0) + ' ' + (y - 62).toFixed(0) + '" fill="none" stroke="#8a6b4a" stroke-width="1.8"/><ellipse cx="' + (x + 26).toFixed(0) + '" cy="' + (y - 76).toFixed(0) + '" rx="11" ry="14" fill="' + flagCols[(R() * 5) | 0] + '"/>'; }
      add(p);
    }
    // camera on tripod, left foreground (tour groups)
    add('<g stroke="#37474e" stroke-width="6" stroke-linecap="round"><path d="M120 1086 L96 1150 M120 1086 L146 1150 M120 1086 L120 1154"/></g>'
      + '<rect x="88" y="1032" width="64" height="46" rx="9" fill="#37474e"/><circle cx="128" cy="1055" r="14" fill="#bfe8f5" stroke="#141f24" stroke-width="4"/>'
      + '<path d="M96 1020 l10 12 M164 1020 l-10 12 M120 1008 l0 14" stroke="#f5b82e" stroke-width="5" stroke-linecap="round"/>');
    // suitcase stack with a padlock, right foreground
    add('<g><rect x="636" y="1064" width="118" height="66" rx="10" fill="#7a3b8f"/><rect x="636" y="1090" width="118" height="10" fill="#5d2a6e"/>'
      + '<rect x="652" y="1006" width="96" height="58" rx="9" fill="#0e7c7b"/><rect x="652" y="1028" width="96" height="9" fill="#0a5a59"/>'
      + '<path d="M688 1006 v-12 a12 10 0 0 1 24 0 v12" fill="none" stroke="#8d9aa0" stroke-width="6"/><rect x="684" y="1002" width="32" height="28" rx="6" fill="#c98a12"/><circle cx="700" cy="1014" r="4.6" fill="#54432a"/></g>');
    // ground confetti + grass
    add(speck(R, 590, 10, 790, 560, 1190, flagCols, 2, 5, 0.35, 0.8));
    add(grass(R, 26, [[300, 460, 660, 1200], [60, 720, 740, 980]]));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#a5dcf7'], [0.6, '#d2f0ff'], [1, '#eefbff']]) +
      grad(P + 'grn', [[0, '#79c25e'], [0.5, '#5da84c'], [1, '#478a3c']]) +
      grad(P + 'limo', [[0, '#fdf3f7'], [0.5, '#f6cfdd'], [1, '#eda8c2']]) +
      rad(P + 'glow', [[0, '#fff3cf', 0.9], [1, '#fff3cf', 0]]) + VIG;
    return { defs, body: S };
  }
function buildM3() {
    const R = rng(33030), rr = (a, b) => a + R() * (b - a);
    const P = 'a3';
    let S = ''; const add = s => { S += s; };
    const INK = '#2c1c34';
    const PAINTS = ['#e23b3b', '#f5b82e', '#0e7c7b', '#1673b8', '#f06ba8', '#57a85a'];
    // dusk sky + stars + crescent moon + one friendly bat
    add('<rect x="0" y="0" width="800" height="440" fill="url(#' + P + 'sky)"/>');
    add(speck(R, 230, 6, 794, 16, 350, ['#ffffff', '#ffe9ae', '#d9c8ff'], 1, 2.6, 0.35, 0.95));
    add('<circle cx="648" cy="128" r="46" fill="#fdf3d0"/><circle cx="630" cy="114" r="40" fill="#4a2c60"/>');
    add('<path d="M120 108 q10 -14 22 -4 q12 -12 24 -2 q4 10 -4 16 q-20 10 -38 2 q-8 -6 -4 -12 Z" fill="#241631"/>'); // bat
    add('<circle cx="143" cy="110" r="6" fill="#241631"/><path d="M134 102 l-3 -8 l7 4 Z M152 102 l3 -8 l-7 4 Z" fill="#241631"/>');
    add(cloud(240, 150, 0.7, 0.35, '#8a5a8c') + cloud(520, 210, 0.55, 0.3, '#8a5a8c'));
    // rooftops silhouette band with lit windows
    add('<rect x="0" y="392" width="800" height="90" fill="#33203f"/>');
    for (const h of [[16, 340, 120], [150, 322, 96], [560, 330, 110], [684, 344, 100]]) {
      add('<path d="M' + h[0] + ' 400 L' + h[0] + ' ' + (h[1] + 30) + ' L' + (h[0] + h[2] / 2) + ' ' + h[1] + ' L' + (h[0] + h[2]) + ' ' + (h[1] + 30) + ' L' + (h[0] + h[2]) + ' 400 Z" fill="#3d2549"/>');
      for (let i = 0; i < 3; i++) add('<rect x="' + (h[0] + 16 + i * 34) + '" y="' + (h[1] + 44) + '" width="13" height="17" rx="3" fill="#ffd98a" opacity="' + rr(0.55, 0.95).toFixed(2) + '"/>');
    }
    // ground: dark yard + cobbles
    add('<rect x="0" y="440" width="800" height="760" fill="url(#' + P + 'grn)"/>');
    add(cobbles(R, 400, 620, 1180, 170, 398, ['#5d4660', '#4e3a52', '#6e5570', '#43304a'], 30));
    // workshop barn, centre back: open front, warm light inside
    {
      let g = '';
      g += '<rect x="238" y="430" width="324" height="212" fill="#4a2c48"/>';
      g += '<path d="M214 436 L400 348 L586 436 L562 462 L400 380 L238 462 Z" fill="#5d2a4e"/>';
      g += '<rect x="300" y="478" width="200" height="164" fill="#f5b82e" opacity="0.92"/>'; // lit opening
      g += '<rect x="300" y="478" width="200" height="164" fill="url(#' + P + 'lit)"/>';
      g += '<path d="M300 478 L272 506 L272 642 L300 642 Z M500 478 L528 506 L528 642 L500 642 Z" fill="#6e3a6e"/>';
      // hanging bulbs inside
      for (const bx of [348, 400, 452]) { g += '<path d="M' + bx + ' 478 L' + bx + ' 502" stroke="#2c1c34" stroke-width="3"/><circle cx="' + bx + '" cy="512" r="9" fill="#fff3cf"/><circle cx="' + bx + '" cy="512" r="17" fill="#ffd98a" opacity="0.3"/>'; }
      // ladder + paint pots on the barn's right
      g += '<g stroke="#8a6b4a" stroke-width="6" stroke-linecap="round"><path d="M540 640 L566 500 M572 640 L598 500"/></g>';
      for (let i = 0; i < 5; i++) g += '<path d="M' + (546 + i * 6) + ' ' + (616 - i * 28) + ' L' + (578 + i * 6) + ' ' + (616 - i * 28) + '" stroke="#8a6b4a" stroke-width="5"/>';
      add(g);
    }
    // ---- THE CAR ON RAMPS, half painted (hero) ----
    {
      let g = '<g>';
      g += '<ellipse cx="400" cy="806" rx="240" ry="22" fill="#1c1024" opacity="0.4"/>';
      // ramps
      g += '<path d="M196 800 L286 748 L286 800 Z" fill="#6e5570"/><path d="M604 800 L514 748 L514 800 Z" fill="#6e5570"/>';
      for (let i = 0; i < 4; i++) { g += '<path d="M' + (216 + i * 16) + ' ' + (790 - i * 12) + ' l26 0" stroke="#43304a" stroke-width="4"/>'; g += '<path d="M' + (584 - i * 16) + ' ' + (790 - i * 12) + ' l-26 0" stroke="#43304a" stroke-width="4"/>'; }
      // body: left half red, right half primer
      g += '<path d="M212 748 L226 690 Q232 664 268 656 L318 652 Q340 616 386 612 L470 612 Q512 616 534 652 L566 660 Q594 668 596 700 L596 748 Q596 762 580 762 L228 762 Q212 762 212 748 Z" fill="#9aa4a8"/>';
      g += '<path d="M212 748 L226 690 Q232 664 268 656 L318 652 Q340 616 386 612 L404 612 L404 762 L228 762 Q212 762 212 748 Z" fill="url(#' + P + 'car)"/>';
      g += '<path d="M330 654 Q348 626 384 622 L404 622 L404 660 Q366 662 330 654 Z" fill="#2c3e50" opacity="0.9"/>';
      g += '<path d="M420 622 L462 622 Q496 626 512 654 Q466 662 420 660 Z" fill="#2c3e50" opacity="0.9"/>';
      g += '<path d="M404 612 L404 762" stroke="#f5b82e" stroke-width="4" stroke-dasharray="10 8"/>'; // masking line
      for (const wx of [292, 512]) { g += '<circle cx="' + wx + '" cy="756" r="36" fill="#1d1d22"/><circle cx="' + wx + '" cy="756" r="17" fill="#c8ccd0"/><circle cx="' + wx + '" cy="756" r="6" fill="#5d666c"/>'; }
      g += '<circle cx="238" cy="706" r="10" fill="#fff3cf" opacity="0.9"/><rect x="548" y="700" width="30" height="12" rx="6" fill="#5d666c"/>'; // taped lamp
      // paint drips off the painted half
      for (let i = 0; i < 5; i++) g += '<path d="M' + (250 + i * 34) + ' 762 q3 12 -2 20 q-5 -8 -2 -20 Z" fill="#e23b3b" opacity="0.85"/>';
      g += '</g>';
      add(g);
    }
    // giant palette leaning on a crate, right foreground
    add('<g><rect x="596" y="902" width="120" height="86" rx="7" fill="#7d5027"/><path d="M596 944 L716 944 M656 902 L656 988" stroke="#543e20" stroke-width="3.4" opacity="0.6"/>'
      + '<path d="M612 838 Q612 766 690 762 Q772 766 776 830 Q778 884 724 892 Q700 924 664 908 Q620 892 612 838 Z" fill="#c99a5e" stroke="#8a5a2e" stroke-width="4"/>'
      + '<circle cx="668" cy="852" r="13" fill="#fff1d6"/>');
    for (const b of [[664, 796, '#e23b3b'], [716, 792, '#f5b82e'], [742, 830, '#0e7c7b'], [700, 838, '#1673b8'], [646, 822, '#f06ba8']]) add('<circle cx="' + b[0] + '" cy="' + b[1] + '" r="15" fill="' + b[2] + '"/><circle cx="' + (b[0] - 4) + '" cy="' + (b[1] - 4) + '" r="5" fill="#ffffff" opacity="0.5"/>');
    add('<path d="M596 796 L668 862" stroke="#8a5a2e" stroke-width="9" stroke-linecap="round"/><path d="M586 786 L600 806 L614 792 L602 778 Z" fill="#1673b8"/></g>');
    // paint cans, left foreground; one tipped with a spill
    for (const c of [[86, 950, '#e23b3b'], [152, 972, '#0e7c7b'], [96, 1036, '#f5b82e']]) {
      add('<g><rect x="' + c[0] + '" y="' + c[1] + '" width="56" height="64" rx="7" fill="#c8ccd0" stroke="#7d868c" stroke-width="3.4"/>'
        + '<ellipse cx="' + (c[0] + 28) + '" cy="' + c[1] + '" rx="28" ry="8" fill="' + c[2] + '"/>'
        + '<rect x="' + c[0] + '" y="' + (c[1] + 22) + '" width="56" height="18" fill="' + c[2] + '" opacity="0.85"/>'
        + '<path d="M' + (c[0] + 8) + ' ' + (c[1] + 40) + ' q2 16 -3 26 q-6 -10 -3 -26 Z" fill="' + c[2] + '"/></g>');
    }
    add('<path d="M196 1086 q60 -22 118 4 q52 22 16 44 q-70 26 -142 4 q-44 -16 -22 -38 q10 -10 30 -14 Z" fill="#0e7c7b" opacity="0.9"/>');
    add(speck(R, 60, 190, 350, 1060, 1160, ['#0e7c7b', '#1673b8', '#ffffff'], 1.6, 4.4, 0.25, 0.6));
    // paint footprint trail from the car toward the cans
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = 330 - t * 170 + Math.sin(t * 5) * 14, y = 850 + t * 170, c = PAINTS[i % 6];
      add('<ellipse cx="' + (x - 9).toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="8" ry="12" fill="' + c + '" opacity="0.8" transform="rotate(-14 ' + x + ' ' + y + ')"/>');
      add('<ellipse cx="' + (x + 11).toFixed(0) + '" cy="' + (y + 14).toFixed(0) + '" rx="8" ry="12" fill="' + c + '" opacity="0.8" transform="rotate(10 ' + x + ' ' + y + ')"/>');
    }
    // mittens on a line (tandem pairs), left mid
    add('<path d="M36 700 Q130 668 224 696" fill="none" stroke="#d9c8ff" stroke-width="3"/>');
    for (const m of [[70, '#e23b3b'], [128, '#e23b3b'], [168, '#f5b82e'], [206, '#f5b82e']]) {
      add('<path d="M' + m[0] + ' 690 q-4 34 4 48 q16 10 26 -2 q6 -10 2 -26 q10 -2 8 -14 q-2 -10 -12 -10 l-2 -8 Z" fill="' + m[1] + '" transform="translate(-14 -2)"/>');
    }
    // compass on a crate (lost & found), right mid
    add('<g><rect x="612" y="668" width="72" height="54" rx="6" fill="#7d5027"/><circle cx="648" cy="656" r="27" fill="#fff6df" stroke="#c98a12" stroke-width="4"/>'
      + '<path d="M648 638 L656 656 L648 674 L640 656 Z" fill="#e23b3b"/><path d="M630 656 L648 648 L666 656 L648 664 Z" fill="#37474e"/><circle cx="648" cy="656" r="4" fill="#c98a12"/></g>');
    // splatter field + fireflies + dark grass
    add(speck(R, 480, 8, 792, 700, 1190, PAINTS, 1.6, 5, 0.3, 0.75));
    add(speck(R, 26, 10, 790, 800, 1180, ['#ffe9ae'], 1.6, 3, 0.4, 0.9));
    add(grass(R, 18, [[280, 460, 540, 660], [180, 640, 640, 830]], '#2c5a34'));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#2e2150'], [0.55, '#6e3a6e'], [0.85, '#c65a6e'], [1, '#e88a5a']]) +
      grad(P + 'grn', [[0, '#4e3a52'], [0.5, '#43304a'], [1, '#2e2038']]) +
      grad(P + 'car', [[0, '#f0684e'], [0.55, '#e23b3b'], [1, '#a82a28']]) +
      grad(P + 'lit', [[0, 'rgba(255,217,138,0)'], [1, 'rgba(176,106,28,0.45)']]) + VIG;
    return { defs, body: S };
  }
function buildM4() {
    const R = rng(44040), rr = (a, b) => a + R() * (b - a);
    const P = 'a4';
    let S = ''; const add = s => { S += s; };
    const INK = '#54432a';
    add('<rect x="0" y="0" width="800" height="420" fill="url(#' + P + 'sky)"/>');
    add('<circle cx="120" cy="100" r="92" fill="url(#' + P + 'glow)"/><circle cx="120" cy="100" r="54" fill="#fff3b0"/><circle cx="120" cy="100" r="54" fill="none" stroke="#f6c453" stroke-width="5" opacity="0.6"/>');
    add(cloud(470, 92, 0.8, 0.9) + cloud(680, 176, 0.55, 0.75));
    // gulls (the sea is near)
    add(bird(596, 120, 1, 0.7, '#5a7a8c') + bird(650, 96, 0.75, 0.6, '#5a7a8c') + bird(540, 150, 0.6, 0.5, '#5a7a8c'));
    // hills + distant toy houses
    add('<path d="M0 430 Q160 356 340 402 Q520 340 800 408 L800 470 L0 470 Z" fill="#79b364"/>');
    for (const h of [[586, 372], [668, 384], [84, 380]]) add('<rect x="' + h[0] + '" y="' + h[1] + '" width="52" height="38" fill="#fff1d6"/><path d="M' + (h[0] - 5) + ' ' + h[1] + ' L' + (h[0] + 26) + ' ' + (h[1] - 24) + ' L' + (h[0] + 57) + ' ' + h[1] + ' Z" fill="#e8572a"/><rect x="' + (h[0] + 20) + '" y="' + (h[1] + 14) + '" width="12" height="24" fill="#a9743f"/>');
    // (the Second Gate is drawn later, over the ground, so the road
    // visibly runs through it — see after the zebra crossings.)
    // ground: green verges, then the crossroads
    add('<rect x="0" y="440" width="800" height="760" fill="url(#' + P + 'grn)"/>');
    add('<path d="M352 470 L448 470 L492 1200 L308 1200 Z" fill="#8d8578"/>'); // vertical road
    add('<rect x="0" y="706" width="800" height="196" fill="#8d8578"/>');        // horizontal road
    add('<path d="M360 470 L440 470 L480 1200 L320 1200 Z" fill="#9a9184"/>');
    add('<rect x="0" y="720" width="800" height="168" fill="#9a9184"/>');
    add(speck(R, 520, 4, 796, 480, 1190, ['#6e675c', '#a39a8a', '#7d766a'], 1.6, 4.6, 0.14, 0.3));
    // zebra crossings (both roads, both sides)
    for (const z of [[352, 660], [352, 916]]) for (let i = 0; i < 5; i++) add('<rect x="' + (z[0] + 6 + i * 19) + '" y="' + z[1] + '" width="12" height="34" rx="3" fill="#fff6df" opacity="0.9"/>');
    for (const z of [[196, 724], [520, 724]]) for (let i = 0; i < 4; i++) add('<rect x="' + z[0] + '" y="' + (z[1] + i * 42) + '" width="66" height="13" rx="3" fill="#fff6df" opacity="0.9"/>');
    // the Second Gate: stone arch straddling the vertical road
    {
      let g = '';
      g += '<rect x="300" y="452" width="36" height="112" fill="#b8a888"/><rect x="464" y="452" width="36" height="112" fill="#b8a888"/>';
      for (let i = 0; i < 10; i++) { const px = i % 2 ? 464 : 300, py = 458 + ((i / 2) | 0) * 21; g += '<rect x="' + (px + 3) + '" y="' + py + '" width="13" height="16" fill="#a08c66" opacity="0.6"/><rect x="' + (px + 19) + '" y="' + (py + 10) + '" width="13" height="16" fill="#a08c66" opacity="0.6"/>'; }
      g += '<path d="M290 470 Q400 396 510 470 L510 506 Q400 436 290 506 Z" fill="#c9b995"/>';
      g += '<path d="M290 470 Q400 396 510 470" fill="none" stroke="#a08c66" stroke-width="4"/>';
      for (let i = 0; i < 7; i++) { const x = 300 + i * 29, y = 433 + 37 * Math.pow((x - 400) / 110, 2) - 17; g += '<rect x="' + x + '" y="' + y.toFixed(0) + '" width="18" height="15" rx="3" fill="#b8a888"/>'; }
      g += '<circle cx="318" cy="540" r="5" fill="#ffd98a"/><circle cx="482" cy="540" r="5" fill="#ffd98a"/>'; // gate lamps
      add(g);
    }
    // sidewalk cobbles at the four corners
    add(cobbles(R, 130, 940, 1180, 110, 130, ['#d9c39a', '#cbb489', '#e6d3a8'], 18));
    add(cobbles(R, 672, 940, 1180, 110, 130, ['#d9c39a', '#cbb489', '#e6d3a8'], 18));
    // ---- TRAFFIC LIGHT (hero), near corner ----
    {
      let g = '<g>';
      g += '<rect x="238" y="896" width="64" height="26" rx="8" fill="#37474e"/>';
      g += '<rect x="262" y="560" width="16" height="340" fill="#37474e"/>';
      g += '<rect x="246" y="470" width="48" height="118" rx="14" fill="#26333a" stroke="#141f24" stroke-width="4"/>';
      const lamps = [[492, '#e5484d', 0], [530, '#f5b82e', 0], [568, '#39d353', 1]];
      for (const l of lamps) {
        if (l[2]) g += '<circle cx="270" cy="' + l[0] + '" r="21" fill="' + l[1] + '" opacity="0.3"/>';
        g += '<circle cx="270" cy="' + l[0] + '" r="12.5" fill="' + (l[2] ? l[1] + '"/>' : '#10181c"/>');
        if (l[2]) g += '<circle cx="266" cy="' + (l[0] - 4) + '" r="4" fill="#ffffff" opacity="0.9"/>';
      }
      g += '<path d="M270 560 L270 500" stroke="#37474e" stroke-width="0" fill="none"/>';
      // small second light across the street
      g += '<rect x="566" y="660" width="10" height="120" fill="#37474e"/><rect x="556" y="588" width="30" height="76" rx="9" fill="#26333a"/>';
      g += '<circle cx="571" cy="606" r="8" fill="#e5484d"/><circle cx="571" cy="626" r="8" fill="#10181c"/><circle cx="571" cy="646" r="8" fill="#10181c"/>';
      add(g + '</g>');
    }
    // heavy truck with crates, left on the horizontal road
    add('<g><rect x="30" y="742" width="196" height="20" rx="6" fill="#5d4630"/>'
      + '<rect x="36" y="668" width="86" height="76" rx="7" fill="#a9743f" stroke="#543e20" stroke-width="3.4"/><path d="M36 706 L122 706 M79 668 L79 744" stroke="#543e20" stroke-width="3" opacity="0.55"/>'
      + '<rect x="128" y="684" width="80" height="60" rx="7" fill="#7d5027"/><path d="M128 714 L208 714 M168 684 L168 744" stroke="#543e20" stroke-width="3" opacity="0.55"/>'
      + '<path d="M226 762 L226 690 L262 690 Q286 692 292 716 L298 762 Z" fill="#0e7c7b"/><path d="M262 700 L282 702 Q290 706 292 720 L262 720 Z" fill="#bfe8f5"/>'
      + '<circle cx="76" cy="768" r="21" fill="#26292c"/><circle cx="170" cy="768" r="21" fill="#26292c"/><circle cx="262" cy="768" r="21" fill="#26292c"/>'
      + '<circle cx="76" cy="768" r="9" fill="#8d9aa0"/><circle cx="170" cy="768" r="9" fill="#8d9aa0"/><circle cx="262" cy="768" r="9" fill="#8d9aa0"/></g>');
    // ---- yellow bus front, lower right, waiting at the light ----
    {
      let g = '<g>';
      g += '<ellipse cx="640" cy="1046" rx="130" ry="18" fill="#3a2c18" opacity="0.3"/>';
      g += '<path d="M524 1040 L524 830 Q524 776 578 768 L702 768 Q756 776 756 830 L756 1040 Z" fill="url(#' + P + 'bus)"/>';
      g += '<path d="M540 856 L540 824 Q540 792 574 788 L706 788 Q740 792 740 824 L740 856 Q640 838 540 856 Z" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3.4"/>';
      g += '<rect x="634" y="790" width="12" height="58" fill="#7fb6c9"/>';
      g += '<rect x="586" y="762" width="108" height="24" rx="9" fill="#fff6df" stroke="#c98a12" stroke-width="3"/>'; // blank destination board
      for (const hx of [560, 720]) { g += '<circle cx="' + hx + '" cy="952" r="19" fill="#ffd98a" opacity="0.35"/><circle cx="' + hx + '" cy="952" r="13" fill="#fff3cf" stroke="#c98a12" stroke-width="3.4"/>'; }
      g += '<rect x="600" y="928" width="80" height="34" rx="8" fill="#8d2f24"/>';
      for (let i = 0; i < 5; i++) g += '<rect x="' + (608 + i * 13) + '" y="934" width="6" height="22" rx="3" fill="#d9d9d9" opacity="0.85"/>';
      g += '<rect x="530" y="1004" width="220" height="20" rx="9" fill="#e8e8e8" stroke="#9aa4a8" stroke-width="3"/>';
      g += '<rect x="596" y="976" width="88" height="22" rx="7" fill="#fff6df" stroke="#c98a12" stroke-width="3"/>'; // blank plate
      for (const mx of [516, 764]) g += '<rect x="' + (mx - 7) + '" y="806" width="14" height="26" rx="6" fill="#37474e"/>'; // mirrors
      add(g + '</g>');
    }
    // blank signposts + a cat on the wall, left corner
    for (const sp of [[120, 560], [700, 520]]) {
      add('<rect x="' + sp[0] + '" y="' + sp[1] + '" width="9" height="86" fill="#5d4630"/><rect x="' + (sp[0] - 26) + '" y="' + (sp[1] - 34) + '" width="62" height="36" rx="9" fill="#0e7c7b" stroke="#0a5a59" stroke-width="3"/>');
    }
    add('<rect x="36" y="612" width="120" height="16" rx="6" fill="#b8a888"/><g fill="#54432a"><ellipse cx="86" cy="602" rx="24" ry="11"/><circle cx="66" cy="596" r="10"/><path d="M59 589 l-2 -9 l7 5 Z M72 588 l3 -8 l5 7 Z"/><path d="M108 604 q14 -3 12 -15" fill="none" stroke="#54432a" stroke-width="5" stroke-linecap="round"/></g>');
    // trees flanking the vertical road
    for (const t of [[192, 548], [548, 500]]) {
      add('<rect x="' + (t[0] - 7) + '" y="' + t[1] + '" width="14" height="46" rx="6" fill="#7d5027"/><circle cx="' + t[0] + '" cy="' + (t[1] - 24) + '" r="38" fill="#57a85a"/><circle cx="' + (t[0] - 26) + '" cy="' + (t[1] - 6) + '" r="24" fill="#4c9a50"/><circle cx="' + (t[0] + 26) + '" cy="' + (t[1] - 8) + '" r="25" fill="#63b468"/>');
    }
    // ---- harbor strip at the very bottom: the road reaches the water ----
    add('<rect x="0" y="1096" width="800" height="104" fill="url(#' + P + 'sea)"/>');
    {
      let g = '';
      for (let r2 = 0; r2 < 4; r2++) for (let i = 0; i < 16; i++) { const x = 14 + i * 50 + (r2 % 2) * 24, y = 1116 + r2 * 22; g += '<path d="M' + x + ' ' + y + ' q12 -8 24 0 q12 8 24 0" fill="none" stroke="#a8d8f2" stroke-width="3.4" opacity="' + (0.5 + R() * 0.3).toFixed(2) + '"/>'; }
      add(g);
    }
    add(speck(R, 250, 6, 794, 1100, 1196, ['#ffffff', '#a8d8f2'], 1.4, 3.6, 0.2, 0.6));
    // tiny ferry silhouette on the water, left
    add('<g fill="#2f5d7a"><path d="M96 1130 L216 1130 L202 1152 L110 1152 Z"/><rect x="126" y="1108" width="56" height="22" rx="4"/><rect x="188" y="1114" width="10" height="16"/><path d="M150 1108 L150 1092" stroke="#2f5d7a" stroke-width="4"/><path d="M150 1092 L172 1098 L150 1104 Z" fill="#e23b3b"/></g>');
    add('<circle cx="700" cy="1136" r="13" fill="#e23b3b"/><rect x="688" y="1129" width="24" height="6" fill="#fff6df"/>');
    // flowers + grass on the verges
    add(speck(R, 140, 8, 792, 470, 1060, ['#f06ba8', '#f5b82e', '#ffffff'], 2, 4.2, 0.5, 0.95));
    add(grass(R, 24, [[300, 460, 500, 1080], [0, 700, 800, 910], [500, 740, 790, 1060]]));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#8fd0f5'], [0.6, '#c4ecff'], [1, '#eafaff']]) +
      grad(P + 'grn', [[0, '#79c25e'], [0.5, '#5da84c'], [1, '#478a3c']]) +
      grad(P + 'bus', [[0, '#ffd968'], [0.55, '#f5b82e'], [1, '#dd9410']]) +
      grad(P + 'sea', [[0, '#57a8dd'], [1, '#1673b8']]) +
      rad(P + 'glow', [[0, '#fff3cf', 0.9], [1, '#fff3cf', 0]]) + VIG;
    return { defs, body: S };
  }
function buildM5() {
    const R = rng(55050), rr = (a, b) => a + R() * (b - a);
    const P = 'a5';
    let S = ''; const add = s => { S += s; };
    const INK = '#4a3418', TEAL = '#14666b', TEAL_D = '#0d4a50';
    add('<rect x="0" y="0" width="800" height="430" fill="url(#' + P + 'sky)"/>');
    add('<circle cx="400" cy="150" r="130" fill="url(#' + P + 'glow)"/><circle cx="400" cy="150" r="72" fill="#fff6d8"/><circle cx="400" cy="150" r="72" fill="none" stroke="#f6b352" stroke-width="6" opacity="0.5"/>');
    add(cloud(130, 110, 0.75, 0.85, '#fff6df') + cloud(660, 130, 0.7, 0.8, '#fff6df') + cloud(520, 66, 0.5, 0.6, '#fff6df'));
    add(bird(180, 190, 0.8, 0.45, '#7a4d16') + bird(620, 200, 0.7, 0.4, '#7a4d16'));
    // distant shed + water tower silhouettes (morning haze)
    add('<g fill="#a8834f" opacity="0.75"><path d="M22 430 L22 356 L110 322 L198 356 L198 430 Z"/><rect x="470" y="330" width="22" height="100"/><rect x="700" y="318" width="60" height="44" rx="8"/><path d="M706 362 L700 430 M754 362 L760 430" stroke="#a8834f" stroke-width="7"/></g>');
    // ground + ballast
    add('<rect x="0" y="420" width="800" height="780" fill="url(#' + P + 'grn)"/>');
    add(speck(R, 1020, 6, 794, 470, 1190, ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 1.6, 5.2, 0.22, 0.5, 0.8));
    // two perspective tracks (left + right) like the sample's yard
    const VP = [400, 452];
    function track(bx, hw, n) {
      let g = '<path d="M' + (bx - hw * 1.62) + ' 1200 L' + (VP[0] - 13) + ' ' + VP[1] + ' L' + (VP[0] + 13) + ' ' + VP[1] + ' L' + (bx + hw * 1.62) + ' 1200 Z" fill="#7d6242"/>';
      for (let i = 0; i < n; i++) {
        const t = Math.pow(i / n, 1.32), y = 1200 - (1200 - VP[1]) * t;
        const x = bx + (VP[0] - bx) * t, halfW = hw * (1 - t) + 3, hgt = Math.max(2.4, 15 * (1 - t) + 2), w = halfW * 1.52;
        g += '<rect x="' + (x - w).toFixed(1) + '" y="' + (y - hgt / 2).toFixed(1) + '" width="' + (2 * w).toFixed(1) + '" height="' + hgt.toFixed(1) + '" rx="' + (hgt * 0.3).toFixed(1) + '" fill="#6e4f30"/>';
      }
      for (const sgn of [-1, 1]) {
        const bxr = bx + sgn * hw, vxr = VP[0] + sgn * 5;
        g += '<path d="M' + (bxr - 4) + ' 1200 L' + (bxr + 4) + ' 1200 L' + (vxr + 1) + ' ' + VP[1] + ' L' + (vxr - 1) + ' ' + VP[1] + ' Z" fill="#66757c"/>';
        g += '<path d="M' + (bxr - 1) + ' 1200 L' + (bxr + 1) + ' 1200 L' + (vxr + 0.4) + ' ' + VP[1] + ' L' + (vxr - 0.4) + ' ' + VP[1] + ' Z" fill="#d7e3e8" opacity="0.8"/>';
      }
      return g;
    }
    add(track(120, 66, 14));
    add(track(690, 66, 14));
    // horizontal track across the middle (the shunter's line)
    add('<rect x="0" y="742" width="800" height="30" fill="#7d6242"/>');
    for (let i = 0; i < 22; i++) add('<rect x="' + (8 + i * 36) + '" y="738" width="15" height="38" rx="3" fill="#6e4f30"/>');
    add('<rect x="0" y="746" width="800" height="6" fill="#66757c"/><rect x="0" y="762" width="800" height="6" fill="#66757c"/><rect x="0" y="747" width="800" height="2" fill="#d7e3e8" opacity="0.8"/>');
    // ---- THE GANTRY (district sign, hero) ----
    {
      let g = '<g stroke="#3c4a50" stroke-linecap="round">';
      for (const px of [120, 680]) {
        g += '<path d="M' + (px - 15) + ' 690 L' + (px - 11) + ' 428 M' + (px + 15) + ' 690 L' + (px + 11) + ' 428" stroke-width="9"/>';
        for (let i = 0; i < 6; i++) { const y0 = 660 - i * 38, y1 = y0 - 38; g += '<path d="M' + (px - 13 + i * 0.6) + ' ' + y0 + ' L' + (px + 13 - i * 0.6) + ' ' + y1 + ' M' + (px + 13 - i * 0.6) + ' ' + y0 + ' L' + (px - 13 + i * 0.6) + ' ' + y1 + '" stroke-width="3.6" opacity="0.85"/>'; }
        g += '<rect x="' + (px - 24) + '" y="688" width="48" height="14" rx="4" fill="#3c4a50" stroke="none"/>';
      }
      g += '<path d="M104 428 L696 428 M104 398 L696 398" stroke-width="9"/>';
      for (let x = 116; x < 690; x += 34) g += '<path d="M' + x + ' 428 L' + (x + 32) + ' 398" stroke-width="3.4" opacity="0.85"/>';
      g += '<path d="M104 442 L696 442" stroke-width="4" opacity="0.7"/>';
      g += '</g>';
      const heads = [[232, 1], [344, 0], [456, 0], [568, 1]]; // [x, litIndex] 0=red 2=green
      for (const hd of heads) {
        const hx = hd[0], li = hd[1] === 1 ? 2 : 0;
        g += '<rect x="' + (hx - 4) + '" y="442" width="8" height="15" fill="#3c4a50"/>';
        g += '<rect x="' + (hx - 17) + '" y="455" width="34" height="70" rx="10" fill="#26333a" stroke="#141f24" stroke-width="3"/>';
        const cols = ['#e5484d', '#f5b82e', '#39d353'];
        for (let i = 0; i < 3; i++) {
          const cy = 471 + i * 20;
          if (i === li) g += '<circle cx="' + hx + '" cy="' + cy + '" r="13" fill="' + cols[i] + '" opacity="0.28"/>';
          g += '<circle cx="' + hx + '" cy="' + cy + '" r="6.4" fill="' + (i === li ? cols[i] : '#10181c') + '"/>';
          if (i === li) g += '<circle cx="' + (hx - 2) + '" cy="' + (cy - 2) + '" r="2.1" fill="#ffffff" opacity="0.85"/>';
        }
      }
      add(g);
    }
    // ---- side-view shunter + two wagons on the middle line ----
    {
      let g = '<g>';
      g += '<ellipse cx="330" cy="742" rx="215" ry="14" fill="#3d2c16" opacity="0.3"/>';
      // wagons first (behind, to the right)
      for (const w of [[520, '#a9743f'], [648, '#7d5027']]) {
        g += '<rect x="' + w[0] + '" y="664" width="118" height="62" rx="5" fill="' + w[1] + '" stroke="#543e20" stroke-width="3.4"/>';
        g += '<path d="M' + w[0] + ' 695 L' + (w[0] + 118) + ' 695 M' + (w[0] + 39) + ' 664 L' + (w[0] + 39) + ' 726 M' + (w[0] + 79) + ' 664 L' + (w[0] + 79) + ' 726" stroke="#543e20" stroke-width="2.8" opacity="0.55"/>';
        g += '<circle cx="' + (w[0] + 26) + '" cy="734" r="15" fill="#2c3438"/><circle cx="' + (w[0] + 92) + '" cy="734" r="15" fill="#2c3438"/>';
      }
      g += '<rect x="540" y="628" width="34" height="36" rx="4" fill="#c65a35"/><rect x="668" y="622" width="40" height="42" rx="4" fill="#86643f"/><rect x="676" y="600" width="26" height="24" rx="4" fill="#b5854e"/>'; // wagon loads
      // shunter body (side profile)
      g += '<path d="M148 726 L148 668 Q148 656 160 656 L268 656 L268 610 Q268 598 280 598 L330 598 Q342 598 342 610 L342 656 L368 656 Q380 656 380 668 L380 726 Z" fill="url(#' + P + 'teal)"/>';
      g += '<rect x="282" y="612" width="46" height="34" rx="5" fill="#bfe8f5" stroke="' + TEAL_D + '" stroke-width="3.4"/>'; // cab window
      g += '<rect x="160" y="668" width="96" height="10" rx="5" fill="#ffd98a" opacity="0.85"/>'; // brass band
      g += '<path d="M196 656 L196 622 L222 622 L218 656 Z" fill="#20565e" stroke="#0b3238" stroke-width="3.4"/>'; // chimney
      g += '<ellipse cx="209" cy="620" rx="17" ry="5" fill="#10181c"/>';
      g += '<path d="M238 656 a13 11 0 0 1 26 0 Z" fill="url(#' + P + 'brass)"/>'; // dome
      for (const wx of [196, 264, 332]) {
        g += '<circle cx="' + wx + '" cy="730" r="24" fill="#2c3438" stroke="#171d20" stroke-width="3.4"/>';
        for (let k = 0; k < 6; k++) { const p = polar(wx, 730, 18, k * Math.PI / 3 + 0.4); g += '<path d="M' + wx + ' 730 L' + p[0].toFixed(0) + ' ' + p[1].toFixed(0) + '" stroke="#7e8c93" stroke-width="4.4"/>'; }
        g += '<circle cx="' + wx + '" cy="730" r="6" fill="#66757c"/>';
      }
      g += '<path d="M196 724 L332 724" stroke="#c65a35" stroke-width="6" stroke-linecap="round"/>'; // coupling rod
      g += '<rect x="140" y="712" width="248" height="14" rx="5" fill="#37474e"/>';
      g += '<circle cx="152" cy="676" r="8" fill="#fff3cf" stroke="#c98a12" stroke-width="2.6"/>'; // lamp
      // steam puffs from the shunter
      for (const p of [[196, 576, 15, .6], [182, 544, 20, .5], [198, 506, 26, .4], [176, 466, 30, .3]]) g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="#fffaf0" opacity="' + p[3] + '"/>';
      add(g + '</g>');
    }
    // magnet crane, right foreground: A-frame + chain + horseshoe magnet + beam
    {
      let g = '<g stroke="#37474e" stroke-linecap="round">';
      g += '<path d="M618 1080 L676 838 M742 1080 L684 838" stroke-width="11"/>';
      g += '<path d="M640 986 L720 986" stroke-width="7"/>';
      g += '<path d="M680 838 L680 908" stroke-width="5"/>';
      g += '</g>';
      g += '<rect x="660" y="820" width="40" height="22" rx="6" fill="#c98a12"/>';
      for (let i = 0; i < 4; i++) g += '<circle cx="680" cy="' + (916 + i * 13) + '" r="5" fill="none" stroke="#37474e" stroke-width="3"/>';
      g += '<path d="M652 962 a28 24 0 0 1 56 0 l0 20 l-15 0 l0 -16 a13 11 0 0 0 -26 0 l0 16 l-15 0 Z" fill="#8d2f24"/>'; // magnet
      g += '<rect x="652" y="976" width="15" height="9" fill="#d9d9d9"/><rect x="693" y="976" width="15" height="9" fill="#d9d9d9"/>';
      g += '<rect x="596" y="1012" width="168" height="17" rx="5" fill="#66757c" transform="rotate(-5 680 1020)"/>'; // lifted beam
      g += '<rect x="588" y="1074" width="184" height="14" rx="5" fill="#4c5a60"/>';
      add(g);
    }
    // level crossing, left foreground: striped barrier + twin red lamps
    {
      let g = '<g>';
      g += '<rect x="58" y="880" width="26" height="150" rx="6" fill="#37474e"/>';
      g += '<circle cx="71" cy="872" r="17" fill="#26333a"/><circle cx="64" cy="872" r="6" fill="#e5484d"/><circle cx="79" cy="872" r="6" fill="#3a1518"/>';
      g += '<g transform="rotate(24 84 920)"><rect x="84" y="908" width="238" height="24" rx="8" fill="#fff6df" stroke="#c22e2e" stroke-width="3.4"/>';
      for (let i = 0; i < 5; i++) g += '<path d="M' + (104 + i * 46) + ' 908 l22 24 l-20 0 l-22 -24 Z" fill="#e23b3b"/>'; g += '</g>';
      g += '<path d="M120 1006 l34 -34 M154 1006 l-34 -34" stroke="#fff6df" stroke-width="9" stroke-linecap="round"/>'; // blank crossbuck
      add(g + '</g>');
    }
    // bulb garland between two poles (tandem lights)
    add('<rect x="392" y="806" width="9" height="96" fill="#5d3f1f"/><rect x="560" y="806" width="9" height="96" fill="#5d3f1f"/>');
    {
      let g = '<path d="M396 812 Q480 852 564 812" fill="none" stroke="#46300f" stroke-width="2.6"/>';
      for (let i = 1; i < 8; i++) { const t = i / 8, x = 396 + t * 168, y = 812 + Math.sin(t * Math.PI) * 30 + 4; g += '<path d="M' + x + ' ' + (y - 8) + ' L' + x + ' ' + y + '" stroke="#46300f" stroke-width="2.4"/><circle cx="' + x + '" cy="' + (y + 8) + '" r="10" fill="#ffd98a" opacity="0.35"/><circle cx="' + x + '" cy="' + (y + 8) + '" r="6" fill="#fff3cf"/>'; }
      add(g);
    }
    // tool crate with a hammer, bottom-left foreground
    add('<g><rect x="86" y="1086" width="104" height="66" rx="7" fill="#a9743f" stroke="#543e20" stroke-width="3.6"/><path d="M86 1119 L190 1119" stroke="#543e20" stroke-width="3" opacity="0.55"/>'
      + '<path d="M138 1086 L168 1028" stroke="#8a5a2e" stroke-width="10" stroke-linecap="round"/><path d="M146 1018 L196 1018 L196 1040 L168 1040 Q150 1036 146 1018 Z" fill="#66757c"/></g>');
    // spare sleepers stack + grass
    for (let i = 0; i < 3; i++) add('<rect x="' + (420 + (i % 2) * 10) + '" y="' + (1096 + i * 24) + '" width="150" height="21" rx="5" fill="' + (i % 2 ? '#77572f' : '#86643f') + '" stroke="#543e20" stroke-width="2.8"/>');
    add(grass(R, 30, [[90, 420, 720, 480], [170, 440, 650, 540], [130, 630, 790, 790], [580, 820, 790, 1100]]));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#ffeec2'], [0.55, '#ffdf9e'], [1, '#f7bd63']]) +
      grad(P + 'grn', [[0, '#9a7c52'], [0.4, '#86694a'], [1, '#6b4f30']]) +
      grad(P + 'teal', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']]) +
      grad(P + 'brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']]) +
      rad(P + 'glow', [[0, '#fff3cf', 0.85], [1, '#fff3cf', 0]]) + VIG;
    return { defs, body: S };
  }
function buildM6() {
    const R = rng(66060), rr = (a, b) => a + R() * (b - a);
    const P = 'a6';
    let S = ''; const add = s => { S += s; };
    const INK = '#4a2c50', PLUM = '#7a3b8f', PLUM_D = '#5d2a6e', GOLD = '#c98a12';
    add('<rect x="0" y="0" width="800" height="430" fill="url(#' + P + 'sky)"/>');
    add('<circle cx="140" cy="110" r="96" fill="url(#' + P + 'glow)"/><circle cx="140" cy="110" r="54" fill="#fff8e2"/><circle cx="140" cy="110" r="54" fill="none" stroke="#e8b34e" stroke-width="5" opacity="0.55"/>');
    add(cloud(520, 90, 0.8, 0.85, '#fdf4ff') + cloud(700, 180, 0.55, 0.7, '#fdf4ff') + cloud(300, 170, 0.5, 0.55, '#fdf4ff'));
    add(bird(240, 130, 0.85, 0.5, '#6e4a7a') + bird(292, 108, 0.6, 0.4, '#6e4a7a') + bird(610, 130, 0.7, 0.45, '#6e4a7a'));
    // ground: plaza base
    add('<rect x="0" y="420" width="800" height="780" fill="url(#' + P + 'grn)"/>');
    // ---- THE STATION (hero facade) ----
    {
      let g = '';
      // main block + wings
      g += '<rect x="110" y="430" width="580" height="330" fill="#e9d9c3"/>';
      g += '<rect x="60" y="500" width="90" height="260" fill="#dfcbae"/><rect x="650" y="500" width="90" height="260" fill="#dfcbae"/>';
      // brick courses over the facade
      for (let r2 = 0; r2 < 15; r2++) { const y = 446 + r2 * 21; for (let c2 = 0; c2 < 14; c2++) { const x = 122 + c2 * 41 + (r2 % 2) * 20; if (x > 668) continue; g += '<rect x="' + x + '" y="' + y + '" width="34" height="13" rx="3" fill="#c9ae8b" opacity="0.5"/>'; } }
      // roof: purple mansard with dormers + tile arcs
      g += '<path d="M96 436 L162 372 L638 372 L704 436 Z" fill="' + PLUM + '"/>';
      for (let r2 = 0; r2 < 3; r2++) for (let x = 150 + r2 * 26; x < 640 - r2 * 26; x += 30) g += '<path d="M' + x + ' ' + (424 - r2 * 17) + ' q15 10 30 0" fill="none" stroke="rgba(40,10,50,0.35)" stroke-width="3.6"/>';
      for (const dx of [230, 520]) { g += '<rect x="' + dx + '" y="382" width="42" height="40" fill="#e9d9c3"/><path d="M' + (dx - 5) + ' 384 L' + (dx + 21) + ' 362 L' + (dx + 47) + ' 384 Z" fill="' + PLUM_D + '"/><rect x="' + (dx + 12) + '" y="392" width="18" height="24" rx="7" fill="#ffe9ae"/>'; }
      g += '<path d="M60 506 L96 462 L150 462 L150 506 Z M650 506 L650 462 L704 462 L740 506 Z" fill="' + PLUM + '"/>';
      // clock tower, centre
      g += '<rect x="336" y="238" width="128" height="196" fill="#e9d9c3"/>';
      for (let r2 = 0; r2 < 9; r2++) { const y = 252 + r2 * 21; for (let c2 = 0; c2 < 3; c2++) g += '<rect x="' + (348 + c2 * 41 + (r2 % 2) * 16) + '" y="' + y + '" width="30" height="12" rx="3" fill="#c9ae8b" opacity="0.5"/>'; }
      g += '<path d="M322 244 L400 168 L478 244 L462 258 L400 190 L338 258 Z" fill="' + PLUM_D + '"/>';
      g += '<circle cx="400" cy="176" r="10" fill="url(#' + P + 'gold)"/><rect x="396" y="182" width="8" height="14" fill="' + GOLD + '"/>';
      // starburst behind the clock
      for (let i = 0; i < 12; i++) { const p = polar(400, 322, 74, i * Math.PI / 6); const q = polar(400, 322, 58, i * Math.PI / 6); g += '<path d="M' + q[0].toFixed(0) + ' ' + q[1].toFixed(0) + ' L' + p[0].toFixed(0) + ' ' + p[1].toFixed(0) + '" stroke="' + GOLD + '" stroke-width="5" stroke-linecap="round" opacity="0.8"/>'; }
      // clock face: dot ticks, NO numerals
      g += '<circle cx="400" cy="322" r="56" fill="#fff8e8" stroke="' + GOLD + '" stroke-width="7"/>';
      g += '<circle cx="400" cy="322" r="46" fill="none" stroke="#d9c49a" stroke-width="2.4"/>';
      for (let i = 0; i < 12; i++) { const p = polar(400, 322, 40, i * Math.PI / 6); g += '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="' + (i % 3 === 0 ? 4.4 : 2.6) + '" fill="' + PLUM + '"/>'; }
      g += '<path d="M400 322 L400 288 M400 322 L428 336" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/>';
      g += '<circle cx="400" cy="322" r="7" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2.6"/>';
      // arched windows on the wings + main block
      for (const wx of [84, 676, 168, 596, 236, 530]) {
        const wy = wx === 84 || wx === 676 ? 540 : 470;
        g += '<path d="M' + wx + ' ' + (wy + 74) + ' L' + wx + ' ' + (wy + 22) + ' A24 22 0 0 1 ' + (wx + 48) + ' ' + (wy + 22) + ' L' + (wx + 48) + ' ' + (wy + 74) + ' Z" fill="#ffe9ae" opacity="0.92"/>';
        g += '<path d="M' + wx + ' ' + (wy + 74) + ' L' + wx + ' ' + (wy + 22) + ' A24 22 0 0 1 ' + (wx + 48) + ' ' + (wy + 22) + ' L' + (wx + 48) + ' ' + (wy + 74) + '" fill="none" stroke="' + PLUM + '" stroke-width="4"/>';
        g += '<path d="M' + (wx + 24) + ' ' + (wy + 4) + ' L' + (wx + 24) + ' ' + (wy + 74) + ' M' + wx + ' ' + (wy + 44) + ' L' + (wx + 48) + ' ' + (wy + 44) + '" stroke="' + PLUM + '" stroke-width="2.6"/>';
      }
      // gold trim line + purple band
      g += '<rect x="110" y="436" width="580" height="9" fill="' + GOLD + '" opacity="0.85"/><rect x="110" y="640" width="580" height="14" fill="' + PLUM + '" opacity="0.85"/>';
      for (let i = 0; i < 24; i++) g += '<circle cx="' + (128 + i * 24) + '" cy="647" r="3.4" fill="#ffd98a" opacity="0.9"/>';
      // THE GREAT ARCH with a little train inside
      g += '<path d="M316 760 L316 560 A84 76 0 0 1 484 560 L484 760 Z" fill="#2c1a30"/>';
      g += '<path d="M316 760 L316 560 A84 76 0 0 1 484 560 L484 760" fill="none" stroke="' + GOLD + '" stroke-width="7"/>';
      g += '<path d="M332 760 L332 566 A68 60 0 0 1 468 566 L468 760" fill="none" stroke="#e9d9c3" stroke-width="4" opacity="0.7"/>';
      // rails running out of the arch
      g += '<path d="M352 760 L322 900 M448 760 L478 900" stroke="#66757c" stroke-width="7"/>';
      for (let i = 0; i < 5; i++) { const y = 776 + i * 26, w = 66 + i * 9; g += '<rect x="' + (400 - w / 2) + '" y="' + y + '" width="' + w + '" height="9" rx="3" fill="#6e4f30"/>'; }
      // the little train nose in the arch
      g += '<circle cx="400" cy="676" r="52" fill="url(#' + P + 'teal)"/><circle cx="400" cy="676" r="52" fill="none" stroke="#0b3238" stroke-width="4.4"/>';
      g += '<circle cx="400" cy="676" r="34" fill="none" stroke="#0d4a50" stroke-width="3.4" opacity="0.7"/>';
      g += '<circle cx="400" cy="640" r="19" fill="#ffd98a" opacity="0.35"/><rect x="386" y="622" width="28" height="32" rx="6" fill="url(#' + P + 'gold)"/><circle cx="400" cy="638" r="9.4" fill="#fff8e2"/>';
      g += '<rect x="342" y="716" width="116" height="17" rx="6" fill="#c65a35"/>';
      for (const bx of [362, 438]) g += '<circle cx="' + bx + '" cy="724" r="9.4" fill="#8d9aa0" stroke="#26333a" stroke-width="3"/>';
      for (const p of [[384, 566, 13, .55], [398, 538, 18, .45], [382, 502, 23, .35]]) g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="#ffffff" opacity="' + p[3] + '"/>';
      // scalloped awning over the arch
      g += '<path d="M300 540 L500 540 L500 522 L300 522 Z" fill="' + PLUM + '"/>';
      for (let i = 0; i < 10; i++) g += '<path d="M' + (300 + i * 20) + ' 540 a10 9 0 0 0 20 0 Z" fill="' + (i % 2 ? GOLD : PLUM) + '"/>';
      add(g);
    }
    // plaza cobbles (purple-grey) in front of the station
    add(cobbles(R, 400, 800, 1180, 240, 398, ['#b8a6c4', '#a28cb4', '#cbbad8', '#8f76a3'], 36));
    add(speck(R, 190, 8, 792, 800, 1180, ['#e3c2ef', '#ffffff', '#c98a12'], 1.6, 4, 0.2, 0.5));
    // iron fence with finials across the front of the wings
    {
      let g = '<g stroke="' + INK + '" stroke-width="3.4">';
      for (const run of [[64, 236], [564, 736]]) {
        g += '<path d="M' + run[0] + ' 806 L' + run[1] + ' 806 M' + run[0] + ' 830 L' + run[1] + ' 830" />';
        for (let x = run[0] + 6; x < run[1]; x += 17) g += '<path d="M' + x + ' 848 L' + x + ' 792" /><circle cx="' + x + '" cy="788" r="3.6" fill="' + GOLD + '" stroke="none"/>';
      }
      add(g + '</g>');
    }
    // lampposts with globes
    for (const lx of [252, 548]) {
      add('<rect x="' + (lx - 5) + '" y="856" width="10" height="86" fill="' + INK + '"/><rect x="' + (lx - 22) + '" y="940" width="44" height="10" rx="4" fill="' + INK + '"/>'
        + '<circle cx="' + lx + '" cy="838" r="24" fill="#ffd98a" opacity="0.3"/><circle cx="' + lx + '" cy="838" r="14" fill="#fff3cf" stroke="' + GOLD + '" stroke-width="3.4"/>');
    }
    // luggage stack, left foreground (with a top hat riding on top)
    add('<g><rect x="88" y="1010" width="128" height="76" rx="9" fill="#7a3b8f"/><rect x="88" y="1040" width="128" height="10" fill="#5d2a6e"/>'
      + '<rect x="104" y="952" width="100" height="58" rx="8" fill="#a9743f"/><rect x="104" y="976" width="100" height="9" fill="#7d5027"/>'
      + '<ellipse cx="154" cy="940" rx="37" ry="9" fill="#37474e"/><rect x="130" y="896" width="48" height="46" rx="7" fill="#37474e"/><rect x="130" y="930" width="48" height="9" fill="#c98a12"/></g>');
    // cafe table with two teacups, right foreground
    add('<g><path d="M598 956 Q655 892 712 956 Q684 944 655 956 Q626 944 598 956 Z" fill="#e3c2ef" stroke="#7a3b8f" stroke-width="3.4"/>'
      + '<path d="M655 912 L655 1000" stroke="#7a3b8f" stroke-width="4.6"/>'
      + '<ellipse cx="655" cy="1006" rx="60" ry="14" fill="#ffffff" stroke="#cbbad8" stroke-width="3"/>'
      + '<rect x="649" y="1014" width="12" height="40" fill="#5d4630"/><rect x="622" y="1052" width="66" height="9" rx="4" fill="#5d4630"/>'
      + '<path d="M624 990 q3 12 15 12 q12 0 15 -12 Z" fill="#ffffff" stroke="#7a3b8f" stroke-width="2.8"/><ellipse cx="639" cy="1005" rx="17" ry="3.4" fill="#d9c49a"/>'
      + '<path d="M664 990 q3 12 14 12 q11 0 14 -12 Z" fill="#ffffff" stroke="#c98a12" stroke-width="2.8"/><ellipse cx="678" cy="1005" rx="15" ry="3.4" fill="#d9c49a"/>'
      + '<path d="M632 976 q3 -7 0 -12 M684 976 q3 -7 0 -12" fill="none" stroke="#cbbad8" stroke-width="2.6" stroke-linecap="round"/></g>');
    // pigeons on the plaza
    for (let i = 0; i < 9; i++) {
      const x = rr(120, 700), y = rr(880, 1140), f = R() < 0.5 ? 1 : -1;
      add('<g fill="#8d8fa8"><ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="15" ry="10"/><circle cx="' + (x + 13 * f).toFixed(0) + '" cy="' + (y - 9).toFixed(0) + '" r="6.4"/><path d="M' + (x - 13 * f).toFixed(0) + ' ' + (y - 2).toFixed(0) + ' l' + (-12 * f) + ' -4 l3 9 Z" fill="#6e7089"/><circle cx="' + (x + 15 * f).toFixed(0) + '" cy="' + (y - 10).toFixed(0) + '" r="1.7" fill="#2c1a30"/></g>');
    }
    // planters with flowers flanking the arch steps
    for (const px of [238, 520]) {
      add('<path d="M' + px + ' 776 L' + (px + 44) + ' 776 L' + (px + 38) + ' 806 L' + (px + 6) + ' 806 Z" fill="' + PLUM + '"/>');
      for (let i = 0; i < 5; i++) add('<circle cx="' + (px + 8 + i * 8) + '" cy="' + (770 - (i % 2) * 5) + '" r="5" fill="' + (i % 2 ? '#f06ba8' : '#e8572a') + '"/><circle cx="' + (px + 10 + i * 8) + '" cy="776" r="6" fill="#3f8a4c"/>');
    }
    add(grass(R, 12, [[40, 410, 760, 775], [70, 880, 290, 1100], [300, 780, 500, 920], [60, 780, 760, 860]]));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#e6d7f7'], [0.6, '#dcc8f2'], [1, '#f3e4f8']]) +
      grad(P + 'grn', [[0, '#a28cb4'], [0.5, '#8f76a3'], [1, '#71578a']]) +
      grad(P + 'teal', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']]) +
      grad(P + 'gold', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']]) +
      rad(P + 'glow', [[0, '#fff3cf', 0.85], [1, '#fff3cf', 0]]) + VIG;
    return { defs, body: S };
  }
function buildM7() {
    const R = rng(77070), rr = (a, b) => a + R() * (b - a);
    const P = 'a7';
    let S = ''; const add = s => { S += s; };
    const INK = '#4a3418', TEAL = '#14666b', TEAL_D = '#0d4a50';
    add('<rect x="0" y="0" width="800" height="430" fill="url(#' + P + 'sky)"/>');
    add('<circle cx="672" cy="132" r="110" fill="url(#' + P + 'glow)"/><circle cx="672" cy="132" r="62" fill="#fff3b0"/><circle cx="672" cy="132" r="62" fill="none" stroke="#f6b352" stroke-width="6" opacity="0.55"/>');
    add(cloud(170, 104, 0.8, 0.85, '#fff3d0') + cloud(430, 70, 0.55, 0.7, '#fff3d0'));
    add(bird(240, 170, 0.8, 0.45, '#7a4d16') + bird(300, 146, 0.6, 0.35, '#7a4d16'));
    // ground: yard gravel
    add('<rect x="0" y="420" width="800" height="780" fill="url(#' + P + 'grn)"/>');
    add(speck(R, 1060, 6, 794, 470, 1190, ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 1.6, 5, 0.2, 0.48, 0.85));
    // ---- factory shed across the back ----
    {
      let g = '';
      g += '<rect x="86" y="420" width="628" height="216" fill="#8d9aa0"/>';
      for (let x = 102; x < 706; x += 18) g += '<path d="M' + x + ' 424 L' + x + ' 632" stroke="#6e7c83" stroke-width="5" opacity="0.6"/>'; // corrugation
      for (let i = 0; i < 34; i++) g += '<circle cx="' + (104 + (i % 17) * 36) + '" cy="' + (440 + ((i / 17) | 0) * 176) + '" r="3" fill="#5d666c"/>'; // rivets
      // sawtooth roof
      g += '<path d="M74 424 L180 348 L286 424 L392 348 L498 424 L604 348 L726 424 L726 440 L74 440 Z" fill="#5d666c"/>';
      for (const px of [180, 392, 604]) g += '<path d="M' + px + ' 356 L' + px + ' 424" stroke="#37474e" stroke-width="5" opacity="0.6"/>';
      // skylight panes on the sawtooth faces
      for (const px of [226, 438, 650]) for (let i = 0; i < 3; i++) g += '<rect x="' + (px + i * 22) + '" y="' + (392 - i * 4) + '" width="17" height="22" rx="3" fill="#ffe9ae" opacity="0.75" transform="rotate(38 ' + px + ' 400)"/>';
      // chimney + round puffs + lightning vane (the gate's own subject)
      g += '<rect x="120" y="300" width="30" height="66" fill="#6e7c83"/><rect x="114" y="292" width="42" height="13" rx="4" fill="#4c5a60"/>';
      for (const p of [[140, 268, 13, .6], [152, 240, 18, .5], [142, 206, 24, .4]]) g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '" fill="#fff6df" opacity="' + p[3] + '"/>';
      g += '<path d="M690 348 L690 306" stroke="#37474e" stroke-width="5"/><path d="M696 268 L676 302 L690 302 L682 334 L708 294 L693 294 Z" fill="#f5b82e" stroke="#c98a12" stroke-width="3" stroke-linejoin="round"/>';
      // open bay (dark) centre
      g += '<rect x="262" y="470" width="276" height="166" fill="#2e2a24"/>';
      g += '<rect x="262" y="470" width="276" height="18" fill="#37474e"/>';
      for (let i = 0; i < 9; i++) g += '<rect x="' + (262 + i * 31) + '" y="470" width="24" height="18" fill="#4c5a60"/>'; // shutter slats
      g += '<circle cx="330" cy="540" r="26" fill="#ffd98a" opacity="0.25"/><circle cx="470" cy="540" r="26" fill="#ffd98a" opacity="0.25"/>'; // work lamps inside
      add(g);
    }
    // conveyor running from the bay toward the viewer
    add('<path d="M330 640 L470 640 L520 1010 L280 1010 Z" fill="#6e7c83"/>');
    for (let i = 0; i < 11; i++) { const t = i / 10, y = 660 + t * 330, w = 118 + t * 96; add('<ellipse cx="400" cy="' + y.toFixed(0) + '" rx="' + (w / 2).toFixed(0) + '" ry="' + (7 + t * 8).toFixed(1) + '" fill="#4c5a60"/><ellipse cx="400" cy="' + (y - 2).toFixed(0) + '" rx="' + (w / 2 - 8).toFixed(0) + '" ry="' + (4 + t * 5).toFixed(1) + '" fill="#8d9aa0"/>'); }
    // ---- THE SPLIT CAR (hero): two halves on the conveyor, joining ----
    {
      let g = '<g>';
      g += '<ellipse cx="400" cy="838" rx="215" ry="20" fill="#3d2c16" opacity="0.32"/>';
      // crane arms holding the halves
      g += '<path d="M120 470 L252 690 M680 470 L548 690" stroke="#37474e" stroke-width="11" stroke-linecap="round"/>';
      g += '<path d="M252 690 L252 724 M548 690 L548 724" stroke="#37474e" stroke-width="6"/>';
      // left half (red): nose + front cabin
      g += '<path d="M238 824 L238 748 Q238 722 264 716 L300 710 Q316 678 352 674 L392 674 L392 824 Z" fill="url(#' + P + 'red)"/>';
      g += '<path d="M312 708 Q326 686 354 682 L392 682 L392 714 Q352 716 312 708 Z" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3"/>';
      g += '<circle cx="262" cy="762" r="13" fill="#fff3cf" stroke="#c98a12" stroke-width="3.2"/>';
      // right half (teal): rear cabin + tail
      g += '<path d="M408 674 L448 674 Q484 678 500 710 L536 716 Q562 722 562 748 L562 824 L408 824 Z" fill="url(#' + P + 'teal)"/>';
      g += '<path d="M408 682 L446 682 Q474 686 488 708 Q448 716 408 714 Z" fill="#bfe8f5" stroke="#7fb6c9" stroke-width="3"/>';
      g += '<rect x="540" y="750" width="16" height="22" rx="5" fill="#e5484d"/>';
      // join sparks: little stars in the gap
      for (const sp of [[400, 700, 11], [400, 748, 8], [400, 792, 10]]) g += '<path d="M' + sp[0] + ' ' + (sp[1] - sp[2]) + ' L' + (sp[0] + 3) + ' ' + (sp[1] - 3) + ' L' + (sp[0] + sp[2]) + ' ' + sp[1] + ' L' + (sp[0] + 3) + ' ' + (sp[1] + 3) + ' L' + sp[0] + ' ' + (sp[1] + sp[2]) + ' L' + (sp[0] - 3) + ' ' + (sp[1] + 3) + ' L' + (sp[0] - sp[2]) + ' ' + sp[1] + ' L' + (sp[0] - 3) + ' ' + (sp[1] - 3) + ' Z" fill="#ffd94e"/>';
      // wheels (front pair on the halves, rear pair waiting beside)
      for (const wx of [292, 508]) { g += '<circle cx="' + wx + '" cy="826" r="31" fill="#26292c"/><circle cx="' + wx + '" cy="826" r="14" fill="#c98a12"/><circle cx="' + wx + '" cy="826" r="5" fill="#54432a"/>'; }
      g += '<circle cx="618" cy="856" r="27" fill="#26292c"/><circle cx="618" cy="856" r="12" fill="#8d9aa0"/>';
      g += '<circle cx="182" cy="856" r="27" fill="#26292c"/><circle cx="182" cy="856" r="12" fill="#8d9aa0"/>';
      add(g + '</g>');
    }
    // ---- big gears flanking the conveyor ----
    for (const gr of [[128, 872, 86, 64, 10, 0.3, 'brass'], [676, 896, 66, 49, 9, 0.8, 'steel'], [700, 742, 36, 27, 8, 0.1, 'brass']]) {
      let g = '<path d="' + gearD(gr[0], gr[1], gr[2], gr[3], gr[4], gr[5]) + '" fill="url(#' + P + gr[6] + ')" stroke="#54432a" stroke-width="4"/>';
      g += '<circle cx="' + gr[0] + '" cy="' + gr[1] + '" r="' + (gr[3] * 0.42) + '" fill="#86694a" stroke="#54432a" stroke-width="3.4"/>';
      for (let i = 0; i < 6; i++) { const p = polar(gr[0], gr[1], gr[3] * 0.72, i * Math.PI / 3 + gr[5]); g += '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="5" fill="#54432a" opacity="0.65"/>'; }
      add(g);
    }
    // spring pillars + piston, mid sides
    for (const sx of [238, 562]) {
      let g = '<path d="M' + sx + ' 640 ';
      for (let i = 0; i < 7; i++) g += 'l' + (i % 2 ? -16 : 16) + ' 16 ';
      add(g + '" fill="none" stroke="#c65a35" stroke-width="8" stroke-linejoin="round"/><rect x="' + (sx - 20) + '" y="628" width="40" height="13" rx="4" fill="#37474e"/><rect x="' + (sx - 20) + '" y="752" width="40" height="13" rx="4" fill="#37474e"/>');
    }
    add('<g><rect x="76" y="620" width="52" height="120" rx="10" fill="#66757c" stroke="#37474e" stroke-width="3.6"/><rect x="94" y="566" width="16" height="60" fill="#d7e3e8" stroke="#37474e" stroke-width="3"/><rect x="82" y="548" width="40" height="20" rx="6" fill="#c98a12"/></g>'); // piston
    // chain hoist from the top beam, right of centre
    {
      let g = '<path d="M470 440 L470 500" stroke="#37474e" stroke-width="6"/>';
      for (let i = 0; i < 6; i++) g += '<circle cx="470" cy="' + (510 + i * 14) + '" r="6" fill="none" stroke="#37474e" stroke-width="3"/>';
      g += '<path d="M470 596 q-16 20 2 32 q16 10 24 -6" fill="none" stroke="#37474e" stroke-width="7" stroke-linecap="round"/>';
      g += '<rect x="428" y="636" width="86" height="58" rx="7" fill="#a9743f" stroke="#543e20" stroke-width="3.4"/><path d="M428 665 L514 665" stroke="#543e20" stroke-width="3" opacity="0.55"/>'; // hanging crate
      add(g);
    }
    // scattered bolts + a wrench on the gravel
    for (let i = 0; i < 40; i++) { const x = rr(30, 770), y = rr(880, 1180); add('<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="5.4" fill="#4c5a60"/><circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="2.1" fill="#26333a"/>'); }
    add('<g transform="rotate(28 300 1090)"><rect x="292" y="1040" width="15" height="66" rx="7" fill="#8d9aa0"/><path d="M284 1032 a16 14 0 1 0 14 16 l-6 -12 Z" fill="#8d9aa0"/></g>');
    // painted bay lines on the yard floor
    add('<g stroke="#ffd98a" stroke-width="7" opacity="0.4"><path d="M60 1010 L240 1010 L240 1160 M740 1010 L560 1010 L560 1160" fill="none"/></g>');
    add(grass(R, 16, [[70, 330, 735, 650], [300, 620, 520, 1030], [90, 830, 230, 960], [580, 830, 760, 980]]));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#ffedb8'], [0.55, '#f9c168'], [1, '#f2a83e']]) +
      grad(P + 'grn', [[0, '#9a7c52'], [0.4, '#86694a'], [1, '#6b4f30']]) +
      grad(P + 'red', [[0, '#f0684e'], [0.55, '#e23b3b'], [1, '#a82a28']]) +
      grad(P + 'teal', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']]) +
      grad(P + 'brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']]) +
      grad(P + 'steel', [[0, '#b9c4ca'], [0.55, '#8d9aa0'], [1, '#5d666c']]) +
      rad(P + 'glow', [[0, '#fff3cf', 0.85], [1, '#fff3cf', 0]]) + VIG;
    return { defs, body: S };
  }
function buildM8() {
    const R = rng(88080), rr = (a, b) => a + R() * (b - a);
    const P = 'a8';
    let S = ''; const add = s => { S += s; };
    const INK = '#4a2c50', PLUM = '#7a3b8f', GOLD = '#c98a12';
    add('<rect x="0" y="0" width="800" height="420" fill="url(#' + P + 'sky)"/>');
    add('<circle cx="690" cy="96" r="90" fill="url(#' + P + 'glow)"/><circle cx="690" cy="96" r="50" fill="#fff8e2"/><circle cx="690" cy="96" r="50" fill="none" stroke="#e8b34e" stroke-width="5" opacity="0.5"/>');
    add(cloud(200, 100, 0.8, 0.9, '#ffffff') + cloud(480, 150, 0.6, 0.75, '#ffffff'));
    add(bird(150, 180, 0.85, 0.5, '#6e4a7a') + bird(206, 156, 0.6, 0.4, '#6e4a7a') + bird(560, 110, 0.7, 0.45, '#6e4a7a'));
    // ground base
    add('<rect x="0" y="400" width="800" height="800" fill="url(#' + P + 'grn)"/>');
    // crooked houses around the plaza
    function house(x, y, w, h, wall, roof, lean) {
      let g = '<g transform="rotate(' + lean + ' ' + (x + w / 2) + ' ' + (y + h) + ')">';
      g += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + wall + '" stroke="' + INK + '" stroke-width="3.2"/>';
      g += '<path d="M' + (x - 9) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y - h * 0.5) + ' L' + (x + w + 9) + ' ' + y + ' L' + (x + w - 3) + ' ' + (y + 9) + ' L' + (x + w / 2) + ' ' + (y - h * 0.36) + ' L' + (x + 3) + ' ' + (y + 9) + ' Z" fill="' + roof + '"/>';
      for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < Math.floor(w / 20); c2++) g += '<path d="M' + (x + 5 + c2 * 20) + ' ' + (y - 5 - r2 * 12) + ' q10 8 20 0" fill="none" stroke="rgba(40,10,50,0.3)" stroke-width="3"/>';
      for (const wx of [0.28, 0.68]) {
        g += '<rect x="' + (x + w * wx - 11) + '" y="' + (y + h * 0.3) + '" width="22" height="30" rx="9" fill="#ffe9ae" stroke="' + INK + '" stroke-width="2.8"/>';
        g += '<rect x="' + (x + w * wx - 15) + '" y="' + (y + h * 0.3 + 32) + '" width="30" height="10" rx="4" fill="#a9743f"/>';
        for (let i = 0; i < 3; i++) g += '<circle cx="' + (x + w * wx - 8 + i * 8) + '" cy="' + (y + h * 0.3 + 30) + '" r="4" fill="' + (i % 2 ? '#e8572a' : '#f06ba8') + '"/>';
      }
      g += '<rect x="' + (x + w * 0.42) + '" y="' + (y + h * 0.58) + '" width="' + w * 0.18 + '" height="' + h * 0.42 + '" rx="5" fill="#7d5027"/>';
      return g + '</g>';
    }
    add(house(14, 420, 104, 128, '#ffe3ec', PLUM, -1.2));
    add(house(128, 402, 92, 146, '#e3f2ff', '#0e7c7b', 1));
    add(house(584, 404, 96, 144, '#fff3cf', '#c65a35', -1));
    add(house(688, 424, 100, 124, '#e8f5e3', PLUM, 1.4));
    // plaza: radial cobbles + ring arcs
    add(cobbles(R, 400, 580, 1180, 190, 398, ['#cbbad8', '#b8a6c4', '#dccdea', '#a28cb4'], 38));
    for (let i = 0; i < 6; i++) add('<ellipse cx="400" cy="' + (830 + i * 58) + '" rx="' + (190 + i * 36) + '" ry="' + (44 + i * 15) + '" fill="none" stroke="#8f76a3" stroke-width="3.4" opacity="0.4"/>');
    add(speck(R, 300, 8, 792, 600, 1190, ['#f6c8dd', '#ffffff', '#e3c2ef'], 1.6, 4.2, 0.25, 0.6)); // petals
    add(speck(R, 150, 8, 792, 600, 1190, ['#8f76a3', '#e9d9c3'], 1.6, 4.6, 0.12, 0.28)); // plaza wear
    // bunting between two lampposts over the plaza
    for (const lx of [196, 604]) add('<rect x="' + (lx - 5) + '" y="520" width="10" height="130" fill="' + INK + '"/><circle cx="' + lx + '" cy="506" r="13" fill="#fff3cf" stroke="' + GOLD + '" stroke-width="3.2"/>');
    {
      const cols = ['#e8572a', '#f5b82e', '#7a3b8f', '#f06ba8', '#0e7c7b'];
      let g = '<path d="M196 522 Q400 578 604 522" fill="none" stroke="#8a6b4a" stroke-width="3"/>';
      for (let i = 1; i < 15; i++) { const t = i / 15, x = 196 + t * 408, y = 522 + Math.sin(t * Math.PI) * 40; g += '<path d="M' + (x - 10) + ' ' + y.toFixed(0) + ' L' + (x + 10) + ' ' + y.toFixed(0) + ' L' + x + ' ' + (y + 24).toFixed(0) + ' Z" fill="' + cols[i % 5] + '"/>'; }
      add(g);
    }
    // ---- THE FOUNTAIN (hero) ----
    {
      let g = '<g>';
      g += '<ellipse cx="400" cy="1004" rx="218" ry="40" fill="#71578a" opacity="0.35"/>';
      // basin
      g += '<path d="M196 962 Q400 1006 604 962 L588 1014 Q400 1054 212 1014 Z" fill="#b8a6c4" stroke="#8f76a3" stroke-width="4"/>';
      g += '<ellipse cx="400" cy="962" rx="204" ry="34" fill="#7ec3e8"/>';
      g += '<ellipse cx="400" cy="962" rx="204" ry="34" fill="none" stroke="#e9d9c3" stroke-width="7"/>';
      for (let i = 0; i < 4; i++) g += '<ellipse cx="400" cy="962" rx="' + (60 + i * 42) + '" ry="' + (11 + i * 7) + '" fill="none" stroke="#ffffff" stroke-width="2.6" opacity="' + (0.5 - i * 0.08) + '"/>';
      // pedestal + tiers
      g += '<path d="M372 962 L380 856 L420 856 L428 962 Z" fill="#cbbad8" stroke="#8f76a3" stroke-width="3.6"/>';
      g += '<path d="M312 856 Q400 884 488 856 L478 830 Q400 854 322 830 Z" fill="#b8a6c4" stroke="#8f76a3" stroke-width="3.6"/>';
      g += '<ellipse cx="400" cy="832" rx="84" ry="16" fill="#7ec3e8"/>';
      g += '<path d="M382 832 L388 764 L412 764 L418 832 Z" fill="#cbbad8" stroke="#8f76a3" stroke-width="3.2"/>';
      g += '<path d="M344 764 Q400 782 456 764 L448 744 Q400 760 352 744 Z" fill="#b8a6c4" stroke="#8f76a3" stroke-width="3.2"/>';
      g += '<ellipse cx="400" cy="746" rx="54" ry="11" fill="#7ec3e8"/>';
      g += '<rect x="392" y="700" width="16" height="34" fill="#cbbad8" stroke="#8f76a3" stroke-width="3"/>';
      g += '<circle cx="400" cy="692" r="13" fill="url(#' + P + 'gold)"/>';
      // water arcs: droplet streams from both tiers
      for (const tier of [[400, 746, 120, 90], [400, 832, 190, 118]]) {
        for (let i = 0; i <= 10; i++) {
          const t = i / 10, x = tier[0] + (t - 0.5) * 2 * tier[2] * 0.62, y = tier[1] + Math.pow(Math.abs(t - 0.5) * 2, 1.6) * tier[3] - (1 - Math.abs(t - 0.5) * 2) * 16;
          g += '<path d="M' + (tier[0] + (t - 0.5) * 30) + ' ' + (tier[1] - 4) + ' Q' + ((tier[0] + (t - 0.5) * 30 + x) / 2) + ' ' + (tier[1] - 26) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0) + '" fill="none" stroke="#a8d8f2" stroke-width="3.2" opacity="0.75"/>';
          g += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="2.8" fill="#d8f2ff"/>';
        }
      }
      // droplets spraying from the finial
      for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i - 7) * 0.16, p = polar(400, 684, 26 + (i % 4) * 9, a); g += '<circle cx="' + p[0].toFixed(0) + '" cy="' + p[1].toFixed(0) + '" r="2.6" fill="#a8d8f2"/>'; }
      // sparkles on the basin water
      for (let i = 0; i < 22; i++) { const x = rr(230, 570), y = rr(944, 980); g += '<path d="M' + x.toFixed(0) + ' ' + y.toFixed(0) + ' l5 0 M' + (x + 2.5).toFixed(0) + ' ' + (y - 2.5).toFixed(0) + ' l0 5" stroke="#ffffff" stroke-width="1.8" opacity="0.8"/>'; }
      add(g + '</g>');
    }
    // planters ringing the fountain
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.5, x = 400 + Math.cos(a) * 268, y = 950 + Math.sin(a) * 108;
      let g = '<path d="M' + (x - 24) + ' ' + y + ' L' + (x + 24) + ' ' + y + ' L' + (x + 18) + ' ' + (y + 26) + ' L' + (x - 18) + ' ' + (y + 26) + ' Z" fill="' + PLUM + '"/>';
      for (let k = 0; k < 5; k++) g += '<circle cx="' + (x - 16 + k * 8) + '" cy="' + (y - 5 - (k % 2) * 4) + '" r="5.4" fill="' + (k % 2 ? '#f06ba8' : '#e8572a') + '"/><circle cx="' + (x - 14 + k * 8) + '" cy="' + (y + 1) + '" r="5.6" fill="#3f8a4c"/>';
      add(g);
    }
    // benches + pigeons mid-plaza, so the band above the fountain lives
    for (const bx of [92, 566]) {
      add('<g><rect x="' + bx + '" y="694" width="142" height="12" rx="5" fill="#7d5027"/><rect x="' + bx + '" y="716" width="142" height="10" rx="5" fill="#7d5027"/><path d="M' + (bx + 8) + ' 706 L' + (bx + 8) + ' 748 M' + (bx + 134) + ' 706 L' + (bx + 134) + ' 748" stroke="#543e20" stroke-width="7"/><rect x="' + (bx + 46) + '" y="672" width="50" height="16" rx="5" fill="' + PLUM + '"/>'
        + '<circle cx="' + (bx + 58) + '" cy="668" r="6" fill="#e8572a"/><circle cx="' + (bx + 71) + '" cy="665" r="6" fill="#f06ba8"/><circle cx="' + (bx + 84) + '" cy="668" r="6" fill="#e8572a"/></g>');
    }
    for (const pg of [[322, 742, 1], [486, 712, -1], [356, 796, -1]]) {
      add('<g fill="#8d8fa8"><ellipse cx="' + pg[0] + '" cy="' + pg[1] + '" rx="14" ry="9.4"/><circle cx="' + (pg[0] + 12 * pg[2]) + '" cy="' + (pg[1] - 8) + '" r="6"/><path d="M' + (pg[0] - 12 * pg[2]) + ' ' + (pg[1] - 2) + ' l' + (-11 * pg[2]) + ' -4 l3 8 Z" fill="#6e7089"/><circle cx="' + (pg[0] + 14 * pg[2]) + '" cy="' + (pg[1] - 9) + '" r="1.6" fill="#2c1a30"/></g>');
    }
    // ice-cream cart, left foreground
    add('<g><rect x="66" y="906" width="138" height="88" rx="9" fill="#fff6df" stroke="' + INK + '" stroke-width="3.6"/>'
      + '<path d="M58 906 L212 906 L196 862 L74 862 Z" fill="#f06ba8"/>'
      + '<path d="M74 862 L196 862 L188 884 L82 884 Z" fill="#fff6df"/>'
      + '<circle cx="98" cy="1006" r="19" fill="#37474e"/><circle cx="176" cy="1006" r="19" fill="#37474e"/><circle cx="98" cy="1006" r="7" fill="#c98a12"/><circle cx="176" cy="1006" r="7" fill="#c98a12"/>'
      + '<rect x="86" y="926" width="98" height="30" rx="6" fill="#bfe8f5"/>'
      + '<path d="M222 906 L222 830" stroke="#8a6b4a" stroke-width="5"/><path d="M222 830 Q186 792 150 806 Q196 800 222 830 Q248 800 294 806 Q258 792 222 830 Z" fill="#e8572a"/>'
      + '<g><path d="M96 856 l9 -22 l9 22 Z" fill="#e8b06a"/><circle cx="105" cy="830" r="10" fill="#f06ba8"/><path d="M124 856 l9 -22 l9 22 Z" fill="#e8b06a"/><circle cx="133" cy="830" r="10" fill="#fff6df"/></g></g>');
    // bench + cat + fallen blank map, right foreground
    add('<g><rect x="588" y="1010" width="150" height="13" rx="5" fill="#7d5027"/><rect x="588" y="1036" width="150" height="11" rx="5" fill="#7d5027"/><path d="M596 1023 L596 1060 M730 1023 L730 1060" stroke="#543e20" stroke-width="7"/>'
      + '<g fill="#54432a"><ellipse cx="664" cy="1002" rx="26" ry="11"/><circle cx="642" cy="996" r="10.6"/><path d="M634 989 l-2 -8 l6 4 Z M648 988 l3 -7 l4 6 Z"/><path d="M688 1006 q15 -3 13 -14" fill="none" stroke="#54432a" stroke-width="5.4" stroke-linecap="round"/></g>'
      + '<g transform="rotate(14 640 1120)"><rect x="596" y="1096" width="88" height="50" rx="4" fill="#fdf6e0" stroke="#cbb894" stroke-width="2.6"/><path d="M606 1136 q16 -18 34 -8 q14 8 28 -4" fill="none" stroke="#b8a6c4" stroke-width="3" stroke-dasharray="6 5"/><circle cx="612" cy="1108" r="5" fill="#e8572a" opacity="0.7"/></g></g>');
    // umbrella leaning on the fountain rim (lost & found)
    add('<g transform="rotate(-18 250 900)"><path d="M214 884 Q250 850 286 884 Q268 876 250 886 Q232 876 214 884 Z" fill="#0e7c7b"/><path d="M250 868 L250 928" stroke="#54432a" stroke-width="4.4"/><path d="M250 928 q2 12 13 10" fill="none" stroke="#54432a" stroke-width="4.4"/></g>');
    add(grass(R, 14, [[180, 560, 640, 1060], [40, 840, 230, 1030], [570, 960, 760, 1080]]));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#bcd9f7'], [0.6, '#dcecfb'], [1, '#f3e4f8']]) +
      grad(P + 'grn', [[0, '#a28cb4'], [0.5, '#8f76a3'], [1, '#71578a']]) +
      grad(P + 'gold', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']]) +
      rad(P + 'glow', [[0, '#fff3cf', 0.85], [1, '#fff3cf', 0]]) + VIG;
    return { defs, body: S };
  }
function buildM9() {
    const R = rng(99090), rr = (a, b) => a + R() * (b - a);
    const P = 'a9';
    let S = ''; const add = s => { S += s; };
    const INK = '#2c1a30', VERM = '#d93a2b', VERM_D = '#a82a20', GOLD = '#c98a12';
    // dusk sky + stars + crescent + a boomerang gliding home
    add('<rect x="0" y="0" width="800" height="460" fill="url(#' + P + 'sky)"/>');
    add(speck(R, 235, 6, 794, 14, 330, ['#ffffff', '#ffe9ae', '#d9c8ff'], 1, 2.4, 0.35, 0.95));
    add('<circle cx="128" cy="104" r="34" fill="#fdf3d0"/><circle cx="114" cy="94" r="29" fill="#33204e"/>');
    add('<path d="M552 128 Q586 102 622 124 L613 137 Q586 118 561 141 Z" fill="#241631"/>'); // boomerang, a thin crescent

    // street ground: dark plum base + perspective cobbles
    add('<rect x="0" y="430" width="800" height="770" fill="url(#' + P + 'grn)"/>');
    add(cobbles(R, 400, 600, 1170, 130, 392, ['#5d4660', '#4e3a52', '#6e5570', '#43304a'], 40));
    // house silhouettes flanking the street, lit windows
    function duskHouse(x, y, w, h, roof) {
      let g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#3a2440"/>';
      g += '<path d="M' + (x - 8) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y - h * 0.34) + ' L' + (x + w + 8) + ' ' + y + ' Z" fill="' + roof + '"/>';
      for (let r2 = 0; r2 < 2; r2++) for (let c2 = 0; c2 < Math.floor(w / 20); c2++) g += '<path d="M' + (x + 4 + c2 * 20) + ' ' + (y - 4 - r2 * 11) + ' q10 8 20 0" fill="none" stroke="rgba(0,0,0,0.4)" stroke-width="3"/>';
      for (let i = 0; i < 3; i++) g += '<rect x="' + (x + 14 + i * (w / 3.4)) + '" y="' + (y + h * 0.3) + '" width="15" height="20" rx="3" fill="#ffd98a" opacity="' + rr(0.6, 0.95).toFixed(2) + '"/>';
      g += '<rect x="' + (x + w * 0.4) + '" y="' + (y + h * 0.62) + '" width="' + w * 0.2 + '" height="' + h * 0.38 + '" fill="#241631"/>';
      return g;
    }
    add(duskHouse(6, 452, 120, 190, '#241631'));
    add(duskHouse(120, 478, 92, 150, '#2c1a30'));
    add(duskHouse(592, 470, 96, 160, '#241631'));
    add(duskHouse(682, 448, 112, 196, '#2c1a30'));
    add('<circle cx="400" cy="520" r="140" fill="url(#' + P + 'glow)"/>'); // warm glow in and around the gate opening
    // rooftops seen THROUGH the gate (the lit district beyond)
    add('<g fill="#5d2a4e"><path d="M330 520 L362 486 L394 520 Z"/><path d="M420 524 L456 484 L492 524 Z"/><rect x="300" y="512" width="30" height="26"/><rect x="486" y="508" width="26" height="30"/></g>');
    add('<rect x="352" y="528" width="12" height="15" fill="#ffd98a"/><rect x="452" y="526" width="12" height="15" fill="#ffd98a"/>');
    // ---- THE GREAT GATE (hero), centre, vermilion ----
    {
      let g = '<g>';
      g += '<ellipse cx="400" cy="668" rx="215" ry="20" fill="#1c1024" opacity="0.45"/>';
      // warm light spill through the gate onto the street
      g += '<path d="M338 640 L462 640 L540 900 L260 900 Z" fill="#ffd98a" opacity="0.13"/>';
      // pillars (slightly tapered, leaning in a touch, classic gate form)
      g += '<path d="M296 668 L306 452 L330 452 L336 668 Z" fill="' + VERM + '"/>';
      g += '<path d="M464 668 L470 452 L494 452 L504 668 Z" fill="' + VERM + '"/>';
      g += '<path d="M296 668 L306 452 L330 452 L336 668 Z" fill="none" stroke="' + VERM_D + '" stroke-width="4"/>';
      g += '<path d="M464 668 L470 452 L494 452 L504 668 Z" fill="none" stroke="' + VERM_D + '" stroke-width="4"/>';
      // pillar bases + gold bands
      for (const bx of [290, 458]) { g += '<rect x="' + bx + '" y="640" width="52" height="30" rx="5" fill="#37474e"/>'; g += '<rect x="' + (bx + 4) + '" y="470" width="44" height="12" fill="' + GOLD + '" opacity="0.9"/>'; }
      // top lintel, ends sweeping up
      g += '<path d="M196 402 Q400 362 604 402 Q612 430 596 438 Q400 402 204 438 Q188 430 196 402 Z" fill="' + VERM + '" stroke="' + VERM_D + '" stroke-width="4" stroke-linejoin="round"/>';
      // centre plaque post + lower lintel + tie beam
      g += '<rect x="390" y="382" width="20" height="58" fill="' + VERM_D + '"/>';
      g += '<rect x="382" y="398" width="36" height="26" rx="5" fill="' + GOLD + '"/>'; // blank plaque
      g += '<path d="M238 470 Q400 448 562 470 L562 492 Q400 470 238 492 Z" fill="' + VERM + '" stroke="' + VERM_D + '" stroke-width="3.6"/>';
      g += '<rect x="252" y="540" width="296" height="15" rx="6" fill="' + VERM_D + '"/>';
      for (const kx of [318, 470]) g += '<rect x="' + kx + '" y="492" width="12" height="50" fill="' + VERM_D + '"/>'; // struts
      // a small owl keeping watch on the lower lintel
      g += '<g fill="#241631"><ellipse cx="400" cy="436" rx="13" ry="15"/><circle cx="400" cy="424" r="10"/><path d="M392 417 l-3 -7 l7 4 Z M408 417 l3 -7 l-7 4 Z"/><circle cx="396" cy="424" r="2.6" fill="#ffd98a"/><circle cx="404" cy="424" r="2.6" fill="#ffd98a"/></g>';
      add(g + '</g>');
    }
    // lantern strings across the street (three, sagging)
    const lantCols = ['#ffd98a', '#f6a8c0', '#ffb59d', '#fff3cf'];
    function lant(x0, y0, x1, y1, sag, n) {
      let g = '<path d="M' + x0 + ' ' + y0 + ' Q' + ((x0 + x1) / 2) + ' ' + (Math.max(y0, y1) + sag) + ' ' + x1 + ' ' + y1 + '" fill="none" stroke="#1c1024" stroke-width="3"/>';
      for (let i = 1; i < n; i++) {
        const t = i / n, x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1, c = lantCols[i % 4];
        g += '<circle cx="' + x.toFixed(0) + '" cy="' + (y + 15).toFixed(0) + '" r="17" fill="' + c + '" opacity="0.22"/>';
        g += '<ellipse cx="' + x.toFixed(0) + '" cy="' + (y + 15).toFixed(0) + '" rx="10.5" ry="12.5" fill="' + c + '"/>';
        g += '<rect x="' + (x - 5).toFixed(0) + '" y="' + (y + 1).toFixed(0) + '" width="10" height="4.6" rx="2" fill="#1c1024"/>';
      }
      return g;
    }
    add(lant(30, 560, 330, 520, 56, 8) + lant(470, 520, 776, 566, 56, 8) + lant(90, 700, 710, 690, 74, 11));
    // hanging blank sign boards on the houses
    for (const sb of [[150, 560], [628, 556]]) {
      add('<path d="M' + sb[0] + ' ' + sb[1] + ' L' + (sb[0] + 26) + ' ' + sb[1] + '" stroke="#1c1024" stroke-width="5"/><rect x="' + (sb[0] + 2) + '" y="' + (sb[1] + 4) + '" width="24" height="40" rx="5" fill="#e9d9c3"/><circle cx="' + (sb[0] + 14) + '" cy="' + (sb[1] + 24) + '" r="6" fill="' + GOLD + '"/>');
    }
    // red postbox, right foreground
    add('<g><rect x="648" y="902" width="86" height="118" rx="12" fill="#d93a2b" stroke="' + VERM_D + '" stroke-width="4"/>'
      + '<path d="M648 940 a43 34 0 0 1 86 0 Z" fill="#e5484d"/>'
      + '<rect x="664" y="962" width="54" height="10" rx="5" fill="#7a1d14"/>'
      + '<rect x="662" y="984" width="58" height="24" rx="5" fill="#fff6df" opacity="0.9"/>'
      + '<rect x="640" y="1018" width="102" height="12" rx="5" fill="#37474e"/></g>');
    // bench + guitar, left foreground (the busker has stepped away)
    add('<g><rect x="70" y="986" width="140" height="12" rx="5" fill="#5d3a52"/><rect x="70" y="1012" width="140" height="10" rx="5" fill="#5d3a52"/><path d="M78 998 L78 1036 M202 998 L202 1036" stroke="#3a2440" stroke-width="7"/>'
      + '<g transform="rotate(24 236 990)"><path d="M236 916 q30 4 28 30 q-1 14 -12 20 q14 4 15 20 q1 24 -25 26 q-27 1 -29 -24 q-1 -15 11 -21 q-12 -7 -11 -21 q2 -26 23 -30 Z" fill="#c98a12" stroke="#8f5f0d" stroke-width="3.4"/><circle cx="238" cy="968" r="11" fill="#3a2410"/><rect x="232" y="862" width="11" height="58" rx="4" fill="#5d3a1a"/><rect x="228" y="846" width="19" height="20" rx="4" fill="#3a2410"/></g></g>');
    // scarf draped on a railing, left mid
    add('<g><path d="M44 800 L196 800" stroke="#37474e" stroke-width="7" stroke-linecap="round"/><path d="M58 800 L58 872 M182 800 L182 872" stroke="#37474e" stroke-width="6"/>'
      + '<path d="M96 800 q6 34 -3 58 q14 8 26 0 q-6 -26 -2 -58 Z" fill="#f5b82e"/><path d="M100 820 l18 3 M98 840 l19 3" stroke="#e8572a" stroke-width="5"/>'
      + '<path d="M126 800 q20 10 40 2 l0 14 q-20 8 -40 -2 Z" fill="#f5b82e"/></g>');
    // fireflies + street wear + the pier's water glinting at the foot
    add(speck(R, 52, 20, 780, 760, 1140, ['#ffe9ae'], 1.8, 3.4, 0.4, 0.9));
    add(speck(R, 270, 8, 792, 640, 1160, ['#2c1c34', '#7a6484'], 1.6, 4.6, 0.12, 0.26));
    add('<rect x="0" y="1152" width="800" height="48" fill="#1d3a5c"/>');
    add(speck(R, 135, 6, 794, 1156, 1196, ['#a8d8f2', '#ffffff'], 1.3, 3.2, 0.25, 0.65));
    add(VIGR);
    const defs = grad(P + 'sky', [[0, '#241a44'], [0.5, '#4a2c6e'], [0.82, '#8a3a5e'], [1, '#c65a6e']]) +
      grad(P + 'grn', [[0, '#4e3a52'], [0.5, '#43304a'], [1, '#2e2038']]) +
      rad(P + 'glow', [[0, '#ffd98a', 0.5], [1, '#ffd98a', 0]]) + VIG;
    return { defs, body: S };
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
  // wave B shared helpers, verbatim from murals-wave-b.js
  // ---------- shared helpers (same language as designs-mural.js) ----------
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
  function smoothClosed(pts) {
    const n = pts.length; let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[0]) / 6];
      d += 'C' + c1[0].toFixed(1) + ' ' + c1[1].toFixed(1) + ' ' + c2[0].toFixed(1) + ' ' + c2[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d + 'Z';
  }
  const f1 = v => Math.round(v * 10) / 10;
  function cloud(R, cx, cy, sc, op, fill) {
    let g = '<g fill="' + fill + '" opacity="' + op + '">';
    const puffs = [[-70, 6, 42], [-34, -12, 52], [14, -16, 58], [58, -2, 44], [88, 10, 30], [-2, 10, 62]];
    for (const p of puffs) g += '<ellipse cx="' + f1(cx + p[0] * sc) + '" cy="' + f1(cy + p[1] * sc) + '" rx="' + f1(p[2] * sc) + '" ry="' + f1(p[2] * 0.52 * sc) + '"/>';
    g += '<rect x="' + f1(cx - 105 * sc) + '" y="' + f1(cy) + '" width="' + f1(210 * sc) + '" height="' + f1(14 * sc) + '" rx="' + f1(7 * sc) + '"/></g>';
    return g;
  }
  function bird(x, y, sc, op, col) {
    return '<path d="M' + f1(x - 13 * sc) + ' ' + f1(y) + ' Q' + f1(x - 5 * sc) + ' ' + f1(y - 9 * sc) + ' ' + f1(x) + ' ' + f1(y) +
      ' Q' + f1(x + 5 * sc) + ' ' + f1(y - 9 * sc) + ' ' + f1(x + 13 * sc) + ' ' + f1(y) + '" fill="none" stroke="' + col + '" stroke-width="' + f1(3 * sc) + '" stroke-linecap="round" opacity="' + op + '"/>';
  }
  // dense ground texture: small stones/pebbles
  function gravel(R, n, x0, x1, y0, y1, cols, rMin, rMax, avoid) {
    let g = '';
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
      if (avoid && avoid(x, y)) continue;
      g += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rMin + R() * (rMax - rMin)) + '" ry="' + f1((rMin + R() * (rMax - rMin)) * 0.55) + '" fill="' + cols[(R() * cols.length) | 0] + '" opacity="' + f1(0.25 + R() * 0.4) + '"/>';
    }
    return g;
  }
  // perspective cobble field: rows shrink toward y0 (top)
  function cobbles(R, x0, x1, y0, y1, rows, cols, light, dark) {
    let g = '';
    for (let rI = 0; rI < rows; rI++) {
      const t = rI / rows, y = y0 + (y1 - y0) * Math.pow(t, 1.25);
      const rh = 6 + 26 * Math.pow(t, 1.25), off = (rI % 2) * 0.5;
      for (let cI = 0; cI < cols; cI++) {
        const cw = (x1 - x0) / cols, x = x0 + (cI + off) * cw + (R() - 0.5) * 3;
        if (x > x1 - cw * 0.4) continue;
        g += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(cw * 0.86) + '" height="' + f1(rh * 0.8) + '" rx="' + f1(rh * 0.34) + '" fill="' + (R() < 0.5 ? dark : light) + '" opacity="' + f1(0.5 + R() * 0.35) + '"/>';
      }
    }
    return g;
  }
  function stars(R, n, yMax, col) {
    let g = '';
    for (let i = 0; i < n; i++) {
      const x = R() * 800, y = R() * yMax, r = 0.8 + R() * 1.9;
      g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="' + col + '" opacity="' + f1(0.25 + R() * 0.65) + '"/>';
    }
    return g;
  }
  function grassTufts(R, n, x0, x1, y0, y1, col, avoid) {
    let g = '<g stroke="' + col + '" stroke-linecap="round" fill="none">';
    let placed = 0, guard = 0;
    while (placed < n && guard++ < n * 12) {
      const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0);
      if (avoid && avoid(x, y)) continue;
      const sc = 0.7 + R() * 0.6;
      for (let b = -2; b <= 2; b++) g += '<path d="M' + f1(x) + ' ' + f1(y) + ' Q' + f1(x + b * 5 * sc) + ' ' + f1(y - 9 * sc) + ' ' + f1(x + b * 8.5 * sc) + ' ' + f1(y - 15 * sc) + '" stroke-width="' + f1(2.6 * sc) + '" opacity="0.8"/>';
      placed++;
    }
    return g + '</g>';
  }
  // swag of triangular bunting between two points
  function bunting(x0, y0, x1, y1, sag, n, cols, flagH) {
    let g = '<path d="M' + x0 + ' ' + y0 + ' Q' + f1((x0 + x1) / 2) + ' ' + f1(Math.max(y0, y1) + sag) + ' ' + x1 + ' ' + y1 + '" fill="none" stroke="#5d4630" stroke-width="3"/>';
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1), mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * ((x0 + x1) / 2) + t * t * x1;
      const y = mt * mt * y0 + 2 * mt * t * (Math.max(y0, y1) + sag) + t * t * y1;
      g += '<path d="M' + f1(x - flagH * 0.55) + ' ' + f1(y) + ' L' + f1(x + flagH * 0.55) + ' ' + f1(y) + ' L' + f1(x) + ' ' + f1(y + flagH) + ' Z" fill="' + cols[i % cols.length] + '"/>';
    }
    return g;
  }
  // swag of round string-light bulbs
  function stringLights(x0, y0, x1, y1, sag, n, glow) {
    let g = '<path d="M' + x0 + ' ' + y0 + ' Q' + f1((x0 + x1) / 2) + ' ' + f1(Math.max(y0, y1) + sag) + ' ' + x1 + ' ' + y1 + '" fill="none" stroke="#4a3418" stroke-width="2.6"/>';
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1), mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * ((x0 + x1) / 2) + t * t * x1;
      const y = mt * mt * y0 + 2 * mt * t * (Math.max(y0, y1) + sag) + t * t * y1;
      g += '<line x1="' + f1(x) + '" y1="' + f1(y) + '" x2="' + f1(x) + '" y2="' + f1(y + 7) + '" stroke="#4a3418" stroke-width="2"/>';
      g += '<circle cx="' + f1(x) + '" cy="' + f1(y + 13) + '" r="6" fill="' + glow + '"/>';
      g += '<circle cx="' + f1(x) + '" cy="' + f1(y + 13) + '" r="11" fill="' + glow + '" opacity="0.22"/>';
    }
    return g;
  }
  // lattice mast between two foot points converging to a top width
  function lattice(x0, yBot, x1, yTop, halfBot, halfTop, col, sw, tiers) {
    let g = '<g stroke="' + col + '" stroke-width="' + sw + '" stroke-linecap="round">';
    g += '<path d="M' + f1(x0 - halfBot) + ' ' + yBot + ' L' + f1(x0 - halfTop) + ' ' + yTop + '"/>';
    g += '<path d="M' + f1(x0 + halfBot) + ' ' + yBot + ' L' + f1(x0 + halfTop) + ' ' + yTop + '"/>';
    if (x1 !== null) {
      g += '<path d="M' + f1(x1 - halfBot) + ' ' + yBot + ' L' + f1(x1 - halfTop) + ' ' + yTop + '"/>';
      g += '<path d="M' + f1(x1 + halfBot) + ' ' + yBot + ' L' + f1(x1 + halfTop) + ' ' + yTop + '"/>';
    }
    for (let i = 1; i <= tiers; i++) {
      const t = i / (tiers + 1), y = yBot + (yTop - yBot) * t, h = halfBot + (halfTop - halfBot) * t;
      g += '<path d="M' + f1(x0 - h) + ' ' + f1(y) + ' L' + f1(x0 + h) + ' ' + f1(y) + '"/>';
      const y2 = yBot + (yTop - yBot) * (i + 1) / (tiers + 1), h2 = halfBot + (halfTop - halfBot) * (i + 1) / (tiers + 1);
      if (i <= tiers) {
        g += '<path d="M' + f1(x0 - h) + ' ' + f1(y) + ' L' + f1(x0 + h2) + ' ' + f1(y2) + '"/>';
        g += '<path d="M' + f1(x0 + h) + ' ' + f1(y) + ' L' + f1(x0 - h2) + ' ' + f1(y2) + '"/>';
      }
    }
    return g + '</g>';
  }
  // striped shop awning with a scalloped lower edge (replaces the
  // triangle rows that read as spikes in the first pass)
  function awning(x, y, w, h, colA, colB, n) {
    let g = '';
    const sw = w / n;
    for (let i = 0; i < n; i++) {
      g += '<rect x="' + f1(x + i * sw) + '" y="' + f1(y) + '" width="' + f1(sw + 0.6) + '" height="' + f1(h) + '" fill="' + (i % 2 ? colA : colB) + '"/>';
      g += '<circle cx="' + f1(x + (i + 0.5) * sw) + '" cy="' + f1(y + h) + '" r="' + f1(sw / 2) + '" fill="' + (i % 2 ? colA : colB) + '"/>';
    }
    return g;
  }
  function lampGlow(cx, cy, r, col) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + col + '" opacity="0.20"/><circle cx="' + cx + '" cy="' + cy + '" r="' + f1(r * 0.45) + '" fill="' + col + '" opacity="0.35"/>';
  }
  function svgDoc(defs, body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 800 1200"><defs>' + defs + '</defs>' + body + '</svg>';
  }
  function countEls(svg) { return (svg.match(/<(path|circle|ellipse|rect|line|polyline|polygon)\b/g) || []).length; }

  // family palettes (DISTRICT_STYLES): signal accent #d98a00 / accent2 #14666b;
  // terminus accent #7a3b8f / accent2 #c98a12.
  const BRASS = ['#f6cd7d', '#e79a3c', '#c06f1d'], BRASS_INK = '#8f4f16';
  const TEAL_D = '#0d4a50', TEAL = '#14666b', TEAL_L = '#1b7f86';
  const CREAM = '#fff6df';

  // ================================================================
  // BLOCK 101-110 — "Rocket Vale" · Gate 110 Splitworks (signal)
  // Dawn launch yard: a plump rocket on its gantry, floodlights,
  // tool scatter from the block's own levels. Interest sits low:
  // the rocket's belly, drums, crates and coils fill the lower 2/3.
  // ================================================================
function scene110() {
    const R = rng(110110), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    add('<rect x="0" y="0" width="800" height="470" fill="url(#m110sky)"/>');
    add(stars(R, 46, 190, '#fff3cf'));
    add('<circle cx="150" cy="330" r="118" fill="url(#m110sun)"/>');
    add('<circle cx="150" cy="330" r="74" fill="#ffedb8"/>');
    add('<circle cx="150" cy="330" r="60" fill="#fff6d8" opacity="0.75"/>');
    add(cloud(R, 560, 110, 0.8, 0.8, '#ffe9c4'));
    add(cloud(R, 690, 220, 0.55, 0.65, '#ffe9c4'));
    add(cloud(R, 330, 84, 0.6, 0.7, '#fff3d0'));
    add(bird(600, 150, 0.9, 0.5, '#8a5a20') + bird(648, 122, 0.65, 0.4, '#8a5a20'));
    // distant skyline: sheds, chimney, water tower (quiet silhouettes)
    const SIL = '#9a6a35', SIL_D = '#7d5527';
    add('<g fill="' + SIL + '"><path d="M0 452 L0 388 L92 356 L196 388 L196 452 Z"/><path d="M196 452 L196 402 L300 402 L300 452 Z"/></g>');
    add('<path d="M-6 394 L98 354 L202 394 L190 408 L98 370 L6 408 Z" fill="' + SIL_D + '"/>');
    add('<rect x="248" y="330" width="24" height="122" fill="' + SIL + '"/><rect x="243" y="320" width="34" height="13" rx="3" fill="' + SIL_D + '"/>');
    for (let i = 0; i < 5; i++) add('<circle cx="' + f1(258 + i * 6) + '" cy="' + f1(300 - i * 16) + '" r="' + f1(6 + i * 2.4) + '" fill="#fff3d0" opacity="' + f1(0.5 - i * 0.06) + '"/>');
    add('<g stroke="' + SIL_D + '" stroke-width="6" stroke-linecap="round"><path d="M618 452 L634 386"/><path d="M726 452 L710 386"/><path d="M626 420 L718 420"/></g>');
    add('<path d="M606 386 L606 340 Q606 326 620 326 L724 326 Q738 326 738 340 L738 386 Q672 398 606 386 Z" fill="' + SIL + '"/>');
    add('<path d="M596 328 L672 290 L748 328 L734 336 L672 302 L610 336 Z" fill="' + SIL_D + '"/>');
    // ground
    add('<rect x="0" y="446" width="800" height="754" fill="url(#m110gnd)"/>');
    add('<path d="M0 470 L800 452 L800 500 L0 520 Z" fill="#8a6238" opacity="0.5"/>');
    // launch pad slab
    add('<path d="M238 1080 L586 1080 L640 1200 L180 1200 Z" fill="#7e6a50"/>');
    add('<path d="M252 1092 L572 1092 L616 1200 L206 1200 Z" fill="#8d7757"/>');
    // gantry tower (right of rocket): lattice mast + swing arms
    add(lattice(618, 1078, null, 470, 64, 40, '#6e4a22', 9, 11));
    add('<rect x="540" y="452" width="168" height="26" rx="6" fill="#7d5527"/>');
    add('<rect x="540" y="452" width="168" height="9" rx="4" fill="#9a6a35"/>');
    for (const ay of [600, 742, 884]) {
      add('<path d="M560 ' + ay + ' L478 ' + (ay + 8) + '" stroke="#6e4a22" stroke-width="13" stroke-linecap="round"/>');
      add('<rect x="452" y="' + (ay - 4) + '" width="34" height="26" rx="5" fill="#7d5527"/>');
      add('<circle cx="469" cy="' + (ay + 9) + '" r="5" fill="#f6cd7d"/>');
    }
    // crane jib on gantry top
    add('<path d="M618 452 L618 402 L392 402" stroke="#6e4a22" stroke-width="10" stroke-linecap="round" fill="none"/>');
    add('<path d="M618 402 L470 452" stroke="#6e4a22" stroke-width="6" fill="none"/>');
    add('<line x1="428" y1="402" x2="428" y2="470" stroke="#4a3418" stroke-width="3.4"/>');
    add('<rect x="416" y="470" width="24" height="16" rx="3" fill="#7d5527"/>');
    // THE ROCKET (hero, centre) — cream body, teal cone + fins, brass trim
    add('<g>');
    // fins
    add('<path d="M318 1006 Q268 1086 262 1140 L322 1140 Q326 1080 330 1030 Z" fill="' + TEAL + '"/>');
    add('<path d="M506 1006 Q556 1086 562 1140 L502 1140 Q498 1080 494 1030 Z" fill="' + TEAL + '"/>');
    add('<path d="M318 1006 Q290 1070 284 1128 L322 1128 Q326 1076 330 1034 Z" fill="' + TEAL_L + '" opacity="0.8"/>');
    add('<path d="M506 1006 Q534 1070 540 1128 L502 1128 Q498 1076 494 1034 Z" fill="' + TEAL_D + '" opacity="0.55"/>');
    // body
    add('<path d="M330 1030 L330 640 Q330 520 412 452 Q494 520 494 640 L494 1030 Q412 1058 330 1030 Z" fill="url(#m110body)"/>');
    // nose cone band + tip
    add('<path d="M356 556 Q412 470 468 556 Q412 532 356 556 Z" fill="' + TEAL + '"/>');
    add('<circle cx="412" cy="452" r="10" fill="url(#m110brass)"/>');
    // teal cheat bands
    add('<path d="M330 700 Q412 726 494 700 L494 742 Q412 768 330 742 Z" fill="' + TEAL + '" opacity="0.9"/>');
    add('<path d="M330 958 Q412 984 494 958 L494 996 Q412 1022 330 996 Z" fill="' + TEAL + '" opacity="0.9"/>');
    // portholes (blank brass rings, no letters)
    for (const py of [620, 806]) {
      add('<circle cx="412" cy="' + py + '" r="37" fill="url(#m110brass)"/>');
      add('<circle cx="412" cy="' + py + '" r="27" fill="#bfe6ea"/>');
      add('<circle cx="412" cy="' + py + '" r="27" fill="none" stroke="' + BRASS_INK + '" stroke-width="3"/>');
      add('<ellipse cx="402" cy="' + (py - 9) + '" rx="11" ry="7" fill="#ffffff" opacity="0.65"/>');
    }
    // panel seams + rivet rows
    add('<path d="M348 640 L348 1010 M476 640 L476 1010" stroke="#d8c49a" stroke-width="3" fill="none" opacity="0.8"/>');
    for (let i = 0; i < 26; i++) { const y = 660 + i * 13.4; add('<circle cx="348" cy="' + f1(y) + '" r="2.6" fill="#c9ae76"/><circle cx="476" cy="' + f1(y) + '" r="2.6" fill="#c9ae76"/>'); }
    for (let i = 0; i < 15; i++) { const x = 344 + i * 9.4; add('<circle cx="' + f1(x) + '" cy="876" r="2.6" fill="#c9ae76"/>'); }
    add('<rect x="330" y="862" width="164" height="28" fill="#e8d9b0" opacity="0.55"/>');
    // engine skirt + nozzle
    add('<path d="M344 1036 L480 1036 L466 1096 L358 1096 Z" fill="#5d4630"/>');
    add('<path d="M372 1096 L452 1096 L440 1136 L384 1136 Z" fill="#3f2f1c"/>');
    add('<ellipse cx="412" cy="1138" rx="30" ry="7" fill="#241a0e"/>');
    // scaffold platform hugging the left side
    add('<g stroke="#6e4a22" stroke-width="7" stroke-linecap="round"><path d="M296 1140 L296 620"/><path d="M296 700 L336 700"/><path d="M296 830 L336 830"/><path d="M296 960 L336 960"/><path d="M296 700 L336 830" stroke-width="4"/><path d="M296 830 L336 700" stroke-width="4"/><path d="M296 830 L336 960" stroke-width="4"/><path d="M296 960 L336 830" stroke-width="4"/></g>');
    add('<rect x="284" y="606" width="66" height="12" rx="4" fill="#7d5527"/>');
    add('</g>');
    // steam wisps at the base (soft clustered puffs)
    {
      let g = '<g fill="#fff8ea">';
      const puffs = [[330, 1150, 30], [368, 1168, 38], [420, 1174, 42], [472, 1164, 34], [505, 1146, 24], [300, 1168, 22], [392, 1186, 30], [452, 1188, 26]];
      for (const p of puffs) g += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + f1(p[2] * 0.42) + '" opacity="' + rr(0.35, 0.6).toFixed(2) + '"/>';
      add(g + '</g>');
    }
    // floodlight masts (left + right foreground)
    function flood(x, yBase, yTop) {
      let g = '<path d="M' + x + ' ' + yBase + ' L' + x + ' ' + yTop + '" stroke="#5d4630" stroke-width="9" stroke-linecap="round"/>';
      g += '<rect x="' + (x - 34) + '" y="' + (yTop - 16) + '" width="68" height="26" rx="6" fill="#4a3418"/>';
      for (const dx of [-20, 0, 20]) { g += '<circle cx="' + (x + dx) + '" cy="' + (yTop - 3) + '" r="7.5" fill="#ffe9ae"/>'; g += lampGlow(x + dx, yTop - 3, 17, '#ffd98a'); }
      return g;
    }
    add(flood(96, 1150, 800));
    add(flood(716, 1160, 836));
    // fuel drums (left foreground cluster)
    function drum(x, y, sc, body, band) {
      return '<g><rect x="' + f1(x - 26 * sc) + '" y="' + f1(y - 62 * sc) + '" width="' + f1(52 * sc) + '" height="' + f1(62 * sc) + '" rx="' + f1(7 * sc) + '" fill="' + body + '"/>' +
        '<rect x="' + f1(x - 26 * sc) + '" y="' + f1(y - 44 * sc) + '" width="' + f1(52 * sc) + '" height="' + f1(8 * sc) + '" fill="' + band + '"/>' +
        '<rect x="' + f1(x - 26 * sc) + '" y="' + f1(y - 20 * sc) + '" width="' + f1(52 * sc) + '" height="' + f1(8 * sc) + '" fill="' + band + '"/>' +
        '<ellipse cx="' + f1(x) + '" cy="' + f1(y - 62 * sc) + '" rx="' + f1(26 * sc) + '" ry="' + f1(7 * sc) + '" fill="' + band + '"/></g>';
    }
    add(drum(120, 1096, 1.15, '#c65a35', '#a03e22'));
    add(drum(178, 1118, 0.95, TEAL, TEAL_D));
    add(drum(84, 1130, 0.85, '#e79a3c', '#c06f1d'));
    add(drum(668, 1110, 1.0, TEAL, TEAL_D));
    // crates (right foreground)
    function crate(x, y, s, tone) {
      return '<g><rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" rx="5" fill="' + tone + '"/>' +
        '<path d="M' + x + ' ' + y + ' L' + (x + s) + ' ' + (y + s) + ' M' + (x + s) + ' ' + y + ' L' + x + ' ' + (y + s) + '" stroke="#6e4a22" stroke-width="5" opacity="0.55"/>' +
        '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" rx="5" fill="none" stroke="#6e4a22" stroke-width="5"/></g>';
    }
    add(crate(596, 1052, 62, '#a9743f'));
    add(crate(664, 1052, 62, '#bd8b52'));
    add(crate(630, 992, 58, '#a9743f'));
    // cable coils on the ground
    for (const cc of [[238, 1152, 34], [560, 1166, 28]]) {
      let g = '';
      for (let i = 0; i < 4; i++) g += '<ellipse cx="' + cc[0] + '" cy="' + f1(cc[1] - i * 7) + '" rx="' + f1(cc[2] - i * 3) + '" ry="' + f1((cc[2] - i * 3) * 0.34) + '" fill="none" stroke="#3f2f1c" stroke-width="6"/>';
      add(g);
    }
    // tool props lying on the yard (the block's own subjects: wrench, screwdriver)
    add('<g transform="translate(196 1030) rotate(-24)"><rect x="-9" y="-52" width="18" height="72" rx="8" fill="#7e8c93"/><path d="M-13 -52 A17 17 0 1 1 13 -52 L5 -44 A8.5 8.5 0 1 0 -5 -44 Z" fill="#7e8c93"/><rect x="-7" y="16" width="14" height="34" rx="6" fill="#c65a35"/></g>');
    add('<g transform="translate(300 1180) rotate(68)"><rect x="-5" y="-44" width="10" height="52" rx="4" fill="#b9c4c9"/><rect x="-10" y="6" width="20" height="30" rx="8" fill="#e79a3c"/></g>');
    // safety cones (striped, no text)
    function cone(x, y, s) {
      return '<g><path d="M' + f1(x - 15 * s) + ' ' + f1(y) + ' L' + f1(x) + ' ' + f1(y - 44 * s) + ' L' + f1(x + 15 * s) + ' ' + f1(y) + ' Z" fill="#e8572a"/>' +
        '<rect x="' + f1(x - 9.5 * s) + '" y="' + f1(y - 27 * s) + '" width="' + f1(19 * s) + '" height="' + f1(9 * s) + '" fill="#fff6df"/>' +
        '<rect x="' + f1(x - 19 * s) + '" y="' + f1(y) + '" width="' + f1(38 * s) + '" height="' + f1(7 * s) + '" rx="3" fill="#c2431f"/></g>';
    }
    add(cone(238, 1018, 1) + cone(600, 1006, 0.9) + cone(150, 990, 0.8) + cone(700, 960, 0.75));
    // ground texture: gravel + tufts + a sun puddle
    add(gravel(R, 1900, 8, 792, 470, 1192, ['#6e4f30', '#7d5a38', '#5d4630', '#8d6a42'], 2.5, 7, (x, y) => (x > 248 && x < 582 && y < 1160) || (x > 536 && x < 724 && y > 440 && y < 1090)));
    // pad edge bolts + scattered yard bolts
    {
      let g = '';
      for (let i = 0; i < 30; i++) { const t = i / 29, x = 196 + t * 428, y = 1086 + t * 6; g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="4" fill="#4a3418"/>'; }
      for (let i = 0; i < 60; i++) { const x = rr(16, 784), y = rr(960, 1184); g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(2, 3.6)) + '" fill="#3f2f1c" opacity="' + f1(rr(0.4, 0.8)) + '"/>'; }
      add(g);
    }
    add('<ellipse cx="238" cy="952" rx="48" ry="11" fill="#ffe1a0" opacity="0.16"/><ellipse cx="230" cy="950" rx="24" ry="5" fill="#fff3cf" opacity="0.22"/>');
    add(grassTufts(R, 26, 10, 790, 480, 1190, '#3e7d4c', (x, y) => (x > 170 && x < 660 && y > 1040) || (x > 250 && x < 580 && y < 1150) || (x > 540 && x < 720 && y > 440 && y < 1090)));
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m110vig)"/>');
    const DEFS =
      '<linearGradient id="m110sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c873"/><stop offset="0.55" stop-color="#f4a95c"/><stop offset="1" stop-color="#eda23f"/></linearGradient>' +
      '<radialGradient id="m110sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.9"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="m110gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7c52"/><stop offset="0.4" stop-color="#86694a"/><stop offset="1" stop-color="#6b4f30"/></linearGradient>' +
      '<linearGradient id="m110body" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset="0.55" stop-color="#fdf3da"/><stop offset="1" stop-color="#f0dfba"/></linearGradient>' +
      '<linearGradient id="m110brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' + BRASS[0] + '"/><stop offset="0.55" stop-color="' + BRASS[1] + '"/><stop offset="1" stop-color="' + BRASS[2] + '"/></linearGradient>' +
      '<radialGradient id="m110vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#3c2208" stop-opacity="0"/><stop offset="1" stop-color="#3c2208" stop-opacity="0.16"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene120() {
    const R = rng(120120), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    const PUR = '#7a3b8f', PUR_D = '#5d2a6e', GOLD = '#c98a12';
    add('<rect x="0" y="0" width="800" height="430" fill="url(#m120sky)"/>');
    add('<circle cx="652" cy="128" r="86" fill="url(#m120sun)"/>');
    add('<circle cx="652" cy="128" r="50" fill="#fff3cf"/>');
    add(cloud(R, 150, 100, 0.85, 0.8, '#fdf0dd'));
    add(cloud(R, 380, 66, 0.55, 0.65, '#fdf0dd'));
    add(cloud(R, 90, 226, 0.5, 0.55, '#f7e3ee'));
    add(bird(240, 170, 0.9, 0.5, '#6e4460') + bird(288, 146, 0.62, 0.4, '#6e4460'));
    // rooftops silhouette behind the square
    add('<g fill="#8a5a7e"><path d="M0 430 L0 356 L84 330 L160 356 L160 430 Z"/><path d="M160 430 L160 372 L258 372 L258 430 Z"/><path d="M540 430 L540 366 L636 340 L724 366 L724 430 Z"/><path d="M724 430 L724 380 L800 380 L800 430 Z"/></g>');
    add('<g fill="#75506a"><path d="M-4 362 L84 328 L164 362 L154 374 L84 344 L6 374 Z"/><path d="M532 372 L636 338 L732 372 L722 384 L636 354 L542 384 Z"/></g>');
    for (const wx of [36, 196, 566, 668, 752]) add('<rect x="' + wx + '" y="392" width="16" height="21" rx="3" fill="#ffe9ae" opacity="0.85"/>');
    // square ground (drawn before the tower so its legs stand in it)
    add('<rect x="0" y="424" width="800" height="776" fill="url(#m120gnd)"/>');
    add(cobbles(R, 6, 794, 440, 1196, 26, 15, '#a8836a', '#8a6a52'));
    // fine pebble speckle between the cobbles (kept off the set pieces)
    add(gravel(R, 520, 8, 792, 446, 1192, ['#77604a', '#8a6f52', '#66503c'], 1.6, 4, (x, y) => (x > 236 && x < 564 && y > 856 && y < 1096) || (x > 16 && x < 252 && y > 496 && y < 724) || (x > 626 && x < 774 && y > 586 && y < 824) || (x > 276 && x < 524 && y > 420 && y < 660)));
    // THE TOWER (hero, centre-back) — lattice legs, two decks, spire
    {
      let g = '<g stroke="#4a2c46" stroke-linecap="round">';
      g += '<path d="M296 640 L368 268 M504 640 L432 268" stroke-width="13"/>';
      g += '<path d="M312 640 L376 300 M488 640 L424 300" stroke-width="6" opacity="0.75"/>';
      // arch cross-bracing between the legs
      for (let i = 0; i < 6; i++) {
        const t = i / 6, y0 = 622 - t * 150, y1 = 622 - (t + 1 / 6) * 150;
        const xl0 = 296 + (368 - 296) * (640 - y0) / 372 * 0 + 296 * 0 + (368 - 296) * ((640 - y0) / 372), xr0 = 504 - (504 - 432) * ((640 - y0) / 372);
        const xl1 = 296 + (368 - 296) * ((640 - y1) / 372), xr1 = 504 - (504 - 432) * ((640 - y1) / 372);
        g += '<path d="M' + f1(xl0) + ' ' + f1(y0) + ' L' + f1(xr1) + ' ' + f1(y1) + '" stroke-width="4.6"/>';
        g += '<path d="M' + f1(xr0) + ' ' + f1(y0) + ' L' + f1(xl1) + ' ' + f1(y1) + '" stroke-width="4.6"/>';
      }
      g += '<path d="M310 560 Q400 500 490 560" stroke-width="9" fill="none"/>';
      // horizontal rungs tying the legs
      for (const ry of [452, 520, 592]) {
        const t = (640 - ry) / 372, xl = 296 + 72 * t, xr = 504 - 72 * t;
        g += '<path d="M' + f1(xl) + ' ' + ry + ' L' + f1(xr) + ' ' + ry + '" stroke-width="5.4"/>';
      }
      // first deck + upper pyramid
      g += '<path d="M338 268 L462 268 L446 226 L354 226 Z" stroke-width="0" fill="#4a2c46"/>';
      g += '<path d="M362 226 L400 118 L438 226" stroke-width="9" fill="none"/>';
      g += '<path d="M374 178 L426 178" stroke-width="6"/>';
      g += '<path d="M400 118 L400 78" stroke-width="6"/>';
      add(g + '</g>');
      add('<circle cx="400" cy="70" r="8" fill="' + GOLD + '"/>');
      add('<rect x="330" y="252" width="140" height="12" rx="5" fill="' + GOLD + '"/>');
      // deck windows
      for (const wx of [372, 396, 420]) add('<rect x="' + wx + '" y="232" width="12" height="16" rx="3" fill="#ffe9ae"/>');
    }
    // a paved medallion ring around the fountain + stone joint dots
    {
      let g = '';
      for (let ring = 0; ring < 3; ring++) {
        const rr2 = 218 + ring * 30, n = 26 + ring * 8;
        for (let i = 0; i < n; i++) { const p = polar(400, 982, rr2, i / n * Math.PI * 2); g += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="6" fill="' + (i % 2 ? '#7a3b8f' : '#c98a12') + '" opacity="0.55"/>'; }
      }
      for (let i = 0; i < 150; i++) { const x = rr(14, 786), y = rr(1050, 1186); g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(1.4, 2.8)) + '" fill="#5d4630" opacity="' + f1(rr(0.2, 0.45)) + '"/>'; }
      add(g);
    }
    // cafe (left): awning, tables, chairs
    add('<g><rect x="30" y="560" width="196" height="150" rx="8" fill="#6e4460"/>');
    add('<rect x="46" y="592" width="52" height="66" rx="5" fill="#ffe9ae" opacity="0.9"/><rect x="116" y="592" width="52" height="66" rx="5" fill="#ffe9ae" opacity="0.9"/>');
    add(awning(16, 516, 228, 34, PUR, CREAM, 7));
    add('<rect x="14" y="510" width="228" height="10" rx="5" fill="' + PUR_D + '"/>');
    for (const tb of [[86, 800], [168, 872]]) {
      add('<ellipse cx="' + tb[0] + '" cy="' + tb[1] + '" rx="34" ry="10" fill="#fff6df"/>');
      add('<rect x="' + (tb[0] - 4) + '" y="' + tb[1] + '" width="8" height="34" fill="#4a2c46"/>');
      add('<path d="M' + (tb[0] - 46) + ' ' + (tb[1] - 2) + ' Q' + tb[0] + ' ' + (tb[1] - 52) + ' ' + (tb[0] + 46) + ' ' + (tb[1] - 2) + ' Z" fill="' + GOLD + '"/>');
      add('<line x1="' + tb[0] + '" y1="' + (tb[1] - 26) + '" x2="' + tb[0] + '" y2="' + (tb[1] - 2) + '" stroke="#4a2c46" stroke-width="4"/>');
      add('<circle cx="' + tb[0] + '" cy="' + (tb[1] - 6) + '" r="6" fill="#e23b3b"/>');
    }
    add('</g>');
    // phone booth (right, plum with gold trim)
    add('<g><rect x="636" y="600" width="92" height="196" rx="9" fill="' + PUR + '"/>');
    add('<rect x="636" y="600" width="92" height="26" rx="9" fill="' + PUR_D + '"/>');
    add('<circle cx="682" cy="613" r="8" fill="' + GOLD + '"/>');
    for (let rI = 0; rI < 3; rI++) for (let cI = 0; cI < 2; cI++) add('<rect x="' + (648 + cI * 36) + '" y="' + (640 + rI * 44) + '" width="28" height="36" rx="4" fill="#ffe9ae" opacity="0.92"/>');
    add('<rect x="630" y="792" width="104" height="12" rx="5" fill="' + PUR_D + '"/></g>');
    // gramophone corner (right foreground)
    add('<g><rect x="600" y="1006" width="86" height="62" rx="7" fill="#7d5027"/>');
    add('<path d="M612 1006 L612 1068 M674 1006 L674 1068" stroke="#5d3a1e" stroke-width="6"/>');
    add('<path d="M643 1006 L643 940" stroke="#5d3a1e" stroke-width="7"/>');
    // gramophone horn: a true cone flaring to an elliptical bell
    add('<path d="M636 948 L576 838 L664 800 L652 942 Z" fill="url(#m120brass)"/>');
    add('<path d="M636 948 L576 838 L664 800 L652 942 Z" fill="none" stroke="#8f4f16" stroke-width="3.4"/>');
    add('<ellipse cx="620" cy="819" rx="52" ry="27" fill="url(#m120brass)" transform="rotate(-24 620 819)"/>');
    add('<ellipse cx="620" cy="819" rx="38" ry="18" fill="#8f4f16" transform="rotate(-24 620 819)"/>');
    add('<ellipse cx="620" cy="819" rx="24" ry="10" fill="#5d3410" transform="rotate(-24 620 819)"/>');
    add('<circle cx="643" cy="1024" r="10" fill="url(#m120brass)"/></g>');
    // fountain (centre-lower hero of the square)
    add('<ellipse cx="400" cy="986" rx="196" ry="52" fill="#8a6a9e"/>');
    add('<ellipse cx="400" cy="976" rx="182" ry="46" fill="#7fb3d9"/>');
    add('<ellipse cx="400" cy="972" rx="150" ry="36" fill="#a8d8f2"/>');
    add('<path d="M330 1000 Q400 1026 470 1000 L462 1052 Q400 1072 338 1052 Z" fill="' + PUR_D + '"/>');
    add('<rect x="382" y="872" width="36" height="104" rx="10" fill="' + PUR_D + '"/>');
    add('<ellipse cx="400" cy="876" rx="58" ry="16" fill="#8a6a9e"/>');
    add('<ellipse cx="400" cy="870" rx="46" ry="12" fill="#a8d8f2"/>');
    add('<circle cx="400" cy="838" r="15" fill="url(#m120brass)"/>');
    {
      let g = '<g stroke="#dff2fc" fill="none" stroke-linecap="round">';
      for (const dx of [-64, -32, 0, 32, 64]) g += '<path d="M400 852 Q' + (400 + dx * 0.5) + ' ' + (896) + ' ' + (400 + dx) + ' 958" stroke-width="4.4" opacity="0.85"/>';
      for (const dx of [-110, -84, 84, 110]) g += '<path d="M400 884 Q' + (400 + dx * 0.4) + ' 930 ' + (400 + dx) + ' 966" stroke-width="3.6" opacity="0.7"/>';
      add(g + '</g>');
      let sp = '';
      for (let i = 0; i < 90; i++) { const x = rr(230, 570), y = rr(930, 1000); sp += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(1.2, 2.8)) + '" fill="#ffffff" opacity="' + f1(rr(0.3, 0.8)) + '"/>'; }
      add(sp);
    }
    // lampposts
    for (const lp of [[268, 700], [532, 700], [120, 1050], [680, 1086]]) {
      add('<path d="M' + lp[0] + ' ' + lp[1] + ' L' + lp[0] + ' ' + (lp[1] - 96) + '" stroke="#4a2c46" stroke-width="7" stroke-linecap="round"/>');
      add('<path d="M' + (lp[0] - 13) + ' ' + (lp[1] - 84) + ' L' + lp[0] + ' ' + (lp[1] - 112) + ' L' + (lp[0] + 13) + ' ' + (lp[1] - 84) + ' Z" fill="#4a2c46"/>');
      add(lampGlow(lp[0], lp[1] - 96, 24, '#ffd98a'));
      add('<circle cx="' + lp[0] + '" cy="' + (lp[1] - 96) + '" r="8" fill="#ffe9ae"/>');
    }
    // planters with round shrubs
    for (const pl of [[286, 1108], [514, 1108], [66, 940]]) {
      add('<path d="M' + (pl[0] - 34) + ' ' + pl[1] + ' L' + (pl[0] + 34) + ' ' + pl[1] + ' L' + (pl[0] + 26) + ' ' + (pl[1] + 34) + ' L' + (pl[0] - 26) + ' ' + (pl[1] + 34) + ' Z" fill="#a03e22"/>');
      let sh = '';
      for (let i = 0; i < 14; i++) { const a = rr(0, 6.28), d = rr(0, 22); sh += '<circle cx="' + f1(pl[0] + Math.cos(a) * d) + '" cy="' + f1(pl[1] - 16 + Math.sin(a) * d * 0.6) + '" r="' + f1(rr(10, 17)) + '" fill="' + (R() < 0.5 ? '#3f8a4c' : '#57a85a') + '"/>'; }
      add(sh);
      add('<circle cx="' + (pl[0] - 12) + '" cy="' + (pl[1] - 22) + '" r="5" fill="#e87aa8"/><circle cx="' + (pl[0] + 14) + '" cy="' + (pl[1] - 12) + '" r="4.4" fill="#e87aa8"/>');
    }
    // pigeons on the cobbles
    for (const pg of [[330, 1096, 1], [470, 1130, -1], [250, 1170, 1], [560, 1166, -1], [410, 1180, 1]]) {
      add('<g transform="translate(' + pg[0] + ' ' + pg[1] + ') scale(' + pg[2] + ' 1)"><ellipse cx="0" cy="0" rx="13" ry="9" fill="#8d99a0"/><circle cx="10" cy="-7" r="6" fill="#6a7a72"/><path d="M-12 -2 L-22 -7 L-20 3 Z" fill="#6a7a72"/><circle cx="12" cy="-8" r="1.6" fill="#26333a"/></g>');
    }
    // dropped blank envelope near the postbox (Lost & Found flavour)
    add('<g transform="translate(596 1136) rotate(-12)"><rect x="-30" y="-19" width="60" height="38" rx="4" fill="#fdf6e0"/><path d="M-30 -19 L0 6 L30 -19" stroke="#d8c49a" stroke-width="3.4" fill="none"/></g>');
    add('<g><rect x="556" y="1050" width="34" height="52" rx="7" fill="#c22e2e"/><rect x="556" y="1050" width="34" height="13" rx="6" fill="#8f1f1f"/><rect x="563" y="1072" width="20" height="5" rx="2.4" fill="#4a1414"/></g>');
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m120vig)"/>');
    const DEFS =
      '<linearGradient id="m120sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d5f2"/><stop offset="0.55" stop-color="#f2c9a0"/><stop offset="1" stop-color="#f2a83e"/></linearGradient>' +
      '<radialGradient id="m120sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="m120gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7c62"/><stop offset="0.5" stop-color="#86694e"/><stop offset="1" stop-color="#6e5138"/></linearGradient>' +
      '<linearGradient id="m120brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' + BRASS[0] + '"/><stop offset="0.55" stop-color="' + BRASS[1] + '"/><stop offset="1" stop-color="' + BRASS[2] + '"/></linearGradient>' +
      '<radialGradient id="m120vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1440" stop-opacity="0"/><stop offset="1" stop-color="#2c1440" stop-opacity="0.18"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene130() {
    const R = rng(130130), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    add('<rect x="0" y="0" width="800" height="460" fill="url(#m130sky)"/>');
    add('<circle cx="668" cy="150" r="96" fill="url(#m130sun)"/>');
    add('<circle cx="668" cy="150" r="56" fill="#fff3cf"/>');
    add(cloud(R, 150, 108, 0.85, 0.85, '#fff3d0'));
    add(cloud(R, 420, 66, 0.6, 0.7, '#fff3d0'));
    add(cloud(R, 240, 216, 0.5, 0.55, '#ffeec9'));
    add(bird(180, 260, 0.9, 0.5, '#7a4d16') + bird(228, 236, 0.65, 0.4, '#7a4d16') + bird(560, 268, 0.8, 0.45, '#7a4d16'));
    add('<rect x="0" y="436" width="800" height="764" fill="url(#m130gnd)"/>');
    // tower crane: lattice mast left, long jib across the top
    add(lattice(120, 1080, null, 240, 40, 26, '#8a5a20', 8, 13));
    add('<path d="M94 240 L706 208" stroke="#8a5a20" stroke-width="11" stroke-linecap="round"/>');
    add('<path d="M94 240 L30 252" stroke="#8a5a20" stroke-width="11" stroke-linecap="round"/>');
    add('<path d="M120 240 L330 224 M120 240 L560 216" stroke="#8a5a20" stroke-width="4" fill="none"/>');
    add('<path d="M330 224 L330 300 M560 216 L560 268" stroke="#4a3418" stroke-width="3"/>');
    add('<rect x="312" y="300" width="36" height="20" rx="4" fill="#6e4a22"/>');
    // hanging girder on the hook (right cable)
    add('<g><rect x="452" y="268" width="216" height="17" rx="3" fill="#7e8c93"/><rect x="452" y="292" width="216" height="17" rx="3" fill="#7e8c93"/><rect x="548" y="268" width="16" height="41" fill="#7e8c93"/>');
    for (let i = 0; i < 10; i++) add('<circle cx="' + f1(466 + i * 21) + '" cy="276" r="3" fill="#4c5a60"/>');
    add('</g>');
    add('<rect x="20" y="238" width="34" height="30" rx="4" fill="#6e4a22"/>');
    // girder building frame (centre) — 3 storeys of columns and beams
    {
      let g = '<g fill="#5d6a70">';
      const cols = [268, 356, 444, 532];
      for (const cx of cols) g += '<rect x="' + (cx - 9) + '" y="560" width="18" height="470" rx="3"/>';
      for (const by of [560, 716, 872]) { g += '<rect x="252" y="' + by + '" width="452" height="20" rx="3"/>'; }
      g += '<rect x="252" y="1028" width="452" height="22" rx="3"/>';
      for (const cx of cols) for (const by of [560, 716, 872, 1028]) g += '<rect x="' + (cx - 15) + '" y="' + (by + 2) + '" width="30" height="16" rx="3" fill="#4c5a60"/>';
      add(g + '</g>');
      let rv = '';
      for (const cx of cols) for (let i = 0; i < 16; i++) rv += '<circle cx="' + cx + '" cy="' + f1(592 + i * 27) + '" r="2.8" fill="#39434a"/>';
      for (const by of [570, 726, 882]) for (let i = 0; i < 20; i++) rv += '<circle cx="' + f1(268 + i * 22) + '" cy="' + by + '" r="2.8" fill="#39434a"/>';
      add(rv);
      // cross braces on the top storey
      add('<g stroke="#4c5a60" stroke-width="6"><path d="M268 580 L356 700"/><path d="M356 580 L268 700"/><path d="M444 580 L532 700"/><path d="M532 580 L444 700"/></g>');
      // floor slabs with rebar dots
      add('<rect x="258" y="540" width="440" height="14" rx="4" fill="#9aa4a8"/>');
      let rb = '';
      for (let i = 0; i < 26; i++) rb += '<line x1="' + f1(268 + i * 16.6) + '" y1="540" x2="' + f1(268 + i * 16.6) + '" y2="524" stroke="#7e8c93" stroke-width="3.4"/>';
      add(rb);
      // safety-orange mesh on one bay (blank, no text)
      add('<rect x="452" y="736" width="168" height="128" fill="#e8572a" opacity="0.30"/>');
      let mesh = '<g stroke="#e8572a" stroke-width="2" opacity="0.5">';
      for (let i = 0; i < 9; i++) mesh += '<line x1="' + (452 + i * 21) + '" y1="736" x2="' + (452 + i * 21) + '" y2="864"/>';
      for (let i = 0; i < 7; i++) mesh += '<line x1="452" y1="' + (736 + i * 21) + '" x2="620" y2="' + (736 + i * 21) + '"/>';
      add(mesh + '</g>');
    }
    // excavator (right foreground)
    add('<g><path d="M612 1052 L760 1052 L748 1096 L624 1096 Z" fill="#4a3418"/>');
    for (let i = 0; i < 9; i++) add('<circle cx="' + f1(636 + i * 13.5) + '" cy="1074" r="7.5" fill="#6e5638"/>');
    add('<rect x="636" y="966" width="104" height="66" rx="10" fill="#e79a3c"/>');
    add('<rect x="652" y="978" width="42" height="34" rx="6" fill="#bfe6ea"/>');
    add('<path d="M724 980 L788 884 L812 896 L756 996 Z" fill="#e79a3c"/>');
    add('<path d="M788 884 L742 800 L716 812 L764 902 Z" fill="#e79a3c"/>');
    add('<path d="M716 812 L668 838 Q660 872 690 884 L716 852 Z" fill="#7e8c93"/>');
    add('<path d="M724 980 L756 996 M724 1010 L748 1022" stroke="#c06f1d" stroke-width="6"/></g>');
    // cement mixer (left foreground)
    add('<g><ellipse cx="196" cy="986" rx="86" ry="66" fill="url(#m130mix)"/>');
    add('<path d="M126 940 Q196 1006 266 940" stroke="#c06f1d" stroke-width="9" fill="none"/>');
    add('<path d="M118 986 Q196 1052 274 986" stroke="#c06f1d" stroke-width="9" fill="none" opacity="0.7"/>');
    add('<rect x="252" y="990" width="66" height="20" rx="6" fill="#7e8c93" transform="rotate(24 252 990)"/>');
    add('<rect x="96" y="1044" width="196" height="26" rx="8" fill="#14666b"/>');
    add('<circle cx="140" cy="1082" r="24" fill="#26333a"/><circle cx="140" cy="1082" r="10" fill="#7e8c93"/>');
    add('<circle cx="252" cy="1082" r="24" fill="#26333a"/><circle cx="252" cy="1082" r="10" fill="#7e8c93"/>');
    add('<rect x="104" y="1014" width="60" height="34" rx="6" fill="#14666b"/><rect x="112" y="1020" width="26" height="18" rx="3" fill="#bfe6ea"/></g>');
    // road roller (bottom right)
    add('<g><rect x="586" y="1120" width="150" height="52" rx="24" fill="#8d99a0"/>');
    add('<rect x="586" y="1120" width="150" height="16" rx="8" fill="#aeb8bd"/>');
    add('<rect x="700" y="1058" width="66" height="66" rx="9" fill="#e79a3c"/>');
    add('<rect x="710" y="1066" width="30" height="24" rx="4" fill="#bfe6ea"/>');
    add('<circle cx="786" cy="1150" r="27" fill="#26333a"/><circle cx="786" cy="1150" r="11" fill="#7e8c93"/>');
    add('<path d="M736 1124 L772 1150" stroke="#4c5a60" stroke-width="8"/></g>');
    // forklift (mid left, small)
    add('<g><rect x="66" y="866" width="86" height="48" rx="8" fill="#e79a3c"/>');
    add('<rect x="146" y="796" width="10" height="124" fill="#4a3418"/><rect x="168" y="796" width="10" height="124" fill="#4a3418"/>');
    add('<rect x="146" y="906" width="52" height="8" fill="#4a3418"/>');
    add('<rect x="150" y="856" width="44" height="52" fill="#a9743f"/><path d="M150 856 L194 908 M194 856 L150 908" stroke="#6e4a22" stroke-width="4" opacity="0.6"/>');
    add('<circle cx="92" cy="922" r="17" fill="#26333a"/><circle cx="134" cy="922" r="13" fill="#26333a"/></g>');
    // brick stacks
    function bricks(x, y, w, rowsB) {
      let g = '';
      for (let rI = 0; rI < rowsB; rI++) for (let cI = 0; cI < w; cI++) {
        const bx = x + cI * 30 + (rI % 2) * 15, by = y - rI * 15;
        g += '<rect x="' + f1(bx) + '" y="' + f1(by) + '" width="27" height="12.5" rx="2.5" fill="' + (R() < 0.5 ? '#c65a35' : '#d9754a') + '"/>';
      }
      return g;
    }
    add(bricks(392, 1150, 5, 9));
    add(bricks(566, 1178, 4, 6));
    add(bricks(60, 1186, 4, 5));
    add(bricks(238, 1186, 3, 4));
    // plank piles
    for (const pp of [[300, 1130], [690, 1030]]) {
      let g = '';
      for (let i = 0; i < 6; i++) g += '<rect x="' + (pp[0] + rr(-4, 4)).toFixed(0) + '" y="' + (pp[1] - i * 11) + '" width="120" height="9" rx="3.5" fill="' + (i % 2 ? '#a9743f' : '#bd8b52') + '"/>';
      add(g);
    }
    // barriers + cones
    function barrier(x, y, s) {
      return '<g><rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(96 * s) + '" height="' + f1(15 * s) + '" rx="4" fill="#fff6df"/>' +
        '<path d="M' + f1(x + 6 * s) + ' ' + f1(y + 15 * s) + ' L' + f1(x + 26 * s) + ' ' + f1(y) + ' L' + f1(x + 44 * s) + ' ' + f1(y) + ' L' + f1(x + 24 * s) + ' ' + f1(y + 15 * s) + ' Z" fill="#e8572a"/>' +
        '<path d="M' + f1(x + 52 * s) + ' ' + f1(y + 15 * s) + ' L' + f1(x + 72 * s) + ' ' + f1(y) + ' L' + f1(x + 90 * s) + ' ' + f1(y) + ' L' + f1(x + 70 * s) + ' ' + f1(y + 15 * s) + ' Z" fill="#e8572a"/>' +
        '<rect x="' + f1(x + 8 * s) + '" y="' + f1(y + 15 * s) + '" width="' + f1(9 * s) + '" height="' + f1(30 * s) + '" fill="#4a3418"/><rect x="' + f1(x + 79 * s) + '" y="' + f1(y + 15 * s) + '" width="' + f1(9 * s) + '" height="' + f1(30 * s) + '" fill="#4a3418"/></g>';
    }
    add(barrier(232, 1064, 1) + barrier(508, 1096, 0.9));
    function cone2(x, y, s) {
      return '<g><path d="M' + f1(x - 15 * s) + ' ' + f1(y) + ' L' + f1(x) + ' ' + f1(y - 44 * s) + ' L' + f1(x + 15 * s) + ' ' + f1(y) + ' Z" fill="#e8572a"/><rect x="' + f1(x - 9.5 * s) + '" y="' + f1(y - 27 * s) + '" width="' + f1(19 * s) + '" height="' + f1(9 * s) + '" fill="#fff6df"/><rect x="' + f1(x - 19 * s) + '" y="' + f1(y) + '" width="' + f1(38 * s) + '" height="' + f1(7 * s) + '" rx="3" fill="#c2431f"/></g>';
    }
    add(cone2(356, 1108, 1) + cone2(468, 1136, 0.9) + cone2(160, 1006, 0.85) + cone2(648, 1010, 0.8));
    add(gravel(R, 1250, 8, 792, 470, 1192, ['#6e4f30', '#7d5a38', '#5d4630', '#8d6a42'], 2.5, 7, (x, y) => (x > 240 && x < 712 && y > 520 && y < 1060) || (x > 96 && x < 330 && y > 900 && y < 1110) || (x > 596 && x < 800 && y > 780 && y < 1100) || (x > 570 && x < 800 && y > 1040)));
    // scattered bolts + a second rebar row on the frame's mid slab
    {
      let g = '';
      for (let i = 0; i < 90; i++) { const x = rr(14, 786), y = rr(980, 1186); g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(2, 3.6)) + '" fill="#39434a" opacity="' + f1(rr(0.4, 0.8)) + '"/>'; }
      for (let i = 0; i < 26; i++) g += '<line x1="' + f1(268 + i * 16.6) + '" y1="716" x2="' + f1(268 + i * 16.6) + '" y2="702" stroke="#7e8c93" stroke-width="3.2"/>';
      add(g);
    }
    add(grassTufts(R, 20, 10, 790, 470, 1190, '#3e7d4c', (x, y) => (x > 240 && x < 712 && y > 520 && y < 1060) || (x > 108 && x < 296 && y > 906 && y < 1072) || (x > 600 && x < 800 && y > 800 && y < 1090)));
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m130vig)"/>');
    const DEFS =
      '<linearGradient id="m130sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffedb8"/><stop offset="0.6" stop-color="#f9c168"/><stop offset="1" stop-color="#f2a83e"/></linearGradient>' +
      '<radialGradient id="m130sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="m130gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7c52"/><stop offset="0.4" stop-color="#86694a"/><stop offset="1" stop-color="#6b4f30"/></linearGradient>' +
      '<linearGradient id="m130mix" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#f6cd7d"/><stop offset="0.55" stop-color="#e79a3c"/><stop offset="1" stop-color="#c06f1d"/></linearGradient>' +
      '<radialGradient id="m130vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#3c2208" stop-opacity="0"/><stop offset="1" stop-color="#3c2208" stop-opacity="0.16"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene140() {
    const R = rng(140140), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    const PUR = '#7a3b8f', PUR_D = '#5d2a6e', GOLD = '#c98a12';
    add('<rect x="0" y="0" width="800" height="440" fill="url(#m140sky)"/>');
    add('<circle cx="140" cy="330" r="110" fill="url(#m140sun)"/>');
    add('<circle cx="140" cy="330" r="66" fill="#ffedb8"/>');
    add(cloud(R, 560, 100, 0.8, 0.6, '#f7c9a0'));
    add(cloud(R, 680, 210, 0.55, 0.5, '#f7c9a0'));
    add(cloud(R, 330, 70, 0.55, 0.55, '#f7d9b0'));
    // rooftops + a church spire silhouette
    add('<g fill="#6e4460"><path d="M0 440 L0 372 L110 348 L210 372 L210 440 Z"/><path d="M610 440 L610 366 L706 342 L800 366 L800 440 Z"/><path d="M514 440 L514 330 L550 330 L550 440 Z"/><path d="M504 332 L532 252 L560 332 Z"/></g>');
    add('<circle cx="532" cy="242" r="6" fill="#6e4460"/>');
    for (const wx of [52, 150, 660, 742]) add('<rect x="' + wx + '" y="398" width="15" height="19" rx="3" fill="#ffd98a" opacity="0.85"/>');
    add('<circle cx="532" cy="330" r="9" fill="#ffd98a" opacity="0.85"/>');
    // string lights across the top of the court
    add(stringLights(30, 300, 400, 268, 60, 11, '#ffd98a'));
    add(stringLights(400, 268, 770, 300, 60, 11, '#ffd98a'));
    add(stringLights(120, 360, 680, 360, 52, 15, '#ffd98a'));
    // plaza ground with radial tiles
    add('<rect x="0" y="430" width="800" height="770" fill="url(#m140gnd)"/>');
    {
      let g = '';
      for (let ring = 0; ring < 13; ring++) {
        const ry = 668 + ring * 42, n = 8 + ring * 3;
        for (let i = 0; i < n; i++) {
          const x = 400 + (i - (n - 1) / 2) * (46 + ring * 7);
          if (x < 8 || x > 760) continue;
          g += '<rect x="' + f1(x) + '" y="' + f1(ry) + '" width="' + f1(34 + ring * 5) + '" height="' + f1(20 + ring * 3.4) + '" rx="7" fill="' + (R() < 0.5 ? '#8a6f9c' : '#7a6390') + '" opacity="' + f1(0.16 + R() * 0.2) + '"/>';
        }
      }
      // small joint stones between the tiles
      for (let i = 0; i < 380; i++) { const x = rr(10, 790), y = rr(660, 1188); g += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rr(2.4, 5)) + '" ry="' + f1(rr(1.4, 2.8)) + '" fill="#4c3a58" opacity="' + f1(rr(0.1, 0.28)) + '"/>'; }
      add(g);
    }
    // THE CAROUSEL (hero, centre)
    {
      let g = '';
      // platform + skirt
      g += '<ellipse cx="400" cy="986" rx="252" ry="46" fill="#5d2a6e"/>';
      g += '<ellipse cx="400" cy="972" rx="240" ry="42" fill="#8a5aa0"/>';
      for (let i = 0; i < 14; i++) { const x = 178 + i * 34.5; g += '<rect x="' + f1(x) + '" y="946" width="24" height="30" rx="6" fill="' + (i % 2 ? '#f6cd7d' : '#e87aa8') + '" opacity="0.9"/>'; }
      // centre drum FIRST (horses ride in front of it)
      g += '<rect x="364" y="682" width="72" height="182" rx="13" fill="' + PUR + '"/>';
      for (let i = 0; i < 3; i++) g += '<rect x="374" y="' + (698 + i * 54) + '" width="52" height="40" rx="9" fill="#ffe9ae" opacity="0.92"/>';
      // poles + horses — profile carousel horse: long face, ear, arched
      // neck, gallop legs, flowing tail (the batch-6 dog lesson applied)
      const horse = (x, y, s, col, mane) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' +
        '<path d="M-42 -20 Q-64 -8 -57 22 Q-55 33 -46 30 Q-51 6 -39 -3 Z" fill="' + mane + '"/>' +
        '<path d="M15 12 L38 31 L44 25 L23 3 Z" fill="' + col + '"/>' +
        '<path d="M4 15 L19 37 L26 32 L13 9 Z" fill="' + col + '"/>' +
        '<path d="M-30 11 L-51 29 L-45 37 L-19 17 Z" fill="' + col + '"/>' +
        '<path d="M-19 15 L-31 37 L-24 41 L-9 19 Z" fill="' + col + '"/>' +
        '<path d="' + smoothClosed([[54, -12], [47, -28], [36, -38], [24, -33], [4, -27], [-16, -25], [-34, -23], [-42, -10], [-38, 6], [-22, 14], [4, 16], [20, 8], [30, -4], [45, -2]]) + '" fill="' + col + '" stroke="#8a6a34" stroke-width="2.2"/>' +
        '<path d="M31 -37 L27 -51 L41 -41 Z" fill="' + col + '" stroke="#8a6a34" stroke-width="1.8"/>' +
        '<path d="M26 -34 Q12 -22 5 -4 Q2 -16 -3 -25 Q10 -31 26 -34 Z" fill="' + mane + '"/>' +
        '<circle cx="39" cy="-21" r="2.7" fill="#26333a"/>' +
        '<ellipse cx="50" cy="-9" rx="2.2" ry="3" fill="#8a6a34"/>' +
        '<rect x="-15" y="-25" width="31" height="17" rx="5" fill="#c22e2e"/>' +
        '<rect x="-15" y="-25" width="31" height="5" rx="2.4" fill="#f6cd7d"/></g>';
      const horses = [[262, 842, 1.05, '#fdf3da', '#c9852e'], [400, 862, 1.18, '#e8b4d8', '#7a3b8f'], [538, 842, 1.05, '#fdf3da', '#c9852e'], [326, 798, 0.78, '#bfe6ea', '#14666b'], [474, 798, 0.78, '#f6cd7d', '#c22e2e']];
      for (const h of horses) {
        g += '<rect x="' + (h[0] - 4) + '" y="620" width="8" height="' + (h[1] - 620 + 26) + '" fill="url(#m140brass)"/>';
        g += horse(h[0], h[1], h[2], h[3], h[4]);
      }
      // scalloped roof
      g += '<path d="M168 668 Q400 520 632 668 L606 690 Q400 566 194 690 Z" fill="#c22e2e"/>';
      for (let i = 0; i < 11; i++) { const x = 196 + i * 40.6; g += '<circle cx="' + f1(x) + '" cy="' + f1(676 - Math.sin(i / 10 * Math.PI) * 34) + '" r="13" fill="' + (i % 2 ? '#fdf3da' : '#c22e2e') + '"/>'; }
      // finial: a small pennant on a pole
      g += '<line x1="400" y1="540" x2="400" y2="486" stroke="#8f4f16" stroke-width="6"/>';
      g += '<path d="M400 486 L434 496 L400 508 Z" fill="#e23b3b"/>';
      g += '<circle cx="400" cy="482" r="6.4" fill="url(#m140brass)"/>';
      // roof bulbs
      for (let i = 0; i < 13; i++) { const t = i / 12, x = 210 + t * 380, y = 636 - Math.sin(t * Math.PI) * 108; g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="5.4" fill="#ffe9ae"/>'; }
      add(g);
    }
    // ticket booth (left)
    add('<g><rect x="52" y="792" width="118" height="150" rx="8" fill="' + PUR + '"/>');
    add(awning(42, 752, 138, 30, '#c22e2e', CREAM, 5));
    add('<rect x="40" y="746" width="142" height="10" rx="5" fill="' + PUR_D + '"/>');
    add('<rect x="70" y="820" width="82" height="58" rx="6" fill="#ffe9ae" opacity="0.92"/>');
    add('<rect x="70" y="892" width="82" height="12" rx="5" fill="' + PUR_D + '"/>');
    add('<circle cx="160" cy="770" r="7" fill="#ffe9ae"/></g>');
    // keepsake stall (right): shelves with violin, yoyo, ring props
    add('<g><rect x="618" y="806" width="140" height="128" rx="7" fill="#7d5027"/>');
    add(awning(608, 768, 160, 30, '#f6cd7d', CREAM, 6));
    add('<rect x="606" y="762" width="164" height="10" rx="5" fill="#5d3a1e"/>');
    add('<rect x="630" y="830" width="116" height="9" fill="#5d3a1e"/><rect x="630" y="876" width="116" height="9" fill="#5d3a1e"/>');
    // violin on the top shelf (bigger, with neck, scroll and f-curves)
    add('<g transform="translate(668 852) rotate(-16) scale(1.35)"><path d="M-9 -20 Q-24 -12 -18 2 Q-24 16 -9 22 L9 22 Q24 16 18 2 Q24 -12 9 -20 Q0 -14 -9 -20 Z" fill="#a03e22"/><rect x="-3" y="-36" width="6" height="24" fill="#5d3a1e"/><circle cx="0" cy="-38" r="4" fill="#5d3a1e"/><path d="M-8 -4 Q-11 4 -8 12 M8 -4 Q11 4 8 12" stroke="#5d2a10" stroke-width="2.2" fill="none"/><rect x="-7" y="-2" width="14" height="4" rx="2" fill="#e8c48a"/></g>');
    // spinning top + ring on the lower shelf
    add('<g transform="translate(716 898)"><path d="M-14 -8 L14 -8 L3 12 L-3 12 Z" fill="#e23b3b"/><rect x="-2.6" y="-17" width="5.2" height="9" rx="2.4" fill="#f6cd7d"/><circle cx="0" cy="15" r="3" fill="#8f4f16"/><path d="M-14 -8 L14 -8" stroke="#fdf3da" stroke-width="3.4"/></g>');
    add('<circle cx="652" cy="900" r="12" fill="none" stroke="url(#m140brass)" stroke-width="5"/><path d="M652 884 L644 872 L660 872 Z" fill="#bfe6ea"/>');
    add('</g>');
    // deckchair (the Ferry arc's leftover, right foreground): X-frame
    // legs and a three-stripe sling, drawn large enough to read
    add('<g transform="translate(706 1044)"><path d="M-46 42 L32 -36 M-32 46 L40 -24" stroke="#7d5027" stroke-width="7" stroke-linecap="round"/>');
    add('<path d="M-40 28 L22 -34 L42 -22 L-20 40 Z" fill="#1673b8"/>');
    add('<path d="M-28 16 L34 -46" stroke="#fdf3da" stroke-width="7" transform="translate(2 12)"/>');
    add('<path d="M-28 16 L34 -46" stroke="#e23b3b" stroke-width="7" transform="translate(-8 24)" opacity="0.9"/></g>');
    add('<g transform="translate(120 1058) rotate(-8)"><path d="M0 0 L0 74" stroke="#7d5027" stroke-width="6"/><path d="M-52 -6 Q0 -44 52 -6 Q26 -16 0 -4 Q-26 -16 -52 -6 Z" fill="#e23b3b"/><path d="M-52 -6 Q0 -44 52 -6" fill="none" stroke="#c22e2e" stroke-width="4"/></g>');
    // bunting across the foreground stalls
    add(bunting(30, 700, 210, 676, 30, 7, ['#e87aa8', '#f6cd7d', '#7fb3d9'], 20));
    add(bunting(590, 690, 776, 716, 30, 7, ['#f6cd7d', '#e87aa8', '#7fb3d9'], 20));
    // confetti dots on the plaza
    {
      let g = '';
      for (let i = 0; i < 320; i++) { const x = rr(14, 786), y = rr(1010, 1186); g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(1.8, 3.6)) + '" fill="' + ['#e87aa8', '#f6cd7d', '#7fb3d9', '#fdf3da'][(R() * 4) | 0] + '" opacity="' + f1(rr(0.35, 0.75)) + '"/>'; }
      add(g);
    }
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m140vig)"/>');
    const DEFS =
      '<linearGradient id="m140sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b267"/><stop offset="0.55" stop-color="#f4845f"/><stop offset="1" stop-color="#e86a5e"/></linearGradient>' +
      '<radialGradient id="m140sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="m140gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6a92"/><stop offset="0.5" stop-color="#755a80"/><stop offset="1" stop-color="#5d4668"/></linearGradient>' +
      '<linearGradient id="m140brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' + BRASS[0] + '"/><stop offset="0.55" stop-color="' + BRASS[1] + '"/><stop offset="1" stop-color="' + BRASS[2] + '"/></linearGradient>' +
      '<radialGradient id="m140vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1440" stop-opacity="0"/><stop offset="1" stop-color="#2c1440" stop-opacity="0.20"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene150() {
    const R = rng(150150), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    add('<rect x="0" y="0" width="800" height="730" fill="url(#m150sky)"/>');
    add(stars(R, 235, 300, '#ffe9c4'));
    add('<path d="M676 92 A52 52 0 1 0 676 196 A40 40 0 1 1 676 92 Z" fill="#ffedb8" opacity="0.9"/>');
    add(cloud(R, 140, 130, 0.8, 0.5, '#c98a5a'));
    add(cloud(R, 480, 84, 0.6, 0.45, '#c98a5a'));
    // the hill (lower two-thirds are the scene)
    add('<path d="M0 1200 L0 700 Q200 560 420 548 Q640 560 800 668 L800 1200 Z" fill="url(#m150hill)"/>');
    add('<path d="M0 1200 L0 760 Q240 640 460 632 Q660 640 800 720 L800 1200 Z" fill="#4c7a44" opacity="0.55"/>');
    // winding gravel path up the hill
    {
      let g = '';
      for (let i = 0; i < 300; i++) {
        const t = i / 300, y = 1180 - t * 480, x = 400 + Math.sin(t * 5.2) * 120 * (1 - t * 0.55) + rr(-26, 26) * (1 - t * 0.5);
        g += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(3 + 7 * (1 - t)) + '" ry="' + f1(1.8 + 3.4 * (1 - t)) + '" fill="#cbb27f" opacity="' + f1(0.35 + R() * 0.3) + '"/>';
      }
      add(g);
    }
    // radio tower (hero, centre) — tapering lattice, three tiers, dish
    add(lattice(400, 730, null, 210, 120, 16, '#5d3a1e', 9, 12));
    add('<rect x="330" y="196" width="140" height="18" rx="6" fill="#5d3a1e"/>');
    for (const ty of [330, 452]) {
      add('<path d="M' + f1(400 - (ty === 330 ? 62 : 84)) + ' ' + ty + ' L' + f1(400 + (ty === 330 ? 62 : 84)) + ' ' + ty + '" stroke="#5d3a1e" stroke-width="7"/>');
      for (const dx of [-1, 0, 1]) add('<rect x="' + f1(400 + dx * (ty === 330 ? 40 : 56) - 7) + '" y="' + (ty - 22) + '" width="14" height="22" rx="4" fill="#7d5527"/>');
    }
    // dish + beacon
    add('<path d="M400 250 Q340 226 322 168 Q386 178 412 226 Z" fill="#8d99a0"/>');
    add('<path d="M400 250 Q352 230 340 190" stroke="#4c5a60" stroke-width="5" fill="none"/>');
    add(lampGlow(400, 178, 30, '#ff9a8a'));
    add('<circle cx="400" cy="178" r="10" fill="#e23b3b"/>');
    add('<circle cx="400" cy="178" r="4.5" fill="#ffd9d2"/>');
    // radiating signal arcs (drawn shapes, no letters)
    {
      let g = '<g fill="none" stroke="#ffd98a" stroke-linecap="round">';
      for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
        const r0 = 44 + i * 30;
        g += '<path d="M' + f1(400 + side * r0 * 0.72) + ' ' + f1(178 - r0 * 0.72) + ' A' + r0 + ' ' + r0 + ' 0 0 ' + (side < 0 ? 0 : 1) + ' ' + f1(400 + side * r0 * 0.72) + ' ' + f1(178 + r0 * 0.72) + '" stroke-width="' + f1(7 - i) + '" opacity="' + f1(0.85 - i * 0.16) + '"/>';
      }
      add(g + '</g>');
    }
    // pylon line receding left with sagging cables
    add('<g stroke="#4a3418" stroke-width="6" stroke-linecap="round"><path d="M60 700 L60 520"/><path d="M24 540 L96 540"/><path d="M150 668 L150 540"/><path d="M120 556 L180 556"/><path d="M238 640 L238 548"/><path d="M214 562 L262 562"/></g>');
    add('<g stroke="#33240f" stroke-width="2.6" fill="none"><path d="M24 540 Q205 596 400 470"/><path d="M96 540 Q250 590 400 486"/><path d="M24 552 Q200 606 396 496"/></g>');
    // substation yard (bottom): transformers with insulator stacks
    function transformer(x, y, s) {
      let g = '<g><rect x="' + f1(x - 52 * s) + '" y="' + f1(y - 74 * s) + '" width="' + f1(104 * s) + '" height="' + f1(74 * s) + '" rx="' + f1(8 * s) + '" fill="#14666b"/>';
      g += '<rect x="' + f1(x - 52 * s) + '" y="' + f1(y - 74 * s) + '" width="' + f1(104 * s) + '" height="' + f1(16 * s) + '" rx="' + f1(8 * s) + '" fill="#0d4a50"/>';
      for (let i = 0; i < 5; i++) g += '<rect x="' + f1(x - 40 * s + i * 19 * s) + '" y="' + f1(y - 52 * s) + '" width="' + f1(7 * s) + '" height="' + f1(38 * s) + '" fill="#0d4a50" opacity="0.7"/>';
      for (const dx of [-30, 0, 30]) {
        g += '<rect x="' + f1(x + dx * s - 3.4 * s) + '" y="' + f1(y - 104 * s) + '" width="' + f1(6.8 * s) + '" height="' + f1(30 * s) + '" fill="#7e8c93"/>';
        for (let dsk = 0; dsk < 4; dsk++) g += '<ellipse cx="' + f1(x + dx * s) + '" cy="' + f1(y - (98 - dsk * 8) * s) + '" rx="' + f1(10.5 * s) + '" ry="' + f1(3.6 * s) + '" fill="#bfe6ea"/>';
      }
      return g + '</g>';
    }
    add(transformer(178, 1086, 1.1));
    add(transformer(330, 1128, 0.9));
    add(transformer(618, 1104, 1.0));
    // battery shed with a blank plug emblem (the block's plug subject)
    add('<g><rect x="452" y="1010" width="118" height="96" rx="8" fill="#7d5527"/>');
    add('<path d="M442 1014 L511 972 L580 1014 Z" fill="#5d3a1e"/>');
    add('<rect x="486" y="1046" width="50" height="42" rx="7" fill="#f6cd7d"/>');
    add('<rect x="496" y="1032" width="8" height="16" rx="3" fill="#f6cd7d"/><rect x="518" y="1032" width="8" height="16" rx="3" fill="#f6cd7d"/>');
    add('<path d="M511 1088 Q511 1104 522 1104" stroke="#f6cd7d" stroke-width="6" fill="none"/></g>');
    // fence across the yard front
    {
      let g = '<g stroke="#4a3418" stroke-width="5">';
      for (let i = 0; i < 17; i++) { const x = 26 + i * 46; g += '<line x1="' + x + '" y1="1150" x2="' + x + '" y2="1102"/>'; }
      g += '<line x1="8" y1="1114" x2="792" y2="1114"/><line x1="8" y1="1136" x2="792" y2="1136"/></g>';
      add(g);
    }
    // spare insulator + cable drum props
    add('<g><ellipse cx="716" cy="1150" rx="42" ry="13" fill="#5d3a1e"/><ellipse cx="716" cy="1122" rx="42" ry="13" fill="#7d5527"/><rect x="674" y="1122" width="84" height="28" fill="#6e4a22"/><ellipse cx="716" cy="1150" rx="16" ry="5" fill="#3f2f1c"/></g>');
    // fireflies / drifting sparks
    {
      let g = '';
      for (let i = 0; i < 70; i++) { const x = rr(16, 784), y = rr(620, 1170); g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(1.4, 3)) + '" fill="#ffe9ae" opacity="' + f1(rr(0.3, 0.85)) + '"/>'; }
      add(g);
    }
    add(grassTufts(R, 80, 8, 792, 600, 1192, '#2f6b3a', (x, y) => x > 300 && x < 500 && y < 760));
    add(gravel(R, 350, 8, 792, 900, 1192, ['#5d4630', '#6e5638', '#4c3a24'], 2.5, 6.5, null));
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m150vig)"/>');
    const DEFS =
      '<linearGradient id="m150sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a6e"/><stop offset="0.5" stop-color="#c97a4e"/><stop offset="1" stop-color="#f2a83e"/></linearGradient>' +
      '<linearGradient id="m150hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d8a4c"/><stop offset="0.5" stop-color="#4c7a44"/><stop offset="1" stop-color="#3a6338"/></linearGradient>' +
      '<radialGradient id="m150vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1440" stop-opacity="0"/><stop offset="1" stop-color="#2c1440" stop-opacity="0.22"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene160() {
    const R = rng(160160), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    const PUR = '#7a3b8f', GOLD = '#c98a12';
    add('<rect x="0" y="0" width="800" height="470" fill="url(#m160sky)"/>');
    add(stars(R, 200, 330, '#fdf0dd'));
    add('<circle cx="700" cy="96" r="30" fill="#fdf6e0" opacity="0.95"/>');
    add('<circle cx="700" cy="96" r="42" fill="#fdf6e0" opacity="0.16"/>');
    // fireworks: rings of dots (celebration, friendly)
    function firework(cx, cy, r, col) {
      let g = '';
      for (let i = 0; i < 14; i++) { const p = polar(cx, cy, r, i / 14 * Math.PI * 2); g += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="3" fill="' + col + '" opacity="0.9"/>'; }
      for (let i = 0; i < 10; i++) { const p = polar(cx, cy, r * 0.55, i / 10 * Math.PI * 2 + 0.3); g += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="2.3" fill="' + col + '" opacity="0.65"/>'; }
      return g + '<circle cx="' + cx + '" cy="' + cy + '" r="3.4" fill="#fff6df"/>';
    }
    add(firework(150, 130, 44, '#e87aa8'));
    add(firework(628, 190, 34, '#7fb3d9'));
    add(firework(240, 250, 26, '#f6cd7d'));
    // horizon: windmill silhouette far left, rooftops right
    add('<g fill="#4a2c46"><path d="M57 470 L64 372 L96 372 L103 470 Z"/><path d="M56 374 Q80 340 104 374 Z"/>');
    add('<g stroke="#4a2c46" stroke-width="6.4" stroke-linecap="round"><path d="M80 324 L42 282"/><path d="M80 324 L118 282"/><path d="M80 324 L42 366"/><path d="M80 324 L118 366"/></g>');
    add('<g fill="#4a2c46" opacity="0.92"><rect x="28" y="272" width="15" height="25" rx="3" transform="rotate(45 35 284)"/><rect x="117" y="272" width="15" height="25" rx="3" transform="rotate(-45 124 284)"/><rect x="28" y="352" width="15" height="25" rx="3" transform="rotate(-45 35 364)"/><rect x="117" y="352" width="15" height="25" rx="3" transform="rotate(45 124 364)"/></g>');
    add('<circle cx="80" cy="324" r="7" fill="#4a2c46"/>');
    add('<path d="M560 470 L560 396 L640 372 L716 396 L716 470 Z"/><path d="M716 470 L716 404 L800 404 L800 470 Z"/></g>');
    for (const wx of [592, 660, 752]) add('<rect x="' + wx + '" y="420" width="15" height="18" rx="3" fill="#ffd98a" opacity="0.85"/>');
    // the green (drawn before the wheel so the wheel stands on it)
    add('<rect x="0" y="462" width="800" height="738" fill="url(#m160gnd)"/>');
    add('<path d="M330 1200 L382 760 L418 760 L470 1200 Z" fill="#cbb27f" opacity="0.5"/>');
    // THE FERRIS WHEEL (hero, centre-back)
    {
      let g = '<g>';
      // A-frame supports
      g += '<path d="M400 470 L306 742 M400 470 L494 742" stroke="#4a2c46" stroke-width="13" stroke-linecap="round"/>';
      g += '<path d="M330 660 L470 660" stroke="#4a2c46" stroke-width="8"/>';
      // rims + spokes + gondolas
      g += '<circle cx="400" cy="470" r="238" fill="none" stroke="' + PUR + '" stroke-width="13"/>';
      g += '<circle cx="400" cy="470" r="200" fill="none" stroke="' + GOLD + '" stroke-width="6" opacity="0.9"/>';
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2 + 0.13;
        const p = polar(400, 470, 238, a);
        g += '<line x1="400" y1="470" x2="' + f1(p[0]) + '" y2="' + f1(p[1]) + '" stroke="' + PUR + '" stroke-width="6"/>';
        const gp = polar(400, 470, 252, a);
        g += '<g transform="translate(' + f1(gp[0]) + ' ' + f1(gp[1]) + ')"><rect x="-17" y="0" width="34" height="27" rx="9" fill="' + ['#e23b3b', '#f6cd7d', '#7fb3d9', '#e87aa8'][(i % 4)] + '"/><rect x="-17" y="-7" width="34" height="9" rx="4.5" fill="#4a2c46"/><circle cx="0" cy="13" r="4.6" fill="#ffe9ae"/></g>';
      }
      // rim bulbs
      for (let i = 0; i < 24; i++) { const p = polar(400, 470, 219, i / 24 * Math.PI * 2); g += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="4.6" fill="#ffe9ae"/>'; }
      // hub star
      g += '<path d="M400 434 L410 460 L437 461 L415 477 L423 503 L400 488 L377 503 L385 477 L363 461 L390 460 Z" fill="url(#m160brass)"/>';
      g += '<circle cx="400" cy="470" r="13" fill="#4a2c46"/>';
      add(g + '</g>');
    }
    // fair stalls row (mid field)
    function stall(x, y, s, stripeA, stripeB, shelf) {
      let g = '<g><rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(150 * s) + '" height="' + f1(104 * s) + '" rx="7" fill="#7d5027"/>';
      for (let i = 0; i < 6; i++) g += '<path d="M' + f1(x - 8 * s + i * 28 * s) + ' ' + f1(y + 2 * s) + ' L' + f1(x + 6 * s + i * 28 * s) + ' ' + f1(y - 34 * s) + ' L' + f1(x + 20 * s + i * 28 * s) + ' ' + f1(y + 2 * s) + ' Z" fill="' + (i % 2 ? stripeA : stripeB) + '"/>';
      g += '<rect x="' + f1(x - 10 * s) + '" y="' + f1(y) + '" width="' + f1(170 * s) + '" height="' + f1(10 * s) + '" rx="5" fill="#5d3a1e"/>';
      g += '<rect x="' + f1(x + 12 * s) + '" y="' + f1(y + 30 * s) + '" width="' + f1(126 * s) + '" height="' + f1(9 * s) + '" fill="#5d3a1e"/>';
      for (const it of shelf) g += '<circle cx="' + f1(x + it[0] * s) + '" cy="' + f1(y + it[1] * s) + '" r="' + f1(it[2] * s) + '" fill="' + it[3] + '"/>';
      return g + '</g>';
    }
    add(stall(52, 856, 1, '#e87aa8', CREAM, [[30, 22, 10, '#e23b3b'], [58, 22, 10, '#f6cd7d'], [86, 22, 10, '#7fb3d9'], [114, 22, 10, '#57a85a']]));
    add(stall(598, 856, 1, '#7fb3d9', CREAM, [[30, 22, 10, '#f6cd7d'], [58, 22, 10, '#e87aa8'], [86, 22, 10, '#e23b3b'], [114, 22, 10, '#fdf3da']]));
    // bandstand (right-mid): posts, roof, trumpet silhouette
    add('<g><rect x="566" y="1052" width="196" height="18" rx="6" fill="#5d2a6e"/>');
    for (const px of [584, 668, 736]) add('<rect x="' + px + '" y="950" width="10" height="104" fill="#4a2c46"/>');
    add('<path d="M548 952 L664 890 L780 952 Z" fill="' + PUR + '"/>');
    add('<path d="M548 952 L664 890 L780 952" fill="none" stroke="' + GOLD + '" stroke-width="6"/>');
    add('<circle cx="664" cy="884" r="8" fill="url(#m160brass)"/>');
    add('<g transform="translate(664 1000)"><rect x="-36" y="-5" width="58" height="10" rx="5" fill="url(#m160brass)"/><circle cx="-42" cy="0" r="6.4" fill="url(#m160brass)"/><circle cx="-14" cy="-11" r="4.4" fill="#8f4f16"/><circle cx="0" cy="-11" r="4.4" fill="#8f4f16"/><circle cx="14" cy="-11" r="4.4" fill="#8f4f16"/><ellipse cx="34" cy="0" rx="12" ry="20" fill="url(#m160brass)"/><ellipse cx="35" cy="0" rx="7.4" ry="13" fill="#8f4f16"/></g>');
    add('<rect x="606" y="1016" width="30" height="38" rx="3" fill="#fdf6e0"/><rect x="692" y="1016" width="30" height="38" rx="3" fill="#fdf6e0"/></g>');
    // ticket arch at the path head (blank banner board)
    add('<g><rect x="330" y="742" width="12" height="86" fill="#4a2c46"/><rect x="458" y="742" width="12" height="86" fill="#4a2c46"/>');
    add('<rect x="318" y="716" width="164" height="34" rx="10" fill="' + PUR + '"/>');
    add('<circle cx="342" cy="733" r="6" fill="#f6cd7d"/><circle cx="400" cy="733" r="6" fill="#e87aa8"/><circle cx="458" cy="733" r="6" fill="#7fb3d9"/></g>');
    // bunting + lights across the green
    add(bunting(30, 800, 330, 770, 36, 9, ['#e87aa8', '#f6cd7d', '#7fb3d9'], 22));
    add(bunting(470, 770, 776, 800, 36, 9, ['#7fb3d9', '#e87aa8', '#f6cd7d'], 22));
    add(stringLights(52, 962, 300, 940, 30, 8, '#ffd98a'));
    add(stringLights(500, 940, 762, 962, 30, 8, '#ffd98a'));
    // grass texture + scattered daisies
    add(grassTufts(R, 108, 8, 792, 500, 1192, '#2f6b3a', (x, y) => x > 560 && x < 770 && y > 880 && y < 1080));
    {
      let g = '';
      for (let i = 0; i < 100; i++) { const x = rr(14, 786), y = rr(980, 1186); g += '<g><circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="2.2" fill="#fff6df"/><circle cx="' + f1(x - 4) + '" cy="' + f1(y) + '" r="1.8" fill="#fdf3da"/><circle cx="' + f1(x + 4) + '" cy="' + f1(y) + '" r="1.8" fill="#fdf3da"/><circle cx="' + f1(x) + '" cy="' + f1(y - 3.4) + '" r="1.8" fill="#fdf3da"/></g>'; }
      add(g);
    }
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m160vig)"/>');
    const DEFS =
      '<linearGradient id="m160sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2c5e"/><stop offset="0.55" stop-color="#7a4a7e"/><stop offset="1" stop-color="#c97a6a"/></linearGradient>' +
      '<linearGradient id="m160gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c7a44"/><stop offset="0.5" stop-color="#3f7040"/><stop offset="1" stop-color="#2f6034"/></linearGradient>' +
      '<linearGradient id="m160brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' + BRASS[0] + '"/><stop offset="0.55" stop-color="' + BRASS[1] + '"/><stop offset="1" stop-color="' + BRASS[2] + '"/></linearGradient>' +
      '<radialGradient id="m160vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#140c2c" stop-opacity="0"/><stop offset="1" stop-color="#140c2c" stop-opacity="0.22"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene170() {
    const R = rng(170170), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    // brick wall backdrop
    add('<rect x="0" y="0" width="800" height="860" fill="#a05a38"/>');
    {
      let g = '';
      for (let rI = 0; rI < 46; rI++) for (let cI = 0; cI < 13; cI++) {
        const bx = cI * 64 + (rI % 2) * 32 - 10, by = rI * 19;
        g += '<rect x="' + f1(bx) + '" y="' + f1(by) + '" width="70" height="20" rx="3" fill="' + (R() < 0.5 ? '#b26a42' : '#9a5130') + '" opacity="' + f1(0.5 + R() * 0.4) + '"/>';
      }
      add(g);
    }
    add('<rect x="0" y="0" width="800" height="860" fill="#7a3c1e" opacity="0.18"/>');
    // high round window left + hanging lamps
    add('<circle cx="128" cy="170" r="72" fill="#5d2f16"/>');
    add('<circle cx="128" cy="170" r="60" fill="#ffe9ae" opacity="0.9"/>');
    add('<path d="M128 110 L128 230 M68 170 L188 170" stroke="#5d2f16" stroke-width="8"/>');
    for (const lx of [330, 560, 700]) {
      add('<line x1="' + lx + '" y1="0" x2="' + lx + '" y2="96" stroke="#3f2f1c" stroke-width="5"/>');
      add('<path d="M' + (lx - 30) + ' 128 L' + lx + ' 92 L' + (lx + 30) + ' 128 Z" fill="#3f2f1c"/>');
      add(lampGlow(lx, 138, 34, '#ffd98a'));
      add('<circle cx="' + lx + '" cy="136" r="11" fill="#ffe9ae"/>');
    }
    // THE GAUGE (hero) — huge blank-faced pressure gauge, ticks only
    add('<circle cx="430" cy="392" r="196" fill="#3f2f1c"/>');
    add('<circle cx="430" cy="392" r="184" fill="url(#m170brass)"/>');
    add('<circle cx="430" cy="392" r="152" fill="#fff6df"/>');
    add('<circle cx="430" cy="392" r="152" fill="none" stroke="#d8c49a" stroke-width="4"/>');
    {
      let g = '<g stroke="#4a3418" stroke-linecap="round">';
      for (let i = 0; i <= 24; i++) {
        const a = Math.PI * 0.75 + (i / 24) * Math.PI * 1.5;
        const big = i % 4 === 0, r0 = big ? 118 : 132, r1 = 146;
        const p0 = polar(430, 392, r0, a), p1 = polar(430, 392, r1, a);
        g += '<line x1="' + f1(p0[0]) + '" y1="' + f1(p0[1]) + '" x2="' + f1(p1[0]) + '" y2="' + f1(p1[1]) + '" stroke-width="' + (big ? 7 : 3.6) + '"/>';
      }
      add(g + '</g>');
      // red zone arc (colour only, no numerals)
      const za = [Math.PI * 0.75 + Math.PI * 1.5 * 0.83, Math.PI * 0.75 + Math.PI * 1.5];
      const zp0 = polar(430, 392, 138, za[0]), zp1 = polar(430, 392, 138, za[1]);
      add('<path d="M' + f1(zp0[0]) + ' ' + f1(zp0[1]) + ' A138 138 0 0 1 ' + f1(zp1[0]) + ' ' + f1(zp1[1]) + '" stroke="#e23b3b" stroke-width="10" fill="none" opacity="0.8"/>');
      // needle + hub
      const na = Math.PI * 0.75 + Math.PI * 1.5 * 0.62;
      const np = polar(430, 392, 118, na), nt = polar(430, 392, -26, na);
      add('<path d="M' + f1(nt[0]) + ' ' + f1(nt[1]) + ' L' + f1(np[0]) + ' ' + f1(np[1]) + '" stroke="#c22e2e" stroke-width="11" stroke-linecap="round"/>');
      add('<circle cx="430" cy="392" r="26" fill="url(#m170brass)"/><circle cx="430" cy="392" r="10" fill="#4a3418"/>');
      // two small sub-dials
      for (const sd of [[352, 492], [508, 492]]) {
        add('<circle cx="' + sd[0] + '" cy="' + sd[1] + '" r="30" fill="url(#m170brass)"/><circle cx="' + sd[0] + '" cy="' + sd[1] + '" r="22" fill="#fff6df"/>');
        const sa = rr(0, 6.28), sp = polar(sd[0], sd[1], 15, sa);
        add('<line x1="' + sd[0] + '" y1="' + sd[1] + '" x2="' + f1(sp[0]) + '" y2="' + f1(sp[1]) + '" stroke="#4a3418" stroke-width="4" stroke-linecap="round"/><circle cx="' + sd[0] + '" cy="' + sd[1] + '" r="4.6" fill="#4a3418"/>');
      }
      // rim bolts
      let bolts = '';
      for (let i = 0; i < 12; i++) { const p = polar(430, 392, 168, i * Math.PI / 6); bolts += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="7" fill="#8f4f16"/><circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="2.8" fill="#5d3410"/>'; }
      add(bolts);
    }
    // pipework: main run under the gauge, drops, flanges, valve wheels
    add('<rect x="0" y="640" width="800" height="34" fill="' + TEAL + '"/>');
    add('<rect x="0" y="640" width="800" height="10" fill="' + TEAL_L + '"/>');
    {
      let g = '';
      for (let i = 0; i < 54; i++) g += '<circle cx="' + f1(12 + i * 14.6) + '" cy="657" r="3" fill="#d8f2f2" opacity="0.8"/>';
      // hanging chain from the wall, left of the tank
      for (let i = 0; i < 34; i++) g += '<ellipse cx="216" cy="' + f1(120 + i * 11) + '" rx="5" ry="7" fill="none" stroke="#3f2f1c" stroke-width="2.6"/>';
      // grime patches on the brickwork
      for (let i = 0; i < 26; i++) g += '<ellipse cx="' + f1(rr(20, 780)) + '" cy="' + f1(rr(30, 840)) + '" rx="' + f1(rr(24, 70)) + '" ry="' + f1(rr(8, 20)) + '" fill="#5d2f16" opacity="' + f1(rr(0.06, 0.16)) + '"/>';
      add(g);
    }
    for (const fx of [90, 250, 430, 610, 740]) {
      add('<rect x="' + (fx - 13) + '" y="628" width="26" height="58" rx="5" fill="' + TEAL_D + '"/>');
      for (const fy of [640, 656]) add('<circle cx="' + fx + '" cy="' + fy + '" r="3.4" fill="#d8f2f2"/>');
    }
    for (const vx of [170, 668]) {
      add('<rect x="' + (vx - 11) + '" y="560" width="22" height="82" fill="' + TEAL + '"/>');
      add('<circle cx="' + vx + '" cy="540" r="30" fill="none" stroke="#c22e2e" stroke-width="9"/>');
      for (let sp = 0; sp < 3; sp++) { const a = sp * Math.PI / 3; const p0 = polar(vx, 540, 6, a), p1 = polar(vx, 540, 27, a); add('<line x1="' + f1(p0[0]) + '" y1="' + f1(p0[1]) + '" x2="' + f1(p1[0]) + '" y2="' + f1(p1[1]) + '" stroke="#c22e2e" stroke-width="6"/>'); }
      add('<circle cx="' + vx + '" cy="540" r="7" fill="#8f4f16"/>');
    }
    // riveted pressure tank (left)
    add('<g><rect x="36" y="716" width="150" height="238" rx="60" fill="url(#m170tank)"/>');
    add('<rect x="36" y="806" width="150" height="14" fill="#0d4a50"/>');
    let trv = '';
    for (let i = 0; i < 12; i++) trv += '<circle cx="' + f1(52 + i * 11) + '" cy="806" r="3" fill="#d8f2f2"/>';
    for (let i = 0; i < 9; i++) trv += '<circle cx="52" cy="' + f1(748 + i * 22) + '" r="3" fill="#d8f2f2"/><circle cx="170" cy="' + f1(748 + i * 22) + '" r="3" fill="#d8f2f2"/>';
    add(trv);
    add('<circle cx="111" cy="762" r="17" fill="url(#m170brass)"/><circle cx="111" cy="762" r="10" fill="#fff6df"/></g>');
    // blueprint board (right) — blank grid + a drawn circle plan, no text
    add('<g><rect x="596" y="724" width="172" height="128" rx="6" fill="#fdf6e0"/>');
    add('<rect x="596" y="724" width="172" height="128" rx="6" fill="none" stroke="#6e4a22" stroke-width="7"/>');
    let grid = '<g stroke="#b9c9d8" stroke-width="1.6">';
    for (let i = 1; i < 8; i++) grid += '<line x1="' + (596 + i * 21.5) + '" y1="724" x2="' + (596 + i * 21.5) + '" y2="852"/>';
    for (let i = 1; i < 6; i++) grid += '<line x1="596" y1="' + (724 + i * 21.5) + '" x2="768" y2="' + (724 + i * 21.5) + '"/>';
    add(grid + '</g>');
    add('<circle cx="660" cy="788" r="34" fill="none" stroke="#1673b8" stroke-width="4"/>');
    add('<circle cx="660" cy="788" r="12" fill="none" stroke="#1673b8" stroke-width="3.4"/>');
    add('<path d="M612 830 L716 752 M612 752 L716 830" stroke="#1673b8" stroke-width="2.6" opacity="0.65"/></g>');
    // floor: steel plates + rivets + a painted walkway
    add('<rect x="0" y="860" width="800" height="340" fill="#5d5148"/>');
    {
      let g = '';
      for (let rI = 0; rI < 4; rI++) for (let cI = 0; cI < 4; cI++) {
        g += '<rect x="' + (cI * 200 + 5) + '" y="' + (866 + rI * 84) + '" width="190" height="76" rx="6" fill="' + (R() < 0.5 ? '#6a5c50' : '#65564b') + '"/>';
        for (const px of [cI * 200 + 20, cI * 200 + 180]) for (const py of [866 + rI * 84 + 14, 866 + rI * 84 + 62]) g += '<circle cx="' + px + '" cy="' + py + '" r="3.6" fill="#3c332b"/>';
      }
      add(g);
    }
    add('<path d="M250 1200 L330 940 L470 940 L550 1200 Z" fill="#e79a3c" opacity="0.30"/>');
    // workbench (bottom centre) with tool silhouettes
    add('<g><rect x="252" y="1052" width="300" height="20" rx="5" fill="#7d5027"/>');
    add('<rect x="268" y="1072" width="18" height="76" fill="#5d3a1e"/><rect x="518" y="1072" width="18" height="76" fill="#5d3a1e"/>');
    add('<rect x="252" y="1036" width="300" height="16" rx="5" fill="#a9743f"/>');
    // hammer + wrench + tape ribbon on the bench
    add('<g transform="translate(330 1024) rotate(-14)"><rect x="-6" y="-8" width="12" height="44" rx="5" fill="#a9743f"/><rect x="-20" y="-24" width="40" height="17" rx="5" fill="#7e8c93"/></g>');
    add('<path d="' + gearD(452, 1028, 17, 12, 8, 0.4) + '" fill="#7e8c93" stroke="#4c5a60" stroke-width="2.6"/><circle cx="452" cy="1028" r="5" fill="#3c332b"/>');
    add('<circle cx="484" cy="1038" r="4.8" fill="#5a5148"/><circle cx="484" cy="1038" r="2.1" fill="#2e2a24"/><circle cx="497" cy="1024" r="4" fill="#5a5148"/><circle cx="497" cy="1024" r="1.7" fill="#2e2a24"/>');
    add('<path d="M486 1036 Q520 1006 548 1028 Q566 1042 552 1052" stroke="#f6cd7d" stroke-width="9" fill="none" stroke-linecap="round"/>');
    add('</g>');
    // steam wisps from a floor vent
    {
      let g = '<g fill="#fff8ea">';
      for (let i = 0; i < 12; i++) { const x = 660 + rr(-22, 22) + i * 1.2, y = 948 - i * 8; g += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(9 + i * 1.2) + '" ry="' + f1((9 + i * 1.2) * 0.5) + '" opacity="' + f1(0.32 - i * 0.016) + '"/>'; }
      add(g + '</g>');
      add('<rect x="622" y="946" width="84" height="12" rx="5" fill="#3c332b"/>');
      for (let i = 0; i < 6; i++) add('<rect x="' + (630 + i * 12) + '" y="949" width="7" height="6" fill="#241d16"/>');
    }
    add(gravel(R, 130, 8, 792, 880, 1192, ['#4c4238', '#5d5148', '#3c332b'], 2.5, 6, (x, y) => x > 240 && x < 560 && y > 920));
    // bolts scattered on the floor plates
    add((() => { let g = ''; for (let i = 0; i < 80; i++) { const x = rr(14, 786), y = rr(880, 1186); if (x > 240 && x < 560 && y > 1020) continue; g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(2, 3.6)) + '" fill="#4c4438" opacity="0.55"/>'; } return g; })());
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m170vig)"/>');
    const DEFS =
      '<linearGradient id="m170brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' + BRASS[0] + '"/><stop offset="0.55" stop-color="' + BRASS[1] + '"/><stop offset="1" stop-color="' + BRASS[2] + '"/></linearGradient>' +
      '<linearGradient id="m170tank" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#2b9aa4"/><stop offset="0.55" stop-color="' + TEAL_L + '"/><stop offset="1" stop-color="' + TEAL + '"/></linearGradient>' +
      '<radialGradient id="m170vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1408" stop-opacity="0"/><stop offset="1" stop-color="#2c1408" stop-opacity="0.20"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene180() {
    const R = rng(180180), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    add('<rect x="0" y="0" width="800" height="560" fill="url(#m180sky)"/>');
    add('<circle cx="596" cy="300" r="120" fill="url(#m180sun)"/>');
    add('<circle cx="596" cy="300" r="70" fill="#ffedb8"/>');
    add(cloud(R, 130, 96, 0.8, 0.55, '#f7b267'));
    add(cloud(R, 330, 170, 0.55, 0.5, '#f7b267'));
    add(bird(180, 210, 0.9, 0.5, '#7a3a2a') + bird(228, 184, 0.62, 0.42, '#7a3a2a'));
    // pyramids (backdrop left + centre)
    function pyramid(cx, base, top, w) {
      let g = '<path d="M' + (cx - w) + ' ' + base + ' L' + cx + ' ' + top + ' L' + (cx + w) + ' ' + base + ' Z" fill="#d9a05e"/>';
      g += '<path d="M' + cx + ' ' + top + ' L' + (cx + w) + ' ' + base + ' L' + cx + ' ' + base + ' Z" fill="#c28c46"/>';
      let lines = '<g stroke="#b37f3a" stroke-width="3" opacity="0.55">';
      const rows = 9;
      for (let i = 1; i < rows; i++) { const t = i / rows, y = top + (base - top) * t, hw = w * t; lines += '<line x1="' + f1(cx - hw) + '" y1="' + f1(y) + '" x2="' + f1(cx + hw) + '" y2="' + f1(y) + '"/>'; }
      return g + lines + '</g>';
    }
    add(pyramid(196, 448, 148, 208));
    add(pyramid(430, 448, 236, 148));
    // dunes
    add('<path d="M0 470 Q180 420 380 452 Q580 484 800 440 L800 520 L0 520 Z" fill="#e0aa62"/>');
    add('<path d="M0 500 Q260 452 520 492 Q680 514 800 486 L800 560 L0 560 Z" fill="#d69e52"/>');
    // bazaar ground (drawn before the palms so they stand in it)
    add('<rect x="0" y="520" width="800" height="560" fill="url(#m180gnd)"/>');
    // palm trees
    function palm(x, y, s, lean) {
      let g = '<path d="M' + x + ' ' + y + ' Q' + f1(x + lean * 0.4) + ' ' + f1(y - 62 * s) + ' ' + f1(x + lean) + ' ' + f1(y - 118 * s) + '" stroke="#7d5027" stroke-width="' + f1(11 * s) + '" fill="none" stroke-linecap="round"/>';
      const tx = x + lean, ty = y - 118 * s;
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.06 + i * 0.115), dx = Math.cos(a) * 62 * s, dy = -Math.sin(a) * 30 * s - 8 * s;
        g += '<path d="M' + f1(tx) + ' ' + f1(ty) + ' Q' + f1(tx + dx * 0.6) + ' ' + f1(ty + dy - 14 * s) + ' ' + f1(tx + dx) + ' ' + f1(ty + dy + 16 * s) + '" stroke="#3f8a4c" stroke-width="' + f1(7 * s) + '" fill="none" stroke-linecap="round"/>';
      }
      return g + '<circle cx="' + f1(tx - 8 * s) + '" cy="' + f1(ty + 8 * s) + '" r="' + f1(7 * s) + '" fill="#7d5027"/><circle cx="' + f1(tx + 9 * s) + '" cy="' + f1(ty + 10 * s) + '" r="' + f1(6 * s) + '" fill="#7d5027"/>';
    }
    add(palm(96, 620, 1.1, 26));
    add(palm(706, 600, 0.95, -22));
    add(palm(636, 660, 0.7, -14));
    add(gravel(R, 780, 8, 792, 540, 1060, ['#c99a58', '#bd8c46', '#d9ac68', '#a87c3a'], 2.5, 7, (x, y) => x > 250 && x < 560 && y > 700 && y < 1010));
    // finer sand pass for density in the open ground
    add(gravel(R, 400, 8, 792, 540, 1060, ['#c99a58', '#bd8c46', '#d9ac68'], 1.5, 3.6, (x, y) => (x > 40 && x < 290 && y > 690 && y < 890) || (x > 520 && x < 780 && y > 700 && y < 900) || (x > 520 && x < 790 && y > 900 && y < 1060) || (x > 280 && x < 520 && y > 730 && y < 940)));
    // bazaar stalls (two, striped awnings + hanging lanterns + goods)
    function bazaar(x, y, s, awnA, awnB) {
      let g = '<g><rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(212 * s) + '" height="' + f1(150 * s) + '" rx="8" fill="#7d5027"/>';
      for (let i = 0; i < 8; i++) {
        g += '<rect x="' + f1(x - 12 * s + i * 29.5 * s) + '" y="' + f1(y - 38 * s) + '" width="' + f1(29.5 * s + 0.6) + '" height="' + f1(38 * s) + '" fill="' + (i % 2 ? awnA : awnB) + '"/>';
        g += '<circle cx="' + f1(x - 12 * s + (i + 0.5) * 29.5 * s) + '" cy="' + f1(y) + '" r="' + f1(14.75 * s) + '" fill="' + (i % 2 ? awnA : awnB) + '"/>';
      }
      g += '<rect x="' + f1(x - 12 * s) + '" y="' + f1(y) + '" width="' + f1(236 * s) + '" height="' + f1(11 * s) + '" rx="5" fill="#5d3a1e"/>';
      // hanging lanterns under the awning
      for (const dx of [30, 106, 182]) {
        g += '<line x1="' + f1(x + dx * s) + '" y1="' + f1(y + 8 * s) + '" x2="' + f1(x + dx * s) + '" y2="' + f1(y + 26 * s) + '" stroke="#4a3418" stroke-width="3"/>';
        g += '<path d="M' + f1(x + (dx - 10) * s) + ' ' + f1(y + 44 * s) + ' L' + f1(x + dx * s) + ' ' + f1(y + 26 * s) + ' L' + f1(x + (dx + 10) * s) + ' ' + f1(y + 44 * s) + ' L' + f1(x + dx * s) + ' ' + f1(y + 60 * s) + ' Z" fill="#f6cd7d"/>';
        g += '<circle cx="' + f1(x + dx * s) + '" cy="' + f1(y + 43 * s) + '" r="' + f1(5.4 * s) + '" fill="#fff3cf"/>';
      }
      // spice bowls on the counter
      for (const bx of [26, 66, 106, 146, 186]) {
        g += '<path d="M' + f1(x + (bx - 15) * s) + ' ' + f1(y + 108 * s) + ' Q' + f1(x + bx * s) + ' ' + f1(y + 124 * s) + ' ' + f1(x + (bx + 15) * s) + ' ' + f1(y + 108 * s) + ' Z" fill="#4a3418"/>';
        g += '<ellipse cx="' + f1(x + bx * s) + '" cy="' + f1(y + 106 * s) + '" rx="' + f1(15 * s) + '" ry="' + f1(6 * s) + '" fill="' + ['#e8572a', '#e79a3c', '#c22e2e', '#57a85a', '#e87aa8'][(bx / 40 | 0) % 5] + '"/>';
      }
      // brass pots row
      for (const px of [40, 84, 128, 172]) g += '<circle cx="' + f1(x + px * s) + '" cy="' + f1(y + 134 * s) + '" r="' + f1(10 * s) + '" fill="url(#m180brass)"/>';
      return g + '</g>';
    }
    add(bazaar(56, 726, 1, '#c22e2e', CREAM));
    add(bazaar(540, 742, 0.92, '#7a3b8f', CREAM));
    // bead strands hanging from the stall awning fronts
    {
      let g = '';
      for (const sx of [70, 560]) for (let sIdx = 0; sIdx < 3; sIdx++) {
        const bx = sx + sIdx * 26;
        for (let i = 0; i < 9; i++) g += '<circle cx="' + f1(bx) + '" cy="' + f1(742 + i * 11) + '" r="3.4" fill="' + ['#e23b3b', '#f6cd7d', '#7fb3d9'][(i + sIdx) % 3] + '"/>';
      }
      add(g);
    }
    // patterned rugs hung between the stalls (geometric only)
    function rug(x, y, w, h, base, motif) {
      let g = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + base + '"/>';
      g += '<rect x="' + (x + 9) + '" y="' + (y + 9) + '" width="' + (w - 18) + '" height="' + (h - 18) + '" fill="none" stroke="' + motif + '" stroke-width="3.4"/>';
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
        const cx = x + w / 2 + (i - 1) * (w / 3.4), cy = y + 26 + j * ((h - 44) / 3.4);
        g += '<path d="M' + f1(cx) + ' ' + f1(cy - 9) + ' L' + f1(cx + 9) + ' ' + f1(cy) + ' L' + f1(cx) + ' ' + f1(cy + 9) + ' L' + f1(cx - 9) + ' ' + f1(cy) + ' Z" fill="' + motif + '" opacity="0.85"/>';
      }
      for (let i = 0; i < 6; i++) g += '<line x1="' + f1(x + 8 + i * (w - 16) / 5) + '" y1="' + (y + h) + '" x2="' + f1(x + 8 + i * (w - 16) / 5) + '" y2="' + (y + h + 12) + '" stroke="' + base + '" stroke-width="4"/>';
      return g;
    }
    add(rug(300, 760, 92, 150, '#7a3b8f', '#f6cd7d'));
    add(rug(404, 760, 92, 150, '#c22e2e', '#fdf3da'));
    add('<rect x="292" y="744" width="212" height="10" rx="5" fill="#5d3a1e"/>');
    // the elephant (mid-right, friendly, with a howdah blanket)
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
    // amphora cluster (left foreground)
    for (const am of [[120, 1010, 1], [168, 1036, 0.8], [84, 1044, 0.7]]) {
      add('<g transform="translate(' + am[0] + ' ' + am[1] + ') scale(' + am[2] + ')"><path d="M-10 -52 L10 -52 L10 -40 Q26 -18 22 14 Q18 46 0 52 Q-18 46 -22 14 Q-26 -18 -10 -40 Z" fill="url(#m180terra)"/><rect x="-13" y="-58" width="26" height="9" rx="4" fill="#a03e22"/><path d="M-22 -8 Q0 2 22 -8" stroke="#a03e22" stroke-width="4" fill="none"/></g>');
    }
    // shoreline pool strip at the foot (the Ferry arc's edge)
    add('<path d="M0 1080 Q200 1058 420 1076 Q640 1094 800 1070 L800 1200 L0 1200 Z" fill="#7fb3d9"/>');
    add('<path d="M0 1080 Q200 1058 420 1076 Q640 1094 800 1070 L800 1096 Q620 1118 400 1102 Q180 1088 0 1104 Z" fill="#a8d8f2"/>');
    // stingray shadow + shell with pearl + flip-flops on the wet sand
    add('<path d="M118 1144 Q196 1098 274 1140 Q302 1154 274 1166 Q196 1186 118 1162 Q94 1154 118 1144 Z" fill="#1673b8" opacity="0.5"/>');
    add('<path d="M272 1148 Q312 1140 338 1120" stroke="#1673b8" stroke-width="4.4" fill="none" opacity="0.45" stroke-linecap="round"/>');
    add('<g transform="translate(560 1136)"><path d="M-30 16 Q-34 -14 0 -20 Q34 -14 30 16 Q0 26 -30 16 Z" fill="#f2c9a0"/><path d="M-30 16 Q0 4 30 16" stroke="#d9a05e" stroke-width="3.4" fill="none"/><circle cx="0" cy="2" r="9" fill="#fdf6e0"/><circle cx="-3" cy="-1" r="3.4" fill="#ffffff"/></g>');
    // beach ball + sand bucket at the water's edge (the first pass's
    // flip-flops kept reading as the letter A — replaced outright)
    add('<g transform="translate(664 1152)"><circle cx="0" cy="0" r="21" fill="#fdf3da"/><path d="M0 -21 A21 21 0 0 1 18 10 L0 0 Z" fill="#e23b3b"/><path d="M0 -21 A21 21 0 0 0 -18 10 L0 0 Z" fill="#1673b8"/><path d="M-18 10 A21 21 0 0 0 18 10 L0 0 Z" fill="#f6cd7d"/><circle cx="0" cy="0" r="4.6" fill="#fdf3da" stroke="#d9c9a8" stroke-width="1.6"/></g>');
    add('<g transform="translate(706 1160)"><path d="M-15 -10 L15 -10 L11 14 L-11 14 Z" fill="#e8572a"/><path d="M-15 -10 A15 8 0 0 1 15 -10" fill="none" stroke="#c2431f" stroke-width="3.4"/><rect x="-17" y="-13" width="34" height="6" rx="3" fill="#c2431f"/><path d="M8 -12 L20 -26" stroke="#57a85a" stroke-width="4.4" stroke-linecap="round"/><path d="M20 -26 L27 -18 L14 -15 Z" fill="#57a85a"/></g>');
    {
      let g = '';
      for (let i = 0; i < 110; i++) { const x = rr(10, 790), y = rr(1090, 1192); g += '<line x1="' + f1(x) + '" y1="' + f1(y) + '" x2="' + f1(x + rr(8, 20)) + '" y2="' + f1(y) + '" stroke="#ffffff" stroke-width="2.2" opacity="' + f1(rr(0.25, 0.65)) + '"/>'; }
      add(g);
    }
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m180vig)"/>');
    const DEFS =
      '<linearGradient id="m180sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b267"/><stop offset="0.6" stop-color="#f4845f"/><stop offset="1" stop-color="#e86a5e"/></linearGradient>' +
      '<radialGradient id="m180sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="m180gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dda758"/><stop offset="0.5" stop-color="#cf9a4c"/><stop offset="1" stop-color="#bd8c46"/></linearGradient>' +
      '<linearGradient id="m180brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' + BRASS[0] + '"/><stop offset="0.55" stop-color="' + BRASS[1] + '"/><stop offset="1" stop-color="' + BRASS[2] + '"/></linearGradient>' +
      '<linearGradient id="m180terra" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#d9754a"/><stop offset="0.55" stop-color="#c65a35"/><stop offset="1" stop-color="#a03e22"/></linearGradient>' +
      '<radialGradient id="m180vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#3c1c08" stop-opacity="0"/><stop offset="1" stop-color="#3c1c08" stop-opacity="0.18"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene190() {
    const R = rng(190190), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    add('<rect x="0" y="0" width="800" height="430" fill="url(#m190sky)"/>');
    add(stars(R, 130, 240, '#ffe9c4'));
    add('<circle cx="120" cy="120" r="34" fill="#ffedb8" opacity="0.92"/>');
    add('<circle cx="120" cy="120" r="46" fill="#ffedb8" opacity="0.18"/>');
    add(cloud(R, 560, 120, 0.75, 0.5, '#7d6a8a'));
    add(cloud(R, 250, 200, 0.55, 0.45, '#7d6a8a'));
    add(bird(620, 210, 0.85, 0.5, '#2c2438') + bird(668, 184, 0.6, 0.4, '#2c2438'));
    // far shore: low sheds + a small crane silhouette
    add('<g fill="#4a3a55"><path d="M0 430 L0 372 L150 372 L150 430 Z"/><path d="M560 430 L560 380 L800 380 L800 430 Z"/><path d="M600 380 L600 340 L668 340 L668 380 Z"/><path d="M592 342 L634 316 L676 342 Z"/><rect x="682" y="326" width="15" height="54"/></g>');
    for (const wx of [30, 66, 104]) add('<rect x="' + wx + '" y="392" width="17" height="20" rx="3" fill="#ffd98a" opacity="0.85"/>');
    for (const wx of [600, 648, 720]) add('<rect x="' + wx + '" y="398" width="15" height="17" rx="3" fill="#ffd98a" opacity="0.8"/>');
    // dry dock ground: stepped walls converging down (before the crane)
    add('<path d="M0 430 L800 430 L800 1200 L0 1200 Z" fill="#6a5638"/>');
    add('<path d="M60 430 L268 1010 L268 1200 L0 1200 L0 430 Z" fill="#7d6242"/>');
    add('<path d="M740 430 L532 1010 L532 1200 L800 1200 L800 430 Z" fill="#7d6242"/>');
    for (let i = 0; i < 5; i++) {
      const y = 520 + i * 118, inset = 26 + i * 40;
      add('<path d="M' + f1(60 + inset * 0.4) + ' ' + y + ' L' + f1(268 - i * 2) + ' ' + y + '" stroke="#5d4630" stroke-width="9"/>');
      add('<path d="M' + f1(740 - inset * 0.4) + ' ' + y + ' L' + f1(532 + i * 2) + ' ' + y + '" stroke="#5d4630" stroke-width="9"/>');
    }
    // gantry crane spanning the dock
    add(lattice(96, 1010, null, 268, 46, 30, '#3a2c1c', 9, 12));
    add(lattice(704, 1010, null, 268, 46, 30, '#3a2c1c', 9, 12));
    add('<rect x="40" y="238" width="720" height="34" rx="8" fill="#4a3418"/>');
    add('<rect x="40" y="238" width="720" height="11" rx="5" fill="#6e4a22"/>');
    for (let i = 0; i < 22; i++) add('<circle cx="' + f1(66 + i * 31) + '" cy="261" r="3.2" fill="#241a0e"/>');
    // trolley + chain falls
    add('<rect x="352" y="272" width="96" height="30" rx="6" fill="#6e4a22"/>');
    add('<circle cx="376" cy="287" r="8" fill="#241a0e"/><circle cx="424" cy="287" r="8" fill="#241a0e"/>');
    function chain(x, y0, y1) {
      let g = '';
      for (let y = y0; y < y1; y += 11) g += '<ellipse cx="' + x + '" cy="' + f1(y) + '" rx="4.6" ry="6.4" fill="none" stroke="#241a0e" stroke-width="2.6"/>';
      return g;
    }
    add(chain(368, 306, 470) + chain(432, 306, 470));
    // pulley blocks
    add('<rect x="348" y="466" width="40" height="52" rx="9" fill="#7d5527"/><circle cx="368" cy="486" r="12" fill="#4a3418"/><circle cx="368" cy="486" r="5" fill="#f6cd7d"/>');
    add('<rect x="412" y="466" width="40" height="52" rx="9" fill="#7d5527"/><circle cx="432" cy="486" r="12" fill="#4a3418"/><circle cx="432" cy="486" r="5" fill="#f6cd7d"/>');
    add('<path d="M368 518 L376 556 M432 518 L424 556" stroke="#241a0e" stroke-width="5"/>');
    // the lifted hull plate (curved, riveted)
    add('<path d="M252 560 Q400 616 548 560 L536 668 Q400 716 264 668 Z" fill="url(#m190hull)"/>');
    add('<path d="M252 560 Q400 616 548 560" stroke="#a03e22" stroke-width="7" fill="none"/>');
    {
      let rv = '';
      for (let i = 0; i < 17; i++) { const t = i / 16, x = 268 + t * 264, y = 578 + Math.sin(t * Math.PI) * 26; rv += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="3.6" fill="#6e2a14"/>'; }
      for (let i = 0; i < 17; i++) { const t = i / 16, x = 272 + t * 256, y = 668 + Math.sin(t * Math.PI) * 22; rv += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="3.6" fill="#6e2a14"/>'; }
      for (let i = 0; i < 5; i++) { const x = 300 + i * 50; rv += '<circle cx="' + x + '" cy="' + f1(618 + Math.sin((x - 268) / 264 * Math.PI) * 26) + '" r="3.2" fill="#6e2a14"/>'; }
      add(rv);
    }
    // vertical seams down the plate so it reads as bent steel, not cloth
    {
      let sm = '<g stroke="#8a3a1e" stroke-width="3" opacity="0.45" fill="none">';
      for (let i = 0; i < 5; i++) { const x = 306 + i * 47, tt = (x - 252) / 296, tb = (x - 264) / 272; sm += '<path d="M' + x + ' ' + f1(564 + Math.sin(tt * Math.PI) * 52) + ' L' + x + ' ' + f1(662 + Math.sin(tb * Math.PI) * 48) + '"/>'; }
      add(sm + '</g>');
    }
    // hull ribs waiting in the dock (arcs)
    {
      let g = '<g fill="none" stroke="#8a4a2a" stroke-linecap="round">';
      for (let i = 0; i < 7; i++) { const x = 300 + i * 34, w = 46 - i * 2.4; g += '<path d="M' + f1(x - w) + ' 1086 Q' + x + ' ' + f1(986 + i * 4) + ' ' + f1(x + w) + ' 1086" stroke-width="8"/>'; }
      add(g + '</g>');
      add('<rect x="252" y="1082" width="296" height="15" rx="5" fill="#5d3a1e"/>');
      for (let i = 0; i < 8; i++) add('<rect x="' + (268 + i * 36) + '" y="1097" width="18" height="26" fill="#4a3418"/>');
    }
    // water channel at the dock foot
    add('<rect x="268" y="1123" width="264" height="77" fill="url(#m190water)"/>');
    {
      let g = '';
      for (let i = 0; i < 200; i++) { const x = rr(276, 524), y = rr(1130, 1192); g += '<line x1="' + f1(x) + '" y1="' + f1(y) + '" x2="' + f1(x + rr(8, 22)) + '" y2="' + f1(y) + '" stroke="#ffe9c4" stroke-width="2.2" opacity="' + f1(rr(0.25, 0.7)) + '"/>'; }
      add(g);
    }
    // welding glow at the dock edge (friendly sparks, soft)
    add(lampGlow(556, 1010, 40, '#ffd98a'));
    add('<circle cx="556" cy="1010" r="7" fill="#fff3cf"/>');
    {
      let g = '';
      for (let i = 0; i < 26; i++) { const a = rr(0, 6.28), d = rr(10, 34), x = 556 + Math.cos(a) * d, y = 1010 + Math.sin(a) * d * 0.7; g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(1.2, 2.6)) + '" fill="#ffe9ae" opacity="' + f1(rr(0.4, 0.9)) + '"/>'; }
      add(g);
    }
    // quay props: gears (gate subject), rope coils, bollards, crates
    add('<path d="' + gearD(140, 1120, 46, 34, 9, 0.4) + '" fill="url(#m190brass)" stroke="' + BRASS_INK + '" stroke-width="4"/>');
    add('<circle cx="140" cy="1120" r="13" fill="#6a5638" stroke="' + BRASS_INK + '" stroke-width="3.4"/>');
    add('<path d="' + gearD(196, 1158, 30, 22, 8, 0.9) + '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3.4"/>');
    add('<circle cx="196" cy="1158" r="8" fill="#6a5638" stroke="#4c5a60" stroke-width="2.6"/>');
    for (const cc of [[640, 1146, 36]]) {
      let g = '';
      for (let i = 0; i < 4; i++) g += '<ellipse cx="' + cc[0] + '" cy="' + f1(cc[1] - i * 7) + '" rx="' + f1(cc[2] - i * 3) + '" ry="' + f1((cc[2] - i * 3) * 0.34) + '" fill="none" stroke="#a9834f" stroke-width="6"/>';
      add(g);
    }
    for (const bx of [600, 226]) {
      add('<path d="M' + (bx - 15) + ' 1090 L' + (bx - 15) + ' 1052 Q' + bx + ' 1038 ' + (bx + 15) + ' 1052 L' + (bx + 15) + ' 1090 Z" fill="#3a2c1c"/>');
      add('<ellipse cx="' + bx + '" cy="1052" rx="15" ry="6" fill="#241a0e"/>');
    }
    add('<g><rect x="600" y="880" width="58" height="58" rx="5" fill="#a9743f"/><path d="M600 880 L658 938 M658 880 L600 938" stroke="#6e4a22" stroke-width="4.6" opacity="0.55"/><rect x="600" y="880" width="58" height="58" rx="5" fill="none" stroke="#6e4a22" stroke-width="4.6"/></g>');
    // lantern posts on the quay
    for (const lp of [[52, 700], [748, 700]]) {
      add('<path d="M' + lp[0] + ' ' + lp[1] + ' L' + lp[0] + ' ' + (lp[1] - 108) + '" stroke="#3a2c1c" stroke-width="7" stroke-linecap="round"/>');
      add(lampGlow(lp[0], lp[1] - 118, 26, '#ffd98a'));
      add('<circle cx="' + lp[0] + '" cy="' + (lp[1] - 118) + '" r="9" fill="#ffe9ae"/>');
    }
    // a spare plate leaning on the left wall + a ladder down the right
    add('<g transform="translate(168 906) rotate(14)"><rect x="-24" y="-52" width="48" height="104" rx="7" fill="url(#m190hull)" stroke="#8a3a1e" stroke-width="3"/><circle cx="-13" cy="-38" r="3" fill="#6e2a14"/><circle cx="13" cy="-38" r="3" fill="#6e2a14"/><circle cx="-13" cy="38" r="3" fill="#6e2a14"/><circle cx="13" cy="38" r="3" fill="#6e2a14"/><circle cx="-13" cy="0" r="3" fill="#6e2a14"/><circle cx="13" cy="0" r="3" fill="#6e2a14"/></g>');
    add('<g transform="translate(618 706) rotate(-20)" stroke="#3a2c1c" stroke-width="6" stroke-linecap="round"><path d="M-11 -110 L-11 110 M11 -110 L11 110" fill="none"/><path d="M-11 -76 L11 -76 M-11 -38 L11 -38 M-11 0 L11 0 M-11 38 L11 38 M-11 76 L11 76" fill="none"/></g>');
    add(gravel(R, 720, 8, 792, 450, 1192, ['#5d4630', '#6e5638', '#4c3a24', '#7d6242'], 2.5, 7, (x, y) => x > 250 && x < 550 && y > 980));
    // step-edge bolts along the dock walls
    {
      let g = '';
      for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) {
        g += '<circle cx="' + f1(84 + j * 20) + '" cy="' + f1(508 + i * 118) + '" r="3" fill="#3f2f1c"/>';
        g += '<circle cx="' + f1(716 - j * 20) + '" cy="' + f1(508 + i * 118) + '" r="3" fill="#3f2f1c"/>';
      }
      add(g);
    }
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m190vig)"/>');
    const DEFS =
      '<linearGradient id="m190sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c4a6e"/><stop offset="0.55" stop-color="#7a5a7e"/><stop offset="1" stop-color="#e88a4e"/></linearGradient>' +
      '<linearGradient id="m190hull" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#d9754a"/><stop offset="0.55" stop-color="#c65a35"/><stop offset="1" stop-color="#a03e22"/></linearGradient>' +
      '<linearGradient id="m190brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' + BRASS[0] + '"/><stop offset="0.55" stop-color="' + BRASS[1] + '"/><stop offset="1" stop-color="' + BRASS[2] + '"/></linearGradient>' +
      '<linearGradient id="m190water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b6a8a"/><stop offset="1" stop-color="#174a66"/></linearGradient>' +
      '<radialGradient id="m190vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#140c2c" stop-opacity="0"/><stop offset="1" stop-color="#140c2c" stop-opacity="0.22"/></radialGradient>';
    return svgDoc(DEFS, S);
  }
function scene200() {
    const R = rng(200200), rr = (a, b) => a + R() * (b - a);
    let S = '';
    const add = s => { S += s; };
    const PUR = '#7a3b8f', PUR_D = '#5d2a6e', GOLD = '#c98a12';
    add('<rect x="0" y="0" width="800" height="560" fill="url(#m200sky)"/>');
    add('<circle cx="120" cy="110" r="80" fill="url(#m200sun)"/>');
    add('<circle cx="120" cy="110" r="46" fill="#fff3cf"/>');
    add(cloud(R, 560, 88, 0.85, 0.85, '#fdf6ee'));
    add(cloud(R, 700, 190, 0.55, 0.6, '#fdf6ee'));
    add(cloud(R, 300, 150, 0.5, 0.55, '#f7e3ee'));
    add(bird(420, 130, 0.9, 0.5, '#6e4460') + bird(468, 106, 0.62, 0.4, '#6e4460'));
    // backdrop filling the flanks: distant rooftops + a garden hedge
    // band, so no unpainted gap shows beside the palace (first-pass fix)
    add('<g fill="#8a5a7e"><path d="M0 660 L0 522 L72 498 L152 522 L152 660 Z"/><path d="M636 660 L636 514 L714 490 L800 514 L800 660 Z"/></g>');
    for (const wx of [34, 96, 676, 736]) add('<rect x="' + wx + '" y="560" width="16" height="20" rx="3" fill="#ffe9ae" opacity="0.75"/>');
    add('<rect x="0" y="556" width="800" height="104" fill="#4e7a44"/>');
    add('<circle cx="60" cy="606" r="22" fill="#4e7a44"/><circle cx="140" cy="600" r="26" fill="#557f49"/><circle cx="676" cy="602" r="24" fill="#4e7a44"/><circle cx="752" cy="608" r="20" fill="#557f49"/>');
    // THE PALACE (hero backdrop): towers, clock arch, crown crest
    {
      let g = '';
      g += '<rect x="176" y="330" width="448" height="330" fill="#a06ab0"/>';
      g += '<rect x="176" y="330" width="448" height="26" fill="#8a4f9c"/>';
      // side towers with cone roofs + pennants
      for (const tx of [196, 556]) {
        g += '<rect x="' + tx + '" y="252" width="76" height="408" fill="#965fa8"/>';
        g += '<path d="M' + (tx - 8) + ' 256 L' + (tx + 38) + ' 168 L' + (tx + 84) + ' 256 Z" fill="' + PUR_D + '"/>';
        g += '<line x1="' + (tx + 38) + '" y1="168" x2="' + (tx + 38) + '" y2="132" stroke="#4a2c46" stroke-width="5"/>';
        g += '<path d="M' + (tx + 38) + ' 132 L' + (tx + 66) + ' 140 L' + (tx + 38) + ' 148 Z" fill="#e23b3b"/>';
        g += '<rect x="' + (tx + 24) + '" y="300" width="28" height="44" rx="13" fill="#ffe9ae"/>';
        g += '<rect x="' + (tx + 24) + '" y="420" width="28" height="44" rx="13" fill="#ffe9ae" opacity="0.85"/>';
        g += '<rect x="' + (tx + 24) + '" y="540" width="28" height="44" rx="13" fill="#ffe9ae" opacity="0.85"/>';
      }
      // window rows on the main facade
      for (const wy of [392, 478, 564]) for (const wx of [306, 356, 430, 480]) g += '<rect x="' + wx + '" y="' + wy + '" width="26" height="40" rx="12" fill="#ffe9ae" opacity="0.9"/>';
      // grand entrance (redrawn Dec 28, 2026 at J's request: the old
      // near-black arch slab read as an awkward dark pillar) — a warm
      // sandstone arch rim around a glowing station opening: a little
      // train waits in the light, double doors folded open at the
      // walls with lit glass, hanging lanterns inside, standing
      // lanterns flanking the steps; the clock stays above it all.
      g += '<path d="M306 660 L306 462 A94 94 0 0 1 494 462 L494 660 Z" fill="#dcb87f"/>';
      g += '<path d="M318 660 L318 470 A82 82 0 0 1 482 470 L482 660 Z" fill="#b98d54"/>';
      g += '<path d="M330 660 L330 476 A70 70 0 0 1 470 476 L470 660 Z" fill="url(#m200glow)"/>';
      g += '<path d="M346 660 L346 488 A54 54 0 0 1 454 488 L454 660" fill="none" stroke="#d96f26" stroke-width="3" opacity="0.35"/>';
      g += '<ellipse cx="400" cy="646" rx="56" ry="13" fill="#fff3cf" opacity="0.5"/>';
      // hanging lanterns inside the glow
      for (const lx of [356, 444]) {
        g += '<line x1="' + lx + '" y1="430" x2="' + lx + '" y2="468" stroke="#7a4a16" stroke-width="3"/>';
        g += '<circle cx="' + lx + '" cy="484" r="14" fill="url(#m200sun)" opacity="0.85"/>';
        g += '<rect x="' + (lx - 10) + '" y="464" width="20" height="6" rx="3" fill="#5d3410"/>';
        g += '<rect x="' + (lx - 8) + '" y="470" width="16" height="22" rx="5" fill="#7a4a16"/>';
        g += '<rect x="' + (lx - 4.5) + '" y="474" width="9" height="12" rx="3" fill="#ffe9ae"/>';
        g += '<circle cx="' + lx + '" cy="496" r="2.6" fill="#5d3410"/>';
      }
      // the little train waiting in the light (front-on silhouette)
      g += '<rect x="372" y="512" width="11" height="20" rx="4" fill="#5a2c33"/>';
      g += '<path d="M362 660 L362 556 Q362 528 400 528 Q438 528 438 556 L438 660 Z" fill="#5a2c33"/>';
      g += '<circle cx="400" cy="518" r="8" fill="url(#m200brass)"/>';
      g += '<circle cx="424" cy="522" r="5" fill="url(#m200brass)"/>';
      g += '<rect x="378" y="546" width="44" height="27" rx="10" fill="#ffe9ae" opacity="0.95"/>';
      g += '<rect x="398" y="546" width="4" height="27" fill="#5a2c33"/>';
      g += '<circle cx="371" cy="592" r="5.5" fill="#ffe9ae" opacity="0.9"/><circle cx="429" cy="592" r="5.5" fill="#ffe9ae" opacity="0.9"/>';
      g += '<circle cx="400" cy="608" r="15" fill="url(#m200sun)"/>';
      g += '<circle cx="400" cy="608" r="8" fill="#fff3cf" stroke="#c98a12" stroke-width="3"/>';
      g += '<rect x="360" y="638" width="80" height="12" rx="6" fill="#c22e2e"/>';
      g += '<circle cx="369" cy="644" r="4" fill="url(#m200brass)"/><circle cx="431" cy="644" r="4" fill="url(#m200brass)"/>';
      // double doors folded open against the arch walls, lit glass
      g += '<path d="M332 660 L332 500 L354 514 L354 660 Z" fill="#a03a2e"/>';
      g += '<path d="M337 638 L337 524 L349 532 L349 638 Z" fill="#ffd98a" opacity="0.9"/>';
      g += '<circle cx="350" cy="594" r="3.2" fill="url(#m200brass)"/>';
      g += '<path d="M468 660 L468 500 L446 514 L446 660 Z" fill="#a03a2e"/>';
      g += '<path d="M463 638 L463 524 L451 532 L451 638 Z" fill="#ffd98a" opacity="0.9"/>';
      g += '<circle cx="450" cy="594" r="3.2" fill="url(#m200brass)"/>';
      // standing lanterns flanking the entrance
      for (const lx of [290, 514]) {
        g += '<circle cx="' + lx + '" cy="536" r="16" fill="url(#m200sun)" opacity="0.75"/>';
        g += '<rect x="' + (lx - 2.5) + '" y="550" width="5" height="102" fill="#4a2c46"/>';
        g += '<rect x="' + (lx - 9) + '" y="650" width="18" height="9" rx="3" fill="#4a2c46"/>';
        g += '<path d="M' + (lx - 12) + ' 520 L' + lx + ' 507 L' + (lx + 12) + ' 520 Z" fill="#4a2c46"/>';
        g += '<circle cx="' + lx + '" cy="504" r="3" fill="url(#m200brass)"/>';
        g += '<path d="M' + (lx - 10) + ' 520 L' + (lx + 10) + ' 520 L' + (lx + 7) + ' 550 L' + (lx - 7) + ' 550 Z" fill="#5d3410"/>';
        g += '<path d="M' + (lx - 6.5) + ' 524 L' + (lx + 6.5) + ' 524 L' + (lx + 4.5) + ' 546 L' + (lx - 4.5) + ' 546 Z" fill="#ffe9ae"/>';
      }
      g += '<circle cx="400" cy="392" r="52" fill="url(#m200brass)"/>';
      g += '<circle cx="400" cy="392" r="42" fill="#fff6df"/>';
      for (let i = 0; i < 12; i++) { const p = polar(400, 392, 34, i * Math.PI / 6); g += '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="2.8" fill="#4a3418"/>'; }
      g += '<path d="M400 392 L400 366 M400 392 L420 402" stroke="#4a3418" stroke-width="6" stroke-linecap="round"/>';
      g += '<circle cx="400" cy="392" r="6" fill="#4a3418"/>';
      // crown crest above the arch (the gate subject; blank shield below)
      g += '<g transform="translate(400 302)"><path d="M-58 26 L-52 -26 Q-50 -36 -40 -28 L-18 2 Q-14 6 -10 0 L0 -30 Q4 -38 8 -30 L18 2 Q22 6 26 -28 L48 -36 Q58 -38 56 -26 L50 26 Q50 32 42 32 L-50 32 Q-58 32 -58 26 Z" fill="url(#m200brass)"/>';
      g += '<circle cx="-40" cy="-30" r="6" fill="#e23b3b"/><circle cx="2" cy="-34" r="6.6" fill="#7fb3d9"/><circle cx="46" cy="-30" r="6" fill="#57a85a"/>';
      g += '<rect x="-50" y="14" width="100" height="8" rx="4" fill="#8f4f16" opacity="0.5"/></g>';
      // hanging banners flanking the arch
      for (const bx of [238, 516]) {
        g += '<rect x="' + bx + '" y="356" width="46" height="120" fill="#c22e2e"/>';
        g += '<path d="M' + bx + ' 476 L' + (bx + 23) + ' 452 L' + (bx + 46) + ' 476 Z" fill="#fff6df"/>';
        g += '<circle cx="' + (bx + 23) + '" cy="402" r="12" fill="url(#m200brass)"/>';
      }
      add(g);
    }
    // square ground + red-carpet steps from the arch
    add('<rect x="0" y="656" width="800" height="424" fill="url(#m200gnd)"/>');
    add(cobbles(R, 6, 794, 660, 1076, 20, 15, '#a8836a', '#8a6a52'));
    add(gravel(R, 430, 8, 792, 664, 1072, ['#77604a', '#8a6f52', '#66503c'], 1.6, 4, (x, y) => (x > 300 && x < 500 && y > 656) || (x > 36 && x < 296 && y > 824 && y < 936) || (x > 170 && x < 630 && y < 668)));
    // palace stone courses + facade rivet dots
    {
      let g = '';
      for (let rI = 0; rI < 12; rI++) for (let cI = 0; cI < 8; cI++) {
        const bx = 190 + cI * 55 + (rI % 2) * 27, by = 372 + rI * 24;
        if (bx > 596) continue;
        if (bx > 300 && bx < 500 && by > 440 && by < 660) continue;
        g += '<rect x="' + f1(bx) + '" y="' + f1(by) + '" width="48" height="17" rx="3" fill="#ffffff" opacity="0.10"/>';
      }
      for (let i = 0; i < 220; i++) { const x = rr(14, 786), y = rr(700, 1066); if (x > 300 && x < 500) continue; g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(1.4, 2.8)) + '" fill="#5d4630" opacity="' + f1(rr(0.2, 0.45)) + '"/>'; }
      add(g);
    }
    // stone threshold steps up to the glowing entrance (the carpet
    // runs over their centre)
    add('<rect x="298" y="656" width="204" height="14" rx="4" fill="#b08a5e"/><rect x="298" y="656" width="204" height="5" rx="2.5" fill="#cfa96f"/>');
    add('<rect x="312" y="670" width="176" height="14" rx="4" fill="#9a7c62"/><rect x="312" y="670" width="176" height="5" rx="2.5" fill="#b08a5e"/>');
    add('<path d="M316 1080 L362 664 L438 664 L484 1080 Z" fill="#c22e2e"/>');
    add('<path d="M330 1080 L370 664 L430 664 L470 1080 Z" fill="#d43a3a"/>');
    for (let i = 0; i < 6; i++) add('<rect x="' + f1(352 - i * 5) + '" y="' + f1(700 + i * 62) + '" width="' + f1(96 + i * 10) + '" height="7" rx="3.4" fill="#8f1f1f" opacity="0.6"/>');
    // fountain (left of the carpet)
    add('<ellipse cx="168" cy="880" rx="118" ry="32" fill="#8a6a9e"/>');
    add('<ellipse cx="168" cy="872" rx="106" ry="28" fill="#a8d8f2"/>');
    add('<rect x="156" y="800" width="24" height="66" rx="8" fill="' + PUR_D + '"/>');
    add('<ellipse cx="168" cy="802" rx="36" ry="10" fill="#8a6a9e"/>');
    add('<circle cx="168" cy="778" r="10" fill="url(#m200brass)"/>');
    {
      let g = '<g stroke="#dff2fc" fill="none" stroke-linecap="round">';
      for (const dx of [-40, -14, 14, 40]) g += '<path d="M168 792 Q' + (168 + dx * 0.5) + ' 830 ' + (168 + dx) + ' 862" stroke-width="3.8" opacity="0.85"/>';
      add(g + '</g>');
    }
    // bicycle leaning at the fountain (the block's bicycle)
    add('<g transform="translate(268 924) rotate(-6)"><circle cx="-34" cy="26" r="21" fill="none" stroke="#26333a" stroke-width="5.4"/><circle cx="36" cy="26" r="21" fill="none" stroke="#26333a" stroke-width="5.4"/>');
    add('<path d="M-34 26 L-4 -16 L36 26 L8 26 L-12 2 M-4 -16 L28 -14 M8 26 L-4 -16" stroke="#e23b3b" stroke-width="5.4" fill="none" stroke-linecap="round"/>');
    add('<rect x="-16" y="-24" width="20" height="7" rx="3.4" fill="#4a3418"/><path d="M24 -22 L34 -22" stroke="#4a3418" stroke-width="5" stroke-linecap="round"/></g>');
    // pretzel cart (left foreground)
    add('<g><rect x="52" y="962" width="128" height="76" rx="8" fill="#7d5027"/>');
    add('<path d="M40 966 L116 912 L192 966 Z" fill="#e8572a"/>');
    add('<path d="M40 966 L116 912 L192 966" fill="none" stroke="#c2431f" stroke-width="5"/>');
    add('<circle cx="82" cy="1052" r="16" fill="#26333a"/><circle cx="150" cy="1052" r="16" fill="#26333a"/>');
    // pretzels hanging on the cart rail (shapes, no text)
    for (const px of [76, 116, 156]) {
      add('<g transform="translate(' + px + ' 938) scale(1.3)"><path d="M0 10 C-16 -8 -14 -24 0 -18 C14 -24 16 -8 0 10 M0 10 C-10 20 -20 14 -14 4 M0 10 C10 20 20 14 14 4" stroke="#d98a3c" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="-5" cy="-8" r="1.7" fill="#fff6df"/><circle cx="6" cy="-2" r="1.7" fill="#fff6df"/><circle cx="0" cy="6" r="1.7" fill="#fff6df"/></g>');
    }
    add('</g>');
    // film crew corner (right): movie camera on tripod + blank clapper prop
    add('<g transform="translate(648 940)"><rect x="-34" y="-44" width="76" height="52" rx="9" fill="' + PUR + '"/>');
    add('<circle cx="-52" cy="-34" r="17" fill="#4a2c46"/><circle cx="-52" cy="-34" r="10" fill="#8a6a9e"/>');
    add('<circle cx="-52" cy="-62" r="14" fill="#4a2c46"/><circle cx="-52" cy="-62" r="8" fill="#8a6a9e"/>');
    add('<path d="M42 -30 L78 -16 L78 2 L42 -12 Z" fill="#4a2c46"/>');
    add('<path d="M-16 8 L-40 74 M4 8 L10 76 M-6 8 L-14 76" stroke="#4a2c46" stroke-width="7" stroke-linecap="round"/>');
    add('<circle cx="30" cy="-30" r="5" fill="#e23b3b"/></g>');
    add('<g transform="translate(742 1030) rotate(10)"><rect x="-24" y="-6" width="48" height="34" rx="4" fill="#26333a"/><rect x="-24" y="-16" width="48" height="11" rx="4" fill="#4c5a60"/><path d="M-24 -16 L-8 -5 M-6 -16 L10 -5 M12 -16 L24 -7" stroke="#fdf3da" stroke-width="4"/></g>');
    // key emblem plaque on a gate pier (the block's key), blank shield
    add('<g><rect x="36" y="700" width="52" height="110" rx="8" fill="#8a6a52"/>');
    add('<path d="M62 716 L76 732 L76 762 Q62 772 48 762 L48 732 Z" fill="url(#m200brass)"/>');
    add('<g transform="translate(62 744) scale(0.62)"><circle cx="-6" cy="-8" r="10" fill="none" stroke="#5d3410" stroke-width="6"/><rect x="-2" y="0" width="7" height="26" fill="#5d3410"/><rect x="5" y="14" width="8" height="6" fill="#5d3410"/><rect x="5" y="22" width="6" height="6" fill="#5d3410"/></g></g>');
    // confetti on the square
    {
      let g = '';
      for (let i = 0; i < 210; i++) { const x = rr(14, 786), y = rr(880, 1066); if (x > 300 && x < 500 && y > 660) continue; g += '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(rr(1.8, 3.4)) + '" fill="' + ['#e87aa8', '#f6cd7d', '#7fb3d9', '#fdf3da'][(R() * 4) | 0] + '" opacity="' + f1(rr(0.3, 0.7)) + '"/>'; }
      add(g);
    }
    // gold studs along the carpet edges + pigeons on the cobbles
    {
      let g = '';
      for (let i = 0; i < 14; i++) { const t = i / 13, y = 686 + t * 372; g += '<circle cx="' + f1(348 - 30 * t) + '" cy="' + f1(y) + '" r="3.4" fill="#f6cd7d" opacity="0.85"/><circle cx="' + f1(452 + 30 * t) + '" cy="' + f1(y) + '" r="3.4" fill="#f6cd7d" opacity="0.85"/>'; }
      const pigeon = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-14 2 L-24 -6 L-22 6 Z" fill="#7e8c93"/><ellipse cx="0" cy="0" rx="15" ry="9" fill="#9aa7ad"/><circle cx="13" cy="-7" r="6" fill="#8d99a0"/><circle cx="14.6" cy="-8" r="1.4" fill="#26333a"/><path d="M18 -5 L24 -3 L18 -1 Z" fill="#c98a12"/><path d="M-4 9 L-4 14 M4 9 L4 14" stroke="#c65a35" stroke-width="2.4"/></g>';
      g += pigeon(120, 760, 1) + pigeon(238, 1010, 1.15) + pigeon(620, 790, 0.95) + pigeon(560, 1006, 1.1);
      add(g);
    }
    // harbour steps + water band at the foot (the Ferry arc's edge)
    add('<rect x="0" y="1076" width="800" height="124" fill="#7fb3d9"/>');
    add('<rect x="0" y="1076" width="800" height="14" fill="#a8d8f2"/>');
    add('<path d="M0 1076 L800 1076 L800 1090 L0 1090 Z" fill="#8a6a52"/>');
    for (let i = 0; i < 12; i++) add('<rect x="' + (14 + i * 66) + '" y="1079" width="40" height="8" rx="3.6" fill="#6e5138"/>');
    // tiny ferry silhouette + lighthouse headland + whale spout
    add('<g transform="translate(180 1128)"><path d="M-52 18 L52 18 L40 34 L-40 34 Z" fill="#c22e2e"/><rect x="-34" y="-4" width="68" height="22" rx="4" fill="#fdf3da"/><rect x="-20" y="-20" width="40" height="17" rx="4" fill="#fdf3da"/><rect x="22" y="-16" width="9" height="14" fill="#4a2c46"/><path d="M-58 40 Q-30 34 0 40 Q30 46 58 40" stroke="#dff2fc" stroke-width="4" fill="none"/></g>');
    add('<g transform="translate(700 1104)"><path d="M-34 76 L-16 8 L16 8 L34 76 Z" fill="#6e5138"/><path d="M-9 44 L-5 12 L5 12 L9 44 Z" fill="#fdf3da"/><path d="M-7 28 L7 28" stroke="#e23b3b" stroke-width="7"/><circle cx="0" cy="6" r="7" fill="#ffe9ae"/></g>');
    add('<g transform="translate(430 1146)"><path d="M-4 0 Q-16 -22 -26 -26 M0 0 Q0 -26 4 -32 M4 0 Q16 -22 28 -24" stroke="#dff2fc" stroke-width="4.4" fill="none" stroke-linecap="round"/><ellipse cx="0" cy="10" rx="30" ry="8" fill="#1673b8" opacity="0.55"/></g>');
    {
      let g = '';
      for (let i = 0; i < 130; i++) { const x = rr(10, 790), y = rr(1098, 1192); g += '<line x1="' + f1(x) + '" y1="' + f1(y) + '" x2="' + f1(x + rr(8, 22)) + '" y2="' + f1(y) + '" stroke="#ffffff" stroke-width="2.2" opacity="' + f1(rr(0.25, 0.65)) + '"/>'; }
      add(g);
    }
    add('<rect x="0" y="0" width="800" height="1200" fill="url(#m200vig)"/>');
    const DEFS =
      '<linearGradient id="m200sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe4f7"/><stop offset="0.55" stop-color="#f2d5e8"/><stop offset="1" stop-color="#f9c168"/></linearGradient>' +
      '<radialGradient id="m200sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3cf" stop-opacity="0.85"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="m200gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a7c62"/><stop offset="0.5" stop-color="#86694e"/><stop offset="1" stop-color="#6e5138"/></linearGradient>' +
      '<linearGradient id="m200brass" x1="0" y1="0" x2="0.45" y2="1"><stop offset="0" stop-color="' + BRASS[0] + '"/><stop offset="0.55" stop-color="' + BRASS[1] + '"/><stop offset="1" stop-color="' + BRASS[2] + '"/></linearGradient>' +
      '<radialGradient id="m200glow" cx="0.5" cy="0.68" r="0.78"><stop offset="0" stop-color="#fff0b3"/><stop offset="0.45" stop-color="#ffc95e"/><stop offset="0.78" stop-color="#f09a3e"/><stop offset="1" stop-color="#d96f26"/></radialGradient>' +
      '<radialGradient id="m200vig" cx="0.5" cy="0.42" r="0.85"><stop offset="0.62" stop-color="#2c1440" stop-opacity="0"/><stop offset="1" stop-color="#2c1440" stop-opacity="0.16"/></radialGradient>';
    return svgDoc(DEFS, S);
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
  // wave C shared helpers (Scene toolkit), verbatim from murals-wave-c.js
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
    const R = this.R;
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
    void R;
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
  // perspective track pair converging to VP; returns nothing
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

  // fine micro-texture over the ground plane (stone flecks + worn flecks):
  // pushes every scene past the ~1,400-element standard and makes the
  // detail read as richness at phone size rather than flat colour.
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

  const INK = '#4a3418';
  const TEAL_D = '#0d4a50', TEAL = '#14666b', TEAL_L = '#1b7f86';
  const PLUM_D = '#4c2560', PLUM = '#7a3b8f', PLUM_L = '#9a5bb0';
  const CREAM = '#fff6df';

  // ================================================================
  // 201-210 · SPLITWORKS GATE (L210) — freight yard at dawn:
  // a loaded boxcar on the centre track, loading dock, crane,
  // orchard crates from the block's Market half in the foreground.
  // ================================================================
function scene201() {
    const b = new Scene(201210, 'a');
    const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
    const rust = b.lin('rust', [[0, '#d9754a'], [0.55, '#c65a35'], [1, '#a03e22']], 0.3);
    const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
    b.sky('#ffe9ad', '#f9c168', '#f2a83e', 400, 232, 96, '#ffedb8');
    // skyline: warehouse left, crane right, chimneys
    b.add('<g fill="#8a6238"><path d="M16 478 L16 356 L170 306 L324 356 L324 478 Z"/><path d="M2 362 L170 302 L338 362 L324 380 L170 330 L16 380 Z" fill="#75512c"/></g>');
    b.add('<path d="M118 478 L118 404 A52 44 0 0 1 222 404 L222 478 Z" fill="#46300f" opacity="0.9"/>');
    for (const wx of [52, 258]) b.add('<rect x="' + wx + '" y="392" width="22" height="28" rx="3" fill="#ffe9ae" opacity="0.85"/>');
    b.add('<g stroke="#75512c" stroke-width="7" stroke-linecap="round"><path d="M596 478 L612 330"/><path d="M612 330 L770 300"/><path d="M612 330 L520 478"/><path d="M700 312 L700 372"/></g>');
    b.add('<circle cx="700" cy="384" r="10" fill="none" stroke="#75512c" stroke-width="5"/>');
    b.add('<rect x="352" y="330" width="24" height="148" fill="#8a6238"/><rect x="348" y="320" width="32" height="14" rx="3" fill="#75512c"/>');
    for (let i = 0; i < 5; i++) b.add('<circle cx="' + (368 + i * 6) + '" cy="' + (292 - i * 18) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.48 - i * 0.05) + '"/>');
    b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 800);
    b.track(60, 66, 14); b.track(740, 66, 14); b.track(400, 96, 17);
    // loading dock platform, right
    b.add('<path d="M560 700 L792 676 L792 770 L560 788 Z" fill="#8d6b42" stroke="#5d3f1f" stroke-width="4"/>');
    for (let i = 0; i < 7; i++) b.add('<path d="M' + (574 + i * 32) + ' 696 L' + (574 + i * 32) + ' 782" stroke="#5d3f1f" stroke-width="3" opacity="0.5"/>');
    // BOXCAR hero (front three-quarter, centre, lower two-thirds)
    b.add('<ellipse cx="400" cy="986" rx="238" ry="30" fill="#3d2c16" opacity="0.3"/>');
    b.add('<path d="M196 560 L560 560 L604 620 L604 918 L196 918 Z" fill="' + rust + '" stroke="#6e2a14" stroke-width="6"/>');
    b.add('<path d="M196 560 L560 560 L604 620 L232 620 Z" fill="#8f3a20" opacity="0.55"/>');
    // corrugation ribs
    for (let i = 0; i < 11; i++) { const x = 226 + i * 34; b.add('<path d="M' + x + ' 636 L' + x + ' 900" stroke="#6e2a14" stroke-width="5" opacity="0.5"/><path d="M' + (x + 4) + ' 636 L' + (x + 4) + ' 900" stroke="#e88a5f" stroke-width="2.4" opacity="0.5"/>'); }
    // sliding door, centre
    b.add('<rect x="318" y="640" width="164" height="238" rx="6" fill="#b4482e" stroke="#6e2a14" stroke-width="6"/>');
    for (let i = 0; i < 5; i++) b.add('<path d="M330 ' + (668 + i * 44) + ' L470 ' + (668 + i * 44) + '" stroke="#6e2a14" stroke-width="4" opacity="0.6"/>');
    b.add('<rect x="452" y="742" width="34" height="12" rx="6" fill="' + brass + '" stroke="#8f4f16" stroke-width="3"/>');
    b.add('<rect x="196" y="540" width="408" height="24" rx="8" fill="#37474e" stroke="#1d292e" stroke-width="4"/>'); // roof walk
    // blank number plate (no digits, ever)
    b.add('<rect x="238" y="652" width="52" height="34" rx="6" fill="' + CREAM + '" stroke="#6e2a14" stroke-width="3.4" opacity="0.92"/>');
    // underframe + wheels + coupler
    b.add('<rect x="212" y="918" width="376" height="22" rx="6" fill="#26333a"/>');
    for (const wx of [272, 528]) {
      b.add('<circle cx="' + wx + '" cy="962" r="46" fill="#2c3438" stroke="#171d20" stroke-width="5"/>');
      for (let i = 0; i < 8; i++) { const q = polar(wx, 962, 37, i * Math.PI / 4 + 0.2); b.add('<path d="M' + wx + ' 962 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#7e8c93" stroke-width="6"/>'); }
      b.add('<circle cx="' + wx + '" cy="962" r="12" fill="#66757c" stroke="#171d20" stroke-width="4"/>');
    }
    b.add('<path d="M376 940 L424 940 L414 972 L386 972 Z" fill="#37474e"/>');
    // lantern on the dock edge + hanging hook load of crates
    b.add('<circle cx="700" cy="392" r="26" fill="#ffd98a" opacity="0.3"/><rect x="690" y="382" width="20" height="24" rx="5" fill="' + brass + '" stroke="#8f4f16" stroke-width="3"/><circle cx="700" cy="394" r="6" fill="#fff3cf"/>');
    // foreground: orchard crates with apples (Market half of the block)
    const crate = (x, y, w, h, fruit) => {
      let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="' + wood + '" stroke="#5d3a1a" stroke-width="4"/>';
      s += '<path d="M' + x + ' ' + (y + h * 0.5) + ' L' + (x + w) + ' ' + (y + h * 0.5) + ' M' + (x + w * 0.5) + ' ' + y + ' L' + (x + w * 0.5) + ' ' + (y + h) + '" stroke="#5d3a1a" stroke-width="3.4" opacity="0.6"/>';
      if (fruit) for (let i = 0; i < 6; i++) { const fx = x + 14 + (i % 3) * (w - 28) / 2, fy = y - 6 + Math.floor(i / 3) * 4; s += '<circle cx="' + fx + '" cy="' + fy + '" r="11" fill="' + (i % 2 ? '#d94f3d' : '#e8a13a') + '"/><path d="M' + fx + ' ' + (fy - 10) + ' q3 -6 8 -5" stroke="#3e7d4c" stroke-width="3" fill="none"/>'; }
      return s;
    };
    b.add(crate(36, 1030, 168, 104, true));
    b.add(crate(52, 940, 136, 92, false));
    b.add(crate(604, 1012, 156, 110, true));
    b.add(crate(628, 928, 118, 86, false));
    // barrels + loose gear/bolts storytelling
    b.add('<path d="M238 1046 Q226 1092 238 1138 L292 1138 Q304 1092 292 1046 Z" fill="#8a5a2e" stroke="#543e20" stroke-width="4"/>');
    for (const by of [1066, 1092, 1118]) b.add('<path d="M232 ' + by + ' L298 ' + by + '" stroke="#3f2c12" stroke-width="5"/>');
    b.add('<path d="' + gearD(520, 1108, 27, 20, 8, 0.4) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.6"/><circle cx="520" cy="1108" r="8.6" fill="#86643f" stroke="#8f4f16" stroke-width="3"/>');
    b.add('<path d="' + gearD(566, 1136, 17, 12.5, 8, 0.9) + '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3"/><circle cx="566" cy="1136" r="5.2" fill="#86643f" stroke="#4c5a60" stroke-width="2.4"/>');
    b.grass(26, (x, y) => x > 180 && x < 620 && y > 540 && y < 1010);
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene211() {
    const b = new Scene(211220, 'b');
    const plumG = b.lin('plum', [[0, '#9a5bb0'], [0.55, '#7a3b8f'], [1, '#5d2c70']], 0.35);
    const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
    b.sky('#ffe3c2', '#f7bd7e', '#eda54e', 392, 226, 92, '#ffedb8');
    // cottage skyline (timber frames, steep roofs)
    const cottage = (x, y, w, h, roof) => {
      let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#e8cf9e" stroke="' + INK + '" stroke-width="3.6"/>';
      s += '<path d="M' + (x - 10) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y - h * 0.52) + ' L' + (x + w + 10) + ' ' + y + ' Z" fill="' + roof + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>';
      s += '<path d="M' + (x + 12) + ' ' + y + ' L' + (x + w - 12) + ' ' + (y + h) + ' M' + (x + w - 12) + ' ' + y + ' L' + (x + 12) + ' ' + (y + h) + '" stroke="#8a6238" stroke-width="3" opacity="0.55"/>';
      s += '<rect x="' + (x + w * 0.36) + '" y="' + (y + h * 0.34) + '" width="' + (w * 0.26) + '" height="' + (h * 0.3) + '" rx="3" fill="#ffe9ae" stroke="' + INK + '" stroke-width="3"/>';
      return s;
    };
    b.add(cottage(18, 356, 150, 122, PLUM));
    b.add(cottage(636, 348, 148, 130, TEAL));
    b.add(cottage(300, 330, 96, 96, '#b4482e'));
    b.add('<rect x="452" y="352" width="20" height="126" fill="#8a6238"/><rect x="448" y="342" width="28" height="13" rx="3" fill="#75512c"/>');
    for (let i = 0; i < 4; i++) b.add('<circle cx="' + (464 + i * 5) + '" cy="' + (318 - i * 17) + '" r="' + (6 + i * 2.4) + '" fill="#fff3d0" opacity="' + (0.46 - i * 0.05) + '"/>');
    b.ground('#a08059', '#8a6c46', '#6e5133', ['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'], 420);
    b.cobbles(560, '#9c7c50', '#8a6a42', '#5d4630');
    // washing/cloth lines across the square (blank cloths, no letters)
    for (const [y0, cols] of [[486, ['#e8572a', '#f5b82e', '#39d353']], [520, ['#e5484d', '#f3e3bd', '#14666b']]]) {
      b.add('<path d="M30 ' + y0 + ' Q400 ' + (y0 + 34) + ' 770 ' + y0 + '" fill="none" stroke="#5d3f1f" stroke-width="3" opacity="0.7"/>');
      let x = 90;
      for (const c of cols) { const w = b.rr(64, 92); b.add('<path d="M' + x + ' ' + (y0 + 12) + ' L' + (x + w) + ' ' + (y0 + 14) + ' L' + (x + w - 6) + ' ' + (y0 + 74) + ' L' + (x + 6) + ' ' + (y0 + 72) + ' Z" fill="' + c + '" opacity="0.92"/><path d="M' + (x + 8) + ' ' + (y0 + 40) + ' L' + (x + w - 8) + ' ' + (y0 + 42) + '" stroke="#00000022" stroke-width="4"/>'); x += w + 66; }
    }
    // THE LOOM hero (centre, lower two-thirds)
    b.add('<ellipse cx="400" cy="1052" rx="252" ry="30" fill="#3d2c16" opacity="0.28"/>');
    b.add('<rect x="196" y="600" width="30" height="420" rx="8" fill="' + wood + '" stroke="#543e20" stroke-width="5"/>');
    b.add('<rect x="574" y="600" width="30" height="420" rx="8" fill="' + wood + '" stroke="#543e20" stroke-width="5"/>');
    b.add('<rect x="182" y="576" width="436" height="34" rx="10" fill="' + wood + '" stroke="#543e20" stroke-width="5"/>');
    b.add('<rect x="182" y="986" width="436" height="34" rx="10" fill="' + wood + '" stroke="#543e20" stroke-width="5"/>');
    // warp threads (many fine verticals)
    { let s = ''; for (let x = 240; x <= 560; x += 8) s += '<path d="M' + x + ' 616 L' + x + ' 830" stroke="' + (x % 32 === 0 ? '#f5b82e' : '#f3e3bd') + '" stroke-width="3" opacity="0.85"/>'; b.add(s); }
    // woven cloth band with stripes + diamond pattern (no letters)
    b.add('<rect x="232" y="700" width="336" height="150" fill="' + plumG + '" stroke="' + PLUM_D + '" stroke-width="4"/>');
    for (let i = 0; i < 6; i++) b.add('<rect x="232" y="' + (716 + i * 22) + '" width="336" height="9" fill="' + ['#f5b82e', '#e8572a', '#f3e3bd'][i % 3] + '" opacity="0.85"/>');
    for (let i = 0; i < 7; i++) { const cx = 262 + i * 46; b.add('<path d="M' + cx + ' 758 L' + (cx + 13) + ' 775 L' + cx + ' 792 L' + (cx - 13) + ' 775 Z" fill="#ffe9ae" opacity="0.9"/>'); }
    // cloth beam roll + shuttle + hanging heddle bar
    b.add('<rect x="222" y="856" width="356" height="30" rx="14" fill="' + wood + '" stroke="#543e20" stroke-width="4"/>');
    b.add('<ellipse cx="222" cy="871" rx="12" ry="15" fill="#7d5027"/><ellipse cx="578" cy="871" rx="12" ry="15" fill="#7d5027"/>');
    b.add('<rect x="232" y="640" width="336" height="14" rx="7" fill="#7d5027"/>');
    b.add('<path d="M470 902 L540 902 L524 920 L486 920 Z" fill="#8f4f16"/><ellipse cx="505" cy="902" rx="12" ry="5" fill="#c06f1d"/>');
    // treadles + bench
    for (const tx of [300, 372, 444]) b.add('<rect x="' + tx + '" y="930" width="52" height="12" rx="6" fill="#7d5027" transform="rotate(-4 ' + tx + ' 936)"/>');
    b.add('<rect x="286" y="1040" width="228" height="20" rx="8" fill="' + wood + '" stroke="#543e20" stroke-width="4"/>');
    b.add('<rect x="306" y="1060" width="16" height="34" fill="#543e20"/><rect x="478" y="1060" width="16" height="34" fill="#543e20"/>');
    // yarn baskets + spools foreground
    const basket = (x, y, cols) => {
      let s = '<path d="M' + x + ' ' + y + ' L' + (x + 108) + ' ' + y + ' L' + (x + 94) + ' ' + (y + 64) + ' L' + (x + 14) + ' ' + (y + 64) + ' Z" fill="' + wood + '" stroke="#543e20" stroke-width="4"/>';
      s += '<path d="M' + (x + 4) + ' ' + (y + 22) + ' L' + (x + 104) + ' ' + (y + 22) + ' M' + (x + 9) + ' ' + (y + 43) + ' L' + (x + 99) + ' ' + (y + 43) + '" stroke="#543e20" stroke-width="3" opacity="0.55"/>';
      cols.forEach((c, i) => { s += '<circle cx="' + (x + 28 + i * 26) + '" cy="' + (y - 4) + '" r="15" fill="' + c + '"/><path d="M' + (x + 16 + i * 26) + ' ' + (y - 8) + ' a15 8 0 0 1 24 4" stroke="#00000026" stroke-width="3" fill="none"/>'; });
      return s;
    };
    b.add(basket(48, 1078, ['#e5484d', '#f5b82e', '#39d353']));
    b.add(basket(648, 1078, ['#14666b', '#e8572a', '#9a5bb0']));
    for (const [sx, sy, c] of [[150, 968, '#e5484d'], [618, 962, '#f5b82e'], [586, 1006, '#14666b']]) {
      b.add('<rect x="' + sx + '" y="' + sy + '" width="26" height="52" rx="6" fill="' + c + '" stroke="' + INK + '" stroke-width="3.4"/>');
      b.add('<rect x="' + (sx - 4) + '" y="' + (sy - 8) + '" width="34" height="10" rx="4" fill="#e8cf9e" stroke="' + INK + '" stroke-width="3"/>');
      b.add('<rect x="' + (sx - 4) + '" y="' + (sy + 50) + '" width="34" height="10" rx="4" fill="#e8cf9e" stroke="' + INK + '" stroke-width="3"/>');
    }
    // cat asleep on a folded cloth pile, right of the loom
    b.add('<rect x="622" y="880" width="104" height="26" rx="6" fill="#39d353"/><rect x="630" y="856" width="88" height="26" rx="6" fill="#e8572a"/>');
    b.add('<g fill="#33565e"><ellipse cx="676" cy="848" rx="29" ry="12.5"/><circle cx="651" cy="840" r="12"/><path d="M642 832 L639 820 L650 827 Z"/><path d="M659 831 L663 820 L667 829 Z"/><path d="M703 852 Q720 848 716 834" fill="none" stroke="#33565e" stroke-width="6.5" stroke-linecap="round"/></g>');
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene221() {
    const b = new Scene(221230, 'c');
    const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
    const tealG = b.lin('teal', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']], 0.35);
    b.sky('#ffe9ad', '#f9c168', '#f2a83e', 400, 230, 94, '#ffedb8');
    // roundhouse arc (segmented shed with 5 arched bays) across the horizon
    b.add('<path d="M60 486 L60 356 Q400 236 740 356 L740 486 Z" fill="#8a6238" stroke="#5d3f1f" stroke-width="5"/>');
    b.add('<path d="M60 356 Q400 236 740 356 L740 386 Q400 272 60 386 Z" fill="#75512c"/>');
    for (let i = 0; i < 5; i++) {
      const cx = 148 + i * 126, cy = 372 - Math.sin((i / 4) * Math.PI) * 26;
      b.add('<path d="M' + (cx - 40) + ' 486 L' + (cx - 40) + ' ' + (cy + 34) + ' A40 36 0 0 1 ' + (cx + 40) + ' ' + (cy + 34) + ' L' + (cx + 40) + ' 486 Z" fill="#46300f"/>');
      b.add('<path d="M' + (cx - 30) + ' 486 L' + (cx - 30) + ' ' + (cy + 40) + ' A30 27 0 0 1 ' + (cx + 30) + ' ' + (cy + 40) + ' L' + (cx + 30) + ' 486 Z" fill="' + (i === 2 ? '#5d3f1f' : '#2c1e08') + '"/>');
      if (i !== 2) b.add('<circle cx="' + cx + '" cy="' + (cy + 66) + '" r="9" fill="#ffe9ae" opacity="0.75"/>');
    }
    b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 780);
    // radial fan tracks from roundhouse to the pit
    const PIT = [400, 838], PR = 218;
    for (const a of [-64, -32, 0, 32, 64]) {
      const rad = (a - 90) * Math.PI / 180, ex = PIT[0] + Math.cos(rad) * 560, ey = PIT[1] + Math.sin(rad) * 560;
      b.add('<path d="M' + PIT[0] + ' ' + PIT[1] + ' L' + ex.toFixed(0) + ' ' + ey.toFixed(0) + '" stroke="#6e4f30" stroke-width="26" opacity="0.65"/>');
      b.add('<path d="M' + PIT[0] + ' ' + PIT[1] + ' L' + ex.toFixed(0) + ' ' + ey.toFixed(0) + '" stroke="#66757c" stroke-width="4.6"/>');
      const rad2 = rad + 0.035, ex2 = PIT[0] + Math.cos(rad2) * 560, ey2 = PIT[1] + Math.sin(rad2) * 560;
      b.add('<path d="M' + PIT[0] + ' ' + PIT[1] + ' L' + ex2.toFixed(0) + ' ' + ey2.toFixed(0) + '" stroke="#66757c" stroke-width="4.6"/>');
    }
    // the pit: ring wall with stone segments + inner disc
    b.add('<circle cx="' + PIT[0] + '" cy="' + PIT[1] + '" r="' + (PR + 16) + '" fill="#5d4630"/>');
    { let s = ''; for (let i = 0; i < 36; i++) { const a0 = i * Math.PI * 2 / 36, a1 = a0 + Math.PI * 2 / 36 * 0.86; const p0 = polar(PIT[0], PIT[1], PR + 14, a0), p1 = polar(PIT[0], PIT[1], PR + 14, a1), p2 = polar(PIT[0], PIT[1], PR - 2, a1), p3 = polar(PIT[0], PIT[1], PR - 2, a0); s += '<path d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' L' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) + ' L' + p3[0].toFixed(1) + ' ' + p3[1].toFixed(1) + ' Z" fill="' + (i % 2 ? '#9c7c50' : '#8a6a42') + '" stroke="#5d4630" stroke-width="2"/>'; } b.add(s); }
    b.add('<circle cx="' + PIT[0] + '" cy="' + PIT[1] + '" r="' + (PR - 4) + '" fill="#86694a"/>');
    b.add('<circle cx="' + PIT[0] + '" cy="' + PIT[1] + '" r="' + (PR - 4) + '" fill="none" stroke="#5d4630" stroke-width="3" opacity="0.6"/>');
    // table bridge (rotated -18deg) with rails + sleepers
    b.add('<g transform="rotate(-18 400 838)">');
    b.add('<rect x="176" y="812" width="448" height="52" rx="10" fill="#6e4f30" stroke="#543e20" stroke-width="4"/>');
    for (let x = 196; x < 610; x += 26) b.add('<rect x="' + x + '" y="818" width="15" height="40" rx="3" fill="#86643f"/>');
    b.add('<rect x="182" y="826" width="436" height="7" fill="#66757c"/><rect x="182" y="843" width="436" height="7" fill="#66757c"/>');
    b.add('</g>');
    // small loco ON the table, side view, centred on the pit
    b.add('<g transform="rotate(-18 400 838)">');
    b.add('<rect x="300" y="726" width="200" height="62" rx="12" fill="' + tealG + '" stroke="' + TEAL_D + '" stroke-width="5"/>');
    b.add('<rect x="452" y="676" width="66" height="112" rx="10" fill="' + tealG + '" stroke="' + TEAL_D + '" stroke-width="5"/>');
    b.add('<rect x="466" y="690" width="38" height="36" rx="5" fill="#ffe9ae" stroke="' + TEAL_D + '" stroke-width="3.4"/>');
    b.add('<path d="M318 726 L330 690 L366 690 L378 726 Z" fill="#20565e" stroke="' + TEAL_D + '" stroke-width="4"/>');
    b.add('<ellipse cx="348" cy="688" rx="22" ry="7" fill="#2c6a72" stroke="' + TEAL_D + '" stroke-width="3.4"/>');
    b.add('<path d="M292 788 L526 788 L526 806 L292 806 Z" fill="#a03e22"/>');
    for (const wx of [336, 404, 478]) {
      b.add('<circle cx="' + wx + '" cy="806" r="24" fill="#2c3438" stroke="#171d20" stroke-width="4"/>');
      for (let i = 0; i < 6; i++) { const q = polar(wx, 806, 18, i * Math.PI / 3); b.add('<path d="M' + wx + ' 806 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#7e8c93" stroke-width="4.6"/>'); }
    }
    for (let i = 0; i < 5; i++) b.add('<circle cx="' + (338 + i * 8) + '" cy="' + (664 - i * 15) + '" r="' + (8 + i * 3) + '" fill="#ffffff" opacity="' + (0.55 - i * 0.07) + '"/>');
    b.add('</g>');
    // centre pivot + gear ring detail
    b.add('<circle cx="400" cy="838" r="34" fill="' + brass + '" stroke="#8f4f16" stroke-width="4"/>');
    b.add('<circle cx="400" cy="838" r="18" fill="#86643f" stroke="#8f4f16" stroke-width="3"/>');
    // foreground: coal pile + oil cans + spare coupling links
    b.add('<path d="M36 1150 Q110 1064 190 1150 Z" fill="#2c3438"/><path d="M60 1120 Q110 1076 160 1120" stroke="#4c5a60" stroke-width="5" fill="none" opacity="0.8"/>');
    for (let i = 0; i < 26; i++) b.add('<circle cx="' + b.rr(60, 170).toFixed(0) + '" cy="' + b.rr(1100, 1146).toFixed(0) + '" r="' + b.rr(4, 9).toFixed(1) + '" fill="#4c5a60" opacity="0.7"/>');
    for (const [ox, oy] of [[648, 1080], [700, 1104], [664, 1136]]) b.add('<rect x="' + ox + '" y="' + oy + '" width="30" height="44" rx="7" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.4"/><rect x="' + (ox + 9) + '" y="' + (oy - 9) + '" width="12" height="10" rx="3" fill="#c06f1d"/>');
    b.add('<path d="' + gearD(120, 1006, 26, 19, 8, 0.3) + '" fill="#7e8c93" stroke="#4c5a60" stroke-width="3.4"/><circle cx="120" cy="1006" r="8" fill="#86643f" stroke="#4c5a60" stroke-width="2.6"/>');
    b.grass(22, (x, y) => Math.hypot(x - 400, y - 838) < 260);
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene231() {
    const b = new Scene(231240, 'd');
    const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
    const kilnG = b.lin('kiln', [[0, '#d98a68'], [0.55, '#c06544'], [1, '#9a4a2e']], 0.3);
    b.sky('#ffe3c2', '#f7bd7e', '#eda54e', 396, 224, 90, '#ffedb8');
    // rooftops + dovecote skyline
    b.add('<g fill="#8a6238"><path d="M8 478 L8 372 L130 322 L252 372 L252 478 Z"/><path d="M-2 378 L130 318 L262 378 L248 396 L130 346 L22 396 Z" fill="#75512c"/></g>');
    b.add('<g fill="#8a6238"><path d="M560 478 L560 366 L676 320 L792 366 L792 478 Z"/><path d="M550 372 L676 316 L802 372 L788 390 L676 344 L574 390 Z" fill="#75512c"/></g>');
    for (const wx of [56, 176]) b.add('<rect x="' + wx + '" y="398" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
    for (const wx of [610, 716]) b.add('<rect x="' + wx + '" y="394" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
    b.add('<rect x="356" y="352" width="88" height="126" fill="#e8cf9e" stroke="' + INK + '" stroke-width="3.6"/><path d="M344 356 L400 306 L456 356 L444 368 L400 328 L356 368 Z" fill="' + PLUM + '"/>');
    for (const [dx, dy] of [[378, 392], [410, 392], [378, 428], [410, 428]]) b.add('<circle cx="' + dx + '" cy="' + dy + '" r="9" fill="#46300f"/><circle cx="' + dx + '" cy="' + (dy - 3) + '" r="3" fill="#f3e3bd"/>');
    b.ground('#a08059', '#8a6c46', '#6e5133', ['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'], 430);
    b.cobbles(566, '#9c7c50', '#8a6a42', '#5d4630');
    // pot shelves flanking (rows of little pots = hundreds of shapes)
    const shelf = (x, w) => {
      let s = '';
      for (let r = 0; r < 3; r++) {
        const y = 620 + r * 108;
        s += '<rect x="' + (x - 8) + '" y="' + (y + 44) + '" width="' + (w + 16) + '" height="13" rx="5" fill="' + wood + '" stroke="#543e20" stroke-width="3.4"/>';
        const cols = ['#c06544', '#7a3b8f', '#14666b', '#e8a13a', '#b4482e', '#5d8a4a'];
        for (let i = 0; i < 5; i++) {
          const px = x + 12 + i * (w - 24) / 4, c = cols[(r * 5 + i) % 6];
          s += '<path d="M' + (px - 15) + ' ' + (y + 44) + ' Q' + (px - 17) + ' ' + (y + 12) + ' ' + (px - 8) + ' ' + (y + 6) + ' L' + (px + 8) + ' ' + (y + 6) + ' Q' + (px + 17) + ' ' + (y + 12) + ' ' + (px + 15) + ' ' + (y + 44) + ' Z" fill="' + c + '" stroke="' + INK + '" stroke-width="2.8"/>';
          s += '<rect x="' + (px - 9) + '" y="' + (y + 1) + '" width="18" height="7" rx="3" fill="' + c + '" stroke="' + INK + '" stroke-width="2.4"/>';
        }
      }
      s += '<rect x="' + x + '" y="586" width="12" height="330" fill="#543e20"/><rect x="' + (x + w - 12) + '" y="586" width="12" height="330" fill="#543e20"/>';
      return s;
    };
    b.add(shelf(28, 168)); b.add(shelf(604, 168));
    // THE KILN hero (domed bottle kiln, centre)
    b.add('<ellipse cx="400" cy="1010" rx="230" ry="28" fill="#3d2c16" opacity="0.28"/>');
    b.add('<path d="M268 1006 L282 760 Q286 640 400 622 Q514 640 518 760 L532 1006 Z" fill="' + kilnG + '" stroke="#6e2a14" stroke-width="6"/>');
    // brick courses on the dome (arcs of small rects)
    { let s = ''; for (let r = 0; r < 9; r++) { const y = 668 + r * 38, half = 118 - Math.pow(Math.abs(r - 2), 2) * 2.2 - (r > 5 ? (r - 5) * 9 : 0); const n = Math.max(4, Math.floor(half / 17)); for (let i = -n; i <= n; i++) { if ((i + r) % 2) continue; s += '<rect x="' + (400 + i * 17 - 7) + '" y="' + y + '" width="14" height="24" rx="3" fill="' + (b.R() < 0.5 ? '#b85a3a' : '#a8502f') + '" opacity="0.75"/>'; } } b.add(s); }
    // iron bands
    for (const y of [724, 812, 904]) b.add('<path d="M' + (400 - (118 - (y - 668) * 0.09)) + ' ' + y + ' L' + (400 + (118 - (y - 668) * 0.09)) + ' ' + y + '" stroke="#37474e" stroke-width="7" opacity="0.85"/>');
    // chimney neck + smoke rings
    b.add('<rect x="372" y="556" width="56" height="76" rx="8" fill="#9a4a2e" stroke="#6e2a14" stroke-width="5"/>');
    b.add('<rect x="362" y="544" width="76" height="18" rx="5" fill="#6e2a14"/>');
    for (let i = 0; i < 6; i++) b.add('<ellipse cx="' + (404 + i * 9) + '" cy="' + (506 - i * 26) + '" rx="' + (13 + i * 4.4) + '" ry="' + (8 + i * 2.2) + '" fill="none" stroke="#fff3d0" stroke-width="' + (5 - i * 0.4) + '" opacity="' + (0.6 - i * 0.07) + '"/>');
    // fire mouth: arch, glow, stacked firewood
    b.add('<path d="M336 1006 L336 884 A64 58 0 0 1 464 884 L464 1006 Z" fill="#2c1e08"/>');
    b.add('<path d="M350 1006 L350 892 A50 46 0 0 1 450 892 L450 1006 Z" fill="url(#' + 'd' + 'fire)"/>');
    b.defs('<radialGradient id="dfire" cx="0.5" cy="0.85" r="0.75"><stop offset="0" stop-color="#fff3cf"/><stop offset="0.45" stop-color="#f5b82e"/><stop offset="0.8" stop-color="#e8572a"/><stop offset="1" stop-color="#b4482e"/></radialGradient>');
    for (let i = 0; i < 5; i++) { const fx = 366 + i * 15; b.add('<path d="M' + fx + ' 1004 Q' + (fx + 7) + ' ' + (962 - (i % 3) * 12) + ' ' + (fx + 3) + ' ' + (938 - (i % 2) * 14) + ' Q' + (fx + 13) + ' ' + (968 - (i % 3) * 8) + ' ' + (fx + 11) + ' 1004 Z" fill="' + (i % 2 ? '#f5b82e' : '#e8572a') + '" opacity="0.9"/>'); }
    for (let i = 0; i < 4; i++) b.add('<rect x="' + (352 + (i % 2) * 8) + '" y="' + (986 + Math.floor(i / 2) * 12) + '" width="92" height="11" rx="5" fill="#7d5027" transform="rotate(' + (i % 2 ? 3 : -3) + ' 400 992)"/>');
    // glaze buckets + clay lumps + finished pots foreground
    for (const [gx, gy, c] of [[238, 1030, '#14666b'], [536, 1030, '#7a3b8f'], [268, 1108, '#e8a13a']]) {
      b.add('<path d="M' + gx + ' ' + gy + ' L' + (gx + 58) + ' ' + gy + ' L' + (gx + 52) + ' ' + (gy + 52) + ' L' + (gx + 6) + ' ' + (gy + 52) + ' Z" fill="' + c + '" stroke="' + INK + '" stroke-width="3.6"/>');
      b.add('<ellipse cx="' + (gx + 29) + '" cy="' + gy + '" rx="29" ry="8" fill="' + c + '" stroke="' + INK + '" stroke-width="3"/>');
      b.add('<ellipse cx="' + (gx + 29) + '" cy="' + gy + '" rx="20" ry="5" fill="#ffffff" opacity="0.35"/>');
    }
    b.add('<path d="M470 1108 Q520 1068 576 1108 Q520 1126 470 1108 Z" fill="#c9a184"/><ellipse cx="522" cy="1096" rx="26" ry="9" fill="#dcbda6"/>');
    for (const [px, py, c] of [[96, 986, '#c06544'], [664, 972, '#5d8a4a'], [120, 1064, '#14666b']]) b.add('<path d="M' + (px - 22) + ' ' + (py + 40) + ' Q' + (px - 25) + ' ' + (py + 4) + ' ' + (px - 11) + ' ' + (py - 4) + ' L' + (px + 11) + ' ' + (py - 4) + ' Q' + (px + 25) + ' ' + (py + 4) + ' ' + (px + 22) + ' ' + (py + 40) + ' Z" fill="' + c + '" stroke="' + INK + '" stroke-width="3.2"/><rect x="' + (px - 13) + '" y="' + (py - 10) + '" width="26" height="9" rx="4" fill="' + c + '" stroke="' + INK + '" stroke-width="2.6"/>');
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene241() {
    const b = new Scene(241250, 'e');
    const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
    const tankG = b.lin('tank', [[0, '#9fb3ba'], [0.5, '#7e8c93'], [1, '#5d6d74']], 0.2);
    b.sky('#ffe9ad', '#f9c168', '#f2a83e', 398, 228, 95, '#ffedb8');
    // terminal shed skyline + gantry crane beam
    b.add('<g fill="#8a6238"><path d="M20 478 L20 366 L210 312 L400 366 L400 478 Z"/><path d="M6 372 L210 308 L414 372 L400 390 L210 338 L34 390 Z" fill="#75512c"/></g>');
    b.add('<path d="M96 478 L96 410 A40 34 0 0 1 176 410 L176 478 Z" fill="#46300f" opacity="0.9"/>');
    for (const wx of [252, 322]) b.add('<rect x="' + wx + '" y="396" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
    b.add('<g stroke="#3c4a50" stroke-width="9" stroke-linecap="round"><path d="M486 478 L486 318"/><path d="M730 478 L730 318"/><path d="M470 318 L746 318"/></g>');
    for (let x = 500; x < 736; x += 34) b.add('<path d="M' + x + ' 318 L' + (x + 30) + ' 344" stroke="#3c4a50" stroke-width="3.4" opacity="0.85"/>');
    b.add('<path d="M608 318 L608 366" stroke="#3c4a50" stroke-width="5"/><circle cx="608" cy="378" r="9" fill="none" stroke="#3c4a50" stroke-width="4.6"/>');
    b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 800);
    b.track(400, 98, 17); b.track(52, 62, 13); b.track(748, 62, 13);
    // TANKER wagon, left of centre behind the buffer stop
    b.add('<g transform="rotate(-2 300 700)">');
    b.add('<rect x="112" y="612" width="376" height="150" rx="70" fill="' + tankG + '" stroke="#37474e" stroke-width="6"/>');
    b.add('<rect x="112" y="652" width="376" height="16" fill="#37474e" opacity="0.55"/>');
    for (const rx of [150, 300, 450]) b.add('<path d="M' + rx + ' 614 L' + rx + ' 760" stroke="#37474e" stroke-width="5" opacity="0.6"/>');
    b.add('<rect x="272" y="576" width="56" height="40" rx="9" fill="#7e8c93" stroke="#37474e" stroke-width="5"/>');
    b.add('<rect x="128" y="762" width="344" height="18" rx="6" fill="#26333a"/>');
    for (const wx of [180, 420]) { b.add('<circle cx="' + wx + '" cy="800" r="36" fill="#2c3438" stroke="#171d20" stroke-width="5"/>'); for (let i = 0; i < 6; i++) { const q = polar(wx, 800, 27, i * Math.PI / 3); b.add('<path d="M' + wx + ' 800 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#7e8c93" stroke-width="5.4"/>'); } }
    b.add('<rect x="238" y="648" width="58" height="38" rx="6" fill="' + CREAM + '" stroke="#37474e" stroke-width="3.4" opacity="0.92"/>'); // blank plate
    b.add('</g>');
    // cement pipes stack, right
    const pipe = (cx, cy, r) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#c9c2b4" stroke="#8d8574" stroke-width="6"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.66) + '" fill="#6e675a"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.66) + '" fill="none" stroke="#57534a" stroke-width="3.4"/>';
    b.add(pipe(636, 838, 62) + pipe(742, 838, 62) + pipe(689, 748, 62));
    b.add('<path d="M600 906 L778 906 L778 922 L600 922 Z" fill="#543e20"/>');
    // BUFFER STOP hero (foreground centre): twin beams, crossbeam, lamp
    b.add('<ellipse cx="400" cy="1096" rx="215" ry="26" fill="#3d2c16" opacity="0.3"/>');
    for (const sgn of [-1, 1]) {
      const x0 = 400 + sgn * 118, x1 = 400 + sgn * 62;
      b.add('<path d="M' + x0 + ' 1090 L' + x1 + ' 884 L' + (x1 + sgn * 26) + ' 884 L' + (x0 + sgn * 30) + ' 1090 Z" fill="#37474e" stroke="#1d292e" stroke-width="5"/>');
      for (let i = 0; i < 5; i++) { const t = i / 4, bx = x0 + (x1 - x0) * t; b.add('<circle cx="' + (bx + sgn * 13) + '" cy="' + (1052 - t * 150) + '" r="5" fill="#141f24"/>'); }
      b.add('<path d="M' + (x0 + sgn * 44) + ' 1010 L' + (x1 + sgn * 44) + ' 940" stroke="#26333a" stroke-width="10"/>');
    }
    b.add('<rect x="246" y="834" width="308" height="66" rx="11" fill="url(#' + 'e' + 'rust2)"/>');
    b.defs('<linearGradient id="erust2" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#d9754a"/><stop offset="0.55" stop-color="#c65a35"/><stop offset="1" stop-color="#a03e22"/></linearGradient>');
    b.add('<rect x="246" y="834" width="308" height="66" rx="11" fill="none" stroke="#6e2a14" stroke-width="6"/>');
    for (let i = 0; i < 6; i++) b.add('<path d="M' + (278 + i * 48) + ' 842 L' + (264 + i * 48) + ' 892" stroke="#fff6df" stroke-width="13" opacity="0.92"/>');
    for (const bx of [298, 400, 502]) b.add('<circle cx="' + bx + '" cy="867" r="10" fill="#26333a"/><circle cx="' + (bx - 3) + '" cy="863" r="3.4" fill="#d7e3e8"/>');
    // lamp post on the stop + glow
    b.add('<rect x="392" y="742" width="16" height="102" fill="#26333a"/>');
    b.add('<circle cx="400" cy="724" r="42" fill="#ffd98a" opacity="0.3"/>');
    b.add('<rect x="378" y="700" width="44" height="50" rx="9" fill="' + brass + '" stroke="#8f4f16" stroke-width="4.4"/>');
    b.add('<circle cx="400" cy="725" r="14" fill="#fff3cf"/>');
    // foreground: chocks, chain coil, oil can, traffic cones (road freight)
    b.add('<path d="M120 1086 L196 1086 L196 1118 L120 1118 Z" fill="#7d5027"/><path d="M120 1086 L196 1118" stroke="#543e20" stroke-width="5"/>');
    { let s = ''; for (let i = 0; i < 5; i++) s += '<ellipse cx="640" cy="' + (1062 + i * 15) + '" rx="' + (44 - i * 4) + '" ry="11" fill="none" stroke="#4c5a60" stroke-width="6"/>'; b.add(s); }
    for (const [cx, cy] of [[92, 950], [716, 986]]) {
      b.add('<path d="M' + cx + ' ' + cy + ' L' + (cx + 20) + ' ' + (cy - 52) + ' L' + (cx + 40) + ' ' + cy + ' Z" fill="#e8572a" stroke="#a03e22" stroke-width="3.6"/>');
      b.add('<path d="M' + (cx + 8) + ' ' + (cy - 26) + ' L' + (cx + 32) + ' ' + (cy - 26) + '" stroke="#fff6df" stroke-width="8"/>');
      b.add('<rect x="' + (cx - 6) + '" y="' + cy + '" width="52" height="10" rx="4" fill="#a03e22"/>');
    }
    b.grass(20, (x, y) => (x > 100 && x < 510 && y > 540 && y < 850) || (x > 570 && y > 640 && y < 930) || (x > 180 && x < 620 && y > 700 && y < 1110));
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene251() {
    const b = new Scene(251260, 'f');
    const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
    const steel = b.lin('steel', [[0, '#9fb3ba'], [0.5, '#7e8c93'], [1, '#5d6d74']], 0.2);
    b.sky('#ffe3c2', '#f7bd7e', '#eda54e', 398, 222, 90, '#ffedb8');
    // smithy rooftops
    b.add('<g fill="#8a6238"><path d="M10 478 L10 368 L140 316 L270 368 L270 478 Z"/><path d="M0 374 L140 312 L280 374 L266 392 L140 342 L24 392 Z" fill="#75512c"/></g>');
    b.add('<g fill="#8a6238"><path d="M540 478 L540 362 L668 314 L796 362 L796 478 Z"/><path d="M530 368 L668 310 L806 368 L792 386 L668 340 L554 386 Z" fill="#75512c"/></g>');
    for (const wx of [70, 190]) b.add('<rect x="' + wx + '" y="394" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
    for (const wx of [606, 722]) b.add('<rect x="' + wx + '" y="392" width="20" height="26" rx="3" fill="#ffe9ae" opacity="0.85"/>');
    b.ground('#a08059', '#8a6c46', '#6e5133', ['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'], 430);
    b.cobbles(566, '#9c7c50', '#8a6a42', '#5d4630');
    // HEARTH (back centre): stone hood, glowing firebox
    b.bricks(268, 470, 264, 300, 25, 6, ['#9c7c50', '#8a6a42', '#a5875f', '#7d6242'], INK);
    b.add('<path d="M248 478 L400 386 L552 478 L520 500 L400 420 L280 500 Z" fill="#6e5133" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>');
    b.add('<rect x="356" y="404" width="88" height="66" rx="7" fill="#8a6a42" stroke="' + INK + '" stroke-width="4"/>');
    for (let i = 0; i < 5; i++) b.add('<circle cx="' + (402 + i * 7) + '" cy="' + (372 - i * 20) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.5 - i * 0.05) + '"/>');
    b.add('<path d="M316 770 L316 636 A84 70 0 0 1 484 636 L484 770 Z" fill="#2c1e08"/>');
    b.add('<path d="M332 770 L332 646 A68 56 0 0 1 468 646 L468 770 Z" fill="url(#ffire)"/>');
    b.defs('<radialGradient id="ffire" cx="0.5" cy="0.88" r="0.78"><stop offset="0" stop-color="#fff3cf"/><stop offset="0.45" stop-color="#f5b82e"/><stop offset="0.8" stop-color="#e8572a"/><stop offset="1" stop-color="#b4482e"/></radialGradient>');
    for (let i = 0; i < 6; i++) { const fx = 352 + i * 16; b.add('<path d="M' + fx + ' 768 Q' + (fx + 8) + ' ' + (706 - (i % 3) * 13) + ' ' + (fx + 4) + ' ' + (676 - (i % 2) * 16) + ' Q' + (fx + 15) + ' ' + (712 - (i % 3) * 9) + ' ' + (fx + 12) + ' 768 Z" fill="' + (i % 2 ? '#f5b82e' : '#e8572a') + '" opacity="0.92"/>'); }
    for (let i = 0; i < 22; i++) b.add('<circle cx="' + b.rr(344, 456).toFixed(0) + '" cy="' + b.rr(700, 762).toFixed(0) + '" r="' + b.rr(2, 4.4).toFixed(1) + '" fill="#ffd98a" opacity="' + b.rr(0.4, 0.85).toFixed(2) + '"/>');
    // tool wall, left: hanging tools silhouettes (workshop tools only)
    b.add('<rect x="52" y="540" width="168" height="236" rx="8" fill="' + wood + '" stroke="#543e20" stroke-width="4.4"/>');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) b.add('<circle cx="' + (82 + i * 38) + '" cy="' + (576 + r * 74) + '" r="4" fill="#543e20"/>');
    const tool = (x, y, k) => {
      if (k === 0) return '<path d="M' + x + ' ' + y + ' l6 34 l-5 26 l-9 0 l-5 -26 Z" fill="' + steel + '"/><rect x="' + (x - 3) + '" y="' + (y - 14) + '" width="8" height="16" rx="3" fill="#543e20"/>';
      if (k === 1) return '<circle cx="' + x + '" cy="' + (y + 26) + '" r="17" fill="none" stroke="' + steel + '" stroke-width="6"/><path d="M' + x + ' ' + y + ' L' + x + ' ' + (y + 10) + '" stroke="#543e20" stroke-width="6"/>';
      return '<path d="M' + (x - 12) + ' ' + (y + 8) + ' L' + (x + 12) + ' ' + (y + 8) + ' L' + (x + 6) + ' ' + (y + 52) + ' L' + (x - 6) + ' ' + (y + 52) + ' Z" fill="' + steel + '"/><rect x="' + (x - 3) + '" y="' + (y - 12) + '" width="7" height="20" rx="3" fill="#543e20"/>';
    };
    [[84, 586, 0], [122, 586, 1], [160, 586, 2], [84, 660, 2], [122, 660, 0], [160, 660, 1], [84, 734, 1], [122, 734, 2], [160, 734, 0]].forEach(t => b.add(tool(t[0], t[1], t[2])));
    // bellows, right of hearth
    b.add('<g transform="rotate(8 640 640)"><path d="M586 596 Q700 560 724 640 Q700 720 586 684 Q566 640 586 596 Z" fill="#b4482e" stroke="#6e2a14" stroke-width="5"/><path d="M586 596 Q566 640 586 684" fill="none" stroke="#6e2a14" stroke-width="5"/><path d="M600 600 Q640 690 700 676" fill="none" stroke="#6e2a14" stroke-width="5" opacity="0.7"/><path d="M586 640 Q660 622 716 640" fill="none" stroke="#e8a13a" stroke-width="4" opacity="0.65"/><circle cx="640" cy="640" r="11" fill="#e79a3c" stroke="#8f4f16" stroke-width="3.4"/><path d="M724 640 L762 652 L724 664" fill="#37474e"/><path d="M600 690 L588 736 M690 690 L702 736" stroke="#543e20" stroke-width="7" stroke-linecap="round"/></g>');
    // ANVIL hero (foreground centre on a tree-stump block)
    b.add('<ellipse cx="400" cy="1092" rx="200" ry="24" fill="#3d2c16" opacity="0.3"/>');
    b.add('<path d="M322 1090 L334 962 L466 962 L478 1090 Z" fill="#6e4f30" stroke="#543e20" stroke-width="5"/>');
    for (let i = 0; i < 4; i++) b.add('<ellipse cx="400" cy="' + (990 + i * 28) + '" rx="' + (66 - i * 3) + '" ry="7" fill="none" stroke="#543e20" stroke-width="2.4" opacity="0.6"/>');
    b.add('<path d="M268 962 L532 962 L516 922 L284 922 Z" fill="' + steel + '" stroke="#37474e" stroke-width="5"/>');
    b.add('<path d="M300 922 L306 856 Q400 830 494 856 L500 922 Z" fill="' + steel + '" stroke="#37474e" stroke-width="5"/>');
    b.add('<path d="M494 856 Q586 862 620 830 Q584 896 500 892 Z" fill="' + steel + '" stroke="#37474e" stroke-width="5" stroke-linejoin="round"/>'); // horn
    b.add('<path d="M306 856 Q400 832 494 856" fill="none" stroke="#d7e3e8" stroke-width="5" opacity="0.8"/>');
    b.add('<rect x="356" y="884" width="30" height="22" rx="4" fill="#37474e"/>'); // hardy hole block
    // glowing workpiece on the anvil + sparks
    b.add('<rect x="360" y="838" width="86" height="13" rx="6" fill="#ffd98a"/><rect x="360" y="838" width="86" height="13" rx="6" fill="none" stroke="#e8572a" stroke-width="3"/>');
    for (let i = 0; i < 14; i++) { const a = b.rr(-2.6, -0.5), l = b.rr(18, 52); b.add('<path d="M403 836 L' + (403 + Math.cos(a) * l).toFixed(0) + ' ' + (836 + Math.sin(a) * l).toFixed(0) + '" stroke="#ffd98a" stroke-width="2.6" stroke-linecap="round" opacity="0.85"/>'); }
    // water trough + horseshoes scattered (finished work, no nails)
    b.add('<path d="M70 1010 L220 1010 L204 1084 L86 1084 Z" fill="' + wood + '" stroke="#543e20" stroke-width="4.4"/><ellipse cx="145" cy="1010" rx="75" ry="13" fill="#7ec3d8"/><ellipse cx="145" cy="1008" rx="58" ry="8" fill="#bfe6f2" opacity="0.8"/>');
    const shoe = (x, y, r, rot) => '<path d="' + (() => { let d = ''; for (let deg = 40; deg <= 320; deg += 8) { const q = polar(x, y, r, deg * Math.PI / 180 + rot); d += (deg === 40 ? 'M' : 'L') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); } return d; })() + '" fill="none" stroke="#5d6d74" stroke-width="8" stroke-linecap="round"/>';
    b.add(shoe(620, 1010, 26, 0.4) + shoe(684, 1052, 22, -0.5) + shoe(596, 1086, 19, 1.2));
    // coal pile
    b.add('<path d="M596 1150 Q668 1078 744 1150 Z" fill="#2c3438"/>');
    for (let i = 0; i < 20; i++) b.add('<circle cx="' + b.rr(620, 724).toFixed(0) + '" cy="' + b.rr(1112, 1146).toFixed(0) + '" r="' + b.rr(4, 8).toFixed(1) + '" fill="#4c5a60" opacity="0.7"/>');
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene261() {
    const b = new Scene(261270, 'g');
    const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
    const tealG = b.lin('teal', [[0, '#2b9aa4'], [0.55, '#1b7f86'], [1, '#14666b']], 0.35);
    b.sky('#dfeef5', '#bcd9e8', '#9fc3d8', 392, 220, 84, '#ffffff');
    // snowy skyline: shed + water tower with snow caps
    b.add('<g fill="#7d6242"><path d="M20 478 L20 362 L160 314 L300 362 L300 478 Z"/><path d="M6 368 L160 310 L314 368 L300 386 L160 340 L34 386 Z" fill="#5d4630"/></g>');
    b.add('<path d="M4 366 L160 306 L316 366 L300 380 L160 328 L20 380 Z" fill="#ffffff" opacity="0.92"/>');
    b.add('<path d="M104 478 L104 410 A56 46 0 0 1 216 410 L216 478 Z" fill="#46300f" opacity="0.9"/>');
    b.add('<g stroke="#5d4630" stroke-width="7" stroke-linecap="round"><path d="M606 478 L626 380"/><path d="M722 478 L702 380"/><path d="M632 478 L648 380"/><path d="M696 478 L680 380"/></g>');
    b.add('<path d="M588 380 L588 326 Q588 310 604 310 L724 310 Q740 310 740 326 L740 380 Q664 396 588 380 Z" fill="#7d6242"/>');
    b.add('<path d="M576 312 L664 268 L752 312 L736 322 L664 282 L592 322 Z" fill="#5d4630"/><path d="M576 312 L664 268 L752 312 L742 318 L664 278 L586 318 Z" fill="#ffffff" opacity="0.9"/>');
    b.add('<circle cx="664" cy="338" r="11" fill="#ffe9ae" opacity="0.9"/>');
    // snowy ground (pale) + tracks cut through
    b.add('<rect x="0" y="452" width="800" height="748" fill="url(#' + 'g' + 'snow)"/>');
    b.defs('<linearGradient id="gsnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eef0"/><stop offset="0.4" stop-color="#d3dee2"/><stop offset="1" stop-color="#b9c9cf"/></linearGradient>');
    for (let i = 0; i < 26; i++) b.add('<ellipse cx="' + b.rr(20, 780).toFixed(0) + '" cy="' + b.rr(500, 1180).toFixed(0) + '" rx="' + b.rr(40, 130).toFixed(0) + '" ry="' + b.rr(10, 28).toFixed(0) + '" fill="#ffffff" opacity="' + b.rr(0.2, 0.42).toFixed(2) + '"/>');
    b.track(400, 96, 17); b.track(56, 64, 13); b.track(744, 64, 13);
    // snow banks along the centre track
    for (const sgn of [-1, 1]) { let s = ''; for (let i = 0; i < 16; i++) { const y = 560 + i * 40, x = 400 + sgn * (150 - i * 4) + b.rr(-9, 9); s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y + '" rx="' + b.rr(20, 38).toFixed(0) + '" ry="' + b.rr(8, 13).toFixed(0) + '" fill="#ffffff" opacity="0.92"/>'; } b.add(s); }
    // SIGNAL BOX hero (right of centre, big, glowing windows)
    b.add('<ellipse cx="560" cy="986" rx="218" ry="26" fill="#8fa5ae" opacity="0.5"/>');
    b.add('<rect x="408" y="756" width="308" height="16" rx="4" fill="#5d4630"/>');
    b.bricks(414, 668, 296, 92, 23, 7, ['#c9a184', '#bd9273', '#d3af92', '#b3855f'], INK);
    b.add('<rect x="398" y="566" width="316" height="106" fill="#f3e3bd" stroke="' + INK + '" stroke-width="4.4"/>');
    b.add('<rect x="410" y="578" width="292" height="82" fill="url(#gwin)"/>');
    b.defs('<linearGradient id="gwin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9ae"/><stop offset="1" stop-color="#f5b82e"/></linearGradient>');
    for (let i = 0; i <= 6; i++) b.add('<rect x="' + (410 + i * 48.6) + '" y="578" width="5.4" height="82" fill="' + TEAL + '"/>');
    b.add('<rect x="410" y="614" width="292" height="5.4" fill="' + TEAL + '"/>');
    for (let i = 0; i < 5; i++) b.add('<path d="M' + (434 + i * 52) + ' 658 L' + (441 + i * 52) + ' 628" stroke="#7a4d16" stroke-width="4.4" stroke-linecap="round"/><circle cx="' + (442 + i * 52) + '" cy="625" r="4.8" fill="#b4482e"/>');
    b.add('<path d="M386 570 L556 524 L726 570 L710 588 L556 548 L402 588 Z" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="4.4" stroke-linejoin="round"/>');
    b.add('<path d="M386 570 L556 524 L726 570 L716 580 L556 540 L396 580 Z" fill="#ffffff" opacity="0.9"/>'); // snow on roof
    b.add('<rect x="540" y="492" width="24" height="40" rx="5" fill="' + TEAL_D + '"/><ellipse cx="552" cy="490" rx="17" ry="6" fill="#ffffff"/>');
    b.add('<rect x="618" y="690" width="34" height="66" rx="4" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="3.4"/><circle cx="644" cy="722" r="3.4" fill="' + brass + '"/>');
    b.add('<path d="' + gearD(458, 716, 17, 12.4, 8, 0.3) + '" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.2"/><circle cx="458" cy="716" r="5.4" fill="#c9a184" stroke="#8f4f16" stroke-width="2.4"/>');
    // stairs up to the box, snow-topped
    for (let i = 0; i < 5; i++) b.add('<rect x="' + (356 - i * 4) + '" y="' + (724 + i * 10) + '" width="' + (58 - i * 6) + '" height="10" rx="3" fill="#7d5027"/><rect x="' + (356 - i * 4) + '" y="' + (722 + i * 10) + '" width="' + (58 - i * 6) + '" height="4" rx="2" fill="#ffffff"/>');
    // SNOWPLOW wedge on the left track (big rust-red V)
    b.add('<ellipse cx="196" cy="952" rx="150" ry="22" fill="#8fa5ae" opacity="0.5"/>');
    b.add('<path d="M52 946 L196 786 L340 946 Z" fill="url(#gplow)" stroke="#6e2a14" stroke-width="6" stroke-linejoin="round"/>');
    b.add('<path d="M196 786 L196 946" stroke="#6e2a14" stroke-width="7"/>');
    b.add('<path d="M52 946 L196 786 L340 946" fill="none" stroke="#ffffff" stroke-width="12" opacity="0.92"/>');
    b.add('<path d="M120 946 Q196 884 272 946" fill="none" stroke="#8f3a20" stroke-width="5" opacity="0.7"/>');
    for (let i = 0; i < 9; i++) b.add('<ellipse cx="' + (66 + i * 33) + '" cy="' + (958 + (i % 3) * 7) + '" rx="' + b.rr(14, 24).toFixed(0) + '" ry="' + b.rr(6, 10).toFixed(0) + '" fill="#ffffff" opacity="0.95"/>');
    b.defs('<linearGradient id="gplow" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#d9754a"/><stop offset="0.55" stop-color="#c65a35"/><stop offset="1" stop-color="#a03e22"/></linearGradient>');

    for (const px of [130, 262]) b.add('<circle cx="' + px + '" cy="918" r="8" fill="#37474e"/>');
    b.add('<rect x="150" y="946" width="92" height="18" rx="6" fill="#26333a"/>');
    // signal post with lit lamp, left foreground
    b.add('<rect x="96" y="830" width="11" height="196" fill="#26333a"/>');
    b.add('<rect x="76" y="762" width="52" height="76" rx="11" fill="#26333a" stroke="#141f24" stroke-width="3.4"/>');
    b.add('<circle cx="102" cy="782" r="14" fill="#e5484d" opacity="0.3"/><circle cx="102" cy="782" r="7" fill="#e5484d"/><circle cx="100" cy="780" r="2.4" fill="#fff"/>');
    b.add('<circle cx="102" cy="812" r="7" fill="#10181c"/>');
    b.add('<path d="M70 762 L134 762 L128 748 L76 748 Z" fill="#ffffff"/>'); // snow cap
    // falling snow (soft dots over everything, calm)
    { let s = ''; for (let i = 0; i < 340; i++) s += '<circle cx="' + b.rr(4, 796).toFixed(0) + '" cy="' + b.rr(4, 1196).toFixed(0) + '" r="' + b.rr(1.6, 4).toFixed(1) + '" fill="#ffffff" opacity="' + b.rr(0.3, 0.75).toFixed(2) + '"/>'; b.add(s); }
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene271() {
    const b = new Scene(271280, 'h');
    const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
    const plumG = b.lin('plum', [[0, '#9a5bb0'], [0.55, '#7a3b8f'], [1, '#5d2c70']], 0.35);
    b.sky('#ffe3c2', '#f7bd7e', '#eda54e', 398, 224, 90, '#ffedb8');
    const cottage = (x, y, w, h, roof) => {
      let s = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#e8cf9e" stroke="' + INK + '" stroke-width="3.6"/>';
      s += '<path d="M' + (x - 10) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y - h * 0.52) + ' L' + (x + w + 10) + ' ' + y + ' Z" fill="' + roof + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>';
      s += '<path d="M' + (x + 12) + ' ' + y + ' L' + (x + w - 12) + ' ' + (y + h) + ' M' + (x + w - 12) + ' ' + y + ' L' + (x + 12) + ' ' + (y + h) + '" stroke="#8a6238" stroke-width="3" opacity="0.5"/>';
      s += '<rect x="' + (x + w * 0.14) + '" y="' + (y + h * 0.36) + '" width="' + (w * 0.24) + '" height="' + (h * 0.3) + '" rx="3" fill="#ffe9ae" stroke="' + INK + '" stroke-width="3"/>';
      s += '<rect x="' + (x + w * 0.6) + '" y="' + (y + h * 0.36) + '" width="' + (w * 0.24) + '" height="' + (h * 0.3) + '" rx="3" fill="#ffe9ae" stroke="' + INK + '" stroke-width="3"/>';
      return s;
    };
    b.add(cottage(14, 360, 158, 118, TEAL));
    b.add(cottage(628, 356, 158, 122, '#b4482e'));
    b.add(cottage(316, 338, 168, 104, PLUM));
    // market stall silhouettes at the edges of the square
    for (const [sx, sc] of [[196, '#e8572a'], [540, '#39d353']]) {
      b.add('<rect x="' + sx + '" y="420" width="12" height="66" fill="#543e20"/><rect x="' + (sx + 76) + '" y="420" width="12" height="66" fill="#543e20"/>');
      b.add('<path d="M' + (sx - 12) + ' 428 L' + (sx + 44) + ' 396 L' + (sx + 100) + ' 428 Z" fill="' + sc + '" stroke="' + INK + '" stroke-width="3.2" stroke-linejoin="round"/>');
      for (let i = 0; i < 4; i++) b.add('<circle cx="' + (sx + 12 + i * 22) + '" cy="452" r="9" fill="' + ['#d94f3d', '#e8a13a', '#5d8a4a'][i % 3] + '"/>');
    }
    b.ground('#a08059', '#8a6c46', '#6e5133', ['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'], 400);
    b.cobbles(540, '#9c7c50', '#8a6a42', '#5d4630');
    // circular cobble medallion under the well
    for (let r = 208; r > 40; r -= 28) { let s = ''; const n = Math.floor(r / 9); for (let i = 0; i < n; i++) { const q = polar(400, 900, r, i * Math.PI * 2 / n); s += '<ellipse cx="' + q[0].toFixed(1) + '" cy="' + (900 + (q[1] - 900) * 0.36).toFixed(1) + '" rx="13" ry="6" fill="' + (i % 2 ? '#a5875f' : '#8a6a42') + '" stroke="#5d4630" stroke-width="1.4"/>'; } b.add(s); }
    // THE WELL hero
    b.add('<ellipse cx="400" cy="1036" rx="216" ry="27" fill="#3d2c16" opacity="0.28"/>');
    // stone shaft: stacked stone courses
    { let s = ''; for (let r = 0; r < 6; r++) { const y = 836 + r * 32, wHalf = 148 - r * 2; for (let i = -3; i < 3; i++) { const bw = (wHalf * 2) / 6; s += '<rect x="' + (400 + i * bw + (r % 2) * bw * 0.5 - (r % 2) * bw * 0.5) + '" y="' + y + '" width="' + (bw - 4) + '" height="27" rx="7" fill="' + (b.R() < 0.5 ? '#9c8468' : '#8a7458') + '" stroke="#5d4a33" stroke-width="2.4"/>'; } } b.add(s); }
    b.add('<ellipse cx="400" cy="838" rx="150" ry="30" fill="#6e5a41"/>');
    b.add('<ellipse cx="400" cy="834" rx="128" ry="23" fill="#241a10"/>');
    b.add('<ellipse cx="400" cy="832" rx="104" ry="17" fill="#3d5a66"/><ellipse cx="372" cy="828" rx="30" ry="5" fill="#bfe6f2" opacity="0.65"/>');
    // posts + tiled roof + windlass
    b.add('<rect x="272" y="586" width="24" height="252" rx="7" fill="' + wood + '" stroke="#543e20" stroke-width="4.4"/>');
    b.add('<rect x="504" y="586" width="24" height="252" rx="7" fill="' + wood + '" stroke="#543e20" stroke-width="4.4"/>');
    b.add('<path d="M238 596 L400 486 L562 596 L530 620 L400 522 L270 620 Z" fill="' + plumG + '" stroke="' + PLUM_D + '" stroke-width="5" stroke-linejoin="round"/>');
    { let s = ''; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) s += '<path d="M' + (272 + i * 28) + ' ' + (578 - r * 4) + ' L' + (286 + i * 28) + ' ' + (560 - r * 4) + '" stroke="' + PLUM_D + '" stroke-width="3" opacity="0.5"/>'; b.add(s); }
    b.add('<rect x="282" y="618" width="236" height="24" rx="11" fill="' + wood + '" stroke="#543e20" stroke-width="4"/>');
    for (let i = 0; i < 6; i++) b.add('<ellipse cx="' + (306 + i * 38) + '" cy="630" rx="9" ry="12" fill="none" stroke="#543e20" stroke-width="2.4" opacity="0.65"/>');
    b.add('<path d="M528 630 L560 630 L560 654 L544 654 L544 642 L528 642 Z" fill="#37474e"/>'); // crank
    // rope + bucket mid-draw
    b.add('<path d="M400 642 L400 736" stroke="#8a6a42" stroke-width="5"/>');
    b.add('<path d="M362 742 L438 742 L428 806 L372 806 Z" fill="#8a5a2e" stroke="#543e20" stroke-width="4.4"/>');
    for (const by of [760, 782]) b.add('<path d="M366 ' + by + ' L434 ' + by + '" stroke="#3f2c12" stroke-width="4.6"/>');
    b.add('<path d="M362 742 Q400 716 438 742" fill="none" stroke="#37474e" stroke-width="5"/>');
    b.add('<ellipse cx="400" cy="744" rx="37" ry="7" fill="#7ec3d8"/>');
    // flower boxes + a goose by the trough (animal, natural face)
    for (const fx of [238, 500]) b.add('<rect x="' + fx + '" y="1014" width="62" height="22" rx="5" fill="#7d5027"/>' + [0, 1, 2, 3].map(i => '<circle cx="' + (fx + 10 + i * 15) + '" cy="1010" r="7" fill="' + ['#e5484d', '#f5b82e', '#f3e3bd'][i % 3] + '"/><circle cx="' + (fx + 10 + i * 15) + '" cy="1010" r="2.6" fill="#c06f1d"/>').join(''));
    b.add('<g><ellipse cx="636" cy="986" rx="42" ry="26" fill="#f8f4ea" stroke="#cbb894" stroke-width="3"/><path d="M668 972 Q692 940 684 916" fill="none" stroke="#f8f4ea" stroke-width="13" stroke-linecap="round"/><circle cx="682" cy="912" r="12" fill="#f8f4ea" stroke="#cbb894" stroke-width="3"/><path d="M692 910 L708 916 L692 922 Z" fill="#e79a3c"/><circle cx="686" cy="909" r="2.4" fill="#26333a"/><path d="M612 1006 L606 1022 M640 1010 L638 1026" stroke="#e79a3c" stroke-width="4.4" stroke-linecap="round"/></g>');
    b.add('<path d="M96 1036 L236 1036 L224 1092 L108 1092 Z" fill="' + wood + '" stroke="#543e20" stroke-width="4.2"/><ellipse cx="166" cy="1036" rx="70" ry="12" fill="#7ec3d8"/><ellipse cx="166" cy="1034" rx="52" ry="7" fill="#bfe6f2" opacity="0.8"/>');
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene281() {
    const b = new Scene(281290, 'i');
    const brass = b.lin('brass', [[0, '#f6cd7d'], [0.55, '#e79a3c'], [1, '#c06f1d']], 0.45);
    const rollerG = b.lin('roll', [[0, '#f0a04a'], [0.55, '#e8853a'], [1, '#cf6a26']], 0.3);
    b.sky('#ffe9ad', '#f9c168', '#f2a83e', 400, 230, 94, '#ffedb8');
    // depot skyline
    b.add('<g fill="#8a6238"><path d="M16 478 L16 360 L180 308 L344 360 L344 478 Z"/><path d="M2 366 L180 304 L358 366 L344 384 L180 334 L30 384 Z" fill="#75512c"/></g>');
    b.add('<path d="M120 478 L120 408 A60 50 0 0 1 240 408 L240 478 Z" fill="#46300f" opacity="0.9"/>');
    for (const wx of [52, 272]) b.add('<rect x="' + wx + '" y="394" width="21" height="27" rx="3" fill="#ffe9ae" opacity="0.85"/>');
    b.add('<rect x="520" y="330" width="24" height="148" fill="#8a6238"/><rect x="516" y="320" width="32" height="14" rx="3" fill="#75512c"/>');
    for (let i = 0; i < 5; i++) b.add('<circle cx="' + (534 + i * 6) + '" cy="' + (292 - i * 18) + '" r="' + (7 + i * 2.6) + '" fill="#fff3d0" opacity="' + (0.48 - i * 0.05) + '"/>');
    b.add('<g stroke="#75512c" stroke-width="7" stroke-linecap="round"><path d="M640 478 L656 344"/><path d="M656 344 L786 322"/><path d="M742 330 L742 386"/></g><circle cx="742" cy="398" r="9" fill="none" stroke="#75512c" stroke-width="4.6"/>');
    b.ground('#9a7c52', '#86694a', '#6b4f30', ['#5d4630', '#a5875f', '#c2a878', '#4e3823'], 620);
    // fresh asphalt road in perspective (dark, smooth) centre-right
    b.add('<path d="M330 1200 L392 470 L560 470 L760 1200 Z" fill="#4c4a48"/>');
    for (let i = 0; i < 12; i++) { const t = i / 12, y = 1200 - (1200 - 486) * Math.pow(t, 1.25); b.add('<path d="M' + (330 + (392 - 330) * (1 - Math.pow(t, 1.25))) + ' ' + y + ' L' + (760 - (760 - 560) * (1 - Math.pow(t, 1.25))) + ' ' + y + '" stroke="#3d3b39" stroke-width="' + (2 + t * 2) + '" opacity="0.5"/>'); }
    // dashed centre line (paint dashes, not letters)
    for (let i = 0; i < 7; i++) { const t = Math.pow(i / 7, 1.3), y = 1180 - (1180 - 500) * t, w = 7 + t * -4, h = 64 * (1 - t) + 8, cx = 545 - 75 * t; b.add('<rect x="' + (cx - Math.max(2.4, w / 2)) + '" y="' + (y - h) + '" width="' + Math.max(4.6, w) + '" height="' + h + '" rx="3" fill="#f5b82e" opacity="0.92"/>'); }
    // unrolled gravel shoulder left
    b.track(96, 54, 12);
    // loading dock, right edge with crates
    b.add('<path d="M648 690 L796 672 L796 776 L648 790 Z" fill="#8d6b42" stroke="#5d3f1f" stroke-width="4"/>');
    for (let i = 0; i < 5; i++) b.add('<path d="M' + (664 + i * 28) + ' 688 L' + (664 + i * 28) + ' 784" stroke="#5d3f1f" stroke-width="3" opacity="0.5"/>');
    const crateS = (x, y, w, h) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6" fill="#a9743f" stroke="#5d3a1a" stroke-width="4"/><path d="M' + x + ' ' + (y + h / 2) + ' L' + (x + w) + ' ' + (y + h / 2) + ' M' + (x + w / 2) + ' ' + y + ' L' + (x + w / 2) + ' ' + (y + h) + '" stroke="#5d3a1a" stroke-width="3.2" opacity="0.6"/>';
    b.add(crateS(664, 596, 104, 78)); b.add(crateS(684, 526, 82, 70));
    // ROAD ROLLER hero (front three-quarter, lower centre-left)
    b.add('<ellipse cx="330" cy="1052" rx="212" ry="27" fill="#3d2c16" opacity="0.3"/>');
    // rear wheels
    for (const wx of [196, 452]) {
      b.add('<circle cx="' + wx + '" cy="966" r="58" fill="#2c3438" stroke="#171d20" stroke-width="6"/>');
      for (let i = 0; i < 8; i++) { const q = polar(wx, 966, 46, i * Math.PI / 4 + 0.2); b.add('<path d="M' + wx + ' 966 L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '" stroke="#7e8c93" stroke-width="7"/>'); }
      b.add('<circle cx="' + wx + '" cy="966" r="15" fill="#66757c" stroke="#171d20" stroke-width="4"/>');
      for (let i = 0; i < 10; i++) { const q = polar(wx, 966, 55, i * Math.PI * 2 / 10); b.add('<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="3.4" fill="#171d20"/>'); }
    }
    // frame + engine body
    b.add('<path d="M238 966 L262 742 L398 742 L424 966 L380 966 L366 800 L292 800 L282 966 Z" fill="' + rollerG + '" stroke="#8f4f16" stroke-width="5.4"/>');
    b.add('<rect x="262" y="742" width="136" height="20" rx="8" fill="#cf6a26"/>');
    for (let i = 0; i < 4; i++) b.add('<rect x="' + (282 + i * 4) + '" y="' + (776 + i * 26) + '" width="96" height="10" rx="5" fill="#8f4f16" opacity="0.55"/>');
    // canopy + driver seat silhouette (no person detail: seat + wheel only)
    b.add('<g stroke="#37474e" stroke-width="9" stroke-linecap="round"><path d="M252 742 L252 620"/><path d="M412 742 L412 620"/><path d="M238 620 L426 620"/></g>');
    b.add('<path d="M226 620 L438 620 L426 596 L238 596 Z" fill="#37474e"/>');
    b.add('<rect x="306" y="676" width="56" height="34" rx="9" fill="#26333a"/>');
    b.add('<circle cx="392" cy="682" r="17" fill="none" stroke="#26333a" stroke-width="6"/><path d="M392 682 L372 706" stroke="#26333a" stroke-width="6" stroke-linecap="round"/>');
    b.add('<rect x="284" y="560" width="15" height="42" rx="5" fill="#26333a"/>'); // exhaust
    for (let i = 0; i < 4; i++) b.add('<circle cx="' + (294 + i * 6) + '" cy="' + (536 - i * 17) + '" r="' + (6 + i * 2.4) + '" fill="#fff3d0" opacity="' + (0.5 - i * 0.06) + '"/>');
    // front roller drum (the great smooth cylinder, foreground)
    b.add('<rect x="176" y="986" width="308" height="86" rx="40" fill="url(#idrum)"/>');
    b.defs('<linearGradient id="idrum" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7d2d8"/><stop offset="0.45" stop-color="#93a5ad"/><stop offset="1" stop-color="#66757c"/></linearGradient>');
    b.add('<rect x="176" y="986" width="308" height="86" rx="40" fill="none" stroke="#37474e" stroke-width="5.4"/>');
    b.add('<rect x="196" y="1002" width="268" height="17" rx="8" fill="#ffffff" opacity="0.5"/>');
    b.add('<ellipse cx="176" cy="1029" rx="13" ry="42" fill="#7e8c93" stroke="#37474e" stroke-width="4"/>');
    b.add('<ellipse cx="484" cy="1029" rx="13" ry="42" fill="#7e8c93" stroke="#37474e" stroke-width="4"/>');
    b.add('<path d="M238 966 L196 1000 M424 966 L462 1000" stroke="#37474e" stroke-width="11" stroke-linecap="round"/>');
    // headlamp + beacon
    b.add('<circle cx="330" cy="726" r="30" fill="#ffd98a" opacity="0.32"/>');
    b.add('<rect x="312" y="706" width="36" height="38" rx="8" fill="' + brass + '" stroke="#8f4f16" stroke-width="3.8"/><circle cx="330" cy="725" r="11" fill="#fff3cf"/>');
    // foreground: cones, drums, chocks along the fresh road edge
    for (const [cx, cy, s] of [[548, 1006, 1], [612, 1086, 1.25], [516, 900, 0.8]]) {
      b.add('<path d="M' + cx + ' ' + cy + ' L' + (cx + 18 * s) + ' ' + (cy - 48 * s) + ' L' + (cx + 36 * s) + ' ' + cy + ' Z" fill="#e8572a" stroke="#a03e22" stroke-width="3.4"/>');
      b.add('<path d="M' + (cx + 7 * s) + ' ' + (cy - 24 * s) + ' L' + (cx + 29 * s) + ' ' + (cy - 24 * s) + '" stroke="#fff6df" stroke-width="' + (7 * s) + '"/>');
      b.add('<rect x="' + (cx - 5 * s) + '" y="' + cy + '" width="' + (46 * s) + '" height="' + (9 * s) + '" rx="4" fill="#a03e22"/>');
    }
    for (const [dx, dy] of [[96, 1052], [140, 1110]]) b.add('<path d="M' + dx + ' ' + dy + ' Q' + (dx - 10) + ' ' + (dy + 44) + ' ' + dx + ' ' + (dy + 88) + ' L' + (dx + 52) + ' ' + (dy + 88) + ' Q' + (dx + 62) + ' ' + (dy + 44) + ' ' + (dx + 52) + ' ' + dy + ' Z" fill="#14666b" stroke="' + TEAL_D + '" stroke-width="4"/><path d="M' + (dx - 4) + ' ' + (dy + 30) + ' L' + (dx + 56) + ' ' + (dy + 30) + ' M' + (dx - 4) + ' ' + (dy + 60) + ' L' + (dx + 56) + ' ' + (dy + 60) + '" stroke="' + TEAL_D + '" stroke-width="4.4"/>');
    b.grass(18, (x, y) => x > 300 && y > 460);
    b.grain(560);
    b.vignette();
    return b.svg();
  }
function scene291() {
    const b = new Scene(291300, 'j');
    const plumG = b.lin('plum', [[0, '#9a5bb0'], [0.55, '#7a3b8f'], [1, '#5d2c70']], 0.35);
    const wood = b.lin('wood', [[0, '#bd8b52'], [0.55, '#a9743f'], [1, '#7d5027']], 0.25);
    const bootG = b.lin('boot', [[0, '#c98a4b'], [0.55, '#a96f35'], [1, '#855522']], 0.3);
    b.sky('#ffe3c2', '#f7bd7e', '#eda54e', 398, 222, 90, '#ffedb8');
    // high-street frontage: three shopfronts across the horizon
    const shop = (x, w, wall, roof, awn) => {
      let s = '<rect x="' + x + '" y="352" width="' + w + '" height="128" fill="' + wall + '" stroke="' + INK + '" stroke-width="3.6"/>';
      s += '<path d="M' + (x - 10) + ' 356 L' + (x + w / 2) + ' ' + (352 - w * 0.3) + ' L' + (x + w + 10) + ' 356 Z" fill="' + roof + '" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/>';
      s += '<path d="M' + (x + 12) + ' 480 L' + (x + 22) + ' 428 L' + (x + w - 22) + ' 428 L' + (x + w - 12) + ' 480 Z" fill="' + awn + '" opacity="0.95"/>';
      for (let i = 0; i < 5; i++) s += '<path d="M' + (x + 22 + i * (w - 44) / 4) + ' 428 L' + (x + 16 + i * (w - 44) / 4) + ' 480" stroke="#00000022" stroke-width="4"/>';
      s += '<rect x="' + (x + w * 0.12) + '" y="382" width="' + (w * 0.3) + '" height="34" rx="4" fill="#ffe9ae" stroke="' + INK + '" stroke-width="3"/>';
      s += '<rect x="' + (x + w * 0.58) + '" y="382" width="' + (w * 0.3) + '" height="34" rx="4" fill="#ffe9ae" stroke="' + INK + '" stroke-width="3"/>';
      return s;
    };
    b.add(shop(8, 216, '#e8cf9e', PLUM, '#e8572a'));
    b.add(shop(584, 208, '#e8cf9e', TEAL, '#39d353'));
    b.add(shop(300, 200, '#f3e3bd', '#b4482e', '#f5b82e'));
    // bunting strings across the street (triangles only, no letters)
    for (const y0 of [452, 492]) {
      b.add('<path d="M16 ' + y0 + ' Q400 ' + (y0 + 44) + ' 784 ' + y0 + '" fill="none" stroke="#5d3f1f" stroke-width="3" opacity="0.7"/>');
      const cols = ['#e5484d', '#f5b82e', '#39d353', '#14666b', '#e8572a', '#9a5bb0'];
      for (let i = 0; i < 11; i++) { const t = (i + 0.5) / 11, x = 16 + (784 - 16) * t, y = y0 + Math.sin(t * Math.PI) * 40; b.add('<path d="M' + (x - 11) + ' ' + y + ' L' + (x + 11) + ' ' + y + ' L' + x + ' ' + (y + 24) + ' Z" fill="' + cols[i % 6] + '"/>'); }
    }
    b.ground('#a08059', '#8a6c46', '#6e5133', ['#5d4630', '#b08d5a', '#c9ab7c', '#4e3823'], 400);
    b.cobbles(560, '#9c7c50', '#8a6a42', '#5d4630');
    // the cobbler's shop centre: raised storefront + steps
    b.add('<rect x="238" y="540" width="324" height="240" fill="#f3e3bd" stroke="' + INK + '" stroke-width="5"/>');
    b.bricks(238, 540, 324, 46, 23, 8, ['#c9a184', '#bd9273', '#d3af92'], INK);
    // shop window: warm glow, shoe silhouettes on display stands
    b.add('<rect x="266" y="606" width="268" height="128" rx="8" fill="url(#jwin)" stroke="' + INK + '" stroke-width="4.6"/>');
    b.defs('<linearGradient id="jwin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9ae"/><stop offset="1" stop-color="#f5b82e"/></linearGradient>');
    b.add('<rect x="394" y="606" width="12" height="128" fill="' + INK + '" opacity="0.75"/>');
    const shoeIcon = (x, y, s, c) => '<path d="M' + x + ' ' + y + ' L' + x + ' ' + (y - 26 * s) + ' Q' + (x + 2 * s) + ' ' + (y - 34 * s) + ' ' + (x + 10 * s) + ' ' + (y - 33 * s) + ' L' + (x + 26 * s) + ' ' + (y - 12 * s) + ' Q' + (x + 40 * s) + ' ' + (y - 4 * s) + ' ' + (x + 38 * s) + ' ' + y + ' Z" fill="' + c + '"/><rect x="' + (x - 2 * s) + '" y="' + y + '" width="' + (44 * s) + '" height="' + (5 * s) + '" rx="2" fill="#543e20"/>';
    b.add(shoeIcon(292, 700, 1, '#b4482e') + shoeIcon(336, 700, 1, '#14666b') + shoeIcon(424, 700, 1, '#7a3b8f') + shoeIcon(468, 700, 1, '#5d8a4a'));
    for (const sx of [292, 336, 424, 468]) b.add('<rect x="' + (sx - 4) + '" y="706" width="52" height="8" rx="3" fill="#7d5027"/>');
    // door right + steps down to the square
    b.add('<rect x="486" y="640" width="58" height="140" rx="6" fill="' + TEAL + '" stroke="' + TEAL_D + '" stroke-width="4"/><circle cx="500" cy="714" r="4.6" fill="#f6cd7d"/>');
    b.add('<rect x="252" y="780" width="296" height="18" rx="5" fill="#9c8468" stroke="#5d4a33" stroke-width="3"/>');
    b.add('<rect x="238" y="798" width="324" height="18" rx="5" fill="#8a7458" stroke="#5d4a33" stroke-width="3"/>');
    // THE BOOT sign hero: giant boot on an iron bracket over the shop
    b.add('<path d="M400 540 L400 470" stroke="#37474e" stroke-width="9"/>');
    b.add('<path d="M330 470 L470 470" stroke="#37474e" stroke-width="9" stroke-linecap="round"/>');
    b.add('<path d="M330 470 L330 492 M470 470 L470 492" stroke="#37474e" stroke-width="6"/>');
    b.add('<g transform="rotate(-6 400 380)">');
    b.add('<path d="M322 268 L322 420 Q322 452 356 458 L470 470 Q516 474 514 444 Q512 420 478 408 L420 388 Q402 382 400 362 L398 300 Q398 268 366 268 Z" fill="' + bootG + '" stroke="#543e20" stroke-width="6" stroke-linejoin="round"/>');
    b.add('<path d="M322 420 Q322 452 356 458 L470 470 Q516 474 514 444 L514 428 L322 428 Z" fill="#7d5027"/>'); // welt band
    b.add('<rect x="316" y="470" width="204" height="20" rx="8" fill="#543e20"/>'); // sole
    b.add('<rect x="322" y="486" width="52" height="22" rx="5" fill="#543e20"/>'); // heel
    // toe cap + heel quarter seams + eyelets + laces
    b.add('<path d="M452 396 Q500 410 512 428 L452 428 Q446 412 452 396 Z" fill="#855522" opacity="0.8"/>');
    b.add('<path d="M398 300 Q398 268 366 268 L340 268 Q356 330 352 388" fill="none" stroke="#543e20" stroke-width="4" opacity="0.65"/>');
    for (let i = 0; i < 5; i++) { const ey = 306 + i * 17; b.add('<circle cx="392" cy="' + ey + '" r="5" fill="#543e20"/><circle cx="368" cy="' + ey + '" r="5" fill="#543e20"/>'); b.add('<path d="M368 ' + ey + ' L392 ' + (ey + 8) + ' M392 ' + ey + ' L368 ' + (ey + 8) + '" stroke="#f3e3bd" stroke-width="4.4" stroke-linecap="round"/>'); }
    b.add('<path d="M330 268 Q300 240 322 214 Q348 236 340 268 Z" fill="#855522" stroke="#543e20" stroke-width="4.4"/>'); // pull loop
    b.add('</g>');
    // hanging lantern pair flanking the sign
    for (const lx of [238, 562]) {
      b.add('<path d="M' + lx + ' 470 L' + lx + ' 500" stroke="#37474e" stroke-width="5"/>');
      b.add('<circle cx="' + lx + '" cy="528" r="34" fill="#ffd98a" opacity="0.3"/>');
      b.add('<rect x="' + (lx - 14) + '" y="504" width="28" height="36" rx="7" fill="' + wood + '" stroke="' + INK + '" stroke-width="3.4"/>');
      b.add('<circle cx="' + lx + '" cy="522" r="9" fill="#fff3cf"/>');
    }
    // foreground: shoes on the steps + polish tins + a stool
    b.add(shoeIcon(286, 856, 1.35, '#b4482e') + shoeIcon(452, 862, 1.35, '#14666b'));
    for (const [tx, ty, c] of [[352, 872, '#37474e'], [392, 878, '#7a3b8f'], [560, 838, '#b4482e']]) b.add('<circle cx="' + tx + '" cy="' + ty + '" r="15" fill="' + c + '" stroke="' + INK + '" stroke-width="3"/><ellipse cx="' + tx + '" cy="' + (ty - 4) + '" rx="8" ry="4.4" fill="#ffffff" opacity="0.4"/>');
    b.add('<rect x="96" y="872" width="104" height="16" rx="6" fill="' + wood + '" stroke="#543e20" stroke-width="3.6"/>');
    b.add('<path d="M108 888 L120 936 M188 888 L176 936" stroke="#543e20" stroke-width="7" stroke-linecap="round"/>');
    b.add(shoeIcon(112, 866, 1.1, '#5d8a4a'));
    // flower boxes under the side windows
    for (const fx of [60, 636]) b.add('<rect x="' + fx + '" y="492" width="104" height="20" rx="5" fill="#7d5027"/>' + [0, 1, 2, 3, 4].map(i => '<circle cx="' + (fx + 12 + i * 20) + '" cy="488" r="7.6" fill="' + ['#e5484d', '#f5b82e', '#f3e3bd', '#e8572a'][i % 4] + '"/><circle cx="' + (fx + 12 + i * 20) + '" cy="488" r="2.8" fill="#c06f1d"/>').join(''));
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
// Block index -> mural key. Block b covers levels 10b+1 .. 10b+10.
const FLOOR_MURAL_BLOCKS={0:'mural-1-10',1:'mural-11-20',2:'mural-21-30',3:'mural-31-40',4:'mural-41-50',5:'mural-51-60',6:'mural-61-70',7:'mural-71-80',8:'splitworks',9:'mural-91-100',10:'mural-101-110',11:'mural-111-120',12:'mural-121-130',13:'mural-131-140',14:'mural-141-150',15:'mural-151-160',16:'mural-161-170',17:'mural-171-180',18:'mural-181-190',19:'mural-191-200',20:'mural-201-210',21:'mural-211-220',22:'mural-221-230',23:'mural-231-240',24:'mural-241-250',25:'mural-251-260',26:'mural-261-270',27:'mural-271-280',28:'mural-281-290',29:'mural-291-300'};
function floorMuralFor(n){
 if(!n||n<1)return null;
 const k=FLOOR_MURAL_BLOCKS[Math.floor((n-1)/10)];
 return(k&&FLOOR_MURALS[k])?k:null;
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

// ---- mural -> worn floor paint, rasterized once at boot ----
// Murals rasterize at their authored 1200x1800 (the lot is portrait,
// about 2:3) with the wear counts scaled by canvas area, so the speckle
// density matches the icon paints; the recipe and its seed are the
// approved preview's own, so the shipped paint is the previewed paint.
// One rasterization per mural per session, at boot; the per-level cost
// stays a single drawImage inside drawBg, exactly like the icons.
const FLOOR_MURAL_PAINTS={};
function floorBuildMuralPaint(key,img){
 const W=1200,H=1800,cv=document.createElement('canvas');cv.width=W;cv.height=H;
 const g=cv.getContext('2d');g.drawImage(img,0,0,W,H);
 let t=(4000+key.length*131+key.charCodeAt(0))>>>0;
 const r=()=>{t=(t*1664525+1013904223)>>>0;return t/4294967296};
 g.globalCompositeOperation='destination-out';
 for(let i=0;i<6300;i++){g.fillStyle='rgba(0,0,0,'+(0.05+r()*0.13)+')';g.beginPath();g.arc(r()*W,r()*H,1.2+r()*5.4,0,7);g.fill()}
 g.strokeStyle='rgba(0,0,0,0.10)';g.lineCap='round';
 for(let i=0;i<92;i++){g.lineWidth=1.5+r()*3.3;g.beginPath();const x=r()*W,y=r()*H,a=r()*Math.PI,l=18+r()*69;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 g.globalCompositeOperation='source-over';
 for(let i=0;i<1760;i++){g.fillStyle='rgba(255,252,240,'+(0.03+r()*0.05)+')';g.beginPath();g.arc(r()*W,r()*H,1.2+r()*3.6,0,7);g.fill()}
 FLOOR_MURAL_PAINTS[key]=cv;
}
(function floorMuralInit(){
 try{
  if(typeof document==='undefined'||typeof Image==='undefined')return;
  for(const key of Object.keys(FLOOR_MURALS)){
   const img=new Image();
   img.onload=()=>{try{floorBuildMuralPaint(key,img);try{bg=null;nextBg=null}catch(e){}}catch(e){}};
   img.src='data:image/svg+xml;utf8,'+encodeURIComponent(FLOOR_MURALS[key]);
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
  const mk=floorMuralFor(lv.n);
  if(mk){
   const mcv=FLOOR_MURAL_PAINTS[mk];
   if(mcv){
    // J's mural rules (Dec 28, 2026, binding on every mural PR):
    // (1) FULL FILL: the scene paints the whole lot rect, edge to edge
    //     (the old +6 inset left a plain band of lot at every edge);
    // (2) NO DISTORTION: cover-fit only (the drawImage crop below);
    // (3) BUTTONS ON TOP: no mural paint under or behind the booster
    //     bar. The bottom is clamped at paint time to the visible
    //     board bottom, re-measured from the real DOM bar exactly as
    //     layout() measures it, not just the fitted lot rect.
    let visBot=L.ry1;
    if(L.boardBot!=null&&L.boardBot<visBot)visBot=L.boardBot;
    try{const br=$('bar').getBoundingClientRect();let bh=100/s;if(br&&br.height>100)bh=br.height/s;const vb=LH-bh-4;if(vb<visBot)visBot=vb}catch(e){}
    const mx0=L.rx0,mx1=L.rx1,my0=L.ry0,my1=visBot;
    if(mx1-mx0>=80&&my1-my0>=80){
     g.save();g.beginPath();g.rect(mx0,my0,mx1-mx0,my1-my0);g.clip();
     g.globalAlpha=0.66;
     // cover-fit: fill the lot rect, crop the overflow symmetrically;
     // never stretch (see the block-murals section comment above)
     const mw=mcv.width,mh=mcv.height,la=(mx1-mx0)/(my1-my0);
     let sw=mw,sh=mh,sx=0,sy=0;
     if(la>mw/mh){sh=mw/la;sy=(mh-sh)/2}else{sw=mh*la;sx=(mw-sw)/2}
     g.drawImage(mcv,sx,sy,sw,sh,mx0,my0,mx1-mx0,my1-my0);
     g.restore();
    }
    return;
   }
  }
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
