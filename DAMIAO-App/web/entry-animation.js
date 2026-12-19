(()=>{
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 function pose(t){
  t=Math.max(0,t);const flight=ease(t/950),charge=ease((t-980)/270),push=ease((t-1250)/150),lid=ease((t-1250)/500),peek=ease((t-1850)/550),emerge=ease((t-2800)/900);
  const bounce=t<950?Math.abs(Math.sin(t/950*Math.PI*3))*22*(1-flight):0;
  return{flight,x:-210+545*flight,y:430-130*Math.sin(Math.min(1,t/950)*Math.PI)-bounce,rotation:flight===1?0:-Math.PI*6*(1-flight),charge,push,lid,peek,emerge,hand:ease((t-1050)/200)*(1-ease((t-1520)/250)),boxShift:35*ease((t-3400)/500),boxAlpha:1-ease((t-3400)/500),devices:ease((t-3400)/600),done:t>=4200};
 }
 let active=false,pending=true,at=0,captured=new Set();const devicesLayer=document.createElement("canvas");const devicesCtx=devicesLayer.getContext("2d");
 function begin(now=performance.now()){if(active)return;pending=false;active=true;at=now;captured.clear();
  window.Piano?.stop();release();mouseRelease();window.desktopDock={edge:'',amount:0};dockExit.active=false;desktopLift.down=false;desktopLift.amount=0;seeking.active=false;seeking.returnAt=0;seeking.pendingWake=false;seeking.simAt=0;
  tracks.left=tracks.right=tracks.tail=null;mouseUntil=0;gripAmount=0;motion='idle';window.desktopInteractionLocked=true;window.chrome?.webview?.postMessage('entry-started');
 }
 function cancel(){pending=false;active=false;window.desktopInteractionLocked=false;lastActivity=performance.now();window.chrome?.webview?.postMessage('entry-complete');}
 function pawMark(c,x,y){c.save();c.translate(x,y);c.fillStyle='#bd8851';c.beginPath();c.ellipse(0,4,10,8,0,0,Math.PI*2);c.fill();for(const [a,b]of [[-11,-7],[-4,-12],[5,-12],[12,-6]]){c.beginPath();c.ellipse(a,b,3.5,4.5,0,0,Math.PI*2);c.fill();}c.restore();}
 function box(c,front){
  c.save();c.lineJoin='round';c.lineWidth=2.4;c.strokeStyle='#997044';
  if(!front){
   c.fillStyle='#bd8953';c.beginPath();c.moveTo(-135,-84);c.lineTo(-115,-100);c.lineTo(137,-100);c.lineTo(135,-84);c.closePath();c.fill();c.stroke();
   c.fillStyle='#8e6037';c.fillRect(-133,-84,266,44);c.fillStyle='#e9bd7b';c.beginPath();c.moveTo(135,-84);c.lineTo(153,-99);c.lineTo(153,79);c.lineTo(135,95);c.closePath();c.fill();c.stroke();
  }else{
   const paper=c.createLinearGradient(0,-65,0,95);paper.addColorStop(0,'#f1d09a');paper.addColorStop(1,'#dfb373');c.fillStyle=paper;c.beginPath();c.roundRect(-135,-65,270,160,3);c.fill();c.stroke();
   c.fillStyle='#f7dfb2';c.fillRect(-15,-65,30,158);c.strokeStyle='#d1a36a';c.lineWidth=1;c.beginPath();c.moveTo(-15,-64);c.lineTo(-15,93);c.moveTo(15,-64);c.lineTo(15,93);c.stroke();
   pawMark(c,-77,28);c.fillStyle='#92663d';c.font='600 13px "Segoe UI",sans-serif';c.textAlign='center';c.fillText('DAMIAO',65,35);c.font='9px "Segoe UI",sans-serif';c.fillText('HANDLE WITH LOVE',65,51);
   c.strokeStyle='#bf915a';c.lineWidth=2;c.beginPath();c.moveTo(-111,65);c.lineTo(-111,49);c.moveTo(-116,54);c.lineTo(-111,49);c.lineTo(-106,54);c.moveTo(-95,65);c.lineTo(-95,49);c.moveTo(-100,54);c.lineTo(-95,49);c.lineTo(-90,54);c.stroke();
  }c.restore();
 }
 function lid(c,p){
  c.save();c.translate(200+60*p.lid,331+8*p.charge*(1-p.push)-590*Math.sqrt(p.lid));c.rotate(-2.4*p.lid);
  c.fillStyle='#e6bd83';c.strokeStyle='#997044';c.lineWidth=2.4;c.beginPath();c.roundRect(-6,-14,282,24,3);c.fill();c.stroke();c.fillStyle='#f6ddb1';c.fillRect(120,-13,30,21);c.strokeStyle='#c89a60';c.lineWidth=1;c.beginPath();c.moveTo(-2,4);c.lineTo(270,4);c.stroke();c.restore();
 }
 function paint(now){const t=now-at,p=pose(t);out.clearRect(0,0,window.desktopDeviceSizing?.width||800,window.desktopDeviceSizing?.height||650);
  if(p.devices>0){drawCrispKeyboard(now);drawSharpMouse();if(devicesLayer.width!==output.width||devicesLayer.height!==output.height){devicesLayer.width=output.width;devicesLayer.height=output.height;}devicesCtx.clearRect(0,0,devicesLayer.width,devicesLayer.height);devicesCtx.drawImage(output,0,0);out.clearRect(0,0,window.desktopDeviceSizing?.width||800,window.desktopDeviceSizing?.height||650);out.save();out.globalAlpha=p.devices;out.drawImage(devicesLayer,0,0,output.width/desktopPixelScale,output.height/desktopPixelScale);out.restore();}
  out.save();out.globalAlpha=p.boxAlpha;out.translate(p.x,p.y+p.boxShift);out.rotate(p.rotation);box(out,false);out.restore();
  if(p.hand>0){out.save();out.beginPath();out.rect(200,0,270,365);out.clip();out.translate(335,382+9*p.charge-100*p.push);out.scale(.85,.85);out.globalAlpha=p.hand;out.fillStyle=PetArt.palette.fur;out.strokeStyle=PetArt.palette.bodyOutline;out.lineWidth=2.3;out.beginPath();out.moveTo(-15,105);out.quadraticCurveTo(-18,50,-15,22);out.lineTo(15,22);out.quadraticCurveTo(18,50,15,105);out.fill();out.stroke();const old=ctx;ctx=out;paw({x:0,y:0},Math.PI);ctx=old;if(p.push>.1&&p.push<.95){out.strokeStyle='#f9df9c';out.lineWidth=3;out.lineCap='round';for(const x of [-44,44]){out.beginPath();out.moveTo(x,35);out.lineTo(x,-18);out.stroke();}}out.restore();}
  if(p.flight===1&&p.lid<1)lid(out,p);
  if(p.peek>0){
   // Like edge-unhiding, a single transform owns the complete pet and its head.
   const s=.54+.46*p.emerge,y=440-200*p.peek-240*p.emerge;
   out.save();out.beginPath();out.rect(0,0,800,365+p.boxShift);out.clip();out.translate(335*(1-s),y);out.scale(s,s);
   const previousEye=eyeOpen,gx=gaze.x,gy=gaze.y,blink=blinkUntil;eyeOpen=.72*(1-p.emerge)+previousEye*p.emerge;gaze.x=(1-p.emerge)*Math.sin(Math.max(0,t-2900)/280)*.5;gaze.y=0;if(t>3220&&t<3340)blinkUntil=now+1;
   extractDesktopHead(now);eyeOpen=previousEye;gaze.x=gx;gaze.y=gy;blinkUntil=blink;
   if(p.emerge>0){out.save();out.beginPath();out.rect(200-200*(1-p.boxAlpha),0,270+530*(1-p.boxAlpha),650);out.clip();out.drawImage(actor,0,0);out.drawImage(palmLayer,0,0);out.restore();}out.drawImage(headOnly,0,0);out.restore();
   // Keep the hidden body inside the box until the carton clears it.
   if(p.boxAlpha<1){out.save();out.beginPath();out.rect(0,365+p.boxShift,800,650);out.clip();out.globalAlpha=1-p.boxAlpha;out.translate(335*(1-s),y);out.scale(s,s);out.drawImage(actor,0,0);out.drawImage(palmLayer,0,0);out.restore();}
  }
  out.save();out.globalAlpha=p.boxAlpha;out.translate(p.x,p.y+p.boxShift);out.rotate(p.rotation);box(out,true);
  if(p.flight<1){out.fillStyle='#e7c18c';out.strokeStyle='#997044';out.lineWidth=2.4;out.beginPath();out.roundRect(-141,-99,282,24,3);out.fill();out.stroke();out.fillStyle='#f7dfb2';out.fillRect(-15,-98,30,21);}out.restore();
  if(p.peek>0&&p.emerge<1){out.save();out.globalAlpha=p.peek*(1-p.emerge);const old=ctx;ctx=out;for(const x of [273,397]){out.save();out.translate(x,365+p.boxShift);out.scale(.67,.67);paw({x:0,y:0},0);out.restore();}ctx=old;out.restore();}
  if(window.entryCapture)for(const [time,name]of [[500,'entry-roll'],[1400,'entry-lid'],[2450,'entry-peek'],[3250,'entry-emerge']])if(t>=time&&!captured.has(name)){captured.add(name);window.chrome?.webview?.postMessage('check-export:'+JSON.stringify({name,png:output.toDataURL('image/png').split(',')[1]}));}
  if(p.done){cancel();seeking.lastAny=seeking.lastMouse=now;nativeHover=false;}
 }
 window.EntryAnimation={pose,begin,paint,cancel,get active(){return active;},get pending(){return pending;}};window.previewDesktopEntry=()=>begin();
})();
