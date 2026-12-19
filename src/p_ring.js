function ringRoute(b,si){
 // drive straight out along the arrow to the lot's edge and round the outside of the lot like a real car (pure pursuit),
 // then take the shortest smooth curve (a Dubins path) from there into the bay, lined up with its tilt
 const[cx,cy]=busCenter(b),{rx0,ry0,rx1,ry1}=L,a=hAng(b),fx=Math.cos(a),fy=Math.sin(a);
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

