function ringRoute(b,si){
 // drive straight out along the arrow to the lot's edge, run up the side, then along the lane under the bays and turn up into the bay
 const[cx,cy]=busCenter(b),{rx0,ry0,rx1,ry1}=L,a=hAng(b),fx=Math.cos(a),fy=Math.sin(a);
 let t=1e9;if(fx>1e-6)t=Math.min(t,(rx1-cx)/fx);if(fx<-1e-6)t=Math.min(t,(rx0-cx)/fx);if(fy>1e-6)t=Math.min(t,(ry1-cy)/fy);if(fy<-1e-6)t=Math.min(t,(ry0-cy)/fy);
 t=Math.max(0,t);const E=[cx+fx*t,cy+fy*t],[sx,sy]=slotCenter(si),ly=L.laneY,pts=[[cx,cy],E];
 const onTop=Math.abs(E[1]-ry0)<.6,onBot=Math.abs(E[1]-ry1)<.6;
 if(!onTop){const side=Math.abs(E[0]-rx0)<.6?rx0:Math.abs(E[0]-rx1)<.6?rx1:(E[0]-rx0<rx1-E[0]?rx0:rx1);if(onBot)pts.push([side,ry1]);pts.push([side,ry0])}
 const last=pts[pts.length-1];pts.push([last[0],ly]);pts.push([sx,ly]);pts.push([sx,sy]);
 return makeRoute(smoothPts(roundPts(pts.filter((p,i)=>i===0||Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])>.5),52),2));
}
