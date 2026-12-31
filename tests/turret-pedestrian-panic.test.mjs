import assert from 'node:assert/strict';
import {createGame,step,fireTank,roadCenter,LANES} from '../dist/engine.mjs';
import {placeDriver,personTouchesVehicle,PERSON_RADIUS,freePedestrian,blocksVehicle} from '../dist/pedestrians.mjs';
import {turretCameraPose,makeTurretProjection} from '../dist/turret-camera.mjs';
import {witnessBlast,updateFear} from '../dist/panic.mjs';
const npc=(id,s,x,opts={})=>({id,s,x,lane:x<0?0:1,v:0,desired:16,width:1.85,length:4.6,height:1.48,kind:'car',profile:'sedan',color:'#aabbcc',temper:1,persona:{label:'急躁',honk:1,exit:1},...opts});
const advance=(g,t,input={brake:true},check=null)=>{for(let i=0;i<t*40;i++){step(g,input,.025);check?.();}};
const make=(vehicle='sedan',live=false)=>{const g=createGame('holiday',vehicle,{liveEvents:live,eventSeed:42});g.phase='running';g.streaming=false;g.player.s=700;g.player.x=LANES[0];g.cars=[];if(live)g.world.nextEvent=Infinity;return g;};
{
 const g=make(),a=npc(1,692,LANES[0]),b=npc(2,686,LANES[0]),c=npc(3,691,LANES[1]);g.cars=[a,b,c];const seen=new Set();
 const verify=()=>{for(const v of g.cars.filter(v=>v.driverOutside)){seen.add(v.id);assert.ok(freePedestrian(g,v.driverX,v.driverS,v),'pedestrian overlap '+v.id);}};
 advance(g,10,{brake:true},verify);assert.ok(seen.size>=1);assert.ok(a.driverOutside);
 // An exposed driver stands outside the physical OBB, including rotated corners.
 assert.ok(!personTouchesVehicle(a.driverX,a.driverS,a));g.player.x=LANES[1];advance(g,10,{brake:true},verify);assert.ok(!a.driverOutside);
}
{
 const g=make(),a=npc(1,692,-3.65,{width:2.7,length:8}),b=npc(2,692,-.9,{width:2.4});g.cars=[a,b];assert.equal(placeDriver(g,a),false,'blocked door must not spawn a pedestrian');
}
{
 const g=make('tank');g.player.s=1000;g.player.x=-2;
 for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5,Math.PI*2-.01])for(const chase of [false,true]){
  g.player.turretAngle=a;const pose=turretCameraPose(g,chase),project=makeTurretProjection(pose,1000,600,550,250);
  const distance=24,wx=roadCenter(g.player.s)+g.player.x+pose.sin*distance,s=g.player.s+pose.cos*distance,x=wx-roadCenter(s);const p=project(x,2.03,s);
  assert.ok(p&&Math.abs(p[0]-500)<.001,'aim must be centered '+a);assert.ok(Math.abs(pose.cx)<5.12,'camera inside wall');
  assert.ok(project.depth(x,s)>0);const otherX=pose.worldX-pose.sin*10,otherS=pose.cs-pose.cos*10;
  assert.equal(project(otherX-roadCenter(otherS),2.03,otherS),null);
  const clip=project.clipWorld([[pose.worldX-pose.cos,pose.cy,pose.cs+pose.sin],[pose.worldX+pose.cos,pose.cy,pose.cs-pose.sin],[wx,pose.cy+1,s]]);
  assert.ok(clip&&clip.points.every(q=>q.every(Number.isFinite)));
 }
 // Projectile bearing and shared camera basis agree.
 g.player.turretAngle=Math.PI/2;assert.ok(fireTank(g));const pose=turretCameraPose(g,false);assert.ok(Math.abs(g.projectiles[0].dx-pose.sin)<1e-9);
}
{
 const g=make('tank',true),target=npc(1,726,LANES[0],{desired:0}),near=npc(2,747,LANES[1],{v:10}),follower=npc(3,702,LANES[1],{v:9}),far=npc(4,900,LANES[1]);g.cars=[target,near,follower,far];assert.ok(fireTank(g));advance(g,.35);
 assert.equal(g.destroyed,1);const wreck=g.cars.find(c=>c.burnt);assert.ok(wreck&&wreck.wrecked&&wreck.damage===100&&wreck.id!==target.id);assert.ok(g.explosions[0].debris.length>=60);assert.ok(g.world.incidents.some(e=>e.type==='blast'));
 assert.ok(near.fear>.42||follower.fear>.42);assert.equal(far.fear||0,0);assert.ok(g.frightened>0);
 advance(g,3);assert.ok(g.cars.includes(wreck));assert.ok(g.explosions.length===0);assert.ok(wreck.fragments.length>0);assert.ok(near.v<near.desired);
}
{
 const g=make('tank'),a=npc(1,740,LANES[0],{fear:1,brake:true}),b=npc(2,729,LANES[0],{fear:0,brake:true});g.cars=[a,b];g.fearActive=true;for(let i=0;i<15;i++)updateFear(g,.2);
 assert.ok(b.fear>.42,'fear spreads via neighboring drivers');assert.ok(g.fearSpread>0);
 g.cars=[b];for(let i=0;i<300;i++)updateFear(g,.2);assert.equal(b.fearState,'calm');
}
console.log('Pedestrian OBB / blocked exits / no intersections; 360° camera projection + cannon alignment; burnt collision body and fear propagation/recovery PASS.');
