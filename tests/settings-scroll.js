// Settings must scroll vertically to every row (regression: flex groups shrank/clipped).
const fs=require('fs');
const head=fs.readFileSync('src/p_head.html','utf8');
const shop=fs.readFileSync('src/p_shop.js','utf8');
let fail=0;const ok=(c,m)=>{console.log(c?'ok':'FAIL',m);if(!c)fail++};
ok(/#modal\.page \.card\.setc\{[^}]*display:flex;flex-direction:column;height:100dvh/.test(head),'settings page is a full-height flex column');
ok(/#modal\.page \.card\.setc \.shop\.setl\{[^}]*flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;touch-action:pan-y/.test(head),'settings list scrolls vertically only (pan-y)');
ok(/#modal\.page \.card\.setc \.shop\.setl>\*\{flex:none\}/.test(head),'settings groups keep natural height so content overflows and scrolls');
ok(/safe-area-inset-bottom/.test(head.match(/#modal\.page \.card\.setc \.shop\.setl\{[^}]*\}/)[0]),'scroll area clears the safe area at the bottom');
for(const row of ['Leaderboard',"What's new",'How to Play','verbtn','Back up progress','Restore from a code'])
  ok(shop.includes(row),'settings row present: '+row);
console.log('fail',fail);process.exit(fail?1:0);
