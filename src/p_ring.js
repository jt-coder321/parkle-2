function ringRoute(b,si,variant){
 
 const[cx0,cy0]=busCenter(b),cx=cx0+(b.jx||0),cy=cy0+(b.jy||0),{rx0,ry0,rx1,ry1}=L,a=hAng(b)+(b.jit||0),fx=Math.cos(a),fy=Math.sin(a);
 let t=1e9;if(fx>1e-6)t=Math.min(t,(rx1-cx)/fx);if(fx<-1e-6)t=Math.min(t,(rx0-cx)/fx);if(fy>1e-6)t=Math.min(t,(ry1-cy)/fy);if(fy<-1e-6)t=Math.min(t,(ry0-cy)/fy);
 t=Math.max(0,t);const E=[cx+fx*t,cy+fy*t],[sx,sy]=b.slot===si?parkCenter(b):slotCenter(si),ly=L.laneY,pts=[[cx,cy],E];
 const onTop=Math.abs(E[1]-ry0)<.6,onBot=Math.abs(E[1]-ry1)<.6;
 if(!onTop){const side=Math.abs(E[0]-rx0)<.6?rx0:Math.abs(E[0]-rx1)<.6?rx1:(E[0]-rx0<rx1-E[0]?rx0:rx1);if(onBot)pts.push([side,ry1]);pts.push([side,ry0])}
 const gp=pts.filter((p,i)=>i===0||Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])>.5);
 
 const head=gp.length>1?pursue(gp,a,variant?.radius??26,variant?.look??30):Object.assign([[cx,cy]],{h:a}),e=head[head.length-1],he=head.h;
 
 const bb=sy+SLOT_H/2+3,ok=c=>c.pts.every(([x,y])=>y>=sy-4&&y<=Math.max(e[1],ry0)+4&&x>=4&&x<=396&&(y>=bb||Math.abs(x-sx)<30));
 let pick=null;for(const R of[30,24,19,15,11]){const c=dubinsAll(e[0],e[1],he,sx,sy,PARK_A,R).filter(ok).sort((a,b)=>a.turn-b.turn||a.len-b.len)[0];if(!c)continue;if(c.turn<=Math.PI*1.25){pick=c;break}if(!pick||c.turn<pick.turn)pick=c}
 if(pick)return makeRoute(head.concat(pick.pts.slice(1)));
 const c=dubinsAll(e[0],e[1],he,sx,sy,PARK_A,22)[0];if(c)return makeRoute(head.concat(c.pts.slice(1)));
 const fb=pursue(gp.concat([[gp[gp.length-1][0],ly],[sx,ly],[sx,sy]]),a,variant?.radius??26,variant?.look??30);fb.push([sx,sy]);return makeRoute(fb);
}

function routeHits(b,si){const rt=ringRoute(b,si),[bl,bw]=boardSize(b),hits=new Set();let worst=0;
 const obs=[];for(const o of buses){if(o===b||o.st!=='lot')continue;const[x,y]=busCenter(o),[l,w]=typeof vehDrawSize==='function'?vehDrawSize(o,...boardSize(o)):boardSize(o);obs.push({k:'veh'+o.id,x:x+(o.jx||0),y:y+(o.jy||0),a:hAng(o)+(o.jit||0),hl:l/2,hw:w/2})}
 for(const g of gars){const u=L.u;obs.push({k:'gar'+g.id,x:gpx(g.x+g.w/2),y:gpy(g.y+g.h/2),a:0,hl:g.w*u/2,hw:g.h*u/2})}
 for(const br of bars){if(br.open)continue;const u=L.u,xs=br.cells.map(c=>c[0]),ys=br.cells.map(c=>c[1]),x0=Math.min(...xs),x1=Math.max(...xs)+1,y0=Math.min(...ys),y1=Math.max(...ys)+1;const[a0,b0,a1,b1]=cellBox(x0,y0,x1,y1);obs.push({k:'bar'+br.id,x:(a0+a1)/2,y:(b0+b1)/2,a:0,hl:(a1-a0)/2,hw:(b1-b0)/2})}
 if(belt&&L.beltTop>=0&&!b.belt){const u=L.u;obs.push({k:'belt',x:(L.gx+gpx(lv.cols))/2,y:gpy(L.beltTop)+2.6*u,a:0,hl:(gpx(lv.cols)-L.gx)/2,hw:2.6*u})}
 const pen=(o,px,py,r)=>{const dx=px-o.x,dy=py-o.y,c=Math.cos(o.a),s=Math.sin(o.a),lx=Math.abs(dx*c+dy*s)-o.hl,ly=Math.abs(-dx*s+dy*c)-o.hw;const d=Math.hypot(Math.max(lx,0),Math.max(ly,0))+Math.min(Math.max(lx,ly),0);return r-d};
 for(let d=bl*.6;d<rt.tot;d+=3){const p=routeAt(rt,d),h=routeDir(rt,d),c=Math.cos(h),s=Math.sin(h),r=bw*.45;
  for(const k of[-.3,0,.3]){const px=p.x+c*bl*k,py=p.y+s*bl*k;for(const o of obs){const v=pen(o,px,py,r);if(v>1.5){hits.add(o.k);worst=Math.max(worst,v)}}}}
 return{hits:[...hits],worst}}


// Extra clearance is used only to accept a previously rejected ordinary car
// when the *whole* actual trip is clear. Do not change the generator's lane
// rules or replace a known legal move. Sample the full-sized drawn rectangle
// at <=1.5 logical pixels with a one-pixel margin for travel between samples.
function visualRouteClear(b,plan,obstacles,route){
 const A=visualCarBox(b),car={...b,slot:plan.slot};delete car.slot2;
 const rt=route||ringRoute(car,plan.slot),obs=obstacles||visualLotObstacles(b);
 if(!rt||rt.pts.length<2||!Number.isFinite(rt.tot)||rt.tot<=0)return false;
 for(let d=0;;d=Math.min(rt.tot,d+1.5)){
  const p=routeAt(rt,d),a=d===0?A.a:routeDir(rt,d),q={c:[p.x,p.y],a,hl:A.hl+1,hw:A.hw+1};
  if(p.x<4||p.x>396||p.y<L.slotY-4||p.y>L.boardBot+3||obs.some(o=>obbHit(q,o.box)))return false;
  if(d===rt.tot)break
 }
 return true
}

// If the standard pursuit turns a little too early (or late), an ordinary
// top-exiting car can continue straight to the road before its bay turn.
// Only use a completely checked alternative, never a teleport or a
// sideways translation. The exact chosen route is passed to sendOff.
function visibleDepartureRoute(b,plan,obstacles){
 const A=visualCarBox(b),car={...b,slot:plan.slot};delete car.slot2;
 const normal=ringRoute(car,plan.slot);
 if(visualRouteClear(b,plan,obstacles,normal))return normal;
 // Keep following the same perimeter road, but try tighter turns instead of
 // cutting into another car. This works for all four exit directions.
 for(const [radius,look]of[[22,24],[19,20],[15,17],[12,14],[9,11]]){
  const rt=ringRoute(car,plan.slot,{radius,look});if(visualRouteClear(b,plan,obstacles,rt))return rt
 }
 const [x,y]=A.c,fx=Math.cos(A.a),fy=Math.sin(A.a),{rx0,rx1,ry0}=L;
 if(fy>=-1e-6)return null;
 const top=(ry0-y)/fy,side=fx>1e-6?(rx1-x)/fx:fx<-1e-6?(rx0-x)/fx:Infinity;
 if(top<0||top>side)return null;
 const [sx,sy]=slotCenter(plan.slot);
 for(const extra of[0,5,10,15,20]){
  const d=top+extra,ex=x+fx*d,ey=y+fy*d;
  for(const R of[30,24,19,15,11]){
   const candidates=dubinsAll(ex,ey,A.a,sx,sy,PARK_A,R).filter(c=>c.turn<=Math.PI*1.25&&c.pts.every(([px,py])=>py>=sy-4&&py<=Math.max(ey,ry0)+4&&px>=4&&px<=396&&(py>=sy+SLOT_H/2+3||Math.abs(px-sx)<30))).sort((a,c)=>a.turn-c.turn||a.len-c.len);
   for(const c of candidates){
    const rt=makeRoute([[x,y],...c.pts]);
    if(visualRouteClear(b,plan,obstacles,rt))return rt
   }
  }
 }
 return null
}
