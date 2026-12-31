import assert from 'node:assert/strict';
import {BRAND_CATALOG,PASSENGER_MODELS,branded} from '../dist/catalog.mjs';
import {designFor,designKey,vehicleMeshKey,MODEL_DESIGNS} from '../dist/model-designs.mjs';
import {getVehicleMesh,getTankMesh} from '../dist/vehicle-mesh.mjs';
import {meshVertices} from '../dist/webgl-world.mjs';
import {createGame,VEHICLES,step} from '../dist/engine.mjs';
const signatures=new Set(),keys=new Set();
assert.equal(PASSENGER_MODELS.length,6);assert.equal(Object.keys(MODEL_DESIGNS).length,6);
for(let i=0;i<6;i++){
 const g=createGame('holiday','sedan',{brandIndex:i}),v=g.car,d=designFor(v);assert(d);
 assert.equal(v.length,d.length);assert.equal(v.width,d.width);assert.equal(v.height,d.height);assert.equal(v.wheelbase,d.wheelbase);
 assert.equal(g.player.length,v.length);assert.equal(g.player.width,v.width);
 assert(d.body.length>=12&&d.cabin.length>=10&&d.pillars.length>=4);
 const high=getVehicleMesh(v,true),low=getVehicleMesh(v,false),name=designKey(v);
 assert.equal(high.precision,name);assert.equal(low.precision,name);assert.equal(high.axles.length,2);assert(Math.abs(high.axles[1]-high.axles[0]-d.wheelbase)<1e-8);
 assert(high.faces.length>4300&&high.faces.length<7000&&low.faces.length<high.faces.length*.35,name);
 const hv=meshVertices(high.faces),lv=meshVertices(low.faces);assert(hv.length/39>8500&&hv.length/39<14000&&lv.length/39<3100,name);
 assert(hv.every(Number.isFinite)&&lv.every(Number.isFinite),name);
 assert(high.faces.some(f=>f.fascia==='front'&&f.mat==='ledWhite'),name);
 assert(high.faces.some(f=>f.fascia==='rear'&&f.mat==='ledRed'),name);
 for(const f of high.faces)for(const [x,y,z] of f.v){assert(Number.isFinite(x+y+z),name);assert(y>=-.01&&y<=v.height+.16,name);assert(Math.abs(z)<=v.length/2+.1,name);assert(Math.abs(x)<=v.width/2+.21,name);}
 const signature=JSON.stringify(high.faces.map(f=>[f.mat,f.v.map(p=>p.map(n=>Math.round(n*1000)))]));
 assert(!signatures.has(signature),name+' shared geometry');signatures.add(signature);keys.add(vehicleMeshKey(v,true));
 assert.equal(getVehicleMesh(v,true),high);assert.notEqual(vehicleMeshKey(v,true),vehicleMeshKey(v,false));
 g.phase='running';g.cars=[];g.streaming=false;
 for(let k=0;k<180;k++)step(g,{gas:true},1/60);assert(g.player.v>0);
 for(let k=0;k<180;k++)step(g,{reverse:true},1/60);assert(g.player.gear==='R'||g.player.braking);
 console.log(name+' '+Math.round(hv.length/39)+' near / '+Math.round(lv.length/39)+' distant triangles');
}
assert.equal(keys.size,6);
assert.equal(designFor({brand:'TOYOTA',model:'COROLLA CROSS',profile:'taxi'}),designFor(branded('suv',0)));
for(const key of ['bus','tank']){const g=createGame('holiday',key);assert.equal(g.player.length,g.car.length);if(key==='tank')assert(getTankMesh(g.car).turret.length>80);}
console.log('All six individual surfaces, light groups, mesh LOD, cached identity, axle and collision alignment PASS.');
