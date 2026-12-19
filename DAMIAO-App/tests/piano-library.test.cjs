const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const context=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/piano-library.js'),'utf8'),context);const lib=context.window.PianoLibrary;
let saved='';const storage={getItem:()=>saved,setItem:(key,value)=>saved=value};
let songs=lib.read(storage);assert.equal(songs.length,2);assert(songs[0].score.length>0);assert(songs[1].title.includes('双手主题片段'));assert(songs[1].score.includes('G:12'));assert(songs[1].score.includes('O:6'));assert(songs[1].source.endsWith('merry_christmas_mr_lawrence.pdf'));
songs=lib.save(storage,{id:'lawrence',title:'圣诞快乐，劳伦斯先生',score:'t y o',bpm:88});assert.equal(songs.length,2);assert.equal(lib.read(storage)[1].score,'t y o');
lib.save(storage,{id:'custom-1',title:'我的曲子',score:'[tyo] - T',bpm:120});assert.equal(lib.read(storage).length,3);
assert.throws(()=>lib.save(storage,{id:'bad',title:'',score:'t',bpm:100}));assert.throws(()=>lib.save(storage,{id:'bad',title:'bad',score:'',bpm:100}));
saved='not json';assert.equal(lib.read(storage).length,2);saved='{}';assert.equal(lib.read(storage).length,2);
console.log('PASS: song list, selected source, pending score, persistence, overwrite and malformed storage');
