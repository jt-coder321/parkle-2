'use strict';
// Home-screen install metadata: same app icon on Safari/Chrome/Bing/Firefox, iPhone/Android.
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
let fails=0;const ok=(c,m)=>{console.log((c?'ok   ':'FAIL ')+m);if(!c)fails++};
const pngSize=f=>{const b=fs.readFileSync(path.join(root,f));ok(b.slice(1,4).toString()==='PNG',f+' is PNG');return[b.readUInt32BE(16),b.readUInt32BE(20)]};
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8'));
ok(manifest.name==='Parkle 2'&&manifest.short_name==='Parkle 2','manifest name Parkle 2');
ok(manifest.start_url&&manifest.scope&&manifest.display==='standalone','manifest start/scope/standalone');
ok(/^#[0-9a-f]{6}$/i.test(manifest.theme_color)&&manifest.theme_color===manifest.background_color,'manifest theme/background match');
const purposes=new Set();
for(const icon of manifest.icons){purposes.add(icon.purpose);if(icon.type==='image/png'){const[w,h]=pngSize(icon.src);ok(icon.sizes===w+'x'+h,icon.src+' declared '+icon.sizes+' actual '+w+'x'+h)}else ok(fs.existsSync(path.join(root,icon.src)),icon.src+' exists')}
ok(purposes.has('any')&&purposes.has('maskable'),'manifest any + maskable icons');
ok(manifest.icons.some(i=>i.sizes==='192x192')&&manifest.icons.some(i=>i.sizes==='512x512'),'manifest 192 + 512 icons');
for(const[f,w]of[['icon-192.png',192],['icon-512.png',512]]){const[a,b]=pngSize(f);ok(a===w&&b===w,f+' '+w+'x'+w)}
const head=fs.readFileSync(path.join(root,'src/p_head.html'),'utf8');
for(const needle of['rel="manifest"','rel="apple-touch-icon" sizes="512x512" href="icon-512.png"','sizes="192x192" href="icon-192.png"','name="apple-mobile-web-app-capable"','name="apple-mobile-web-app-title" content="Parkle 2"','name="mobile-web-app-capable"','name="msapplication-TileImage" content="icon-192.png"'])ok(head.includes(needle),'head has '+needle);
ok((head.match(/name="theme-color"/g)||[]).length===1,'single theme-color');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
for(const f of['manifest.webmanifest','icon-maskable.svg','icon-512.png','icon-192.png'])ok(sw.includes(f),'sw caches '+f);
console.log(fails?fails+' FAILURES':'all install-metadata checks passed');
process.exit(fails?1:0);
