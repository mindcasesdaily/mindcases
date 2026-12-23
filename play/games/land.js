// ✈️ Night Landing — bring the plane down on the runway. One finger: drag left/right to line up, up/down for height.
import {THREE,view,stars,building,plane,hud,pill,mat} from './g3d.js';
export default function start({canvas,cfg,rnd,end}){
  const night=!!cfg.night,V=view(canvas,{night,dusk:!night&&rnd()<.5,fog:!!cfg.fog,far:7000,near:900,fov:60}),{S,cam}=V;
  if(night)stars(S,700);
  /* ground */
  const gc=document.createElement('canvas');gc.width=gc.height=512;{const g=gc.getContext('2d');g.fillStyle=night?'#0b1410':'#4f6b38';g.fillRect(0,0,512,512);
    for(let i=0;i<260;i++){g.fillStyle=night?`rgba(${20+rnd()*20|0},${30+rnd()*25|0},${20+rnd()*15|0},.8)`:['#5d7a3f','#6b7d45','#7a8a4e','#4a6234','#8a7a4e'][i%5];g.fillRect(rnd()*512,rnd()*512,30+rnd()*90,20+rnd()*70)}}
  const gt=new THREE.CanvasTexture(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(30,30);gt.colorSpace=THREE.SRGBColorSpace;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(16000,16000),new THREE.MeshStandardMaterial({map:gt,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.z=-2000;ground.receiveShadow=true;S.add(ground);
  /* runway 45 x 1400, threshold at z=0, plane lands toward +z */
  const RW=45,RL=1400,AIM=300;
  const rc=document.createElement('canvas');rc.width=256;rc.height=4096;{const g=rc.getContext('2d');g.fillStyle='#2b2d31';g.fillRect(0,0,256,4096);
    for(let i=0;i<2500;i++){g.fillStyle=`rgba(255,255,255,${rnd()*.05})`;g.fillRect(rnd()*256,rnd()*4096,2,2)}
    g.fillStyle='#e9e9e9';for(let k=0;k<12;k++){g.fillRect(14+k*19.5,20,11,120)}
    for(let y=260;y<4000;y+=110)g.fillRect(125,y,6,60);
    g.fillRect(70,AIM/RL*4096-60,30,150);g.fillRect(156,AIM/RL*4096-60,30,150);
    for(const zz of [150,450,600,750]){const y=zz/RL*4096;g.fillRect(80,y,12,50);g.fillRect(98,y,12,50);g.fillRect(146,y,12,50);g.fillRect(164,y,12,50)}
    g.fillRect(4,0,4,4096);g.fillRect(248,0,4,4096);
    g.save();g.translate(128,190);g.rotate(Math.PI);g.font='bold 70px sans-serif';g.textAlign='center';g.fillText('27',0,0);g.restore()}
  const rt=new THREE.CanvasTexture(rc);rt.colorSpace=THREE.SRGBColorSpace;rt.anisotropy=8;
  const rwy=new THREE.Mesh(new THREE.PlaneGeometry(RW,RL),new THREE.MeshStandardMaterial({map:rt,roughness:.85}));rwy.rotation.x=-Math.PI/2;rwy.rotation.z=Math.PI;rwy.position.set(0,.05,RL/2);rwy.receiveShadow=true;S.add(rwy);
  const apron=new THREE.Mesh(new THREE.PlaneGeometry(RW+40,RL+200),mat(night?0x1a1c1e:0x7d7f74,{r:1}));apron.rotation.x=-Math.PI/2;apron.position.set(0,.02,RL/2);S.add(apron);
  /* glowing lights as points */
  const gl=document.createElement('canvas');gl.width=gl.height=64;{const g=gl.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.8)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
  const glowT=new THREE.CanvasTexture(gl);
  function lights(pts,color,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const m=new THREE.PointsMaterial({map:glowT,color,size,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});const p=new THREE.Points(g,m);S.add(p);return p}
  const edge=[];for(let z=0;z<=RL;z+=30){edge.push(-RW/2-1,.6,z,RW/2+1,.6,z)}lights(edge,0xfff3d0,night?10:5);
  const thr=[];for(let x=-RW/2;x<=RW/2;x+=3)thr.push(x,.6,-1);lights(thr,0x30ff60,night?10:5);
  const en=[];for(let x=-RW/2;x<=RW/2;x+=3)en.push(x,.6,RL+1);lights(en,0xff3030,night?10:5);
  const cl=[];for(let z=60;z<RL;z+=30)cl.push(0,.3,z);lights(cl,0xbfe0ff,night?3:1);
  const appr=[],strobe=[];for(let z=-30;z>=-900;z-=30){for(let x=-6;x<=6;x+=2)appr.push(x,1,z);strobe.push(0,2,z)}lights(appr,0xfff0c8,night?12:5);
  const sb=lights(strobe,0xffffff,0);const sbPos=sb.geometry.attributes.position;
  const sbG=new THREE.BufferGeometry();sbG.setAttribute('position',new THREE.Float32BufferAttribute([0,2,-30],3));const rabbit=new THREE.Points(sbG,new THREE.PointsMaterial({map:glowT,color:0xffffff,size:22,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));S.add(rabbit);
  /* PAPI: 4 lights left of runway, red/white tells if you are too low or high */
  const papi=[];for(let i=0;i<4;i++){const m=new THREE.PointsMaterial({map:glowT,color:0xffffff,size:night?14:9,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-RW/2-12-i*5,1.5,AIM],3));const p=new THREE.Points(g,m);S.add(p);papi.push(m)}
  /* terminal, tower and the city around */
  const term=building(160,40,18,night,2);term.position.set(110,0,600);S.add(term);
  const tw=new THREE.Mesh(new THREE.CylinderGeometry(3,4,45,10),mat(0xdddddd));tw.position.set(80,22.5,380);S.add(tw);
  const cab=new THREE.Mesh(new THREE.CylinderGeometry(7,5,6,10),new THREE.MeshStandardMaterial({color:0x223344,emissive:night?0x6fb0ff:0,emissiveIntensity:.6}));cab.position.set(80,47,380);S.add(cab);
  const city=[];for(let i=0;i<5000;i++){let x=(rnd()-.5)*9000,z=-5200+rnd()*7500;if(Math.abs(x)<260&&z>-1200)x+=Math.sign(x||1)*400;city.push(x,1+rnd()*3,z)}
  if(night){lights(city,0xffc070,16)}
  for(let i=0;i<90;i++){let x=(rnd()-.5)*2600,z=-2600+rnd()*3800;if(Math.abs(x)<200)x+=Math.sign(x||1)*260;const b=building(20+rnd()*40,20+rnd()*40,10+rnd()*(rnd()<.2?90:35),night,i%6);b.position.set(x,0,z);S.add(b)}
  const hw=[];for(let z=-4000;z<2000;z+=14){hw.push(-700,4,z);hw.push(700+Math.sin(z/300)*120,4,z)}if(night)lights(hw,0xffb050,12);
  if(!night){const cg=new THREE.SphereGeometry(1,8,6);for(let i=0;i<26;i++){const c=new THREE.Group();for(let k=0;k<5;k++){const s=new THREE.Mesh(cg,new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x8a8f99,roughness:1,transparent:true,opacity:.88}));s.scale.set(40+rnd()*40,14+rnd()*10,30+rnd()*30);s.position.set(k*45-90,rnd()*10,rnd()*20);c.add(s)}c.position.set((rnd()-.5)*4000,320+rnd()*250,-4000+rnd()*5000);S.add(c)}}
  else{const moon=new THREE.Mesh(new THREE.SphereGeometry(60,20,14),new THREE.MeshBasicMaterial({color:0xfff6dd,fog:false}));moon.position.set(-1400,1100,-3200);S.add(moon)}
  /* the plane */
  const P=new THREE.Group(),PB=plane(night?0x1f4fa8:0xc0392b);PB.rotation.y=Math.PI;P.add(PB);S.add(P);const camL=new THREE.PointLight(0xdfe6ff,night?900:300,140,1.5);S.add(camL);const gear=PB.userData.gear;gear.visible=false;
  if(night){PB.userData.land.intensity=0;}
  const st={x:(rnd()-.5)*140,y:0,z:-2500,vx:0,vy:-3.8,v:74,t:0,mode:'fly',gear:false,track:0,trackN:0};
  st.y=(AIM-st.z)*Math.tan(3*Math.PI/180)+(rnd()-.5)*50;
  const wind=Array.isArray(cfg.wind)?cfg.wind[0]/10:cfg.wind?((rnd()-.5)*8):0;let gust=0,gustT=0;
  /* input: drag anywhere (relative to where the finger went down) */
  let ix=0,iy=0,down=null;const W=()=>canvas.clientWidth,H=()=>canvas.clientHeight;
  const pd=e=>{down={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)},pm=e=>{if(!down)return;ix=Math.max(-1,Math.min(1,(e.clientX-down.x)/(W()*.22)));iy=Math.max(-1,Math.min(1,(e.clientY-down.y)/(H()*.18)))},pu=()=>{down=null};
  const keys={};const kd=e=>{keys[e.key]=1},ku=e=>{keys[e.key]=0};
  canvas.addEventListener('pointerdown',pd);addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('keydown',kd);addEventListener('keyup',ku);
  /* HUD */
  const hd=hud(canvas);hd.innerHTML=`<div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;display:flex;gap:6px;justify-content:space-between">
   <span id="hA" style="${pill}"></span><span id="hS" style="${pill}"></span><span id="hD" style="${pill}"></span><span id="hW" style="${pill}"></span></div>
   <div style="position:absolute;right:14px;top:38%;width:14px;height:120px;border-radius:8px;background:rgba(10,14,40,.55);border:1px solid rgba(255,255,255,.35)"><div style="position:absolute;left:-4px;right:-4px;top:58px;height:3px;background:#ffd678"></div><div id="hG" style="position:absolute;left:1px;width:12px;height:12px;border-radius:50%;background:#ff4dd8;top:54px"></div></div>
   <div style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(70px + env(safe-area-inset-bottom));width:150px;height:14px;border-radius:8px;background:rgba(10,14,40,.55);border:1px solid rgba(255,255,255,.35)"><div style="position:absolute;top:-4px;bottom:-4px;left:73px;width:3px;background:#ffd678"></div><div id="hL" style="position:absolute;top:1px;width:12px;height:12px;border-radius:50%;background:#ff4dd8;left:69px"></div></div>
   <div id="hM" style="position:absolute;left:0;right:0;top:30%;text-align:center;font:800 30px 'Rozha One',serif;color:#ffd678;text-shadow:0 3px 14px #000;opacity:0;transition:opacity .4s"></div>
   <div id="hH" style="position:absolute;left:0;right:0;bottom:calc(100px + env(safe-area-inset-bottom));text-align:center;font-weight:800;font-size:17px;text-shadow:0 2px 8px #000">👆 ↔ ↕</div>`;
  const q=id=>hd.querySelector('#'+id);let msgT=0;const msg=(s,ms=1600)=>{const m=q('hM');m.textContent=s;m.style.opacity=1;msgT=ms/1000};
  /* fire for crashes */
  const fire=[];function boom(){for(let i=0;i<40;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshBasicMaterial({color:i%3?0xff7a1a:0xffd24a,transparent:true,opacity:.9}));s.position.copy(P.position);s.userData.v=new THREE.Vector3((rnd()-.5)*30,rnd()*25,(rnd()-.2)*30);S.add(s);fire.push(s)}}
  let raf=0,last=performance.now(),done=false,shake=0,endT=0,result=null;
  const cpos=new THREE.Vector3(st.x,st.y+12,st.z-40),look=new THREE.Vector3();
  function finish(r){if(result)return;result=r;endT=r.ok?2.6:1.8}
  function frame(now){raf=requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;st.t+=dt;
    const kx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),ky=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
    let cx=kx||ix,cy=ky||iy;if(!down&&!kx&&!ky){ix*=.9;iy*=.9}
    if(st.mode==='fly'){
      gustT-=dt;if(gustT<0){gust=(rnd()-.5)*(cfg.wind?6:2);gustT=1+rnd()*2}
      const tvx=cx*16+wind+gust*.5,tvy=-3.8-cy*5;st.vx+=(tvx-st.vx)*Math.min(1,dt*1.6);st.vy+=(tvy-st.vy)*Math.min(1,dt*1.8);
      st.v=Math.max(66,74-Math.max(0,st.z+600)/200);
      st.x+=st.vx*dt;st.y+=st.vy*dt;st.z+=st.v*dt;
      const ideal=(AIM-st.z)*Math.tan(3*Math.PI/180);if(st.z<0){st.track+=Math.max(0,1-(Math.abs(st.y-ideal)/40+Math.abs(st.x)/90));st.trackN++}
      if(!st.gear&&st.y<90){st.gear=true;gear.visible=true;msg('⚙️ ↓')}
      P.position.set(st.x,st.y+3.7,st.z);P.rotation.set(-st.vy*.02+.04,0,-(st.vx-wind)*.035);
      if(st.y<=0){const vs=-st.vy,on=st.z>=0&&st.z<=RL&&Math.abs(st.x)<RW/2-1.5;st.y=0;
        if(!on){st.mode='crash';boom();shake=1.2;msg('💥');finish({ok:false,reason:'offRwy',vs})}
        else if(vs>5.6||!st.gear){st.mode='crash';boom();shake=1.2;msg('💥');finish({ok:false,reason:'crashed',vs})}
        else{st.mode='roll';shake=Math.min(.6,vs*.12);st.tdX=st.x;st.tdZ=st.z;st.vs=vs;msg(vs<1.8?'🧈 Butter!':'✅',2000);finish({ok:true,vs})}}
      if(st.z>RL+50||st.y>380){st.mode='crash';msg('↗️');finish({ok:false,reason:'missed'})}
    }else if(st.mode==='roll'){st.v=Math.max(0,st.v-22*dt);st.z+=st.v*dt;st.x+=(0-st.x)*dt*.3;P.position.set(st.x,3.7,st.z);P.rotation.set(0,0,0)}
    else{st.z+=st.v*dt*.15;for(const f of fire){f.userData.v.y-=20*dt;f.position.addScaledVector(f.userData.v,dt);if(f.position.y<0){f.position.y=0;f.userData.v.multiplyScalar(.4)}f.material.opacity=Math.max(0,f.material.opacity-dt*.35);f.scale.multiplyScalar(1+dt*.8)}}
    /* lights that react */
    const ang=Math.atan2(st.y+3,AIM-st.z)*180/Math.PI;[2.5,2.83,3.17,3.5].forEach((a,i)=>papi[3-i].color.setHex(ang>a?0xffffff:0xff2a2a));
    const k=Math.floor((now/60)%30);rabbit.geometry.attributes.position.setXYZ(0,0,2,-900+k*30);rabbit.geometry.attributes.position.needsUpdate=true;
    if(night&&PB.userData.land)PB.userData.land.intensity=st.gear?60:0;
    /* camera behind the plane */
    const want=new THREE.Vector3(st.x*.92-st.vx*.25,(st.mode==='fly'?st.y:0)+9.5,st.z-35);cpos.lerp(want,Math.min(1,dt*3));
    look.set(st.x,(st.mode==='fly'?st.y:0)+2,st.z+60);cam.position.copy(cpos);if(shake>0){shake-=dt;cam.position.x+=(rnd()-.5)*shake*3;cam.position.y+=(rnd()-.5)*shake*3}
    cam.lookAt(look);camL.position.set(cam.position.x,cam.position.y+6,cam.position.z+8);V.follow(st.x,0,st.z);
    /* HUD */
    q('hA').textContent='↕ '+Math.max(0,Math.round(st.y))+' m';q('hS').textContent='⚡ '+Math.round(st.v*1.94)+' kt';q('hD').textContent=st.z<0?'📍 '+(-st.z/1000).toFixed(1)+' km':'🛬';
    q('hW').textContent=wind?((wind>0?'💨→ ':'💨← ')+Math.abs(Math.round((wind+gust*.5)*1.94))+' kt'):'💨 0';
    const ideal=(AIM-st.z)*Math.tan(3*Math.PI/180),err=Math.max(-1,Math.min(1,(st.y-ideal)/40));q('hG').style.top=(54+err*50)+'px';
    q('hL').style.left=(69+Math.max(-1,Math.min(1,st.x/60))*66)+'px';
    if(st.t>4)q('hH').style.opacity=0;
    if(msgT>0){msgT-=dt;if(msgT<=0)q('hM').style.opacity=0}
    V.render();
    if(result&&!done){endT-=dt;if(endT<=0){done=true;report()}}
  }
  function report(){const ms=Math.round(st.t*1000),r=result;
    if(r.ok){const pA=Math.round(300*Math.max(0,1-Math.abs(st.tdX)/20)),pS=Math.round(300*Math.max(0,Math.min(1,(5.6-st.vs)/4))),pZ=Math.round(250*Math.max(0,Math.min(1,1-Math.max(0,Math.abs(st.tdZ-AIM)-100)/400)));
      const rule=cfg.rule==='soft'?st.vs<1.8:cfg.rule==='zone'?Math.abs(st.tdZ-AIM)<120:Math.abs(st.tdX)<4;const pR=rule?150:0;
      end({ok:true,score:pA+pS+pZ+pR,reason:'landed',parts:[['pAlign',pA],['pSoft',pS],['pZone',pZ],['pRule',pR]],ms,rule})}
    else{const pP=Math.round(250*(st.trackN?st.track/st.trackN:0));end({ok:false,score:pP,reason:r.reason,parts:[['pPath',pP]],ms,rule:false})}}
  raf=requestAnimationFrame(frame);
  return {stop(){cancelAnimationFrame(raf);canvas.removeEventListener('pointerdown',pd);removeEventListener('pointermove',pm);removeEventListener('pointerup',pu);removeEventListener('keydown',kd);removeEventListener('keyup',ku);hd.remove();V.dispose()}};
}
