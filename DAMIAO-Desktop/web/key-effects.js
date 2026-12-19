let keySoundStyle="classic",keySoundVolume=.7,keyAudioBuffers=new Map();
let keySoundEnabled=false,keyAudio=null,lastKeySound=-1000,keyVoices=0,starsEnabled=true;
const whimStars=[];
function effectButton(text,onClick,pressed){const button=document.createElement('button');button.type='button';button.textContent=text;button.setAttribute('aria-pressed',String(pressed));button.onclick=()=>onClick(button);document.querySelector('.motion-tools').append(button);return button;}
const keySoundButton=effectButton('键盘音效：关',button=>{keySoundEnabled=!keySoundEnabled;button.textContent='键盘音效：'+(keySoundEnabled?'开':'关');button.setAttribute('aria-pressed',String(keySoundEnabled));if(keySoundEnabled)prepareKeyAudio();},false);
effectButton('奇想星气泡：开',button=>{starsEnabled=!starsEnabled;button.textContent='奇想星气泡：'+(starsEnabled?'开':'关');button.setAttribute('aria-pressed',String(starsEnabled));if(!starsEnabled)whimStars.length=0;},true);
function prepareKeyAudio(){try{keyAudio??=new(window.AudioContext||window.webkitAudioContext)();if(keyAudio.state==='suspended')keyAudio.resume();}catch{keySoundButton.title='当前浏览器无法播放音效';}}
// Recorded samples from qianyiai/KuroCat, MIT. See audio/kurocat/NOTICE.txt.
const kuroSlots=[...Array.from({length:8},(_,i)=>'k'+i),...Array.from({length:4},(_,i)=>'up'+i),'space0','space1','space_up','enter','enter_up','backspace'];
const kuroBuffers=new Map();let kuroLoading=null,kuroDownIndex=0,kuroUpIndex=0,kuroSpaceIndex=0;
async function warmKuroAudio(){
 if(!keyAudio||kuroBuffers.size===kuroSlots.length)return;
 if(kuroLoading)return kuroLoading;
 kuroLoading=Promise.allSettled(kuroSlots.filter(slot=>!kuroBuffers.has(slot)).map(async slot=>{
  const response=await fetch('audio/kurocat/'+slot+'.mp3');if(!response.ok)throw Error('Missing KuroCat sound: '+slot);
  kuroBuffers.set(slot,await keyAudio.decodeAudioData(await response.arrayBuffer()));
 })).finally(()=>{kuroLoading=null;});return kuroLoading;
}
function kuroKeySlot(code,released){
 if(code==='Space')return released?'space_up':'space'+(kuroSpaceIndex++%2);
 if(code==='Enter'||code==='NumpadEnter')return released?'enter_up':'enter';
 if(code==='Backspace'&&!released)return 'backspace';
 return released?'up'+(kuroUpIndex++%4):'k'+(kuroDownIndex++%8);
}
function playKuroKey(code,released,preview){
 if((!preview&&!keySoundEnabled)||keySoundVolume===0||keyVoices>=24)return;
 prepareKeyAudio();if(!keyAudio||keyAudio.state!=='running')return;
 const slot=kuroKeySlot(code,released),buffer=kuroBuffers.get(slot);
 if(!buffer){warmKuroAudio();return;}
 const source=keyAudio.createBufferSource(),gain=keyAudio.createGain();source.buffer=buffer;
 source.playbackRate.value=.985+Math.random()*.03;
 gain.gain.value=(released?.52:.58)*(.93+Math.random()*.12)*keySoundVolume;
 source.connect(gain);gain.connect(keyAudio.destination);keyVoices++;
 source.onended=()=>{keyVoices--;source.disconnect();gain.disconnect();};source.start();
}
const keySoundPresets={
 kurocat:{recorded:true},
 classic:{duration:.06,frequency:1800,q:.8,level:.22,decay:.007,body:0},
 blue:{duration:.095,frequency:3100,q:1.1,level:.24,decay:.005,body:.24,second:.018},
 red:{duration:.07,frequency:1050,q:.65,level:.19,decay:.009,body:.12},
 thock:{duration:.11,frequency:620,q:.7,level:.25,decay:.014,body:.38}
};
function applyKeyAudioOptions(p){
 window.Piano?.configure(p);
 keySoundEnabled=!!p.KeySound;
 keySoundStyle=Object.hasOwn(keySoundPresets,p.KeySoundStyle)?p.KeySoundStyle:'classic';
 const volume=Number(p.KeySoundVolume??70);keySoundVolume=Number.isFinite(volume)?Math.max(0,Math.min(100,volume))/100:.7;
 if(keySoundStyle==='kurocat'&&keySoundEnabled){prepareKeyAudio();warmKuroAudio();}
 keySoundButton.textContent='键盘音效：'+(keySoundEnabled?'开':'关');keySoundButton.setAttribute('aria-pressed',String(keySoundEnabled));
}
function keySoundBuffer(style){
 if(keyAudioBuffers.has(style))return keyAudioBuffers.get(style);
 const p=keySoundPresets[style],buffer=keyAudio.createBuffer(1,Math.ceil(keyAudio.sampleRate*p.duration),keyAudio.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++){
  const t=i/keyAudio.sampleRate,attack=Math.min(1,t/.0007),noise=(Math.random()*2-1)*Math.exp(-t/p.decay);
  const latch=p.second&&t>p.second?(Math.random()*2-1)*Math.exp(-(t-p.second)/.0035)*.65:0;
  const body=Math.sin(2*Math.PI*(style==='thock'?165:240)*t)*Math.exp(-t/.018)*p.body;
  data[i]=(noise+latch+body)*attack*.8;
 }
 keyAudioBuffers.set(style,buffer);return buffer;
}
function playKeyClick(preview=false,code="KeyA",released=false){
 if(window.Piano?.enabled)return;
 if(keySoundStyle==="kurocat"){playKuroKey(code,released,preview);return;}
 const now=performance.now();if((!preview&&!keySoundEnabled)||keySoundVolume===0||(!preview&&now-lastKeySound<25)||keyVoices>=8)return;
 prepareKeyAudio();if(!keyAudio||keyAudio.state!=='running')return;
 if(!preview)lastKeySound=now;keyVoices++;
 const p=keySoundPresets[keySoundStyle],t=keyAudio.currentTime,source=keyAudio.createBufferSource(),filter=keyAudio.createBiquadFilter(),gain=keyAudio.createGain();
 source.buffer=keySoundBuffer(keySoundStyle);filter.type=keySoundStyle==='classic'||keySoundStyle==='blue'?'bandpass':'lowpass';filter.frequency.value=p.frequency;filter.Q.value=p.q;
 gain.gain.setValueAtTime(p.level*keySoundVolume/.7,t);gain.gain.setValueAtTime(p.level*keySoundVolume/.7,t+p.duration-.012);gain.gain.linearRampToValueAtTime(0,t+p.duration);
 source.connect(filter);filter.connect(gain);gain.connect(keyAudio.destination);
 source.onended=()=>{keyVoices--;source.disconnect();filter.disconnect();gain.disconnect();};source.start(t);source.stop(t+p.duration);
}
async function previewKeySound(){prepareKeyAudio();if(!keyAudio)return;try{await keyAudio.resume();if(keySoundStyle==="kurocat")await warmKuroAudio();playKeyClick(true);}catch{}}
window.applyKeyAudioOptions=applyKeyAudioOptions;window.previewKeySound=previewKeySound;
const pressWithMotion=press;press=function(code,value){if(!window.pianoSyntheticInput)window.Piano?.input(code,value);const wasDown=down.has(code),fresh=value&&!wasDown;pressWithMotion(code,value);if(!value&&wasDown&&map.has(code)&&keySoundStyle==="kurocat")playKeyClick(false,code,true);if(!fresh||!map.has(code))return;playKeyClick(false,code);if(!starsEnabled)return;const point=target(code);if(!point)return;if(whimStars.length>=10)whimStars.shift();whimStars.push({x:point.x,y:point.y,start:performance.now(),rotation:(whimStars.length%2?1:-1)*.12,size:keyStarLabel(code).length>3?36:29,label:keyStarLabel(code),drift:(whimStars.length%2?1:-1)*(12+whimStars.length%3*7)});};
function starPath(context,r){const points=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r*.48:r;return{x:Math.cos(a)*rad,y:Math.sin(a)*rad};});context.beginPath();for(let i=0;i<10;i++){const prev=points[(i+9)%10],p=points[i],next=points[(i+1)%10],cut=i%2?.10:.17,incoming={x:p.x+(prev.x-p.x)*cut,y:p.y+(prev.y-p.y)*cut},outgoing={x:p.x+(next.x-p.x)*cut,y:p.y+(next.y-p.y)*cut};if(i===0)context.moveTo(incoming.x,incoming.y);else context.lineTo(incoming.x,incoming.y);context.quadraticCurveTo(p.x,p.y,outgoing.x,outgoing.y);}context.closePath();}
function keyStarLabel(code){
 const pianoLabel=window.Piano?.label(code);if(pianoLabel)return pianoLabel;
 const special={Space:'Space',ControlLeft:'Ctrl',ControlRight:'Ctrl',ShiftLeft:'Shift',ShiftRight:'Shift',AltLeft:'Alt',AltRight:'Alt',MetaLeft:'Win',MetaRight:'Win',Backspace:'Bksp',CapsLock:'Caps',ContextMenu:'Menu',PrintScreen:'PrtSc',ScrollLock:'ScrLk',PageUp:'PgUp',PageDown:'PgDn',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Backquote:'~',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/'};
 if(special[code])return special[code];if(code.startsWith('Key'))return code.slice(3);if(code.startsWith('Digit'))return code.slice(5);return map.get(code)?.label.replaceAll('\n',' ').trim()||code;
}
function drawWhimYarn(c,r){
 c.save();starPath(c,r);c.clip();c.lineCap='round';c.lineJoin='round';
 // Bundles wrap each point, leaving the luminous core clear for key legends.
 for(let tip=0;tip<5;tip++){c.save();c.rotate(tip*Math.PI*2/5);for(let row=0;row<6;row++){
  const y=-r*.88+row*r*.075,span=r*(.12+row*.055);
  c.beginPath();c.moveTo(-span-3,y+3);c.quadraticCurveTo(0,y+7,span+3,y-3);
  c.strokeStyle=tip<2?'#c0addf':'#e7a5cc';c.lineWidth=r*.065;c.stroke();
  c.strokeStyle=tip<2?'#e5ddfa':'#fbd8ec';c.lineWidth=r*.021;c.stroke();
 }c.restore();}
 for(const [a,b]of [[-.7,.3],[.6,-.5]]){c.beginPath();c.moveTo(-r*.7,r*a);c.quadraticCurveTo(0,-r*.15,r*.7,r*b);c.strokeStyle='#dab3d5';c.lineWidth=r*.037;c.stroke();}c.restore();
 // A loose yarn end continues outside the silhouette: preserve this signature detail.
 c.save();c.lineCap='round';c.beginPath();c.moveTo(-r*.43,r*.52);c.bezierCurveTo(-r*.62,r*.88,-r*.07,r*.91,-r*.13,r*1.15);c.bezierCurveTo(-r*.15,r*1.26,-r*.35,r*1.25,-r*.27,r*1.39);c.strokeStyle='#e6a3ce';c.lineWidth=r*.055;c.stroke();c.strokeStyle='#ffe0f1';c.lineWidth=r*.017;c.stroke();c.restore();
}
function starPosition(s,u){const rise=Math.max(0,(u-.16)/.84);return{x:Math.max(s.size+2,Math.min(798-s.size,s.x+s.drift*rise)),y:s.y-82*rise};}
function drawWhimStars(now){
 const c=starCtx;c.clearRect(0,0,starCanvas.width,starCanvas.height);
 for(let i=whimStars.length-1;i>=0;i--){const s=whimStars[i],u=(now-s.start)/1550;if(u>=1){whimStars.splice(i,1);continue;}const position=starPosition(s,u),fade=Math.min(1,u*10)*Math.min(1,(1-u)*5),scale=.72+.28*Math.sin(Math.min(1,u*5)*Math.PI/2);
 // Continuous paired luminous ribbons, with small stars following the same trail.
 const tail=starPosition(s,Math.max(0,u-.32)),mid={x:(tail.x+position.x)/2+s.drift*.25,y:(tail.y+position.y)/2};
 for(const [offset,color]of [[-3,'#f2a8dc'],[3,'#9cdcf5']]){c.save();c.globalAlpha=fade*.65;const glow=c.createLinearGradient(tail.x,tail.y,position.x,position.y);glow.addColorStop(0,'rgba(210,185,245,0)');glow.addColorStop(.55,color);glow.addColorStop(1,'#fff1fc');c.strokeStyle=glow;c.shadowColor=color;c.shadowBlur=11;c.lineCap='round';c.lineWidth=3;c.beginPath();c.moveTo(tail.x+offset,tail.y+12);c.quadraticCurveTo(mid.x+offset,mid.y+6,position.x+offset,position.y+5);c.stroke();c.restore();}
 for(let n=5;n>=1;n--){const past=u-n*.065;if(past<0)continue;const q=starPosition(s,past);c.save();c.translate(q.x+(n%2?1:-1)*7,q.y+n*3);c.scale(Math.cos(u*Math.PI*2+n*.3),1);c.globalAlpha=fade*(.5-n*.055);starPath(c,Math.max(2,9-n*1.2));c.fillStyle=n%2?'#f5c6e8':'#b8e7f7';c.fill();c.restore();}
 c.save();c.translate(position.x,position.y);c.scale(scale,scale);c.globalAlpha=fade;c.save();const turn=Math.cos(u*Math.PI*2);c.scale(turn,1);c.shadowColor='#eeb8eb';c.shadowBlur=12;starPath(c,s.size);const g=c.createLinearGradient(-s.size,-s.size,s.size,s.size);g.addColorStop(0,'#b6eafa');g.addColorStop(.48,'#fffaff');g.addColorStop(1,'#f4b5df');c.fillStyle=g;c.fill();c.shadowBlur=0;c.strokeStyle='#cda4cf';c.lineWidth=1.1;c.stroke();drawWhimYarn(c,s.size);c.restore();
 // Legends never inherit the star rotation; a quiet center keeps text readable.
 c.globalAlpha=fade*Math.min(1,Math.abs(Math.cos(u*Math.PI*2))*2);c.fillStyle='#62416a';c.shadowColor='#fff9ff';c.shadowBlur=3;c.textAlign='center';c.textBaseline='middle';c.font='700 '+(s.label.length>4?11:s.label.length>2?12:16)+'px "Segoe UI","Microsoft YaHei",sans-serif';c.fillText(s.label,0,1,s.size*1.12);c.restore();
 }
}
const starCanvas=document.createElement('canvas');starCanvas.width=800;starCanvas.height=650;starCanvas.setAttribute('aria-hidden','true');starCanvas.style.cssText='position:absolute;inset:0 auto auto 0;width:800px;height:650px;pointer-events:none;z-index:30';actor.after(starCanvas);const starCtx=starCanvas.getContext('2d');
document.addEventListener('visibilitychange',()=>{if(document.hidden)whimStars.length=0;});

const releaseWithPiano=release;release=function(){window.Piano?.stop();releaseWithPiano();};
