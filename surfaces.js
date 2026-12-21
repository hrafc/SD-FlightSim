import {depthAtlas,N,HALF,TYPES} from './islands.js?v=1.11.0';

// Tileable multiscale noise. The first pair holds surface slopes for water,
// the other channels carry independent detail for rocks, weather and foam.
let noiseMap;
export function getNoise(T){
 if(noiseMap)return noiseMap;
 const n=512,field=new Float32Array(n*n),fine=field.slice(),waves=field.slice();
 let seed=53781;
 for(let f=4;f<=256;f*=2){
  const grid=new Float32Array(f*f),mask=f-1;
  for(let i=0;i<grid.length;i++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;grid[i]=seed/2147483648-1;
  }
  const w=Math.pow(4/f,.62),l=Math.pow(f/32,.18);
  for(let j=0;j<n;j++){
   const y=j*f/n,iy=y|0,h=y-iy,v=h*h*(3-2*h),a=iy*f,b=((iy+1)&mask)*f;
   for(let i=0;i<n;i++){
    const x=i*f/n,p=x|0,q=(p+1)&mask,t=x-p,u=t*t*(3-2*t);
    const val=(grid[a+p]*(1-u)+grid[a+q]*u)*(1-v)+(grid[b+p]*(1-u)+grid[b+q]*u)*v;
    const k=j*n+i;field[k]+=val*w;fine[k]+=val*l;waves[k]+=val*w*(f===256?.38:1);
   }
  }
 }
 const data=new Uint8ClampedArray(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,r=(j*n+((i+1)&511)),l=j*n+((i-1)&511);
  data[k*4]=128+530*(waves[r]-waves[l]);
  data[k*4+1]=128+530*(waves[((j+1)&511)*n+i]-waves[((j-1)&511)*n+i]);
  data[k*4+2]=128+111*field[k];data[k*4+3]=128+42*fine[k];
 }
 noiseMap=new T.DataTexture(new Uint8Array(data.buffer),n,n);
 noiseMap.wrapS=noiseMap.wrapT=T.RepeatWrapping;
 noiseMap.magFilter=T.LinearFilter;noiseMap.minFilter=T.LinearMipmapLinearFilter;
 noiseMap.generateMipmaps=true;noiseMap.needsUpdate=true;
 return noiseMap;
}
const common=`
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
varying vec3 worldPos;
uniform float time, day, storm, cloudAmount;
uniform vec3 sun;
uniform sampler2D grain;
float clouds(vec2 p){
 vec2 uv=(p-vec2(time*6.,time*2.))/15400.;
 float n=texture2D(grain,uv).b+.43*texture2D(grain,uv*2.81).b;
 return 1.-cloudAmount*.34*smoothstep(.72,1.04,n);
}
`;
const finish=`
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;
const vertex=`
#include <common>
#include <logdepthbuf_pars_vertex>
#include <fog_pars_vertex>
varying vec3 worldPos;
`;
const project=`
 vec4 mvPosition=viewMatrix*vec4(worldPos,1.);
 gl_Position=projectionMatrix*mvPosition;
 #include <logdepthbuf_vertex>
 #include <fog_vertex>
 #ifdef USE_FOG
  // At high altitude the optical path runs mostly above the haze layer.
  vec3 ray=worldPos-cameraPosition;
  vFogDepth=min(vFogDepth,length(vec3(ray.xz,ray.y*.24)));
 #endif
}`;
export function makeSurfaces(T,scenery){
 const u={...T.UniformsUtils.clone(T.UniformsLib.fog),time:{value:0},sun:{value:new T.Vector3(-.6,.8,-.4).normalize()},
   day:{value:1},storm:{value:0},cloudAmount:{value:1},grain:{value:getNoise(T)}};
 const landMat=new T.ShaderMaterial({fog:true,uniforms:{...u,canopies:{value:scenery.cover},grass:{value:scenery.grass},dirt:{value:scenery.earth}},
  vertexShader:vertex+`
  attribute vec3 cover;
  varying vec3 biome;varying vec2 localPos;
  varying vec3 wn;
  void main(){
   worldPos=(modelMatrix*vec4(position,1.)).xyz;
   localPos=position.xz;biome=cover;
   wn=mat3(modelMatrix)*normal;
  `+project,
  fragmentShader:common+`
  varying vec3 biome;varying vec2 localPos;
  varying vec3 wn;
  uniform sampler2D grass,dirt,canopies;
  void main(){
   #include <logdepthbuf_fragment>
   vec2 p=worldPos.xz;
   vec3 norm=normalize(wn);
   vec3 face=normalize(cross(dFdx(worldPos),dFdy(worldPos)));
   norm=normalize(mix(norm,face,.17));
   float dist=length(cameraPosition-worldPos);
   float h=worldPos.y;
   float cliff=1.-clamp(norm.y,.0,1.);
   vec4 big=texture2D(grain,p/3170.);
   vec4 mid=texture2D(grain,p/648.+big.ba*.076);
   vec4 small=texture2D(grain,p/75.);
   float moist=big.b*.59+mid.b*.38+small.b*.19-.08;
   float closeUp=1.-smoothstep(130.,1160.,dist);
   float forest=clamp(biome.y+.3*(mid.a-.5),0.,1.)*smoothstep(0.,88.,max(abs(localPos.x)-702.,abs(localPos.y)-1425.));
   float gravel=dot(texture2D(dirt,p/8.).rgb,vec3(.95,1.15,.88));
   float blades=dot(texture2D(grass,p/6.2).rgb,vec3(.9,1.05,.96));
   vec3 turf=mix(vec3(.141,.122,.043),vec3(.040,.089,.030),smoothstep(.03,.85,moist));
   turf=mix(turf,vec3(.019,.059,.030),forest*.85);
   turf*=.71+.56*mid.a+closeUp*(blades-.28)*.96;
   // Hedges divide the flat arable patches in the foothills. Wet, wooded,
   // rocky and built-up ground interrupt the fields.
   vec2 fields=mat2(.96,-.28,.28,.96)*localPos+34.*big.ba+7.*mid.bb;
   fields/=vec2(268.,145.);
   fields.x+=floor(fields.y)*.381;
   vec2 id=floor(fields);
   vec2 verge=.5-abs(fract(fields)-.5);
   float farm=texture2D(grain,(id+.5)*.043).b;
   float margin=min(verge.x*2.,verge.y);
   float crop=smoothstep(14.,26.,h)*(1.-smoothstep(66.,145.,h))*
     (1.-smoothstep(.002,.021,cliff))*(1.-smoothstep(.055,.36,forest));
   crop*=smoothstep(630.,813.,max(abs(abs(localPos.x)-2020.),abs(localPos.y+sign(localPos.x)*1160.)));
   crop*=smoothstep(0.,126.,max(abs(localPos.x)-727.,abs(localPos.y)-1455.));
   float hedge=1.-smoothstep(.007,.027,margin);
   float rows=sin(fields.y*461.)*.018*(1.-smoothstep(65.,230.,dist));
   vec3 cultivated=mix(vec3(.051,.098,.029),vec3(.242,.174,.059),farm)*(1.-hedge*.49+rows);
   turf=mix(turf,cultivated,crop*.62);
   float stain=smoothstep(.62,.95,mid.b*.6+big.a*.4)*.35;
   turf=mix(turf,vec3(.155,.113,.065),stain);
   // Broken strata, talus fans and wind-scoured snow follow slope and aspect.
   vec2 rockUV=vec2(dot(p,vec2(.72,.67)),h*1.52+dot(p,vec2(.18,-.21)));
   vec4 seams=texture2D(grain,rockUV/266.+mid.rg*.009);
   vec4 stone=texture2D(grain,rockUV/47.);
   float strata=seams.a*.61+seams.b*.46+stone.a*.38-.225;
   strata+=.061*sin(rockUV.y*.49+seams.b*12.+mid.b*25.+stone.a*2.);
   float weathering=.52*mid.b+.28*seams.b+.20*small.a;
   float hard=smoothstep(.151,.42,cliff+.35*(weathering-.48)+smoothstep(240.,960.,h)*.19);
   vec3 rocks=mix(vec3(.034,.033,.031),vec3(.252,.237,.212),clamp(strata,.01,1.));
   rocks*=.66+.6*small.a+closeUp*(gravel-.74)*.31;
   vec3 base=mix(turf,rocks,hard);
   float snow=smoothstep(791.,1110.,h+345.*(weathering-.49)+110.*norm.z
     -max(0.,cliff-.2)*720.+(big.a-.49)*157.);
   base=mix(base,vec3(.74,.82,.87)*(.78+.36*stone.a),snow);
   float beach=1.-smoothstep(1.,9.+9.*mid.b,h+cliff*28.+3.*(small.a-.5));
   vec3 sand=mix(vec3(.22,.174,.098),vec3(.57,.471,.304),smoothstep(.5,3.8,h+.5*small.a));
   base=mix(base,sand*(.73+.54*small.a),beach);
   // Access road joining the districts to the airfield perimeter.
   float ax=abs(localPos.x);
   float bend=sin(PI*clamp((ax-700.)/694.,0.,1.));
   float lateral=abs(localPos.y+sign(localPos.x)*(1160.+126.*bend*bend));
   // A perimeter road links the two access roads outside the field.
   vec2 box=abs(localPos)-vec2(590.,1330.);
   float ring=abs(length(max(box,vec2(0.)))+min(max(box.x,box.y),0.)-100.);
   lateral=min(ring,ax>=690.&&ax<1516.?lateral:50.);
   float aa=min(fwidth(lateral)*.62+0.07,5.);
   if(lateral<10.){
    float lane=(1.-smoothstep(4.7-aa,4.7+aa,lateral));
    float line=(1.-smoothstep(.05,.17+aa,abs(lateral-4.1)))+
      (1.-smoothstep(.04,.13+aa,lateral))*step(.5,fract(ax/9.));
    base=mix(base,vec3(.071,.069,.061)*(.93+.14*small.a)+.53*line/(1.+8.*aa),lane);
   }
   vec2 bumps=(small.rg-.5)*.24+(stone.rg-.5)*hard*.51+(seams.rg-.5)*hard*.63;
   vec3 normalDetail=normalize(norm+vec3(bumps.x,0.,bumps.y));
   float light=max(0.,dot(normalDetail,sun));
   float ao=clamp(biome.x*1.2+.11,.18,1.13);
   vec3 sunColor=mix(vec3(1.17,.54,.24),vec3(1.0,.95,.83),smoothstep(.0,.51,sun.y));
   vec3 sky=vec3(.33,.45,.61)*(.58+.42*norm.y);
   vec2 islandUV=(localPos/10752.+.5+vec2(mod(biome.z+.01,3.)-.01,floor((biome.z+.01)/3.)))/vec2(3.,2.);
   ao*=texture2D(canopies,islandUV).r*.92+.08;
   vec3 c=base*ao*(sky*(.088+day*.92)+light*sunColor*day*1.12*clouds(p)*(1.-storm*.67));
   c+=vec3(.011,.025,.048)*day*smoothstep(800.,6300.,dist);
  `+finish});
 const seaMat=new T.ShaderMaterial({fog:true,uniforms:{...u,
  coasts:{value:Array.from({length:9},()=>new T.Vector4())},depths:{value:depthAtlas(T)},
  ships:{value:Array.from({length:6},()=>new T.Vector2())},cell:{value:new T.Vector2()}},
  vertexShader:vertex+`
   uniform float time,storm;
   void main(){
    worldPos=(modelMatrix*vec4(position,1.)).xyz;
    vec2 p=worldPos.xz;
    float nearWave=1.-smoothstep(340.,1750.,length(worldPos.xz-cameraPosition.xz));
    float wave=.32*sin(dot(p,vec2(.083,.135))+time*1.26)
              +.20*sin(dot(p,vec2(-.121,.189))+time*1.5)
              +.12*sin(dot(p,vec2(.234,.032))+time*1.68);
    worldPos.y=wave*nearWave*(.65+storm*.9);
  `+project,
  fragmentShader:common+`
  uniform vec4 coasts[9];
  uniform vec2 ships[6],cell;
  uniform sampler2D depths;
  float depthAt(vec2 p){
   vec2 rel=floor(p/15000.+.5)-cell;
   int index=int(clamp((rel.x+1.)*3.+rel.y+1.,0.,8.));
   vec4 island=coasts[index];
   vec2 local=(p-island.xy)*vec2(sign(island.z),island.w);
   float edge=max(abs(local.x),abs(local.y));
   vec2 uv=clamp(local/float(${N*28})+.5,.002,.998);
   uv.y=(uv.y+abs(island.z)-1.)/float(${TYPES});
   float dep=texture2D(depths,uv).r*127.5-12.;
   return mix(dep,120.,max(smoothstep(5170.,${HALF}.0,edge),step(1.5,max(abs(rel.x),abs(rel.y)))));
  }
  void main(){
   #include <logdepthbuf_fragment>
   vec2 p=worldPos.xz;
   vec3 eye=cameraPosition-worldPos;
   float dist=length(eye);
   vec3 v=normalize(eye);
   vec2 wind=vec2(.86,.43)*time;
   vec2 q=mat2(.8,.6,-.6,.8)*p;
   vec4 scale1=texture2D(grain,(q+wind*3.)/485.);
   vec4 scale2=texture2D(grain,(p.yx-wind.yx*1.1)/85.);
   vec4 scale3=texture2D(grain,(q+wind*.47)/16.);
   vec4 swell=texture2D(grain,(p*vec2(.72,1.56)-wind*2.)/168.);
   vec4 broad=texture2D(grain,p/3800.+scale1.ba*.026);
   float depth=depthAt(p);
   float shelves=depth+(scale1.b-.5)*3.1+(scale2.b-.5)*.63;
   float shoal=1.-smoothstep(3.,46.+20.*broad.b,shelves);
   float beach=1.-smoothstep(-2.,8.,shelves);
   float rough=1.+storm*.72;
   vec2 slope=(mat2(.8,-.6,.6,.8)*((scale1.rg-.5)*.36+(scale3.rg-.5)*.27)+(scale2.gr-.5)*.34+(swell.rg-.5)*.33)*rough;
   slope+=vec2(.032,.023)*cos(dot(p,vec2(.083,.135))+time*1.26)*(1.-smoothstep(430.,1700.,dist));
   vec3 n=normalize(vec3(slope.x,1.,slope.y));
   vec3 reflected=reflect(-v,n);
   float fresnel=.026+.89*pow(1.-clamp(dot(n,v),0.,1.),4.6);
   vec3 deep=mix(vec3(.004,.035,.073),vec3(.008,.088,.117),broad.b*.78+scale1.b*.19);
   vec3 water=mix(deep,vec3(.015,.285,.27)*(.78+.38*scale1.b),shoal);
   water=mix(water,vec3(.23,.55,.416),beach);
   vec3 sky=mix(vec3(.35,.485,.65),vec3(.054,.165,.365),sqrt(clamp(reflected.y,0.,1.)));
   float sunView=clamp(dot(reflected,sun),0.,1.);
   float sheen=texture2D(grain,(p+2150.*reflected.xz/max(.13,reflected.y))/15400.).b;
   sky=mix(sky,vec3(.68,.76,.82),cloudAmount*.46*smoothstep(.58,.8,sheen)*smoothstep(.02,.24,reflected.y));
   sky=mix(sky,vec3(.92,.398,.181),pow(1.-abs(sun.y),4.)*.52);
   float glint=pow(sunView,380.)*4.3+pow(sunView,31.)*.33;
   float breakers=sin(shelves*2.44-time*1.61+scale2.b*2.95);
   float wash=(1.-smoothstep(-.5,4.1,shelves))*smoothstep(.24,.93,scale2.a*.8+scale3.b*.24+breakers*.33);
   float whitecaps=smoothstep(.743-storm*.16,.921,scale1.a*.42+scale2.a*.4+scale3.b*.18);
   float foam=whitecaps*.81+wash+.58*(1.-smoothstep(.02,.97,shelves));
   for(int i=0;i<6;i++){
    vec2 r=p-ships[i];
    if(abs(r.x)<185.&&r.y>-164.&&r.y<1140.){
     float line=abs(r.x)-min(27.,max(0.,r.y+155.)*.39)-max(0.,r.y-108.)*.125;
     float f=1.-smoothstep(100.,1120.,r.y);
     float trail=1.-smoothstep(3.,13.+.03*max(0.,r.y),abs(line+scale2.b*9.-4.));
     float churn=(1.-smoothstep(5.,40.,abs(r.x)))*smoothstep(120.,182.,r.y);
     foam+=f*(trail+churn*.84)*(.25+.96*scale2.a);
    }
   }
   float shadow=clouds(p);
   vec3 c=mix(water*(.58+.51*shadow),sky,fresnel);
   c=mix(c,vec3(.74,.86,.87),clamp(foam,0.,1.));
   c*=vec3(.032,.049,.079)+day*(1.-storm*.57);
   c+=mix(vec3(1.,.53,.21),vec3(1.,.9,.75),day)*glint*day*shadow*(1.-storm*.93);
  `+finish});
 // Quadratically spaced vertices keep wave displacement near the pilot while
 // covering the full horizon without a seam between water tiles.
 const geo=new T.PlaneGeometry(2,2,172,172),p=geo.attributes.position;
 const curve=x=>x*(110+64000*x*x*x*x);
 for(let i=0;i<p.count;i++)p.setXYZ(i,curve(p.getX(i)),0,-curve(p.getY(i)));
 const sea=new T.Mesh(geo,seaMat);sea.frustumCulled=false;sea.name='Archipelago water';
 return {sea,seaMat,landMat};
}

// Clouds are projected from the camera through a wind-advected layer. Using a
// continuous field keeps the horizon fixed when the pilot banks or turns.
export function makeSky(T){
 const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,
 uniforms:{sun:{value:new T.Vector3(0,.8,-.4)},day:{value:1},storm:{value:0},
  time:{value:0},cloudAmount:{value:1},grain:{value:getNoise(T)},haze:{value:new T.Color()}},
 vertexShader:`
  varying vec3 v;
  void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
  varying vec3 v;
  uniform vec3 sun,haze;
  uniform float day,storm,time,cloudAmount;
  uniform sampler2D grain;
  float pattern(vec2 uv){
   vec4 big=texture2D(grain,uv);
   vec4 medium=texture2D(grain,uv*2.81+big.b*.047);
   vec4 small=texture2D(grain,uv*7.61+medium.bb*.034);
   return .55*big.b+.28*medium.b+.115*small.b+.055*small.a;
  }
  void main(){
   vec3 d=normalize(v);
   float h=clamp(d.y,0.,1.);
   float sunDot=max(0.,dot(d,sun));
   float twilight=pow(1.-abs(sun.y),4.);
   vec3 horizon=haze;
   vec3 zenith=mix(vec3(.006,.012,.048),vec3(.039,.228,.484),day);
   zenith=mix(zenith,vec3(.19,.254,.306),storm*.89);
   vec3 c=mix(horizon,zenith,1.-exp(-3.45*pow(h,.771)));
   vec3 warmth=mix(vec3(1.,.51,.19),vec3(1.,.87,.67),day);
   float halo=pow(sunDot,10.)*.24+pow(sunDot,256.)*.39;
   c+=warmth*(halo*(.48+.52*day)+smoothstep(.99967,.99989,sunDot)*3.)*(1.-storm*.91);
   c+=vec3(.29,.089,.003)*twilight*pow(sunDot,3.);
   if(cloudAmount>0.&&h>.005){
    vec2 uv=(cameraPosition.xz+d.xz*(2380./(h+.034))-vec2(time*6.,time*2.))/15400.;
    float v1=pattern(uv);
    float threshold=.557-storm*.28;
    float density=smoothstep(threshold-.084,threshold+.081,v1);
    float rim=pattern(uv+sun.xz*.03+vec2(.007,-.021));
    float light=clamp(.65-(v1-rim)*2.6-(v1-.55)*1.6,.02,1.);
    vec3 fill=mix(vec3(.47,.586,.69),vec3(1.,.995,.963),light);
    fill*=mix(vec3(.07,.101,.17),vec3(1.),day);
    fill+=warmth*twilight*light*.49;
    fill=mix(fill,vec3(.167,.222,.28)*(.45+light)*(.21+.79*day),storm*.87);
    fill=mix(horizon,fill,smoothstep(.011,.175,h));
    c=mix(c,fill,density*cloudAmount*smoothstep(.014,.065,h));
   }
   gl_FragColor=vec4(c,1.);
  }`});
 const sky=new T.Mesh(new T.SphereGeometry(60000,32,20),mat);
 sky.frustumCulled=false;sky.renderOrder=-10;return sky;
}
