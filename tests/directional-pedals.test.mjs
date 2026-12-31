import assert from 'node:assert/strict';
import {createGame,step,VEHICLES,SCENARIOS,ROAD} from '../dist/engine.mjs';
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
