// 🏃 Rooftop Run v2 — 3D. Tap to jump (hold = higher), swipe down / ⬇ to slide.
// The thief runs over Indian city rooftops, throws bottles (jump) and crates (slide) back at you,
// a police helicopter lights him up, kadak chai gives a speed boost. Catch him before the ladder.
// Models: Quaternius & Kenney (CC0, poly.pizza). Voices: Azure (app licence).
import {THREE,view,stars,building,person,hud,pill,mat} from './g3d.js';
let PEOPLE=null;try{PEOPLE=await import('../people.js')}catch(e){console.warn('people',e)}
const sndOn=()=>{try{return JSON.parse(localStorage.getItem('mc_city_v1')||'{}').snd!==0}catch(e){return true}};
const GH='https://mindcasesdaily.github.io/mindcases/play/';
const FUNS={};function fun(n,v=.6){try{if(!sndOn())return;let a=FUNS[n];if(!a){a=FUNS[n]=new Audio('sfx/'+n+'.mp3');a.onerror=()=>{if(!a.gh){a.gh=1;a.src=GH+'sfx/'+n+'.mp3'}}}a.volume=v;a.currentTime=0;a.play().catch(()=>{})}catch(e){}}
let VOA=null,voUntil=0;function vo(id,force){try{if(!sndOn())return;const now=performance.now();if(!force&&now<voUntil)return;if(VOA){VOA.pause()}const a=new Audio('sfx/vo/'+id+'.mp3');a.onerror=()=>{if(!a.gh){a.gh=1;a.src=GH+'sfx/vo/'+id+'.mp3';a.play().catch(()=>{})}};a.volume=.95;a.play().catch(()=>{});VOA=a;voUntil=now+1900}catch(e){}}
/* GLB props: placeholder first, real model swapped in when it loads */
const GL={};let LDR=null;
function glb(n){if(!GL[n])GL[n]=(async()=>{const {GLTFLoader}=await import('../vendor/GLTFLoader.js');LDR=LDR||new GLTFLoader();const g=await new Promise((r,j)=>LDR.load(new URL('../models/roof/'+n+'.glb',import.meta.url).href,r,undefined,j));g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});return g.scene})();return GL[n]}
function fit(src,h,by='y'){const o=src.clone(true);o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),sz=b.getSize(new THREE.Vector3());const k=h/(by==='y'?sz.y:Math.max(sz.x,sz.z));o.scale.multiplyScalar(k);o.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(o),c=b2.getCenter(new THREE.Vector3());o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b2.min.y;const g=new THREE.Group();g.add(o);return g}
function prop(name,h,grp,fb,by,tweak){if(fb)grp.add(fb);glb(name).then(s=>{const m=fit(s,h,by);if(tweak)tweak(m);if(fb)grp.remove(fb);grp.add(m)}).catch(e=>console.warn('glb '+name,e))}
/* Indian building facades: painted walls, framed windows, sills, grime; night = some windows lit */
const PAINT=['#e9c7a1','#d98f63','#a9cdd0','#e8d572','#cfa6cf','#bcd196','#f1e3c9','#e7a9a0','#9db8de'];
function facade(i,night,rnd){const W=256,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');const e=document.createElement('canvas');e.width=W;e.height=H;const ge=e.getContext('2d');ge.fillStyle='#000';ge.fillRect(0,0,W,H);
  const base=PAINT[i%PAINT.length];g.fillStyle=base;g.fillRect(0,0,W,H);
  for(let k=0;k<900;k++){g.fillStyle=`rgba(${rnd()<.5?0:255},${rnd()<.5?0:255},${rnd()<.5?0:255},${rnd()*.035})`;g.fillRect(rnd()*W,rnd()*H,2+rnd()*6,2+rnd()*6)}
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(40,30,20,.35)');g.fillStyle=gr;g.fillRect(0,0,W,H);
  for(let k=0;k<14;k++){const x=rnd()*W;const sg=g.createLinearGradient(x,0,x+8,0);sg.addColorStop(0,'rgba(60,50,40,0)');sg.addColorStop(.5,'rgba(60,50,40,.18)');sg.addColorStop(1,'rgba(60,50,40,0)');g.fillStyle=sg;g.fillRect(x,rnd()*H*.3,8,H)}
  const cols=2,rows=8,cw=W/cols,rh=H/rows;
  for(let r=0;r<rows;r++){g.fillStyle='rgba(255,255,255,.22)';g.fillRect(0,r*rh,W,5);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,r*rh+5,W,3);
    for(let q=0;q<cols;q++){const x=q*cw+cw*.2,y=r*rh+rh*.24,w=cw*.6,h=rh*.56;
      g.fillStyle='#f4efe6';g.fillRect(x-5,y-5,w+10,h+10);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x-7,y+h+5,w+14,6);
      const lit=night&&rnd()<.45;g.fillStyle=lit?['#ffd98a','#ffe9b8','#ffc76b','#bfe3ff'][(rnd()*4)|0]:(rnd()<.5?'#33424f':'#4a5a66');g.fillRect(x,y,w,h);
      if(!lit){const rg=g.createLinearGradient(x,y,x+w,y+h);rg.addColorStop(0,'rgba(255,255,255,.28)');rg.addColorStop(.5,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(x,y,w,h)}
      g.fillStyle='#f4efe6';g.fillRect(x+w/2-2,y,4,h);g.fillRect(x,y+h*.45,w,3);
      if(rnd()<.35){g.fillStyle=['#2f7d4f','#a33b2b','#2c5d8f','#7a5a2a'][(rnd()*4)|0];g.fillRect(x-6,y-12,w+12,9)}
      if(lit){ge.fillStyle='#fff';ge.fillRect(x,y,w,h)}
      if(rnd()<.18){g.fillStyle='#d9d9d9';g.fillRect(x+w+6,y+h*.5,22,16);g.fillStyle='#555';g.beginPath();g.arc(x+w+17,y+h*.5+8,5,0,7);g.fill()}}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
  const te=new THREE.CanvasTexture(e);te.wrapS=te.wrapT=THREE.RepeatWrapping;return {t,te}}
function roofTex(rnd,wet){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#8a847a';g.fillRect(0,0,256,256);
  for(let k=0;k<1400;k++){const v=100+rnd()*70|0;g.fillStyle=`rgba(${v},${v-4},${v-10},.35)`;g.fillRect(rnd()*256,rnd()*256,2+rnd()*3,2+rnd()*3)}
  for(let k=0;k<9;k++){const x=rnd()*256,y=rnd()*256,rr=20+rnd()*50;const sg=g.createRadialGradient(x,y,2,x,y,rr);sg.addColorStop(0,'rgba(50,45,35,.28)');sg.addColorStop(1,'rgba(50,45,35,0)');g.fillStyle=sg;g.fillRect(0,0,256,256)}
  g.strokeStyle='rgba(60,55,48,.45)';g.lineWidth=2;for(let k=0;k<5;k++){g.beginPath();let x=rnd()*256,y=rnd()*256;g.moveTo(x,y);for(let s=0;s<6;s++){x+=(rnd()-.5)*40;y+=(rnd()-.5)*40;g.lineTo(x,y)}g.stroke()}
  if(wet){for(let k=0;k<7;k++){g.fillStyle='rgba(30,40,55,.35)';g.beginPath();g.ellipse(rnd()*256,rnd()*256,18+rnd()*30,8+rnd()*14,rnd()*3,0,7);g.fill()}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}

export default function start({canvas,cfg,rnd,end}){
  const night=!!cfg.night,wet=!!cfg.wet,V=view(canvas,{night,dusk:!night,far:1400,near:110,fogEnd:560,fov:60}),{S,cam}=V;
  if(night){stars(S,600);const moon=new THREE.Mesh(new THREE.SphereGeometry(30,20,14),new THREE.MeshBasicMaterial({color:0xfff6dd,fog:false}));moon.position.set(300,260,-700);S.add(moon)}
  if(PEOPLE){try{PEOPLE.loadPeople()}catch(e){PEOPLE=null}}
  const L=420,wide=cfg.gaps==='wide';
  const roofs=[];let x=-20;while(x<L+40){const w=x<10?40:14+rnd()*22,top=roofs.length?Math.max(14,Math.min(34,roofs[roofs.length-1][2]+(rnd()-.5)*3)):22;roofs.push([x,x+w,top]);x+=w+(x<10?3:(wide?4.2+rnd()*2.4:2.6+rnd()*2))}
  /* ---------- buildings ---------- */
  const FAC=[];for(let i=0;i<6;i++){FAC.push(facade(i+((rnd()*3)|0),night,rnd))}
  const rT=roofTex(rnd,wet);
  const roofM=new THREE.MeshStandardMaterial({map:rT,color:night?0x6a6a72:0xffffff,roughness:wet?.25:.92,metalness:wet?.3:0});
  const facMat=(i,w,h)=>{const f=FAC[i%6];const t=f.t.clone();t.needsUpdate=true;t.repeat.set(Math.max(1,Math.round(w/8)),h/30);let te=null;if(night){te=f.te.clone();te.needsUpdate=true;te.repeat.copy(t.repeat)}return new THREE.MeshStandardMaterial({map:t,roughness:.85,emissive:night?0xffe2a8:0,emissiveMap:te,emissiveIntensity:night?.9:0})};
  const obst=[],coins=[],chai=[];
  const slabG=new THREE.BoxGeometry(1,1,1);
  const balcN=[];const parM=mat(night?0x7d786f:0xd8d2c6,{r:.9}),capM=mat(night?0x6a655d:0xb9b2a4,{r:.8}),railM=mat(0x2b2b2f,{m:.6,r:.4});
  roofs.forEach(([a,b,top],i)=>{const w=b-a,H=top+60;
    const fm=facMat(i,w,H),sm=facMat(i+2,16,H);
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,H,16),[sm,sm,roofM,roofM,fm,fm]);m.position.set(a+w/2,(top-60)/2,0);m.castShadow=m.receiveShadow=true;S.add(m);
    const lip=new THREE.Mesh(new THREE.BoxGeometry(w,.7,.45),parM);lip.position.set(a+w/2,top+.35,7.8);S.add(lip);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(w+.3,.18,.7),capM);cap.position.set(a+w/2,top+.78,7.8);S.add(cap);
    const bp=new THREE.Mesh(new THREE.BoxGeometry(w,1.3,.4),parM);bp.position.set(a+w/2,top+.65,-7.8);bp.castShadow=true;S.add(bp);
    const cor=new THREE.Mesh(new THREE.BoxGeometry(w+.5,.5,.6),capM);cor.position.set(a+w/2,top-.6,8.1);S.add(cor);
    for(let f=1;f<4;f++)for(let n=0;n<Math.floor(w/9);n++)if(rnd()<.45){balcN.push([a+4+n*9+rnd()*1.5,top-f*7.5-2])}
    if(i>0&&w>16&&rnd()<.7&&a<L-20){const ox=a+5+rnd()*(w-10),isCrate=rnd()<.6;const h=isCrate?1.45:1.3;const g=new THREE.Group();g.position.set(ox,top,0);S.add(g);
      if(isCrate)prop('crate',1.45,g,new THREE.Mesh(new THREE.BoxGeometry(1.5,1.45,1.5),mat(0x8a5a2b)),'y',o=>{o.rotation.y=rnd()*.6});
      else prop('ac',1.3,g,new THREE.Mesh(new THREE.BoxGeometry(2,1.3,1.2),mat(0xd8dbe0)),'y',o=>{o.rotation.y=Math.PI/2});
      obst.push({x:ox,top,h,m:g,hit:false})}
    if(i%2===0&&a<L-10)for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.12,16),new THREE.MeshStandardMaterial({color:0xffd24a,emissive:0xffa400,emissiveIntensity:.8,metalness:.7,roughness:.3}));c.rotation.x=Math.PI/2;c.position.set(b+.6+k*1.1,top+3.2,0);S.add(c);coins.push(c)}
    if(i>3&&i%5===2&&a<L-40){const g=new THREE.Group();const cup=new THREE.Mesh(new THREE.CylinderGeometry(.32,.24,.55,14),new THREE.MeshStandardMaterial({color:0xfff6e8,roughness:.4,emissive:0x664422,emissiveIntensity:.3}));const tea=new THREE.Mesh(new THREE.CircleGeometry(.29,14),mat(0x9a5a2a));tea.rotation.x=-Math.PI/2;tea.position.y=.27;g.add(cup,tea);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.75,.06,8,30),new THREE.MeshBasicMaterial({color:0xffb347,transparent:true,opacity:.8}));ring.rotation.y=Math.PI/2;g.add(ring);
      const glow=new THREE.PointLight(0xffa64d,night?60:18,6,1.6);g.add(glow);g.position.set(a+w*.5,top+1.6,0);S.add(g);chai.push({g,ring,on:true})}});
  if(balcN.length){const slab=new THREE.InstancedMesh(slabG,capM,balcN.length),rail=new THREE.InstancedMesh(slabG,railM,balcN.length*2),M4=new THREE.Matrix4(),Q=new THREE.Quaternion();
    balcN.forEach(([bx,by],k)=>{M4.compose(new THREE.Vector3(bx,by,8.7),Q,new THREE.Vector3(3.4,.22,1.4));slab.setMatrixAt(k,M4);M4.compose(new THREE.Vector3(bx,by+.55,9.35),Q,new THREE.Vector3(3.4,.9,.06));rail.setMatrixAt(k*2,M4);M4.compose(new THREE.Vector3(bx,by+1.02,9.35),Q,new THREE.Vector3(3.5,.08,.12));rail.setMatrixAt(k*2+1,M4)});
    slab.castShadow=true;S.add(slab,rail)}
  const bars=[],pige=[],CL=[0xe74c3c,0xf1c40f,0x3498db,0x2ecc71,0xffffff,0x9b59b6,0xff8a3a];
  roofs.forEach(([a,b,top],i)=>{const w=b-a;if(i===0)return;
    const k=Math.floor(rnd()*4);
    if(k===0||k===3){const g=new THREE.Group();g.position.set(a+w*.6,top,-5);S.add(g);for(const [px,pz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const l=new THREE.Mesh(new THREE.BoxGeometry(.16,1.8,.16),mat(0x5b5b60,{m:.5}));l.position.set(px*.9,.9,pz*.9);g.add(l)}const tg=new THREE.Group();tg.position.y=1.8;g.add(tg);
      prop('tank',2.6,tg,new THREE.Mesh(new THREE.CylinderGeometry(1.3,1.3,2.6,16),mat(0x1d1f24,{r:.6})),'y')}
    if(k===1){const h=new THREE.Mesh(new THREE.BoxGeometry(3.2,2.8,3),mat(0xc9b79a,{r:.9}));h.position.set(a+w*.35,top+1.4,-4.6);h.castShadow=true;S.add(h);const d=new THREE.Mesh(new THREE.BoxGeometry(1,1.9,.06),mat(0x5a3a22));d.position.set(a+w*.35,top+.95,-3.07);S.add(d);const bulb=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),new THREE.MeshBasicMaterial({color:0xffe9a8}));bulb.position.set(a+w*.35,top+2.2,-3);S.add(bulb)}
    if(k===2||rnd()<.3){const g=new THREE.Group();g.position.set(a+w*.5,top,-5.4);S.add(g);prop('dish',1.6,g,new THREE.Mesh(new THREE.SphereGeometry(.8,12,8,0,Math.PI*2,0,1.1),mat(0xdedede)),'y',o=>{o.rotation.y=.6+rnd()})}
    if(rnd()<.45){const g=new THREE.Group();g.position.set(a+w*.75,top,-6.2);S.add(g);prop('antenna',3.2,g,new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,3.2,6),mat(0x555555)),'y')}
    for(let n=0;n<Math.min(3,Math.floor(w/7));n++){const g=new THREE.Group();g.position.set(a+3+n*6+rnd()*2,top,-6.8);S.add(g);prop('ac',1.1,g,new THREE.Mesh(new THREE.BoxGeometry(1.6,1.1,1),mat(0xe8e8e8)),'y')}
    if(i>2&&w>15&&a<L-30&&!obst.some(o=>o.x>a+3&&o.x<b-3)&&rnd()<.55){const bx=a+w*.55,g=new THREE.Group();
      for(const z of [-2.2,2.2]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,2.6,6),mat(0x777b80,{m:.6}));p.position.set(0,1.3,z);g.add(p)}
      const rope=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,4.4,4),mat(0xdddddd));rope.rotation.x=Math.PI/2;rope.position.y=2.45;g.add(rope);
      for(let c=0;c<4;c++){const cl=new THREE.Mesh(new THREE.PlaneGeometry(.75,.95),new THREE.MeshStandardMaterial({color:CL[(i+c)%CL.length],side:THREE.DoubleSide,roughness:.9}));cl.rotation.y=Math.PI/2;cl.position.set(0,1.95,-1.5+c);g.add(cl)}
      g.position.set(bx,top,0);S.add(g);bars.push({x:bx,top,g,hit:false})}
    if(rnd()<.35){const pg=new THREE.Group();for(let n=0;n<3;n++){const bd=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),mat(0x8a8f99));bd.scale.set(1.4,1,1);bd.position.set(n*.6,.25,(rnd()-.5)*1.6);pg.add(bd)}pg.position.set(a+w*.3,top+.2,3);S.add(pg);pige.push({g:pg,go:0})}});
  /* street far below with moving traffic */
  {const rc=document.createElement('canvas');rc.width=256;rc.height=64;const g=rc.getContext('2d');g.fillStyle='#2a2b2f';g.fillRect(0,0,256,64);g.fillStyle='#d9d4c4';for(let x=0;x<256;x+=48)g.fillRect(x,30,24,4);const rt=new THREE.CanvasTexture(rc);rt.wrapS=rt.wrapT=THREE.RepeatWrapping;rt.repeat.set(40,1);
    const road=new THREE.Mesh(new THREE.PlaneGeometry(900,14),new THREE.MeshStandardMaterial({map:rt,roughness:wet?.3:.9,metalness:wet?.3:0}));road.rotation.x=-Math.PI/2;road.position.set(200,-37.9,17);S.add(road);
    const fp=new THREE.Mesh(new THREE.PlaneGeometry(900,3),mat(0x8d877b));fp.rotation.x=-Math.PI/2;fp.position.set(200,-37.85,9.5);S.add(fp)}
  const TRAF=[];for(let n=0;n<16;n++){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(4,1.4,1.9),mat([0xd32f2f,0xffeb3b,0x1e88e5,0xeeeeee,0x43a047][n%5],{m:.4,r:.4}));body.position.y=.8;g.add(body);const dir=n%2?1:-1;
    const hl=new THREE.Mesh(new THREE.BoxGeometry(.1,.3,1.4),new THREE.MeshBasicMaterial({color:dir>0?0xfff3c4:0xff3030}));hl.position.set(2.05*dir,.9,0);g.add(hl);g.position.set(rnd()*500-40,-37.9,dir>0?20:14);S.add(g);TRAF.push({g,dir,v:9+rnd()*8})}
  const DUST=[];{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');const gr=q.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(230,220,200,.85)');gr.addColorStop(1,'rgba(230,220,200,0)');q.fillStyle=gr;q.fillRect(0,0,64,64);const tx=new THREE.CanvasTexture(c);
    for(let n=0;n<14;n++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false,opacity:0}));sp.visible=false;S.add(sp);DUST.push({sp,t:0})}}
  const puff=(x,y,n=4)=>{for(let k=0;k<n;k++){const d=DUST.find(d=>d.t<=0);if(!d)return;d.t=.55;d.sp.visible=true;d.sp.position.set(x+(rnd()-.5)*1.4,y+.3,(rnd()-.5)*1.4);d.vx=(rnd()-.5)*2;d.sp.scale.setScalar(1)}};
  const BITS=[];const bitG=new THREE.BoxGeometry(.14,.14,.14);for(let n=0;n<24;n++){const m=new THREE.Mesh(bitG,new THREE.MeshStandardMaterial({color:0x2e7d32,roughness:.3,metalness:.2}));m.visible=false;S.add(m);BITS.push({m,t:0,v:new THREE.Vector3()})}
  const smash=(x,y,col,n=10)=>{for(let k=0;k<n;k++){const b=BITS.find(b=>b.t<=0);if(!b)return;b.t=.9;b.m.visible=true;b.m.material.color.setHex(col);b.m.position.set(x,y,(rnd()-.5));b.v.set((rnd()-.3)*7,3+rnd()*5,(rnd()-.5)*6)}};
  const birds=[];for(let n=0;n<7;n++){const b=new THREE.Group();for(const s2 of [-1,1]){const wg=new THREE.Mesh(new THREE.BoxGeometry(.9,.06,.25),mat(night?0x222222:0x2a2a30));wg.position.x=s2*.45;b.add(wg)}b.position.set(rnd()*L,60+rnd()*40,-60-rnd()*80);S.add(b);birds.push(b)}
  if(night){const glow=new THREE.Mesh(new THREE.PlaneGeometry(3000,260),new THREE.MeshBasicMaterial({color:0xff8a3a,transparent:true,opacity:.16,fog:false,depthWrite:false}));glow.position.set(200,40,-480);S.add(glow)}
  const dim=b=>{b.traverse(o=>{if(o.isMesh&&o.material.emissiveMap){o.material.emissiveIntensity=.18;o.material.color.setHex(0x55607a)}})};
  const beacons=[];for(let i=0;i<26;i++){const h=60+rnd()*120,w=20+rnd()*35;const b=building(w,24,h,night,(i+3)%6);b.position.set(-200+i*30+rnd()*10,-40,-430-rnd()*40);dim(b);S.add(b);if(rnd()<.35){const bl=new THREE.Mesh(new THREE.SphereGeometry(.9,8,6),new THREE.MeshBasicMaterial({color:0xff2a2a,fog:false}));bl.position.set(b.position.x,-40+h+3,b.position.z);S.add(bl);beacons.push(bl)}}
  const NAMES=['bld1','bld2','bld3','bld4','bld5','bld6'],tintW=new THREE.Color(night?0xffd48a:0x9fc4e0);
  const skyRow=(z0,n,hmin,hmax,step)=>{for(let i=0;i<n;i++){const g=new THREE.Group();const h=hmin+rnd()*(hmax-hmin);g.position.set(-90+i*step+rnd()*6,-40,z0-rnd()*30);S.add(g);
    const fb=building(14+rnd()*16,18,h,night,i%6);dim(fb);const rot=rnd()<.5?0:Math.PI/2;
    prop(NAMES[(i*7+((rnd()*6)|0))%6],h,g,fb,'y',o=>{o.rotation.y=rot;o.traverse(m=>{if(m.isMesh){const mm=m.material.clone();if(/window/i.test(mm.name||'')){mm.color=tintW.clone();if(night){mm.emissive=new THREE.Color(0xffc870);mm.emissiveIntensity=.7}}else if(night){mm.color.multiplyScalar(.45)}m.material=mm}})})}};
  skyRow(-150,34,45,95,15);skyRow(-260,26,80,160,20);
  const NEON=[['MIND CASES','#ff4dd8'],['CHAI','#4fe0ff'],['HOTEL','#ffd24a'],['JASOOS','#7dff6a'],['CINEMA','#ff7a3a']];NEON.forEach(([txt,col],i)=>{const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');q.font='bold 84px sans-serif';q.textAlign='center';q.textBaseline='middle';q.shadowColor=col;q.shadowBlur=30;q.fillStyle=col;q.fillText(txt,256,66);q.fillText(txt,256,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(16,4),new THREE.MeshBasicMaterial({map:t,transparent:true,fog:false,depthWrite:false}));const r=roofs[4+i*Math.floor(roofs.length/6)]||roofs[2];m.position.set((r[0]+r[1])/2,r[2]-9,8.6);S.add(m)});
  if(!night){const cg=new THREE.SphereGeometry(1,10,8),cm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.9});for(let i=0;i<14;i++){const c=new THREE.Group();for(let k=0;k<5;k++){const s=new THREE.Mesh(cg,cm);s.scale.set(16+rnd()*14,7+rnd()*5,8);s.position.set(k*16,rnd()*5,0);c.add(s)}c.position.set(-60+i*38,90+rnd()*50,-260-rnd()*80);S.add(c)}}
  let rain=null;if(wet){const N=900,pos=new Float32Array(N*6);for(let k=0;k<N;k++){const px=rnd()*80-30,py=rnd()*50,pz=rnd()*40-10;pos.set([px,py,pz,px-.25,py-1.1,pz],k*6)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xaabbd0,transparent:true,opacity:.45}));S.add(rain)}
  const ladder=new THREE.Group();for(let k=0;k<2;k++){const r=new THREE.Mesh(new THREE.BoxGeometry(.15,8,.15),mat(0xd0a040,{m:.6}));r.position.set(0,4,k?.8:-.8);ladder.add(r)}for(let k=0;k<9;k++){const r=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,1.6),mat(0xd0a040,{m:.6}));r.position.set(0,k*.9+.4,0);ladder.add(r)}
  const lr=roofs.find(r=>r[1]>L)||roofs[roofs.length-1];ladder.position.set(L,lr[2],-2);S.add(ladder);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.3),new THREE.MeshStandardMaterial({color:0x4fe08a,emissive:0x1f8a3a,side:THREE.DoubleSide}));flag.position.set(L,lr[2]+9,-2);S.add(flag);
  /* runners (real bodies from people.js when available) */
  const me=person(0xc8742a,0x3a2a1a);const pl=new THREE.PointLight(0xfff0d0,night?420:90,34,1.4);S.add(pl);me.scale.setScalar(1.3);me.rotation.y=Math.PI/2;S.add(me);
  const th=person(0x1a1a1a,0);th.scale.setScalar(1.3);th.rotation.y=Math.PI/2;S.add(th);
  if(PEOPLE){try{PEOPLE.track(me,{});PEOPLE.track(th,{kit:{type:3,coat:0x1c1c22,pants:0x2b2b33,trim:0xb3262a,shirt:0x9a1f1f}})}catch(e){console.warn(e)}}
  const sack=new THREE.Mesh(new THREE.SphereGeometry(.55,12,10),new THREE.MeshStandardMaterial({color:0xb89a6a,roughness:1}));sack.scale.set(1,1.15,.8);sack.castShadow=true;S.add(sack);
  const sackTie=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,.35,8),mat(0x8a6a3a));S.add(sackTie);
  /* 🚁 police helicopter with a searchlight on the thief */
  const heli=new THREE.Group();S.add(heli);let rotor=null,beam=null,spot=null;
  {const fb=new THREE.Group();const body=new THREE.Mesh(new THREE.SphereGeometry(1.6,14,10),mat(0x1d2a4a,{m:.5,r:.4}));body.scale.set(1.8,1,1);fb.add(body);const tail=new THREE.Mesh(new THREE.BoxGeometry(5,.4,.4),mat(0x1d2a4a));tail.position.x=-4;fb.add(tail);
    prop('../heli',8,heli,fb,'xz');
    rotor=new THREE.Mesh(new THREE.CircleGeometry(4.6,24),new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:.25,side:THREE.DoubleSide,depthWrite:false}));rotor.rotation.x=-Math.PI/2;rotor.position.y=3;heli.add(rotor);
    const bl=new THREE.Mesh(new THREE.SphereGeometry(.2,8,6),new THREE.MeshBasicMaterial({color:0xff2020}));bl.position.set(0,-.2,0);heli.add(bl);heli.userData.blink=bl;
    spot=new THREE.SpotLight(0xf4f8ff,night?3200:600,90,.2,.55,1.2);spot.position.set(0,-.5,0);heli.add(spot);S.add(spot.target);
    beam=new THREE.Mesh(new THREE.ConeGeometry(3.2,1,24,1,true),new THREE.MeshBasicMaterial({color:0xdde8ff,transparent:true,opacity:night?.13:.05,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));S.add(beam)}
  const PROJ=[];
  const roofAt=x=>roofs.find(r=>x>=r[0]&&x<=r[1]);
  const SP=(wet?10.6:9.8),TSP=(wet?9.3:8.6)+(cfg.wind?.2:0);
  const st={slide:0,bars:0,spd:1,coyote:0,lastRoof:0,t:0,x:0,y:22,vy:0,ground:true,hold:0,stum:0,freeze:0,falls:0,stumbles:0,coins:0,tx:30,ty:22,over:null,gap0:30,minGap:30,boost:0,nextThrow:6,throwT:0,dodged:0,slow:1,said:{}};
  st.y=roofAt(0)[2];st.ty=roofAt(30)[2];
  const say=(id,force,once)=>{if(once&&st.said[id])return;st.said[id]=1;vo(id,force)};
  let pressed=false,buf=0;const jump=()=>{st.vy=12.5;st.ground=false;st.hold=.24;st.coyote=0;buf=0};const press=()=>{pressed=true;if(st.over)return;if((st.ground||st.coyote>0)&&st.freeze<=0)jump();else buf=.22},rel=()=>{pressed=false};
  const slide=()=>{if(st.over||st.freeze>0)return;st.slide=.8;if(!st.ground)st.vy=Math.min(st.vy,-14)};
  let sy=null;const pd=e=>{sy=e.clientY;press()},pm=e=>{if(sy!=null&&e.clientY-sy>45){sy=null;slide()}},pu=()=>{sy=null;rel()},kd=e=>{if(e.key===' '||e.key==='ArrowUp')press();if(e.key==='ArrowDown'||e.key==='s')slide()},ku=e=>{if(e.key===' '||e.key==='ArrowUp')rel()};
  canvas.addEventListener('pointerdown',pd);canvas.addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('keydown',kd);addEventListener('keyup',ku);
  const hd=hud(canvas);hd.innerHTML=`<div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;display:flex;gap:8px;align-items:center">
   <span id="rG" style="${pill}">🦹 30 m</span><div style="flex:1;height:12px;border-radius:7px;background:rgba(10,14,40,.6);position:relative"><div id="rB" style="position:absolute;inset:0 auto 0 0;border-radius:7px;background:linear-gradient(90deg,#ffd678,#ff7a3a)"></div><span style="position:absolute;right:-4px;top:-6px">🪜</span></div>
   <span id="rC" style="${pill}">🪙 0</span><span id="rF" style="${pill}">💥 0</span></div>
   <div id="rT" style="position:absolute;top:calc(48px + env(safe-area-inset-top));left:10px;${pill};display:none;background:rgba(255,140,40,.85)">☕ BOOST</div>
   <div id="rW" style="position:absolute;left:0;right:0;top:38%;text-align:center;font:900 34px system-ui;color:#ff5a3a;text-shadow:0 0 12px #000,0 3px 0 #000;opacity:0;transition:opacity .15s"></div>
   <div id="rM" style="position:absolute;left:0;right:0;top:24%;text-align:center;font:800 32px 'Rozha One',serif;color:#ffd678;text-shadow:0 3px 14px #000;opacity:0;transition:opacity .3s"></div>
   <div id="rS" style="position:absolute;left:0;right:0;bottom:calc(150px + env(safe-area-inset-bottom));text-align:center;font-weight:800;font-size:18px;line-height:1.5;text-shadow:0 2px 8px #000">👆 = ⤴ jump &nbsp; ⬇ = slide<br><span style="font-size:15px;opacity:.9">🍾 bottle → jump · 📦 crate → slide · ☕ = boost</span></div>
   <button id="rD" style="position:absolute;right:16px;bottom:calc(28px + env(safe-area-inset-bottom));width:84px;height:84px;border-radius:50%;border:3px solid rgba(255,214,120,.8);background:rgba(10,14,40,.7);color:#ffd678;font:800 30px system-ui;pointer-events:auto;touch-action:none">⬇</button>
   <div id="rV" style="position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;background:repeating-linear-gradient(90deg,transparent 0 46px,rgba(255,255,255,.07) 46px 48px);mask-image:radial-gradient(ellipse at center,transparent 45%,#000 85%);-webkit-mask-image:radial-gradient(ellipse at center,transparent 45%,#000 85%)"></div>
   <div id="rR" style="position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;box-shadow:inset 0 0 90px 30px rgba(255,40,40,.55)"></div>`;
  const q=id=>hd.querySelector('#'+id);q('rD').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();slide()});
  let mT=0,wT=0,rT2=0;const msg=(s,ms=800)=>{q('rM').textContent=s;q('rM').style.opacity=1;mT=ms/1000};const warn=s=>{q('rW').textContent=s;q('rW').style.opacity=1;wT=.9};const hurt=()=>{q('rR').style.opacity=1;rT2=.35};
  function throwIt(){const high=rnd()<.45;const top=st.ty;const g=new THREE.Group();g.position.set(st.tx-.8,top+(high?2.15:1.7),0);S.add(g);
    if(high)prop('crate',1,g,new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat(0x8a5a2b)));else prop('bottle',.9,g,new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,.8,10),new THREE.MeshStandardMaterial({color:0x2e7d32,roughness:.2,metalness:.2})));
    const mk=document.createElement('canvas');mk.width=mk.height=64;const c2=mk.getContext('2d');c2.font='48px sans-serif';c2.textAlign='center';c2.textBaseline='middle';c2.fillText(high?'⬇':'⬆',32,34);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(mk),transparent:true,depthTest:false}));sp.scale.setScalar(1.3);sp.position.y=1.6;g.add(sp);
    PROJ.push({g,high,vy:high?0:3,y:g.position.y,hit:false,done:false,spin:(rnd()-.5)*14});st.throwT=.5;
    warn(high?'📦 ⬇ SLIDE!':'🍾 ⤴ JUMP!');fun('weird12',.35);if(rnd()<.55)say('r2')}
  let raf=0,last=performance.now(),done=false,endT=0,shake=0;const cp=new THREE.Vector3(4,30,27);
  function frame(now){raf=requestAnimationFrame(frame);const rdt=Math.min(.04,(now-last)/1000);last=now;const dt=rdt*st.slow;
    if(!st.over){st.t+=dt;
      if(st.t>.5)say('r6',false,true);if(st.t>2.6)say('r1',false,true);if(st.t>7.5)say('r8',false,true);
      if(st.freeze>0){st.freeze-=dt;if(st.freeze<=0&&buf>0)jump()}else{
        st.spd=1+Math.min(.28,st.t*.007);st.boost=Math.max(0,st.boost-dt);const bk=st.boost>0?1.3:1;
        const sp=(st.stum>0?SP*.45:SP)*st.spd*bk;st.slide=Math.max(0,st.slide-dt);st.stum=Math.max(0,st.stum-dt);st.x+=sp*dt;
        const g=pressed&&st.hold>0?-14:-32;st.hold-=dt;st.vy+=g*dt;st.y+=st.vy*dt;
        const r=roofAt(st.x);if(r&&st.vy<=0&&st.y<=r[2]&&st.y>r[2]-1.2){st.y=r[2];st.vy=0;if(!st.ground){st.ground=true;puff(st.x,st.y,4);if(buf>0&&st.freeze<=0)jump()}st.lastRoof=roofs.indexOf(r);st.coyote=.13}
        else if(st.ground&&(!r||st.y>r[2]+.05))st.ground=false;if(!st.ground)st.coyote=Math.max(0,st.coyote-dt);buf=Math.max(0,buf-dt);
        if(r&&!st.ground&&st.y<r[2]-1.2&&st.vy<0&&st.x-r[0]<.6){st.x=r[0]-.35}
        if(st.y<-6){st.falls++;st.freeze=1.1;shake=.5;msg('💥',800);hurt();fun('booleh');if(rnd()<.7)say('r11',true);const rr=roofs[st.lastRoof];st.x=Math.max(rr[0]+2,rr[1]-9);st.y=rr[2];st.vy=0;st.ground=true;navigator.vibrate?.(150)}
        for(const o of obst)if(!o.hit&&Math.abs(o.x-st.x)<1&&st.y<o.top+o.h-.2){o.hit=true;st.stumbles++;st.stum=.8;shake=.3;msg('😵',600);hurt();fun('boing1');o.m.rotation.z=-.5;o.m.position.x+=.8}
        for(const o of bars)if(!o.hit&&Math.abs(o.x-st.x)<.8&&st.y<o.top+2.6&&st.y>o.top-1&&st.slide<=0){o.hit=true;st.bars++;st.stumbles++;st.stum=.8;shake=.3;msg('🧺😵',700);hurt();fun('blah');say('r10',true);o.g.rotation.x=.5}
        for(const c of coins)if(c.visible&&Math.abs(c.position.x-st.x)<1&&Math.abs(c.position.y-(st.y+1.4))<1.6){c.visible=false;st.coins++;fun('bloop',.3)}
        for(const c of chai)if(c.on&&Math.abs(c.g.position.x-st.x)<1.1&&Math.abs(c.g.position.y-(st.y+1.4))<1.8){c.on=false;c.g.visible=false;st.boost=2.6;msg('☕ ⚡',700);fun('auyeah',.5);say('r9',true,true)}
        for(const p of PROJ){if(p.done)continue;const pg=p.g;pg.position.x-=(p.high?15:11)*dt;
          if(p.high){pg.rotation.z+=p.spin*dt}else{const rr=roofAt(pg.position.x);const floor=rr?rr[2]+.45:-50;p.vy-=22*dt;p.y+=p.vy*dt;if(rr&&p.y<floor&&p.y>floor-1){p.y=floor;p.vy=Math.abs(p.vy)*.3}pg.position.y=p.y;pg.rotation.z+=dt*9}
          if(!p.hit&&Math.abs(pg.position.x-st.x)<.9){const py=pg.position.y;const hit=p.high?(st.slide<=0&&st.y>py-3.1&&st.y<py+.4):(st.y<py+.25&&st.y>py-2);
            if(hit){p.hit=true;p.done=true;S.remove(pg);st.stumbles++;st.stum=.9;shake=.45;hurt();msg(p.high?'📦💥':'🍾💥',700);smash(pg.position.x,py,p.high?0x8a5a2b:0x2e7d32,12);fun(p.high?'boing2':'plup');navigator.vibrate?.(90)}}
          if(!p.hit&&pg.position.x<st.x-2){p.hit=true;st.dodged++;if(st.dodged===1)say('r12');msg('✨',400)}
          if(!p.done&&(pg.position.x<st.x-25||pg.position.y<-45)){p.done=true;S.remove(pg)}}}
      st.tx+=TSP*st.spd*dt;const tr=roofAt(st.tx),nr=roofs.find(r=>r[0]>st.tx);
      if(tr){st.ty+=(tr[2]-st.ty)*Math.min(1,dt*10)}else if(nr){const pr=roofs.filter(r=>r[1]<st.tx).pop();const k=(st.tx-pr[1])/(nr[0]-pr[1]);st.ty=pr[2]+(nr[2]-pr[2])*k+Math.sin(k*Math.PI)*3}
      const gap=st.tx-st.x;st.minGap=Math.min(st.minGap,gap);
      st.nextThrow-=dt;if(st.nextThrow<=0){if(tr&&gap>6&&gap<34&&st.tx<L-25&&st.freeze<=0)throwIt();st.nextThrow=4.2+rnd()*3.2-Math.min(1.5,st.t*.03)}
      st.throwT=Math.max(0,st.throwT-dt);
      if(gap<1.3){st.over='roofOk';st.slow=.35;msg('🫵 ✋',1800);fun('boing3');say('r7',true);setTimeout(()=>vo('r4',true),1300);endT=2.2}
      else if(st.tx>=L){st.over='roofEsc';msg('🪜💨',1800);fun('uah');say('r5',true);endT=2}
      else if(gap<5&&!st.said.close){st.said.close=1;warn('🔥 '+Math.round(gap)+' m!')}
    }else{st.slow=Math.min(1,st.slow+rdt*.5)}
    me.position.set(st.x,st.y,0);th.position.set(st.tx,st.ty,0);pl.position.set(st.x+3,st.y+6,7);
    const tq=st.t;me.userData.run(tq*(st.ground?14:0)*(st.boost>0?1.25:1),st.freeze>0?0:1);th.userData.run(tq*13,st.over==='roofOk'?0:1);
    if(!st.ground){me.userData.legs[0].rotation.x=-.9;me.userData.legs[1].rotation.x=.6}
    if(st.slide>0&&st.ground){me.rotation.z=-1.05;me.position.y=st.y+.35;me.userData.legs[0].rotation.x=-1.3;me.userData.legs[1].rotation.x=-1.1}else me.rotation.z=st.ground?0:-.15;
    {const nb=bars.find(o=>Math.abs(o.x-st.tx)<1.6);th.rotation.z=nb?-1.05:0;if(nb)th.position.y=st.ty+.35}
    if(st.throwT>0){const s=Math.sin(st.throwT/.5*Math.PI);th.rotation.y=Math.PI/2+Math.PI*.8*s;const ar=th.userData.arms&&th.userData.arms[1];if(ar)ar.rotation.x=-2.6*s}else th.rotation.y=Math.PI/2;
    if(st.over==='roofOk'){th.rotation.z=.25;const ar=th.userData.arms;if(ar&&ar[0]){ar[0].rotation.x=-3;ar[1].rotation.x=-3}}
    sack.position.set(st.tx-.55,th.position.y+2.05,-.35);sack.rotation.z=Math.sin(tq*13)*.15;sackTie.position.set(st.tx-.35,th.position.y+2.7,-.35);
    heli.position.set(st.tx+10+Math.sin(now/2300)*3,st.ty+20+Math.sin(now/1700)*1.2,-14);heli.rotation.y=Math.PI+Math.sin(now/3000)*.15;heli.rotation.z=Math.sin(now/1900)*.05;
    if(rotor)rotor.rotation.z+=rdt*30;if(heli.userData.blink)heli.userData.blink.visible=Math.floor(now/400)%2===0;
    if(spot)spot.target.position.set(st.tx,st.ty,0);
    if(beam){const a=heli.position.clone();a.y-=1;const b=new THREE.Vector3(st.tx,st.ty,0);const len=a.distanceTo(b);beam.scale.set(1,len,1);beam.position.copy(a).add(b).multiplyScalar(.5);beam.lookAt(b);beam.rotateX(Math.PI/2)}
    for(const p of pige){if(!p.go&&p.g.position.x-st.x<6){p.go=1}if(p.go){p.g.position.y+=rdt*7;p.g.position.x+=rdt*5;p.g.position.z-=rdt*3;p.g.children.forEach((c,k)=>c.scale.y=.6+Math.abs(Math.sin(now/60+k))*.8);if(p.g.position.y>80)p.g.visible=false}}
    for(const d of DUST)if(d.t>0){d.t-=rdt;const k=1-d.t/.55;d.sp.scale.setScalar(1+k*2.2);d.sp.material.opacity=.7*(1-k);d.sp.position.x+=d.vx*rdt;d.sp.position.y+=rdt*.6;if(d.t<=0)d.sp.visible=false}
    for(const b of BITS)if(b.t>0){b.t-=rdt;b.v.y-=18*rdt;b.m.position.addScaledVector(b.v,rdt);b.m.rotation.x+=rdt*9;if(b.t<=0)b.m.visible=false}
    for(const b of birds){b.position.x+=rdt*6;if(b.position.x>st.x+260)b.position.x=st.x-60;b.children[0].rotation.z=Math.sin(now/120)*.5;b.children[1].rotation.z=-Math.sin(now/120)*.5}
    for(const t of TRAF){t.g.position.x+=t.dir*t.v*rdt;if(t.g.position.x>st.x+160)t.g.position.x=st.x-80;if(t.g.position.x<st.x-80)t.g.position.x=st.x+160}
    for(const c of chai)if(c.on){c.ring.rotation.x+=rdt*2}
    if(rain){rain.position.set(st.x-10,st.y-12,0);const pa=rain.geometry.attributes.position;for(let k=0;k<pa.count;k+=2){let y=pa.getY(k)-rdt*38;if(y<0)y+=50;pa.setY(k,y);pa.setY(k+1,y-1.1)}pa.needsUpdate=true}
    const sp2=st.spd*(st.boost>0?1.3:1);q('rV').style.opacity=Math.min(.95,(sp2-1)*3.2);const fv=60+(sp2-1)*24+(st.over==='roofOk'?-12:0);if(Math.abs(cam.fov-fv)>.2){cam.fov+=(fv-cam.fov)*Math.min(1,rdt*5);cam.updateProjectionMatrix()}
    q('rT').style.display=st.boost>0?'block':'none';
    for(const c of coins)c.rotation.z+=rdt*4;for(const b of beacons)b.visible=Math.floor(now/700)%2===0;flag.rotation.y=Math.sin(now/300)*.3;
    const cz=st.over==='roofOk'?15:27,cy=st.over==='roofOk'?5:9.5;
    cp.lerp(new THREE.Vector3(st.x+4.5,st.y+cy,cz),Math.min(1,rdt*4));cam.position.copy(cp);if(shake>0){shake-=rdt;cam.position.x+=(rnd()-.5)*shake;cam.position.y+=(rnd()-.5)*shake}cam.lookAt(st.x+6.5,st.y+1,0);V.follow(st.x,st.y,0);
    if(PEOPLE){try{PEOPLE.realFrame(rdt,cam,me,S)}catch(e){}}
    const gap=Math.max(0,st.tx-st.x);q('rG').textContent='🦹 '+Math.round(gap)+' m';q('rB').style.width=Math.min(100,st.tx/L*100)+'%';q('rC').textContent='🪙 '+st.coins;q('rF').textContent='💥 '+(st.falls+st.stumbles);
    if(st.t>4)q('rS').style.opacity=0;if(mT>0){mT-=rdt;if(mT<=0)q('rM').style.opacity=0}if(wT>0){wT-=rdt;if(wT<=0)q('rW').style.opacity=0}if(rT2>0){rT2-=rdt;if(rT2<=0)q('rR').style.opacity=0}
    V.render();
    if(st.over&&!done){endT-=rdt;if(endT<=0){done=true;report()}}
  }
  function report(){const ms=Math.round(st.t*1000);
    if(st.over==='roofOk'){const pC=400,pT=Math.round(300*Math.max(0,Math.min(1,(46-st.t)/16))),pK=Math.max(0,200-70*st.falls-25*st.stumbles);
      const rule=cfg.rule==='fast'?st.t<34:cfg.rule==='coins'?st.coins>=5:st.falls===0;const pR=rule?100:0;
      end({ok:true,score:pC+pT+pK+pR,reason:'roofOk',parts:[['pCatch',pC],['pTime',pT],['pClean',pK],['pRule',pR]],ms,rule})}
    else{const pD=Math.round(300*Math.max(0,Math.min(1,(st.gap0-st.minGap)/st.gap0))),pK=Math.max(0,100-30*st.falls);end({ok:false,score:pD+pK,reason:'roofEsc',parts:[['pDist',pD],['pClean',pK]],ms,rule:false})}}
  raf=requestAnimationFrame(frame);
  return {stop(){cancelAnimationFrame(raf);try{VOA&&VOA.pause()}catch(e){}canvas.removeEventListener('pointerdown',pd);canvas.removeEventListener('pointermove',pm);removeEventListener('pointerup',pu);removeEventListener('keydown',kd);removeEventListener('keyup',ku);if(PEOPLE){try{PEOPLE.forget(me);PEOPLE.forget(th)}catch(e){}}hd.remove();V.dispose()}};
}
