// 🏃 Rooftop Run — 3D. Tap to jump (hold = higher). Leap the rooftops and catch the thief before the ladder.
import {THREE,view,stars,building,person,hud,pill,mat,winTex} from './g3d.js';
/* funny CC0 sounds (OpenGameArt) */
const FUNS={};function fun(n,v=.6){try{let on=1;try{on=JSON.parse(localStorage.getItem('mc_city_v1')||'{}').snd!==0}catch(e){}if(!on)return;let a=FUNS[n];if(!a){a=FUNS[n]=new Audio('sfx/'+n+'.mp3');a.onerror=()=>{if(!a.gh){a.gh=1;a.src='https://mindcasesdaily.github.io/mindcases/play/sfx/'+n+'.mp3'}}}a.volume=v;a.currentTime=0;a.play().catch(()=>{})}catch(e){}}
export default function start({canvas,cfg,rnd,end}){
  const night=!!cfg.night,wet=!!cfg.wet,V=view(canvas,{night,dusk:!night,far:1400,near:110,fogEnd:560,fov:60}),{S,cam}=V;
  if(night){stars(S,600);const moon=new THREE.Mesh(new THREE.SphereGeometry(30,20,14),new THREE.MeshBasicMaterial({color:0xfff6dd,fog:false}));moon.position.set(300,260,-700);S.add(moon)}
  const L=420,wide=cfg.gaps==='wide';
  /* roofs along +x. each: [x0,x1,top] */
  const roofs=[];let x=-20;while(x<L+40){const w=x<10?40:14+rnd()*22,top=roofs.length?Math.max(14,Math.min(34,roofs[roofs.length-1][2]+(rnd()-.5)*3)):22;roofs.push([x,x+w,top]);x+=w+(x<10?3:(wide?4.2+rnd()*2.4:2.6+rnd()*2))}
  const facM=[];for(let i=0;i<6;i++){const t=winTex(night,i).clone();t.needsUpdate=true;t.repeat.set(2,8);facM.push(new THREE.MeshStandardMaterial({map:t,roughness:.85,emissive:night?0xffffff:0,emissiveMap:night?t:null,emissiveIntensity:night?.5:0}))}
  const roofM=new THREE.MeshStandardMaterial({color:night?0x3a3b42:0x7a756c,roughness:wet?.22:.9,metalness:wet?.35:0});
  const obst=[],coins=[];
  roofs.forEach(([a,b,top],i)=>{const w=b-a;const m=new THREE.Mesh(new THREE.BoxGeometry(w,top+60,16),[facM[i%6],facM[i%6],roofM,roofM,facM[(i+2)%6],facM[(i+3)%6]]);m.position.set(a+w/2,(top-60)/2,0);m.castShadow=m.receiveShadow=true;S.add(m);
    const lip=new THREE.Mesh(new THREE.BoxGeometry(w,.6,.5),mat(0x55555c));lip.position.set(a+w/2,top+.3,7.8);S.add(lip);
    if(i>0&&w>16&&rnd()<.7&&a<L-20){const ox=a+5+rnd()*(w-10),tank=rnd()<.5;const o=tank?new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.1,2.2,14),mat(0x1d1f24,{r:.6})):new THREE.Mesh(new THREE.BoxGeometry(2,1.4,1.6),mat(0xb8bcc4,{m:.5,r:.4}));o.position.set(ox,top+(tank?1.1:.7),0);o.castShadow=true;S.add(o);obst.push({x:ox,top,h:tank?2.2:1.4,m:o,hit:false})}
    if(i%2===0&&a<L-10)for(let k=0;k<3;k++){const c=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.12,16),new THREE.MeshStandardMaterial({color:0xffd24a,emissive:0xffa400,emissiveIntensity:.8,metalness:.7,roughness:.3}));c.rotation.x=Math.PI/2;c.position.set(b+.6+k*1.1,top+3.2,0);S.add(c);coins.push(c)}});
  const bars=[],pige=[],CL=[0xe74c3c,0xf1c40f,0x3498db,0x2ecc71,0xffffff,0x9b59b6,0xff8a3a];
  roofs.forEach(([a,b,top],i)=>{const w=b-a;if(i===0)return;
    /* back of the roof (no collision): AC boxes, dish, antenna, tank on stilts, stair hut */
    const k=Math.floor(rnd()*4);
    if(k===0){const t=new THREE.Group();const tk=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,2.4,16),mat(0x2b2d33,{r:.5}));tk.position.y=3.4;t.add(tk);for(const [px,pz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const l=new THREE.Mesh(new THREE.BoxGeometry(.18,2.2,.18),mat(0x6b5a44,{m:.4}));l.position.set(px,1.1,pz);t.add(l)}t.position.set(a+w*.6,top,-5);t.traverse(o=>{if(o.isMesh)o.castShadow=true});S.add(t)}
    else if(k===1){const h=new THREE.Mesh(new THREE.BoxGeometry(3.2,2.8,3),mat(0xc9b79a,{r:.9}));h.position.set(a+w*.35,top+1.4,-4.6);h.castShadow=true;S.add(h);const d=new THREE.Mesh(new THREE.BoxGeometry(1,1.9,.06),mat(0x5a3a22));d.position.set(a+w*.35,top+.95,-3.07);S.add(d)}
    else if(k===2){const dish=new THREE.Mesh(new THREE.SphereGeometry(.9,14,8,0,Math.PI*2,0,1.1),mat(0xdedede,{m:.5,r:.35}));dish.rotation.set(-.9,.6,0);dish.position.set(a+w*.5,top+1.4,-5.2);S.add(dish);const an=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,5,6),mat(0x555555));an.position.set(a+w*.7,top+2.5,-5.6);S.add(an)}
    for(let n=0;n<Math.min(3,Math.floor(w/7));n++){const ac=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.1,1),mat(0xe8e8e8,{r:.6}));ac.position.set(a+3+n*6+rnd()*2,top+.55,-6.6);ac.castShadow=true;S.add(ac);const gr=new THREE.Mesh(new THREE.CircleGeometry(.38,14),mat(0x333333));gr.position.set(ac.position.x,ac.position.y,-6.08);S.add(gr)}
    /* clothes line across the running lane: SLIDE under it */
    if(i>2&&w>15&&a<L-30&&!obst.some(o=>o.x>a+3&&o.x<b-3)&&rnd()<.55){const bx=a+w*.55,g=new THREE.Group();
      for(const z of [-2.2,2.2]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,2.6,6),mat(0x777b80,{m:.6}));p.position.set(0,1.3,z);g.add(p)}
      const rope=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,4.4,4),mat(0xdddddd));rope.rotation.x=Math.PI/2;rope.position.y=2.45;g.add(rope);
      for(let c=0;c<4;c++){const cl=new THREE.Mesh(new THREE.PlaneGeometry(.75,.95),new THREE.MeshStandardMaterial({color:CL[(i+c)%CL.length],side:THREE.DoubleSide,roughness:.9}));cl.rotation.y=Math.PI/2;cl.position.set(0,1.95,-1.5+c);g.add(cl)}
      g.position.set(bx,top,0);S.add(g);bars.push({x:bx,top,g,hit:false})}
    /* pigeons that fly away when you come */
    if(rnd()<.35){const pg=new THREE.Group();for(let n=0;n<3;n++){const bd=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),mat(0x8a8f99));bd.scale.set(1.4,1,1);bd.position.set(n*.6,.25,(rnd()-.5)*1.6);pg.add(bd)}pg.position.set(a+w*.3,top+.2,3);S.add(pg);pige.push({g:pg,go:0,vx:0})}});
  /* landing dust puffs */
  const DUST=[];{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');const gr=q.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(230,220,200,.85)');gr.addColorStop(1,'rgba(230,220,200,0)');q.fillStyle=gr;q.fillRect(0,0,64,64);const tx=new THREE.CanvasTexture(c);
    for(let n=0;n<10;n++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false,opacity:0}));sp.visible=false;S.add(sp);DUST.push({sp,t:0})}}
  const puff=(x,y,n=4)=>{for(let k=0;k<n;k++){const d=DUST.find(d=>d.t<=0);if(!d)return;d.t=.55;d.sp.visible=true;d.sp.position.set(x+(rnd()-.5)*1.4,y+.3,(rnd()-.5)*1.4);d.vx=(rnd()-.5)*2;d.sp.scale.setScalar(1)}};
  /* birds in the sky */
  const birds=[];for(let n=0;n<7;n++){const b=new THREE.Group();for(const s2 of [-1,1]){const wg=new THREE.Mesh(new THREE.BoxGeometry(.9,.06,.25),mat(night?0x222222:0x2a2a30));wg.position.x=s2*.45;b.add(wg)}b.position.set(rnd()*L,60+rnd()*40,-60-rnd()*80);S.add(b);birds.push(b)}
  /* distant skyline */const dim=b=>{b.traverse(o=>{if(o.isMesh&&o.material.emissiveMap){o.material.emissiveIntensity=.18;o.material.color.setHex(0x55607a)}})};{const glow=new THREE.Mesh(new THREE.PlaneGeometry(3000,260),new THREE.MeshBasicMaterial({color:night?0xff8a3a:0xffffff,transparent:true,opacity:night?.16:.0,fog:false,depthWrite:false}));glow.position.set(200,40,-480);S.add(glow)}
  const beacons=[];for(const [z0,hs,y0] of [[-420,[60,170],-40],[-300,[40,120],-40]])for(let i=0;i<26;i++){const h=hs[0]+rnd()*(hs[1]-hs[0]),w=20+rnd()*35;const b=building(w,24,h,night,(i+3)%6);b.position.set(-200+i*(z0<-400?30:24)+rnd()*10,y0,z0-rnd()*40);dim(b);S.add(b);if(rnd()<.35){const an=new THREE.Mesh(new THREE.CylinderGeometry(.3,.5,14,6),mat(0x333338));an.position.set(b.position.x,y0+h+7,b.position.z);S.add(an);const bl=new THREE.Mesh(new THREE.SphereGeometry(.9,8,6),new THREE.MeshBasicMaterial({color:0xff2a2a,fog:false}));bl.position.set(b.position.x,y0+h+14.5,b.position.z);S.add(bl);beacons.push(bl)}}
  const NEON=[['MIND CASES','#ff4dd8'],['CHAI','#4fe0ff'],['HOTEL','#ffd24a'],['JASOOS','#7dff6a'],['CINEMA','#ff7a3a']];NEON.forEach(([txt,col],i)=>{const c=document.createElement('canvas');c.width=512;c.height=128;const q=c.getContext('2d');q.font='bold 84px sans-serif';q.textAlign='center';q.textBaseline='middle';q.shadowColor=col;q.shadowBlur=30;q.fillStyle=col;q.fillText(txt,256,66);q.fillText(txt,256,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(16,4),new THREE.MeshBasicMaterial({map:t,transparent:true,fog:false,depthWrite:false}));const r=roofs[4+i*Math.floor(roofs.length/6)]||roofs[2];m.position.set((r[0]+r[1])/2,r[2]-9,8.3);S.add(m)});
  if(!night){const cg=new THREE.SphereGeometry(1,10,8),cm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.9});for(let i=0;i<14;i++){const c=new THREE.Group();for(let k=0;k<5;k++){const s=new THREE.Mesh(cg,cm);s.scale.set(16+rnd()*14,7+rnd()*5,8);s.position.set(k*16,rnd()*5,0);c.add(s)}c.position.set(-60+i*38,90+rnd()*50,-260-rnd()*80);S.add(c)}}
  for(let i=0;i<34;i++){const b=building(18+rnd()*26,20,25+rnd()*40,night,i%6);b.position.set(-100+i*15+rnd()*6,-40,-150-rnd()*60);dim(b);S.add(b)}
  const ladder=new THREE.Group();for(let k=0;k<2;k++){const r=new THREE.Mesh(new THREE.BoxGeometry(.15,8,.15),mat(0xd0a040,{m:.6}));r.position.set(0,4,k?.8:-.8);ladder.add(r)}for(let k=0;k<9;k++){const r=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,1.6),mat(0xd0a040,{m:.6}));r.position.set(0,k*.9+.4,0);ladder.add(r)}
  const lr=roofs.find(r=>r[1]>L)||roofs[roofs.length-1];ladder.position.set(L,lr[2],-2);S.add(ladder);
  const flag=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.3),new THREE.MeshStandardMaterial({color:0x4fe08a,emissive:0x1f8a3a,side:THREE.DoubleSide}));flag.position.set(L,lr[2]+9,-2);S.add(flag);
  /* runners */
  const me=person(0xc8742a,0x3a2a1a);const pl=new THREE.PointLight(0xfff0d0,night?420:90,34,1.4);S.add(pl);me.scale.setScalar(1.3);me.rotation.y=Math.PI/2;S.add(me);
  const th=person(0x1a1a1a,0);th.scale.setScalar(1.3);th.rotation.y=Math.PI/2;S.add(th);
  const mask=new THREE.Mesh(new THREE.BoxGeometry(.6,.14,.62),mat(0xc0392b));mask.position.y=2.2;th.add(mask);
  const roofAt=x=>roofs.find(r=>x>=r[0]&&x<=r[1]);
  const SP=(wet?10.6:9.8),TSP=(wet?9.3:8.6)+(cfg.wind?.2:0);
  const st={slide:0,bars:0,spd:1,coyote:0,lastRoof:0,t:0,x:0,y:22,vy:0,ground:true,hold:0,stum:0,freeze:0,falls:0,stumbles:0,coins:0,lastSafe:0,tx:30,ty:22,tvy:0,over:null,gap0:30,minGap:30};
  st.y=roofAt(0)[2];st.ty=roofAt(30)[2];
  /* input */
  let pressed=false,buf=0;const jump=()=>{st.vy=12.5;st.ground=false;st.hold=.24;st.coyote=0;buf=0};const press=()=>{pressed=true;if(st.over)return;if((st.ground||st.coyote>0)&&st.freeze<=0)jump();else buf=.22},rel=()=>{pressed=false};
  const slide=()=>{if(st.over||st.freeze>0)return;st.slide=.75;if(!st.ground)st.vy=Math.min(st.vy,-14)};
  let sy=null;const pd=e=>{sy=e.clientY;press()},pm=e=>{if(sy!=null&&e.clientY-sy>45){sy=null;slide()}},pu=()=>{sy=null;rel()},kd=e=>{if(e.key===' '||e.key==='ArrowUp')press();if(e.key==='ArrowDown'||e.key==='s')slide()},ku=e=>{if(e.key===' '||e.key==='ArrowUp')rel()};
  canvas.addEventListener('pointerdown',pd);canvas.addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('keydown',kd);addEventListener('keyup',ku);
  /* HUD */
  const hd=hud(canvas);hd.innerHTML=`<div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;display:flex;gap:8px;align-items:center">
   <span id="rG" style="${pill}">🦹 30 m</span><div style="flex:1;height:12px;border-radius:7px;background:rgba(10,14,40,.6);position:relative"><div id="rB" style="position:absolute;inset:0 auto 0 0;border-radius:7px;background:linear-gradient(90deg,#ffd678,#ff7a3a)"></div><span style="position:absolute;right:-4px;top:-6px">🪜</span></div>
   <span id="rC" style="${pill}">🪙 0</span><span id="rF" style="${pill}">💥 0</span></div>
   <div id="rM" style="position:absolute;left:0;right:0;top:26%;text-align:center;font:800 32px 'Rozha One',serif;color:#ffd678;text-shadow:0 3px 14px #000;opacity:0;transition:opacity .3s"></div>
   <div id="rS" style="position:absolute;left:0;right:0;bottom:calc(150px + env(safe-area-inset-bottom));text-align:center;font-weight:800;font-size:20px;text-shadow:0 2px 8px #000">👆 = ⤴ &nbsp; ⬇ = 🧺</div>
   <button id="rD" style="position:absolute;right:16px;bottom:calc(28px + env(safe-area-inset-bottom));width:84px;height:84px;border-radius:50%;border:3px solid rgba(255,214,120,.8);background:rgba(10,14,40,.7);color:#ffd678;font:800 30px system-ui;pointer-events:auto;touch-action:none">⬇</button>
   <div id="rV" style="position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s;background:repeating-linear-gradient(90deg,transparent 0 46px,rgba(255,255,255,.07) 46px 48px);mask-image:radial-gradient(ellipse at center,transparent 45%,#000 85%);-webkit-mask-image:radial-gradient(ellipse at center,transparent 45%,#000 85%)"></div>`;
  const q=id=>hd.querySelector('#'+id);q('rD').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();slide()});let mT=0;const msg=(s,ms=800)=>{q('rM').textContent=s;q('rM').style.opacity=1;mT=ms/1000};
  let raf=0,last=performance.now(),done=false,endT=0,shake=0;const cp=new THREE.Vector3(4,30,27);
  function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(.04,(now-last)/1000);last=now;
    if(!st.over){st.t+=dt;
      if(st.freeze>0){st.freeze-=dt;if(st.freeze<=0&&buf>0)jump()}else{
        st.spd=1+Math.min(.28,st.t*.007);const sp=(st.stum>0?SP*.45:SP)*st.spd;st.slide=Math.max(0,st.slide-dt);st.stum=Math.max(0,st.stum-dt);st.x+=sp*dt;
        const g=pressed&&st.hold>0?-14:-32;st.hold-=dt;st.vy+=g*dt;st.y+=st.vy*dt;
        const r=roofAt(st.x);if(r&&st.vy<=0&&st.y<=r[2]&&st.y>r[2]-1.2){st.y=r[2];st.vy=0;if(!st.ground){st.ground=true;puff(st.x,st.y,4);if(buf>0&&st.freeze<=0)jump()}st.lastRoof=roofs.indexOf(r);st.coyote=.13}
        else if(st.ground&&(!r||st.y>r[2]+.05))st.ground=false;if(!st.ground)st.coyote=Math.max(0,st.coyote-dt);buf=Math.max(0,buf-dt);
        if(r&&!st.ground&&st.y<r[2]-1.2&&st.vy<0&&st.x-r[0]<.6){st.x=r[0]-.35}
        if(st.y<-6){st.falls++;st.freeze=1.1;shake=.5;msg('💥',800);fun('booleh');const rr=roofs[st.lastRoof];st.x=Math.max(rr[0]+2,rr[1]-9);st.y=rr[2];st.vy=0;st.ground=true;navigator.vibrate?.(150)}
        for(const o of obst)if(!o.hit&&Math.abs(o.x-st.x)<1&&st.y<o.top+o.h-.2){o.hit=true;st.stumbles++;st.stum=.8;shake=.3;msg('😵',600);fun('boing1')}
        for(const o of bars)if(!o.hit&&Math.abs(o.x-st.x)<.8&&st.y<o.top+2.6&&st.y>o.top-1&&st.slide<=0){o.hit=true;st.bars++;st.stumbles++;st.stum=.8;shake=.3;msg('🧺😵',700);fun('blah');o.g.rotation.x=.5}
        for(const c of coins)if(c.visible&&Math.abs(c.position.x-st.x)<1&&Math.abs(c.position.y-(st.y+1.4))<1.6){c.visible=false;st.coins++}}
      /* thief: perfect runner, auto-jumps */
      st.tx+=TSP*st.spd*dt;const tr=roofAt(st.tx),nr=roofs.find(r=>r[0]>st.tx);
      if(tr){st.ty+=(tr[2]-st.ty)*Math.min(1,dt*10)}else if(nr){const pr=roofs.filter(r=>r[1]<st.tx).pop();const k=(st.tx-pr[1])/(nr[0]-pr[1]);st.ty=pr[2]+(nr[2]-pr[2])*k+Math.sin(k*Math.PI)*3}
      const gap=st.tx-st.x;st.minGap=Math.min(st.minGap,gap);
      if(gap<1.3){st.over='roofOk';msg('🫵 ✋',1800);fun('boing3');endT=2}else if(st.tx>=L){st.over='roofEsc';msg('🪜💨',1800);fun('uah');endT=2}
    }
    me.position.set(st.x,st.y,0);th.position.set(st.tx,st.ty,0);pl.position.set(st.x+3,st.y+6,7);
    me.userData.run(st.t*(st.ground?14:0),st.freeze>0?0:1);th.userData.run(st.t*13,st.over==='roofOk'?0:1);
    if(!st.ground){me.userData.legs[0].rotation.x=-.9;me.userData.legs[1].rotation.x=.6}
    if(st.slide>0&&st.ground){me.rotation.z=-1.05;me.position.y=st.y+.35;me.userData.legs[0].rotation.x=-1.3;me.userData.legs[1].rotation.x=-1.1}else me.rotation.z=st.ground?0:-.15;
    {const nb=bars.find(o=>Math.abs(o.x-st.tx)<1.6);th.rotation.z=nb?-1.05:0;if(nb)th.position.y=st.ty+.35}
    for(const p of pige){if(!p.go&&p.g.position.x-st.x<6){p.go=1}if(p.go){p.g.position.y+=dt*7;p.g.position.x+=dt*5;p.g.position.z-=dt*3;p.g.children.forEach((c,k)=>c.scale.y=.6+Math.abs(Math.sin(now/60+k))*.8);if(p.g.position.y>80)p.g.visible=false}}
    for(const d of DUST)if(d.t>0){d.t-=dt;const k=1-d.t/.55;d.sp.scale.setScalar(1+k*2.2);d.sp.material.opacity=.7*(1-k);d.sp.position.x+=d.vx*dt;d.sp.position.y+=dt*.6;if(d.t<=0)d.sp.visible=false}
    for(const b of birds){b.position.x+=dt*6;if(b.position.x>st.x+260)b.position.x=st.x-60;b.children[0].rotation.z=Math.sin(now/120)*.5;b.children[1].rotation.z=-Math.sin(now/120)*.5}
    q('rV').style.opacity=Math.min(.9,(st.spd-1)*3.5);const fv=60+(st.spd-1)*22;if(Math.abs(cam.fov-fv)>.2){cam.fov=fv;cam.updateProjectionMatrix()}
    for(const c of coins)c.rotation.z+=dt*4;for(const b of beacons)b.visible=Math.floor(now/700)%2===0;flag.rotation.y=Math.sin(now/300)*.3;
    cp.lerp(new THREE.Vector3(st.x+4.5,st.y+9.5,27),Math.min(1,dt*4));cam.position.copy(cp);if(shake>0){shake-=dt;cam.position.x+=(rnd()-.5)*shake;cam.position.y+=(rnd()-.5)*shake}cam.lookAt(st.x+6.5,st.y+1,0);V.follow(st.x,st.y,0);
    const gap=Math.max(0,st.tx-st.x);q('rG').textContent='🦹 '+Math.round(gap)+' m';q('rB').style.width=Math.min(100,st.tx/L*100)+'%';q('rC').textContent='🪙 '+st.coins;q('rF').textContent='💥 '+(st.falls+st.stumbles);
    if(st.t>3)q('rS').style.opacity=0;if(mT>0){mT-=dt;if(mT<=0)q('rM').style.opacity=0}
    V.render();
    if(st.over&&!done){endT-=dt;if(endT<=0){done=true;report()}}
  }
  function report(){const ms=Math.round(st.t*1000);
    if(st.over==='roofOk'){const pC=400,pT=Math.round(300*Math.max(0,Math.min(1,(46-st.t)/16))),pK=Math.max(0,200-70*st.falls-25*st.stumbles);
      const rule=cfg.rule==='fast'?st.t<34:cfg.rule==='coins'?st.coins>=5:st.falls===0;const pR=rule?100:0;
      end({ok:true,score:pC+pT+pK+pR,reason:'roofOk',parts:[['pCatch',pC],['pTime',pT],['pClean',pK],['pRule',pR]],ms,rule})}
    else{const pD=Math.round(300*Math.max(0,Math.min(1,(st.gap0-st.minGap)/st.gap0))),pK=Math.max(0,100-30*st.falls);end({ok:false,score:pD+pK,reason:'roofEsc',parts:[['pDist',pD],['pClean',pK]],ms,rule:false})}}
  raf=requestAnimationFrame(frame);
  return {stop(){cancelAnimationFrame(raf);canvas.removeEventListener('pointerdown',pd);canvas.removeEventListener('pointermove',pm);removeEventListener('pointerup',pu);removeEventListener('keydown',kd);removeEventListener('keyup',ku);hd.remove();V.dispose()}};
}
