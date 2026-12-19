const board=document.querySelector('#board'),keys=[],down=new Set();let demoTimer=null,demoIndex=0;
const U=43,G=4,X=18,Y=18;
function key(code,label,x,y,w=1,h=1,accent=false){const b=document.createElement('button');b.className='key'+(accent?' accent':'');b.textContent=label;b.dataset.code=code;b.setAttribute('aria-label',code+' '+label.replaceAll('\n',' '));b.style.cssText=`left:${X+x*U}px;top:${Y+y*U}px;width:${w*U-G}px;height:${h*U-G}px`;board.append(b);keys.push({code,label,b,x,y});b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(code,true);};b.onpointerup=b.onpointercancel=()=>press(code,false);}
key('Escape','Esc',0,0,1,1,true);for(let i=1;i<=12;i++)key('F'+i,'F'+i,1.5+(i-1)+Math.floor((i-1)/4)*.35,0);
[['PrintScreen','PrtSc'],['ScrollLock','ScrLk'],['Pause','Pause']].forEach(([c,l],i)=>key(c,l,15.5+i,0));
function row(items,y){let x=0;for(const [c,l,w=1,a=false]of items){key(c,l,x,y,w,1,a);x+=w;}}
row([['Backquote','~\n`'],...Array.from({length:9},(_,i)=>['Digit'+(i+1),['!','@','#','$','%','^','&','*','('][i]+'\n'+(i+1)]),['Digit0',')\n0'],['Minus','_\n−'],['Equal','+\n='],['Backspace','Backspace',2,true]],1.4);
row([['Tab','Tab',1.5],...'QWERTYUIOP'.split('').map(c=>['Key'+c,c]),['BracketLeft','{\n['],['BracketRight','}\n]'],['Backslash','|\n\\',1.5]],2.4);
row([['CapsLock','Caps Lock',1.75],...'ASDFGHJKL'.split('').map(c=>['Key'+c,c]),['Semicolon',':\n;'],['Quote','"\n\''],['Enter','Enter',2.25,true]],3.4);
row([['ShiftLeft','Shift',2.25],...'ZXCVBNM'.split('').map(c=>['Key'+c,c]),['Comma','<\n,'],['Period','>\n.'],['Slash','?\n/'],['ShiftRight','Shift',2.75]],4.4);
row([['ControlLeft','Ctrl',1.25],['MetaLeft','Win',1.25],['AltLeft','Alt',1.25],['Space','D A M I A O',6.25,true],['AltRight','Alt',1.25],['MetaRight','Win',1.25],['ContextMenu','Menu',1.25],['ControlRight','Ctrl',1.25]],5.4);
[['Insert','Ins'],['Home','Home'],['PageUp','PgUp'],['Delete','Del'],['End','End'],['PageDown','PgDn']].forEach(([c,l],i)=>key(c,l,15.5+i%3,1.4+Math.floor(i/3)));
key('ArrowUp','↑',16.5,4.4);[['ArrowLeft','←'],['ArrowDown','↓'],['ArrowRight','→']].forEach(([c,l],i)=>key(c,l,15.5+i,5.4));
const map=new Map(keys.map(k=>[k.code,k]));document.querySelector('#count').textContent=keys.length+' 个独立键位';
function press(code,value){const k=map.get(code);if(!k)return;if(value)down.add(code);else down.delete(code);k.b.classList.toggle('down',value);k.b.setAttribute('aria-pressed',String(value));document.querySelector('#pressed').textContent=down.size?'当前按下：'+[...down].join(' + '):'等待输入';}
function release(){for(const c of [...down])press(c,false);}
function stop(){clearInterval(demoTimer);demoTimer=null;release();document.querySelector('#demo').textContent='演示逐键亮起';}
document.addEventListener('keydown',e=>{if(e.target.closest('button')&&!e.target.classList.contains('key'))return;if(map.has(e.code)){if(!e.metaKey&&!e.ctrlKey&&!['F4','F5','F11','F12','Tab'].includes(e.code))e.preventDefault();press(e.code,true);}});document.addEventListener('keyup',e=>press(e.code,false));window.addEventListener('blur',()=>{release();if(demoTimer)stop();});document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
document.querySelector('#clear').onclick=stop;document.querySelector('#theme').onclick=e=>{const dark=board.classList.toggle('dark');e.target.textContent=dark?'切换暖黄外壳':'切换深灰外壳';};
document.querySelector('#demo').onclick=()=>{if(demoTimer){stop();return;}demoIndex=0;document.querySelector('#demo').textContent='停止演示';demoTimer=setInterval(()=>{release();if(demoIndex>=keys.length){stop();return;}press(keys[demoIndex++].code,true);},100);};
const mouseButtons=[...document.querySelectorAll('[data-mouse]')];
function mouseRelease(){mouseButtons.forEach(b=>b.classList.remove('down'));}
mouseButtons.forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('down');document.querySelector('#pressed').textContent=['鼠标左键','鼠标中键','鼠标右键'][Number(b.dataset.mouse)];};b.onpointerup=b.onpointercancel=()=>{mouseRelease();document.querySelector('#pressed').textContent='等待输入';};});
document.querySelector('.mouse').oncontextmenu=e=>e.preventDefault();let wheelTimer;
document.querySelector('.mouse').addEventListener('wheel',e=>{e.preventDefault();const wheel=document.querySelector('.wheel');wheel.classList.add('down');document.querySelector('#pressed').textContent=e.deltaY<0?'滚轮向上':'滚轮向下';clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{wheel.classList.remove('down');document.querySelector('#pressed').textContent='等待输入';},250);},{passive:false});
window.addEventListener('blur',mouseRelease);
