import {roadChunk} from './webgl-world.mjs';
import {ROAD,clamp,roadCenter} from './engine.mjs';
import {terrainRevision} from './geodata.mjs';
import {trafficLightAt} from './traffic-events.mjs';
const cache=new Map();let revision=-1;
const rgb=(r,g,b)=>'rgb('+[r,g,b].map(n=>Math.round(clamp(n,0,255))).join(',')+')';
export function drawTurretRoad(renderer,g,camera){
 const {project,cs,heading,night}=camera,c=renderer.ctx;
 renderer.drawSky(g,camera);renderer.sceneInside=cs>=ROAD.portalIn&&cs<ROAD.portalOut;
 if(revision!==terrainRevision()){cache.clear();revision=terrainRevision();}
 const photo=renderer.roadScene.treePhoto,treeReady=photo.complete&&photo.naturalWidth>0;
 const forward=Math.cos(heading),far=renderer.mobile?115:170,lo=Math.floor((cs-(forward<-.3?far:forward>.3?16:38))/40),hi=Math.floor((cs+(forward>.3?far:forward<-.3?16:38))/40),faces=[];
 for(let k=lo;k<=hi;k++){
  if(!cache.has(k))cache.set(k,roadChunk(k));
  const data=cache.get(k);
  for(let i=0;i<data.length;i+=39){
   const kind=data[i+12];
   if(kind===13){
    // Each tree consists of two crossed quads. Draw a camera-facing alpha sprite
    // once, keeping the world position and species shared with the GPU renderer.
    const X=(data[i]+data[i+13])*.5,y=data[i+1],s=(data[i+2]+data[i+15])*.5,h=data[i+27]-y;
    const x=X-roadCenter(s),depth=project.depth(x,s),a=project(x,y,s),b=project(x,y+h,s);
    if(a&&b&&depth>1.3&&depth<far&&h>0){const height=a[1]-b[1],width=height*.82;
     if(height>4&&a[0]+width/2>0&&a[0]-width/2<renderer.w&&b[1]<renderer.h&&a[1]>0)faces.push({depth,tree:true,x:a[0]-width/2,y:b[1],width,height,index:Math.floor(data[i+6]*4)});
    }
    i+=117;continue;
   }
   const vertices=[[data[i],data[i+1],data[i+2]],[data[i+13],data[i+14],data[i+15]],[data[i+26],data[i+27],data[i+28]]];
   const minS=Math.min(vertices[0][2],vertices[1][2],vertices[2][2]),maxS=Math.max(vertices[0][2],vertices[1][2],vertices[2][2]);
   if(minS>cs+far||maxS<cs-far)continue;
   const face=project.clipWorld(vertices);if(!face)continue;
   const inside=(minS+maxS)*.5>=ROAD.portalIn&&(minS+maxS)*.5<ROAD.portalOut,light=inside?(.77+.16*Math.abs(data[i+4]))*trafficLightAt(g,(minS+maxS)*.5):night?.57:.92,em=data[i+11],gain=Math.min(1.12,light+em*.12);
   const bias=kind===10?-.045:em>0?-.035:0;
   faces.push({depth:face.depth+bias,kind,points:face.points,col:rgb(data[i+6]*255*gain,data[i+7]*255*gain,data[i+8]*255*gain)});
  }
 }
 if(cache.size>18)for(const k of cache.keys())if(k<lo-3||k>hi+3)cache.delete(k);
 faces.sort((a,b)=>b.depth-a.depth);
 const maps=renderer.roadScene.maps;
 const patterns={3:c.createPattern(maps.asphalt,'repeat'),4:c.createPattern(maps.wall,'repeat'),5:c.createPattern(maps.grass,'repeat')};
 for(const f of faces){
  if(f.tree){c.save();c.globalAlpha=night?.65:1;if(treeReady){const cell=photo.naturalWidth/4;c.drawImage(photo,f.index*cell,0,cell,photo.naturalHeight,f.x,f.y,f.width,f.height);}else c.drawImage(renderer.roadScene.trees[f.index],f.x,f.y,f.width,f.height);c.restore();continue;}
  c.beginPath();c.moveTo(...f.points[0]);for(const pt of f.points.slice(1))c.lineTo(...pt);c.closePath();c.fillStyle=f.col;c.fill();c.strokeStyle=f.col;c.lineWidth=.55;c.stroke();
  if(patterns[f.kind]&&f.depth<48&&Math.abs((f.points[1][0]-f.points[0][0])*(f.points[2][1]-f.points[0][1])-(f.points[2][0]-f.points[0][0])*(f.points[1][1]-f.points[0][1]))>280){c.globalAlpha=night?.09:.22;c.fillStyle=patterns[f.kind];c.fill();c.globalAlpha=1;}
 }
}
