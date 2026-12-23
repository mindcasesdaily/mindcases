// 🚁 Drone Tail — 3D. Drag to fly the drone, keep the suspect inside the green ring, snap 📸 when he meets someone.
import {THREE,view,stars,building,car,person,hud,pill,mat} from './g3d.js';
export default function start({canvas,cfg,rnd,end}){
  const night=!!cfg.night,V=view(canvas,{night,dusk:!night&&rnd()<.4,fog:!!cfg.fog,fogFar:170,far:900,near:260,fov:55}),{S,cam}=V;
  if(night)stars(S,400);
  const B=60,ST=16,CELL=B+ST,N=7,DUR=50,NEAR=14,FAR=38,ALT=24;
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),mat(night?0x23252b:0x55585e,{r:.95}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;S.add(ground);
  const lineM=mat(0xd8d2b0,{r:.9});
  /* blocks: pavement + buildings + parks */
  const half=(N*CELL)/2;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const cx=-half+ST/2+i*CELL+B/2,cz=-half+ST/2+j*CELL+B/2;
    const pv=new THREE.Mesh(new THREE.BoxGeometry(B,.4,B),mat(night?0x3d3f46:0x9c978c,{r:.95}));pv.position.set(cx,.2,cz);pv.receiveShadow=true;S.add(pv);
    if(rnd()<.16){const pk=new THREE.Mesh(new THREE.BoxGeometry(B-6,.5,B-6),mat(night?0x1d3a22:0x4f8a3a,{r:1}));pk.position.set(cx,.3,cz);S.add(pk);
      for(let k=0;k<6;k++){const tr=new THREE.Mesh(new THREE.ConeGeometry(2.6,7,7),mat(night?0x1f4a2a:0x2f7a3a,{flat:true}));tr.position.set(cx+(rnd()-.5)*(B-14),4,cz+(rnd()-.5)*(B-14));tr.castShadow=true;S.add(tr)}continue}
    const n=rnd()<.5?1:2;for(let k=0;k<n;k++){const w=n===1?B-12:B/2-8,d=B-14,h=7+rnd()*(rnd()<.2?26:14);const b=building(w,d,h,night,(i*N+j+k)%6);b.position.set(n===1?cx:cx+(k?1:-1)*(B/4),0,cz);S.add(b)}}
  for(let k=0;k<=N;k++){const p=-half+k*CELL;for(let m=0;m<N*6;m++){const a=new THREE.Mesh(new THREE.BoxGeometry(.4,.05,4),lineM);a.position.set(p,.03,-half+m*CELL/6+5);S.add(a);const b=new THREE.Mesh(new THREE.BoxGeometry(4,.05,.4),lineM);b.position.set(-half+m*CELL/6+5,.03,p);S.add(b)}}
  /* a few parked/moving cars for life */
  const cars=[];for(let i=0;i<14;i++){const c=car(['sedan','taxi','auto'][i%3],[0x2f6fd0,0xf2c230,0x1f7a3a,0xc0392b,0xdddddd][i%5]);const vert=i%2===0;const k=1+((rnd()*(N-1))|0);c.userData.vert=vert;c.userData.k=k;c.userData.p=(rnd()-.5)*N*CELL;c.userData.v=(rnd()<.5?-1:1)*(8+rnd()*6);S.add(c);cars.push(c)}
  /* suspect walks street to street */
  const sus=person(0x7a1f2a,0x1a1a1a);sus.scale.setScalar(2.8);S.add(sus);
  const mark=new THREE.Mesh(new THREE.ConeGeometry(1.2,2.4,4),new THREE.MeshStandardMaterial({color:0xff3b3b,emissive:0xff2020,emissiveIntensity:1.2}));mark.rotation.x=Math.PI;S.add(mark);
  const ring=new THREE.Mesh(new THREE.RingGeometry(NEAR,FAR,56),new THREE.MeshBasicMaterial({color:0x4fe08a,transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.5;S.add(ring);
  const ringE=new THREE.Mesh(new THREE.RingGeometry(FAR-.6,FAR,56),new THREE.MeshBasicMaterial({color:0x4fe08a,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide}));ringE.rotation.x=-Math.PI/2;ringE.position.y=.55;S.add(ringE);
  const contact=person(0x2a4a7a,0);contact.scale.setScalar(2.8);contact.visible=false;S.add(contact);
  const node=(i,j)=>new THREE.Vector2(-half+i*CELL,-half+j*CELL);
  const st={t:0,gi:3,gj:3,ti:3,tj:4,sp:3.4,pause:0,look:0,lookWarn:0,nextLook:5+rnd()*3,spot:0,lost:0,green:0,photos:0,meet:[12+rnd()*3,26+rnd()*3,39+rnd()*3],meetOn:-1,shot:false,over:null,maxLost:0};
  const pos=node(3,3);sus.position.set(pos.x,0,pos.y);
  function nextTarget(){const o=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>{const i=st.gi+a,j=st.gj+b;return i>=1&&i<N&&j>=1&&j<N&&!(i===st.pi&&j===st.pj)});const [a,b]=o[(rnd()*o.length)|0];st.pi=st.gi;st.pj=st.gj;st.ti=st.gi+a;st.tj=st.gj+b}
  nextTarget();
  /* drone */
  const drone=new THREE.Group();{const body=new THREE.Mesh(new THREE.BoxGeometry(1.6,.5,1.6),mat(0x2a2d35,{m:.5,r:.4}));drone.add(body);const cam0=new THREE.Mesh(new THREE.SphereGeometry(.35,10,8),mat(0x111111,{m:.8,r:.2}));cam0.position.set(0,-.35,-.5);drone.add(cam0);
    for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]){const arm=new THREE.Mesh(new THREE.BoxGeometry(.2,.15,1.6),mat(0x3a3d44));arm.position.set(x*.6,0,z*.6);arm.rotation.y=Math.atan2(x,z);drone.add(arm);
      const rot=new THREE.Mesh(new THREE.CylinderGeometry(.75,.75,.04,14),new THREE.MeshBasicMaterial({color:0xcfd6e0,transparent:true,opacity:.35}));rot.position.set(x*1.15,.3,z*1.15);drone.add(rot);
      const led=new THREE.Mesh(new THREE.SphereGeometry(.12,6,6),new THREE.MeshBasicMaterial({color:z<0?0x30ff60:0xff3030}));led.position.set(x*1.15,-.1,z*1.15);drone.add(led)}}
  drone.scale.setScalar(1.6);S.add(drone);
  const dsh=new THREE.Mesh(new THREE.CircleGeometry(2.4,20),new THREE.MeshBasicMaterial({color:0x4fe08a,transparent:true,opacity:.55,depthWrite:false}));dsh.rotation.x=-Math.PI/2;dsh.position.y=.6;S.add(dsh);
  const dr={x:pos.x,z:pos.y+26,vx:0,vz:0};
  const wind=Array.isArray(cfg.wind)?[cfg.wind[0]/12,cfg.wind[1]/12]:[0,0];
  /* input: virtual joystick */
  let down=null,jx=0,jz=0;const keys={};
  const pd=e=>{if(e.target.id==='dPh')return;down={x:e.clientX,y:e.clientY}},pm=e=>{if(!down)return;const s=Math.min(canvas.clientWidth,canvas.clientHeight)*.18;jx=Math.max(-1,Math.min(1,(e.clientX-down.x)/s));jz=Math.max(-1,Math.min(1,(e.clientY-down.y)/s))},pu=()=>{down=null;jx=jz=0};
  const kd=e=>{keys[e.key]=1;if(e.key===' ')photo()},ku=e=>{keys[e.key]=0};
  canvas.addEventListener('pointerdown',pd);addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('keydown',kd);addEventListener('keyup',ku);
  /* HUD */
  const hd=hud(canvas);hd.innerHTML=`<div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;display:flex;gap:8px;align-items:center">
   <span id="dT" style="${pill}">⏱ 50</span><div style="flex:1"><div style="height:9px;border-radius:6px;background:rgba(10,14,40,.6);margin-bottom:4px;position:relative"><div id="dSp" style="position:absolute;inset:0 auto 0 0;border-radius:6px;background:#ff4d4d;width:0"></div><span style="position:absolute;left:-2px;top:-5px;font-size:12px">👀</span></div>
   <div style="height:9px;border-radius:6px;background:rgba(10,14,40,.6);position:relative"><div id="dLo" style="position:absolute;inset:0 auto 0 0;border-radius:6px;background:#ffb43a;width:0"></div><span style="position:absolute;left:-2px;top:-5px;font-size:12px">❓</span></div></div>
   <span id="dP" style="${pill}">📷 0/3</span></div>
   <div id="dM" style="position:absolute;left:0;right:0;top:26%;text-align:center;font:800 32px 'Rozha One',serif;color:#ffd678;text-shadow:0 3px 14px #000;opacity:0;transition:opacity .3s"></div>
   <div id="dS" style="position:absolute;left:0;right:0;bottom:calc(150px + env(safe-area-inset-bottom));text-align:center;font-weight:800;font-size:17px;text-shadow:0 2px 8px #000">👆 ✥</div>
   <button id="dPh" style="pointer-events:auto;position:absolute;right:18px;bottom:calc(70px + env(safe-area-inset-bottom));width:74px;height:74px;border-radius:50%;border:3px solid #fff;background:rgba(10,14,40,.6);font-size:30px;opacity:.45">📸</button>`;
  const q=id=>hd.querySelector('#'+id);let mT=0;const msg=(s,ms=900)=>{q('dM').textContent=s;q('dM').style.opacity=1;mT=ms/1000};
  const flash=document.createElement('div');flash.style.cssText='position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .25s;pointer-events:none';hd.appendChild(flash);
  function photo(){if(st.over)return;flash.style.opacity=.85;setTimeout(()=>flash.style.opacity=0,90);const d=Math.hypot(dr.x-sus.position.x,dr.z-sus.position.z);
    if(st.meetOn>=0&&!st.shot&&d<=FAR+4){st.shot=true;st.photos++;msg('📸 ✅',900)}else msg('📸 ✖',600)}
  q('dPh').addEventListener('click',photo);
  let raf=0,last=performance.now(),done=false,endT=0;const cp=new THREE.Vector3(dr.x,96,dr.z+38);
  function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
    if(!st.over){st.t+=dt;
      /* suspect */
      if(st.meetOn<0){for(let k=0;k<3;k++)if(st.meet[k]&&st.t>st.meet[k]){st.meetOn=k;st.meet[k]=0;st.pause=3.6;st.shot=false;contact.visible=true;contact.position.set(sus.position.x+3.2,0,sus.position.z+1);contact.lookAt(sus.position);msg('🤝 📸!',1200);break}}
      if(st.pause>0){st.pause-=dt;sus.userData.run(0,0);if(st.pause<=0){st.meetOn=-1;contact.visible=false}}
      else{const tg=node(st.ti,st.tj),dx=tg.x-sus.position.x,dz=tg.y-sus.position.z,dd=Math.hypot(dx,dz);const sp=st.look>0?0:st.sp;
        if(dd<.3){st.gi=st.ti;st.gj=st.tj;nextTarget()}else{sus.position.x+=dx/dd*Math.min(dd,sp*dt);sus.position.z+=dz/dd*Math.min(dd,sp*dt);if(st.look<=0)sus.rotation.y=Math.atan2(dx,dz)}
        sus.userData.run(st.t*7,sp?1:0)}
      /* look back */
      st.nextLook-=dt;if(st.nextLook<0&&st.look<=0&&st.lookWarn<=0){st.lookWarn=.9;msg('👀 !',900)}
      if(st.lookWarn>0){st.lookWarn-=dt;if(st.lookWarn<=0){st.look=1.6;st.nextLook=5+rnd()*4}}
      if(st.look>0){st.look-=dt;sus.rotation.y=Math.atan2(dr.x-sus.position.x,dr.z-sus.position.z)}
      /* drone flight */
      const kx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),kz=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);const ax=kx||jx,az=kz||jz;
      dr.vx+=(ax*15+wind[0]-dr.vx)*Math.min(1,dt*2.2);dr.vz+=(az*15+wind[1]-dr.vz)*Math.min(1,dt*2.2);dr.x+=dr.vx*dt;dr.z+=dr.vz*dt;
      dr.x=Math.max(-half,Math.min(half,dr.x));dr.z=Math.max(-half,Math.min(half,dr.z));
      const d=Math.hypot(dr.x-sus.position.x,dr.z-sus.position.z),inG=d>=NEAR&&d<=FAR;
      if(inG)st.green+=dt;
      if(d<NEAR&&st.look>0){st.spot=Math.min(1,st.spot+dt*.9)}else if(d<NEAR*.6){st.spot=Math.min(1,st.spot+dt*.25)}else st.spot=Math.max(0,st.spot-dt*.12);
      if(d>FAR)st.lost=Math.min(1,st.lost+dt*(d>FAR*1.6?.45:.22));else st.lost=Math.max(0,st.lost-dt*.15);st.maxLost=Math.max(st.maxLost,st.lost);
      dsh.material.color.setHex(inG?0x4fe08a:d<NEAR?0xff4d4d:0xffb43a);ringE.material.color.setHex(inG?0x4fe08a:0xffb43a);
      if(st.spot>=1){st.over='spotted';msg('👀 ✖',2000);endT=1.8}else if(st.lost>=1){st.over='lost';msg('❓',2000);endT=1.8}else if(st.t>=DUR){st.over='tailOk';msg('✅',1600);endT=1.6}
    }
    for(const c of cars){c.userData.p+=c.userData.v*dt;if(c.userData.p>half)c.userData.p=-half;if(c.userData.p<-half)c.userData.p=half;const lane=-half+c.userData.k*CELL+(c.userData.v>0?3:-3);
      if(c.userData.vert){c.position.set(lane,0,c.userData.p);c.rotation.y=c.userData.v>0?Math.PI:0}else{c.position.set(c.userData.p,0,lane);c.rotation.y=c.userData.v>0?-Math.PI/2:Math.PI/2}}
    drone.position.set(dr.x,ALT+Math.sin(now/300)*.4,dr.z);drone.rotation.set(dr.vz*.025,0,-dr.vx*.025);dsh.position.set(dr.x,.6,dr.z);
    drone.children.forEach((c,i)=>{if(c.geometry&&c.geometry.type==='CylinderGeometry')c.rotation.y+=dt*40});
    mark.position.set(sus.position.x,9+Math.sin(now/250)*.4,sus.position.z);ring.position.set(sus.position.x,.5,sus.position.z);ringE.position.set(sus.position.x,.55,sus.position.z);
    cp.lerp(new THREE.Vector3(dr.x,96,dr.z+38),Math.min(1,dt*3));cam.position.copy(cp);cam.lookAt(dr.x,0,dr.z-6);V.follow(dr.x,0,dr.z);
    q('dT').textContent='⏱ '+Math.max(0,Math.ceil(DUR-st.t));q('dSp').style.width=(st.spot*100)+'%';q('dLo').style.width=(st.lost*100)+'%';q('dP').textContent='📷 '+st.photos+'/3';
    q('dPh').style.opacity=st.meetOn>=0&&!st.shot?1:.45;q('dPh').style.borderColor=st.meetOn>=0&&!st.shot?'#ffd678':'#fff';
    if(st.t>3)q('dS').style.opacity=0;if(mT>0){mT-=dt;if(mT<=0)q('dM').style.opacity=0}
    V.render();
    if(st.over&&!done){endT-=dt;if(endT<=0){done=true;report()}}
  }
  function report(){const ms=Math.round(st.t*1000),gf=st.green/Math.max(1,st.t),pG=Math.round(450*Math.min(1,st.green/(DUR*.9))),pP=80*st.photos;
    if(st.over==='tailOk'){const rule=cfg.rule==='photos'?st.photos>=3:cfg.rule==='nolost'?st.maxLost<.5:gf>.8;const pR=rule?100:0,pT=210;
      end({ok:true,score:Math.min(1000,pG+pP+pT+pR),reason:'tailOk',parts:[['pGreen',pG],['pPhoto',pP],['pTail',pT],['pRule',pR]],ms,rule})}
    else end({ok:false,score:pG+pP,reason:st.over,parts:[['pGreen',pG],['pPhoto',pP]],ms,rule:false})}
  raf=requestAnimationFrame(frame);
  return {stop(){cancelAnimationFrame(raf);canvas.removeEventListener('pointerdown',pd);removeEventListener('pointermove',pm);removeEventListener('pointerup',pu);removeEventListener('keydown',kd);removeEventListener('keyup',ku);hd.remove();V.dispose()}};
}
