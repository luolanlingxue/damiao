// Local sampled piano. AutoPiano original samples; see audio/upright/NOTICE.txt.
(()=>{
 const order='1234567890qwertyuiopasdfghjklzxcvbnm';
 const whiteSteps=[0,2,4,5,7,9,11];
 const keys=new Map([...order].map((key,i)=>[(/\d/.test(key)?'Digit':'Key')+key.toUpperCase(),36+12*Math.floor(i/7)+whiteSteps[i%7]]));
 const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
 const held=new Set(),voices=new Map(),tails=new Set();
 let enabled=false,volume=.6,octave=0,pedal=false,ctx=null,master=null;
 const samples=new Map(),sampleFiles=new Map();let loading=null;
 for(const [code,n]of keys){const char=code.startsWith('Digit')?code.slice(5):code.slice(3);sampleFiles.set(n,'a'+char.charCodeAt(0)+'.mp3');if(n<96&&[0,2,5,7,9].includes(n%12))sampleFiles.set(n+1,'b'+char.charCodeAt(0)+'.mp3');}
 function midi(code,shift=false){let n=keys.get(code);if(n===undefined)return null;if(shift){if(n>=96||![0,2,5,7,9].includes(n%12))return null;n++;}return n+octave*12;}
 function name(n){return names[n%12]+(Math.floor(n/12)-1);}
 function ready(){
  if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);
  }if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx;
 }
 async function warm(){
  ready();if(samples.size===61)return;if(loading)return loading;
  loading=Promise.allSettled([...sampleFiles].filter(([n])=>!samples.has(n)).map(async([n,file])=>{
   const r=await fetch('audio/upright/'+file);if(!r.ok)throw Error('Missing upright sample: '+file);
   samples.set(n,await ctx.decodeAudioData(await r.arrayBuffer()));
  })).finally(()=>{loading=null;});return loading;
 }
 function releaseVoice(v,fast=false){
  if(v.released)return;v.released=true;tails.delete(v);const t=ctx.currentTime;
  v.gain.gain.cancelAndHoldAtTime(t);v.gain.gain.setTargetAtTime(0,t,fast?.012:.085);
  for(const o of v.osc)o.stop(t+(fast?.06:.42));
 }
 function stop(){for(const v of voices.values())releaseVoice(v,true);for(const v of [...tails])releaseVoice(v,true);voices.clear();held.clear();pedal=false;}
 function noteOn(code,n,level=1){
  if(!volume)return;ready();if(ctx.state!=='running')return;
  if(voices.size+tails.size>=24){const first=tails.values().next().value||voices.values().next().value;if(first){releaseVoice(first,true);for(const [k,v]of voices)if(v===first)voices.delete(k);}}
  const base=Math.max(36,Math.min(96,n)),buffer=samples.get(base);if(!buffer){warm();return;}
  const t=ctx.currentTime,g=ctx.createGain();g.connect(master);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.8*Math.max(0,Math.min(1,level)),t+.004);
  const source=ctx.createBufferSource();source.buffer=buffer;source.playbackRate.value=Math.pow(2,(n-base)/12);source.connect(g);source.start(t);
  const v={gain:g,osc:[source],n,code,released:false};voices.set(code,v);
  source.onended=()=>{source.disconnect();g.disconnect();tails.delete(v);if(voices.get(code)===v)voices.delete(code);};
 }
 function input(code,on){
  if(!enabled)return;
  if(on){if(held.has(code))return;held.add(code);}else held.delete(code);
  if(code==='Space'){pedal=on;if(!on)for(const v of [...tails])releaseVoice(v);return;}
  if(!on){const v=voices.get(code);if(v){voices.delete(code);if(pedal)tails.add(v);else releaseVoice(v);}return;}
  if([...held].some(k=>/^(Control|Alt|Meta)/.test(k)))return;
  const n=midi(code,held.has('ShiftLeft')||held.has('ShiftRight'));if(n!==null)noteOn(code,n);
 }
 function configure(p){
  const next=!!p.PianoMode,nextOctave=Math.max(-1,Math.min(1,Number(p.PianoOctave)||0));
  if(next!==enabled||nextOctave!==octave)stop();enabled=next;octave=nextOctave;
  const v=Number(p.PianoVolume??60);volume=Number.isFinite(v)?Math.max(0,Math.min(100,v))/100:.6;
  if(!volume)stop();if(enabled&&volume)try{ready();warm();}catch{}if(master)master.gain.setTargetAtTime(volume,ctx.currentTime,.015);
 }
 function label(code){if(!enabled)return null;if(code==='Space')return '延音';const v=voices.get(code)||[...voices.values()].find(v=>v.code===code),n=v?.n??midi(code,held.has('ShiftLeft')||held.has('ShiftRight'));return n===null?null:name(n);}
 function trigger(id,code,sharp,level=1){if(!enabled)return;const n=midi(code,sharp);if(n===null)return;noteOn(id,n,level);const v=voices.get(id);if(v)v.code=code;}
 function lift(id){const v=voices.get(id);if(v){voices.delete(id);releaseVoice(v);}}
 async function preview(){try{ready();await ctx.resume();await warm();const was=enabled;enabled=true;noteOn('__preview',60+octave*12);setTimeout(()=>{const v=voices.get('__preview');if(v){voices.delete('__preview');releaseVoice(v);}},450);enabled=was;}catch{}}
 window.Piano={input,configure,stop,label,midi,name,preview,warm,sampleFiles,trigger,lift,get active(){return [...voices.values()].map(v=>({code:v.code,n:v.n}));},get enabled(){return enabled;},get loaded(){return samples.size;},get volume(){return volume;},get octave(){return octave;}};
 window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();
