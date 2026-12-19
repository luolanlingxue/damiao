// A single timeline owns the entire farewell, including its final transparent frame.
(()=>{
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 function pose(elapsed){
  const t=Math.max(0,elapsed),pull=ease((t-1700)/500),collapse=ease((t-2650)/350),fade=1-ease((t-3150)/450);
  return{open:ease(t/550),drop:ease(t/700),cute:ease((t-550)/550),lift:ease((t-1700)/140),pull,collapse,star:ease((t-2850)/280)*fade,fade,scale:1-pull*.96,avatarAlpha:1-ease((t-2100)/100),devices:1-ease((t-2250)/400),done:t>=3700};
 }
 const freeze=document.createElement('canvas'),avatar=document.createElement('canvas');freeze.width=avatar.width=800;freeze.height=avatar.height=650;
 const lifted=document.createElement('canvas');lifted.width=800;lifted.height=650;const liftedCtx=lifted.getContext('2d');
 const a=avatar.getContext('2d');let active=false,at=0,preview=false,sent=false,captured=new Set();
 function begin(demo=false){if(active)return;window.EntryAnimation?.cancel();preview=demo;sent=false;captured.clear();at=performance.now();
  const width=output.width/desktopPixelScale,height=output.height/desktopPixelScale;freeze.width=Math.ceil(width);freeze.height=Math.ceil(height);freeze.getContext('2d').drawImage(output,0,0,width,height);
  window.Piano?.stop();release();window.desktopDock={edge:'',amount:0};dockExit.active=false;desktopLift.down=false;desktopLift.amount=0;seeking.active=false;seeking.returnAt=0;seeking.pendingWake=false;seeking.simAt=0;
  mouseUntil=0;gripAmount=0;tracks.left=tracks.right=tracks.tail=null;motion='idle';window.desktopInteractionLocked=true;active=true;
 }
 function cuteAvatar(now,u){
  a.clearRect(0,0,800,650);drawDressedBody(a,0);
  a.save();a.lineCap='round';a.beginPath();a.moveTo(440,414);a.bezierCurveTo(520,444,571,394,560,346);a.strokeStyle=PetArt.palette.bodyOutline;a.lineWidth=23;a.stroke();a.strokeStyle=PetArt.palette.fur;a.lineWidth=18;a.stroke();a.restore();
  extractDesktopHead(now);const old=ctx;ctx=headCtx;
  // Refresh the head from its clean atlas, then paint one bright, forward-looking face.
  headCtx.clearRect(0,0,800,650);headCtx.save();headCtx.beginPath();headCtx.moveTo(50,-20);headCtx.lineTo(630,-20);headCtx.lineTo(630,250);headCtx.lineTo(565,277);headCtx.quadraticCurveTo(460,322,335,316);headCtx.quadraticCurveTo(200,320,105,277);headCtx.lineTo(50,250);headCtx.closePath();headCtx.clip();headCtx.drawImage(characterAtlas(),0,0,656,740,70,0,520,475);
  // Remove only baked expression ink, preserving the continuous face shading.
  for(const region of [[227,136,92,42],[353,136,92,42],[307,225,58,35]]){
   const [x,y,w,h]=region,pixels=headCtx.getImageData(x,y,w,h),top=headCtx.getImageData(x,y-3,w,1).data,bottom=headCtx.getImageData(x,y+h+3,w,1).data;
   for(let row=0;row<h;row++)for(let col=0;col<w;col++){const i=(row*w+col)*4,k=col*4,f=(row+3)/(h+6),blend=Math.max(0,Math.min(1,row/5,(h-1-row)/5,col/6,(w-1-col)/6));for(let channel=0;channel<3;channel++){const clean=top[k+channel]+(bottom[k+channel]-top[k+channel])*f;pixels.data[i+channel]+=(clean-pixels.data[i+channel])*blend;}}
   headCtx.putImageData(pixels,x,y);
  }
  headCtx.save();applyHeadProportions(headCtx);
  headCtx.lineCap='round';headCtx.strokeStyle='#805b43';headCtx.lineWidth=3;
  for(const x of [273,399]){
   headCtx.beginPath();headCtx.moveTo(x-14,157);headCtx.bezierCurveTo(x-13,140,x+13,140,x+14,157);headCtx.stroke();
   const eye=headCtx.createLinearGradient(x,175,x,237);eye.addColorStop(0,'#684635');eye.addColorStop(1,'#9b6a4e');headCtx.fillStyle=eye;headCtx.beginPath();headCtx.ellipse(x,205,24,33,0,0,Math.PI*2);headCtx.fill();
   headCtx.fillStyle='#fffefa';headCtx.beginPath();headCtx.ellipse(x-7,193,8,11,-.15,0,Math.PI*2);headCtx.fill();headCtx.beginPath();headCtx.ellipse(x+10,211,4.5,6,0,0,Math.PI*2);headCtx.fill();
  }
  headCtx.fillStyle='rgba(242,169,171,.42)';for(const x of [233,439]){headCtx.beginPath();headCtx.ellipse(x,244,17,9,0,0,Math.PI*2);headCtx.fill();}
  headCtx.strokeStyle='#805b43';headCtx.lineWidth=2.8;headCtx.beginPath();headCtx.moveTo(336,237);headCtx.lineTo(336,244);headCtx.moveTo(318,246);headCtx.quadraticCurveTo(328,250,336,243);headCtx.quadraticCurveTo(344,250,354,246);headCtx.stroke();
  headCtx.restore();headCtx.restore();ctx=old;
  const arms=[];
  for(const side of [-1,1]){
   const root={x:side<0?265:405,y:335},hand={x:(side<0?255:415)+(side<0?-25:25)*u,y:480-204*u},slot=side<0?'left':'right';
   const target=glassArmGeometry(root,{x:side<0?230:440,y:276},slot,1,0).elbow;
   const elbow={x:root.x+side*5+(target.x-root.x-side*5)*u,y:412+(target.y-412)*u};arms.push({side,root,hand,elbow});
   // Upper arms attach to the torso behind the costume, as in the glass-pat pose.
   const dx=elbow.x-root.x,dy=elbow.y-root.y,length=Math.hypot(dx,dy)||1,nx=dy/length,ny=-dx/length;
   a.beginPath();a.moveTo(root.x-nx*21,root.y-ny*21);a.lineTo(elbow.x-nx*15,elbow.y-ny*15);a.lineTo(elbow.x+nx*15,elbow.y+ny*15);a.lineTo(root.x+nx*21,root.y+ny*21);a.closePath();a.fillStyle=PetArt.palette.fur;a.save();a.globalAlpha=ease(u/.4);a.fill();a.restore();
  }
  const restBlend=1-ease(u/.4);if(restBlend>0)for(const arm of arms){a.save();a.globalAlpha=restBlend;const previous=ctx;ctx=a;const rest={x:arm.side<0?255:415,y:480};limb(arm.root,rest,0);paw(rest,0);ctx=previous;a.restore();}
  a.drawImage(headOnly,0,0);drawCapeFront(a,70,490*475/740,520,90*475/740);
  // Only the rounded elbow, forearm and paw sit in front of the cape and hood.
  for(const arm of arms){const blend=ease(u/.4);a.save();a.globalAlpha=blend;if(arm.side>0){a.translate(670,0);a.scale(-1,1);}const p={x:arm.side>0?670-arm.hand.x:arm.hand.x,y:arm.hand.y},e={x:arm.side>0?670-arm.elbow.x:arm.elbow.x,y:arm.elbow.y};
   const trace=()=>{a.beginPath();a.moveTo(e.x-18,e.y);a.bezierCurveTo(e.x-27,e.y-16,p.x-23,p.y+21,p.x-17,p.y-7);a.bezierCurveTo(p.x-15,p.y-18,p.x-7,p.y-21,p.x-3,p.y-12);a.bezierCurveTo(p.x+3,p.y-21,p.x+13,p.y-13,p.x+9,p.y-2);a.bezierCurveTo(p.x+1,p.y+21,e.x+27,e.y-12,e.x+18,e.y+3);a.bezierCurveTo(e.x+10,e.y+24,e.x-14,e.y+22,e.x-18,e.y);a.closePath();};
   trace();a.fillStyle=PetArt.palette.fur;a.fill();a.save();a.clip();a.fillStyle=PetArt.palette.shadow;a.beginPath();a.ellipse(e.x+4,e.y+13,21,7,0,0,Math.PI*2);a.fill();a.restore();trace();a.strokeStyle=PetArt.palette.bodyOutline;a.lineWidth=2.4;a.lineJoin=a.lineCap='round';a.stroke();a.restore();
  }
  if(u>.5){a.save();a.globalAlpha=(u-.5)*1.5;a.fillStyle='#f5a4ad';for(const [x,y]of [[155,211],[515,212]]){a.beginPath();a.roundRect(x-4,y-12,8,24,4);a.roundRect(x-12,y-4,24,8,4);a.fill();}a.restore();}
 }
 function portal(c,p,now){
  const size=(.97+.03*p.drop)*(1-p.collapse);if(size<=0)return;c.save();c.translate(335,260-600*(1-p.drop));c.scale(size,size);c.globalAlpha=p.fade;
  const glow=c.createRadialGradient(0,0,15,0,0,275);glow.addColorStop(0,'rgba(241,253,255,.85)');glow.addColorStop(.56,'rgba(134,220,255,.42)');glow.addColorStop(1,'rgba(83,178,255,0)');c.fillStyle=glow;c.fillRect(-280,-280,560,560);
  c.save();c.beginPath();c.ellipse(0,5,187,231,0,0,Math.PI*2);c.clip();
  const face=c.createLinearGradient(0,-240,0,245);face.addColorStop(0,'#a8acce');face.addColorStop(.55,'#b8cfdf');face.addColorStop(1,'#e1f1f3');c.fillStyle=face;c.fillRect(-210,-245,420,500);
  for(let arm=0;arm<4;arm++){c.beginPath();for(let i=0;i<=70;i++){const f=i/70,r=10+f*240,angle=arm*Math.PI/2+f*3.7-now/1400,x=Math.cos(angle)*r*.81,y=5+Math.sin(angle)*r;i?c.lineTo(x,y):c.moveTo(x,y);}c.strokeStyle='rgba(243,251,255,.18)';c.lineWidth=18;c.stroke();}c.restore();
  function block(x,y,w=57,h=57){
   c.save();c.shadowColor='rgba(255,177,215,.65)';c.shadowBlur=12;
   const pink=c.createLinearGradient(x,y,x+w,y+h);pink.addColorStop(0,'#ffd2e5');pink.addColorStop(1,'#ed98be');c.fillStyle=pink;c.fillRect(x-w/2,y-h/2,w,h);c.shadowBlur=0;
   c.fillStyle='#d97fa9';c.beginPath();c.moveTo(x+w/2,y-h/2);c.lineTo(x+w/2+7,y-h/2-6);c.lineTo(x+w/2+7,y+h/2-6);c.lineTo(x+w/2,y+h/2);c.fill();
   c.fillStyle='#ffe3ed';c.beginPath();c.moveTo(x-w/2,y-h/2);c.lineTo(x-w/2+7,y-h/2-6);c.lineTo(x+w/2+7,y-h/2-6);c.lineTo(x+w/2,y-h/2);c.fill();c.strokeStyle='rgba(255,236,246,.65)';c.lineWidth=1;c.strokeRect(x-w/2,y-h/2,w,h);c.restore();
  }
  for(const side of [-1,1]){block(side*225,222,69,55);block(side*205,185);block(side*205,129);block(side*205,73);block(side*205,17);}
  for(let j=0;j<=10;j++){const angle=Math.PI+j*Math.PI/10;block(Math.cos(angle)*205,Math.sin(angle)*219-8,57,57);}
  c.save();c.shadowColor='#b7cdff';c.shadowBlur=14;c.lineCap='round';c.beginPath();for(let i=0;i<=180;i++){const angle=i/180*Math.PI*2,jag=Math.sin(i*3.7+now/75)*2.6+Math.sin(i*1.3)*2,x=Math.cos(angle)*(187+jag),y=5+Math.sin(angle)*(231+jag);i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.strokeStyle='#faffff';c.lineWidth=3;c.stroke();c.restore();
  for(let i=0;i<15;i++){const angle=i*2.399+now/1800,r=130+70*Math.sin(i*6.2+now/800),x=Math.cos(angle)*r,y=Math.sin(angle)*r*1.15;c.fillStyle='#f4fdff';c.beginPath();c.arc(x,y,1.4+i%3*.7,0,Math.PI*2);c.fill();}c.restore();
 }
 function cross(c,p){if(p.star<=0)return;c.save();c.translate(335,260);c.globalAlpha=p.star;c.shadowColor='#9fddff';c.shadowBlur=28;c.fillStyle='#fff';const r=100+35*(1-p.fade);c.beginPath();c.moveTo(0,-r);c.quadraticCurveTo(7,-7,r*1.45,0);c.quadraticCurveTo(7,7,0,r);c.quadraticCurveTo(-7,7,-r*1.45,0);c.quadraticCurveTo(-7,-7,0,-r);c.fill();c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fill();c.restore();}
 function paint(now){const p=pose(now-at);
  if(p.lift>0&&p.avatarAlpha>0){
   const liftPose={down:true,amount:1,releaseFrom:1,at:now-1000,frameAt:now,angle:0,bob:0,startAngle:0,startGrip:0,startBreath:0,startLeft:{x:230,y:276},startRight:{x:440,y:276}};
   paintDesktopLift(now,{avatarOnly:true,pose:liftPose});const width=output.width/desktopPixelScale,height=output.height/desktopPixelScale;if(lifted.width!==Math.ceil(width)||lifted.height!==Math.ceil(height)){lifted.width=Math.ceil(width);lifted.height=Math.ceil(height);}liftedCtx.clearRect(0,0,lifted.width,lifted.height);liftedCtx.drawImage(output,0,0,width,height);
  }
  resetDesktopFrame();out.clearRect(0,0,window.desktopDeviceSizing?.width||800,window.desktopDeviceSizing?.height||650);portal(out,p,now);
  if(p.devices>0){out.save();out.globalAlpha=p.devices;drawCrispKeyboard(now);drawSharpMouse();out.restore();}
  if(p.avatarAlpha>0){if(p.lift<1)cuteAvatar(now,p.cute);out.save();out.translate(335,280-40*p.pull);out.rotate(p.pull*.16);out.scale(p.scale,p.scale);out.translate(-335,-280);if(p.lift<1){out.globalAlpha=p.avatarAlpha*(1-p.lift);out.drawImage(avatar,0,0);}if(p.lift>0){out.globalAlpha=p.avatarAlpha*p.lift;out.drawImage(lifted,0,0);}out.restore();}
  if(now-at<300){out.save();out.globalAlpha=1-ease((now-at)/300);out.drawImage(freeze,0,0);out.restore();}cross(out,p);
  if(window.exitCapture)for(const [time,name]of [[300,'exit-portal'],[1500,'exit-cute'],[1950,'exit-pull'],[3050,'exit-cross']])if(now-at>=time&&!captured.has(name)){captured.add(name);window.chrome?.webview?.postMessage('check-export:'+JSON.stringify({name,png:output.toDataURL('image/png').split(',')[1]}));}
  if(p.done&&!sent){sent=true;active=false;out.clearRect(0,0,window.desktopDeviceSizing?.width||800,window.desktopDeviceSizing?.height||650);if(preview){window.desktopInteractionLocked=false;lastActivity=now;motion='idle';}else window.chrome?.webview?.postMessage('exit-complete');}
 }
 window.ExitAnimation={pose,begin,paint,get active(){return active;}};window.beginDesktopExit=()=>begin(false);window.previewDesktopExit=()=>begin(true);
})();
