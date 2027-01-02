'use strict';
// Polished menus (v5.51): one sheet system for Rewards/Ranks/Levels/Route/
// How to Play/Pause. Visual + naming + pause trim only: handlers, IDs, save
// fields and HUD untouched. Approved mock round 2 (VP audit) is the spec.
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const head = read('p_head.html'), g2 = read('p_game2.js'), mech = read('p_mech.js'), shop = read('p_shop.js');

// One sheet system: centered header grid, cream sheet, white cards, one green.
ok(/\.card\.pmc\{[^}]*border-radius:28px/.test(head), 'pmc sheet radius 28');
ok(/\.pmhead\{display:grid;grid-template-columns:44px 1fr 44px/.test(head), 'header grid centers title');
// Bottom-bar system (one-handed): exit bottom-left, primary bottom-right,
// same spot/size every screen; no top back, X, or Close anywhere.
ok(/\.pmfoot \.bbexit\{flex:0 0 104px;height:60px/.test(head), 'exit slot 104x60 bottom-left');
ok(/\.pmfoot \.bbprim\{flex:1;height:60px/.test(head), 'primary slot 208x60 at 390 wide');
ok(/\.pmfoot\{flex:none;display:flex;gap:12px/.test(head), 'footer gap 12, never scrolls');
ok(/height:calc\(100dvh - 64px\)/.test(head), 'sheet anchors bottom, board strip on top');
ok(!/class="pmx"|class="newsx"|class="x back"/.test(g2 + mech + shop), 'no top back/X/Close buttons');
for (const fn of ['bbFoot(\'home\'', 'bbFoot(\'close\'', 'bbFoot(\'ldback\'', 'bbFoot(\'lvback\'', 'bbFoot(\'sdone\'', 'bbFoot(\'nback\''])
  ok((g2 + mech + shop).includes(fn), 'bottom bar on ' + fn);
ok(/\.pmbtn\.green\{background:linear-gradient\(180deg,#63e374,#22b84b\)/.test(head), 'one green primary');
ok(/\.pmbtn\.gold\{background:linear-gradient\(180deg,#ffdc57,#ffb52e\)/.test(head), 'gold = reward');
ok(/\.pmcard\.ring\{box-shadow:inset 0 0 0 2\.5px #ffb52e/.test(head), 'ready ring inset, never protrudes');
ok(/\.pmtile\.cur\{[^}]*background:linear-gradient/.test(head) && !/\.pmtile\.cur\{[^}]*transform:scale/.test(head),
  'current tile colored, never scaled');

// Every polished screen opens as pmc. District Route is the one approved
// exception (A2 redesign, J Dec 24 2026): a full-page 'routec' screen with
// the Play button inside its single card and the burger as its exit.
for (const fn of ['rewardsMenu', 'spinMenu', 'howToMenu', 'pauseMenu', 'levelBrowserMenu'])
  ok(new RegExp('function ' + fn + '[\\s\\S]*?},\\s*\'pmc\'\\)').test(g2), fn + ' opens polished sheet');
ok(/function routeMenu[\s\S]*?},\s*'routec'\)/.test(g2), 'routeMenu opens the A2 full-page screen');
ok(/function leaderMenu[\s\S]*?},\s*'pmc'\)/.test(mech), 'leaderMenu opens polished sheet');

// One name per destination.
ok(!/Leaderboard/.test(g2 + mech + shop + head), 'no visible Leaderboard name');
ok(!/Free rewards|All Levels/.test(g2), 'no Free rewards / All Levels');
ok(!/'Streak/.test(g2), 'Momentum, never Streak');
ok(/aria-label="Ranks"/.test(head) && /setLink\('slead','leaderboard','Ranks'\)/.test(shop), 'Ranks named once, everywhere');
ok(/t==='leaderboard'\|\|t==='ranks'/.test(g2) && /\^rewards\$/.test(g2),
  'decorateButtons matchers cover new names');

// Pause trimmed to level-local: no dock duplicates, no What's new door.
const pause = g2.slice(g2.indexOf('function pauseMenu'), g2.indexOf('const LEVEL_MAX='));
for (const a of ['restart', 'shop', 'set', 'ranks', 'rew'])
  ok(pause.includes('data-a="' + a + '"'), 'pause keeps ' + a);
ok(pause.includes("bbFoot('home'") && pause.includes("'resume'"), 'pause Home exit + Resume primary in bottom bar');
for (const a of ['route', 'levels', 'gift', 'lead', 'news', 'how'])
  ok(!pause.includes('data-a="' + a + '"'), 'pause drops ' + a + ' door');
ok(/Paused \\u00b7 Level/.test(pause), 'pause titled Paused · Level N');
ok(!/whatsNew\('pause'\)/.test(g2 + mech + shop), "What's new has no pause door");

// Rewards: open from level 1, handlers + badges preserved.
ok(/giftReady=\(\)=>supReady\(\)\|\|spinReady\(\)/.test(g2), 'Rewards ready badge not gated to level 3');
for (const a of ['spin', 'route'])
  ok(new RegExp('function rewardsMenu[\\s\\S]*?data-a="' + a + '"').test(g2), 'rewards keeps ' + a);
ok(/bbFoot\('close','\\u2039 Back','sup','Collect 15/.test(g2), 'rewards Back exit + Collect primary in bottom bar');
ok(/15 free coins/.test(g2) && /collectSup/.test(g2), 'free coins row intact');

// Daily spin can be left before spinning; prize is credited at the stop.
ok(/bbFoot\('back','‹ Back','go','Hold to spin!'/.test(g2), 'spin has pre-spin Back in bottom bar');
ok(/save\.spinN=\(\+save\.spinN\|\|0\)\+1;save\.spinAt=Date.now\(\);\s*save\.coins\+=p\.c;persist\(\)/.test(g2), 'spin prize saved at wheel stop');

// Ranks: Levels and Week tabs, real rows only, no fake players.
ok(/pmtab on" data-a="ldlevels"/.test(mech) && /data-a="ldweek" aria-label="Levels this week"/.test(mech) && /Levels beaten this week/.test(mech), 'Ranks tabs Levels + Week');
ok(/\.pmtabs\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);height:48px;box-sizing:border-box;[^}]*border-radius:16px;padding:4px;gap:4px/.test(head)
  && /\.pmtab\{height:100%;min-height:0;min-width:0;[^}]*border-radius:12px/.test(head),
  'Ranks toggle halves equal, selected segment stays inside 48px track');
const ranks=mech.slice(mech.indexOf('function renderLeaders'),mech.indexOf('async function loadLeaders'));
ok(ranks.includes('raw.map(({id,v})=>') && ranks.includes('rows.forEach((r,i)=>') && ranks.includes('if(!rows.length)') && ranks.includes('Nobody is on the board yet'), 'ranks render actual rows and honest empty state, no placeholder competitors');
ok(/pmrow you/.test(mech) && /myLevel\(\)/.test(mech), 'own row from save');
ok(/bbFoot\('ldback','\\u2039 Back','ldplay'/.test(mech), 'Ranks Back exit + context Play/Resume primary');

// Levels: tiles + summary derived from save, full browser behind Find.
ok(/pmtiles/.test(g2) && /levelStateFor\(levelOpenStart\+i\)/.test(g2), 'level tiles from real state');
ok(/g\.done\} of 10 beaten/.test(g2), 'district beaten count derived, not sample');
ok(/data-a="lvfind"/.test(g2) && /data-a="lvearlier"/.test(g2) && /data-a="lvlater"/.test(g2),
  'Find/Earlier/Later doors');
ok(/levelSearchForm/.test(g2) && /lvjump:/.test(g2) && /lvgroup:/.test(g2),
  'search, jumps and district groups preserved');
ok(/Play level '\+frontierLevel\(\)/.test(g2), 'Levels Play opens frontier');

// Route: landmark art real, Momentum lives in Rewards only.
ok(/landmarkHtml\(st\)/.test(g2), 'route keeps real landmark art');
const route = g2.slice(g2.indexOf('function routeMenu'), g2.indexOf('function forkCardHtml'));
ok(!/momLadderHtml/.test(route), 'no Momentum ladder duplicated on Route');
ok(/reqCardHtml\(\)/.test(route) && !/objCard/.test(route) && !/mastCard/.test(route) && /routeplay/.test(route),
  'A2 Route: request row + in-card Play kept; objectives/mastery cards removed (win screen carries them)');

// How to Play: 3 steps + boosters + More door keeps every mechanic.
ok(/Tap a vehicle/.test(g2) && /It parks, they board/.test(g2) && /Full\? It drives away/.test(g2),
  'three step cards');
ok(/More rules &amp; boosters/.test(g2) && /MECH_INTRO\.map/.test(g2),
  'More door keeps full mechanic list');
ok(/'hback','Got it'\)/.test(g2), 'Got it primary in bottom bar');

// Save/HUD untouched by the polish.
ok(!/save\.(level|max|coins|sup|spin|lbName)=/.test(pause), 'pause writes no save fields');

console.log(fails ? fails + ' failed' : 'polished-menus all passed');
process.exit(fails ? 1 : 0);
