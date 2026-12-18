// tiny software renderer: draws the 3D vehicle models with flat light, to check their shapes without WebGL
global.window={};global.self=global;require('../vendor/three.classic.js');const T=window.THREE;
const {createCanvas}=require('@napi-rs/canvas');const fs=require('fs');
const src=fs.readFileSync('../src/p_3d.js','utf8');
global.G3={T,mats:{},geos:{}};
const pick=(name)=>{const a=src.indexOf('function '+name+'(');let d=0,i=src.indexOf('{',a);for(;i<src.length;i++){if(src[i]==='{')d++;else if(src[i]==='}'){d--;if(!d)break}}return src.slice(a,i+1)};
eval(['mat3','rbox3','geo3','buildVeh3','paintVeh3'].map(pick).join('\n')+';global.buildVeh3=buildVeh3;global.paintVeh3=paintVeh3;');
const K3=.72,el=Math.atan(1/K3);
const W=1100,H=560,c=createCanvas(W,H),g=c.getContext('2d');g.fillStyle='#cfd5e4';g.fillRect(0,0,W,H);
const L=new T.Vector3(-.45,1,-.55).normalize();const tris=[];
function add(V,x,z,a,hex,lt,dk){paintVeh3(V,hex,lt,dk);V.g.position.set(x,0,z);V.g.rotation.set(0,-a,0);V.g.scale.set(3,3,3);V.g.updateMatrixWorld(true);
 V.g.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=geo.attributes.position,col=new T.Color(o.material.color);
  for(let i=0;i<p.count;i+=3){const v=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,i+k).applyMatrix4(o.matrixWorld));
   const n=new T.Vector3().subVectors(v[1],v[0]).cross(new T.Vector3().subVectors(v[2],v[0])).normalize();
   const view=new T.Vector3(0,Math.sin(el),Math.cos(el));if(n.dot(view)<=0)continue;
   const sh=.45+.55*Math.max(0,n.dot(L));const cc=col.clone().multiplyScalar(sh);
   const sp=v.map(q=>[q.x,q.z-K3*q.y]);const depth=(v[0].z+v[1].z+v[2].z)/3+(v[0].y+v[1].y+v[2].y)/3/K3;tris.push([depth,sp,cc.getStyle()])}})}
const bus=buildVeh3(true),car=buildVeh3(false),bus2=buildVeh3(true),car2=buildVeh3(false);
add(bus,220,170,0,'#2aa6ff','#7cc8ff','#1468c2');add(car,640,170,-Math.PI/2,'#ff3b4f','#ff8a96','#c21d33');add(bus2,600,420,Math.PI,'#ffd21f','#ffe680','#c99400');add(car2,900,420,0,'#3fd94b','#8fe896','#1f962c');
tris.sort((a,b)=>a[0]-b[0]);for(const[,s,cl]of tris){g.fillStyle=cl;g.strokeStyle=cl;g.lineWidth=.6;g.beginPath();g.moveTo(...s[0]);g.lineTo(...s[1]);g.lineTo(...s[2]);g.closePath();g.fill();g.stroke()}
fs.writeFileSync('prev3d.png',c.toBuffer('image/png'));
