import assert from 'node:assert/strict';
import {geoAt,geographicRoadCenter,mercator,twd97,parseTerrain,addTerrain,clearTerrain,sampleDTM,terrainHeight,terrainInfo} from '../dist/geodata.mjs';
import {roadChunk,meshVertices} from '../dist/webgl-world.mjs';
import {getVehicleMesh,getTankMesh} from '../dist/vehicle-mesh.mjs';
import {createGame,VEHICLES,ROAD} from '../dist/engine.mjs';
const a=geoAt(ROAD.portalIn),b=geoAt(ROAD.portalOut);
assert.equal(a.lat,24.8478);assert.equal(b.lat,24.9386);assert(b.lon<a.lon);
for(let s=-100;s<2700;s+=5)assert(Number.isFinite(geographicRoadCenter(s)));
assert(mercator(a.lat,a.lon,12).every(Number.isFinite));
const [e,n]=twd97(a.lat,a.lon);assert(e>329000&&e<331000&&n>2748000&&n<2751000);
const grid=parseTerrain('ncols 3\nnrows 3\nxllcenter '+(e-20)+'\nyllcenter '+(n-20)+'\ncellsize 20\nNODATA_value -9999\n90 100 110\n80 90 100\n70 80 90','synthetic fixture, not MOI data');
assert.equal(grid.cellsize,20);addTerrain(grid);assert.equal(terrainInfo().count,1);assert(Math.abs(sampleDTM(a.lat,a.lon)-90)<1e-4);assert(Number.isFinite(terrainHeight(140,10)));clearTerrain();assert.equal(sampleDTM(a.lat,a.lon),null);
for(const name of Object.keys(VEHICLES)){const v=createGame('holiday',name).car,m=name==='tank'?getTankMesh(v):getVehicleMesh(v,true),vertices=meshVertices(m.faces);assert(vertices.length%39===0);assert(vertices.every(Number.isFinite));if(m.turret)assert(meshVertices(m.turret).every(Number.isFinite));console.log(name,vertices.length/39,'triangles');}
for(const k of [-2,0,3,4,19,61,62,65]){const m=roadChunk(k);assert(m.length>0&&m.length%39===0&&m.every(Number.isFinite));}
console.log('Georeferenced route, TWD97, 20m bilinear sampling, imported terrain and WebGL mesh data checks passed.');
