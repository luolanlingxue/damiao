const actor=document.querySelector('#actor'),mainCtx=actor.getContext('2d'),parts=new Image();let ctx=mainCtx;const armLayer=document.createElement('canvas');armLayer.width=800;armLayer.height=650;const armCtx=armLayer.getContext('2d');parts.src='expression-base-v1.png';
const palmLayer=document.createElement('canvas');palmLayer.width=800;palmLayer.height=650;palmLayer.setAttribute('aria-hidden','true');palmLayer.style.cssText='position:absolute;left:0;top:0;width:800px;height:650px;pointer-events:none;z-index:21';actor.after(palmLayer);const palmCtx=palmLayer.getContext('2d');
let loaded=false,motion='idle',motionUntil=0,tailMode='smart',nextBlink=performance.now()+2000,blinkUntil=0,wakeAt=-10000,mouseUntil=0,lastFrame=0;
let fpsFrames=0,fpsStart=performance.now();const fpsLabel=document.createElement('span');fpsLabel.style.cssText='font-size:12px;color:#887765;align-self:center';document.querySelector('.motion-tools').append(fpsLabel);const SLEEP_DELAY=60000;let lastActivity=performance.now();
function activity(){lastActivity=performance.now();if(motion==='sleep')setMotion('wake');}
for(const event of ['pointerdown','pointermove','keydown','wheel'])document.addEventListener(event,activity,{passive:true});
const tracks={left:null,right:null,tail:null},positions={left:{x:255,y:480},right:{x:415,y:480}},shoulders=PetArt.anchors.shoulders;
parts.onload=()=>loaded=true;parts.onerror=()=>document.querySelector('#pressed').textContent='素材加载失败，请刷新。';
const rightKeys=new Set(['Enter','NumpadEnter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Insert','Delete','Home','End','PageUp','PageDown','PrintScreen','ScrollLock','Pause']);
function rawLocalRect(el){const s=document.querySelector('.scene').getBoundingClientRect(),r=el.getBoundingClientRect();return{x:r.left-s.left,y:r.top-s.top,w:r.width,h:r.height};}
function restingMouseRect(size){if(!size.mouseRestRect){const translate=mouse.style.translate;try{mouse.style.translate='none';size.mouseRestRect=rawLocalRect(mouse);}finally{mouse.style.translate=translate;}}return size.mouseRestRect;}
function localRect(el){const r=rawLocalRect(el),size=window.desktopDeviceSizing;if(!size||window.desktopCapturingAssets)return r;if(el===board||board.contains(el)){const base=rawLocalRect(board),mr=restingMouseRect(size),scaledMouse=DeviceSizing.project(mr,mr,size.mouseRatio,true),projected=DeviceSizing.project(r,base,size.keyboardRatio);projected.x+=Math.max(0,scaledMouse.x+scaledMouse.w+12+18*.56-base.x);return projected;}if(el===mouse||mouse.contains(el))return DeviceSizing.project(r,rawLocalRect(mouse),size.mouseRatio,true);return r;}
function target(code){const k=map.get(code);if(!k)return null;const r=localRect(k.b);return{x:r.x+r.w/2,y:r.y+r.h/2};}
function setMotion(value){if(window.desktopInteractionLocked&&value!=="idle")return;if(value==='wake'&&motion==='wake')return;lastActivity=performance.now();if(motion==='sleep'&&value!=='sleep'){wakeAt=performance.now();wakeTailStart=tailRest;tracks.left=tracks.right=tracks.tail=null;eyeOpen=.02;popSound();motion='wake';motionUntil=wakeAt+3900;return;}motion=value;motionUntil=performance.now()+(value==='pet'?2000:1000);if(value==='wake'){wakeAt=performance.now();wakeTailStart=tailRest;tracks.left=tracks.right=tracks.tail=null;eyeOpen=.02;motionUntil=wakeAt+3900;popSound();}}
const heldKeyTracks=new Map();
let tailTipPosition={x:550,y:340};
function claimKeyTrack(track){
 // A key has one visual owner, including during release and rapid retriggering.
 for(const slot of ['left','right','tail'])if(slot!==track.slot&&tracks[slot]?.code===track.code)tracks[slot]=null;
 tracks[track.slot]=track;
}
let mouseGripUntil=-1,mouseGripPending=null;
function mouseGripLocked(now=performance.now()){return now<mouseGripUntil||!!document.querySelector('.mouse [data-mouse].down');}
function chooseKeyLimb(p){
 const mouseLocked=mouseGripLocked(),mouseHeld=mouseLocked;
 const occupied=slot=>!!(tracks[slot]&&down.has(tracks[slot].code));
 const hands=['left','right'].filter(slot=>slot!=='left'||!mouseLocked).map(slot=>{
  const a=leanPoint(shoulders[slot]),hand=positions[slot],reach=Math.hypot(p.x-a.x,p.y-a.y),lateral=Math.abs(p.x-a.x);
  const cross=slot==='left'?Math.max(0,p.x-345):Math.max(0,325-p.x);
  return{slot,valid:reach<=(mouseHeld?235:265)&&lateral<=(mouseHeld?140:195),cost:Math.hypot(p.x-hand.x,p.y-hand.y)+Math.max(0,reach-185)*1.3+cross*2-(!mouseHeld&&slot==='left'?35:0),busy:occupied(slot)};
 }).sort((a,b)=>Number(a.busy)-Number(b.busy)||a.cost-b.cost);
 if(tailMode==='all')return 'tail';
 if(tailMode==='off')return hands.filter(h=>h.valid)[0]?.slot||hands[0].slot;
 const reachable=hands.filter(h=>h.valid),free=reachable.filter(h=>!h.busy),hand=free[0]||reachable[0];
 if(!hand)return 'tail';
 // Screen-left is Damiao's anatomical right paw, freed when not holding the mouse.
 if(!mouseHeld&&free.length)return hand.slot;
 if(hand.busy&&!occupied('tail'))return 'tail';
 // Prefer a reachable free paw; reserve the tail for unavailable hands or distant keys.
 return hand.slot;
}
function stroke(code){if(window.desktopInteractionLocked||window.PetState&&!PetState.allows('keyboard'))return;if(!mouseGripLocked())mouseUntil=0;activity();if(motion==='wake')return;const p=target(code);if(!p)return;window.bumpPetClick?.();if(motion==='sleep')setMotion('wake');else if(motion!=='wake')motion='idle';const now=performance.now(),previous=Object.values(tracks).find(t=>t?.code===code),chosen=(previous&&previous.releaseAt===undefined?previous.slot:null)||chooseKeyLimb(p),track={...p,start:now,code,slot:chosen};heldKeyTracks.set(code,track);claimKeyTrack(track);}
const originalPress=press;press=function(code,value){const fresh=value&&!down.has(code);originalPress(code,value);if(fresh)stroke(code);if(!value){const old=heldKeyTracks.get(code);if(old)old.releaseAt=performance.now();heldKeyTracks.delete(code);if(old&&tracks[old.slot]?.code===code){const remaining=[...heldKeyTracks.values()].filter(t=>t.slot===old.slot&&down.has(t.code)).sort((a,b)=>b.start-a.start);if(remaining.length)claimKeyTrack(remaining[0]);}}};
document.querySelector('#tailMode').onchange=e=>tailMode=e.target.value;document.querySelectorAll('[data-motion]').forEach(b=>b.onclick=()=>setMotion(b.dataset.motion));
document.querySelector('#tailDemo').onclick=()=>{press('Space',true);setTimeout(()=>press('Space',false),160);};
function useMouse(){if(window.desktopInteractionLocked||window.PetState&&!PetState.allows('mouse'))return;const now=performance.now();if(typeof petHoverInside!=='undefined'&&petHoverInside){if(gripAmount>.12)mouseGripUntil=now+220;return;}if(motion==='sleep')setMotion('wake');mouseGripUntil=now+220;mouseUntil=now+60000;
 // Finish the current press/release before returning the anatomical right paw to the mouse.
 const track=tracks.left;if(track&&mouseGripPending?.track!==track)mouseGripPending={track,readyAt:Math.max(now,track.start+260)};
}
function updateMouseGripQueue(now){
 const pending=mouseGripPending;if(!pending)return false;
 if(window.desktopInteractionLocked||mouseUntil<=0||tracks.left!==pending.track){mouseGripPending=null;return false;}
 const track=pending.track;if(track.releaseAt!==undefined)pending.readyAt=Math.max(pending.readyAt,Math.max(track.releaseAt,track.start+120)+140);
 if(now<pending.readyAt)return true;
 mouseGripPending=null;tracks.left=null;mouseGripUntil=Math.max(mouseGripUntil,now+220);
 const held=[...heldKeyTracks.values()].filter(t=>t.slot==='left'&&down.has(t.code));
 for(const t of held){const slot=chooseKeyLimb(t);t.slot=slot==='left'?'tail':slot;claimKeyTrack(t);}
 return false;
}
document.querySelector('#mouseDemo').onclick=()=>{useMouse();const b=document.querySelector('[data-mouse="0"]');b.classList.add('down');setTimeout(()=>b.classList.remove('down'),180);};
const mouse=document.querySelector('.mouse');mouse.addEventListener('pointerdown',useMouse);let travel=0,travelAt=0;document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const now=performance.now();if(now-travelAt>180)travel=0;travelAt=now;travel+=Math.hypot(e.movementX||0,e.movementY||0);if(travel>=16){useMouse();travel=0;}},{passive:true});mouse.addEventListener('wheel',useMouse,{passive:true});
// Tapered upper arms and open wrist contours share one fill color.
function limb(a,p,angle){
 const n={x:Math.cos(angle),y:Math.sin(angle)},w={x:p.x+Math.sin(angle)*18,y:p.y-Math.cos(angle)*18};
 const left={x:w.x-n.x*15,y:w.y-n.y*15},right={x:w.x+n.x*15,y:w.y+n.y*15};
 const control={x:a.x+(w.x-a.x)*.32,y:a.y+(w.y-a.y)*.58};
 ctx.save();
 ctx.beginPath();ctx.moveTo(a.x-24,a.y);ctx.quadraticCurveTo(control.x-22,control.y,left.x,left.y);ctx.lineTo(right.x,right.y);ctx.quadraticCurveTo(control.x+22,control.y,a.x+24,a.y);ctx.closePath();ctx.fillStyle=PetArt.palette.fur;ctx.fill();
 // Outline sides only: no transverse black line across the wrist.
 ctx.strokeStyle=PetArt.palette.bodyOutline;ctx.lineWidth=2.4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x-24,a.y);ctx.quadraticCurveTo(control.x-22,control.y,left.x,left.y);ctx.moveTo(right.x,right.y);ctx.quadraticCurveTo(control.x+22,control.y,a.x+24,a.y);ctx.stroke();ctx.restore();
}
function paw(p,angle){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.fillStyle=PetArt.palette.fur;ctx.strokeStyle=PetArt.palette.bodyOutline;ctx.lineWidth=2.1;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(-15,-22);ctx.bezierCurveTo(-24,-18,-28,-9,-26,1);ctx.bezierCurveTo(-25,13,-15,16,-9,11);ctx.bezierCurveTo(-4,18,6,18,11,11);ctx.bezierCurveTo(21,16,28,8,27,-1);ctx.bezierCurveTo(27,-12,23,-18,15,-22);ctx.closePath();ctx.fill();
 // Keep the outer paw/toe outline, leaving its top open into the forearm.
 ctx.beginPath();ctx.moveTo(-15,-22);ctx.bezierCurveTo(-24,-18,-28,-9,-26,1);ctx.bezierCurveTo(-25,13,-15,16,-9,11);ctx.bezierCurveTo(-4,18,6,18,11,11);ctx.bezierCurveTo(21,16,28,8,27,-1);ctx.bezierCurveTo(27,-12,23,-18,15,-22);ctx.stroke();ctx.beginPath();ctx.moveTo(-9,11);ctx.quadraticCurveTo(-7,7,-9,1);ctx.moveTo(11,11);ctx.quadraticCurveTo(13,7,11,1);ctx.stroke();ctx.restore();
}
function bubble(now,t,breath){const x=324,y=(typeof headNeckY!=='undefined'&&parts.src.endsWith('/expression-base-v1.png')?headNeckY+(232-headNeckY)*headStretchY:232)+breath,age=(now-wakeAt)/1000;if(motion==='sleep'){const r=16+7*(.5+.5*Math.sin(t*2.05));ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.ellipse(10,-r*.7,r*.82,r,Math.PI/7,0,Math.PI*2);const g=ctx.createRadialGradient(2,-r,1,12,-r*.6,r*1.3);g.addColorStop(0,'#d6f5ffbb');g.addColorStop(1,'#69bce5a0');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#64a7ce';ctx.lineWidth=1.6;ctx.stroke();ctx.beginPath();ctx.ellipse(3,-r*1.1,3,6,.5,0,Math.PI*2);ctx.fillStyle='#ffffffd0';ctx.fill();ctx.restore();}else if(age>=0&&age<.35){ctx.save();ctx.globalAlpha=1-age/.35;ctx.strokeStyle='#6db9df';ctx.lineWidth=2;for(let i=0;i<8;i++){const a=i*Math.PI/4,r=12+age*65;ctx.beginPath();ctx.moveTo(x+10+Math.cos(a)*r,y-14+Math.sin(a)*r);ctx.lineTo(x+10+Math.cos(a)*(r+6),y-14+Math.sin(a)*(r+6));ctx.stroke();}ctx.restore();}}
function frame(now){requestAnimationFrame(frame);if(!loaded||window.desktopVisible===false)return;if(window.desktopReady&&typeof desktopFrameInterval==='function'&&now-lastFrame<desktopFrameInterval(now))return;ctx=mainCtx;if(typeof mainCtx.reset==='function')mainCtx.reset();else{actor.width=actor.width;}const dt=Math.min((now-lastFrame)/1000||1/60,.05);lastFrame=now;ctx.clearRect(0,0,actor.width,actor.height);palmCtx.clearRect(0,0,actor.width,actor.height);fpsFrames++;if(now-fpsStart>1000){fpsLabel.textContent='动画 '+Math.round(fpsFrames*1000/(now-fpsStart))+' FPS';fpsFrames=0;fpsStart=now;}const t=now/1000;if(motion==='idle'&&!(window.desktopDock?.amount>0)&&(!window.PetState||PetState.allows('autonomous'))&&now-lastActivity>=SLEEP_DELAY){if(typeof beginPetRest==='function')beginPetRest();else motion='sleep';}if(now>nextBlink&&motion==='idle'){blinkUntil=now+150;nextBlink=now+2800+Math.random()*2400;}if((motion==='pet'||motion==='wake')&&now>motionUntil)motion='idle';const closed=motion==='sleep'||motion==='pet'||now<blinkUntil,breath=Math.sin(t*(motion==='sleep'?2.05:1.8))*(motion==='sleep'?2.1:1.2);
const mouseHandWaiting=updateMouseGripQueue(now);
gripAmount+=((!mouseHandWaiting&&!window.desktopInteractionLocked&&!(tracks.left&&down.has(tracks.left.code))&&now<mouseUntil&&motion!=='sleep'&&motion!=='wake'?1:0)-gripAmount)*(1-Math.exp(-dt*10));
moveMouse(dt);
if(motion==='wake'){tailRest=wakeTailStart*(1-smoothStep((now-wakeAt-3000)/800));}else tailRest+=((motion==='sleep'?1:0)-tailRest)*(1-Math.exp(-dt*(motion==='sleep'?1.5:2.3)));
const boardEdge=localRect(board);let tip={x:550+Math.sin(t*1.2)*10*(1-tailRest),y:340+Math.sin(t*.9)*5*(1-tailRest)};
tip.x+=(boardEdge.x+boardEdge.w*.87-tip.x)*tailRest;tip.y+=(boardEdge.y+5-tip.y)*tailRest;const tail=tracks.tail;if(tail){const w=keyHoldWeight(tail,now,180);tip.x+=(tail.x-tip.x)*w;tip.y+=(tail.y-tip.y)*w-18*Math.sin(Math.PI*w);if(w<=0&&!down.has(tail.code))tracks.tail=null;}tailTipPosition={x:tip.x,y:tip.y};
ctx.save();ctx.lineCap='round';ctx.beginPath();const root=leanPoint({x:430,y:410+breath});ctx.moveTo(root.x,root.y);ctx.bezierCurveTo(545-25*gripAmount,440+breath,tip.x+35,tip.y-80*(1-tailRest)+breath,tip.x,tip.y+breath);ctx.strokeStyle=PetArt.palette.bodyOutline;ctx.lineWidth=25;ctx.stroke();ctx.strokeStyle='#fffaf4';ctx.lineWidth=20;ctx.stroke();ctx.restore();
const bodyX=70,bodyY=0,bodyW=520,bodyH=475;ctx.save();applyLean(ctx);if(typeof drawDressedBody==='function'&&liftCapeMaskReady)drawDressedBody(ctx,breath);else bodySprite(parts,0,0,656,740,bodyX,bodyY+breath,bodyW,bodyH);ctx.restore();
ctx=armCtx;ctx.clearRect(0,0,actor.width,actor.height);const endpoints=[];for(const slot of ['left','right']){let desired=slot==='left'?{x:255,y:480}:{x:415,y:480};if(motion==='sleep'||motion==='wake')desired={x:slot==='left'?255:415,y:motion==='sleep'?457+breath:457+breath+(23-breath)*smoothStep((now-wakeAt-1400)/1000)};const track=tracks[slot];if(track){const w=keyHoldWeight(track,now,120);desired={x:desired.x+(track.x-desired.x)*w,y:desired.y+(track.y-desired.y)*w-12*Math.sin(Math.PI*w)};if(w<=0&&!down.has(track.code))tracks[slot]=null;}if(slot==='left'&&gripAmount>.01&&motion!=='sleep'){const r=localRect(mouse);const mp={x:r.x+r.w*.57+(window.desktopMouseButton===2?-4:4)*clickPulse(now),y:r.y+r.h*.62};desired={x:desired.x+(mp.x-desired.x)*gripAmount,y:desired.y+(mp.y-desired.y)*gripAmount+clickPulse(now)*5};}const a=leanPoint({...shoulders[slot],y:shoulders[slot].y+breath}),dx=desired.x-a.x,dy=desired.y-a.y,d=Math.hypot(dx,dy);if(d>285)desired={x:a.x+dx/d*285,y:a.y+dy/d*285};const p=positions[slot],blend=1-Math.exp(-dt*24);p.x+=(desired.x-p.x)*blend;p.y+=(desired.y-p.y)*blend;const naturalAngle=Math.atan2(p.x-a.x,p.y-a.y)*-.35,angle=slot==='left'?naturalAngle*(1-gripAmount)+.08*gripAmount:naturalAngle;if(slot==='left'&&gripAmount>.01)bentArm(a,p,angle,gripAmount);else limb(a,p,angle);endpoints.push({p,angle,integrated:slot==='left'&&gripAmount>.01,clicking:slot==='left'&&gripAmount>.1?clickPulse(now):0});}
// Roots begin well inside the cape; repainting the same breathing frame hides their contours.
// Palms are drawn after shoulder masking, so costume pixels cannot cut into them.
// Remove every arm pixel hidden by the hood/cape, using the actual sprite alpha rather than a rectangular approximation.
ctx.globalCompositeOperation='destination-out';ctx.save();applyLean(ctx);if(typeof maskFrontCape==='function'&&liftCapeMaskReady)maskFrontCape(ctx,parts,bodyX,bodyY+breath,bodyW,bodyH);else ctx.drawImage(parts,0,0,656,550,bodyX,bodyY+breath,bodyW,bodyH*550/740);ctx.restore();ctx.globalCompositeOperation='source-over';
ctx=mainCtx;ctx.drawImage(armLayer,0,0);if(gripAmount>.01&&typeof maskFrontCape==='function'&&liftCapeMaskReady){ctx.save();applyLean(ctx);maskFrontCape(ctx,parts,bodyX,bodyY+breath,bodyW,bodyH);ctx.restore();}ctx=palmCtx;endpoints.forEach(({p,angle,clicking,integrated})=>{if(integrated)return;ctx.save();ctx.translate(p.x,p.y);ctx.scale(1+clicking*.08,1-clicking*.17);paw({x:0,y:0},angle);ctx.restore();});ctx=mainCtx;ctx.save();applyLean(ctx);paintFace(now,dt,breath);bubble(now,t,breath);ctx.restore();drawWhimStars(now);
}requestAnimationFrame(frame);
window.addEventListener('blur',()=>{tracks.left=tracks.right=tracks.tail=null;mouseUntil=0;});

function keyHoldWeight(track,now,reachTime){
 const reached=Math.sin(Math.min(1,Math.max(0,(now-track.start)/reachTime))*Math.PI/2);
 if(down.has(track.code))return reached;
 if(track.releaseAt===undefined)track.releaseAt=now;
 const releaseStart=Math.max(track.releaseAt,track.start+reachTime);if(now<releaseStart)return reached;
 return 1-smoothStep((now-releaseStart)/140);
}
