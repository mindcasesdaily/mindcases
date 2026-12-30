/* Mind Cases – city graphics (night sky, PBR env light, bloom, light beams, string lights,
   rain, wet-road reflections, motion blur). Everything here is optional: if any step fails,
   city.html falls back to its plain renderer.render(). Quality: 'high' | 'low' (localStorage mc_gfx). */
import * as THREE from './three.module.min.js';
import {EffectComposer} from './vendor/EffectComposer.js';
import {RenderPass} from './vendor/RenderPass.js';
import {UnrealBloomPass} from './vendor/UnrealBloomPass.js';
import {OutputPass} from './vendor/OutputPass.js';
import {AfterimagePass} from './vendor/AfterimagePass.js';
import {Reflector} from './vendor/Reflector.js';
import {ShaderPass} from './vendor/ShaderPass.js';

const KEY='mc_gfx';
function autoLevel(){
  const touch=('ontouchstart' in window)||navigator.maxTouchPoints>0;
  if(!touch)return 'high';
  const mem=navigator.deviceMemory||4,cpu=navigator.hardwareConcurrency||4;
  return (mem>=6&&cpu>=8)?'high':'low'}
function readLevel(){try{const v=localStorage.getItem(KEY);if(v==='high'||v==='low')return v}catch(e){}return autoLevel()}
export const GFX={level:readLevel()};
GFX.hq=GFX.level==='high';
GFX.save=l=>{try{localStorage.setItem(KEY,l)}catch(e){}};

/* ---------- procedural textures (made in code: nothing to download) ---------- */
function rng(s){return()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}}
function canvasTex(size,draw,rep){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');draw(g,size);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep,rep);t.anisotropy=4;return t}
function speckle(g,n,count,r,lo,hi,a){for(let i=0;i<count;i++){const v=lo+(hi-lo)*r();g.fillStyle=`rgba(${v},${v},${v},${a})`;const s=1+r()*2;g.fillRect(r()*n,r()*n,s,s)}}
export function asphaltTex(rep){return canvasTex(256,(g,n)=>{const r=rng(7);g.fillStyle='#d4d4d8';g.fillRect(0,0,n,n);
  for(let i=0;i<10;i++){const x=r()*n,y=r()*n,rr=20+r()*50,gr=g.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,'rgba(60,60,70,.16)');gr.addColorStop(1,'rgba(60,60,70,0)');g.fillStyle=gr;g.fillRect(0,0,n,n)}
  speckle(g,n,5000,r,90,255,.35);
  g.strokeStyle='rgba(60,60,68,.22)';g.lineWidth=1;for(let i=0;i<5;i++){let x=r()*n,y=r()*n;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(r()-.5)*30;y+=(r()-.5)*30;g.lineTo(x,y)}g.stroke()}},rep)}
export function plasterTex(){return canvasTex(128,(g,n)=>{const r=rng(11);g.fillStyle='#f3f1ee';g.fillRect(0,0,n,n);speckle(g,n,1800,r,150,255,.22);
  const gr=g.createLinearGradient(0,n*.72,0,n);gr.addColorStop(0,'rgba(70,60,50,0)');gr.addColorStop(1,'rgba(70,60,50,.28)');g.fillStyle=gr;g.fillRect(0,0,n,n);
  for(let i=0;i<6;i++){g.fillStyle='rgba(80,70,60,.07)';g.fillRect(r()*n,n*.1,2+r()*3,n*(.3+r()*.5))}})}
export function tileTex(rep){return canvasTex(128,(g,n)=>{const r=rng(5);g.fillStyle='#ececec';g.fillRect(0,0,n,n);speckle(g,n,900,r,150,255,.25);
  g.fillStyle='rgba(90,90,100,.45)';for(let k=0;k<=n;k+=32){g.fillRect(k-1,0,2,n);g.fillRect(0,k-1,n,2)}},rep)}

/* ---------- night sky dome (gradient + horizon glow) ---------- */
const SKY_VS=`varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SKY_FS=`uniform vec3 hor,top,glow,sunD;uniform float sunK;varying vec3 vP;void main(){float y=clamp(vP.y,0.,1.);
  vec3 c=mix(hor,glow,smoothstep(0.,.12,y)*(1.-smoothstep(.12,.55,y)));c=mix(c,top,smoothstep(.3,1.,y));
  float s=max(dot(normalize(vP),sunD),0.);c+=vec3(1.,.72,.42)*(pow(s,900.)*4.+pow(s,60.)*.5+pow(s,6.)*.28)*sunK;gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const SUN_DIR=new THREE.Vector3(60,26,-50).normalize();
function skyMat(horHex,dusk){return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{hor:{value:new THREE.Color(horHex)},top:{value:new THREE.Color(dusk?0x34407e:0x02030b)},glow:{value:new THREE.Color(dusk?0xffa46e:0x2c2357)},sunD:{value:SUN_DIR},sunK:{value:dusk?1:0}},vertexShader:SKY_VS,fragmentShader:SKY_FS})}
export function skyDome(scene,horHex,dusk){const m=new THREE.Mesh(new THREE.SphereGeometry(3000,32,16),skyMat(horHex,dusk));m.frustumCulled=false;m.renderOrder=-10;scene.add(m);return m}

/* ---------- "night HDRI": a small light-probe scene baked with PMREM ---------- */
export function nightEnv(renderer,horHex,dusk){const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyMat(horHex,dusk)));
  if(dusk){const sun=new THREE.Mesh(new THREE.SphereGeometry(6,16,12),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffc58a).multiplyScalar(6)}));sun.position.copy(SUN_DIR).multiplyScalar(42);s.add(sun);const pm=new THREE.PMREMGenerator(renderer);const rt=pm.fromScene(s,.04);pm.dispose();return rt.texture}
  const warm=[0xffb45a,0xff6fa8,0x6fd8ff,0xffe08a];
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2,m=new THREE.Mesh(new THREE.PlaneGeometry(6+Math.random()*8,2+Math.random()*3),new THREE.MeshBasicMaterial({color:new THREE.Color(warm[i%4]).multiplyScalar(2.2),side:THREE.DoubleSide}));
    m.position.set(Math.cos(a)*40,3+Math.random()*6,Math.sin(a)*40);m.lookAt(0,4,0);s.add(m)}
  const moon=new THREE.Mesh(new THREE.SphereGeometry(3,16,12),new THREE.MeshBasicMaterial({color:new THREE.Color(0xdfe6ff).multiplyScalar(4)}));moon.position.set(-25,32,-30);s.add(moon);
  const pm=new THREE.PMREMGenerator(renderer);const rt=pm.fromScene(s,.04);pm.dispose();return rt.texture}

/* ---------- soft light beams (volumetric look, additive cones) ---------- */
function beamMat(color,inst,strength){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
  uniforms:{col:{value:new THREE.Color(color)},k:{value:strength}},
  vertexShader:`varying float vY;varying vec3 vN;varying vec3 vV;varying float vD;void main(){vY=uv.y;
    mat4 m=modelMatrix${inst?'*instanceMatrix':''};vec4 wp=m*vec4(position,1.);vec4 mv=viewMatrix*wp;
    vN=normalize(mat3(viewMatrix)*mat3(m)*normal);vV=normalize(-mv.xyz);vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform vec3 col;uniform float k;varying float vY;varying vec3 vN;varying vec3 vV;varying float vD;void main(){
    float e=pow(abs(dot(vN,vV)),1.6);float f=pow(vY,1.4)*e*k*(1.-smoothstep(45.,140.,vD))*smoothstep(2.5,9.,vD);gl_FragColor=vec4(col*f,1.);
    #include <colorspace_fragment>
  }`})}
export function lampBeams(scene,heads,{color=0xffc674,h=4,r=1.9,strength=.42}={}){
  const geo=new THREE.CylinderGeometry(.14,r,h,20,1,true);geo.translate(0,-h/2,0);
  const n=heads.length/3,im=new THREE.InstancedMesh(geo,beamMat(color,true,strength),n),o=new THREE.Object3D();
  for(let i=0;i<n;i++){o.position.set(heads[i*3],heads[i*3+1]-.05,heads[i*3+2]);o.updateMatrix();im.setMatrixAt(i,o.matrix)}
  im.frustumCulled=false;im.renderOrder=3;scene.add(im);return im}
let HEADMAT=null;
export function headBeam(){HEADMAT=HEADMAT||beamMat(0xfff1c8,false,.24);const L=6;const geo=new THREE.CylinderGeometry(.22,1.6,L,16,1,true);
  geo.translate(0,-L/2,0);geo.rotateZ(Math.PI/2);const m=new THREE.Mesh(geo,HEADMAT);m.renderOrder=3;return m}   // narrow end at origin, opens towards +x

/* ---------- festival string lights across the roads ---------- */
export function stringLights(scene,ROADS,EXT,R,{h=5.4,step=7,per=8,sag=.55}={}){
  const pal=[0xffd36b,0xff5fa2,0x5fd4ff,0x8dff7a,0xfff4dc,0xff8a3c,0xb98cff];
  const strands=[];const near=(v)=>ROADS.some(q=>Math.abs(q-v)<R/2+1.4);
  for(const r of ROADS)for(let s=-EXT+3;s<EXT-3;s+=step){if(near(s))continue;strands.push([r-R/2-.3,s,r+R/2+.3,s]);strands.push([s,r-R/2-.3,s,r+R/2+.3])}
  const n=strands.length*per,bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.1,8,6),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),n);
  const o=new THREE.Object3D(),c=new THREE.Color(),wire=[];let i=0;const rr=rng(3);
  for(const [x0,z0,x1,z1] of strands){let px,py,pz;for(let k=0;k<=per+1;k++){const t=k/(per+1),x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,y=h-sag*4*t*(1-t);
      if(k>0)wire.push(px,py,pz,x,y,z);px=x;py=y;pz=z;
      if(k>0&&k<=per){o.position.set(x,y-.12,z);o.updateMatrix();bulbs.setMatrixAt(i,o.matrix);c.set(pal[(rr()*pal.length)|0]).multiplyScalar(1.5);bulbs.setColorAt(i,c);i++}}}
  bulbs.instanceMatrix.needsUpdate=true;bulbs.instanceColor.needsUpdate=true;scene.add(bulbs);
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wire,3));
  const w=new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x15161c}));scene.add(w);
  return {bulbs,w,base:Array.from({length:n},(_,k)=>{bulbs.getColorAt(k,c);return c.clone()})}}
export function twinkle(S,T){if(!S)return;const c=new THREE.Color();const n=S.base.length;   // a slow wave of brightness along the strings
  for(let k=0;k<n;k+=1){const f=.75+.35*Math.sin(T*2.2+k*.9);c.copy(S.base[k]).multiplyScalar(f);S.bulbs.setColorAt(k,c)}S.bulbs.instanceColor.needsUpdate=true}

/* ---------- rain ---------- */
export function makeRain(scene,count){const pos=new Float32Array(count*6),sp=new Float32Array(count);const r=Math.random;
  for(let i=0;i<count;i++){const x=(r()-.5)*60,y=r()*26,z=(r()-.5)*60;pos.set([x,y,z,x+.05,y+.75,z],i*6);sp[i]=16+r()*8}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xaab8e0,transparent:true,opacity:.42,depthWrite:false}));m.frustumCulled=false;scene.add(m);
  return {m,pos,sp,count,cx:0,cz:0}}
export function rainFrame(R,dt,cx,cz,show){if(!R)return;R.m.visible=show;if(!show)return;const p=R.pos;
  for(let i=0;i<R.count;i++){const j=i*6;let y=p[j+1]-R.sp[i]*dt;
    if(y<0){y=24+Math.random()*3;const x=cx+(Math.random()-.5)*60,z=cz+(Math.random()-.5)*60;p[j]=x;p[j+2]=z;p[j+3]=x+.05;p[j+5]=z}
    else{ // keep drops around the camera target
      if(p[j]-cx>30){p[j]-=60;p[j+3]-=60}else if(cx-p[j]>30){p[j]+=60;p[j+3]+=60}
      if(p[j+2]-cz>30){p[j+2]-=60;p[j+5]-=60}else if(cz-p[j+2]>30){p[j+2]+=60;p[j+5]+=60}}
    p[j+1]=y;p[j+4]=y+.75}
  R.m.geometry.attributes.position.needsUpdate=true}

/* ---------- post: bloom + motion blur, wet-road reflection; auto-downgrade if slow ---------- */
export function makePost(renderer,scene,cam){
  const comp=new EffectComposer(renderer);comp.setPixelRatio(renderer.getPixelRatio());
  const sz=renderer.getSize(new THREE.Vector2());comp.setSize(sz.x,sz.y);
  comp.addPass(new RenderPass(scene,cam));
  /* safety: a single NaN or infinite pixel (e.g. a sun glint on a glossy surface) would be spread over the whole screen by the glow and turn it black */
  comp.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform sampler2D tDiffuse;varying vec2 vUv;void main(){vec4 c=texture2D(tDiffuse,vUv);if(any(isnan(c))||any(isinf(c)))c=vec4(0.,0.,0.,1.);gl_FragColor=vec4(clamp(c.rgb,0.,40.),c.a);}"}));
  const bloom=new UnrealBloomPass(new THREE.Vector2(sz.x,sz.y),.42,.4,.86);comp.addPass(bloom);
  const blur=new AfterimagePass(0);blur.enabled=false;comp.addPass(blur);
  comp.addPass(new OutputPass());
  addEventListener('resize',()=>{const s=renderer.getSize(new THREE.Vector2());comp.setPixelRatio(renderer.getPixelRatio());comp.setSize(s.x,s.y)});
  const P={comp,bloom,blur,on:true,refl:null,lastCam:new THREE.Vector3(),lastYaw:0,ft:[],warm:0,stage:0,onDown:null};
  return P}
export function addReflection(P,scene,roadMesh,size,cx=0,cz=0){
  const r=new Reflector(new THREE.PlaneGeometry(size,size),{textureWidth:Math.round(innerWidth*.5),textureHeight:Math.round(innerHeight*.5),color:0x8a90b8,clipBias:.003});
  r.rotation.x=-Math.PI/2;r.position.set(cx,-.01,cz);r.material.polygonOffset=true;r.material.polygonOffsetFactor=2;r.material.polygonOffsetUnits=2;scene.add(r);
  const orig=r.onBeforeRender;let f=0,SPR=[];r.onBeforeRender=function(...a){if(RBUSY||(f++&1))return;RBUSY=true;if(f%120<2){SPR=[];scene.traverse(o=>{if(o.isSprite)SPR.push(o)})}const hid=[];for(const o of SPR)if(o.visible){o.visible=false;hid.push(o)}try{orig.apply(this,a)}finally{for(const o of hid)o.visible=true;RBUSY=false}};   // name tags/labels are not mirrored in the road   // refresh every 2nd frame
  roadMesh.material.transparent=true;P.refl={r,road:roadMesh};return r}
/* call once per frame instead of renderer.render(scene,cam) */
export function postRender(P,renderer,scene,cam,dt,{street=true,wet=false,blur=true}={}){
  if(!P||!P.on){renderer.render(scene,cam);return}
  // reflection only at street level (from far away it is invisible and costs the most)
  if(P.refl){const on=street;P.refl.r.visible=on;P.refl.road.material.opacity=on?(wet?.62:.8):1}
  // motion blur: only while the camera moves/turns fast
  const mv=cam.position.distanceTo(P.lastCam)/Math.max(dt,.001);P.lastCam.copy(cam.position);
  const d=Math.min(.55,Math.max(0,(mv-14)/60));const was=P.blur.enabled;P.blur.enabled=blur&&d>.03;P.blur.uniforms.damp.value=was?d:0;
  P.comp.render(dt);
  // speed guard: after a warm-up, measure ~3s; if slow, drop reflections, then blur+bloom
  P.warm+=dt;if(P.warm<4)return;P.ft.push(dt);if(P.ft.length<90)return;
  const fps=P.ft.length/P.ft.reduce((a,b)=>a+b,0);P.ft.length=0;
  if(fps<27)P.slow=(P.slow||0)+1;else P.slow=0;
  if(P.slow>=2){P.slow=0;P.stage++;if(P.stage===1&&(P.refl||WREF.length)){if(P.refl){P.refl.r.visible=false;scene.remove(P.refl.r);P.refl.road.material.opacity=1;P.refl=null}dropWater(scene)}
    else{P.on=false;if(P.onDown&&fps<18)P.onDown()}}}

/* =====================================================================
   City models (made in code, merged so each building / vehicle is only a few draw calls)
   ===================================================================== */
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1);
let RBUSY=false;const GEO={};const bx=()=>GEO.b||(GEO.b=new THREE.BoxGeometry(1,1,1).toNonIndexed());
const cyl=(n)=>GEO['c'+n]||(GEO['c'+n]=new THREE.CylinderGeometry(1,1,1,n).toNonIndexed());
const frus=()=>GEO.f||(GEO.f=new THREE.CylinderGeometry(.72,1,1,4,1).rotateY(Math.PI/4).toNonIndexed());
const pln=()=>GEO.p||(GEO.p=new THREE.PlaneGeometry(1,1).toNonIndexed());
class Kit{constructor(){this.p={}}
  add(key,geo,color,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){const g=geo.clone();_e.set(rx,ry,rz);_q.setFromEuler(_e);_m4.compose(_v.set(x,y,z),_q,_s.set(sx,sy,sz));g.applyMatrix4(_m4);
    const n=g.attributes.position.count,c=new Float32Array(n*3),col=color instanceof THREE.Color?color:new THREE.Color(color);for(let i=0;i<n;i++){c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b}
    g.setAttribute('color',new THREE.BufferAttribute(c,3));(this.p[key]||(this.p[key]=[])).push(g);return this}
  box(key,w,h,d,x,y,z,color,rx,ry,rz){return this.add(key,bx(),color,x,y,z,w,h,d,rx,ry,rz)}
  cyl(key,r,h,x,y,z,color,rx=0,ry=0,rz=0,n=12){return this.add(key,cyl(n),color,x,y,z,r,h,r,rx,ry,rz)}
  build(group,mats){for(const k in this.p){const m=new THREE.Mesh(merge(this.p[k]),mats[k]);m.userData.kit=k;group.add(m)}return group}}
function merge(list){let n=0;for(const g of list)n+=g.attributes.position.count;const out=new THREE.BufferGeometry();
  for(const [name,sz] of [['position',3],['normal',3],['uv',2],['color',3]]){const a=new Float32Array(n*sz);let o=0;for(const g of list){const s=g.attributes[name];if(s)a.set(s.array,o);o+=g.attributes.position.count*sz}out.setAttribute(name,new THREE.BufferAttribute(a,sz))}
  out.computeBoundingSphere();return out}
function stdOrLam(o){return GFX.hq?new THREE.MeshStandardMaterial(Object.assign({roughness:.85,metalness:0},o)):new THREE.MeshLambertMaterial((delete o.roughness,delete o.metalness,o))}
function stripeTex(a,b){return canvasTex(128,(g,n)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?b:a;g.fillRect(i*n/8,0,n/8,n)}g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,n*.82,n,n*.18)})}
let KM=null;
function kitMats(){if(KM)return KM;
  const AW=[['#d9472b','#f6efe2'],['#2f8f5b','#f6efe2'],['#2f6fd9','#f6efe2'],['#e0a92e','#7a2a6a'],['#c2336e','#f6efe2'],['#ff8a3c','#2b2f6a']];
  KM={solid:stdOrLam({vertexColors:true,map:photo(plasterTex(),"painted_plaster_wall",{mean:.93,sat:.3})}),plain:stdOrLam({vertexColors:true}),
    metal:stdOrLam({vertexColors:true,roughness:.4,metalness:.45}),glass:stdOrLam({vertexColors:true,roughness:.1,metalness:.6}),
    paint:stdOrLam({vertexColors:true,roughness:.28,metalness:.18}),
    glow:new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false})};
  AW.forEach((p,i)=>{KM['awn'+i]=stdOrLam({map:stripeTex(p[0],p[1]),side:THREE.DoubleSide})});return KM}

/* neon shop boards */
const SHOPS=[['चाय','#ffd36b'],['मोबाइल','#5fd4ff'],['किताबें','#7ad7ff'],['समोसा','#ffb347'],['पान','#8dff7a'],['मिठाई','#ff7ab6'],['दर्ज़ी','#9ff0ff'],['होटल','#ff6b6b'],
  ['फूल','#ff8ad8'],['म्यूज़िक','#c58cff'],['घड़ियाँ','#ffe27a'],['केमिस्ट','#6bff9a'],['जूते','#ffa26b'],['कपड़े','#ff7aa8'],['बेकरी','#ffd59a'],['गेम ज़ोन','#b98cff'],
  ['फल','#9dff6b'],['किराना','#ffcf5a'],['सैलून','#6be4ff'],['चश्मा','#a6b8ff'],['जूस','#ffb36b'],['ढाबा','#ff8a5a'],['GAMES','#ff5fd2'],['CYBER CAFE','#5fffe0']];
const SIGNC=new Map();
function signTex(i){if(SIGNC.has(i))return SIGNC.get(i);const [txt,col]=SHOPS[i%SHOPS.length];const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
  g.fillStyle='#12142a';g.fillRect(0,0,512,128);g.shadowColor=col;g.shadowBlur=18;g.strokeStyle=col;g.lineWidth=7;g.strokeRect(10,10,492,108);
  g.font='800 70px Mukta, "Noto Sans Devanagari", sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.shadowBlur=26;g.fillText(txt,256,68,470);g.fillStyle=col;g.shadowBlur=10;g.fillText(txt,256,68,470);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:t,toneMapped:false,color:new THREE.Color(1.25,1.25,1.25)});SIGNC.set(i,m);return m}

const WARM=[0xffd27a,0xffc65c,0xffe3a8,0xfff0cf],DARKGLASS=0x1a2133;
const SHUT=[0x2f7a5a,0x2f5f9a,0x7a2f3a,0x6a5a2f,0x3a6a7a];
/* Indian bazaar shop-house. Front faces +z; origin at ground centre. Returns {g,H}. */
export function shopHouse({w=6,d=6,h=3.4,col=0xd9b25c,seed=1,home=false,lit=.9}={}){
  const r=rng((seed*9973+7)>>>0||1);r();const K=new Kit(),M=kitMats();
  const base=new THREE.Color(col).lerp(new THREE.Color(0xffffff),.18),dark=base.clone().multiplyScalar(.72);
  const upper=h>=4.5?2:1,GF=3.1,FH=2.3,H=GF+upper*FH,trim=r()<.5?0xf1e6cf:0xe6d2b0,pLit=Math.min(.92,Math.max(.12,lit*.7));
  K.box('solid',w,H,d,0,H/2,0,base);
  for(let f=1;f<=upper;f++)K.box('plain',w+.18,.16,d+.18,0,GF+(f-1)*FH,0,trim);
  K.box('plain',w+.18,.18,d+.18,0,H,0,trim);K.box('plain',w+.3,.1,d+.3,0,H-.16,0,dark);
  for(const s of [-1,1])for(const t of [-1,1])K.box('plain',.26,H-GF,.26,s*(w/2),GF+(H-GF)/2,t*(d/2),trim);
  if(r()<.35){K.sph('metal',.32,.32,.08,(r()-.5)*(w-1.2),H+.9,(r()-.5)*(d-1.2),0xe8e8e8,10);K.cyl('metal',.03,.6,0,H+.45,0,0x777777,0,0,0,6)}
  for(const s of [-1,1]){K.box('plain',w+.1,.5,.14,0,H+.25,s*(d/2),trim);K.box('plain',.14,.5,d,s*(w/2),H+.25,0,trim)}
  if(r()<.55)K.cyl('plain',.48,.9,(r()-.5)*(w-1.6),H+.45,-(d/2)+1,0x24262c);
  if(r()<.4)K.box('metal',.7,.45,.5,(r()-.5)*(w-1.6),H+.22,(r()-.5)*(d-1.6),0xdcdcdc);
  const win=(px,pz,ry,y)=>{const ca=Math.cos(ry),sa=Math.sin(ry),P=(lx,lz)=>[px+lx*ca+lz*sa,pz-lx*sa+lz*ca];
    let [x,z]=P(0,.04);K.box('plain',1,1.3,.08,x,y,z,0xf4efe6,0,ry);
    const on=r()<pLit;[x,z]=P(0,.075);K.box(on?'glow':'glass',.78,1.08,.04,x,y,z,on?new THREE.Color(WARM[(r()*4)|0]).multiplyScalar(.75+r()*.35):DARKGLASS,0,ry);
    [x,z]=P(0,.09);K.box('plain',.78,.05,.02,x,y,z,0xf4efe6,0,ry);[x,z]=P(0,.1);K.box('plain',1.2,.08,.2,x,y-.7,z,trim,0,ry);K.box('plain',1.16,.14,.12,x,y+.74,z,trim,0,ry);
    if(r()<.5){const sc=SHUT[(r()*SHUT.length)|0];for(const s of [-1,1]){[x,z]=P(s*.68,.06);K.box('plain',.36,1.2,.05,x,y,z,sc,0,ry)}}
    if(r()<.22){[x,z]=P(.35,.22);K.box('metal',.66,.42,.34,x,y-.92,z,0xe9e9e9,0,ry);[x,z]=P(.35,.4);K.cyl('plain',.13,.02,x,y-.92,z,0x55585e,Math.PI/2,ry,0,10)}};
  for(let f=0;f<upper;f++){const y=GF+f*FH+FH*.52,nf=Math.max(2,Math.floor(w/1.8));
    for(let k=0;k<nf;k++)win(-w/2+(k+.5)*w/nf,d/2,0,y);
    const ns=Math.max(1,Math.floor(d/2.4));for(let k=0;k<ns;k++){const zz=-d/2+(k+.5)*d/ns;win(w/2,zz,Math.PI/2,y);win(-w/2,zz,-Math.PI/2,y)}
    win(0,-d/2,Math.PI,y)}
  if(r()<.6){const bw=w*.72,by=GF+.06,bz=d/2+.4;K.box('plain',bw,.12,.8,0,by,bz,trim);K.box('metal',bw,.06,.06,0,by+.9,bz+.38,0x2a2b31);
    for(const s of [-1,1])K.box('metal',.06,.06,.8,s*bw/2,by+.9,bz,0x2a2b31);
    for(let x=-bw/2;x<=bw/2+.01;x+=.2)K.box('metal',.035,.88,.035,x,by+.46,bz+.38,0x2a2b31);
    for(const s of [-1,.0,1])K.box('plain',.12,.35,.5,s*bw*.42,by-.2,bz-.1,trim);
    for(let k=0;k<3;k++)if(r()<.7){const px=(r()-.5)*(bw-.5);K.cyl('plain',.13,.22,px,by+.17,bz+.22,0xa0522d,0,0,0,8);K.sph('plain',.22,.2,.22,px,by+.42,bz+.22,0x2f7a3a,8)}}
  let sign=null;
  if(!home){const ow=w*.78;
    K.box('glow',ow,2.05,.02,0,1.05,d/2+.01,new THREE.Color(0xb07a3a).multiplyScalar(.55+lit*.35));
    const pc=[0xff5f5f,0xffd34f,0x5fd47a,0x5faaff,0xff8ad8,0xffffff,0xff9a3c];
    for(const y of [.55,1.05,1.55]){K.box('plain',ow*.95,.05,.3,0,y-.16,d/2+.15,0x5a3a20);
      for(let x=-ow/2+.2;x<ow/2-.15;x+=.24+r()*.1){const hh=.14+r()*.2;K.box('glow',.16+r()*.08,hh,.18,x,y-.13+hh/2,d/2+.15,new THREE.Color(pc[(r()*pc.length)|0]).multiplyScalar(.55))}}
    K.box('plain',ow*.85,.78,.4,0,.39,d/2+.42,0x6b4426);
    for(const s of [-1,1])K.box('solid',(w-ow)/2+.02,GF,.16,s*(ow/2+(w-ow)/4),GF/2,d/2+.04,dark);
    K.box('metal',ow,.26,.24,0,2.18,d/2+.1,0x8d9097);
    if(r()<.88){const ai=(r()*6)|0;K.add('awn'+ai,pln(),0xffffff,0,1.98,d/2+.62,ow+.3,1.15,1,-Math.PI/2+.38,0,0);K.box('awn'+ai,ow+.3,.18,.02,0,1.78,d/2+1.16,0xffffff)}
    sign=new THREE.Mesh(new THREE.PlaneGeometry(ow*.96,.64),signTex((seed*7)>>>0));sign.position.set(0,2.72,d/2+.15);
    K.box('plain',ow,.74,.1,0,2.72,d/2+.08,0x1a1c2e);
    if(r()<.3){const vs=new THREE.Mesh(new THREE.PlaneGeometry(1.6,.45),signTex((seed*13+5)>>>0));vs.rotation.z=Math.PI/2;vs.position.set(w/2-.1,GF+1.1,d/2+.32);vs.rotation.y=0;sign.userData.v=vs}}
  else{K.box('plain',1.2,2.2,.1,0,1.1,d/2+.05,0x3b2416);K.box('plain',1.6,.18,.6,0,.09,d/2+.3,0x9a9a9a);K.box('glow',.2,.2,.05,.75,2,d/2+.08,0xffe0a0);
    for(const s of [-1,1]){K.box('plain',1,1.2,.08,s*(w/2-1.2),1.5,d/2+.04,0xf4efe6);K.box('glow',.78,1,.04,s*(w/2-1.2),1.5,d/2+.08,new THREE.Color(WARM[1]).multiplyScalar(.6+lit*.3))}}
  const g=K.build(new THREE.Group(),M);if(sign){g.add(sign);if(sign.userData.v)g.add(sign.userData.v)}return {g,H}}

/* yellow-black painted kerbs around each block */
export function kerbs(scene,centers,B){const seg=1.0,pts=[];for(const [cx,cz] of centers){const h=B/2;
    for(let s=-h+seg/2;s<h;s+=seg){pts.push([cx+s,cz-h,0],[cx+s,cz+h,0],[cx-h,cz+s,1],[cx+h,cz+s,1])}}
  const im=new THREE.InstancedMesh(new THREE.BoxGeometry(seg*.98,.32,.22),stdOrLam({roughness:.7}),pts.length),o=new THREE.Object3D(),c=new THREE.Color();
  pts.forEach((p,i)=>{o.position.set(p[0],.16,p[1]);o.rotation.set(0,p[2]?Math.PI/2:0,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);c.set(Math.round((p[2]?p[1]:p[0])/seg)%2?0xe8c21a:0x1c1c20);im.setColorAt(i,c)});
  scene.add(im);return im}

/* vehicles: front is +x. 'car' or 'auto' (three-wheeler). userData.brake = tail-light mesh (own material) */
let PLATE=null;function plateMat(){if(PLATE)return PLATE;const c=document.createElement('canvas');c.width=256;c.height=80;const g=c.getContext('2d');g.fillStyle='#f2c230';g.fillRect(0,0,256,80);g.strokeStyle='#222';g.lineWidth=6;g.strokeRect(3,3,250,74);
  g.fillStyle='#1a1a1a';g.font='800 50px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('MC 07',128,43);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;PLATE=new THREE.MeshBasicMaterial({map:t});return PLATE}
let BACKTXT=null;function backMat(){if(BACKTXT)return BACKTXT;const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.fillStyle='#f4c430';g.fillRect(0,0,256,64);
  g.fillStyle='#b3261e';g.font='800 34px Mukta, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('हॉर्न ओके प्लीज़',128,34,240);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;BACKTXT=stdOrLam({map:t});return BACKTXT}

/* ======================= v2: people, vehicles, trees, water, buildings ======================= */
const ni=g=>g.index?g.toNonIndexed():g;
const sph=(n=10)=>GEO['s'+n]||(GEO['s'+n]=ni(new THREE.SphereGeometry(1,n,Math.max(5,Math.round(n*.7)))));
const hemi=()=>GEO.hm||(GEO.hm=ni(new THREE.SphereGeometry(1,12,6,0,Math.PI*2,0,Math.PI/2)));
const tor=()=>GEO.to||(GEO.to=ni(new THREE.TorusGeometry(1,.24,8,18)));
const capG=(r,l)=>{const k='cp'+r+'_'+l;return GEO[k]||(GEO[k]=ni(new THREE.CapsuleGeometry(r,l,3,10)))};
const lathe=(k,pts,n=14)=>GEO[k]||(GEO[k]=ni(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),n)));
Kit.prototype.sph=function(key,rx,ry,rz,x,y,z,color,n=10){return this.add(key,sph(n),color,x,y,z,rx,ry,rz)};
function seg(K,key,x1,y1,x2,y2,z,t,d,color){const dx=x2-x1,dy=y2-y1;return K.box(key,Math.hypot(dx,dy),t,d,(x1+x2)/2,(y1+y2)/2,z,color,0,0,Math.atan2(dy,dx))}

/* ---------- people: rounded body, face, coat, hat; arms swing with the legs ---------- */
let PMAT=null;const pMat=()=>PMAT||(PMAT=stdOrLam({vertexColors:true,roughness:.78}));
export function personModel({coat=0x7a5230,hat=0x2a2a2a,skin=0xc68a5a,pants=0x22263a,noHat=false,female=false,band=0xb8452e,hair=0x1a1410}={}){
  const g=new THREE.Group(),K=new Kit(),mats={plain:pMat()};
  const c=new THREE.Color(coat),cd=c.clone().multiplyScalar(.62),sk=new THREE.Color(skin),skd=sk.clone().multiplyScalar(.82);
  if(female)K.add('plain',lathe('ldress',[[0,.68],[.6,.68],[.5,1.05],[.37,1.5],[.37,1.78],[.42,1.98],[.27,2.12],[0,2.14]]),c,0,0,0,1,1,.8);
  else K.add('plain',lathe('lcoat',[[0,.6],[.5,.6],[.47,.9],[.43,1.3],[.41,1.62],[.44,1.86],[.47,1.99],[.3,2.12],[0,2.14]]),c,0,0,0,1,1,.78);
  K.add('plain',cyl(16),cd,0,1.53,0,female?.39:.445,.1,female?.32:.35);
  if(!female){for(const s of [-1,1])K.box('plain',.13,.5,.04,s*.12,1.84,.33,cd,-.08,0,s*.38);for(const y of [1.32,1.15,.98])K.sph('plain',.035,.035,.03,.0,y,.36,cd,6)}
  K.add('plain',cyl(14),cd,0,2.1,0,.29,.13,.25);
  K.cyl('plain',.11,.22,0,2.2,0,sk,0,0,0,10);
  K.sph('plain',.3,.33,.3,0,2.45,0,sk,14);
  K.sph('plain',.05,.08,.06,.3,2.45,0,skd,6);K.sph('plain',.05,.08,.06,-.3,2.45,0,skd,6);
  for(const s of [-1,1]){K.sph('plain',.05,.055,.03,s*.1,2.48,.265,0xf4f1ea,6);K.sph('plain',.03,.035,.02,s*.1,2.48,.285,0x1b130e,6);K.box('plain',.11,.025,.03,s*.1,2.565,.27,hair,0,0,s*-.12)}
  K.sph('plain',.045,.065,.06,0,2.42,.29,skd,6);K.box('plain',.11,.022,.02,0,2.33,.272,0x7a3b30);
  if(female||noHat){K.add('plain',hemi(),hair,0,2.5,-.02,.33,.3,.33,-.18,0,0)}
  if(female){K.sph('plain',.3,.42,.16,0,2.26,-.19,hair,10);if(noHat)K.sph('plain',.13,.24,.13,0,2.3,-.36,hair,8)}
  if(!noHat){const rb=female?.5:.58;K.add('plain',cyl(18),hat,0,2.7,0,rb,.045,rb*.9);
    K.add('plain',GEO.cr||(GEO.cr=ni(new THREE.CylinderGeometry(.86,1,1,14))),hat,0,2.9,0,female?.3:.33,.36,female?.28:.3);
    K.add('plain',cyl(14),band,0,2.765,0,female?.315:.345,.08,female?.295:.315);K.box('plain',.04,.05,.3,0,3.06,0,new THREE.Color(hat).multiplyScalar(.6))}
  K.build(g,mats);
  const limb=(px,py,rz,build)=>{const p=new THREE.Group();p.position.set(px,py,0);p.rotation.z=rz;const L=new Kit();build(L);L.build(p,mats);g.add(p);return p};
  const sx=female?.43:.47;
  const armL=limb(-sx,2.0,-.11,L=>{L.add('plain',capG(.115,.6),c,0,-.42,0,1,1,1);L.add('plain',cyl(12),cd,0,-.76,0,.125,.08,.125);L.sph('plain',.1,.11,.1,0,-.88,.02,sk,8)});
  const armR=limb(sx,2.0,.11,L=>{L.add('plain',capG(.115,.6),c,0,-.42,0,1,1,1);L.add('plain',cyl(12),cd,0,-.76,0,.125,.08,.125);L.sph('plain',.1,.11,.1,0,-.88,.02,sk,8)});
  const leg=s=>limb(s*.17,.92,0,L=>{L.add('plain',capG(.13,.58),new THREE.Color(pants),0,-.43,0,1,1,1);L.box('plain',.24,.15,.38,0,-.85,.06,0x1c1510)});
  const legL=leg(-1),legR=leg(1);
  const sync=()=>{const a=legL.rotation.x,b=legR.rotation.x,w=Math.abs(a)<.95&&Math.abs(b)<.95;armR.rotation.x=w?a*.8:-.4;armL.rotation.x=w?b*.8:-.4};
  for(const L of [legL,legR]){const f=L.rotation._onChangeCallback;L.rotation._onChange(()=>{f();sync()})}
  g.userData={legL,legR,armL,armR};return g}

/* ---------- vehicles ---------- */
function shp(pts){const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++){const p=pts[i];if(p.length===2)s.lineTo(p[0],p[1]);else if(p.length===4)s.quadraticCurveTo(p[0],p[1],p[2],p[3]);else s.absarc(p[0],p[1],p[2],p[3],p[4],false)}return s}
function extr(key,s,depth,bev=.05,seg=6){return GEO[key]||(GEO[key]=(g=>(g.translate(0,0,-depth/2),ni(g)))(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:bev>0,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:seg})))}
const ARCH=(xf,xr,r,y)=>[[xf+r,y],[xf,y-.04,r,0,Math.PI],[xr+r,y],[xr,y-.04,r,0,Math.PI]];
const BODIES={
  car:{w:1.16,xf:.8,xr:-.82,wr:.3,body:[[-1.32,.34],[-1.34,.72],[-1.33,.92,-1.1,.96],[1.0,.9],[1.34,.86,1.37,.72],[1.37,.46],[1.3,.34]],
       cab:[[-.86,.93],[-.5,1.4],[.28,1.42],[.76,.92]],roof:[-.5,.28,1.42]},
  sports:{w:1.2,xf:.85,xr:-.85,wr:.3,body:[[-1.35,.32],[-1.38,.68],[-1.3,.8,-1.05,.8],[1.05,.72],[1.4,.66,1.42,.55],[1.42,.42],[1.32,.32]],
       cab:[[-.95,.78],[-.45,1.14],[.15,1.16],[.75,.74]],roof:[-.45,.15,1.16]},
  jeep:{w:1.3,xf:.85,xr:-.85,wr:.38,body:[[-1.3,.42],[-1.32,1.12],[.6,1.12],[1.36,1.02],[1.38,.52],[1.3,.42]],
       cab:[[-1.22,1.1],[-1.18,1.78],[.42,1.78],[.6,1.1]],roof:[-1.18,.42,1.78]}};
export function vehicleModel(col,kind,{glow,driver}={}){const K=new Kit(),M=kitMats(),g=new THREE.Group();let back=-1.3,front=1.3,lampY=.72,bz=.45;
  const wheel=(x,z,r=.3,w=.22)=>{K.cyl('plain',r,w,x,r,z,0x111114,Math.PI/2,0,0,16);K.cyl('metal',r*.6,w+.02,x,r,z,0xc9ced6,Math.PI/2,0,0,12);K.cyl('plain',r*.22,w+.05,x,r,z,0x2a2c31,Math.PI/2,0,0,8)};
  if(kind==='auto'){const Y=0xffd43a,Gr=0x34b85a;back=-1.05;front=1.15;lampY=1.12;bz=.42;
    K.box('plain',2.0,.14,1.12,0,.42,0,0x1d1d22);
    K.add('paint',extr('autob',shp([[-1.06,.45],[-1.1,.7],[-1.06,1.02,-.85,1.08],[-.3,1.08],[-.25,.72],[.45,.66],[.78,.82],[.98,1.2],[1.1,1.18],[1.15,.78,1.0,.5],[.95,.45]]),1.16,.04),Gr,0,0,0,1,1,1);
    K.add('paint',cyl(18),Y,-.05,1.9,0,.3,2.05,.66,0,0,Math.PI/2);K.box('paint',.1,1.05,1.24,-1.02,1.5,0,Y);K.box('plain',2.1,.06,1.36,-.05,1.62,0,0x1d1d22);
    K.box('glass',.04,.42,.72,-1.08,1.55,0,0x101624);
    K.box('paint',.08,.75,1.1,.78,1.62,0,Y,0,0,-.25);K.box('glass',.04,.52,.9,.83,1.62,0,0x2a3550,0,0,-.25);
    for(const s of [-1,1]){K.box('metal',.05,.9,.05,.7,1.55,s*.56,0x1d1d22);K.box('metal',1.0,.05,.05,.05,1.1,s*.6,0xd0d4da);K.box('plain',.62,.42,.03,-.62,1.32,s*.64,0x1d1d22)}
    K.box('plain',.7,.28,1.0,-.45,1.0,0,0x8a2230);K.box('plain',.12,.55,1.0,-.82,1.3,0,0x8a2230);
    K.box('metal',.06,.06,.7,.72,1.32,0,0x1d1d22);K.sph('paint',.18,.12,.5,1.0,.62,0,Gr,10);
    wheel(1.0,0,.27,.18);wheel(-.55,.6,.28);wheel(-.55,-.6,.28);
    K.sph('glow',.08,.08,.04,1.12,1.12,0,0xfff4d6,8);
    if(driver)try{const d=driver();d.position.set(.32,kind==="auto"?.22:.45,0);if(kind==="auto")d.scale.multiplyScalar(.92);d.rotation.y=Math.PI/2;g.add(d)}catch(e){}
    const bt=new THREE.Mesh(new THREE.PlaneGeometry(.9,.22),backMat());bt.position.set(-1.12,.86,0);bt.rotation.y=-Math.PI/2;g.add(bt)}
  else{const taxi=kind==='taxi',B=BODIES[kind==='jeep'?'jeep':kind==='sports'?'sports':'car'],bc=taxi?0x17171a:col,tc=taxi?0xf2c230:col;
    const body=[...B.body,...ARCH(B.xf,B.xr,B.wr+.1,B.body[0][1])];
    K.add('paint',extr('bd_'+(kind==='taxi'?'car':kind==='jeep'||kind==='sports'?kind:'car'),shp(body),B.w,.05),bc,0,0,0,1,1,1);
    K.add('glass',extr('cb_'+(kind==='jeep'||kind==='sports'?kind:'car'),shp(B.cab),B.w-.18,.03),0x16202e,0,0,0,1,1,1);
    const [r0,r1,ry]=B.roof,cz=(B.w-.18)/2+.02;K.box('paint',r1-r0+.06,.07,B.w-.08,(r0+r1)/2,ry+.03,0,tc);
    const cb=B.cab;for(const s of [-1,1]){seg(K,'paint',cb[0][0],cb[0][1],cb[1][0],cb[1][1],s*cz,.07,.07,tc);seg(K,'paint',cb[2][0],cb[2][1],cb[3][0],cb[3][1],s*cz,.07,.07,tc)}
    K.box('paint',.08,Math.abs(cb[1][1]-cb[0][1])-.02,B.w-.1,(r0+r1)/2-.05,(cb[0][1]+ry)/2,0,tc);
    front=B.body.reduce((m,p)=>Math.max(m,p[0]),0)+.05;back=B.body.reduce((m,p)=>Math.min(m,p[0]),0)-.05;lampY=kind==='sports'?.56:kind==='jeep'?.85:.72;
    for(const s of [-1,1])K.box('metal',.1,.16,B.w+.08,s>0?front+.02:back-.02,kind==='jeep'?.55:.46,0,0xc7ccd3);
    K.box('plain',.04,.18,.62,front+.02,lampY-.12,0,0x15161a);
    for(const s of [-1,1]){K.box('glow',.04,.11,.24,front+.01,lampY,s*.4,0xfff4d6);K.box('glow',.04,.05,.08,front,lampY-.12,s*.5,0xff9a2a);K.box('plain',.12,.08,.06,cb[3][0]-.08,cb[3][1]+.06,s*(B.w/2+.1),bc)}
    if(kind==='jeep'){K.cyl('plain',.34,.2,back-.14,.95,0,0x111114,0,0,Math.PI/2,14);K.cyl('metal',.2,.22,back-.14,.95,0,0xc9ced6,0,0,Math.PI/2,10)}
    if(taxi){K.box('glow',.3,.14,.5,(r0+r1)/2,ry+.14,0,0xffe27a)}
    const zr=B.w/2+.04;wheel(B.xf,zr,B.wr);wheel(B.xf,-zr,B.wr);wheel(B.xr,zr,B.wr);wheel(B.xr,-zr,B.wr);
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(.42,.13),plateMat());pl.position.set(back-.08,.6,0);pl.rotation.y=-Math.PI/2;g.add(pl);
    const pf=pl.clone();pf.position.set(front+.08,.46,0);pf.rotation.y=Math.PI/2;g.add(pf);bz=.45}
  K.build(g,M);
  const bg=merge([0,1].map(k=>{const b=bx().clone();_m4.compose(_v.set(back-.03,lampY,(k?1:-1)*bz),_q.identity(),_s.set(.05,.13,.26));b.applyMatrix4(_m4);b.setAttribute('color',new THREE.BufferAttribute(new Float32Array(b.attributes.position.count*3).fill(1),3));return b}));
  const br=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:0x550000,toneMapped:false}));g.add(br);g.userData.brake=br;
  if(glow){const hl=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xfff2c0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));hl.scale.set(kind==='auto'?1.4:2,kind==='auto'?1.4:2,1);hl.position.set(front,lampY,0);g.add(hl)}
  if(GFX.hq){const hb=headBeam();hb.position.set(front-.05,lampY-.05,0);if(kind==='auto')hb.scale.set(1,.8,.8);g.add(hb)}
  return g}
/* motorbike or scooter, front +x; seat top about 1.0 */
export function bikeModel(col,{scooter=false,glow}={}){const K=new Kit(),M=kitMats(),g=new THREE.Group();
  for(const x of [-.62,.62]){K.add('plain',tor(),0x141416,x,.32,0,.29,.29,.29*1.4);K.cyl('metal',.19,.05,x,.32,0,0xb8bcc4,Math.PI/2,0,0,14);K.cyl('plain',.05,.14,x,.32,0,0x55585e,Math.PI/2,0,0,8)}
  for(const s of [-1,1])seg(K,'metal',.62,.32,.42,1.12,s*.09,.05,.04,0xc0c4cc);
  K.cyl('metal',.025,.78,.42,1.18,0,0x2a2b31,Math.PI/2,0,0,8);for(const s of [-1,1])K.cyl('plain',.035,.12,.42,1.18,s*.36,0x111111,Math.PI/2,0,0,8);
  K.box('paint',.36,.04,.15,.68,.66,0,col,0,0,-.55);K.box('paint',.4,.04,.15,-.68,.68,0,col,0,0,.55);
  if(scooter){K.box('paint',.1,.72,.42,.4,.78,0,col,0,0,-.16);K.box('plain',.62,.07,.34,.05,.52,0,0x2a2b31);K.sph('paint',.45,.24,.25,-.33,.78,0,col,12);
    K.sph('paint',.14,.13,.22,.47,1.12,0,col,10);K.sph('plain',.32,.07,.16,-.26,1.02,0,0x1c1c20,10);K.sph('glow',.07,.07,.05,.6,1.1,0,0xfff4d6,8)}
  else{K.sph('paint',.32,.17,.2,.15,.98,0,col,12);K.sph('plain',.3,.07,.14,-.25,.97,0,0x1c1c20,10);K.box('paint',.42,.24,.3,-.32,.78,0,col);
    K.box('metal',.44,.3,.24,0,.56,0,0x9a9ea6);K.cyl('metal',.045,.8,-.32,.42,.17,0xd5d8dd,0,0,Math.PI/2,8);seg(K,'metal',-.05,.7,-.62,.32,0,.05,.05,0x2a2b31);
    K.sph('glow',.09,.09,.06,.58,1.04,0,0xfff4d6,8);K.box('glow',.04,.07,.14,-.74,.86,0,0xff3030)}
  K.build(g,M);
  if(glow){const hl=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xfff2c0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));hl.scale.set(1.5,1.5,1);hl.position.set(.75,1.05,0);g.add(hl)}
  return g}

/* ---------- trees: leafy clusters, one instanced mesh, gentle wind sway ---------- */
export const TIME={value:0};
function sway(m){m.onBeforeCompile=s=>{s.uniforms.uT=TIME;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 swP=instanceMatrix*vec4(0.,0.,0.,1.);\n#else\nvec4 swP=vec4(0.);\n#endif\nfloat swK=max(0.,position.y-1.2);transformed.x+=sin(uT*1.3+swP.x*.21+swP.z*.17)*.05*swK;transformed.z+=cos(uT*1.1+swP.z*.19)*.04*swK;')};return m}
function treeGeo(flower,lite){const parts=[],r=rng(flower?33:17),A=(geo,col,x,y,z,s,sy=s)=>{const q=geo.clone();q.scale(s,sy,s);q.translate(x,y,z);const n=q.attributes.position.count,c=new Float32Array(n*3),p=q.attributes.position;
    for(let i=0;i<n;i++){const h=(p.getY(i)-1.4)/2.6,cc=col(h,r());c[i*3]=cc.r;c[i*3+1]=cc.g;c[i*3+2]=cc.b}q.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(q)};
  const trunk=ni(new THREE.CylinderGeometry(.13,.22,1.8,7));trunk.translate(0,.9,0);A(trunk,()=>new THREE.Color(0x5a3c24),0,0,0,1);
  const br=ni(new THREE.CylinderGeometry(.05,.09,.9,5));if(!lite)for(const [a,t] of [[.6,.7],[2.6,-.6],[4.3,.5]]){const b=br.clone();b.rotateZ(t);b.rotateY(a);b.translate(Math.cos(a)*.25,1.75,-Math.sin(a)*.25);A(b,()=>new THREE.Color(0x5a3c24),0,0,0,1)}
  const blob=new THREE.IcosahedronGeometry(1,lite?0:1),bp=blob.attributes.position;for(let i=0;i<bp.count;i++){const v=new THREE.Vector3().fromBufferAttribute(bp,i),k=1+.16*Math.sin(v.x*5.1+v.y*3.7)*Math.cos(v.z*4.3);bp.setXYZ(i,v.x*k,v.y*k,v.z*k)}
  const leaf=flower?(h,q)=>new THREE.Color().setHSL(q<.28?.33:.0+q*.04,q<.28?.45:.78,.3+h*.14+q*.06):(h,q)=>new THREE.Color().setHSL(.26+q*.07,.5+q*.15,.17+h*.16+q*.05);
  for(const [x,y,z,s] of (lite?[[0,2.6,0,1.15],[.55,2.3,.3,.85],[-.5,2.4,-.3,.85],[-.1,3.2,.1,.8]]:[[0,2.6,0,1.05],[.65,2.3,.3,.75],[-.6,2.35,-.25,.78],[.15,2.3,-.62,.7],[-.2,3.25,.15,.72],[.35,2.95,.45,.6]]))A(blob,leaf,x,y,z,s,s*.86);
  const g=merge(parts.map(ni));g.computeVertexNormals();return g}
let TREEM=null;
export function treeMesh(n,flower=false,lite=false){TREEM=TREEM||sway(GFX.hq?new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}):new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}));
  const key='tr'+flower+lite;return new THREE.InstancedMesh(GEO[key]||(GEO[key]=treeGeo(flower,lite)),TREEM,n)}

/* ---------- water: moving ripples, night-sky colour, sparkles; planar reflection on HQ ---------- */
const WATER={uniforms:{color:{value:new THREE.Color(0x7f8fb0)},tDiffuse:{value:null},textureMatrix:{value:new THREE.Matrix4()},uT:TIME,uRefl:{value:0},deep:{value:new THREE.Color(0x0a1f3e)},sky:{value:new THREE.Color(0x3a3f7a)},
   fogColor:{value:new THREE.Color()},fogNear:{value:1},fogFar:{value:2000},fogDensity:{value:0}},
 vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vW;
  #include <fog_pars_vertex>
  void main(){vUv=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
  }`,
 fragmentShader:`uniform vec3 color;uniform sampler2D tDiffuse;uniform float uT;uniform float uRefl;uniform vec3 deep;uniform vec3 sky;varying vec4 vUv;varying vec3 vW;
  #include <fog_pars_fragment>
  float h(vec2 p){return sin(p.x*1.7+uT*1.1)*cos(p.y*1.3-uT*.9)+.6*sin(p.x*3.1-p.y*2.3+uT*1.7)+.35*sin(p.y*5.7+p.x*1.3-uT*2.3)+.2*sin(p.x*9.1+p.y*7.7+uT*3.1);}
  void main(){vec2 p=vW.xz*.55+vec2(0.,uT*.35);float e=.05;vec2 n=vec2(h(p+vec2(e,0.))-h(p-vec2(e,0.)),h(p+vec2(0.,e))-h(p-vec2(0.,e)))/(2.*e);
   vec3 N=normalize(vec3(-n.x*.06,1.,-n.y*.06));vec3 V=normalize(cameraPosition-vW);float fr=.06+.94*pow(1.-max(dot(N,V),0.),5.);
   vec3 col=mix(deep,sky,fr*.9);
   if(uRefl>.5&&vUv.w>.01){vec4 u=vUv;u.xy+=N.xz*1.4;vec3 r=texture2DProj(tDiffuse,u).rgb;if(any(isnan(r))||any(isinf(r)))r=vec3(0.);r=clamp(r,0.,3.);col=mix(col,r*color*1.25+deep*.2,.55+fr*.35);}
   vec3 L=normalize(vec3(-.3,.5,-.8));float sp=pow(max(dot(reflect(-L,N),V),0.),260.);col+=vec3(1.,.9,.75)*sp*.55;
   float gl=smoothstep(.985,.999,sin(vW.x*3.1+uT*.7)*sin(vW.z*2.3-uT*1.3)*.5+.5+n.x*.01);col+=vec3(.9,.85,1.)*gl*.12*(1.-fr);
   if(any(isnan(col)))col=deep;gl_FragColor=vec4(clamp(col,0.,6.),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`};
export function waterMesh(geo,{reflect=false}={}){let m;
  if(reflect&&GFX.hq)try{m=new Reflector(geo,{textureWidth:512,textureHeight:512,clipBias:.003,color:0x8f9fc0,shader:WATER});m.material.uniforms.uRefl.value=1;m.material.uniforms.uT=TIME;m.material.fog=true;m.userData.refl=true;return m}catch(e){console.warn('water refl',e)}
  const mat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.clone(WATER.uniforms),vertexShader:WATER.vertexShader,fragmentShader:WATER.fragmentShader,fog:true});mat.uniforms.uT=TIME;
  return new THREE.Mesh(geo,mat)}

/* ---------- small helpers for city objects ---------- */
export function kit(){return new Kit()}
export function kitBuild(K,g){return K.build(g||new THREE.Group(),kitMats())}
export function lampGeo(){if(GEO.lamp)return GEO.lamp;const K=new Kit(),c=v=>new THREE.Color(v,v,v);
  K.cyl('p',.2,.4,0,.2,0,c(.35),0,0,0,8);K.cyl('p',.08,4,0,2,0,c(.3),0,0,0,8);K.cyl('p',.12,.1,0,1.2,0,c(.55),0,0,0,8);K.cyl('p',.14,.12,0,3.7,0,c(.55),0,0,0,8);
  K.add('p',frus(),c(.25),0,3.86,0,.3,.2,.3);K.add('p',frus(),c(.25),0,4.34,0,.26,.16,.26,Math.PI,0,0);K.sph('p',.06,.06,.06,0,4.47,0,c(.6),6);return GEO.lamp=merge(K.p.p)}
export function stoneTex(rep){return canvasTex(256,(g,n)=>{const r=rng(23);g.fillStyle='#8f8a80';g.fillRect(0,0,n,n);const rows=8,hh=n/rows;
  for(let y=0;y<rows;y++){let x=-(y%2)*20;while(x<n){const w=26+r()*30,v=120+r()*60;g.fillStyle=`rgb(${v},${v*.96|0},${v*.9|0})`;g.fillRect(x+1,y*hh+1,w-2,hh-2);x+=w}}
  speckle(g,n,1500,r,60,220,.2)},rep)}
export function grassTex(rep){return canvasTex(256,(g,n)=>{const r=rng(29);g.fillStyle='#b9c9a8';g.fillRect(0,0,n,n);
  for(let i=0;i<5000;i++){const v=140+r()*110;g.strokeStyle=`rgba(${v*.8|0},${v},${v*.65|0},.35)`;const x=r()*n,y=r()*n;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*3,y-2-r()*4);g.stroke()}
  for(let i=0;i<60;i++){g.fillStyle=['#fff6c0','#ffd0e0','#f0f0ff'][i%3];g.fillRect(r()*n,r()*n,2,2)}},rep)}
export function mountainGeo(){if(GEO.mtn)return GEO.mtn;const g=new THREE.ConeGeometry(1,1,14,6),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),t=y+.5;if(t>.999)continue;const k=1+.18*Math.sin(a*3+y*6)+.1*Math.sin(a*7-y*11);p.setXYZ(i,x*k,y+.04*Math.sin(a*5),z*k)}
  g.computeVertexNormals();return GEO.mtn=g}

/* ---------- neon text boards ---------- */
const NT=new Map();
export function neonMat(txt,col='#ffd36b',bg='#141626',w=512,h=128){const k=txt+col+bg+w;if(NT.has(k))return NT.get(k);const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  const draw=()=>{g.clearRect(0,0,w,h);g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=col;g.lineWidth=6;g.shadowColor=col;g.shadowBlur=18;g.strokeRect(10,10,w-20,h-20);
    g.font=`800 ${Math.round(h*.52)}px Mukta, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.shadowBlur=22;g.fillText(txt,w/2,h/2+4,w-40);g.fillStyle=col;g.shadowBlur=8;g.fillText(txt,w/2,h/2+4,w-40);g.shadowBlur=0};
  draw();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshBasicMaterial({map:t,toneMapped:false});NT.set(k,m);
  if(document.fonts&&document.fonts.load)document.fonts.load('800 40px Mukta').then(()=>{draw();t.needsUpdate=true}).catch(()=>{});return m}
function board(g,txt,col,w,h,x,y,z,ry=0){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),neonMat(txt,col));p.position.set(x,y,z);p.rotation.y=ry;g.add(p);return p}
function pillars(K,xs,z,h,y0,col,r=.22){for(const x of xs){K.cyl('plain',r,h,x,y0+h/2,z,col,0,0,0,12);K.box('plain',r*2.6,.16,r*2.6,x,y0+h,z,col);K.box('plain',r*2.6,.16,r*2.6,x,y0+.08,z,col)}}

/* police station (13 x 5 x 7, door on +z) */
export function policeDecor(g){const K=new Kit(),W=0xe8e2d0,BL=0x22346a;
  for(const s of [-1,1])for(const t of [-1,1])K.box('plain',.4,5,.4,s*6.5,2.5,t*3.5,W);
  K.box('plain',13.3,.35,.1,0,1.05,3.53,BL);K.box('plain',13.3,.12,.1,0,1.3,3.53,W);
  K.box('plain',4.4,.25,2.4,0,3.3,4.6,W);pillars(K,[-1.9,1.9],5.6,3.2,0,W);K.box('plain',4.6,.18,2.6,0,.09,4.7,0x9a9a9a);K.box('plain',4.2,.18,2,0,.27,4.5,0xb0b0b0);
  K.box('plain',2.6,2.7,.12,0,1.35,3.56,0x203050);K.box('glow',2.2,2.3,.05,0,1.3,3.6,new THREE.Color(0xffd890).multiplyScalar(.55));
  for(const s of [-1,1]){K.box('metal',.12,.5,.12,s*1.6,2.75,3.75,0x2a2a2a);K.sph('glow',.16,.16,.16,s*1.6,2.45,3.85,0xffe0a0,8)}
  kitBuild(K,g);board(g,'पुलिस थाना · POLICE','#7ab8ff',4.2,.9,0,3.95,5.82)}
/* hospital (13 x 7 x 9, door on +z) */
export function hospitalDecor(g){const K=new Kit();
  for(let f=0;f<3;f++)K.box('glass',13.1,.7,.06,0,1.6+f*2.1,4.53,0x5aa8d8);
  for(const s of [-1,1])K.box('plain',.5,7.2,.5,s*6.5,3.6,4.3,0xffffff);K.box('plain',13.4,.3,9.4,0,7.05,0,0xdfe8ef);
  pillars(K,[-2.3,2.3],6.4,2.9,0,0xffffff,.18);K.box('plain',1.8,.08,3,0,.06,7.5,0xe6e6e6);
  for(let k=-3;k<=3;k++)K.box('plain',.12,.02,2.2,k*.9,.32,8.2,0xffffff);
  kitBuild(K,g);board(g,'अस्पताल · HOSPITAL','#ff6b6b',5.4,1.1,0,5.35,4.62);
  const cr=new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.4),neonMat('✚','#ff3a3a','#ffffff',128,128));cr.position.set(0,9,.2);g.add(cr);const cb=cr.clone();cb.rotation.y=Math.PI;cb.position.z=-.2;g.add(cb)}
/* bazaar hall (12 x 5.5 x 12, door on +x) */
export function marketDecor(g){const K=new Kit(),C=0xf3d7a8;
  for(const z of [-4,0,4]){const gc=new THREE.Color(0xffb35c).multiplyScalar(.7);K.box('glow',.05,2.2,2.2,6.08,1.1,z,gc);K.add('glow',GEO.hd||(GEO.hd=ni(new THREE.CircleGeometry(1,16,0,Math.PI))),gc,6.09,2.2,z,1.1,1.1,1,0,Math.PI/2,0);K.box('plain',.12,.12,2.5,6.12,.06,z,C)}
  for(const z of [-6,-2,2,6])K.box('plain',.5,4.6,.5,6.2,2.3,z,C);K.box('plain',.6,.5,12.6,6.2,4.6,0,C);
  const fl=[0xff4d4d,0xffd34f,0x3fd17a,0x4aa8ff,0xff7ad1,0xffffff];for(let k=0;k<22;k++){const z=-5.8+k*.55;K.add('plain',GEO.tri||(GEO.tri=ni(new THREE.ConeGeometry(.2,.4,3))),fl[k%6],6.75,4.25-Math.sin(k/21*Math.PI)*.35,z,1,1,.25,Math.PI,0,0)}
  for(const z of [-3,3]){K.cyl('plain',.02,.5,6.7,4.4,z,0x222222,0,0,0,6);K.sph('glow',.22,.3,.22,6.7,3.9,z,0xff9a3c,10)}
  kitBuild(K,g);board(g,'जासूस बाज़ार','#ffd36b',6,1.2,6.5,5.4,0,Math.PI/2)}
/* Pro tower (7x16x7 + 5x4x5 crown) */
export function towerDecor(g){const K=new Kit(),F=0xb8923a;
  for(const s of [-1,1]){for(let k=-3;k<=3;k++){K.box('metal',.14,16,.3,k*1.05,8,s*3.58,F);K.box('metal',.3,16,.14,s*3.58,8,k*1.05,F)}}
  for(let y=1;y<16;y+=1.6)K.box('glow',7.25,.08,7.25,0,y,0,new THREE.Color(0xffd36b).multiplyScalar(.6));
  K.box('plain',8.4,.6,8.4,0,.3,0,0x3a3020);K.box('plain',7.6,.35,7.6,0,16.2,0,0x6a5020);K.box('glow',7.7,.12,7.7,0,16.45,0,0xffe29a);
  for(const s of [-1,1])for(let k=-2;k<=2;k++){K.box('metal',.12,4,.2,k*1.1,18,s*2.58,F);K.box('metal',.2,4,.12,s*2.58,18,k*1.1,F)}
  K.box('glow',5.3,.12,5.3,0,20.05,0,0xffe29a);K.cyl('metal',.08,5,0,22.5,0,0xd8d8d8,0,0,0,6);
  K.box('plain',3.4,.2,2,0,3,4.4,0x3a3020);pillars(K,[-1.5,1.5],5.2,2.9,0,0xf0e2b0,.14);
  kitBuild(K,g);board(g,'⭐ PRO','#ffd36b',3,.8,0,2.5,3.62)}
/* haveli (12 x 5 x 9, front +z) */
export function haveliDecor(g){const K=new Kit(),S=0xe6c38a,D=0x8a5a2a;
  K.box('plain',12.4,.22,9.4,0,3.52,0,D);K.box('plain',12.4,.25,9.4,0,4.85,0,D);
  for(const x of [-3.6,0,3.6]){K.box('plain',2,1.1,.9,x,4.15,4.85,S);K.box('glow',1.4,.7,.05,x,4.15,5.31,new THREE.Color(0xffb347).multiplyScalar(.6));
    for(let k=-2;k<=2;k++)K.box('plain',.08,.7,.06,x+k*.32,4.15,5.34,0x6a4020);K.add('plain',hemi(),S,x,4.7,4.85,1.05,.5,.5);K.box('plain',2.2,.12,1,x,3.6,4.9,D);
    for(const s of [-1,1])K.add('plain',GEO.brk||(GEO.brk=ni(new THREE.ConeGeometry(.16,.4,4))),D,x+s*.8,3.36,4.75,1,1,1,Math.PI,0,0)}
  for(let k=-2;k<=2;k++){K.cyl('plain',.02,.6,k*2.2,3.1,4.95,0x222222,0,0,0,6);K.sph('glow',.16,.22,.16,k*2.2,2.72,4.95,0xffa040,10)}
  for(const s of [-1,1]){K.box('plain',.7,3.4,.7,s*6.3,1.7,4.6,S);K.sph('glow',.25,.35,.25,s*6.3,3.7,4.6,0xff8a30,10)}
  kitBuild(K,g)}
/* observation tower: braces, glowing pod, leg lights */
export function obsDecor(tg){const K=new Kit(),K2=new Kit(),S=0x8a93a8;
  for(const Q of [K,K2])for(let y=0;y<42;y+=7)for(const s of [-1,1]){seg(Q,'metal',-2.5,y,2.5,y+7,s*2.5,.16,.16,S);seg(Q,'metal',2.5,y,-2.5,y+7,s*2.5,.16,.16,S)}
  const wc=new THREE.Color(0xffd890).multiplyScalar(.7);for(const s of [-1,1])for(const k of [-2.1,-.7,.7,2.1]){K.box('glow',1.1,1.5,.06,k,45.8,s*3.03,wc);K.box('glow',.06,1.5,1.1,s*3.03,45.8,k,wc)}
  for(const [a,b] of [[-2.5,-2.5],[2.5,-2.5],[-2.5,2.5],[2.5,2.5]])for(let y=3;y<44;y+=3.5)K.sph('glow',.14,.14,.14,a,y,b,y%7<3.5?0xff5a7a:0x5ad1ff,6);
  kitBuild(K,tg);const st=new THREE.Group();st.rotation.y=Math.PI/2;kitBuild(K2,st);tg.add(st)}
/* giant wheel cabin (gondola) */
export function gondola(col){const K=new Kit();K.cyl('paint',.62,.9,0,-.1,0,col,0,0,0,12);K.cyl('plain',.7,.1,0,.4,0,0xffffff,0,0,0,12);K.add('plain',GEO.gr||(GEO.gr=ni(new THREE.ConeGeometry(.72,.35,12))),col,0,.6,0,1,1,1);
  K.cyl('glow',.6,.35,0,0,0,new THREE.Color(0xffe0a0).multiplyScalar(.6),0,0,0,12);K.cyl('metal',.04,.5,0,.95,0,0x999999,0,0,0,6);return kitBuild(K)}
/* shikara boat, length along z; canopy optional */
export function boatModel({canopy=true,col=0xd9472b}={}){const K=new Kit();
  K.add('paint',extr('hull',shp([[-2.1,.8],[-1.75,.35],[-1.25,.02],[1.25,.02],[1.75,.35],[2.1,.8],[1.6,.55],[-1.6,.55]]),1.3,.05),0x5a3a22,0,0,0,1,1,1,0,Math.PI/2,0);
  K.box('paint',1.42,.1,3.4,0,.48,0,col);K.box('plain',1.1,.1,3,0,.6,0,0x8a5a32);
  for(const z of [-1,0,1])K.box('plain',1,.22,.5,0,.76,z,0xb8452e);
  if(canopy){for(const s of [-1,1])for(const z of [-1.2,1.2])K.box('plain',.07,1.5,.07,s*.55,1.35,z,0x6a4020);
    K.add('awn0',pln(),0xffffff,0,2.12,0,1.4,2.8,1,-Math.PI/2,0,0);K.box('plain',1.5,.06,2.9,0,2.08,0,0x6a4020)}
  K.cyl('metal',.03,.7,0,1.05,2.05,0x222222,0,0,0,6);K.sph('glow',.16,.2,.16,0,.75,2.05,0xffb347,8);
  const g=kitBuild(K);g.position.y=-.28;const o=new THREE.Group();o.add(g);return o}
/* colony bungalow: unit body (box + plinth + cornice + corner pilasters) and hip roof with chimney */
function uvFix(g){const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,.02,.98);return g}
export function colonyBodyGeo(){if(GEO.cb)return GEO.cb;const parts=[bx().clone()],A=(x,y,z,sx,sy,sz)=>{const b=bx().clone();_m4.compose(_v.set(x,y,z),_q.identity(),_s.set(sx,sy,sz));b.applyMatrix4(_m4);parts.push(uvFix(b))};
  A(0,-.46,0,1.06,.08,1.06);A(0,.47,0,1.07,.06,1.07);A(0,.42,0,1.03,.03,1.03);for(const s of [-1,1])for(const t of [-1,1])A(s*.49,0,t*.49,.06,.94,.06);
  for(const s of [-1,1]){A(s*.505,-.18,0,.03,.03,.5);A(0,-.18,s*.505,.5,.03,.03)}
  const g=new THREE.BufferGeometry();for(const [n,sz] of [['position',3],['normal',3],['uv',2]]){let len=0;parts.forEach(p=>len+=p.attributes[n].array.length);const a=new Float32Array(len);let o=0;parts.forEach(p=>{a.set(p.attributes[n].array,o);o+=p.attributes[n].array.length});g.setAttribute(n,new THREE.BufferAttribute(a,sz))}
  g.computeBoundingSphere();return GEO.cb=g}
export function hipRoofGeo(){if(GEO.hr)return GEO.hr;const e=.56,r=.16,t=-.5,T=.5,P=[];const q=(a,b,c)=>P.push(...a,...b,...c);
  const A=[-e,t,e],B=[e,t,e],C=[e,t,-e],D=[-e,t,-e],R1=[-r,T,0],R2=[r,T,0];
  q(A,B,R2);q(A,R2,R1);q(C,D,R1);q(C,R1,R2);q(B,C,R2);q(D,A,R1);q(A,D,C);q(A,C,B);
  const ch=bx().clone();_m4.compose(_v.set(.24,.12,-.16),_q.identity(),_s.set(.1,.55,.1));ch.applyMatrix4(_m4);
  const g=new THREE.BufferGeometry();const pos=new Float32Array([...P,...ch.attributes.position.array]);g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const uv=new Float32Array(pos.length/3*2);for(let i=0;i<pos.length/3;i++){uv[i*2]=pos[i*3]+.5;uv[i*2+1]=pos[i*3+2]+.5}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.computeVertexNormals();return GEO.hr=g}
export function tick(dt){TIME.value+=dt}
export function waterFrame(cam){for(const m of WREF){const on=Math.abs(cam.position.x-m.userData.cx)<m.userData.range&&cam.position.y<160;m.userData.on=on;m.material.uniforms.uRefl.value=on?1:0}}
const WREF=[];
export function trackWater(m,cx,range=140){if(!m.userData.refl)return;m.userData.cx=cx;m.userData.range=range;const orig=m.onBeforeRender;let f=0;m.onBeforeRender=function(...a){if(RBUSY||!this.userData.on||(f++&1))return;RBUSY=true;try{orig.apply(this,a)}finally{RBUSY=false}};WREF.push(m)}
export function dropWater(scene){for(const m of WREF){m.userData.on=false;m.material.uniforms.uRefl.value=0;m.onBeforeRender=()=>{}}WREF.length=0}

/* ======================= v3: colony house decor + home interior textures ======================= */
/* decor for one colony house in its own space: ground at y=0, front door faces +z, house 3.4 wide x 3.6 deep x 3.6 tall */
export function colonyDecor(yard){const CK=yard?'cdecY':'cdec';if(GEO[CK])return GEO[CK];   /* yard=true: only the garden, gate and walls (for the 3D kit houses) */const K=new Kit(),C=(r,g,b)=>new THREE.Color(r,g,b);
  const stone=C(.66,.63,.58),cream=C(.93,.88,.78),wood=C(.32,.2,.11),green=C(.2,.48,.24),dkgreen=C(.14,.36,.18),white=C(.95,.95,.92);
  if(!yard){K.box('solid',2.6,.14,1.3,0,.07,2.45,stone);K.box('solid',1.4,.1,.45,0,.05,3.3,C(.58,.56,.52));}          // porch + step
  if(!yard){K.box('solid',2.9,.12,1.15,0,2.32,2.35,cream);}                                                              // balcony / porch roof
  if(!yard){for(const s of [-1,1]){K.box('solid',.16,2.25,.16,s*1.28,1.16,2.82,cream);K.box('solid',.24,.12,.24,s*1.28,.1,2.82,cream)}}
  if(!yard){K.box('plain',2.9,.07,.07,0,2.98,2.9,wood);K.box('plain',2.9,.05,.05,0,2.66,2.9,wood);}                     // balcony rails
  if(!yard){for(const s of [-1,1])K.box('plain',.07,.07,1.05,s*1.42,2.98,2.4,wood);}
  if(!yard){for(let i=-5;i<=5;i++)K.box('plain',.04,.32,.04,i*.26,2.82,2.9,wood);}                                        // balusters
  if(!yard){K.box('solid',1.25,.16,.12,0,2.05,1.86,white);for(const s of [-1,1])K.box('solid',.13,1.8,.12,s*.58,1.15,1.86,white);} // door frame
  for(const s of [-1,1]){K.box('solid',1.25,.42,.12,s*1.45,.24,3.62,white);K.box('solid',1.3,.07,.16,s*1.45,.48,3.62,C(.75,.42,.3))} // garden wall with brick cap
  for(const s of [-1,1]){K.box('plain',1.1,.5,.45,s*1.45,.3,3.22,dkgreen);K.sph('plain',.36,.3,.36,s*1.1,.55,3.22,green,6);K.sph('plain',.32,.28,.32,s*1.75,.55,3.22,green,6)} // hedges
  if(!yard){for(const s of [-1,1]){K.box('plain',.42,.12,.2,s*.95,3.08,2.88,C(.55,.32,.18));K.sph('plain',.2,.16,.12,s*.95,3.2,2.88,C(.85,.25,.45),6)}} // balcony flower boxes
  K.box('plain',.3,.3,.3,s1(-1)*1.05,.29,2.75,C(.62,.36,.2));K.sph('plain',.28,.32,.28,-1.05,.65,2.75,green,6); // potted plant by door
  K.box('plain',.3,.3,.3,1.05,.29,2.75,C(.62,.36,.2));K.sph('plain',.22,.36,.22,1.05,.66,2.75,C(.9,.55,.2),6);
  if(!yard){for(const s of [-1,1])K.box('glow',.15,.22,.1,s*.78,1.9,1.9,C(1,.78,.42));}                                  // wall lamps
  if(!yard){K.box('glow',2.8,.04,.04,0,3.08,2.95,C(1,.72,.35));}                                                         // LED strip on balcony
  if(!yard){for(let i=0;i<7;i++)K.sph('glow',.06,.06,.06,-1.35+i*.45,2.22,2.95,new THREE.Color().setHSL(i/7,.9,.65),5);} // fairy bulbs under balcony
  for(const s of [-1,1]){K.box('solid',.3,.9,.3,s*.82,.45,3.62,white);K.box('solid',.38,.08,.38,s*.82,.94,3.62,C(.75,.42,.3));K.sph('glow',.13,.13,.13,s*.82,1.12,3.62,C(1,.86,.55),8)} // gate pillars + lamp globes
  K.box('paint',.24,.18,.14,.82,.72,3.8,C(.75,.15,.12));                                                     // mailbox
  for(let i=0;i<2;i++)K.box('solid',.6,.04,.32,0,.02,2.95+i*.38,C(.7,.68,.64));K.box('plain',.8,.02,.45,0,.15,2.15,C(.55,.25,.2)); // path stones, door mat
  if(!yard){for(const s of [-1,1]){K.cyl('metal',.05,3.3,s*1.68,1.65,1.83,C(.45,.45,.48),0,0,0,6);K.box('metal',.14,.06,.14,s*1.68,3.3,1.83,C(.45,.45,.48))}} // downpipes
  if(!yard){K.box('paint',.32,.5,.75,-1.86,2.3,.3,C(.92,.92,.9));K.box('metal',.02,.4,.6,-2.03,2.3,.3,C(.3,.3,.32));K.box('metal',.22,.04,.04,-1.8,2.02,.0,C(.35,.35,.35));K.box('metal',.22,.04,.04,-1.8,2.02,.6,C(.35,.35,.35));} // AC unit
  if(!yard){K.box('plain',.3,.42,.12,1.75,1.2,.9,C(.82,.8,.74));K.box('glow',.08,.05,.02,1.8,1.3,.9,C(.3,1,.4));}             // meter box
  if(!yard){for(const s of [-1,1]){K.cyl('plain',.008,.35,s*.95,2.1,2.75,C(.2,.2,.2),0,0,0,4);K.sph('paint',.15,.12,.15,s*.95,1.85,2.75,C(.7,.38,.2),8);K.sph('plain',.2,.16,.2,s*.95,1.98,2.75,green,6);K.sph('glow',.05,.05,.05,s*.95+.1,1.95,2.88,C(1,.5,.7),5)}} // hanging plants
  for(const s of [-1,1]){K.box('solid',1.23,.42,.12,s*2.685,.24,3.62,white);K.box('solid',1.27,.07,.16,s*2.685,.48,3.62,C(.75,.42,.3))} // compound wall out to the plot edge
  const out={};for(const k in K.p)out[k]=merge(K.p[k]);return GEO[CK]=out}
function s1(v){return v}
export function decorMats(){return kitMats()}
export function woodTex(rep){return canvasTex(256,(g,n)=>{const r=rng(31),rows=8,hh=n/rows;
  for(let y=0;y<rows;y++){let x=-(y%2)*60;while(x<n){const w=90+r()*70,v=r();g.fillStyle=`rgb(${150+v*40|0},${95+v*30|0},${55+v*20|0})`;g.fillRect(x,y*hh,w,hh);
    for(let k=0;k<5;k++){g.strokeStyle='rgba(70,40,20,.18)';g.beginPath();const yy=y*hh+3+r()*(hh-6);g.moveTo(x,yy);g.bezierCurveTo(x+w*.3,yy+4,x+w*.6,yy-4,x+w,yy);g.stroke()}
    g.fillStyle='rgba(40,22,10,.6)';g.fillRect(x,y*hh,2,hh);x+=w}g.fillStyle='rgba(40,22,10,.6)';g.fillRect(0,y*hh,n,2)}},rep)}
export function rugTex(){return canvasTex(256,(g,n)=>{g.fillStyle='#8e2433';g.fillRect(0,0,n,n);g.strokeStyle='#e8b04a';g.lineWidth=10;g.strokeRect(14,14,n-28,n-28);
  g.strokeStyle='#1f3a6a';g.lineWidth=6;g.strokeRect(30,30,n-60,n-60);g.fillStyle='#e8b04a';
  for(let i=0;i<4;i++){g.save();g.translate(n/2,n/2);g.rotate(i*Math.PI/2);g.beginPath();g.moveTo(0,-70);g.lineTo(26,-26);g.lineTo(0,-10);g.lineTo(-26,-26);g.closePath();g.fill();g.restore()}
  g.fillStyle='#1f3a6a';g.beginPath();g.arc(n/2,n/2,16,0,7);g.fill();
  for(let i=0;i<14;i++){g.fillStyle=i%2?'#e8b04a':'#f4e3c0';g.fillRect(44+i*12,44,6,6);g.fillRect(44+i*12,n-50,6,6)}})}
export function wallpaperTex(hex){return canvasTex(128,(g,n)=>{const c=new THREE.Color(hex);g.fillStyle='#'+c.getHexString();g.fillRect(0,0,n,n);
  const d=c.clone().multiplyScalar(.86);g.fillStyle='#'+d.getHexString();for(let x=0;x<n;x+=32)g.fillRect(x,0,12,n);
  g.fillStyle='rgba(255,255,255,.35)';for(let y=16;y<n;y+=32)for(let x=22;x<n;x+=32){g.beginPath();g.arc(x,y,3,0,7);g.fill()}},2)}
export function clueBoardTex(){return canvasTex(512,(g,n)=>{const r=rng(5);g.fillStyle='#a87a4a';g.fillRect(0,0,n,n);speckle(g,n,4000,r,60,200,.25);
  g.strokeStyle='#5a3a1c';g.lineWidth=22;g.strokeRect(0,0,n,n);const P=[[90,110],[300,90],[420,230],[160,300],[340,380],[90,420]];
  g.strokeStyle='#d61e1e';g.lineWidth=4;g.beginPath();[[0,1],[1,2],[0,3],[3,4],[2,4],[3,5]].forEach(([a,b])=>{g.moveTo(...P[a]);g.lineTo(...P[b])});g.stroke();
  P.forEach(([x,y],i)=>{g.save();g.translate(x,y);g.rotate((r()-.5)*.3);g.fillStyle=i%2?'#fff7d6':'#f2f2f2';g.fillRect(-52,-38,104,76);
    g.fillStyle=['#3a4a6a','#6a3a3a','#3a6a4a'][i%3];g.fillRect(-42,-30,84,40);g.fillStyle='#333';g.fillRect(-42,16,60,5);g.fillRect(-42,26,40,5);g.restore();
    g.fillStyle='#e02020';g.beginPath();g.arc(x,y-34,7,0,7);g.fill()});
  g.fillStyle='#fff';g.font='700 40px sans-serif';g.fillText('?',250,250)})}

/* ======================= v4: realistic home purchases ======================= */
const potLathe=()=>GEO.pot||(GEO.pot=ni(new THREE.LatheGeometry([[0,0],[.3,0],[.34,.05],[.42,.55],[.5,.6],[.5,.68],[.44,.7],[.4,.66],[0,.66]].map(([x,y])=>new THREE.Vector2(x,y)),14)));
/* a terracotta pot with soil and a leafy plant; kind 0 = bush, 1 = flowering, 2 = tall palm-like */
export function potPlant(kind=0,s=1){const K=new Kit(),C=(r,g,b)=>new THREE.Color(r,g,b),r=rng(41+kind);
  K.add('paint',potLathe(),C(.72,.36,.2),0,0,0,s,s,s);K.cyl('plain',.43*s,.03*s,0,.64*s,0,C(.22,.14,.08),0,0,0,12);
  K.box('glow',.0001,.0001,.0001,0,0,0,C(0,0,0));
  if(kind===2){for(let i=0;i<7;i++){const a=i/7*Math.PI*2;K.add('plain',sph(6),C(.16,.45+r()*.1,.2),Math.cos(a)*.45*s,1.25*s,Math.sin(a)*.45*s,.55*s,.07*s,.18*s,0,-a,.5)}
    K.cyl('plain',.06*s,.7*s,0,.95*s,0,C(.42,.3,.16));}
  else{for(let i=0;i<6;i++){const a=r()*7,d=r()*.22;K.add('plain',sph(8),C(.13+r()*.05,.4+r()*.14,.17),Math.cos(a)*d*s,(.9+r()*.35)*s,Math.sin(a)*d*s,(.26+r()*.1)*s,(.24+r()*.1)*s,(.26+r()*.1)*s)}
    if(kind===1)for(let i=0;i<9;i++){const a=r()*7,e=r()*1.2;K.sph('glow',.06*s,.06*s,.06*s,Math.cos(a)*Math.cos(e)*.36*s,(1.05+Math.sin(e)*.3)*s,Math.sin(a)*Math.cos(e)*.36*s,new THREE.Color().setHSL([.95,.1,.85,.13][i%4],.85,.62),6)}}
  return kitBuild(K)}
function poolTileTex(){return GEO.tile||(GEO.tile=canvasTex(128,(g,n)=>{const r=rng(9);for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=r()*.12;g.fillStyle=`rgb(${(40+v*255)|0},${(150+v*255)|0},${(200+v*200)|0})`;g.fillRect(x*16,y*16,16,16)}
  g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1.5;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16,n);g.moveTo(0,i*16);g.lineTo(n,i*16);g.stroke()}},3))}
/* swimming pool: tiled basin, rippling turquoise water, stone coping, steel ladder, loungers and a striped umbrella */
export function poolModel(w=3.6,d=2.2,{lounge=true}={}){const g=new THREE.Group(),K=new Kit(),C=(r,g2,b)=>new THREE.Color(r,g2,b),stone=C(.9,.87,.8);
  const tm=stdOrLam({map:poolTileTex(),emissive:0x0a5a80,emissiveIntensity:.35});
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(w,d),tm);fl.rotation.x=-Math.PI/2;fl.position.y=-.55;g.add(fl);
  for(const [ww,x,z,ry] of [[w,0,-d/2,0],[w,0,d/2,Math.PI],[d,-w/2,0,Math.PI/2],[d,w/2,0,-Math.PI/2]]){const wl=new THREE.Mesh(new THREE.PlaneGeometry(ww,.6),tm);wl.position.set(x,-.25,z);wl.rotation.y=ry;g.add(wl)}
  const wm=waterMesh(new THREE.PlaneGeometry(w,d));const U=wm.material.uniforms;if(U){U.color.value.set(0xaef4ff);U.deep.value.set(0x0b7fa8);U.sky.value.set(0x7fe6ff)}wm.rotation.x=-Math.PI/2;wm.position.y=-.06;g.add(wm);
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(w*.9,d*.9),new THREE.MeshBasicMaterial({color:0x3fd6ff,transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));glow.rotation.x=-Math.PI/2;glow.position.y=-.5;g.add(glow);
  const cw=.32;K.box('solid',w+cw*2,.12,cw,0,.06,-d/2-cw/2,stone);K.box('solid',w+cw*2,.12,cw,0,.06,d/2+cw/2,stone);K.box('solid',cw,.12,d,-w/2-cw/2,.06,0,stone);K.box('solid',cw,.12,d,w/2+cw/2,.06,0,stone);
  for(const s of [-1,1]){K.cyl('metal',.025,1.1,w/2-.35+s*.18,.2,-d/2+.06,C(.85,.88,.92));K.add('metal',tor(),C(.85,.88,.92),w/2-.35+s*.18,.72,-d/2-.08,.1,.1,.1,Math.PI/2,0,0)}
  for(let i=0;i<3;i++)K.box('metal',.4,.03,.06,w/2-.35,-.1-i*.18,-d/2+.05,C(.85,.88,.92));
  for(const [ww,x,z,sx] of [[w+cw*2,0,-d/2-cw/2,0],[w+cw*2,0,d/2+cw/2,0],[d,-w/2-cw/2,0,1],[d,w/2+cw/2,0,1]])K.box('solid',sx?cw:ww,.6,sx?ww:cw,x,-.3,z,C(.78,.74,.66));
  for(let i=0;i<4;i++)K.box('glow',.3,.12,.03,-w/2+.6+i*(w-1.2)/3,-.35,d/2-.02,C(.6,.95,1));for(let i=0;i<4;i++)K.box('glow',.3,.12,.03,-w/2+.6+i*(w-1.2)/3,-.35,-d/2+.02,C(.6,.95,1));
  if(!lounge){K.box('paint',1.3,.07,.5,-w/2+.35,.2,0,C(.95,.95,.93));K.box('solid',.3,.2,.5,-w/2-.1,.1,0,C(.78,.74,.66));for(let i=0;i<3;i++)K.box('solid',.45,.12,d*.6,w/2-.25-i*.42,-.5+i*.16,0,C(.85,.9,.9))}
  if(!lounge){kitBuild(K,g);return g}
  {const x=w/2+cw+.42,gy=-.6;K.box('paint',.55,.08,1.3,x,gy+.32,.1,C(.97,.97,.95));K.box('paint',.55,.06,.5,x,gy+.5,.75,C(.97,.97,.95),.6,0,0);
    for(const [a,b] of [[-.22,-.45],[.22,-.45],[-.22,.6],[.22,.6]])K.box('metal',.04,.3,.04,x+a,gy+.15,.1+b,C(.7,.7,.72));K.box('plain',.5,.05,.9,x,gy+.39,0,C(.2,.55,.85));
    K.cyl('metal',.03,1.9,x,gy+.95,-.85,C(.8,.8,.8));kitBuild(K,g);const um=new THREE.Mesh(new THREE.ConeGeometry(.95,.4,8,1,true),kitMats().awn2);um.position.set(x,gy+1.95,-.85);g.add(um)}
  return g}
/* clay diya with a flickering flame (emissive) */
export function diyaModel(){const K=new Kit(),C=(r,g,b)=>new THREE.Color(r,g,b);K.add('paint',hemi(),C(.7,.38,.18),0,.09,0,.16,.09,.12,Math.PI,0,0);K.add('paint',hemi(),C(.82,.5,.25),0,.095,0,.13,.015,.09);
  K.sph('glow',.03,.08,.03,.08,.16,0,C(1,.78,.3),6);K.sph('glow',.018,.045,.018,.08,.15,0,C(1,1,.85),5);return kitBuild(K)}
/* flower bed: wooden border, dark soil and rows of coloured flowers */
export function flowerBed(w=1,d=2.6){const K=new Kit(),C=(r,g,b)=>new THREE.Color(r,g,b),r=rng(77);
  K.box('plain',w,.08,d,0,.08,0,C(.2,.13,.08));for(const s of [-1,1]){K.box('paint',w+.1,.16,.06,0,.08,s*d/2,C(.55,.36,.2));K.box('paint',.06,.16,d,s*w/2,.08,0,C(.55,.36,.2))}
  for(let i=0;i<Math.round(d*5);i++)for(let j=0;j<2;j++){const x=(j-.5)*w*.5+(r()-.5)*.08,z=-d/2+.15+i*(d-.3)/(Math.round(d*5)-1);K.cyl('plain',.012,.22,x,.2,z,C(.2,.5,.2),0,0,0,4);
    K.sph('plain',.09,.05,.09,x,.18,z,C(.18,.5,.22),5);K.sph('glow',.06,.05,.06,x,.32,z,new THREE.Color().setHSL([.95,.12,.78,.02,.6][(i+j)%5],.85,.6),6)}
  return kitBuild(K)}
/* GPU fireworks: rockets rise with sparks, then burst into trailing, twinkling stars that fall and fade. All motion runs in the shader. */
export function fireworks(top=6){const SH=5,PN=150,TR=5,RK=10,n=SH*(PN*TR+RK);const pos=new Float32Array(n*3),dir=new Float32Array(n*3),inf=new Float32Array(n*4);let i=0;const r=rng(99);
  for(let s=0;s<SH;s++){for(let p=0;p<PN;p++){const q=r()*Math.PI*2,e=Math.asin(r()*2-1),sp=.75+r()*.35,dx=Math.cos(q)*Math.cos(e)*sp,dy=Math.sin(e)*sp,dz=Math.sin(q)*Math.cos(e)*sp,sd=r();
      for(let k=0;k<TR;k++){dir.set([dx,dy,dz],i*3);inf.set([s,k,sd,0],i*4);i++}}
    for(let k=0;k<RK;k++){dir.set([0,1,0],i*3);inf.set([s,k,r(),1],i*4);i++}}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('aDir',new THREE.BufferAttribute(dir,3));geo.setAttribute('aInf',new THREE.BufferAttribute(inf,4));
  geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,top+8,0),40);
  const mat=new THREE.ShaderMaterial({uniforms:{uT:TIME,uTop:{value:top},uPx:{value:Math.min(2,window.devicePixelRatio||1)*(GFX.hq?1:.8)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    vertexShader:`attribute vec3 aDir;attribute vec4 aInf;uniform float uT,uTop,uPx;varying vec3 vC;varying float vA,vCore;
      float h1(float n){return fract(sin(n*127.1)*43758.5453);}
      void main(){float s=aInf.x,k=aInf.y,sd=aInf.z,rk=aInf.w;float L=4.6,ph=uT+s*.92+s*s*.13;float cyc=floor(ph/L),tt=mod(ph,L);float seed=cyc*7.13+s*3.7;
        vec3 o=vec3((h1(seed)-.5)*8.,uTop+2.5+h1(seed+1.)*2.5,(h1(seed+2.)-.5)*6.);float hue=h1(seed+3.);
        vec3 c1=.6+.4*cos(6.2831*(hue+vec3(0.,.33,.67)));vec3 p;float a=0.,sz=0.;float up=1.1;
        if(rk>.5){float t=tt-k*.035;if(t<0.||tt>up){a=0.;p=o;}else{float f=t/up;p=vec3(o.x,mix(uTop+.5,o.y,f*(2.-f)),o.z)+vec3(sin(t*40.+sd*9.)*.03,0.,0.);a=(1.-k/10.)*.9;sz=(1.6-k*.12);}vC=vec3(1.,.75,.4);vCore=1.;}
        else{float tb=tt-up-k*.05;if(tb<0.){a=0.;p=o;}else{float sp=9.*(1.-exp(-tb*1.9))/1.9;p=o+aDir*sp+vec3(0.,-.55*tb*tb,0.);
          float life=clamp(1.-tb/3.2,0.,1.);float tw=.55+.45*sin(uT*28.+sd*60.);a=life*life*(k<.5?1.:.55-k*.08)*mix(1.,tw,smoothstep(1.2,2.4,tb));sz=(k<.5?3.:1.9-k*.2)*(.7+.3*life);
          vC=mix(vec3(1.,.95,.85),c1,smoothstep(.0,.35,tb));vCore=k<.5?1.:.0;if(tb<.12){a*=1.6;sz*=1.6;}}}
        vA=a;vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=sz*uPx*170./max(1.,-mv.z);gl_Position=projectionMatrix*mv;if(a<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:`varying vec3 vC;varying float vA,vCore;void main(){vec2 d=gl_PointCoord-.5;float r=length(d)*2.;if(r>1.)discard;float f=pow(1.-r,1.6);vec3 c=vC*f*3.2+vec3(1.)*pow(1.-r,5.)*(.6+vCore*1.6);gl_FragColor=vec4(c*vA,vA*f);}`});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;pts.renderOrder=9;const g=new THREE.Group();g.add(pts);
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({color:0xffe2b0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,map:glowTex()}));fl.scale.set(14,14,1);g.add(fl);g.userData.flash=fl;return g}
function glowTex(){return GEO.gt||(GEO.gt=canvasTex(64,(g,n)=>{const gr=g.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,n,n)}))}

/* upper-floor balcony bought from the shop: slab, glass door, wooden railing with balusters, flower boxes and fairy lights. Front = +z. */
export function balconyModel(){if(GEO.balc)return GEO.balc;const K=new Kit(),C=(r,g,b)=>new THREE.Color(r,g,b),cream=C(.93,.88,.78),wood=C(.32,.2,.11);
  K.box('solid',3,.14,1.15,0,0,2.37,cream);K.box('solid',3,.1,.16,0,-.1,2.9,C(.82,.76,.66));for(const s of [-1,1])K.box('solid',.14,.3,.3,s*1.2,-.28,1.95,cream);
  K.box('glass',.9,1.55,.06,0,.85,1.84,C(.35,.55,.75));K.box('solid',1.05,.1,.1,0,1.66,1.86,C(.95,.95,.92));
  K.box('plain',3,.07,.07,0,.95,2.9,wood);K.box('plain',3,.05,.05,0,.55,2.9,wood);for(const s of [-1,1])K.box('plain',.07,.07,1.05,s*1.47,.95,2.4,wood);
  for(let i=-6;i<=6;i++)K.box('plain',.04,.85,.04,i*.24,.5,2.9,wood);
  for(const s of [-1,1]){K.box('plain',.6,.16,.22,s*.95,1.07,2.9,C(.55,.32,.18));for(let j=0;j<3;j++)K.sph('glow',.07,.06,.07,s*.95+(j-1)*.18,1.2,2.9,new THREE.Color().setHSL([.95,.12,.8][j],.85,.62),6)}
  for(let i=0;i<9;i++)K.sph('glow',.05,.05,.05,-1.4+i*.35,1.02,2.96,new THREE.Color().setHSL(i/9,.9,.65),5);
  return GEO.balc=K}
export function balconyGroup(){return kitBuild(balconyModel())}

/* a friendly pet dog that faces +z; legs, tail, head and body can be animated */
export function dogModel(col=0xc8913a){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:col,roughness:.8}),dk=new THREE.MeshStandardMaterial({color:0x6a3e1a,roughness:.8}),bk=new THREE.MeshStandardMaterial({color:0x111111,roughness:.35}),wh=new THREE.MeshStandardMaterial({color:0xf3e6cc,roughness:.8}),rd=new THREE.MeshStandardMaterial({color:0xd22b2b,roughness:.5});
  const sp=new THREE.SphereGeometry(.5,14,10),cy=new THREE.CylinderGeometry(.5,.5,1,10),S=(geo,mat,p,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;p.add(o);return o};
  const body=new THREE.Group();body.position.y=.5;g.add(body);S(sp,m,body,0,0,0,.36,.32,.66);S(sp,wh,body,0,-.07,.13,.27,.22,.42);
  const col2=new THREE.Mesh(new THREE.TorusGeometry(.13,.025,6,16),rd);col2.position.set(0,.12,.27);col2.rotation.x=1.2;body.add(col2);
  const head=new THREE.Group();head.position.set(0,.22,.36);body.add(head);S(sp,m,head,0,.02,0,.3,.28,.3);S(sp,wh,head,0,-.05,.16,.17,.13,.22);S(sp,bk,head,0,-.01,.27,.07,.055,.05);
  S(sp,rd,head,0,-.12,.18,.06,.02,.08);for(const s of [-1,1]){S(sp,bk,head,s*.075,.07,.13,.04,.045,.03);S(sp,dk,head,s*.13,.08,-.03,.08,.18,.06).rotation.z=s*.35}
  const tail=new THREE.Group();tail.position.set(0,.08,-.3);body.add(tail);S(cy,m,tail,0,.12,-.06,.06,.3,.06).rotation.x=-.6;
  const legs=[];for(const [x,z] of [[-.11,.2],[.11,.2],[-.11,-.2],[.11,-.2]]){const L=new THREE.Group();L.position.set(x,.4,z);g.add(L);S(cy,m,L,0,-.18,0,.09,.38,.09);S(sp,wh,L,0,-.38,.02,.1,.07,.13);legs.push(L)}
  g.userData={legs,tail,head,body};return g}
/* detail for the small corner shops; the shop's front faces +z (front wall at z=1.6, width 3.4 along x) */
export function shopDetail(){if(GEO.shop)return GEO.shop;const K=new Kit(),C=(r,g,b)=>new THREE.Color(r,g,b);
  K.box('glow',2.6,1.9,.04,0,1.2,1.62,C(1,.86,.62));
  for(let i=0;i<3;i++){K.box('plain',2.5,.05,.2,0,.62+i*.52,1.68,C(.4,.26,.15));for(let j=0;j<8;j++)K.box('paint',.2,.24,.12,-1.05+j*.3,.76+i*.52,1.7,new THREE.Color().setHSL(((i*8+j)*.137)%1,.7,.55))}
  K.box('solid',2.7,.85,.45,0,.43,2.0,C(.58,.38,.22));K.box('solid',2.8,.06,.52,0,.88,2.0,C(.85,.8,.72));
  for(let j=0;j<4;j++)K.cyl('glass',.17,.26,-.9+j*.6,1.04,2.0,new THREE.Color().setHSL(j*.23,.6,.6));
  K.cyl('metal',.28,2.9,0,2.18,1.7,C(.62,.62,.64),0,0,Math.PI/2);
  for(const s of [-1,1])K.box('solid',.28,2.4,.22,s*1.5,1.2,1.66,C(.92,.9,.86));
  K.box('awn'+(1),3.6,.06,1.05,0,2.42,2.15,C(1,1,1),-.32,0,0);
  K.box('paint',2.95,.76,.08,0,2.75,1.7,C(.1,.1,.14));
  K.box('glow',1.4,.05,.05,0,2.1,1.78,C(.85,1,1));
  K.cyl('paint',.7,.7,.8,3.55,-.7,C(.12,.12,.15));
  for(const s of [-1,1]){K.box('plain',.32,.32,.32,s*1.85,.16,2.1,C(.62,.36,.2));K.sph('plain',.34,.38,.34,s*1.85,.52,2.1,C(.22,.5,.26),7)}
  K.box('plain',.6,.8,.05,1.95,.55,2.4,C(.12,.15,.12),0,-.4,0);
  const out={};for(const k in K.p)out[k]=merge(K.p[k]);return GEO.shop=out}

/* ---------- real photo textures (CC0, polyhaven.com) loaded from GitHub ----------
   The code-drawn texture is shown first; when the photo arrives its pixels replace it in the
   same texture object, so nothing else changes. Photos are evened out to the same brightness
   as the code-drawn ones, so every existing colour still looks the same, just with real detail. */
const TEXBASE=(/^(localhost|127\.)/.test(location.hostname)&&location.port!=='')?'./tex/':'https://mindcasesdaily.github.io/mindcases/play/tex/';
const PHOTO=new Map();
function loadImg(url){return new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=no;i.src=url})}
export function photo(tex,name,{mean=.85,sat=.5}={}){if(!tex)return tex;
  const key=name+mean+sat;const p=PHOTO.get(key)||loadImg(TEXBASE+name+'_d.jpg').then(img=>{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);
    const d=g.getImageData(0,0,c.width,c.height),a=d.data;let s=0;for(let i=0;i<a.length;i+=4)s+=a[i]*.3+a[i+1]*.59+a[i+2]*.11;const m=s/(a.length/4)/255,k=mean/Math.max(m,.05);
    for(let i=0;i<a.length;i+=4){const l=a[i]*.3+a[i+1]*.59+a[i+2]*.11;for(let q=0;q<3;q++)a[i+q]=Math.min(255,(l+(a[i+q]-l)*sat)*k)}
    g.putImageData(d,0,0);return c});
  PHOTO.set(key,p);p.then(c=>{tex.image=c;tex.needsUpdate=true}).catch(()=>{});return tex}
const NRM=new Map();
export function photoNormal(mat,name,{scale=.7,rep}={}){if(!GFX.hq||!mat||!mat.isMeshStandardMaterial)return;
  const p=NRM.get(name)||loadImg(TEXBASE+name+'_n.jpg');NRM.set(name,p);
  p.then(img=>{const t=new THREE.Texture(img);t.wrapS=t.wrapT=THREE.RepeatWrapping;const src=mat.map;if(src){t.repeat.copy(src.repeat);t.offset.copy(src.offset)}else if(rep)t.repeat.set(rep,rep);t.anisotropy=4;t.needsUpdate=true;mat.normalMap=t;mat.normalScale.set(scale,scale);mat.needsUpdate=true}).catch(()=>{})}
