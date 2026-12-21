// Coordinates in metres relative to the runway centre. The regional GLB is
// baked with its long axis pointing north and its maintenance bay facing west.
export const FIELD = {w:60, l:2400, y:18, base:.16};
export const BAY = {front:316, back:428, z:700, halfWidth:36, spawn:353};
export const LINKS = [1180,560,-40,-620,-1180];
const apronLinks = [[290,260],[0,260],[520,260],[700,230],[-420,240],[-740,240]];
const aprons = [[260,397,-20,320],[260,352,455,585],[230,316,640,760],[240,350,-780,-380]];
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const rect=(x,z,[l,r,t,b])=>x>=l&&x<=r&&z>=t&&z<=b;
export function fieldSurface(a,wx,wz){
 const x=wx-a.x,z=wz-a.z;
 if(x < -170 || x>630 || Math.abs(z)>1375)return null;
 const runway=Math.abs(x)<=a.w/2 && Math.abs(z)<=a.l/2;
 const hangar=rect(x,z,[BAY.front,BAY.back,664,736]);
 const apron=hangar||aprons.some(r=>rect(x,z,r));
 const parallel=Math.abs(x-170)<=15&&Math.abs(z)<=1195;
 const exit=x>=0&&x<=185&&LINKS.some(v=>Math.abs(z-v)<=15);
 const link=x>=155&&apronLinks.some(([v,end])=>x<=end&&Math.abs(z-v)<=15);
 const taxi=apron||parallel||exit||link;
 const height=runway ? .4 : apron ? .30 : parallel ? .26 : (exit||link) ? .24 : 0;
 return {y:a.y+FIELD.base+height,runway,deck:false,airportId:runway?a.id:null,
         taxi,parallel,exit,hangar,fieldId:a.id};
}
// Port and starboard edges measured on the Type 004's flight deck, including
// the tapered bow, angled landing area and stern. Use ship-local coordinates.
export const DECK = [
 [-166,-7,17],[-164,-8.3,18.8],[-91,-13.5,23.9],[-88,-13.7,27],
 [-77,-31,38.9],[-73,-37.7,38.9],[-52,-37.7,38.9],[-49,-37.7,42.4],
 [-37,-37.7,42.4],[-34,-36.4,46],[-22,-31.3,46],[-14,-31.3,43.9],
 [51,-31.3,43.9],[55,-33.7,43.9],[67,-33.7,43.9],[73,-31.3,43.9],
 [75,-31.3,46],[92,-31.3,46],[94,-31.3,43.9],[128,-31.3,43.9],
 [129,-29.3,43.9],[133,-21.2,36],[143,-21.2,32.5],[145,-17,27.6],
 [157,-17,27.6],[162,-17,-5.2]
];
export function deckAt(x,z){
 if(z < DECK[0][0] || z>DECK.at(-1)[0] || x < -38 || x>46)return false;
 for(let i=1;i<DECK.length;i++){
  const [b,l1,r1]=DECK[i];if(z>b)continue;
  const [a,l0,r0]=DECK[i-1],t=(z-a)/(b-a);
  return x>=l0+(l1-l0)*t && x<=r0+(r1-r0)*t;
 }
 return false;
}
export const launchLane=jet=>jet.id==='b2'?-5:-2.3;
export function departurePose(kind,jet,base,ship){
 if(kind==='carrier'){
  // Keep the entire fuselage aboard. The port catapult clears the island.
  return {x:ship.x+launchLane(jet),z:ship.z+158-jet.len*.5,
          y:ship.y+jet.gear,heading:0,shipId:ship.id};
 }
 return {x:base.x+BAY.spawn,z:base.z+BAY.z,y:base.y+FIELD.base+.30+jet.gear,heading:Math.PI*1.5};
}

// Follow the existing painted curves from maintenance to A, A1 and the threshold.
// Store distance along the line so guidance is independent of the frame rate.
export const ROUTE=[];
function point(x,z){
 const p=ROUTE.at(-1);
 ROUTE.push({x,z,d:p?p.d+Math.hypot(x-p.x,z-p.z):0});
}
function bend(x,z,start,dir){
 for(let i=1;i<=16;i++){
  const t=(start+dir*i/16)*Math.PI/2;
  point(x+32*Math.cos(t),z+32*Math.sin(t));
 }
}
point(BAY.spawn,700);point(202,700);bend(202,732,-1,-1);
point(170,1148);bend(138,1148,0,1);
point(32,1180);bend(32,1148,1,1);
point(0,1100);
export const turns=[1,18,35].map(i=>[ROUTE[i].d,ROUTE[i+16].d]);
export function routeAt(d){
 for(let i=1;i<ROUTE.length;i++){
  const a=ROUTE[i-1],b=ROUTE[i];if(b.d<d&&i<ROUTE.length-1)continue;
  const u=clamp((d-a.d)/(b.d-a.d),0,1);
  return {x:a.x+u*(b.x-a.x),z:a.z+u*(b.z-a.z),heading:Math.atan2(b.x-a.x,a.z-b.z)};
 }
}
export function nearestRoute(x,z){
 let distance=Infinity,d=0;
 for(let i=1;i<ROUTE.length;i++){
  const a=ROUTE[i-1],b=ROUTE[i],dx=b.x-a.x,dz=b.z-a.z;
  const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
  const gap=Math.hypot(x-a.x-t*dx,z-a.z-t*dz);
  if(gap<distance){distance=gap;d=a.d+t*(b.d-a.d)}
 }
 return {distance,d};
}
export function taxiControl(s,gnd,mx){
 const {x,z}=s.pos;
 const track=nearestRoute(x,z);
 s.routeDistance=track.d;
 if(gnd.parallel)s.usedTaxiway=true;
 if(gnd.exit && x<152 && s.usedTaxiway)s.usedExit=true;
 const aligned=Math.abs(Math.sin(s.heading))<.095;
 if(gnd.runway&&aligned&&s.usedExit&&(!s.taxiAssist||Math.abs(x)<2)){
  s.taxiing=false;s.rollAssist=s.taxiAssist;return null;
 }
 const turning=turns.some(([from,to])=>track.d>from-32&&track.d<to+4);
 const onPavement=gnd.taxi||gnd.runway;
 // The player controls motion. The nosewheel tracks the line with small mouse
 // corrections in assisted mode. T releases steering for alternate taxi routes.
 const aim=routeAt(track.d+14);
 const delta=wrap(Math.atan2(aim.x-x,z-aim.z)-s.heading);
 const steering=s.taxiAssist?clamp(2*Math.sin(clamp(delta,-1.57,1.57))/14+mx*.012,-.082,.082):mx*.072;
 const limit=!onPavement?3.5:turning||track.distance>8?8.5:gnd.hangar?7:16;
 return {yaw:steering*s.speed,limit};
}
export function taxiSpeed(s,limit,dt){
 const target=s.brake||s.fuel<=0?0:limit*Math.min(1,s.throttle*1.4);
 return s.speed+clamp(target-s.speed,-dt*(s.brake?8:3.5),dt*2.9);
}
export function rollYaw(s,gnd,mx){
 if(!gnd.runway)return mx*.058*Math.min(s.speed,10);
 if(!s.rollAssist)return mx*.26*clamp(s.speed/10,0,1);
 const h=gnd.deck?0:Math.cos(s.heading)<0?Math.PI:0;
 const err=gnd.deck?gnd.deckX-s.launchLine:s.pos.x*Math.cos(h);
 const bias=Math.abs(mx)<.08?0:mx*.068;
 return clamp(wrap(h-s.heading+bias-clamp(err*.035,-.16,.16))*2.4,-.31,.31)*clamp(s.speed/6,0,1);
}
export function launchAcceleration(s,jet,stallSpeed){
 if(s.brake||s.fuel<=0||s.throttle<.55)return 0;
 // Arcade launch assist. Ramp in with the last part of the throttle travel.
 const need=(stallSpeed*1.18)**2/(2*175)+2.4;
 return Math.max(0,need-jet.accel)*clamp((s.throttle-.55)/.3,0,1);
}
export function groundObjective(s,jet,gnd,ships){
 const rotate=Math.ceil(jet.stall*(1-s.flaps*.105)*1.10*3.6);
 if(s.taxiing){
  const d=s.routeDistance||0,i=turns.findIndex(([,end])=>d<end);
  let next='Line up on the runway';
  if(i>=0){
   const dist=Math.max(0,Math.round(turns[i][0]-d));
   next=['Left onto A','Right onto A1','Right onto runway'][i]+(dist>0?' · '+dist+' m':'');
  }
  if(!gnd.taxi&&!gnd.runway)next='Return to the taxiway';
  if(!s.taxiAssist&&gnd.runway&&!s.usedExit)next='Use taxiway A and a runway exit';
  else if(!s.taxiAssist&&gnd.runway)next='Line up on the runway';
  return 'TAXI / '+(s.taxiAssist?'ASSIST':'MANUAL')+'   ·   '+next+'\nSHIFT power   ·   B brake   ·   T '+(s.taxiAssist?'manual steering':'assist');
 }
 const deck=gnd.deck?Math.round(s.pos.z-ships[gnd.carrierId].z+166):0;
 return (gnd.deck?'DECK LAUNCH   ·   '+deck+' m remaining':'RUNWAY   ·   Cleared for takeoff')+'\n'+(s.speed*3.6>=rotate?'AIM UP TO LIFT OFF':'SHIFT full power   ·   Aim up at '+rotate+' km/h');
}
export function drawDepartureMap(ctx,w,h,s,ship){
 const deck=!!ship;
 ctx.fillStyle=deck?'#0c2938':'#132d29';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(w/2,h/2+6);
 const scale=deck ? .414 : .255;
 ctx.scale(scale,scale);ctx.translate(deck?-ship.x:-169,deck?-ship.z:-938);
 if(deck){
  ctx.fillStyle='#496372';ctx.strokeStyle='#97b2be';ctx.lineWidth=2;
  ctx.beginPath();for(const [z,l]of DECK)ctx.lineTo(ship.x+l,ship.z+z);
  for(let i=DECK.length-1;i>=0;i--)ctx.lineTo(ship.x+DECK[i][2],ship.z+DECK[i][0]);
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#142a32';ctx.fillRect(ship.x+23,ship.z+2,15,32);
 }else{
  ctx.fillStyle='#48605b';ctx.fillRect(155,590,30,605);ctx.fillRect(0,1165,170,30);
  ctx.fillRect(170,685,65,30);ctx.fillRect(230,640,86,120);ctx.fillRect(316,664,112,72);
  ctx.fillStyle='#6b8586';ctx.fillRect(-30,590,60,610);
  ctx.fillStyle='#b9cac8';for(let z=650;z<=1150;z+=48)ctx.fillRect(-3,z,6,25);
 }
 ctx.strokeStyle='#c8f76a';ctx.lineJoin='round';ctx.lineWidth=2.3/scale;
 ctx.beginPath();
 if(deck){ctx.moveTo(ship.x-2,ship.z+154);ctx.lineTo(ship.x-2,ship.z-163)}
 else{for(const {x,z}of ROUTE)ctx.lineTo(x,z);ctx.lineTo(0,643)}
 ctx.stroke();
 ctx.translate(s.pos.x,s.pos.z);ctx.scale(1/scale,1/scale);ctx.rotate(s.heading);
 ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.closePath();
 ctx.lineWidth=3;ctx.strokeStyle='#10231e';ctx.stroke();ctx.fillStyle='#fff';ctx.fill();
 ctx.restore();ctx.fillStyle='#0a1c24';ctx.fillRect(0,0,w,18);ctx.font='bold 11px monospace';ctx.fillStyle='#dbfbdc';
 ctx.fillText(deck?'CV '+String(ship.id+1).padStart(2,'0'):'TAXI   A → A1',8,15);
 ctx.fillText('N ↑',141,15);
 if(!deck){ctx.fillStyle='#c8f76a';ctx.fillText('A',95,100);ctx.fillText('A1',58,145);ctx.fillText('RWY',14,34)}
}
