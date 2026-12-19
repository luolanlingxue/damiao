/* Absolute physical scales; projection is shared by device drawing and limb targets. */
(function(root){const clamp=value=>Math.max(60,Math.min(100,Number(value)||70));
function layout(p){const pet=clamp(p.Scale),keyboard=clamp(p.KeyboardScale||pet),mouse=clamp(p.MouseScale||pet),keyboardRatio=keyboard/pet,mouseRatio=mouse/pet;return{pet,keyboard,mouse,keyboardRatio,mouseRatio,width:Math.max(800,175+480*keyboardRatio+40*Math.max(0,mouseRatio-1)),height:Math.max(650,465+205*keyboardRatio)};}
function project(rect,anchor,ratio,center=false){const x=anchor.x+(center?anchor.w/2:0),y=anchor.y+(center?anchor.h/2:0);return{x:x+(rect.x-x)*ratio,y:y+(rect.y-y)*ratio,w:rect.w*ratio,h:rect.h*ratio};}
const api={layout,project};root.DeviceSizing=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
