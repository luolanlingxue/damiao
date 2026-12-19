const pointerGaze={x:0,y:0};
const petClickImpulses=[];
function petClickShake(now){while(petClickImpulses.length&&now-petClickImpulses[0]>140)petClickImpulses.shift();let squeeze=0;for(const at of petClickImpulses){const t=Math.max(0,(now-at)/140);squeeze+=Math.sin(t*Math.PI)*(1-t)*.01;}squeeze=Math.min(.012,squeeze);return{sx:1+squeeze,sy:1-squeeze};}
window.bumpPetClick=function(){if(window.desktopInteractionLocked||window.desktopDock?.amount>0)return;const now=performance.now();if(seeking.active||seeking.returnAt)seekInput();petClickImpulses.push(now);if(petClickImpulses.length>5)petClickImpulses.shift();lastActivity=now;};
function bumpPetClick(){window.bumpPetClick();}

let tapSoundEnabled=false;let desktopPixelScale=1;const mouseFlashes={0:0,1:0,2:0};window.desktopDizzyUntil=0;window.desktopDizzyStart=-1;
// Native desktop renderer: the transparent layered window owns all visible interaction.
function animationSoundFlags(p){const enabled=p.AnimationSounds!==false;return{tap:enabled&&!!p.TapSound,pop:enabled&&!!p.PopSound};}
function applyDesktopOptions(p){window.mouseGazeEnabled=p.FollowMouse!==false;if(!window.mouseGazeEnabled){gaze.x=gaze.y=gaze.tx=gaze.ty=0;alertUntil=0;}else if(!window.PetState||PetState.gaze==='pointer'){gaze.tx=window.mouseGazeEnabled===false?0:pointerGaze.x;gaze.ty=window.mouseGazeEnabled===false?0:pointerGaze.y;}const sounds=animationSoundFlags(p);tapSoundEnabled=sounds.tap;const size=DeviceSizing.layout(p),before=window.desktopDeviceSizing;window.desktopDeviceSizing=size;desktopPixelScale=size.pet/100;output.width=Math.floor(size.width*desktopPixelScale);output.height=Math.floor(size.height*desktopPixelScale);if(!before||before.keyboardRatio!==size.keyboardRatio||before.mouseRatio!==size.mouseRatio){release();heldKeyTracks.clear();tracks.left=tracks.right=tracks.tail=null;mouseUntil=0;gripAmount=0;}for(const layer of [actor,armLayer,palmLayer,starCanvas]){const w=Math.ceil(size.width),h=Math.ceil(size.height);if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;layer.style.width=w+'px';layer.style.height=h+'px';}}out.setTransform(desktopPixelScale,0,0,desktopPixelScale,0,0);applyKeyAudioOptions(p);starsEnabled=!!p.Stars;soundEnabled=sounds.pop;if(!soundEnabled&&audioContext){audioContext.close().catch(()=>{});audioContext=null;}if(!tapSoundEnabled&&glassAudio){glassAudio.close().catch(()=>{});glassAudio=null;}if(soundEnabled)unlockAudio();if(catView!==!!p.CatView){release();tracks.left=tracks.right=tracks.tail=null;catView=!!p.CatView;applyKeyboardView();}if(!starsEnabled)whimStars.length=0;}
let nativeHover=false,nativeHoverAt=0,nativeMoveAt=performance.now();
window.chrome?.webview?.addEventListener('message',event=>{
 if(!Array.isArray(event.data)||window.ExitAnimation?.active||window.EntryAnimation?.active)return; for(const m of event.data){if(m.type==='pet-click')continue;if(m.type==='key'){if(m.down)window.PianoPerformance?.manualInput();window.Piano?.input(m.code,m.down);}if(m.type==='move'){pointerGaze.x=Math.max(-1,Math.min(1,(m.px-335)/300));pointerGaze.y=Math.max(-1,Math.min(1,(m.py-205)/220));}if(m.type==='move'||m.type==='wheel'||m.type==='mouse'&&m.down||m.type==='key'&&m.down)seeking.lastAny=performance.now();if(['move','mouse','wheel'].includes(m.type))seeking.lastMouse=performance.now();
  // Dock/drag controls must work independently of seeking and input animation locks.
  if(m.type==='dock'){acceptDesktopDock(m);continue;}
  if(m.type==='drag'){if(dockExit.active)dockExit.lift=m.down;else setDesktopLift(m.down);continue;}
  if(window.desktopDock?.amount>0||dockExit.active)continue;
  if((m.type==='move'||m.type==='wheel'||m.type==='mouse'&&m.down||m.type==='key'&&m.down)&&seekInput())continue;
  if(m.type==='key'){press(m.code,m.down);if(m.down)nativeKeyFeedback=performance.now();}
  if(m.type==='move'){if(desktopLift.down){desktopLift.inputX=m.x;desktopLift.inputY=m.y;desktopLift.inputAt=performance.now();}
   const now=performance.now(),dt=Math.max(8,now-nativeMoveAt);nativeMoveAt=now;if(desktopLift.down)updateDragDizzy(desktopLift,m.x,m.y,dt,now);activity();
   if(Math.hypot(m.x,m.y)>0)useMouse();
   mouseTravel.tx=Math.max(-18,Math.min(18,mouseTravel.tx+m.x*.09));mouseTravel.ty=Math.max(-12,Math.min(12,mouseTravel.ty+m.y*.09));
   gaze.tx=window.mouseGazeEnabled===false?0:pointerGaze.x;gaze.ty=window.mouseGazeEnabled===false?0:pointerGaze.y;
   if(window.mouseGazeEnabled!==false&&Math.hypot(m.x,m.y)/dt*1000>850)alertUntil=now+850;
   const inside=!(window.desktopDock?.amount>.1)&&m.px>155&&m.px<510&&m.py>50&&m.py<385;
   if(inside&&!nativeHover&&motion==='idle'){nativeHoverAt=now;setMotion('pet');}nativeHover=inside;
  }
  if(m.type==='mouse'){activity();if(!m.down)mouseGripUntil=performance.now()+220;if(m.down){useMouse();clickAt=performance.now();window.desktopMouseButton=Number(m.code);mouseFlashes[m.code]=performance.now()+130;}const b=document.querySelector('[data-mouse="'+m.code+'"]');b?.classList.toggle('down',m.down);}
  if(m.type==='wheel'){activity();useMouse();const b=document.querySelector('.wheel');b.classList.add('down');setTimeout(()=>b.classList.remove('down'),140);}
 }
});
const output=document.createElement('canvas');output.width=800;output.height=650;const out=output.getContext('2d');
let deviceBitmap=null,deviceBoard=null,deviceMouse=null,mouseBounds=null,assetsPreparing=false,framePending=false,frameSentAt=0,lastExport=0;
window.prepareDesktopAssets=()=>{assetsPreparing=true;window.desktopCapturingAssets=true;for(const c of document.querySelectorAll('.scene canvas'))c.style.visibility='hidden';mouse.style.visibility='hidden';board.style.visibility='';};
window.prepareDesktopMouse=()=>{board.style.visibility='hidden';mouse.style.visibility='';};
window.setDesktopAssets=async(boardBase64,mouseBase64)=>{
 const load=base64=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src='data:image/png;base64,'+base64;});
 try{const [boardImage,mouseImage]=await Promise.all([load(boardBase64),load(mouseBase64)]),r=localRect(mouse);mouseBounds=r;
  deviceBoard=document.createElement('canvas');deviceBoard.width=800;deviceBoard.height=650;deviceBoard.getContext('2d').drawImage(boardImage,0,0,800,650);
  deviceMouse=document.createElement('canvas');deviceMouse.width=Math.ceil(r.w+40);deviceMouse.height=Math.ceil(r.h+55);deviceMouse.getContext('2d').drawImage(mouseImage,r.x-20,r.y-20,deviceMouse.width,deviceMouse.height,0,0,deviceMouse.width,deviceMouse.height);
 }finally{board.style.visibility='';mouse.style.visibility='';for(const c of document.querySelectorAll('.scene canvas'))c.style.visibility='';window.desktopCapturingAssets=false;assetsPreparing=false;framePending=false;}
};
window.chrome?.webview?.addEventListener('message',e=>{if(e.data?.ack)framePending=false;});
function desktopFrameInterval(now){if(window.desktopVisible===false)return 200;const active=petClickImpulses.length>0||now<(window.dockTransitionUntil||0)||desktopLift.down||window.desktopInteractionLocked||dockExit.active||window.EntryAnimation?.active||window.ExitAnimation?.active||seeking.active||seeking.returnAt||motion==='wake'||motion==='pet'||down.size>0||now-lastActivity<1400;return active?15:window.desktopDock?.amount>=.99?80:motion==='sleep'?48:31;}
function exportDesktopFrame(now){requestAnimationFrame(exportDesktopFrame);if(window.desktopVisible===false)return;if(!deviceBoard||!liftCapeMaskReady||assetsPreparing||now-lastExport<desktopFrameInterval(now)||(framePending&&now-frameSentAt<1000))return;
 lastExport=now;resetDesktopFrame();if(window.EntryAnimation?.pending)EntryAnimation.begin(now);if(window.EntryAnimation?.active&&!window.ExitAnimation?.active){EntryAnimation.paint(now);framePending=true;frameSentAt=now;window.chrome.webview.postMessage('frame:'+output.toDataURL('image/png').split(',')[1]);return;}if(window.ExitAnimation?.active){ExitAnimation.paint(now);framePending=true;frameSentAt=now;window.chrome.webview.postMessage('frame:'+output.toDataURL('image/png').split(',')[1]);return;}out.clearRect(0,0,window.desktopDeviceSizing?.width||800,window.desktopDeviceSizing?.height||650);
 drawCrispKeyboard(now);drawSharpMouse();drawMouseFeedback(now);
 liftDeviceCtx.clearRect(0,0,800,650);liftDeviceCtx.drawImage(output,0,0,800,650);const clickPose=petClickShake(now);out.save();out.translate(335,430);out.scale(clickPose.sx,clickPose.sy);out.translate(-335,-430);out.drawImage(actor,0,0);out.drawImage(palmLayer,0,0);out.restore();out.drawImage(starCanvas,0,0);
 paintSeeking(now);window.paintAlarmCue?.(now);if(!dockExit.active&&(desktopLift.down||window.desktopInteractionLocked))paintDesktopLift(now);if(dockExit.active){const q=Math.min(1,(now-dockExit.at)/360);window.desktopDock={edge:dockExit.edge,amount:dockExit.from*(1-smoothStep(q))};if(q>=1){dockExit.active=false;window.desktopDock={edge:"",amount:0};if(dockExit.lift)setDesktopLift(true);else{window.desktopInteractionLocked=false;window.chrome?.webview?.postMessage("lift-complete");}}}if(window.desktopDock?.amount>0){dockCtx.clearRect(0,0,800,650);dockCtx.drawImage(output,0,0,800,650);out.clearRect(0,0,window.desktopDeviceSizing?.width||800,window.desktopDeviceSizing?.height||650);paintDockedHead(window.desktopDock.amount,window.desktopDock.edge,now);}window.paintDesktopAlarmClock?.(now);framePending=true;frameSentAt=now;window.chrome.webview.postMessage('frame:'+output.toDataURL('image/png').split(',')[1]);
}
requestAnimationFrame(exportDesktopFrame);
window.desktopDock={edge:'',amount:0};
const dockFull=document.createElement('canvas');dockFull.width=800;dockFull.height=650;const dockCtx=dockFull.getContext('2d');let nativeKeyFeedback=-1000;
function extractDesktopHead(now,excited=false){
 headCtx.clearRect(0,0,800,650);headCtx.save();headCtx.beginPath();headCtx.moveTo(50,-20);headCtx.lineTo(630,-20);headCtx.lineTo(630,250);headCtx.lineTo(565,277);headCtx.quadraticCurveTo(460,322,335,316);headCtx.quadraticCurveTo(200,320,105,277);headCtx.lineTo(50,250);headCtx.closePath();headCtx.clip();
 headCtx.drawImage(characterAtlas(),0,0,656,740,70,0,520,475);
 const old=ctx;ctx=headCtx;if(excited){faceLayer(now,0,0,0,false,1-excited);headCtx.save();headCtx.globalAlpha=excited;drawLiftFace();headCtx.restore();}else paintFace(now,0,0);ctx=old;headCtx.restore();
}
function dockVisualPose(progress,edge){
 const deep=smoothStep(Math.max(0,Math.min(1,(progress-.55)/.45))),u=smoothStep(Math.min(1,progress/.55)),goal=edge==='left'?155-95*deep:645+95*deep;
 return{x:(goal-335)*u,y:105*u,rotation:(edge==='left'?1:-1)*Math.PI/2*u,hidden:u,paws:smoothStep(Math.min(1,Math.max(0,(progress-.3)/.25)))*(1-deep)};
}
function dockExitVisual(from,edge,t){
 t=Math.max(0,Math.min(1,t));const remain=1-t*t*t*(t*(t*6-15)+10),start=dockVisualPose(from,edge);
 return{x:start.x*remain,y:start.y*remain,rotation:start.rotation*remain,hidden:start.hidden*remain,paws:start.paws*remain};
}
function paintDockedHead(progress,edge,now){
 if(edge!=='left'&&edge!=='right')return;
 const pose=dockExit.active?dockExitVisual(dockExit.from,edge,(now-dockExit.at)/360):dockVisualPose(progress,edge);
 out.save();out.globalAlpha=1-pose.hidden;drawCrispKeyboard(now);drawSharpMouse();out.restore();
 // One transform moves head, torso, tail and both attached arms together.
 out.save();out.translate(335+pose.x,165+pose.y);out.rotate(pose.rotation);out.translate(-335,-165);out.drawImage(actor,0,0);out.drawImage(palmLayer,0,0);out.restore();
 if(pose.paws>0){const old=ctx;ctx=out;for(const y of [105,435]){out.save();out.globalAlpha=pose.paws;out.translate(edge==='left'?10:790,y);out.rotate(edge==='left'?-Math.PI/2:Math.PI/2);paw({x:0,y:0},0);out.restore();}ctx=old;}
}
const dockExit={active:false,from:0,edge:'',at:0,lift:false};
function acceptDesktopDock(m){window.dockTransitionUntil=performance.now()+120;
 if(m.edge&&!window.desktopDock?.edge&&!dockExit.active){
  clearTimeout(window.animationDemoTimer);seeking.active=false;seeking.returnAt=0;seeking.start=0;seeking.simAt=0;seeking.pendingWake=false;seeking.demoTap=false;seekSequence=null;
  release();mouseRelease();heldKeyTracks.clear();tracks.left=tracks.right=tracks.tail=null;mouseUntil=0;gripAmount=0;nativeHover=false;window.seekWakeNoSmile=false;motion='idle';tailRest=0;lastActivity=performance.now();
 }
 if(!m.edge&&window.desktopDock?.amount>0&&!dockExit.active){window.desktopInteractionLocked=true;dockExit.active=true;dockExit.from=window.desktopDock.amount;dockExit.edge=window.desktopDock.edge;dockExit.at=performance.now();dockExit.lift=false;return;}
 if(!dockExit.active)window.desktopDock={edge:m.edge,amount:m.amount};
}
const headOnly=document.createElement('canvas');headOnly.width=800;headOnly.height=650;const headCtx=headOnly.getContext('2d');
const desktopLift={down:false,amount:0,at:0,velocity:0,releaseFrom:0,inputX:0,inputY:0,bob:0,bobVelocity:0,inputAt:-1000,angle:0,angularVelocity:0,frameAt:0};
window.desktopInteractionLocked=false;
window.setDesktopLift=function(down){if(down)petClickImpulses.length=0;window.desktopInteractionLocked=true;desktopLift.starFrom=desktopLift.down?Math.min(1,(performance.now()-desktopLift.at)/180):0;if(down){seeking.active=false;seeking.returnAt=0;seeking.start=0;seeking.simAt=0;seeking.pendingWake=false;seeking.demoTap=false;desktopLift.startLeft={...positions.left};desktopLift.startRight={...positions.right};desktopLift.startAngle=bodyAngle();desktopLift.startGrip=gripAmount;desktopLift.startBreath=Math.sin(performance.now()/1000*(motion==="sleep"?2.05:1.8))*(motion==="sleep"?2.1:1.2);}desktopLift.releaseFrom=desktopLift.amount;desktopLift.down=down;desktopLift.at=performance.now();if(down){heldKeyTracks.clear();desktopLift.dizzyEnergy=0;mouseUntil=0;gripAmount=0;tracks.left=tracks.right=tracks.tail=null;motion='idle';}else{lastActivity=performance.now();}};
function drawLiftFace(){
 ctx.save();applyHeadProportions(ctx);for(const x of [273,399]){const dizzyMix=dizzyEyeAlpha(performance.now());if(dizzyMix>0){ctx.save();ctx.globalAlpha*=dizzyMix;drawDizzyEye(ctx,x,205,performance.now());ctx.restore();if(dizzyMix>=1)continue;}ctx.save();ctx.globalAlpha*=1-dizzyMix;ctx.fillStyle='#70455d';ctx.strokeStyle='#684438';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,205,32,34,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.save();ctx.translate(x,204);starPath(ctx,23);ctx.fillStyle='#fff0a2';ctx.fill();ctx.restore();ctx.fillStyle='white';ctx.beginPath();ctx.arc(x-14,190,5,0,Math.PI*2);ctx.fill();ctx.restore();}
 ctx.fillStyle='#974b53';ctx.strokeStyle='#714a3c';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(321,243);ctx.quadraticCurveTo(336,250,351,243);ctx.quadraticCurveTo(336,273,321,243);ctx.fill();ctx.stroke();ctx.restore();
}
const liftDevices=document.createElement('canvas');liftDevices.width=800;liftDevices.height=650;const liftDeviceCtx=liftDevices.getContext('2d');
function liftTailWag(now,amount,enabled=true){
 const strength=enabled?Math.max(0,Math.min(1,amount)):0,phase=now/1000*Math.PI*2*.85;
 return{x:Math.sin(phase)*50*strength,y:Math.sin(phase+.65)*18*strength,curl:Math.sin(phase-.45)*24*strength};
}
function paintDesktopLift(now,options={}){
 const l=options.pose||desktopLift,elapsed=(now-l.at)/1000,raw=options.pose?1:l.down?l.releaseFrom+(1-l.releaseFrom)*Math.min(1,elapsed/.42):l.releaseFrom*Math.max(0,1-elapsed/.42);l.amount=raw;if(!l.down&&raw===0){window.desktopInteractionLocked=false;mouseUntil=0;gripAmount=0;tracks.left=tracks.right=tracks.tail=null;positions.left={x:255,y:480};positions.right={x:415,y:480};motion='idle';lastActivity=now;nativeHover=false;window.chrome?.webview?.postMessage('lift-complete');return;}
 const u=raw*raw*raw*(raw*(raw*6-15)+10),mix=(a,b)=>a+(b-a)*u,dt=Math.min(.05,(now-l.frameAt)/1000||.025);l.frameAt=now;
 if(!options.pose)stepLiftSpring(l,dt,now);if(!l.down)captureLandingDefault();
 out.clearRect(0,0,window.desktopDeviceSizing?.width||800,window.desktopDeviceSizing?.height||650);if(!options.avatarOnly){drawCrispKeyboard(now);drawSharpMouse();drawMouseFeedback(now);}const avatarAlpha=1;out.save();out.globalAlpha=avatarAlpha;
 drawLiftCapeBack(out,l,u);const old=ctx;ctx=out;out.save();applyLiftBodyTransform(out,l,u);
 // The tail root follows the hips; the flexible tip wags while lifted and fades into landing.
 const wag=liftTailWag(now,u,!options.pose);
 out.save();out.lineCap='round';out.beginPath();out.moveTo(mix(430,415),mix(410,515));out.bezierCurveTo(mix(530,500)+l.angle*70+wag.x*.18,mix(440,565)+wag.y*.15,mix(585,570)+l.angle*90+wag.x*.7,mix(370,510)+wag.curl,mix(550,565)+l.angle*100+wag.x,mix(340,440)+wag.y);out.strokeStyle=PetArt.palette.bodyOutline;out.lineWidth=mix(25,20);out.stroke();out.strokeStyle='#fffaf4';out.lineWidth=mix(20,15);out.stroke();out.restore();
 // Short legs unfold from the hips, rather than appearing as detached feet.
 const legReveal=Math.max(0,(u-.2)/.8);
 for(const [x,side]of [[275,-1],[395,1]]){out.save();out.globalAlpha=legReveal;out.translate(x,mix(426,530));out.rotate(-l.angle*.4+side*.025*u);out.fillStyle=PetArt.palette.fur;out.strokeStyle=PetArt.palette.bodyOutline;out.lineWidth=2.4;out.beginPath();out.moveTo(-20,0);out.bezierCurveTo(-21,25*u,-19,48*u,-17,65*u);out.lineTo(17,65*u);out.bezierCurveTo(20,46*u,20,24*u,20,0);out.fill();out.stroke();out.translate(0,65*u);paw({x:0,y:0},0);out.restore();}
 out.fillStyle=PetArt.palette.fur;out.strokeStyle=PetArt.palette.bodyOutline;out.lineWidth=2.4;
 out.beginPath();out.moveTo(mix(270,260),mix(343,335));out.bezierCurveTo(mix(215,230),mix(355,375),mix(180,210),mix(430,475),mix(230,255),mix(444,530));out.bezierCurveTo(mix(270,280),mix(462,565),mix(400,390),mix(462,565),mix(440,415),mix(444,530));out.bezierCurveTo(mix(490,460),mix(430,475),mix(455,440),mix(355,375),mix(400,410),mix(343,335));out.closePath();out.fill();out.stroke();
 out.save();out.clip();out.fillStyle=PetArt.palette.shadow;out.beginPath();out.moveTo(170,310);out.lineTo(259,mix(343,355));out.bezierCurveTo(228,mix(388,420),229,mix(433,494),278,mix(443,531));out.bezierCurveTo(310,mix(452,551),385,mix(455,558),435,mix(439,531));out.lineTo(490,590);out.lineTo(170,590);out.closePath();out.fill();
 // A solid, softly shaped boundary matches the original two-tone artwork.
 drawLiftCapeShadow(out,u);out.restore();
 // Restore the body outline after clipped shadows, before placing the arms in front.
 out.beginPath();out.moveTo(mix(270,260),mix(343,335));out.bezierCurveTo(mix(215,230),mix(355,375),mix(180,210),mix(430,475),mix(230,255),mix(444,530));out.bezierCurveTo(mix(270,280),mix(462,565),mix(400,390),mix(462,565),mix(440,415),mix(444,530));out.bezierCurveTo(mix(490,460),mix(430,475),mix(455,440),mix(355,375),mix(400,410),mix(343,335));out.closePath();out.strokeStyle=PetArt.palette.bodyOutline;out.lineWidth=2.4;out.stroke();
 // The navel is bound to the belly coordinates and transforms with the torso.
 out.save();out.globalAlpha=Math.max(0,(u-.25)/.75);out.strokeStyle=PetArt.palette.bodyOutline;out.lineWidth=2.6;out.lineCap='round';const navelY=mix(419,485);out.beginPath();out.moveTo(331,navelY-4);out.lineTo(339,navelY+4);out.moveTo(339,navelY-4);out.lineTo(331,navelY+4);out.stroke();out.restore();
 const fromL=l.down?l.startLeft:{x:255,y:480},fromR=l.down?l.startRight:{x:415,y:480};
 for(const [slot,a,from,end]of [['left',{x:mix(265,267),y:mix(335,350)},fromL,{x:285,y:425}],['right',{x:mix(400,403),y:mix(335,350)},fromR,{x:385,y:425}]]){const p=liftArmTarget(a,from||{x:slot==='left'?255:415,y:480},end,u),angle=Math.atan2(a.x-p.x,p.y-a.y)*(1-u)+(slot==='left'?-.13:.13)*u;drawLiftShadedArm(out,a,p,angle,u,slot);}
 out.restore();ctx=old;
 extractDesktopHead(now,l.down?Math.min(1,elapsed/.18):(l.starFrom||0)*Math.max(0,1-elapsed/.22));out.save();applyLiftHeadTransform(out,l,u);out.fillStyle=PetArt.palette.fur;out.beginPath();out.roundRect(326,312,20,40,7);out.fill();drawCapeFront(out,70,490*475/740,520,90*475/740);out.drawImage(headOnly,0,0);out.restore();
 out.restore();if(avatarAlpha<1){out.save();out.globalAlpha=1-avatarAlpha;out.drawImage(actor,0,0);out.drawImage(palmLayer,0,0);out.restore();}
 if(!l.down)blendLandingDefault(smoothStep((elapsed-.28)/.16));
 // The final frame converges to the actual idle renderer before releasing input.
}
function stepLiftSpring(l,dt,now){
 dt=Math.max(0,Math.min(.05,dt));const active=l.down&&now-l.inputAt<80,target=active?Math.max(-.28,Math.min(.28,-l.inputX*.0115)):0,targetBob=active?Math.max(-17,Math.min(17,-l.inputY*.6)):0;
 const steps=Math.max(1,Math.ceil(dt/.008)),h=dt/steps;
 for(let i=0;i<steps;i++){l.angularVelocity+=((target-l.angle)*58-l.angularVelocity*9)*h;l.angle+=l.angularVelocity*h;l.bobVelocity+=((targetBob-l.bob)*65-l.bobVelocity*11)*h;l.bob+=l.bobVelocity*h;}
 l.inputX*=Math.exp(-dt*9);l.inputY*=Math.exp(-dt*9);
}
function liftArmTarget(shoulder,from,end,u){
 // Fold the paw inward early, then let the torso unfold. Limit reach throughout.
 const hand=1-Math.pow(1-u,3),p={x:from.x+(end.x-from.x)*hand,y:from.y+(end.y-from.y)*hand},dx=p.x-shoulder.x,dy=p.y-shoulder.y,distance=Math.hypot(dx,dy),reach=145-45*u;
 if(distance>reach){p.x=shoulder.x+dx/distance*reach;p.y=shoulder.y+dy/distance*reach;}return p;
}
const keyboardTravel=new Map();
function keyboardPalette(code){
 if(['Escape','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))return{top:'#f9d29e',bottom:'#e8ae73',rim:'#bf885b'};
 if(['Backspace','Tab','CapsLock','ShiftLeft','ShiftRight','ControlLeft','ControlRight','AltLeft','AltRight'].includes(code)||/^F[5-8]$/.test(code))return{top:'#f9d29e',bottom:'#e8ae73',rim:'#bf885b'};
 return{top:'#fff9e9',bottom:'#eee2ca',rim:'#cbb69b'};
}
function drawCrispKeyboard(now){
 const c=out,br=localRect(board),line=1/desktopPixelScale;
 c.save();c.beginPath();c.roundRect(br.x-2,br.y-2,br.w+4,br.h+5,15);c.fillStyle='#b28844';c.fill();
 const shell=c.createLinearGradient(0,br.y,0,br.y+br.h);shell.addColorStop(0,'#f4d68a');shell.addColorStop(1,'#deb254');c.beginPath();c.roundRect(br.x,br.y,br.w,br.h,14);c.fillStyle=shell;c.fill();c.strokeStyle='#a98042';c.lineWidth=line;c.stroke();
 c.beginPath();c.roundRect(br.x+5,br.y+5,br.w-10,br.h-11,11);c.fillStyle='#dfbf73';c.fill();c.strokeStyle='#f8de9d';c.stroke();
 for(const [code,k]of map){
  const r=localRect(k.b),pressed=down.has(code),pal=keyboardPalette(code),state=keyboardTravel.get(code)||{value:0,at:now},dt=Math.min(.05,Math.max(0,(now-state.at)/1000));state.value+=((pressed?1:0)-state.value)*(1-Math.exp(-dt*30));state.at=now;keyboardTravel.set(code,state);
  const x=Math.round(r.x*desktopPixelScale)/desktopPixelScale,y=Math.round(r.y*desktopPixelScale)/desktopPixelScale,travel=2.7*state.value,rad=Math.min(6,r.h*.26),inset=1.1;
  c.beginPath();c.roundRect(x,y+2,r.w,r.h,rad);c.fillStyle=pal.rim;c.fill();
  const cap=c.createLinearGradient(0,y,0,y+r.h);cap.addColorStop(0,pressed?'#f5d895':pal.top);cap.addColorStop(1,pressed?'#e7b769':pal.bottom);
  c.beginPath();c.roundRect(x+inset,y+travel,r.w-inset*2,r.h-3,rad);c.fillStyle=cap;c.fill();c.strokeStyle=pressed?'#b17b42':'#fff7e5';c.lineWidth=line*.8;c.stroke();
  c.save();c.translate(x+r.w/2,y+r.h/2-1+travel);if(catView)c.rotate(Math.PI);
  const short={Backspace:'Bksp',CapsLock:'Caps',ControlLeft:'Ctrl',ControlRight:'Ctrl',ShiftLeft:'Shift',ShiftRight:'Shift',MetaLeft:'Win',MetaRight:'Win',ContextMenu:'Menu',PrintScreen:'PrtSc',ScrollLock:'ScrLk',PageUp:'PgUp',PageDown:'PgDn',Space:'DAMIAO'};
  const label=window.Piano?.label(code)||short[code]||k.label.split('\n').pop().trim();c.fillStyle='#594737';c.textAlign='center';c.textBaseline='middle';c.font='600 '+(label.length===1?Math.max(9,8/desktopPixelScale):Math.max(6.5,6.5/desktopPixelScale))+'px "Segoe UI","Microsoft YaHei",sans-serif';c.fillText(label,0,0,r.w-3);
  if(code==='Space'){for(const side of [-1,1]){c.save();c.translate(side*r.w*.32,0);c.fillStyle='#e5b086';c.beginPath();c.ellipse(0,2,3.3,2.7,0,0,Math.PI*2);c.fill();for(const [tx,ty]of [[-3,-2],[0,-3],[3,-2]]){c.beginPath();c.arc(tx,ty,1.25,0,Math.PI*2);c.fill();}c.restore();}}
  c.restore();
 }
 c.fillStyle='#987753';c.font='6px "Segoe UI",sans-serif';c.textAlign='right';c.fillText('DAMIAO',br.x+br.w-12,br.y+br.h-5);c.restore();
}
function drawMouseFeedback(now){const mr=localRect(mouse);out.save();out.beginPath();out.roundRect(mr.x,mr.y,mr.w,mr.h,mr.w*.45);out.clip();
 for(const code of [0,2,1]){const b=document.querySelector('[data-mouse="'+code+'"]');if(!b||!b.classList.contains('down')&&now>mouseFlashes[code])continue;const r=localRect(b);out.save();out.fillStyle=code===0?'rgba(255,155,42,.7)':code===2?'rgba(241,121,102,.7)':'rgba(255,185,40,.8)';out.strokeStyle='#a65f25';out.lineWidth=1.2;out.beginPath();out.roundRect(r.x+1,r.y+1,r.w-2,r.h-2,3);out.fill();out.stroke();out.restore();}
 out.restore();
}
function updateDragDizzy(l,dx,dy,dt,now){
 dt=Math.max(8,dt);const speed=Math.hypot(dx,dy)*1000/dt,reversal=now-(l.lastDizzyAt||0)<150&&l.lastDizzyX&&dx*l.lastDizzyX<0&&speed>700;
 l.dizzyEnergy=(l.dizzyEnergy||0)*Math.exp(-dt/650)+Math.max(0,Math.min(1,(speed-700)/1800))*Math.min(150,dt)/1000+(reversal?.13:0);l.lastDizzyX=dx;l.lastDizzyAt=now;
 if(l.dizzyEnergy>.28&&(window.desktopDizzyStart<0||now>window.desktopDizzyUntil+600)){window.desktopDizzyStart=now;window.desktopDizzyUntil=now+1600;}
}
function drawDizzyEye(c,x,y,now){
 c.save();c.translate(x,y);const progress=Math.max(0,Math.min(1,(now-window.desktopDizzyStart)/1400));c.rotate(progress*Math.PI*4);c.strokeStyle='#714860';c.lineWidth=3.3;c.lineCap='round';c.beginPath();for(let i=0;i<=100;i++){const a=i/100*Math.PI*5,r=2+i/100*25;i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(r,0);}c.stroke();c.restore();
}
function dizzyEyeAlpha(now){
 if(now>=window.desktopDizzyUntil)return 0;
 return Math.min(1,Math.max(0,(window.desktopDizzyUntil-now)/200));
}
function drawSharpMouse(){
 const c=out,r=localRect(mouse),radius=r.w*.45,line=1/desktopPixelScale;
 c.save();c.beginPath();c.roundRect(r.x,r.y,r.w,r.h,radius);const shell=c.createLinearGradient(r.x,r.y,r.x+r.w,r.y+r.h);shell.addColorStop(0,'#f4d68a');shell.addColorStop(1,'#deb254');c.fillStyle=shell;c.shadowColor='#765d3640';c.shadowBlur=4;c.shadowOffsetY=3;c.fill();c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle='#a98042';c.lineWidth=line;c.stroke();c.clip();
 for(const code of [0,2]){const b=localRect(document.querySelector('[data-mouse="'+code+'"]'));const g=c.createLinearGradient(b.x,b.y,b.x,b.y+b.h);g.addColorStop(0,'#efe6cb');g.addColorStop(1,'#fffdf1');c.fillStyle=g;c.fillRect(b.x,b.y,b.w,b.h);c.strokeStyle='#c5ad7b';c.lineWidth=line;c.strokeRect(b.x,b.y,b.w,b.h);c.save();c.translate(b.x+b.w/2,b.y+b.h*.5);c.rotate(Math.PI);c.fillStyle='#806b3e';c.font='600 '+Math.max(7,6/desktopPixelScale)+'px "Segoe UI",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(code===0?'L':'R',0,0);c.restore();}
 const wheel=localRect(document.querySelector('.wheel'));c.fillStyle='#cf963b';c.beginPath();c.roundRect(wheel.x,wheel.y,wheel.w,wheel.h,wheel.w/2);c.fill();c.strokeStyle='#f8de9d';c.lineWidth=.65/desktopPixelScale;for(let i=1;i<5;i++){const y=wheel.y+wheel.h*i/5;c.beginPath();c.moveTo(wheel.x+1,y);c.lineTo(wheel.x+wheel.w-1,y);c.stroke();}
 c.save();c.translate(r.x+r.w/2,r.y+r.h*.16);c.rotate(Math.PI);c.fillStyle='#8c682f';c.font='600 '+Math.max(5.5,5/desktopPixelScale)+'px "Segoe UI",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('DAMIAO',0,0,r.w*.78);c.restore();c.restore();
}
function applyLiftHeadTransform(c,l,u){
 const initial=l.down?(l.startAngle||0):0,remaining=l.down?1-u:0;
 // Start with the exact idle/grip pivot, then ease into the lifted head sway.
 c.translate(335-10*(l.startGrip||0)*remaining,450);c.rotate(initial*remaining);c.translate(-335,-450);c.translate(335,95);c.rotate(l.angle*u*.18);c.translate(-335,-95);c.translate(0,(l.startBreath||0)*remaining);
}
function applyLiftBodyTransform(c,l,u){
 // Inherit the head transform first, then bend below its fixed neck attachment.
 applyLiftHeadTransform(c,l,u);c.translate(335,315);c.rotate(l.angle*u*.82);c.scale(1,1+l.bob/170*u);c.translate(-335,-315);
}
const seeking={active:false,returnAt:0,lastMouse:performance.now(),amount:0,start:0,stopPhase:0,lastAny:performance.now()};
function seekInput(){if((seeking.simAt||seeking.pendingWake)&&performance.now()>=(seeking.demoGraceUntil||0)){seeking.simAt=0;seeking.pendingWake=false;window.seekWakeNoSmile=false;seeking.lastMouse=performance.now();return false;}if(performance.now()<(seeking.demoGraceUntil||0))return true;if(seeking.active){seeking.stopPose=seeking.lastPose?{...seeking.lastPose}:null;seeking.active=false;seeking.demoTap=false;seeking.returnAt=performance.now();motion='pet';motionUntil=seeking.returnAt+2300;mouseUntil=0;tracks.left=tracks.right=tracks.tail=null;return true;}return seeking.returnAt&&performance.now()-seeking.returnAt<2300;}
let seekSequence=null;
function seekWantsGlass(now){return!!seeking.demoTap||now-seeking.lastAny>=300000;}
function glassReachStages(raised){return{rest:1-smoothStep(raised/.42),reach:smoothStep((raised-.42)/.58)};}
function atGlassAnchor(c,p,scale,draw){c.save();c.translate(p.x,p.y);c.scale(scale,scale);c.translate(-p.x,-p.y);draw();c.restore();}
function glassOpeningPose(p,opening,progress,side){
 const travel=smoothStep(progress),arc=Math.sin(Math.PI*travel)*8;
 return{x:opening.x+(p.x-opening.x)*travel+(side==='left'?-arc:arc),y:opening.y+(p.y-opening.y)*travel,scale:smoothStep(progress/.28),clearance:110*smoothStep(progress/.55)};
}
function atGlassOpening(c,p,opening,progress,side,tilt,front,draw){
 const pose=glassOpeningPose(p,opening,progress,side);c.save();
 if(front&&progress<.55){
  const cos=Math.cos(tilt),sin=Math.sin(tilt);c.beginPath();
  for(const [i,v]of [[-1000,-1000],[1000,-1000],[1000,pose.clearance],[-1000,pose.clearance]].entries()){
   const x=opening.x+v[0]*cos-v[1]*sin,y=opening.y+v[0]*sin+v[1]*cos;i?c.lineTo(x,y):c.moveTo(x,y);
  }c.closePath();c.clip();
 }
 c.translate(pose.x,pose.y);c.scale(pose.scale,pose.scale);c.translate(-p.x,-p.y);draw();c.restore();
}
function newSeekSegment(side,fromTilt,tapMode,index,streak){
 const questionCount=tapMode&&index===0?0:1+Math.floor(Math.random()*4),questionPeriod=2200+Math.random()*850,tapCount=tapMode?1+Math.floor(Math.random()*4):0,tapPeriod=1100+Math.random()*550,pause=350+Math.random()*650;
 return{side,fromTilt,angle:.14+Math.random()*.045,questionCount,questionPeriod,tapCount,tapPeriod,streak,duration:650+questionCount*questionPeriod+(tapCount?500+tapCount*tapPeriod+550:0)+pause};
}
function seekPose(ms,tapMode=false){
 const key=seeking.start+':'+tapMode;
 if(!seekSequence||seekSequence.key!==key||ms<seekSequence.lastMs){
  const previous=seeking.lastPose,side=previous?.side||(Math.random()<.5?-1:1);
  seekSequence={key,at:ms,lastMs:ms,index:0,segment:newSeekSegment(side,previous?.tilt||0,tapMode,0,1)};
 }
 const state=seekSequence;state.lastMs=ms;let guard=0;
 while(ms-state.at>=state.segment.duration&&guard++<32){
  const old=state.segment;state.at+=old.duration;state.index++;
  const same=old.streak<3&&Math.random()<.58,side=same?old.side:-old.side;
  state.segment=newSeekSegment(side,old.side*old.angle,tapMode,state.index,same?old.streak+1:1);
 }
 if(guard>=32)state.at=ms;
 const s=state.segment,t=Math.max(0,ms-state.at),q=t-650,qEnd=s.questionCount*s.questionPeriod,tapAt=q-qEnd,tapEnd=500+s.tapCount*s.tapPeriod,question=q>=0&&q<qEnd,phase=question?(q%s.questionPeriod)/s.questionPeriod*3.6:0;
 const tapLift=s.tapCount&&tapAt>=0?smoothStep(tapAt/500)*(1-smoothStep((tapAt-tapEnd)/550)):0;
 return{side:s.side,phase,blinkPhase:(Math.max(0,q)%s.questionPeriod)/s.questionPeriod*3.6,tilt:s.fromTilt+(s.side*s.angle-s.fromTilt)*smoothStep(t/650),tapLift,tapBeat:tapAt>=500&&tapAt<tapEnd?glassTapPulse((tapAt-500)/s.tapPeriod*1450):0};
}
function paintSeeking(now){if(desktopLift.down||window.desktopInteractionLocked||window.desktopDock?.amount>0||dockExit.active)return;if(seeking.simAt){if(now<seeking.simAt)return;seeking.simAt=0;seeking.lastMouse=now-180001;requestForcedSeeking(now);}if(seeking.pendingWake){if(now<seeking.wakeEnd)return;seeking.pendingWake=false;window.seekWakeNoSmile=false;seeking.active=true;seeking.start=now;lastActivity=now;}
 if(!seeking.active&&!seeking.returnAt&&now-seeking.lastAny>=180000&&!desktopLift.down&&!window.desktopInteractionLocked){requestForcedSeeking(now);if(seeking.pendingWake)return;}
 if(!seeking.active&&!seeking.returnAt)return;if(!seeking.start)seeking.start=now;
 if(!seeking.active&&now-seeking.returnAt>=2300){seeking.returnAt=0;seeking.start=0;seeking.demoTap=false;seeking.lastMouse=now;seeking.amount=0;gaze.tx=window.mouseGazeEnabled===false?0:pointerGaze.x;gaze.ty=window.mouseGazeEnabled===false?0:pointerGaze.y;motion='idle';lastActivity=now;return;}
 const returning=!!seeking.returnAt,u=returning?1-smoothStep((now-seeking.returnAt)/2300):smoothStep((now-seeking.start)/700),pose=returning?(seeking.stopPose||{side:-1,phase:0,tilt:0,tapLift:0}):seekPose(now-seeking.start,seekWantsGlass(now));seeking.amount=u;if(!returning)seeking.lastPose={...pose};
 gaze.x=gaze.y=gaze.tx=gaze.ty=0;
 motion=returning?'pet':'idle';motionUntil=now+100;lastActivity=now;mouseUntil=0;gripAmount=0;tracks.left=tracks.right=tracks.tail=null;
 // Replace the actor completely; exactly two arms exist in this scene.
 out.clearRect(0,0,window.desktopDeviceSizing?.width||800,window.desktopDeviceSizing?.height||650);drawCrispKeyboard(now);drawSharpMouse();drawMouseFeedback(now);
 out.save();applySeekTransform(out,pose,u);drawCapeRear(out);out.fillStyle=PetArt.palette.fur;out.strokeStyle=PetArt.palette.bodyOutline;out.lineWidth=2.4;out.beginPath();out.moveTo(235,325);out.bezierCurveTo(185,350,175,420,210,448);out.bezierCurveTo(255,480,415,480,460,448);out.bezierCurveTo(495,420,485,350,435,325);out.closePath();out.fill();out.stroke();out.restore();
 drawCrispKeyboard(now);drawSharpMouse();drawMouseFeedback(now);
 const old=ctx;ctx=out;const beat=returning?0:pose.tapBeat||0,raise=(pose.tapLift||0)*(returning?u:1),tapSide=pose.side<0?'right':'left';let tapArm=null;
 for(const slot of ['left','right']){
  const r=slot===tapSide?raise:0,a=seekShoulder(shoulders[slot].x,shoulders[slot].y,pose,u),opening=seekShoulder(shoulders[slot].x,354,pose,u),rest={x:slot==='left'?255:415,y:480},p=seekShoulder(slot==='left'?270:400,270-16*beat,pose,u),stage=glassReachStages(r);
  if(stage.rest>0)atGlassAnchor(out,opening,stage.rest,()=>{limb(a,rest,0);paw(rest,0);});
  if(stage.reach>0){atGlassOpening(out,p,opening,stage.reach,slot,pose.tilt*u,false,()=>drawSeekingArm(out,a,p,slot,1,false,beat));tapArm={a,p,opening,slot,progress:stage.reach,tilt:pose.tilt*u};}
 }
 ctx=old;extractDesktopHead(now);if(!returning)paintConcernHead(now,pose.blinkPhase??pose.phase);out.save();applySeekTransform(out,pose,u);out.save();out.translate(335,314);out.scale(1,1-.12*raise);out.translate(-335,-314);drawCapeFront(out,70,490*475/740,520,90*475/740);out.restore();out.drawImage(headOnly,0,0);out.restore();
 if(tapArm)atGlassOpening(out,tapArm.p,tapArm.opening,tapArm.progress,tapArm.slot,tapArm.tilt,true,()=>{drawSeekingArm(out,tapArm.a,tapArm.p,tapArm.slot,1,true,beat);drawGlassPaw(out,tapArm.p,beat,1,tapArm.slot);});
 if(!returning&&pose.phase>.9&&pose.phase<2.9){out.save();applySeekTransform(out,pose,u);for(let i=0;i<3;i++){const alpha=smoothStep((pose.phase-.9-i*.28)/.2)*Math.min(1,(2.9-pose.phase)/.3),a=(pose.side<0?-.75:-2.79)+i*.2;out.save();out.globalAlpha=alpha*u;out.translate(335+330*Math.cos(a),205+185*Math.sin(a));out.rotate((i-1)*.14);out.scale(i===1?1.1:.75,i===1?1.1:.75);drawRoundQuestion(out);out.restore();}out.restore();}
}
window.demoSeeking=function(){
 if(desktopLift.down||window.desktopInteractionLocked)return;
 window.resetAnimationDemo();
 seeking.active=true;seeking.start=performance.now();seeking.returnAt=0;seeking.amount=0;seeking.demoGraceUntil=performance.now()+1000;
 motion='idle';mouseUntil=0;gripAmount=0;tracks.left=tracks.right=tracks.tail=null;lastActivity=performance.now();
};
window.resetAnimationDemo=function(){
 if(desktopLift.down)window.setDesktopLift(false);
 clearTimeout(window.animationDemoTimer);window.seekWakeNoSmile=false;seekSequence=null;seeking.lastPose=seeking.stopPose=null;
 const now=performance.now();Object.assign(seeking,{active:false,returnAt:0,start:0,amount:0,simAt:0,pendingWake:false,demoGraceUntil:0,demoTap:false,lastMouse:now,lastAny:now});
 tracks.left=tracks.right=tracks.tail=null;mouseUntil=0;gripAmount=0;release();mouseRelease();motion='idle';motionUntil=0;wakeAt=-10000;lastActivity=now;
};
window.demoGlassSeeking=function(){
 if(desktopLift.down||window.desktopInteractionLocked)return;
 window.demoSeeking();seeking.demoTap=true;seeking.lastAny=performance.now()-300001;
};
function drawRoundQuestion(c){
 c.lineCap='round';c.lineJoin='round';const path=()=>{c.beginPath();c.moveTo(-10,-17);c.bezierCurveTo(-10,-34,16,-34,14,-18);c.bezierCurveTo(13,-10,1,-10,1,-1);};for(const [color,width]of [['#805638',12],['#ffd47b',7]]){path();c.strokeStyle=color;c.lineWidth=width;c.stroke();}c.beginPath();c.arc(1,12,5,0,Math.PI*2);c.fillStyle='#ffd47b';c.fill();c.strokeStyle='#805638';c.lineWidth=2.5;c.stroke();
}
function paintConcernHead(now,phase=0){
 const old=ctx;ctx=headCtx;headCtx.save();headCtx.globalCompositeOperation='source-atop';headCtx.drawImage(characterAtlas(),0,0,656,740,70,0,520,475);headCtx.globalCompositeOperation='source-over';
 for(const x of [273,399]){headCtx.save();headCtx.beginPath();headCtx.ellipse(x,164,40,17,0,0,Math.PI*2);headCtx.clip();headCtx.drawImage(characterAtlas(),(x-40-70)*656/520,285,80*656/520,34*740/475,x-40,147,80,34);headCtx.restore();}
 const open=eyeOpen;eyeOpen=.88*(1-seekBlinkAmount(phase));faceLayer(now,0,0,0,false,1);eyeOpen=open;headCtx.save();applyHeadProportions(headCtx);headCtx.strokeStyle='#714a3c';headCtx.lineWidth=3;headCtx.lineCap='round';headCtx.beginPath();headCtx.moveTo(244,168);headCtx.quadraticCurveTo(270,174,299,153);headCtx.moveTo(373,153);headCtx.quadraticCurveTo(402,174,428,168);headCtx.stroke();headCtx.restore();headCtx.restore();ctx=old;
}
let glassAudio=null,lastGlassBeat=-1;
function glassPalmScale(raised,press){
 const energy=press<0?1+press*.75:1+press*.28,base=1+.3*raised;
 return{x:1.05*base*energy,y:.88*base*energy*(1-Math.max(0,press)*.13)};
}
function drawGlassPaw(c,p,press,raised,slot='left'){
 // Screen-right is DAMIAO's anatomical left: mirror palm, toes and pads together.
 if(slot==='right'){c.save();c.translate(2*p.x,0);c.scale(-1,1);drawGlassPaw(c,p,press,raised,'left');c.restore();return;}
 c.save();c.translate(p.x,p.y);c.rotate(seekPalmAngle(raised));const palmScale=glassPalmScale(raised,press);c.scale(palmScale.x,palmScale.y);
 // Reinforce the visible palm edge after the costume pass, leaving the wrist open.
 c.beginPath();c.moveTo(-17,29);c.bezierCurveTo(-22,21,-27,4,-25,-15);c.bezierCurveTo(-29,-29,-19,-39,-12,-34);c.bezierCurveTo(-12,-48,5,-49,10,-36);c.bezierCurveTo(21,-44,33,-32,26,-20);c.bezierCurveTo(40,-17,37,1,27,5);c.bezierCurveTo(24,17,20,25,17,29);c.strokeStyle=PetArt.palette.bodyOutline;c.lineWidth=2.1;c.lineCap='round';c.lineJoin='round';c.stroke();
 const contact=smoothStep((Math.max(0,press)-.35)/.65);
 for(const [x,y,rx,ry]of [[-15,-23,5.5,8],[1,-32,6.5,9],[18,-24,6,8],[27,-7,5.5,7]])drawGlassPad(c,x*(1+.055*contact),y+(y<0?-1:1)*contact*.7,rx,ry,contact,false);
 drawGlassPad(c,0,1,1,1,contact,true);c.restore();
 if(press>.6&&raised>.8)drawPawImpact(c,p,press);if(press>.85&&raised>.8&&performance.now()-lastGlassBeat>450){lastGlassBeat=performance.now();playGlassPong();}
}
function drawGlassPad(c,x,y,rx,ry,contact,central){
 c.save();c.translate(x,y);if(!central)c.rotate(.2);
 c.scale(1+.14*contact,1-.12*contact);
 const path=new Path2D();if(central){path.moveTo(-15,9);path.bezierCurveTo(-22,1,-7,-14,3,-13);path.bezierCurveTo(13,-12,23,5,15,12);path.quadraticCurveTo(0,18,-15,9);path.closePath();}else path.ellipse(0,0,rx,ry,0,0,Math.PI*2);
 const top=central?-13:-ry,bottom=central?17:ry;
 const color=c.createLinearGradient(-5,top,6,bottom);color.addColorStop(0,'#ffe5cb');color.addColorStop(.55,'#f1c9a5');color.addColorStop(1,'#dfa780');
 c.shadowColor='rgba(128,89,75,.22)';c.shadowOffsetY=1.5-contact;c.shadowBlur=1.5-contact*.7;c.fillStyle=color;c.fill(path);c.shadowBlur=0;c.shadowOffsetY=0;
 c.save();c.clip(path);c.fillStyle='rgba(201,137,96,.26)';c.beginPath();c.moveTo(central?-22:-rx-1,bottom*.1);c.quadraticCurveTo(0,bottom*1.1,central?24:rx+1,bottom*.2);c.lineTo(central?24:rx+1,bottom+2);c.lineTo(central?-22:-rx-1,bottom+2);c.closePath();c.fill();c.restore();
 c.strokeStyle=PetArt.palette.padOutline;c.lineWidth=.65;c.stroke(path);
 c.save();c.clip(path);c.strokeStyle='rgba(255,249,238,.85)';c.lineWidth=central?1.7:1.15;c.lineCap='round';c.beginPath();if(central){c.moveTo(-10,-1);c.quadraticCurveTo(-5,-9,3,-9);}else{c.moveTo(-rx*.55,-ry*.15);c.quadraticCurveTo(-rx*.45,-ry*.65,rx*.05,-ry*.65);}c.stroke();c.restore();
 c.restore();
}
function drawCuteToe(c,x,y,rx,ry,angle){
 c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fillStyle='#f4aac2';c.fill();c.clip();c.fillStyle='#e58fac';c.beginPath();c.moveTo(rx,-ry/2);c.quadraticCurveTo(rx/2,ry,-rx,ry);c.lineTo(rx,ry);c.fill();c.strokeStyle='#ffe1eb';c.lineWidth=2;c.beginPath();c.moveTo(-rx*.6,-ry*.25);c.quadraticCurveTo(-rx*.4,-ry*.65,0,-ry*.7);c.stroke();c.restore();
}
function playGlassPong(){
 if(!tapSoundEnabled)return;try{glassAudio??=new(window.AudioContext||window.webkitAudioContext)();glassAudio.resume();const t=glassAudio.currentTime;for(const [freq,delay]of [[510,0],[760,.025]]){const o=glassAudio.createOscillator(),g=glassAudio.createGain();o.type='sine';o.frequency.setValueAtTime(freq,t+delay);o.frequency.exponentialRampToValueAtTime(freq*.62,t+delay+.12);g.gain.setValueAtTime(.001,t+delay);g.gain.linearRampToValueAtTime(.055,t+delay+.008);g.gain.exponentialRampToValueAtTime(.001,t+delay+.16);o.connect(g);g.connect(glassAudio.destination);o.start(t+delay);o.stop(t+delay+.18);o.onended=()=>{o.disconnect();g.disconnect();};}}catch{}
}
const landingDefault=document.createElement('canvas'),landingMix=document.createElement('canvas');
function captureLandingDefault(){
 if(landingDefault.width!==output.width||landingDefault.height!==output.height){landingDefault.width=landingMix.width=output.width;landingDefault.height=landingMix.height=output.height;}
 const c=landingDefault.getContext('2d');c.clearRect(0,0,output.width,output.height);c.drawImage(output,0,0);
}
function blendLandingDefault(weight){
 if(weight<=0)return;const c=landingMix.getContext('2d');c.clearRect(0,0,output.width,output.height);c.globalCompositeOperation='source-over';c.globalAlpha=1-weight;c.drawImage(output,0,0);c.globalCompositeOperation='lighter';c.globalAlpha=weight;c.drawImage(landingDefault,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 out.save();out.setTransform(1,0,0,1,0,0);out.clearRect(0,0,output.width,output.height);out.drawImage(landingMix,0,0);out.restore();
}
function applySeekTransform(c,pose,u){c.translate(335,316+45*u);c.rotate(pose.tilt*u);c.scale(1+.1*u,1+.08*u);c.translate(-335,-316);}
function seekShoulder(x,y,pose,u){const a=pose.tilt*u,dx=(x-335)*(1+.1*u),dy=(y-316)*(1+.08*u);return{x:335+dx*Math.cos(a)-dy*Math.sin(a),y:316+45*u+dx*Math.sin(a)+dy*Math.cos(a)};}
function glassTapPulse(ms){
 const q=(ms%1450)/1450;
 if(q<.26)return -.18*Math.sin(q/.26*Math.PI);
 if(q<.38)return smoothStep((q-.26)/.12);
 if(q<.48)return 1;
 if(q<.72)return 1-smoothStep((q-.48)/.24);
 return 0;
}
function drawPawImpact(c,p,press){
 // Glass contact is expressed through expanding rings and short impact rays, without text.
 const alpha=Math.max(0,(press-.6)/.4);c.save();c.translate(p.x,p.y);c.globalAlpha=alpha*.65;c.strokeStyle='#f9d9aa';c.lineWidth=2.4;
 for(const radius of [49,60]){c.beginPath();c.ellipse(0,0,radius*(1+(1-press)*.3),radius*.78,0,0,Math.PI*2);c.stroke();}
 c.strokeStyle='#d9ad79';c.lineCap='round';for(let i=0;i<6;i++){const a=i*Math.PI/3+.2;c.beginPath();c.moveTo(Math.cos(a)*66,Math.sin(a)*55);c.lineTo(Math.cos(a)*77,Math.sin(a)*65);c.stroke();}c.restore();
}
function glassArmGeometry(a,p,slot,raised,press){
 const angle=seekPalmAngle(raised),size=glassPalmScale(raised,press),cos=Math.cos(angle),sin=Math.sin(angle),tr=(x,y)=>({x:p.x+x*size.x*cos-y*size.y*sin,y:p.y+x*size.x*sin+y*size.y*cos}),wrist=tr(0,29),side=slot==='right'?1:-1;
 // A soft outward/downward elbow pole cannot flip when the wrist passes the shoulder.
 const fold=smoothStep((raised-.15)/.6),rest={x:a.x+(wrist.x-a.x)*.62,y:a.y+(wrist.y-a.y)*.62},bent={x:a.x+(wrist.x-a.x)*.48+side*24,y:Math.max(a.y,wrist.y)+22},elbow={x:rest.x+(bent.x-rest.x)*fold,y:rest.y+(bent.y-rest.y)*fold},edge=(v,w)=>({x:v.x+w*cos,y:v.y+w*sin}),length=Math.hypot(elbow.x-wrist.x,elbow.y-wrist.y)||1,cap={x:(elbow.x-wrist.x)/length,y:(elbow.y-wrist.y)/length};
 return{tr,wrist,elbow,cap,left:tr(-17,29),right:tr(17,29),lc:tr(-17,44),rc:tr(17,44),l:edge(a,-25),r:edge(a,25),el:edge(elbow,-22),er:edge(elbow,22)};
}
function drawSeekingArm(c,a,p,slot,raised,forearmOnly=false,press=0){
 if(raised<=0){const old=ctx;ctx=c;limb(a,p,0);ctx=old;return;}
 if(slot==='right'){
  c.save();c.translate(2*p.x,0);c.scale(-1,1);
  drawSeekingArm(c,{x:2*p.x-a.x,y:a.y},p,'left',raised,forearmOnly,press);c.restore();return;
 }
 const g=glassArmGeometry(a,p,slot,raised,press),{tr,left,right,lc,rc,l,r,el,er}=g;
 if(!forearmOnly){
  // Draw only the upper connector behind the costume, never a second palm or forearm.
  const dx=g.elbow.x-a.x,dy=g.elbow.y-a.y,length=Math.hypot(dx,dy)||1,nx=dy/length,ny=-dx/length,left={x:a.x-21*nx,y:a.y-21*ny},right={x:a.x+21*nx,y:a.y+21*ny},endL={x:g.elbow.x-10*nx,y:g.elbow.y-10*ny},endR={x:g.elbow.x+10*nx,y:g.elbow.y+10*ny};
  c.save();c.beginPath();c.moveTo(left.x,left.y);c.lineTo(endL.x,endL.y);c.lineTo(endR.x,endR.y);c.lineTo(right.x,right.y);c.closePath();c.fillStyle=PetArt.palette.fur;c.fill();c.beginPath();c.moveTo(left.x,left.y);c.lineTo(endL.x,endL.y);c.moveTo(right.x,right.y);c.lineTo(endR.x,endR.y);c.strokeStyle=PetArt.palette.bodyOutline;c.lineWidth=2.2;c.lineCap='round';c.stroke();c.restore();return;
 }
 const curve=(x1,y1,x2,y2,x3,y3)=>{const b=tr(x1,y1),d=tr(x2,y2),e=tr(x3,y3);c.bezierCurveTo(b.x,b.y,d.x,d.y,e.x,e.y);};
 const trace=()=>{
  c.beginPath();c.moveTo(el.x,el.y);c.bezierCurveTo(el.x-g.cap.x*20,el.y-g.cap.y*20,lc.x,lc.y,left.x,left.y);
  curve(-22,21,-27,4,-25,-15);curve(-29,-29,-19,-39,-12,-34);curve(-12,-48,5,-49,10,-36);curve(21,-44,33,-32,26,-20);curve(40,-17,37,1,27,5);curve(24,17,20,25,17,29);
  c.bezierCurveTo(rc.x,rc.y,er.x-g.cap.x*20,er.y-g.cap.y*20,er.x,er.y);c.bezierCurveTo(er.x+g.cap.x*24,er.y+g.cap.y*24,el.x+g.cap.x*24,el.y+g.cap.y*24,el.x,el.y);c.closePath();
 };
 c.save();trace();c.fillStyle=PetArt.palette.fur;c.fill();c.save();c.clip();
 const inner=tr(9,29);c.fillStyle=PetArt.palette.shadow;c.beginPath();c.moveTo(er.x,er.y);c.quadraticCurveTo(rc.x,rc.y,right.x,right.y);c.lineTo(inner.x,inner.y);c.quadraticCurveTo(g.elbow.x+8,g.elbow.y,g.elbow.x,g.elbow.y+15);c.closePath();c.fill();c.restore();
 // Canvas save/restore does not restore paths: trace the limb again, never stroke its shadow.
 trace();c.strokeStyle=PetArt.palette.bodyOutline;c.lineWidth=2.4;c.lineCap='round';c.lineJoin='round';c.stroke();c.restore();
}
const liftArmShading=document.createElement('canvas');liftArmShading.width=800;liftArmShading.height=650;
function drawLiftShadedArm(c,a,p,angle,u,slot){
 const root={x:a.x+(335-a.x)*.12*u,y:a.y-22*u},layer=liftArmShading.getContext('2d'),old=ctx;layer.clearRect(0,0,800,650);ctx=layer;drawLiftArmSide(root,p,angle,false,slot);ctx=old;
 // The cape's short cast shadow continues across both upper arms.
 layer.save();layer.globalCompositeOperation='source-atop';drawLiftCapeShadow(layer,u);layer.restore();ctx=layer;drawLiftArmSide(root,p,angle,true,slot);ctx=old;c.drawImage(liftArmShading,0,0);
}
function questionOrbit(angle,radius){return{x:335+radius*Math.cos(angle),y:205+radius*Math.sin(angle)};}
function resetDesktopFrame(){
 // Clear transforms, clips, alpha and the save stack left by interrupted poses.
 if(typeof out.reset==='function')out.reset();else output.width=output.width;
 out.setTransform(desktopPixelScale,0,0,desktopPixelScale,0,0);out.globalAlpha=1;out.globalCompositeOperation='source-over';ctx=mainCtx;
}
function drawLiftArmContour(a,p,angle,outlineOnly){
 const tr=(x,y)=>({x:p.x+x*Math.cos(angle)-y*Math.sin(angle),y:p.y+x*Math.sin(angle)+y*Math.cos(angle)}),l=tr(-15,-22),upper=tr(27,-15);
 const curve=(x1,y1,x2,y2,x3,y3)=>{const u=tr(x1,y1),v=tr(x2,y2),w=tr(x3,y3);ctx.bezierCurveTo(u.x,u.y,v.x,v.y,w.x,w.y);};
 const dx=p.x-a.x,dy=p.y-a.y,len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len,tx=dx/len,ty=dy/len,left={x:a.x-24*nx,y:a.y-24*ny},right={x:a.x+24*nx,y:a.y+24*ny},bend=Math.min(40,len*.32);
 ctx.save();ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.bezierCurveTo(left.x+tx*bend,left.y+ty*bend,l.x-tx*12,l.y-ty*12,l.x,l.y);
 curve(-24,-18,-28,-9,-26,1);curve(-25,13,-15,16,-9,11);curve(-4,18,6,18,11,11);curve(21,16,28,8,27,-1);
 // Continue upward from the palm side without an intermediate inward wrist point.
 ctx.bezierCurveTo(upper.x,upper.y,right.x+tx*bend,right.y+ty*bend,right.x,right.y);if(!outlineOnly){ctx.fillStyle=PetArt.palette.fur;ctx.fill();}ctx.strokeStyle=PetArt.palette.bodyOutline;ctx.lineWidth=2.2;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
 ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(-9,11);ctx.quadraticCurveTo(-7,7,-9,1);ctx.moveTo(11,11);ctx.quadraticCurveTo(13,7,11,1);ctx.stroke();ctx.restore();
}
function drawLiftArmSide(a,p,angle,outlineOnly,slot){
 if(slot!=='left'){drawLiftArmContour(a,p,angle,outlineOnly);return;}
 // Screen-left is DAMIAO's anatomical right paw, mirrored about its own wrist.
 ctx.save();ctx.translate(2*p.x,0);ctx.scale(-1,1);drawLiftArmContour({x:2*p.x-a.x,y:a.y},p,-angle,outlineOnly);ctx.restore();
}
function seekBlinkAmount(phase){
 let amount=0;for(const center of [1.05,1.58]){const t=(phase-center+.12)/.24;if(t>=0&&t<=1)amount=Math.max(amount,Math.sin(t*Math.PI)**2);}return amount;
}
function seekPalmAngle(raised){
 // Rotate the resting down-facing paw into a forward-facing pad as it lifts.
 return Math.PI*(1-smoothStep(raised/.7))+.1*raised;
}
function requestForcedSeeking(now){
 if(motion==='sleep'||motion==='wake'){
  window.seekWakeNoSmile=true;if(motion==='sleep')setMotion('wake');seeking.pendingWake=true;seeking.wakeEnd=motionUntil;seeking.active=false;return;
 }
 seeking.active=true;seeking.start=now;seeking.returnAt=0;
}
window.demoSleepToSeeking=function(){
 if(desktopLift.down||window.desktopInteractionLocked)return;
 const now=performance.now();seeking.active=false;seeking.returnAt=0;seeking.start=0;seeking.pendingWake=false;seeking.lastMouse=now;seeking.simAt=now+2600;seeking.demoGraceUntil=now+7200;window.seekWakeNoSmile=true;tracks.left=tracks.right=tracks.tail=null;mouseUntil=0;setMotion('sleep');
};
