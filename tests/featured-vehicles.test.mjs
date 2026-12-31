import assert from 'node:assert/strict';
import {createGame,VEHICLES,SCENARIOS,step,fireTank} from '../dist/engine.mjs';
import {catalogFor} from '../dist/catalog.mjs';
import {getVehicleMesh,getTankMesh} from '../dist/vehicle-mesh.mjs';
for(const scenario of Object.keys(SCENARIOS)){
 const g=createGame(scenario);
 const tank=g.cars.find(c=>c.kind==='tank'&&c.s>0&&c.s<100);
 const swift=g.cars.find(c=>c.brand==='SUZUKI'&&c.model==='SWIFT'&&c.s>0&&c.s<100);
 assert(tank&&swift);assert(tank.desired<=VEHICLES.tank.max);assert.equal(swift.profile,'swift');
 assert(getTankMesh(tank).turret.length>80);
 assert(getVehicleMesh(swift,true).faces.length>getVehicleMesh(swift,false).faces.length*1.3);
 const driver=createGame(scenario,'swift');assert.equal(driver.car.profile,'swift');
 assert.equal(driver.car.model,'SWIFT');assert(driver.car.length<VEHICLES.compact.length);
 const war=createGame(scenario,'tank');war.phase='running';assert(fireTank(war));
 assert.equal(war.shots,1);assert(war.projectiles.length>0);
}
const i=catalogFor('hatch').findIndex(x=>x.model==='SWIFT');
assert(i>=0);assert.equal(createGame('night','compact',{brandIndex:i}).car.profile,'swift');
console.log('Featured tank and Suzuki Swift: player and NPC, distinct mesh, tank cannon, hatch catalog compatibility PASS.');
