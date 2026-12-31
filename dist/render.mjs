import {drawMesh,drawTankMesh,getVehicleMesh,transformVehicle} from './vehicle-mesh.mjs';
import {roadCenter,ROAD,clamp} from './engine.mjs';
import {RoadScene} from './road-scene.mjs';
import {WebGLWorld} from './webgl-world.mjs';
import {trafficLightAt} from './traffic-events.mjs';
import {turretCameraPose,makeTurretProjection} from './turret-camera.mjs';
import {drawTurretRoad} from './turret-road.mjs';
const PI=Math.PI;
const arch=[[-5.15,0],[-5.15,2.5],[-4.85,3.85],[-3.95,5.05],[-2.18,5.81],[0,6.05],[2.18,5.81],[3.95,5.05],[4.85,3.85],[5.15,2.5],[5.15,0]];
const archShades=[85,78,68,57,49,49,57,68,78,85];
const rgb=(n,r=0,g=0,b=0)=>'rgb('+[n+r,n+g,n+b].map(v=>Math.round(clamp(v,0,255))).join(',')+')';
function shade(hex,m){let n=parseInt(hex.slice(1),16);return 'rgb('+[n>>16&255,n>>8&255,n&255].map(x=>Math.round(clamp(x*m,0,255))).join(',')+')';}
export class Renderer {
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});this.w=innerWidth;this.h=innerHeight;this.resize();this.roadScene=new RoadScene();this.gpu=null;this.prefer3D=true;try{this.gpu=new WebGLWorld();this.renderStatus='WebGL 2 · PBR';}catch(error){console.warn('3D renderer unavailable',error);this.gpuError=String(error.message||error);this.renderStatus='2D 相容模式';}
 const grain=document.createElement('canvas');grain.width=grain.height=128;const gc=grain.getContext('2d'),data=gc.createImageData(128,128);let seed=321;
 for(let i=0;i<data.data.length;i+=4){seed=(seed*1664525+1013904223)>>>0;const n=seed>>>24;data.data[i]=data.data[i+1]=data.data[i+2]=n>127?255:0;data.data[i+3]=Math.abs(n-128)*.17;}
 gc.putImageData(data,0,0);this.grain=this.ctx.createPattern(grain,'repeat');this.driverAtlas=new Image();this.driverAtlas.src='assets/drivers.webp';this.walkAtlas=new Image();this.walkAtlas.src='assets/drivers-walk.webp';}
 resize(){const rect=this.canvas.getBoundingClientRect();this.w=Math.max(1,rect.width);this.h=Math.max(1,rect.height);const d=Math.min(devicePixelRatio||1,this.profile?.scale||1.6);const pw=Math.round(this.w*d),ph=Math.round(this.h*d);if(this.canvas.width!==pw||this.canvas.height!==ph){this.canvas.width=pw;this.canvas.height=ph;}this.ctx.setTransform(d,0,0,d,0,0);}
 poly(points,color){if(points.some(p=>!p||!Number.isFinite(p[0])||!Number.isFinite(p[1])))return;const c=this.ctx;c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.fill();}
 draw(g,preview=false){
  this.scenePreview=preview;
  const c=this.ctx,w=this.w,h=this.h,p=g.player;
  const special=g.car.kind==='bus'||g.car.kind==='tank',rear=g.rearView&&!preview,chase=g.camera==='chase'&&!preview&&!rear,turret=g.vehicle==='tank'&&!preview&&!rear,pose=turret?turretCameraPose(g,chase):null,dir=pose?.dir??(rear?-1:1);
  const cs=pose?.cs??(preview?790:p.s+(rear?.5:chase?-(g.car.length/2+(special?10:5.75)):0)),cx=pose?.cx??(preview?-.2:p.x),cy=pose?.cy??(preview?(special?3.8:2.65):rear?Math.max(2.25,g.car.eye+.35):chase?(special?g.car.height+1.12:3.15):g.car.eye),focal=this.mobile&&w<h?Math.max(w*.76,h*.48):this.mobile&&chase?Math.max(w*.48,h*.72):Math.max(w*.62,h*.82),horizon=h*(this.mobile&&w<h?(preview?.12:.36):this.mobile&&chase?.23:.42)+(p.s>=ROAD.portalIn&&p.s<=ROAD.portalOut?(pose?pose.cos:dir)*ROAD.grade*focal:0);
  const base=roadCenter(cs),slope=(roadCenter(cs+1)-base)+(chase||preview?0:Math.tan((p.yaw||0)*.58));
  const project=pose?makeTurretProjection(pose,w,h,focal,horizon):(x,y,s)=>{const z=(s-cs)*dir;if(z<=.55)return null;return [w/2+dir*(x+roadCenter(s)-base-slope*(s-cs)-cx)*focal/z,horizon+(cy-y)*focal/z];};
  const depth=(x,s)=>project.depth?project.depth(x,s):(s-cs)*dir;
  const face=(a,b,d,e,color)=>this.poly([a,b,d,e],color);
  const strip=(x1,x2,y,s0,s1,color)=>face(project(x1,y,s0),project(x2,y,s0),project(x2,y,s1),project(x1,y,s1),color);
  const night=g.scenario!=='holiday',now=preview?0:g.time;
  let cars=g.cars.filter(v=>pose?depth(v.x,v.s)>-.3&&Math.abs(v.s-cs)<(this.profile?.far||360):(v.s-cs)*dir>v.length/2+.76&&(v.s-cs)*dir<(this.profile?.far||360));
  if(chase&&(!pose||pose.distance>1.7))cars.push({s:p.s,x:p.x,...g.car,brake:p.braking,reversing:p.gear==='R',turretAngle:p.turretAngle,yaw:p.yaw,groundY:p.groundY,damage:p.damage,damageFront:p.damageFront,damageRear:p.damageRear,damageSide:p.damageSide,id:-1});
  if(preview){cars=cars.filter(v=>v.s-cs>28);cars.push({s:cs+g.car.length/2+(special?10.5:7.9),x:1.85,...g.car,brake:false,turretAngle:g.car.kind==='tank'?.32:0,id:-1});}
  cars.sort((a,b)=>depth(b.x,b.s)-depth(a.x,a.s));
  const camera={project,cs,cx,cy,focal,horizon,slope,dir,night,pose,heading:pose?.heading};let gpuOk=false;
  if(this.gpu&&this.prefer3D){try{gpuOk=this.gpu.render(this,g,cars,camera);}catch(error){console.warn('3D fallback:',error);this.gpuError=String(error.message||error);this.prefer3D=false;}}
  if(gpuOk){
   this.renderStatus='WebGL 2 · PBR';this.sceneInside=cs>=ROAD.portalIn&&cs<ROAD.portalOut;
   this.drawSky(g,camera);c.drawImage(this.gpu.canvas,0,0,w,h);if(!pose||Math.abs(pose.cos)>.75)this.worldLabels(project,cs,dir);
  }else{this.renderStatus='2D 相容模式';if(pose)drawTurretRoad(this,g,camera);else this.roadScene.draw(this,g,camera);}
  const people=cars.filter(v=>v.driverOutside).map(v=>({pedestrian:true,v,depth:depth(v.driverX,v.driverS)}));
  const drawList=cars.map(v=>({v,depth:depth(v.x,v.s)})).concat(people).sort((a,b)=>b.depth-a.depth);
  for(const item of drawList){
   const car=item.v;
   if(item.pedestrian){
    // Hide the sprite when a closer vehicle physically occludes the line to the person.
    const foot=project(car.driverX,1.05,car.driverS);
    if(gpuOk&&foot&&cars.some(o=>{if(depth(o.x,o.s)>=item.depth-.4||depth(o.x,o.s)<1)return false;const a=project(o.x-o.width*.5,0,o.s),b=project(o.x+o.width*.5,o.height||1.5,o.s);return a&&b&&foot[0]>Math.min(a[0],b[0])&&foot[0]<Math.max(a[0],b[0])&&foot[1]>Math.min(a[1],b[1])&&foot[1]<Math.max(a[1],b[1]);}))continue;
    this.driver(car,project,cs,now,dir);continue;
   }
   this.scenePower=trafficLightAt(g,car.s);if(gpuOk){if(!pose||Math.abs(pose.cos)>.52)this.vehicleDetails(car,project,cs,pose?pose.cs>car.s:rear,cars);}
   else if(pose){if(car.kind==='tank')drawTankMesh(this,car,project,cs,pose.cs>car.s,night);else drawMesh(this,car,project,cs,pose.cs>car.s,night);}
   else if(rear)this.frontCar(car,project,cs,night);else this.car(car,project,cs,night);
   if(car.burnt)this.burningWreck(car,project,cs,focal,now,dir);
   else if(car.damage>44||car.eventCause==='breakdown')this.damageSmoke(car,project,now);
   if(car.emergency||car.hazard||car.turnSignal||car.flatTire||(car.fear||0)>.7)this.trafficSignals(car,project,cs,focal,now,dir);
   if(car.honkUntil>now)this.hornMark(car,project,now);
  }

  if(!preview){if(g.vehicle==='tank')this.arcadeEffects(g,project,cs,focal,dir);this.impactEffects(g,project,cs,focal,dir);}
  if(turret)this.turretSight(g,project,horizon);
  if(!rear&&!chase&&!preview&&!turret){this.cockpit(p.latV);if(p.damage>12)this.cockpitDamage(p.damage);}
  if(g.scenario==='rain'&&!preview&&(p.s<ROAD.portalIn||p.s>ROAD.portalOut)){c.strokeStyle='#d3e9f232';c.lineWidth=.8;for(let i=0;i<53;i++){const x=(i*91.7+now*77)%w,y=(i*149.3+now*511)%h;c.beginPath();c.moveTo(x,y);c.lineTo(x-12,y+23);c.stroke();}}
  if(this.grain&&!this.mobile){c.save();c.globalAlpha=.16;c.fillStyle=this.grain;c.fillRect(0,0,w,h);c.restore();}
  if(!preview&&g.hitCooldown>1.85){c.fillStyle='#e838312c';c.fillRect(0,0,w,h);}
 }
 turretSight(g,project,horizon){
  const c=this.ctx,w=this.w,h=this.h,p=g.player,pose=project.cameraPose;if(!pose)return;
  const aimS=p.s+pose.cos*40,aimX=roadCenter(p.s)+p.x+pose.sin*40-roadCenter(aimS),aim=project(aimX,2.03,aimS);if(!aim)return;const [x,y]=aim;
  c.save();c.strokeStyle='#def1c8c0';c.lineWidth=1.3;c.beginPath();c.arc(x,y,12,0,2*PI);for(const a of [0,PI/2,PI,PI*1.5]){c.moveTo(x+Math.cos(a)*16,y+Math.sin(a)*16);c.lineTo(x+Math.cos(a)*25,y+Math.sin(a)*25);}c.stroke();c.fillStyle='#def1c8';c.beginPath();c.arc(x,y,1.5,0,2*PI);c.fill();c.restore();
 }
 burningWreck(v,project,cs,focal,t,dir){
  const c=this.ctx,age=t-v.burnStart,depth=project.depth?project.depth(v.x,v.s):(v.s-cs)*dir;
  if(depth<.55||depth>280)return;
  const k=focal/depth,center=project(v.x,Math.max(.7,v.height*.52),v.s);if(!center)return;
  // Persistent fallen body panels and rubber shards; no graphic injury effects.
  if(age>.8)for(const d of v.fragments||[]){const p=project(d.restX,.055,d.restS);if(!p)continue;const r=clamp(k*d.size,1,21);c.save();c.translate(...p);c.rotate(d.angle);c.fillStyle=d.color==='#ffb05b'?'#674630':'#333632';c.fillRect(-r,-r*.23,r*2,r*.46);c.restore();}
  const fade=clamp((v.burnUntil-t)/7,0,1),base=clamp(k*.68,3,96);
  if(fade>0)for(let i=0;i<8;i++){
   const q=(age*.62+i*.137)%1,pos=project(v.x+Math.sin(i*2.4)*v.width*.28,Math.min(5.48,(v.height||1.5)*.55+q*3.4),v.s+Math.cos(i*2.3)*v.length*.29);if(!pos)continue;
   const r=base*(.6+q*1.25),grad=c.createRadialGradient(...pos,0,...pos,r);grad.addColorStop(0,'rgba(24,25,24,'+(.77*(1-q)*fade)+')');grad.addColorStop(.45,'rgba(43,43,40,'+(.5*(1-q)*fade)+')');grad.addColorStop(1,'#26282400');c.fillStyle=grad;c.fillRect(pos[0]-r,pos[1]-r,2*r,2*r);
  }
  if(age<19&&fade>0)for(let i=0;i<6;i++){const b=(Math.sin(age*9+i*2.7)+1)*.5,pos=project(v.x+Math.sin(i*5)*v.width*.29,.48+b*.9,v.s+Math.cos(i*2.3)*v.length*.36);if(!pos)continue;const r=base*(.35+b*.22),gr=c.createRadialGradient(...pos,0,...pos,r);gr.addColorStop(0,'#fff2abec');gr.addColorStop(.32,'#ffad44dd');gr.addColorStop(.65,'#e94a1a97');gr.addColorStop(1,'#cf330000');c.fillStyle=gr;c.fillRect(pos[0]-r,pos[1]-r,2*r,2*r);}
 }
 trafficSignals(v,project,cs,focal,t,dir){
  const c=this.ctx,depth=project.depth?project.depth(v.x,v.s):(v.s-cs)*dir;
  if(depth<2||depth>260)return;
  const P=(x,y,z)=>{const q=transformVehicle(v,x,y,z);return project(v.x+q[0],q[1],v.s+q[2]);};
  const spot=(p,color,size)=>{if(!p)return;const r=clamp(focal/depth*size,1.3,14),gl=c.createRadialGradient(...p,0,...p,r*3);gl.addColorStop(0,color+'bb');gl.addColorStop(1,color+'00');c.fillStyle=gl;c.fillRect(p[0]-r*3,p[1]-r*3,r*6,r*6);c.fillStyle=color;c.beginPath();c.arc(...p,r,0,2*PI);c.fill();};
  if(v.emergency&&(v.siren||v.parked)){const flash=Math.floor(t*5)%4;if(flash!==3)spot(P((flash===1?1:-1)*v.width*.23,v.height+.13,-.02),flash===1&&v.emergency==='police'?'#4b9bff':'#ff4c50',.14);}
  if((v.hazard||v.turnSignal||(v.fear||0)>.7)&&Math.floor(t*2.3)%2===0)for(const side of [-1,1])if(v.hazard||(v.fear||0)>.7||v.turnSignal===side)spot(P(side*v.width*.41,v.height*.46,-dir*v.length*.51),'#ffb333',.075);
  if(v.flatTire){const p=P(v.width*.42,.065,-v.length*.29);if(p){c.fillStyle='#141b20';c.beginPath();c.ellipse(p[0],p[1],clamp(focal/depth*.16,1,14),clamp(focal/depth*.06,.7,4),0,0,2*PI);c.fill();}}
 }
 drawSky(g,{horizon,cx,dir,night}){
  const c=this.ctx,w=this.w,h=this.h,img=this.roadScene.photo.complete&&this.roadScene.photo.naturalWidth?this.roadScene.photo:this.roadScene.land;
  c.fillStyle=night?'#172b32':'#a3b8bf';c.fillRect(0,0,w,h);
  const bh=Math.max(h,w*img.height/img.width),bw=bh*img.width/img.height;
  c.drawImage(img,(w-bw)/2+clamp(cx*4*dir,-12,12),horizon-bh*.52,bw,bh);
  if(night){c.fillStyle='#101f3673';c.fillRect(0,0,w,h);}
 }
 worldLabels(project,cs,dir){
  const c=this.ctx,draw=(s,x,y,w,h,main,sub)=>{
   const a=project(x-w/2,y+h/2,s),b=project(x+w/2,y-h/2,s);
   if(!a||!b)return;const ww=Math.abs(b[0]-a[0]),hh=Math.abs(b[1]-a[1]),left=Math.min(a[0],b[0]),top=Math.min(a[1],b[1]);
   if(ww<18||hh<4)return;c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f3f5e8';c.font='700 '+clamp(hh*.34,4,80)+'px system-ui';c.fillText(main,left+ww/2,top+hh*.32,ww*.94);
   c.font='600 '+clamp(hh*.23,3,50)+'px sans-serif';c.fillText(sub,left+ww/2,top+hh*.76,ww*.94);c.restore();
  };
  for(const s of [205,570,1320,2200]){const z=(s-cs)*dir;if(z>9&&z<300)draw(s-dir*.063,0,4.25,3.85,1.15,s===2200?'坪林　出口':'國道 5 號　北上',s===2200?'PINGLIN':'保持安全車距');}
  const portal=dir===1?ROAD.portalIn:ROAD.portalOut;if((portal-cs)*dir>3&&(portal-cs)*dir<390)draw(portal-dir*.30,0,7.44,5.5,.73,'雪山隧道','HSUEHSHAN TUNNEL');
 }
 vehicleDetails(v,project,cs,front,cars){
  const dist=Math.abs(v.s-cs);if(dist>55||v.kind==='tank')return;
  // Labels attach to the 3D endcap and are only shown if not hidden by a nearer vehicle.
  const side=front?1:-1,commercial=v.kind==='bus'||v.kind==='truck'||v.truck,mesh=getVehicleMesh(v,dist<80||v.id===-1),
   P=(x,y,z)=>{const p=transformVehicle(v,x,y,z);return project(v.x+p[0],p[1],v.s+p[2]);},end=side*(v.length/2+.074);
  const p0=P(-v.width*.4,mesh.bt*.65,end),p1=P(v.width*.4,mesh.bt*.65,end);
  if(!p0||!p1)return;const ww=Math.abs(p1[0]-p0[0]);if(ww<26)return;
  if(cars.some(o=>o!==v&&Math.abs(o.s-cs)<dist-1&&Math.abs(o.x-v.x)<(o.width+v.width)*.41))return;
  const c=this.ctx,by=commercial?(v.kind==='bus'?v.height*.49:.61):((front?mesh.badgeFront:mesh.badgeRear)??mesh.bt*(front?.87:.84)),badge=P(0,by,end);
  c.save();c.textAlign='center';c.textBaseline='middle';
  if(badge){c.font='700 '+clamp(ww*(commercial?.07:.045),4,15)+'px system-ui';c.fillStyle='#e6e7e0';c.fillText(v.operator||v.brand||'G5',badge[0],badge[1],ww*.84);}
  if(!front&&ww>58&&v.model){const p=P(0,by-.09,end);if(p){c.font='650 '+clamp(ww*.029,4,10)+'px system-ui';c.fillStyle='#e3e4dc';c.fillText(v.model,p[0],p[1],ww*.48);}}
  const plateY=(front?mesh.plateFront:mesh.plateRear)!=null?(front?mesh.plateFront:mesh.plateRear)+.014:commercial?.695:mesh.bt*(front?.88*.40:.87*.60)+.014,p=P(0,plateY,end);
  if(p&&ww>44){const a=P(-.24,plateY,end),b=P(.24,plateY,end),pw=a&&b?Math.abs(a[0]-b[0]):0;c.font='700 '+clamp(pw*.26,5,14)+'px monospace';c.fillStyle='#26332f';c.fillText('G5-'+String(Math.abs(v.id??7)%1000).padStart(3,'0'),p[0],p[1],Math.max(4,pw));}
  c.restore();
 }
 impactEffects(g,project,cs,focal,dir){
  const c=this.ctx;for(const e of g.collisionEffects||[]){
   for(const d of e.debris){const p=project(d.x,d.y,d.s);if(!p)continue;const r=clamp(focal/Math.max(.8,(project.depth?project.depth(d.x,d.s):(d.s-cs)*dir))*d.size,1,13);c.save();c.globalAlpha=clamp((1.35-e.age)*1.3,0,1);c.fillStyle=d.color;c.translate(...p);c.rotate(e.age*5+d.s);c.fillRect(-r,-r*.4,r*2,r*.8);c.restore();}
   const p=project(e.x,.7,e.s);if(p&&e.age<.22){const r=clamp(focal/Math.max(1,(project.depth?project.depth(e.x,e.s):(e.s-cs)*dir))*.5,5,60);c.strokeStyle='rgba(255,199,98,'+(1-e.age/.22)*.8+')';c.lineWidth=2;for(let i=0;i<9;i++){const a=i*2.4;c.beginPath();c.moveTo(p[0]+Math.cos(a)*r*.15,p[1]+Math.sin(a)*r*.15);c.lineTo(p[0]+Math.cos(a)*r*(.4+e.age*3),p[1]+Math.sin(a)*r*(.4+e.age*3));c.stroke();}}
  }
 }
 damageSmoke(v,project,t){
  const c=this.ctx,p=project(v.x,Math.max(.7,v.height*.55)+(v.airY||0),v.s+v.length*.29);if(!p)return;
  const q=project(v.x,Math.max(.7,v.height*.55)+1,v.s+v.length*.29);if(!q)return;const r=clamp(Math.abs(p[1]-q[1])*.27,2,30);
  for(let i=0;i<5;i++){const a=(t*.65+i*.21)%1,x=p[0]+Math.sin(i*2+t*.5)*r*a,y=p[1]-r*(1+a*4),rad=r*(.6+a);const grad=c.createRadialGradient(x,y,0,x,y,rad);grad.addColorStop(0,'rgba(55,61,64,'+(.36*(1-a))+')');grad.addColorStop(1,'#353d4000');c.fillStyle=grad;c.fillRect(x-rad,y-rad,rad*2,rad*2);}
 }
 cockpitDamage(damage){
  const c=this.ctx,w=this.w,h=this.h;c.save();c.strokeStyle='rgba(211,227,227,'+Math.min(.55,damage/175)+')';c.lineWidth=1.1;const x=w*.18,y=h*.53;
  for(let i=0;i<Math.min(8,2+Math.floor(damage/11));i++){const a=i*2.399;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*w*.035,y+Math.sin(a)*h*.05);c.lineTo(x+Math.cos(a+.18)*w*.075,y+Math.sin(a+.18)*h*.11);c.stroke();}
  c.restore();
 }
 arcadeEffects(g,project,cs,focal,dir=1){
  const c=this.ctx;
  const glow=(x,y,r,inner,outer)=>{if(!Number.isFinite(r)||r<=0)return;const grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,inner);grad.addColorStop(1,outer);c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);};
  // Bright stylized streaks show the projectile in motion.
  for(const shot of g.projectiles){
    const tailS=shot.s-shot.ds*7, p=project(shot.worldX-roadCenter(shot.s),2.03,shot.s),q=project(shot.worldX-shot.dx*7-roadCenter(tailS),2.03,tailS);
    if(!p||(project.depth?project.depth(shot.worldX-roadCenter(shot.s),shot.s):(shot.s-cs)*dir)>400)continue;
    const r=clamp(focal/((project.depth?project.depth(shot.worldX-roadCenter(shot.s),shot.s):(shot.s-cs)*dir))*.11,1.5,10);
    if(q){c.strokeStyle='#ffba59';c.lineCap='round';c.lineWidth=Math.max(2,r*.75);c.beginPath();c.moveTo(...q);c.lineTo(...p);c.stroke();}
    glow(p[0],p[1],r*3,'#fff1b8dd','#ff7c1000');c.fillStyle='#fff4b1';c.beginPath();c.arc(p[0],p[1],r,0,PI*2);c.fill();
  }
  if(g.muzzleFlash>0&&g.muzzle){
    const p=project(g.muzzle.worldX-roadCenter(g.muzzle.s),2.03,g.muzzle.s);
    if(p){const r=clamp(focal/Math.max(.3,(project.depth?project.depth(g.muzzle.worldX-roadCenter(g.muzzle.s),g.muzzle.s):(g.muzzle.s-cs)*dir))*.45,6,55);glow(p[0],p[1],r*1.6,'#fff4b3e8','#ff921000');c.fillStyle='#ffda7d';c.beginPath();for(let k=0;k<12;k++){const a=k*PI/6,rad=k%2?r*.26:r*.75;const x=p[0]+Math.cos(a)*rad,y=p[1]+Math.sin(a)*rad;k?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();c.fill();}
  }
  // Non-graphic arcade effect: vehicle is removed, with expanding fire and smoke.
  for(const e of [...g.explosions].sort((a,b)=>(b.s-a.s)*dir)){
    if((project.depth?project.depth(e.x,e.s):(e.s-cs)*dir)<1.5||(project.depth?project.depth(e.x,e.s):(e.s-cs)*dir)>420)continue;
    const t=e.age,p=project(e.x,1.15+t*.65,e.s);if(!p)continue;
    const k=focal/((project.depth?project.depth(e.x,e.s):(e.s-cs)*dir)),radius=clamp(k*(2.7+3.8*Math.min(1,t*3))*(e.scale||1),6,260),fire=Math.max(0,1-t/0.72);
    if(t<.45){c.save();c.strokeStyle='rgba(255,207,141,'+(.7*(1-t/.45))+')';c.lineWidth=clamp(k*.13,1,6);c.beginPath();c.ellipse(p[0],p[1]+radius*.22,radius*(.35+t*2.7),radius*(.16+t*.85),0,0,2*PI);c.stroke();c.restore();}
    if(fire>0){
      glow(p[0],p[1],radius*1.92,'rgba(255,197,75,'+(fire*.88)+')','#ff731000');
      for(let i=0;i<18;i++){const a=i*PI/9+e.id*.83,rad=radius*(.14+.65*t),x=p[0]+Math.cos(a)*rad,y=p[1]+Math.sin(a)*rad;glow(x,y,radius*(.44+.2*Math.sin(i*3)),i%3?'rgba(255,114,29,'+fire+')':'rgba(255,237,137,'+fire+')','#d9440200');}
    }
    const smoke=Math.min(1,t*4)*Math.max(0,1-t/1.8);
    for(let i=0;i<12;i++){
      const a=i*2.399+e.id*.17,x=p[0]+Math.cos(a)*radius*(.12+t*.38),y=p[1]-radius*(.1+t*.48)+Math.sin(a)*radius*.35;
      const r=radius*(.24+.11*Math.cos(i));
      glow(x,y,r,'rgba(43,48,51,'+(smoke*.88)+')','#35404b00');
    }
    for(const d of e.debris){const pt=project(d.x,d.y,d.s);if(!pt)continue;const z=(project.depth?project.depth(d.x,d.s):(d.s-cs)*dir),r=clamp(focal/Math.max(.55,z)*d.size,1.2,36);
      c.save();c.translate(...pt);c.rotate(d.angle);c.globalAlpha=Math.min(1,(1.8-t)*2);c.fillStyle=d.color;c.beginPath();c.moveTo(-r,-r*.22);c.lineTo(r*.58,-r*.65);c.lineTo(r,r*.42);c.lineTo(-r*.38,r*.58);c.closePath();c.fill();c.strokeStyle='#e5ddd04d';c.lineWidth=.7;c.stroke();c.restore();}
    for(let i=0;i<10;i++){
      const a=i*2.399+e.id*.21,dist=radius*(.25+1.15*t),x=p[0]+Math.cos(a)*dist,y=p[1]+Math.sin(a)*dist-10*t;
      c.fillStyle='rgba(255,179,79,'+Math.max(0,1-t/1.0)+')';c.fillRect(x,y,Math.max(1,k*.07),Math.max(1,k*.07));
    }
  }
 }
 car(v,project,cs,night){
  const x=v.x,s=v.s,l=v.length/2,half=v.width/2,H=v.height??(v.truck?3.4:1.48),r=s-l,f=s+l;
  if(r-cs<1.05)return;
  const P=(dx,y,z)=>project(x+dx,y,z),c=this.ctx;
  this.vehicleShadow(v,P,r,f,half,false);
  if(v.kind==='tank'){drawTankMesh(this,v,project,cs,false,night);return;}
  if(Math.abs(v.s-cs)<125||v.crash||v.wrecked){drawMesh(this,v,project,cs,false,night);return;}
  if(v.kind==='bus'){this.bus(v,P,r,f,half,H,cs);return;}
  if(v.truck){this.truck(v,P,r,f,half,H,cs);return;}
  this.passenger(v,P,r,f,half,H,cs,false,night);

 }

 // 3D surfaces, bevels, rubber tyres, reflective glazing and specular bodywork.
 paint(points,stops){const c=this.ctx;if(points.some(p=>!p))return;const y0=Math.min(...points.map(p=>p[1])),y1=Math.max(...points.map(p=>p[1]));if(y1-y0<.5){this.poly(points,stops[0][1]);return;}const grad=c.createLinearGradient(0,y0,0,y1);for(const [at,color] of stops)grad.addColorStop(at,color);this.poly(points,grad);}
 wheel(P,x,z,R,side){
  const n=12,points=[];for(let i=0;i<n;i++){const a=2*PI*i/n;points.push(P(x,.09+R+Math.sin(a)*R,z+Math.cos(a)*R));}this.poly(points,'#15191d');
  const hub=[];for(let i=0;i<n;i++){const a=i*2*PI/n;hub.push(P(x+side*.01,.09+R+Math.sin(a)*R*.55,z+Math.cos(a)*R*.55));}this.poly(hub,'#818a8e');
  const center=P(x+side*.021,.09+R,z);if(center&&points[0]){const c=this.ctx,rad=Math.max(.5,Math.abs(points[0][0]-center[0])*.13);c.fillStyle='#3a444b';c.fillRect(center[0]-rad,center[1]-rad,rad*2,rad*2);}
 }
 passenger(v,P,r,f,B,H,cs,front,night){
  const end=front?f:r,sgn=front?-1:1,L=f-r,near=Math.abs(end-cs)<80,base=v.color||'#b7c0c9',F=(a,color)=>this.poly(a.map(p=>P(...p)),color),G=(a,stops)=>this.paint(a.map(p=>P(...p)),stops),ch=H*.59,roofB=B*.76,utility=H>1.6||L<4.25,back=r+L*(utility?.08:.19),fore=f-L*(utility?.25:.29),z1=r+L*(utility?.18:.33),z2=f-L*.42,lip=.09;
  const skin=[[0,shade(base,1.14)],[.25,shade(base,.90)],[.60,shade(base,.72)],[1,shade(base,.41)]];
  for(const side of [-1,1]){const x=side*B;
   for(const z of [r+L*.22,f-L*.22]){this.wheel(P,x+side*.016,z,H*.23,side);}
   G([[x*.89,.24,r+.12],[x*.89,.24,f-.12],[x,ch,f-.10],[x,ch,r+.10]],skin);
   G([[x*.89,ch,back],[x*.89,ch,fore],[side*roofB,H*.94,z2],[side*roofB,H*.94,z1]],[[0,'#354b57'],[.23,'#718c99'],[.39,'#2d4654'],[1,'#1c303a']]);
   if(near){F([[side*B*.88,ch,back],[side*B*.88,ch,fore],[side*B*.77,H*.95,z2],[side*B*.77,H*.95,z1]],'#26383f22');const post=r+L*.44;F([[side*B*.90,ch,post],[side*B*.90,ch,post+.085],[side*roofB,H*.94,post+.085],[side*roofB,H*.94,post]],shade(base,.66));for(const z of [r+L*.39,r+L*.60])F([[x*.99,ch*.96,z],[x*.99,.36,z],[x*.99,.36,z+.025],[x*.99,ch*.96,z+.025]],shade(base,.52));
     F([[x*.995,ch*.83,r+L*.42],[x*.995,ch*.83,r+L*.49],[x*.995,ch*.89,r+L*.49],[x*.995,ch*.89,r+L*.42]],'#75838b');
     F([[x,ch*.63,r+.16],[x,ch*.63,f-.16],[x,ch*.69,f-.16],[x,ch*.69,r+.16]],shade(base,1.05));}
  }
  // Hood / boot and gently sloped roof.
  G([[-B*.90,ch,back],[B*.90,ch,back],[roofB,H*.97,z1],[-roofB,H*.97,z1]],[[0,'#425d6b'],[.14,'#91a6ae'],[.23,'#4b6877'],[1,'#1c303b']]);
  G([[-B*.90,ch,fore],[B*.90,ch,fore],[roofB,H*.97,z2],[-roofB,H*.97,z2]],[[0,'#48616c'],[.17,'#99afb6'],[.28,'#45616e'],[1,'#192c36']]);
  G([[-roofB,H*.97,z1],[roofB,H*.97,z1],[roofB,H*.97,z2],[-roofB,H*.97,z2]],[[0,shade(base,.76)],[.45,shade(base,1.28)],[1,shade(base,.95)]]);
  // Separate hood/boot volume from glazing. A broad, gently bevelled deck breaks the flat slab silhouette.
  for(const [edge,glass] of [[r,back],[f,fore]]){const d=edge<glass?1:-1;
   G([[-B*.87,ch*.92,edge+d*.09],[B*.87,ch*.92,edge+d*.09],[B*.90,ch,glass],[-B*.90,ch,glass]],[[0,shade(base,1.24)],[.52,shade(base,.98)],[1,shade(base,.76)]]);
   if(near)F([[-B*.64,ch*.955,edge+d*.14],[B*.64,ch*.955,edge+d*.14],[B*.65,ch*.965,edge+d*.24],[-B*.65,ch*.965,edge+d*.24]],shade(base,1.10));}
  // Bounding contours around the near window and curved bumper.
  const z=end,zz=front?fore:back,wi=front?z2:z1;
  F([[-B,ch,zz],[B,ch,zz],[roofB,H*.97,wi],[-roofB,H*.97,wi]],shade(base,.69));
  G([[-B*.84,ch+.07,zz+sgn*.035],[B*.84,ch+.07,zz+sgn*.035],[roofB*.86,H*.91,wi],[-roofB*.86,H*.91,wi]],[[0,'#78929e'],[.15,'#405b6a'],[.45,'#213a48'],[1,'#0f242e']]);
  if(near){F([[-B*.78,ch+.09,zz+sgn*.02],[B*.78,ch+.09,zz+sgn*.02],[B*.70,ch+.17,zz+sgn*.08],[-B*.70,ch+.17,zz+sgn*.08]],'#8ca0a533');
   for(const side of [-1,1])F([[side*B*.95,ch+.03,zz],[side*roofB*.93,H*.96,wi],[side*roofB*.79,H*.96,wi],[side*B*.80,ch+.03,zz]],shade(base,.80));}
  const edgeZ=z+sgn*.09;
  G([[-B*.84,.25,z],[B*.84,.25,z],[B*.98,.39,edgeZ],[B*.96,ch*.77,edgeZ],[B*.83,ch*.93,edgeZ],[-B*.83,ch*.93,edgeZ],[-B*.96,ch*.77,edgeZ],[-B*.98,.39,edgeZ]],skin);
  for(const side of [-1,1]){F([[side*B*.84,.25,z],[side*B*.98,.39,edgeZ],[side*B*.96,ch*.77,edgeZ],[side*B*.90,ch*.95,edgeZ+sgn*.12],[side*B*.76,ch*.86,z]],shade(base,.66));
   if(near){const mir=f-L*.32;F([[side*B*.91,ch*.97,mir],[side*B*1.13,ch*.99,mir],[side*B*1.14,ch*1.08,mir+.15],[side*B*.91,ch*1.08,mir+.16]],shade(base,.69));}}

  G([[-B*.94,.23,z-sgn*lip],[B*.94,.23,z-sgn*lip],[B*.94,.40,z-sgn*lip],[-B*.94,.40,z-sgn*lip]],[[0,shade(base,.72)],[.5,shade(base,.42)],[1,'#1b252c']]);
  F([[-B*.83,.26,z-sgn*.10],[B*.83,.26,z-sgn*.10],[B*.83,.31,z-sgn*.10],[-B*.83,.31,z-sgn*.10]],'#172128');
  // Head / tail lens housings and separated lamps.
  for(const side of [-1,1]){
   const x=side*B*.70,col=front?'#edf7ef':v.brake?'#ff5d48':'#a52a30',c2=front?'#c3e1ef':v.brake?'#ffe0b2':'#ed634d',dz=z-sgn*.04;
   F([[x-B*.27,ch*.65,dz],[x+B*.27,ch*.60,dz],[x+B*.27,ch*.89,dz+sgn*.04],[x-B*.27,ch*.94,dz+sgn*.04]],'#27343b');
   F([[x-B*.23,ch*.70,dz-sgn*.013],[x+B*.23,ch*.66,dz-sgn*.013],[x+B*.23,ch*.84,dz],[x-B*.23,ch*.88,dz]],col);
   F([[x-B*.20,ch*.77,dz-sgn*.025],[x+B*.20,ch*.73,dz-sgn*.025],[x+B*.20,ch*.79,dz],[x-B*.20,ch*.83,dz]],c2);
   if(near&&(front||v.brake||night)){const point=P(x,ch*.77,dz),rad=clamp(this.w*.7/Math.abs(z-cs)*.14,1,19);if(point){const c=this.ctx,grad=c.createRadialGradient(...point,0,...point,rad*2);grad.addColorStop(0,front?'#efffff65':'#ff493b80');grad.addColorStop(1,front?'#efffff00':'#ff493b00');c.fillStyle=grad;c.fillRect(point[0]-rad*2,point[1]-rad*2,rad*4,rad*4);}}
  }
  if(front)F([[-B*.38,ch*.64,z-sgn*.06],[B*.38,ch*.64,z-sgn*.06],[B*.43,ch*.91,z],[ -B*.43,ch*.91,z]],'#1f2c32');
  F([[-.29,.37,z-sgn*.12],[.29,.37,z-sgn*.12],[.29,.50,z-sgn*.12],[-.29,.50,z-sgn*.12]],'#dce2da');
  if(near){const a=P(-.23,.47,z-sgn*.14),b=P(.23,.40,z-sgn*.14);if(a&&b&&Math.abs(b[0]-a[0])>16){const c=this.ctx;c.fillStyle='#26323c';c.textAlign='center';c.font='600 '+Math.max(5,Math.abs(a[1]-b[1])*.9)+'px monospace';c.fillText('G5-'+String(Math.abs(v.id||7)%1000).padStart(3,'0'),(a[0]+b[0])/2,Math.max(a[1],b[1]));}}
 }
 truck(v,P,r,f,B,H,cs,front=false){
  const z=front?f:r,sgn=front?-1:1,C=v.color||'#bfc8ce',F=(a,col)=>this.poly(a.map(p=>P(...p)),col),G=(a,st)=>this.paint(a.map(p=>P(...p)),st);
  for(const side of [-1,1]){for(const zz of [r+1.1,r+2.2,f-1.25])this.wheel(P,side*B,zz,.47,side);
  G([[side*B,.76,r],[side*B,.76,f],[side*B,H-.12,f],[side*B,H-.12,r]],[[0,shade(C,1.22)],[.4,shade(C,.84)],[1,shade(C,.62)]]);}
  F([[-B,H-.12,r],[B,H-.12,r],[B,H-.12,f],[-B,H-.12,f]],shade(C,1.13));
  G([[-B,.55,z],[B,.55,z],[B,H-.12,z],[-B,H-.12,z]],[[0,shade(C,1.25)],[.5,shade(C,.88)],[1,shade(C,.63)]]);
  if(front){G([[-B*.83,H*.45,z-sgn*.02],[B*.83,H*.45,z-sgn*.02],[B*.83,H*.80,z-sgn*.02],[-B*.83,H*.80,z-sgn*.02]],[[0,'#8da4ad'],[.2,'#4b6977'],[1,'#152d39']]);}
  else{for(const x of [-B*.92,-.03,B*.88])F([[x,.60,z-.03],[x+.04,.60,z-.03],[x+.04,H-.18,z-.03],[x,H-.18,z-.03]],'#5c6870');}
  F([[-B,.37,z-sgn*.06],[B,.37,z-sgn*.06],[B,.53,z-sgn*.06],[-B,.53,z-sgn*.06]],'#343e43');
  for(const side of [-1,1]){const x=side*B*.75;F([[x-.20,.6,z-sgn*.04],[x+.20,.6,z-sgn*.04],[x+.20,.83,z-sgn*.04],[x-.20,.83,z-sgn*.04]],front?'#f0f8ee':v.brake?'#ff5540':'#aa413b');}
 }
 vehicleShadow(v,P,r,f,B,front){
  for(let i=0;i<4;i++){const d=.35-i*.083;this.poly([P(-B-d,.026,r-d),P(B+d,.026,r-d),P(B+d,.026,f+d),P(-B-d,.026,f+d)],'#080d1024');}
  if(this.sceneInside&&(front||v.brake||v.reversing)){
   const ss=front?f:r,dir=front?1:-1;
   for(const side of [-1,1]){const x=side*B*.74;for(let i=0;i<3;i++){const t=i*.24+.2;this.poly([P(x-.25,.027,ss+dir*t),P(x+.25,.027,ss+dir*t),P(x+.11,.027,ss+dir*(t+.22)),P(x-.11,.027,ss+dir*(t+.22))],front||v.reversing?'#e9eed61e':'#ee493326');}}
  }
 }
 frontCar(v,project,cs,night){
  const r=v.s-v.length/2,f=v.s+v.length/2,B=v.width/2,H=v.height??1.48,P=(x,y,z)=>project(v.x+x,y,z);
  this.vehicleShadow(v,P,r,f,B,true);
  if(v.kind==='tank'){drawTankMesh(this,v,project,cs,true,night);return;}
  if(Math.abs(v.s-cs)<125||v.crash||v.wrecked){drawMesh(this,v,project,cs,true,night);return;}
  if(v.kind==='bus'){this.truck({...v,color:'#c9e4f0'},P,r,f,B,H,cs,true);this.poly([P(-B,.85,f+.04),P(B,.85,f+.04),P(B,1.21,f+.04),P(-B,1.21,f+.04)],'#247cbd');}
  else if(v.truck)this.truck(v,P,r,f,B,H,cs,true);
  else this.passenger(v,P,r,f,B,H,cs,true,night);
 }
 // Eight original high-resolution character cutouts, individually varied scale and reaction.
 driver(v,project,cs,t,dir){
  const id=v.driverStyle??Math.abs(v.id)%8,age=Math.max(0,t-(v.exitAt||t)),stepIn=clamp(age/.9,0,1),
   side=v.driverSide??(v.lane===0?-1:1),x=v.driverX??v.x+side*(v.width/2+.11+.48*stepIn),s=v.driverS??v.s+v.length*.23,
   heights=[1.76,1.65,1.69,1.82,1.60,1.78,1.74,1.66],height=heights[id],ground=(s>ROAD.portalIn&&s<ROAD.portalOut&&Math.abs(x)>3.8)?.15:0,
   foot=project(x,ground,s),head=project(x,ground+height,s);
  if(!foot||!head)return;const c=this.ctx,px=Math.abs(foot[1]-head[1]);if(px<3)return;
  // Ground contact and slight weight shift; no harm or targeting interactions.
  c.save();c.fillStyle='#00000065';c.beginPath();c.ellipse(foot[0],foot[1]-1,px*.23,Math.max(1,px*.055),0,0,2*PI);c.fill();
  if(this.driverAtlas.complete&&this.driverAtlas.naturalWidth>0){
   const standing=[[76,8,241,498],[117,9,150,491],[114,7,205,494],[77,7,221,497],[99,6,261,500],[103,2,180,503],[46,0,309,505],[33,13,227,488]],
   walkingBounds=[[66,13,274,491],[102,15,197,485],[90,12,207,492],[63,11,230,492],[57,16,290,489],[68,3,231,500],[22,11,303,493],[79,15,234,490]],
   moving=v.driverMode!=='gesture',clock=v.driverClock??age,alternate=moving?Math.floor(clock*5)%2===0:Math.sin(clock*2.7+id)>.42,
   useWalk=this.walkAtlas.complete&&this.walkAtlas.naturalWidth>0&&alternate,
   q=(useWalk?walkingBounds:standing)[id],atlas=useWalk?this.walkAtlas:this.driverAtlas,
   col=id%4,row=Math.floor(id/4),sw=q[2]+4,sh=q[3]+4,w=px*sw/sh,
   sway=Math.sin(clock*(moving?8:2.4)+id)*px*(moving?.018:.011),bounce=moving?Math.abs(Math.sin(clock*10))*px*.023:Math.sin(clock*2.3)*px*.009;
   c.translate(foot[0]+sway,foot[1]-bounce);c.scale((side*dir<0)?1:-1,1);c.rotate(Math.sin(clock*(moving?6:2))* (moving?.028:.012));c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   c.drawImage(atlas,col*384+Math.max(0,q[0]-2),row*512+Math.max(0,q[1]-2),sw,sh,-w/2,-px,w,px);
  }else{
   // Asset-loading fallback uses proportional clothing silhouettes, never blocks play.
   c.fillStyle='#303f48';c.fillRect(foot[0]-px*.12,foot[1]-px*.50,px*.24,px*.49);c.fillStyle='#8797a1';c.fillRect(foot[0]-px*.19,foot[1]-px*.78,px*.38,px*.3);c.fillStyle='#c0a68c';c.beginPath();c.ellipse(head[0],head[1]+px*.09,px*.082,px*.095,0,0,2*PI);c.fill();
  }
  c.restore();
 }

 hornMark(v,project,now){const p=project(v.x,(v.height||1.5)+.43,v.s);if(!p)return;const c=this.ctx;c.fillStyle='#ffc485';c.strokeStyle='#0e161f';c.lineWidth=2.5;c.textAlign='center';c.font='700 15px system-ui';c.strokeText('♪',...p);c.fillText('♪',...p);}

 bus(v,P,r,f,B,H,cs){
  const c=this.ctx,base='#d1e9f2', dark='#263e47', green='#287db7';
  const face=(points,color)=>this.poly(points.map(a=>P(...a)),color);
  // Coach body, capped roof, tinted panorama windows and original livery.
  for(const side of [-1,1]){
   const x=side*B;
   for(const z of [r+2.15,f-2.0])this.wheel(P,x+side*.02,z,.46,side);
   this.paint([[x,.45,r],[x,.45,f],[x,H-.14,f],[x,H-.14,r]].map(a=>P(...a)),[[0,'#e5f5fc'],[.36,'#a6cce6'],[1,'#528cb4']]);
   face([[x,.74,r],[x,.74,f],[x,1.27,f],[x,1.27,r]],green);
   face([[x,1.55,r+.26],[x,1.55,f-.32],[x,H-.43,f-.32],[x,H-.43,r+.26]],dark);
   for(let z=r+1.8;z<f-.6;z+=1.5)face([[x,1.55,z],[x,1.55,z+.075],[x,H-.43,z+.075],[x,H-.43,z]],'#d4e1dc');
  }
  face([[-B,H-.14,r],[B,H-.14,r],[B*.94,H,f],[-B*.94,H,f]],'#e5ede3');
  this.paint([[-B,.35,r],[B,.35,r],[B,H-.14,r],[-B,H-.14,r]].map(a=>P(...a)),[[0,'#eaf8ff'],[.32,'#d1e8f2'],[.75,'#accfe7'],[1,'#729bb8']]);
  face([[-B,.72,r-.02],[B,.72,r-.02],[B,1.32,r-.02],[-B,1.32,r-.02]],green);
  this.paint([[-B*.83,1.89,r-.025],[B*.83,1.89,r-.025],[B*.83,H-.38,r-.025],[-B*.83,H-.38,r-.025]].map(a=>P(...a)),[[0,'#94aab0'],[.18,'#45616b'],[.35,'#293f4a'],[1,'#172c35']]);for(let k=0;k<6;k++)face([[-B*.62,1.36+k*.065,r-.035],[B*.62,1.36+k*.065,r-.035],[B*.62,1.385+k*.065,r-.035],[-B*.62,1.385+k*.065,r-.035]],'#617579');
  face([[-B*.78,H-.66,r-.03],[B*.78,H-.66,r-.03],[B*.78,H-.47,r-.03],[-B*.78,H-.47,r-.03]],'#526a71');
  face([[-B*.91,.48,r-.04],[B*.91,.48,r-.04],[B*.91,.59,r-.04],[-B*.91,.59,r-.04]],'#7b8981');
  for(const side of [-1,1]){
   let x=side*(B-.23);
   face([[x-.14,.79,r-.035],[x+.14,.79,r-.035],[x+.14,1.24,r-.035],[x-.14,1.24,r-.035]],v.brake?'#ff8268':'#c9463e');
   face([[x-.11,.85,r-.045],[x+.11,.85,r-.045],[x+.11,.94,r-.045],[x-.11,.94,r-.045]],'#f7bb8b');
  }
  face([[-.30,.47,r-.04],[.30,.47,r-.04],[.30,.66,r-.04],[-.30,.66,r-.04]],'#f3f1df');
  const a=P(-B*.65,1.77,r-.05),b=P(B*.65,1.44,r-.05);
  if(a&&b&&b[0]-a[0]>30){c.fillStyle='#184c48';c.font='700 '+Math.max(6,(b[1]-a[1])*.68)+'px system-ui';c.textAlign='center';c.fillText('葛瑪蘭客運',(a[0]+b[0])/2,b[1]-1);}
 }
 cockpit(steer){
  const c=this.ctx,w=this.w,h=this.h;
  // Dark original dashboard silhouette; no branded vehicle geometry.
  c.beginPath();c.moveTo(0,h*.87);c.quadraticCurveTo(w*.25,h*.81,w*.40,h*.85);c.quadraticCurveTo(w*.52,h*.82,w*.63,h*.85);c.quadraticCurveTo(w*.80,h*.81,w,h*.87);c.lineTo(w,h);c.lineTo(0,h);c.closePath();
  let grad=c.createLinearGradient(0,h*.82,0,h);grad.addColorStop(0,'#26333b');grad.addColorStop(.14,'#111c26');grad.addColorStop(1,'#071018');c.fillStyle=grad;c.fill();
  c.strokeStyle='#71839062';c.lineWidth=2;c.beginPath();c.moveTo(0,h*.873);c.quadraticCurveTo(w*.25,h*.81,w*.4,h*.852);c.quadraticCurveTo(w*.52,h*.82,w*.63,h*.852);c.quadraticCurveTo(w*.8,h*.81,w,h*.873);c.stroke();
  if(w>780){const sx=w*.47,sy=h*1.055,r=h*.17;c.save();c.translate(sx,sy);c.rotate(steer*.16);c.strokeStyle='#101822';c.lineWidth=r*.16;c.beginPath();c.arc(0,0,r,0,PI*2);c.stroke();c.strokeStyle='#46525c';c.lineWidth=2;c.beginPath();c.arc(0,0,r*.94,PI,2*PI);c.stroke();c.restore();}
 }
}
