'use strict';
// Daily spin (v5.11 art; Dec 28, 2026 rework approved by J after staging
// play-test): 12 segments, 100 jackpot 1-in-12 flanked by 2s, lows doubled,
// hold-to-spin (hold charges, release throws, prize = segment under the
// pointer at rest, credited at the stop). Two spins per local day with 12h cooldown;
// the staging-only SPIN_TEST gate must never appear in this source.
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const g2 = src('p_game2.js'), head = src('p_head.html');

// Rules per J's Dec 28 decision: new prizes/colors, two free spins per local day with a 12h cooldown,
// coins credited when the wheel stops, never at the press.
ok(/const PRIZES=\[\{t:'100',c:100\},\{t:'2',c:2\},\{t:'10',c:10\},\{t:'4',c:4\},\{t:'10',c:10\},\{t:'2',c:2\},\{t:'20',c:20\},\{t:'4',c:4\},\{t:'10',c:10\},\{t:'2',c:2\},\{t:'10',c:10\},\{t:'2',c:2\}\];/.test(g2), 'prizes are the Dec 28 layout: 100 jackpot 1-in-12, lows doubled');
ok(/const PCOL=\['#ff3b4f','#2aa6ff','#ffb321','#3fd94b','#9d52ff','#16bfae','#ff8a3d','#ff47b6','#ff6f4f','#00b8d9','#a06bff','#8bd450'\];/.test(g2), 'segment colors are the Dec 28 12-color set');
// Execute the actual eligibility functions with a deterministic clock.
const vm = require('node:vm');
const rules = g2.slice(g2.indexOf('const SPIN_GAP='), g2.indexOf('const giftReady='));
const noon = 12*3600*1000, save = {};
let now = 100000000, day = 'today';
const ctx = vm.createContext({save, dayKey: () => day, Date: {now: () => now}});
vm.runInContext(rules + '\nthis.ready=spinReady;this.used=spinUsed;this.gap=spinGapText;',ctx);
ok(ctx.ready() && ctx.used()===0, 'new day: two spins available');
Object.assign(save,{spin:day,spinN:1,spinAt:now});
ok(!ctx.ready() && ctx.used()===1 && ctx.gap().includes('12h'), 'first spin enforces 12-hour gap');
now += noon-1;ok(!ctx.ready(), 'one millisecond before gap: blocked');
now++;ok(ctx.ready(), 'exactly 12 hours: second spin ready');
save.spinN=2;now+=noon;ok(!ctx.ready(), 'third spin blocked even after gap');
day='tomorrow';ok(ctx.ready() && ctx.used()===0, 'local midnight resets daily count');
save.spin=day;delete save.spinN;save.spinAt=now;ok(ctx.used()===1&&!ctx.ready(),'legacy one-spin save counts as one');
ok(/function spinNextText\(\).*Next spin at midnight/.test(g2), 'next spin shows midnight countdown');
ok(g2.includes("su>=2?spinNextText():spinGapText()"), 'Rewards distinguishes cooldown from next day');
ok(/const finish=\(\)=>[\s\S]*?save\.spinN=\(\+save\.spinN\|\|0\)\+1;save\.spinAt=Date.now\(\);\s*save\.coins\+=p\.c;persist\(\)/.test(g2), 'stop increments count, timestamp and pays coins');
ok(/const pa=\(\(\(-ang\)%360\)\+360\)%360,p=PRIZES\[Math\.floor\(pa\/seg\)%n\]/.test(g2) && !/const i=Math\.floor\(Math\.random\(\)\*n\),p=PRIZES\[i\]/.test(g2), 'prize is the segment under the pointer at rest, never pre-picked');
ok(!/SPIN_TEST|spinGate|test-build/.test(g2), 'no staging test gate in production source');
const spinSrc = g2.slice(g2.indexOf('function spinMenu'), g2.indexOf('/*@SHOP@*/'));
ok([...new Set(spinSrc.match(/save\.\w+/g) || [])].sort().join(',') === 'save.coins,save.spin,save.spinAt,save.spinN', 'spin touches no other save field');

// Wheel art: separators, radial labels, pegs, bulbs, hub, stand.
ok(/#fff \$\{\(i\+1\)\*seg-1\.6\}deg/.test(g2), 'white separators between segments');
ok(/class="wlab\$\{p\.c===100\?' jlab':''\}" style="--a:/.test(g2) && /rotate\(var\(--a\)\) translateY\(calc\(var\(--ws\)\*-\.335\)\) rotate\(90deg\)/.test(head), 'coin + number labels oriented radially');
ok(/wheel\$\{n>8\?' dense':''\}/.test(g2) && /\.wheel\.dense \.wlab\{/.test(head) && /\.wheel \.wlab\.jlab\{color:#ffdf5e\}/.test(head), 'dense label rules and gold jackpot label on the 12-segment wheel');
ok(/p\.c===100\?'<span class="jstar">★<\/span>'/.test(g2), 'jackpot segment carries a star');
ok(/class="peg" style="--a:/.test(g2) && /\.wheel \.peg\{/.test(head), 'pegs on every divider');
ok(/const bulbs=PRIZES\.map\(\(_,i\)=>`<span class="bulb" style="--a:\$\{i\*seg\+seg\/2\}deg;--i:\$\{i\}"><\/span>`\)\.join\(''\)/.test(g2) && /@keyframes bulbchase/.test(head), 'one chasing marquee bulb centered on each segment');
ok(/\.wheel\.spinning \.bulb\{animation-duration:\.36s/.test(head), 'bulbs chase faster while spinning');
ok(/class="stand"/.test(g2) && /\.wheel \.stand\{/.test(head), 'blue carnival stand');
ok(/class="hub">★</.test(g2), 'star hub');
ok(/--ws:min\(292px,calc\(100vw - 92px\)\)/.test(head), 'wheel fits phone width, no horizontal scroll');

// Hold-to-spin physics: hold charges, release throws, friction coast.
ok(/chargeMs:2000/.test(g2) && /minPower:0\.45/.test(g2) && /maxVel:1900/.test(g2) && /holdVel:380/.test(g2) && /decel:640/.test(g2) && /decelVar:0\.3/.test(g2), 'SPIN_TUNE matches the current hold/release tuning');
ok(/charge=Math\.min\(1,\(t-holdStart\)\/SPIN_TUNE\.chargeMs\)/.test(g2) && /vel=SPIN_TUNE\.maxVel\*power/.test(g2), 'hold charges, release throws at charged power');
ok(/dec=SPIN_TUNE\.decel\*\(1\+\(Math\.random\(\)\*2-1\)\*SPIN_TUNE\.decelVar\)/.test(g2) && /SPIN_TUNE\.minPower\+\(1-SPIN_TUNE\.minPower\)\*charge/.test(g2), 'coast decel randomized per spin; quick tap still throws at min power');
ok(/releaseHold\(0\.55\)/.test(g2), 'plain click throws at a fixed 55% power');
ok(/Math\.sin\(ang\*Math\.PI\/\(seg\/2\)\)\*10/.test(g2), 'pointer flicks as pegs pass');
ok(/ptr\.classList\.add\('settle'\)/.test(g2) && /@keyframes ptrsettle/.test(head), 'pointer settle bounce on landing');
ok(/\.big\.spinbtn:active\{transform:translateY\(4px\) scale\(\.97\)\}/.test(head), 'button press squash');

// Win moment: confetti + coin burst, JACKPOT pop, green +N Nice button.
ok(/c\.className='sconf'/.test(g2) && /@keyframes sconffall/.test(head), 'confetti burst on win');
ok(/c\.className='coin scoin'/.test(g2) && /@keyframes scoinburst/.test(head), 'coin burst on win');
ok(/if\(p\.c===100\)\{const j=document\.createElement\('div'\);j\.className='jack';j\.textContent='JACKPOT!'/.test(g2) && /@keyframes jackpop/.test(head), 'JACKPOT pop on the 100');
ok(/btn\.innerHTML=`<span class="coin"><\/span>\+\$\{p\.c\} Nice!`;btn\.disabled=false;btn\.dataset\.a='back'/.test(g2), 'primary flips to +N Nice! in same slot');
ok(/\.big\.spinwin\{background:linear-gradient\(#57c94b,#2e9e3f\)/.test(head), 'win button is green');
ok(/btn\.dataset\.a='back'/.test(g2) && /if\(a==='back'\)\{cancelAnimationFrame\(raf\);if\(spinReturn==='pause'\)pauseRewardsMenu\(\);else rewardsMenu\(\);return\}/.test(g2), 'Nice button returns to rewards');

// Reduced motion: instant result, no confetti/bulb chase.
ok(/if\(reduced\)\{const dt=1\/60;let g=0;while\(vel>0/.test(g2), 'reduced motion resolves the throw instantly');
ok(/prefers-reduced-motion:reduce\)\{\.wheel \.bulb/.test(head) && /\.wheel \.sconf,\.wheel \.scoin\{display:none\}/.test(head), 'reduced motion calms wheel');

console.log(fails ? fails + ' failed' : 'daily-spin all passed');
process.exit(fails ? 1 : 0);
