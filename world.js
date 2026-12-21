import {N,HALF,STEP,level,value,elevation,localMap,citySites} from './islands.js?v=1.11.0';
import {makeSurfaces} from './surfaces.js?v=1.11.0';
import {makeForests,makeTowns} from './districts.js?v=1.11.0';
export {citySites};
import {FIELD,fieldSurface,deckAt} from './departures.js?v=1.11.0';
export const RUNWAY={id:'0,0',name:'Falcon Airbase',map:localMap(0,0),x:0,z:0,w:FIELD.w,l:FIELD.l,y:FIELD.y};
export const SIZE=2200;
const airports=new Map([['0,0',RUNWAY]]);const names=['Eagle','Raven','Viper','Phoenix','Merlin','Osprey','Hawk','Condor','Kestrel','Harrier','Peregrine','Albatross'];
export function airportAt(ix,iz){const id=`${ix},${iz}`;if(airports.has(id))return airports.get(id);const a={id,map:localMap(ix,iz),name:names[((ix*17+iz*31)%names.length+names.length)%names.length]+` ${ix>=0?'E':'W'}${Math.abs(ix)}-${iz>=0?'S':'N'}${Math.abs(iz)} Airbase`,x:ix*15000+Math.sin(ix*4.3+iz)*1700,z:iz*15000+Math.cos(iz*3.1-ix)*1300,w:FIELD.w,l:FIELD.l,y:FIELD.y};if(airports.size>256)for(const k of airports.keys()){if(k!=='0,0'){airports.delete(k);break}}airports.set(id,a);return a}
export function nearbyAirports(x,z,r=1){const out=[],ix=Math.round(x/15000),iz=Math.round(z/15000);for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)out.push(airportAt(ix+i,iz+j));return out}
function nearestAirport(x,z){return airportAt(Math.round(x/15000),Math.round(z/15000))}
export const CARRIERS=[{name:'CV-01 Resolute',x:8500,z:5400},{name:'CV-02 Horizon',x:-8500,z:6900},{name:'CV-03 Vanguard',x:7200,z:-7600},{name:'CV-04 Sentinel',x:-8500,z:-7400},{name:'CV-05 Pacific',x:22500,z:6500},{name:'CV-06 Atlas',x:-23000,z:-6500}].map((c,i)=>({...c,id:i,y:21,w:84,l:328}));
export const CARRIER=CARRIERS[0];
export function carrierPosition(t,i=0){const c=CARRIERS[i];return {...c,x:c.x+Math.sin(t*.012+i*.73)*250,z:c.z-Math.sin(t*.008+i*.51)*650}}
export function fleetPositions(t){return CARRIERS.map((_,i)=>carrierPosition(t,i))}
export function terrainHeight(x,z){
 const a=nearestAirport(x,z),m=a.map;
 return elevation(m.type,(x-a.x)*m.east,(z-a.z)*m.south);
}
export function groundAt(x,z,carrier){
 const fleet=Array.isArray(carrier)?carrier:carrier?[carrier]:[];
 for(const c of fleet){
  const dx=x-c.x,dz=z-c.z;
  if(deckAt(dx,dz)){
   const island=dx>22&&dx<42&&dz>0&&dz<33;
   return {y:c.y,deck:true,deckX:dx,runway:!island,carrierId:c.id,island};
  }
 }
 const field=fieldSurface(nearestAirport(x,z),x,z);
 return field||{y:Math.max(0,terrainHeight(x,z)),runway:false,deck:false,airportId:null};
}
export function createWorld(T,scene,quality,scenery){
 const g=new T.Group();scene.add(g);
 // Match the altitude falloff on the built scenery to the terrain and water.
 for(const root of [scenery.airport,scenery.carrier,scenery.town]){
  root.traverse(o=>{
   if(!o.isMesh||o.material.isShaderMaterial)return;
   o.material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <fog_vertex>',`
     #include <fog_vertex>
     #ifdef USE_FOG
      vec3 offset=mvPosition.xyz*mat3(viewMatrix);
      vFogDepth=min(vFogDepth,length(vec3(offset.xz,offset.y*.24)));
     #endif
    `);
   };
  });
 }
 const {sea,seaMat,landMat}=makeSurfaces(T,scenery),u=seaMat.uniforms;
 g.add(sea);
 const towns=makeTowns(T,scenery,u),forest=makeForests(T,g,scenery,u);
 const templates=new Map();
 function terrain(type,stride){
  const key=type+','+stride;
  if(templates.has(key))return templates.get(key);
  const surface=new T.Group();
  // Terrain is shared by all instances of a layout. Every edge normal is
  // sampled from the underlying grid, including at the borders of patches.
  const divisions=stride===1?4:1,M=(N-1)/divisions/stride;
  for(let row=0;row<divisions;row++)for(let col=0;col<divisions;col++){
   const geo=new T.PlaneGeometry(1,1,M,M),p=geo.attributes.position,n=geo.attributes.normal;
   const bio=new T.BufferAttribute(new Float32Array(p.count*3),3);
   let top=-200;
   for(let j=0;j<=M;j++)for(let i=0;i<=M;i++){
    const x=(col*M+i)*stride,z=(row*M+j)*stride,k=j*(M+1)+i;
    const h=level(type,x,z);top=Math.max(h,top);
    p.setXYZ(k,x*STEP-HALF,h,z*STEP-HALF);
    const dx=level(type,Math.max(0,x-1),z)-level(type,Math.min(N-1,x+1),z);
    const dz=level(type,x,Math.max(0,z-1))-level(type,x,Math.min(N-1,z+1));
    const s=1/Math.sqrt(dx*dx+dz*dz+4*STEP*STEP);
    n.setXYZ(k,dx*s,2*STEP*s,dz*s);
    bio.setXYZ(k,value(type,x,z,2),value(type,x,z,3),type);
   }
   if(top<0){geo.dispose();continue}
   geo.deleteAttribute('uv');geo.setAttribute('cover',bio);geo.computeBoundingSphere();
   const piece=new T.Mesh(geo,landMat);piece.name='Relief';surface.add(piece);
  }
  templates.set(key,surface);return surface;
 }
 const carriers=CARRIERS.map(()=>scenery.carrier.clone()),carrier=carriers[0];
 g.add(...carriers,scenery.guide);scenery.guide.position.set(RUNWAY.x,RUNWAY.y,RUNWAY.z);
 const active=new Map(),airportGroups=[];
 function spawn(a){
  const group=new T.Group(),land=new T.Group(),airport=scenery.airport.clone();
  group.position.set(a.x,0,a.z);group.name=a.name;land.scale.set(a.map.east,1,a.map.south);
  airport.name=a.name;airport.position.set(0,a.y+FIELD.base,0);group.add(land,airport);g.add(group);
  const sites=towns.place(a,group);
  const groves=sites.map(site=>forest.district(site));
  return {a,group,airport,land,sites,groves,patches:new Map(),stride:0};
 }
 function remove(isle){
  g.remove(isle.group);
  isle.group.traverse(o=>{
   if(o.isInstancedMesh)o.dispose();
   if(o.geometry?.isInstancedBufferGeometry)o.geometry.dispose();
  });
  active.delete(isle.a.id);
 }
 let lastX=Infinity,lastZ=Infinity,lastSettings='',trees=[],pending=[];
 function surroundings(x,z,r,graphics){
  forest.clearDetail();
  const candidates=nearbyAirports(x,z),wanted=new Set(candidates.map(a=>a.id));
  for(const isle of active.values())if(!wanted.has(isle.a.id))remove(isle);
  airportGroups.length=0;trees=[];pending=[];
  const low=graphics==='Low',range=(r+2)*SIZE*1.52;
  const radius=low?3150:graphics==='Medium'?4700:6250;
  u.cell.value.set(Math.round(x/15000),Math.round(z/15000));
  candidates.forEach((a,i)=>{
   u.coasts.value[i].set(a.x,a.z,(a.map.type+1)*a.map.east,a.map.south);
   if(!active.has(a.id))active.set(a.id,spawn(a));
   const obj=active.get(a.id),d=Math.hypot(x-a.x,z-a.z);
   airportGroups.push(obj.airport);
   obj.group.visible=d<range+5600;
   obj.airport.visible=d<range+900;
   const stride=d<(low?6500:8850)?1:3;
   if(obj.group.visible&&obj.stride!==stride){
    if(obj.surface)obj.land.remove(obj.surface);
    obj.stride=stride;obj.surface=terrain(a.map.type,stride).clone();
    obj.land.add(obj.surface);
   }
   for(let j=0;j<2;j++){
    const {site,town}=obj.sites[j];
    town.visible=Math.hypot(site.x-x,site.z-z)<Math.min(range+650,low?6500:10300);
    if(town.visible)trees.push(obj.groves[j]);
   }
   const size=forest.size,dx=(x-a.x)*a.map.east,dz=(z-a.z)*a.map.south;
   for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const key=8*row+col;
    const dist=Math.hypot((col+.5)*size-HALF-dx,(row+.5)*size-HALF-dz);
    const m=obj.patches.get(key);
    if(dist<radius+size*.7){
     if(m===undefined)pending.push({obj,row,col,dist,key});
     else if(m){m.visible=true;trees.push(m)}
    }else if(m){
     m.visible=false;
     if(dist>radius+size*1.8){m.geometry.dispose();obj.land.remove(m);obj.patches.delete(key)}
    }
   }
   obj.group.updateMatrixWorld(true);
  });
  pending.sort((a,b)=>a.dist-b.dist);
 }
 let prevCell='',detailX=Infinity,detailZ=Infinity,detailY=Infinity;
 function update(x,z,t,y=20){
  sea.position.set(Math.round(x/4)*4,0,Math.round(z/4)*4);u.time.value=t;
  const opt=quality(),r=Math.max(1,opt.render),graphics=opt.graphics;
  const key=r+graphics,cell=Math.round(x/15000)+','+Math.round(z/15000);
  const cp=fleetPositions(t);
  cp.forEach((c,i)=>{
   carriers[i].position.set(c.x,c.y,c.z);
   carriers[i].visible=Math.hypot(c.x-x,c.z-z)<(r+2)*SIZE*1.55+230;
   u.ships.value[i].set(c.x,c.z);
  });
  const changed=prevCell!==cell||lastSettings!==key||Math.hypot(lastX-x,lastZ-z)>180;
  if(changed){
   surroundings(x,z,r,graphics);lastSettings=key;prevCell=cell;lastX=x;lastZ=z;
  }
  let near=false;
  for(let i=0;pending.length&&(i<2||pending[0].dist<2190);i++){
   const {obj,row,col,dist,key}=pending.shift();
   const mesh=forest.grow(obj.a.map.type,col,row);
   obj.patches.set(key,mesh);
   if(mesh){
    obj.land.add(mesh);mesh.updateMatrixWorld(true);trees.push(mesh);
    if(dist<1350)near=true;
   }
  }
  if(changed||near||Math.hypot(detailX-x,detailZ-z,detailY-y)>20){
   forest.refine(x,y,z,graphics,trees);detailX=x;detailZ=z;detailY=y;
  }
  towns.update();return cp;
 }
 return {group:g,update,seaMat,carrier,carriers,airports:airportGroups,guide:scenery.guide};
}
export function createHangar(T,scene){const g=new T.Group(),floor=new T.MeshStandardMaterial({color:0x333e43,metalness:.6,roughness:.34}),wall=new T.MeshStandardMaterial({color:0x29343b,metalness:.35,roughness:.7}),beam=new T.MeshStandardMaterial({color:0x58656a,metalness:.6,roughness:.55}),light=new T.MeshBasicMaterial({color:0xe6f4ff});const box=(x,y,z,w,h,d,m)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=true;g.add(o);return o};box(0,-.1,0,100,.2,110,floor);box(-49,13,0,1,26,110,wall);box(49,13,0,1,26,110,wall);box(0,13,-54,100,26,1,wall);box(0,26,0,100,1,110,wall);for(let z=-50;z<55;z+=10){box(-46,12,z,2,24,1,beam);box(46,12,z,2,24,1,beam);box(0,23,z,95,1,1,beam);for(const x of [-24,0,24])box(x,22.3,z,7,.2,.6,light)}for(const s of [-1,1])box(s*13,.02,0,.12,.03,75,new T.MeshBasicMaterial({color:0xd9b94e}));const rubber=new T.MeshStandardMaterial({color:0x1e272c,roughness:.8}), safety=new T.MeshStandardMaterial({color:0xbda344,roughness:.7}),glazing=new T.MeshStandardMaterial({color:0x4e6f80,metalness:.4,roughness:.26});for(let i=0;i<8;i++){const z=-38+i*8;box(-40,1.5,z,3,3,3,beam);box(-39.9,3.1,z,3.2,.3,3.2,rubber);for(let j=0;j<3;j++)box(-38.46,.65+j*.85,z,.10,.08,1.7,safety);box(42,16,z,1.1,5,5.5,glazing)}for(let z=-45;z<48;z+=10){box(0,23,z,1,.6,9,beam);for(const x of [-32,32]){const diag=box(x,21,z,25,.5,.65,beam);diag.rotation.z=x<0?-.22:.22}}for(const x of [-17,17])for(let z=-40;z<=40;z+=5)box(x,.03,z,.20,.035,2.4,safety);box(0,12,-53,28,21,.8,beam);for(let i=0;i<10;i++)box(0,2+i*2,-52.5,27,.08,.2,rubber);scene.add(g);return g}
