const $=id=>document.getElementById(id),send=msg=>window.chrome?.webview?.postMessage(JSON.stringify(msg));
const order='1234567890qwertyuiopasdfghjklzxcvbnm',steps=[0,2,4,5,7,9,11],names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'],sol=['do','re','mi','fa','so','la','si'],buttons=new Map();let enabled=false,lastOctave=null;
function noteName(n){return names[n%12]+(Math.floor(n/12)-1);}
for(let i=0;i<order.length;i++){
 const n=36+12*Math.floor(i/7)+steps[i%7],key=order[i];
 add(key,n,false,i);if(n<96&&[0,2,5,7,9].includes(n%12))add(i<10?'!@#$%^&*()'[i]:key.toUpperCase(),n+1,true,i+.69);
}
function add(key,n,black,x){
 const b=document.createElement('button');b.type='button';b.className='pkey '+(black?'black':'white');b.style.left=(x/36*100)+'%';b.setAttribute('aria-label',key+' '+noteName(n));b.setAttribute('aria-pressed','false');
 const char=document.createElement('span');char.className='keychar';char.textContent=key;const name=document.createElement('span');name.className='notename';name.textContent=noteName(n);b.append(char,name);
 if(!black){const syllable=document.createElement('span');syllable.className='solfege';syllable.textContent=sol[steps.indexOf(n%12)];b.append(syllable);}
 b.dataset.note=n;buttons.set(n,b);$('piano').append(b);
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);send({type:'note',key,down:true});};
 const up=()=>send({type:'note',key,down:false});b.onpointerup=up;b.onpointercancel=up;b.onlostpointercapture=up;
}
$('mode').onclick=()=>send({type:'mode',enabled:!enabled});$('volume').oninput=()=>{ $('volumeText').textContent=$('volume').value+'%';send({type:'volume',value:Number($('volume').value)});};$('octave').onchange=()=>send({type:'octave',value:Number($('octave').value)});
let songs=PianoLibrary.read(localStorage);
function renderSongs(selected='twinkle'){
 $('songList').replaceChildren();for(const song of songs){const option=document.createElement('option');option.value=song.id;option.textContent=song.title+(song.score?'':' · 待导入曲谱');$('songList').append(option);}$('songList').value=selected;
}
renderSongs();
$('example').onclick=()=>{const song=songs.find(s=>s.id===$('songList').value);if(!song)return;$('songTitle').value=song.title;
 if(!song.score){$('score').value='';$('bpm').value=song.bpm;saveDraft();$('libraryNotice').textContent='已记录你指定的 MuseScore 版本，尚缺可读取的完整曲谱。请提供曲谱文件后再加入播放。';return;}
 $('score').value=song.score;$('bpm').value=song.bpm;send({type:'octave',value:0});$('libraryNotice').textContent='已载入《'+song.title+'》。'+(song.description||'可以调整后播放。');saveDraft();
};
$('saveSong').onclick=()=>{try{
 const title=$('songTitle').value.trim(),same=songs.find(s=>s.title===title),id=same?.id||'song-'+Date.now().toString(36);
 songs=PianoLibrary.save(localStorage,{id,title,score:$('score').value,bpm:Number($('bpm').value)});renderSongs(id);saveDraft();$('libraryNotice').textContent='已保存《'+title+'》，下次打开仍可选择。';
}catch(e){$('libraryNotice').textContent=e.message;}};
$('play').onclick=()=>send({type:'play',score:$('score').value,bpm:Number($('bpm').value)});$('cancel').onclick=()=>send({type:'stop'});
function saveDraft(){try{localStorage.setItem('damiao-piano-score',$('score').value);localStorage.setItem('damiao-piano-title',$('songTitle').value);localStorage.setItem('damiao-piano-bpm',$('bpm').value);}catch{}}
try{$('songTitle').value=localStorage.getItem('damiao-piano-title')||'';$('score').value=localStorage.getItem('damiao-piano-score')||'';$('bpm').value=localStorage.getItem('damiao-piano-bpm')||100;}catch{}
$('songTitle').oninput=saveDraft;$('score').oninput=saveDraft;$('bpm').onchange=saveDraft;
document.addEventListener('focusin',e=>send({type:'editing',value:!!e.target.closest('textarea,input,select')}));
document.addEventListener('focusout',()=>setTimeout(()=>send({type:'editing',value:!!document.activeElement.closest('textarea,input,select')}),0));
window.addEventListener('blur',()=>{send({type:'editing',value:false});send({type:'release-pointer'});});
window.chrome?.webview?.addEventListener('message',event=>{const s=event.data;if(s.type==='error'){$('error').textContent=s.message;return;}if(s.type==='draft')return;
 enabled=s.enabled;$('mode').textContent=enabled?'钢琴已开启 ♫':'开启钢琴';$('volumeText').textContent=s.volume+'%';if(document.activeElement!==$('volume'))$('volume').value=s.volume;if(document.activeElement!==$('octave'))$('octave').value=s.octave;
 $('load').textContent=s.loaded===61?'61 个琴音已就绪':'琴音加载 '+s.loaded+'/61';const active=new Set(s.active.map(v=>v.n));
 for(const [base,b]of buttons){const n=base+s.octave*12;if(lastOctave!==s.octave){b.querySelector('.notename').textContent=noteName(n);b.setAttribute('aria-label',b.querySelector('.keychar').textContent+' '+noteName(n));}b.classList.toggle('active',active.has(n));b.setAttribute('aria-pressed',String(active.has(n)));}
 lastOctave=s.octave;$('note').textContent=active.size?[...active].map(noteName).join(' · '):'等待第一个音符';$('range').textContent=noteName(36+s.octave*12)+' — '+noteName(96+s.octave*12);
 $('progress').textContent=s.playing?'正在弹奏 '+s.index+' / '+s.total+' · '+s.token:s.total&&s.index>=s.total?'演奏完成':'等待你的旋律';$('timeline').max=Math.max(1,s.total);$('timeline').value=s.index;$('error').textContent=s.error||'';
});
send({type:'ready'});
