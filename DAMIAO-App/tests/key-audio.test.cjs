const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const events={sources:[],gains:[]};
class AudioContext {
 constructor(){this.state='running';this.sampleRate=48000;this.currentTime=1;this.destination={};}
 resume(){this.state='running';return Promise.resolve();}
 createBuffer(channels,length){const data=new Float32Array(length);return {getChannelData:()=>data};}
 createBufferSource(){const source={playbackRate:{value:1},connect(){},disconnect(){},start(){events.sources.push(this);},stop(){this.onended();}};return source;}
 createBiquadFilter(){return {frequency:{},Q:{},connect(){},disconnect(){}};}
 createGain(){const values=[];events.gains.push(values);return {gain:{setValueAtTime:v=>values.push(v),linearRampToValueAtTime:v=>values.push(v)},connect(){},disconnect(){}};}
}
const context=vm.createContext({window:{AudioContext},document:{createElement:()=>({setAttribute(){}}),querySelector:()=>({append(){}})},performance:{now:()=>1000},console});
const source=fs.readFileSync(require('node:path').join(__dirname,'../web/key-effects.js'),'utf8').split('const pressWithMotion=')[0];
vm.runInContext(source,context);
const run=code=>vm.runInContext(code,context);
for(const style of ['classic','blue','red','thock']){
 run(`applyKeyAudioOptions({KeySound:true,KeySoundStyle:'${style}',KeySoundVolume:70});prepareKeyAudio();playKeyClick(true)`);
 const data=events.sources.at(-1).buffer.getChannelData(0);
 assert(data.length>2000);assert(data.every(Number.isFinite));assert(data.some(v=>v!==0));
}
const count=events.sources.length;
run('applyKeyAudioOptions({KeySound:true,KeySoundVolume:0});playKeyClick(true)');
assert.equal(events.sources.length,count,'zero volume must be silent');
run('applyKeyAudioOptions({KeySound:false,KeySoundVolume:50});playKeyClick()');
assert.equal(events.sources.length,count,'disabled typing must be silent');
run('playKeyClick(true)');assert.equal(events.sources.length,count+1,'preview works without enabling typing sound');
assert(Math.abs(events.gains.at(-1)[0]-.22*.5/.7)<1e-9);
run('applyKeyAudioOptions({KeySoundStyle:"unknown",KeySoundVolume:200})');
assert.equal(run('keySoundStyle'),'classic');assert.equal(run('keySoundVolume'),1);
run('applyKeyAudioOptions({})');assert.equal(run('keySoundVolume'),.7);assert.equal(run('keySoundEnabled'),false);
console.log('PASS: four audio presets, volume, mute, preview and legacy settings');

run('kuroDownIndex=0;kuroUpIndex=0;kuroSpaceIndex=0');
for(const [code,released,slot]of [['Space',false,'space0'],['Space',false,'space1'],['Space',true,'space_up'],['Enter',false,'enter'],['NumpadEnter',true,'enter_up'],['Backspace',false,'backspace'],['KeyA',false,'k0'],['KeyB',false,'k1'],['KeyA',true,'up0']])assert.equal(run(`kuroKeySlot('${code}',${released})`),slot);
run('kuroSlots.forEach(slot=>kuroBuffers.set(slot,{slot}));applyKeyAudioOptions({KeySound:true,KeySoundStyle:"kurocat",KeySoundVolume:50});playKeyClick(false,"Enter")');
assert.equal(events.sources.at(-1).buffer.slot,'enter');
run('playKeyClick(false,"Space",true)');assert.equal(events.sources.at(-1).buffer.slot,'space_up');
const beforeMute=events.sources.length;
run('applyKeyAudioOptions({KeySound:true,KeySoundStyle:"kurocat",KeySoundVolume:0});playKeyClick(false,"Enter")');assert.equal(events.sources.length,beforeMute);
console.log('PASS: KuroCat special keys, sample rotation, release mapping and mute');