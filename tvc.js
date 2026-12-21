// Game-scale thrust-vector simulation. +Z is exhaust, -Z is forward.
const rad=Math.PI/180,clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export const TVC={
 su37:{limit:25*rad,rate:100*rad,cant:0,differential:.7,engines:[[-1.203,.268,9.105,.312,8.20],[1.203,.268,9.105,.312,8.20]],mesh:'Su-37 Terminator.001',outer:.69},
 su57:{limit:30*rad,rate:120*rad,cant:30*rad,differential:.78,engines:[[-1.51,.397,8.67,.42,7.72],[1.51,.397,8.67,.42,7.72]],mesh:'MEpkfa-airframe',outer:.67},
 f22:{limit:30*rad,rate:120*rad,cant:0,differential:0,engines:[[-.54,.18,7.48,.48,6.26],[.54,.18,7.48,.48,6.26]],flat:true}
};
export function axisFor(config,i){const side=Math.sign(config.engines[i][0]);return [Math.cos(config.cant),-side*Math.sin(config.cant),0]}
export function rotate(v,axis,angle){const [x,y,z]=v,[a,b,c]=axis,co=Math.cos(angle),si=Math.sin(angle),d=(a*x+b*y+c*z)*(1-co);return [x*co+(b*z-c*y)*si+a*d,y*co+(c*x-a*z)*si+b*d,z*co+(a*y-b*x)*si+c*d]}
export function deflections(config,previous,pitch,roll,authority,dt){return config.engines.map((engine,i)=>{const target=clamp(-pitch-roll*Math.sign(engine[0])*config.differential,-1,1)*config.limit*authority;const old=previous?.[i]||0;return old+clamp(target-old,-config.rate*dt,config.rate*dt)})}
// Unit engine thrust along each actual nozzle axis, and moment about the aircraft center.
// Torque gains in game.js are intentionally arcade-tuned, not engineering flight data.
export function steeringAxis(value){const x=clamp(value,-1,1),m=Math.abs(x);return m<=.035?0:Math.sign(x)*Math.min(1,(m-.035)/.765)}
// Keep the full geometric travel available at every airspeed. Flight moments remain power-dependent.
export function flightDeflections(config,previous,pitch,roll,airborne,trick,dt){return deflections(config,previous,steeringAxis(pitch),steeringAxis(roll),airborne?(trick?1:.85):0,dt)}
export function thrustVector(config,angles){const force=[0,0,0],torque=[0,0,0];for(let i=0;i<config.engines.length;i++){const [x,y,z]=config.engines[i],f=rotate([0,0,-1],axisFor(config,i),angles[i]||0).map(v=>v*.5);force[0]+=f[0];force[1]+=f[1];force[2]+=f[2];torque[0]+=y*(f[2]+.5)-z*f[1];torque[1]+=z*f[0]-x*(f[2]+.5);torque[2]+=x*f[1]-y*f[0]}return {force,torque}}
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// Original textured mesh vertices deform around the nozzle hinge. No substitute aircraft mesh.
export function nozzleWeight(config,name,bounds,x,y,z){
 // The rectangular F-22 upper and lower exhaust panels span both engines.
 // They share a pitch axis; keep both panels rigid aft of the short hinge transition.
 if(config.flat){if(!['elevator_l','elevator_r'].includes(name)||bounds.min[0]<-1.2||bounds.max[0]>1.2||bounds.min[2]<6.1)return null;return {i:x<0?0:1,w:smooth(6.26,6.46,z)}}
 if(name!==config.mesh)return null;
 const i=x<0?0:1,[cx,cy,exit,r,hinge]=config.engines[i],d=Math.hypot(x-cx,y-cy);
 if(z<hinge-.04||z>exit+.10||d>config.outer)return null;
 // Only the short forward collar flexes. The entire aft nozzle, including its lip,
 // rotates at the actual commanded angle, rather than deforming the tip alone.
 const blendEnd=hinge+(config.cant? .38:.29);
 return {i,w:smooth(hinge-.04,blendEnd,z)*(1-smooth(config.outer-.055,config.outer,d))};
}
