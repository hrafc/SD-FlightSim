import {TVC,axisFor,nozzleWeight,rotate} from './tvc.js?v=1.11.0';
export const AIRCRAFT=[
{id:'hawk',name:'BAE Systems Hawk T1',short:'Hawk T1',type:'Advanced jet trainer',price:0,len:11.9,span:9.4,mass:5100,max:285,stall:45,accel:8.6,turn:.70,roll:2.1,boost:false,engines:1,gear:1.55,desc:' forgiving handling / excellent training aircraft'},
{id:'su27',name:'Sukhoi Su-27 Flanker',short:'Su-27 Flanker',type:'Air superiority fighter',price:5000,len:21.9,span:14.7,mass:23400,max:690,stall:65,accel:12,turn:.76,roll:2.2,boost:true,engines:2,gear:1.9,desc:'Twin-engine power and sustained turns'},
{id:'gripen',name:'Saab JAS 39 Gripen',short:'JAS 39 Gripen',type:'Multirole fighter',price:12500,len:14.1,span:8.4,mass:8500,max:620,stall:55,accel:13,turn:.93,roll:2.8,boost:true,engines:1,gear:1.65,desc:'Canard-delta agility and rapid response'},
{id:'f14',name:'Grumman F-14 Tomcat',short:'F-14 Tomcat',type:'Fleet defense interceptor',price:20000,len:19.1,span:19.5,mass:27000,max:690,stall:67,accel:11.5,turn:.63,roll:1.7,boost:true,engines:2,gear:2,desc:'Variable-sweep wings and carrier capability'},
{id:'rafale',name:'Dassault Rafale M',short:'Rafale M',type:'Carrier-capable multirole fighter',price:28000,len:15.27,span:10.51,mass:15000,max:530,stall:54,accel:13.8,turn:1.04,roll:2.8,boost:true,engines:2,gear:2.4765,desc:'Twin-engine canard-delta agility and naval deck capability'},
{id:'su37',name:'Sukhoi Su-37 Terminator',short:'Su-37 Terminator',type:'Thrust-vectoring demonstrator',price:35000,len:22.2,span:14.7,mass:25000,max:690,stall:58,accel:14,turn:1.06,roll:2.6,boost:true,engines:2,gear:1.9,vector:true,desc:'Supermaneuverable thrust-vectoring airframe'},
{id:'f22',name:'Lockheed Martin F-22 Raptor',short:'F-22 Raptor',type:'Stealth air superiority fighter',price:60000,len:18.9,span:13.6,mass:26000,max:680,stall:58,accel:16,turn:1.02,roll:2.7,boost:true,engines:2,gear:2,vector:true,desc:'High thrust, supercruise and agile handling'},
{id:'su57',name:'Sukhoi Su-57 Felon',short:'Su-57 Felon',type:'Fifth-generation fighter',price:75000,len:20.1,span:14.1,mass:25000,max:720,stall:56,accel:16.5,turn:1.12,roll:2.8,boost:true,engines:2,gear:2,vector:true,desc:'Extreme agility and high-energy performance'},
{id:'concorde',name:'British Airways Concorde',short:'Concorde',type:'Supersonic passenger airliner',price:100000,len:61.66,span:24.83,mass:185000,max:605,stall:76,accel:7.6,turn:.24,roll:.65,boost:true,engines:4,gear:4.939594,heavy:true,ceiling:20000,desc:'Four-engine supersonic legend / Mach 2 cruise and long-runway operations'},
{id:'b2',name:'Northrop Grumman B-2 Spirit',short:'B-2 Spirit',type:'Stealth flying-wing aircraft',price:125000,len:21.51,span:52.43,mass:152000,max:280,stall:66,accel:5.8,turn:.24,roll:.65,boost:false,engines:4,gear:3.108664,heavy:true,ceiling:15240,desc:'Wide flying-wing airframe / subsonic high-altitude flight and long-runway operations'},
{id:'sr71',name:'Lockheed SR-71 Blackbird',short:'SR-71 Blackbird',type:'Supersonic high-altitude reconnaissance aircraft',price:150000,len:32.74,span:16.53,mass:69000,max:960,stall:76,accel:10.4,turn:.24,roll:.85,boost:true,engines:2,gear:2.474467,heavy:true,ceiling:26000,desc:'Mach 3 high-altitude flight / twin afterburners and all-moving canted rudders'}];
export const LIVERIES=[['factory','Factory finish',null],['arctic','Arctic gray',0x9caab2],['night','Midnight',0x242e35],['desert','Desert sand',0xb79a73],['demo','Display red',0x9d2933]];
// Imported source assets: standard GLB buffers, authored normals, UVs and embedded PBR textures.
export function loadAircraft(T,a){return loadModel(T,a)}
// Environment GLBs are baked into the same flat, indexed material batches as the airframes.
export async function loadModel(T,a,scenery=false){
 const r=await fetch(`assets/${a.id}.glb?v=1.11.0`);if(!r.ok)throw Error(`Missing ${a.id}.glb (${r.status})`);
 const b=await r.arrayBuffer(),d=new DataView(b);if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2)throw Error('Invalid GLB');
 const n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),off=28+n;
 const types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array},sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
 const read=i=>{const x=j.accessors[i],v=j.bufferViews[x.bufferView],p=off+(v.byteOffset||0)+(x.byteOffset||0),C=types[x.componentType];return new C(b,p,x.count*sizes[x.type])};
 const texCache=new Map();const tex=(i,srgb=false)=>{if(i===undefined)return Promise.resolve(null);const key=i+':'+srgb;if(texCache.has(key))return texCache.get(key);const task=(async()=>{const im=j.images[j.textures[i].source],v=j.bufferViews[im.bufferView],url=URL.createObjectURL(new Blob([new Uint8Array(b,off+(v.byteOffset||0),v.byteLength)],{type:im.mimeType}));try{const img=await new Promise((ok,fail)=>{const image=new Image();image.onload=()=>ok(image);image.onerror=()=>fail(Error('Texture decode failed: '+a.id));image.src=url});const t=new T.Texture(img);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;const sampler=j.samplers?.[j.textures[i].sampler];
 t.wrapS=scenery&&sampler?.wrapS===33071?T.ClampToEdgeWrapping:T.RepeatWrapping;
 t.wrapT=scenery&&sampler?.wrapT===33071?T.ClampToEdgeWrapping:T.RepeatWrapping;
 t.anisotropy=scenery?8:4;t.needsUpdate=true;return t}finally{URL.revokeObjectURL(url)}})();texCache.set(key,task);return task};
 const mats=await Promise.all(j.materials.map(async m=>{const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],mr=await tex(p.metallicRoughnessTexture?.index);return new T.MeshStandardMaterial({name:m.name,alphaTest:m.alphaMode==='MASK'?(m.alphaCutoff??.5):0,emissive:new T.Color(...(m.emissiveFactor||[0,0,0])),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1,color:new T.Color(c[0],c[1],c[2]),map:await tex(p.baseColorTexture?.index,true),normalMap:await tex(m.normalTexture?.index),metalnessMap:mr,roughnessMap:mr,metalness:p.metallicFactor??.12,roughness:p.roughnessFactor??.65,side:T.DoubleSide,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND'})}));
 const model=new T.Group();for(const node of j.nodes){for(const p of j.meshes[node.mesh].primitives){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(read(p.attributes.POSITION),3));if(p.attributes.NORMAL!==undefined)g.setAttribute('normal',new T.BufferAttribute(read(p.attributes.NORMAL),3));if(p.attributes.TEXCOORD_0!==undefined)g.setAttribute('uv',new T.BufferAttribute(read(p.attributes.TEXCOORD_0),2));g.setIndex(new T.BufferAttribute(read(p.indices),1));if(!g.hasAttribute('normal'))g.computeVertexNormals();g.computeBoundingBox();const mesh=new T.Mesh(g,mats[p.material]);mesh.name=node.name;mesh.userData=node.extras||{};mesh.castShadow=!mesh.material.transparent;mesh.receiveShadow=scenery;model.add(mesh)}}if(!scenery)model.userData={exhaust:j.extras.exhaust};return model;
}
export function prepareAircraft(T,source,a,livery='factory'){
 const model=source.clone(true),wings=[],flaps=[],tails=[],controls=[],nozzles=[],gear=new T.Group(),gearOff=new T.Group();model.add(gear,gearOff);
 const tint=LIVERIES.find(l=>l[0]===livery)?.[2],groups=new Map();
 for(const o of [...model.children]){if(!o.isMesh)continue;o.material=o.material.clone();const {role,pivot,hingeAxis,parentSweep,sideIndex,surface}=o.userData;if(tint!=null&&!o.material.transparent&&!/cockpit|seat|vc_|wheel|gear|glass|light|engine|nozzle|hud/i.test(o.name+' '+o.material.name))o.material.color.setHex(tint);
 if(role==='gear_on'){gear.add(o);continue}if(role==='gear_off'){gearOff.add(o);continue}if(!pivot||!['flap','flaperon','aileron','elevon','tail','canard','leading','rudder','brake','sweep'].includes(role))continue;
 const key=role+':'+(surface||o.name);let g=groups.get(key);if(!g){g=new T.Group();g.position.set(...pivot);g.userData.sideIndex=sideIndex??(pivot[0]<0?0:1);g.userData.role=role;g.userData.parentSweep=parentSweep;g.name=o.name;g.userData.hingeAxis=hingeAxis?new T.Vector3(...hingeAxis).normalize():new T.Vector3(1,0,0);model.add(g);groups.set(key,g);if(role==='sweep')wings.push(g);else{controls.push(g);if(['flap','flaperon','aileron','elevon','leading'].includes(role))flaps.push(g);if(['tail','canard'].includes(role))tails.push(g)}}g.add(o);o.position.copy(g.position).multiplyScalar(-1);
 }
 // Hinges for the Tomcat's wing controls must move with the variable-sweep wing, not the fuselage.
 for(const g of controls){if(!g.userData.parentSweep)continue;const parent=wings.find(w=>w.name===g.userData.parentSweep);if(parent){g.position.set(g.position.x-parent.position.x,g.position.y-parent.position.y,g.position.z-parent.position.z);parent.add(g)}}
 wings.sort((x,y)=>x.position.x-y.position.x);gearOff.visible=false;
 const config=TVC[a.id],deform=[];
 if(config)for(const mesh of model.children){if(!mesh.isMesh)continue;const geo=mesh.geometry,positions=geo.attributes.position,normals=geo.attributes.normal,bounds={min:geo.boundingBox.min.toArray(),max:geo.boundingBox.max.toArray()},verts=[];
 for(let k=0;k<positions.count;k++){const x=positions.getX(k),y=positions.getY(k),z=positions.getZ(k),hit=nozzleWeight(config,mesh.name,bounds,x,y,z);if(hit&&hit.w>0)verts.push({k,x,y,z,n:[normals.getX(k),normals.getY(k),normals.getZ(k)],...hit})}
 if(verts.length){mesh.geometry=geo.clone();mesh.geometry.attributes.position.setUsage(T.DynamicDrawUsage);mesh.geometry.attributes.normal.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;deform.push({mesh,verts})}}
 const engines=config?config.engines:source.userData.exhaust;
 const flames=[];for(let i=0;i<engines.length;i++){const [x,y,z,radius,hinge]=engines[i],group=new T.Group();group.position.set(x,y,config?hinge:z);if(config)group.userData.tvcAxis=new T.Vector3(...axisFor(config,i));const plume=new T.Group();if(config)plume.position.z=z-hinge;group.add(plume);
// Two genuinely three-dimensional flame layers: turbulent orange envelope and hot inner core.
for(const core of [false,true]){
 const length=core?.86:1,profile=[];for(let k=0;k<=64;k++){const z=k/64;const radiusFactor=(1+.09*Math.sin(z*12.566))*(1-Math.pow(z,2.4))*(.92+.08*Math.sin(z*25.13));profile.push(new T.Vector2(radius*Math.max(.003,radiusFactor)*(core?.58:1),z*length))}
 const geo=new T.LatheGeometry(profile,32);geo.rotateX(Math.PI/2);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.NormalBlending,uniforms:{time:{value:0},power:{value:0},core:{value:core?1:0},burn:{value:0}},vertexShader:`
#include <common>
#include <logdepthbuf_pars_vertex>
uniform float time;uniform float core;uniform float burn;varying float axial;varying vec3 flamePosition;varying vec3 vNormal;varying vec3 vView;
void main(){axial=position.z;vec3 p=position;float theta=atan(p.y,p.x);float z=clamp(p.z,0.,1.);float ripple=sin(z*39.-time*36.+theta*3.)*.075+sin(z*81.-time*49.-theta*5.)*.04;float pulse=sin(z*29.-time*5.)*.075;float factor=1.+(ripple+pulse)*smoothstep(0.,.12,z)*burn*(1.-core*.45);p.xy*=factor;flamePosition=p;vec4 mvPosition=modelViewMatrix*vec4(p,1.);vNormal=normalize(normalMatrix*normal);vView=-mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;
#include <logdepthbuf_vertex>
}`,fragmentShader:`
#include <common>
#include <logdepthbuf_pars_fragment>
uniform float time;uniform float power;uniform float core;uniform float burn;varying float axial;varying vec3 flamePosition;varying vec3 vNormal;varying vec3 vView;
float hash(vec3 p){p=fract(p*.3183099+vec3(.11,.37,.73));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float flameNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1.,0.,0.)),f.x),mix(hash(i+vec3(0.,1.,0.)),hash(i+vec3(1.,1.,0.)),f.x),f.y),mix(mix(hash(i+vec3(0.,0.,1.)),hash(i+vec3(1.,0.,1.)),f.x),mix(hash(i+vec3(0.,1.,1.)),hash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
void main(){
#include <logdepthbuf_fragment>
float z=clamp(axial/(1.-.14*core),0.,1.);vec3 q=vec3(flamePosition.xy*12.,z*19.-time*9.);float n=.65*flameNoise(q)+.35*flameNoise(q*2.15+vec3(4.,2.,-time*2.));float edge=pow(clamp(abs(dot(normalize(vNormal),normalize(vView))),0.,1.),.45);float fade=1.-smoothstep(.48,1.,z);float shock=pow(.5+.5*cos(z*46.+.9*sin(z*12.)+n*.85),9.);float heat=clamp(.65+n*.52-z*.73+shock*.22,0.,1.);vec3 red=vec3(1.,.045,.005),orange=vec3(1.7,.26,.012),gold=vec3(2.4,1.08,.16),whitehot=vec3(3.2,2.65,1.5);vec3 c=mix(red,orange,smoothstep(.04,.48,heat));c=mix(c,gold,smoothstep(.38,.82,heat));c=mix(c,whitehot,clamp(core*(.36+.45*shock)*(1.-z*.55)+shock*.34,0.,1.));float alpha=power*fade*(.36+.64*edge)*(.56+.44*n)*mix(.78,.92,core);if(burn<.5){c=mix(vec3(.35,.07,.015),vec3(1.,.35,.04),heat);alpha*=.36;}else{alpha*=1.+shock*.16;}gl_FragColor=vec4(c,clamp(alpha,0.,.96));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});const mesh=new T.Mesh(geo,mat);mesh.renderOrder=core?3:2;if(config?.flat){mesh.scale.x=1.04;mesh.scale.y=.39}plume.add(mesh)}model.add(group);group.visible=false;flames.push(group)}model.userData={wings,flaps,tails,controls,nozzles,gear,gearOff,flames,config,deform,lastAngles:[]};return model}
export function animateAircraft(model,a,s,t){const p=model.userData;if(!p.gear)return;p.gear.visible=!!s.gear;p.gearOff.visible=!s.gear;// Animation is driven by pilot commands, not Euler attitude. Inverted flight and loops no longer reverse the controls.
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),pitch=clamp(s.controlPitch??s.pitch??0,-1,1),roll=clamp(s.controlRoll??-(s.bank||0),-1,1),yaw=clamp(s.controlYaw??roll*.48,-1,1),flap=clamp((s.flaps||0)/2,0,1),swept=clamp(((s.speed||0)-130)/310,0,1);const activeFlap=a.id==='f14'?flap*(1-swept):flap;
 for(const g of p.controls){const role=g.userData.role,side=g.userData.sideIndex===0?1:-1;let angle=0;switch(role){
 case 'flap':angle=activeFlap*.47;break;
 case 'flaperon':angle=activeFlap*.40+roll*side*.23;break;
 case 'aileron':angle=roll*side*.40;break;
 case 'elevon':angle=-pitch*.40+roll*side*.32+flap*.12;break;
 case 'tail':angle=-pitch*.40+roll*side*.09;break;
 case 'canard':angle=pitch*.42+roll*side*.08;break;
 case 'leading':angle=-Math.max(flap*.32,Math.max(0,pitch)*.27);break;
 case 'rudder':angle=yaw*.35;break;
 case 'brake':angle=s.brake?(a.id==='hawk'?.55:-.62):0;break;
 }g.quaternion.setFromAxisAngle(g.userData.hingeAxis,clamp(angle,-.65,.65))}
 p.wings.forEach(w=>w.rotation.y=(w.position.x<0?1:-1)*swept*.803);const angles=p.config?(s.tvcAngles||[0,0]):[];
 if(p.config&&angles.some((angle,i)=>angle!==p.lastAngles[i])){for(const {mesh,verts} of p.deform){const pos=mesh.geometry.attributes.position,nor=mesh.geometry.attributes.normal;for(const v of verts){const [cx,cy,,r,hinge]=p.config.engines[v.i],axis=axisFor(p.config,v.i),angle=(angles[v.i]||0)*v.w;const [x,y,z]=rotate([v.x-cx,v.y-cy,v.z-hinge],axis,angle),n=rotate(v.n,axis,angle);pos.setXYZ(v.k,x+cx,y+cy,z+hinge);nor.setXYZ(v.k,...n)}pos.needsUpdate=true;nor.needsUpdate=true}p.lastAngles=angles.slice()}
 p.flames.forEach((f,i)=>{const throttle=s.fuel===0?0:(s.throttle||0),boost=!!s.boost&&s.fuel!==0&&a.boost;f.visible=boost||throttle>.42;if(p.config)f.quaternion.setFromAxisAngle(f.userData.tvcAxis,angles[i]||0);const len=boost?(3.7+throttle*3.7):(.12+throttle*.42),plume=f.children[0];plume.scale.set(1+.035*Math.sin(t*35+i),1+.035*Math.sin(t*32+i),len*(1+.035*Math.sin(t*41+i)));for(const m of plume.children){m.material.uniforms.time.value=t+i*.3;m.material.uniforms.power.value=boost?(.86+.14*throttle):throttle*.19;m.material.uniforms.burn.value=boost?1:0}})}
