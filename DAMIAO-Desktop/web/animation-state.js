// Pure transition policy. Rendering and native-window operations stay in their adapters.
function createPetController(read,clock=()=>performance.now()){
 const history=[];let pending=null,last='';
 const mechanical=new Set(['dock','dock-exit','drag','landing']);
 function phase(){const s=read();return s.dockExit?'dock-exit':s.dock?'dock':s.drag?'drag':s.landing?'landing':s.forcedWake?'forced-wake':s.wake?'wake':s.returning?'returning':s.seeking?(s.glass?'glass':'seeking'):s.sleep?'sleep':s.pet?'pet':s.typing?'typing':s.mouse?'mouse':'idle';}
 function allows(action){const p=phase();
  if(action==='drag')return p!=='dock'&&p!=='dock-exit';
  if(action==='release')return p==='drag'||p==='landing';
  if(action==='autonomous')return p==='idle';
  if(action==='keyboard'||action==='mouse')return !mechanical.has(p)&&!['forced-wake','returning','seeking','glass'].includes(p);
  if(action==='seek'||action==='sleep'||action==='pet')return !mechanical.has(p)&&!['forced-wake','returning','seeking','glass','wake'].includes(p);
  if(action==='force-seek')return !mechanical.has(p)&&p!=='returning';
  if(action==='wake')return !mechanical.has(p)&&!['seeking','glass','returning'].includes(p);
  if(action==='idle'||action==='demo')return !mechanical.has(p);
  return false;
 }
 function record(from,action,outcome){history.push({at:clock(),from,to:phase(),action,outcome});if(history.length>100)history.shift();}
 function run(action,work,{defer=false}={}){const from=phase();if(!allows(action)){
   if(defer&&['dock','dock-exit','landing'].includes(from)){pending={action,work};record(from,action,'queued');return false;}
   record(from,action,'blocked');return false;
  }pending=null;work();record(from,action,'applied');return true;
 }
 function tick(){const p=phase();if(p!==last){record(last||p,'observe','changed');last=p;}if(pending&&allows(pending.action)){const next=pending;pending=null;run(next.action,next.work);}}
 return{phase,allows,run,tick,cancel:()=>{pending=null;},get pending(){return pending?.action||null;},get gaze(){return['seeking','glass','returning','forced-wake'].includes(phase())?'user':'pointer';},history};
}
