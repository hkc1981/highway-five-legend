// Local autonomous traffic sandbox. All positions, incident times, vehicles and
// responses are invented game state, not live highway reports or real procedures.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),LANES=[-1.75,1.75];
const TITLES={ghost:'幽靈塞車',conflict:'駕駛互不相讓',brakewave:'突然急煞',crash:'連環追撞',blast:'車輛爆炸',breakdown:'車輛拋錨',tire:'車胎爆裂',outage:'隧道照明故障'};
const ROLES={police:{operator:'警車',brand:'道路警察',model:'巡邏車',profile:'sedan',kind:'car',length:4.72,width:1.86,height:1.52,color:'#eff2ed'},ambulance:{operator:'救護車',brand:'緊急救護',model:'救護車',profile:'van',kind:'car',length:5.3,width:2.0,height:2.13,color:'#f3f2df'},fire:{operator:'消防車',brand:'消防救援',model:'救援車',profile:'delivery',kind:'truck',truck:true,length:7.4,width:2.42,height:3.12,color:'#b43132'}};
const DECK=['ghost','conflict','brakewave','breakdown','tire','outage'];
function randomGenerator(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function createTrafficWorld(seed=1,mode='dynamic'){
 const random=randomGenerator(seed);
 return {enabled:mode!=='classic',mode,random,seq:0,incidents:[],history:[],deck:shuffle([...DECK],random),tick:0,nextEvent:5+random()*4,stats:{events:0,crashes:0,resolved:0,dispatched:0,arrived:0,conflicts:0,exits:0,reroutes:0},nextSocial:0,nextCollision:0};
}
export function driverTraits(c){
 if(c.traits)return c.traits;
 // Independent personality dimensions; deterministic for repeatability and no remote AI required.
 const h=(salt)=>((Math.imul((c.id+1)^(salt*9311),2654435761)>>>0)%1000)/999;
 return c.traits={attention:.48+h(2)*.52,patience:.38+h(5)*.62,assertiveness:.20+h(9)*.8,caution:.43+h(11)*.57};
}
export function recordTraffic(g,type,text,s,lane=null,detail=''){
 const w=g.world;if(!w?.enabled)return;
 w.history.unshift({id:++w.seq,time:g.time,type,text,s,lane,detail});if(w.history.length>48)w.history.length=48;
}
function near(g,c){return Math.abs(c.s-g.player.s)<420;}
function canUse(c){return !c.emergency&&!c.crash&&!c.wrecked&&!c.incidentId&&!c.driverOutside&&c.kind!=='tank';}
function pickCar(g,type){
 const p=g.player.s,w=g.world;const list=g.cars.filter(c=>canUse(c)&&c.s>p+35&&c.s<p+240&&c.s<2470-35);
 if(!list.length)return null;
 // Prefer a moving vehicle, near enough to take part in the player's encounter.
 const available=list.filter(c=>type==='ghost'||type==='conflict'||c.v>3);
 const risky=type==='brakewave'?available.filter(c=>g.cars.some(o=>o.lane===c.lane&&o.s<c.s&&c.s-o.s<29&&o.v>5&&driverTraits(o).attention<.73)):[];
 const riskier=risky.filter(c=>g.cars.some(o=>o.lane===c.lane&&o.s<c.s&&c.s-o.s<20&&o.v>8&&driverTraits(o).assertiveness>.52)); 
 const pool=(riskier.length?riskier:risky.length?risky:available.length?available:list).sort((a,b)=>Math.abs(a.s-p-95)-Math.abs(b.s-p-95));
 return pool[Math.floor(w.random()*Math.min(pool.length,3))];
}
function addIncident(g,type,s,lane,cars=[],duration=14){
 const w=g.world,ev={id:++w.seq,type,title:TITLES[type],s,lane,ids:cars.map(c=>c.id),stage:'active',started:g.time,duration,responders:[],pending:[],createdAt:g.time,lastS:s,cleared:false};
 w.incidents.push(ev);w.stats.events++;recordTraffic(g,type,ev.title,s,lane);
 return ev;
}
function setCause(c,ev){c.incidentId=ev.id;c.eventCause=ev.type;c.eventStart=ev.started;c.mood='驚慌';}
export function startTrafficIncident(g,type,selected=null){
 const w=g.world;if(!w?.enabled||!DECK.includes(type))return null;
 if(type==='outage'){
  if(w.incidents.some(e=>e.type==='outage'&&!e.cleared))return null;
  const start=clamp(Math.round((g.player.s+80)/13)*13,170,2220);
  const ev=addIncident(g,type,start,null,[],20+w.random()*8);ev.endS=Math.min(2460,start+190+w.random()*80);return ev;
 }
 const c=selected||pickCar(g,type);if(!c||!canUse(c))return null;
 if(type==='conflict'){
  const other=g.cars.filter(v=>canUse(v)&&v.lane!==c.lane&&Math.abs(v.s-c.s)<65).sort((a,b)=>Math.abs(a.s-c.s)-Math.abs(b.s-c.s))[0];
  if(!other)return null;
  const ev=addIncident(g,type,Math.min(c.s,other.s),null,[c,other],11+w.random()*8);
  for(const a of [c,other]){setCause(a,ev);a.conflictPartner=a===c?other.id:c.id;a.mood='不爽';a.frustration=.75;}
  w.stats.conflicts++;return ev;
 }
 const ev=addIncident(g,type,c.s,c.lane,[c],type==='ghost'?10+w.random()*11:type==='brakewave'?5+w.random()*4:14+w.random()*6);
 setCause(c,ev);
 if(type==='breakdown'||type==='tire'){c.disabled=true;c.hazard=true;ev.pending=['police'];ev.dispatchAt=g.time+5;}
 if(type==='tire'){c.flatTire=true;c.damageSide=Math.max(c.damageSide||0,12);c.damage=Math.max(c.damage||0,10);}
 if(type==='brakewave'){c.suddenBrakeUntil=g.time+4.8;c.hazard=true;}
 return ev;
}
export function trafficLightAt(g,s){
 const ev=g.world?.incidents.find(e=>e.type==='outage'&&!e.cleared&&s>=e.s&&s<=e.endS);
 if(!ev)return 1;
 const age=g.time-ev.started,edge=Math.min(1,(s-ev.s)/12,(ev.endS-s)/12);
 const amount=clamp(Math.min(age*1.5,(ev.duration-age)*.8),0,1)*clamp(edge,0,1);
 return 1-.78*amount;
}
export function activeOutage(g){return g.world?.incidents.find(e=>e.type==='outage'&&!e.cleared)||null;}
export function eventSpeed(g,c){
 if(!g.world?.enabled)return null;
 if(c.emergency){
  const ev=g.world.incidents.find(e=>e.id===c.responseTo&&!e.cleared);
  if(!ev)return c.desired;
  if(c.parked)return 0;
  return Math.min(c.desired,Math.max(0,(ev.s-c.s-13-c.responseIndex*10)*.42));
 }
 if(c.disabled||c.wrecked)return 0;
 if(c.eventCause==='ghost')return 2.0+Math.max(0,Math.sin((g.time-c.eventStart)*.6))*2.0;
 if(c.eventCause==='conflict')return 3.5+6*driverTraits(c).assertiveness;
 if(c.eventCause==='brakewave')return g.time<c.suddenBrakeUntil?0:7;
 return null;
}
export function registerBlastIncident(g,wreck){
 const w=g.world;if(!w?.enabled)return null;
 const ev=addIncident(g,'blast',wreck.s,wreck.lane,[wreck],22);
 wreck.incidentId=ev.id;wreck.eventCause='blast';ev.pending=['police','fire'];ev.dispatchAt=g.time+3.6;return ev;
}
export function registerTrafficCrash(g,a,b,speed){
 const w=g.world;if(!w?.enabled)return null;
 let ev=w.incidents.find(e=>!e.cleared&&e.type==='crash'&&Math.abs(e.s-a.s)<50);
 if(!ev){ev=addIncident(g,'crash',Math.max(a.s,b.s),b.lane??a.lane,[a,b],21);ev.pending=['police','ambulance'];if(speed>9||w.random()<.4)ev.pending.push('fire');ev.dispatchAt=g.time+4;}
 else{for(const c of [a,b])if(!ev.ids.includes(c.id))ev.ids.push(c.id);if(ev.ids.length>=3&&!ev.responders.some(r=>r.role==='fire')&&!ev.pending.includes('fire'))ev.pending.push('fire');recordTraffic(g,'crash','事故擴大：'+ev.ids.length+' 輛車',Math.max(a.s,b.s),b.lane??a.lane);}
 for(const c of [a,b]){c.disabled=true;c.hazard=true;c.incidentId=ev.id;c.eventCause='crash';c.mood='驚慌';c.laneTarget=null;}
 w.stats.crashes++;return ev;
}
function clearIncident(g,ev){
 if(ev.cleared)return;ev.cleared=true;ev.stage='cleared';ev.finishedAt=g.time;g.world.stats.resolved++;
 const all=new Set(ev.ids);
 for(const c of g.cars){if(c.incidentId!==ev.id)continue;
  c.disabled=false;c.hazard=false;c.eventCause=null;c.incidentId=null;c.conflictPartner=null;c.suddenBrakeUntil=0;c.frustration=0;
  if(c.flatTire){c.flatTire=false;c.desired=Math.min(c.desired,12);}
  if(c.damage>28)c.desired=Math.min(c.desired,12);
 }
 // Severely damaged NPC wrecks leave the road at the conclusion of the simulated recovery.
 if(ev.type==='crash'||ev.type==='blast')g.cars=g.cars.filter(c=>!(all.has(c.id)&&(c.wrecked||c.damage>=50)&&!c.emergency));
 for(const c of g.cars){if(c.responseTo===ev.id){c.parked=false;c.responseTo=null;c.hazard=false;c.sirenUntil=g.time+2;}}
 recordTraffic(g,'resolved',ev.title+' · 恢復通行',ev.s,ev.lane);
}
function gapFor(g,c,lane,frontMin=4,rearMin=4){
 const x=LANES[lane],vs=g.cars;
 for(const o of vs){if(c===o||o.airY>1.6)continue;
  if(Math.abs(o.x-x)>(o.width+c.width)/2+.28&&o.laneTarget!==lane)continue;
  const ds=o.s-c.s,gap=Math.abs(ds)-(o.length+c.length)/2;
  if(ds>=0?gap<frontMin:gap<rearMin+Math.max(0,o.v-c.v)*.7)return false;
 }
 const p=g.player,ds=p.s-c.s;
 if(Math.abs(p.x-x)<(p.width+c.width)/2+.36&&Math.abs(ds)<(p.length+c.length)/2+Math.max(frontMin,rearMin)+3)return false;
 return true;
}
function dispatch(g,ev,role){
 const v=ROLES[role],p=g.player;
 const site=Math.min(ev.s-60,p.s-35);
 let placement=null;
 // A visible response vehicle joins the road at a collision-free position, not on top of another vehicle.
 for(let off=0;off<160&&!placement;off+=12)for(const lane of [ev.lane===0?1:0,ev.lane===0?0:1]){
  const s=Math.max(-190,site-off),c={...v,s,x:LANES[lane],lane,v:11};
  if(gapFor(g,c,lane,7,8)){placement=c;break;}
 }
 if(!placement)return false;
 const id=g.nextTrafficId++;
 const c={...placement,id,desired:Math.min(23,role==='fire'?19:23),trim:2,variant:5,emergency:role,responseTo:ev.id,responseIndex:ev.responders.length,siren:true,brake:false,temper:1.18,driverStyle:id%8,persona:{label:'救援',honk:20,exit:1e6,gesture:'observe'},mood:'執勤'};
 g.cars.push(c);ev.responders.push({id,role,arrived:false,dispatchTime:g.time});g.world.stats.dispatched++;
 recordTraffic(g,'response',v.operator+' 出動',c.s,c.lane,ev.title);return true;
}
function maintainEvent(g,ev){
 if(ev.cleared)return;
 const age=g.time-ev.started;
 if(ev.type==='outage'){if(age>=ev.duration)clearIncident(g,ev);return;}
 const affected=g.cars.filter(c=>c.incidentId===ev.id);
 if(affected.length)ev.s=Math.max(...affected.map(c=>c.s));
 if(!affected.length){if(ev.ids.some(id=>g.cars.some(c=>c.id===id&&c.eventCause==='crash'))){ev.cleared=true;ev.stage='cleared';ev.finishedAt=g.time;g.world.stats.resolved++;recordTraffic(g,'crash',ev.title+' · 演變成事故',ev.s,ev.lane);}else clearIncident(g,ev);return;}
 if(['ghost','conflict','brakewave'].includes(ev.type)){
  if(age>=ev.duration)clearIncident(g,ev);
  return;
 }
 if(ev.stage==='active'&&g.time>=ev.dispatchAt)ev.stage='responding';
 if(ev.stage==='responding'&&ev.pending.length&&g.time>=ev.dispatchAt){
  if(dispatch(g,ev,ev.pending[0])){ev.pending.shift();ev.dispatchAt=g.time+2.2;}
  else ev.dispatchAt=g.time+1.5;
 }
 for(const r of ev.responders){
  const c=g.cars.find(v=>v.id===r.id);if(!c||r.arrived)continue;
  if(c.s>=ev.s-22-c.responseIndex*10&&c.s<=ev.s+15){r.arrived=true;c.parked=true;c.siren=false;c.hazard=true;g.world.stats.arrived++;recordTraffic(g,'response',c.operator+' 抵達現場',c.s,c.lane,ev.title);}
 }
 if(ev.stage==='responding'&&ev.responders.some(r=>r.arrived)&&age>=ev.duration&&!ev.pending.length){ev.stage='clearing';ev.clearAt=g.time+5;recordTraffic(g,'response','現場處理中',ev.s,ev.lane);}
 // Bounded recovery prevents permanent deadlock when a player blocks the entire road.
 if(age>48&&ev.stage!=='clearing'){ev.stage='clearing';ev.clearAt=g.time+3;recordTraffic(g,'response','道路管制處理中',ev.s,ev.lane);}
 if(ev.stage==='clearing'&&g.time>=ev.clearAt)clearIncident(g,ev);
}
export function updateTrafficWorld(g,dt){
 const w=g.world;if(!w?.enabled)return;
 w.tick+=dt;if(w.tick<.20)return;const elapsed=w.tick;w.tick=0;
 for(const ev of w.incidents)maintainEvent(g,ev);
 w.incidents=w.incidents.filter(e=>!e.cleared||g.time-e.finishedAt<8);
 // A serious player- or NPC-induced wreck becomes a persistent incident.
 for(const c of g.cars){if(c.wrecked&&!c.emergency&&!c.incidentId&&near(g,c)){const ev=addIncident(g,'crash',c.s,c.lane,[c],16);setCause(c,ev);c.disabled=true;c.hazard=true;ev.pending=['police','ambulance','fire'];ev.dispatchAt=g.time+4;break;}}
 if(g.time>=w.nextEvent&&g.player.s<2350&&w.incidents.filter(e=>!e.cleared).length<2){
  let ev=null;
  if(!w.deck.length)w.deck=shuffle([...DECK],w.random);
  const type=w.deck[0];ev=startTrafficIncident(g,type);
  if(ev){w.deck.shift();w.nextEvent=g.time+(w.mode==='busy'?11:18)+w.random()*10;}
  else{w.deck.push(w.deck.shift());w.nextEvent=g.time+3;}
 }
 // Wait time, temperament, caution and available space generate independent actions.
 for(const c of g.cars){
  if(!near(g,c))continue;const t=driverTraits(c);
  c.frustration=clamp((c.frustration||0)+((c.wait||0)>1.5?elapsed*(.028+.045*(1-t.patience)):-elapsed*.032),0,1);
  c.mood=c.emergency?'執勤':c.disabled?'驚慌':(c.fear||0)>.74?'恐慌':(c.fear||0)>.42?'害怕':c.frustration>.72?'火大':c.frustration>.35?'不耐':(c.wait||0)>1?'等待':'冷靜';
  if(c.disabled||c.wrecked||c.crash||c.driverOutside||c.parked||c.laneTarget!=null||g.time<(c.nextLaneTry||0))continue;
  const leader=g.cars.filter(o=>o!==c&&o.s>c.s&&o.s-c.s<40&&Math.abs(o.x-c.x)<(o.width+c.width)/2+.18).sort((a,b)=>a.s-b.s)[0];
  const blocked=leader&&(leader.disabled||leader.wrecked||leader.v<(c.emergency?5:1.1));
  const yielding=!c.emergency&&g.cars.some(o=>o.emergency&&o.siren&&o.lane===c.lane&&o.s<c.s&&c.s-o.s<55);
  c.yielding=yielding;
  const afraid=(c.fear||0)>.42;const impatient=afraid||(c.wait||0)>4&&t.assertiveness>.52&&c.frustration>.20;
  // Ordinary drivers only try to pass a real obstruction; responders try to move through queued traffic.
  if(!yielding&&(!blocked||(!c.emergency&&!impatient)))continue;
  c.nextLaneTry=g.time+1.5+w.random()*2;
  const lane=1-c.lane;
  if(gapFor(g,c,lane,7+3*t.caution,7+4*t.caution)){
   c.laneTarget=lane;c.turnSignal=lane===0?-1:1;c.changeReason=c.emergency?'救援通行':yielding?'禮讓救援':afraid?'恐懼避讓':'繞過障礙';w.stats.reroutes++;
   if(!c.emergency&&g.time>w.nextSocial){recordTraffic(g,'reroute',yielding?'車輛禮讓救援':afraid?'恐慌車輛避讓':'車輛嘗試繞過障礙',c.s,c.lane);w.nextSocial=g.time+4;}
  }else if(!c.emergency&&c.frustration>.65&&g.time>w.nextSocial){
   recordTraffic(g,'conflict','兩車互不相讓',c.s,c.lane);w.stats.conflicts++;w.nextSocial=g.time+6;
  }
 }
}
export function advanceNpcLane(g,c,dt){
 if(!g.world?.enabled||c.laneTarget==null)return;
 const lane=c.laneTarget,target=LANES[lane],dir=Math.sign(target-c.x);
 if(c.disabled||c.crash||c.wrecked){c.laneTarget=null;c.turnSignal=0;return;}
 if(!gapFor(g,c,lane,2.2,2.6))return; // Wait instead of moving laterally into another vehicle.
 c.x+=dir*Math.min(Math.abs(target-c.x),dt*(c.emergency?1.6:1.1));c.yaw=dir*.10;
 if(Math.abs(target-c.x)<.015){c.x=target;c.lane=lane;c.laneTarget=null;c.turnSignal=0;c.nextLaneTry=g.time+9;}
}
export function trafficSummary(g){
 const w=g.world;if(!w?.enabled)return {incidents:[],latest:null};
 const active=w.incidents.filter(e=>!e.cleared).sort((a,b)=>Math.abs(a.s-g.player.s)-Math.abs(b.s-g.player.s));
 return {incidents:active,latest:w.history[0]||null,stats:w.stats};
}
