'use strict';
// Character Requests: district character rotation, frontier anchoring (no
// retroactive backlog), task validity against the actual board, part
// tracking, missed-part replay/next-level completion, claim-once sticker
// reward anti-farm, merge safety (cursor sequence + unions), local
// telemetry, What's New v3.9.
const fs = require('fs');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

function loadGame() {
  const noop = () => {};
  const ctxP = new Proxy({}, {
    get: (t, k) => k === 'measureText' ? (() => ({width: 100})) : (k in t ? t[k] : noop),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const els = {};
  const el = id => ({
    id, style: {}, classList: {add: noop, remove: noop, toggle: noop},
    setAttribute: noop, offsetWidth: 1, addEventListener: noop,
    querySelector: () => ({focus: noop}), hidden: true, textContent: '',
    innerHTML: '', dataset: {}, getContext: () => ctxP, toDataURL: () => 'data:',
    width: 0, height: 0,
  });
  global.document = {
    getElementById: id => els[id] || (els[id] = el(id)),
    createElement: () => el('c'), addEventListener: noop, hidden: false,
    body: {appendChild: noop},
  };
  global.window = global;
  global.matchMedia = () => ({matches: false});
  global.localStorage = {getItem: () => null, setItem: noop};
  global.innerWidth = 412; global.innerHeight = 915; global.devicePixelRatio = 2.6;
  global.addEventListener = noop; global.requestAnimationFrame = noop;
  global.performance = {now: () => 0};
  Object.defineProperty(global, 'navigator', {value: {}, configurable: true});
  global.setTimeout = () => 0; global.clearTimeout = noop;
  eval(fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8'));
  return window.__p2;
}
const G = loadGame();
const S = G.save;
const freshReq = () => { S.req = {parts: {}, done: {}, seen: {}, cur: null, seq: 0}; };

// --- character rotation aligned to districts ---
const rotation = [[41, 'Ana', 'market'], [47, 'Theo', 'signal'], [51, 'Maya', 'ferry'],
  [57, 'Bram', 'terminus'], [61, 'Ana', 'market'], [67, 'Theo', 'signal'],
  [71, 'Maya', 'ferry'], [77, 'Bram', 'terminus']];
for (const [start, name, family] of rotation) {
  const r = G.requestFor(start);
  ok(r.char.name === name && r.family === family && r.start === start && r.end === start + 1,
    `request ${start}-${start + 1}: ${name} (${family}) at the bus stop`);
}
ok(G.requestFor(41).stickerName !== G.requestFor(43).stickerName,
  'consecutive requests earn different stickers');
ok(G.charAvatarSvg(G.REQ_CHARS.market).includes('<svg') &&
   G.charAvatarSvg(G.REQ_CHARS.ferry).includes('Maya'),
  'vector avatars render per character, no raster assets');

// --- frontier anchoring: no retroactive missed requests ---
S.max = 29; freshReq();
ok(G.ensureRequest().start === 41, 'before level 41 the first request waits at 41-42');
S.max = 57; freshReq();
const anchored = G.ensureRequest();
ok(anchored.start === 57 && anchored.part === 1 && anchored.progress === 0,
  'existing player at 57 starts at their frontier pair, no 41-56 backlog');
S.max = 58; freshReq();
ok(G.ensureRequest().start === 57, 'frontier mid-pair anchors to that pair start');

// --- task validity against actual boards, levels 41-80 ---
let valid = 0, checked = 0;
for (let start = 41; start <= 79; start += 2) {
  for (const part of [1, 2]) {
    const board = G.genLevel(start + part - 1);
    const task = G.requestTaskFor(G.requestFor(start), part, board);
    checked++;
    const riders = board.queue.filter(q => q.c === task.color).length;
    const vehicles = board.buses.filter(b => b.color === task.color).length;
    const good = task && task.color !== 10 && task.deadline >= 3 &&
      task.deadline <= board.buses.length &&
      (task.kind === 'riders'
        ? riders >= task.target && task.target <= 8
        : vehicles >= 1);
    if (good) valid++;
    else console.log(`  invalid task start ${start} part ${part}: ${JSON.stringify(task)} riders=${riders} vehicles=${vehicles}`);
  }
}
ok(valid === checked, `all ${checked} sampled part tasks name a color/target/deadline present on the board`);

// --- solver sample: a proven clear sends the part-2 color in time ---
for (const n of [41, 51, 61, 71]) {
  S.max = n; freshReq();
  G.startLevel(n);
  S.req.cur = {start: G.ensureRequest().start, part: 2};
  G.startLevel(n + 1);
  const task = G.reqRun.task;
  const hint = G.solveReliefHint(null, {limit: 250000, ms: 5000});
  let pos = -1;
  if (hint.sequence) hint.sequence.forEach((a, i) => {
    const b = G.buses[a.id];
    if (b && b.color === task.color && pos < 0)
      pos = hint.sequence.slice(0, i + 1).filter(x => !x.flip).length;
  });
  ok(hint.status === 'safe' && pos > 0 && pos <= task.deadline,
    `level ${n + 1} solver clear sends ${task.colorName} on send ${pos} (deadline ${task.deadline})`);
}

// --- part 1 complete, part 2 missed, finished on next level ---
S.max = 41; S.level = 41; freshReq(); S.loop = undefined;
G.startLevel(41);
ok(G.reqRun && G.reqRun.state.char.name === 'Ana' && G.reqRun.eligible,
  'level 41 starts Ana part 1 on the actual board');
ok(G.reqHudText().includes('Ana 0/2'), `HUD names character and progress (${G.reqHudText()})`);
G.reqRun.boarded = G.reqRun.task.target;
const part1 = G.awardRequest(41);
ok(part1.complete && S.req.parts[41] === 1 && S.req.cur.part === 2,
  'part 1 completes and advances the cursor to part 2');
ok(G.reqWinHtml(part1).includes('Request 1/2 done') &&
   G.reqWinHtml(part1).includes('Part 2 waits on Level 42'),
  'win sheet shows part 1 done and exact part 2 level');

G.startLevel(42);
G.reqRun.firstSend = G.reqRun.task.deadline + 1;
const missed = G.awardRequest(42);
ok(!missed.complete && S.req.cur.part === 2 && !S.req.done[41],
  'missed part 2 stays open, request does not advance or expire');
ok(G.reqWinHtml(missed).includes('still open') &&
   G.reqWinHtml(missed).includes('never expires'),
  'missed win sheet is patient, no guilt framing');

const coinsBefore = S.coins;
G.startLevel(43); // next eligible level finishes the missed part
ok(G.reqRun.eligible && G.reqRun.state.start === 41,
  'missed part is eligible on the next level played');
G.reqRun.firstSend = 1;
const doneAward = G.awardRequest(43);
ok(doneAward.complete && S.req.done[41] === 1 && S.coins > coinsBefore,
  'completion pays sticker reward coins once');
ok(G.reqWinHtml(doneAward).includes('sticker') &&
   G.reqWinHtml(doneAward).includes('waits at Level 43'),
  'completion win sheet shows sticker and next character level');
const coinsAfter = S.coins;
ok(G.awardRequest(43) === null && S.coins === coinsAfter,
  're-awarding a completed request pays nothing (anti-farm)');
ok(G.ensureRequest().start === 43 && G.ensureRequest().stickers === 1,
  'next request starts at the frontier pair with 1 sticker collected');

// --- replay of an earlier level cannot pre-complete a future request ---
S.max = 41; freshReq(); S.req.done = {41: 1}; S.req.parts = {41: 1, 42: 1};
const future = G.ensureRequest();
ok(future.start === 43, 'completed frontier pair moves the request to 43-44');
G.startLevel(41);
ok(G.reqRun && !G.reqRun.eligible && G.awardRequest(41) === null,
  'replaying below the request start cannot complete it early');

// --- telemetry ---
const tel = S.loop && S.loop.requests;
ok(tel && tel.starts >= 1 && tel.part1 === 1 && tel.part2 === 1 &&
   tel.complete === 1 && tel.missed === 1 && tel.families.market.complete === 1,
  `local request telemetry counts start/parts/complete/missed (${JSON.stringify(tel)})`);

// --- merge safety: cursor sequence wins, unions survive ---
const a = {max: 45, coins: 10, req: {parts: {41: 1}, done: {}, seen: {41: 1}, cur: {start: 41, part: 2}, seq: 2}};
const b = {max: 45, coins: 20, req: {parts: {43: 1}, done: {43: 1}, seen: {43: 1}, cur: {start: 45, part: 1}, seq: 5}};
for (const m of [G.mergeSave(a, b), G.mergeSave(b, a)]) {
  ok(m.req.cur.start === 45 && m.req.cur.part === 1 && m.req.seq === 5 &&
     m.req.parts[41] === 1 && m.req.parts[43] === 1 && m.req.done[43] === 1 &&
     m.req.seen[41] === 1 && m.req.seen[43] === 1 && m.coins === 20,
    'merge keeps later cursor, union of parts/stickers/seen, most coins');
}
const oldSave = {max: 57, coins: 99, won: {56: 1}};
const mergedOld = G.mergeSave(oldSave, {max: 41, coins: 1});
ok(mergedOld.max === 57 && mergedOld.coins === 99 && mergedOld.won[56] === 1,
  'pre-request save merges without losing progress');

// --- route card + What's New ---
S.max = 45; freshReq();
const card = G.reqCardHtml();
ok(card.includes('Ana needs a ride') && card.includes('Finish Ana’s ride') &&
   card.includes('🍞 Sticker') && card.includes('20 coins') &&
   !card.includes('never expires') && !card.includes('stickershelf'),
  'route request row shows character, ride line and the real sticker + coin reward (A2: quote/paragraph/shelf removed)');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'p_mech.js'), 'utf8');
const archive = fs.readFileSync(path.join(__dirname, '..', 'WHATS-NEW-ARCHIVE.md'), 'utf8');
ok(archive.includes('## v3.9 ') && archive.includes('Character Requests'),
  "What's New v3.9 entry archived");

console.log(fails ? `${fails} failed` : 'character requests all passed');
process.exit(fails ? 1 : 0);
