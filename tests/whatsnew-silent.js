'use strict';
// Silent What's New hotfix (Dec 19): updates never force reading. What's new
// is tap-to-open only from home, pause Menu, and Settings, with a small NEW
// badge as the only cue. This suite fails if an auto-open path returns.
const fs = require('fs');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
const read = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const mech = read('p_mech.js'), game2 = read('p_game2.js'), shop = read('p_shop.js'),
  head = read('p_head.html'), sound = read('p_sound.js');

// In-game What's New shows only the last 5 updates; older entries live in
// WHATS-NEW-ARCHIVE.md in the repo root.
const notesBlock = (mech.match(/const NOTES=\[([\s\S]*?)\n\];/) || [])[1] || '';
const noteCount = (notesBlock.match(/\{version:'/g) || []).length;
ok(noteCount === 5, `What's New shows only the last 5 updates (${noteCount})`);
const archive = fs.readFileSync(path.join(__dirname, '..', 'WHATS-NEW-ARCHIVE.md'), 'utf8');
ok(/## v3\.9\.8/.test(archive) && /Quiet updates, simple wins/.test(archive),
  "older What's New entries archived in WHATS-NEW-ARCHIVE.md");
ok(!/maybeShowNews/.test(mech + game2 + shop), 'no maybeShowNews auto-open function remains');
ok(!/setTimeout\([^)]*whatsNew/.test(mech + game2 + shop),
  'no timer auto-opens What\'s new');
ok(!/visibilitychange[\s\S]{0,160}whatsNew/.test(mech + game2),
  'returning to the tab never auto-opens What\'s new');
const whatsNewCalls = [...(mech + game2 + shop).matchAll(/whatsNew\('([a-z]+)'\)/g)].map(m => m[1]);
ok(whatsNewCalls.sort().join(',') === 'settings',
  `What's new opens only from Settings tap handler (${whatsNewCalls})`);
ok(!/id="btnNew"/.test(head), 'no home What\'s new button (gear dot is the cue)');
ok(!/data-a="news"/.test(game2), 'no pause What\'s new door (v5.51, Settings only)');
ok(/data-a="snews">📝 What's new/.test(shop) && /a==='snews'\)\{whatsNew\('settings'\)/.test(shop),
  'Settings What\'s new is tap-to-open');
ok(/function newsUnread\(\)\{return save\.seenVer!==NOTES\[0\]\.version\}/.test(mech),
  'unread state is seenVer vs latest entry');
ok(/function updateNewsBadge\(\)/.test(mech) && /badge\.hidden=!newsUnread\(\)/.test(mech),
  'gear NEW badge shows only while unread');
ok(/save\.seenVer=NOTES\[0\]\.version;persist\(\);updateNewsBadge\(\)/.test(mech),
  'opening What\'s new marks read and clears the badge');
ok(/newsUnread\(\)\?' \\u00b7 NEW':''/.test(game2) && /newsBadgeHtml\(\)/.test(shop),
  'Pause Settings button and Settings carry the NEW badge');
ok(/\.newsdot\{[^}]*position:absolute/.test(head) && /\.newsdot\[hidden\]\{display:none\}/.test(head),
  'badge is a small overlay pill, hidden when read');
// Audit: the only auto-opening overlays left are safety/gameplay states, not
// forced reading. Recovery/crash/stuck may interrupt; win/lose/relief
// are gameplay results. No load-time informational modal remains. A stale
// build is NOT an overlay any more (J, Dec 30 2026): it force-updates
// silently, so the stale path must never open a recovery overlay.
const fuBody = mech.slice(mech.indexOf('function forceUpdate'), mech.indexOf('function checkUpdate'));
ok(!/recoverOverlay/.test(fuBody) && /recoverOverlay\('Parkle hit a snag'/.test(mech),
  'audit: stale build force-updates silently (no overlay); crash recovery overlay remains (safety exception)');
ok(!/setTimeout\(\(\)=>\{[^}]*modal\(/.test(mech), 'audit: no timer opens an informational modal in mech');
ok(/verCmp/.test(sound) && /r\.seenVer=/.test(sound),
  'merge keeps newest read version, old copy cannot resurrect badge');

console.log(fails ? `${fails} failed` : 'whatsnew-silent all passed');
process.exit(fails ? 1 : 0);
