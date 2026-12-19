const capeOutlineColor=PetArt.palette.capeOutline; // Sampled from the opaque outline of the default cape.
window.exportApprovedArt=function(){
 if(!parts.complete||!parts.naturalWidth||!liftCapeMaskReady){setTimeout(window.exportApprovedArt,250);return;}
 const front=document.createElement('canvas');front.width=656;front.height=90;drawCapeFront(front.getContext('2d'),0,0,656,90);
 const rear=document.createElement('canvas');rear.width=800;rear.height=650;drawCapeRear(rear.getContext('2d'));
 window.chrome?.webview?.postMessage('art-export:'+JSON.stringify({
  'approved-atlas.png':characterAtlas().toDataURL('image/png').split(',')[1],
  'cape-front.png':front.toDataURL('image/png').split(',')[1],
  'cape-rear.png':rear.toDataURL('image/png').split(',')[1]
 }));
};
const fittedHoodAtlas=document.createElement('canvas');let fittedHoodSource='';
const headStretchY=PetArt.head.stretchY,headNeckY=PetArt.head.neckY;
function headAtlasY(y){return 490+(y-490)*headStretchY+40*(1-smoothStep(y/180));}
function headAtlasSourceY(y){let lo=0,hi=490;for(let i=0;i<15;i++){const mid=(lo+hi)/2;if(headAtlasY(mid)<y)lo=mid;else hi=mid;}return(lo+hi)/2;}
function applyHeadProportions(c){
 if(!parts.src.endsWith('/expression-base-v1.png'))return;
 c.translate(0,headNeckY);c.scale(1,headStretchY);c.translate(0,-headNeckY);
}
function drawCleanHoodWhiskers(c){
 c.save();c.strokeStyle='#805d3d';c.lineWidth=1.9;c.lineCap='round';
 for(const tile of [0,656])for(const side of [1,-1]){
  const formulas=side===1?[x=>333+.002125*(x-100)**2-.0075*(x-100),x=>360.5+.0014*(x-135)**2,x=>378.5+.00163*(x-190)**2]:[x=>333+.0018*(x-85)**2,x=>360.5+.0012*(x-120)**2,x=>379+.0013*(x-180)**2];
  const px=x=>tile+(side===1?x:655-x);
  for(const y of formulas){const a=50,b=205,m=(a+b)/2;c.beginPath();c.moveTo(px(a),y(a));c.quadraticCurveTo(px(m),2*y(m)-(y(a)+y(b))/2,px(b),y(b));c.stroke();}
 }
 c.restore();
}
function sharpenHoodEars(c){
 const earSource=document.createElement('canvas');earSource.width=fittedHoodAtlas.width;earSource.height=131;earSource.getContext('2d').drawImage(fittedHoodAtlas,0,0);
 const p=earSource.getContext('2d').getImageData(0,0,earSource.width,131).data;
 for(const tile of [0,656])for(const ear of [{min:90,max:280,tip:138},{min:400,max:590,tip:538}]){
  c.clearRect(tile+ear.min,0,ear.max-ear.min+1,130);
  // Round only the cloth apex, leaving the established ear base and volume intact.
  const direction=ear.min===90?1:-1;
  c.save();c.beginPath();c.moveTo(tile+ear.tip,63);
  c.quadraticCurveTo(tile+ear.tip,49,tile+ear.tip+direction*16,57);
  c.lineTo(tile+(direction===1?280:400),130);c.lineTo(tile+(direction===1?141:537),130);c.closePath();c.clip();
  for(let y=47;y<130;y++){
   const t=(y-47)/83,sy=Math.min(129,Math.round(68+t*62));let l=-1,r=-1;
   for(let x=ear.min;x<=ear.max;x++)if(p[(sy*earSource.width+tile+x)*4+3]>30){if(l<0)l=x;r=x;}
   if(l<0)continue;
   const baseL=ear.min===90?141:400,baseR=ear.min===90?280:537,left=ear.tip+(baseL-ear.tip)*t,right=ear.tip+(baseR-ear.tip)*t;
   const settle=smoothStep(Math.max(0,(t-.65)/.35));l+=(baseL-l)*settle;r+=(baseR-r)*settle;if(right>left)c.drawImage(earSource,tile+l,sy,r-l+1,1,tile+left,y,right-left,1);
  }
  // A narrow inner plane makes the pointed cloth read as folded volume.
  c.save();c.beginPath();c.moveTo(tile+ear.tip,50);
  if(ear.min===90){c.lineTo(tile+278,129);c.lineTo(tile+258,129);}else{c.lineTo(tile+402,129);c.lineTo(tile+423,129);}
  c.closePath();c.fillStyle='rgba(174,104,42,.13)';c.fill();c.restore();
  c.restore();
  // Trim the rounded lower side of the ear to continue the straight triangular edge.
  const isLeft=ear.min===90;
  for(let y=130;y<260;y++){
   const t=(y-130)/130,edge=isLeft?141-2*t:537+4*t;
   if(isLeft)c.clearRect(tile+90,y,edge-90,1);else c.clearRect(tile+edge,y,590-edge+1,1);
  }
  c.save();c.strokeStyle='#805d3d';c.lineWidth=3.4;c.lineCap='round';c.lineJoin='round';c.beginPath();
  c.moveTo(tile+ear.tip+direction*23,61);c.lineTo(tile+ear.tip+direction*16,57);c.quadraticCurveTo(tile+ear.tip,49,tile+ear.tip,63);
  if(isLeft){c.lineTo(tile+141,130);c.lineTo(tile+139,259);}else{c.lineTo(tile+537,130);c.lineTo(tile+541,259);}c.stroke();c.restore();
 }
}
function characterAtlas(){
 if(!parts.src.endsWith('/expression-base-v1.png'))return parts;
 if(fittedHoodSource===parts.src)return fittedHoodAtlas;
 fittedHoodAtlas.width=parts.naturalWidth;fittedHoodAtlas.height=parts.naturalHeight;
 const c=fittedHoodAtlas.getContext('2d');c.drawImage(parts,0,0);
 // Move only the cloth seam inside the orange/yellow band. Face pixels are never remapped.
 const image=c.getImageData(0,0,fittedHoodAtlas.width,fittedHoodAtlas.height),dst=image.data,src=new Uint8ClampedArray(dst),width=fittedHoodAtlas.width;
 const whiskers=new Uint8Array(width*fittedHoodAtlas.height);
 for(const tile of [0,656])for(const side of [1,-1])for(let x=45;x<212;x++){
  const lines=side===1?[333+.002125*(x-100)**2-.0075*(x-100),360.5+.0014*(x-135)**2,378.5+.00163*(x-190)**2]:[333+.0018*(x-85)**2,360.5+.0012*(x-120)**2,379+.0013*(x-180)**2];
  const ax=tile+(side===1?x:655-x);
  for(const center of lines)for(let y=Math.floor(center-4);y<=Math.ceil(center+4);y++)if(y>=310&&y<430)whiskers[y*width+ax]=1;
 }
 // Preserve long whiskers separately rather than squeezing them with the fabric.
 for(let y=318;y<427;y++)for(let x=0;x<width;x++)if(whiskers[y*width+x]){
  let up=1,below=1;while(up<32&&(whiskers[(y-up)*width+x]||whiskers[(y-up-1)*width+x]))up++;while(below<32&&(whiskers[(y+below)*width+x]||whiskers[(y+below+1)*width+x]))below++;
  const i=(y*width+x)*4,a=((y-up)*width+x)*4,b=((y+below)*width+x)*4,t=up/(up+below);
  for(let k=0;k<4;k++)dst[i+k]=src[a+k]*(1-t)+src[b+k]*t;
 }
 const cleanCloth=new Uint8ClampedArray(dst);
 for(const tile of [0,656])for(const side of [1,-1])for(let y=260;y<435;y++){
  const pixel=x=>(y*width+tile+(side===1?x:655-x))*4;
  // Smooth cloth-only bounds avoid mistaking crossing whiskers for the fabric seam.
  const oldEdge=side===1?(y<300?150+(300-y)*.55:y<=390?150-(y-300)/3:120+(y-390)):(y<300?140+(300-y)*.58:y<=395?140-(y-300)*.36:106+(y-395)*1.25),faceEdge=(y<=390?177-(y-310)*.3:153+(y-390)*.5)-(side===1?0:12);
  const start=oldEdge-5,end=faceEdge-8,outer=start-12,envelope=smoothStep((y-260)/45)*(1-smoothStep((y-400)/35)),shift=Math.min(27*envelope,(end-start)*.86),seam=start+shift;
  if(end<=start)continue;
  // Remove the baked seam before drawing its clean vector replacement.
  const aEdge=Math.floor(oldEdge-7),bEdge=Math.max(aEdge+2,Math.min(Math.ceil(oldEdge+7),Math.floor(end-1))),aPixel=pixel(aEdge),bPixel=pixel(bEdge),leftColor=Array.from(cleanCloth.slice(aPixel,aPixel+4)),rightColor=Array.from(cleanCloth.slice(bPixel,bPixel+4));
  for(let x=aEdge+1;x<bEdge;x++){const i=pixel(x),t=(x-aEdge)/(bEdge-aEdge);for(let k=0;k<4;k++)cleanCloth[i+k]=leftColor[k]*(1-t)+rightColor[k]*t;}
  for(let x=Math.ceil(outer);x<end;x++){
   const sample=x<seam?outer+(x-outer)*(start-outer)/(seam-outer):start+(x-seam)*(end-start)/(end-seam),lo=Math.floor(sample),f=sample-lo,i=pixel(x),a=pixel(lo),b=pixel(lo+1);
   for(let k=0;k<4;k++)dst[i+k]=cleanCloth[a+k]*(1-f)+cleanCloth[b+k]*f;
  }
 }
 c.putImageData(image,0,0);
 shadeFaceVolume(c);
 sharpenHoodEars(c);
 redrawHoodSeams(c);
 drawCleanHoodWhiskers(c);
 // Stretch the complete hood and face together, anchored at the unchanged neckline.
 const head=document.createElement('canvas');head.width=fittedHoodAtlas.width;head.height=490;head.getContext('2d').drawImage(fittedHoodAtlas,0,0);
 c.save();c.beginPath();c.rect(0,0,head.width,490);c.clip();c.clearRect(0,0,head.width,490);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 for(let y=0;y<490;y++){const a=headAtlasSourceY(y),b=headAtlasSourceY(y+1);c.drawImage(head,0,a,head.width,Math.max(.01,b-a),0,y,head.width,1);}c.restore();
 fittedHoodSource=parts.src;return fittedHoodAtlas;
}
function shadeFaceVolume(c){
 const image=c.getImageData(0,0,fittedHoodAtlas.width,490),p=image.data,w=image.width;
 const skin=(x,y)=>{const i=(y*w+x)*4;return p[i+3]>200&&p[i]>195&&p[i+1]>185&&p[i+2]>175&&p[i]-p[i+2]<48;};
 for(const tile of [0,656]){
  const tops=new Int16Array(656).fill(490),left=new Int16Array(490).fill(656),right=new Int16Array(490);
  for(let y=150;y<490;y++)for(let x=115;x<555;x++)if(skin(tile+x,y)){left[y]=Math.min(left[y],x);right[y]=Math.max(right[y],x);tops[x]=Math.min(tops[x],y);}
  for(let y=150;y<490;y++)for(let x=115;x<555;x++)if(skin(tile+x,y)){
   const edge=Math.max(0,1-(x-left[y])/28)*.065+Math.max(0,1-(right[y]-x)/24)*.045;
   const hood=Math.max(0,1-(y-tops[x])/22)*.085,bottom=smoothStep((y-410)/80)*.045;
   const strength=Math.min(.13,edge+hood+bottom),i=(y*w+tile+x)*4;
   p[i]=p[i]*(1-strength)+153*strength;p[i+1]=p[i+1]*(1-strength)+133*strength;p[i+2]=p[i+2]*(1-strength)+128*strength;
  }
 }
 c.putImageData(image,0,0);
}
function redrawHoodSeams(c){
 c.save();c.strokeStyle='#805d3d';c.lineWidth=2.5;c.lineCap='round';c.lineJoin='round';
 for(const tile of [0,656])for(const side of [1,-1]){
  const points=[];for(let y=263;y<=432;y+=3){
   const old=side===1?(y<300?150+(300-y)*.55:y<=390?150-(y-300)/3:120+(y-390)):(y<300?140+(300-y)*.58:y<=395?140-(y-300)*.36:106+(y-395)*1.25),face=(y<=390?177-(y-310)*.3:153+(y-390)*.5)-(side===1?0:12),start=old-5,end=face-8;
   if(end<=start)continue;const shift=Math.min(27*smoothStep((y-260)/45)*(1-smoothStep((y-400)/35)),(end-start)*.86),x=start+shift+5*(end-start-shift)/(end-start);points.push({x:tile+(side===1?x:655-x),y});
  }
  c.beginPath();points.forEach((p,i)=>{if(!i)c.moveTo(p.x,p.y);else{const next=points[Math.min(i+1,points.length-1)];c.quadraticCurveTo(p.x,p.y,(p.x+next.x)/2,(p.y+next.y)/2);}});c.stroke();
 }
 c.restore();
}
const liftCape=document.createElement('canvas');liftCape.width=656;liftCape.height=90;let liftCapeSource='',liftCapeMaskReady=false;const liftCapeRemove=new Uint8Array(656*90),liftCapeReference=new Image();
liftCapeReference.onload=()=>{
 const c=liftCape.getContext('2d');c.drawImage(liftCapeReference,0,490,656,90,0,0,656,90);const p=c.getImageData(0,0,656,90).data;
 // Remove only white chest pixels connected to the bottom of this crop.
 // Pale fabric highlights enclosed above the dark hem outline stay intact.
 buildCapeChestMask(p,656,90,liftCapeRemove);c.clearRect(0,0,656,90);liftCapeMaskReady=true;
};liftCapeReference.src='expression-base-v1.png';
function buildCapeChestMask(p,width,height,mask){
 const queue=[],white=i=>p[i*4+3]>0&&p[i*4]>195&&p[i*4+1]>185&&p[i*4+2]>180&&p[i*4]-p[i*4+2]<50;
 const add=i=>{if(!mask[i]&&white(i)){mask[i]=1;queue.push(i);}};
 for(let x=0;x<width;x++)add((height-1)*width+x);
 for(let at=0;at<queue.length;at++){const i=queue[at],x=i%width,y=Math.floor(i/width);if(x>0)add(i-1);if(x+1<width)add(i+1);if(y>0)add(i-width);if(y+1<height)add(i+width);}
 return mask;
}
function getLiftCape(){
 if(liftCapeSource===parts.src)return liftCape;
 const c=liftCape.getContext('2d');c.clearRect(0,0,656,90);c.drawImage(parts,0,490,656,90,0,0,656,90);
 // This atlas rectangle also contains white chest pixels. Those belong to the
 // moving torso, not to the cape attached to the head.
 const image=c.getImageData(0,0,656,90),p=image.data;
 for(let i=0;i<p.length;i+=4)if(liftCapeRemove[i/4])p[i+3]=0;
 c.putImageData(image,0,0);

 // Preserve the original triangular folds and their painted outlines.
 liftCapeSource=parts.src;return liftCape;
}
function maskFrontCape(c,image,x,y,w,h){
 // Hood and front flaps cover roots; the rear lining remains behind the arms.
 c.drawImage(image===parts?characterAtlas():image,0,0,656,490,x,y,w,h*490/740);
 drawCapeFront(c,x,y+h*490/740,w,h*90/740);
}
function drawCapeFront(c,x,y,w,h){
 c.save();c.translate(x,y);c.scale(w/656,h/90);
 c.beginPath();c.rect(0,0,656,90);
 // Exclude the entire rear fold, including its antialiased orange rim.
 for(const points of [[[140,57],[205,62],[205,90],[140,90]],[[462,62],[527,57],[527,90],[462,90]]]){points.forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.closePath();}
 c.save();c.clip('evenodd');c.drawImage(getLiftCape(),0,0);c.restore();
 // The front hem is independent of the rear-fold cut, so it stays continuous.
 c.strokeStyle=capeOutlineColor;c.lineWidth=3.2;c.lineCap='round';c.lineJoin='round';c.beginPath();c.moveTo(151,60);c.quadraticCurveTo(224,64,298,67);c.moveTo(377,67);c.quadraticCurveTo(447,64,514,60);c.stroke();c.restore();
}
const capeCastShadow=document.createElement('canvas');capeCastShadow.width=656;capeCastShadow.height=90;let capeCastSource='';
function drawLiftCapeShadow(c,u){
 if(capeCastSource!==parts.src){const s=capeCastShadow.getContext('2d');s.clearRect(0,0,656,90);drawCapeFront(s,0,0,656,90);s.globalCompositeOperation='source-in';s.fillStyle=PetArt.palette.shadow;s.fillRect(0,0,656,90);s.globalCompositeOperation='source-over';capeCastSource=parts.src;}
 // Offset the actual front-flap silhouette: its open neckline cannot cast a solid band.
 c.drawImage(capeCastShadow,70,321,520,58);
}
function drawLiftCapeBack(c,l,u){
 c.save();applyLiftHeadTransform(c,l,u);drawCapeRear(c);c.restore();
}
function drawCapeRear(c){
 const x=70,w=520,left=x+w*150/656,right=x+w*515/656,top=353,depth=40,mid=(left+right)/2,rx=(right-left)/2;
 // Extend both triangular folds into one rear hem, with no inward closing seams.
 c.save();
 // Fixed garment geometry: only the whole cape transform follows the lifted pet.
 c.beginPath();c.moveTo(left,top);c.quadraticCurveTo(335,327,right,top);
 // A fixed half ellipse has no side/hem corner; body occlusion determines visibility.
 c.ellipse(mid,top,rx,depth,0,0,Math.PI);c.closePath();
 // Match the atlas: dark directly under the front flap, warmer orange farther below.
 const lining=c.createLinearGradient(0,top,0,top+depth);lining.addColorStop(0,'#ca5d29');lining.addColorStop(.3,'#dc6b31');lining.addColorStop(1,'#de6e34');c.fillStyle=lining;c.fill();c.strokeStyle=capeOutlineColor;c.lineWidth=2.4;c.lineJoin='round';c.stroke();c.restore();
}
const dressedBody=document.createElement('canvas');dressedBody.width=656;dressedBody.height=740;let dressedBodySource='';
function drawDressedBody(c,breath){
 if(dressedBodySource!==parts.src){
  const b=dressedBody.getContext('2d');b.clearRect(0,0,656,740);b.drawImage(characterAtlas(),0,0,656,740,0,0,656,740);
  const pixels=b.getImageData(0,0,656,740),p=pixels.data,original=new Uint8ClampedArray(p);
  const bodyAt=(x,y)=>{const i=(y*656+x)*4;return original[i+3]>180&&original[i]>190&&original[i+1]>180&&original[i+2]>170&&original[i]-original[i+2]<55;};
  // Remove the baked rear-fold colors, preserving white torso pixels in the same area.
  for(let y=547;y<580;y++)for(let x=140;x<528;x++){
   if(x>205&&x<462)continue;const i=(y*656+x)*4,r=p[i],g=p[i+1],blue=p[i+2];
   if(!p[i+3])continue;
   const dark=r<150&&g<110&&blue<90;
   // Dark pixels bordering white fur belong to the torso outline, not the old lining.
   let bodyEdge=false;if(dark)for(let d=1;d<=6&&!bodyEdge;d++)bodyEdge=bodyAt(x-d,y)||bodyAt(x+d,y)||bodyAt(x,y+d)||bodyAt(x,y-d);
   if(!bodyEdge&&((r-g>20&&g-blue>10)||dark))p[i+3]=0;
  }
  b.putImageData(pixels,0,0);dressedBodySource=parts.src;
 }
 c.save();c.translate(0,breath);drawCapeRear(c);c.drawImage(dressedBody,70,0,520,475);drawCapeFront(c,70,490*475/740,520,90*475/740);c.restore();
}
