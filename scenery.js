import {loadRelief} from './islands.js?v=1.11.0';
import {loadModel} from './aircraft.js?v=1.11.0';
import {BAY,FIELD,LINKS,ROUTE,routeAt,DECK} from './departures.js?v=1.11.0';

// Build once. Repeating islands and ships share all GLB buffers and textures.
export async function loadScenery(T){
 const texture=async file=>{
  const tex=await new T.TextureLoader().loadAsync('assets/'+file+'?v=1.11.0');
  tex.colorSpace=T.SRGBColorSpace;if(file==='cover.webp'){tex.flipY=false;tex.colorSpace=T.NoColorSpace;}
  tex.wrapS=tex.wrapT=file==='treetops.webp'?T.ClampToEdgeWrapping:T.RepeatWrapping;
  tex.anisotropy=4;return tex;
 };
 const [airport,carrier,town,woodland,trees,grass,earth,cover]=await Promise.all([
  ...['airport-regional','type-004','town','woodland'].map(id=>loadModel(T,{id},true)),
  ...['treetops.webp','meadow.jpg','earth.jpg','cover.webp'].map(texture),loadRelief()
 ]);
 airport.name='Regional airport';
 carrier.name='Type 004';
 for(const mesh of airport.children){
  if(mesh.name==='ground')mesh.material.color.setRGB(.54,.77,.57);
  if(mesh.name.startsWith('mark')||mesh.geometry.boundingBox.max.y<1)mesh.castShadow=false;
 }
 const cube=new T.BoxGeometry(1,1,1),p=new T.Object3D();
 const metal=(color,metalness=.1)=>new T.MeshStandardMaterial({color,roughness:.72,metalness});
 const lit=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const steel=metal(0x46525b,.32),dark=metal(0x222b31),yellow=metal(0xf6b535),white=metal(0xd8dcd5);
 const cold=lit(0xe4f6ff),blue=lit(0x57abff),green=lit(0x65ff99),amber=lit(0xffb03d),red=lit(0xff5746);
 function batch(group){
  const pool=new Map();
  return {
   add(x,y,z,w,h,d,m,yaw=0,roll=0){
    if(!pool.has(m))pool.set(m,[]);
    pool.get(m).push([x,y,z,w,h,d,yaw,roll]);
   },
   finish(){
    for(const [mat,items] of pool){
     const mesh=new T.InstancedMesh(cube,mat,items.length);
     items.forEach(([x,y,z,w,h,d,yaw,roll],i)=>{
      p.position.set(x,y,z);p.scale.set(w,h,d);p.rotation.set(0,yaw,roll);p.updateMatrix();
      mesh.setMatrixAt(i,p.matrix);
     });
     mesh.receiveShadow=!mat.isMeshBasicMaterial;mesh.castShadow=mat===steel;group.add(mesh);
    }
   }
  };
 }
 // The source bay has an open front and a deeper rear wall for Concorde.
 const bay=new T.Group();bay.name='Maintenance bay';airport.add(bay);bay.position.set(BAY.front,0,BAY.z);
 const shop=batch(bay),box=shop.add;
 const floorMat=airport.getObjectByName('concrete').material.clone();
 floorMat.color.setRGB(.41,.44,.47);
 const floorGeo=new T.PlaneGeometry(112,72,16,2);
 floorGeo.rotateX(-Math.PI/2);
 const uv=floorGeo.attributes.uv,colors=[];
 for(let i=0;i<uv.count;i++){
  const c=.5+.5*Math.exp(-uv.getX(i)*10);
  colors.push(c,c,c);uv.setXY(i,uv.getX(i)*2.8,uv.getY(i)*1.8);
 }
 floorMat.vertexColors=true;floorGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const floor=new T.Mesh(floorGeo,floorMat);floor.position.set(56,.30,0);floor.receiveShadow=true;bay.add(floor);
 box(28,.32,0,142,.025,.32,yellow);
 box(.4,16.9,0,1.3,1.9,71,steel);
 for(let i=-34;i<=34;i+=2)box(-.3,16.2,i,1.45,.43,1.12,yellow);
 for(const side of [-1,1]){
  box(.6,8.2,side*34.7,1.5,16.3,2.4,steel);
  box(-.18,7.8,side*33.8,.12,14,.18,cold);
  box(56,1.05,side*35.7,112,1.5,.4,dark);
  box(56,2,side*35.6,112,.35,.55,yellow);
  box(56,.32,side*29,112,.025,.22,yellow);
  for(let x=2;x<110;x+=5)box(x,.326,side*6,2.8,.025,.17,white);
  for(let x=7;x<105;x+=12){
   box(x,8.9,side*35,1.2,17.1,1.3,steel);
   box(x,1.7,side*35,1.26,2.8,1.38,yellow);
   for(let j=0;j<3;j++)box(x,.9+j*.8,side*35,1.3,.32,1.42,dark);
   box(x,16.15,side*18,.6,.35,17,steel);box(x,15.92,side*18,.49,.15,13,cold);
   box(x,16.15,side*5,.6,.35,8,steel);box(x,15.92,side*5,.49,.15,6,cold);
   if(side>0)box(x,16.98,0,1,1.15,71,steel);
  }
  for(let x=16;x<=100;x+=24){
   box(x,1.4,side*32,5.3,2.2,2.9,steel);box(x,2.6,side*32,5.5,.25,3,dark);
   for(let j=0;j<3;j++)box(x,.85+j*.57,side*30.52,4.6,.12,.1,white);
  }
 }
 shop.finish();
 // Inset edge lights and runway threshold lights keep night approaches legible.
 const lights=batch(airport);
 for(const side of [-1,1]){
  for(let z=-1190;z<=1190;z+=35)lights.add(30.65*side,.55,z,.57,.31,.57,cold);
  for(let z=-1170;z<=1170;z+=24){
   if(LINKS.every(v=>Math.abs(v-z)>15)&&Math.abs(z-700)>18)lights.add(170+side*10,.39,z,.36,.25,.36,blue);
  }
  for(const z of LINKS)for(let x=39;x<=145;x+=20)lights.add(x,.39,z+side*10,.4,.25,.4,blue);
  for(let x=-28;x<=28;x+=4)lights.add(x,.5,1199*side,.65,.16,.7,side>0?green:red);
 }
 lights.finish();
 const shipLights=batch(carrier);
 for(let z=-159;z<=155;z+=8){
  // Green flush lights bracket the straight launch track over the deck texture.
  for(const sign of [-1,1])shipLights.add(-2.3+sign*3.1,.045,z,.13,.048,.42,green);
 }
 for(let x=-6;x<=16;x+=2)shipLights.add(x,.035,-165,.45,.08,.28,cold);
 for(let x=-16;x<=14;x+=2)shipLights.add(x,.04,158,.43,.09,.26,amber);
 for(const [z,l,r] of DECK)for(const x of [l+.4,r-.4])shipLights.add(x,.09,z,.26,.18,.26,blue);
 shipLights.finish();
 // A local, removable trail follows the actual yellow line, only during taxi.
 const guide=new T.Group();guide.name='Taxi centreline lights';
 const workLight=new T.PointLight(0xfff6df,175,46,2);
 workLight.position.set(BAY.spawn,14,BAY.z);guide.add(workLight);
 const marks=batch(guide);
 for(let d=5;d<ROUTE.at(-1).d;d+=8){
  const {x,z,heading}=routeAt(d),y=FIELD.base+(x<30?.455:x>=230?.37:.32);
  for(const side of [-1,1]){
   const lateral=side*.51;
   marks.add(x+Math.cos(heading)*lateral,y,z+Math.sin(heading)*lateral,.19,.04,1.94,green,-heading+side*.56);
  }
 }
 marks.finish();guide.visible=false;
 return {airport,carrier,guide,town,woodland,trees,grass,earth,cover};
}
