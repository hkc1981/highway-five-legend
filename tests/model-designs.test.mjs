import assert from 'node:assert/strict';
import {BRAND_CATALOG,branded} from '../dist/catalog.mjs';
import {designFor,designKey,vehicleMeshKey,MODEL_DESIGNS} from '../dist/model-designs.mjs';
import {getVehicleMesh,getTankMesh} from '../dist/vehicle-mesh.mjs';
import {createGame,VEHICLES} from '../dist/engine.mjs';
const designs=new Map(),signatures=new Set();
for(const [profile,list] of Object.entries(BRAND_CATALOG))for(let i=0;i<list.length;i++){
 const d=branded(profile,i),v={kind:profile==='tank'?'tank':profile==='coach'?'bus':['delivery','truck'].includes(profile)?'truck':'car',profile,...d};
 if(profile==='tank'){assert.equal(designFor(v),null);continue;}
 const design=designFor(v);assert(design,designKey(v));
 assert.equal(v.length,design.length);assert.equal(v.width,design.width);assert.equal(v.height,design.height);assert.equal(v.wheelbase,design.wheelbase);
 assert(design.wheelbase<v.length&&design.wheelbase>v.length*.35);
 const mesh=getVehicleMesh(v,true),low=getVehicleMesh(v,false);
 assert(mesh.faces.length<4000&&low.faces.length<mesh.faces.length,designKey(v));
 assert(mesh.faces.every(f=>f.n.every(Number.isFinite)&&f.v.every(p=>p.every(Number.isFinite))),designKey(v));
 if(profile!=='taxi'&&!designs.has(designKey(v))){
   const sig=JSON.stringify(mesh.faces.map(f=>[f.mat,f.v.map(p=>p.map(n=>Math.round(n*1000)))]));
   assert(!signatures.has(sig),designKey(v)+' shared geometry');signatures.add(sig);designs.set(designKey(v),vehicleMeshKey(v,true));
 }
 assert.equal(getVehicleMesh(v,true),mesh);assert.notEqual(vehicleMeshKey(v,true),vehicleMeshKey(v,false));
}
assert.equal(designs.size,Object.keys(MODEL_DESIGNS).length);
assert.equal(designFor({brand:'TOYOTA',model:'COROLLA CROSS',profile:'taxi'}).profile,'suv');
assert.notEqual(designKey({brand:'MAZDA',model:'MAZDA3',profile:'sedan'}),designKey({brand:'MAZDA',model:'MAZDA3',profile:'hatch'}));
for(const [key,base] of Object.entries(VEHICLES))for(let i=0;i<BRAND_CATALOG[base.profile].length;i++){
 const g=createGame('holiday',key,{brandIndex:i});assert.equal(g.player.length,g.car.length);assert.equal(g.player.width,g.car.width);
 if(key==='tank')assert(getTankMesh(g.car).turret.length>80);
}
console.log('All '+designs.size+' reference-informed road vehicle shapes, dimensions, independent mesh keys, both LODs and player collision bounds PASS.');
