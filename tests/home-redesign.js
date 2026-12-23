'use strict';
// VP home redesign (v5.49, Dec 22): one primary Play, Endless live
// (v5.56), slim Market chip, cream dock Levels/Shop/Ranks/
// Rewards, Settings gear top-left with What's new inside Settings.
// Visual only: every old destination keeps its ID/handler/badge.
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const head = read('p_head.html'), g2 = read('p_game2.js'), mech = read('p_mech.js'), shop = read('p_shop.js');
const title = (head.match(/<div class="ov" id="title">([\s\S]*?)<div class="ov" id="modal"/) || [])[1] || '';

// Gear top-left, What's new gone from home but alive in Settings.
ok(/class="gearbtn" id="btnSet2" aria-label="Settings"/.test(title), 'Settings gear on home');
ok(/\.gearbtn\{position:absolute;top:calc\(env\(safe-area-inset-top/.test(head), 'gear pinned top-left');
ok(!/id="btnNew"/.test(title) && !/\$\('btnNew'\)/.test(g2), 'no home What\'s new button or dead handler');
ok(/data-a="snews">📝 What's new/.test(shop), 'What\'s new lives in Settings');
ok(/function updateNewsBadge\(\)\{const b=\$\('btnSet2'\)/.test(mech), 'unread dot rides the gear');
ok(/Settings, unread update in What's new/.test(mech), 'gear aria announces unread update');

// Play primary + centered; Endless live (v5.56), same slot/size.
ok(/id="btnPlay" data-mb="play">Play<\/button>/.test(title), 'Play button kept');
ok(/#btnPlay\{min-height:76px[^}]*justify-content:center;text-align:center/.test(head), 'Play text centered');
ok(/class="endlessbtn" id="btnEndless" type="button" aria-label="Endless"><span aria-hidden="true">∞<\/span>Endless<\/button>/.test(title)
  && !/COMING SOON/.test(title), 'Endless live, no Coming Soon badge');
ok(/\.endlessbtn\{[^}]*min-height:62px[^}]*linear-gradient\(#18b8a6,#0b8578/.test(head), 'Endless teal, same 62px slot');
ok(/\$\('btnEndless'\)\.addEventListener\('click'[\s\S]{0,80}startEndless/.test(g2), 'Endless handler starts a run');
ok(/closest\('#btnLead,#btnSet2,#btnShop2,#btnRoute,#btnLevels,#btnGift,#btnEndless,\.dock,\.tbtns'\)/.test(g2),
  'tapping Endless/gear/dock/chip never starts a level');

// Slim Market chip keeps route states and claim badge.
ok(/class="routechip" id="btnRoute"/.test(title) && /id="routeHomeBar"/.test(title), 'slim Market chip with progress bar');
ok(/chip:st\.first,count:st\.currentStop\+'\/10',pct:st\.currentStop\*10/.test(g2), 'chip shows district + stop/10');
ok(/chip:'District Route',count:'Lv 41'/.test(g2), 'locked chip state before level 41');
ok(/t\.textContent='Where next\?'/.test(g2) && /dot\.textContent=pending\?'Choose':'Reward'/.test(g2),
  'fork Choose / claim Reward badges survive on chip');

// Dock: four equal cells, uniform labels, old IDs/handlers/badges.
for (const [id, label] of [['btnLevels', 'Levels'], ['btnShop2', 'Shop'], ['btnLead', 'Ranks'], ['btnGift', 'Rewards']])
  ok(new RegExp(`class="dockbtn" id="${id}"`).test(title) && title.includes(`<span>${label}</span>`),
    `dock ${label} keeps #${id}`);
ok(/aria-label="Ranks"/.test(title), 'Ranks aria-label matches visible name (v5.51)');
ok(/\.dock\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/.test(head), 'dock four equal cells');
ok(/\.dockbtn\{[^}]*font:800 16px/.test(head), 'dock labels one uniform size');
ok(/id="giftReadyDot" hidden>Ready</.test(title), 'Rewards Ready badge on dock');
for (const [id, fn] of [['btnLevels', 'levelBrowserMenu'], ['btnShop2', 'openShop'], ['btnLead', 'leaderMenu'],
  ['btnGift', 'rewardsMenu'], ['btnSet2', 'settingsMenu'], ['btnRoute', 'routeMenu']])
  ok(new RegExp(`\\$\\('${id}'\\)\\.addEventListener\\('click'[\\s\\S]{0,160}${fn}`).test(g2),
    `#${id} handler intact`);
ok(!/Free Rewards/.test(title), 'no Free Rewards label on home');

console.log(fails ? fails + ' failed' : 'home-redesign all passed');
process.exit(fails ? 1 : 0);
