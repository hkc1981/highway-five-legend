import assert from 'node:assert/strict';
import {BRAND_CATALOG,PASSENGER_MODELS,branded} from '../dist/catalog.mjs';
import {designFor,designKey,vehicleMeshKey,MODEL_DESIGNS} from '../dist/model-designs.mjs';
import {getVehicleMesh,getTankMesh,vehicleMats} from '../dist/vehicle-mesh.mjs';
import {meshVertices} from '../dist/webgl-world.mjs';
import {rasterVehicle} from '../dist/vehicle-raster.mjs';
import {createGame,VEHICLES,TRAFFIC_MODELS,step} from '../dist/engine.mjs';
const signatures=new Set(),keys=new Set(),profiles={};
assert.equal(PASSENGER_MODELS.length,7);assert.equal(Object.keys(MODEL_DESIGNS).length,10);
for(let i=0;i<PASSENGER_MODELS.length;i++){
 const g=createGame('holiday','sedan',{brandIndex:i}),v=g.car,d=designFor(v);assert(d);
 profiles[v.profile]=(profiles[v.profile]||0)+1;assert.equal(v.length,d.length);assert.equal(v.width,d.width);assert.equal(v.height,d.height);assert.equal(v.wheelbase,d.wheelbase);
 assert.equal(g.player.length,v.length);assert.equal(g.player.width,v.width);
 assert(d.body.length>=12&&d.cabin.length>=10&&d.pillars.length>=4);
 const high=getVehicleMesh(v,true),low=getVehicleMesh(v,false),name=designKey(v);
 assert.equal(high.precision,name);assert.equal(low.precision,name);assert.equal(high.axles.length,2);assert(Math.abs(high.axles[1]-high.axles[0]-d.wheelbase)<1e-8);
 assert(high.faces.length>4300&&high.faces.length<7000&&low.faces.length<high.faces.length*.35,name);
 const hv=meshVertices(high.faces),lv=meshVertices(low.faces);assert(hv.length/39>8500&&hv.length/39<14000&&lv.length/39<3100,name);
 assert(hv.every(Number.isFinite)&&lv.every(Number.isFinite),name);
 assert(high.faces.every(f=>f.normals.length===f.v.length&&f.normals.every(n=>Math.abs(Math.hypot(...n)-1)<1e-6)),name+' smooth normals');
 assert(high.faces.some(f=>f.normals.some(n=>Math.hypot(...n.map((v,i)=>v-f.n[i]))>.03)),name+' no interpolated surface normals');
 const raster=rasterVehicle(low,v,([x,y,z])=>[240+x*38+z*67,145-y*100+z*18,-x*.30+z*.65+y*.24],vehicleMats,{maxDimension:450,maxPixels:90000});
 assert(raster&&raster.rgba.some((n,j)=>j%4===3&&n===255),name+' raster empty');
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
assert.equal(keys.size,7);
assert.deepEqual(profiles,{suv:2,sedan:3,hatch:2});
for(const key of ['minitruck','van']){
 const g=createGame('holiday',key),v=g.car,d=designFor(v),hi=getVehicleMesh(v,true),lo=getVehicleMesh(v,false);
 assert(d&&hi.precision&&hi.triangleCount>8500&&lo.triangleCount<hi.triangleCount*.4);
 assert.equal(g.player.length,d.length);assert.equal(g.player.width,d.width);
 assert(hi.faces.some(f=>f.mat===(key==='minitruck'?'bed':'rail')));
}
// Vintage Delta is an additional independent truck, not a recoloured Carry.
const deltaGame=createGame('holiday','minitruck',{brandIndex:1}),delta=deltaGame.car,deltaNpc=TRAFFIC_MODELS.find(v=>v.brand==='DAIHATSU');
assert(deltaNpc&&delta.brand==='DAIHATSU'&&delta.model==='DELTA');
assert.equal(deltaGame.player.length,delta.length);assert.equal(deltaGame.player.width,delta.width);
assert.equal(delta.color,'#78995e');
for(const lod of [false,true]){
 const mesh=getVehicleMesh(delta,lod);
 assert.equal(mesh.construction,'delta-vintage-flatbed');
 assert.equal(getVehicleMesh(deltaNpc,lod),mesh);
 assert(Math.abs(mesh.axles[1]-mesh.axles[0]-2.46)<1e-8);
 for(const part of ['delta-cab-shell','delta-windshield','delta-cab-doors','delta-long-stalk-mirrors','delta-four-round-headlights','delta-steel-bumper','delta-ladder-frame','delta-heavy-steel-wheels','delta-open-flatbed','delta-tailgate-and-rear-lamps'])assert(mesh.faces.some(f=>f.part===part),part);
 assert.equal(mesh.faces.filter(f=>f.part==='delta-four-round-headlights'&&f.mat==='head').length,8);
 assert(mesh.faces.some(f=>f.part==='delta-steel-bumper'&&f.mat==='deltaFarmRed'));
 assert(mesh.faces.some(f=>f.part==='delta-open-flatbed'&&f.mat==='bed'));
 assert(mesh.faces.every(f=>f.v.every(p=>p.every(Number.isFinite))));
}
const deltaHigh=getVehicleMesh(delta,true),deltaLow=getVehicleMesh(delta,false),deltaUltra=getVehicleMesh(delta,'ultra');
assert(deltaHigh.triangleCount>10000&&deltaHigh.triangleCount<14000&&deltaLow.triangleCount<deltaHigh.triangleCount*.4);
assert(deltaUltra.triangleCount>=95000&&deltaUltra.triangleCount<=115000);
console.log('Vintage Daihatsu Delta: '+deltaHigh.triangleCount+' near / '+deltaLow.triangleCount+' distant / '+deltaUltra.triangleCount+' ultra; player/NPC shared mesh PASS');
// Corolla Cross uses its own independent 2025 facelift shell, and the same
// normal near-LOD mesh is used by traffic and the player. Taxi retains its sign.
const crossGame=createGame('holiday','sedan',{brandIndex:0}),cross=crossGame.car,crossNpc=TRAFFIC_MODELS.find(v=>v.model==='COROLLA CROSS'&&v.profile==='suv'),crossTaxi=TRAFFIC_MODELS.find(v=>v.profile==='taxi');
assert(crossNpc&&crossTaxi);
assert.deepEqual([cross.length,cross.width,cross.height,cross.wheelbase],[4.460,1.825,1.620,2.640]);
for(const lod of [false,true]){
 const mesh=getVehicleMesh(cross,lod),taxi=getVehicleMesh(crossTaxi,lod);
 assert.equal(mesh.construction,'corolla-cross-facelift');
 assert.equal(getVehicleMesh(crossNpc,lod),mesh);
 assert.equal(taxi.construction,mesh.construction);
 assert(taxi.faces.some(f=>f.mat==='taxiSign')&&!mesh.faces.some(f=>f.mat==='taxiSign'));
 assert(Math.abs(mesh.axles[1]-1.275)<1e-8&&Math.abs(mesh.axles[0]+1.365)<1e-8);
 for(const part of ['cross-body-shell','cross-angular-wheel-arches','cross-painted-honeycomb','cross-bi-beam-headlights','cross-greenhouse','cross-windows','cross-horizontal-tail-lamps','cross-hatch-and-rear-bumper','cross-dual-tone-wheels'])assert(mesh.faces.some(f=>f.part===part),part);
 assert(mesh.faces.filter(f=>f.part==='cross-painted-honeycomb'&&f.mat==='grille').length>25);
 assert(mesh.faces.some(f=>f.part==='cross-angular-wheel-arches'&&f.mat==='crossClad'));
 assert(mesh.faces.some(f=>f.part==='cross-dual-tone-wheels'&&f.mat==='rim')&&mesh.faces.some(f=>f.part==='cross-dual-tone-wheels'&&f.mat==='rimDark'));
}
const crossUltra=getVehicleMesh(cross,'ultra');
assert(crossUltra.triangleCount>=95000&&crossUltra.triangleCount<=115000,crossUltra.triangleCount);
console.log('Corolla Cross facelift: '+getVehicleMesh(cross,true).triangleCount+' near / '+getVehicleMesh(cross,false).triangleCount+' distant / '+crossUltra.triangleCount+' ultra; shared player/NPC and taxi sign PASS');
// CR-V uses its own reconstructed SUV shell, not the generic loft. This
// asserts integration/dimensions and named assemblies, not subjective appearance.
const crv=createGame('holiday','sedan',{brandIndex:1}).car;
for(const lod of [false,true]){
 const mesh=getVehicleMesh(crv,lod);
 assert.equal(mesh.construction,'crv-long-hood');
 assert(Math.abs(mesh.axles[1]-mesh.axles[0]-2.700)<1e-8);
 for(const part of ['crv-body-shell','crv-greenhouse','crv-grille','crv-slim-headlights','crv-l-tail-lights','crv-side-windows','crv-black-alloy-wheels'])assert(mesh.faces.some(f=>f.part===part),part);
 const rear=mesh.faces.filter(f=>f.part==='crv-l-tail-lights'&&f.mat==='ledRed').flatMap(f=>f.v);
 assert(Math.max(...rear.map(p=>p[1]))>1.50&&Math.min(...rear.map(p=>p[1]))<1.10);
}
// User's reference shows W206 AMG C43 styling: original model-specific
// long hood, vertical bars, separate LED projectors and four round outlets.
const c43Game=createGame('holiday','sedan',{brandIndex:2}),c43=c43Game.car,c43Npc=TRAFFIC_MODELS.find(v=>v.brand==='MERCEDES');
assert.deepEqual([c43.length,c43.width,c43.height,c43.wheelbase],[4.791,1.824,1.450,2.865]);
assert.equal(c43Game.player.length,c43.length);assert.equal(c43Game.player.width,c43.width);
for(const lod of [false,true]){
 const mesh=getVehicleMesh(c43,lod);
 assert.equal(mesh.construction,'c43-w206');
 assert.equal(getVehicleMesh(c43Npc,lod),mesh);
 assert(Math.abs(mesh.axles[1]-1.5605)<1e-8&&Math.abs(mesh.axles[0]+1.3045)<1e-8);
 for(const part of ['c43-body-shell','c43-vertical-grille','c43-amg-front-apron','c43-led-headlights','c43-power-domes-and-trunk-seams','c43-panoramic-greenhouse','c43-split-tail-lamps','c43-diffuser-and-quad-exhausts','c43-cross-spoke-wheels'])assert(mesh.faces.some(f=>f.part===part),part);
 assert(mesh.faces.filter(f=>f.part==='c43-vertical-grille'&&f.mat==='c43Chrome').length>=14);
 assert(mesh.faces.some(f=>f.part==='c43-panoramic-greenhouse'&&f.mat==='glassRoof'));
 const exhaust=mesh.faces.filter(f=>f.part==='c43-diffuser-and-quad-exhausts'&&f.mat==='exhaust');
 assert(exhaust.length>=(lod?16:4));
 assert(mesh.faces.some(f=>f.part==='c43-cross-spoke-wheels'&&f.mat==='rim'));
}
const c43Ultra=getVehicleMesh(c43,'ultra');
assert(c43Ultra.triangleCount>=95000&&c43Ultra.triangleCount<=115000);
console.log('Mercedes-AMG C43 W206: '+getVehicleMesh(c43,true).triangleCount+' near / '+getVehicleMesh(c43,false).triangleCount+' distant / '+c43Ultra.triangleCount+' ultra; player/NPC shared mesh PASS');
// Model 3 Highland owns a true low EV front, fastback glazed roof and aero wheels.
const model3=createGame('holiday','sedan',{brandIndex:4}).car;
const tesla=designFor(model3);
assert.deepEqual([tesla.length,tesla.width,tesla.height,tesla.wheelbase],[4.720,1.850,1.440,2.875]);
for(const lod of [false,true]){
 const mesh=getVehicleMesh(model3,lod);
 assert.equal(mesh.construction,'model3-highland');
 assert(Math.abs(mesh.axles[1]-1.492)<1e-8&&Math.abs(mesh.axles[0]+1.383)<1e-8);
 for(const part of ['model3-body-shell','model3-closed-nose','model3-swept-headlamp','model3-glasshouse','model3-c-tail-lamps','model3-flush-door-panels','model3-photon-wheels'])assert(mesh.faces.some(f=>f.part===part),part);
 const roof=mesh.faces.filter(f=>f.part==='model3-glasshouse');
 assert(roof.some(f=>f.mat==='glassRoof')&&roof.some(f=>f.mat==='glassSwift')&&roof.some(f=>f.mat==='paint'));
 assert(roof.some(f=>f.v.some(p=>p[1]>=1.435)));
 assert(mesh.faces.filter(f=>f.part==='model3-closed-nose').every(f=>f.v.every(p=>p[1]<.44)));
}
const model3Ultra=getVehicleMesh(model3,'ultra');
assert(model3Ultra.triangleCount>=95000&&model3Ultra.triangleCount<=115000,model3Ultra.triangleCount);
console.log('Model 3 Highland: '+getVehicleMesh(model3,true).triangleCount+' near / '+getVehicleMesh(model3,false).triangleCount+' distant / '+model3Ultra.triangleCount+' ultra');
// Swift regression: the previous generic loft produced tiny occluded lamps
// and a roof-like glass box. Test actual visible light pixels, not just faces.
const swift={...createGame('holiday','sedan',{brandIndex:6}).car,color:'#236ab7'};
for(const lod of [false,true]){
 const mesh=getVehicleMesh(swift,lod);
 assert.equal(mesh.construction,'swift-clamshell');
 assert(Math.abs(mesh.axles[1]-mesh.axles[0]-2.45)<1e-8);
 const parts=name=>mesh.faces.filter(f=>f.part===name);
 for(const name of ['body-shell','swift-headlamps','swift-grille','bonnet-seam','roof-and-pillars','swift-windscreen','side-glazing','hatch-window','swift-tail-lamps','swift-alloy-wheels','four-doors-and-detail'])assert(parts(name).length,name);
 const lamps=parts('swift-headlamps').flatMap(f=>f.v);assert(Math.max(...lamps.map(p=>p[1]))-Math.min(...lamps.map(p=>p[1]))>.20);
 assert(parts('roof-and-pillars').some(f=>f.mat==='paint'&&f.v.every(p=>p[1]>=1.419)));
 assert(parts('roof-and-pillars').some(f=>f.mat==='pillar'));
 assert(parts('side-glazing').some(f=>f.mat==='glassSwift'));
 for(const t of [0,.66,Math.PI+.66]){
  const s=130,c=Math.cos(t),si=Math.sin(t);
  const r=rasterVehicle(mesh,swift,([x,y,z])=>[320+(-x*c+z*si)*s,220-y*s*.955+(x*si+z*c)*s*.3,(x*si+z*c)*.955+y*.3],vehicleMats,{view:[si*.955,.3,c*.955]});
  assert(r);
  let white=0,red=0;
  for(let i=0;i<r.rgba.length;i+=4){const [a,b,c,d]=r.rgba.slice(i,i+4);if(d&&a>=235&&b>=245&&c>=250)white++;if(d&&a>=220&&b<80&&c<80)red++;}
  assert(t<2?white>70:red>100,'Swift lamps must remain visible at '+t+' LOD '+lod);
 }
}
const swiftUltra=getVehicleMesh(swift,'ultra');
assert(swiftUltra.triangleCount>=95000&&swiftUltra.triangleCount<=115000,swiftUltra.triangleCount);
console.log('Swift reconstructed: '+getVehicleMesh(swift,true).triangleCount+' near / '+getVehicleMesh(swift,false).triangleCount+' distant / '+swiftUltra.triangleCount+' ultra');
// Carry is a vehicle-specific cab-over mesh, with a painted door under
// the window, a separate low tray and mechanical connections to both axles.
const carry=createGame('holiday','minitruck').car;
const carryHigh=getVehicleMesh(carry,true),carryLow=getVehicleMesh(carry,false);
for(const mesh of [carryHigh,carryLow]){
 assert.equal(mesh.construction,'cab-over-ladder-frame');
 assert.deepEqual(mesh.cargoDimensions,[2.565,1.660]);
 assert(Math.abs(mesh.axles[1]-mesh.axles[0]-2.205)<1e-8);
 const parts=name=>mesh.faces.filter(f=>f.part===name);
 for(const name of ['cab-shell','windshield','cab-doors','rear-window','mirrors','front-fascia','chassis','steel-wheels','cargo-tray','rear-fascia'])assert(parts(name).length,name);
 assert(parts('windshield').filter(f=>f.mat==='glass').every(f=>f.v.every(p=>p[1]>=1.23&&p[1]<=1.75)));
 assert(parts('cab-shell').some(f=>f.mat==='paint'&&f.v.every(p=>p[1]<1.0)));
 assert(parts('cargo-tray').every(f=>f.v.every(p=>p[1]>=.63&&p[2]<=.53)));
 assert(parts('front-fascia').some(f=>f.mat==='head')&&parts('rear-fascia').some(f=>f.mat==='tail'));
 assert(parts('steel-wheels').some(f=>f.mat==='rimDark')&&parts('chassis').some(f=>f.mat==='underbody'));
 assert(mesh.faces.every(f=>f.v.every(p=>p.every(Number.isFinite))));
 for(const t of [0,.66,Math.PI/2,Math.PI+.66]){
  const raw=rasterVehicle(mesh,carry,([x,y,z])=>[320-x*Math.cos(t)*100+z*Math.sin(t)*100,220-y*100+.3*(x*Math.sin(t)+z*Math.cos(t))*100,(x*Math.sin(t)+z*Math.cos(t))*.955+y*.3],vehicleMats,{view:[Math.sin(t),.3,Math.cos(t)]});
  assert(raw&&raw.rgba.some((n,i)=>i%4===3&&n===255),'Carry view '+t);
 }
}
const carryUltra=getVehicleMesh(carry,'ultra');
assert(carryUltra.triangleCount>=95000&&carryUltra.triangleCount<=115000,carryUltra.triangleCount);
console.log('Carry cab-over: '+carryHigh.triangleCount+' near / '+carryLow.triangleCount+' distant / '+carryUltra.triangleCount+' ultra');
// Ultra resamples the continuous authored curves at ~100k faces, without increasing the normal traffic LOD.
const ultraCar=createGame('night','sedan',{brandIndex:3}).car,ultra=getVehicleMesh(ultraCar,'ultra');
assert(ultra.triangleCount>=98000&&ultra.triangleCount<=115000,ultra.triangleCount);
assert(getVehicleMesh(ultraCar,'ultra')===ultra);assert(getVehicleMesh(ultraCar,true).triangleCount<15000);
console.log('BMW ultra '+ultra.triangleCount+' triangles; normal traffic unaffected');
// Explicit visibility regression: reversing submission order cannot make the rear plane cover a nearer triangle.
const triangle=(depth,mat)=>({mat,n:[0,0,1],v:[[0,0,depth],[12,0,depth],[0,12,depth]]});
const near=triangle(2,'ledRed'),far=triangle(1,'head'),proj=([x,y,z])=>[x,y,z],options={view:[0,0,1]};
const a=rasterVehicle({faces:[near,far]},{},proj,vehicleMats,options),b=rasterVehicle({faces:[far,near]},{},proj,vehicleMats,options);
assert.deepEqual(a.rgba,b.rgba);assert(a.rgba.some((n,i)=>i%4===0&&n===230));
assert.equal(designFor({brand:'TOYOTA',model:'COROLLA CROSS',profile:'taxi'}),designFor(branded('suv',0)));
for(const key of ['bus','tank']){const g=createGame('holiday',key);assert.equal(g.player.length,g.car.length);if(key==='tank')assert(getTankMesh(g.car).turret.length>80);}
console.log('All seven individual surfaces, light groups, mesh LOD, cached identity, axle and collision alignment PASS.');
