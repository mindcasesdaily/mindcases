// 🚓 Police Chase — 3D. Slide a finger left/right to steer, dodge traffic, grab ⚡, catch the thief's car.
import {THREE,view,stars,building,car,hud,pill,mat} from './g3d.js';
export default function start({canvas,cfg,rnd,end}){
  const night=!!cfg.night,rain=!!cfg.rain,V=view(canvas,{night,dusk:!night&&rnd()<.4,fog:false,far:900,near:110,fogEnd:400,fov:64}),{S,cam}=V;
  if(night)stars(S,400);
  if(night){V.hemi.intensity=.42;V.sun.intensity=.5}
  const TLIM=150,HP=3,WRECK=5,G0=140,LANES=[-5.25,-1.75,1.75,5.25],RW=14;
  /* road */
  const rc=document.createElement('canvas');rc.width=256;rc.height=512;{const g=rc.getContext('2d');g.fillStyle=rain?'#1d1f23':'#2c2e33';g.fillRect(0,0,256,512);
    for(let i=0;i<1800;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.06})`;g.fillRect(Math.random()*256,Math.random()*512,2,2)}
    g.fillStyle='#e8e8e8';g.fillRect(6,0,5,512);g.fillRect(245,0,5,512);g.fillStyle='#f2c230';g.fillRect(124,0,4,512);g.fillRect(130,0,4,512);g.fillStyle='#e8e8e8';for(const x of [62,190])for(let y=0;y<512;y+=128)g.fillRect(x,y,4,64)}
  const rt=new THREE.CanvasTexture(rc);rt.wrapS=rt.wrapT=THREE.RepeatWrapping;rt.repeat.set(1,4000/40);rt.colorSpace=THREE.SRGBColorSpace;rt.anisotropy=8;
  const road=new THREE.Mesh(new THREE.PlaneGeometry(RW,4000),new THREE.MeshStandardMaterial({map:rt,roughness:rain?.28:.9,metalness:rain?.35:0}));road.rotation.x=-Math.PI/2;road.position.z=-1950;road.receiveShadow=true;S.add(road);
  for(const s of [-1,1]){const sw=new THREE.Mesh(new THREE.BoxGeometry(5,.3,4000),mat(night?0x4a4a52:0x9a968c,{r:.95}));sw.position.set(s*(RW/2+2.5),.15,-1950);sw.receiveShadow=true;S.add(sw)}
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(400,4000),mat(night?0x14181a:0x6a7a52,{r:1}));gr.rotation.x=-Math.PI/2;gr.position.set(0,-.02,-1950);S.add(gr);
  /* buildings + streetlights that recycle as we drive */
  const blds=[],poles=[];
  for(const s of [-1,1])for(let i=0;i<22;i++){const w=10+rnd()*10,d=12+rnd()*14,h=12+rnd()*(rnd()<.25?50:24);const b=building(w,d,h,night,(i+(s>0?3:0))%6);b.position.set(s*(RW/2+6+w/2+rnd()*3),0,-i*26);S.add(b);blds.push(b)}
  const lampM=new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffe7a0,emissiveIntensity:night?2.5:.3});
  const poolT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,220,150,.55)');r.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
  for(const s of [-1,1])for(let i=0;i<12;i++){const p=new THREE.Group();const post=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,7,6),mat(0x3a3d44,{m:.5}));post.position.y=3.5;const arm=new THREE.Mesh(new THREE.BoxGeometry(2.2,.12,.12),mat(0x3a3d44));arm.position.set(-s*1.1,7,0);const lamp=new THREE.Mesh(new THREE.BoxGeometry(.8,.18,.4),lampM);lamp.position.set(-s*2,6.9,0);p.add(post,arm,lamp);
    if(night){const pool=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:poolT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));pool.rotation.x=-Math.PI/2;pool.position.set(-s*2.5,.06,0);p.add(pool)}
    p.position.set(s*(RW/2+1),0,-i*48-(s>0?24:0));S.add(p);poles.push(p)}
  /* cars */
  const me=car('police',0xf4f4f4);S.add(me);const top=new THREE.PointLight(0xe6ecff,night?45:0,14,1.8);S.add(top);
  const thief=car('thief',0x0d0d10);S.add(thief);const beacon=new THREE.Group();{const c=document.createElement('canvas');c.width=256;c.height=128;const q=c.getContext('2d');q.fillStyle='rgba(180,0,20,.92)';q.beginPath();q.roundRect(8,14,240,100,30);q.fill();q.strokeStyle='#fff';q.lineWidth=6;q.stroke();q.fillStyle='#fff';q.font='bold 50px sans-serif';q.textAlign='center';q.textBaseline='middle';q.fillText('🦹 CHOR',128,66);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,fog:false,sizeAttenuation:false}));sp.scale.set(.15,.075,1);sp.position.y=4.3;beacon.add(sp);const ar=new THREE.Mesh(new THREE.ConeGeometry(.55,1.1,4),new THREE.MeshBasicMaterial({color:0xff2030,fog:false}));ar.rotation.x=Math.PI;ar.position.y=2.75;beacon.add(ar);beacon.userData.ar=ar}S.add(beacon);const hz=new THREE.PointLight(0xff2030,night?260:90,14,1.5);S.add(hz);
  const hl=new THREE.SpotLight(0xfff4d6,night?260:0,70,.42,.6,1.6);hl.position.set(0,1.2,-2);hl.target.position.set(0,0,-30);me.add(hl,hl.target);
  const KINDS=['sedan','sedan','taxi','auto','sedan','bus','sedan'],COLS=[0x2f6fd0,0x3a8a4a,0xd9d9d9,0x8a8f99,0x8a5a2a,0x6a3fa0,0x2a9ab0,0xf2f2f2];
  const traffic=[];const nTraffic=cfg.traffic>=2?21:cfg.traffic>=1?18:15;
  function spawnCar(z){const k=KINDS[(rnd()*KINDS.length)|0],c=car(k,k==='taxi'?0xf2c230:k==='bus'?0xc0392b:COLS[(rnd()*COLS.length)|0]);c.userData.lane=(rnd()*4)|0;c.position.set(LANES[c.userData.lane],0,z);c.userData.v=(k==='bus'||k==='auto')?10+rnd()*5:13+rnd()*9;c.rotation.y=0;S.add(c);traffic.push(c);return c}
  for(let i=0;i<nTraffic;i++)spawnCar(-50-i*(380/nTraffic)-rnd()*10);
  const bolts=[];const boltT=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');const gr=g.createRadialGradient(128,128,40,128,128,128);gr.addColorStop(0,'rgba(60,200,255,.95)');gr.addColorStop(.62,'rgba(20,110,255,.9)');gr.addColorStop(1,'rgba(20,110,255,0)');g.fillStyle=gr;g.fillRect(0,0,256,256);
    g.fillStyle='#0b1a4a';g.beginPath();g.arc(128,128,74,0,Math.PI*2);g.fill();g.lineWidth=10;g.strokeStyle='#9ff0ff';g.stroke();g.font='bold 104px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('⚡',128,134);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
  const boltM=new THREE.SpriteMaterial({map:boltT,transparent:true,depthWrite:false});
  function spawnBolt(z){const b=new THREE.Sprite(boltM);b.scale.set(2.6,2.6,1);b.position.set(LANES[(rnd()*4)|0],1.6,z);S.add(b);bolts.push(b)}
  for(let i=0;i<3;i++)spawnBolt(-130-i*130);
  /* rain */
  let drops=null;if(rain){const n=1400,p=new Float32Array(n*6);for(let i=0;i<n;i++){const x=(rnd()-.5)*60,y=rnd()*30,z=-rnd()*80;p.set([x,y,z,x+.05,y-.9,z+.2],i*6)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));drops=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xaabbdd,transparent:true,opacity:.45}));S.add(drops)}
  /* state */
  const st={thr:.85,t:0,x:LANES[1],z:0,v:24,boost:0,hits:0,nitro:0,cool:0,gap:G0,minGap:G0,tx:LANES[2],tlane:2,tz:-G0,tv:34,tturn:2,hp:HP,dash:0,over:null};
  thief.position.set(LANES[2],0,-G0);
  /* input */
  let fx=null;const keys={};
  let dn=null;const pm=e=>{if(!dn||e.pointerId!==dn.id)return;const r=canvas.getBoundingClientRect();const ddx=e.clientX-dn.x,ddy=e.clientY-dn.y;fx=dn.cx+ddx/r.width*RW*.95;if(Math.abs(ddy)>Math.abs(ddx)*1.3&&Math.abs(ddy)>18)st.thr=Math.max(0,Math.min(1,dn.thr-(ddy-Math.sign(ddy)*18)/r.height*1.5))};
  const pd=e=>{dn={id:e.pointerId,x:e.clientX,y:e.clientY,cx:st.x,thr:st.thr};fx=st.x;try{canvas.setPointerCapture(e.pointerId)}catch(_){}},pu=e=>{if(dn&&e.pointerId===dn.id){dn=null;fx=null}};const kd=e=>{keys[e.key]=1},ku=e=>{keys[e.key]=0};
  canvas.addEventListener('pointerdown',pd);addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('pointercancel',pu);addEventListener('keydown',kd);addEventListener('keyup',ku);
  /* HUD */
  const hd=hud(canvas);hd.innerHTML=`<div style="position:absolute;top:calc(10px + env(safe-area-inset-top));left:10px;right:10px;display:flex;gap:8px;align-items:center">
    <span id="cT" style="${pill}">⏱ 150</span><div style="flex:1;position:relative;height:14px;border-radius:8px;background:rgba(10,14,40,.6);border:1px solid rgba(255,255,255,.3)"><div id="cB" style="position:absolute;left:0;top:0;bottom:0;border-radius:8px;background:linear-gradient(90deg,#4fe08a,#ffd678)"></div><span id="cG" style="position:absolute;left:50%;top:-20px;transform:translateX(-50%);font-weight:800;font-size:13px;text-shadow:0 2px 6px #000"></span></div>
    <span id="cV" style="${pill}">0 km/h</span><span id="cH" style="${pill}">❌ 0</span><span id="cN" style="${pill}">⚡ 0</span><span id="cP" style="${pill}">🦹 ❤❤❤</span></div>
    <div id="cM" style="position:absolute;left:0;right:0;top:28%;text-align:center;font:800 34px 'Rozha One',serif;color:#ffd678;text-shadow:0 3px 14px #000;opacity:0;transition:opacity .3s"></div>
    <div style="position:absolute;right:12px;top:30%;width:16px;height:34%;border-radius:9px;background:rgba(10,14,40,.6);border:1px solid rgba(255,255,255,.35);overflow:hidden"><div id="cPd" style="position:absolute;left:0;right:0;bottom:0;background:linear-gradient(0deg,#4fe08a,#ffd678,#ff5a3a)"></div></div><div style="position:absolute;right:6px;top:calc(30% - 22px);font-size:16px">⏫</div><div id="cS" style="position:absolute;left:0;right:0;bottom:calc(90px + env(safe-area-inset-bottom));text-align:center;font-weight:800;font-size:17px;text-shadow:0 2px 8px #000">👆 ⟷ steer · ⬆ fast · ⬇ slow</div>`;
  const q=id=>hd.querySelector('#'+id);let mT=0;const msg=(s,ms=900)=>{q('cM').textContent=s;q('cM').style.opacity=1;mT=ms/1000};
  let raf=0,last=performance.now(),shake=0,done=false,endT=0;const cp=new THREE.Vector3(0,5,10);
  function frame(now){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;
    if(!st.over){st.t+=dt;
      /* steering */
      const kx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);let tx=fx===null?st.x:fx;if(kx)tx=st.x+kx*6;tx=Math.max(-RW/2+1.1,Math.min(RW/2-1.1,tx));
      const steer=Math.max(-14*dt,Math.min(14*dt,(tx-st.x)*Math.min(1,dt*(rain?2.6:5))));st.x+=steer;me.rotation.y+=((-steer*.5/Math.max(dt,.001)*.05)-me.rotation.y)*Math.min(1,dt*8);
      /* speed: always pushing, harder as time goes */
      if(keys.ArrowUp)st.thr=Math.min(1,st.thr+dt*1.5);if(keys.ArrowDown)st.thr=Math.max(0,st.thr-dt*1.5);const vmax=(st.boost>0?62:14+st.thr*33)+st.t*.06;st.v+=(vmax-st.v)*dt*(st.boost>0?2.2:vmax<st.v?1.6:.6);st.boost=Math.max(0,st.boost-dt);st.cool=Math.max(0,st.cool-dt);
      st.z-=st.v*dt;
      /* thief weaves and dodges */
      st.dash=Math.max(0,st.dash-dt);st.tv=(st.dash>0?66:40+Math.min(st.t,150)*.07)+Math.sin(st.t*.7)*2+(HP-st.hp)*1;st.tz-=st.tv*dt;st.tturn-=dt;
      const blocked=traffic.some(c=>c.userData.lane===st.tlane&&c.position.z<st.tz&&st.tz-c.position.z<30);
      if(st.tturn<0||blocked){const opts=[0,1,2,3].filter(l=>Math.abs(l-st.tlane)===1&&!traffic.some(c=>c.userData.lane===l&&Math.abs(c.position.z-st.tz)<22));if(opts.length)st.tlane=opts[(rnd()*opts.length)|0];st.tturn=(1.4+rnd()*1.8)*(st.hp<HP?.7:1)}
      const ntx=st.tx+(LANES[st.tlane]-st.tx)*Math.min(1,dt*3);thief.rotation.y=-(ntx-st.tx)*1.2;st.tx=ntx;thief.position.set(st.tx,0,st.tz);
      /* traffic */
      for(const c of traffic){c.position.z-=c.userData.v*dt;if(c.userData.push){c.position.x+=c.userData.push*dt;c.userData.push*=.9;c.rotation.y+=c.userData.push*dt*.2}
        if(c.position.z>st.z+25){c.position.z=Math.min(st.z,st.tz)-420-rnd()*160;c.userData.lane=(rnd()*4)|0;c.position.x=LANES[c.userData.lane];c.rotation.y=0;c.userData.push=0}
        const len=c.userData.len||4.4;if(st.cool<=0&&Math.abs(c.position.z-st.z)<len/2+2.1&&Math.abs(c.position.x-st.x)<1.85){st.hits++;st.cool=1;st.v*=.45;shake=.5;c.userData.push=(c.position.x>st.x?1:-1)*6;msg('💥 -'+Math.round(st.v),700);navigator.vibrate?.(120)}}
      for(const b of bolts){b.rotation.y+=dt*3;b.position.y=1.3+Math.sin(now/200+b.position.z)*.2;if(b.position.z>st.z+20){b.position.z=st.z-420-rnd()*220;b.position.x=LANES[(rnd()*4)|0];b.visible=true}
        if(b.visible&&Math.abs(b.position.z-st.z)<2.6&&Math.abs(b.position.x-st.x)<1.7){b.visible=false;st.nitro++;st.boost=2.2;msg('⚡ BOOST',700)}}
      /* recycle scenery */
      for(const b of blds)if(b.position.z>st.z+30)b.position.z-=22*26;
      for(const p of poles)if(p.position.z>st.z+30)p.position.z-=12*48;
      rt.offset.y=0;
      /* chase result */
      st.gap=st.z-st.tz;st.minGap=Math.min(st.minGap,st.gap);
      if(st.gap<5.5&&st.dash<=0){st.hp--;shake=.6;navigator.vibrate?.([80,40,80]);if(st.hp<=0){st.over='caught';msg('🚔 ✋',2000);endT=2.2}else{st.dash=2.4;st.v*=.7;msg('💥 '+(HP-st.hp)+' / '+HP,900)}}
      else if(st.hits>=WRECK){st.over='escaped';msg('🚑 💨',2000);endT=2}
      else if(st.t>=TLIM||st.gap>380){st.over='escaped';msg('💨',2000);endT=2}
    }else{st.v*=.96;st.tv*=st.over==='caught'?.9:1;st.z-=st.v*dt;st.tz-=st.tv*dt;thief.position.z=st.tz;if(st.over==='caught'&&st.z-st.tz<6)st.z=st.tz+6}
    me.position.set(st.x,0,st.z);beacon.position.set(st.tx,0,st.tz);beacon.userData.ar.position.y=2.75+Math.sin(now/180)*.25;hz.position.set(st.tx,2,st.tz+1);hz.intensity=(Math.floor(now/250)%2?1:.25)*(night?260:90);top.position.set(st.x,7,st.z-3);
    if(me.userData.siren){const on=Math.floor(now/180)%2;me.userData.siren[0].emissiveIntensity=on?3:.2;me.userData.siren[1].emissiveIntensity=on?.2:3}
    if(drops){drops.position.set(st.x,0,st.z-20);const a=drops.geometry.attributes.position.array;for(let i=0;i<a.length;i+=6){a[i+1]-=dt*28;a[i+4]-=dt*28;if(a[i+4]<0){const y=30;a[i+1]=y;a[i+4]=y-.9}}drops.geometry.attributes.position.needsUpdate=true}
    /* camera */
    const sp=st.v/56;cam.fov=62+sp*14;cam.updateProjectionMatrix();
    cp.lerp(new THREE.Vector3(st.x*.75,5.6+sp*.6,st.z+11-sp*1.5),Math.min(1,dt*5));cam.position.copy(cp);if(shake>0){shake-=dt;cam.position.x+=(rnd()-.5)*shake;cam.position.y+=(rnd()-.5)*shake}
    cam.lookAt(st.x*.85,1.4,st.z-22);V.follow(st.x,0,st.z-10);
    /* HUD */
    q('cT').textContent='⏱ '+Math.max(0,Math.ceil(TLIM-st.t));q('cB').style.width=Math.max(0,Math.min(100,(1-st.gap/G0)*100))+'%';q('cG').textContent='🚗 '+Math.max(0,Math.round(st.gap))+' m';
    q('cH').textContent='❌ '+st.hits;q('cV').textContent=Math.round(st.v*3.6)+' km/h';q('cPd').style.height=(st.thr*100)+'%';q('cN').textContent='⚡ '+st.nitro;q('cP').textContent='🦹 '+'❤'.repeat(Math.max(0,st.hp))+'♡'.repeat(HP-Math.max(0,st.hp));q('cH').textContent='❌ '+st.hits+'/'+WRECK;if(st.t>3)q('cS').style.opacity=0;if(mT>0){mT-=dt;if(mT<=0)q('cM').style.opacity=0}
    V.render();
    if(st.over&&!done){endT-=dt;if(endT<=0){done=true;report()}}
  }
  function report(){const ms=Math.round(st.t*1000);
    if(st.over==='caught'){const pC=400,pT=Math.round(300*Math.max(0,Math.min(1,(TLIM-st.t)/100))),pK=Math.max(0,200-60*st.hits);
      const rule=cfg.rule==='fast'?st.t<90:cfg.rule==='nitro'?st.nitro>=3:st.hits===0;const pR=rule?100:0;
      end({ok:true,score:pC+pT+pK+pR,reason:'caught',parts:[['pCatch',pC],['pTime',pT],['pClean',pK],['pRule',pR]],ms,rule})}
    else{const pD=Math.round(150*Math.max(0,Math.min(1,(G0-st.minGap)/G0)))+100*(HP-Math.max(0,st.hp)),pK=Math.max(0,100-20*st.hits);end({ok:false,score:pD+pK,reason:'escaped',parts:[['pDist',pD],['pClean',pK]],ms,rule:false})}}
  raf=requestAnimationFrame(frame);
  return {stop(){cancelAnimationFrame(raf);canvas.removeEventListener('pointerdown',pd);removeEventListener('pointermove',pm);removeEventListener('pointerup',pu);removeEventListener('pointercancel',pu);removeEventListener('keydown',kd);removeEventListener('keyup',ku);hd.remove();V.dispose()}};
}
