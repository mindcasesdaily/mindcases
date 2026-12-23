// Mind Cases · Daily Challenge · Rooftop Run (original game). Tap to jump, hold to jump higher, catch the thief.
export default function start(o){
  const {canvas:cv,cfg,rnd,end}=o,g=cv.getContext('2d');
  let W=0,H=0,GY=0;function rs(){const d=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);GY=H*.62}rs();addEventListener('resize',rs);
  const night=cfg.night!==false,wet=!!cfg.wet,head=cfg.wind?40:0,rule=cfg.rule||'nofall',wide=cfg.gaps==='wide';
  const L=9000,GRAV=2300,JV=-800;
  // level: rooftops with gaps, boxes and coins (same for everyone: comes from the daily seed)
  const roofs=[],boxes=[],coins=[];let x=-400;
  while(x<L+900){const w=x<0?900:260+rnd()*420,h=(rnd()-.5)*110,isWet=wet&&rnd()<.45;roofs.push({x,w,h,wet:isWet,c:['#3a3346','#2e3a4a','#463a33','#33463d'][rnd()*4|0]});
    if(x>300&&w>330&&rnd()<.75)boxes.push({x:x+w*(.35+rnd()*.3),w:34+rnd()*20,h:30+rnd()*26,k:rnd()<.5?'tank':'ac'});
    if(x>200)for(let k=0;k<(rnd()<.5?1:2);k++)coins.push({x:x+40+rnd()*(w-80),y:-70-rnd()*60,got:0,h});
    x+=w+(x<0?0:(wide?120:85)+rnd()*(wide?90:75))}
  const roofAt=px=>roofs.find(r=>px>=r.x&&px<=r.x+r.w);
  const topY=r=>GY+r.h;
  let p={x:60,y:GY,vy:0,on:true,vx:300,hold:0,pressed:false,stum:0},t=0,falls=0,stumbles=0,coinsGot=0,done=false,freeze=0,lastSafe=60;
  const th={x:1100,y:GY,vy:0};
  const press=()=>{p.pressed=true;if(p.on&&freeze<=0){p.vy=JV;p.on=false;p.hold=0}};
  const release=()=>{p.pressed=false};
  const pd=e=>{e.preventDefault();press()};cv.addEventListener('pointerdown',pd);addEventListener('pointerup',release);addEventListener('pointercancel',release);
  const kd=e=>{if(e.key===' '||e.key==='ArrowUp'){if(!p.pressed)press()}},ku=e=>{if(e.key===' '||e.key==='ArrowUp')release()};addEventListener('keydown',kd);addEventListener('keyup',ku);
  const stars=[];for(let i=0;i<70;i++)stars.push([rnd(),rnd()*.5,rnd()]);
  const sky=[];for(let i=0;i<40;i++)sky.push([i*140+rnd()*60,90+rnd()*160,60+rnd()*70]);
  let last=performance.now(),raf=0;
  function step(now){raf=requestAnimationFrame(step);const dt=Math.min(.04,(now-last)/1000);last=now;if(done)return;t+=dt;
    if(freeze>0){freeze-=dt;draw();return}
    // player
    const r=roofAt(p.x);let base=330-head;if(p.stum>0){p.stum-=dt;base=140}if(r&&r.wet&&p.on)base+=70;
    p.vx+=(base-p.vx)*Math.min(1,dt*2.5);p.x+=p.vx*dt;
    const gr=p.pressed&&p.vy<0&&p.hold<.24?GRAV*.42:GRAV;if(p.pressed)p.hold+=dt;p.vy+=gr*dt;p.y+=p.vy*dt;
    const r2=roofAt(p.x);
    if(r2&&p.vy>=0&&p.y>=topY(r2)&&p.y-p.vy*dt<=topY(r2)+18){p.y=topY(r2);p.vy=0;p.on=true;lastSafe=r2.x+40}
    else if(!r2||p.y<topY(r2)-2)p.on=false;
    if(r2&&p.on&&p.y>topY(r2))p.y=topY(r2);
    // walls: running into a taller roof edge
    if(r2&&!p.on&&p.y>topY(r2)+18&&p.y<topY(r2)+120&&p.x-r2.x<20){p.x=r2.x-2;p.vx=60}
    if(p.y>H+80){falls++;freeze=1.1;p.x=lastSafe;const rs2=roofAt(lastSafe);p.y=rs2?topY(rs2):GY;p.vy=0;p.on=true;navigator.vibrate&&navigator.vibrate(90)}
    for(const b of boxes){if(!b.hit&&p.x>b.x-12&&p.x<b.x+b.w&&p.y>topY(roofAt(b.x))-b.h+6){b.hit=1;p.stum=.55;stumbles++;navigator.vibrate&&navigator.vibrate(40)}}
    for(const c of coins){if(!c.got&&Math.abs(p.x-c.x)<26&&Math.abs((p.y-34)-(GY+c.h+c.y))<34){c.got=1;coinsGot++}}
    // thief: steady runner that hops every gap
    const tv=285+Math.sin(t*.9)*15;th.x+=tv*dt;const tr=roofAt(th.x),tn=roofAt(th.x+70);
    if(tr&&th.y>=topY(tr)-1&&!tn){th.vy=-760}th.vy+=GRAV*dt;th.y+=th.vy*dt;const tr2=roofAt(th.x);if(tr2&&th.y>=topY(tr2)&&th.vy>=0){th.y=topY(tr2);th.vy=0}if(!tr2&&th.y>GY+70){const nx=roofs.find(r=>r.x>th.x);if(nx){th.x=nx.x+4;th.y=topY(nx);th.vy=0}}
    if(p.x>=th.x-24&&Math.abs(p.y-th.y)<70)finish(true);else if(th.x>=L)finish(false);
    draw()}
  function man(x,y,col,run,hat){const k=Math.sin(run)*10;g.strokeStyle=col;g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(x,y-26);g.lineTo(x-k*.6,y-2);g.moveTo(x,y-26);g.lineTo(x+k*.6,y-2);g.moveTo(x,y-26);g.lineTo(x+2,y-50);g.moveTo(x+1,y-44);g.lineTo(x+k,y-30);g.moveTo(x+1,y-44);g.lineTo(x-k,y-32);g.stroke();
    g.fillStyle='#e8b98a';g.beginPath();g.arc(x+3,y-58,8,0,7);g.fill();if(hat){g.fillStyle=hat;g.fillRect(x-7,y-68,20,5);g.fillRect(x-3,y-75,12,8)}}
  function draw(){const cam=p.x-W*.28;
    const sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,night?'#0b0f2e':'#7ab8e8');sk.addColorStop(1,night?'#3a2a4a':'#f3d9a8');g.fillStyle=sk;g.fillRect(0,0,W,H);
    if(night){g.fillStyle='#fff';for(const s of stars)g.fillRect(s[0]*W,s[1]*H,s[2]*2,s[2]*2);g.fillStyle='#f5e9c0';g.beginPath();g.arc(W*.8,H*.15,26,0,7);g.fill()}
    g.fillStyle=night?'#1a1830':'#8aa0b8';for(const s of sky){const xx=((s[0]-cam*.3)%(40*140)+40*140)%(40*140)-200;g.fillRect(xx,GY-s[1]+40,s[2],H);if(night){g.fillStyle='rgba(255,210,120,.35)';for(let k=0;k<4;k++)g.fillRect(xx+10+(k%2)*24,GY-s[1]+60+k*22,8,10);g.fillStyle='#1a1830'}}
    for(const r of roofs){const sx=r.x-cam;if(sx>W||sx+r.w<0)continue;const y=topY(r);g.fillStyle=r.c;g.fillRect(sx,y,r.w,H-y);g.fillStyle=r.wet?'#7fb3d9':'#6b6070';g.fillRect(sx,y,r.w,8);
      g.fillStyle=night?'rgba(255,210,120,.5)':'rgba(40,50,70,.35)';for(let k=20;k<r.w-20;k+=46)for(let m=40;m<H-y;m+=50)g.fillRect(sx+k,y+m,14,18);
      if(r.wet){g.fillStyle='rgba(180,220,255,.5)';g.fillRect(sx+10,y+2,r.w-20,3)}}
    for(const b of boxes){const sx=b.x-cam,r=roofAt(b.x);if(!r||sx>W||sx<-80)continue;const y=topY(r);if(b.k==='tank'){g.fillStyle='#2a2a2a';g.fillRect(sx,y-b.h,b.w,b.h);g.fillStyle='#444';g.fillRect(sx-3,y-b.h-5,b.w+6,6)}else{g.fillStyle='#b8bcc4';g.fillRect(sx,y-b.h,b.w,b.h);g.strokeStyle='#777';g.lineWidth=2;g.beginPath();g.arc(sx+b.w/2,y-b.h/2,b.h*.32,0,7);g.stroke()}}
    g.font='22px serif';g.textAlign='center';for(const c of coins){if(c.got)continue;const sx=c.x-cam;if(sx<-30||sx>W+30)continue;g.fillText('🪙',sx,GY+c.h+c.y-26)}
    const lx=L-cam;if(lx<W+60){g.fillStyle='#b08040';g.fillRect(lx,GY-120,8,H);g.fillRect(lx+36,GY-120,8,H);for(let k=0;k<12;k++)g.fillRect(lx,GY-110+k*26,44,5);g.font='30px serif';g.fillText('🪜',lx+22,GY-130)}
    man(th.x-cam,th.y,'#1a1a1a',t*14,'#1a1a1a');g.font='20px serif';g.fillText('🦹',th.x-cam,th.y-84);
    if(!(freeze>0&&(t*10|0)%2))man(p.x-cam,p.y,'#7a4a2a',p.on?t*16:1,'#c49a3a');
    // HUD
    g.fillStyle='rgba(10,14,40,.78)';g.beginPath();g.roundRect(10,10,W-20,44,12);g.fill();
    const gap=Math.max(0,Math.round((th.x-p.x)/10));g.font='700 18px Mukta,system-ui';g.fillStyle='#ffd678';g.textAlign='left';g.fillText('🦹 '+gap+' m',20,39);
    g.textAlign='right';g.fillText('🪙'+coinsGot+'  💥'+falls,W-20,39);
    const bw=W*.3,bx=W/2-bw/2;g.fillStyle='rgba(255,255,255,.15)';g.fillRect(bx,28,bw,8);g.fillStyle='#ffd678';g.fillRect(bx,28,bw*Math.min(1,th.x/L),8);g.font='12px serif';g.textAlign='center';g.fillText('🪜',bx+bw+12,37);
    if(t<2.5){g.fillStyle='rgba(10,14,40,.7)';g.beginPath();g.roundRect(W/2-120,H*.8-24,240,40,12);g.fill();g.fillStyle='#fff';g.font='700 16px Mukta,system-ui';g.fillText('👆 = ⤴',W/2,H*.8+2)}}
  function finish(ok){if(done)return;done=true;const ruleOk=ok&&(rule==='nofall'?falls===0:rule==='fast'?t<28:coinsGot>=5);let parts;
    if(ok)parts=[['pCatch',400],['pTime',Math.round(300*Math.max(0,Math.min(1,(40-t)/16)))],['pClean',Math.max(0,200-70*falls-25*stumbles)],['pRule',ruleOk?100:0]];
    else parts=[['pDist',Math.round(300*Math.max(0,Math.min(1,p.x/L)))],['pClean',Math.max(0,100-35*falls)]];
    const score=parts.reduce((a,b)=>a+b[1],0);setTimeout(()=>end({ok,score,reason:ok?'roofOk':'roofEsc',parts,ms:Math.round(t*1000),rule:ruleOk}),500)}
  raf=requestAnimationFrame(step);
  return {stop(){done=true;cancelAnimationFrame(raf);removeEventListener('resize',rs);removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('pointerup',release);removeEventListener('pointercancel',release);cv.removeEventListener('pointerdown',pd)}};
}
