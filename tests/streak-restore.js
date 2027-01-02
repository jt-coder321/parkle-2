'use strict';
// Privacy regression: no private per-player IDs in current browser source or artifacts.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const files=fs.readdirSync(path.join(root,'src')).filter(f=>/\.(js|html)$/.test(f)).map(f=>path.join('src',f)).concat(['index.html','tests/game.js']);
for(const f of files){
 const s=fs.readFileSync(path.join(root,f),'utf8');
 assert.ok(!/['"][0-9a-f]{32}['"]/i.test(s),'literal player key embedded in '+f);
 assert.ok(!/\b(?:STK_RESTORE1|TIN_FIX_PID|TIN_CODE|applyStreakRestore|tinCodeGrant|maybeTinFix3?)\b/.test(s),'retired individualized repair logic in '+f);
}
console.log('Privacy regression: browser source and generated artifacts contain no hardcoded player keys or retired targeted grants');
