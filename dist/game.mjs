import {paintVehiclePreview} from './vehicle-preview.mjs';
import {COLORS,catalogFor} from './catalog.mjs';
import {createGame,step,nearestAhead,nearestBehind,switchGear,result,ROAD,SCENARIOS,VEHICLES,fireTank} from './engine.mjs';
import {Renderer} from './render.mjs';
import {drawMap} from './map.mjs';
import {trafficSummary} from './traffic-events.mjs';
import {parseTerrain,addTerrain,clearTerrain,terrainInfo} from './geodata.mjs';
import {collisionAudioCue} from './collision-audio.mjs';
import {InputState,mobileLayout,renderProfile,mobileDriveState} from './controls.mjs';
const $=id=>document.getElementById(id), view=new Renderer($('world'));
const controls=new InputState(['gas','brake','forward','reverse','left','right','fire','turretLeft','turretRight']),input=controls.value;
const mapping={ArrowUp:'gas',w:'gas',ArrowDown:'brake',s:'brake',ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',q:'turretLeft',e:'turretRight'};
let chosen='holiday',g=createGame(),last=performance.now(),lastHud=0,accumulator=0,audio=null,sound=false;
let preview=true,mapMode='near',lastShots=0,lastDestroyed=0,lastHonks=0;
let mobile=false,mapCollapsed=false,quality='auto',renderScale=1.0,lastDraw=-Infinity,drawDirty=true,renderCost=0,qualityCheck=0;
try{const q=localStorage.getItem('g5-quality');if(['auto','high','ultra','smooth','compat'].includes(q))quality=q;}catch{}
const pointerGroups=new Map();
function paintControls(){
 document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('held',!!input[b.dataset.key]));
 if(mobile&&!preview)paintDriveStatus();
}
function paintDriveStatus(){
 const d=mobileDriveState(g.player,input),status=$('mobileGear');
 status.textContent=d.label;status.classList.toggle('reversing',d.reverse&&!d.braking);status.classList.toggle('braking',d.braking);
 $('reverseHint').textContent=d.reverseHint;$('forwardHint').textContent=d.forwardHint;
 $('pedalPair').classList.toggle('is-braking',d.braking);
}
function clearInput(){controls.clear();pointerGroups.clear();paintControls();}
function invalidate(){drawDirty=true;}
function resizeLayout(){const rect=$('app').getBoundingClientRect(),next=mobileLayout(rect.width,rect.height,matchMedia('(pointer:coarse)').matches);if(next!==mobile){mobile=next;clearInput();if(!mobile)setMapCollapsed(false);else if(!preview){g.rearView=g.player.gear==='R';setMapCollapsed(rect.height<501);}}$('app').classList.toggle('mobile-layout',mobile);$('gearBig').disabled=mobile;$('vehicleGear').disabled=mobile;view.mobile=mobile;view.profile=renderProfile(mobile,quality,renderScale);view.resize();invalidate();if(!preview)hud(true);}
function setMapCollapsed(value){mapCollapsed=!!value&&mobile;document.querySelector('.minimap').classList.toggle('hidden',mapCollapsed);setVisible('mapExpand',mapCollapsed);$('mapCollapse').setAttribute('aria-expanded',String(!mapCollapsed));if(!mapCollapsed&&!preview)drawMap($('miniMap'),g,mapMode);}
function setVisible(id,on){$(id).classList.toggle('hidden',!on);}
function currentSpec(){return {brandIndex:Number($('brandSelect').value||0),colorIndex:Number($('paintSelect').value||0)};}
function configureBrands(){document.querySelectorAll('[data-vehicle]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vehicle===$('vehicle').value)));const list=catalogFor(VEHICLES[$('vehicle').value].profile);$('brandSelect').replaceChildren(...list.map((b,i)=>{const o=document.createElement('option');o.value=i;o.textContent=b.label||(b.brand+' '+b.model).trim();return o;}));configurePaint();}
function configurePaint(){const b=catalogFor(VEHICLES[$('vehicle').value].profile)[Number($('brandSelect').value)||0];$('paintSelect').replaceChildren(...b.colors.map(i=>{const o=document.createElement('option');o.value=i;o.textContent=$('vehicle').value==='tank'?'林地迷彩':COLORS[i][0];return o;}));if(b.colors.includes(1))$('paintSelect').value='1';}
function rebuildPreview(){g=createGame(chosen,$('vehicle').value,currentSpec());preview=true;vehicleDescription();updateVehiclePreview();invalidate();}
function start(){const mode=$('eventMode').value;g=createGame(chosen,$('vehicle').value,{...currentSpec(),liveEvents:mode!=='classic',eventMode:mode,eventSeed:(Date.now()^Math.floor(Math.random()*4294967296))>>>0});$('eventHistoryPanel').open=false;g.phase='running';lastShots=0;lastDestroyed=0;lastHonks=0;$('rearBtn').textContent='後視';$('rearBtn').disabled=false;if(mobile||g.car.kind==='bus'||g.car.kind==='tank')g.camera='chase';preview=false;$('app').classList.add('playing');$('app').classList.toggle('tank-playing',g.vehicle==='tank');setMapCollapsed(mobile&&view.h<501);invalidate();accumulator=0;clearInput();$('pauseBtn').textContent='暫停';setVisible('menu',false);setVisible('hud',true);setVisible('tankFire',g.vehicle==='tank');setVisible('pauseOverlay',false);setVisible('resultOverlay',false);$('pauseBtn').disabled=false;$('cameraBtn').disabled=false;hud(true);}
let previewAngle=0,previewUltra=false,previewRequest=0;
function updateVehiclePreview(){
 if(!$('vehiclePreview').open||!g?.car)return;
 const car=g.car,angle=previewAngle,ultra=previewUltra&&car.kind==='car',generation=++previewRequest;
 $('previewUltra').disabled=car.kind!=='car';$('previewUltra').setAttribute('aria-pressed',String(ultra));$('previewUltra').textContent=ultra?'返回一般預覽':'切換超精細（約 10 萬面）';
 $('previewDimensions').textContent=car.length.toFixed(2)+' × '+car.width.toFixed(2)+' × '+car.height.toFixed(2)+' m';
 $('previewFront').setAttribute('aria-pressed',String(angle===0));$('previewRear').setAttribute('aria-pressed',String(angle===1));$('previewSide').setAttribute('aria-pressed',String(angle===2));
 const paint=()=>{if(generation!==previewRequest||!$('vehiclePreview').open||!preview)return;const count=paintVehiclePreview($('vehiclePreviewCanvas'),car,angle,ultra);$('previewMeshInfo').textContent=count?count.toLocaleString('en-US')+' 三角面':'';};
 if(ultra){$('previewMeshInfo').textContent='建立精細曲面中…';requestAnimationFrame(()=>setTimeout(paint,0));}else paint();
}
$('previewUltra').onclick=()=>{previewUltra=!previewUltra;updateVehiclePreview();};
$('vehiclePreview').addEventListener('toggle',updateVehiclePreview);
$('previewFront').onclick=()=>{previewAngle=0;updateVehiclePreview();};
$('previewRear').onclick=()=>{previewAngle=1;updateVehiclePreview();};
$('previewSide').onclick=()=>{previewAngle=2;updateVehiclePreview();};
function vehicleDescription(){const v=g?.car||VEHICLES[$('vehicle').value];$('vehicleDesc').textContent=(v.kind==='car'?(v.brand+' '+v.model+' · 專屬 3D 車體'):v.desc)+' · 最高 '+Math.round(v.max*3.6)+' km/h';setVisible('fireHelp',v.kind==='tank');}
function menu(){if(!$('brandSelect').options.length)configureBrands();vehicleDescription();g=createGame(chosen,$('vehicle').value,currentSpec());g.phase='ready';preview=true;updateVehiclePreview();$('app').classList.remove('playing','tank-playing');setMapCollapsed(false);invalidate();accumulator=0;clearInput();$('pauseBtn').textContent='暫停';setVisible('menu',true);setVisible('hud',false);setVisible('pauseOverlay',false);setVisible('resultOverlay',false);$('pauseBtn').disabled=true;$('cameraBtn').disabled=true;$('rearBtn').disabled=true;}
function pause(){if(g.phase!=='running')return;g.paused=!g.paused;invalidate();accumulator=0;clearInput();setVisible('pauseOverlay',g.paused);if(g.paused)updateEventHistory();$('pauseBtn').textContent=g.paused?'繼續':'暫停';}
function camera(){if(g.phase!=='running')return;g.rearView=mobile&&g.player.gear==='R';g.camera=g.camera==='cockpit'?'chase':'cockpit';invalidate();$('rearBtn').textContent=g.rearView?'前視':'後視';hud(true);}
function rear(){if(g.phase!=='running')return;g.rearView=!g.rearView;invalidate();$('rearBtn').textContent=g.rearView?'前視':'後視';hud(true);}
function gear(){if(mobile)return;if(switchGear(g)){clearInput();g.rearView=g.player.gear==='R';invalidate();$('rearBtn').textContent=g.rearView?'前視':'後視';}hud(true);}
function acc(){if(g.phase!=='running'||g.paused||g.player.gear==='R')return;g.player.acc=!g.player.acc;hud(true);}
function time(t){const n=Math.floor(t);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function updateEventHistory(){
 const list=$('eventHistory'),entries=g.world?.history||[];list.replaceChildren(...(entries.length?entries.slice(0,20).map(e=>{const li=document.createElement('li');li.textContent=time(e.time)+' · '+e.text+(e.detail?'／'+e.detail:'');return li;}):[Object.assign(document.createElement('li'),{textContent:'目前沒有交通事件'})]));
 setVisible('eventHistoryPanel',!!g.world?.enabled);
}
function updateIncidentHud(){
 const {incidents,latest}=trafficSummary(g),ev=incidents.find(x=>Math.abs(x.s-g.player.s)<650),recent=latest&&g.time-latest.time<5;
 const visible=!!(ev||recent);setVisible('incidentStrip',visible);$('app').classList.toggle('has-incidents',visible);
 if(ev){const ds=ev.s-g.player.s,stage={active:'發生中',responding:'救援途中',clearing:'處理中'}[ev.stage]||'發生中';$('incidentTitle').textContent=ev.title;$('incidentDistance').textContent=(Math.abs(ds)<12?'就在附近':(ds>0?'前方 ':'後方 ')+Math.round(Math.abs(ds))+' m')+' · '+stage+(ev.type==='crash'?' · '+ev.ids.length+' 車':'');}
 else if(recent){$('incidentTitle').textContent=latest.text;$('incidentDistance').textContent=latest.detail||time(latest.time);}
}
function hud(force=false){updateIncidentHud();if(!mapCollapsed)drawMap($('miniMap'),g,mapMode);$('mapRange').textContent=mapMode==='near'?'600 m':'2.6 km（壓縮）';const p=g.player,a=nearestAhead(g),behind=nearestBehind(g),reverse=p.gear==='R';$('rearStatus').textContent=reverse?(mobile?'倒退 · 後方 ':'R 倒車檔 · 後方 ')+(behind?Math.max(0,behind.gap).toFixed(1)+' m':'無近車'):g.rearView?'後方車輛 '+g.cars.filter(c=>c.s<p.s&&c.s>p.s-150).length+' 輛 · 排隊 '+g.waitingBehind+' 輛':p.centerLine?'雙白線違規 · '+(g.blockedLanes===2?'佔用兩車道':'請回車道'):'後方排隊 '+g.waitingBehind+' 輛';setVisible('rearStatus',reverse||g.rearView||g.waitingBehind>0||p.centerLine);$('rearStatus').classList.toggle('alert',p.centerLine||(reverse&&behind&&behind.gap<3));if(g.vehicle==='tank'){const angle=Math.round((p.turretAngle||0)*180/Math.PI)%360;$('turretAngle').textContent=angle+'°';$('turretDial').style.setProperty('--angle',angle+'deg');$('destroyed').textContent=g.destroyed;$('fireState').textContent=g.fireCooldown>0?'裝填中':'就緒';$('fearCount').textContent=g.cars.filter(c=>(c.fear||0)>.42&&Math.abs(c.s-g.player.s)<300).length;$('fireCooldown').style.width=(100*(1-Math.min(1,g.fireCooldown/.72)))+'%';$('fireBtn').classList.toggle('cooling',g.fireCooldown>0);}$('myVehicle').textContent=((g.car.operator||g.car.brand||'')+' '+g.car.model).trim();$('gearBigLabel').textContent=reverse?'切回前進 D':'切換倒車 R';$('gearHow').textContent=reverse?'R 檔 · 按油門倒車':'G · 停車後換檔';$('gearBig').classList.toggle('reversing',reverse);$('gearBig').setAttribute('aria-pressed',String(reverse));$('vehicleGear').textContent=reverse?'R 倒車':'D 前進';$('vehicleGear').classList.toggle('reversing',reverse);$('vehicleGear').setAttribute('aria-pressed',String(reverse));paintDriveStatus();$('rearBtn').textContent=g.rearView?'前視':'後視';$('accBtn').disabled=reverse;$('driveLimit').textContent=reverse?'15':'90';$('speed').textContent=Math.round(p.v*3.6);$('speedBar').style.width=Math.min(100,p.v*3.6/(reverse?15:120)*100)+'%';$('remaining').textContent=((ROAD.length-Math.max(0,p.s))/1000).toFixed(2)+' km';$('location').textContent=p.s<ROAD.portalIn?'頭城入口':p.s>ROAD.portalOut?'坪林出口':'雪山隧道';$('distance').textContent=(p.s<0?'入口前 '+(-p.s).toFixed(0)+' m':(p.s/1000).toFixed(2)+' km');$('progress').style.width=Math.max(0,p.s)/ROAD.length*100+'%';$('elapsed').textContent=time(g.time);$('score').textContent=Math.round(p.score);$('health').textContent='車況 '+Math.round(100-p.damage)+'%';$('flow').textContent=Math.round(g.flow*3.6)+' km/h';$('headway').textContent=reverse?(behind?'後方車距 '+Math.max(0,behind.gap).toFixed(1)+' m':'後方車距 —'):(a?'前方車距 '+Math.max(0,Math.round(a.gap))+' m':'前方車距 —');$('traffic').textContent=g.flow<5?'壅塞':g.flow<13?'走走停停':g.flow<19?'車多':'順暢';$('traffic').style.color=g.flow<13?'#ffcd97':'#b5f6ca';$('accBtn').textContent=p.acc?'ACC 開':'ACC 關';$('accBtn').classList.toggle('active',p.acc);$('notify').textContent=g.notification;setVisible('notify',g.nt>0);$('gapAlert').textContent=reverse?'倒車距離過近':'保持安全車距';setVisible('gapAlert',reverse?!!behind&&behind.gap<3&&g.nt===0:!!a&&p.v>3&&a.gap<p.v*1.0&&g.nt===0);}
function finish(){const r=result(g);clearInput();setVisible('resultOverlay',true);$('grade').textContent=r.grade;$('resultScore').textContent='駕駛評分 '+r.score+' / 1000';$('resultGrid').innerHTML=[['完成時間',time(r.time)],['碰撞次數',r.collisions],['舒適度',r.comfort+'%'],['超速秒數',r.over+' s'],['跨越雙白線',r.laneViolations],['車流喇叭',r.honks],['倒車距離',r.reverseDistance+' m'],...(g.world?.enabled?[['交通事件',g.world.stats.events],['NPC 碰撞',g.world.stats.crashes],['事件解除',g.world.stats.resolved]]:[]),...(g.vehicle==='tank'?[['擊毀車輛',r.destroyed],['發炮次數',r.shots],['恐慌駕駛',r.frightened],['恐懼蔓延',r.fearSpread]]:[])].map(([a,b])=>'<div><small>'+a+'</small><b>'+b+'</b></div>').join('');let rec='';try{const key='g5-best-'+g.scenario+(g.vehicle==='sedan'?'':'-'+g.vehicle),prior=JSON.parse(localStorage.getItem(key)||'null');if(!prior||r.score>prior.score||r.score===prior.score&&r.time<prior.time){localStorage.setItem(key,JSON.stringify(r));rec='個人最佳紀錄！';}else rec='個人最佳：'+prior.score+' 分 · '+time(prior.time);}catch{}$('recordText').textContent=rec;$('pauseBtn').disabled=true;}
function toggleSound(){sound=!sound;$('soundBtn').textContent=sound?'音效：開':'音效：關';$('pauseSound').textContent=$('soundBtn').textContent;if(sound){try{if(!audio){const ctx=new (window.AudioContext||window.webkitAudioContext)(),osc=ctx.createOscillator(),osc2=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type='triangle';osc2.type='sine';filter.type='lowpass';filter.frequency.value=400;gain.gain.value=0;osc.connect(filter);osc2.connect(filter);filter.connect(gain);gain.connect(ctx.destination);osc.start();osc2.start();audio={ctx,osc,osc2,gain,buffers:{}};for(const name of ['cannon','impact','horn-short','horn-long','horn-air','crash-light','crash-heavy','crash-scrape'])fetch('audio/'+name+'.mp3').then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(b=>audio.buffers[name]=b).catch(()=>{});}audio.ctx.resume();}catch{sound=false;$('soundBtn').textContent='音效無法啟用';$('pauseSound').textContent='音效無法啟用';}}}
function arcadeSound(burst=false){
 if(!audio||!sound)return;try{
 const a=audio.ctx,t=a.currentTime,name=burst?'impact':'cannon',sample=audio.buffers[name];
 if(sample){const src=a.createBufferSource(),g=a.createGain();src.buffer=sample;g.gain.value=burst?.67:.82;src.connect(g);g.connect(a.destination);src.start(t);return;}
 const d=burst?.48:.26,buf=a.createBuffer(1,Math.floor(a.sampleRate*d),a.sampleRate),data=buf.getChannelData(0);
 for(let i=0;i<data.length;i++){const q=i/data.length;data[i]=(Math.random()*2-1)*Math.pow(1-q,3);}
 const src=a.createBufferSource(),filter=a.createBiquadFilter(),gain=a.createGain();
 src.buffer=buf;filter.type='lowpass';filter.frequency.value=burst?330:540;gain.gain.value=burst?.30:.28;
 src.connect(filter);filter.connect(gain);gain.connect(a.destination);src.start(t);
 const osc=a.createOscillator(),og=a.createGain();osc.type='sine';osc.frequency.setValueAtTime(burst?60:83,t);osc.frequency.exponentialRampToValueAtTime(33,t+d);og.gain.setValueAtTime(.18,t);og.gain.exponentialRampToValueAtTime(.001,t+d);osc.connect(og);og.connect(a.destination);osc.start(t);osc.stop(t+d);
 }catch{}
}
function hornSound(){if(!audio||!sound)return;try{
 const a=audio.ctx,t=a.currentTime,type=g.lastHornType||'short',sample=audio.buffers['horn-'+type],distance=g.lastHornDistance||0,vol=Math.max(.13,.72/(1+distance*.036)),out=a.createGain();out.gain.value=vol;
 const pan=a.createStereoPanner?a.createStereoPanner():null;if(pan){pan.pan.value=Math.max(-.85,Math.min(.85,(g.lastHornOffset||0)*.19));out.connect(pan);pan.connect(a.destination);}else out.connect(a.destination);
 if(sample){const src=a.createBufferSource();src.buffer=sample;src.playbackRate.value=.94+Math.random()*.12;src.connect(out);src.start(t);return;}
 // A multi-tone mechanical fallback while sample assets are loading.
 const freqs=type==='air'?[165,220,277]:[320,423,512],pulses=type==='long'?[0,.35,.72]:[0];
 for(const delay of pulses)for(const f of freqs){const osc=a.createOscillator(),gain=a.createGain(),filter=a.createBiquadFilter();osc.type='sawtooth';osc.frequency.value=f;filter.type='lowpass';filter.frequency.value=1800;gain.gain.setValueAtTime(.001,t+delay);gain.gain.linearRampToValueAtTime(.055,t+delay+.025);gain.gain.setValueAtTime(.04,t+delay+.21);gain.gain.exponentialRampToValueAtTime(.001,t+delay+.29);osc.connect(filter);filter.connect(gain);gain.connect(out);osc.start(t+delay);osc.stop(t+delay+.31);}
 }catch{}}
function vehicleCrashSound(event){
 if(!audio||!sound||preview)return;
 try{
  const a=audio.ctx,t=a.currentTime,c=collisionAudioCue(event,g.player,g.rearView);
  if(c.distance>90)return;
  const out=a.createGain();out.gain.value=c.vol;
  const filter=a.createBiquadFilter();filter.type='lowpass';filter.frequency.value=Math.max(1100,10000/(1+c.distance*.032));out.connect(filter);
  if(a.createStereoPanner){const pan=a.createStereoPanner();pan.pan.value=c.pan;filter.connect(pan);pan.connect(a.destination);}else filter.connect(a.destination);
  function sample(name,volume,pitch,delay=0){
   const buffer=audio.buffers[name];if(!buffer)return false;
   const src=a.createBufferSource(),level=a.createGain();src.buffer=buffer;src.playbackRate.value=pitch;level.gain.value=volume;src.connect(level);level.connect(out);src.start(t+delay);
   return true;
  }
  if(sample(c.sample,1,c.pitch*(.97+Math.random()*.06))){
   if(c.secondaryScrape)sample('crash-scrape',.29,1.03,.12);
   return;
  }
  // Only while samples are loading: short dry modal metal/plastic clatter, not explosion or cannon.
  const scrape=c.sample==='crash-scrape',duration=scrape?.35:c.sample==='crash-heavy'?.26:.14;
  const buffer=a.createBuffer(1,Math.floor(duration*a.sampleRate),a.sampleRate),data=buffer.getChannelData(0);
  let prev=0;
  for(let i=0;i<data.length;i++){const z=i/a.sampleRate,n=Math.random()*2-1;const edge=n-prev;prev=n;
   const env=scrape?Math.min(1,z*80)*Math.pow(Math.max(0,1-z/duration),.8):Math.exp(-z*(c.sample==='crash-heavy'?23:45));
   data[i]=Math.max(-.8,Math.min(.8,(edge*.23+Math.sin(2*Math.PI*293*z)*.18*Math.exp(-z*27)+Math.sin(2*Math.PI*757*z)*.1*Math.exp(-z*42))*env));
  }
  const src=a.createBufferSource(),band=a.createBiquadFilter();src.buffer=buffer;band.type='bandpass';band.frequency.value=scrape?1550:700;band.Q.value=.72;src.connect(band);band.connect(out);src.start(t);
 }catch{}
}
function updateSound(){if(g.honks>lastHonks)hornSound();lastHonks=g.honks;if(g.shots>lastShots)arcadeSound(false);if(g.destroyed>lastDestroyed)arcadeSound(true);for(const event of g.crashAudioEvents.splice(0))vehicleCrashSound(event);lastShots=g.shots;lastDestroyed=g.destroyed;if(!audio)return;const a=audio,v=g.player.v;const active=sound&&!preview&&g.phase==='running'&&!g.paused;const freq=(g.vehicle==='tank'?25:g.vehicle==='bus'?31:38)+v*(g.vehicle==='tank'?1.5:2.05)+(input.gas||input.forward&&!g.player.braking||input.reverse&&!g.player.braking?13:0);a.osc.frequency.setTargetAtTime(freq,a.ctx.currentTime,.08);a.osc2.frequency.setTargetAtTime(freq*.51,a.ctx.currentTime,.08);a.gain.gain.setTargetAtTime(active?.018+v*.0008:0,a.ctx.currentTime,.08);
 const responders=g.cars.filter(c=>c.emergency&&c.siren&&Math.abs(c.s-g.player.s)<220).sort((a,b)=>Math.abs(a.s-g.player.s)-Math.abs(b.s-g.player.s)),r=responders[0];
 if(r&&active&&!a.siren){const osc=a.ctx.createOscillator(),gain=a.ctx.createGain();osc.type='triangle';gain.gain.value=0;osc.connect(gain);gain.connect(a.ctx.destination);osc.start();a.siren={osc,gain};}
 if(a.siren){const f=r?.emergency==='fire'?560:690,phase=(g.time*.83)%1;a.siren.osc.frequency.setTargetAtTime(f+410*(1-Math.abs(phase*2-1)),a.ctx.currentTime,.045);a.siren.gain.gain.setTargetAtTime(r&&active?.043/(1+Math.abs(r.s-g.player.s)*.032):0,a.ctx.currentTime,.08);}
}
document.querySelectorAll('.choice').forEach(b=>b.addEventListener('click',()=>{chosen=b.dataset.value;document.querySelectorAll('.choice').forEach(x=>x.classList.toggle('selected',x===b));rebuildPreview();}));
document.querySelectorAll('[data-vehicle]').forEach(b=>b.addEventListener('click',()=>{if(preview){$('vehicle').value=b.dataset.vehicle;configureBrands();rebuildPreview();}}));
$('vehicle').addEventListener('change',()=>{if(preview){configureBrands();rebuildPreview();}});$('brandSelect').addEventListener('change',()=>{if(preview){configurePaint();rebuildPreview();}});$('paintSelect').addEventListener('change',()=>{if(preview)rebuildPreview();});
$('fireBtn').onclick=e=>{if(e.detail===0&&g.phase==='running'&&!g.paused)fireTank(g);};
$('mapCollapse').onclick=()=>setMapCollapsed(true);$('mapExpand').onclick=()=>setMapCollapsed(false);$('pauseSound').onclick=toggleSound;
$('mapToggle').onclick=()=>{mapMode=mapMode==='near'?'all':mapMode==='all'?'osm':'near';$('mapToggle').textContent=mapMode==='near'?'全程':mapMode==='all'?'OSM':'附近';hud(true);};
$('turretCenter').onclick=()=>{if(g.vehicle==='tank'&&g.phase==='running'&&!g.paused){g.player.turretAngle=0;g.rearView=false;invalidate();hud(true);}};$('gearBig').onclick=gear;$('vehicleGear').onclick=gear;$('startBtn').onclick=start;$('pauseBtn').onclick=pause;$('cameraBtn').onclick=camera;$('rearBtn').onclick=rear;$('soundBtn').onclick=toggleSound;$('accBtn').onclick=acc;$('resumeBtn').onclick=pause;$('quitBtn').onclick=menu;$('menuBtn').onclick=menu;$('replayBtn').onclick=start;
window.addEventListener('keydown',e=>{if(['SELECT','INPUT','TEXTAREA','SUMMARY'].includes(e.target.tagName))return;if(e.code==='Space'&&e.target.tagName==='BUTTON'&&g.vehicle!=='tank')return;if(e.code==='Space'&&!preview&&g.vehicle==='tank'&&g.phase==='running'&&!g.paused){e.preventDefault();controls.set('key:Space','fire');paintControls();if(!e.repeat)fireTank(g);return;}const k=e.key.length===1?e.key.toLowerCase():e.key;if(mapping[k]){if(!preview&&g.phase==='running'&&(!mapping[k].startsWith('turret')||g.vehicle==='tank')){e.preventDefault();const action=mobile?(mapping[k]==='gas'?'forward':mapping[k]==='brake'?'reverse':mapping[k]):mapping[k];controls.set('key:'+k,action);paintControls();}}if(!e.repeat){if(k==='g')gear();if(k==='c')acc();if(k==='v')camera();if(k==='r')rear();if(k==='p'||k==='Escape')pause();if(k==='m')toggleSound();if(k==='Enter'&&preview)start();}});
window.addEventListener('keyup',e=>{if(e.code==='Space')controls.release('key:Space');const k=e.key.length===1?e.key.toLowerCase():e.key;if(mapping[k])controls.release('key:'+k);paintControls();});
document.querySelectorAll('[data-key]').forEach(b=>{
 const k=b.dataset.key,group=b.closest('.touch-pair,.turret-buttons')||b;
 b.addEventListener('pointerdown',e=>{e.preventDefault();if(g.paused||g.phase!=='running'||preview)return;try{b.setPointerCapture(e.pointerId);}catch{}
  pointerGroups.set(e.pointerId,{group,button:b,key:k});controls.set('pointer:'+e.pointerId,k);if(k==='fire')fireTank(g);paintControls();});
 b.addEventListener('pointermove',e=>{const p=pointerGroups.get(e.pointerId);if(!p||p.group===b)return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-key]');if(target&&p.group.contains(target)){p.key=target.dataset.key;controls.set('pointer:'+e.pointerId,p.key);}else{
   const r=p.group.getBoundingClientRect();if(e.clientX<r.left-15||e.clientX>r.right+15||e.clientY<r.top-18||e.clientY>r.bottom+18)controls.release('pointer:'+e.pointerId);
  }paintControls();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>{pointerGroups.delete(e.pointerId);controls.release('pointer:'+e.pointerId);paintControls();});
 b.addEventListener('contextmenu',e=>e.preventDefault());
});
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{clearInput();if(document.hidden&&g.phase==='running'&&!g.paused)pause();});window.addEventListener('resize',resizeLayout);window.visualViewport?.addEventListener('resize',resizeLayout);
window.addEventListener('orientationchange',()=>{clearInput();setTimeout(resizeLayout,180);});
if(document.fullscreenEnabled&&$('app').requestFullscreen){setVisible('fullscreenBtn',true);$('fullscreenBtn').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('app').requestFullscreen();}catch{}resizeLayout();};document.addEventListener('fullscreenchange',()=>{$('fullscreenBtn').textContent=document.fullscreenElement?'離開全螢幕':'全螢幕';resizeLayout();});}
function tick(now){
 const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;const running=!preview&&g.phase==='running'&&!g.paused;
 if(running){accumulator+=dt;while(accumulator>=1/60&&!g.finished){step(g,input,1/60);accumulator-=1/60;}if(g.finished){finish();invalidate();}}else accumulator=0;
 const interval=view.profile?.interval||1000/60,previewRefresh=preview?300:1000,shouldDraw=drawDirty||(running&&now-lastDraw>=interval-3)||(!running&&preview&&now-lastDraw>=previewRefresh);
 if(shouldDraw&&!document.hidden){const started=performance.now();view.draw(g,preview);lastDraw=now;drawDirty=false;const cost=performance.now()-started;renderCost=renderCost?renderCost*.88+cost*.12:cost;
  if(running&&mobile&&quality==='auto'&&now-qualityCheck>1700){qualityCheck=now;const next=renderCost>31?Math.max(.72,renderScale-.10):renderCost<15?Math.min(1.08,renderScale+.05):renderScale;if(Math.abs(next-renderScale)>.025){renderScale=next;view.profile=renderProfile(mobile,quality,renderScale);view.resize();invalidate();}}
 }
 if(view.renderStatus!==(view._lastRenderStatus||'')){view._lastRenderStatus=view.renderStatus;updateGraphics();}
 if(now-lastHud>(mobile?170:100)&&!preview&&!g.paused){hud();lastHud=now;}updateSound();requestAnimationFrame(tick);
}
function setQuality(q){quality=q;try{localStorage.setItem('g5-quality',q);}catch{}$('qualitySelect').value=q;view.prefer3D=q!=='compat'&&!!view.gpu;renderScale=1;view.profile=renderProfile(mobile,quality,renderScale);view.resize();invalidate();updateGraphics();}
$('qualitySelect').onchange=e=>setQuality(e.target.value);
$('gfxBtn').onclick=()=>setQuality(quality==='compat'?'auto':view.gpu?'compat':'auto');
function updateGraphics(){const status=view.gpu&&view.prefer3D&&!view.gpu.lost?(view.profile?.ultra?'WebGL 2 · 超精細玩家車':'WebGL 2 · PBR'):'2D 相容模式';$('gfxBtn').textContent=status.startsWith('WebGL')?'3D':'2D';$('rendererInfo').textContent=status+(view.gpuError?' · '+view.gpuError.slice(0,250):'');$('gfxBtn').title=view.gpuError||status;}
$('dtmInput').onchange=async e=>{const files=[...e.target.files];if(!files.length)return;let count=0,errors=[];$('dtmStatus').textContent='讀取 DTM…';for(const file of files){try{if(file.size>70000000)throw Error('檔案超過 70 MB，請先裁切至雪隧附近。');addTerrain(parseTerrain(await file.text(),file.name));count++;}catch(err){errors.push(file.name+'：'+err.message);}}$('dtmStatus').textContent=terrainInfo().count+' 幅地形已載入；僅覆蓋區採用實際高程。'+(errors.length?' '+errors.join('；'):'');e.target.value='';invalidate();};
$('dtmClear').onclick=()=>{clearTerrain();$('dtmStatus').textContent='尚未匯入 DTM；地表使用示意地形。';invalidate();};
resizeLayout();menu();setQuality(quality);updateGraphics();requestAnimationFrame(tick);
