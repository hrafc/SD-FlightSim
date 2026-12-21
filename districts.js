import {citySites,treePatch,HALF,STEP} from './islands.js?v=1.11.0';

// Each town joins four neighbourhoods of the supplied city model at a pair of boulevards.
export function makeTowns(T,scenery,uniforms){
 const reference=scenery.town.children[0],cube=new T.BoxGeometry(1,1,1);
 const road=new T.MeshStandardMaterial({color:0x414244,roughness:.96});
 const paint=new T.MeshStandardMaterial({color:0xddd4ad});
 const standard=new T.MeshStandardMaterial({color:0x5b6468});
 const lamp=new T.MeshBasicMaterial({color:0xffe6a3});
 const glow=document.createElement('canvas');glow.width=glow.height=64;
 const gc=glow.getContext('2d'),gradient=gc.createRadialGradient(32,32,0,32,32,32);
 for(const [p,a] of [[0,1],[.14,.99],[.26,.41],[.55,.09],[1,0]])gradient.addColorStop(p,'rgba(255,255,255,'+a+')');
 gc.fillStyle=gradient;gc.fillRect(0,0,64,64);
 const lights=new T.PointsMaterial({map:new T.CanvasTexture(glow),color:0xffbc6b,size:12,sizeAttenuation:true,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:0});
 const dummy=new T.Object3D();
 const layouts=new Map();
 function build(size){
  const block=new T.Group();
  const neighborhoods=new T.InstancedMesh(reference.geometry,reference.material,4);
  neighborhoods.name='City V2 • residential districts';neighborhoods.castShadow=true;neighborhoods.receiveShadow=true;
  const links=[],lots=[],poles=[],heads=[],stripes=[],paving=[],dots=[];
  let i=0;
  for(const a of [-1,1])for(const b of [-1,1]){
   const x=a*size*7.63,z=b*size*7.63;
   dummy.scale.set(size,size,size);dummy.position.set(x,.126,z);
   dummy.rotation.set(0,i*Math.PI/2,0);dummy.updateMatrix();neighborhoods.setMatrixAt(i++,dummy.matrix);
   // Link the cul-de-sacs to the middle streets. Geometry stays below
   // the sidewalks but above the graded terrain.
   for(const lane of [-3,0,3]){
    links.push([x+lane*size,.047,z*.117,.48*size,.028,1.76*size]);
    links.push([x*.117,.047,z+lane*size,1.76*size,.028,.48*size]);
   }
   // Planting in the open lawns of the source model, away from the roads.
   for(const [tx,tz] of [[-5.3,-4.9],[5,-5.7],[5,-5],[-5.7,-1.2],[-5.1,-1.25],
      [1.73,-1.87],[1.75,1.04],[5.81,-2.05],[5.93,-1.35],[-5.9,1.8],[-1.98,5.4],
      [1.02,5.6],[5.91,2.25],[5.16,4.7],[5.86,4.7],[-4.7,1.83]]){
    const v=new T.Vector3(tx,0,tz).applyMatrix4(dummy.matrix);
    lots.push(v.x,0,v.z,10+Math.abs(tx+tz)*.58,i%3,Math.abs(tx%1));
   }
   for(const x1 of [-3,0,3])for(const z1 of [-5,-3,-1,1,3,5]){
    const v=new T.Vector3(x1+.39,.125,z1).applyMatrix4(dummy.matrix);
    dots.push(v.x,v.y,v.z);
   }
  }
  block.add(neighborhoods);
  const reach=15.1*size;
  for(const across of [0,1]){
   const rect=(x,z,w,d,y,h)=>across?[x,y,z,w,h,d]:[z,y,x,d,h,w];
   paving.push(rect(0,0,reach*2,11,.026+.005*across,.04));
   for(const sign of [-1,1]){
    stripes.push(rect(0,sign*4.8,reach*2,.18,.072,.016));
    for(let d=11;d<reach;d+=10)stripes.push(rect(d*sign,0,4,.17,.072,.016));
    for(let d=19;d<reach;d+=56){
     poles.push(rect(d*sign,6*sign,.20,.2,4,8));
     const head=rect(d*sign,5.7*sign,.48,1.4,8,.35);
     heads.push(head);dots.push(...head.slice(0,3));
    }
   }
  }
  for(const axis of [0,1])for(const side of [-1,1]){
   for(let j=25;j<reach-8;j+=21){
    const t=j/size-7.63;
    if(Math.min(Math.abs(t+3),Math.abs(t),Math.abs(t-3))<.39)continue;
    for(const verge of [1,-1]){
     const v=verge*(16+3*Math.sin(j));
     lots.push(axis?j*side:v,-.04,axis?v:j*side,13+Math.sin(j*.72)*3,Math.floor(j/21)%3,j%17/17);
    }
   }
  }
  for(const [material,items] of [[road,paving],[road,links],[paint,stripes],[standard,poles],[lamp,heads]]){
   const mesh=new T.InstancedMesh(cube,material,items.length);
   dummy.rotation.set(0,0,0);
   items.forEach(([x,y,z,w,h,d],j)=>{
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(j,dummy.matrix);
   });
   mesh.receiveShadow=true;block.add(mesh);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(dots,3));
  block.add(new T.Points(geo,lights));
  return {block,lots};
 }
 function place(a,parent){
  return citySites(a).map(site=>{
   if(!layouts.has(site.size))layouts.set(site.size,build(site.size));
   const {block,lots}=layouts.get(site.size),town=block.clone();
   town.position.set(site.x-a.x,site.y,site.z-a.z);town.rotation.y=site.turn;
   town.name=a.name+(site.side>0?' • Harbour district':' • Upper district');
   parent.add(town);
   return {town,lots,site};
  });
 }
 return {place,update(){lights.opacity=Math.max(0,1.12-uniforms.day.value*1.21)}};
}

// Tree cards use orthographic views rendered from the three actual assets.
// A small moving pool replaces the closest cards with the original 3D geometry.
export function makeForests(T,g,scenery,u){
 const card=new T.ShaderMaterial({
  uniforms:{...u,leaves:{value:scenery.trees}},fog:true,side:T.DoubleSide,
  vertexShader:`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  #include <fog_pars_vertex>
  attribute vec4 tree;
  attribute vec2 species;
  varying vec2 uv0;
  varying float tone;
  varying float upper;
  varying float vertical;
  uniform vec3 sun;
  void main(){
   vec3 base=(modelMatrix*vec4(tree.xyz,1.)).xyz;
   vec3 center=base+vec3(0.,tree.w*.50,0.);
   vec3 toCam=cameraPosition-center;
   float dist=length(toCam);
   vec3 look=toCam/max(dist,.01);
   vec3 right=normalize(vec3(look.z+.00001,0.,-look.x));
   upper=smoothstep(.57,.87,look.y);
   vec3 up=normalize(mix(vec3(0.,1.,0.),cross(look,right),upper));
   vec3 world=center+(right*position.x+up*position.y)*tree.w*1.06;
   vec2 atlasUV=vec2(uv.x,uv.y);
   if(species.y>.5)atlasUV.x=1.-atlasUV.x;
   uv0=vec2((species.x+atlasUV.x)/3.,atlasUV.y*.5);
   vertical=uv.y;tone=.62+.58*species.y;
   vec4 mvPosition=viewMatrix*vec4(world,1.);
   gl_Position=projectionMatrix*mvPosition;
   #include <logdepthbuf_vertex>
   #include <fog_vertex>
   #ifdef USE_FOG
    vFogDepth=min(vFogDepth,length(vec3(toCam.xz,toCam.y*.24)));
   #endif
  }`,
  fragmentShader:`
  #include <common>
  #include <logdepthbuf_pars_fragment>
  #include <fog_pars_fragment>
  uniform sampler2D leaves;
  uniform float day,storm;
  varying vec2 uv0;
  varying float upper,tone,vertical;
  void main(){
   #include <logdepthbuf_fragment>
   vec4 tex=mix(texture2D(leaves,uv0),texture2D(leaves,uv0+vec2(0.,.5)),upper);
   if(tex.a<.32)discard;
   vec3 c=tex.rgb*tone*(.091+.83*day)*(1.-storm*.5)*vec3(.81,.98,.99)*mix(.77,1.12,vertical);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <fog_fragment>
  }`});
 const plane=new T.PlaneGeometry(1,1);
 function patch(data){
  const geo=new T.InstancedBufferGeometry();
  geo.setIndex(plane.index.clone());geo.setAttribute('position',plane.attributes.position.clone());
  geo.setAttribute('uv',plane.attributes.uv.clone());
  const buf=new T.InstancedInterleavedBuffer(data,6,1);
  geo.setAttribute('tree',new T.InterleavedBufferAttribute(buf,4,0));
  geo.setAttribute('species',new T.InterleavedBufferAttribute(buf,2,4));
  geo.instanceCount=data.length/6;
  const box=new T.Box3(),v=new T.Vector3();
  for(let i=0;i<data.length;i+=6)box.expandByPoint(v.fromArray(data,i));
  geo.boundingSphere=box.expandByScalar(27).getBoundingSphere(new T.Sphere());
  const mesh=new T.Mesh(geo,card);mesh.name='Woodland';return mesh;
 }
 const full=scenery.woodland.children.map((tree,i)=>{
  const mesh=new T.InstancedMesh(tree.geometry,tree.material,80);mesh.name=tree.name;
  mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.material.map.anisotropy=2;
  g.add(mesh);return mesh;
 });
 const local=[],dummy=new T.Object3D();
 function clearDetail(){
  for(const [attr,j,h] of local){attr.array[j]=h;attr.needsUpdate=true}
  local.length=0;for(const m of full)m.count=0;
 }
 function refine(x,y,z,quality,patches){
  clearDetail();
  const radius=quality==='Low'?72:quality==='Medium'?105:139;
  const best=[];
  for(const obj of patches){
   if(!obj.visible)continue;
   const attr=obj.geometry.attributes.tree.data, data=attr.array;
   const m=obj.matrixWorld.elements,center=obj.geometry.boundingSphere.center;
   const cx=m[0]*center.x+m[8]*center.z+m[12],cz=m[2]*center.x+m[10]*center.z+m[14];
   if(Math.hypot(cx-x,center.y+m[13]-y,cz-z)>obj.geometry.boundingSphere.radius+radius)continue;
   for(let i=0;i<data.length;i+=6){
    const tx=m[0]*data[i]+m[8]*data[i+2]+m[12],tz=m[2]*data[i]+m[10]*data[i+2]+m[14];
    const ty=data[i+1]+m[13],h=data[i+3];
    const d=(tx-x)**2+(ty+h*.45-y)**2+(tz-z)**2;
    if(d<radius*radius)best.push({attr,i,tx,ty,tz,h,d});
   }
  }
  best.sort((a,b)=>a.d-b.d);
  const limits=quality==='Low'?[8,8,2]:quality==='Medium'?[20,20,5]:[38,38,10];
  for(const {attr,i,tx,ty,tz,h} of best){
   const k=attr.array[i+4],seed=attr.array[i+5];
   if(full[k].count>=limits[k])continue;
   local.push([attr,i+3,h]);attr.array[i+3]=0;attr.needsUpdate=true;
   dummy.position.set(tx,ty,tz);dummy.scale.setScalar(h);dummy.rotation.set(0,seed*6.28,0);dummy.updateMatrix();
   for(let n=k;n<=(k===2?3:k);n++){
    const m=full[n];m.setMatrixAt(m.count++,dummy.matrix);m.instanceMatrix.needsUpdate=true;
   }
  }
  for(const mesh of full)mesh.visible=mesh.count>0;
 }
 function district({town,lots}){
  const obj=patch(new Float32Array(lots));town.add(obj);return obj;
 }
 const size=STEP*48,store=new Map();
 function grow(k,i,j){
  const id=k+','+i+','+j;
  if(!store.has(id)){
   const data=treePatch(k,i*size-HALF,j*size-HALF,112,size/112);
   store.set(id,data);
  }
  const source=store.get(id);
  if(!source.length)return null;
  return patch(source.slice());
 }
 return {refine,clearDetail,grow,district,size};
}
