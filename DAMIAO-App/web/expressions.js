let tailRest=0,wakeTailStart=0;
let gaze={x:0,y:0,tx:0,ty:0},pointerSample=null,pointerSpeed=0,alertUntil=0,eyeOpen=.48,clickAt=-10000,gripAmount=0,audioContext=null,soundEnabled=true;
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(window.mouseGazeEnabled===false){gaze.tx=gaze.ty=0;pointerSample=null;pointerSpeed=0;return;}const now=performance.now();if(pointerSample){const dt=now-pointerSample.time;if(dt>0&&dt<150){const speed=Math.hypot(e.clientX-pointerSample.x,e.clientY-pointerSample.y)/dt*1000;pointerSpeed=pointerSpeed*.65+speed*.35;if(pointerSpeed>850)alertUntil=now+850;}}pointerSample={x:e.clientX,y:e.clientY,time:now};const r=actor.getBoundingClientRect();gaze.tx=Math.max(-1,Math.min(1,(e.clientX-r.left-335)/300));gaze.ty=Math.max(-1,Math.min(1,(e.clientY-r.top-205)/220));},{passive:true});
function unlockAudio(){if(!soundEnabled)return;try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();if(audioContext.state==='suspended')audioContext.resume();}catch{}}
document.addEventListener('pointerdown',unlockAudio,{passive:true});document.addEventListener('keydown',unlockAudio,{passive:true});
function popSound(){if(!soundEnabled||!audioContext||audioContext.state!=='running')return;const now=audioContext.currentTime,o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.setValueAtTime(780,now);o.frequency.exponentialRampToValueAtTime(135,now+.10);g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(.13,now+.009);g.gain.exponentialRampToValueAtTime(.001,now+.14);o.connect(g);g.connect(audioContext.destination);o.start(now);o.stop(now+.15);}
const soundButton=document.createElement('button');soundButton.textContent='破泡音效：开';soundButton.setAttribute('aria-pressed','true');soundButton.onclick=()=>{soundEnabled=!soundEnabled;soundButton.textContent='破泡音效：'+(soundEnabled?'开':'关');soundButton.setAttribute('aria-pressed',String(soundEnabled));if(soundEnabled)unlockAudio();};document.querySelector('.motion-tools').append(soundButton);
mouse.addEventListener('pointerdown',()=>clickAt=performance.now());document.querySelector('#mouseDemo').addEventListener('click',()=>clickAt=performance.now());
function faceLayer(now,dt,breath,happy,closed,opacity){
const alpha=1-Math.exp(-dt*14);gaze.x+=(gaze.tx-gaze.x)*alpha;gaze.y+=(gaze.ty-gaze.y)*alpha;const age=Math.max(0,(now-wakeAt-500)/900),ease=Math.min(1,age)**2*(3-2*Math.min(1,age));const targetOpen=motion==='wake'?(now-wakeAt<1400?.02+.54*ease:.48):now<alertUntil?1:.48;eyeOpen+=(targetOpen-eyeOpen)*(1-Math.exp(-dt*18));
ctx.save();ctx.globalAlpha=opacity;ctx.translate(0,breath);if(typeof applyHeadProportions==='function')applyHeadProportions(ctx);ctx.lineCap='round';
for(const x of [273,399]){const y=205;ctx.strokeStyle='#634237';ctx.lineWidth=3;
const dizzyMix=typeof dizzyEyeAlpha==='function'?dizzyEyeAlpha(now):0;if(dizzyMix>0){ctx.save();ctx.globalAlpha*=dizzyMix;drawDizzyEye(ctx,x,y,now);ctx.restore();if(dizzyMix>=1)continue;}ctx.save();ctx.globalAlpha*=1-dizzyMix;if(closed){ctx.beginPath();ctx.moveTo(x-29,y);ctx.quadraticCurveTo(x,y+(happy?-17:13),x+29,y);ctx.stroke();ctx.restore();continue;}
const top=y-31*eyeOpen*(1-happy),bottom=y+26*eyeOpen*(1-happy);
ctx.save();ctx.beginPath();ctx.moveTo(x-30,top+9);ctx.bezierCurveTo(x-15,top-6,x+16,top-6,x+30,top+9);ctx.bezierCurveTo(x+29,bottom+3,x-27,bottom+3,x-30,top+9);ctx.closePath();ctx.fillStyle='#fff9f3';ctx.globalAlpha*=1-happy;ctx.fill();ctx.clip();
const ix=x+gaze.x*7,iy=y+gaze.y*5;const g=ctx.createRadialGradient(ix,iy+8,2,ix,iy,24);g.addColorStop(0,'#c890aa');g.addColorStop(.65,'#94627f');g.addColorStop(1,'#604153');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(ix,iy,23,27,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#493443';ctx.beginPath();ctx.ellipse(ix,iy-1,10,18,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fffdfa';ctx.beginPath();ctx.ellipse(ix-7,iy-9,5,6,-.2,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(ix+9,iy+12,2.6,0,Math.PI*2);ctx.fill();ctx.restore();
ctx.strokeStyle='#51312c';ctx.lineWidth=motion==='wake'?3.8:5;ctx.beginPath();ctx.moveTo(x-32,top+7*(1-happy));ctx.quadraticCurveTo(x,top-5-12*happy,x+32,top+7*(1-happy));ctx.stroke();ctx.restore();}
// Fixed mouth topology: upper lip becomes the idle W, lower lip converges onto it.
const h=happy,openAlpha=smoothStep(h/.22);ctx.strokeStyle='#714a3c';ctx.lineWidth=2.8;
const upper=()=>{ctx.moveTo(318,240);ctx.quadraticCurveTo(326,250-5*h,336,240+7*h);ctx.quadraticCurveTo(345,250-5*h,354,240);};
ctx.save();ctx.globalAlpha*=openAlpha;ctx.beginPath();upper();ctx.bezierCurveTo(348,246.667+10*h,342,246.667+16*h,336,240+22*h);ctx.bezierCurveTo(330.667,246.667+16*h,323.333,246.667+10*h,318,240);ctx.closePath();ctx.fillStyle='#974b53';ctx.fill();
ctx.beginPath();ctx.moveTo(354,240);ctx.bezierCurveTo(348,246.667+10*h,342,246.667+16*h,336,240+22*h);ctx.bezierCurveTo(330.667,246.667+16*h,323.333,246.667+10*h,318,240);ctx.stroke();
ctx.globalAlpha*=h;ctx.beginPath();ctx.ellipse(336,242+13*h,8*h,Math.max(.001,3*h),0,0,Math.PI*2);ctx.fillStyle='#e5949c';ctx.fill();ctx.restore();
ctx.beginPath();upper();ctx.stroke();ctx.restore();}
function bodySprite(image,sx,sy,sw,sh,x,y,w,h){ctx.drawImage(image,sx,sy,sw,sh,x,y,w,h);}

function bentArm(a,p,angle,amount,openRoot=false,outlineOnly=false){
 // A single soft, tapered cat limb: shared paw dimensions with the opposite side.
 const tr=(x,y)=>({x:p.x+x*Math.cos(angle)-y*Math.sin(angle),y:p.y+x*Math.sin(angle)+y*Math.cos(angle)});
 const curve=(x1,y1,x2,y2,x3,y3)=>{const u=tr(x1,y1),v=tr(x2,y2),w=tr(x3,y3);ctx.bezierCurveTo(u.x,u.y,v.x,v.y,w.x,w.y);};
 const wrist=tr(0,-22),control={x:a.x+(wrist.x-a.x)*.4-8*amount,y:a.y+(wrist.y-a.y)*.6};
 const edge=(t,side)=>{const u=1-t,x=u*u*a.x+2*u*t*control.x+t*t*wrist.x,y=u*u*a.y+2*u*t*control.y+t*t*wrist.y,dx=2*u*(control.x-a.x)+2*t*(wrist.x-control.x),dy=2*u*(control.y-a.y)+2*t*(wrist.y-control.y),length=Math.hypot(dx,dy)||1,r=24-8*t;return{x:x-dy/length*r*side,y:y+dx/length*r*side};};
 const l=tr(-15,-22),r=tr(15,-22),outer=edge(.78,1),outerPrev=edge(.74,1),inner=edge(.78,-1),innerPrev=edge(.74,-1);
 ctx.save();ctx.beginPath();for(let i=0;i<=26;i++){const q=edge(i*.03,1);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);}
 ctx.bezierCurveTo(outer.x+(outer.x-outerPrev.x),outer.y+(outer.y-outerPrev.y),l.x+8,l.y-4,l.x,l.y);
 curve(-24,-18,-28,-9,-26,1);curve(-25,13,-15,16,-9,11);curve(-4,18,6,18,11,11);curve(21,16,28,8,27,-1);
 // Continue directly from the paw side into the forearm, avoiding an inward wrist hook.
 const palmExit=tr(26,-14);ctx.bezierCurveTo(palmExit.x,palmExit.y,inner.x+(inner.x-innerPrev.x),inner.y+(inner.y-innerPrev.y),inner.x,inner.y);
 for(let i=25;i>=0;i--){const q=edge(i*.03,-1);ctx.lineTo(q.x,q.y);}if(!openRoot)ctx.closePath();ctx.fillStyle=PetArt.palette.fur;if(!outlineOnly)ctx.fill();ctx.strokeStyle=PetArt.palette.bodyOutline;ctx.lineWidth=2.2;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
 ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.beginPath();ctx.moveTo(-9,11);ctx.quadraticCurveTo(-7,7,-9,1);ctx.moveTo(11,11);ctx.quadraticCurveTo(13,7,11,1);ctx.stroke();ctx.restore();
}
// One shared body transform keeps face, cape, shoulders and tail root attached.
function applyLean(context){context.translate(335-10*gripAmount,450);context.rotate(bodyAngle());context.translate(-335,-450);}
function leanPoint(p){const a=bodyAngle(),x=p.x-335,y=p.y-450;return{x:335-10*gripAmount+x*Math.cos(a)-y*Math.sin(a),y:450+x*Math.sin(a)+y*Math.cos(a)};}

function bodyAngle(){const age=(performance.now()-wakeAt-1400)/1200;return -.085*gripAmount+(motion==='pet'?Math.sin(performance.now()/1000*6)*.018:motion==='wake'?Math.sin(Math.PI*Math.max(0,Math.min(1,age)))*-.012:0);}
function clickPulse(now){const t=(now-clickAt)/280;return t>=0&&t<1?Math.sin(t*Math.PI):0;}
document.addEventListener('pointerdown',event=>{if(event.pointerType==='touch'||![0,2].includes(event.button))return;if(event.target.closest('.motion-tools,.toolbar,.key'))return;useMouse();clickAt=performance.now();const cap=document.querySelector('[data-mouse="'+event.button+'"]');if(cap){cap.classList.add('down');setTimeout(()=>cap.classList.remove('down'),220);}},{passive:true});

const mouseTravel={x:0,y:0,tx:0,ty:0};
document.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;mouseTravel.tx=Math.max(-18,Math.min(18,mouseTravel.tx+(event.movementX||0)*.09));mouseTravel.ty=Math.max(-12,Math.min(12,mouseTravel.ty+(event.movementY||0)*.09));},{passive:true});
function moveMouse(dt){if(window.desktopCapturingAssets)return;if(motion==='sleep'){mouseTravel.tx=0;mouseTravel.ty=0;}const blend=1-Math.exp(-dt*12);mouseTravel.x+=(mouseTravel.tx-mouseTravel.x)*blend;mouseTravel.y+=(mouseTravel.ty-mouseTravel.y)*blend;mouse.style.translate=mouseTravel.x+'px '+mouseTravel.y+'px';}

function smoothStep(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}
function paintFace(now,dt,breath){
 const age=now-wakeAt;const smile=window.seekWakeNoSmile?0:motion==='pet'?1:motion==='wake'?smoothStep((age-1500)/500)*(1-smoothStep((age-2000)/1000)):0;
 const closed=motion==='sleep'||motion==='wake'&&age<500||(motion!=='wake'&&now<blinkUntil);
 faceLayer(now,dt,breath,smile,closed,1);
}
