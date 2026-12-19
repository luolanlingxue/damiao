const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
class Element{constructor(){this.value='';this.children=[];this.style={};this.dataset={};this.attributes={};this.classList={toggle:(n,v)=>this.attributes[n]=v};}append(...nodes){this.children.push(...nodes);}replaceChildren(){this.children=[];}setAttribute(k,v){this.attributes[k]=v;}querySelector(s){return this.children.find(c=>'.'+c.className===s);}closest(){return null;}}
const html=fs.readFileSync(path.join(__dirname,'../web/piano-panel.html'),'utf8'),elements=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()])),data=new Map();let receive;
const context=vm.createContext({window:{chrome:{webview:{postMessage(){},addEventListener:(type,f)=>receive=f}},addEventListener(){}},localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},document:{getElementById:id=>elements.get(id),createElement:()=>new Element(),activeElement:new Element(),addEventListener(){}},setTimeout:f=>f()});
for(const file of ['piano-library.js','piano-panel.js']){vm.runInContext(fs.readFileSync(path.join(__dirname,'../web',file),'utf8'),context);if(file==='piano-library.js')context.PianoLibrary=context.window.PianoLibrary;}
assert.equal(elements.get('piano').children.length,61);assert.equal(elements.get('songList').children.length,2);
elements.get('songList').value='twinkle';elements.get('example').onclick();assert(elements.get('score').value.startsWith('t t o o'));
elements.get('songList').value='lawrence';elements.get('example').onclick();assert(elements.get('score').value.startsWith('[G:12'));assert(elements.get('libraryNotice').textContent.includes('非完整原曲'));
elements.get('score').value='t y o';elements.get('bpm').value='88';elements.get('saveSong').onclick();assert(elements.get('libraryNotice').textContent.includes('已保存'));
receive({data:{enabled:true,volume:60,octave:0,loaded:61,active:[{n:60}],index:1,total:3,playing:true,token:'t',error:''}});
assert.equal(elements.get('range').textContent,'C2 — C7');assert.equal(elements.get('note').textContent,'C4');assert(elements.get('piano').children.some(b=>b.dataset.note===60&&b.attributes.active));
console.log('PASS: 61 piano keys, song picker, load/save flow and live note highlighting');
