import {drawMesh,drawTankMesh,getVehicleMesh} from './vehicle-mesh.mjs';
// A lightweight still preview, rendered on demand only: same model and materials as the game.
export function paintVehiclePreview(canvas,car,angle=0,ultra=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 c.clearRect(0,0,w,h);
 const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#172832');bg.addColorStop(1,'#354b54');c.fillStyle=bg;c.fillRect(0,0,w,h);
 const s=Math.min(w/(car.length*1.10),h/(car.height*1.34+car.width*.57)),t=(angle===0?.66:angle===2?Math.PI*.50:Math.PI+.66),co=Math.cos(t),si=Math.sin(t),cy=.955,sy=.30;
 const project=(x,y,z)=>{const xx=-x*co+z*si,zz=x*si+z*co;
  return [w/2+xx*s,h*.73+zz*sy*s-y*cy*s];};
 project.depth=(x,z,y=0)=>-(x*si*cy+z*co*cy+y*sy);
 c.save();c.translate(w*.5,h*.77);c.scale(1,.23);const shadow=c.createRadialGradient(0,0,0,0,0,car.length*s*.52);
 shadow.addColorStop(0,'rgba(3,9,12,.73)');shadow.addColorStop(.7,'rgba(3,9,12,.24)');shadow.addColorStop(1,'rgba(3,9,12,0)');
 c.fillStyle=shadow;c.beginPath();c.arc(0,0,car.length*s*.53,0,2*Math.PI);c.fill();c.restore();
 const renderer={ctx:c,w,h,previewVehicle:true,previewUltra:ultra,previewView:[si*cy,sy,co*cy],sceneInside:false,scenePower:1.08,profile:{detail:99999}},v={...car,x:0,s:0,id:-1};
 if(car.kind==='tank')drawTankMesh(renderer,v,project,0,angle===0,false);else drawMesh(renderer,v,project,0,angle===0,false);
 return car.kind==='tank'?null:getVehicleMesh(car,ultra&&car.kind==='car'?'ultra':true).triangleCount;
}
