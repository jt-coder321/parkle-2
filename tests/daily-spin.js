'use strict';
// Daily spin redesign (v5.11): glossy wheel, chasing bulbs, pegs,
// radial coin labels, pointer flick + settle, confetti/coin burst,
// JACKPOT on 15. Prizes, colors, one-free-spin rule and
// credit-at-tap must stay exactly as before.
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const g2 = src('p_game2.js'), head = src('p_head.html');

// Rules unchanged: same prizes/colors, one free spin a day, coins
// credited at tap before the animation runs.
ok(/const PRIZES=\[\{t:'2',c:2\},\{t:'5',c:5\},\{t:'2',c:2\},\{t:'5',c:5\},\{t:'10',c:10\},\{t:'5',c:5\},\{t:'2',c:2\},\{t:'15',c:15\}\];/.test(g2), 'prizes unchanged 2/5/2/5/10/5/2/15');
ok(/const PCOL=\['#ff6f4f','#2aa6ff','#3fd94b','#9d52ff','#ffb321','#ff47b6','#16bfae','#ff3b4f'\];/.test(g2), 'segment colors unchanged');
ok(/spinReady=\(\)=>save\.spin!==dayKey\(\)/.test(g2), 'one free spin a day rule unchanged');
ok(/function spinNextText\(\)\{const now=new Date\(\),mid=new Date\(now\.getFullYear\(\),now\.getMonth\(\),now\.getDate\(\)\+1\);return 'Next spin at midnight, in '\+fmtLeft\(mid-now\)\}/.test(g2), 'next spin shows midnight countdown');
ok(/pr\?'Free today':spinNextText\(\)/.test(g2) && !/Come back tomorrow/.test(g2), 'rewards row uses next-spin time, not come back tomorrow');
ok(/save\.spin=dayKey\(\);save\.coins\+=p\.c;persist\(\);/.test(g2), 'coins credited at tap, persisted');
const spinSrc = g2.slice(g2.indexOf('function spinMenu'), g2.indexOf('/*@SHOP@*/'));
ok((spinSrc.match(/save\.\w+/g) || []).join(',') === 'save.spin,save.coins', 'spin touches no other save field');

// Wheel art: separators, radial labels, pegs, bulbs, hub, stand.
ok(/#fff \$\{\(i\+1\)\*seg-1\.6\}deg/.test(g2), 'white separators between segments');
ok(/class="wlab" style="--a:/.test(g2) && /rotate\(var\(--a\)\) translateY\(calc\(var\(--ws\)\*-\.335\)\) rotate\(90deg\)/.test(head), 'coin + number labels oriented radially');
ok(/p\.c===15\?'<span class="jstar">★<\/span>'/.test(g2), 'jackpot segment carries a star');
ok(/class="peg" style="--a:/.test(g2) && /\.wheel \.peg\{/.test(head), 'pegs on every divider');
ok(/Array\.from\(\{length:16\}/.test(g2) && /@keyframes bulbchase/.test(head), '16 chasing marquee bulbs');
ok(/\.wheel\.spinning \.bulb\{animation-duration:\.36s/.test(head), 'bulbs chase faster while spinning');
ok(/class="stand"/.test(g2) && /\.wheel \.stand\{/.test(head), 'blue carnival stand');
ok(/class="hub">★</.test(g2), 'star hub');
ok(/--ws:min\(292px,calc\(100vw - 92px\)\)/.test(head), 'wheel fits phone width, no horizontal scroll');

// Animation: 4s ease-out 6 turns, pointer flicks past pegs, settle bounce.
ok(/const rot=360\*6\+/.test(g2), 'six full turns');
ok(/DUR=4000/.test(g2) && /1-Math\.pow\(1-u,5\)/.test(g2), 'smooth 4 second ease-out');
ok(/Math\.sin\(cur\*Math\.PI\/22\.5\)\*10/.test(g2), 'pointer flicks as pegs pass');
ok(/ptr\.classList\.add\('settle'\)/.test(g2) && /@keyframes ptrsettle/.test(head), 'pointer settle bounce on landing');
ok(/\.big\.spinbtn:active\{transform:translateY\(4px\) scale\(\.97\)\}/.test(head), 'button press squash');

// Win moment: confetti + coin burst, JACKPOT pop, green +N Nice button.
ok(/c\.className='sconf'/.test(g2) && /@keyframes sconffall/.test(head), 'confetti burst on win');
ok(/c\.className='coin scoin'/.test(g2) && /@keyframes scoinburst/.test(head), 'coin burst on win');
ok(/j\.textContent='JACKPOT!'/.test(g2) && /@keyframes jackpop/.test(head), 'JACKPOT pop on the 15');
ok(/btn\.innerHTML=`<span class="coin"><\/span>\+\$\{p\.c\} Nice!`;btn\.disabled=false;btn\.dataset\.a='back'/.test(g2), 'primary flips to +N Nice! in same slot');
ok(/\.big\.spinwin\{background:linear-gradient\(#57c94b,#2e9e3f\)/.test(head), 'win button is green');
ok(/btn\.dataset\.a='back'/.test(g2) && /if\(a==='back'\)\{rewardsMenu\(\);return\}/.test(g2), 'Nice button returns to rewards');

// Reduced motion: instant result, no confetti/bulb chase.
ok(/if\(reduced\|\|!d\)\{if\(d\)d\.style\.transform=/.test(g2), 'reduced motion lands instantly');
ok(/prefers-reduced-motion:reduce\)\{\.wheel \.bulb/.test(head) && /\.wheel \.sconf,\.wheel \.scoin\{display:none\}/.test(head), 'reduced motion calms wheel');

console.log(fails ? fails + ' failed' : 'daily-spin all passed');
process.exit(fails ? 1 : 0);
