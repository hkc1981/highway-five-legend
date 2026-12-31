// Local game AI: fear is a persistent, decaying state, not a graphical-only animation.
import {driverTraits,recordTraffic} from './traffic-events.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function fright(g,c,value,direct=false){
 if(c.burnt||c.wrecked)return;
 const t=driverTraits(c),before=c.fear||0;
 value=clamp(value*(c.emergency?.35:.85+.3*t.caution),0,1);
 if(value<=before)return;
 c.fear=value;c.fearState=value>.74?'panic':value>.42?'alarm':'cautious';
 c.fearSource=direct?'爆炸':'周遭車流';c.fearAt=g.time;
 if(before<.42&&value>=.42){g.frightened=(g.frightened||0)+1;
  if(!direct)g.fearSpread=(g.fearSpread||0)+1;}
 if(value>.74&&before<.74)c.shockUntil=g.time+.55+t.caution*1.2;
 if(c.driverOutside){c.driverMode='return';c.driverClock=0;}
}
export function witnessBlast(g,e){
 for(const c of g.cars){if(c.burnt||c.wrecked)continue;
  const ds=e.s-c.s,d=Math.hypot(ds,e.x-c.x);
  if(d>115)continue;
  const t=driverTraits(c),vision=ds>=-8?1:.58,hearing=.45*(1-d/115),
   visual=vision*Math.max(0,1-d/94)*(.82+.24*t.attention);
  fright(g,c,Math.min(1,visual+hearing),true);
 }
 g.fearPulseUntil=g.time+2;
 recordTraffic(g,'panic','目擊爆炸 · 車流恐慌',e.s,null,'急煞、避讓與撤離');
}
export function updateFear(g,dt){
 if(g.vehicle!=='tank'&&!g.fearActive)return;
 g.fearTick=(g.fearTick||0)+dt;if(g.fearTick<.18)return;
 const elapsed=g.fearTick;g.fearTick=0;
 const local=g.cars.filter(c=>!c.burnt&&Math.abs(c.s-g.player.s)<400);
 const frightened=local.filter(c=>(c.fear||0)>.35);
 for(const c of local){
  const t=driverTraits(c);c.fear=Math.max(0,(c.fear||0)-elapsed*(.024+.023*(1-t.caution)));
  let influence=0;
  for(const o of frightened){if(o===c)continue;const dist=Math.hypot(o.s-c.s,o.x-c.x);
   if(dist>48)continue;
   const forward=o.s>=c.s?1:.46,brake=o.brake||o.v<2?1:.66;
   influence=Math.max(influence,(o.fear||0)*Math.max(0,1-dist/55)*forward*brake*.78);
  }
  if(influence>(c.fear||0)+.07)fright(g,c,c.fear+(influence-c.fear)*Math.min(1,elapsed*2.1),false);
  c.fearState=c.fear>.74?'panic':c.fear>.42?'alarm':c.fear>.12?'cautious':'calm';
  if(c.fear>.42)c.mood=c.fear>.74?'恐慌':'害怕';else if(c.fear>.12)c.mood='警戒';
 }
 g.fearActive=local.some(c=>c.fear>.06);
}
export function fearSpeed(g,c,desired){
 if(c.burnt||c.wrecked)return 0;
 const f=c.fear||0;if(f<.1||c.emergency)return desired;
 if(g.time<(c.shockUntil||0))return 0;
 return Math.min(desired,desired*(1-.72*f));
}
