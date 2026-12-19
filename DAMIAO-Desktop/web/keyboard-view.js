// Rotate only the board; key identities are unchanged and target() reads the new DOM positions.
const rotateButton=document.createElement('button');rotateButton.id='rotateKeyboard';rotateButton.type='button';let catView=true;
function applyKeyboardView(){
 board.style.transform=catView?'perspective(1600px) rotateX(10deg) rotateZ(180deg)':'perspective(1600px) rotateX(10deg)';
 board.style.transformOrigin='center center';
 rotateButton.textContent=catView?'键盘视角：大喵（切回观众）':'键盘视角：观众（旋转180°）';
 rotateButton.setAttribute('aria-pressed',String(catView));rotateButton.setAttribute('aria-label',catView?'键盘视角：大喵，点击切回观众':'键盘视角：观众，点击旋转为大喵视角');
}
rotateButton.onclick=()=>{stop();tracks.left=tracks.right=tracks.tail=null;catView=!catView;applyKeyboardView();};document.querySelector('.motion-tools').append(rotateButton);applyKeyboardView();
const specialTailDemo=document.createElement('button');specialTailDemo.type='button';specialTailDemo.textContent='演示 PrtSc / ScrLk / Pause';let specialTimer=null,specialIndex=0;
specialTailDemo.onclick=()=>{if(specialTimer){clearInterval(specialTimer);specialTimer=null;release();specialTailDemo.textContent='演示 PrtSc / ScrLk / Pause';return;}stop();specialIndex=0;const codes=['PrintScreen','ScrollLock','Pause'];const step=()=>{release();if(specialIndex===codes.length){clearInterval(specialTimer);specialTimer=null;specialTailDemo.textContent='演示 PrtSc / ScrLk / Pause';return;}press(codes[specialIndex++],true);};specialTailDemo.textContent='停止三键演示';step();specialTimer=setInterval(step,750);};document.querySelector('.motion-tools').append(specialTailDemo);
function stopSpecial(){if(specialTimer){clearInterval(specialTimer);specialTimer=null;release();specialTailDemo.textContent='演示 PrtSc / ScrLk / Pause';}}
rotateButton.addEventListener('click',stopSpecial);document.querySelector('#clear').addEventListener('click',stopSpecial);window.addEventListener('blur',stopSpecial);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSpecial();});
