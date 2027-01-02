'use strict';
// Menu redundancy (Dec 21): one back affordance per screen, no duplicate
// destinations. Settings had chevron + Back (+ Home from title), What's new
// had chevron + Got it, pause had All Levels + an embedded level grid and
// How to Play (which lives in Settings), home had How to Play where Free
// Rewards belongs, with a Ready badge when spin/supplies are available again.
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const head = read('p_head.html'), g2 = read('p_game2.js'), shop = read('p_shop.js'), mech = read('p_mech.js');

// Home: Free Rewards replaces How to Play; How to Play lives in Settings.
ok(!/id="btnHow"/.test(head), 'no How to Play button on home');
ok(/class="dockbtn" id="btnGift"/.test(head) && /<span>Rewards<\/span>/.test(head), 'Rewards dock button on home');
ok(/id="giftReadyDot" hidden>Ready</.test(head), 'Rewards Ready badge on home');
ok(/btnGift:'daily'/.test(g2), 'Free Rewards uses daily menu color');
ok(/\$\('btnGift'\)\.addEventListener\('click'[\s\S]{0,140}rewardsMenu\('title'\)/.test(g2),
  'home Rewards opens rewards');
ok(/setLink\('show','how','How to Play'\)/.test(shop), 'How to Play lives in Settings');
ok(!/data-a="how"/.test(g2) && /settingsMenu\('pause'\)/.test(g2) && /a==='show'\)\{howToMenu\('settings'\)/.test(shop), 'How to Play reachable from pause through Settings only');

// Ready badge shows when spin/supplies are available again.
ok(/giftReady=\(\)=>supReady\(\)\|\|spinReady\(\)/.test(g2),
  'ready = supplies or spin available');
ok(/function updateGift\(\)\{[^}]*giftReadyDot[^}]*hidden=!r/.test(g2),
  'updateGift toggles home Ready badge');
ok(/updateHomeProgress\(\);updateGift\(\);try\{checkUpdate\('open'\)\}/.test(g2),
  'badge refreshed when returning home');
ok(/rwBack==='title'\)\{\$\('title'\)\.hidden=false/.test(g2),
  'rewards opened from home returns home');

// Settings: bottom-bar Back only; no duplicate Home row (Pause owns Home).
ok(!/data-a="sback"/.test(shop), 'no redundant Back row in Settings');
ok(!/data-a="shome">/.test(shop) && /bbFoot\('sdone','\\u2039 Back','splay'/.test(shop),
  'Settings bottom bar Back + Play/Resume, no Home row');

// What's new: bottom bar Back + Got it, same handler, no top chevron.
ok(/bbFoot\('nback','\\u2039 Back','nback','Got it'\)/.test(mech), "What's new bottom bar Back + Got it");
ok(!/class="newsx"/.test(mech), "no top chevron in What's new");

// Pause: All Levels button only, no embedded grid duplicate.
ok(!/All Levels/.test(g2), 'pause has no All Levels door (v5.51 trim)');
ok(!/id="lvgrid"/.test(g2), 'no embedded level grid in pause menu');

// How to Play: Home only when Back goes to pause/settings, not title.
ok(/back==='pause'\|\|back==='settings'\?'hhome':'hback'/.test(g2),
  'How to Play Home exit distinct from Got it');

// Backup prompt: button says what it does (opens code, does not copy yet).
ok(/bbFoot\('later','Later','copy','Show code'\)/.test(shop),
  'backup prompt bottom bar Later + Show code');

ok((g2.match(/data-a="claim:/g) || []).length === 1, 'District Route has one Claim button per reward');
ok(/filter\(\(\[label,n\],i\)=>i===0\|\|n!==cur\)/.test(g2), 'level jump chips deduped against Current');
ok(!/id="arc"/.test(head), 'dead arc HUD chip removed');
ok(/routeBack==='pause'\|\|routeBack==='menu'\?'\\u25B6 Resume'/.test(g2), 'route Play labeled Resume from pause/rewards');

console.log(fails ? fails + ' failed' : 'menu-redundancy all passed');
process.exit(fails ? 1 : 0);
