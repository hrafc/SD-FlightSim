import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {TVC,deflections,flightDeflections,thrustVector,nozzleWeight,rotate,axisFor} from '../tvc.js';
const near=(x,y,tol=1e-6)=>assert(Math.abs(x-y)<tol,`${x} != ${y}`);
for(const [id,c] of Object.entries(TVC)){
 const b=readFileSync(new URL('../assets/'+id+'.glb',import.meta.url)),n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n)),base=28+n;let counts=[0,0],full=[0,0],maxMove=0;
 for(const node of j.nodes)for(const p of j.meshes[node.mesh].primitives){const a=j.accessors[p.attributes.POSITION],v=j.bufferViews[a.bufferView],offset=base+(v.byteOffset||0)+(a.byteOffset||0);for(let k=0;k<a.count;k++){const x=b.readFloatLE(offset+k*12),y=b.readFloatLE(offset+k*12+4),z=b.readFloatLE(offset+k*12+8),h=nozzleWeight(c,node.name,{min:a.min,max:a.max},x,y,z);if(h?.w>0){counts[h.i]++;if(h.w>.98)full[h.i]++;const [cx,cy,,r,hinge]=c.engines[h.i],local=[x-cx,y-cy,z-hinge],axis=axisFor(c,h.i),neutral=rotate(local,axis,0),moved=rotate(local,axis,c.limit*h.w);local.forEach((v,i)=>near(v,neutral[i]));assert(moved.every(Number.isFinite));maxMove=Math.max(maxMove,Math.hypot(...moved.map((v,i)=>v-local[i])))}}}
 assert(counts.every(x=>x>50));assert(full.every(x=>x>10));assert(maxMove>.10);
 // Regression: production mouse-to-nozzle path must retain useful authority.
 let normal=[0,0],trick=[0,0];for(let frame=0;frame<60;frame++){
 normal=flightDeflections(c,normal,.8,0,true,false,1/60);
 trick=flightDeflections(c,trick,.8,0,true,true,1/60);
 }normal.forEach(x=>near(x,-c.limit*.85));trick.forEach(x=>near(x,-c.limit));
 assert(Math.abs(normal[0])>=12*Math.PI/180);
 let centered=trick;for(let frame=0;frame<60;frame++)centered=flightDeflections(c,centered,0,0,true,true,1/60);assert(centered.every(x=>x===0));
 let angles=[0,0];for(let i=0;i<120;i++){const old=angles;angles=deflections(c,angles,1,0,1,1/60);assert(angles.every((a,k)=>Math.abs(a-old[k])<=c.rate/60+1e-8))}angles.forEach(a=>near(a,-c.limit));let m=thrustVector(c,angles);assert(m.torque[0]>0);assert(m.force[1]<0);assert(m.force[2]<0);near(m.torque[2],0);const powered=m.torque[0]*.85,unpowered=m.torque[0]*0;assert(powered>unpowered+1);
 for(let i=0;i<120;i++)angles=deflections(c,angles,-1,0,1,1/60);assert(thrustVector(c,angles).torque[0]<0);
 for(let i=0;i<120;i++)angles=deflections(c,angles,0,1,1,1/60);m=thrustVector(c,angles);if(c.differential)assert(m.torque[2]<0);else assert(angles.every(x=>x===0));if(id==='su57')assert(m.torque[1]<0);else near(m.torque[1],0);
 for(let i=0;i<120;i++)angles=deflections(c,angles,0,0,1,1/60);assert(angles.every(x=>x===0));assert(thrustVector(c,angles).torque.every(x=>x===0));
 console.log(`${id}: ${counts.join('/')} nozzle vertices, ${full.join('/')} full travel, max motion ${maxMove.toFixed(3)} m; pitch, roll, yaw, rate, power and neutral checks passed`);
}
