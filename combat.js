// Endless fictional arcade dogfighting. All values are game balance, not weapon specifications.
export const combatAllowed = a => !!a && !['concorde','sr71'].includes(a.id);
export const WEAPONS = Object.freeze({Digit1:'missile',Digit2:'gun',Digit3:'flare'});
export const COOLDOWN = Object.freeze({missile:.65,gun:.13,flare:1.0});
export const chooseContact = (contacts,x,y,radius=76) => contacts.filter(p=>p.visible && Math.hypot(p.x-x,p.y-y)<=radius).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]?.enemy || null;
export const clampHP = n => Math.max(0,Math.min(100,n));
export class ArcadeCombat {
 constructor({T,scene,aircraft,makeModel,animate,ground,notice,reward,audio,hud,carry={}}){
  Object.assign(this,{T,scene,aircraft,makeModel,animate,ground,notice,reward,audio,hud});
  this.weapon='missile';this.hp=100;this.kills=carry.kills||0;this.losses=carry.losses||0;this.clock=0;this.cool=0;this.lock=null;this.candidate=null;this.lockTime=0;this.held=false;this.flareTime=0;this.attackTime=6;this.shots=[];this.effects=[];this.enemies=[];this.anchor=null;this.generation=0;
  this.group=new T.Group();scene.add(this.group);
  this.fxGeo=new T.SphereGeometry(1,8,6);
  this.fxMats={missile:new T.MeshBasicMaterial({color:0xffe6a3,toneMapped:false}),gun:new T.MeshBasicMaterial({color:0xfff9d1,toneMapped:false}),incoming:new T.MeshBasicMaterial({color:0xff5947,toneMapped:false}),flare:new T.MeshBasicMaterial({color:0xffbf55,toneMapped:false}),burst:new T.MeshBasicMaterial({color:0xff893d,transparent:true,opacity:.65,depthWrite:false,toneMapped:false})};
  this.hud.root.hidden=false;this.hud.targets.replaceChildren();
  const types=aircraft.filter(a=>combatAllowed(a)&&a.id!=='b2');
  for(let i=0;i<4;i++){
   const type=types[(i+1+this.kills)%types.length],model=makeModel(type);
   animate(model,type,{gear:false,flaps:0,speed:160,throttle:.34},0);
   model.traverse(o=>{if(o.isMesh)o.castShadow=false});this.group.add(model);
   const tag=document.createElement('div');tag.className='combat-contact';const text=document.createElement('span');tag.append(text);this.hud.targets.append(tag);
   this.enemies.push({type,model,tag,text,position:new T.Vector3(),hp:100,alive:true,delay:0,slot:i,angle:0,serial:++this.generation,initialized:false});
  }
  this.paint();
 }
 select(code){if(!WEAPONS[code])return false;this.weapon=WEAPONS[code];this.held=false;this.paint();return true;}
 release(){this.held=false;}
 snapshot(){return {kills:this.kills,losses:this.losses+1};}
 particle(kind,position,size){const m=new this.T.Mesh(this.fxGeo,this.fxMats[kind]);m.position.copy(position);m.scale.setScalar(size);this.group.add(m);return m;}
 flash(position,size=7){if(this.effects.length>120)return;const m=this.particle('burst',position,size);this.effects.push({m,t:0,life:.45,size});}
 spawnEffect(kind,position,vel,life,size){if(this.effects.length>120)return;const m=this.particle(kind,position,size);this.effects.push({m,t:0,life,vel,size});}
 fire(s){
  if(this.cool>0||this.hp<=0)return false;
  if(this.weapon==='flare'){
   this.cool=COOLDOWN.flare;this.flareTime=3.0;
   // Countermeasure is a simple arcade shield against red missile tokens.
   for(const shot of this.shots)if(shot.kind==='incoming'&&shot.missile)shot.decoy=true;
   for(let i=0;i<10;i++){const vel=new this.T.Vector3((i%2?1:-1)*(12+i*2),-7+(i%3)*3,18+i*2).applyQuaternion(s.attitude);this.spawnEffect('flare',s.pos.clone().addScaledVector(vel,.1),vel,2.1,1.1);}
   this.notice('FLARES RELEASED');this.audio.beep(520,.15,'triangle');return true;
  }
  if(!this.lock?.alive||this.lockTime<.28){this.cool=.24;this.notice('AIM AT A RED CONTACT TO LOCK');return false;}
  if(this.shots.length>=40)return false;
  const kind=this.weapon,target=this.lock,start=s.pos.clone().add(new this.T.Vector3(0,0,-6).applyQuaternion(s.attitude));
  this.cool=COOLDOWN[kind];const m=this.particle(kind,start,kind==='gun'?1.1:2.4);const trail=this.particle(kind,start,1);
  // Visual tokens interpolate along a stylized path; hit resolution is intentionally arcade-only.
  this.shots.push({kind,target,serial:target.serial,start,m,trail,t:0,duration:kind==='gun'?.22:.85,damage:kind==='gun'?20:100});
  this.audio.beep(kind==='gun'?175:360,kind==='gun'?.07:.23,kind==='gun'?'square':'sawtooth',.07);return true;
 }
 updateEnemies(dt,s){
  const T=this.T;if(!this.anchor)this.anchor=s.pos.clone();const center=s.pos.clone().add(new T.Vector3(Math.sin(s.heading),0,-Math.cos(s.heading)).multiplyScalar(Math.min(450,s.speed*.7)));this.anchor.lerp(center,1-Math.exp(-dt*.85));
  for(const e of this.enemies){
   if(!e.alive){e.delay-=dt;if(e.delay>0)continue;e.alive=true;e.hp=100;e.serial=++this.generation;e.initialized=false;e.model.visible=true;}
   e.angle+=dt*(.20+.025*e.slot);
   // Nearby drifting airshow-style loops keep arcade encounters on screen at all player speeds.
   const theta=e.angle+e.slot*.91-.9,dist=620+e.slot*150;
   const desired=new T.Vector3(Math.sin(theta)*dist,Math.sin(theta*1.6)*100+40+e.slot*25,-Math.cos(theta)*dist).add(this.anchor);
   desired.y=Math.max(this.ground(desired.x,desired.z)+180,desired.y);
   const old=e.position.clone();if(!e.initialized||e.position.distanceTo(s.pos)>3500){
    const angle=s.heading+(e.slot-1.5)*.24;e.angle=angle-e.slot*.91+.9;
    e.position.set(s.pos.x+Math.sin(angle)*dist,s.pos.y+(e.slot-1.5)*35,s.pos.z-Math.cos(angle)*dist);e.position.y=Math.max(this.ground(e.position.x,e.position.z)+180,e.position.y);e.initialized=true;e.model.rotation.set(0,-angle,0);
   }else{e.position.lerp(desired,1-Math.exp(-dt*1.25));const diff=e.position.clone().sub(old);if(diff.lengthSq()>.001)e.model.rotation.set(Math.atan2(diff.y,Math.hypot(diff.x,diff.z)), -Math.atan2(diff.x,-diff.z),-.22);}
   e.model.position.copy(e.position);
  }
 }
 project(cam,mouse,w,h,dt){
  const T=this.T;cam.updateMatrixWorld();const forward=cam.getWorldDirection(new T.Vector3());const contacts=[];
  const ax=(.5+mouse.x*.37)*w,ay=(.5-mouse.y*.37)*h;
  for(const e of this.enemies){const p=e.position.clone().project(cam);const x=(p.x*.5+.5)*w,y=(.5-p.y*.5)*h;const visible=e.alive&&e.position.clone().sub(cam.position).dot(forward)>0&&p.z>=-1&&p.z<=1&&x>25&&x<w-25&&y>35&&y<h-35;contacts.push({enemy:e,x,y,visible});}
  const prior=this.candidate,contact=chooseContact(contacts,ax,ay);this.candidate=contact;
  this.lockTime=contact?(prior===contact?Math.min(1,this.lockTime+dt):0):0;
  const lockedBefore=this.lock;this.lock=contact&&this.lockTime>=.28?contact:null;if(this.lock&&lockedBefore!==this.lock)this.audio.beep(950,.08,'sine',.045);
  for(const p of contacts){const e=p.enemy;e.tag.hidden=!p.visible;if(!p.visible)continue;e.tag.style.left=p.x+'px';e.tag.style.top=p.y+'px';e.tag.classList.toggle('locked',this.lock===e);e.tag.classList.toggle('acquiring',this.candidate===e);e.text.textContent=`${e.type.short.toUpperCase()} · ${e.hp}%${this.lock===e?' · LOCKED':''}`;}
 }
 hitEnemy(e,damage){if(!e.alive)return;e.hp=clampHP(e.hp-damage);this.flash(e.position,e.hp?3:12);if(e.hp)return;e.alive=false;e.model.visible=false;e.tag.hidden=true;e.delay=1.6;this.kills++;if(this.lock===e)this.lock=null;if(this.candidate===e){this.candidate=null;this.lockTime=0;}this.audio.boom();this.reward(350,'Arcade victory');}
 hostileShot(s){const e=this.enemies.filter(e=>e.alive).sort((a,b)=>a.position.distanceTo(s.pos)-b.position.distanceTo(s.pos))[0];if(!e)return;const missile=this.kills%3!==2||Math.random()>.45,start=e.position.clone(),m=this.particle('incoming',start,missile?3.5:1.6),trail=this.particle('incoming',start,1);this.shots.push({kind:'incoming',missile,start,m,trail,t:0,duration:missile?2.8:1.7,damage:missile?25:9,decoy:missile&&this.flareTime>0});this.audio.beep(780,.22,'square',.07);}
 update(dt,s,cam,mouse,w,h){
  this.clock+=dt;this.cool=Math.max(0,this.cool-dt);this.flareTime=Math.max(0,this.flareTime-dt);
  this.updateEnemies(dt,s);this.project(cam,mouse,w,h,dt);
  if(this.held&&this.weapon==='gun'&&this.lock)this.fire(s);
  this.attackTime-=dt;if(this.attackTime<=0&&s.airborne){this.hostileShot(s);this.attackTime=4.5+Math.random()*2;}
  for(let i=this.shots.length-1;i>=0;i--){const q=this.shots[i];q.t+=dt;const fraction=Math.min(1,q.t/q.duration);let end;if(q.kind==='incoming'){end=s.pos.clone();if(q.decoy)end.add(new this.T.Vector3(55,-55,65));}else end=q.target.position;
   q.m.position.copy(q.start).lerp(end,fraction);q.m.scale.setScalar(q.kind==='gun'?1.4:2.3);const back=q.start.clone().lerp(end,Math.max(0,fraction-(q.kind==='gun'?.16:.06)));const axis=q.m.position.clone().sub(back),length=axis.length();q.trail.position.copy(back).lerp(q.m.position,.5);q.trail.scale.set(q.kind==='gun'?.7:1.1,q.kind==='gun'?.7:1.1,Math.max(.1,length/2));if(length>.001)q.trail.quaternion.setFromUnitVectors(new this.T.Vector3(0,0,1),axis.normalize());if(fraction<1)continue;
   this.group.remove(q.m,q.trail);this.shots.splice(i,1);
   if(q.kind==='incoming'){if(q.decoy){this.flash(q.m.position,4);this.notice('INCOMING MISSILE DECOYED');}else{this.hp=clampHP(this.hp-q.damage);this.flash(s.pos,3);this.audio.boom();this.notice(`AIRFRAME HIT · ${this.hp}% INTEGRITY`);}}else if(q.target.alive&&q.target.serial===q.serial)this.hitEnemy(q.target,q.damage);
  }
  for(let i=this.effects.length-1;i>=0;i--){const e=this.effects[i];e.t+=dt;if(e.t>=e.life){this.group.remove(e.m);this.effects.splice(i,1);continue;}if(e.vel){e.m.position.addScaledVector(e.vel,dt);e.vel.y-=dt*5;e.m.scale.setScalar(e.size*(1-e.t/e.life*.8));}else e.m.scale.setScalar(e.size*(1+e.t*5));}
  this.paint();return this.hp>0;
 }
 paint(){const incoming=this.shots.some(x=>x.kind==='incoming'&&!x.decoy);this.hud.status.textContent=`INTEGRITY ${this.hp}%  ·  KILLS ${this.kills}  ·  LOSSES ${this.losses}`;this.hud.hp.style.width=this.hp+'%';this.hud.alert.textContent=incoming?'INCOMING FIRE · 3 + LMB FOR FLARES':this.flareTime>0?'COUNTERMEASURES ACTIVE':this.lock?'TARGET LOCKED':this.candidate?'ACQUIRING TARGET…':'PLACE AIM CURSOR ON A RED CONTACT';this.hud.alert.classList.toggle('danger',incoming);this.hud.root.dataset.lock=this.lock?'yes':'no';for(const el of this.hud.weapons)el.classList.toggle('active',el.dataset.weapon===this.weapon);}
 dispose(){this.group.parent?.remove(this.group);for(const e of this.enemies){e.model.traverse(o=>{if(o.isMesh)o.material.dispose()});for(const d of e.model.userData.deform||[])d.mesh.geometry.dispose();for(const f of e.model.userData.flames||[])f.traverse(o=>{if(o.isMesh)o.geometry.dispose()});}this.fxGeo.dispose();for(const m of Object.values(this.fxMats))m.dispose();this.hud.root.hidden=true;this.hud.targets.replaceChildren();this.release();}
}
