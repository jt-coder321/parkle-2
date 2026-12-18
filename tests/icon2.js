// Parkle 2 icon: Parkle 1's smiling red car, upgraded (glossy 3D body, light rays, a gold "2" badge)
const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
function star(g,x,y,r,fill){g.save();g.translate(x,y);g.beginPath();for(let i=0;i<4;i++){const a=i*Math.PI/2;g.quadraticCurveTo(Math.cos(a+Math.PI/4)*r*.18,Math.sin(a+Math.PI/4)*r*.18,Math.cos(a+Math.PI/2)*r,Math.sin(a+Math.PI/2)*r)}
 g.moveTo(r,0);g.closePath();g.restore()}
function spark(g,x,y,r,c){g.save();g.translate(x,y);g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(r*.16,-r*.16,r,0);g.quadraticCurveTo(r*.16,r*.16,0,r);g.quadraticCurveTo(-r*.16,r*.16,-r,0);g.quadraticCurveTo(-r*.16,-r*.16,0,-r);g.closePath();
 g.fillStyle=c;g.fill();g.lineWidth=6;g.strokeStyle='#2a2340';g.stroke();g.restore()}
function draw(S,fg){const c=createCanvas(S,S),g=c.getContext('2d');g.scale(S/512,S/512);
 if(!fg){const bg=g.createRadialGradient(256,200,40,256,256,380);bg.addColorStop(0,'#ffb08f');bg.addColorStop(.55,'#ff6f61');bg.addColorStop(1,'#d93a6b');g.fillStyle=bg;g.fillRect(0,0,512,512);
  g.save();g.translate(256,250);g.globalAlpha=.16;g.fillStyle='#fff';for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,0);g.lineTo(-30,-400);g.lineTo(30,-400);g.closePath();g.fill()}g.restore()}
 g.save();const k=fg?.7:1;g.translate(256,262);g.scale(k,k);g.translate(-256,-262);
 // shadow and the 3D side of the car
 g.fillStyle='rgba(60,10,40,.28)';g.beginPath();g.ellipse(262,452,150,26,0,0,7);g.fill();
 g.fillStyle='#2a2340';g.beginPath();g.roundRect(112,110,288,342,66);g.fill();
 g.fillStyle='#a3161f';g.beginPath();g.roundRect(128,126,256,312,54);g.fill();
 // wheels
 g.fillStyle='#2a2340';for(const[x,y]of[[100,170],[100,340],[384,170],[384,340]]){g.beginPath();g.roundRect(x,y,28,70,12);g.fill()}
 // top face, glossy
 const tf=g.createLinearGradient(0,100,0,400);tf.addColorStop(0,'#ff5c63');tf.addColorStop(1,'#e2242f');g.fillStyle=tf;g.beginPath();g.roundRect(128,104,256,300,54);g.fill();
 g.lineWidth=14;g.strokeStyle='#2a2340';g.beginPath();g.roundRect(121,97,270,314,60);g.stroke();
 g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.roundRect(146,122,44,250,22);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(300,134,46,12,0,0,7);g.fill();
 // face
 for(const x of[214,298]){g.fillStyle='#fff';g.beginPath();g.arc(x,226,36,0,7);g.fill();g.lineWidth=9;g.strokeStyle='#2a2340';g.stroke();g.fillStyle='#2a2340';g.beginPath();g.arc(x+8,218,15,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+13,212,5,0,7);g.fill()}
 g.fillStyle='#ff8fa0';g.globalAlpha=.7;g.beginPath();g.ellipse(178,290,20,11,0,0,7);g.ellipse(334,290,20,11,0,0,7);g.fill();g.globalAlpha=1;
 g.lineWidth=10;g.lineCap='round';g.strokeStyle='#2a2340';g.beginPath();g.arc(256,286,48,.25*Math.PI,.75*Math.PI);g.stroke();
 // gold "2" badge
 const bx=392,by=118;g.fillStyle='rgba(60,10,40,.3)';g.beginPath();g.arc(bx+4,by+8,64,0,7);g.fill();
 const gb=g.createLinearGradient(0,by-64,0,by+64);gb.addColorStop(0,'#ffe27a');gb.addColorStop(1,'#f5a400');g.fillStyle=gb;g.beginPath();g.arc(bx,by,64,0,7);g.fill();g.lineWidth=12;g.strokeStyle='#2a2340';g.stroke();
 g.fillStyle='#2a2340';g.font='bold 92px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('2',bx,by+6);
 g.restore();
 if(!fg){spark(g,92,110,44,'#ffd23c');spark(g,428,410,34,'#ffd23c');spark(g,86,420,24,'#ffffff')}
 return c.toBuffer('image/png')}
const o=process.argv[2];fs.mkdirSync(o,{recursive:true});
fs.writeFileSync(o+'/icon-512.png',draw(512));fs.writeFileSync(o+'/icon-192.png',draw(192));
for(const[d,n]of[['mdpi',48],['hdpi',72],['xhdpi',96],['xxhdpi',144],['xxxhdpi',192]]){fs.mkdirSync(`${o}/mipmap-${d}`,{recursive:true});fs.writeFileSync(`${o}/mipmap-${d}/ic_launcher.png`,draw(n));fs.writeFileSync(`${o}/mipmap-${d}/ic_launcher_foreground.png`,draw(Math.round(n*2.25),1))}
