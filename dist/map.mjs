import {ROAD,roadCenter,clamp} from './engine.mjs';
import {geoAt,mercator,SOURCES,terrainInfo} from './geodata.mjs';
export function mapModel(g,mode='near'){
 const span=mode==='all'||mode==='osm'?ROAD.length:600;
 const start=clamp(g.player.s-120,g.player.s<0&&mode==='near'?ROAD.reverseBoundary:0,ROAD.length-span),end=start+span;
 const samples=Array.from({length:65},(_,i)=>{const s=start+span*i/64;return {s,x:roadCenter(s)};});
 const maxX=Math.max(...samples.map(v=>v.x)),minX=Math.min(...samples.map(v=>v.x));
 return {start,end,span,samples,maxX,minX,cars:g.cars.filter(c=>c.s>=start&&c.s<=end),player:g.player,mode,incidents:(g.world?.incidents||[]).filter(e=>!e.cleared&&e.s>=start&&e.s<=end)};
}
// Requests only displayed map tiles after explicit selection, no prefetch or persistent offline caching.
const tiles=new Map();
function tile(z,x,y){
 const key=[z,x,y].join('/');if(!tiles.has(key)){const im=new Image();im.referrerPolicy='strict-origin-when-cross-origin';const t={image:im,ready:false,error:false};im.onload=()=>t.ready=true;im.onerror=()=>t.error=true;im.src='https://tile.openstreetmap.org/'+key+'.png';tiles.set(key,t);}
 return tiles.get(key);
}
export function drawMap(canvas,g,mode='near'){
 if(!canvas)return;
 const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(w<1||h<1)return;
 const dpr=Math.min(2,globalThis.devicePixelRatio||1),pw=Math.round(w*dpr),ph=Math.round(h*dpr);
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
 const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
 const m=mapModel(g,mode),pad=19,trackW=mode==='near'?9:5,z=mode==='near'?14:12;
 const loc=(s,x=0)=>{const p=geoAt(s,x);return mercator(p.lat,p.lon,z);};
 const locs=m.samples.map(p=>loc(p.s)),xmin=Math.min(...locs.map(a=>a[0])),xmax=Math.max(...locs.map(a=>a[0])),ymin=Math.min(...locs.map(a=>a[1])),ymax=Math.max(...locs.map(a=>a[1])),midX=(xmin+xmax)/2,midY=(ymin+ymax)/2;
 const scale=Math.min((w-2*pad)/Math.max(.00001,xmax-xmin),(h-2*pad)/Math.max(.00001,ymax-ymin));
 const pos=(s,lane=0)=>{const [x,y]=loc(s);const dx=mode==='near'?lane*1.5:lane*.65;return [w/2+(x-midX)*scale+dx,h/2+(y-midY)*scale];};
 let tilesReady=0,tilesRequested=0;
 if(mode==='osm'){
  c.fillStyle='#32473e';c.fillRect(0,0,w,h);
  const minX=Math.floor(midX-w/(2*scale)),maxX=Math.floor(midX+w/(2*scale)),minY=Math.floor(midY-h/(2*scale)),maxY=Math.floor(midY+h/(2*scale));
  // Limit to the fixed small map viewport. OSM credit and link are visible whenever selected.
  for(let ty=minY;ty<=maxY;ty++)for(let tx=minX;tx<=maxX;tx++){if(tx<0||ty<0||tx>=2**z||ty>=2**z||tilesRequested>=12)continue;const t=tile(z,tx,ty);tilesRequested++;if(t.ready){c.drawImage(t.image,w/2+(tx-midX)*scale,h/2+(ty-midY)*scale,scale+.5,scale+.5);tilesReady++;}}
  if(tilesReady){c.fillStyle='#0d1b2780';c.fillRect(0,0,w,h);}
 }
 if(!tilesReady){c.fillStyle='#142b35';c.fillRect(0,0,w,h);c.strokeStyle='#5b7c752b';c.lineWidth=.6;
  for(let i=0;i<8;i++){c.beginPath();c.moveTo(0,i*h/7);c.lineTo(w,i*h/7);c.stroke();}for(let i=0;i<6;i++){c.beginPath();c.moveTo(i*w/5,0);c.lineTo(i*w/5,h);c.stroke();}
 }
 c.lineCap='round';c.lineJoin='round';
 const line=(samples,color,width)=>{if(samples.length<2)return;c.beginPath();samples.forEach((p,i)=>{const [x,y]=pos(p.s);i?c.lineTo(x,y):c.moveTo(x,y);});c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 line(m.samples,'#142b35',trackW+3);line(m.samples,'#b4c4c0',trackW);
 const tunnel=m.samples.filter(p=>p.s>=ROAD.portalIn&&p.s<=ROAD.portalOut);line(tunnel,'#4f8e94',trackW-1);
 c.setLineDash([2,3]);line(m.samples,'#d3e9e59f',.8);c.setLineDash([]);
 for(const car of m.cars){const [x,y]=pos(car.s,car.x);c.fillStyle=car.emergency?(car.emergency==='police'?'#58adff':'#ff575b'):car.burnt?'#f45828':(car.fear||0)>.42?'#ff915c':car.disabled?'#ffbc63':car.brake?'#f2a56f':'#d8e5dd';c.beginPath();c.arc(x,y,mode==='near'?1.9:1.25,0,2*Math.PI);c.fill();}
 for(const ev of m.incidents){const [x,y]=pos(ev.s,(ev.lane??.5)*3.5-1.75);c.fillStyle='#ffd078';c.strokeStyle='#5f3016';c.lineWidth=1;c.beginPath();c.moveTo(x,y-6);c.lineTo(x-5.5,y+4.5);c.lineTo(x+5.5,y+4.5);c.closePath();c.fill();c.stroke();c.fillStyle='#432918';c.font='700 8px system-ui';c.textAlign='center';c.fillText('!',x,y+3);}
 c.font='10px system-ui';c.textBaseline='middle';
 for(const [s,label] of [[0,'頭城'],[ROAD.portalIn,'入口'],[ROAD.portalOut,'出口'],[ROAD.length,'坪林']]){
  if(s<m.start||s>m.end)continue;if(mode!=='near'&&(s===ROAD.portalIn||s===ROAD.portalOut))continue;
  const [x,y]=pos(s);c.fillStyle='#aee3c9';c.beginPath();c.arc(x,y,2.6,0,Math.PI*2);c.fill();c.fillStyle='#ecf2ec';c.textAlign=x>w*.53?'right':'left';c.fillText(label,x+(x>w*.53?-8:8),y);
 }
 const ps=clamp(g.player.s,m.start,m.end),[x,y]=pos(ps,g.player.x),[a,b]=pos(ps+2,g.player.x),angle=Math.atan2(b-y,a-x)+(g.player.gear==='R'?Math.PI:0);
 c.save();c.translate(x,y);c.rotate(angle+Math.PI/2);c.fillStyle='#9ff4bf33';c.beginPath();c.arc(0,0,9,0,Math.PI*2);c.fill();c.fillStyle=g.player.gear==='R'?'#ffd18c':'#a7f3c2';c.strokeStyle='#254e3a';c.lineWidth=1.2;c.beginPath();c.moveTo(0,-7);c.lineTo(-5.2,5.6);c.lineTo(0,3.3);c.lineTo(5.2,5.6);c.closePath();c.fill();c.stroke();c.restore();
 c.fillStyle='#dbe8e8';c.textAlign='center';c.font='700 10px system-ui';c.fillText('N',w-13,10);c.beginPath();c.moveTo(w-13,17);c.lineTo(w-13,25);c.strokeStyle='#b2c3cc';c.stroke();
 const status=typeof document!=='undefined'?document.getElementById('mapSource'):null;
 if(status){const markup=mode==='osm'?'<a href="'+SOURCES.osm+'" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors · ODbL</a>'+(tilesReady?'':'<small>底圖未載入 · 高公局座標</small>'):'<a href="'+SOURCES.route+'" target="_blank" rel="noopener noreferrer">高公局里程座標</a> · 路線壓縮';if(status.dataset.markup!==markup){status.innerHTML=markup;status.dataset.markup=markup;}}
 canvas.setAttribute('aria-label','國五北向地圖，實際地理座標對應遊戲進度，'+m.cars.length+' 輛車，'+m.incidents.length+' 個事件');
}
