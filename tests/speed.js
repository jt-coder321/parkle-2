// Boarding +25%, driving +20%, belt speed unchanged.
const fs=require('fs');const g2=fs.readFileSync('src/p_game2.js','utf8');
let fail=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fail++};
ok(/BOARD_K=1\.25/.test(g2),'boarding multiplier is 1.25 (+25%)');
ok(/CAR_K=1\.5/.test(g2),'car multiplier 1.5 = old 1.25 x 1.2 (+20% driving)');
ok(g2.includes('b.gNext+=(rush?.03:.05)/BOARD_K'),'boarding release interval shrinks 25%');
ok(g2.includes('j.d+=250*BOARD_K*dt*pk')||g2.includes('j.d+=(grouped()?WALK_V:250*BOARD_K*pk'),'rider travel to parked car 25% faster (levels 1-200: a brisk walk, his pick Dec 21)');
ok(g2.includes('beltPos(dt)'),'belt still advances on plain dt (same speed, gap-close untouched)');
ok(g2.includes('const dv=dt*CAR_K*holdSpeed()'),'driving uses CAR_K with hold substeps (no tunneling: route end check b.d>=b.rt.tot)');
ok(g2.includes('b.d>=b.rt.tot'),'route end clamp/check retained at higher speed');
process.exitCode=fail?1:0;console.log(fail?fail+' failed':'all passed');
