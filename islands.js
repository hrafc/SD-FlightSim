// Map coordinates are in metres. The relief atlas is six 385² grids.
// Each sample stores height in sixteenths of a metre, sky exposure and forest cover.
export const N=385,STEP=28,HALF=(N-1)*STEP/2,TYPES=6;
const length=N*N, bytes=length*TYPES*4;
let samples;
const url=new URL('./assets/relief.bin?v=1.11.0',import.meta.url);
export async function loadRelief(){
 if(samples)return;
 const r=await fetch(url);
 if(!r.ok)throw Error('Missing island relief ('+r.status+')');
 decode(new Uint8Array(await r.arrayBuffer()));
}
function decode(b){
 if(b.length!==bytes)throw Error('Invalid relief.bin size. Extract the full game.');
 // Separate planes and delta coding keep the lossless height field small in a ZIP.
 const stride=length*TYPES;
 samples=new Uint8Array(bytes);
 let h=0;
 for(let i=0;i<stride;i++){
  if(i%N===0)h=0;
  h=(h+b[i]+(b[i+stride]<<8))&65535;
  samples[i*4]=h&255;samples[i*4+1]=h>>8;
  samples[i*4+2]=b[i+stride*2];samples[i*4+3]=b[i+stride*3];
 }
}
// Node tests use exactly the same data as the browser.
if(typeof window==='undefined'&&url.protocol==='file:'){
 const {readFileSync}=await import('node:fs');decode(readFileSync(url));
}
export function localMap(ix,iz){
 const seed=(Math.imul(ix,73856093)^Math.imul(iz,19349663))>>>0;
 return {type:((ix+2*iz+3*Math.floor(iz/3)+6*Math.abs(ix))%6+6)%6,
  east:seed&32?-1:1,south:seed&512?-1:1,seed};
}
export function citySites(a){
 const {east,south,seed}=a.map;
 return [-1,1].map(side=>({
  x:a.x+east*side*2020,y:side===1?38:54,z:a.z-south*side*1160,
  size:side===1?39:34,turn:((seed+(side===1?1:0))%4)*Math.PI/2,side
 }));
}
export function level(k,i,j){
 const at=(k*length+j*N+i)*4;
 return (samples[at]+samples[at+1]*256)/16-256;
}
export function value(k,i,j,channel){
 return samples[(k*length+j*N+i)*4+channel]/255;
}
// Match the two triangles of each rendered cell, including the diagonal.
export function elevation(k,x,z){
 if(Math.max(Math.abs(x),Math.abs(z))>=HALF)return -150;
 const X=(x+HALF)/STEP,Z=(z+HALF)/STEP,i=Math.floor(X),j=Math.floor(Z),u=X-i,v=Z-j;
 const b=level(k,i+1,j),c=level(k,i,j+1);
 if(u+v<=1){const a=level(k,i,j);return a+(b-a)*u+(c-a)*v}
 const d=level(k,i+1,j+1);return d+(c-d)*(1-u)+(b-d)*(1-v);
}
export function depthAtlas(T){
 const data=new Uint8Array(length*TYPES);
 for(let i=0;i<length*TYPES;i++){
  const h=(samples[i*4]+256*samples[i*4+1])/16-256;
  data[i]=Math.round(Math.max(0,Math.min(255,24-h*2)));
 }
 const tex=new T.DataTexture(data,N,N*TYPES,T.RedFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
export function accessRoad(x){
 const t=Math.max(0,Math.min(1,(Math.abs(x)-700)/694));
 return -Math.sign(x)*(1160+126*Math.sin(Math.PI*t)**2);
}
export function treePatch(k,ox,oz,count,spacing){
 // Generate in island space. Mirroring or revisiting an island keeps every tree in place.
 let seed=(k+813)*7567+ox*1739+oz*991;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const trees=[];
 for(let r=0;r<count;r++)for(let q=0;q<count;q++){
  const x=ox+(q+.07+.86*rand())*spacing,z=oz+(r+.07+.86*rand())*spacing;
  const i=Math.round((x+HALF)/STEP),j=Math.round((z+HALF)/STEP);
  if(rand()>value(k,i,j,3)*.84)continue;
  if((Math.abs(x)<715&&Math.abs(z)<1453)||
    (Math.abs(x)<1600&&Math.abs(z-accessRoad(x))<22)||
    (Math.abs(Math.abs(x)-2020)<601&&Math.abs(z+Math.sign(x)*1160)<601))continue;
  const y=elevation(k,x,z);
  if(y<6||y>665)continue;
  const size=11+rand()*12+value(k,i,j,3)*5;
  const kind=rand()<.22?2:rand()<.52?0:1;
  trees.push(x,y-.025*size,z,size,kind,rand());
 }
 return new Float32Array(trees);
}

// A relief chart per terrain template. Panning is a pair of cheap canvas draws.
const charts=[];
function islandChart(k){
 if(charts[k])return charts[k];
 const can=document.createElement('canvas');can.width=can.height=N;
 const ctx=can.getContext('2d'),img=ctx.createImageData(N,N),b=img.data;
 for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
  const h=level(k,i,j),p=(j*N+i)*4;
  if(h<-63)continue;
  const shade=1+.38*Math.tanh((level(k,i+1,j+1)-level(k,i-1,j-1))/93);
  const trees=value(k,i,j,3),alt=Math.min(1,h/1150);
  if(h<0){b.set([29,102,112,Math.floor(223*(1+h/63))],p);continue}
  const land=h<4?[178,179,128]:[69+110*alt-28*trees,118+50*alt-32*trees,89+64*alt-18*trees];
  b[p]=land[0]*shade;b[p+1]=land[1]*shade;b[p+2]=land[2]*shade;b[p+3]=255;
 }
 ctx.putImageData(img,0,0);charts[k]=can;return can;
}
export function paintChart(ctx,w,h,scale,pos,airports){
 ctx.fillStyle='#0a283a';ctx.fillRect(0,0,w,h);
 for(const a of airports){
  const x=w/2+(a.x-pos.x)*scale,z=h/2+(a.z-pos.z)*scale,r=HALF*scale;
  if(x<-r||z<-r||x>w+r||z>h+r)continue;
  ctx.save();ctx.translate(x,z);ctx.scale(a.map.east,a.map.south);
  ctx.drawImage(islandChart(a.map.type),-r,-r,2*r,2*r);ctx.restore();
  for(const town of citySites(a)){
   const size=town.size*30*scale;
   ctx.save();ctx.translate(x+(town.x-a.x)*scale,z+(town.z-a.z)*scale);
   ctx.fillStyle='#bcada0';ctx.fillRect(-size*.5,-size*.5,size,size);
   ctx.fillStyle='#6b6660';
   for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++){
    ctx.fillRect((p-.34)*size/3,(q-.34)*size/3,size*.225,size*.225);
   }
   ctx.restore();
  }
 }
 ctx.beginPath();
 for(let x=(w/2-pos.x*scale)%(scale*2000);x<w;x+=scale*2000){ctx.moveTo(x,0);ctx.lineTo(x,h)}
 for(let z=(h/2-pos.z*scale)%(scale*2000);z<h;z+=scale*2000){ctx.moveTo(0,z);ctx.lineTo(w,z)}
 ctx.strokeStyle='rgba(190,223,231,.12)';ctx.lineWidth=1;ctx.stroke();
}
