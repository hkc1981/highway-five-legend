import assert from 'node:assert/strict';
import {createGame,VEHICLES,SCENARIOS,step,fireTank} from '../dist/engine.mjs';
import {catalogFor,PASSENGER_MODELS} from '../dist/catalog.mjs';
import {getVehicleMesh,getTankMesh} from '../dist/vehicle-mesh.mjs';
const expected=['TOYOTA COROLLA CROSS','HONDA CR-V','MERCEDES GLC','BMW X1','TESLA MODEL Y','MAZDA CX-5'];
assert.deepEqual(PASSENGER_MODELS.map(v=>v.brand+' '+v.model),expected);
for(const scenario of Object.keys(SCENARIOS)){
 const g=createGame(scenario);
 const tank=g.cars.find(c=>c.kind==='tank'&&c.s>0&&c.s<100);
 assert(tank);assert(tank.desired<=VEHICLES.tank.max);assert(getTankMesh(tank).turret.length>80);
 assert(g.cars.every(c=>!c.brand||expected.includes(c.brand+' '+c.model)));
 for(let i=0;i<6;i++){const driver=createGame(scenario,'sedan',{brandIndex:i});assert.equal(driver.car.brand+' '+driver.car.model,expected[i]);assert(getVehicleMesh(driver.car,true).precision);}
 const war=createGame(scenario,'tank');war.phase='running';assert(fireTank(war));assert.equal(war.shots,1);assert(war.projectiles.length>0);
 assert.equal(createGame(scenario,'bus').car.kind,'bus');
}
assert.equal(catalogFor('suv').length,6);
assert.equal(createGame('night','swift').car.brand,'TOYOTA'); // legacy id cannot resurrect removed Suzuki
console.log('Six model-only player and NPC catalog; retained bus, tank, cannon and legacy id compatibility PASS.');
