const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sources=[];
function parameter(){return {value:0,setValueAtTime(){},linearRampToValueAtTime(){},cancelAndHoldAtTime(){},setTargetAtTime(v){this.value=v;}};}
class AudioContext {
 constructor(){this.state='running';this.currentTime=1;this.sampleRate=48000;this.destination={};}
 resume(){return Promise.resolve();}
 createGain(){return {gain:parameter(),connect(){},disconnect(){}};}
 async decodeAudioData(data){return {file:data};}
 createBufferSource(){const s={playbackRate:{value:1},stops:[],connect(){},disconnect(){},start(){sources.push(this);},stop(t){this.stops.push(t);}};return s;}
}
(async()=>{
 const window={AudioContext,addEventListener(){}},context=vm.createContext({window,document:{addEventListener(){}},setTimeout:()=>0,fetch:async file=>({ok:true,arrayBuffer:async()=>file}),console});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/piano.js'),'utf8'),context);const p=window.Piano;
 const white=['C2','D2','E2','F2','G2','A2','B2','C3','D3','E3','F3','G3','A3','B3','C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5','A5','B5','C6','D6','E6','F6','G6','A6','B6','C7'];
 const order='1234567890qwertyuiopasdfghjklzxcvbnm';let checks=0;
 for(let i=0;i<order.length;i++){const c=order[i],code=(/\d/.test(c)?'Digit':'Key')+c.toUpperCase();assert.equal(p.name(p.midi(code)),white[i]);const n=p.midi(code,true);if(p.midi(code)<96&&[0,2,5,7,9].includes(p.midi(code)%12))assert.equal(n,p.midi(code)+1);else assert.equal(n,null);checks+=2;}
 assert.equal(p.sampleFiles.size,61);assert.equal(p.sampleFiles.get(60),'a84.mp3');assert.equal(p.sampleFiles.get(61),'b84.mp3');
 p.input('KeyT',true);assert.equal(sources.length,0);
 p.configure({PianoMode:true,PianoVolume:60});await p.warm();
 p.input('KeyT',true);assert.equal(sources.at(-1).buffer.file,'audio/upright/a84.mp3');assert.equal(p.label('KeyT'),'C4');
 const t=sources.at(-1);p.input('KeyT',true);assert.equal(sources.at(-1),t);
 p.input('KeyU',true);p.input('KeyO',true);assert.equal(sources.length,3);p.input('KeyT',false);assert.equal(t.stops.length,1);assert.equal(sources[1].stops.length,0);
 p.stop();p.input('Space',true);p.input('KeyT',true);const sustained=sources.at(-1);p.input('KeyT',false);assert.equal(sustained.stops.length,0);p.input('Space',false);assert.equal(sustained.stops.length,1);
 p.input('ShiftLeft',true);p.input('KeyT',true);assert.equal(sources.at(-1).buffer.file,'audio/upright/b84.mp3');p.input('ShiftLeft',false);p.input('KeyT',false);assert.equal(sources.at(-1).stops.length,1);
 p.stop();const before=sources.length;p.input('ControlLeft',true);p.input('KeyT',true);assert.equal(sources.length,before);p.stop();
 p.input('KeyT',true);const voice=sources.at(-1);p.configure({PianoMode:false});assert.equal(voice.stops.length,1);
 p.configure({PianoMode:true,PianoVolume:0});const muted=sources.length;p.input('KeyT',true);assert.equal(sources.length,muted);
 const root=path.join(__dirname,'../web/audio/upright'),manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
 for(const f of manifest.files){const b=fs.readFileSync(path.join(root,path.basename(f.path)));assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),f.sha);checks++;}
 console.log('PASS: '+checks+' exact white/black mappings and original sample hashes; chords, sustain, release, shortcuts, mute and cleanup');
})().catch(e=>{console.error(e);process.exitCode=1;});
