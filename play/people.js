/* Mind Cases – realistic people.
   Bodies: Quaternius "Universal Base Characters" (CC0, quaternius.com), shrunk to ~0.5 MB each and
   loaded from GitHub (not inside the app). Clothes are painted on the body in the shader by body
   region (trousers, coat, shirt, tie, shoes), plus a coat tail, hair and a detective hat.
   The city keeps its old block person as the controller: its leg/arm rotations drive the real
   skeleton, so walking, sitting and swimming keep working. Only the people nearest the camera get
   the real body; everyone else stays light. If anything fails, the old person simply stays. */
import * as THREE from './three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {clone as skClone} from './vendor/SkeletonUtils.js';

const BASE=(/^(localhost|127\.)/.test(location.hostname)&&location.port!=='')?'./models/':'https://mindcasesdaily.github.io/mindcases/play/models/';
export const REAL={ready:false,failed:false,max:10};
const TPL={};            // m / f templates
const LIST=[];           // every person made by the city
const SC=1.45;           // real body (1.8 m) → city person size

function load(u){return new Promise((ok,no)=>new GLTFLoader().load(BASE+u,ok,undefined,no))}

/* ---------- clothes in the shader ---------- */
const CLOTH_VS=`varying vec3 vBP;
`;
const CLOTH_FS=`varying vec3 vBP;uniform vec3 cCoat,cPants,cShirt,cTie,cShoe,cSkin;uniform float cFem,cWrist,cNeck,cOn;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float cloth=0.;vec3 clothCol=vec3(0.);
void clothMask(){float y=vBP.y,ax=abs(vBP.x),z=vBP.z;
  float arm=step(.2,ax)*step(1.22,y);
  float sleeve=arm*step(ax,cWrist);
  float torso=(1.-arm)*step(.97,y)*step(y,cNeck+max(0.,ax-.065)*2.2);
  float legs=(1.-arm)*step(.085,y)*step(y,.97);
  float shoe=step(y,.085);
  vec3 c=cCoat*sleeve+cCoat*torso+cPants*legs+cShoe*shoe;
  float vee=torso*step(0.,z)*step(1.22,y)*step(ax,(y-1.22)*.3)*step(y,cNeck+.01);
  c=mix(c,cShirt,vee);
  float tie=vee*step(ax,.016+(1.45-y)*.02)*step(y,1.44)*(1.-cFem);
  c=mix(c,cTie,tie);
  float cuff=sleeve*step(cWrist-.035,ax);c*=1.-cuff*.25;
  float belt=legs*step(.9,y)*(1.-cFem);c=mix(c,vec3(.08,.06,.05),belt*.85);
  cloth=clamp(sleeve+torso+legs+shoe,0.,1.)*cOn;
  float n=h3(floor(vBP*260.))*.08+h3(floor(vBP*60.))*.06;
  clothCol=c*(.92+n);}
`;
function dress(mat,u){mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u);
    s.vertexShader=CLOTH_VS+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBP=position;');
    s.fragmentShader=CLOTH_FS+s.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\nclothMask();diffuseColor.rgb=mix(diffuseColor.rgb*cSkin,clothCol,cloth);')
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.88,cloth);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,cloth*.9));')};
  mat.customProgramCacheKey=()=>'mcCloth1'}

/* ---------- accessories ---------- */
function hatMesh(col,band){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:col,roughness:.75}),b=new THREE.MeshStandardMaterial({color:band,roughness:.6});
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.2,.012,24),m);g.add(brim);
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(.095,.115,.11,20),m);crown.position.y=.06;crown.scale.z=.9;g.add(crown);
  const dent=new THREE.Mesh(new THREE.BoxGeometry(.016,.02,.12),new THREE.MeshStandardMaterial({color:new THREE.Color(col).multiplyScalar(.6)}));dent.position.y=.115;g.add(dent);
  const r=new THREE.Mesh(new THREE.CylinderGeometry(.118,.118,.026,20),b);r.position.y=.02;r.scale.z=.9;g.add(r);return g}
function coatTail(col,fem,half){const pts=fem?[[.15,1.0],[.19,.8],[.23,.5]]:[[.165,.98],[.2,.78],[.225,.56]];
  /* half 1: +x side, half -1: -x side; small gap at the front, overlap at the back */
  const geo=half>0?new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),12,Math.PI*.1,Math.PI*.95):new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),12,Math.PI*.95,Math.PI*.95);
  const m=new THREE.MeshStandardMaterial({color:col,roughness:.88,side:THREE.DoubleSide});const t=new THREE.Mesh(geo,m);t.scale.z=.78;return t}

/* attach something placed in body (model) space to a bone so it follows it */
function toBone(model,bone,obj){model.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(model.matrixWorld).invert().multiply(bone.matrixWorld).invert();obj.applyMatrix4(inv);bone.add(obj)}

/* ---------- templates ---------- */
function prep(gltf,fem){const root=gltf.scene;root.updateMatrixWorld(true);
  const bones={};root.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.frustumCulled=false}});
  const inv=new THREE.Matrix4().copy(root.matrixWorld).invert();
  const W={},side={};for(const k in bones){const m=new THREE.Matrix4().multiplyMatrices(inv,bones[k].matrixWorld);const q=new THREE.Quaternion(),p=new THREE.Vector3();m.decompose(p,q,new THREE.Vector3());W[k]=q;side[k]=p.x}
  return {root,W,side,fem}}

export function loadPeople(){if(REAL.p)return REAL.p;
  REAL.p=Promise.all([load('man.glb'),load('woman.glb'),load('Hair_SimpleParted.glb'),load('Hair_Long.glb'),load('Hair_Buns.glb')]).then(([m,f,h1,h2,h3])=>{
    TPL.m=prep(m,false);TPL.f=prep(f,true);TPL.hair=[h1.scene,h2.scene,h3.scene];REAL.ready=true;upgradeAll()}).catch(e=>{REAL.failed=true;console.warn('people',e)});
  return REAL.p}

/* ---------- build one real person ---------- */
const DEF={coat:0x7a5230,hat:0x2a2a2a,skin:0xc68a5a,pants:0x22263a,band:0xb8452e,hair:0x1a1410};
function build(o){const fem=!!o.female,T=fem?TPL.f:TPL.m;const model=skClone(T.root);const bones={};model.traverse(b=>{if(b.isBone)bones[b.name]=b});
  const sk=new THREE.Color(o.skin??DEF.skin),ref=new THREE.Color(0xa8724a);
  const u={cCoat:{value:new THREE.Color(o.coat??DEF.coat)},cPants:{value:new THREE.Color(o.pants??DEF.pants)},cShirt:{value:new THREE.Color(fem?(o.coat??DEF.coat):0xf2efe8).multiplyScalar(fem?1.15:1)},
    cTie:{value:new THREE.Color(o.band??DEF.band)},cShoe:{value:new THREE.Color(0x1d1611)},cSkin:{value:new THREE.Color(Math.min(1.6,sk.r/ref.r),Math.min(1.6,sk.g/ref.g),Math.min(1.6,sk.b/ref.b))},
    cFem:{value:fem?1:0},cWrist:{value:fem?.6:.68},cNeck:{value:fem?1.44:1.5},cOn:{value:1}};
  model.traverse(m=>{if(!m.isMesh)return;m.material=m.material.clone();const nm=(m.material.name||'')+(m.name||'');
    if(/Superhero|Retopology/i.test(nm))dress(m.material,u);m.castShadow=true;m.userData.noXray=true});
  model.updateMatrixWorld(true);
  const head=bones.Head,hair=TPL.hair[fem?(o.noHat?2:1):0].clone(true);hair.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.color=new THREE.Color(o.hair??DEF.hair).multiplyScalar(2.2)}});
  if(head)toBone(model,head,hair);
  if(!o.noHat&&head){const h=hatMesh(o.hat??DEF.hat,o.band??DEF.band);h.position.set(0,fem?1.715:1.765,-.005);toBone(model,head,h)}
  for(const h of [1,-1]){const t=coatTail(new THREE.Color(o.coat??DEF.coat),fem,h);const bn=bones[(T.side.thigh_l>0)===(h>0)?"thigh_l":"thigh_r"];if(bn)toBone(model,bn,t);else model.add(t)}
  const wrap=new THREE.Group();wrap.add(model);wrap.scale.setScalar(SC);
  const pick=(base,s)=>{const k1=base+'_l',k2=base+'_r';return (T.side[k1]<0)===(s<0)?k1:k2};
  wrap.userData.rig={T,bones,legL:pick('thigh',-1),legR:pick('thigh',1),armL:pick('upperarm',-1),armR:pick('upperarm',1)};
  return wrap}

/* drive bones from the old person's limb rotations: local = Wp^-1 · Rp^-1 · Rs · Wp · Lbind */
const _q=new THREE.Quaternion(),_a=new THREE.Quaternion(),_b=new THREE.Quaternion(),_e=new THREE.Euler(),X=new THREE.Vector3(1,0,0),Z=new THREE.Vector3(0,0,1);
function setB(rig,name,Rs,Rp){const b=rig.bones[name];if(!b)return;const T=rig.T,par=b.parent&&b.parent.name;const Wp=T.W[par]||new THREE.Quaternion();
  if(!b.userData.L)b.userData.L=b.quaternion.clone();
  _q.copy(Wp).invert();_a.copy(Rp).invert();_q.multiply(_a).multiply(Rs).multiply(Wp).multiply(b.userData.L);b.quaternion.copy(_q)}
const I=new THREE.Quaternion();
function pose(rig,ud){const sw=(n)=>n.replace(/_(l|r)$/,'');
  for(const [leg,th] of [[ud.legL,rig.legL],[ud.legR,rig.legR]]){const a=leg?leg.rotation.x:0;const sit=a<-.9;const s=th.slice(-2);
    const Rt=new THREE.Quaternion().setFromAxisAngle(X,a);const bend=sit?0:Math.max(0,a)*.9+Math.abs(a)*.25;const Rc=sit?I:new THREE.Quaternion().setFromAxisAngle(X,a+bend);
    setB(rig,th,Rt,I);setB(rig,'calf'+s,Rc,Rt);setB(rig,'foot'+s,sit?Rc:I,Rc)}
  for(const [arm,ua] of [[ud.armL,rig.armL],[ud.armR,rig.armR]]){const a=arm?arm.rotation.x:0;const s=ua.slice(-2);const side=Math.sign(rig.T.side[ua]||1);
    const down=new THREE.Quaternion().setFromAxisAngle(Z,-side*1.34);
    const Ru=new THREE.Quaternion().setFromAxisAngle(X,a).multiply(down);
    const Rl=new THREE.Quaternion().setFromAxisAngle(X,a-.22-Math.max(0,-a)*.4).multiply(down);
    setB(rig,ua,Ru,I);setB(rig,'lowerarm'+s,Rl,Ru);setB(rig,'hand'+s,Rl,Rl)}}

/* ---------- city hooks ---------- */
export function track(g,o){if(!g||(o&&o.scale&&o.scale<.8))return g;LIST.push({g,o:o||{},real:null,on:false,lost:0});if(REAL.ready)upgradeAll();return g}
export function untrackDead(){for(let i=LIST.length-1;i>=0;i--){const e=LIST[i];if(e.g.parent){e.lost=0;continue}if(++e.lost>25){if(e.real)dispose(e.real);LIST.splice(i,1)}}}
function dispose(w){w.traverse(m=>{if(m.isMesh&&m.material&&m.material.dispose)m.material.dispose()})}
function setOn(e,on){if(e.on===on)return;e.on=on;
  if(on&&!e.real){try{e.real=build(e.o);e.real.traverse(m=>{if(m.isSkinnedMesh)m.onBeforeRender=()=>pose(e.real.userData.rig,e.g.userData)});e.g.add(e.real)}catch(err){console.warn('real person',err);e.on=false;return}}
  if(e.real)e.real.visible=on;
  for(const c of e.g.children){if(c===e.real)continue;if(c.isMesh||c.isGroup){if(c.userData.realKeep)continue;c.visible=!on}}}
function upgradeAll(){/* real bodies are switched on by distance in realFrame */}
let tAcc=0;const _v=new THREE.Vector3();
let lastRoot=null;
export function realFrame(dt,cam,player,root){if(!REAL.ready)return;tAcc+=dt;if(root!==lastRoot){lastRoot=root;tAcc=1}if(tAcc<.4)return;tAcc=0;untrackDead();
  const cp=cam.position,list=[];for(const e of LIST){if(!e.g.parent){continue}e.g.getWorldPosition(_v);const d=_v.distanceTo(cp);let vis=true;let p=e.g,top=e.g;while(p){if(p.visible===false){vis=false}top=p;p=p.parent}if(root&&top!==root)vis=false;
    list.push([e.g===player?-1:d,e,vis])}
  list.sort((a,b)=>a[0]-b[0]);let n=0;
  for(const [d,e,vis] of list){const on=vis&&d<55&&n<REAL.max;if(on)n++;setOn(e,on)}}
export function forget(g){const i=LIST.findIndex(e=>e.g===g);if(i>=0){const e=LIST[i];if(e.real)dispose(e.real);LIST.splice(i,1)}}
