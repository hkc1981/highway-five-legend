// Original WebGL 2 physically-based material renderer. Geometry, terrain, and lighting are separate
// from gameplay; the legacy 2D renderer remains a fallback on unsupported GPUs.
import {ROAD,roadCenter,clamp} from './engine.mjs';
import {activeOutage,trafficLightAt} from './traffic-events.mjs';
import {getVehicleMesh,getTankMesh,vehicleMats} from './vehicle-mesh.mjs';
import {vehicleMeshKey,designFor} from './model-designs.mjs';
import {terrainHeight,terrainRevision} from './geodata.mjs';
const PI=Math.PI,TAU=PI*2,CHUNK=40,FAR=430;
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const nrm=(a,b,c)=>norm(cross(sub(b,a),sub(c,a)));
const hash=x=>{const n=Math.sin(x*93.127+43.12)*43758.5453;return n-Math.floor(n);};
const col=h=>{const k=parseInt((h||'#bdbfc3').slice(1),16);return [k>>16&255,k>>8&255,k&255].map(a=>a/255);};
const mat=(color,metal=0,rough=.76,em=0,kind=0)=>({color:typeof color==='string'?col(color):color.map(x=>x/255),props:[metal,rough,em,kind]});
const M={
 asphalt:mat('#4a5051',0,.92,0,3),edge:mat('#4b5151',0,.92,0,3),
 vault:mat('#858a87',0,.86,0,4),joint:mat('#606863',0,.89,0,4),wall:mat('#c6c7b9',0,.68,0,4),grout:mat('#777f76',0,.88,0,4),wallDark:mat('#676e64',0,.79,0,4),green:mat('#306f59',.05,.55),
 curb:mat('#b2b9a9',0,.86,0,4),walk:mat('#93998e',0,.9,0,4),line:mat('#e9eadd',0,.62,0,10),lineGrime:mat('#9b9c8d',0,.92,0,3),
 grass:mat('#5c7545',0,.94,0,5),dirt:mat('#82765d',0,.93,0,5),steel:mat('#a6afab',.60,.38),railDark:mat('#686f6e',.50,.45),
 black:mat('#323a38',0,.85),duct:mat('#717c76',.45,.55),lampCase:mat('#7f8881',.45,.5),lamp:mat('#eef5dd',0,.2,2.8),
 orange:mat('#d39f45',.1,.47,.33),red:mat('#a3493d',.1,.55),sign:mat('#205f43',.1,.68),signal:mat('#51de84',0,.3,2.0),
 leaf:mat('#46693c',0,.95,0,5),trunk:mat('#594c38',0,.92,0,4),shadow:mat('#202020',0,1,0,12)
};
function roadp(x,y,s){return [roadCenter(s)+x,y,s];}
class Builder{
 constructor(){this.arr=[];}
 vert(p,n,m){this.arr.push(...p,...n,...m.color,...m.props);}
 triangle(a,b,c,m,ns){const n=ns||[nrm(a,b,c),nrm(a,b,c),nrm(a,b,c)];this.vert(a,n[0],m);this.vert(b,n[1],m);this.vert(c,n[2],m);}
 face(v,m,ns){for(let i=1;i<v.length-1;i++)this.triangle(v[0],v[i],v[i+1],m,ns?[ns[0],ns[i],ns[i+1]]:null);}
 quad(a,b,c,d,m){this.face([a,b,c,d],m);}
 strip(a,b,y,s0,s1,m){this.quad(roadp(a,y,s0),roadp(b,y,s0),roadp(b,y,s1),roadp(a,y,s1),m);}
 wall(x,y0,y1,s0,s1,m){this.quad(roadp(x,y0,s0),roadp(x,y1,s0),roadp(x,y1,s1),roadp(x,y0,s1),m);}
 front(x0,x1,y0,y1,s,m){this.quad(roadp(x0,y0,s),roadp(x1,y0,s),roadp(x1,y1,s),roadp(x0,y1,s),m);}
 box(x0,x1,y0,y1,s0,s1,m,top=m){
  this.strip(x0,x1,y0,s0,s1,m);this.strip(x0,x1,y1,s0,s1,top);this.wall(x0,y0,y1,s0,s1,m);this.wall(x1,y0,y1,s0,s1,m);this.front(x0,x1,y0,y1,s0,m);this.front(x0,x1,y0,y1,s1,m);
 }
 cylinder(x,y,s,r,length,m,steps=20){
  const a=[],b=[],ns=[];for(let i=0;i<steps;i++){const t=i*TAU/steps,xx=Math.cos(t),yy=Math.sin(t);a.push(roadp(x+r*xx,y+r*yy,s));b.push(roadp(x+r*xx,y+r*yy,s+length));ns.push([xx,yy,0]);}
  for(let i=0;i<steps;i++){const j=(i+1)%steps;this.face([a[i],a[j],b[j],b[i]],m,[ns[i],ns[j],ns[j],ns[i]]);}
 }
 treePlane(points,index){
  const a=(index+.006)/4,d=(index+.994)/4,uv=[[a,1],[d,1],[d,0],[a,0]],n=nrm(points[0],points[1],points[2]);
  for(const j of [0,1,2,0,2,3])this.vert(points[j],n,{color:[...uv[j],0],props:[0,1,0,13]});
 }
 ellipsoid(x,y,s,rx,ry,rz,m,segments=10,rings=6){
  const grid=[];for(let j=0;j<=rings;j++){const q=-PI/2+j*PI/rings,ring=[];for(let i=0;i<segments;i++){const a=i*TAU/segments,xx=Math.cos(q)*Math.cos(a),yy=Math.sin(q),zz=Math.cos(q)*Math.sin(a);ring.push({p:roadp(x+xx*rx,y+yy*ry,s+zz*rz),n:norm([xx/rx,yy/ry,zz/rz])});}grid.push(ring);}
  for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const k=(i+1)%segments,v=[grid[j][i],grid[j][k],grid[j+1][k],grid[j+1][i]];this.face(v.map(p=>p.p),m,v.map(p=>p.n));}
 }
}
const arch=[[-5.15,0],[-5.15,2.5],...Array.from({length:41},(_,i)=>{const a=PI-i*PI/40;return [5.15*Math.cos(a),2.5+3.55*Math.sin(a)];}).slice(1,-1),[5.15,2.5],[5.15,0]];
export function roadChunk(k){
 const b=new Builder(),s0=k*CHUNK,s1=s0+CHUNK;
 // World mesh is clipped by GPU; stable coordinates and depth testing replace the 2D painter's algorithm.
 for(let s=s0;s<s1;s+=5){
  const e=s+5,inside=s>=ROAD.portalIn&&s<ROAD.portalOut;
  b.strip(-4.95,4.95,0,s,e,M.asphalt);
  b.strip(-3.56,-3.43,.012,s,e,M.line);b.strip(3.43,3.56,.012,s,e,M.line);
  if(inside){
   b.strip(-.175,-.065,.016,s,e,M.line);b.strip(.065,.175,.016,s,e,M.line);
   for(let i=0;i<arch.length-1;i++){
    const a=arch[i],d=arch[i+1],normalA=norm([-a[0]/(5.15*5.15),-(a[1]-2.5)/(3.55*3.55),0]),normalD=norm([-d[0]/(5.15*5.15),-(d[1]-2.5)/(3.55*3.55),0]);
    b.face([roadp(...a,s),roadp(...d,s),roadp(...d,e),roadp(...a,e)],M.vault,[normalA,normalD,normalD,normalA]);
   }
   for(const side of [-1,1]){
    const x=side*5.13,xa=side*5.115,inner=side*3.8,outer=side*5.12;
    b.wall(x,.18,2.24,s,e,M.wall);b.wall(xa,.18,.43,s,e,M.wallDark);b.wall(xa,1.66,1.87,s,e,M.green);b.wall(xa,1.87,1.895,s,e,M.curb);
    for(const y of [.82,1.26,2.20])b.wall(side*5.112,y,y+.013,s,e,M.grout);
    for(let i=0;i<4;i++){const t=s+i*1.25;b.wall(side*5.111,.44,1.65,t,t+.014,M.grout);}
    const tx=side*4.94;b.box(Math.min(x,tx),Math.max(x,tx),2.50,2.67,s,e,M.railDark,M.steel);
    b.wall(side*4.925,2.70,2.744,s,e,M.duct);
    b.box(Math.min(x,tx),Math.max(x,tx),2.43,2.67,s+2.46,s+2.54,M.duct);
    b.strip(inner,outer,.15,s,e,M.walk);
    b.wall(inner,0,.10,s,e,M.wallDark);b.quad(roadp(inner,.10,s),roadp(inner+side*.07,.15,s),roadp(inner+side*.07,.15,e),roadp(inner,.10,e),M.curb);
    b.strip(side*4.94,side*5.08,.157,s,e,M.grout);
    b.strip(inner,outer,.155,s+.005,s+.021,M.grout);
    if(s%10===0){b.strip(side*3.86,side*4.13,.156,s+1.5,s+2.18,M.black);for(let j=0;j<8;j++)b.strip(side*3.88,side*4.11,.161,s+1.55+j*.075,s+1.576+j*.075,M.steel);}
    if(s%20===0){b.box(Math.min(xa,side*5.03),Math.max(xa,side*5.03),.65,.89,s+2.35,s+2.62,M.black);b.wall(side*5.025,.70,.84,s+2.38,s+2.59,M.orange);}
    if(s%75===0){b.box(Math.min(xa,side*5.07),Math.max(xa,side*5.07),.26,2.12,s+1.25,s+2.72,M.wallDark,M.curb);b.box(Math.min(xa,side*5.03),Math.max(xa,side*5.03),.78,1.61,s+1.58,s+2.41,M.red);b.wall(side*5.02,1.12,1.50,s+1.70,s+2.29,M.wall);b.front(Math.min(side*4.39,side*5.08),Math.max(side*4.39,side*5.08),1.98,2.35,s+1.31,M.red);}
    if(s%120===0)b.front(Math.min(side*4.31,side*5.08),Math.max(side*4.31,side*5.08),2.13,2.47,s+3.04,M.sign);
   }
   if(s%25===0)for(let i=0;i<arch.length-1;i++){
    const a=arch[i],d=arch[i+1];b.quad(roadp(a[0]*.999,a[1]-.006,s+2.47),roadp(d[0]*.999,d[1]-.006,s+2.47),roadp(d[0]*.999,d[1]-.006,s+2.52),roadp(a[0]*.999,a[1]-.006,s+2.52),M.joint);
   }
   // Luminaire fixtures: no billboard, actual metal housing and luminous diffuser.
   for(const x of [-2.65,2.65]){b.box(x-.055,x+.055,5.43,5.48,s,e,M.duct);
    for(let t=Math.floor((s-2.5)/13)*13+2.5;t<e;t+=13){let a=Math.max(s,t),d=Math.min(e,t+1.85);if(d<=a)continue;b.box(x-.235,x+.235,5.35,5.43,a,d,M.lampCase);b.strip(x-.185,x+.185,5.343,a+.002,d-.002,M.lamp);}
   }
   if(s%95===0){for(const x of [-1.25,1.25]){
    b.cylinder(x,4.99,s+1.05,.48,2.15,M.duct,24);
    b.cylinder(x,4.99,s+1.02,.50,.09,M.steel,24);b.cylinder(x,4.99,s+3.14,.50,.09,M.steel,24);
    for(const ss of [s+1.015,s+3.235]){const pts=Array.from({length:24},(_,j)=>roadp(x+Math.cos(j*TAU/24)*.453,4.99+Math.sin(j*TAU/24)*.453,ss));b.face(pts,M.black);for(let j=-4;j<=4;j++){const yy=j*.092,w=Math.sqrt(Math.max(0,.43**2-yy*yy));b.front(x-w,x+w,4.99+yy-.012,4.99+yy+.012,ss+(ss===s+1.015?-.007:.007),M.steel);}}
    b.box(x-.06,x+.06,5.42,5.91,s+1.7,s+1.84,M.steel);
   }}
   if(s%150===0){b.box(-3.18,3.18,4.42,4.53,s+2.45,s+2.57,M.steel);for(const x of [-1.75,1.75]){b.box(x-.30,x+.30,4.02,4.44,s+2.43,s+2.60,M.black);for(const ss of [s+2.42,s+2.61]){b.front(x-.027,x+.027,4.10,4.36,ss,M.signal);b.face([roadp(x-.14,4.22,ss),roadp(x,4.08,ss),roadp(x+.14,4.22,ss)],M.signal);}}}
  }else{
   // The imported DEM heightfield is only used outside tunnel portals.
   for(const side of [-1,1]){
    b.strip(side*4.95,side*6.0,.002,s,e,M.edge);
    const xs=[6,8,12,20,32,50,75,105,140,180,230,300];
    for(let i=0;i<xs.length-1;i++){const a=side*xs[i],d=side*xs[i+1];
     b.quad(roadp(a,terrainHeight(s,a),s),roadp(d,terrainHeight(s,d),s),roadp(d,terrainHeight(e,d),e),roadp(a,terrainHeight(e,a),e),i<1?M.dirt:M.grass);
    }
    const x=side*5.45;b.box(x-.035,x+.035,.43,.82,s,e,M.steel);
    b.wall(side*5.39,.77,.82,s,e,M.steel);b.wall(side*5.398,.58,.65,s,e,M.railDark);b.wall(side*5.39,.43,.48,s,e,M.steel);
    b.box(x-.085,x+.085,.01,.91,s+2.44,s+2.56,M.railDark,M.steel);b.front(x-.06,x+.06,.73,.81,s+2.43,M.orange);
    // Three-dimensional vegetation geometry, varied canopy heights and irregular shapes.
    if(s%10===0&&Math.min(Math.abs(s-ROAD.portalIn),Math.abs(s-ROAD.portalOut))>14){
     for(let j=0;j<2;j++){const seed=s*4+side*7+j*1001,x=side*(12+j*22+hash(seed)*6),ss=s+1+hash(seed+1)*3,h=4.2+hash(seed+2)*4.7,base=terrainHeight(ss,x);
      const index=Math.floor(hash(seed+88)*4),rr=h*.40;
      for(const angle of [hash(seed+31)*PI,hash(seed+31)*PI+PI/2]){
       const dx=Math.cos(angle)*rr,dz=Math.sin(angle)*rr;
       b.treePlane([roadp(x-dx,base,ss-dz),roadp(x+dx,base,ss+dz),roadp(x+dx,base+h,ss+dz),roadp(x-dx,base+h,ss-dz)],index);
      }
     }
    }
   }
   for(let t=Math.floor(s/12)*12;t<e;t+=12){const a=Math.max(t,s),d=Math.min(t+5.5,e);if(d>a)b.strip(-.065,.065,.016,a,d,M.line);}
  }
 }
 // Portal facade and layered entrance structure. Both ends have two-sided 3D rings.
 for(const ss of [ROAD.portalIn,ROAD.portalOut]){
  if(ss<s0||ss>=s1)continue;const dir=ss===ROAD.portalIn?-1:1,p=ss+dir*.1;
  for(let i=0;i<arch.length-1;i++){
   const a=arch[i],d=arch[i+1],aa=[a[0]*1.23,a[1]*1.18+.25],dd=[d[0]*1.23,d[1]*1.18+.25];
   b.quad(roadp(...aa,p),roadp(...dd,p),roadp(...d,p),roadp(...a,p),M.vault);
   const a2=[a[0]*1.045,a[1]*1.040+.06],d2=[d[0]*1.045,d[1]*1.040+.06];
   b.quad(roadp(...a2,p+dir*.09),roadp(...d2,p+dir*.09),roadp(...d,p),roadp(...a,p),M.curb);
  }
  for(const side of [-1,1])for(let j=0;j<4;j++)b.box(Math.min(side*6.2,side*13.0),Math.max(side*6.2,side*13.0),j*.80,(j+1)*.80-.015,ss-.35,ss+.35,M.vault);
  b.front(-2.8,2.8,7.08,7.80,p+dir*.18,M.sign);
 }
 for(const s of [205,570,1320,2200])if(s>=s0&&s<s1){b.box(-1.94,1.94,3.67,4.83,s-.055,s+.055,M.sign);b.box(-2.1,2.1,4.83,4.92,s-.065,s+.065,M.steel);}
 return new Float32Array(b.arr);
}
function vehicleMaterial(name){
 const c=vehicleMats[name]||[175,181,182];
 if(name==='paint'||name==='paintHi'||name==='paintDark')return mat(name==='paintDark'?'#777a75':name==='paintHi'?'#e8e8e2':'#dbddd8',.36,name==='paintDark'?.53:.22,0,1);
 if(name.startsWith('glass')||name==='mirror'||name==='optic')return mat(c,.08,.12,0,2);
 if(['rubber','tread','treadGroove','underbody'].includes(name))return mat(c,0,.91,0,6);
 if(name==='head'||name==='ledWhite')return mat('#e5ebd9',.06,.18,0,7);
 if(name==='tail'||name==='ledRed')return mat(name==='tail'?'#ae201e':'#f1553b',.08,.22,0,8);
 if(name==='reverse')return mat('#b4c3b9',.07,.20,0,9);
 if(['rim','chrome','chromeDark','brakeDisc','lensSilver','rail','barrelBand'].includes(name))return mat(c,.78,.27);
 if(name.startsWith('camo'))return mat(c,.18,.83,0,4);
 if(name.startsWith('armor')||name.startsWith('track')||name.startsWith('hub')||name==='barrel')return mat(c,.45,.64,0,4);
 return mat(c,.06,.66);
}
const smoothGroup=n=>n.startsWith('paint')?'paint':n==='glass'||n==='glassRoof'?'glass':n==='rubber'||n==='tread'?'wheel':null;
export function meshVertices(faces){
 const shared=new Map(),b=new Builder(),key=(p,g)=>g+':'+p.map(v=>Math.round(v*10000)).join(',');
 for(const f of faces){if(f.normals)continue;const g=smoothGroup(f.mat);if(!g)continue;for(const p of f.v){const k=key(p,g);if(!shared.has(k))shared.set(k,[]);shared.get(k).push(f.n);}}
 for(const f of faces){const g=smoothGroup(f.mat),ns=f.normals||f.v.map(p=>{if(!g)return f.n;const ns=shared.get(key(p,g))||[f.n],sum=[0,0,0];for(const n of ns){const d=n.reduce((v,x,i)=>v+x*f.n[i],0);if(d>.38)for(let i=0;i<3;i++)sum[i]+=n[i]*(.2+d);}return norm(sum);});b.face(f.v,vehicleMaterial(f.mat),ns);}
 return new Float32Array(b.arr);
}
// Perspective is mathematically aligned with the existing camera and 2D character/effects overlay.
export const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
layout(location=3) in vec4 aMat;
uniform vec4 uCamera; // world x, eye y, chainage, direction
uniform vec4 uProjection; // x and y focal scales, horizon clip-space fraction, shear
uniform vec4 uVehicle; // world x, y, s, yaw
uniform vec4 uCar; // width, length, height, roll
uniform vec4 uDamage; // front, rear, side, road slope
uniform float uTurret;
uniform vec3 uView;
uniform float uBurnt;
uniform int uLocal;
out vec3 vPosition;out vec3 vNormal;out vec3 vColor;out vec4 vMat;out vec3 vObject;
vec2 rotate(vec2 p,float a){return vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a));}
void main(){
 vec3 p=aPosition,n=aNormal;vObject=p;
 if(uLocal==1){
  p.xz=rotate(p.xz,uTurret);n.xz=rotate(n.xz,uTurret);
  float L=uCar.y*.5,B=uCar.x*.5,H=uCar.z;
  if(p.z>L*.52){float q=(p.z/L-.52)/.48;p.z-=uDamage.x*q*q*.52;p.y-=uDamage.x*q*.12*sin(p.x*4.1+1.);}
  if(p.z< -L*.52){float q=(-p.z/L-.52)/.48;p.z+=uDamage.y*q*q*.53;p.y-=uDamage.y*q*.13*cos(p.x*4.9);}
  if(abs(p.x)>B*.67){p.x-=sign(p.x)*uDamage.z*.20*max(0.,cos(p.z*1.8));p.y+=uDamage.z*.055*sin(p.z*3.);}
  if(uBurnt>.5){p.y*=.68+.17*abs(sin(p.z*2.1+p.x*3.1));p.x*=.89+.06*cos(p.z*4.+p.x);p.z*=.91;p.y=max(.07,p.y);}
  if(abs(uCar.w)>.0001){float cy=H*.48;p.xy=rotate(vec2(p.x,p.y-cy),-uCar.w)+vec2(0.,abs(cos(uCar.w))*cy+abs(sin(uCar.w))*B+.035);n.xy=rotate(n.xy,-uCar.w);}
  p.xz=rotate(p.xz,uVehicle.w);n.xz=rotate(n.xz,uVehicle.w);
  p.x+=p.z*uDamage.w;
  p+=uVehicle.xyz;
 }
 vPosition=p;vNormal=n;vColor=aColor;vMat=aMat;
 float dz=p.z-uCamera.z,z=dz*uCamera.w;
 float x=(p.x-uCamera.x-uProjection.w*dz)*uCamera.w;
 if(uView.z>.5){float dx=p.x-uCamera.x;x=uView.y*dx-uView.x*dz;z=uView.x*dx+uView.y*dz;}
 float y=p.y-uCamera.y;
 gl_Position=vec4(x*uProjection.x,y*uProjection.y+uProjection.z*z,1.00257*z-1.102,z);
}`;
export const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 vPosition;in vec3 vNormal;in vec3 vColor;in vec4 vMat;in vec3 vObject;
uniform vec4 uCamera;uniform vec4 uProjection;uniform vec3 uTint;uniform vec3 uOutage;uniform vec4 uFlags; // night, rain, brake, reverse
uniform float uWear;uniform float uBurnt;uniform int uLocal;uniform sampler2D uTrees;
out vec4 outColor;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(a),hash(a+vec3(1,0,0)),f.x),mix(hash(a+vec3(0,1,0)),hash(a+vec3(1,1,0)),f.x),f.y),mix(mix(hash(a+vec3(0,0,1)),hash(a+vec3(1,0,1)),f.x),mix(hash(a+vec3(0,1,1)),hash(a+vec3(1,1,1)),f.x),f.y),f.z);}
float Dggx(float NoH,float a){float r=a*a,den=NoH*NoH*(r-1.)+1.;return r/(3.14159265*den*den+.00001);}
float G(float nd,float k){return nd/(nd*(1.-k)+k+.00001);}
void main(){
 float kind=vMat.w,rough=clamp(vMat.y,.08,1.),metal=vMat.x;
 if(kind>12.5){
  vec4 t=texture(uTrees,vColor.xy);if(t.a<.47)discard;float dim=uFlags.x>.5?.46:.90;
  vec3 tree=t.rgb*dim;float fog=1.-exp(-abs(vPosition.z-uCamera.z)*.0028);outColor=vec4(mix(tree,vec3(.40,.48,.44),fog*.5),1.);return;
 }
 if(kind>11.5){outColor=vec4(.018,.023,.025,.16);return;}
 vec3 V=normalize(uCamera.xyz-vPosition),N=normalize(vNormal);
 // All road surfaces and double-sided lens elements are visible from either direction.
 if(dot(N,V)<0.)N=-N;
 vec3 c=vColor,world=vPosition;
 bool indoor=world.z>=140.&&world.z<2470.;
 float power=indoor?mix(1.,uOutage.z,smoothstep(0.,12.,world.z-uOutage.x)*smoothstep(0.,12.,uOutage.y-world.z)):1.;
 float wet=(uFlags.y>.5?1.:0.);
 float emission=vMat.z;
 if(kind>.5&&kind<1.5){c*=uTint;rough=mix(rough,.20,wet*.4);c*=1.-uWear*.28;}
 if(kind>2.5&&kind<3.5){
  float detail=noise(world*8.)*.42+noise(world*28.)*.36+noise(world*.40)*.22;
  c*=.83+detail*.36;
  if(abs(fract(world.z/5.)-.015)<.006)c*=.87;
  rough=mix(.86,.39,wet);
  float bump=noise(world*17.)-.5;N=normalize(N+vec3(bump*.13,0.,(noise(world*20.+7.)-.5)*.13));
 }else if(kind>3.5&&kind<4.5){
  c*=.94+.08*noise(world*.4)+.075*noise(world*12.);
  if(uLocal==0)c*=.95+.09*noise(vec3(world.x*3.,world.y*.36,world.z*.19));
 }else if(kind>4.5&&kind<5.5){
  c*=.62+.47*noise(world*.7)+.25*noise(world*4.);
 }else if(kind>5.5&&kind<6.5){c*=.86+.22*noise(vObject*45.);}
 else if(kind>6.5&&kind<7.5){emission=mix(.15,1.55,uFlags.x);}
 else if(kind>7.5&&kind<8.5){emission=uFlags.z>.5?1.9:.34;}
 else if(kind>8.5&&kind<9.5){emission=uFlags.w>.5?2.3:0.;}
 else if(kind>9.5&&kind<10.5){c*=.82+.18*noise(world*28.);}
 vec3 albedo=pow(max(c,vec3(.002)),vec3(2.2));
 vec3 F0=mix(vec3(.04),albedo,metal);
 if(kind>1.5&&kind<2.5)F0=vec3(.12,.16,.17);
 // Periodic physically shaded overhead lights, plus a second lamp streak for clearcoat.
 float nearestLamp=floor((world.z-2.5)/13.+.5)*13.+3.35;
 vec3 L;float strength;vec3 lightColor;
 if(indoor){
  float pathX=uCamera.x+uProjection.w*(nearestLamp-uCamera.z);float sx=sign(world.x-pathX)*2.65;vec3 lamp=vec3(pathX+sx,5.38,nearestLamp);vec3 d=lamp-world;
  L=normalize(d);strength=2.7/(1.+dot(d,d)*.075);lightColor=vec3(1.,.98,.89);
 }else{L=normalize(vec3(-.47,.86,.28));strength=uFlags.x>.5?.25:1.5;lightColor=vec3(1.,.96,.85);}
 float NoV=max(.001,dot(N,V)),NoL=max(0.,dot(N,L)),NoH=max(0.,dot(N,normalize(L+V))),VoH=max(0.,dot(V,normalize(L+V)));
 vec3 F=F0+(1.-F0)*pow(1.-VoH,5.);
 float alpha=rough*rough,k=(rough+1.)*(rough+1.)*.125;
 vec3 spec=F*Dggx(NoH,alpha)*G(NoV,k)*G(NoL,k)/max(.001,4.*NoV*NoL);
 vec3 diffuse=(1.-F)*(1.-metal)*albedo/3.14159265;
 vec3 lit=(diffuse+spec)*NoL*lightColor*strength*power;
 float hemi=clamp(N.y*.5+.5,0.,1.);
 vec3 ambient=indoor?mix(vec3(.15,.17,.16),vec3(.43,.47,.44),hemi):mix(vec3(.22,.26,.19),vec3(.57,.70,.77),hemi);
 if(!indoor&&uFlags.x>.5)ambient*=.47;
 float side=abs(world.x-(uCamera.x+uProjection.w*(world.z-uCamera.z)));
 float ao=indoor&&uLocal==0?1.-.18*smoothstep(3.8,5.3,side)*(1.-smoothstep(.2,1.3,world.y)):1.;
 lit+=albedo*ambient*(1.-metal*.35)*ao*power;
 vec3 R=reflect(-V,N);
 float fresnel=pow(1.-NoV,4.);
 vec3 env=indoor?mix(vec3(.10,.13,.12),vec3(.50,.55,.52),smoothstep(-.3,.35,R.y)):mix(vec3(.14,.20,.16),vec3(.69,.80,.89),smoothstep(-.15,.55,R.y));
 if(!indoor&&uFlags.x>.5)env*=.43;
 // Analytic reflection of continuous tunnel strip lighting, width controlled by roughness.
 if(indoor&&R.y>.05){
  float t=(5.35-world.y)/R.y;float rz=world.z+R.z*t;
  float streak=pow(max(0.,cos((rz-3.35)/13.*6.2831853)),mix(19.,2.,rough));
  env+=vec3(1.,.98,.88)*streak*max(0.,1.-rough)*.82;
 }
 env*=power;
 lit+=env*(F0+fresnel*(1.-F0))*(1.-rough*.6)*(.32+metal*.45);
 if(kind>.5&&kind<1.5){
  float coat=0.035+0.30*pow(1.-NoV,4.);
  lit+=env*coat*(1.-rough*.55);
 }
 if(kind>1.5&&kind<2.5){
  // Dark, coated glazing, subtle cabin silhouettes, and reflected luminaire strip.
  float cabin=1.;
  if(abs(vObject.z)>.3){float x=abs(vObject.x),seat=(1.-smoothstep(.13,.19,abs(x-.38)))*smoothstep(.63,.79,vObject.y)*(1.-smoothstep(1.04,1.12,vObject.y));cabin-=seat*.10;}
  float heater=(1.-smoothstep(.025,.075,abs(fract(vObject.y/.06)-.5)))*.015;
  lit=(lit*.28+env*(.075+fresnel*.30)+vec3(.004,.009,.010))*cabin+heater*vec3(.35,.27,.21);
 }
 if(kind>.5&&kind<1.5)lit+=env*(.035+.11*fresnel);
 lit+=pow(max(c,vec3(.002)),vec3(1.7))*emission*(uLocal==0?power:1.);
 if(uLocal==1&&uBurnt>.5){float soot=.055+.035*noise(vObject*9.);lit=mix(lit,vec3(soot*.91,soot*.79,soot*.66),.88);}
 float distance=abs(world.z-uCamera.z),fog=1.-exp(-distance*(indoor?.0027:.0018));
 vec3 fogColor=indoor?vec3(.085,.11,.105):uFlags.x>.5?vec3(.07,.11,.15):vec3(.32,.42,.45);
 lit=mix(lit,fogColor,fog*.58);
 // Gentle filmic compression and output in sRGB.
 lit=lit/(vec3(1.)+lit*.45);
 outColor=vec4(pow(max(lit,vec3(0.)),vec3(1./2.2)),1.);
}`;
function shader(gl,type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
export class WebGLWorld{
 constructor(){
  this.canvas=document.createElement('canvas');const gl=this.gl=this.canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl)throw Error('WebGL 2 unavailable');
  const p=this.program=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,vertex));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  this.u={};for(const n of ['uCamera','uProjection','uVehicle','uCar','uDamage','uTurret','uView','uBurnt','uLocal','uTint','uFlags','uOutage','uWear','uTrees'])this.u[n]=gl.getUniformLocation(p,n);
  this.trees=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.trees);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const atlas=new Image();atlas.onload=()=>{if(this.lost)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.trees);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);};atlas.src='assets/trees-atlas.webp';
  this.chunks=new Map();this.vehicles=new Map();this.revision=terrainRevision();this.shadow=null;
  this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true;});
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
 }
 upload(data,dynamic=false,prior=null){
  const gl=this.gl,vao=prior?.vao||gl.createVertexArray(),buffer=prior?.buffer||gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
  for(const [i,n,offset] of [[0,3,0],[1,3,3],[2,3,6],[3,4,9]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,52,offset*4);}
  gl.bindVertexArray(null);return {vao,buffer,count:data.length/13};
 }
 delete(m){if(m){this.gl.deleteBuffer(m.buffer);this.gl.deleteVertexArray(m.vao);}}
 draw(m){if(!m?.count)return;const gl=this.gl;gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.count);}
 getCar(v,detail){
  const key=vehicleMeshKey(v,detail);
  if(this.vehicles.has(key))return this.vehicles.get(key);
  if(detail==='ultra')for(const [k,old] of this.vehicles){if(k.endsWith(':ultra')){this.delete(old.body);this.delete(old.turret);this.vehicles.delete(k);}}
  const mesh=v.kind==='tank'?getTankMesh(v,detail):getVehicleMesh(v,detail),res={body:this.upload(meshVertices(mesh.faces)),turret:mesh.turret?this.upload(meshVertices(mesh.turret)):null};
  this.vehicles.set(key,res);
  if(this.vehicles.size>110){const oldest=this.vehicles.keys().next().value,old=this.vehicles.get(oldest);this.delete(old.body);this.delete(old.turret);this.vehicles.delete(oldest);}
  return res;
 }
 render(renderer,g,cars,{cs,cx,cy,focal,horizon,slope,dir,night,pose}){
  if(this.lost)return false;const c=this.canvas,gl=this.gl;
  const d=Math.min(renderer.profile?.scale||1.25,globalThis.devicePixelRatio||1,1600/Math.max(1,renderer.w)),w=Math.max(1,Math.round(renderer.w*d)),h=Math.max(1,Math.round(renderer.h*d));
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;gl.viewport(0,0,w,h);}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.trees);gl.uniform1i(this.u.uTrees,0);
  const u=this.u,camX=roadCenter(cs)+cx,flags=[night?1:0,g.scenario==='rain'?1:0,0,0];
  gl.uniform4f(u.uCamera,camX,cy,cs,dir);gl.uniform3f(u.uView,pose?.sin||0,pose?.cos??1,pose?1:0);gl.uniform1f(u.uBurnt,0);gl.uniform4f(u.uProjection,focal*2/renderer.w,focal*2/renderer.h,1-2*horizon/renderer.h,slope);
  const outage=activeOutage(g);gl.uniform3f(u.uOutage,outage?.s||0,outage?.endS||0,outage?trafficLightAt(g,(outage.s+outage.endS)/2):1);
  gl.uniform4fv(u.uFlags,flags);gl.uniform1i(u.uLocal,0);gl.uniform3f(u.uTint,1,1,1);gl.uniform1f(u.uWear,0);
  const revision=terrainRevision();if(revision!==this.revision){for(const m of this.chunks.values())this.delete(m);this.chunks.clear();this.revision=revision;}
  const far=renderer.mobile?Math.min(FAR,(renderer.profile?.far||260)+40):FAR,lo=Math.floor((cs+(pose?(pose.cos<-.25?-far:-65):dir<0?-far:-20))/CHUNK),hi=Math.floor((cs+(pose?(pose.cos>.25?far:65):dir>0?far:20))/CHUNK);
  for(let k=lo;k<=hi;k++){if(!this.chunks.has(k))this.chunks.set(k,this.upload(roadChunk(k)));this.draw(this.chunks.get(k));}
  for(const [k,m] of this.chunks)if(k<lo-3||k>hi+3){this.delete(m);this.chunks.delete(k);}
  // Soft contact shadows, blended after opaque road and before vehicles.
  const shadows=new Builder();for(const v of cars){const b=v.width*.5+.27,l=v.length*.5+.28,y=(v.groundY||0)+.026;for(let i=0;i<3;i++){const pad=.18*i;shadows.strip(v.x-b+pad,v.x+b-pad,y+.002*i,v.s-l+pad,v.s+l-pad,M.shadow);}}
  this.shadow=this.upload(new Float32Array(shadows.arr),true,this.shadow);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);this.draw(this.shadow);gl.depthMask(true);gl.disable(gl.BLEND);
  gl.uniform1i(u.uLocal,1);
  for(const v of cars){
   const detail=renderer.profile?.ultra&&v.id===-1&&designFor(v)&&v.kind==='car'?'ultra':Math.abs(v.s-cs)<(renderer.profile?.detail||55)*(designFor(v)?(renderer.mobile?.65:.84):1)||v.id===-1||v.wrecked,mesh=this.getCar(v,detail);
   const vx=roadCenter(v.s)+v.x,vy=(v.airY||0)+(v.groundY||0);gl.uniform4f(u.uVehicle,vx,vy,v.s,v.yaw||0);gl.uniform4f(u.uCar,v.width,v.length,v.height||1.5,v.roll||0);
   gl.uniform4f(u.uDamage,(v.damageFront||0)/100,(v.damageRear||0)/100,(v.damageSide||0)/100,roadCenter(v.s+1)-roadCenter(v.s));
   gl.uniform3fv(u.uTint,col(v.kind==='bus'?'#e4e8e4':v.color));gl.uniform1f(u.uWear,(v.damage||0)/100);gl.uniform1f(u.uBurnt,v.burnt?1:0);gl.uniform4f(u.uFlags,flags[0],flags[1],v.brake?1:0,v.reversing?1:0);
   gl.uniform1f(u.uTurret,0);this.draw(mesh.body);
   if(mesh.turret){gl.uniform1f(u.uTurret,v.turretAngle||0);this.draw(mesh.turret);}
  }
  gl.bindVertexArray(null);return true;
 }
}
