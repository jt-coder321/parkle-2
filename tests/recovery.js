// Recovery PR: default-on audit evidence, stale-version forced restart with
// loop guard/offline safety, crash/boot markers, corrupt-save recovery,
// stuck watchdog, recovery telemetry.
const fs = require('fs');
const read = f => fs.readFileSync(f, 'utf8');
const g1 = read('src/p_game1.js'), g2 = read('src/p_game2.js'), g3 = read('src/p_game3.js'), mech = read('src/p_mech.js'), sw = read('sw.js'),
  shop = read('src/p_shop.js'), sound = read('src/p_sound.js'), head = read('src/p_head.html');
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };

// --- Part A: default-on audit evidence (defaults are what the audit reports) ---
ok(/save\.sym===true/.test(shop), 'audit: color symbols OFF by default (opt-in)');
ok(/save\.music!==false/.test(shop) && /!!save\.sound/.test(shop), 'audit: music + sound effects ON by default, Settings toggles');
ok(/save\.vib!==false/.test(shop), 'audit: vibration ON by default, Settings toggle');
ok(/save\.fx!==false/.test(shop) && /prefers-reduced-motion/.test(head), 'audit: motion effects ON by default, reduced-motion respected');
ok(/save\.wx===true/.test(shop) && /a==='t:wx'/.test(shop) && /wxSeq/.test(shop),
  'audit: weather overlay OFF by default (v3.9.3), Settings opt-in with sequence');
ok(/want3d\(\)\{return save\.g3!==false\}/.test(read('src/p_3d.js')), 'audit: 3D look ON by default, Settings/Pause toggle + slow auto-off');
ok(!/Notification|requestPermission/.test(g1 + g3 + mech + shop), 'audit: no notifications, no permission prompts');
ok(/anaQueue/.test(sound) && /anaFlush/.test(mech), 'audit: anonymous analytics submission ON by default (flagged for J, unchanged)');
ok(/if\(!save\.lbName\)return/.test(mech), 'audit: leaderboard submission only after player sets a name');
ok(/titleLoop/.test(head) && /reduced/.test(g1), 'audit: home loop video autoplays muted, hidden for reduced-motion');

// --- Part B: stale decision pure logic ---
const fnStart = mech.indexOf('function staleDecision');
const fnText = mech.slice(fnStart, mech.indexOf('\nfunction clearStaleCache', fnStart));
const staleDecision = eval('(' + fnText + ')');
const now = 1000000000;
ok(staleDecision('aaa', 'bbb', null, now, true) === 'reload', 'stale: older build + newer proven = forced reload');
ok(staleDecision('aaa', 'aaa', null, now, true) === 'none', 'stale: same build = no reload');
ok(staleDecision('aaa', 'bbb', null, now, false) === 'none', 'stale: offline = never force restart');
ok(staleDecision('aaa', null, null, now, true) === 'none', 'stale: no proven newer build = no reload');
ok(staleDecision('aaa', 'bbb', {build: 'bbb', at: now - 1000}, now, true) === 'blocked', 'stale: loop guard blocks repeat reload for same build');
ok(staleDecision('aaa', 'ccc', {build: 'bbb', at: now - 1000}, now, true) === 'reload', 'stale: even newer build still reloads');
ok(staleDecision('aaa', 'bbb', {build: 'bbb', at: now - 11 * 60 * 1000}, now, true) === 'reload', 'stale: guard expires after 10 minutes');
ok(/navigator\.onLine===false/.test(mech) && /cache:'no-store'/.test(mech), 'stale check: online-only, uncached version fetch');
ok(!/uplater|Later<\/button>/.test(mech.split('maybeAskName')[0].split('recovery first')[1] || ''), 'stale: no Later option on forced update');
ok(/clearStaleCache/.test(mech) && /serviceWorker/.test(mech), 'stale: restart clears caches + service worker');
ok(/file:/.test(mech) && /jt-coder321\.github\.io/.test(mech), 'stale: Android built-in (file) copy checks web version too');

// --- crash / boot markers ---
ok(/parkle2\.boot/.test(g1) && /__p2prevBoot/.test(g1), 'boot marker written before game code, previous boot read');
ok(/ok:1/.test(g3), 'boot marked ok after successful frame');
ok(/parkle2\.crash/.test(g1) && /unhandledrejection/.test(g1), 'crash marker counts errors + promise rejections');
ok(/__p2recoverCritical/.test(g1) && /writeGuard/.test(g1) && /cooldown=600000/.test(g1) && /criticalFrameFailure/.test(g3), 'confirmed critical failure uses guarded clean reload, then fallback');
ok(/bootFails/.test(mech) && /prev\.build!==BUILD/.test(mech), 'boot failure on same build routes to recovery, new build proceeds');

// --- corrupt / damaged save ---
function boot(store, native) {
  const ls = {getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; }};
  const code = read('src/p_sound.js');
  const a = code.indexOf('let save='), b = code.indexOf('save.ch=save.ch||{};');
  const win = {ParkleNative: native};
  const fn = new Function('localStorage', 'window', 'navigator', code.slice(a, b) + '\nreturn {save,win:window}');
  return fn(ls, win, {});
}
let r = boot({parkle2: '{broken', 'parkle2.prev': JSON.stringify({max: 42, level: 42, coins: 900, own: {hat: ['none', 'cap']}})});
ok(r.save.max === 42 && r.save.coins === 900 && r.win.__p2recovered === 1 && r.save.rec.saveRecovered === 1,
  'corrupt main: spare copy restores progress, recovery flagged + counted');
r = boot({parkle2: '{broken'}, {getSave: () => JSON.stringify({max: 17, level: 17, coins: 5}), putSave: () => {}});
ok(r.save.max === 17 && r.win.__p2recovered === 1, 'corrupt main: native app copy restores progress');
r = boot({parkle2: JSON.stringify({max: 'x', level: 0, coins: NaN, ch: {lift: 'y', spot: 3}, won: 'no'})});
ok(r.save.max === 1 && r.save.level >= 1 && r.save.coins === 0 && r.save.ch.lift === 0 && r.save.ch.spot === 3,
  'damaged fields sanitized, good fields kept');
r = boot({parkle2: JSON.stringify({max: 30, level: 30, coins: 777, rec: {crashes: 4}})});
ok(r.save.max === 30 && r.save.coins === 777 && r.save.rec.crashes === 4 && r.save.rec.staleReloads === 0,
  'recovery telemetry init preserves counts + progress');
ok(/unreadable\.'\+tag/.test(sound), 'unreadable save still set aside, never overwritten');

// --- stuck watchdog ---
ok(/__p2frame/.test(g3) && /now-frameAt>6000/.test(mech), 'frozen frame loop detected while playing');
ok(/invalid=!lv/.test(mech) && /Restart level/.test(mech) && /Go home/.test(mech), 'invalid board state offers restart level / home');
// Run the real interval body in a deterministic clock/visibility harness.
const wdBegin = mech.indexOf('let stuckShownFor=');
const wdEnd = mech.indexOf('function maybeAskName(', wdBegin);
if (wdBegin < 0 || wdEnd < 0) throw new Error('watchdog source not found');
function watchdogFixture(overrides = {}) {
  const f = Object.assign({hidden: false, state: 'play', recoverShown: false, now: 9000, frameAt: 1000,
    lv: {n: 42}, buses: [{x: 1, y: 1}], slots: [{}, {}]}, overrides);
  let tick = null, cadence = 0;
  const bumps = [], overlays = [];
  const run = new Function('f', 'setInterval', 'recBump', 'recoverOverlay', 'hardRestart', 'startLevel', '$',
    'const document={get hidden(){return f.hidden}},window={get __p2frame(){return f.frameAt}},performance={now:()=>f.now};' +
    'let state=f.state,recoverShown=f.recoverShown,lv=f.lv,buses=f.buses,slots=f.slots,save={level:42};\n' +
    mech.slice(wdBegin, wdEnd));
  run(f, (fn, ms) => {tick=fn; cadence=ms;}, v => bumps.push(v), (...a) => overlays.push(a), ()=>{}, ()=>{}, ()=>({}));
  return {tick, cadence, bumps, overlays, f};
}
const hiddenWatchdog = watchdogFixture({hidden:true});
hiddenWatchdog.tick();
ok(hiddenWatchdog.bumps.length === 0 && hiddenWatchdog.overlays.length === 0, 'watchdog ignores a hidden tab even when frame heartbeat is stale');
hiddenWatchdog.f.hidden = false;
hiddenWatchdog.f.frameAt = 8990;
hiddenWatchdog.tick();
ok(hiddenWatchdog.overlays.length === 0, 'healthy foreground resume does not show a false recovery');
const foregroundWatchdog = watchdogFixture();
foregroundWatchdog.tick(); foregroundWatchdog.tick();
ok(foregroundWatchdog.cadence === 2000 && foregroundWatchdog.bumps.join(',') === 'stuck' &&
  foregroundWatchdog.overlays.length === 1 && foregroundWatchdog.overlays[0][2].some(a => a[0] === 'Restart level'),
  'foreground freeze triggers exactly one recovery overlay');
const badBoard = watchdogFixture({frameAt:8990, slots:[]});
badBoard.tick();
ok(badBoard.overlays.length === 1, 'invalid foreground board triggers recovery even with recent frames');
for (const [label, options] of [['paused',{state:'paused'}], ['existing recovery',{recoverShown:true}],
  ['healthy',{frameAt:8990}], ['not yet framed',{frameAt:0}]]) {
  const fixture = watchdogFixture(options); fixture.tick();
  ok(fixture.bumps.length === 0 && fixture.overlays.length === 0, 'watchdog ignores '+label);
}
const archive = fs.readFileSync(__dirname + '/../WHATS-NEW-ARCHIVE.md', 'utf8');
ok(/## v3\.9\.2 /.test(archive), "What's New v3.9.2 entry archived");
ok(/## v3\.9\.3 /.test(archive) && /Weather off by default/.test(archive), "What's New v3.9.3 weather entry archived");


ok(/checkUpdate\('open'\);setTimeout\(\(\)=>checkUpdate\('open'\),2500\)/.test(mech), 'web update: checks immediately on open + early retry');
ok(/pageshow/.test(mech) && /'online'/.test(mech) && /visibilitychange/.test(mech), 'web update: rechecks on pageshow/online/return');
ok(/updateSafePoint\(\)\{return state==='title'\|\|state==='won'\}/.test(mech) && /if\(!updateSafePoint\(\)\)return/.test(mech),
  'web update: stale found mid-level is queued, never forced during play');
ok(/persist\(\);try\{checkUpdate\('win'\)\}/.test(g2), 'web update: checks again on level complete, after progress persisted');
ok(/newBuild\)\{persist\(\);try\{checkUpdate\('win'\)\}/.test(g2), 'web update: known stale build blocks Next into another level');
ok(!/askUpdate,1200/.test(g1), 'web update: no forced update at level start');
ok(sw.includes('version') && sw.includes("fetch(r.url,{cache:'no-store'})") && sw.includes('parkle2-frames-crash-v1'),
  'web update: service worker never caches version.json, cache bumped');
ok(/updateViaCache:'none'/.test(head), 'web update: service worker script itself bypasses HTTP cache');
ok(/## v4\.4 /.test(archive), "What's New v4.4 entry archived");

process.exitCode = fail ? 1 : 0;
console.log(fail ? fail + ' failed' : 'all passed');
