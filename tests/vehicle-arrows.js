'use strict';
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','src','p_veh.js'),'utf8');
const assert=(c,m)=>{if(!c)throw new Error(m)};
assert(src.includes("s_*.315"),'shadow arrow must be 75% of former .42 width');
assert(src.includes("s_*.255"),'white arrow must be 75% of former .34 width');
assert(!src.includes("s_*.42")&&!src.includes("s_*.34"),'old arrow widths must be gone');
console.log('vehicle-arrows: 75% widths verified');
