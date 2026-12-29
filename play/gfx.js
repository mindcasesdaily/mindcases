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
export function headBeam(){HEADMAT=HEADMAT||beamMat(0xfff1c8,false,.35);const L=6;const geo=new THREE.CylinderGeometry(.22,1.6,L,16,1,true);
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
