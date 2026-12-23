// Mind Cases · shared low-poly 3D kit for the daily games (three.js, same library as the city)
import * as THREE from '../three.module.min.js';
export {THREE};
const M=new Map();
export const mat=(c,o={})=>{const k=c+'|'+JSON.stringify(o);if(!M.has(k))M.set(k,new THREE.MeshStandardMaterial({color:c,roughness:o.r??.65,metalness:o.m??.15,emissive:o.e??0,emissiveIntensity:o.ei??1,flatShading:o.flat??false,transparent:!!o.op,opacity:o.op??1}));return M.get(k)};
export function view(cv,o={}){
  const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(2,devicePixelRatio||1));
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=o.night?1.25:1.15;R.outputColorSpace=THREE.SRGBColorSpace;
  const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(o.fov||58,1,.3,o.far||4000);
  const night=!!o.night,dusk=!!o.dusk;
  const top=night?0x060a1f:dusk?0x2a3a78:0x3d8fe0,bot=night?0x1d2350:dusk?0xff9a5a:0xcfe8ff;
  S.background=skyTex(top,bot,night);
  const fogC=night?0x0c1030:dusk?0x9a7a8a:0xb8d4ee;S.fog=new THREE.Fog(o.fog?0x9aa3b0:fogC,o.fog?40:(o.near||150),o.fog?(o.fogFar||260):(o.fogEnd||(o.far||4000)*.6));
  const hemi=new THREE.HemisphereLight(night?0x6677bb:0xdfefff,night?0x1a1a28:0x4a5a3a,night?.9:1.1);S.add(hemi);
  const sun=new THREE.DirectionalLight(night?0x9fb0ff:dusk?0xffc890:0xfff4e0,night?.9:dusk?1.6:2.4);sun.position.set(60,120,40);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);const sc=sun.shadow.camera;sc.left=-60;sc.right=60;sc.top=60;sc.bottom=-60;sc.near=1;sc.far=400;sun.shadow.bias=-.0006;S.add(sun);S.add(sun.target);
  function rs(){const w=cv.clientWidth,h=cv.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}rs();addEventListener('resize',rs);
  const follow=(x,y,z)=>{sun.position.set(x+60,y+120,z+40);sun.target.position.set(x,y,z)};
  return {R,S,cam,sun,hemi,follow,render:()=>R.render(S,cam),dispose(){removeEventListener('resize',rs);R.dispose()}};
}
function skyTex(a,b,stars){const c=document.createElement('canvas');c.width=16;c.height=512;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#'+a.toString(16).padStart(6,'0'));gr.addColorStop(.75,'#'+b.toString(16).padStart(6,'0'));gr.addColorStop(1,'#'+b.toString(16).padStart(6,'0'));g.fillStyle=gr;g.fillRect(0,0,16,512);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
export function stars(S,n=500){const p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*6.28,e=Math.random()*1.3+.15,r=1800;p[i*3]=Math.cos(a)*Math.cos(e)*r;p[i*3+1]=Math.sin(e)*r;p[i*3+2]=Math.sin(a)*Math.cos(e)*r}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const s=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,fog:false}));S.add(s);return s}
/* ---------- window texture for buildings ---------- */
const WT={};
export function winTex(night,tone=0){const k=(night?'n':'d')+tone;if(WT[k])return WT[k];const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');
  const walls=['#8a6f5a','#6f7d93','#a3907a','#7d6a80','#5f7a76','#9a8a6a'];g.fillStyle=night?'#22263a':walls[tone%walls.length];g.fillRect(0,0,128,256);
  for(let y=8;y<256;y+=32)for(let x=8;x<128;x+=30){const lit=Math.random()<(night?.32:.15);g.fillStyle=night?(lit?(Math.random()<.5?'#ffd98a':'#ffe9b8'):'#141826'):(lit?'#cfe6ff':'#4a5a70');g.fillRect(x,y,18,20);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x,y+20,18,3)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;WT[k]=t;return t}
const BOX=new THREE.BoxGeometry(1,1,1);
export function building(w,d,h,night,tone=0){const g=new THREE.Group();const tx=winTex(night,tone);
  const m=new THREE.MeshStandardMaterial({map:tx.clone(),roughness:.85,metalness:.05,emissive:night?0xffffff:0,emissiveMap:night?tx:null,emissiveIntensity:night?.55:0});m.map.needsUpdate=true;m.map.repeat.set(Math.max(1,w/8),Math.max(1,h/10));if(night){m.emissiveMap=m.map}
  const b=new THREE.Mesh(BOX,m);b.scale.set(w,h,d);b.position.y=h/2;b.castShadow=true;b.receiveShadow=true;g.add(b);
  const roof=new THREE.Mesh(BOX,mat(night?0x2a2a33:0x6b6b70));roof.scale.set(w+.4,.5,d+.4);roof.position.y=h+.25;g.add(roof);
  if(Math.random()<.6){const tk=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1.6,10),mat(0x222222));tk.position.set((Math.random()-.5)*w*.5,h+1.3,(Math.random()-.5)*d*.5);tk.castShadow=true;g.add(tk)}
  return g}
/* ---------- vehicles: side-profile extrusions so they read as real cars ---------- */
function profile(pts){const s=new THREE.Shape();s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.closePath();return s}
const GEO={};
function extr(key,pts,w){if(!GEO[key]){const g=new THREE.ExtrudeGeometry(profile(pts),{depth:w,bevelEnabled:true,bevelThickness:.08,bevelSize:.08,bevelSegments:2});g.translate(0,0,-w/2);g.rotateY(Math.PI/2);GEO[key]=g}return GEO[key]}
const WHEEL=new THREE.CylinderGeometry(.36,.36,.28,16).rotateZ(Math.PI/2),HUB=new THREE.CylinderGeometry(.2,.2,.3,8).rotateZ(Math.PI/2);
function wheels(g,xs,zs){for(const x of xs)for(const z of zs){const w=new THREE.Mesh(WHEEL,mat(0x141414,{r:.9}));w.position.set(x,.36,z);w.castShadow=true;g.add(w);const h=new THREE.Mesh(HUB,mat(0xb8bcc4,{m:.6,r:.3}));h.position.copy(w.position);g.add(h)}}
export function car(kind='sedan',color=0xc0392b){const g=new THREE.Group();
  if(kind==='auto'){const body=new THREE.Mesh(BOX,mat(0x1f7a3a));body.scale.set(1.3,.55,2.4);body.position.y=.55;g.add(body);
    const top=new THREE.Mesh(extr('autoTop',[[-1.2,0],[1.1,0],[1.0,1.0],[.3,1.25],[-1.2,1.25]],1.3),mat(0xffc81f));top.position.y=.8;g.add(top);
    const gl=new THREE.Mesh(BOX,mat(0x223040,{m:.6,r:.2}));gl.scale.set(1.15,.5,.05);gl.position.set(0,1.45,-1.05);gl.rotation.x=-.35;g.add(gl);
    const back=new THREE.Mesh(BOX,mat(0x111111));back.scale.set(1.2,.7,.05);back.position.set(0,1.3,1.22);g.add(back);
    wheels(g,[-.55,.55],[.85]);wheels(g,[0],[-.9]);lights(g,.6,-1.22,1.24,.45);g.userData.len=2.6;g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
  if(kind==='bus'){const body=new THREE.Mesh(BOX,mat(color,{m:.3,r:.45}));body.scale.set(2.5,2.6,10);body.position.y=1.7;g.add(body);
    const wins=new THREE.Mesh(BOX,mat(0x1b2633,{m:.6,r:.15}));wins.scale.set(2.56,.9,8.6);wins.position.set(0,2.3,.4);g.add(wins);
    const ws=new THREE.Mesh(BOX,mat(0x1b2633,{m:.6,r:.15}));ws.scale.set(2.3,1.2,.06);ws.position.set(0,2.1,-5.02);g.add(ws);
    const rw=new THREE.Mesh(BOX,mat(0x1b2633,{m:.6,r:.15}));rw.scale.set(2.2,.9,.06);rw.position.set(0,2.4,5.02);g.add(rw);
    const stripe=new THREE.Mesh(BOX,mat(0xffffff));stripe.scale.set(2.54,.18,10.02);stripe.position.y=1.35;g.add(stripe);
    wheels(g,[-1.15,1.15],[-3.4,3.4]);lights(g,1.0,-5.05,5.05,1.0);g.userData.len=10;g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
  const paint=mat(color,{m:.45,r:.3}),dark=mat(0x15171a,{r:.6}),glass=mat(0x0f1822,{m:.8,r:.12});
  // lower body (side profile, nose at -z)
  const low=new THREE.Mesh(extr('low',[[-2.2,.32],[2.2,.32],[2.26,.62],[2.12,.92],[1.15,1.0],[-1.6,1.02],[-2.18,.98],[-2.26,.7]],1.8),paint);g.add(low);
  // glass cabin + painted roof
  const cab=new THREE.Mesh(extr('cab',[[1.12,.98],[.42,1.46],[-.92,1.46],[-1.52,1.0]],1.52),glass);g.add(cab);
  const roof=new THREE.Mesh(extr('roof',[[.46,1.44],[.36,1.55],[-.86,1.55],[-.96,1.44]],1.46),paint);g.add(roof);
  for(const s of [-1,1]){const pil=new THREE.Mesh(BOX,paint);pil.scale.set(.08,.5,.1);pil.position.set(s*.72,1.22,-.25);g.add(pil);
    const mir=new THREE.Mesh(BOX,paint);mir.scale.set(.22,.14,.12);mir.position.set(s*1.0,1.05,-.95);g.add(mir);
    const arch=new THREE.Mesh(BOX,dark);arch.scale.set(.06,.18,1.0);arch.position.set(s*.91,.72,-1.35);g.add(arch);const arch2=arch.clone();arch2.position.z=1.35;g.add(arch2)}
  for(const z of [-2.24,2.24]){const b=new THREE.Mesh(BOX,dark);b.scale.set(1.86,.26,.16);b.position.set(0,.45,z);g.add(b)}
  const plate=new THREE.Mesh(BOX,mat(0xf2f2e6));plate.scale.set(.5,.14,.03);plate.position.set(0,.47,2.33);g.add(plate);
  const grill=new THREE.Mesh(BOX,dark);grill.scale.set(.8,.16,.04);grill.position.set(0,.7,-2.27);g.add(grill);
  wheels(g,[-.84,.84],[-1.35,1.35]);lights(g,.74,-2.24,2.25,.66,true);
  if(kind==='taxi'){const s=new THREE.Mesh(BOX,mat(0x111111));s.scale.set(1.82,.16,4.3);s.position.y=.82;g.add(s);
    const sign=new THREE.Mesh(BOX,new THREE.MeshStandardMaterial({color:0xfff3b0,emissive:0xffd040,emissiveIntensity:.7}));sign.scale.set(.7,.22,.3);sign.position.set(0,1.67,-.2);g.add(sign)}
  if(kind==='police'){const band=new THREE.Mesh(BOX,mat(0x1f4fa8));band.scale.set(1.83,.2,3.8);band.position.y=.8;g.add(band);
    const bar=new THREE.Group();bar.position.set(0,1.64,-.2);const r=new THREE.Mesh(BOX,new THREE.MeshStandardMaterial({color:0xff2020,emissive:0xff0000,emissiveIntensity:2}));r.scale.set(.55,.16,.3);r.position.x=-.3;const b=new THREE.Mesh(BOX,new THREE.MeshStandardMaterial({color:0x2050ff,emissive:0x1040ff,emissiveIntensity:2}));b.scale.set(.55,.16,.3);b.position.x=.3;bar.add(r,b);g.add(bar);g.userData.siren=[r.material,b.material]}
  if(kind==='thief'){for(const x of [-.28,.28]){const s=new THREE.Mesh(BOX,new THREE.MeshStandardMaterial({color:0xff1a1a,emissive:0xaa0000,emissiveIntensity:.6}));s.scale.set(.18,.03,4.46);s.position.set(x,1.02,0);g.add(s);const s2=s.clone();s2.scale.set(.18,.03,1.42);s2.position.set(x,1.565,-.2);g.add(s2)}
    const spoiler=new THREE.Mesh(BOX,dark);spoiler.scale.set(1.7,.06,.35);spoiler.position.set(0,1.22,2.0);g.add(spoiler);for(const x of [-.6,.6]){const st=new THREE.Mesh(BOX,dark);st.scale.set(.06,.22,.1);st.position.set(x,1.1,2.0);g.add(st)}}
  g.userData.len=4.5;g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function lights(g,y,zf,zb,x,wide){const hl=new THREE.MeshStandardMaterial({color:0xfff6d8,emissive:0xfff2c0,emissiveIntensity:2.2}),tl=new THREE.MeshStandardMaterial({color:0xff2a2a,emissive:0xff1010,emissiveIntensity:1.8});
  for(const s of [-1,1]){const h=new THREE.Mesh(BOX,hl);h.scale.set(.42,.16,.08);h.position.set(s*x,y,zf-.02);g.add(h);const t=new THREE.Mesh(BOX,tl);t.scale.set(wide?.5:.38,.15,.08);t.position.set(s*(wide?x-.04:x),y+.08,zb+.02);g.add(t)}
  if(wide){const bar=new THREE.Mesh(BOX,tl);bar.scale.set(.5,.05,.06);bar.position.set(0,y+.08,zb+.02);g.add(bar)}
  g.userData.tail=tl}
/* ---------- airliner ---------- */
export function plane(color=0x1f4fa8){const g=new THREE.Group(),W=mat(0xf2f2f2,{m:.25,r:.4}),C=mat(color,{m:.3,r:.4});
  const fus=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,30,20,1),W);fus.rotation.x=Math.PI/2;g.add(fus);
  const nose=new THREE.Mesh(new THREE.SphereGeometry(1.9,20,12,0,Math.PI*2,0,Math.PI/2),W);nose.rotation.x=-Math.PI/2;nose.scale.set(1,1.6,1);nose.position.z=-15;g.add(nose);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(1.9,8,20),W);tail.rotation.x=Math.PI/2;tail.position.set(0,.5,19);tail.scale.set(1,1,.6);g.add(tail);
  const ck=new THREE.Mesh(new THREE.SphereGeometry(1.92,16,8,-.9,1.8,1.0,.45),mat(0x0f1822,{m:.7,r:.15}));ck.rotation.x=-Math.PI/2;ck.position.z=-15.6;g.add(ck);
  const stripe=new THREE.Mesh(new THREE.CylinderGeometry(1.93,1.93,26,20,1,true,Math.PI*.42,Math.PI*.16),C);stripe.rotation.x=Math.PI/2;stripe.position.z=1;g.add(stripe);
  const stripe2=stripe.clone();stripe2.rotation.z=Math.PI;g.add(stripe2);
  const wingS=new THREE.Shape();wingS.moveTo(0,-3);wingS.lineTo(17,3.5);wingS.lineTo(17,5.5);wingS.lineTo(0,4);wingS.closePath();
  const wg=new THREE.ExtrudeGeometry(wingS,{depth:.35,bevelEnabled:false});wg.rotateX(Math.PI/2);
  for(const s of [-1,1]){const w=new THREE.Mesh(wg,W);w.scale.x=s;w.position.set(s*1.2,-.6,0);g.add(w);
    const en=new THREE.Mesh(new THREE.CylinderGeometry(.95,.85,4,16),mat(0xd8d8d8,{m:.6,r:.3}));en.rotation.x=Math.PI/2;en.position.set(s*6,-1.6,-1.5);g.add(en);
    const inl=new THREE.Mesh(new THREE.CircleGeometry(.8,16),mat(0x111111));inl.position.set(s*6,-1.6,-3.52);inl.rotation.y=Math.PI;g.add(inl);
    const tip=new THREE.Mesh(BOX,new THREE.MeshStandardMaterial({color:s<0?0xff2020:0x20ff40,emissive:s<0?0xff0000:0x00ff30,emissiveIntensity:2.5}));tip.scale.set(.3,.3,.3);tip.position.set(s*18.2,-.5,4.6);g.add(tip)}
  const hs=new THREE.Shape();hs.moveTo(0,0);hs.lineTo(6,2.5);hs.lineTo(6,4);hs.lineTo(0,3.4);hs.closePath();const hg=new THREE.ExtrudeGeometry(hs,{depth:.25,bevelEnabled:false});hg.rotateX(Math.PI/2);
  for(const s of [-1,1]){const h=new THREE.Mesh(hg,W);h.scale.x=s;h.position.set(s*.6,1,17);g.add(h)}
  const fs=new THREE.Shape();fs.moveTo(0,0);fs.lineTo(5,0);fs.lineTo(7,6.5);fs.lineTo(4.6,6.5);fs.closePath();const fg=new THREE.ExtrudeGeometry(fs,{depth:.3,bevelEnabled:false});fg.translate(0,0,-.15);fg.rotateY(-Math.PI/2);
  const fin=new THREE.Mesh(fg,C);fin.position.set(0,1.5,15.5);g.add(fin);{const lc=document.createElement('canvas');lc.width=lc.height=128;const q=lc.getContext('2d');q.fillStyle='#ffd678';q.beginPath();q.arc(64,64,52,0,7);q.fill();q.fillStyle='#1a1030';q.font='bold 54px serif';q.textAlign='center';q.textBaseline='middle';q.fillText('MC',64,68);const lt=new THREE.CanvasTexture(lc);lt.colorSpace=THREE.SRGBColorSpace;for(const s of [-1,1]){const d=new THREE.Mesh(new THREE.CircleGeometry(1.5,24),new THREE.MeshStandardMaterial({map:lt,roughness:.5}));d.position.set(s*.2,5.2,19.6);d.rotation.y=s*Math.PI/2;g.add(d)}}
  const winT=document.createElement('canvas');winT.width=512;winT.height=16;{const q=winT.getContext('2d');q.fillStyle='#f2f2f2';q.fillRect(0,0,512,16);q.fillStyle='#1a2430';for(let x=6;x<506;x+=12)q.fillRect(x,4,6,8)}
  const wt=new THREE.CanvasTexture(winT);wt.colorSpace=THREE.SRGBColorSpace;
  for(const s of [-1,1]){const w=new THREE.Mesh(new THREE.PlaneGeometry(24,.45),new THREE.MeshStandardMaterial({map:wt,roughness:.4}));w.position.set(s*1.93,.55,0);w.rotation.y=s*Math.PI/2;g.add(w)}
  const gear=new THREE.Group();for(const [x,z] of [[-2.6,1.5],[2.6,1.5],[0,-11]]){const st=new THREE.Mesh(new THREE.CylinderGeometry(.15,.15,1.8,8),mat(0x999999));st.position.set(x,-2.6,z);gear.add(st);const wh=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.5,14).rotateZ(Math.PI/2),mat(0x111111));wh.position.set(x,-3.5,z);gear.add(wh)}
  g.add(gear);g.userData.gear=gear;
  const ll=new THREE.SpotLight(0xfff2d0,0,600,.35,.5,1.2);ll.position.set(0,-1,-14);ll.target.position.set(0,-30,-120);g.add(ll,ll.target);g.userData.land=ll;
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
/* ---------- people ---------- */
export function person(coat=0x7a4a2a,hat=0){const g=new THREE.Group();const skin=mat(0xd9a77a);
  const legs=[];for(const s of [-1,1]){const l=new THREE.Mesh(BOX,mat(0x222a3a));l.scale.set(.28,.9,.3);l.position.set(s*.18,.45,0);l.geometry=BOX;const p=new THREE.Group();p.position.set(s*.18,.9,0);l.position.set(0,-.45,0);p.add(l);g.add(p);legs.push(p)}
  const body=new THREE.Mesh(BOX,mat(coat));body.scale.set(.75,.95,.42);body.position.y=1.4;g.add(body);
  const arms=[];for(const s of [-1,1]){const p=new THREE.Group();p.position.set(s*.48,1.8,0);const a=new THREE.Mesh(BOX,mat(coat));a.scale.set(.22,.8,.26);a.position.y=-.4;p.add(a);g.add(p);arms.push(p)}
  const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),skin);head.position.y=2.15;g.add(head);
  if(hat){const b=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.05,14),mat(hat));b.position.y=2.33;const c=new THREE.Mesh(new THREE.CylinderGeometry(.26,.28,.3,14),mat(hat));c.position.y=2.48;g.add(b,c)}
  g.userData.legs=legs;g.userData.arms=arms;g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  g.userData.run=(t,amp=1)=>{const a=Math.sin(t)*.9*amp;legs[0].rotation.x=a;legs[1].rotation.x=-a;arms[0].rotation.x=-a;arms[1].rotation.x=a};return g}
/* ---------- HUD overlay (plain HTML over the 3D view) ---------- */
export function hud(cv){const d=document.createElement('div');d.style.cssText='position:absolute;inset:0;pointer-events:none;font-family:Mukta,system-ui,sans-serif;color:#fff;z-index:2';cv.parentNode.appendChild(d);return d}
export const pill='background:rgba(10,14,40,.72);border:1px solid rgba(255,214,120,.35);border-radius:12px;padding:6px 10px;font-weight:800;font-size:15px;backdrop-filter:blur(4px)';
