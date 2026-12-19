(()=>{
 const white='1234567890qwertyuiopasdfghjklzxcvbnm',symbols='!@#$%^&*()';
 function decode(char){
  const symbol=symbols.indexOf(char);const base=symbol>=0?'1234567890'[symbol]:char.toLowerCase();
  if(!white.includes(base)||base.length!==1)return null;
  const code=(/\d/.test(base)?'Digit':'Key')+base.toUpperCase(),sharp=symbol>=0||/[A-Z]/.test(char);
  if(Piano.midi(code,sharp)===null)return null;return{char,code,sharp};
 }
 function parse(text){
  if(typeof text!=='string'||text.length>12000)throw Error('键盘谱最多 12000 个字符');
  const steps=[];let i=0;
  function readNote(char){const note=decode(char);if(!note)throw Error('第 '+i+' 个字符不是有效琴键：'+char);if(text[i]===':'){i++;const match=text.slice(i).match(/^\d+(?:\.\d+)?/);if(!match)throw Error('冒号后需要持续拍数');note.hold=Number(match[0]);if(note.hold<.125||note.hold>48)throw Error('持续拍数需在 0.125～48 之间');i+=match[0].length;}return note;}
  while(i<text.length){const c=text[i++];if(/\s/.test(c)||c==='|')continue;
   if(c==='-'){steps.push({notes:[],token:'-'});continue;}
   if(c==='['){const start=i-1,notes=[];while(i<text.length&&text[i]!==']'){const char=text[i++];if(/\s/.test(char))continue;const note=readNote(char);if(notes.some(n=>n.code===note.code&&n.sharp===note.sharp))throw Error('一个和弦内不能重复同一音符');notes.push(note);if(notes.length>10)throw Error('一个和弦最多 10 个音');}
    if(i>=text.length)throw Error('和弦缺少右括号 ]');i++;if(!notes.length)throw Error('和弦不能为空');steps.push({notes,token:text.slice(start,i)});continue;}
   const note=readNote(c);steps.push({notes:[note],token:c+(note.hold?':'+note.hold:'')});
  }if(!steps.length)throw Error('请先输入键盘谱');if(steps.length>2000)throw Error('键盘谱最多 2000 拍');return steps;
 }
 let playing=false,steps=[],index=0,bpm=100,start=0,next=0,generation=0,error='',token='',lastPublish=0;
 const scripted=new Map(),pointerRequests=new Set();
 function animate(code,on){window.pianoSyntheticInput=true;try{press(code,on);}finally{window.pianoSyntheticInput=false;}}
 function end(id){const note=scripted.get(id);if(!note)return;scripted.delete(id);Piano.lift(id);if(![...scripted.values()].some(n=>n.code===note.code))animate(note.code,false);}
 function cancel(){generation++;playing=false;pointerRequests.clear();for(const id of [...scripted.keys()])end(id);token='';}
 const engineStop=Piano.stop;Piano.stop=()=>{cancel();engineStop();};
 function strike(note,id){scripted.set(id,note);Piano.trigger(id,note.code,note.sharp,note.hold>1?.62:1);animate(note.code,true);}
 async function play(text,speed){
  cancel();error='';try{steps=parse(text);bpm=Math.max(30,Math.min(240,Number(speed)||100));if(!Piano.enabled)throw Error('请先打开钢琴模式');
   const g=++generation;await Piano.warm();if(g!==generation)return;if(Piano.loaded!==61)throw Error('钢琴采样不完整，请重新打开软件');
   if(typeof activity==='function')activity();if(typeof seekInput==='function')seekInput();
   if(window.desktopDock?.amount>.1||window.desktopInteractionLocked)throw Error('请先把大喵拖出板边并放下，再开始演奏');
   index=0;playing=true;start=performance.now();next=start;
  }catch(e){error=e.message;playing=false;}publish(true);
 }
 function publish(force=false){if(!window.pianoPanelOpen)return;const now=performance.now();if(!force&&now-lastPublish<70)return;lastPublish=now;
  window.chrome?.webview?.postMessage('piano-panel:'+JSON.stringify({enabled:Piano.enabled,volume:Math.round(Piano.volume*100),octave:Piano.octave,loaded:Piano.loaded,active:Piano.active,playing,index,total:steps.length,token,error,bpm}));
 }
 setInterval(()=>{const now=performance.now();
  if(playing){if(!Piano.enabled){cancel();}else if(window.PetState&&!PetState.allows('keyboard')){start+=25;next+=25;}else{
   for(const [id,n]of [...scripted])if(n.off<=now)end(id);
   if(now>=next){if(index>=steps.length){if(!scripted.size)playing=false;}else{
    const step=steps[index],beat=60000/bpm;token=step.token;
    for(let i=0;i<step.notes.length;i++){const note={...step.notes[i],off:now+beat*(step.notes[i].hold??.78)};strike(note,'score-'+generation+'-'+index+'-'+i);}
    index++;next=now+beat;
   }}
  }}publish();
 },25);
 function manualInput(){if(playing)cancel();}
 window.PianoPerformance={parse,decode,play,cancel,manualInput,publish};
 window.PianoPanelCommand=async cmd=>{
  if(cmd.type==='play')await play(cmd.score,cmd.bpm);
  else if(cmd.type==='stop'){Piano.stop();error='';}
  else if(cmd.type==='note'){
   if(!Piano.enabled){error='请先打开钢琴模式';publish(true);return;}
   const note=decode(cmd.key);if(!note)return;const id='pointer-'+cmd.key;
   if(cmd.down){if(playing)cancel();pointerRequests.add(id);const g=generation;await Piano.warm();if(pointerRequests.has(id)&&g===generation&&Piano.enabled)strike(note,id);}else{pointerRequests.delete(id);end(id);}
  }else if(cmd.type==='release-pointer'){pointerRequests.clear();for(const id of [...scripted.keys()])if(id.startsWith('pointer-'))end(id);}
  publish(true);
 };
})();
