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
  const LG=(()=>{try{return JSON.parse(localStorage.getItem('mindcases_demo_v1')).lang||'en'}catch(e){return 'en'}})(),HI=LG==='hi'||LG==='mr',T=(e,h)=>HI?h:e;
  const P=new THREE.Group(),PB=plane(night?0x1f4fa8:0xc0392b);PB.rotation.y=Math.PI;P.add(PB);S.add(P);
  /* real airliner model (Airplane by Poly by Google, CC-BY); the simple plane stays if it can't load */
  (async()=>{try{const {GLTFLoader}=await import('../vendor/GLTFLoader.js');const gl=await new Promise((r,j)=>new GLTFLoader().load(new URL('../models/airliner.glb',import.meta.url).href,r,undefined,j));
    const m=gl.scene;m.scale.setScalar(.4);m.position.y=-3.7;m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.metalness=.25;o.material.roughness=.45}}});
    PB.children.forEach(c=>{if(c!==PB.userData.gear&&!c.isLight)c.visible=false});P.add(m);P.userData.model=m;
    if(night){for(const [x,z,c] of [[-17.6,-2,0xff2020],[17.6,-2,0x20ff40]]){const l=new THREE.Mesh(new THREE.SphereGeometry(.35,8,6),new THREE.MeshBasicMaterial({color:c}));l.position.set(x,.2,z);P.add(l)}}}catch(e){console.warn('airliner',e)}})();const camL=new THREE.PointLight(0xdfe6ff,night?900:300,140,1.5);S.add(camL);const gear=PB.userData.gear;gear.visible=false;
  if(night){PB.userData.land.intensity=0;}
  const st={x:(rnd()-.5)*140,y:0,z:-2500,vx:0,vy:-3.8,v:74,t:0,mode:'fly',gear:false,track:0,trackN:0,thr:.55,flap:0,brake:false,stall:0};
  st.y=(AIM-st.z)*Math.tan(3*Math.PI/180)+(rnd()-.5)*50;
  const wind=Array.isArray(cfg.wind)?cfg.wind[0]/10:cfg.wind?((rnd()-.5)*8):0;let gust=0,gustT=0;
  /* input: drag anywhere (relative to where the finger went down) */
  let ix=0,iy=0,down=null;const W=()=>canvas.clientWidth,H=()=>canvas.clientHeight;
  const pd=e=>{if(e.target!==canvas)return;down={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId)},pm=e=>{if(!down)return;ix=Math.max(-1,Math.min(1,(e.clientX-down.x)/(W()*.22)));iy=Math.max(-1,Math.min(1,(e.clientY-down.y)/(H()*.18)))},pu=()=>{down=null};
  const keys={};const kd=e=>{keys[e.key]=1;const k=e.key.toLowerCase();if(k==='g')ctl('gear');if(k==='f')ctl('flap');if(k===' '||k==='b')ctl('brake',1)},ku=e=>{keys[e.key]=0;if(e.key===' '||e.key.toLowerCase()==='b')ctl('brake',0)};
  canvas.addEventListener('pointerdown',pd);addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('keydown',kd);addEventListener('keyup',ku);
  /* HUD */
  const hd=hud(canvas);const G='background:rgba(8,12,30,.72);border:1px solid rgba(255,255,255,.28);border-radius:10px;padding:4px 7px;font-weight:800;line-height:1.15;text-align:center;min-width:58px';
  const LB='display:block;font-size:9.5px;font-weight:700;opacity:.8;letter-spacing:.3px';
  const BT='pointer-events:auto;border:0;border-radius:14px;padding:9px 0;width:66px;font:800 13px Mukta,system-ui,sans-serif;color:#fff;background:rgba(20,28,60,.85);box-shadow:0 2px 8px rgba(0,0,0,.5);border:1.5px solid rgba(255,255,255,.35)';
  hd.innerHTML='<div style="position:absolute;top:calc(8px + env(safe-area-inset-top));left:8px;right:8px;display:flex;gap:5px;justify-content:center;flex-wrap:wrap">'
   +'<div style="'+G+'"><span style="'+LB+'">'+T('SPEED','गति')+'</span><span id="hS"></span></div>'
   +'<div style="'+G+'"><span style="'+LB+'">'+T('HEIGHT','ऊँचाई')+'</span><span id="hA"></span></div>'
   +'<div style="'+G+'"><span style="'+LB+'">'+T('SINK RATE','उतरने की रफ़्तार')+'</span><span id="hV"></span></div>'
   +'<div style="'+G+'"><span style="'+LB+'">'+T('RUNWAY','रनवे दूर')+'</span><span id="hD"></span></div>'
   +'<div style="'+G+'"><span style="'+LB+'">'+T('WIND','हवा')+'</span><span id="hW"></span></div></div>'
   /* glide path: ball should sit on the yellow line */
   +'<div style="position:absolute;right:10px;top:30%;text-align:center"><span style="'+LB+';margin-bottom:3px">'+T('PATH','रास्ता')+'</span><div style="position:relative;margin:auto;width:16px;height:120px;border-radius:8px;background:rgba(10,14,40,.6);border:1px solid rgba(255,255,255,.35)"><div style="position:absolute;left:-5px;right:-5px;top:58px;height:3px;background:#ffd678"></div><div id="hG" style="position:absolute;left:2px;width:12px;height:12px;border-radius:50%;background:#ff4dd8;top:54px"></div></div><span style="'+LB+';margin-top:2px">'+T('▲ high · ▼ low','▲ ऊँचा · ▼ नीचा')+'</span></div>'
   /* throttle and flaps, gear light */
   +'<div style="position:absolute;left:10px;top:30%;display:flex;flex-direction:column;gap:6px;align-items:center">'
   +'<div style="'+G+'"><span style="'+LB+'">'+T('ENGINE','इंजन')+'</span><div style="position:relative;width:16px;height:80px;margin:3px auto;border-radius:6px;background:#1a2040;overflow:hidden"><div id="hTf" style="position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#ff7a3a,#ffd678)"></div></div><span id="hT"></span></div>'
   +'<div style="'+G+'"><span style="'+LB+'">'+T('FLAPS','फ्लैप')+'</span><span id="hF"></span></div>'
   +'<div style="'+G+'"><span style="'+LB+'">'+T('WHEELS','पहिये')+'</span><span id="hGr"></span></div></div>'
   /* line-up bar */
   +'<div style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(128px + env(safe-area-inset-bottom));text-align:center"><span style="'+LB+';margin-bottom:3px">'+T('◀ RUNWAY LINE-UP ▶','◀ रनवे की सीध ▶')+'</span><div style="position:relative;width:160px;height:14px;border-radius:8px;background:rgba(10,14,40,.6);border:1px solid rgba(255,255,255,.35)"><div style="position:absolute;top:-4px;bottom:-4px;left:78px;width:3px;background:#ffd678"></div><div id="hL" style="position:absolute;top:1px;width:12px;height:12px;border-radius:50%;background:#ff4dd8;left:74px"></div></div></div>'
   /* buttons */
   +'<div style="position:absolute;right:8px;bottom:calc(16px + env(safe-area-inset-bottom));display:grid;grid-template-columns:66px 66px;gap:7px">'
   +'<button id="bTu" style="'+BT+'">⬆ '+T('Power','पावर')+'</button><button id="bGr" style="'+BT+'">⚙️ '+T('Wheels','पहिये')+'</button>'
   +'<button id="bTd" style="'+BT+'">⬇ '+T('Power','पावर')+'</button><button id="bFl" style="'+BT+'">🪽 '+T('Flaps','फ्लैप')+'</button>'
   +'<button id="bBr" style="'+BT+';grid-column:span 2;background:rgba(150,30,30,.85)">🛑 '+T('Brake (hold)','ब्रेक (दबाए रखो)')+'</button></div>'
   +'<button id="bHelp" style="'+BT+';position:absolute;left:8px;bottom:calc(16px + env(safe-area-inset-bottom));width:44px;border-radius:50%;height:44px;padding:0">?</button>'
   +'<div id="hHelp" style="display:none;pointer-events:auto;position:absolute;left:10px;right:10px;top:18%;background:rgba(8,12,30,.94);border:1px solid rgba(255,255,255,.35);border-radius:14px;padding:12px 14px;font-size:13.5px;line-height:1.45">'
   +T('<b>✈️ How to land</b><br>🔷 <b>SPEED</b>: keep it 130–160 kt (green). Too slow = stall.<br>🔷 <b>HEIGHT</b>: metres above the ground.<br>🔷 <b>SINK RATE</b>: how fast you come down. Green (under 2 m/s) = soft landing, red = crash.<br>🔷 <b>PATH</b>: keep the pink ball on the yellow line.<br>🔷 <b>LINE-UP</b>: keep the pink ball in the middle.<br>⬆⬇ <b>Power</b>: engine speed. 🪽 <b>Flaps</b>: slower and softer. ⚙️ <b>Wheels</b>: lower them before landing! 🛑 <b>Brake</b> after touchdown.<br>👆 Drag: left/right to turn, up/down to climb or dive.',
   '<b>✈️ कैसे उतारें</b><br>🔷 <b>गति</b>: 130–160 kt रखो (हरा)। बहुत धीमा = प्लेन गिरेगा।<br>🔷 <b>ऊँचाई</b>: ज़मीन से कितने मीटर ऊपर।<br>🔷 <b>उतरने की रफ़्तार</b>: कितनी तेज़ी से नीचे आ रहे हो। हरा (2 m/s से कम) = नरम लैंडिंग, लाल = क्रैश।<br>🔷 <b>रास्ता</b>: गुलाबी गेंद पीली लाइन पर रखो।<br>🔷 <b>रनवे की सीध</b>: गुलाबी गेंद बीच में रखो।<br>⬆⬇ <b>पावर</b>: इंजन की ताक़त। 🪽 <b>फ्लैप</b>: धीमा और नरम। ⚙️ <b>पहिये</b>: उतरने से पहले खोलो! 🛑 <b>ब्रेक</b>: ज़मीन छूने के बाद।<br>👆 उंगली खींचो: दाएँ-बाएँ मुड़ो, ऊपर-नीचे चढ़ो या उतरो।')
   +'<div style="text-align:center;margin-top:8px"><button id="bHx" style="'+BT+';width:110px">👍 OK</button></div></div>'
   +'<div id="hWarn" style="position:absolute;left:0;right:0;top:calc(72px + env(safe-area-inset-top));text-align:center;font:900 18px Mukta,sans-serif;color:#ff4040;text-shadow:0 2px 8px #000"></div>'
   +'<div id="hM" style="position:absolute;left:0;right:0;top:34%;text-align:center;font:800 30px \'Rozha One\',serif;color:#ffd678;text-shadow:0 3px 14px #000;opacity:0;transition:opacity .4s"></div>'
   +'<div id="hH" style="position:absolute;left:0;right:0;bottom:calc(175px + env(safe-area-inset-bottom));text-align:center;font-weight:800;font-size:16px;text-shadow:0 2px 8px #000">👆 ↔ ↕ · ? = '+T('help','मदद')+'</div>';
  const q=id=>hd.querySelector('#'+id);let msgT=0;const msg=(s,ms=1600)=>{const m=q('hM');m.textContent=s;m.style.opacity=1;msgT=ms/1000};
  let thrHold=0;function ctl(k,on){if(k==='gear'){if(st.mode!=='fly')return;st.gear=!st.gear;gear.visible=st.gear;msg(st.gear?'⚙️ '+T('Wheels down','पहिये खुले'):'⚙️ '+T('Wheels up','पहिये बंद'),1000)}
    else if(k==='flap'){if(st.mode!=='fly')return;st.flap=(st.flap+1)%3;msg('🪽 '+T('Flaps ','फ्लैप ')+st.flap,900)}
    else if(k==='brake')st.brake=!!on;else if(k==='up')thrHold=on?1:0;else if(k==='dn')thrHold=on?-1:0}
  for(const [id,k] of [['bTu','up'],['bTd','dn'],['bBr','brake']]){const el=q(id);el.addEventListener('pointerdown',e=>{e.stopPropagation();ctl(k,1)});for(const ev of ['pointerup','pointerleave','pointercancel'])el.addEventListener(ev,()=>ctl(k,0))}
  q('bGr').addEventListener('pointerdown',e=>{e.stopPropagation();ctl('gear')});q('bFl').addEventListener('pointerdown',e=>{e.stopPropagation();ctl('flap')});
  q('bHelp').addEventListener('pointerdown',e=>{e.stopPropagation();q('hHelp').style.display='block'});q('bHx').addEventListener('pointerdown',e=>{e.stopPropagation();q('hHelp').style.display='none'});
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
      const kh=(keys.w||keys.W||keys.PageUp)?1:(keys.s||keys.S||keys.PageDown)?-1:0;
      st.thr=Math.max(0,Math.min(1,st.thr+(kh||thrHold)*dt*.45));
      const vT=58+st.thr*34-st.flap*4-(st.gear?2:0);st.v+=(vT-st.v)*Math.min(1,dt*.35);
      st.stall=st.v<62?Math.min(1,st.stall+dt):Math.max(0,st.stall-dt*2);
      const lift=(st.v-74)*.12+st.flap*.45-st.stall*4;
      const tvx=cx*16+wind+gust*.5,tvy=-3.8-cy*5+lift;st.vx+=(tvx-st.vx)*Math.min(1,dt*1.6);st.vy+=(tvy-st.vy)*Math.min(1,dt*1.8);
      st.x+=st.vx*dt;st.y+=st.vy*dt;st.z+=st.v*dt;
      const ideal=(AIM-st.z)*Math.tan(3*Math.PI/180);if(st.z<0){st.track+=Math.max(0,1-(Math.abs(st.y-ideal)/40+Math.abs(st.x)/90));st.trackN++}
      if(!st.gear&&st.y<30){st.gear=true;gear.visible=true;msg('⚙️ '+T('Auto wheels!','पहिये अपने आप खुले!'))}
      P.position.set(st.x,st.y+3.7,st.z);P.rotation.set(-st.vy*.02+.04,0,-(st.vx-wind)*.035);
      if(st.y<=0){const vs=-st.vy,on=st.z>=0&&st.z<=RL&&Math.abs(st.x)<RW/2-1.5;st.y=0;
        if(!on){st.mode='crash';boom();shake=1.2;msg('💥');finish({ok:false,reason:'offRwy',vs})}
        else if(vs>5.6||!st.gear||st.v>86){st.mode='crash';boom();shake=1.2;msg('💥');finish({ok:false,reason:'crashed',vs})}
        else{st.mode='roll';shake=Math.min(.6,vs*.12);st.tdX=st.x;st.tdZ=st.z;st.vs=vs;msg(vs<1.8?'🧈 Butter!':'✅',2000);finish({ok:true,vs})}}
      if(st.z>RL+50||st.y>380){st.mode='crash';msg('↗️');finish({ok:false,reason:'missed'})}
    }else if(st.mode==='roll'){st.v=Math.max(0,st.v-(st.brake?34:12)*dt);st.z+=st.v*dt;st.x+=(0-st.x)*dt*.3;P.position.set(st.x,3.7,st.z);P.rotation.set(0,0,0)}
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
    q('hA').textContent=Math.max(0,Math.round(st.y))+' m';const kt=Math.round(st.v*1.94);const sp=q('hS');sp.textContent=kt+' kt';sp.style.color=kt<122?'#ff5050':kt>166?'#ffb84d':'#6dff8a';q('hD').textContent=st.z<0?(-st.z/1000).toFixed(1)+' km':'🛬';
    const vsr=Math.max(0,-st.vy),hv=q('hV');hv.textContent=(st.mode==='fly'?vsr.toFixed(1):'0.0')+' m/s';hv.style.color=vsr<2?'#6dff8a':vsr<4.5?'#ffd24d':'#ff5050';
    q('hT').textContent=Math.round(st.thr*100)+'%';q('hTf').style.height=(st.thr*100)+'%';q('hF').textContent=['0','1','2'][st.flap];const gr=q('hGr');gr.textContent=st.gear?T('DOWN ✅','खुले ✅'):T('UP','बंद');gr.style.color=st.gear?'#6dff8a':'#ffd24d';
    let wr='';if(st.mode==='fly'){if(st.stall>.2)wr='⚠️ '+T('STALL! More power','स्टॉल! पावर बढ़ाओ');else if(!st.gear&&st.y<100&&st.z<RL)wr=((now/400|0)%2?'⚙️ ':'')+T('LOWER THE WHEELS!','पहिये खोलो!');else if(st.y<60&&vsr>4.5)wr='⚠️ '+T('SINKING TOO FAST','बहुत तेज़ उतर रहे हो');else if(kt>166&&st.y<120)wr='⚠️ '+T('TOO FAST','बहुत तेज़');}
    else if(st.mode==='roll'&&st.v>3)wr='🛑 '+T('Hold BRAKE','ब्रेक दबाओ');q('hWarn').textContent=wr;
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
