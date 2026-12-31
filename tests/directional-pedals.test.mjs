import assert from 'node:assert/strict';
import {createGame,step,VEHICLES,SCENARIOS,ROAD} from '../dist/engine.mjs';
import {InputState,mobileDriveState} from '../dist/controls.mjs';
const tick=1/60;
function create(scenario='night',vehicle='sedan'){const g=createGame(scenario,vehicle);g.phase='running';g.streaming=false;g.cars=[];g.player.s=100;return g;}
function advance(g,seconds,input){for(let n=0;n<seconds/tick;n++)step(g,input,tick);}
for(const scenario of Object.keys(SCENARIOS))for(const vehicle of Object.keys(VEHICLES)){
 const g=create(scenario,vehicle),p=g.player;
 advance(g,1.5,{forward:true});assert(p.v>0&&p.gear==='D');
 const speed=p.v,s=p.s;
 step(g,{reverse:true},tick);
 assert(p.gear==='D'&&p.v<speed&&p.s>=s&&p.braking);
 // The reversal cannot teleport or instantaneously invert the velocity.
 let stopped=false;
 for(let i=0;i<500&&p.gear==='D';i++){
  const before=p.v;step(g,{reverse:true},tick);
  if(p.gear==='R'){assert.equal(before,0);assert(stopped);break;}
  assert(p.v<=before);if(p.v===0)stopped=true;
 }
 assert(stopped&&p.gear==='R'&&g.rearView);const startReverse=p.s;
 advance(g,1,{reverse:true});assert(p.s<startReverse&&p.v>0&&p.v<=4.2);
 const backwardsSpeed=p.v;step(g,{forward:true},tick);assert(p.gear==='R'&&p.v<backwardsSpeed);
 for(let i=0;i<500&&p.gear==='R';i++){const before=p.v;step(g,{forward:true},tick);if(p.gear==='D')assert.equal(before,0);}
 assert(p.gear==='D'&&!g.rearView);
 const forwardS=p.s;advance(g,1,{forward:true});assert(p.s>forwardS);
}
let g=create();g.player.acc=true;advance(g,1,{reverse:true});assert(!g.player.acc&&g.player.gear==='R'&&g.player.s<100);
let s=g.player.s;advance(g,2,{forward:true,reverse:true});assert.equal(g.player.v,0);assert(g.player.gear==='R');assert(g.player.s<=s);
s=g.player.s;advance(g,1,{});assert.equal(g.player.s,s);assert.equal(g.player.v,0);
g=create();g.player.v=5;g.player.acc=true;advance(g,.1,{reverse:true});assert(!g.player.acc&&g.player.gear==='D');advance(g,1,{});assert(g.player.gear==='D');
g=create();g.player.s=ROAD.reverseBoundary;advance(g,1,{reverse:true});assert.equal(g.player.s,ROAD.reverseBoundary);assert.equal(g.player.v,0);
console.log('Directional pedals: all scenario/vehicle pairs, exact stop before gear reversal, ACC cancellation, both pressed, release, and route boundary PASS.');

// Two independent held fingers must brake in BOTH directions, including at rest.
for(const gear of ['D','R']){
 const g=create(),p=g.player;p.gear=gear;p.v=3;p.acc=gear==='D';g.rearView=gear==='R';
 const keys=new InputState(['forward','reverse','left','right']);
 keys.set('pointer:1','forward');keys.set('pointer:2','reverse');keys.set('pointer:3','left');
 const originalS=p.s;
 for(let i=0;i<180;i++){
  const before=p.v;step(g,keys.value,tick);assert.equal(p.gear,gear);
  assert(p.v<=before&&p.braking&&!p.acc);assert.equal(g.rearView,gear==='R');
 }
 assert.equal(p.v,0);assert.equal(mobileDriveState(p,keys.value).label,'煞車');
 assert(gear==='D'?p.s>=originalS:p.s<=originalS);assert(keys.value.left);
 // Release only the matching-direction pedal. Opposite pedal is still held.
 keys.release(gear==='D'?'pointer:1':'pointer:2');step(g,keys.value,tick);
 assert.equal(p.gear,gear==='D'?'R':'D');assert(p.v>0);
 assert.equal(g.rearView,gear==='D');assert(keys.value.left);
 keys.clear();
}
// Restore automatic view from a manual override while driving or braking.
g=create();g.rearView=true;g.player.v=3;step(g,{reverse:true},tick);assert(!g.rearView&&g.player.gear==='D');
g.player.gear='R';g.player.v=1;g.rearView=false;step(g,{forward:true},tick);assert(g.rearView&&g.player.gear==='R');
g.rearView=false;step(g,{reverse:true},tick);assert(g.rearView&&g.player.gear==='R');
g=create('night','tank');g.player.gear='R';g.player.v=1;g.rearView=true;
step(g,{reverse:true,turretRight:true},tick);assert(!g.rearView&&g.player.turretAngle>0);
step(g,{reverse:true},tick);assert(g.rearView); // deliberate aim override stops when turret input is released
assert.equal(mobileDriveState({gear:'D',v:0,braking:false},{}).label,'停車');
assert.equal(mobileDriveState({gear:'D',v:2,braking:false},{forward:true}).label,'前進');
assert.equal(mobileDriveState({gear:'R',v:2,braking:false},{reverse:true}).label,'倒退');
assert.equal(mobileDriveState({gear:'R',v:2,braking:false},{forward:true}).forwardHint,'煞車中');
console.log('Mobile pedals: both directions + two-finger hold/release, automatic camera recovery and turret override PASS.');
