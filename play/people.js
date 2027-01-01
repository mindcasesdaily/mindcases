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
export const REAL={ready:false,failed:false,max:20};
const TPL={};            // m / f templates
const LIST=[];           // every person made by the city
const SC=1.45;           // real body (1.8 m) → city person size

function load(u){return new Promise((ok,no)=>new GLTFLoader().load(BASE+u,ok,undefined,no))}

/* ---------- clothes in the shader ---------- */
const CLOTH_VS=`varying vec3 vBP;
`;
const CLOTH_FS=`varying vec3 vBP;uniform vec3 cCoat,cPants,cShirt,cTie,cShoe,cSkin,cTrim;uniform float cFem,cWrist,cNeck,cOn,cType,cHem;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float cloth=0.;vec3 clothCol=vec3(0.);
void clothMask(){float y=vBP.y,x=vBP.x,ax=abs(x),z=vBP.z,t=cType;
  float arm=step(.2,ax)*step(1.22,y);
  float sl=cWrist;
  if(t>1.5&&t<2.5)sl=cFem>.5?.36:.41;
  if(t>2.5&&t<3.5)sl=cWrist-.13;
  if(t>3.5&&t<4.5)sl=.34;
  float sleeve=arm*step(ax,sl);
  float neckTop=cNeck+max(0.,ax-.06)*3.4+step(z,0.)*.025;
  float torso=(1.-arm)*step(.97,y)*step(y,neckTop);
  float legs=(1.-arm)*step(.085,y)*step(y,.97);
  float shoe=step(y,.085);
  vec3 c=cCoat*(sleeve+torso)+cPants*legs+cShoe*shoe;
  c=mix(c,cCoat,legs*step(cHem,y));
  float bare=0.;
  float front=step(0.,z);
  if(t<.5){
    float vee=torso*front*step(1.22,y)*step(ax,(y-1.22)*.3)*step(y,cNeck+.01);c=mix(c,cShirt,vee);
    float tie=vee*step(ax,.016+(1.45-y)*.02)*step(y,1.44)*(1.-cFem);c=mix(c,cTie,tie);
    float cuff=sleeve*step(cWrist-.035,ax);c*=1.-cuff*.25;
    float belt=legs*step(.9,y)*(1.-cFem);c=mix(c,vec3(.08,.06,.05),belt*.85);
  }else if(t<1.5){
    float plk=torso*front*step(ax,.014)*step(1.25,y);c=mix(c,cTrim,plk);
    float nk=torso*step(neckTop-.03,y);c=mix(c,cTrim,nk);
    float cuff=sleeve*step(cWrist-.03,ax);c=mix(c,cTrim,cuff*.7);
  }else if(t<2.5){
    float den=.82+.36*h3(floor(vec3(x*500.,y*18.,z*500.)));c=mix(c,c*den,legs);
    float logo=torso*front*step(length(vec2(x,y-1.32)),.055);c=mix(c,cTrim,logo);
    float hem=sleeve*step(sl-.02,ax);c*=1.-hem*.18;
    c=mix(c,vec3(.93,.93,.9),shoe);
  }else if(t<3.5){
    float plk=torso*front*step(ax,.01)*step(y,neckTop-.02);c=mix(c,cCoat*.78,plk);
    float col=torso*step(neckTop-.035,y);c=mix(c,cCoat*1.12,col);
    float roll=sleeve*step(sl-.04,ax);c=mix(c,cCoat*.85,roll);
    float belt=legs*step(.9,y);c=mix(c,vec3(.09,.06,.04),belt);
  }else if(t<4.5){
    float d=x-(-.17+.62*(y-1.));float pallu=(torso+legs*step(.8,y))*step(abs(d),.085);
    float edge=pallu*step(.06,abs(d));
    c=mix(c,cTrim,torso*(1.-pallu));
    c=mix(c,cCoat,pallu);c=mix(c,vec3(.95,.72,.25),edge);
    c=mix(c,cTrim,sleeve);
    bare=torso*step(y,1.16)*step(1.01,y)*(1.-pallu);
  }else if(t<5.5){
    float emb=torso*front*step(neckTop-.06,y)*step(ax,.11);c=mix(c,vec3(.95,.74,.3),emb*.85);
    float cuff=sleeve*step(cWrist-.04,ax);c=mix(c,vec3(.95,.74,.3),cuff*.8);
  }else{
    float inner=torso*front*step(ax,.07);c=mix(c,cShirt,inner);
    float zip=torso*front*step(abs(ax-.07),.006);c=mix(c,vec3(.75),zip);
    float cuff=sleeve*step(cWrist-.04,ax);c*=1.-cuff*.3;
    float den=.85+.3*h3(floor(vec3(x*500.,y*18.,z*500.)));c=mix(c,c*den,legs);
  }
  cloth=clamp(sleeve+torso+legs+shoe-bare,0.,1.)*cOn;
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
  mat.customProgramCacheKey=()=>'mcCloth3'}

/* ---------- accessories ---------- */
function hatMesh(col,band){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:col,roughness:.75}),b=new THREE.MeshStandardMaterial({color:band,roughness:.6});
  const brim=new THREE.Mesh(new THREE.CylinderGeometry(.19,.2,.012,24),m);g.add(brim);
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(.095,.115,.11,20),m);crown.position.y=.06;crown.scale.z=.9;g.add(crown);
  const dent=new THREE.Mesh(new THREE.BoxGeometry(.016,.02,.12),new THREE.MeshStandardMaterial({color:new THREE.Color(col).multiplyScalar(.6)}));dent.position.y=.115;g.add(dent);
  const r=new THREE.Mesh(new THREE.CylinderGeometry(.118,.118,.026,20),b);r.position.y=.02;r.scale.z=.9;g.add(r);return g}
function coatTail(col,fem,half,len,ov){const pts=len||(fem?[[.15,1.0],[.19,.8],[.23,.5]]:[[.165,.98],[.2,.78],[.225,.56]]);const o=ov||0;
  /* half 1: +x side, half -1: -x side; small gap at the front, overlap at the back */
  const geo=half>0?new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),12,Math.PI*(.1-o),Math.PI*(.95+o)):new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),12,Math.PI*.95,Math.PI*(.95+o));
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
    TPL.m=prep(m,false);TPL.f=prep(f,true);TPL.hair=[h1.scene,h2.scene,h3.scene];REAL.ready=true;upgradeAll();fightClips()}).catch(e=>{REAL.failed=true;console.warn('people',e)});
  return REAL.p}

/* ---------- build one real person ---------- */
const DEF={coat:0x7a5230,hat:0x2a2a2a,skin:0xc68a5a,pants:0x22263a,band:0xb8452e,hair:0x1a1410};
/* outfits: 0 detective coat, 1 kurta / kurti, 2 T-shirt + jeans, 3 shirt + trousers, 4 saree, 5 sherwani / salwar kameez, 6 jacket + jeans */
const SKINS=[0xc68a5a,0xb07a4e,0x8d5a3a,0xd9a27a,0x9c6a45,0xe0b090,0xa86f48];
const HAIRS=[0x1a1410,0x1a1410,0x2b1d14,0x3a2618,0x101010,0x8a8580];
const OUT={
  m:[[1,[0xf0ead8,0xe39a3b,0x8fb8de,0x7b8b4a,0x7a2632,0xf4f1ea],[0xeeeae0,0xe8e0cc,0x2a2a30],[0xc9a04a,0x6a4a2a,0x8a2a2a]],
     [2,[0xd2382f,0xf1c232,0x1f8a8a,0x202020,0xf2f2f2,0x2c3e78,0x6b3fa0],[0x2f4a78,0x34405a,0x1f2a40,0x50555c],[0xffffff,0xf1c232,0x222222]],
     [3,[0x9cc3e6,0xf4f4f0,0xe6a9b8,0xa8d8b9,0xb0b4ba,0xe8d9a8],[0x3a3d44,0x22252c,0x9a8460,0x5a4a3a],[0]],
     [6,[0x222222,0x5a3a22,0x3d5a85,0x55603a,0x7a2632],[0x2f4a78,0x2a2c32,0x34405a],[0]],
     [5,[0xf1e6c8,0x7a2632,0x1f3a5a,0xd9b45a],[0xf1ece0,0xe8dcc0],[0]]],
  f:[[1,[0xe0457b,0x2f9e8f,0xf1a33b,0x6b3fa0,0xd2382f,0x2c6fbf,0xf2d24a],[0xf1ece0,0x2a2a30,0xe8d4b8],[0xc9a04a,0xffffff]],
     [4,[0xc2185b,0xd32f2f,0xef6c00,0x2e7d32,0x283593,0x6a1b9a,0xf9a825,0x00838f],[0],[0xf2c14e,0x7a1030,0x1a237e,0x2e7d32]],
     [5,[0x00897b,0xad1457,0x5e35b1,0xf57c00,0x1565c0,0xc0ca33],[0xf5efe0,0xe8d4b8,0xfce4ec],[0]],
     [2,[0xffffff,0xf8bbd0,0x80cbc4,0xfff176,0x202020],[0x2f4a78,0x34405a],[0xe0457b,0x2c6fbf]],
     [3,[0xf4f4f0,0x9cc3e6,0xf8bbd0],[0x2a2a30,0x9a8460],[0]]]};
let SEQ=0;const rr=(k)=>{let h=(k*2654435761)>>>0;return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return (h>>>0)/4294967296}};
function outfit(o,fem){if(o._v)return o._v;return o._v=outfit0(o,fem)}
function outfit0(o,fem){if(o.kit){const R0=rr(++SEQ*7919+((o.kit.coat??0)|0));return Object.assign({type:3,trim:0,shirt:0xf2efe8,skin:SKINS[(R0()*SKINS.length)|0],hair:HAIRS[(R0()*HAIRS.length)|0],w:.96+R0()*.1,h:.97+R0()*.06,bun:false},o.kit)}if(!o.noHat||o.outfit===0)return {type:0};const R=rr(++SEQ*7919+((o.coat??0)|0));const pick=a=>a[(R()*a.length)|0];
  let L=OUT[fem?'f':'m'];if(o.rider)L=L.filter(x=>x[0]===2||x[0]===3||x[0]===6);const [type,cs,ps,ts]=L[(R()*L.length)|0];const old=R()<.15;
  const coat=pick(cs),pants=ps[0]===0?coat:pick(ps),trim=ts[0]===0?new THREE.Color(coat).multiplyScalar(.7).getHex():pick(ts);
  return {type,coat,pants,trim,shirt:type===6?pick([0xf2f2f2,0x9a9a9a,0x222222,0xd2382f]):0xf2efe8,skin:pick(SKINS),hair:old?0x9a958e:pick(HAIRS),
    w:.94+R()*.16+(old?.04:0),h:.95+R()*.08-(old?.03:0),bun:fem&&R()<.45}}
function build(o){const fem=!!o.female,T=fem?TPL.f:TPL.m;const model=skClone(T.root);const bones={};model.traverse(b=>{if(b.isBone)bones[b.name]=b});
  const v=outfit(o,fem),ty=v.type;
  const coatC=v.coat??o.coat??DEF.coat,pantsC=v.pants??o.pants??DEF.pants;
  const sk=new THREE.Color(v.skin??o.skin??DEF.skin),ref=new THREE.Color(0xa8724a);
  const u={cCoat:{value:new THREE.Color(coatC)},cPants:{value:new THREE.Color(pantsC)},cShirt:{value:ty?new THREE.Color(v.shirt):new THREE.Color(fem?coatC:0xf2efe8).multiplyScalar(fem?1.15:1)},
    cTie:{value:new THREE.Color(o.band??DEF.band)},cShoe:{value:new THREE.Color(ty===4?0x6a3a22:0x1d1611)},cSkin:{value:new THREE.Color(Math.min(1.6,sk.r/ref.r),Math.min(1.6,sk.g/ref.g),Math.min(1.6,sk.b/ref.b))},
    cTrim:{value:new THREE.Color(v.trim??0xc9a04a)},cType:{value:ty},cHem:{value:ty===1?(fem?.62:.64):ty===5?(fem?.54:.52):9},
    cFem:{value:fem?1:0},cWrist:{value:fem?.6:.68},cNeck:{value:fem?1.44:1.5},cOn:{value:1}};
  model.traverse(m=>{if(!m.isMesh)return;m.material=m.material.clone();const nm=(m.material.name||'')+(m.name||'');
    if(/Superhero|Retopology/i.test(nm))dress(m.material,u);if(m.material.roughness!==undefined)m.material.roughness=Math.max(m.material.roughness,.3);m.castShadow=true;m.userData.noXray=true});
  model.updateMatrixWorld(true);
  const head=bones.Head,hair=TPL.hair[fem?((o.noHat&&(ty===0||v.bun))?2:1):0].clone(true);hair.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.color=new THREE.Color(v.hair??o.hair??DEF.hair).multiplyScalar(2.2)}});
  if(head)toBone(model,head,hair);
  if(!o.noHat&&head){const h=hatMesh(o.hat??DEF.hat,o.band??DEF.band);h.position.set(0,fem?1.715:1.765,-.005);toBone(model,head,h)}
  /* long garments: coat tails, kurta, kameez, sherwani and saree hang from each thigh so they swing with the legs */
  let len=null,ov=(ty===1||ty===5)?.07:0;if(ty===1)len=fem?[[.15,1.0],[.19,.82],[.22,.6]]:[[.165,.98],[.2,.8],[.215,.62]];
  else if(ty===5)len=fem?[[.15,1.0],[.2,.78],[.24,.52]]:[[.165,.98],[.205,.75],[.23,.5]];
  else if(ty===4){len=[[.15,1.0],[.21,.7],[.27,.3],[.29,.08]];ov=.12}
  else if(ty===0&&v.long)len=fem?[[.15,1.0],[.2,.72],[.24,.42]]:[[.165,.98],[.215,.7],[.25,.4]];
  if(ty===0||len){const col=new THREE.Color(ty===4?pantsC:coatC);for(const h of [1,-1]){const t=coatTail(col,fem,h,len,ov);const bn=bones[(T.side.thigh_l>0)===(h>0)?"thigh_l":"thigh_r"];if(bn)toBone(model,bn,t);else model.add(t)}}
  const wrap=new THREE.Group();wrap.add(model);const w=v.w||1,hh=v.h||1;wrap.scale.set(SC*w,SC*hh,SC*w);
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
export function track(g,o){if(!g||(o&&o.inCar))return g;LIST.push({g,o:o||{},real:null,on:false,lost:0});if(REAL.ready)upgradeAll();return g}
export function untrackDead(){for(let i=LIST.length-1;i>=0;i--){const e=LIST[i];if(e.g.parent){e.lost=0;continue}if(++e.lost>25){if(e.real)dispose(e.real);LIST.splice(i,1)}}}
function dispose(w){w.traverse(m=>{if(m.isMesh&&m.material&&m.material.dispose)m.material.dispose()})}
function setOn(e,on){if(e.on===on||(on&&e.bad))return;e.on=on;
  if(on&&!e.real){try{e.real=build(e.o);e.real.traverse(m=>{if(m.isSkinnedMesh)m.onBeforeRender=()=>{if(e.anim)return;if(e.stance){const n=performance.now();if(!(n-(e._st||0)<6)){e._st=n;stanceStep(e)}}else pose(e.real.userData.rig,e.g.userData)}});e.g.add(e.real)}catch(err){if(!e.bad)console.warn('real person',err);e.bad=true;e.on=false;return}}
  if(e.real)e.real.visible=on;
  for(const c of e.g.children){if(c===e.real)continue;if(c.isMesh||c.isGroup){if(c.userData.realKeep)continue;c.visible=!on}}}
function upgradeAll(){/* real bodies are switched on by distance in realFrame */}
let tAcc=0;const _v=new THREE.Vector3();
let lastRoot=null;
export function realFrame(dt,cam,player,root){if(!REAL.ready)return;tAcc+=dt;if(root!==lastRoot){lastRoot=root;tAcc=1}if(tAcc<.4)return;tAcc=0;untrackDead();
  const cp=cam.position,pp=player&&player.position,list=[];for(const e of LIST){if(!e.g.parent){continue}e.g.getWorldPosition(_v);const d=Math.min(_v.distanceTo(cp),pp?_v.distanceTo(pp)+6:1e9);   /* zoomed out: people near the detective still get real bodies */let vis=true;let p=e.g,top=e.g;while(p){if(p.visible===false){vis=false}top=p;p=p.parent}if(root&&top!==root)vis=false;
    list.push([e.g===player?-1:d,e,vis])}
  list.sort((a,b)=>a[0]-b[0]);let n=0;
  for(const [d,e,vis] of list){const on=vis&&d<85&&n<REAL.max;if(on)n++;setOn(e,on)}}
export function forget(g){const i=LIST.findIndex(e=>e.g===g);if(i>=0){const e=LIST[i];if(e.real)dispose(e.real);LIST.splice(i,1)}}

/* ---------- fight: real punch, hit, fall flat and get up (Quaternius Universal Animation Library 2, CC0) ---------- */
let FIGHT=null,FIGHTP=null;const ACTS=new Set();
function fightClips(){if(FIGHTP)return FIGHTP;FIGHTP=fetch(BASE+'anim/fight.json').then(r=>r.json()).then(a=>{const o={};for(const c of a){const k=THREE.AnimationClip.parse(c);k.uuid=THREE.MathUtils.generateUUID();o[c.name]=k}FIGHT=o;return o}).catch(e=>{console.warn('fight anim',e);return null});return FIGHTP}
const FSEQ={punch:()=>[['Melee_Hook',.47],['Melee_Hook_Rec',.6]],stagger:()=>[['Idle_Shield_Break',1.07]],
  fall:h=>[['Hit_Knockback',.83],['Hit_Knockback',h,1],['LayToIdle',1.53]]};
/* returns how long the move lasts (seconds), or 0 if this person has no real body (city then uses the simple fallback) */
export function act(g,kind,hold=1.3){const e=LIST.find(x=>x.g===g);if(!e||!e.real||!e.on)return 0;
  if(PROC[kind]){const K=PROC[kind];if(!e.anim){e.save=[];e.real.children[0].traverse(b=>{if(b.isBone)e.save.push([b,b.position.clone(),b.quaternion.clone()])})}if(e.anim&&e.anim.cur){e.anim.cur.stop()}if(e.acts)for(const k in e.acts)e.acts[k].stop();const tot=K[K.length-1][0];e.anim={proc:K,t:0,tot,cur:null,ik:kind==='eat'?eatIK:null};ACTS.add(e);animStep(e,0);return tot}
  if(!FIGHT||!FSEQ[kind])return 0;
  const model=e.real.children[0];if(!model)return 0;
  if(!e.mixer){e.mixer=new THREE.AnimationMixer(model);e.acts={}}
  if(!e.anim){e.save=[];model.traverse(b=>{if(b.isBone)e.save.push([b,b.position.clone(),b.quaternion.clone()])})}
  if(e.anim&&e.anim.cur){e.anim.cur.stop();e.anim.cur=null}
  for(const k in e.acts)e.acts[k].stop();
  const seq=FSEQ[kind](hold);let tot=0;for(const s of seq)tot+=s[1];
  e.anim={seq,t:0,tot,cur:null};ACTS.add(e);animStep(e,0);return tot}
function animStep(e,dt){const A=e.anim;A.t+=dt;if(A.t>=A.tot||!e.real||!e.on){endAnim(e);return}
  if(A.proc){const rig=e.real.userData.rig;pose(rig,{});procPose(rig,A.proc,A.t);if(A.ik)try{A.ik(e,rig,A.t)}catch(x){}return}
  let t=A.t,i=0;while(i<A.seq.length-1&&t>=A.seq[i][1]){t-=A.seq[i][1];i++}
  const [name,,hold]=A.seq[i],clip=FIGHT[name];if(!clip)return;
  let ac=e.acts[name];if(!ac){ac=e.acts[name]=e.mixer.clipAction(clip);ac.setLoop(THREE.LoopOnce,1);ac.clampWhenFinished=true}
  if(A.cur!==ac){if(A.cur)A.cur.stop();ac.reset();ac.play();ac.paused=true;A.cur=ac}
  ac.time=hold?clip.duration-.001:Math.min(t,clip.duration-.001);e.mixer.update(0)}
function endAnim(e){const A=e.anim;if(!A)return;if(A.cur)A.cur.stop();for(const [b,p,q] of e.save||[]){b.position.copy(p);b.quaternion.copy(q)}e.anim=null;ACTS.delete(e)}
export function animFrame(dt){for(const e of [...ACTS])animStep(e,dt);}
/* hand-made moves on the same skeleton. Pose keys (character frame, radians):
   sp=[lean fwd+, twist left+]  hd=[nod, yaw left+, roll]  rt/lt=thigh (fwd -)  rk/lk=knee bend
   ra/la=[arm fwd(-)/back(+), swing left+, down (1.34 = hanging)]  re/le=elbow bend */
const REST={sp:[0,0],hd:[0,0,0],rt:0,rk:0,lt:0,lk:0,ra:[0,0,1.34],la:[0,0,1.34],re:.2,le:.2};
const KP=(t,o)=>[t,Object.assign({},REST,o)];
const GUARD={ra:[-1.05,.35,1.1],re:1.9,la:[-1.15,-.35,1.1],le:1.9};
export const EATT={pay:[.25,1.05],give:1.2,recv:[1.9,2.3],bites:[2.9,4.0,5.1],end:5.9,tot:7.6};
const PROC={
  kick:[KP(0,{}),KP(.2,{...GUARD,sp:[-.12,0],rt:-1.35,rk:1.45,lk:.2,lt:.08}),KP(.36,{...GUARD,sp:[-.38,.05],rt:-1.75,rk:.02,lk:.15,lt:.12}),KP(.56,{...GUARD,sp:[-.38,.05],rt:-1.7,rk:.05,lk:.15,lt:.12}),KP(.74,{...GUARD,sp:[-.12,0],rt:-1.2,rk:1.3,lk:.2}),KP(1.0,{})],
  slap:[KP(0,{}),KP(.24,{sp:[0,-.6],ra:[.55,-.35,.55],re:1.3,la:[-.3,0,1.25]}),KP(.34,{sp:[.08,.4],ra:[-1.6,.45,1.34],re:.1,la:[-.3,0,1.25]}),KP(.46,{sp:[.08,.65],ra:[-1.45,.9,1.34],re:.35,la:[-.3,0,1.25]}),KP(.85,{})],
  eat:(()=>{const E=EATT,K=[KP(0,{})];K.push(KP(.35,{sp:[.12,0],hd:[.12,0,0]}),KP(1.0,{sp:[.12,0],hd:[.12,0,0]}),KP(1.5,{hd:[.05,0,0]}),KP(2.3,{hd:[.18,0,0]}));
    for(const b of E.bites){K.push(KP(b-.25,{hd:[.12,0,0]}),KP(b,{hd:[-.05,0,0]}));for(let k=0;k<6;k++)K.push(KP(b+.12+k*.11,{hd:[k%2?.13:.02,(k%2?.06:-.06),0]}));K.push(KP(b+.85,{hd:[.12,0,0]}))}
    K.push(KP(E.end+.2,{hd:[-.12,.2,.12]}),KP(E.end+.6,{hd:[-.15,-.2,-.1],sp:[-.05,0],la:[-.55,-.7,1.15],le:1.5}),KP(E.end+1.0,{hd:[-.12,.2,.12],sp:[-.05,0],la:[-.6,-.5,1.15],le:1.5}),KP(E.end+1.4,{hd:[-.1,0,0]}),KP(E.tot,{}));K.sort((a,b)=>a[0]-b[0]);return K})(),
  give:[KP(0,{}),KP(.4,{sp:[.18,0],ra:[-1.35,-.15,1.3],re:.45,hd:[.15,0,0]}),KP(1.2,{sp:[.18,0],ra:[-1.35,-.15,1.3],re:.45,hd:[.15,0,0]}),KP(1.6,{hd:[-.05,0,0]}),KP(2.1,{})],
  slapped:[KP(0,{}),KP(.1,{sp:[-.15,-.45],hd:[.12,-1.0,-.3],la:[-.2,0,1.2],ra:[.25,0,1.2]}),KP(.5,{sp:[-.05,-.2],hd:[.05,-.6,-.18],la:[-1.55,-1.05,1.34],le:2.3}),KP(1.1,{sp:[0,-.1],hd:[0,-.35,-.1],la:[-1.5,-1.0,1.34],le:2.25}),KP(1.45,{})],
};
const _qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0);
const qx=a=>new THREE.Quaternion().setFromAxisAngle(X,a),qy=a=>new THREE.Quaternion().setFromAxisAngle(Y,a),qz=a=>new THREE.Quaternion().setFromAxisAngle(Z,a);
function lerpP(K,t){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const [t0,a]=K[i],[t1,b]=K[i+1];let u=Math.min(1,Math.max(0,(t-t0)/(t1-t0||1)));u=u*u*(3-2*u);
  const o={};for(const k in a){const x=a[k],y=b[k];o[k]=Array.isArray(x)?x.map((v,j)=>v+(y[j]-v)*u):x+(y-x)*u}return o}
function applyP(rig,P,armsOnly){const Rsp=qy(P.sp[1]).multiply(qx(-P.sp[0]));
  if(!armsOnly){setB(rig,'spine_02',Rsp,I);setB(rig,'Head',Rsp.clone().multiply(qy(P.hd[1])).multiply(qx(P.hd[0])).multiply(qz(P.hd[2])),Rsp);
    for(const [th,a,k] of [[rig.legL,P.lt,P.lk],[rig.legR,P.rt,P.rk]]){const sx=th.slice(-2);const Rt=qx(a),Rc=qx(a+k);setB(rig,th,Rt,I);setB(rig,'calf'+sx,Rc,Rt);setB(rig,'foot'+sx,Rc,Rc)}}
  for(const [ua,A,el] of [[rig.armL,P.la,P.le],[rig.armR,P.ra,P.re]]){const sx=ua.slice(-2);const side=Math.sign(rig.T.side[ua]||1);
    const sw=side>0?A[1]:A[1];const S0=armsOnly&&P.sp[1]!==0&&P.full===undefined?Rsp:Rsp;const Ru=S0.clone().multiply(qy(sw)).multiply(qx(A[0])).multiply(qz(-side*A[2]));
    const Rl=Rsp.clone().multiply(qy(sw)).multiply(qx(A[0]-el)).multiply(qz(-side*A[2]));
    setB(rig,ua,Ru,armsOnly?I:Rsp);setB(rig,'lowerarm'+sx,Rl,Ru);setB(rig,'hand'+sx,Rl,Rl)}}
/* eating: the hand really reaches the mouth (two-bone reach), three bites */
const _e1=new THREE.Vector3(),_e2=new THREE.Vector3(),_e3=new THREE.Vector3(),_e4=new THREE.Vector3();
const _e5=new THREE.Vector3(),_e6=new THREE.Vector3();const sm01=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
export function eatPts(e,rig){const H=rig.bones.Head,S=rig.bones.spine_02;e.g.updateMatrixWorld(true);_e4.set(0,0,1).transformDirection(e.g.matrixWorld);H.getWorldPosition(_e1);_e1.addScaledVector(_e4,.15);_e1.y+=.03;S.getWorldPosition(_e2);return {mouth:_e1,spine:_e2,fwd:_e4}}
function eatIK(e,rig,t){const E=EATT,H=rig.bones.Head,S=rig.bones.spine_02,hd=rig.bones['hand'+rig.armR.slice(-2)],oL=rig.bones[rig.armL];if(!H||!S||!hd)return;const {mouth,spine,fwd}=eatPts(e,rig);
  const pay=_e5.copy(spine).addScaledVector(fwd,.66);pay.y+=.16;const hold=_e6.copy(spine).addScaledVector(fwd,.36);hold.y+=.02;
  let up=0;for(const b of E.bites)up=Math.max(up,Math.exp(-Math.pow((t-b)/.36,2)));
  const T=new THREE.Vector3();if(t<E.recv[1]){const a=sm01((t-E.pay[1])/(E.recv[0]-E.pay[1]));T.copy(pay).lerp(hold,a)}else{const mw=mouth.clone().addScaledVector(fwd,.11);mw.y-=.13;T.copy(hold).lerp(mw,up)}
  const w=t<E.pay[0]?sm01(t/E.pay[0]):t<E.end?1:1-sm01((t-E.end)/.45);hd.getWorldPosition(_e3);if(w>0){_e3.lerp(T,w);ikArm(rig,rig.armR,_e3);if(up>.05&&t>E.recv[1])aimHand(rig,rig.armR,mouth,Math.min(1,up*1.4)*w)}
  if(oL){const w2=t<E.recv[0]?0:t<E.recv[1]?sm01((t-E.recv[0])/(E.recv[1]-E.recv[0])):t<E.end?1:1-sm01((t-E.end)/.4);if(w2>0){const so=new THREE.Vector3();oL.getWorldPosition(so);const P2=hold.clone().lerp(so.setY(hold.y-.06),.42);P2.addScaledVector(fwd,.04);const hl=rig.bones['hand'+rig.armL.slice(-2)];const c=new THREE.Vector3();hl.getWorldPosition(c);c.lerp(P2,w2);ikArm(rig,rig.armL,c)}}}
function procPose(rig,K,t){applyP(rig,lerpP(K,t),false)}
/* rifle held in both hands: grip in the right hand, barrel resting in the left */
const STANCE=new Set();const RIFLE=Object.assign({},REST,{ra:[-.3,-.8,1.34],re:.8,la:[-.9,.7,1.34],le:.1});
const PLOUGHP=Object.assign({},REST,{ra:[-.75,-.25,1.34],re:.35,la:[-.75,.25,1.34],le:.35});
const wheelP=s=>Object.assign({},REST,{ra:[-1.05+.38*s,-.45,1.34],re:.75,la:[-1.05-.38*s,.45,1.34],le:.75});
/* cricket batting: u 0 = stance, .35 back-lift, .55 contact, .8 follow-through, 1 back to stance */
const BSTN={sp:[.3,-.5],hd:[.12,.75,0],rt:-.35,rk:.6,lt:-.15,lk:.45,ra:[-.6,-.45,1.3],re:.5,la:[-.65,.35,1.3],le:.35};
const BATK=[KP(0,BSTN),KP(.35,{...BSTN,ra:[-1.35,.15,1.2],re:1.7,la:[-1.45,.95,1.2],le:1.4}),KP(.55,{...BSTN,ra:[-.9,-.4,1.3],re:.15,la:[-.9,.2,1.3],le:.15}),
  KP(.8,{...BSTN,ra:[-2.35,-.95,1.2],re:1.0,la:[-2.25,-.6,1.2],le:1.2}),KP(1,BSTN)];
const BSETS={mid:BATK,
  off:[KP(0,BSTN),KP(.35,{...BSTN,ra:[-1.35,.15,1.2],re:1.7,la:[-1.45,.95,1.2],le:1.4}),KP(.55,{...BSTN,ra:[-.95,-.25,1.3],re:.15,la:[-.95,.35,1.3],le:.15}),KP(.8,{...BSTN,ra:[-2.2,.35,1.2],re:.9,la:[-2.1,.6,1.2],le:1.1}),KP(1,BSTN)],
  leg:[KP(0,BSTN),KP(.35,{...BSTN,ra:[-1.35,.15,1.2],re:1.7,la:[-1.45,.95,1.2],le:1.4}),KP(.55,{...BSTN,ra:[-1.35,-.9,1.25],re:.2,la:[-1.35,-.5,1.25],le:.2}),KP(.8,{...BSTN,ra:[-1.6,-1.7,1.0],re:1.2,la:[-1.5,-1.4,1.0],le:1.3}),KP(1,BSTN)],
  def:[KP(0,BSTN),KP(.3,{...BSTN,ra:[-.9,-.2,1.25],re:.9,la:[-.95,.4,1.25],le:.8}),KP(.55,{...BSTN,ra:[-.55,-.35,1.3],re:.3,la:[-.6,.3,1.3],le:.3}),KP(.8,{...BSTN,ra:[-.6,-.35,1.3],re:.35,la:[-.65,.3,1.3],le:.35}),KP(1,BSTN)]};
export function batFull(g,on,set){const e=LIST.find(x=>x.g===g);if(e){e.batFull=on;if(set!==undefined)e.batSet=set}}
/* two-bone reach: puts the left (top) hand on the bat handle */
const _ik={A:new THREE.Vector3(),B:new THREE.Vector3(),C:new THREE.Vector3(),E:new THREE.Vector3(),T:new THREE.Vector3(),d:new THREE.Vector3(),p:new THREE.Vector3(),q:new THREE.Quaternion(),w:new THREE.Quaternion(),pq:new THREE.Quaternion(),u:new THREE.Vector3(),v:new THREE.Vector3()};
function _setWQ(b,qw){b.parent.getWorldQuaternion(_ik.pq);b.quaternion.copy(_ik.pq.invert().multiply(qw));b.updateMatrixWorld(true)}
/* bend the wrist so the fingers point at a world target (used for eating) */
const _ah={a:new THREE.Vector3(),b:new THREE.Vector3(),c:new THREE.Vector3(),q:new THREE.Quaternion(),pq:new THREE.Quaternion(),hq:new THREE.Quaternion()};
function aimHand(rig,ua,T,w){const sx=ua.slice(-2),H=rig.bones["hand"+sx],F=rig.bones["middle_02"+sx]||rig.bones["index_02"+sx]||rig.bones["index_03"+sx];if(!H||!F||!H.parent)return;const {a,b,c,q,pq,hq}=_ah;H.updateMatrixWorld(true);H.getWorldPosition(a);F.getWorldPosition(b);b.sub(a).normalize();c.copy(T).sub(a).normalize();q.setFromUnitVectors(b,c);if(w<1)q.slerp(_ah.pq.identity(),1-w);H.getWorldQuaternion(hq);H.parent.getWorldQuaternion(pq);H.quaternion.copy(pq.invert().multiply(q.multiply(hq)));H.updateMatrixWorld(true)}
function ikArm(rig,ua,T){const sx=ua.slice(-2),U=rig.bones[ua],L=rig.bones['lowerarm'+sx],H=rig.bones['hand'+sx];if(!U||!L||!H||!U.parent)return;const {A,B,C,E,d,p,q,w,u,v}=_ik;
  U.getWorldPosition(A);L.getWorldPosition(B);H.getWorldPosition(C);const la=A.distanceTo(B),lb=B.distanceTo(C);if(la<1e-4||lb<1e-4)return;
  d.copy(T).sub(A);let lt=d.length();lt=Math.min(la+lb-1e-3,Math.max(Math.abs(la-lb)+1e-3,lt));d.normalize();
  p.copy(B).sub(A);p.addScaledVector(d,-p.dot(d));if(p.lengthSq()<1e-8)p.set(0,-1,0);p.normalize();
  const x=(la*la-lb*lb+lt*lt)/(2*lt),h=Math.sqrt(Math.max(0,la*la-x*x));E.copy(A).addScaledVector(d,x).addScaledVector(p,h);
  q.setFromUnitVectors(u.copy(B).sub(A).normalize(),v.copy(E).sub(A).normalize());U.getWorldQuaternion(w);_setWQ(U,q.clone().multiply(w));
  L.getWorldPosition(B);H.getWorldPosition(C);q.setFromUnitVectors(u.copy(C).sub(B).normalize(),v.copy(T).sub(B).normalize());L.getWorldQuaternion(w);_setWQ(L,q.clone().multiply(w))}
export function batGrip(g,on){const e=LIST.find(x=>x.g===g);if(e)e.gripL=!!on}
export function batW(g,K){const e=LIST.find(x=>x.g===g);if(e)e.batW=K}
export function batK(g,k){const e=LIST.find(x=>x.g===g);if(e)e.batK=k}
export function rigOf(g){const e=LIST.find(x=>x.g===g);return e&&e.real?e.real.userData.rig:null}
export function attach(g,bone,obj,off){const e=LIST.find(x=>x.g===g);if(!e||!e.real)return false;const rig=e.real.userData.rig,b=rig.bones[bone];if(!b)return false;const model=e.real.children[0];model.updateMatrixWorld(true);const p=new THREE.Vector3();b.getWorldPosition(p);model.worldToLocal(p);obj.position.copy(p);if(off)obj.position.add(off);toBone(model,b,obj);return true}
export function ready(){return !!REAL.ready}
export function batU(g,u){const e=LIST.find(x=>x.g===g);if(e)e.batU=u}
export function steer(g,v){const e=LIST.find(x=>x.g===g);if(e)e.steer=v}
export function stance(g,kind,obj){const e=LIST.find(x=>x.g===g);if(!e)return false;e.stance=kind;e.held=obj||null;if(kind)STANCE.add(e);else STANCE.delete(e);return true}
const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),FWD=new THREE.Vector3(0,0,1);
function stanceStep(e){if(!e.real||!e.on||e.anim||!e.g.parent){if(e.held&&!e.real)e.held.visible=true;return}const rig=e.real.userData.rig;pose(rig,e.g.userData);const K=e.stance;if(K==='bat'){applyP(rig,e.batP||lerpP(e.batSet||BSETS[e.batK]||BATK,e.batU||0),!e.batFull);const w=e.held;if(!w)return;const hr=rig.bones['hand'+rig.armR.slice(-2)],lr=rig.bones['lowerarm'+rig.armR.slice(-2)];if(!hr||!lr)return;e.g.updateMatrixWorld(true);hr.getWorldPosition(_v1);lr.getWorldPosition(_v2);e.g.worldToLocal(_v1);e.g.worldToLocal(_v2);const d=_v1.clone().sub(_v2).normalize();if(e.batW){const u=e.batU||0,K=e.batW;let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const a=K[i],b=K[i+1],t=Math.min(1,Math.max(0,(u-a[0])/((b[0]-a[0])||1)));d.x+=a[1]+(b[1]-a[1])*t;d.y+=a[2]+(b[2]-a[2])*t;d.z+=a[3]+(b[3]-a[3])*t;d.normalize()}w.quaternion.setFromUnitVectors(FWD,d);w.position.copy(_v1).addScaledVector(d,e.gripL?-.15:-.04);w.userData.gripped=true;if(e.gripL)ikArm(rig,rig.armL,e.g.localToWorld(_ik.T.copy(w.position).addScaledVector(d,.035)));return}applyP(rig,K==='wheel'?wheelP(e.steer||0):K==='plough'?PLOUGHP:RIFLE,true);if(K==='wheel'||K==='plough')return;
  const w=e.held;if(!w)return;const hr=rig.bones['hand'+rig.armR.slice(-2)],hl=rig.bones['hand'+rig.armL.slice(-2)];if(!hr||!hl)return;e.g.updateMatrixWorld(true);
  hr.getWorldPosition(_v1);hl.getWorldPosition(_v2);e.g.worldToLocal(_v1);e.g.worldToLocal(_v2);const d=_v2.clone().sub(_v1);d.normalize();d.y-=e.stance==='hoe'?1.25:.55;d.z+=.2;d.normalize();
  w.quaternion.setFromUnitVectors(FWD,d);w.position.copy(_v1).addScaledVector(d,.18);w.position.y-=.04;w.rotation.z=0;w.userData.gripped=true}
/* apply a held-item stance (bat) right now, not only at the next draw */
export function poseNow(g){const e=LIST.find(x=>x.g===g);if(e&&e.stance){e._st=performance.now();try{stanceStep(e)}catch(err){}}}
export function acting(g){const e=LIST.find(x=>x.g===g);return !!(e&&e.anim)}
