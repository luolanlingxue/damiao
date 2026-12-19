// Alarm sound is opt-in per reminder. Popup-only alarms never create an audio context.
(()=>{

 let desktopClock=null;
 window.setDesktopAlarmClock=value=>{desktopClock=value?{...value,at:performance.now()}:null;};
 window.desktopAlarmRemaining=now=>desktopClock?Math.max(0,Math.ceil(desktopClock.seconds-(now-desktopClock.at)/1000)):null;
 window.paintDesktopAlarmClock=now=>{
  if(!desktopClock||window.desktopDock?.amount>0||dockExit.active)return;
  const seconds=window.desktopAlarmRemaining(now),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60,text=hours?hours+':'+String(minutes).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'):Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const c=out;c.save();c.translate(655,290);c.scale(.62,.62);c.lineWidth=2.6;c.strokeStyle='#a06f44';c.fillStyle='#ffe8b6';
  for(const [x,y,rx,ry]of [[-75,-51,21,27],[-28,-78,23,29],[28,-78,23,29],[75,-51,21,27],[0,16,84,66]]){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();c.stroke();}
  c.fillStyle='#fffdf3';c.beginPath();c.ellipse(0,17,73,55,0,0,Math.PI*2);c.fill();c.strokeStyle='#e8a768';c.lineWidth=4;c.beginPath();c.ellipse(0,17,66,49,0,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(0,Math.min(1,seconds/desktopClock.total)));c.stroke();
  c.fillStyle='#6f4f41';c.textAlign='center';c.textBaseline='middle';c.font='600 '+(hours?25:34)+'px "Segoe UI",sans-serif';c.fillText(text,0,24,124);c.font='12px "Microsoft YaHei",sans-serif';c.fillStyle='#a67756';c.fillText('暖暖的约定',0,-7);
  c.font='13px "Microsoft YaHei",sans-serif';c.fillStyle='#815c43';const label=desktopClock.title.length>12?desktopClock.title.slice(0,11)+'…':desktopClock.title;c.fillText(label,0,106,184);c.restore();
 };

 let cue=null,audio=null,nodes=[],bellTimer=null;
 function bell(volume){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume();const t=audio.currentTime;for(const [freq,delay]of [[880,0],[1174,.16],[880,.38],[1318,.55]]){const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,t+delay);g.gain.linearRampToValueAtTime(volume/100*.12,t+delay+.012);g.gain.exponentialRampToValueAtTime(.0001,t+delay+.6);o.connect(g);g.connect(audio.destination);o.start(t+delay);o.stop(t+delay+.65);nodes.push(o);o.onended=()=>{nodes=nodes.filter(n=>n!==o);o.disconnect();g.disconnect();};}}catch{}}
 window.stopAlarmCue=()=>{cue=null;clearInterval(bellTimer);bellTimer=null;for(const node of nodes){try{node.stop();}catch{}}nodes=[];};
 window.startAlarmCue=(sound=false,animate=true,volume=50)=>{window.stopAlarmCue();if(sound){bell(volume);let count=0;bellTimer=setInterval(()=>{if(++count>=3){clearInterval(bellTimer);bellTimer=null;return;}bell(volume);},5000);}if(!animate)return;cue={at:performance.now()};seeking.active=false;seeking.returnAt=0;seeking.pendingWake=false;resetPetInput();if(motion==='sleep'){window.seekWakeNoSmile=false;setMotion('wake');}else setMotion('pet');};
 // The decorative alarm clock overlay is removed; reminder animation will be redesigned later.
 window.paintAlarmCue=()=>{};
})();
