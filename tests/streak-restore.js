'use strict';
// Privacy regression: no private per-player IDs in current browser source or artifacts.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
function shipped(dir){return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e=>{const f=path.join(dir,e.name);return e.isDirectory()?shipped(f):/\.(js|html)$/.test(e.name)?[f]:[]})}
const files=shipped('src').concat(['index.html','tests/game.js','murals.js','sw.js']);
for(const f of files){
 const s=fs.readFileSync(path.join(root,f),'utf8');
 assert.ok(!/['"`][0-9a-f]{32}['"`]/i.test(s),'literal player key embedded in '+f);
 assert.ok(!/\b(?:STK_RESTORE1|TIN_FIX_PID|TIN_CODE|applyStreakRestore|tinCodeGrant|maybeTinFix3?)\b/.test(s),'retired individualized repair logic in '+f);
}
console.log('Privacy regression: browser source and generated artifacts contain no hardcoded player keys or retired targeted grants');
