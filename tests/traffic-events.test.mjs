import assert from 'node:assert/strict';
import{createGame,step}from'../dist/engine.mjs';
import{startTrafficIncident,trafficLightAt,driverTraits,trafficSummary}from'../dist/traffic-events.mjs';
import{mapModel}from'../dist/map.mjs';
import{getVehicleMesh}from'../dist/vehicle-mesh.mjs';
const make=()=>{const g=createGame('holiday','sedan',{liveEvents:true,eventSeed:42});g.phase='running';g.streaming=false;g.world.nextEvent=Infinity;g.player.s=380;g.player.x=1.75;return g;};
const run=(g,t)=>{for(let i=0;i<t/.04;i++)step(g,{},.04);};
{
 const g=make(),c=g.cars[0],d=g.cars[1];g.cars=[c,d];Object.assign(c,{s:450,lane:0,x:-1.75,v:12});Object.assign(d,{s:451,lane:1,x:1.75,v:12});
 assert.notDeepEqual(driverTraits(c),driverTraits(d));
 const e=startTrafficIncident(g,'conflict',c);assert.ok(e);assert.equal(e.ids.length,2);run(g,25);assert.ok(e.cleared);
}
for(const type of ['ghost','breakdown','tire','brakewave']){
 const g=make(),c=g.cars[0];g.cars=[c];Object.assign(c,{s:450,v:12,lane:0,x:-1.75});const e=startTrafficIncident(g,type,c);assert.ok(e);assert.ok(mapModel(g).incidents.includes(e));run(g,3);
 assert.ok(c.v<8,type);if(type==='tire')assert.ok(c.flatTire&&c.hazard);
 if(type==='breakdown')assert.ok(c.disabled);
 run(g,52);assert.ok(e.cleared,type);assert.equal(c.disabled,false);assert.ok(g.world.stats.resolved);
 if(type==='tire'||type==='breakdown')assert.ok(g.world.stats.dispatched);
}
{
 const g=make();g.cars=[];const e=startTrafficIncident(g,'outage');const s=(e.s+e.endS)/2;assert.equal(trafficLightAt(g,s),1);run(g,2);assert.ok(trafficLightAt(g,s)<.3);assert.equal(trafficLightAt(g,e.endS+10),1);run(g,32);assert.ok(e.cleared);assert.equal(trafficLightAt(g,s),1);
}
{
 const g=make(),cars=g.cars.slice(0,5);g.cars=cars;
 cars.forEach((c,i)=>Object.assign(c,{s:450-i*10.5,x:-1.75,lane:0,v:i?22:5,desired:22,traits:{attention:.1,patience:.5,caution:.4,assertiveness:.9}}));
 startTrafficIncident(g,'brakewave',cars[0]);run(g,3);assert.ok(g.world.stats.crashes>=3);assert.ok(cars[1].damageFront>0);assert.ok(g.crashCount>=3);assert.ok(g.crashAudioEvents.length>=3);assert.ok(g.world.incidents.some(e=>e.type==='crash'&&e.ids.length>=4));
 run(g,10);assert.equal(g.world.stats.dispatched,3);
 const roles=g.cars.filter(c=>c.emergency);assert.equal(new Set(roles.map(c=>c.emergency)).size,3);for(const c of roles){assert.ok(getVehicleMesh(c,true).faces.some(f=>f.mat==='rescueRed'));assert.ok(Number.isFinite(c.s));}
 run(g,30);assert.ok(g.world.stats.arrived>=1);assert.equal(trafficSummary(g).incidents.length,0);assert.ok(g.world.stats.resolved>=2);
}
{
 const g=createGame('holiday','sedan',{liveEvents:true,eventMode:'classic'});g.phase='running';run(g,15);assert.equal(g.world.stats.events,0);
}
console.log('Traffic world: six event types, distinct drivers, physical chain crash, damage/audio, three rescue classes, arrival, clearance, outage, map and classic PASS.');
