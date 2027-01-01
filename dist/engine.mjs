import {branded,catalogFor,PASSENGER_MODELS} from './catalog.mjs';
import {geographicRoadCenter} from './geodata.mjs';
import {createTrafficWorld,updateTrafficWorld,eventSpeed,driverTraits,registerTrafficCrash,registerBlastIncident,recordTraffic,advanceNpcLane} from './traffic-events.mjs';
import {placeDriver,moveDriver,blocksVehicle,separatePedestrians,personTouchesVehicle} from './pedestrians.mjs';
import {witnessBlast,updateFear,fearSpeed} from './panic.mjs';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const LANES=[-1.75,1.75];
export const ROAD={name:'雪山隧道・北上',length:2600,portalIn:140,portalOut:2470,speedLimit:90,roadWidth:7.6,drivableWidth:10.24,laneWidth:3.5,grade:.01255,reverseBoundary:-85};
export const SCENARIOS={
 holiday:{title:'連假北返',description:'車流密集，煞車波會向後傳播。',density:1.55,desired:23,weather:'晴朗',seed:42},
 night:{title:'午夜回家',description:'車流稀疏，挑戰平穩行駛。',density:.36,desired:25,weather:'夜間',seed:124},
 rain:{title:'雨夜壅塞',description:'濕滑道路、較長跟車距離。',density:1.15,desired:20,weather:'雨夜',seed:819}
};
// The old 'sedan' id remains the saved-game key for the consolidated passenger picker.
export const VEHICLES={
 sedan:{title:'一般汽車',accel:3.0,brake:7.4,steer:2.65,max:35,color:'#c8d2dc',length:4.46,width:1.825,height:1.62,eye:1.50,kind:'car',profile:'passenger',desc:'七款台灣常見品牌：休旅、房車與掀背小車。'},
 minitruck:{title:'小貨車',accel:2.2,brake:6.6,steer:2.7,max:29,color:'#e8edf1',length:4.195,width:1.765,height:1.905,eye:1.70,kind:'car',profile:'minitruck',desc:'Suzuki Carry、大發 Delta 等開放式貨台車款。'},
 van:{title:'箱型車',accel:2.25,brake:6.7,steer:2.45,max:29,color:'#e8edf1',length:4.045,width:1.665,height:1.93,eye:1.73,kind:'car',profile:'van',desc:'Toyota Town Ace Van，高車頂與滑門。'},
 bus:{title:'國道客運',accel:1.45,brake:5.2,steer:1.65,max:25.6,color:'#e7ded1',length:11.8,width:2.47,height:3.5,eye:2.65,kind:'bus',profile:'coach',desc:'長車身、高視野，考驗平穩駕駛與跟車距離。'},
 tank:{title:'戰車（M1A2T 外型）',accel:1.7,brake:5.5,steer:1.25,max:18,color:'#77815a',length:7.2,width:2.87,height:2.55,eye:2.12,kind:'tank',profile:'tank',desc:'M1A2T 外型參考 · 街機戰車：Q/E 或觸控旋轉砲塔 360°，空白鍵發炮。'}
};
export const TRAFFIC_MODELS=[
 ...PASSENGER_MODELS.map((_,i)=>({profile:'passenger',kind:'car',...branded('passenger',i)})),
 {profile:'minitruck',kind:'car',...branded('minitruck',0)},
 {profile:'van',kind:'car',...branded('van',0)},
 {profile:'taxi',kind:'car',...branded('taxi',0),color:'#e9b72e'},
 {profile:'delivery',length:6.8,width:2.13,height:2.71,kind:'truck',truck:true},
 {profile:'truck',length:10.5,width:2.45,height:3.4,kind:'truck',truck:true},
 {profile:'coach',length:11.8,width:2.47,height:3.5,kind:'bus'},
 {profile:'minitruck',kind:'car',...branded('minitruck',1)}
];
const PERSONALITIES=[
 {label:'耐心',honk:8.4,exit:25,gesture:'arms'},
 {label:'急躁',honk:2.5,exit:10,gesture:'wave'},
 {label:'不滿',honk:4.0,exit:14,gesture:'point'},
 {label:'冷靜',honk:6.7,exit:22,gesture:'hip'},
 {label:'疑惑',honk:4.9,exit:16,gesture:'shrug'},
 {label:'急性子',honk:3.3,exit:12,gesture:'wave'},
 {label:'觀望',honk:7.4,exit:20,gesture:'observe'},
 {label:'抱怨',honk:4.4,exit:13,gesture:'point'}
];
function makeNPC(id,lane,s,base,random,heavy=false,featured=null){
 const N=PASSENGER_MODELS.length,weighted=[0,0,0,1,1,2,3,4,4,5,5,6,6,N,N+1,N+2,N+3];
 const baseIdx=heavy?(id%3===0?N+4:N+5):weighted[(id*7+Math.floor(random()*weighted.length))%weighted.length];
 const idx=baseIdx===N&&id%3===0?N+6:baseIdx;
 const tank=featured==='tank'||(!featured&&id%47===19);
 const model=tank?{profile:'tank',kind:'tank',length:VEHICLES.tank.length,width:VEHICLES.tank.width,height:VEHICLES.tank.height,turretAngle:0}:TRAFFIC_MODELS[idx];
 if(tank)base=Math.min(base,VEHICLES.tank.max);if(model.profile==='van'||model.profile==='minitruck')base=Math.min(base,29);if(model.brand==='DAIHATSU')base=Math.min(base,25.6);
 const persona=PERSONALITIES[(id*5+3)%PERSONALITIES.length],colorSeed=id*3+Math.floor(random()*19),i=idx<N?idx:model.profile==='minitruck'?(model.brand==='DAIHATSU'?1:0):colorSeed,colors=idx<N?PASSENGER_MODELS[idx].colors:model.profile==='minitruck'?catalogFor('minitruck')[i].colors:null,badge=branded(tank?'tank':idx<N?'passenger':model.profile,i,colors?colors[colorSeed%colors.length]:undefined);
 return {id,lane,x:LANES[lane],s,v:base*.76,desired:base,...model,...badge,color:model.profile==='taxi'?model.color:badge.color,operator:model.kind==='bus'?'葛瑪蘭客運':undefined,driverStyle:(id*5+3)%8,persona,brake:false,fear:0,fearState:'calm',temper:.85+random()*.55};
}
export function roadCenter(s){return geographicRoadCenter(s);}
export function rng(seed){let n=seed>>>0;return()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;}}
export function createGame(scenario='holiday',vehicle='sedan',spec={}){
 if(vehicle==='swift'){vehicle='sedan';spec={...spec,brandIndex:PASSENGER_MODELS.findIndex(m=>m.brand==='SUZUKI')};}
 vehicle=VEHICLES[vehicle]?vehicle:'sedan';
 const conf=SCENARIOS[scenario], baseCar=VEHICLES[vehicle], car={...baseCar,...branded(baseCar.profile||'sedan',spec.brandIndex??0,spec.colorIndex)},random=rng(conf.seed);
 if(car.kind==='bus')car.operator='葛瑪蘭客運';
 if(car.kind==='car'){
  car.eye=Math.max(1.04,car.height-.12);
  const tune={TOYOTA:[2.85,7.1,2.7,34],HONDA:[3.0,7.3,2.55,35],MERCEDES:[3.3,7.6,2.48,36],BMW:[3.5,7.7,2.72,36],TESLA:[3.9,7.6,2.5,37],MAZDA:[3.05,7.5,2.68,35],SUZUKI:[2.6,7.0,2.9,31.5]}[car.brand];
  if(tune&&vehicle==='sedan')[car.accel,car.brake,car.steer,car.max]=tune;
  if(car.brand==='DAIHATSU'&&car.model==='DELTA')[car.accel,car.brake,car.steer,car.max]=[1.8,6.0,2.35,25.6];
 }
 const cars=[];
 let id=0;
 for(let lane=0;lane<2;lane++){
  let s=60+lane*27;
  while(s<ROAD.length+180){
   const heavy=random()<.10,base=conf.desired*(.79+random()*.40);
   const npc=makeNPC(id++,lane,s,base,random,heavy,s===87?'tank':null);cars.push(npc);
   s+=(32+random()*38)/conf.density+npc.length;
  }
 }
 // Include traffic behind the player from the moment the journey starts.
 for(let lane=0;lane<2;lane++)for(let n=0;n<5;n++){
  const base=conf.desired*(.77+random()*.30);
  const npc=makeNPC(id++,lane,-18-n*(20+18/conf.density)-lane*7,base,random);npc.v=base*.56;cars.push(npc);
 }
 return {scenario,vehicle,conf,car,cars,world:spec.liveEvents?createTrafficWorld(spec.eventSeed??conf.seed+981,spec.eventMode||'dynamic'):null,player:{length:car.length,width:car.width,s:0,x:LANES[0],v:0,gear:'D',turretAngle:0,braking:false,reverseDistance:0,latV:0,yaw:0,groundY:0,damageFront:0,damageRear:0,damageSide:0,score:1000,collisions:0,hardBrakes:0,closeTime:0,overspeed:0,comfort:100,damage:0,acc:false,turn:0,laneViolations:0,centerLine:false},time:0,finished:false,paused:false,phase:'ready',camera:'cockpit',hitCooldown:0,notification:'',nt:0,lastBrake:0,flow:0,history:[],lastSample:0,seed:conf.seed,projectiles:[],explosions:[],collisionEffects:[],crashAudioEvents:[],crashCount:0,fireCooldown:0,muzzleFlash:0,shots:0,destroyed:0,frightened:0,fearSpread:0,fearTick:0,fearActive:false,honks:0,nextHorn:0,lastHorn:0,driverEvents:0,streaming:true,nextTrafficId:id,streamedCount:0,streamTimer:[1,2],streamRandom:rng(conf.seed+311),lastHornType:'short',lastHornDistance:0,lastHornOffset:0,blockedLanes:0,waitingBehind:0,rearView:false};
}
export function switchGear(g){
 if(g.phase!=='running'||g.paused||g.finished)return false;
 const p=g.player;
 if(p.v>.45){g.notification='請先煞停，再切換前進／倒車檔';g.nt=1.8;return false;}
 p.gear=p.gear==='R'?'D':'R';p.v=0;p.acc=false;p.latV=0;
 g.notification=p.gear==='R'?'R 倒車檔 · 按油門倒車':'D 前進檔';g.nt=1.6;return true;
}
export function nearestBehind(g,x=g.player.x,s=g.player.s){
 let out=null,min=Infinity;
 for(const c of g.cars){const gap=s-c.s-(c.length+g.car.length)/2;if(gap>=-1&&Math.abs(c.x-x)<(c.width+g.car.width)/2+.32&&gap<min){out=c;min=gap;}}
 return out?{car:out,gap:min}:null;
}
export function nearestAhead(g,x=g.player.x,s=g.player.s){
 let out=null,min=Infinity;
 for(const c of g.cars){const gap=c.s-s-(c.length+g.car.length)/2;if(gap>=-1&&Math.abs(c.x-x)<(c.width+g.car.width)/2+.32&&gap<min){out=c;min=gap;}}
 return out?{car:out,gap:min}:null;
}
function normalSpeed(c,g){
 if(g.world?.enabled){const cap=eventSpeed(g,c);if(cap!==null)return cap;return c.desired;}
 // A slow leader creates a brake wave, which followers reproduce through IDM.
 if(g.scenario==='night')return c.desired;
 const inBottleneck=c.s>850&&c.s<1360;
 const pulse=(Math.sin(g.time*0.24+Math.floor(c.id/11)*.04)>0.1);
 if(inBottleneck&&pulse&&c.id%7===0)return 2.0;
 return c.desired;
}
function ringSpeed(c,g){return fearSpeed(g,c,normalSpeed(c,g));}
// Independent world-space arcade effects. A launched sprite never retargets.
export function fireTank(g){
 if(g.vehicle!=='tank'||g.phase!=='running'||g.paused||g.finished||g.fireCooldown>0)return false;
 const p=g.player,theta=Math.atan(roadCenter(p.s+1)-roadCenter(p.s))+(p.yaw||0)+(p.turretAngle||0),dx=Math.sin(theta),ds=Math.cos(theta),start=p.s+ds*3.25,worldX=roadCenter(p.s)+p.x+dx*3.25;
 g.projectiles.push({s:start,worldX,dx,ds,heading:dx/(Math.abs(ds)>1e-9?ds:1e-9),life:2.1});
 g.muzzle={s:start,worldX};
 g.fireCooldown=.72;g.muzzleFlash=.15;g.shots++;return true;
}
function explode(g,target,shot){
 const random=rng((target.id+1)*8881+g.shots*311),debris=[];
 for(let i=0;i<64;i++)debris.push({x:target.x+(random()-.5)*target.width,s:target.s+(random()-.5)*target.length,y:.5+random()*1.1,vx:(random()-.5)*16,vz:(random()-.5)*19,vy:2+random()*7,size:.055+random()*.40,spin:(random()-.5)*12,angle:random()*6.28,color:i%4===0?'#ffb05b':i%3===0?'#242b30':target.color});
 const blast={x:target.x,s:target.s,age:0,color:target.color,id:target.id,debris,scale:clamp((target.length||4.5)/4.5,.85,2.15)};
 g.explosions.push(blast);if(g.explosions.length>8)g.explosions.shift();
 // Distinct burnt-out collision body: never driveable or targetable again.
 const wreck={...target,id:g.nextTrafficId++,destroyedFrom:target.id,driverOutside:false,driverMode:'inside',laneTarget:null,turnSignal:0,responseTo:null,emergency:null,siren:false,parked:false,disabled:true,hazard:false,burnt:true,burnStart:g.time,burnUntil:g.time+28,damage:100,damageFront:100,damageRear:100,damageSide:100,color:'#292a29',v:0,desired:0,yaw:(target.yaw||0)+.13*(target.id%2?1:-1),roll:0,airY:0,crash:null,wrecked:true,eventCause:'blast',incidentId:null,kind:target.kind||'car',profile:target.profile||'sedan',height:target.height||1.47};
 g.cars.push(wreck);g.fearActive=true;witnessBlast(g,blast);registerBlastIncident(g,wreck);
 // Persistent debris field separated from transient shock and flash.
 wreck.fragments=debris.slice(0,Math.min(18,debris.length)).map((d,i)=>({...d,restX:clamp(target.x+Math.sin(i*2.399)*(.8+(i%5)*.48),-4.7,4.7),restS:target.s+Math.cos(i*2.399)*(1.6+(i%6)*.63)}));

}
function updateArcade(g,input,dt){
 g.fireCooldown=Math.max(0,g.fireCooldown-dt);g.muzzleFlash=Math.max(0,g.muzzleFlash-dt);
 if(input.fire)fireTank(g);
 for(const e of g.explosions){e.age+=dt;for(const d of e.debris){d.s+=d.vz*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy-=8*dt;d.angle+=d.spin*dt;if(d.y<.04){d.y=.04;d.vy=Math.max(0,-d.vy*.24);d.vx*=.92;d.vz*=.92;}}}
 g.explosions=g.explosions.filter(e=>e.age<1.8);
 if(g.vehicle!=='tank')return;
 const survivors=[];
 for(const shot of g.projectiles){
  const old=shot.s,oldX=shot.worldX;shot.s+=dt*170*shot.ds;shot.worldX+=dt*170*shot.dx;shot.life-=dt;
  let target=null,nearest=Infinity;
  // A swept segment against each arcade vehicle's bounding rectangle, in either direction.
  for(const car of g.cars){
   if(car.burnt)continue;
   const cx=roadCenter(car.s)+car.x,cz=car.s,halfX=car.width/2+.10,halfZ=car.length/2;
   let t0=0,t1=1;
   for(const [origin,delta,lo,hi] of [[oldX,shot.worldX-oldX,cx-halfX,cx+halfX],[old,shot.s-old,cz-halfZ,cz+halfZ]]){
    if(Math.abs(delta)<1e-9){if(origin<lo||origin>hi){t0=2;break;}}
    else {const a=(lo-origin)/delta,b=(hi-origin)/delta;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));}
   }
   if(t0<=t1&&t0<nearest){target=car;nearest=t0;}
  }
  if(target){g.cars=g.cars.filter(c=>c.id!==target.id);g.destroyed++;explode(g,target,shot);
   g.notification='命中！已擊毀 '+g.destroyed+' 輛';g.nt=1.6;
  }else if(shot.life>0&&shot.s<ROAD.length+70&&shot.s>g.player.s-380&&Math.abs(shot.worldX-roadCenter(shot.s))<ROAD.roadWidth/2+.50)survivors.push(shot);
 }
 g.projectiles=survivors;
}
export function laneBlockCount(g){return LANES.filter(x=>Math.abs(x-g.player.x)<(g.player.width+1.85)/2+.32).length;}
function emitHorn(g,c){
 g.honks++;c.honkUntil=g.time+1.05;g.lastHorn=g.time;
 g.lastHornType=c.kind==='bus'||c.kind==='truck'?'air':(c.persona?.honk??4)<4.5?'long':'short';
 g.lastHornDistance=Math.abs(c.s-g.player.s);g.lastHornOffset=c.x-g.player.x;
}
function reaction(g,c,leader,gap,dt){
 const stuck=leader&&gap<13&&c.v<1.1,persona=c.persona||PERSONALITIES[1],live=g.world?.enabled,traits=live?driverTraits(c):null;
 const patience=traits?.patience??1;
 const reversing=leader===g.player&&g.player.gear==='R'&&g.player.v>.12&&gap<7;
 if(reversing&&g.time>(c.nextHorn||0)&&g.time>g.nextHorn){c.nextHorn=g.time+3;g.nextHorn=g.time+.6;emitHorn(g,c);if(g.nt<.4){g.notification='後方車輛警示 · 注意倒車距離';g.nt=1.5;}}
 c.wait=stuck?(c.wait||0)+dt:Math.max(0,(c.wait||0)-dt*2.5);
 if(stuck&&c.wait>persona.honk*(live?.6+.65*patience:1)&&g.time>(c.nextHorn||0)&&g.time>g.nextHorn&&Math.abs(c.s-g.player.s)<100){
  c.nextHorn=g.time+6.5+(c.id%5)*.9;g.nextHorn=g.time+1.25;emitHorn(g,c);
  if(c.s<g.player.s&&g.nt<.4){g.notification='後方車輛正在按喇叭';g.nt=1.8;}
 }
 const wantsExit=!!((c.fear||0)<.32&&c.kind!=='tank'&&!c.emergency&&!c.disabled&&stuck&&c.wait>persona.exit*(live?.63+.45*patience:1)&&c.v<.35&&Math.abs(c.s-g.player.s)<70&&(leader===g.player||c.id%3===0||live&&traits.assertiveness>.66));
 if(!c.driverOutside&&wantsExit&&placeDriver(g,c)){
  g.driverEvents++;if(live){g.world.stats.exits++;recordTraffic(g,'driver',persona.label+'的駕駛下車理論',c.s,c.lane);}
  if(c.s<g.player.s&&g.nt<.4){g.notification='後方駕駛下車抗議';g.nt=2.5;}
 }
 if(!c.driverOutside)return;
 if((c.fear||0)>.42||!stuck||gap>12||Math.abs(c.s-g.player.s)>80){if(c.driverMode!=='return'){c.driverMode='return';c.driverClock=0;}}
 c.driverClock+=dt;moveDriver(g,c,dt);
}
export function sidewalkHeight(x,s,width=1.8){
 return s>=ROAD.portalIn&&s<=ROAD.portalOut?clamp((Math.abs(x)+width/2-3.8)/Math.max(.6,width*.75),0,1)*.15:0;
}
function extent(v){const a=v.yaw||0;return {x:Math.abs(Math.cos(a))*v.width/2+Math.abs(Math.sin(a))*v.length/2,z:Math.abs(Math.cos(a))*v.length/2+Math.abs(Math.sin(a))*v.width/2};}
function intersects(a,b){
 const ax=a.yaw||0,bx=b.yaw||0,delta=[b.x-a.x,b.s-a.s];
 const axes=[[Math.cos(ax),-Math.sin(ax)],[Math.sin(ax),Math.cos(ax)],[Math.cos(bx),-Math.sin(bx)],[Math.sin(bx),Math.cos(bx)]];
 for(const u of axes){const d=Math.abs(delta[0]*u[0]+delta[1]*u[1]),r=(v,t)=>Math.abs(Math.cos(t)*u[0]-Math.sin(t)*u[1])*v.width/2+Math.abs(Math.sin(t)*u[0]+Math.cos(t)*u[1])*v.length/2;if(d>r(a,ax)+r(b,bx)+.035)return false;}
 return true;
}
function contactSound(g,kind,speed,x,s){
 // The renderer consumes all contacts once, including two collisions during one frame.
 if(g.crashAudioEvents.length>=24)g.crashAudioEvents.shift();
 g.crashAudioEvents.push({kind,speed:Math.max(0,speed),x,s,time:g.time});
}
function crashParticles(g,a,b,speed){
 const random=rng((b.id+1)*721+g.crashCount*29);
 const e={x:(a.x+b.x)/2,s:(a.s+b.s)/2,age:0,debris:[]};
 for(let i=0;i<Math.min(34,5+Math.round(speed*1.1));i++)e.debris.push({x:e.x,s:e.s,y:.35+random()*.65,vx:(random()-.5)*speed*.53,vz:(random()-.5)*speed*.55,vy:1+random()*Math.min(6,speed*.26),size:.035+random()*.11,color:i%4===0?'#ffc66e':i%3?'#44494a':b.color||'#9ba3a4'});
 g.collisionEffects.push(e);
}
function applyImpact(g,c,p,speed,sideHit,rev){
 const severity=clamp(speed/26,0,1.5),direction=Math.sign(c.x-p.x)|| (c.lane===0?-1:1),rear=c.s<p.s;
 const loss=Math.round(clamp(4+speed*1.4,4,58));
 p.damage=clamp(p.damage+loss,0,100);c.damage=clamp((c.damage||0)+Math.round(loss*(g.vehicle==='tank'?1.5:1.02)),0,100);
 const part=sideHit?'damageSide':rear?'damageRear':'damageFront',other=sideHit?'damageSide':rear?'damageFront':'damageRear';
 p[part]=clamp((p[part]||0)+loss,0,100);c[other]=clamp((c[other]||0)+loss*1.5,0,100);
 if(speed>3){
  const weight=g.vehicle==='tank'?1.35:g.vehicle==='bus'?1.12:1,heavy=c.kind==='tank'?.34:c.kind==='bus'||c.kind==='truck'?.60:1;
  const strength=severity*weight*heavy,roll=speed>15&&strength>.65&&((sideHit||Math.abs(c.x-p.x)>.3)||speed>24),air=speed>24&&strength>1.05;
  c.crash={vx:direction*(.8+speed*.15)*strength,vz:(rear?-1:1)*speed*.49*weight*heavy,vy:air?Math.min(6,2+strength*2.5):0,yawV:direction*Math.min(3.8,strength*2.8),rollV:roll?direction*(2.8+strength*2.5):0,age:0,rolling:roll,airborne:air};
  c.driverOutside=false;c.driverMode='inside';c.wait=0;
 }else{c.yaw=clamp((c.yaw||0)+direction*.045,-.12,.12);}
 g.crashCount++;crashParticles(g,p,c,speed);contactSound(g,sideHit?'side':'body',speed,(p.x+c.x)/2,(p.s+c.s)/2);
 return severity;
}
function npcImpact(g,a,b,speed){
 if(!g.world?.enabled||a===b||a.crash||a.wrecked||g.time<(a.nextNpcImpact||0))return;
 const loss=Math.round(clamp(10+speed*2.4,10,65));
 a.damage=clamp((a.damage||0)+loss,0,100);b.damage=clamp((b.damage||0)+loss*.8,0,100);
 a.damageFront=clamp((a.damageFront||0)+loss,0,100);b.damageRear=clamp((b.damageRear||0)+loss,0,100);
 a.v=0;b.v=Math.min(b.v,1.0);a.brake=true;b.brake=true;
 a.yaw=(a.id%2?1:-1)*.07;b.yaw=(b.id%2?1:-1)*.04;
 a.nextNpcImpact=g.time+5;b.nextNpcImpact=g.time+1;
 if(speed>11&&!b.crash&&!b.wrecked){b.crash={vx:(b.id%2?1:-1)*speed*.08,vz:speed*.28,vy:0,yawV:(b.id%2?1:-1)*.6,rollV:0,age:0,rolling:false};}
 crashParticles(g,a,b,speed);g.crashCount++;contactSound(g,'body',speed,(a.x+b.x)/2,(a.s+b.s)/2);registerTrafficCrash(g,a,b,speed);
}
function updateWreck(g,c,dt){
 const f=c.crash;if(!f)return;
 f.age+=dt;c.x+=f.vx*dt;c.s+=f.vz*dt;c.yaw=(c.yaw||0)+f.yawV*dt;
 c.airY=Math.max(0,(c.airY||0)+f.vy*dt);if(c.airY>0||f.vy>0)f.vy-=10*dt;else f.vy=0;
 c.roll=(c.roll||0)+f.rollV*dt;
 const radius=Math.min(c.width/2+.13,1.5),limit=ROAD.drivableWidth/2-radius;
 if(Math.abs(c.x)>limit){c.x=Math.sign(c.x)*limit;f.vx*=-.28;f.yawV*=.55;}
 f.vx*=Math.exp(-2.0*dt);f.vz*=Math.exp(-1.6*dt);f.yawV*=Math.exp(-1.7*dt);f.rollV*=Math.exp(-1.15*dt);
 c.groundY=sidewalkHeight(c.x,c.s,c.width);c.lane=c.x<0?0:1;c.v=Math.max(0,f.vz);c.brake=true;
 if((c.airY||0)<1.1&&Math.hypot(f.vx,f.vz)>3&&g.time>(c.nextCrashContact||0)){
  for(const other of g.cars){if(other===c||other.crash||other.wrecked||g.time<(other.nextCrashContact||0)||Math.abs(other.s-c.s)>9||Math.abs(other.x-c.x)>4||!intersects(c,other))continue;
   const impulse=Math.hypot(f.vx,f.vz)*.58,side=Math.sign(other.x-c.x)||1;
   other.damage=clamp((other.damage||0)+impulse*3,0,100);other.damageSide=clamp((other.damageSide||0)+impulse*4,0,100);
   other.crash={vx:side*impulse*.28,vz:f.vz*.48,vy:0,yawV:side*impulse*.19,rollV:0,age:0,rolling:false};other.v=Math.max(0,f.vz*.48);other.nextCrashContact=g.time+.65;c.nextCrashContact=g.time+.65;f.vx*=.55;f.vz*=.50;f.yawV*=.6;
   crashParticles(g,c,other,impulse);g.crashCount++;contactSound(g,'body',impulse,(c.x+other.x)/2,(c.s+other.s)/2);if(g.world?.enabled)registerTrafficCrash(g,c,other,impulse);break;
  }
 }

 if(f.age>2.2&&c.airY<.02){c.v=0;c.airY=0;c.roll=f.rolling?Math.sign(c.roll||1)*(Math.abs(c.roll)>Math.PI*.75?Math.PI:Math.PI/2):0;c.wrecked=(c.damage||0)>=45||f.rolling;c.crash=null;if(!c.wrecked)c.desired*=.62;}
}
function streamTraffic(g,dt){
 if(!g.streaming)return;
 const p=g.player;
 // Maintain an approaching traffic source even if the player stops, with bounded memory.
 g.cars=g.cars.filter(c=>c.s>p.s-550&&c.s<ROAD.length+270);
 for(let lane=0;lane<2;lane++){
  g.streamTimer[lane]-=dt;if(g.streamTimer[lane]>0)continue;
  const behind=g.cars.filter(c=>c.lane===lane&&c.s<p.s);
  const tail=behind.length?Math.min(...behind.map(c=>c.s)):p.s-145;
  const spawn=Math.min(p.s-180,tail-32);
  if(spawn<p.s-510){g.streamTimer[lane]=.7;continue;}
  const random=g.streamRandom,base=g.conf.desired*(.78+random()*.34);
  const npc=makeNPC(g.nextTrafficId++,lane,spawn,base,random,random()<.12);
  if(behind.some(c=>Math.abs(c.s-spawn)<(c.length+npc.length)/2+12)){g.streamTimer[lane]=.7;continue;}
  g.cars.push(npc);g.streamedCount++;g.streamTimer[lane]=(4.5+random()*3.5)/Math.max(.45,g.conf.density);
 }
}
export function step(g,input,dt){
 if(g.phase!=='running'||g.paused||g.finished)return;
 dt=clamp(dt,0,.05);
 const p=g.player;g.time+=dt;g.hitCooldown=Math.max(0,g.hitCooldown-dt);g.nt=Math.max(0,g.nt-dt);
 streamTraffic(g,dt);updateFear(g,dt);updateTrafficWorld(g,dt);
 if(g.cars.some(c=>c.burnt))g.cars=g.cars.filter(c=>!c.burnt||c.incidentId||g.time<c.burnUntil);
 const turretTurn=g.vehicle==='tank'?((input.turretRight?1:0)-(input.turretLeft?1:0)):0;
 if(g.vehicle==='tank'){if(turretTurn)g.rearView=false;p.turretAngle=((p.turretAngle||0)+turretTurn*1.55*dt+Math.PI*2)%(Math.PI*2);}
 const walkers=g.cars.filter(c=>c.driverOutside),live=g.world?.enabled,leaders=[[],[]];for(const c of g.cars){leaders[c.lane].push(c);if(live&&c.laneTarget!=null&&Math.abs(c.x-LANES[c.laneTarget])<c.width/2+1.1)leaders[c.laneTarget].push(c);}
 for(const list of leaders)list.sort((a,b)=>a.s-b.s);
 const next=new Map();
 for(let lane=0;lane<2;lane++){
  const list=leaders[lane];
  for(let i=0;i<list.length;i++){
   const c=list[i];if(c.lane!==lane)continue;let leader=list[i+1];let gap=leader?leader.s-c.s-(leader.length+c.length)/2:999;
   if(live&&c.laneTarget!=null){const alt=leaders[c.laneTarget].find(o=>o!==c&&o.s>c.s);if(alt){const ag=alt.s-c.s-(alt.length+c.length)/2;if(ag<gap){leader=alt;gap=ag;}}}
   if(Math.abs(p.x-c.x)<(c.width+p.width)/2+.32&&p.s>c.s){const pg=p.s-c.s-(p.length+c.length)/2;if(pg<gap){leader=p;gap=pg;}}
   if(c.crash||c.wrecked){next.set(c.id,{v:0,brake:true,maxS:c.s});continue;}
   const target=ringSpeed(c,g),dv=c.v-(leader===p&&p.gear==='R'?-p.v:(leader?.v??c.v)),a=1.35*c.temper,b=2.2,traits=live?driverTraits(c):null;
   const tailgater=live&&!c.emergency&&traits.attention<.73&&traits.assertiveness>.52;
   const timeHead=(g.scenario==='rain'?1.7:1.18)*(live?(.79+.35*traits.caution):1)*(tailgater?.52:1)*(live&&c.emergency?.84:1)*(1+Math.min(1,c.fear||0)*.85);
   const desiredGap=(tailgater?1.35:2.5)+Math.max(0,c.v*timeHead+c.v*dv/(2*Math.sqrt(a*b)));
   let acc=target<=.05?-Math.min(live&&c.suddenBrakeUntil>g.time?10:7,Math.max(2.8,c.v*2)):clamp(a*(1-Math.pow(c.v/Math.max(2,target),4)-Math.pow(desiredGap/Math.max(.5,gap),2)),-7,1.9);
   // The delayed response belongs to a driver, not to a scripted collision.
   // Only local, physically closing NPCs can rear-end another NPC.
   const danger=live&&leader&&leader!==p&&leader.s>c.s&&c.v>3.5&&dv>3.2&&(leader.disabled||leader.wrecked||leader.suddenBrakeUntil>g.time||leader.brake&&leader.v<4)&&gap<c.v*1.8+4&&Math.abs(c.s-p.s)<330;
   if(danger&&c.delayedLeader!==leader.id){c.delayedLeader=leader.id;c.reactionUntil=g.time+.30+(1-traits.attention)*2.5+(tailgater?.58:0)+(c.frustration||0)*.48;}
   if(!danger&&gap>c.v*2.4+6)c.delayedLeader=null;
   const delayed=danger&&(c.fear||0)<.66&&g.time<c.reactionUntil&&!c.disabled&&!c.driverOutside&&!c.emergency;
   if(delayed)acc=Math.max(acc,-.6);
   if(g.time<(c.shockUntil||0))acc=Math.min(acc,-8.5);
   // A pedestrian ahead creates a virtual stop boundary, regardless of lane.
   let pedStop=Infinity;for(const o of walkers){if(o===c||!o.driverOutside||o.driverS<=c.s||Math.abs(o.driverX-c.x)>c.width*.5+.65)continue;const gap=o.driverS-c.s-c.length*.5-.65;if(gap<c.v*1.6+3)acc=Math.min(acc,-Math.min(8,Math.max(1,c.v*c.v/(2*Math.max(.25,gap)))));pedStop=Math.min(pedStop,o.driverS-c.length*.5-.66);}

   reaction(g,c,leader,gap,dt);
   const v=c.driverOutside||c.parked?0:Math.max(0,c.v+acc*dt),contact=leader?leader.s-(leader.length??4.5)/2-c.length/2-.035:Infinity;
   next.set(c.id,{v,brake:c.driverOutside||acc<-.75,maxS:Math.min(pedStop,delayed?contact:contact-.765),impact:delayed&&dv>2.4?leader:null,contact,dv});
  }
 }
 for(const c of g.cars){
  if(c.crash){updateWreck(g,c,dt);continue;}if(c.wrecked){c.v=0;c.brake=true;continue;}
  c.yaw=lerp(c.yaw||0,0,Math.min(1,dt*.6));const n=next.get(c.id);if(!n)continue;const old=c.s,desired=old+n.v*dt;
  if(n.impact&&desired>=n.contact&&n.dv>2.4){c.s=Math.max(old,n.contact);npcImpact(g,c,n.impact,n.dv);}
  else{c.s=Math.max(old,Math.min(n.maxS,desired));if(walkers.length&&blocksVehicle(g,c,c.x,c.s,c.yaw))c.s=old;c.v=Math.max(0,Math.min(n.v,(c.s-old)/Math.max(dt,.0001)));c.brake=n.brake||c.v<.4;}
  if(live&&c.laneTarget!=null){const oldX=c.x,oldYaw=c.yaw;advanceNpcLane(g,c,dt);if(blocksVehicle(g,c,c.x,c.s,c.yaw)){c.x=oldX;c.yaw=oldYaw;c.lane=c.x<0?0:1;}}
 }
 for(const e of g.collisionEffects){e.age+=dt;for(const d of e.debris){d.x+=d.vx*dt;d.s+=d.vz*dt;d.y=Math.max(.025,d.y+d.vy*dt);d.vy-=9.8*dt;if(d.y<=.025){d.vx*=.88;d.vz*=.88;d.vy=Math.max(0,-d.vy*.15);}}}g.collisionEffects=g.collisionEffects.filter(e=>e.age<1.35);
 updateArcade(g,input,dt);
 // Smooth longitudinal control, and optional ACC.
 const wet=g.scenario==='rain'?.83:1;
 let gas=input.gas?1:0,brake=input.brake?1:0;
 // Directional mobile controls are independent of the desktop gear selector.
 // Until fully stopped, preserve the current direction even if the opposite pedal is held.
 const forward=!!input.forward,reverse=!!input.reverse;
 if(forward||reverse){
  const both=forward&&reverse,wanted=reverse?'R':'D';
  if(reverse||both||input.brake)p.acc=false;
  if(both||input.brake||(wanted!==p.gear&&p.v>0)){
   gas=0;brake=1;p.acc=false;
  }else{
   if(wanted!==p.gear){p.gear=wanted;p.v=0;p.acc=false;p.latV=0;
    g.notification=wanted==='R'?'倒退':'前進';g.nt=.8;}
   gas=1;brake=0;
  }
  // Auto-camera follows actual motion, not the requested direction while braking.
  // A deliberate turret rotation can temporarily override the rear view for aiming.
  // Resuming pedal-only driving restores the direction-appropriate view.
  if(!turretTurn)g.rearView=p.gear==='R';
 }
 const ahead=nearestAhead(g);
 if(p.gear!=='R'&&p.acc&&!brake&&!gas){
  const target=Math.min(ROAD.speedLimit/3.6,g.car.max);
  let desired=target;
  if(ahead&&ahead.gap<95)desired=Math.max(0,Math.min(target,ahead.car.v+(ahead.gap-(Math.max(5,g.car.length*.52)+p.v*(g.vehicle==='bus'?2.0:g.vehicle==='tank'?1.9:1.7)))*.30));
  const diff=desired-p.v;gas=clamp(diff*.35,0,1);brake=clamp(-diff*.40,0,1);
 }
 if(input.brake)p.acc=false;
 let acceleration=gas*g.car.accel*wet*(1-.45*p.damage/100)-brake*g.car.brake*wet-(.14+.0008*p.v*p.v);
 // Clamp below to zero, including the last fraction of a metre per second.
 const rev=p.gear==='R';p.braking=brake>0;const prevV=p.v;p.v=clamp(p.v+acceleration*dt,0,rev?4.2:g.car.max);
 if(!rev&&brake&&prevV>9&&acceleration<-5.6&&g.time-g.lastBrake>1.7){p.hardBrakes++;p.comfort=clamp(p.comfort-3,0,100);g.lastBrake=g.time;p.score-=5;}
 // Directional movement: the body rotates, and movement follows its heading.
 const steer=(input.right?1:0)-(input.left?1:0),oldX=p.x,oldS=p.s;
 const maxYaw=clamp(g.car.steer/(Math.max(3,p.v)*.82),.09,.48);
 const targetYaw=steer*maxYaw*(rev?-1:1)*wet;
 p.yaw=lerp(p.yaw||0,targetYaw,Math.min(1,dt*(1.9+Math.min(4,p.v*.18))));
 const headingSpeed=p.v*(rev?-1:1);p.latV=Math.sin(p.yaw)*headingSpeed;
 p.x+=p.latV*dt;p.s+=Math.cos(p.yaw)*headingSpeed*dt;
 const lateralLimit=ROAD.drivableWidth/2-p.width/2-.07,wasOn=p.onSidewalk;
 p.groundY=lerp(p.groundY||0,sidewalkHeight(p.x,p.s,p.width),Math.min(1,dt*8));
 p.onSidewalk=Math.abs(p.x)+p.width/2>3.82;
 if(p.onSidewalk){p.v*=Math.pow(.84,dt);if(!wasOn){g.notification='已駛上路肩／人行走道';g.nt=1.7;p.comfort=clamp(p.comfort-3,0,100);}}
 if(Math.abs(p.x)>lateralLimit){p.x=clamp(p.x,-lateralLimit,lateralLimit);p.yaw*=.25;p.latV=0;p.v*=Math.pow(.69,dt);if(g.hitCooldown===0&&p.v>1.5){p.score-=35;p.damage=clamp(p.damage+6,0,100);p.damageSide=clamp((p.damageSide||0)+12,0,100);g.hitCooldown=1.2;g.notification='擦撞側牆／護欄';g.nt=2;contactSound(g,'wall',Math.max(1,p.v*.32),p.x+Math.sign(p.x)*p.width*.5,p.s);}}
 if(p.s<ROAD.reverseBoundary){p.s=ROAD.reverseBoundary;p.v=0;if(g.nt<.3){g.notification='已到試玩路段起點';g.nt=1.5;}}
 if(blocksVehicle(g,p,p.x,p.s,p.yaw)){p.x=oldX;p.s=oldS;p.v=0;p.latV=0;p.yaw*=.25;if(g.nt<.4){g.notification='行人靠近 · 煞停避讓';g.nt=1.8;}}
 let hit=null;
 for(const c of g.cars){if((c.airY||0)>g.car.height+.1)continue;if(Math.abs(c.s-p.s)<(c.length+p.length)/2+2&&Math.abs(c.x-p.x)<(c.width+p.width)/2+2&&intersects(p,c)){hit=c;break;}}
 if(hit){
  const ex=extent(p),eh=extent(hit),sideHit=Math.abs(hit.x-oldX)>=(hit.width+p.width)/2-.10&&Math.abs(hit.s-oldS)<(hit.length+p.length)/2;
  const closing=Math.max(Math.abs((rev?-p.v:p.v)-hit.v),Math.abs(p.latV)*1.8);
  p.x=oldX;p.s=oldS;p.latV=0;
  if(sideHit)p.yaw*=.3;
  else if(!rev&&hit.s>=oldS)p.s=Math.max(oldS,Math.min(p.s,hit.s-eh.z-ex.z-.12));
  else if(rev&&hit.s<=oldS)p.s=Math.min(oldS,Math.max(p.s,hit.s+eh.z+ex.z+.12));
  if(g.hitCooldown===0){const severity=applyImpact(g,hit,p,closing,sideHit,rev);p.collisions++;p.score-=Math.round(60+severity*90);p.comfort=clamp(p.comfort-8-severity*10,0,100);g.hitCooldown=1.2;g.notification=hit.crash?.rolling?'猛烈碰撞 · 車輛翻覆':hit.crash?'碰撞 · 車體損壞':'擦撞 · 車體損壞';g.nt=2.4;}
  p.v=rev?0:Math.min(p.v,Math.max(0,hit.v*.62));
 }
 separatePedestrians(g);
 if(rev)p.reverseDistance+=Math.max(0,oldS-p.s);
 const inTunnel=p.s>=ROAD.portalIn&&p.s<=ROAD.portalOut,overLine=inTunnel&&Math.abs(p.x)<p.width/2+.12;
 if(overLine&&!p.centerLine){p.laneViolations++;p.score-=55;if(!hit){g.notification='雪隧雙白實線 · 禁止變換車道';g.nt=2.5;}}
 p.centerLine=overLine;g.blockedLanes=laneBlockCount(g);
 g.waitingBehind=g.cars.filter(c=>c.s<p.s&&c.s>p.s-150&&(c.wait||0)>1.5).length;
 if(!rev&&p.v>ROAD.speedLimit/3.6+1.5){p.overspeed+=dt;p.score-=dt*4;}
 const safe=nearestAhead(g);if(!rev&&safe&&p.v>3&&safe.gap<p.v*1.0){p.closeTime+=dt;p.score-=dt*2.5;}
 if(Math.abs(p.latV)>2.2&&p.v>22)p.comfort=clamp(p.comfort-dt*.6,0,100);
 p.score=clamp(p.score,0,1000);
 const visible=g.cars.filter(c=>c.s>p.s&&c.s<p.s+300);
 g.flow=visible.length?visible.reduce((a,c)=>a+c.v,0)/visible.length:Math.max(p.v,g.conf.desired);
 if(g.time-g.lastSample>=1){g.lastSample=g.time;g.history.push({t:Math.round(g.time),speed:p.v*3.6,flow:g.flow*3.6});if(g.history.length>240)g.history.shift();}
 if(p.s>=ROAD.length){p.s=ROAD.length;g.finished=true;g.phase='finished';}
}
export function result(g){const p=g.player;return {score:Math.round(p.score),time:Math.round(g.time),distance:Math.max(0,Math.round(p.s)),reverseDistance:Math.round(p.reverseDistance),collisions:p.collisions,comfort:Math.round(p.comfort),over:Math.round(p.overspeed),close:Math.round(p.closeTime),shots:g.shots,destroyed:g.destroyed,frightened:g.frightened||0,fearSpread:g.fearSpread||0,laneViolations:p.laneViolations,honks:g.honks,events:g.world?.stats.events||0,npcCrashes:g.world?.stats.crashes||0,resolved:g.world?.stats.resolved||0,grade:p.score>=950?'S':p.score>=850?'A':p.score>=700?'B':'C'};}
