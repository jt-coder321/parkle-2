'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;require('../vendor/three.classic.js');
const shop=fs.readFileSync('src/p_shop.js','utf8'),three=fs.readFileSync('src/p_3d.js','utf8'),g1=fs.readFileSync('src/p_game1.js','utf8');
const ctx=vm.createContext({THREE,console});
vm.runInContext(shop.slice(shop.indexOf('const LOOKS='),shop.indexOf('const THEMES='))+'\nthis.items=LOOKS.hat.items;\n'+three.slice(three.indexOf('function buildAttireGeometry'),three.indexOf('// called from render()'))+'\nlet G3={T:THREE,scene:new THREE.Scene(),rN:1400,hats:null};let save={eq:{hat:"none"}};this.G=G3;this.S=save;this.mesh=hats3d;this.build=buildAttireGeometry;',ctx);
const {items,G,S,mesh,build}=ctx,old={none:0,cap:40,flower:50,party:65,tophat:85,crown:150};
assert.equal(items.length,17);assert.equal(new Set(items.map(x=>x.k)).size,17);
for(const [k,p] of Object.entries(old))assert.equal(items.find(i=>i.k===k).p,p,'legacy ownership key and price '+k);
assert.equal(build(THREE,'none'),null);assert.equal(build(THREE,'future-unknown'),null);
let max=0,disposed=0,prev=null;
for(const {k} of items.slice(1)){
 S.eq.hat=k;mesh();const m=G.hats;assert.ok(m&&m.isInstancedMesh,k);assert.equal(G.scene.children.length,1,k);assert.equal(m.material.vertexColors,true);assert.equal(m.castShadow,false);assert.equal(m.count,0);assert.equal(m.instanceMatrix.count,1400);
 const geo=m.geometry,n=geo.attributes.position.count/3;max=Math.max(max,n);assert.ok(n>0&&n<=400,'bounded triangles '+k);
 for(const attr of ['position','normal','color'])assert.ok(geo.attributes[attr].array.every(Number.isFinite),'valid '+attr+' '+k);
 const b=geo.boundingBox;assert.ok(b.min.x>=-3.5&&b.max.x<=3.5&&b.min.y>=3&&b.max.y<=16.3&&b.min.z>=-3.5&&b.max.z<=3.5,'small accessory '+k);
 let d=0;m.geometry.addEventListener('dispose',()=>d++);m.material.addEventListener('dispose',()=>d++);m.addEventListener('dispose',()=>d++);
 if(prev)assert.equal(prev(),3,'previous resources released');prev=()=>d;
 mesh();assert.equal(G.hats,m,'no geometry rebuild per frame');disposed++;
}
S.eq.hat='none';mesh();assert.equal(G.hats,null);assert.equal(G.scene.children.length,0);assert.equal(prev(),3);assert.equal(disposed,16);
assert.match(three,/ci!==LIMO&&ci<COL.length\)G3.hats.setMatrixAt\(hn\+\+,m\)/);
assert.match(g1,/drawHat\(g,R,save.eq.hat\);\s*if\(symOn\(\)/);
assert.match(shop,/cat!=='hat'\|\|LEGACY_HATS.has\(it.k\)/);
console.log('17 catalog entries; 16 real Three.js geometries, peak '+max+' triangles; one instance group with disposal; legacy keys/prices, symbols and special riders protected');
