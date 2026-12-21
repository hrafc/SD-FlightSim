import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../vendor/three.module.js';
import * as ground from '../departures.js';
import * as env from '../world.js';
import * as tvc from '../tvc.js';
import {AIRCRAFT} from '../aircraft.js';
import {AudioEngine} from '../audio.js';

for(const a of env.nearbyAirports(0,0,2)){
 assert.equal(env.groundAt(a.x,a.z+1199).airportId,a.id);
 assert(!env.groundAt(a.x,a.z+1201).runway);
 for(let d=0;d<ground.ROUTE.at(-1).d;d++){
  const p=ground.routeAt(d), x=a.x+p.x,z=a.z+p.z, surface=env.groundAt(x,z);
  assert(surface.taxi||surface.runway,'Route leaves pavement at '+d);
  assert.equal(env.terrainHeight(x,z),a.y);
  if(!surface.runway)assert.equal(surface.airportId,null);
 }
}
for(let t=0;t<1600;t+=5)for(const c of env.fleetPositions(t)){
 assert(env.groundAt(c.x,c.z,c).runway);
 assert.equal(env.groundAt(c.x,c.z,c).carrierId,c.id);
 assert(!env.groundAt(c.x,c.z+163,c).deck);
 assert(!env.groundAt(c.x,c.z-167,c).deck);
 assert(!env.groundAt(c.x-25,c.z-150,c).deck);
 assert(!env.groundAt(c.x+28,c.z+19,c).runway);
 assert(env.terrainHeight(c.x,c.z)<0);
}
const nodes=new Map();
const getElementById=id=>{
 if(!nodes.has(id))nodes.set(id,{classList:{add(){},remove(){},toggle(){}},style:{},
  addEventListener(type,fn){this[type]=fn},showModal(){this.open=true},close(){this.open=false}});
 return nodes.get(id);
};
const handlers=[];
const sandbox=vm.createContext({...env,...ground,...tvc,THREE,AIRCRAFT,AudioEngine,
 assert,structuredClone,console,performance,requestAnimationFrame(){},animateAircraft(){},
 document:{body:getElementById('body'),getElementById,hasFocus(){return true},addEventListener(){},querySelectorAll(){return []}},
 window:{addEventListener(type,f){if(type==='keydown')handlers.push(f)},getSelection(){}},
 localStorage:{getItem(){return null},setItem(){}},handlers});
const source=readFileSync(new URL('../game.js',import.meta.url),'utf8').replace(/^import .*;\s*$/gm,'').replace(/\ninit\(\);\s*$/,'');
vm.runInContext(source+`
 T=THREE;
 cam=new T.PerspectiveCamera(66,1.77,.8,90000);
 scene=new T.Scene();renderer={render(){}};
 world={update:(x,z,t)=>fleetPositions(t),guide:{visible:false}};
 modelFor=()=>new T.Group();audio={init(){},update(){},beep(){},boom(){}};
 particles={};trail={};trailPositions=[];vapor={};
 makeGates=initAI=updateAI=updateTrail=updateEnvironment=updateHUD=notice=()=>{};
 save.owned=AIRCRAFT.map(x=>x.id);
 const tick=()=>loop(previous+50);
 const choose=kind=>{
  setPhase('menu');startFlight('free');
  assert($('departure').open);
  $('departure').click({target:{closest:()=>({dataset:{start:kind}})}});
  assert(!$('departure').open);assert.equal(s.departure,kind);
  assert.equal(phase,'flight');assert.equal(s.speed,0);assert(!s.airborne&&s.gear);
 };
 for(const jet of AIRCRAFT){
  save.selected=jet.id;
  for(const kind of ['airport','carrier']){
   choose(kind);
   const carrier=kind==='carrier',start=s.pos.clone();
   assert.equal(groundAt(s.pos.x,s.pos.z,cp).deck,carrier);
   if(carrier){
    assert(Math.abs(s.pos.z-cp[0].z+jet.len/2-158)<.001);
    const offset=s.pos.clone().sub(new T.Vector3(cp[0].x,0,cp[0].z));
    for(let i=0;i<200;i++)tick();
    assert(Math.abs(s.pos.x-cp[0].x-offset.x)<1e-6);
    assert(Math.abs(s.pos.z-cp[0].z-offset.z)<1e-6);
   }else{
    assert(s.pos.x-jet.len/2>BAY.front&&s.pos.x+jet.len/2<BAY.back);
    assert(jet.span<66&&s.taxiing&&world.guide.visible);
    for(let i=0;i<10;i++)tick();
    assert(s.pos.distanceTo(start)<1e-6);
    assert(cam.position.x<BAY.back&&cam.position.y<RUNWAY.y+17);
    keys.add('ShiftLeft');for(let i=0;i<40;i++)tick();
    keys.add('KeyB');for(let i=0;i<24;i++)tick();
    assert.equal(s.speed,0);keys.clear();
   }
   pause();assert.equal(phase,'paused');
   $('dialog').onclick({target:{closest:()=>({dataset:{action:'restart'}})}});
   assert.equal(s.departure,kind);assert.equal(s.speed,0);
   keys.add('ShiftLeft');
   lastInput=performance.now()-46000;
   const credits=save.coins;
   const rotate=jet.stall*.895*1.10;
   let wait=0;
   for(let i=0;i<2000&&!s.airborne;i++){
    if(s.speed>=rotate&&++wait>=9)mouse.y=.65;
    tick();
    assert.equal(phase,'flight',jet.id+' / '+kind+' crashed at '+s.pos.toArray());
    if(s.taxiing){
     assert(!s.airborne&&s.speed<=16.01);
     const surface=groundAt(s.pos.x,s.pos.z,cp);assert(surface.taxi||surface.runway);
    }
   }
   assert(s.airborne,jet.id+' did not take off at '+s.pos.toArray());
   assert(!world.guide.visible);assert.equal(save.coins,credits+150);
   const remaining=carrier?s.pos.z-cp[0].z+166:s.pos.z+1200;
   if(carrier)assert(remaining>20,'Insufficient bow margin for '+jet.id);
   else assert(s.usedTaxiway&&s.usedExit&&s.routeDistance>780);
   for(let i=0;i<70;i++)tick();
   assert(s.airborne&&phase==='flight'&&s.pos.y>35);
   console.log(jet.id,kind,'takeoff passed with',Math.round(remaining),'m remaining');
  }
 }
 choose('airport');
 for(const f of handlers)f({code:'KeyT',key:'t',preventDefault(){}});
 assert(!s.taxiAssist);
 const h=s.heading;keys.add('ShiftLeft');mouse.x=.5;for(let i=0;i<20;i++)tick();
 assert(s.heading>h&&s.taxiing);
 startFlight('land');assert(s.airborne&&!s.taxiing&&s.gear&&mode.id==='land');
 save.selected='hawk';startFlight('carrier');assert(s.airborne&&!s.taxiing&&mode.id==='carrier');
`,sandbox);
console.log('Taxi geometry, holding, braking, manual steering, deck motion, restarts and mission starts passed.');
