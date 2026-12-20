'use strict';
// Menu button system: 28 buttons, 28 unique colors, no repeats, one fixed
// icon each, applied everywhere via decorateButtons. Visual only.
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const assert = (c, m) => { if (!c) throw new Error(m); };

const head = read('src/p_head.html');
const css = [...head.matchAll(/\[data-mb=([a-z]+)\]\{--mb:(#[0-9a-f]{6});--mbl:(#[0-9a-f]{6});--mbd:(#[0-9a-f]{6})/g)]
  .map(m => ({key: m[1], base: m[2], light: m[3], dark: m[4]}));
assert(css.length === 28, 'expected 28 menu buttons in CSS, got ' + css.length);
assert(new Set(css.map(c => c.key)).size === 28, 'button keys must be unique');
assert(new Set(css.map(c => c.base)).size === 28,
  'every button color must be different/unique, no repeats: ' + css.map(c => c.base).join(','));
const bases = new Set(css.map(c => c.base));
for (const c of css) {
  assert(!bases.has(c.light) || c.light === c.base, c.key + ' gradient light repeats another button color ' + c.light);
  assert(!bases.has(c.dark) || c.dark === c.base, c.key + ' shadow repeats another button color ' + c.dark);
}
assert(head.includes('max-width:100%') && head.includes('button.mb{'), 'buttons must stay inside the screen');

const g2 = read('src/p_game2.js');
const mb = g2.match(/const MB=\{([^}]+)\}/);
assert(mb, 'MB map missing');
const entries = [...mb[1].matchAll(/([a-z]+):\['([^']+)','(#[0-9a-f]{6})'\]/g)]
  .map(m => ({key: m[1], icon: m[2], color: m[3]}));
assert(entries.length === 28, 'expected 28 MB entries, got ' + entries.length);
assert(new Set(entries.map(e => e.color)).size === 28, 'MB colors must be unique, no repeats');
for (const e of entries) {
  const c = css.find(x => x.key === e.key);
  assert(c && c.base === e.color, 'CSS/JS color mismatch for ' + e.key);
  assert(e.icon.length > 0, 'missing icon for ' + e.key);
}
assert(g2.includes('decorateButtons(c)'), 'modal must decorate buttons');
assert(g2.includes('decorateButtons(document)'), 'home/HUD must decorate buttons');
// progress/HUD untouched: no save writes in the decorator block
const block = g2.slice(g2.indexOf('const MB='), g2.indexOf('let mcb=null'));
assert(!/save\.|persist\(|writeSave/.test(block), 'decorator must not touch save/progress');
console.log('menu-buttons: 28 buttons, 28 unique colors, no repeats');
