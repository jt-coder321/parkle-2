'use strict';
// Exercise actual Three.js materials, meshes, scene and instancing. A counting
// renderer isolates resource ownership without depending on a GPU or driver.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;require('../vendor/three.classic.js');
const source=fs.readFileSync('src/p_3d.js','utf8');
const cloned=new Set(),released=new Set(),sharedReleased=new Set();
const ctx=vm.createContext({THREE,console});
const T=THREE,clone=T.Material.prototype.clone;
T.Material.prototype.clone=function(){
 const m=clone.call(this);cloned.add(m);
 m.addEventListener('dispose',()=>{assert.ok(!released.has(m),'temporary material disposed twice');released.add(m)});
 return m;
};
try{
 vm.runInContext(source+`
 const COL=[{c:'#ea4242',d:'#a52727'},{c:'#2874d9',d:'#1d4c99'}],LIGHT=['#ff9797','#83b8ff'],LIMO=10,RIDER_R=4;
 let save={eq:{hat:'none'}},dep=0,LH=800,s=1,W=400,H=800,ox=0,camY=0;
 const scene=new THREE.Scene(),sun=new THREE.DirectionalLight(),cam=new THREE.OrthographicCamera();
 let renders=0;
 G3={T:THREE,scene,sun,cam,R:{render(){renders++}},vq:[],rq:[],meshes:new Map(),mats:{},geos:{}};
 makeRiders3d();
 this.G=G3;this.draw=(v)=>{G3.vq=v.map(([b,a])=>[b,100,400,0,32,18,{},a]);draw3d(0)};
 this.renderCount=()=>renders;`,ctx);
 const {G,draw}=ctx,car=(cap=8)=>({cap,color:0,st:'lot',hd:0,sz:[32,18]});
 const opaque=car(),first=car();
 draw([[opaque,1],[first,.5]]);
 assert.ok(cloned.size>10,'split half really clones materials');
 for(const m of Object.values(G.mats))m.addEventListener('dispose',()=>sharedReleased.add(m));
 const original=cloned.size;
 draw([[opaque,1],[first,.5]]);assert.equal(cloned.size,original,'no new clones for unchanged dim frame');
 const dim=G.meshes.get(first);
 const oldClones=Array.from(cloned);
 assert.ok(oldClones.every(m=>m.transparent&&m.opacity===.5),'identical dim opacity');
 draw([[opaque,1],[first,1]]);
 assert.ok(oldClones.every(m=>released.has(m)),'opening split must release every temporary material');
 draw([[opaque,1],[first,1]]);
 assert.equal(G.meshes.get(first).dim||0,0);
 // A color change while dim may overwrite a clone with a shared material.
 // Disposal must track all original clones, not only current mesh materials.
 for(let i=0;i<80;i++){
  const b=car();draw([[opaque,1],[b,.5]]);
  b.color=1;draw([[opaque,1],[b,.5]]);
  if(i%3===0){b.cap=16;draw([[opaque,1],[b,.5]])}
  draw([[opaque,1]]);
  assert.equal(cloned.size,released.size,'temporary materials retained at cycle '+i);
  assert.equal(G.meshes.size,1);
 }
 assert.equal(sharedReleased.size,0,'shared car materials remain alive');
 assert.ok(Object.values(G.pool).every(p=>p.length<=60),'pool bound preserved');
 assert.ok(ctx.renderCount()>240);
 console.log('PASS 80 split-level material churn cycles; '+cloned.size+' clones allocated, '+released.size+' released; no shared disposals or pool growth');
}finally{T.Material.prototype.clone=clone}
