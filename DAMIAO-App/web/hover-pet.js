let petHoverInside=false,petHoverTriggered=false,petHoverTimer=null;
function petHitTest(clientX,clientY){
 const r=actor.getBoundingClientRect();if(!r.width||!r.height)return false;
 const px=(clientX-r.left)*800/r.width,py=(clientY-r.top)*650/r.height;
 // Invert the shared body transform, so the hit region follows leaning and petting.
 const angle=bodyAngle(),dx=px-(335-10*gripAmount),dy=py-450;
 const x=335+dx*Math.cos(angle)+dy*Math.sin(angle),y=450-dx*Math.sin(angle)+dy*Math.cos(angle);
 const head=((x-335)/198)**2+((y-205)/165)**2<=1;
 const body=((x-335)/142)**2+((y-385)/64)**2<=1&&y<432;
 const ears=y>34&&y<135&&(x>165&&x<245||x>425&&x<505);
 return head||body||ears;
}
function resetPetHover(){petHoverInside=false;petHoverTriggered=false;clearTimeout(petHoverTimer);petHoverTimer=null;}
document.addEventListener('pointermove',event=>{
 if(event.pointerType==='touch'||!loaded||event.target.closest('button,select,input')){resetPetHover();return;}
 const inside=petHitTest(event.clientX,event.clientY);
 if(!inside){resetPetHover();return;}
 petHoverInside=true;mouseUntil=0;
 if(petHoverTriggered||petHoverTimer)return;
 petHoverTimer=setTimeout(()=>{petHoverTimer=null;if(petHoverInside&&motion==='idle'){petHoverTriggered=true;tracks.left=tracks.right=null;setMotion('pet');}},140);
},{passive:true});
document.addEventListener('pointerout',event=>{if(!event.relatedTarget)resetPetHover();});window.addEventListener('blur',resetPetHover);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetPetHover();});
