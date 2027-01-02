'use strict';
// One test entrypoint for local development and CI.
//   node tests/run.js --quick    build drift + enforced suites + sampled levels
//   node tests/run.js --full     quick suites + all 1,000 levels
//   node tests/run.js --browser  build drift + phone browser smoke/visual
//   node tests/run.js --all      full levels + browser
//   node tests/run.js --list     enforced and manual/ad hoc classification
//   node tests/run.js --only=save-fuzz,shop
//   node tests/run.js --update-snapshots  update level + visual baselines
const {spawn} = require('child_process');
const path = require('path');

const root = path.resolve(__dirname, '..');
const tests = __dirname;
const node = process.execPath;

const SUITES = [
  {id: 'build-drift', name: 'Build drift', cmd: [node, ['tests/build-drift.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'browser', 'all']},
  {id: 'legacy-repair-privacy', name: 'No individualized recovery data in client source/assets', cmd: [node, ['tests/streak-restore.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'browser', 'all']},
  {id: 'savecompat', name: 'Save compatibility', cmd: [node, ['tests/savecompat.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'save-fuzz', name: 'Save fuzz/properties', cmd: [node, ['tests/save-fuzz.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'analytics', name: 'Difficulty analytics', cmd: [node, ['tests/analytics.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'analytics-ingest', name: 'Analytics upload (protected RPC, no loss, no duplicates, no sign-in)', cmd: [node, ['tests/analytics-ingest.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'analytics-eco', name: 'Analytics economy, privacy and recovery fixtures', cmd: [node, ['tests/analytics-eco.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'runner-gate', name: 'Regression runner failure propagation', cmd: [node, ['tests/runner-gate.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'home-polish-browser', name: 'Home, Settings and Rewards visual/interaction regression', cmd: [node, ['home-polish-browser.js']], cwd: tests, timeout: 120000, tiers: ['browser', 'all']},
  {id: 'exhaust-browser', name: 'Exhaust shop and particle browser smoke', cmd: [node, ['exhaust-browser.js']], cwd: tests, timeout: 120000, tiers: ['browser', 'all']},
  {id: 'vehicle-styles-browser', name: 'Vehicle styles pixels, previews, purchases and save reload', cmd: [node, ['vehicle-styles-browser.js']], cwd: tests, timeout: 120000, tiers: ['browser', 'all']},
  {id: 'attire-browser', name: 'Attire shop preview, purchase and phone readability', cmd: [node, ['attire-browser.js']], cwd: tests, timeout: 90000, tiers: ['browser', 'all']},
  {id: 'renderer-lifecycle', name: 'Three.js split-car material resource lifecycle', cmd: [node, ['tests/renderer-lifecycle.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'renderer-home-browser', name: 'Home render budget, shop animation and save safety', cmd: [node, ['renderer-home-browser.js']], cwd: tests, timeout: 120000, tiers: ['browser', 'all']},
  {id: 'artwork-cache', name: 'Bounded artwork cache (decode, fallback, eviction)', cmd: [node, ['tests/artwork-cache.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'arc-director', name: 'Arc Director/open loop', cmd: [node, ['tests/arc-director.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'district-momentum', name: 'District Route/Momentum', cmd: [node, ['tests/district-momentum.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'named-objectives', name: 'Named Objectives (assignment/tracking/solver)', cmd: [node, ['tests/named-objectives.js']], cwd: root, timeout: 300000, tiers: ['quick', 'full', 'all']},
  {id: 'relief-mastery', name: 'Relief + Mastery (offer/hint/par/best/merge)', cmd: [node, ['tests/relief-mastery.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'character-requests', name: 'Character Requests (rotation/parts/merge)', cmd: [node, ['tests/character-requests.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'district-juice', name: 'District Juice (dressing/landmark/chain)', cmd: [node, ['tests/district-juice.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'vehicle-styles', name: 'Vehicle styles catalog, paint bounds and matching markers', cmd: [node, ['tests/vehicle-styles.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'attire', name: 'Attire catalog, bounded 3D geometry and resource disposal', cmd: [node, ['tests/attire.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'shop', name: 'Shop/settings flow', cmd: [node, ['shop.js']], cwd: tests, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'flair-badges', name: 'Flair badges shop + name rule', cmd: [node, ['flair-badges.js']], cwd: tests, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'flair-colors', name: 'Flair name colors shop + Prism + set_color sync', cmd: [node, ['flair-colors.js']], cwd: tests, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'flair-borders', name: 'Rank borders', cmd: [node, ['flair-borders.js']], cwd: tests, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'flair-banners', name: 'Flair banners shop + Aurora + set_banner sync + board plates', cmd: [node, ['flair-banners.js']], cwd: tests, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'pull-booster', name: 'Pull replaces Sort (inventory conversion, tap a bay car)', cmd: [node, ['tests/pull-booster.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'backup', name: 'Backup/restore flow', cmd: [node, ['bak.js']], cwd: tests, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'frontier-play', name: 'Play opens frontier, update never stale home', cmd: [node, ['tests/frontier-play.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'name-prompt', name: 'Leaderboard name box (home only, never mid-level)', cmd: [node, ['tests/name-prompt.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'name-filter', name: 'Name profanity filter', cmd: [node, ['tests/name-filter.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'backup-prompt', name: 'Backup prompt (progress protection)', cmd: [node, ['tests/backup-prompt.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'leaderboard', name: 'Leaderboard submit', cmd: [node, ['sb.js', '412', '915']], cwd: tests, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'player-code', name: 'Player code finds your game, never lowers progress', cmd: [node, ['player-code.js', '412', '915']], cwd: tests, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'settings-scroll', name: 'Settings scroll', cmd: [node, ['tests/settings-scroll.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'victory', name: 'Victory rotation/art', cmd: [node, ['tests/victory.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'legacy-recovery-integrity', name: 'Legacy recovery (held read, durable merge, retry)', cmd: [node, ['tests/legacy-recovery-integrity.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'recovery', name: 'Recovery (stale/crash/stuck/defaults audit)', cmd: [node, ['tests/recovery.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'whatsnew-silent', name: 'Silent What\'s New (tap-to-open only)', cmd: [node, ['tests/whatsnew-silent.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'victory-words', name: 'Victory words + hold ramp', cmd: [node, ['tests/victory-words.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'hud-budget', name: 'HUD words budget (compact chips)', cmd: [node, ['tests/hud-budget.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'economy', name: 'Economy cut (coins/no free boosters)', cmd: [node, ['tests/economy.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'instructions', name: 'Instructions (splash once, no teaching)', cmd: [node, ['tests/instructions.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'level-browser', name: 'Level Browser + loading screen', cmd: [node, ['tests/level-browser.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'split-car', name: 'Split Car replaces belt (halves/boarding/census)', cmd: [node, ['tests/split-car.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'fill-priority', name: 'Fill priority (same color fills first-parked car, never splits)', cmd: [node, ['tests/fill-priority.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'breaker', name: 'No-progress breaker (238 sealed ring resolves; clean level never fires)', cmd: [node, ['tests/breaker.js']], cwd: root, timeout: 180000, tiers: ['quick', 'full', 'all']},
  {id: 'tinfix', name: 'Retired individualized grants preserve progress and economy', cmd: [node, ['tests/tinfix.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'route-fork', name: 'Route Fork destinations/merge', cmd: [node, ['tests/route-fork.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'install-metadata', name: 'Home-screen icon/install metadata', cmd: [node, ['tests/install-metadata.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'speed', name: 'Boarding/driving speed', cmd: [node, ['tests/speed.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'crowd-grouping', name: 'Crowd color grouping (visual only)', cmd: [node, ['tests/crowd-grouping.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'line-order', name: 'Riders keep their place (no passing, no walking backward, board at the opening)', cmd: [node, ['tests/line-order.js']], cwd: root, timeout: 300000, tiers: ['quick', 'full', 'all']},
  {id: 'first-pass', name: 'Riders board on their first pass by the opening', cmd: [node, ['tests/first-pass.js']], cwd: root, timeout: 300000, tiers: ['quick', 'full', 'all']},
  {id: 'first-pass-small', name: 'Short phone first-pass boarding (L285 split-car regression)', cmd: [node, ['tests/first-pass.js']], cwd: root, env: {W:'412', H:'760', LV:'285', SECS:'20'}, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'movement-clearance', name: 'Actual clearance and bounded blocked-car movement', cmd: [node, ['tests/movement-clearance.js']], cwd: root, timeout: 300000, tiers: ['quick', 'full', 'all']},
  {id: 'arrows', name: 'Arrows show the path each vehicle really drives', cmd: [node, ['tests/arrows.js']], cwd: root, timeout: 300000, tiers: ['quick', 'full', 'all']},
  {id: 'people-exit', name: 'People exit bottom gate (no flying)', cmd: [node, ['tests/people-exit.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'bonus-minigame', name: 'Coin bonus multiplier mini-game', cmd: [node, ['tests/bonus-minigame.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'replay-coins', name: 'Replays pay no coins and show no bonus', cmd: [node, ['tests/replay-coins.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'daily-spin', name: 'Daily spin redesign (wheel art/animation, prizes unchanged)', cmd: [node, ['tests/daily-spin.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'vehicle-capacity', name: 'Vehicle capacity designs (8/16/24/40 + limo 6)', cmd: [node, ['tests/vehicle-capacity.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'vehicle-arrows', name: 'Vehicle arrows 25% thinner', cmd: [node, ['tests/vehicle-arrows.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'haptics', name: 'Web haptics (patterns/wiring/toggle)', cmd: [node, ['tests/haptics.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'audit-fixes', name: 'Audit fixes (save merge/reserve-first/rescue/dead-end/hint)', cmd: [node, ['tests/audit-fixes.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'menu-redundancy', name: 'Menu redundancy (one back per screen, Rewards dock)', cmd: [node, ['tests/menu-redundancy.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'menu-buttons', name: 'Menu buttons (28 unique colors, no repeats)', cmd: [node, ['tests/menu-buttons.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'readability', name: 'Readability (symbols/contrast/locks)', cmd: [node, ['tests/readability.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'level-snapshots', name: 'Level snapshots', cmd: [node, ['tests/level-snapshots.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all'], snapshot: 'level'},
  {id: 'smoke-styles', name: 'Exhaust effects, motion, ownership and particle bounds', cmd: [node, ['tests/smoke-styles.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'car-lights', name: 'Car lights + tucked wheels (brake/reverse/DRL/hub)', cmd: [node, ['tests/car-lights.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'big-cars-gate', name: 'Consistent car size all levels', cmd: [node, ['tests/big-cars-gate.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'car-placement', name: 'Car placement fits full size (sampled densest)', cmd: [node, ['tests/car-placement.js']], cwd: root, timeout: 300000, tiers: ['full', 'all']},
  {id: 'position-immutability', name: 'Parked cars never move (pose immutable after departures, 1-500 x3 orders)', cmd: [node, ['tests/position-immutability.js']], cwd: root, timeout: 3600000, tiers: ['full', 'all']},
  {id: 'endless', name: 'Endless real game (Level 120/refill/escalation/save isolation)', cmd: [node, ['tests/endless.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'endless-escalation', name: 'Endless escalation (clear tiers/ramp/stall/no-floor/late-reservation/old-rules best)', cmd: [node, ['tests/endless-escalation.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'home-redesign', name: 'VP home redesign (gear/Market chip/Play/Endless live/dock)', cmd: [node, ['tests/home-redesign.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'polished-menus', name: 'Polished menus (one sheet system, pause trim, one name each)', cmd: [node, ['tests/polished-menus.js']], cwd: root, timeout: 60000, tiers: ['quick', 'full', 'all']},
  {id: 'held-arrival', name: 'Held wave arrivals pop in within 1.5 s (no invisible car blocks the lot)', cmd: [node, ['tests/held-arrival.js']], cwd: root, timeout: 300000, tiers: ['quick', 'full', 'all']},
  {id: 'rider-groups', name: 'No oversized must-ride-together rider groups in levels 501-1000', cmd: [node, ['tests/rider-groups.js']], cwd: root, timeout: 300000, tiers: ['quick', 'full', 'all']},
  {id: 'inbound-cars', name: 'Inbound wave cars leave no ghost cells and never pop in (levels 201-400)', cmd: [node, ['tests/inbound-cars.js']], cwd: root, timeout: 400000, tiers: ['quick', 'full', 'all']},
  {id: 'hidden-cars-chunk', name: 'Hidden cars: no invisible car blocks a way out, no pop-in (newest chunk, levels 301-400)', cmd: [node, ['tests/hidden-cars.js']], cwd: root, env: {A: '301', B: '400'}, timeout: 1800000, tiers: ['quick']},
  {id: 'hidden-cars', name: 'Hidden cars across every second-wave level (100-1000; outside the released range only reported)', cmd: [node, ['tests/hidden-cars.js']], cwd: root, timeout: 3600000, tiers: ['full', 'all']},
  {id: 'wave-arrival', name: 'Wave arrivals: slow cars, capped riders, back of line', cmd: [node, ['tests/wave-arrival.js']], cwd: root, timeout: 120000, tiers: ['quick', 'full', 'all']},
  {id: 'bus-lane', name: 'BUS LANE marking: fixed anchor all levels, layering, no blue pad', cmd: [node, ['tests/bus-lane.js']], cwd: root, timeout: 1200000, tiers: ['full', 'all']},
  {id: 'waves', name: 'Second wave: wave levels played to a win', cmd: [node, ['tests/waves.js']], cwd: root, env: {LV: '100,150,200,500,640,950'}, timeout: 900000, tiers: ['full']},
  {id: 'levels-quick', name: 'Levels 1-60 + every 10th', cmd: [node, ['tests/checkall.js']], cwd: root, env: {QUICK: '1'}, timeout: 900000, tiers: ['quick']},
  {id: 'levels-full', name: 'All 1,000 levels', cmd: [node, ['tests/checkall.js']], cwd: root, timeout: 3600000, tiers: ['full', 'all']},
  {id: 'beatability', name: 'Beatability 11-500 (solver win + random-tap floor 5%)', cmd: [node, ['tests/beatability.js']], cwd: root, env: {TRIALS: '200', OUT: '/tmp/parkle-beatability.json'}, timeout: 3600000, tiers: ['full', 'all']},
  {id: 'captcha-auth', name: 'CAPTCHA/Auth browser integration (synthetic provider and API)', cmd: [node, ['tests/captcha-auth.js']], cwd: root, timeout: 300000, tiers: ['browser', 'all']},
  {id: 'crash-recovery-browser', name: 'Automatic crash recovery and save safety (fault injection)', cmd: [node, ['tests/crash-recovery-browser.js']], cwd: root, timeout: 180000, tiers: ['browser', 'all']},
  {id: 'browser', name: 'Browser smoke/visual', cmd: [node, ['tests/browser.js']], cwd: root, timeout: 300000, tiers: ['browser', 'all'], snapshot: 'visual'},
];

// Existing exploratory/manual scripts. They are useful diagnostics, but several only log,
// generate images, need arguments, or duplicate enforced suites, so CI must not claim them.
const MANUAL = [
  ['backt.js', 'manual back-transition diagnostic'],
  ['drv.js', 'manual driving diagnostic'],
  ['icon2.js', 'icon image generator'],
  ['imp.js', 'manual save hand-over log; enforced by savecompat/save-fuzz'],
  ['lose4.js', 'manual lose-flow diagnostic'],
  ['lvt.js', 'manual level diagnostic'],
  ['music.js', 'manual music diagnostic'],
  ['plot.py', 'manual plotting helper'],
  ['prev3d.js', '3D preview image generator'],
  ['run2.js', 'bot diagnostic; enforced level proof is checkall'],
  ['run3.js', 'bot diagnostic; enforced level proof is checkall'],
  ['shot.js', 'screenshot generator'],
  ['shot2.js', 'screenshot generator'],
  ['slide.js', 'trace analysis helper'],
  ['smooth.js', 'manual smoothness diagnostic/screenshot'],
  ['solve.js', 'older solver diagnostic; enforced solver is checkall'],
  ['t3d.js', 'manual 3D diagnostic'],
  ['tframe.js', 'manual frame diagnostic'],
  ['trace.js', 'trace generator'],
  ['trans.js', 'manual transition diagnostic'],
  ['tstep.js', 'manual step diagnostic'],
  ['turn.js', 'manual turning diagnostic'],
  ['win.js', 'manual win diagnostic; browser bot enforces a real win'],
];

function parseArgs(argv) {
  const opts = {mode: 'quick', only: null, quickShard: null, updateSnapshots: false};
  for (const arg of argv) {
    if (arg === '--quick') opts.mode = 'quick';
    else if (arg === '--full') opts.mode = 'full';
    else if (arg === '--browser') opts.mode = 'browser';
    else if (arg === '--all') opts.mode = 'all';
    else if (arg === '--list') opts.mode = 'list';
    else if (arg === '--update-snapshots') opts.updateSnapshots = true;
    else if (arg.startsWith('--quick-shard=')) opts.quickShard = arg.slice(14);
    else if (arg.startsWith('--only=')) opts.only = arg.slice(7).split(',').filter(Boolean);
    else if (arg === '--help' || arg === '-h') opts.mode = 'help';
    else throw new Error(`unknown argument: ${arg}`);
  }
  if (opts.quickShard !== null && (!['core','arrows','hidden-cars','levels'].includes(opts.quickShard) || opts.mode !== 'quick' || opts.only || opts.updateSnapshots)) throw new Error('invalid quick shard or incompatible options');
  return opts;
}

function printList() {
  console.log('Enforced suites:');
  for (const suite of SUITES) {
    console.log(`  ${suite.id.padEnd(18)} ${suite.tiers.join(',').padEnd(22)} ${suite.name}`);
  }
  console.log('\nManual/ad hoc, not run by CI:');
  for (const [file, reason] of MANUAL) console.log(`  ${file.padEnd(18)} ${reason}`);
}

function runCommand(label, command, args, opts = {}) {
  return new Promise(resolve => {
    const started = Date.now();
    console.log(`\n=== ${label} ===`);
    const child = spawn(command, args, {
      cwd: opts.cwd || root,
      env: {...process.env, ...(opts.env || {})},
      stdio: 'inherit',
    });
    let timedOut = false;
    const timer = opts.timeout ? setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 5000).unref();
    }, opts.timeout) : null;
    child.on('error', err => {
      if (timer) clearTimeout(timer);
      console.error(`FAIL ${label}: ${err.message}`);
      resolve({label, ok: false, seconds: (Date.now() - started) / 1000});
    });
    child.on('close', code => {
      if (timer) clearTimeout(timer);
      const seconds = (Date.now() - started) / 1000;
      const ok = code === 0 && !timedOut;
      console.log(`${ok ? 'PASS' : 'FAIL'} ${label} (${seconds.toFixed(1)}s${timedOut ? ', timed out' : ''})`);
      resolve({label, ok, seconds});
    });
  });
}

(async () => {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); }
  catch (err) { console.error(err.message); process.exit(2); }

  if (opts.mode === 'help') {
    console.log('Usage: node tests/run.js [--quick|--full|--browser|--all|--list] [--only=id,id] [--quick-shard=core|arrows|hidden-cars|levels] [--update-snapshots]');
    return;
  }
  if (opts.mode === 'list') { printList(); return; }

  let selected = SUITES.filter(s => s.tiers.includes(opts.mode));
  if (opts.only) {
    const known = new Set(SUITES.map(s => s.id));
    const unknown = opts.only.filter(id => !known.has(id));
    if (unknown.length) {
      console.error(`unknown suite(s): ${unknown.join(', ')}`);
      process.exit(2);
    }
    selected = SUITES.filter(s => opts.only.includes(s.id));
    // Dependencies: game.js must be fresh for game-loading suites. Build drift is the
    // guard that committed outputs match src before the local build refreshes game.js.
    selected = SUITES.filter(s => ['build-drift','legacy-repair-privacy'].includes(s.id) || opts.only.includes(s.id));
  }
  // Parallel CI partitions the same complete quick tier; integrity gates run
  // in every shard. Unclassified/new suites default to core.
  if (opts.quickShard !== null) {
    const shardFor = {'arrows':'arrows','hidden-cars-chunk':'hidden-cars','levels-quick':'levels'};
    selected = SUITES.filter(s => s.tiers.includes('quick') &&
      (['build-drift','legacy-repair-privacy'].includes(s.id) || (shardFor[s.id] || 'core') === opts.quickShard));
    if (!selected.some(s => !['build-drift','legacy-repair-privacy'].includes(s.id))) {
      console.error('Empty quick shard: ' + opts.quickShard); process.exit(2);
    }
  }
  if (opts.updateSnapshots) {
    selected = SUITES.filter(s => ['build-drift', 'legacy-repair-privacy', 'level-snapshots', 'browser'].includes(s.id));
  }

  const results = [];
  for (const suite of selected) {
    const [command, args] = suite.cmd;
    const finalArgs = [...args];
    if (opts.updateSnapshots && suite.snapshot === 'level') finalArgs.push('--update');
    if (opts.updateSnapshots && suite.snapshot === 'visual') finalArgs.push('--update-visual');
    const result = await runCommand(`${suite.id}: ${suite.name}`, command, finalArgs, suite);
    results.push(result);
    // Independent suites still run after a failure, so one stale check cannot
    // hide all later regressions. Never continue on stale build artifacts, or
    // update snapshots after a prerequisite failed.
    if (!result.ok && (['build-drift','legacy-repair-privacy'].includes(suite.id) || opts.updateSnapshots)) break;

    if (suite.id === 'build-drift') {
      // Drift passed, so refreshing gitignored tests/game.js cannot mask stale committed
      // index.html/version.json. It also keeps every following suite on the same build.
      const build = await runCommand('build: refresh tests/game.js', process.env.PYTHON || 'python3', ['build.py'], {
        cwd: root, timeout: 120000,
      });
      results.push(build);
      if (!build.ok) break;
    }
  }

  console.log('\n=== Summary ===');
  for (const result of results) {
    console.log(`${result.ok ? 'PASS' : 'FAIL'} ${result.label} (${result.seconds.toFixed(1)}s)`);
  }
  const failed = results.filter(r => !r.ok);
  const ran = results.filter(r => !r.label.startsWith('build:')).length;
  console.log(`${results.length - failed.length} check(s) passed, ${failed.length} failed, ${selected.length - ran} suite(s) not run`);
  process.exit(failed.length ? 1 : 0);
})();
