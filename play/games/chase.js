// Mind Cases · Daily Challenge · Police Chase (original game). Steer with one finger, dodge traffic, catch the thief.
export default function start(o){
  const {canvas:cv,cfg,rnd,end}=o,g=cv.getContext('2d');
  let W=0,H=0,RW=0,RX=0,LW=0,PY=0;
  function rs(){const d=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);RW=Math.min(W*.9,430);RX=(W-RW)/2;LW=RW/4;PY=H*.8}
  rs();addEventListener('resize',rs);
  const night=!!cfg.night,rain=!!cfg.rain,traffic=cfg.traffic||1,rule=cfg.rule||'clean';
  const TLIM=60,GAP0=1300,CAR_H=74;
  const laneX=i=>RX+LW*(i+.5);
  // world: y grows forward. Player at wy=pw; things ahead have larger wy
  let pw=0,v=480,px=laneX(1),tx=px,boost=0,inv=0,hits=0,nitro=0,t=0,shake=0,done=false,flash=0;
  let th={wy:GAP0,lane:2,x:laneX(2),v:520,nextLane:1.5};
  const cars=[],pick=[],drops=[];let spawn=0,pspawn=2.5;
  const COLS=['#d9472b','#2f7dd1','#2fa36b','#8a5bd6','#e08a2b','#c9c9c9','#3a3a3a'];
  for(let i=0;i<80;i++)drops.push([rnd()*1000,rnd()*1000,.6+rnd()*.6]);
  // finger steering
  const setT=e=>{tx=Math.max(RX+LW*.4,Math.min(RX+RW-LW*.4,e.clientX-cv.getBoundingClientRect().left))};
  const pd=e=>{setT(e)},pm=e=>{if(e.buttons||e.pointerType==='touch')setT(e)};
  cv.addEventListener('pointerdown',pd);cv.addEventListener('pointermove',pm);
  const kd=e=>{if(e.key==='ArrowLeft')tx=Math.max(laneX(0),tx-LW);if(e.key==='ArrowRight')tx=Math.min(laneX(3),tx+LW)};addEventListener('keydown',kd);
  function rr(x,y,w,h,r,c){g.fillStyle=c;g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,r);g.fill()}
  function car(x,y,body,kind){const w=LW*.62,h=CAR_H;
    g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.roundRect(x-w/2+4,y-h/2+6,w,h,10);g.fill();
    if(kind==='auto'){rr(x,y,w*.8,h*.7,12,'#ffcc1f');rr(x,y-h*.1,w*.62,h*.3,6,'#2a2a2a');rr(x,y+h*.2,w*.7,h*.2,6,'#1f6b3a');return}
    rr(x,y,w,h,12,body);
    if(kind==='taxi'){rr(x,y-2,w,h*.36,4,'#ffcc1f')}
    rr(x,y-h*.2,w*.78,h*.22,6,'rgba(160,210,255,.85)');rr(x,y+h*.24,w*.74,h*.16,6,'rgba(120,170,220,.7)');
    if(kind==='police'){rr(x,y+h*.02,w,h*.12,2,'#1f4fa8');const on=(t*6|0)%2;rr(x-w*.2,y-h*.02,w*.32,h*.08,3,on?'#ff2a2a':'#5a1010');rr(x+w*.2,y-h*.02,w*.32,h*.08,3,on?'#2a5aff':'#10205a');
      if(night){g.fillStyle=on?'rgba(255,40,40,.18)':'rgba(40,90,255,.18)';g.beginPath();g.arc(x,y,90,0,7);g.fill()}}
    if(kind==='thief'){rr(x-w*.32,y+h*.47,w*.22,5,2,'#ff3030');rr(x+w*.32,y+h*.47,w*.22,5,2,'#ff3030');g.font='22px serif';g.textAlign='center';g.fillText('🦹',x,y+8)}
  }
  function hit(a,b,w,h){return Math.abs(a.x-b.x)<w&&Math.abs(a.y-b.y)<h}
  let last=performance.now(),raf=0;
  function step(now){raf=requestAnimationFrame(step);let dt=Math.min(.05,(now-last)/1000);last=now;if(done)return;t+=dt;
    // speeds
    const vmax=(boost>0?1080:780)+t*2;v+=(vmax-v)*Math.min(1,dt*(boost>0?3:.9));boost=Math.max(0,boost-dt);inv=Math.max(0,inv-dt);shake=Math.max(0,shake-dt);flash=Math.max(0,flash-dt);
    const k=rain?3.2:8;px+=(tx-px)*Math.min(1,dt*k);if(rain)px+=Math.sin(t*1.7)*12*dt;
    pw+=v*dt;
    // thief: steady, weaves to free lanes
    th.v=660+t*2.2+Math.sin(t*.7)*45;th.wy+=th.v*dt;th.nextLane-=dt;
    if(th.nextLane<=0){th.nextLane=1+rnd()*1.5;const blocked=l=>cars.some(c=>c.lane===l&&c.wy>th.wy&&c.wy-th.wy<260);let best=th.lane;const opts=[th.lane-1,th.lane,th.lane+1].filter(l=>l>=0&&l<4);best=opts.find(l=>!blocked(l)&&l!==th.lane&&rnd()<.6)??(blocked(th.lane)?opts.find(l=>!blocked(l))??th.lane:th.lane);th.lane=best}
    th.x+=(laneX(th.lane)-th.x)*Math.min(1,dt*3);
    // traffic
    spawn-=dt;if(spawn<=0){spawn=(traffic>=2?.34:traffic>=1?.5:.75)*(.7+rnd()*.6);const lane=rnd()*4|0;const r=rnd();cars.push({lane,x:laneX(lane),wy:pw+H+120+rnd()*200,v:250+rnd()*110,c:COLS[rnd()*COLS.length|0],k:r<.22?'auto':r<.4?'taxi':''})}
    for(const c of cars){c.wy+=c.v*dt}
    pspawn-=dt;if(pspawn<=0){pspawn=2.6+rnd()*2;const lane=rnd()*4|0;pick.push({x:laneX(lane),wy:pw+H+60})}
    // collisions (screen space)
    const P={x:px,y:PY};
    for(let i=cars.length-1;i>=0;i--){const c=cars[i],sy=PY-(c.wy-pw);if(sy>H+150){cars.splice(i,1);continue}
      if(inv<=0&&hit(P,{x:c.x,y:sy},LW*.58,CAR_H*.86)){hits++;v*=.35;inv=1;shake=.35;flash=.25;cars.splice(i,1);navigator.vibrate&&navigator.vibrate(60)}}
    for(let i=pick.length-1;i>=0;i--){const p=pick[i],sy=PY-(p.wy-pw);if(sy>H+60){pick.splice(i,1);continue}if(Math.abs(p.x-px)<LW*.5&&Math.abs(sy-PY)<50){boost=2.2;nitro++;pick.splice(i,1)}}
    const gap=th.wy-pw;
    if(gap<CAR_H*.9){finish(true,gap)}else if(t>=TLIM){finish(false,gap)}
    draw(gap)}
  function draw(gap){g.save();if(shake>0)g.translate((rnd()-.5)*10,(rnd()-.5)*10);
    g.fillStyle=night?'#0d1a12':'#2f6b3a';g.fillRect(0,0,W,H);
    // buildings beside road
    const bh=140,off=pw%bh;for(let i=-1;i<H/bh+2;i++){const y=i*bh+off-bh;const n=Math.floor((pw-y)/bh);const c1=['#7a5a44','#5d6b8a','#8a7a5a','#6b4f6b','#4f6b6b'][((n%5)+5)%5];
      g.fillStyle=night?'#1a1d2e':c1;g.fillRect(4,y+8,RX-14,bh-16);g.fillRect(RX+RW+10,y+8,W-RX-RW-14,bh-16);
      if(night){g.fillStyle='rgba(255,210,120,.55)';for(let k=0;k<3;k++){g.fillRect(14+k*14,y+24,6,8);g.fillRect(RX+RW+20+k*14,y+30,6,8)}}}
    g.fillStyle=night?'#22252e':'#4a4d55';g.fillRect(RX,0,RW,H);
    g.fillStyle='#f0f0f0';g.fillRect(RX-4,0,4,H);g.fillRect(RX+RW,0,4,H);
    g.fillStyle='rgba(255,255,255,.7)';const dl=60,doff=pw%dl;for(let l=1;l<4;l++)for(let y=-dl+doff;y<H;y+=dl)g.fillRect(RX+LW*l-2,y,4,30);
    for(const p of pick){const sy=PY-(p.wy-pw);g.fillStyle='rgba(80,180,255,.35)';g.beginPath();g.arc(p.x,sy,22+Math.sin(t*8)*3,0,7);g.fill();g.font='26px serif';g.textAlign='center';g.fillText('⚡',p.x,sy+9)}
    for(const c of cars){const sy=PY-(c.wy-pw);if(sy>-100&&sy<H+100)car(c.x,sy,c.c,c.k)}
    const ty=PY-gap;if(ty>-60)car(th.x,ty,'#151515','thief');
    if(!(inv>0&&(t*12|0)%2))car(px,PY,'#f4f4f4','police');
    if(boost>0){g.fillStyle='rgba(120,200,255,.5)';for(let k=0;k<3;k++)g.fillRect(px-8+k*8,PY+CAR_H/2+4,4,20+rnd()*20)}
    if(night){const gr=g.createRadialGradient(px,PY-120,40,px,PY-60,Math.max(W,H)*.55);gr.addColorStop(0,'rgba(0,0,10,0)');gr.addColorStop(1,'rgba(0,0,14,.82)');g.fillStyle=gr;g.fillRect(0,0,W,H)}
    if(rain){g.strokeStyle='rgba(200,220,255,.45)';g.lineWidth=1.5;g.beginPath();for(const d of drops){const x=(d[0]+t*60)%W,y=(d[1]+t*900*d[2])%H;g.moveTo(x,y);g.lineTo(x-4,y+16)}g.stroke()}
    if(flash>0){g.fillStyle='rgba(255,60,60,'+(flash*1.4)+')';g.fillRect(0,0,W,H)}
    g.restore();
    // HUD
    const m=Math.max(0,Math.round(gap/8));g.fillStyle='rgba(10,14,40,.78)';g.beginPath();g.roundRect(10,10,W-20,44,12);g.fill();
    g.fillStyle='#ffd678';g.font='700 18px Mukta,system-ui';g.textAlign='left';g.fillText('⏱ '+Math.max(0,Math.ceil(TLIM-t)),20,39);
    g.textAlign='right';g.fillText('❌'+hits+'  ⚡'+nitro,W-20,39);
    const bx=W*.3,bw=W*.4,pr=Math.max(0,Math.min(1,1-gap/GAP0));g.fillStyle='rgba(255,255,255,.15)';g.fillRect(bx,26,bw,10);g.fillStyle='#4fe08a';g.fillRect(bx,26,bw*pr,10);
    g.textAlign='center';g.fillStyle='#fff';g.font='700 13px Mukta,system-ui';g.fillText('🦹 '+m+' m',W/2,22);
    if(ty<=-60){g.font='26px serif';g.fillText('▲',th.x,82)}
  }
  function finish(ok,gap){if(done)return;done=true;const tt=t;let parts,score;
    const ruleOk=ok&&(rule==='clean'?hits===0:rule==='fast'?tt<35:nitro>=3);
    if(ok){parts=[['pCatch',400],['pTime',Math.round(300*Math.max(0,Math.min(1,(60-tt)/40)))],['pClean',Math.max(0,200-60*hits)],['pRule',ruleOk?100:0]]}
    else{const prog=Math.max(0,Math.min(1,1-gap/GAP0));parts=[['pDist',Math.round(300*prog)],['pClean',Math.max(0,100-30*hits)]]}
    score=parts.reduce((a,b)=>a+b[1],0);setTimeout(()=>end({ok,score,reason:ok?'caught':'escaped',parts,ms:Math.round(tt*1000),rule:ruleOk}),ok?700:400)}
  raf=requestAnimationFrame(step);
  return {stop(){done=true;cancelAnimationFrame(raf);removeEventListener('resize',rs);removeEventListener('keydown',kd);cv.removeEventListener('pointerdown',pd);cv.removeEventListener('pointermove',pm)}};
}
