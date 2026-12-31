// Victory designs rotate as a shuffle-bag: 12 designs (10 original + Houston +
// California, both art-embedded at build time), each exactly once per cycle of
// 12 wins, order shuffled inside the cycle. Equal odds, even rotation, no
// starvation. The bag persists in its own localStorage key and resumes across
// sessions. Phrases are unchanged: 10, random, never repeat last.
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync('src/p_game2.js', 'utf8');
const start = src.indexOf('const WIN_BG='), end = src.indexOf('function win()');
if (start < 0 || end < 0) throw new Error('win design code not found');
const region = src.slice(start, end);
if (region.includes('win-houston')) throw new Error('sibling win-houston fetch still present in source');
if (region.includes('fetch(')) throw new Error('victory design code must not fetch anything');

function makeCtx(lsStore, ssStore) {
  const ctx = {
    Math,
    sessionStorage: { getItem: k => (k in ssStore ? ssStore[k] : null), setItem: (k, v) => { ssStore[k] = String(v) } },
    localStorage: { getItem: k => (k in lsStore ? lsStore[k] : null), setItem: (k, v) => { lsStore[k] = String(v) }, removeItem: k => { delete lsStore[k] } },
    PARKY: '<svg></svg>'
  };
  vm.createContext(ctx);
  vm.runInContext(region + ';this.WIN_PHRASES=WIN_PHRASES;this.WIN_DESIGNS=WIN_DESIGNS;this.pickWin=pickWin;this.WIN_BAG_KEY=WIN_BAG_KEY;', ctx);
  return ctx;
}

const N = 12;
const ls = {}, ss = {};
const ctx = makeCtx(ls, ss);
if (ctx.WIN_DESIGNS.length !== N) throw new Error('expected 12 designs, got ' + ctx.WIN_DESIGNS.length);
const keys = ctx.WIN_DESIGNS.map(d => d.k);
if (keys[10] !== 'houston' || keys[11] !== 'california') throw new Error('houston/california not built in at 10/11: ' + keys.join(','));
const EXPECTED_PHRASES = ['Victory!', 'Nailed it!', 'All aboard!', 'Champion!', 'Woohoo!', 'Perfect!', 'Cleared!', 'Superb!', 'Bravo!', 'Great job!'];
if (JSON.stringify(ctx.WIN_PHRASES) !== JSON.stringify(EXPECTED_PHRASES)) throw new Error('WIN_PHRASES changed');
if (ctx.WIN_BAG_KEY !== 'parkle2.winBag') throw new Error('bag must persist under its own key, got ' + ctx.WIN_BAG_KEY);

// First cycle from a cold start: every design exactly once, Houston and
// California included from the very first picks (no fetch involved anywhere).
const picks = [];
for (let i = 0; i < N * 10; i++) picks.push(ctx.pickWin().designIndex);
const firstCycle = picks.slice(0, N);
if (new Set(firstCycle).size !== N) throw new Error('first cycle is not a full permutation: ' + firstCycle.join(','));
if (!firstCycle.includes(10) || !firstCycle.includes(11)) throw new Error('houston/california missing from first cycle');

// 10 full cycles: exact equality of counts.
const counts = new Array(N).fill(0);
for (const d of picks) counts[d]++;
if (!counts.every(c => c === 10)) throw new Error('counts not exactly equal over 10 cycles: ' + counts.join(','));

// Gap bound: no design ever waits 2N picks or more; no back-to-back repeats.
const lastSeen = new Array(N).fill(-1);
let maxGap = 0;
picks.forEach((d, i) => {
  if (lastSeen[d] >= 0) maxGap = Math.max(maxGap, i - lastSeen[d]);
  if (i > 0 && picks[i - 1] === d) throw new Error('immediate repeat at pick ' + i);
  lastSeen[d] = i;
});
if (maxGap >= 2 * N) throw new Error('max gap ' + maxGap + ' >= ' + (2 * N));

// Phrase behavior preserved: valid picks, never repeat the previous phrase.
let prevP = -1;
for (let i = 0; i < 500; i++) {
  const w = ctx.pickWin();
  if (!EXPECTED_PHRASES.includes(w.phrase)) throw new Error('bad phrase');
  if (w.phraseIndex === prevP) throw new Error('phrase repeat at ' + i);
  prevP = w.phraseIndex;
}

// Persistence: 5 picks in one "session", then a fresh VM sharing only the
// localStorage store (a reload). The next 7 picks must be exactly the designs
// remaining in the persisted bag, completing one full cycle across the reload.
const ls2 = {}, ssA = {};
const ctxA = makeCtx(ls2, ssA);
const aPicks = [];
for (let i = 0; i < 5; i++) aPicks.push(ctxA.pickWin().designIndex);
const savedBag = JSON.parse(ls2['parkle2.winBag']);
if (!Array.isArray(savedBag) || savedBag.length !== N - 5) throw new Error('persisted bag wrong after 5 picks: ' + JSON.stringify(savedBag));
const ctxB = makeCtx(ls2, {});
const bPicks = [];
for (let i = 0; i < N - 5; i++) bPicks.push(ctxB.pickWin().designIndex);
if (JSON.stringify([...bPicks].sort((x, y) => x - y)) !== JSON.stringify([...savedBag].sort((x, y) => x - y)))
  throw new Error('resumed picks are not the persisted remainder: ' + bPicks.join(',') + ' vs bag ' + savedBag.join(','));
const across = [...aPicks, ...bPicks];
if (new Set(across).size !== N) throw new Error('cycle across reload is not a permutation');
// 13th pick (first of the next cycle) must not repeat the 12th.
const thirteenth = ctxB.pickWin().designIndex;
if (thirteenth === bPicks[bPicks.length - 1]) throw new Error('cycle boundary repeat after reload');

// Built file: WIN_BG is a real 12-entry array of embedded webp data URLs, the
// last two being the Houston and California art (quality-80 WebP re-encodes,
// 78,004 and 103,832 bytes decoded; the lossless originals were ~0.8/1.0 MB).
const built = fs.readFileSync('index.html', 'utf8');
const bgAt = built.indexOf('const WIN_BG=');
const bgArr = JSON.parse(built.slice(built.indexOf('[', bgAt), built.indexOf('];', bgAt) + 1));
if (bgArr.length !== N) throw new Error('built WIN_BG has ' + bgArr.length + ' entries');
for (let i = 0; i < N; i++) if (!bgArr[i].startsWith('data:image/webp;base64,')) throw new Error('WIN_BG[' + i + '] not an embedded webp data URL');
const decH = Buffer.from(bgArr[10].split(',')[1], 'base64'), decC = Buffer.from(bgArr[11].split(',')[1], 'base64');
const isWebp = b => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP';
if (!isWebp(decH) || !isWebp(decC) || decH.length < 50000 || decC.length < 50000) throw new Error('houston/california art missing or stub-sized in build');
if (built.includes('win-houston')) throw new Error('built file still references the sibling houston file');

console.log('designs', ctx.WIN_DESIGNS.length, keys.join(','));
console.log('counts over 10 cycles', counts.join(','), 'max gap', maxGap, '(bound < ' + (2 * N) + ')');
console.log('first cycle', firstCycle.join(','), 'includes houston+california');
console.log('reload resume PASS (bag key parkle2.winBag, remainder honored)');
console.log('phrases unchanged, no-repeat PASS');
console.log('victory rotation PASS');
