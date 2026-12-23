'use strict';
// Victory words rule + hold ramp (Dec 19): win sheet labels 1-2 words tops,
// icons/numbers preferred, full detail tap-to-expand/aria only. Hold
// fast-forward ramps to a capped 4x and resets on release/win/fail/level.
const fs = require('fs'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const g1 = read('p_game1.js'), g2 = read('p_game2.js'), g3 = read('p_game3.js'), head = read('p_head.html');
const phrases = g2.match(/WIN_PHRASES=\[([^\]]+)\]/)[1].match(/'[^']+'/g).map(x => x.slice(1, -1));
ok(phrases.length === 10 && phrases.every(p => p.replace(/!/g, '').trim().split(/\s+/).length <= 2),
  'victory phrases 1-2 words tops: ' + phrases.join(' | '));
ok(!/class="progressw"/.test(g2) && /class="winchips"/.test(g2), 'win sheet is one chip row, no progress paragraph card');
ok(/id="windetail" hidden/.test(g2) && /a==='windetail'/.test(g2), 'full detail hidden until chip tap');
ok(/aria-label="'\+esc\(detail\)/.test(g2) && /data-detail=/.test(g2), 'chips carry full aria/detail text');
ok(/<b>Next \$\{next\.n\}<\/b>/.test(g2) && !/Next \$\{next\.n\} ·/.test(g2), 'next preview label is Next + number only, no role word');
ok(/\+10 🪙/.test(g2) && !/>Lift<\/button>/.test(g2), 'legacy choice is coins only, one word/icon');
ok(/\.winchips\{[^}]*flex-wrap:wrap/.test(head) && /\.winchip\{[^}]*min-height:46px/.test(head),
  'chips wrap, no horizontal scroll, tap target ok');
ok(/winwrap/.test(head) && /winpanel\{margin-top:auto/.test(head), 'artwork area above sheet preserved');
// hold ramp pure function
const fn = g2.match(/function holdSpeedFor[\s\S]*?\n/)[0];
const holdSpeedFor = eval('(' + fn.replace('function holdSpeedFor', 'function') + ')');
ok(holdSpeedFor(0) === 2 && holdSpeedFor(800) === 3 && holdSpeedFor(1600) === 4, 'ramp 2x -> 3x -> 4x');
ok(holdSpeedFor(60000) === 4, 'ramp capped at 4x');
ok(holdSpeedFor(60000, true) === 2, 'reduced-motion caps at 2x');
ok(holdSpeedFor(-1) === 1, 'not holding is 1x');
ok(/function resetHold\(\)/.test(g2) && /window\.addEventListener\('pointerup',resetHold\)/.test(g2) &&
   /window\.addEventListener\('blur',resetHold\)/.test(g2), 'release/blur resets hold');
ok(/function win\(\)\{resetHold\(\)/.test(g2) && /function lose\(\)\{resetHold\(\)/.test(g2) &&
   /function startLevel\(n,opt\)\{try\{resetHold\(\)\}/.test(g1), 'win/fail/level change resets hold');
ok(/steps=Math\.max\(1,Math\.ceil\(sp\)\)/.test(g2), 'update substeps at speed, no tunneling');
ok(/lvT\+=realDt/.test(g2), 'level clock stays real-time under fast-forward');
ok(/pill\('⏩ '\+Math\.floor\(holdSpeed\(\)\)\+'×'/.test(g3), 'indicator is icon + Nx only');
ok(/'Goal '\+o\.icon/.test(g2) && /'Task '\+char\.icon/.test(g2) &&
   /'Par '\+\(scenic/.test(g2) && /'🚌 '\+mom\.count/.test(g2) && /'Route 🗺️ '/.test(g2),
  'victory chips labels: Goal/Task/Par/Momentum/Route');
ok(/\.hchip:after,\.winchip:after\{content:'›'/.test(head), 'chips show tap affordance');
// One-screen victory (J, Dec 22): panel never scrolls, heading+coins one
// row, Next preview + Replay one row, detail overlays instead of pushing.
ok(/\.winpanel\{[^}]*overflow:hidden/.test(head) && !/\.winpanel\{[^}]*overflow-y:auto/.test(head),
  'victory panel overflow hidden, no vertical scroll');
ok(/class="winhead"/.test(g2) && /class="winnextrow"/.test(g2),
  'heading+coins one row, Next preview+Replay one row');
ok(/\.winchip\.objwin,\.winchip\.reqwin\{width:auto/.test(head),
  'Task/Goal chips shrink to content, not full-width rows');
ok(/\.winpanel \.windetail\{position:absolute/.test(head),
  'tap detail overlays, never adds panel height');
console.log(fails ? fails + ' failed' : 'victory-words all passed');
process.exit(fails ? 1 : 0);
