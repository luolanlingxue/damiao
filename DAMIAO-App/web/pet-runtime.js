// Central adapters for automatic triggers, developer previews and user-driven actions.
const PetState=createPetController(()=>({
 dockExit:dockExit.active,dock:!!window.desktopDock?.edge&&window.desktopDock.amount>0,
 drag:desktopLift.down,landing:window.desktopInteractionLocked&&!desktopLift.down,
 forcedWake:!!seeking.pendingWake,wake:motion==='wake',returning:!!seeking.returnAt,
 seeking:seeking.active,glass:seekWantsGlass(performance.now()),sleep:motion==='sleep',pet:motion==='pet',typing:down.size>0,mouse:performance.now()<mouseUntil
}));
window.PetState=PetState;
window.runDeveloperDemo=work=>PetState.run('demo',work,{defer:true});
function resetPetInput(){release();mouseRelease();heldKeyTracks.clear();tracks.left=tracks.right=tracks.tail=null;mouseUntil=0;gripAmount=0;}
const petMotion=setMotion;
setMotion=function(value){return PetState.run(value,()=>petMotion(value));};
const petLift=window.setDesktopLift;
window.setDesktopLift=function(down){if(down)PetState.cancel();return PetState.run(down?'drag':'release',()=>petLift(down));};
const petForcedSeek=requestForcedSeeking;
requestForcedSeeking=function(now){return PetState.run('force-seek',()=>petForcedSeek(now));};
for(const name of ['demoSeeking','demoGlassSeeking','demoSleepToSeeking']){
 const demo=window[name];window[name]=function(){return PetState.run('demo',demo,{defer:true});};
}
window.beginPetRest=function(){
 if(!PetState.allows('autonomous'))return;
 resetPetInput();if(Math.random()<.5)requestForcedSeeking(performance.now());else setMotion('sleep');
};
let reportedPetPhase='';
function petStateTick(){PetState.tick();const phase=PetState.phase();if(phase!==reportedPetPhase){reportedPetPhase=phase;window.chrome?.webview?.postMessage('state:'+phase);}requestAnimationFrame(petStateTick);}requestAnimationFrame(petStateTick);
window.addEventListener('error',event=>window.chrome?.webview?.postMessage('runtime-error:'+event.message));
// Deterministic diagnostic scenario; no physical keyboard/mouse injection is used.
window.runPetStabilitySuite=async function(){
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),results=[];
 const checkpoint=async(name,expected)=>{await wait(75);const phase=PetState.phase();if(phase!==expected)throw new Error(name+': expected '+expected+', got '+phase);results.push({name,phase});window.chrome.webview.postMessage('check-export:'+JSON.stringify({name,phase,png:output.toDataURL('image/png').split(',')[1]}));};
 try{
  while(!loaded||!deviceBoard||!liftCapeMaskReady)await wait(100);
  window.resetAnimationDemo();setMotion('sleep');await checkpoint('sleep','sleep');
  requestForcedSeeking(performance.now());if(!window.seekWakeNoSmile)throw new Error('forced wake smile not suppressed');await wait(4200);await checkpoint('forced-seek','seeking');
  seekInput();await wait(2400);await checkpoint('idle','idle');if(PetState.gaze!=='pointer')throw new Error('pointer gaze not restored');
  window.setDesktopLift(true);await wait(650);await checkpoint('drag','drag');setMotion('pet');if(motion==='pet')throw new Error('pet interrupted dragging');
  window.setDesktopLift(false);await wait(80);await checkpoint('landing','landing');await wait(550);
  acceptDesktopDock({edge:'right',amount:1});await checkpoint('dock','dock');
  acceptDesktopDock({edge:'',amount:0});dockExit.lift=true;await wait(500);await checkpoint('dock-drag','drag');
  window.setDesktopLift(false);await wait(650);window.demoGlassSeeking();await wait(1800);await checkpoint('glass','glass');
  if(PetState.gaze!=='user')throw new Error('glass gaze must face user');
  window.chrome.webview.postMessage('suite-result:'+JSON.stringify({passed:true,results}));
 }catch(error){window.chrome.webview.postMessage('suite-result:'+JSON.stringify({passed:false,error:error.message,results}));}
};
