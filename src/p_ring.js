function ringRoute(b,si){
 // drive straight out along the arrow to the lot's edge and round the outside of the lot like a real car (pure pursuit),
 // then take the shortest smooth curve (a Dubins path) from there into the bay, lined up with its tilt
 // it leaves from where it is drawn, along its arrow (the arrow's small tilt is kept only where it tells the truth: settleJit)
 const[cx0,cy0]=busCenter(b),cx=cx0+(b.jx||0),cy=cy0+(b.jy||0),{rx0,ry0,rx1,ry1}=L,a=hAng(b)+(b.jit||0),fx=Math.cos(a),fy=Math.sin(a);
 let t=1e9;if(fx>1e-6)t=Math.min(t,(rx1-cx)/fx);if(fx<-1e-6)t=Math.min(t,(rx0-cx)/fx);if(fy>1e-6)t=Math.min(t,(ry1-cy)/fy);if(fy<-1e-6)t=Math.min(t,(ry0-cy)/fy);
 t=Math.max(0,t);const E=[cx+fx*t,cy+fy*t],[sx,sy]=b.slot===si?parkCenter(b):slotCenter(si),ly=L.laneY,pts=[[cx,cy],E];
 const onTop=Math.abs(E[1]-ry0)<.6,onBot=Math.abs(E[1]-ry1)<.6;
 if(!onTop){const side=Math.abs(E[0]-rx0)<.6?rx0:Math.abs(E[0]-rx1)<.6?rx1:(E[0]-rx0<rx1-E[0]?rx0:rx1);if(onBot)pts.push([side,ry1]);pts.push([side,ry0])}
 const gp=pts.filter((p,i)=>i===0||Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])>.5);
 // the curve into the bay starts from exactly where the car is and the way it is pointing, so the two pieces join without a kink
 const head=gp.length>1?pursue(gp,a,26,30):Object.assign([[cx,cy]],{h:a}),e=head[head.length-1],he=head.h;
 // a candidate may rise into the row of bays only in the target bay's own column, and must stay out of the lot and on screen
 const bb=sy+SLOT_H/2+3,ok=c=>c.pts.every(([x,y])=>y>=sy-4&&y<=Math.max(e[1],ry0)+4&&x>=4&&x<=396&&(y>=bb||Math.abs(x-sx)<30));
 // prefer a gentle curve; take a tighter one rather than loop round, and never a path that circles more than about once
 let pick=null;for(const R of[30,24,19,15,11]){const c=dubinsAll(e[0],e[1],he,sx,sy,PARK_A,R).filter(ok).sort((a,b)=>a.turn-b.turn||a.len-b.len)[0];if(!c)continue;if(c.turn<=Math.PI*1.25){pick=c;break}if(!pick||c.turn<pick.turn)pick=c}
 if(pick)return makeRoute(head.concat(pick.pts.slice(1)));
 const c=dubinsAll(e[0],e[1],he,sx,sy,PARK_A,22)[0];if(c)return makeRoute(head.concat(c.pts.slice(1)));
 const fb=pursue(gp.concat([[gp[gp.length-1][0],ly],[sx,ly],[sx,sy]]),a,26,30);fb.push([sx,sy]);return makeRoute(fb);
}

// test helper: how much of a vehicle's trip to a bay passes over other vehicles, garages, barriers or the belt
function routeHits(b,si){const rt=ringRoute(b,si),[bl,bw]=boardSize(b),hits=new Set();let worst=0;
 const obs=[];for(const o of buses){if(o===b||o.st!=='lot')continue;const[x,y]=busCenter(o),[l,w]=typeof vehDrawSize==='function'?vehDrawSize(o,...boardSize(o)):boardSize(o);obs.push({k:'veh'+o.id,x:x+(o.jx||0),y:y+(o.jy||0),a:hAng(o)+(o.jit||0),hl:l/2,hw:w/2})}
 for(const g of gars){const u=L.u;obs.push({k:'gar'+g.id,x:gpx(g.x+g.w/2),y:gpy(g.y+g.h/2),a:0,hl:g.w*u/2,hw:g.h*u/2})}
 for(const br of bars){if(br.open)continue;const u=L.u,xs=br.cells.map(c=>c[0]),ys=br.cells.map(c=>c[1]),x0=Math.min(...xs),x1=Math.max(...xs)+1,y0=Math.min(...ys),y1=Math.max(...ys)+1;const[a0,b0,a1,b1]=cellBox(x0,y0,x1,y1);obs.push({k:'bar'+br.id,x:(a0+a1)/2,y:(b0+b1)/2,a:0,hl:(a1-a0)/2,hw:(b1-b0)/2})}
 if(belt&&L.beltTop>=0&&!b.belt){const u=L.u;obs.push({k:'belt',x:(L.gx+gpx(lv.cols))/2,y:gpy(L.beltTop)+2.6*u,a:0,hl:(gpx(lv.cols)-L.gx)/2,hw:2.6*u})}
 const pen=(o,px,py,r)=>{const dx=px-o.x,dy=py-o.y,c=Math.cos(o.a),s=Math.sin(o.a),lx=Math.abs(dx*c+dy*s)-o.hl,ly=Math.abs(-dx*s+dy*c)-o.hw;const d=Math.hypot(Math.max(lx,0),Math.max(ly,0))+Math.min(Math.max(lx,ly),0);return r-d};
 for(let d=bl*.6;d<rt.tot;d+=3){const p=routeAt(rt,d),h=routeDir(rt,d),c=Math.cos(h),s=Math.sin(h),r=bw*.45;
  for(const k of[-.3,0,.3]){const px=p.x+c*bl*k,py=p.y+s*bl*k;for(const o of obs){const v=pen(o,px,py,r);if(v>1.5){hits.add(o.k);worst=Math.max(worst,v)}}}}
 return{hits:[...hits],worst}}
