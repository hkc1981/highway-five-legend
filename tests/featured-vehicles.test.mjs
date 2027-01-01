import assert from 'node:assert/strict';
import {createGame,VEHICLES,SCENARIOS,step,fireTank} from '../dist/engine.mjs';
import {catalogFor,PASSENGER_MODELS,SMALL_COMMERCIAL_MODELS} from '../dist/catalog.mjs';
import {getVehicleMesh,getTankMesh} from '../dist/vehicle-mesh.mjs';
const expected=['TOYOTA COROLLA CROSS','HONDA CR-V','MERCEDES C-CLASS','BMW 3 SERIES','TESLA MODEL 3','MAZDA MAZDA3 5D','SUZUKI SWIFT'];
assert.deepEqual(PASSENGER_MODELS.map(v=>v.brand+' '+v.model),expected);
const cargo=['SUZUKI CARRY','DAIHATSU DELTA','TOYOTA TOWN ACE VAN'];assert.deepEqual(SMALL_COMMERCIAL_MODELS.map(v=>v.brand+' '+v.model),cargo);
for(const scenario of Object.keys(SCENARIOS)){
 const g=createGame(scenario);
 const tank=g.cars.find(c=>c.kind==='tank'&&c.s>0&&c.s<100);
 assert(tank);assert(tank.desired<=VEHICLES.tank.max);assert(getTankMesh(tank).turret.length>80);
 assert(g.cars.every(c=>!c.brand||[...expected,...cargo].includes(c.brand+' '+c.model)));
 for(let i=0;i<expected.length;i++){const driver=createGame(scenario,'sedan',{brandIndex:i});assert.equal(driver.car.brand+' '+driver.car.model,expected[i]);assert(getVehicleMesh(driver.car,true).precision);}
 for(const [key,brandIndex,expected] of [['minitruck',0,cargo[0]],['minitruck',1,cargo[1]],['van',0,cargo[2]]]){const commercial=createGame(scenario,key,{brandIndex});assert.equal(commercial.car.brand+' '+commercial.car.model,expected);assert.equal(commercial.player.length,commercial.car.length);assert(getVehicleMesh(commercial.car,true).precision);}
 assert(g.cars.some(c=>c.brand==='DAIHATSU'&&c.model==='DELTA'&&c.profile==='minitruck'));
 const war=createGame(scenario,'tank');war.phase='running';assert(fireTank(war));assert.equal(war.shots,1);assert(war.projectiles.length>0);
 assert.equal(createGame(scenario,'bus').car.kind,'bus');
}
assert.equal(catalogFor('passenger').length,7);
assert.equal(createGame('night','swift').car.brand,'SUZUKI'); // legacy Swift id resolves to the currently active model
console.log('Seven model-only player and NPC catalog; three commercial vehicles, retained bus, tank, cannon and legacy id compatibility PASS.');
