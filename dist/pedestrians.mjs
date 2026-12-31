// Pedestrians are upright circular footprint colliders, walking around oriented vehicle bodies.
export const PERSON_RADIUS=.43;
const LIMIT=5.12-PERSON_RADIUS-.06;
export function personTouchesVehicle(x,s,v,r=PERSON_RADIUS){
 if(Math.abs(s-v.s)>v.length/2+v.width/2+r+1||Math.abs(x-v.x)>v.length/2+v.width/2+r+1||(v.airY||0)>1.85)return false;
 const a=v.yaw||0,c=Math.cos(a),n=Math.sin(a),dx=x-v.x,dz=s-v.s;
 const bx=dx*c-dz*n,bz=dx*n+dz*c;
 const halfW=v.width*.5+Math.abs(Math.sin(v.roll||0))*(v.height||1.5)*.25;
 return Math.hypot(Math.max(0,Math.abs(bx)-halfW),Math.max(0,Math.abs(bz)-v.length*.5))<r;
}
export function freePedestrian(g,x,s,owner=null){
 if(Math.abs(x)>LIMIT||personTouchesVehicle(x,s,g.player))return false;
 for(const v of g.cars){if(personTouchesVehicle(x,s,v))return false;
  if(v!==owner&&v.driverOutside&&Math.hypot(x-v.driverX,s-v.driverS)<PERSON_RADIUS*2+.08)return false;}
 return true;
}
function local(v,x,z){const a=v.yaw||0;return [v.x+x*Math.cos(a)+z*Math.sin(a),v.s-x*Math.sin(a)+z*Math.cos(a)];}
function door(v,side){return local(v,side*(v.width/2+PERSON_RADIUS+.13),Math.min(v.length*.16,.8));}
export function placeDriver(g,v){
 const preferred=v.x<0?-1:1;
 for(const side of [preferred,-preferred]){
  const [x,s]=door(v,side);if(!freePedestrian(g,x,s,v))continue;
  v.driverOutside=true;v.driverMode='exit';v.driverSide=side;v.driverX=x;v.driverS=s;v.driverClock=0;v.exitAt=g.time;return true;
 }
 return false;
}
export function moveDriver(g,v,dt){
 if(!v.driverOutside)return;
 const side=v.driverSide??(v.x<0?-1:1),[dx,ds]=door(v,side),[wx,ws]=local(v,side*(v.width/2+PERSON_RADIUS+.33),Math.min(v.length*.5+.75,4.9));
 const mode=v.driverMode,returning=mode==='return',flee=mode==='flee';
 let goal=returning?[dx,ds]:flee?[side*LIMIT,v.driverS+Math.sin(v.id*3.7)*.5]:mode==='gesture'?[wx+side*.07*Math.sin(v.driverClock*1.9),ws+.42*Math.sin(v.driverClock*.95)]:[wx,ws];
 goal[0]=Math.max(-LIMIT,Math.min(LIMIT,goal[0]));
 const x=v.driverX,s=v.driverS,ox=goal[0]-x,os=goal[1]-s,d=Math.hypot(ox,os);
 if(mode==='exit'&&v.driverClock>.25){v.driverMode='walk';v.driverClock=0;}
 if(returning&&d<.13){v.driverOutside=false;v.driverMode='inside';v.driverClock=0;v.wait=0;return;}
 if(mode==='walk'&&d<.14){v.driverMode='gesture';v.driverClock=0;return;}
 if(d<.008)return;
 const distance=Math.min(d,(flee?2.4:returning?1.9:mode==='gesture'?.8:1.25)*dt),angle=Math.atan2(os,ox);
 // Try the direct route, then small detours, never step across a vehicle or another person.
 for(const offset of [0,.42,-.42,.85,-.85,1.25,-1.25]){
  const nx=x+Math.cos(angle+offset)*distance,ns=s+Math.sin(angle+offset)*distance;
  if(!freePedestrian(g,nx,ns,v))continue;
  if(Math.hypot(nx-goal[0],ns-goal[1])>d+.015)continue;
  v.driverX=nx;v.driverS=ns;break;
 }
}
export function blocksVehicle(g,v,x,s,yaw=v.yaw){
 const pose={...v,x,s,yaw};
 return g.cars.some(p=>p!==v&&p.driverOutside&&personTouchesVehicle(p.driverX,p.driverS,pose,PERSON_RADIUS+.12));
}
// Movement of crash bodies is resolved once per physics tick; pedestrians never stay embedded.
export function separatePedestrians(g){
 for(const v of g.cars){if(!v.driverOutside)continue;
  if(freePedestrian(g,v.driverX,v.driverS,v))continue;
  const x=v.driverX,s=v.driverS;let found=false;
  for(const r of [.12,.25,.45,.7,1,1.4,2,2.8,4,5.5]){for(let i=0;i<16;i++){
   const a=i*Math.PI/8,nx=Math.max(-LIMIT,Math.min(LIMIT,x+Math.cos(a)*r)),ns=s+Math.sin(a)*r;
   if(freePedestrian(g,nx,ns,v)){v.driverX=nx;v.driverS=ns;found=true;break;}
  }if(found)break;}
  // If completely boxed in, do not show an impossible overlapping pedestrian.
  if(!found){v.driverOutside=false;v.driverMode='inside';v.wait=0;}
 }
}
