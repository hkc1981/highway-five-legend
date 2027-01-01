import assert from 'node:assert/strict';
import {createGame,step,result,ROAD,SCENARIOS,VEHICLES,nearestAhead} from '../dist/engine.mjs';
function advance(g,seconds,input={}){for(let i=0;i<seconds*60;i++)step(g,input,1/60);}
let g=createGame();assert.equal(g.phase,'ready');advance(g,1,{gas:true});assert.equal(g.player.s,0);
g.phase='running';advance(g,3,{gas:true});assert(g.player.v>0);assert(g.player.s>0);let v=g.player.v;advance(g,1,{brake:true});assert(g.player.v<v);
g.paused=true;let s=g.player.s;advance(g,1,{gas:true});assert.equal(g.player.s,s);
g=createGame();g.phase='running';g.player.acc=true;advance(g,260);console.log('holiday ACC',result(g));assert(g.finished);assert(g.player.collisions<=2);
for(const scenario of Object.keys(SCENARIOS)){
 for(const vehicle of Object.keys(VEHICLES)){
  g=createGame(scenario,vehicle);g.phase='running';g.player.acc=true;advance(g,280);const r=result(g);assert(g.finished,scenario+' '+vehicle+' incomplete');assert(Number.isFinite(r.score));assert(r.score>=0&&r.score<=1000);assert(r.collisions<=3);console.log(scenario,vehicle,r.grade,r.time,r.collisions);
 }
}
g=createGame();g.phase='running';g.streaming=false;g.cars=[{id:1,x:-1.85,lane:0,s:10,v:0,desired:1,length:4.6,width:1.85,temper:1}];g.player.v=20;advance(g,1,{gas:true});assert(g.player.collisions>=1);assert(g.player.damage>0);assert(g.player.score<1000);
g=createGame();g.phase='running';g.player.s=ROAD.length-1;g.player.v=10;advance(g,1);assert.equal(g.phase,'finished');assert.equal(g.player.s,ROAD.length);
g=createGame();g.phase='running';g.player.v=20;advance(g,1,{right:true});assert(g.player.x> -1.85);
g=createGame();assert(nearestAhead(g).gap>0);
console.log('All engine checks passed.');
for(const vehicle of ['bus','tank']){
 g=createGame('holiday',vehicle);
 assert(g.car.length>VEHICLES.sedan.length);
 assert(g.car.width>VEHICLES.sedan.width);
 assert(g.cars.some(c=>c.kind==='bus'));
 g.streaming=false;g.cars=[{id:1,x:-1.85,lane:0,s:25,v:0,desired:1,length:4.6,width:1.85,temper:1}];
 assert.equal(nearestAhead(g).gap,25-(4.6+g.car.length)/2);
 g.phase='running';g.player.v=12;advance(g,20,{gas:true});assert(g.player.v<=g.car.max);
 g=createGame('night',vehicle);g.phase='running';g.player.v=12;advance(g,7,{right:true});
 assert(g.player.x+g.car.width/2<=ROAD.drivableWidth/2);
}
console.log('New vehicle geometry and model checks passed.');
const {mapModel}=await import('../dist/map.mjs');
g=createGame('holiday','tank');let map=mapModel(g,'near');assert.equal(map.span,600);assert.equal(map.start,0);assert(map.cars.every(c=>c.s>=map.start&&c.s<=map.end));
g.player.s=1500;map=mapModel(g,'near');assert.equal(map.start,1380);assert.equal(map.end,1980);assert(map.samples.every(p=>Number.isFinite(p.x)));
g.player.s=2599;map=mapModel(g,'near');assert.equal(map.end,ROAD.length);assert.equal(mapModel(g,'all').span,ROAD.length);
console.log('Minimap route bounds and traffic selection checks passed.');
const {fireTank}=await import('../dist/engine.mjs');
const target=(id,s,x=-1.85)=>({id,x,lane:x<0?0:1,s,v:0,desired:1,length:4.6,width:1.85,color:'#abc123',temper:1});
let combat=createGame('night','tank');combat.phase='running';combat.streaming=false;combat.cars=[target(1,33),target(2,62),target(3,37,1.85)];
assert(fireTank(combat));assert(!fireTank(combat));advance(combat,.5);assert.equal(combat.destroyed,1);assert(!combat.cars.some(c=>c.id===1));assert(combat.cars.some(c=>c.id===2)&&combat.cars.some(c=>c.id===3));assert(combat.explosions.length>0);advance(combat,.3);assert(fireTank(combat));advance(combat,.7);assert.equal(combat.destroyed,2);
combat.paused=true;assert(!fireTank(combat));combat.paused=false;advance(combat,2);assert.equal(combat.explosions.length,0);assert.equal(result(combat).destroyed,2);
for(const v of ['sedan','suv','compact','bus']){const normal=createGame('night',v);normal.phase='running';assert(!fireTank(normal));advance(normal,1,{fire:true});assert.equal(normal.shots,0);}
console.log('Tank-only projectiles, cooldown, precise hit selection, vehicle removal and effects checks passed.');

// Blocking, independent driver reactions, and lane-rule behavior.
const {LANES,roadCenter,laneBlockCount}=await import('../dist/engine.mjs');
g=createGame('night','sedan');g.phase='running';g.player.s=800;g.player.x=0;g.streaming=false;g.cars=[
 {...target(21,780,LANES[0]),v:9,desired:20},
 {...target(22,775,LANES[1]),v:9,desired:20},
 {...target(23,760,LANES[0]),v:9,desired:20},
 {...target(24,755,LANES[1]),v:9,desired:20}
];
advance(g,22,{brake:true});
assert.equal(laneBlockCount(g),2);assert.equal(g.player.laneViolations,1);
assert(g.cars.every(c=>c.s<g.player.s-(c.length+g.player.length)/2));
assert(g.cars.every(c=>c.v<1.1));assert(g.honks>=2);assert(g.driverEvents>=1);assert(g.cars.some(c=>c.driverOutside));assert(g.waitingBehind>=2);
const lane1=g.cars.find(c=>c.id===22).s;g.player.x=LANES[0];advance(g,10,{brake:true});assert(g.cars.find(c=>c.id===22).s>lane1+15);assert(!g.cars.find(c=>c.id===22).driverOutside);
assert.equal(laneBlockCount(g),1);
console.log('Dual-lane blockade, queued cars, honk and driver exit/resume verified.');
// A side intrusion is rejected rather than passing through the adjacent vehicle.
g=createGame('night','sedan');g.phase='running';g.player.s=700;g.player.x=-.18;g.player.v=1.8;
g.streaming=false;g.cars=[{...target(51,700,LANES[1]),desired:.01,v:0}];advance(g,1,{right:true,gas:true});assert(g.player.x<.15);assert(g.player.collisions>=1);
console.log('Side impact and non-penetrating lateral movement verified.');
// World-space projectile remains on one straight line through curved road coordinates.
g=createGame('night','tank');g.phase='running';g.player.s=700;g.player.x=LANES[0];g.streaming=false;g.cars=[];
assert(fireTank(g));const initial={...g.projectiles[0]};advance(g,.2);const moved=g.projectiles[0];assert(moved);assert(Math.abs(moved.worldX-(initial.worldX+initial.heading*(moved.s-initial.s)))<1e-8);
g=createGame('night','tank');g.phase='running';g.player.s=700;g.player.x=LANES[0];g.streaming=false;g.cars=[target(9,740,LANES[1])];fireTank(g);advance(g,.7);assert.equal(g.destroyed,0);
g=createGame('night','tank');g.phase='running';g.player.s=700;g.player.x=LANES[0];g.streaming=false;g.cars=[target(8,730,LANES[0])];fireTank(g);advance(g,.25);assert.equal(g.destroyed,1);assert(g.explosions[0].debris.length>=20);assert(g.explosions[0].debris.every(d=>Number.isFinite(d.y)));
console.log('Straight projectile, no homing, independent debris particles verified.');

const {switchGear,nearestBehind,TRAFFIC_MODELS}=await import('../dist/engine.mjs');
g=createGame('night');g.phase='running';g.streaming=false;g.cars=[];g.player.s=30;g.player.acc=true;assert(switchGear(g));assert.equal(g.player.gear,'R');assert.equal(g.player.acc,false);advance(g,3,{gas:true});assert(g.player.s<25&&g.player.v<=4.2&&g.player.reverseDistance>5);assert(!switchGear(g));advance(g,1.5,{brake:true});assert(g.player.v<.45);assert(switchGear(g));assert.equal(g.player.gear,'D');advance(g,4,{gas:true});assert(g.player.s>25);
g=createGame('night');g.phase='running';g.player.s=700;g.player.x=LANES[0];g.streaming=false;g.cars=[{...target(51,690,LANES[0]),desired:.01,v:0}];assert(switchGear(g));assert(nearestBehind(g).gap>0);advance(g,5,{gas:true});assert(g.player.s>=g.cars[0].s+(g.cars[0].length+g.player.length)/2);assert(g.player.collisions>0);assert(g.player.v<.7);assert(g.honks>=1);
g=createGame('night');g.phase='running';g.streaming=false;g.cars=[];assert(switchGear(g));advance(g,40,{gas:true});assert.equal(g.player.s,ROAD.reverseBoundary);assert.equal(g.player.v,0);assert(mapModel(g,'near').start<=g.player.s);
const diversity=createGame('holiday');assert(new Set(diversity.cars.map(c=>c.profile)).size>=6);assert(new Set(diversity.cars.map(c=>c.driverStyle)).size===8);assert(TRAFFIC_MODELS.length===14);
console.log('Reverse gear, stopped-only shift, rear collision, road boundary, minimap and traffic diversity verified.');
const {BRAND_CATALOG,COLORS,branded}=await import('../dist/catalog.mjs');
const {getVehicleMesh}=await import('../dist/vehicle-mesh.mjs');
const brandedGame=createGame('night','sedan',{brandIndex:4,colorIndex:6});assert.equal(brandedGame.car.brand,'TESLA');assert.equal(brandedGame.car.model,'MODEL 3');assert.equal(brandedGame.car.color,COLORS[6][1]);
assert.equal(new Set(diversity.cars.filter(c=>c.brand).map(c=>c.brand)).size,8);assert.equal(new Set(diversity.cars.filter(c=>c.brand).map(c=>c.model)).size,10);assert(new Set(diversity.cars.map(c=>c.color)).size>=9);
for(const model of TRAFFIC_MODELS){
 const item=model.kind==='car'&&model.brand?model:{...model,...branded(model.profile,2)},hi=getVehicleMesh(item,true),lo=getVehicleMesh(item,false);assert(hi.faces.length>lo.faces.length*1.3);assert(hi.faces.every(f=>f.v.every(p=>p.every(Number.isFinite))));assert.equal(hi,getVehicleMesh(item,true));
}
console.log('Real-world brand/model catalog, color selection, detailed geometry, LOD and cache verified.');

// Sustained traffic and genuinely moving drivers; rotation is not tied to steering.
g=createGame('holiday');g.phase='running';g.player.s=450;g.player.x=LANES[0];const initialId=g.nextTrafficId;
advance(g,120,{brake:true});assert(g.streamedCount>15);assert(g.cars.some(c=>c.id>=initialId&&c.s<g.player.s));assert(g.cars.length<300);
g=createGame('night');g.phase='running';g.streaming=false;g.player.s=700;g.player.x=LANES[0];g.cars=[{...target(21,692,LANES[0]),v:0,desired:15,persona:{honk:1,exit:1}}];
advance(g,5,{brake:true});const driver=g.cars[0];assert(driver.driverOutside);let walked=0;for(let i=0;i<120;i++){const pos=[driver.driverX,driver.driverS];step(g,{brake:true},1/60);assert(driver.driverOutside);walked+=Math.hypot(driver.driverX-pos[0],driver.driverS-pos[1]);}assert(walked>.3,'driver must move during gesture even when returning toward starting point');
g.player.x=LANES[1];advance(g,8,{brake:true});assert(!driver.driverOutside);assert(driver.s>690);
g=createGame('night','tank');g.phase='running';g.streaming=false;g.cars=[];const x=g.player.x;advance(g,2,{turretRight:true,brake:true});assert(g.player.turretAngle>3&&g.player.turretAngle<3.2);assert.equal(g.player.x,x);advance(g,3,{turretRight:true,brake:true});assert(g.player.turretAngle>1&&g.player.turretAngle<2);
g=createGame('night','tank');g.phase='running';g.streaming=false;g.player.s=700;g.player.turretAngle=Math.PI;g.cars=[target(101,674,LANES[0])];assert(fireTank(g));assert(g.projectiles[0].ds<0);advance(g,.3);assert.equal(g.destroyed,1);
console.log('Continuous traffic, walking & returning drivers, independent full-circle turret and reverse direction projectiles verified.');
const {getTankMesh}=await import('../dist/vehicle-mesh.mjs');
const tankMesh=getTankMesh(VEHICLES.tank);assert(tankMesh.faces.length>450&&tankMesh.turret.length>80);assert.equal(tankMesh.reference,'M1A2T');assert(tankMesh.faces.some(f=>f.mat==='camoGreen')&&tankMesh.turret.some(f=>f.mat==='camoBrown'));assert(getTankMesh(VEHICLES.tank,false).faces.length<tankMesh.faces.length);assert([...tankMesh.faces,...tankMesh.turret].every(f=>f.v.every(p=>p.every(Number.isFinite))));console.log('Articulated tank mesh and finite geometry verified.');

// Heading-driven movement, sidewalk access, and impact-dependent visible damage.
g=createGame('night');g.phase='running';g.streaming=false;g.cars=[];g.player.s=700;g.player.v=10;const sx=g.player.x;advance(g,1,{right:true,gas:true});assert(g.player.yaw>0);assert(g.player.x>sx);assert(g.player.s>700);advance(g,5,{right:true,gas:true});assert(g.player.onSidewalk);assert(g.player.groundY>.05);assert(Math.abs(g.player.x)+g.player.width/2<=ROAD.drivableWidth/2);
g=createGame('night','tank');g.phase='running';g.streaming=false;g.player.s=700;g.player.v=28;g.car.max=32;g.cars=[{...target(101,710,LANES[0]+.4),v:0,desired:.01}];advance(g,.4,{gas:true});assert(g.player.damage>10);assert(g.cars[0].damage>10);assert(g.cars[0].crash||g.cars[0].wrecked);assert(g.collisionEffects.length>0);
console.log('Steering heading, raised shoulder access, vehicle deformation and momentum-based collision effects verified.');
g=createGame('night','sedan');g.phase='running';g.streaming=false;g.player.s=700;g.player.v=32;g.cars=[{...target(111,708,LANES[0]+.3),v:0,desired:.01}];advance(g,.25,{gas:true});const wreck=g.cars[0];assert(wreck.crash?.rolling);assert(wreck.crash?.airborne);const wx=wreck.x;advance(g,.4,{brake:true});assert(Math.abs(wreck.x-wx)>.05);assert(wreck.airY>0);assert(Math.abs(wreck.roll)>.1);advance(g,3,{brake:true});assert(wreck.wrecked);assert(Math.abs(wreck.roll)>=Math.PI/2);console.log('High speed impact produces airborne rollover and persistent wreck.');

// Real vehicle contact has a separate audio event from the artillery destruction count.
const {collisionAudioCue}=await import('../dist/collision-audio.mjs');
assert.equal(collisionAudioCue({kind:'body',speed:2,x:0,s:1},{x:0,s:0}).sample,'crash-light');
assert.equal(collisionAudioCue({kind:'body',speed:23,x:0,s:1},{x:0,s:0}).sample,'crash-heavy');
assert.equal(collisionAudioCue({kind:'side',speed:5,x:2,s:0},{x:0,s:0}).sample,'crash-scrape');
assert.equal(collisionAudioCue({kind:'wall',speed:20,x:2,s:0},{x:0,s:0}).sample,'crash-scrape');
assert(collisionAudioCue({kind:'side',speed:22,x:2,s:0},{x:0,s:0}).secondaryScrape);
assert(collisionAudioCue({kind:'body',speed:18,x:0,s:60},{x:0,s:0}).vol<collisionAudioCue({kind:'body',speed:18,x:0,s:1},{x:0,s:0}).vol);
assert(collisionAudioCue({kind:'side',speed:5,x:2,s:1},{x:0,s:0}).pan>0);
g=createGame('night','sedan');g.phase='running';g.streaming=false;g.player.s=700;g.player.v=3;g.cars=[{...target(201,704.2,LANES[0]),v:0,desired:.01}];advance(g,.5,{gas:true});assert(g.crashAudioEvents.length>0);assert.equal(g.crashAudioEvents[0].kind,'body');assert(g.crashAudioEvents[0].speed<13);assert.equal(g.destroyed,0);
g=createGame('night','tank');g.phase='running';g.streaming=false;g.cars=[target(202,24,LANES[0])];assert(fireTank(g));advance(g,1);assert.equal(g.destroyed,1);assert.equal(g.crashAudioEvents.length,0);
console.log('Independent impact audio classification, distance/pan, collision events and cannon separation verified.');
