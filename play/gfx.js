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
const SKY_FS=`uniform vec3 hor,top,glow;varying vec3 vP;void main(){float y=clamp(vP.y,0.,1.);
  vec3 c=mix(hor,glow,smoothstep(0.,.12,y)*(1.-smoothstep(.12,.55,y)));c=mix(c,top,smoothstep(.3,1.,y));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function skyMat(horHex){return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{hor:{value:new THREE.Color(horHex)},top:{value:new THREE.Color(0x02030b)},glow:{value:new THREE.Color(0x2c2357)}},vertexShader:SKY_VS,fragmentShader:SKY_FS})}
export function skyDome(scene,horHex){const m=new THREE.Mesh(new THREE.SphereGeometry(3000,32,16),skyMat(horHex));m.frustumCulled=false;m.renderOrder=-10;scene.add(m);return m}

/* ---------- "night HDRI": a small light-probe scene baked with PMREM ---------- */
export function nightEnv(renderer,horHex){const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),skyMat(horHex)));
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
  const bloom=new UnrealBloomPass(new THREE.Vector2(sz.x,sz.y),.42,.4,.86);comp.addPass(bloom);
  const blur=new AfterimagePass(0);blur.enabled=false;comp.addPass(blur);
  comp.addPass(new OutputPass());
  addEventListener('resize',()=>{const s=renderer.getSize(new THREE.Vector2());comp.setPixelRatio(renderer.getPixelRatio());comp.setSize(s.x,s.y)});
  const P={comp,bloom,blur,on:true,refl:null,lastCam:new THREE.Vector3(),lastYaw:0,ft:[],warm:0,stage:0,onDown:null};
  return P}
export function addReflection(P,scene,roadMesh,size,cx=0,cz=0){
  const r=new Reflector(new THREE.PlaneGeometry(size,size),{textureWidth:Math.round(innerWidth*.5),textureHeight:Math.round(innerHeight*.5),color:0x8a90b8,clipBias:.003});
  r.rotation.x=-Math.PI/2;r.position.set(cx,-.01,cz);r.material.polygonOffset=true;r.material.polygonOffsetFactor=2;r.material.polygonOffsetUnits=2;scene.add(r);
  const orig=r.onBeforeRender;let f=0;r.onBeforeRender=function(...a){if((f++&1)===0)orig.apply(this,a)};   // refresh every 2nd frame
  roadMesh.material.transparent=true;P.refl={r,road:roadMesh};return r}
/* call once per frame instead of renderer.render(scene,cam) */
export function postRender(P,renderer,scene,cam,dt,{street=true,wet=false}={}){
  if(!P||!P.on){renderer.render(scene,cam);return}
  // reflection only at street level (from far away it is invisible and costs the most)
  if(P.refl){const on=street;P.refl.r.visible=on;P.refl.road.material.opacity=on?(wet?.62:.8):1}
  // motion blur: only while the camera moves/turns fast
  const mv=cam.position.distanceTo(P.lastCam)/Math.max(dt,.001);P.lastCam.copy(cam.position);
  const d=Math.min(.55,Math.max(0,(mv-14)/60));const was=P.blur.enabled;P.blur.enabled=d>.03;P.blur.uniforms.damp.value=was?d:0;
  P.comp.render(dt);
  // speed guard: after a warm-up, measure ~3s; if slow, drop reflections, then blur+bloom
  P.warm+=dt;if(P.warm<4)return;P.ft.push(dt);if(P.ft.length<90)return;
  const fps=P.ft.length/P.ft.reduce((a,b)=>a+b,0);P.ft.length=0;
  if(fps<27)P.slow=(P.slow||0)+1;else P.slow=0;
  if(P.slow>=2){P.slow=0;P.stage++;if(P.stage===1&&P.refl){P.refl.r.visible=false;scene.remove(P.refl.r);P.refl.road.material.opacity=1;P.refl=null}
    else{P.on=false;if(P.onDown&&fps<18)P.onDown()}}}

/* =====================================================================
   City models (made in code, merged so each building / vehicle is only a few draw calls)
   ===================================================================== */
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1);
const GEO={};const bx=()=>GEO.b||(GEO.b=new THREE.BoxGeometry(1,1,1).toNonIndexed());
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
  KM={solid:stdOrLam({vertexColors:true,map:plasterTex()}),plain:stdOrLam({vertexColors:true}),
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
  K.box('plain',w+.18,.18,d+.18,0,H,0,trim);
  for(const s of [-1,1]){K.box('plain',w+.1,.5,.14,0,H+.25,s*(d/2),trim);K.box('plain',.14,.5,d,s*(w/2),H+.25,0,trim)}
  if(r()<.55)K.cyl('plain',.48,.9,(r()-.5)*(w-1.6),H+.45,-(d/2)+1,0x24262c);
  if(r()<.4)K.box('metal',.7,.45,.5,(r()-.5)*(w-1.6),H+.22,(r()-.5)*(d-1.6),0xdcdcdc);
  const win=(px,pz,ry,y)=>{const ca=Math.cos(ry),sa=Math.sin(ry),P=(lx,lz)=>[px+lx*ca+lz*sa,pz-lx*sa+lz*ca];
    let [x,z]=P(0,.04);K.box('plain',1,1.3,.08,x,y,z,0xf4efe6,0,ry);
    const on=r()<pLit;[x,z]=P(0,.075);K.box(on?'glow':'glass',.78,1.08,.04,x,y,z,on?new THREE.Color(WARM[(r()*4)|0]).multiplyScalar(.75+r()*.35):DARKGLASS,0,ry);
    [x,z]=P(0,.09);K.box('plain',.78,.05,.02,x,y,z,0xf4efe6,0,ry);
    if(r()<.5){const sc=SHUT[(r()*SHUT.length)|0];for(const s of [-1,1]){[x,z]=P(s*.68,.06);K.box('plain',.36,1.2,.05,x,y,z,sc,0,ry)}}
    if(r()<.22){[x,z]=P(.35,.22);K.box('metal',.66,.42,.34,x,y-.92,z,0xe9e9e9,0,ry);[x,z]=P(.35,.4);K.cyl('plain',.13,.02,x,y-.92,z,0x55585e,Math.PI/2,ry,0,10)}};
  for(let f=0;f<upper;f++){const y=GF+f*FH+FH*.52,nf=Math.max(2,Math.floor(w/1.8));
    for(let k=0;k<nf;k++)win(-w/2+(k+.5)*w/nf,d/2,0,y);
    const ns=Math.max(1,Math.floor(d/2.4));for(let k=0;k<ns;k++){const zz=-d/2+(k+.5)*d/ns;win(w/2,zz,Math.PI/2,y);win(-w/2,zz,-Math.PI/2,y)}
    win(0,-d/2,Math.PI,y)}
  if(r()<.6){const bw=w*.72,by=GF+.06,bz=d/2+.4;K.box('plain',bw,.12,.8,0,by,bz,trim);K.box('metal',bw,.06,.06,0,by+.9,bz+.38,0x2a2b31);
    for(const s of [-1,1])K.box('metal',.06,.06,.8,s*bw/2,by+.9,bz,0x2a2b31);
    for(let x=-bw/2;x<=bw/2+.01;x+=.2)K.box('metal',.035,.88,.035,x,by+.46,bz+.38,0x2a2b31);}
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
export function vehicleModel(col,kind,{glow,driver}={}){const K=new Kit(),M=kitMats(),g=new THREE.Group();let back=-1.3,front=1.3,lampY=.72;
  const wheel=(x,z,r=.3,w=.22)=>{K.cyl('plain',r,w,x,r,z,0x111114,Math.PI/2,0,0,14);K.cyl('metal',r*.55,w+.02,x,r,z,0xc9ced6,Math.PI/2,0,0,10)};
  if(kind==='auto'){const Y=0xffd43a,Gr=0x34b85a;back=-1.05;front=1.15;lampY=1.12;
    K.box('plain',2.0,.14,1.12,0,.42,0,0x1d1d22);
    K.box('paint',1.05,.72,1.22,-.5,.84,0,Gr);K.box('paint',.55,.95,.6,.85,.9,0,Gr);K.box('paint',.42,.12,.5,1.05,.62,0,Gr);
    K.add('paint',cyl(16),Y,-.05,1.9,0,.3,2.05,.66,0,0,Math.PI/2);K.box('paint',.1,1.05,1.24,-1.02,1.5,0,Y);
    K.box('glass',.04,.42,.72,-1.08,1.55,0,0x101624);
    K.box('paint',.08,.75,1.1,.78,1.62,0,Y,0,0,-.25);K.box('glass',.04,.52,.9,.83,1.62,0,0x2a3550,0,0,-.25);
    for(const s of [-1,1]){K.box('metal',.05,.9,.05,.7,1.55,s*.56,0x1d1d22);K.box('metal',1.0,.05,.05,.05,1.1,s*.6,0xd0d4da)}
    K.box('plain',.7,.28,1.0,-.45,1.0,0,0x8a2230);K.box('plain',.12,.55,1.0,-.82,1.3,0,0x8a2230);K.box('plain',.35,.18,.45,.45,1.12,0,0x2a2a30);
    K.box('metal',.06,.06,.7,.72,1.32,0,0x1d1d22);
    wheel(1.0,0,.27,.18);wheel(-.55,.6,.28);wheel(-.55,-.6,.28);
    K.box('glow',.06,.16,.2,1.13,1.12,0,0xfff4d6);
    if(driver)try{const d=driver();d.position.set(.38,.42,0);g.add(d)}catch(e){}
    const bt=new THREE.Mesh(new THREE.PlaneGeometry(.9,.22),backMat());bt.position.set(-1.081,1.08,0);bt.rotation.y=-Math.PI/2;g.add(bt)}
  else{K.box('paint',2.6,.55,1.26,0,.6,0,col);K.box('paint',.75,.16,1.2,.88,.93,0,col,0,0,-.12);
    K.add('glass',frus(),0x1b2538,-.2,1.12,0,1.13,.5,.835);K.box('paint',1.14,.07,.86,-.2,1.385,0,col);K.box('paint',.1,.5,1.02,-.25,1.12,0,col);
    for(const s of [-1,1])K.box('metal',.14,.22,1.3,s*1.32,.5,0,0xc7ccd3);
    K.box('plain',.04,.2,.7,1.31,.66,0,0x1a1a1d);
    for(const s of [-1,1])K.box('glow',.05,.13,.26,1.32,.75,s*.42,0xfff4d6);
    wheel(.82,.6);wheel(.82,-.6);wheel(-.82,.6);wheel(-.82,-.6);
    const pl=new THREE.Mesh(new THREE.PlaneGeometry(.42,.13),plateMat());pl.position.set(-1.33,.52,0);pl.rotation.y=-Math.PI/2;g.add(pl)}
  K.build(g,M);
  const bg=merge([0,1].map(k=>{const b=bx().clone();_m4.compose(_v.set(back-.02,lampY,(k?1:-1)*(kind==='auto'?.42:.45)),_q.identity(),_s.set(.05,.16,.26));b.applyMatrix4(_m4);b.setAttribute('color',new THREE.BufferAttribute(new Float32Array(b.attributes.position.count*3).fill(1),3));return b}));
  const br=new THREE.Mesh(bg,new THREE.MeshBasicMaterial({color:0x550000,toneMapped:false}));g.add(br);g.userData.brake=br;
  if(glow){const hl=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:0xfff2c0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));hl.scale.set(kind==='auto'?1.4:2,kind==='auto'?1.4:2,1);hl.position.set(front,lampY,0);g.add(hl)}
  if(GFX.hq){const hb=headBeam();hb.position.set(front-.05,lampY-.05,0);if(kind==='auto')hb.scale.set(1,.8,.8);g.add(hb)}
  return g}
