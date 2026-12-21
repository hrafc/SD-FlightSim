// Exercise the real asset loader, preparation and animation code without WebGL.
// A small Three.js API double is used because the renderer is not needed for this regression.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {AIRCRAFT,loadAircraft,prepareAircraft,animateAircraft} from '../aircraft.js';
import {TVC,axisFor} from '../tvc.js';
class Vector3 {
 constructor(x=0,y=0,z=0){this.set(x,y,z)}
 set(x,y,z){Object.assign(this,{x,y,z});return this}
 copy(v){return this.set(v.x,v.y,v.z)}
 multiplyScalar(k){return this.set(this.x*k,this.y*k,this.z*k)}
 normalize(){return this.multiplyScalar(1/(Math.hypot(this.x,this.y,this.z)||1))}
 toArray(){return [this.x,this.y,this.z]}
}
class Quaternion {
 setFromAxisAngle(axis,angle){assert(axis instanceof Vector3);assert(Number.isFinite(angle));this.axis=axis.toArray();this.angle=angle;return this}
}
class Group {
 constructor(){this.children=[];this.userData={};this.position=new Vector3();this.scale=new Vector3(1,1,1);this.rotation={y:0};this.quaternion=new Quaternion();this.visible=true}
 add(...items){for(const x of items){if(x.parent)x.parent.children=x.parent.children.filter(y=>y!==x);this.children.push(x);x.parent=this}return this}
 clone(){const g=new Group();g.userData=structuredClone(this.userData);for(const x of this.children)g.add(x.clone());return g}
}
class Mesh extends Group {
 constructor(geometry,material){super();Object.assign(this,{geometry,material,isMesh:true})}
 clone(){const x=new Mesh(this.geometry,this.material);x.name=this.name;x.userData=structuredClone(this.userData);return x}
}
class Attribute {
 constructor(array,size){Object.assign(this,{array,itemSize:size,count:array.length/size})}
 getX(k){return this.array[k*this.itemSize]}
 getY(k){return this.array[k*this.itemSize+1]}
 getZ(k){return this.array[k*this.itemSize+2]}
 setXYZ(k,x,y,z){this.array.set([x,y,z],k*this.itemSize)}
 setUsage(u){this.usage=u;return this}
}
class Geometry {
 constructor(){this.attributes={}}
 setAttribute(n,a){this.attributes[n]=a;return this}
 hasAttribute(n){return !!this.attributes[n]}
 setIndex(x){this.index=x;return this}
 computeVertexNormals(){this.setAttribute('normal',new Attribute(new Float32Array(this.attributes.position.array.length),3))}
 computeBoundingBox(){const a=this.attributes.position,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.array.length;i++){const k=i%3;min[k]=Math.min(min[k],a.array[i]);max[k]=Math.max(max[k],a.array[i])}this.boundingBox={min:new Vector3(...min),max:new Vector3(...max)}}
 clone(){const g=new Geometry();for(const [n,a] of Object.entries(this.attributes))g.setAttribute(n,new Attribute(a.array.slice(),a.itemSize));g.boundingBox=this.boundingBox;return g}
 rotateX(){}
}
class Material {constructor(x){Object.assign(this,x)}clone(){return new Material({...this})}}
class Color {constructor(...x){this.values=x}setHex(x){this.values=[x]}}
class Texture {constructor(img){this.image=img}}
const T={Vector3,Vector2:Vector3,Group,Mesh,BufferGeometry:Geometry,BufferAttribute:Attribute,LatheGeometry:Geometry,MeshStandardMaterial:Material,ShaderMaterial:Material,Color,Texture,DynamicDrawUsage:1,DoubleSide:2,AdditiveBlending:3};
// Actual GLB bytes, with image decoding replaced by a success callback.
globalThis.fetch=async path=>{const b=await readFile(new URL('../'+path.split('?')[0],import.meta.url));return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
globalThis.Image=class {set src(v){queueMicrotask(()=>this.onload())}};
for(const a of AIRCRAFT){
 const source=await loadAircraft(T,a),model=prepareAircraft(T,source,a);
 // Reproduce showPreview() exactly: this was where v1.4.3 crashed.
 animateAircraft(model,a,{gear:true,flaps:0,speed:0,throttle:0},0);
 assert.equal(model.userData.gear.visible,true);
 assert(model.userData.flames.every(f=>!f.visible));
 if(a.id==='sr71'){
  assert.equal(model.userData.gear.children.length,3);
  assert.equal(model.userData.gearOff.children.length,4);
  assert.equal(model.userData.flames.length,2);
  assert.equal(model.userData.controls.filter(g=>g.userData.role==='elevon').length,4);
  assert.equal(model.userData.controls.filter(g=>g.userData.role==='rudder').length,2);
  assert(Math.abs(Math.min(...model.userData.gear.children.map(x=>x.geometry.boundingBox.min.y))+a.gear)<.001);
  assert(!model.userData.config);
 }
 if(a.id==='b2'){
  assert.equal(model.userData.gear.children.length,10);
  assert.equal(model.userData.gearOff.children.length,1);
  assert.equal(model.userData.flames.length,0);
  assert(Math.abs(Math.min(...model.userData.gear.children.map(x=>x.geometry.boundingBox.min.y))+a.gear)<.001);
  const body=model.children.find(x=>x.name==='B-2-airframe');
  assert(Math.abs(body.geometry.boundingBox.max.x-body.geometry.boundingBox.min.x-a.span)<.001);
 }
 if(a.id==='concorde'){
  assert.equal(model.userData.gear.children.length,5);
  assert.equal(model.userData.gearOff.children.length,1);
  assert.equal(model.userData.flames.length,4);
  assert.equal(model.userData.config,undefined);
  assert(Math.abs(Math.min(...model.userData.gear.children.map(x=>x.geometry.boundingBox.min.y))+a.gear)<.001);
  animateAircraft(model,a,{gear:false,flaps:0,speed:550,throttle:1,boost:true},.4);
  assert.equal(model.userData.gear.visible,false);
  assert.equal(model.userData.gearOff.visible,true);
  assert(model.userData.flames.every(f=>f.visible));
 }
 if(a.id==='rafale'){
  assert.equal(model.userData.gear.children.length,2);
  assert.equal(model.userData.gearOff.children.length,1);
  assert.equal(model.userData.tails.length,2);
  assert.equal(model.userData.flames.length,2);
  assert.equal(model.userData.gearOff.visible,false);
  assert.equal(model.userData.config,undefined);
  assert(Math.abs(model.userData.gear.children[0].geometry.boundingBox.min.y+a.gear)<.001);
  animateAircraft(model,a,{gear:false,flaps:2,speed:220,throttle:1,boost:true,pitch:.5},.4);
  assert.equal(model.userData.gear.visible,false);
  assert.equal(model.userData.gearOff.visible,true);
  assert(model.userData.tails.every(t=>Math.abs(t.quaternion.angle-.21)<1e-10));
  assert(model.userData.flames.every(f=>f.visible));
 }

 // Test the new rig with real model parts. Commanded input must win over Euler attitude.
 const controls=model.userData.controls;
 const pitchControls=controls.filter(g=>['tail','canard','elevon'].includes(g.userData.role));
 assert(pitchControls.length>=2,`${a.id}: missing pitch surfaces`);
 const neutral={gear:false,flaps:0,speed:100,throttle:0,controlPitch:0,controlRoll:0,controlYaw:0,pitch:1.2,bank:2.7};
 animateAircraft(model,a,neutral,1);
 assert(controls.every(g=>Math.abs(g.quaternion.angle)<1e-10),`${a.id}: neutral controls move with body attitude`);
 animateAircraft(model,a,{...neutral,controlPitch:1},2);
 const up=pitchControls.map(g=>g.quaternion.angle);
 assert(up.every(x=>Math.abs(x)>=.39));
 animateAircraft(model,a,{...neutral,controlPitch:-1},3);
 assert(pitchControls.every((g,i)=>Math.abs(g.quaternion.angle+up[i])<1e-10));
 const rollControls=controls.filter(g=>['aileron','flaperon','elevon','tail','canard'].includes(g.userData.role));
 animateAircraft(model,a,{...neutral,controlRoll:1},4);
 assert(rollControls.some(g=>g.userData.sideIndex===0&&g.quaternion.angle>0));
 assert(rollControls.some(g=>g.userData.sideIndex===1&&g.quaternion.angle<0));
 const approach=controls.filter(g=>['flap','flaperon','elevon','leading'].includes(g.userData.role));assert(approach.length>=2);
 animateAircraft(model,a,{...neutral,flaps:1},5);const first=approach.map(g=>Math.abs(g.quaternion.angle));assert(first.every(x=>x>0));
 animateAircraft(model,a,{...neutral,flaps:2},6);assert(approach.every((g,i)=>Math.abs(g.quaternion.angle)>first[i]));
 const rudders=controls.filter(g=>g.userData.role==='rudder');animateAircraft(model,a,{...neutral,controlYaw:1},7);assert(rudders.every(g=>Math.abs(g.quaternion.angle)>.34));
 if(a.id==='f14'){assert.equal(model.userData.wings.length,2);assert.equal(approach.length,4);assert(approach.every(g=>model.userData.wings.includes(g.parent)));animateAircraft(model,a,{...neutral,flaps:2,speed:500},8);assert(approach.every(g=>Math.abs(g.quaternion.angle)<1e-10));}
 animateAircraft(model,a,{...neutral,boost:true,throttle:1,fuel:0},9);assert(model.userData.flames.every(f=>!f.visible));
 animateAircraft(model,a,{...neutral,boost:true,throttle:1,fuel:100},10);for(const f of model.userData.flames){assert.equal(f.children[0].children.length,2);assert(f.children[0].children.every(m=>m.material.uniforms.burn.value===(a.boost?1:0)));assert(f.children[0].children.every(m=>m.material.fragmentShader.includes('whitehot')))}
 console.log(`${a.id}: ${controls.length} moving control groups; pitch, roll, flap stages, neutral, fuel and exhaust tests passed`);
 const config=TVC[a.id];
 if(config){
 // Actual imported mesh, full pitch travel, no afterburner or throttle.
 animateAircraft(model,a,{gear:false,flaps:0,speed:300,throttle:0,tvcAngles:[-config.limit,-config.limit]},.5);
 const counts=[0,0],max=[0,0];
 for(const {mesh,verts} of model.userData.deform){const pos=mesh.geometry.attributes.position;
 for(const v of verts){if(v.w<.999)continue;const d=Math.hypot(pos.getX(v.k)-v.x,pos.getY(v.k)-v.y,pos.getZ(v.k)-v.z);max[v.i]=Math.max(max[v.i],d);if(d>.1)counts[v.i]++;}}
 assert(counts.every(x=>x>20));assert(max.every(x=>x>.18));assert(model.userData.flames.every(f=>!f.visible));
 console.log(`${a.id}: visible unpowered nozzle movement verified, max travel ${max.map(x=>x.toFixed(3)).join('/')} m`);
 }
 const states=[{gear:false,flaps:1,speed:200,throttle:.8,boost:true,bank:.3,pitch:.4,tvcAngles:[.15,-.12]},{gear:false,flaps:0,speed:500,throttle:1,boost:true,tvcAngles:[-.2,.2]},{gear:true,flaps:0,speed:0,throttle:0,tvcAngles:[0,0]}];
 for(const [i,s] of states.entries()){
  animateAircraft(model,a,s,i+1);
  assert.equal(model.userData.gear.visible,s.gear);
  for(const [j,f] of model.userData.flames.entries()){
   assert.equal(f.visible,!!s.boost||s.throttle>.42);
   if(config){assert.deepEqual(f.quaternion.axis,axisFor(config,j));assert.equal(f.quaternion.angle,s.tvcAngles[j])}
  }
  for(const {mesh,verts} of model.userData.deform){const pos=mesh.geometry.attributes.position;for(const v of verts){assert(Number.isFinite(pos.getX(v.k)));if(i===2){assert(Math.abs(pos.getX(v.k)-v.x)<1e-5);assert(Math.abs(pos.getY(v.k)-v.y)<1e-5);assert(Math.abs(pos.getZ(v.k)-v.z)<1e-5)}}}
 }
 console.log(`${a.id}: asset loading, preview, powered flight and return-to-neutral animation passed`);
}
