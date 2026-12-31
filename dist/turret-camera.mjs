// Shared camera basis. A tank's view follows the turret continuously through 360°.
// The camera is kept inside the tunnel even with the gun facing across the road.
import {ROAD,roadCenter,clamp} from './engine.mjs';
export function turretCameraPose(g,chase=false){
 const p=g.player,heading=Math.atan(roadCenter(p.s+1)-roadCenter(p.s))+(p.yaw||0)+(p.turretAngle||0);
 const sin=Math.sin(heading),cos=Math.cos(heading),base=roadCenter(p.s)+p.x,tunnel=p.s>=ROAD.portalIn&&p.s<ROAD.portalOut;
 let distance=chase?8.8:0;
 if(tunnel&&Math.abs(sin)>.06){
  const room=sin>0?p.x+4.25:4.25-p.x;
  distance=Math.min(distance,Math.max(.0,room/Math.abs(sin)));
 }
 const cs=p.s-cos*distance,worldX=base-sin*distance,cx=worldX-roadCenter(cs),cy=(chase?4.28:2.82)+(p.groundY||0);
 return {heading,sin,cos,cs,cx,cy,worldX,dir:cos>=0?1:-1,distance};
}
export function makeTurretProjection(pose,w,h,focal,horizon){
 const {sin,cos,cs,worldX,cy}=pose;
 const basis=(x,y,s)=>{const dx=roadCenter(s)+x-worldX,dz=s-cs;return [cos*dx-sin*dz,y-cy,sin*dx+cos*dz];};
 const screen=q=>[w*.5+q[0]*focal/q[2],horizon-q[1]*focal/q[2]];
 const project=(x,y,s)=>{const q=basis(x,y,s);return q[2]>.55?screen(q):null;};
 project.depth=(x,s)=>basis(x,0,s)[2];
 project.cameraPose=pose;
 project.clipWorld=(points)=>{let poly=points.map(([X,y,s])=>{const x=X-worldX,z=s-cs;return [cos*x-sin*z,y-cy,sin*x+cos*z];});
  const clip=(input,fn)=>{const out=[];for(let i=0;i<input.length;i++){const a=input[i],b=input[(i+1)%input.length],fa=fn(a),fb=fn(b);if(fa>=0)out.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);out.push(a.map((n,j)=>n+(b[j]-n)*t));}}return out;};
  // Reject completely invisible triangles before allocating clipped polygons.
  const hx=w/focal*.60,hy=h/focal*1.15;
  for(const fn of [q=>q[2]-.55,q=>q[2]*hx+q[0],q=>q[2]*hx-q[0],q=>q[2]*hy+q[1],q=>q[2]*hy-q[1]]){
   let visible=0;for(const q of poly)if(fn(q)>=0)visible++;
   if(visible===0)return null;
   if(visible<poly.length){poly=clip(poly,fn);if(poly.length<3)return null;}
  }
  return {points:poly.map(screen),depth:poly.reduce((a,q)=>a+q[2],0)/poly.length};
 };
 return project;
}
