// the difference between two angles, always between -180 and 180 degrees, however large the angles have grown
const wrapA=v=>Math.atan2(Math.sin(v),Math.cos(v));
function makeRoute(pts){const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,len,tot:len[len.length-1]}}
function roundPts(pts,R){const out=[pts[0]];for(let i=1;i<pts.length-1;i++){const p=pts[i],a=pts[i-1],b=pts[i+1],l1=Math.hypot(p[0]-a[0],p[1]-a[1]),l2=Math.hypot(b[0]-p[0],b[1]-p[1]),r=Math.min(R,l1/2,l2/2);if(r<1){out.push(p);continue}
 const s1=[p[0]+(a[0]-p[0])*r/l1,p[1]+(a[1]-p[1])*r/l1],e1=[p[0]+(b[0]-p[0])*r/l2,p[1]+(b[1]-p[1])*r/l2];for(let k=0;k<=12;k++){const t=k/12,u=1-t;out.push([u*u*s1[0]+2*u*t*p[0]+t*t*e1[0],u*u*s1[1]+2*u*t*p[1]+t*t*e1[1]])}}out.push(pts[pts.length-1]);return out}
// soften every bend once more (corner cutting), keeping both ends where they are
function smoothPts(pts,it){for(let n=0;n<it;n++){const q=[pts[0]];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}q.push(pts[pts.length-1]);pts=q}return pts}
// drive the guide line the way a real car would: it can't turn tighter than radius R, so it steers toward a point a little way ahead (pure pursuit)
function pursue(pts,h0,R,La){const g=makeRoute(pts),E=pts[pts.length-1],ds=1.5;let x=pts[0][0],y=pts[0][1],h=h0,s=0,turned=0;const out=[[x,y]];
 for(let i=0;i<4000;i++){let best=s,bd=1e18;for(let q=s;q<=Math.min(g.tot,s+12);q+=.5){const p=routeAt(g,q),dd=(p.x-x)**2+(p.y-y)**2;if(dd<bd){bd=dd;best=q}}s=best;
  // stop once the guide is (nearly) used up, or if the car has already turned more than ~300 degrees: the smooth curve into the bay takes over from wherever it is,
  // so the car can never get stuck circling a point it can't reach (that was the 'spinning in circles' bug)
  if(Math.hypot(E[0]-x,E[1]-y)<2.5||s>=g.tot-4||turned>Math.PI*1.65)break;
  // aim at a point far enough ahead that it is outside the tightest circle the car can turn, otherwise it orbits it forever
  let q=Math.min(g.tot,s+La),T=routeAt(g,q),Ld,al;
  for(;;){Ld=Math.max(3,Math.hypot(T.x-x,T.y-y));al=Math.atan2(T.y-y,T.x-x)-h;al=wrapA(al);if(Ld>=2*R*Math.abs(Math.sin(al))+1||q>=g.tot)break;q=Math.min(g.tot,q+4);T=routeAt(g,q)}
  const k=Math.max(-1/R,Math.min(1/R,2*Math.sin(al)/Ld));h+=k*ds;turned+=Math.abs(k*ds);x+=Math.cos(h)*ds;y+=Math.sin(h)*ds;out.push([x,y])}
 out.h=h;out.open=true;return out}
// direction of travel at distance d, averaged over a few pixels so it turns smoothly
function routeDir(rt,d){const a=routeAt(rt,Math.max(0,d-4)),b=routeAt(rt,Math.min(rt.tot,d+4));return Math.hypot(b.x-a.x,b.y-a.y)<.01?a.a:Math.atan2(b.y-a.y,b.x-a.x)}
function routeAt(rt,d){let lo=1,hi=rt.len.length-1;while(lo<hi){const m=(lo+hi)>>1;if(rt.len[m]<d)lo=m+1;else hi=m}const i=lo;const a=rt.pts[i-1],b=rt.pts[i],seg=rt.len[i]-rt.len[i-1]||1,t=clamp((d-rt.len[i-1])/seg,0,1);return{x:lerp(a[0],b[0],t),y:lerp(a[1],b[1],t),a:Math.atan2(b[1]-a[1],b[0]-a[0])}}
// Dubins paths: the shortest drive between two poses for a car that can't turn tighter than radius R
// (turn, straight, turn, or three turns). Each candidate is traced step by step and checked against its end pose.
function dubinsAll(x0,y0,h0,x1,y1,h1,R){const M=v=>{v%=Math.PI*2;return v<0?v+Math.PI*2:v},dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy)/R,th=Math.atan2(dy,dx),a=M(h0-th),b=M(h1-th),sa=Math.sin(a),sb=Math.sin(b),ca=Math.cos(a),cb=Math.cos(b),cab=Math.cos(a-b),out=[];
 const add=(w,t,p,q)=>{if([t,p,q].some(v=>!isFinite(v)))return;out.push({w,s:[t,p,q]})};
 let tmp=2+d*d-2*cab+2*d*(sa-sb);if(tmp>=0){const p=Math.sqrt(tmp),at=Math.atan2(cb-ca,d+sa-sb);add('LSL',M(-a+at),p,M(b-at))}
 tmp=2+d*d-2*cab+2*d*(sb-sa);if(tmp>=0){const p=Math.sqrt(tmp),at=Math.atan2(ca-cb,d-sa+sb);add('RSR',M(a-at),p,M(-b+at))}
 tmp=-2+d*d+2*cab+2*d*(sa+sb);if(tmp>=0){const p=Math.sqrt(tmp),at=Math.atan2(-ca-cb,d+sa+sb)-Math.atan2(-2,p);add('LSR',M(-a+at),p,M(-M(b)+at))}
 tmp=d*d-2+2*cab-2*d*(sa+sb);if(tmp>=0){const p=Math.sqrt(tmp),at=Math.atan2(ca+cb,d-sa-sb)-Math.atan2(2,p);add('RSL',M(a-at),p,M(b-at))}
 tmp=(6-d*d+2*cab+2*d*(sa-sb))/8;if(Math.abs(tmp)<=1){const p=M(Math.PI*2-Math.acos(tmp)),t=M(a-Math.atan2(ca-cb,d-sa+sb)+p/2);add('RLR',t,p,M(a-b-t+p))}
 tmp=(6-d*d+2*cab+2*d*(sb-sa))/8;if(Math.abs(tmp)<=1){const p=M(Math.PI*2-Math.acos(tmp)),t=M(-a-Math.atan2(ca-cb,d+sa-sb)+p/2);add('LRL',t,p,M(M(b)-a-t+p))}
 const res=[];for(const c of out){const pts=[[x0,y0]];let x=x0,y=y0,h=h0;const ds=.5;
  for(let i=0;i<3;i++){const ty=c.w[i],L=c.s[i]*R,k=ty==='L'?1/R:ty==='R'?-1/R:0,n=Math.ceil(L/ds);for(let j=0;j<n;j++){const st=L/n;h+=k*st/2;x+=Math.cos(h)*st;y+=Math.sin(h)*st;h+=k*st/2;if(j%3===2||j===n-1)pts.push([x,y])}}
  if(Math.hypot(x-x1,y-y1)<2.5){pts.push([x1,y1]);res.push({w:c.w,len:(c.s[0]+c.s[1]+c.s[2])*R,turn:c.s[0]+c.s[2]+(c.w[1]==='S'?0:c.s[1]),pts})}}
 return res.sort((p,q)=>p.len-q.len)}
