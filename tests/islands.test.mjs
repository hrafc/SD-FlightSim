import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {N,TYPES,HALF,STEP,level,treePatch,elevation,accessRoad} from '../islands.js?v=1.11.0';
import {airportAt,nearbyAirports,terrainHeight,citySites,fleetPositions} from '../world.js';
const types=new Set(),orientations=new Set();
for(const a of nearbyAirports(0,0,5)){
 types.add(a.map.type);orientations.add([a.map.east,a.map.south].join());
 assert(a.map.type>=0&&a.map.type<TYPES);
 const sites=citySites(a);
 assert.equal(sites.length,2);
 for(const site of sites){
  const half=site.size*15.1;
  assert(Math.abs(site.x-a.x)>half+710);
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   assert.equal(terrainHeight(site.x+half*i/5,site.z+half*j/5),site.y,'City surface '+a.id);
  }
  assert.equal(terrainHeight(site.x,site.z),site.y);
 }
 for(let z=-3300;z<=3300;z+=50){
  assert(terrainHeight(a.x,a.z+z)<61,'Obstruction on final at '+a.id);
 }
}
assert.equal(types.size,TYPES);assert.equal(orientations.size,4);
console.log('121 airfields with 242 level city sites across all layouts and orientations.');
for(let k=0;k<TYPES;k++){
 let high=0,land=0,total=0;
 const kind=new Set(),size=STEP*48;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const h=level(k,i,j);
  high=Math.max(high,h);land+=h>0;
  if(!i||!j||i===N-1||j===N-1)assert(h<0);
  if(i===N-1||j===N-1)continue;
  const centre=elevation(k,(i+.5)*STEP-HALF,(j+.5)*STEP-HALF);
  assert.equal(centre,(level(k,i+1,j)+level(k,i,j+1))/2,'Collision triangle mismatch');
 }
 assert(high>900&&land>63000);
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const trees=treePatch(k,col*size-HALF,row*size-HALF,112,size/112);
  total+=trees.length/6;
  for(let n=0;n<trees.length;n+=6){
   const x=trees[n],y=trees[n+1],z=trees[n+2],h=trees[n+3];
   kind.add(trees[n+4]);assert(y>0);
   assert(Math.abs(y+h*.025-elevation(k,x,z))<.003);
   assert(Math.abs(x)>710||Math.abs(z)>1450);
   assert(Math.abs(x)>1599||Math.abs(z-accessRoad(x))>=21.99);
   assert(Math.abs(Math.abs(x)-2020)>600||Math.abs(z+Math.sign(x)*1160)>600);
  }
 }
 assert.equal(kind.size,3);assert(total>60000);
 console.log('Layout',k+1,'peak',Math.round(high),'m,',total,'trees, all three models represented.');
}
for(let t=0;t<=1700;t+=10)for(const c of fleetPositions(t)){
 for(const dz of [-250,-164,0,164,650,1250])assert(terrainHeight(c.x,c.z+dz)<0,'Carrier or final approach over land');
}
for(const [x,y,z] of [[2200,800,-2200],[5500,900,-2800],[8500,850,-2100],[11900,800,-1100],[14500,850,0]]){
 assert(terrainHeight(x,z)<y-330,'Obstructed expedition gate');
}
for(const [asset,nodes] of [['town',['Town']],['woodland',['Grove_A','Grove_B','Maple_bark','Maple_leaves']]]){
 const b=readFileSync(new URL('../assets/'+asset+'.glb',import.meta.url));
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 assert.deepEqual(j.nodes.map(n=>n.name),nodes);
 for(const m of j.meshes)assert(j.accessors[m.primitives[0].indices].count>=1000);
}
console.log('Integrated scenery, shoreline, carrier approaches and route checks passed.');

// Fly across cell boundaries with the real Three.js scene graph and GLB loader.
// Replace only browser image decoding and the tiny lamp canvas.
const T=await import('../vendor/three.module.js');
const {loadScenery}=await import('../scenery.js');
const {createWorld}=await import('../world.js');
globalThis.document={createElement:()=>({getContext:()=>({
 createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})};
globalThis.Image=class {set src(v){queueMicrotask(()=>this.onload())}};
globalThis.fetch=async url=>new Response(readFileSync(new URL(url, new URL('../',import.meta.url))));
const scenery=await loadScenery({...T,TextureLoader:class{
 async loadAsync(path){assert((await fetch(path)).ok);return new T.Texture()}
}});
const options={graphics:'Low',render:1};
const sim=createWorld(T,new T.Scene(),()=>options,scenery);
for(const [ix,iz] of [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[0,-1],[-1,-1],[0,0]]){
 const a=airportAt(ix,iz);
 options.graphics=ix%2?'Low':'High';
 for(let i=0;i<35;i++)sim.update(a.x,a.z,i,85);
 assert.equal(sim.airports.length,9);
 const root=sim.airports[4].parent;
 assert.equal(root.name,a.name);
 let towns=0,trees=0;
 root.traverseVisible(o=>{
  if(o.name.startsWith('City V2')){assert.equal(o.count,4);towns++}
  if(o.name==='Woodland')trees+=o.geometry.instanceCount;
 });
 assert.equal(towns,2);assert(trees>3000);
 assert.equal(sim.seaMat.uniforms.coasts.value[4].x,a.x);
 const tree=treePatch(a.map.type,-HALF+3*1344,-HALF+1344,112,12);
 if(tree.length)sim.update(a.x+a.map.east*tree[0],a.z+a.map.south*tree[2],38,tree[1]+10);
}
console.log('Scenery loaded and streamed across cell boundaries on Low and High.');
