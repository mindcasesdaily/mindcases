// Mind Cases · Daily Challenge · Drone Tail (original game). Drag to fly; keep the suspect inside the green ring.
export default function start(o){
  const {canvas:cv,cfg,rnd,end}=o,g=cv.getContext('2d');
  let W=0,H=0;function rs(){const d=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)}rs();addEventListener('resize',rs);
  const night=!!cfg.night,fog=!!cfg.fog,wind=cfg.wind?[cfg.wind[0]||0,cfg.wind[1]||0]:[0,0],rule=cfg.rule||'green';
  const B=230,S=74,CELL=B+S,DUR=50,NEAR=95,FAR=235,VIS=fog?270:9999;
  const h2=(a,b)=>{let h=(a*73856093)^(b*19349663);h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967295};
  // suspect walks street to street
  const sus={x:S/2,y:S/2,tx:S/2,ty:S/2,dir:[1,0],v:78,pause:0},dr={x:S/2-150,y:S/2+60,vx:0,vy:0};
  function nextNode(){const opts=[[1,0],[-1,0],[0,1],[0,-1]].filter(d=>!(d[0]===-sus.dir[0]&&d[1]===-sus.dir[1]));const d=opts[rnd()*opts.length|0];sus.dir=d;sus.tx=sus.x+d[0]*CELL;sus.ty=sus.y+d[1]*CELL;if(rnd()<.25)sus.pause=.6+rnd()*1.2}
  nextNode();
  let t=0,green=0,spot=0,lost=0,photos=0,done=false,look=0,warn=0,nextLook=6+rnd()*3,flash=0,touch=null;
  const meets=[12,25,38].map(x=>x+rnd()*3);let meet=-1,meetT=0,taken={};
  const btn={x:0,y:0,r:38};
  const pd=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;btn.x=W-60;btn.y=H-80;
    if(Math.hypot(x-btn.x,y-btn.y)<btn.r+8){shoot();return}touch={x,y}};
  const pm=e=>{if(!touch)return;const r=cv.getBoundingClientRect();touch.x=e.clientX-r.left;touch.y=e.clientY-r.top};
  const pu=()=>{touch=null};
  cv.addEventListener('pointerdown',pd);cv.addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('pointercancel',pu);
  const keys={};const kd=e=>{keys[e.key]=1;if(e.key===' ')shoot()},ku=e=>{keys[e.key]=0};addEventListener('keydown',kd);addEventListener('keyup',ku);
  function shoot(){if(meet<0||taken[meet])return;const d=Math.hypot(dr.x-sus.x,dr.y-sus.y);if(d>=NEAR&&d<=FAR){taken[meet]=1;photos++;flash=.35;navigator.vibrate&&navigator.vibrate(30)}}
  let last=performance.now(),raf=0;
  function step(now){raf=requestAnimationFrame(step);const dt=Math.min(.05,(now-last)/1000);last=now;if(done)return;t+=dt;flash=Math.max(0,flash-dt);
    // suspect
    if(sus.pause>0)sus.pause-=dt;else{const dx=sus.tx-sus.x,dy=sus.ty-sus.y,dd=Math.hypot(dx,dy);if(dd<2){sus.x=sus.tx;sus.y=sus.ty;nextNode()}else{const s=Math.min(dd,sus.v*dt);sus.x+=dx/dd*s;sus.y+=dy/dd*s}}
    // drone: fly toward the finger (screen centre = drone)
    let ax=0,ay=0;if(touch){ax=(touch.x-W/2);ay=(touch.y-H/2);const m=Math.hypot(ax,ay)||1,k=Math.min(1,m/120);ax=ax/m*k;ay=ay/m*k}
    if(keys.ArrowLeft)ax=-1;if(keys.ArrowRight)ax=1;if(keys.ArrowUp)ay=-1;if(keys.ArrowDown)ay=1;
    dr.vx+=(ax*240-dr.vx)*Math.min(1,dt*3);dr.vy+=(ay*240-dr.vy)*Math.min(1,dt*3);dr.x+=(dr.vx+wind[0])*dt;dr.y+=(dr.vy+wind[1])*dt;
    // look-back
    nextLook-=dt;if(nextLook<=0&&warn<=0&&look<=0){warn=1.3}
    if(warn>0){warn-=dt;if(warn<=0){look=2.1}}if(look>0){look-=dt;if(look<=0)nextLook=5.5+rnd()*3.5}
    // meetings for photos
    meet=-1;meets.forEach((m,i)=>{if(t>=m&&t<m+3.2)meet=i});
    const d=Math.hypot(dr.x-sus.x,dr.y-sus.y),inG=d>=NEAR&&d<=FAR;
    if(inG&&!(look>0&&d<170))green+=dt;
    if(d<NEAR)spot+=45*dt;else if(look>0&&d<170)spot+=70*dt;else spot=Math.max(0,spot-12*dt);
    if(d>FAR)lost+=(d>FAR+80?40:22)*dt;else lost=Math.max(0,lost-15*dt);
    if(spot>=100)finish(false,'spotted');else if(lost>=100)finish(false,'lost');else if(t>=DUR)finish(true,'tailOk');
    draw(d,inG)}
  function draw(d,inG){const cx=dr.x-W/2,cy=dr.y-H/2;
    g.fillStyle=night?'#1b1f2c':'#55585f';g.fillRect(0,0,W,H);
    const i0=Math.floor(cx/CELL)-1,i1=Math.floor((cx+W)/CELL)+1,j0=Math.floor(cy/CELL)-1,j1=Math.floor((cy+H)/CELL)+1;
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const x=i*CELL+S-cx,y=j*CELL+S-cy,r=h2(i,j);
      if(r<.12){g.fillStyle=night?'#163018':'#3e8a46';g.fillRect(x,y,B,B);g.fillStyle=night?'#0f2412':'#2f6f36';for(let k=0;k<6;k++){g.beginPath();g.arc(x+20+h2(i+k,j)*190,y+20+h2(i,j+k)*190,16,0,7);g.fill()}continue}
      const cols=night?['#2a2f45','#2f2a40','#263240','#33303a']:['#b98d6a','#c7b38a','#9aa3b5','#c28a7a','#a7b59a'];
      const n=1+(r*3|0);const w=B/n;for(let k=0;k<n;k++){g.fillStyle=cols[(h2(i*7+k,j)*cols.length)|0];g.fillRect(x+k*w+3,y+3,w-6,B-6);g.fillStyle=night?'rgba(255,220,140,.25)':'rgba(255,255,255,.18)';g.fillRect(x+k*w+10,y+12,14,10);
        g.fillStyle=night?'#3a4a6a':'#6b8ab0';g.beginPath();g.arc(x+k*w+w*.6,y+B*.6,10,0,7);g.fill()}}
    // zebra crossings at junctions
    g.fillStyle='rgba(255,255,255,.35)';for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const x=i*CELL-cx,y=j*CELL-cy;for(let k=0;k<5;k++)g.fillRect(x+8+k*12,y-6,6,6)}
    const sx=sus.x-cx,sy=sus.y-cy;
    // green ring helper
    g.lineWidth=FAR-NEAR;g.strokeStyle=look>0?'rgba(255,80,80,.12)':'rgba(80,230,140,.13)';g.beginPath();g.arc(sx,sy,(NEAR+FAR)/2,0,7);g.stroke();
    g.lineWidth=2;g.strokeStyle=look>0?'rgba(255,90,90,.6)':'rgba(80,230,140,.6)';for(const rr of [NEAR,FAR]){g.beginPath();g.arc(sx,sy,rr,0,7);g.stroke()}
    // contact person during a photo moment
    if(meet>=0){g.fillStyle='#e0c050';g.beginPath();g.arc(sx+20,sy-6,9,0,7);g.fill();g.font='22px serif';g.textAlign='center';g.fillText('🤝',sx+10,sy-26)}
    // suspect (top view)
    g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(sx+3,sy+4,12,9,0,0,7);g.fill();g.fillStyle='#8a1f2a';g.beginPath();g.ellipse(sx,sy,12,9,0,0,7);g.fill();g.fillStyle='#2a1a14';g.beginPath();g.arc(sx,sy,6,0,7);g.fill();
    if(warn>0||look>0){g.font=(look>0?34:26)+'px serif';g.textAlign='center';g.fillText('👀',sx,sy-30)}
    // drone
    const X=W/2,Y=H/2;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(X+18,Y+26,22,12,0,0,7);g.fill();
    g.strokeStyle='#ddd';g.lineWidth=4;g.beginPath();g.moveTo(X-16,Y-16);g.lineTo(X+16,Y+16);g.moveTo(X+16,Y-16);g.lineTo(X-16,Y+16);g.stroke();
    for(const [a,b] of [[-16,-16],[16,-16],[-16,16],[16,16]]){g.strokeStyle='rgba(220,230,255,.7)';g.lineWidth=2;g.beginPath();g.arc(X+a,Y+b,9,t*30,t*30+4.5);g.stroke()}
    g.fillStyle='#ffd678';g.beginPath();g.arc(X,Y,7,0,7);g.fill();g.fillStyle=(t*4|0)%2?'#ff3030':'#300';g.beginPath();g.arc(X,Y,2.5,0,7);g.fill();
    if(fog){const gr=g.createRadialGradient(X,Y,VIS*.45,X,Y,VIS);gr.addColorStop(0,'rgba(200,205,215,0)');gr.addColorStop(1,'rgba(200,205,215,.95)');g.fillStyle=gr;g.fillRect(0,0,W,H)}
    if(night){const gr=g.createRadialGradient(X,Y,80,X,Y,Math.max(W,H)*.7);gr.addColorStop(0,'rgba(0,0,10,0)');gr.addColorStop(1,'rgba(0,0,14,.6)');g.fillStyle=gr;g.fillRect(0,0,W,H)}
    // arrow to suspect when off screen / in fog
    if(sx<20||sy<70||sx>W-20||sy>H-20||(fog&&d>VIS*.9)){const a=Math.atan2(sy-Y,sx-X);g.save();g.translate(X+Math.cos(a)*90,Y+Math.sin(a)*90);g.rotate(a);g.fillStyle='#ffd678';g.beginPath();g.moveTo(16,0);g.lineTo(-8,-10);g.lineTo(-8,10);g.fill();g.restore()}
    if(flash>0){g.fillStyle='rgba(255,255,255,'+flash*2+')';g.fillRect(0,0,W,H)}
    // HUD
    g.fillStyle='rgba(10,14,40,.78)';g.beginPath();g.roundRect(10,10,W-20,52,12);g.fill();
    g.font='700 18px Mukta,system-ui';g.fillStyle='#ffd678';g.textAlign='left';g.fillText('⏱ '+Math.max(0,Math.ceil(DUR-t)),20,42);g.textAlign='right';g.fillText('📸 '+photos+'/3',W-20,42);
    const bw=W*.34,bx=W/2-bw/2;g.fillStyle='rgba(255,255,255,.15)';g.fillRect(bx,20,bw,8);g.fillRect(bx,40,bw,8);g.fillStyle='#ff5a5a';g.fillRect(bx,20,bw*Math.min(1,spot/100),8);g.fillStyle='#ffb347';g.fillRect(bx,40,bw*Math.min(1,lost/100),8);
    g.font='12px serif';g.textAlign='right';g.fillStyle='#fff';g.fillText('👀',bx-4,29);g.fillText('❓',bx-4,49);
    g.fillStyle=inG?'#4fe08a':d<NEAR?'#ff5a5a':'#ffb347';g.beginPath();g.arc(W/2+bw/2+16,34,7,0,7);g.fill();
    // photo button
    btn.x=W-60;btn.y=H-80;const can=meet>=0&&!taken[meet];g.fillStyle=can?'rgba(255,214,120,'+(.6+Math.sin(t*10)*.3)+')':'rgba(255,255,255,.18)';g.beginPath();g.arc(btn.x,btn.y,btn.r,0,7);g.fill();g.font='30px serif';g.textAlign='center';g.fillText('📸',btn.x,btn.y+11)}
  function finish(ok,why){if(done)return;done=true;const ratio=green/Math.max(1,t),ruleOk=ok&&(rule==='green'?ratio>=.8:rule==='photos'?photos>=3:lost<1);
    const parts=[['pGreen',Math.round(450*Math.min(1,green/DUR*1.05))],['pPhoto',80*photos],['pTail',ok?210:0],['pRule',ruleOk?100:0]];
    const score=Math.min(1000,parts.reduce((a,b)=>a+b[1],0));setTimeout(()=>end({ok,score,reason:why,parts,ms:Math.round(t*1000),rule:ruleOk}),500)}
  raf=requestAnimationFrame(step);
  return {stop(){done=true;cancelAnimationFrame(raf);removeEventListener('resize',rs);removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('pointerup',pu);removeEventListener('pointercancel',pu);cv.removeEventListener('pointerdown',pd);cv.removeEventListener('pointermove',pm)}};
}
