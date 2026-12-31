// Geographic alignment. Government highway chainage controls are independent of the OSM basemap.
// Source: Freeway Bureau northern maintenance branch, Bluetooth traffic data v2 (table p.14).
// Portal coordinates (approximate): Hsuehshan Tunnel, 24.8478 N / 121.791 E and 24.9386 N / 121.715 E.
export const SOURCES=Object.freeze({
 route:'https://www.freeway.gov.tw/UserFiles/%E8%97%8D%E7%89%99%E4%BA%A4%E9%80%9A%E6%92%AD%E6%9C%8D%E5%8B%99%E5%8A%A0%E5%80%BC%E9%81%8B%E7%94%A8%E8%AA%AA%E6%98%8E-v2%281080805%29.pdf',
 osm:'https://www.openstreetmap.org/copyright',
 dtm:'https://data.gov.tw/dataset/169807'
});
const origin=[24.8478,121.791],end=[24.9386,121.715],NS=110900,EW=111320*Math.cos(origin[0]*Math.PI/180);
const E=(end[1]-origin[1])*EW,N=(end[0]-origin[0])*NS,D=Math.hypot(E,N),forward=[E/D,N/D],right=[N/D,-E/D];
const meters=([lat,lon])=>[(lon-origin[1])*EW,(lat-origin[0])*NS];
const rightOffset=p=>{const [e,n]=meters(p);return e*right[0]+n*right[1];};
const portalIn=140,portalOut=2470,roadLength=2600;
// Map distance from the legacy compressed play route to real chainage. Portals are approximations.
const sFor=k=>portalIn+(28.12-k)/(28.12-15.18)*(portalOut-portalIn);
export const CONTROL_POINTS=Object.freeze([
 [0,24.8393,121.7917],[140,...origin],
 [sFor(27.754),24.851243,121.791526],[sFor(26.294),24.863473,121.785826],
 [sFor(24.954),24.871953,121.776966],[sFor(23.554),24.883563,121.766106],
 [sFor(22.164),24.891993,121.760326],[sFor(20.754),24.901823,121.751726],
 [sFor(19.354),24.910013,121.741186],[sFor(17.984),24.918423,121.730876],
 [sFor(16.554),24.928723,121.722956],[sFor(15.476),24.936493,121.716316],
 [2470,...end],[2600,24.94025,121.7088]
]);
function interp(points,s,index){
 const p=points;let i=0;while(i<p.length-2&&s>p[i+1][0])i++;
 const a=p[i],b=p[i+1],prev=p[Math.max(0,i-1)],next=p[Math.min(p.length-1,i+2)],dt=b[0]-a[0],t=(s-a[0])/dt;
 const m0=(b[index]-prev[index])/(b[0]-prev[0]),m1=(next[index]-a[index])/(next[0]-a[0]);
 if(t<0)return a[index]+(s-a[0])*m0;if(t>1&&i===p.length-2)return b[index]+(s-b[0])*m1;
 return (2*t*t*t-3*t*t+1)*a[index]+(t*t*t-2*t*t+t)*dt*m0+(-2*t*t*t+3*t*t)*b[index]+(t*t*t-t*t)*dt*m1;
}
const worldPoints=CONTROL_POINTS.map(([s,lat,lon])=>[s,rightOffset([lat,lon])*(2330/D)]);
export function geographicRoadCenter(s){return interp(worldPoints,s,1);}
export function geoAt(s,x=0){
 const lat=interp(CONTROL_POINTS,s,1),lon=interp(CONTROL_POINTS,s,2);
 return {lat:lat+right[1]*x/NS,lon:lon+right[0]*x/EW};
}
export function mercator(lat,lon,z){const n=2**z,rad=Math.max(-85,Math.min(85,lat))*Math.PI/180;return [(lon+180)/360*n,(1-Math.asinh(Math.tan(rad))/Math.PI)/2*n];}
// TWD97 TM2 zone 121 forward projection (GRS80), for mainland Taiwan.
export function twd97(lat,lon){
 const a=6378137,e2=.00669438002290,ep=e2/(1-e2),p=lat*Math.PI/180,l=(lon-121)*Math.PI/180,sin=Math.sin(p),cos=Math.cos(p),T=Math.tan(p)**2,C=ep*cos*cos,A=cos*l,Q=a/Math.sqrt(1-e2*sin*sin);
 const M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*Math.sin(4*p)-35*e2**3/3072*Math.sin(6*p));
 return [250000+.9999*Q*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep)*A**5/120),.9999*(M+Q*Math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep)*A**6/720))];
}
let grids=[],revision=0;
export function terrainRevision(){return revision;}
export function terrainInfo(){return {count:grids.length,revision,step:grids[0]?.cellsize||null};}
export function parseTerrain(text,name='DTM'){
 const head={};let body;
 if(text.trimStart().startsWith('{')){
  const j=JSON.parse(text);Object.assign(head,j);body=j.values;
 }else{
  const lines=text.trim().split(/\r?\n/);let i=0;
  for(;i<lines.length&&i<10;i++){const m=lines[i].trim().match(/^(ncols|nrows|xllcorner|yllcorner|xllcenter|yllcenter|cellsize|nodata_value)\s+([+-]?[\d.eE+-]+)$/i);if(!m)break;head[m[1].toLowerCase()]=Number(m[2]);}
  if(i>=5){body=lines.slice(i).join(' ').trim().split(/\s+/);}
  else{
   // Official distribution may contain XYZ (E,N,H or N,E,H). Infer the easting and northing columns.
   const rows=lines.map(s=>s.trim().split(/[\s,;]+/).map(Number)).filter(a=>a.length>=3&&a.slice(0,3).every(Number.isFinite));
   if(rows.length<4||rows.length>2500000)throw Error('無法辨識 DTM；請使用 TWD97 ASCII grid、XYZ 或轉換後 JSON。');
   const swap=rows[0][0]>1000000&&rows[0][1]<1000000;const xs=rows.map(a=>a[swap?1:0]),ys=rows.map(a=>a[swap?0:1]);
   const minx=xs.reduce((a,b)=>Math.min(a,b),Infinity),maxx=xs.reduce((a,b)=>Math.max(a,b),-Infinity),miny=ys.reduce((a,b)=>Math.min(a,b),Infinity),maxy=ys.reduce((a,b)=>Math.max(a,b),-Infinity),cell=20;
   const ncols=Math.round((maxx-minx)/cell)+1,nrows=Math.round((maxy-miny)/cell)+1;if(ncols*nrows>4000000)throw Error('XYZ 範圍過大，請先裁切至雪隧周邊。');
   Object.assign(head,{ncols,nrows,xllcenter:minx,yllcenter:miny,cellsize:cell,nodata_value:-9999});body=new Float32Array(ncols*nrows).fill(-9999);
   for(let k=0;k<rows.length;k++){const ix=Math.round((xs[k]-minx)/cell),iy=Math.round((maxy-ys[k])/cell);body[iy*ncols+ix]=rows[k][2];}
  }
 }
 const {ncols,nrows,cellsize}=head,xc=Number(head.xllcenter??(head.xllcorner+cellsize/2)),yc=Number(head.yllcenter??(head.yllcorner+cellsize/2)),nodata=Number(head.nodata_value??head.nodata??-9999);
 if(!Number.isInteger(ncols)||!Number.isInteger(nrows)||ncols<2||nrows<2||ncols*nrows>4000000||!Number.isFinite(xc)||!Number.isFinite(yc)||!Number.isFinite(cellsize)||cellsize<5||cellsize>1000||body?.length!==ncols*nrows)throw Error('DTM 格式或網格尺寸不正確。');
 if(xc<100000||xc>400000||yc<2400000||yc>2900000)throw Error('目前僅支援 TWD97 TM2 121（E、N、H）資料。');
 const values=Float32Array.from(body,Number);return {name,ncols,nrows,cellsize,xc,yc,nodata,values};
}
export function addTerrain(grid){grids.push(grid);if(grids.length>16)grids.shift();revision++;return terrainInfo();}
export function clearTerrain(){grids=[];revision++;}
export function sampleDTM(lat,lon){
 const [e,n]=twd97(lat,lon);
 for(let i=grids.length-1;i>=0;i--){const g=grids[i],x=(e-g.xc)/g.cellsize,y=(n-g.yc)/g.cellsize;
  if(x<0||y<0||x>g.ncols-1||y>g.nrows-1)continue;
  const ix=Math.min(g.ncols-2,Math.floor(x)),iy=Math.min(g.nrows-2,Math.floor(y)),a=x-ix,b=y-iy;
  const get=(dx,dy)=>g.values[(g.nrows-1-iy-dy)*g.ncols+ix+dx],vs=[get(0,0),get(1,0),get(0,1),get(1,1)];
  if(vs.some(v=>!Number.isFinite(v)||v===g.nodata||v<-100||v>5000))continue;
  return (vs[0]*(1-a)+vs[1]*a)*(1-b)+(vs[2]*(1-a)+vs[3]*a)*b;
 }
 return null;
}
export function terrainHeight(s,x){
 // Real ground elevations only affect outdoor terrain. Surveyed tunnel elevation is independent.
 const side=Math.abs(x);if(side<7)return -.05;
 const point=geoAt(s,x),h=sampleDTM(point.lat,point.lon);
 const anchor=geoAt(s),local=sampleDTM(anchor.lat,anchor.lon),ramp=Math.min(1,Math.max(0,(side-7)/17));
 if(h!==null){const base=local??(s<140?44:208);return Math.max(-25,Math.min(700,h-base))*ramp;}
 // Clearly labelled artistic terrain if no DEM coverage is loaded, not purported DTM.
 const mountains=Math.sin(s*.010+x*.014)*.32+Math.sin(s*.021-x*.031)*.19+Math.sin(s*.003+x*.005)*.44;
 const approach=s<140?Math.max(0,Math.min(1,(s-45)/95)):Math.max(0,Math.min(1,(2570-s)/100));
 const rise=Math.min(1.4,side/95);
 return ramp*Math.max(-1.5,rise*(2.2+mountains*2.6+approach*2.8));
}
