const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=function run(root){
 const web=path.join(root,'web'),read=name=>fs.readFileSync(path.join(web,name),'utf8');let checks=0;
 for(const name of fs.readdirSync(web).filter(n=>n.endsWith('.js'))){new vm.Script(read(name),{filename:name});checks++;}
 const context={performance:{now:()=>1000}};vm.createContext(context);vm.runInContext(read('animation-state.js'),context);
 const base=()=>({}),states=['dock','dockExit','drag','landing','forcedWake','wake','returning','seeking','sleep','pet','typing','mouse'];
 let state={},calls=0;const control=context.createPetController(()=>state,()=>1000);
 assert.equal(control.phase(),'idle');assert(control.allows('autonomous'));checks++;
 for(const key of states){state={[key]:true};assert(!control.allows('autonomous'),key);checks++;}
 for(const key of ['dock','dockExit','drag','landing']){state={[key]:true};for(const action of ['sleep','pet','seek','force-seek','keyboard','mouse']){assert(!control.run(action,()=>calls++),key+':'+action);checks++;}}
 state={sleep:true};assert(control.run('force-seek',()=>{state={forcedWake:true};}));assert.equal(control.gaze,'user');checks++;
 state={seeking:true,glass:true};assert.equal(control.phase(),'glass');assert.equal(control.gaze,'user');state={};assert.equal(control.gaze,'pointer');checks++;
 state={dock:true};assert(!control.run('demo',()=>calls++,{defer:true}));assert.equal(control.pending,'demo');control.tick();const before=calls;state={dockExit:true};control.tick();assert.equal(calls,before);state={};control.tick();control.tick();assert.equal(calls,before+1);checks++;
 state={landing:true};control.run('demo',()=>calls++,{defer:true});control.cancel();state={};control.tick();assert.equal(calls,before+1);checks++;
 // Verify the actual runtime adapters, including normal wake and forced no-smile wake.
 let now=1000;const b={performance:{now:()=>now},Math,requestAnimationFrame:()=>{},addEventListener:()=>{},clearTimeout:()=>{},
  chrome:{webview:{postMessage:()=>{}}},dockExit:{active:false},desktopLift:{down:false},desktopInteractionLocked:false,
  desktopDock:{edge:'',amount:0},seeking:{active:false,returnAt:0,pendingWake:false,lastAny:0},motion:'idle',down:new Set(),mouseUntil:0,
  heldKeyTracks:new Map(),tracks:{left:null,right:null,tail:null},gripAmount:0,wakeAt:0,wakeTailStart:0,tailRest:0,eyeOpen:.48,lastActivity:0,
  release:()=>{},mouseRelease:()=>{},popSound:()=>{},seekWantsGlass:n=>n-b.seeking.lastAny>=300000};b.window=b;
 b.setDesktopLift=down=>{b.desktopLift.down=down;b.desktopInteractionLocked=true;b.seeking.active=false;b.seeking.returnAt=0;};
 b.requestForcedSeeking=()=>{if(b.motion==='sleep'){b.seekWakeNoSmile=true;b.setMotion('wake');b.seeking.pendingWake=true;}else b.seeking.active=true;};
 b.demoSeeking=()=>{b.seeking.active=true;};b.demoGlassSeeking=()=>{b.seeking.active=true;b.seeking.lastAny=now-300001;};b.demoSleepToSeeking=()=>b.setMotion('sleep');
 vm.createContext(b);vm.runInContext(read('animation-state.js'),b);
 const animation=read('animation-v2.js'),motion=animation.slice(animation.indexOf('function setMotion('),animation.indexOf('const heldKeyTracks='));vm.runInContext(motion,b);vm.runInContext(read('pet-runtime.js'),b);
 b.setMotion('sleep');assert.equal(b.motion,'sleep');b.requestForcedSeeking(now);assert.equal(b.motion,'wake');assert(b.seekWakeNoSmile);assert.equal(b.PetState.phase(),'forced-wake');checks++;
 b.seeking.pendingWake=false;b.motion='sleep';const desktopForReset=read('desktop.js');vm.runInContext(desktopForReset.slice(desktopForReset.indexOf('window.resetAnimationDemo='),desktopForReset.indexOf('window.demoGlassSeeking=')),b);b.resetAnimationDemo();assert.equal(b.PetState.phase(),'idle');assert.equal(b.wakeAt,-10000);checks++;
 b.setDesktopLift(true);assert.equal(b.PetState.phase(),'drag');b.setMotion('pet');assert.equal(b.motion,'idle');b.setDesktopLift(false);assert.equal(b.PetState.phase(),'landing');checks++;
 b.desktopInteractionLocked=false;b.desktopDock={edge:'left',amount:1};b.runDeveloperDemo(()=>b.demoGlassSeeking());assert.equal(b.PetState.pending,'demo');b.dockExit.active=true;b.desktopDock.amount=0;b.PetState.tick();assert(!b.seeking.active);b.dockExit.active=false;b.PetState.tick();assert.equal(b.PetState.phase(),'glass');checks++;
 // Timing and mutually exclusive hand transition geometry.
 const desktop=read('desktop.js'),g={Math,seeking:{start:100,lastAny:0},smoothStep:x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);},glassTapPulse:t=>Math.max(0,Math.sin(t/1450*Math.PI*2))};vm.createContext(g);
 vm.runInContext(desktop.slice(desktop.indexOf('function dockVisualPose('),desktop.indexOf('function paintDockedHead(')),g);
 for(const edge of ['left','right'])for(const depth of [.55,1]){const start=g.dockVisualPose(depth,edge),first=g.dockExitVisual(depth,edge,0),end=g.dockExitVisual(depth,edge,1);assert.equal(first.rotation,start.rotation);assert.equal(first.x,start.x);assert.equal(Math.abs(end.rotation),0);assert.equal(Math.abs(end.x),0);let previous=Math.abs(first.rotation);for(let i=1;i<=200;i++){const next=g.dockExitVisual(depth,edge,i/200);assert(Math.abs(next.rotation)<=previous+1e-9);previous=Math.abs(next.rotation);}checks++;}
 vm.runInContext(desktop.slice(desktop.indexOf('let seekSequence='),desktop.indexOf('function paintSeeking(')),g);
 assert(!g.seekWantsGlass(299999));assert(g.seekWantsGlass(300000));g.seeking.demoTap=true;g.seeking.lastAny=500000;assert(g.seekWantsGlass(500001));checks++;
 g.seekPose(0,true);assert(g.seekPose(1400,true).tapLift>0);checks++;
 for(let i=0;i<=1000;i++){const r=i/1000,stage=g.glassReachStages(r);assert(stage.rest*stage.reach<1e-9);for(const side of ['left','right']){const p=g.glassOpeningPose({x:270,y:300},{x:265,y:400},stage.reach,side);assert(Number.isFinite(p.x)&&p.scale>=0&&p.scale<=1);}checks++;}
 vm.runInContext(read('character-style.js'),context);assert(vm.runInContext('Object.isFrozen(PetArt.palette)&&PetArt.layers.indexOf("capeRear")<PetArt.layers.indexOf("body")&&PetArt.layers.indexOf("capeFront")>PetArt.layers.indexOf("body")',context));checks++;
 assert(!desktop.includes('function characterAtlas('));assert(!desktop.includes('function drawCapeRear('));assert(read('character-art.js').includes('function drawDressedBody('));checks++;
 const html=read('animation.html');for(const [a,z]of [['character-style.js','animation-v2.js'],['character-art.js','desktop.js'],['animation-state.js','pet-runtime.js'],['desktop.js','pet-runtime.js']]){assert(html.indexOf('src="'+a+'"')<html.indexOf('src="'+z+'"'));checks++;}
 return{passed:checks,areas:['script syntax','transition priorities','deferred dock demos','sleep/forced wake','lift/landing','five-minute trigger','exclusive hand phases','opening trajectory','shared palette/layers','script loading order']};
};
if(require.main===module)console.log(JSON.stringify(module.exports(path.resolve(__dirname,'..')),null,2));
