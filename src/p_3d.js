let G3=null;const K3=.72,RS3=2.2; // how far height lifts things up the screen
function want3d(){return save.g3!==false}
function init3d(){
 if(G3||!want3d()||typeof window==='undefined'||!window.THREE||!document.createElement)return;
 try{
  const T=window.THREE,gl=document.createElement('canvas'),ov=document.createElement('canvas');
  for(const c of[gl,ov]){c.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none';}
  const R=new T.WebGLRenderer({canvas:gl,antialias:true,alpha:true,powerPreference:'high-performance'});
  if(!R.getContext())throw new Error('no webgl');
  cv.after(gl);gl.after(ov);gl.addEventListener('webglcontextlost',e=>{e.preventDefault();if(G3){G3.on=false;gl.style.display=ov.style.display='none';bg=null}});
  R.setClearColor(0x000000,0);R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.0;
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,10);cam.matrixAutoUpdate=false;
  // soft studio light so paint gets a gentle sheen (no extra files)
  const es=new T.Scene(),sg=new T.SphereGeometry(50,24,12),p=sg.attributes.position,cols=[],ca=new T.Color(),top=new T.Color('#a8d8ff'),hor=new T.Color('#ffffff'),bot=new T.Color('#7da35e');
  for(let i=0;i<p.count;i++){const y=p.getY(i)/50;if(y>0)ca.copy(hor).lerp(top,Math.pow(y,.6));else ca.copy(hor).lerp(bot,Math.min(1,-y*3));cols.push(ca.r,ca.g,ca.b)}
  sg.setAttribute('color',new T.Float32BufferAttribute(cols,3));es.add(new T.Mesh(sg,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
  const pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(es,.03).texture;pm.dispose();scene.environmentIntensity=.5;
  const hemi=new T.HemisphereLight('#f2f8ff','#7c9a5c',1.25);scene.add(hemi);
  const sun=new T.DirectionalLight('#fff3dc',2.3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.4;sun.shadow.radius=2.5;
  scene.add(sun);scene.add(sun.target);
  const shadowPlane=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:.26}));shadowPlane.rotation.x=-Math.PI/2;shadowPlane.receiveShadow=true;scene.add(shadowPlane);
  G3={T,R,gl,ov,ovx:ov.getContext('2d'),scene,cam,sun,shadowPlane,on:true,rec:false,vq:[],rq:[],meshes:new Map(),mats:{},geos:{},frames:0,slow:0,
   resize:resize3d,draw:draw3d};
  makeRiders3d();resize3d();
 }catch(e){G3=null;try{console.warn('3D off',e)}catch(_){}}
}
function set3d(on){save.g3=on;persist();if(on){if(!G3)init3d();else{G3.on=true;G3.gl.style.display=G3.ov.style.display='block';resize3d()}}else if(G3){G3.on=false;G3.gl.style.display=G3.ov.style.display='none'}bg=null}
function resize3d(){if(!G3)return;const pr=Math.min(dpr,2);G3.R.setPixelRatio(pr);G3.R.setSize(W,H,false);G3.ov.width=Math.round(W*dpr);G3.ov.height=Math.round(H*dpr);
 const sp=G3.shadowPlane;sp.scale.set(W/s+200,LH*3,1);sp.position.set(200,0,LH/2);
 const sh=G3.sun.shadow.camera;sh.left=-LH*.9;sh.right=LH*.9;sh.top=LH*.9;sh.bottom=-LH*.9;sh.near=1;sh.far=LH*4;sh.updateProjectionMatrix()}
function camera3d(shx){const T=G3.T,c=G3.cam,el=Math.atan(1/K3),Rm=new T.Matrix4().makeRotationX(-el);
 const lo=-3*LH,R_=6*LH,P=new T.Matrix4().set(
  2*s/W,0,0,2*(ox+shx)/W-1,
  0,2*s*K3/H,-2*s/H,1-2*camY*s/H,
  0,-2/(K3*R_),-2/R_,1+2*lo/R_,
  0,0,0,1);
 c.matrix.copy(Rm);c.matrixWorld.copy(Rm);c.matrixWorldInverse.copy(Rm).invert();
 c.projectionMatrix.copy(P).multiply(Rm);c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
 const cz=LH*.55;G3.sun.position.set(200-LH*.55,LH*1.3,cz-LH*.75);G3.sun.target.position.set(200,0,cz);G3.sun.target.updateMatrixWorld()}
// ---- materials and shapes ----
function mat3(hex,r,m){const k=hex+'|'+r+'|'+m,M=G3.mats;return M[k]||(M[k]=new G3.T.MeshStandardMaterial({color:hex,roughness:r,metalness:m}))}
function matE(hex,em,i){const k='e|'+hex+'|'+em+'|'+i,M=G3.mats;return M[k]||(M[k]=new G3.T.MeshStandardMaterial({color:hex,roughness:.3,metalness:0,emissive:em,emissiveIntensity:i}))}
function rbox3(wx,lz,h,r){const T=G3.T,bv=Math.min(.06*Math.max(wx,lz),h*.32,2.6),W_=wx/2-bv,L_=lz/2-bv,rr=Math.max(.01,Math.min(r,W_-.01,L_-.01));
 const sh=new T.Shape();sh.moveTo(-W_+rr,-L_);sh.lineTo(W_-rr,-L_);sh.quadraticCurveTo(W_,-L_,W_,-L_+rr);sh.lineTo(W_,L_-rr);sh.quadraticCurveTo(W_,L_,W_-rr,L_);sh.lineTo(-W_+rr,L_);sh.quadraticCurveTo(-W_,L_,-W_,L_-rr);sh.lineTo(-W_,-L_+rr);sh.quadraticCurveTo(-W_,-L_,-W_+rr,-L_);
 const g=new T.ExtrudeGeometry(sh,{depth:Math.max(.01,h-2*bv),bevelEnabled:true,bevelThickness:bv,bevelSize:bv,bevelSegments:2,curveSegments:4});g.rotateX(-Math.PI/2);g.translate(0,bv,0);g.computeVertexNormals();return g}
function geo3(k,f){return G3.geos[k]||(G3.geos[k]=f())}
const vehKind=b=>b.dropBus?99:b.color===LIMO?6:(b.cap||(b.len>=7?40:b.len===6?24:b.len===5?16:8));
function buildVeh3(kind){const T=G3.T,g=new T.Group(),body=new T.Group();g.add(body);
 const L_={8:32,16:40,24:48,40:58,6:52,99:64}[kind]||32,W_=kind===99?21:kind>=40?20:18,parts={paint:[],light:[],hub:[],head:[],tail:[],dots:[],half:[],seam:[]};
 const glass=mat3('#1f2a48',.1,.5),rub=mat3('#1b1e27',.85,0),head=mat3('#fffbe6',.3,0),tail=mat3('#ff4a4a',.35,0),
  white=mat3('#ffffff',.35,0),gold=mat3('#ffcd3c',.3,.35),black=mat3('#141824',.5,0);
 const mk=(geo,m,x,y,z,kind2)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;body.add(o);if(kind2)parts[kind2].push(o);return o};
 const lift=3.2;let roof,bh;
 if(kind===99){bh=15; // drop-off coach: bold simple shapes, long slab body,
  // one window row, cream roof + single pod, windshield, double door
  mk(geo3('busb',()=>rbox3(L_,W_,bh,5)),null,0,lift,0,'paint');
  mk(geo3('busw',()=>rbox3(L_-14,W_+.8,5.4,1.8)),glass,-3,lift+bh-6.4,0);
  const pg=geo3('busp',()=>rbox3(3.2,1.2,5.6,.5));
  for(let i=0;i<4;i++)for(const sz of[-1,1])mk(pg,null,-L_/2+12+i*(L_-24)/4,lift+bh-6.4,sz*(W_/2+.25),'paint'); // 5-window row
  mk(geo3('busc',()=>rbox3(L_-6,W_+.7,1.9,1)),mat3('#ff7a59',.35,.05),0,lift+3.6,0); // one coral stripe
  mk(geo3('busr',()=>rbox3(L_-18,W_-6,2.8,4)),white,-4,lift+bh-.2,0);
  mk(geo3('buspod',()=>rbox3(20,9,2.6,3.5)),null,-6,lift+bh+1.8,0,'light');
  mk(geo3('busf',()=>rbox3(1.8,W_-3.5,8.5,.7)),glass,L_/2-.2,lift+bh-8,0);
  mk(geo3('busd',()=>rbox3(11,1.1,11.5,.6)),white,L_/2-16,lift+6.4,W_/2+.3);
  const dg2=geo3('busd2',()=>rbox3(4,.7,5.5,.5));
  mk(dg2,glass,L_/2-18.6,lift+9,W_/2+.75);mk(dg2,glass,L_/2-13.4,lift+9,W_/2+.75);
  roof=lift+bh+3.2;
 }else if(kind>=40){bh=19; // double-stacked: two window decks, gold waist, 12 black dots on top
  mk(geo3('d40b',()=>rbox3(L_,W_,bh,6)),null,0,lift,0,'paint');
  mk(geo3('d40w1',()=>rbox3(L_-9,W_+.7,4.6,1.6)),glass,-1,lift+bh-13.5,0);
  mk(geo3('d40w2',()=>rbox3(L_-9,W_+.7,4.6,1.6)),glass,-1,lift+bh-6.2,0);
  mk(geo3('d40g',()=>rbox3(L_-3,W_+.8,2,1)),gold,0,lift+bh-10,0);
  const dg=geo3('d40dot',()=>new T.CylinderGeometry(1.7,1.7,1.2,12));
  for(let i=0;i<6;i++)for(const sz of[-1,1])mk(dg,black,-L_/2+10+i*(L_-22)/5,lift+bh+.4,sz*W_*.22);
  mk(geo3('d40f',()=>rbox3(1.6,W_-3,8,.6)),glass,L_/2-.2,lift+bh-11,0);roof=lift+bh+1;
 }else if(kind>=24){bh=14; // coach: panoramic glass canopy with a white cross spine and rear spoiler
  mk(geo3('c24b',()=>rbox3(L_,W_,bh,6)),null,0,lift,0,'paint');
  mk(geo3('c24g',()=>rbox3(L_-13,W_-2.5,4.6,4)),glass,-2,lift+bh-3.4,0);
  mk(geo3('c24s1',()=>rbox3(L_-14,2.4,1.6,1)),white,-2,lift+bh+1.2,0);
  mk(geo3('c24s2',()=>rbox3(2.4,W_-3,1.6,1)),white,-2,lift+bh+1.2,0);
  mk(geo3('c24sp',()=>rbox3(3,W_-2,2.2,1)),null,-L_/2+2,lift+bh-1,0,'paint');
  mk(geo3('c24k',()=>rbox3(L_-4,W_+.3,2.2,2)),null,0,lift+1.2,0,'light');roof=lift+bh+2;
 }else if(kind>=16){bh=15; // shuttle: boxy and tall, white roof pod, door stripe
  mk(geo3('s16b',()=>rbox3(L_,W_,bh,5)),null,0,lift,0,'paint');
  mk(geo3('s16w',()=>rbox3(L_-10,W_+.7,5,1.6)),glass,-1,lift+bh-7.5,0);
  mk(geo3('s16p',()=>rbox3(15,10,3,3)),white,-2,lift+bh-.6,0);
  mk(geo3('s16d',()=>rbox3(L_-8,1.4,2.4,.8)),null,-1,lift+4.5,W_/2+.2,'light');
  mk(geo3('s16f',()=>rbox3(1.6,W_-3,7,.6)),glass,L_/2-.2,lift+bh-9,0);roof=lift+bh+2.4;
 }else if(kind===6){bh=7.5; // limo: long, low, gold stripe
  mk(geo3('l6b',()=>rbox3(L_,W_-1,bh,6)),null,0,lift,0,'paint');
  mk(geo3('l6g',()=>rbox3(20,W_-4.5,4.6,4)),glass,-2,lift+bh-.6,0);
  mk(geo3('l6s',()=>rbox3(L_-6,W_-.2,1.4,1)),gold,0,lift+3.4,0);roof=lift+bh+4;
 }else{bh=8;const ch=6.6,cf=L_*.14,cb=-L_*.3; // wagon: low bubble cabin with roof rails
  mk(geo3('w8b',()=>rbox3(L_,W_,bh,6.5)),null,0,lift,0,'paint');
  mk(geo3('w8c',()=>rbox3(cf-cb,W_-3.2,ch,5)),glass,(cf+cb)/2,lift+bh-.8,0);
  mk(geo3('w8r',()=>rbox3(cf-cb-4,W_-6,1.8,4)),null,(cf+cb)/2-.6,lift+bh-.8+ch-1,0,'paint');
  const rg=geo3('w8rail',()=>rbox3(cf-cb-3,1.3,1.3,.6));
  for(const sz of[-1,1])mk(rg,white,(cf+cb)/2-.6,lift+bh+ch+.4,sz*(W_/2-4.2));
  mk(geo3('w8k',()=>rbox3(L_-3,W_+.3,2,2)),null,0,lift+1,0,'light');roof=lift+bh+ch;
 }
 // Split Car: rear half repainted B with a white seam across the middle;
 // hidden unless the vehicle is a Split Car (paintVeh3 toggles + repaints)
 mk(geo3('half'+kind,()=>rbox3(L_/2+.2,W_+.3,bh+.18,5)),null,-L_/4+.1,lift-.08,0,'half');
 mk(geo3('seam'+kind,()=>rbox3(1.7,W_+.4,bh+.3,.7)),white,0,lift-.12,0,'seam');
 for(const m of[...parts.half,...parts.seam])m.visible=false;
 const hl=geo3('hl3',()=>new T.BoxGeometry(1,2.4,3.4)),tl=geo3('tl3',()=>new T.BoxGeometry(1,3.2,2.6));
 for(const sz of[-1,1]){mk(hl,head,L_/2-.05,lift+4.6,sz*(W_/2-3.4),'head');mk(tl,tail,-L_/2+.05,lift+(kind>=16?6:4.8),sz*(W_/2-2.8),'tail')}
 const revM=mk(geo3('rv3',()=>new T.BoxGeometry(1,2.6,3)),white,-L_/2+.05,lift+(kind>=16?6:4.8),0);revM.visible=false;revM.castShadow=false;parts.rev=revM;
 const wg=geo3('wh2',()=>{const q=new T.CylinderGeometry(3.9,3.9,3,16);q.rotateX(Math.PI/2);return q}),hg=geo3('hb2',()=>{const q=new T.CylinderGeometry(2.1,2.1,3.2,12);q.rotateX(Math.PI/2);return q});
 const dg=geo3('hd3',()=>new T.SphereGeometry(.85,8,6));
 const ax=kind===99?[-L_/2+10,-L_/2+20,L_/2-11]:kind>=24?[-L_/2+9,0,L_/2-10]:kind>=16?[-L_/2+8,L_/2-9]:[-L_/2+7,L_/2-7];
 for(const x of ax)for(const sz of[-1,1]){mk(wg,rub,x,3.9,sz*(W_/2-1.2));const h=new T.Mesh(hg,rub);h.position.set(x,3.9,sz*(W_/2-1));body.add(h);parts.hub.push(h);
  const dot=new T.Mesh(dg,white);dot.castShadow=false;dot.position.set(x+1.4,3.9,sz*(W_/2+.55));body.add(dot);parts.dots.push({m:dot,x,sz})}
 return{g,body,parts,L:L_,W:W_,roof,kind}}
function paintVeh3(V,hex,lt,dk,hex2){const key=hex+'|'+(hex2||'');if(V.hex===key)return;V.hex=key;const pm=mat3(hex,.28,.1);for(const m of V.parts.paint)m.material=pm;const lm=mat3(lt,.4,0);for(const m of V.parts.light)m.material=lm;const hm=mat3(dk||'#c9ced6',.35,.2);for(const m of V.parts.hub)m.material=hm;
 const hm2=hex2?mat3(hex2,.28,.1):null;for(const m of V.parts.half){m.visible=!!hex2;if(hm2)m.material=hm2}for(const m of V.parts.seam)m.visible=!!hex2}
// ---- riders: one instanced body and one instanced head ----
const SKIN3=['#fbe0c6','#f3c7a1','#e0a87e','#c08458','#97623d','#6b4428'];
function makeRiders3d(){const T=G3.T,N=1400;
 const bg_=new T.CapsuleGeometry(2.9,4.2,3,8);bg_.translate(0,5,0);const hg=new T.SphereGeometry(2.75,12,9);hg.translate(0,11.4,0);
 const bm=new T.MeshStandardMaterial({roughness:.55,metalness:0}),hm=new T.MeshStandardMaterial({roughness:.7,metalness:0});
 const B=new T.InstancedMesh(bg_,bm,N),Hd=new T.InstancedMesh(hg,hm,N);
 for(const m of[B,Hd]){m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);G3.scene.add(m)}
 const c=new T.Color();for(let i=0;i<N;i++){B.setColorAt(i,c.set('#888'));Hd.setColorAt(i,c.set(SKIN3[i%SKIN3.length]))}
 G3.rb=B;G3.rh=Hd;G3.rN=N;G3.hats=null}
// Each attire item is a small, vertex-colored geometry baked once on equip.
// Exactly one InstancedMesh, no per-rider objects/material switches or extra shadows.
function buildAttireGeometry(T,k){
 const pieces=[],N='#28364d',I='#eee4cf',G='#d8a53e';
 const add=(geo,col,x,y,z,sx=1,sy=1,sz=1,rz=0,rx=0,ry=0)=>{
  if(sx!==1||sy!==1||sz!==1)geo.scale(sx,sy,sz);if(rx)geo.rotateX(rx);if(ry)geo.rotateY(ry);if(rz)geo.rotateZ(rz);geo.translate(x,y,z);
  const flat=geo.index?geo.toNonIndexed():geo;if(flat!==geo)geo.dispose();const c=new T.Color(col),pos=flat.attributes.position;
  const v=new Float32Array(pos.count*3);for(let j=0;j<pos.count;j++){v[3*j]=c.r;v[3*j+1]=c.g;v[3*j+2]=c.b}
  flat.setAttribute('color',new T.BufferAttribute(v,3));pieces.push(flat);
 };
 const ball=(c,x,y,z,a,b,d)=>add(new T.SphereGeometry(1,8,5),c,x,y,z,a,b,d);
 const cyl=(c,x,y,z,t,b,h,n=10)=>add(new T.CylinderGeometry(t,b,h,n,1),c,x,y,z);
 const box=(c,x,y,z,w,h,d,rz=0,ry=0)=>add(new T.BoxGeometry(w,h,d),c,x,y,z,1,1,1,rz,0,ry);
 const hoop=(c,x,y,z,r,t)=>add(new T.TorusGeometry(r,t,4,12),c,x,y,z,1,1,1,0,Math.PI/2);
 const strap=(c,points,r)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),6,r,4,false),c,0,0,0);
 switch(k){
 case 'cap':add(new T.SphereGeometry(2.35,10,5,0,Math.PI*2,0,Math.PI/2),'#32425c',0,13,0,1,.72,1);ball(N,0,13.02,1.65,2.16,.27,1.4);ball(I,0,14.72,0,.27,.2,.27);box(I,0,13.9,2.08,.92,.46,.12);break;
 case 'flower':for(let j=0;j<5;j++){const a=j*Math.PI*2/5;ball('#fff2dc',1.48+Math.cos(a)*.48,13.45+Math.sin(a)*.48,1.55,.5,.5,.28)}ball(G,1.48,13.45,1.83,.32,.32,.22);break;
 case 'party':cyl('#e8bd6b',0,14.3,0,.25,1.65,2.75);hoop(I,0,13.45,0,1.34,.13);hoop(I,0,14.28,0,.92,.11);ball(I,0,15.88,0,.32,.32,.32);break;
 case 'tophat':cyl(N,0,13.35,0,2.4,2.4,.36);cyl('#303746',0,14.7,0,1.64,1.48,2.38);cyl('#a79478',0,13.85,0,1.50,1.5,.4);break;
 case 'crown':cyl(G,0,13.6,0,1.95,2.08,.55);for(let j=0;j<5;j++){const a=j*2*Math.PI/5;add(new T.ConeGeometry(.7,1.35,3),'#eac25c',Math.cos(a)*1.7,14.2,Math.sin(a)*1.7,1,1,1,0,0,-a)}hoop('#f0d17d',0,13.35,0,1.9,.12);break;
 case 'bucket':cyl('#a0ae90',0,14.03,0,1.97,2.18,1.62);cyl('#9bad8b',0,13.24,0,2.18,2.60,.54);hoop('#74836e',0,13.62,0,2.10,.1);break;
 case 'beanie':add(new T.SphereGeometry(2.35,10,5,0,Math.PI*2,0,Math.PI/2),'#9d9c96',0,12.9,0,1,.95,1);cyl('#7a7c78',0,13.02,0,2.36,2.3,.62,12);ball('#c8c2b5',0,15.22,0,.42,.4,.42);break;
 case 'beret':add(new T.SphereGeometry(1,10,5),'#4c4851',-.25,14.04,-.04,2.45,.83,2.2,.16);cyl('#3d3941',-.15,13.38,0,1.81,1.92,.3);ball('#3d3941',-.42,14.87,-.1,.19,.22,.19);break;
 case 'fedora':cyl('#b99d76',0,13.35,0,2.55,2.55,.3);ball('#c9b391',0,14.18,0,1.87,1.38,1.58);cyl('#615748',0,13.7,0,1.87,1.89,.48);break;
 case 'bow':box(N,-.73,8.54,2.44,1.25,.72,.27,-.22);box(N,.73,8.54,2.44,1.25,.72,.27,.22);ball(I,0,8.54,2.62,.28,.29,.19);break;
 case 'scarf':hoop('#e5d1ad',0,8.85,0,2.27,.32);box('#ddc39a',.5,7.86,2.75,.74,1.48,.25,-.3);break;
 case 'satchel':box('#a37b53',2.35,5.4,1.0,1.70,1.98,1.0,-.12);box('#d3b58a',2.35,5.96,1.49,1.6,.64,.25,-.12);box(G,2.35,5.68,1.64,.25,.24,.12);strap(I,[[-1.7,8.8,1.2],[-.7,7.8,2.5],[.65,6.5,2.65],[2.1,6,1.4]],.14);break;
 case 'backpack':box('#a59580',0,6.5,-2.33,3.25,3.5,1.2);box(I,0,6.15,-2.96,2.3,1.10,.24);for(const side of [-1,1])strap('#d4c6a7',[[side*1.52,8.8,-1.35],[side*1.75,8.7,.15],[side*1.75,7.7,2.0],[side*1.8,5.5,2.05]],.19);break;
 case 'vest':for(const side of [-1,1]){box('#c3aa82',side*2.15,5.85,1.65,.82,3.7,.24,side*.15,side*.62);strap(I,[[side*1.9,8.0,1.4],[side*2.05,7,2],[side*2.01,4.1,2]],.10)}break;
 case 'headphones':add(new T.TorusGeometry(2.55,.18,4,12,Math.PI),N,0,11.65,0);for(const side of [-1,1]){ball('#354356',side*2.55,11.65,0,.48,.75,.62);ball('#d3ccb7',side*2.76,11.65,0,.18,.57,.42)}break;
 case 'cuffs':for(const side of [-1,1]){box(I,side*2.38,4.5,1.32,.62,.65,.35,0,side*.5);box(G,side*2.45,4.48,1.54,.18,.18,.10)}break;
 default:return null;
 }
 const total=pieces.reduce((n,g)=>n+g.attributes.position.count,0),pos=new Float32Array(total*3),norm=new Float32Array(total*3),color=new Float32Array(total*3);let off=0;
 for(const g of pieces){pos.set(g.attributes.position.array,off);norm.set(g.attributes.normal.array,off);color.set(g.attributes.color.array,off);off+=g.attributes.position.array.length;g.dispose()}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(pos,3));out.setAttribute('normal',new T.BufferAttribute(norm,3));out.setAttribute('color',new T.BufferAttribute(color,3));out.computeBoundingBox();out.computeBoundingSphere();return out
}
function hats3d(){const T=G3.T,k=save.eq&&save.eq.hat;if(G3.hatK===k)return;G3.hatK=k;
 if(G3.hats){G3.scene.remove(G3.hats);G3.hats.geometry.dispose();G3.hats.material.dispose();G3.hats.dispose();G3.hats=null}
 const g=buildAttireGeometry(T,k);if(!g)return;
 const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.58}),G3.rN);m.frustumCulled=false;m.castShadow=false;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);G3.scene.add(m);G3.hats=m
}
// called from render() while recording
function rid3(x,y,ci,k,lift,hx,hy,lean){G3.rq.push(x,y,ci,k||1,lift||0,hx||0,hy||0,lean||0)}
function veh3(b,x,y,a,len,wid,o,alpha){G3.vq.push([b,x,y,a,len,wid,o||{},alpha])}
const _m4={},_c3={};
// Dimmed split cars own only these cloned materials. Geometry and cached
// opaque materials are shared; disposing those would break other vehicles.
function releaseDim3(V){if(V.dimMats){for(const m of V.dimMats)m.dispose();V.dimMats=null}}
function draw3d(shx){const T=G3.T;camera3d(shx||0);
 // riders
 const m=_m4.m||(_m4.m=new T.Matrix4()),q=_m4.q||(_m4.q=new T.Quaternion()),sc=_m4.s||(_m4.s=new T.Vector3()),ps=_m4.p||(_m4.p=new T.Vector3()),col=_c3.c||(_c3.c=new T.Color());
 const rq=G3.rq,RQ=8,n=Math.min(G3.rN,rq.length/RQ),ax=_m4.a||(_m4.a=new T.Vector3());hats3d();let hn=0;
 for(let i=0;i<n;i++){const o=i*RQ,x=rq[o],y=rq[o+1],ci=rq[o+2],k=rq[o+3]*RS3,lift=rq[o+4],hx=rq[o+5],hy=rq[o+6],lean=rq[o+7];
  ps.set(x,lift,y+RIDER_R*.8);sc.set(k,k,k);if(lean>0&&(hx||hy)){ax.set(hy,0,-hx).normalize();q.setFromAxisAngle(ax,lean)}else q.set(0,0,0,1);m.compose(ps,q,sc);G3.rb.setMatrixAt(i,m);G3.rh.setMatrixAt(i,m);if(G3.hats&&ci!==LIMO&&ci<COL.length)G3.hats.setMatrixAt(hn++,m);
  const hex=ci<COL.length?COL[ci].c:'#9aa0b4';G3.rb.setColorAt(i,col.set(hex));G3.rh.setColorAt(i,col.set(ci<COL.length?LIGHT[ci]:'#c4c8d4'))}
 G3.rb.count=G3.rh.count=n;if(G3.hats)G3.hats.count=hn;
 G3.rb.instanceMatrix.needsUpdate=G3.rh.instanceMatrix.needsUpdate=true;if(G3.hats)G3.hats.instanceMatrix.needsUpdate=true;if(G3.rb.instanceColor)G3.rb.instanceColor.needsUpdate=true;if(G3.rh.instanceColor)G3.rh.instanceColor.needsUpdate=true;
 // vehicles
 const seen=new Set(),want=new Set(G3.vq.map(q=>q[0]));
 const pool=G3.pool||(G3.pool={}),park=V=>{G3.scene.remove(V.g);const q=pool[V.kind]||(pool[V.kind]=[]);if(V.dim)releaseDim3(V);else if(q.length<60){V.hex=null;q.push(V)}};
 for(const[key,V]of G3.meshes)if(!want.has(key)){park(V);G3.meshes.delete(key)}
 for(const[b,x,y,a,len,wid,o,alpha]of G3.vq){const kind=vehKind(b),key=b;let V=G3.meshes.get(key);
  if(!V||V.kind!==kind){if(V)park(V);V=(pool[kind]||(pool[kind]=[])).pop()||buildVeh3(kind);G3.meshes.set(key,V);G3.scene.add(V.g)}
  seen.add(key);V.g.visible=true;
  const hid=b.hid&&b.st==='lot',lk=b.lock>dep&&b.st==='lot',ci=b.pc!==undefined?b.pc:b.color;
  paintVeh3(V,lk?'#f3f4f8':hid?'#a3a8ba':COL[ci].c,lk?'#e3e6ef':hid?'#c8ccd8':LIGHT[ci],lk?'#c3c7d6':hid?'#717790':COL[ci].d,!hid&&!lk&&b.sc!==undefined?COL[b.sc].c:null);
  if(!V.dim){const moving=!hid&&!lk&&!b.lift&&((b.st==='drive'||b.st==='leave'||b.st==='back'||b.dropBus)||b.drv>0||b.roll>0),brk=hid||lk?0:(b.brk||0);
   const hm=moving?matE('#fffbe0','#ffedb0',.85):mat3('#fffbe6',.3,0),tm=brk>.15?matE('#ff2222','#ff1a1a',1.1):mat3('#ff4a4a',.35,0);
   for(const m of V.parts.head)m.material=hm;for(const m of V.parts.tail)m.material=tm;
   if(V.parts.rev){V.parts.rev.visible=!hid&&!lk&&!!b.rv;if(V.parts.rev.visible)V.parts.rev.material=matE('#ffffff','#ffffff',.7)}
   const ha=(b.hub||0)*.03,dotOn=(b.st==='drive'||b.st==='leave'||b.st==='back'||b.dropBus)&&!b.lift&&!hid&&!lk;
   for(const d of V.parts.dots){d.m.visible=dotOn;if(dotOn)d.m.position.set(d.x+Math.cos(ha)*1.4,3.9+Math.sin(ha)*1.4,d.sz*(V.W/2+.55))}}
  let k=1+(o.lift||0)*.25;if(b.pop!==undefined&&b.pop<1)k*=1+.22*Math.sin(b.pop*Math.PI)*(1-b.pop*.5);
  const sq=b.squ||0,sx=len/V.L*k,sz=wid/V.W*k,sy=sz*(1-.14*Math.sin(sq*Math.PI*2)*sq);
  const roofH=V.roof*sy,lift=(o.lift||0)*wid*1.1;
  V.g.position.set(x,lift,y+K3*(roofH+lift)*.92);V.g.rotation.set(0,-a,0);V.g.scale.set(sx,sy,sz);
  V.body.rotation.z=sq>0?Math.sin(sq*Math.PI*3)*sq*.05:0;
  if(alpha<1&&!V.dim){V.dim=1;V.dimMats=[];for(const m of V.parts.head)m.material=mat3('#fffbe6',.3,0);for(const m of V.parts.tail)m.material=mat3('#ff4a4a',.35,0);if(V.parts.rev)V.parts.rev.visible=false;for(const d of V.parts.dots)d.m.visible=false;V.g.traverse(o_=>{if(o_.material){o_.material=o_.material.clone();V.dimMats.push(o_.material);o_.material.transparent=true;o_.material.opacity=.5}})}
  else if(alpha>=1&&V.dim){releaseDim3(V);V.dim=0;V.hex=null;G3.scene.remove(V.g);G3.meshes.delete(key)}}
 for(const[key,V]of G3.meshes)if(!seen.has(key)){G3.scene.remove(V.g);releaseDim3(V);G3.meshes.delete(key)}
 G3.R.render(G3.scene,G3.cam)}
function watch3d(dt){if(!G3||!G3.on||state!=='play')return;G3.frames++;if(G3.frames<90)return;G3.slow=G3.slow*.97+(dt>.045?1:0)*.03;
 if(G3.frames>400&&G3.slow>.6){set3d(false);save.g3auto=1;persist();try{toast('Flat look · 3D in Settings')}catch(e){}}}
