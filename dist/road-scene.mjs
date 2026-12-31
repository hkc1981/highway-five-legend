// Original world-space road scenery and material maps. No game assets are borrowed.
import {ROAD,clamp} from './engine.mjs';
import {trafficLightAt} from './traffic-events.mjs';
import {terrainHeight,terrainRevision} from './geodata.mjs';
const PI=Math.PI,TAU=PI*2,step=5;
const rnd=n=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a);};
const rgb=(a,b=a,c=a)=>'rgb('+[a,b,c].map(n=>Math.round(clamp(n,0,255))).join(',')+')';
const mix=(a,b,t)=>a+(b-a)*t;
const noise=(x,y,seed)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,f=u*u*(3-2*u),g=v*v*(3-2*v);return mix(mix(rnd(a*67+b*113+seed),rnd((a+1)*67+b*113+seed),f),mix(rnd(a*67+(b+1)*113+seed),rnd((a+1)*67+(b+1)*113+seed),f),g);};
function material(kind){
 const t=document.createElement('canvas');t.width=t.height=256;const c=t.getContext('2d'),d=c.createImageData(256,256),p=d.data;
 const colors={asphalt:[70,73,73],wall:[165,165,157],concrete:[108,111,109],walk:[123,126,122],grass:[75,95,62]};
 const [r,g,b]=colors[kind];let seed=8171+kind.length*971;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  let grain=(seed>>>24)/255-.5,large=noise(x/44,y/37,22)-.5,mid=noise(x/9,y/8,51)-.5;
  const asphalt=kind==='asphalt',stone=kind==='concrete'||kind==='wall',v=grain*(asphalt?33:stone?20:28)+large*(asphalt?12:stone?31:37)+mid*(asphalt?18:stone?12:28);
  const i=(y*256+x)*4;p[i]=r+v;p[i+1]=g+v;p[i+2]=b+v;p[i+3]=255;
 }
 c.putImageData(d,0,0);
 if(kind==='asphalt'){for(let i=0;i<2400;i++){const a=rnd(i*4)*256,b=rnd(i*4+1)*256,s=rnd(i*4+2)*1.5+.25;c.fillStyle=i%4?'#b4b5a91d':'#161b1d45';c.fillRect(a,b,s*1.5,s);}}
 if(kind==='wall'||kind==='concrete'){for(let i=0;i<65;i++){const x=rnd(i+108)*256,y=rnd(i+748)*256,h=12+rnd(i+327)*66;c.fillStyle=i%2?'#32372c13':'#e7e9d71a';c.fillRect(x,y,.4+rnd(i+71)*1.1,h);}}
 if(kind==='walk'){c.strokeStyle='#333b3b66';c.lineWidth=1.4;for(let y=0;y<=256;y+=64){c.beginPath();c.moveTo(0,y);c.lineTo(256,y);c.stroke();}}
 return t;
}
function triangle(c,im,q0,q1,q2,u0,v0,u1,v1,u2,v2){
 const dx1=u1-u0,dy1=v1-v0,dx2=u2-u0,dy2=v2-v0,det=dx1*dy2-dx2*dy1;
 if(Math.abs(det)<1e-6)return;
 const a=((q1[0]-q0[0])*dy2-(q2[0]-q0[0])*dy1)/det,b=((q1[1]-q0[1])*dy2-(q2[1]-q0[1])*dy1)/det,
 cc=((q2[0]-q0[0])*dx1-(q1[0]-q0[0])*dx2)/det,d=((q2[1]-q0[1])*dx1-(q1[1]-q0[1])*dx2)/det;
 c.save();c.beginPath();c.moveTo(...q0);c.lineTo(...q1);c.lineTo(...q2);c.closePath();c.clip();
 c.transform(a,b,cc,d,q0[0]-a*u0-cc*v0,q0[1]-b*u0-d*v0);c.drawImage(im,0,0);c.restore();
}
function texQuad(c,im,q,alpha=.74,v0=0,v1=1){
 if(q.some(p=>!p))return;const [a,b,d,e]=q;
 if(Math.max(...q.map(p=>p[0]))-Math.min(...q.map(p=>p[0]))<2)return;
 c.save();c.globalAlpha=alpha;const w=im.width,h=im.height;
 triangle(c,im,a,b,e,0,h*v0,w,h*v0,0,h*v1);triangle(c,im,d,e,b,w,h*v1,0,h*v1,w,h*v0);c.restore();
}
function landscape(){
 const t=document.createElement('canvas');t.width=1536;t.height=768;const c=t.getContext('2d'),w=t.width,h=t.height;
 let sky=c.createLinearGradient(0,0,0,h*.64);sky.addColorStop(0,'#719baa');sky.addColorStop(.58,'#c2d5d7');sky.addColorStop(1,'#dce1d8');c.fillStyle=sky;c.fillRect(0,0,w,h);
 for(let i=0;i<48;i++){let x=rnd(i+312)*w,y=rnd(i+991)*h*.29,rad=60+rnd(i+713)*130;const g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,'#f2f4ef42');g.addColorStop(1,'#f2f4ef00');c.fillStyle=g;c.save();c.translate(x,y);c.scale(1,.36);c.translate(-x,-y);c.fillRect(x-rad,y-rad,2*rad,2*rad);c.restore();}
 for(let layer=0;layer<5;layer++){
  const top=x=>h*(.40+layer*.075)+(noise(x/130,layer*.87,244)-.5)*h*.26+(noise(x/49,layer*3.2,843)-.5)*h*.07+(noise(x/12,5+layer,173)-.5)*h*.018;
  c.save();c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+5;x+=5)c.lineTo(x,top(x));c.lineTo(w,h);c.closePath();c.clip();
  const colors=['#a0b7b7','#799a98','#63877a','#496f5e','#395d47'],g=c.createLinearGradient(0,h*.2,0,h);g.addColorStop(0,colors[layer]);g.addColorStop(1,['#7f9b9d','#678b88','#456e5f','#355848','#2e4936'][layer]);c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<18000;i++){const x=rnd(i*3+layer*999)*w,y=rnd(i*3+1+layer*111)*h;if(y<top(x))continue;const z=1+layer*.65+rnd(i*3+2)*2;c.fillStyle=i%3===0?'#152c2028':i%3===1?'#d4e1b020':'#45634a25';c.fillRect(x,y,z,z*1.6);}
  c.restore();
 }
 return t;
}

function makeTree(seed){
 const t=document.createElement('canvas');t.width=240;t.height=320;const c=t.getContext('2d');
 const R=n=>rnd(n+seed*1000),cx=120;
 c.lineCap='round';c.strokeStyle='#504b38';c.lineWidth=9;c.beginPath();c.moveTo(cx,316);c.bezierCurveTo(cx-5,258,cx+7,176,cx-3,122);c.stroke();
 const clusters=[];
 for(let i=0;i<29;i++){const a=R(i*6)*TAU,rad=Math.pow(R(i*6+1),.6),x=120+Math.cos(a)*86*rad,y=115+Math.sin(a)*96*rad,sz=15+R(i*6+2)*26;clusters.push([x,y,sz]);c.strokeStyle='#4b5039';c.lineWidth=2+R(i+400)*3;c.beginPath();c.moveTo(cx,272-R(i+77)*68);c.quadraticCurveTo((cx+x)/2,y+42,x,y);c.stroke();}
 clusters.sort((a,b)=>a[1]-b[1]);
 for(let i=0;i<clusters.length;i++){
  const [x,y,r]=clusters[i],g=c.createRadialGradient(x-r*.24,y-r*.32,1,x,y,r*1.25);g.addColorStop(0,['#7b9254','#69894b','#76915a'][seed%3]);g.addColorStop(.5,'#456a3b');g.addColorStop(.86,'#294e30df');g.addColorStop(1,'#294e3000');c.fillStyle=g;c.fillRect(x-r*1.3,y-r*1.3,r*2.6,r*2.6);
  for(let j=0;j<210;j++){const a=R(j*4+i*793)*TAU,d=Math.sqrt(R(j*4+1+i*793))*r*1.05,xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d*.85,k=R(j*4+2+i*793),size=1+k*2.6;c.fillStyle=k>.77?'#b2bd774f':k>.38?'#72934a67':'#263e2657';c.fillRect(xx,yy,size*1.3,size);}
 }
 return t;
}
const arch=[[-5.15,0],[-5.15,2.52],...Array.from({length:23},(_,i)=>{const a=PI-i*PI/22;return [5.15*Math.cos(a),2.52+3.53*Math.sin(a)];}).slice(1,-1),[5.15,2.52],[5.15,0]];
export class RoadScene{
 constructor(){this.maps={};for(const k of ['asphalt','wall','concrete','walk','grass'])this.maps[k]=material(k);this.land=landscape();this.trees=Array.from({length:5},(_,i)=>makeTree(i+1));this.treePhoto=new Image();this.treePhoto.src='assets/trees-atlas.webp';this.heights=new Map();this.heightRevision=terrainRevision();this.photo=new Image();this.photo.src='assets/mountain-panorama.webp';}
 draw(renderer,g,{project,cs,cx,cy,focal,horizon,dir,night}){
  if(this.heightRevision!==terrainRevision()){this.heights.clear();this.heightRevision=terrainRevision();}if(this.heights.size>28000)this.heights.clear();
  const H=(s,x)=>{const k=Math.round(s*2)/2+':'+Math.round(x*2)/2;if(!this.heights.has(k))this.heights.set(k,terrainHeight(s,x));return this.heights.get(k);};
  let uv0=0,uv1=1;const c=renderer.ctx,w=renderer.w,h=renderer.h,poly=(q,col)=>renderer.poly(q,col),Q=(a,b,d,e,col,mat,alpha)=>{const q=[a,b,d,e];poly(q,col);if(mat)texQuad(c,this.maps[mat],q,alpha,uv0,uv1);};
  const ground=(a,b,y,s0,s1,col,mat,alpha)=>Q(project(a,y,s0),project(b,y,s0),project(b,y,s1),project(a,y,s1),col,mat,alpha);
  const wall=(x,y0,y1,s0,s1,col,mat,alpha)=>Q(project(x,y0,s0),project(x,y1,s0),project(x,y1,s1),project(x,y0,s1),col,mat,alpha);
  const line=(a,b,col,width=1)=>{if(!a||!b)return;c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();};
  const front=(x0,x1,y0,y1,s,col)=>Q(project(x0,y0,s),project(x1,y0,s),project(x1,y1,s),project(x0,y1,s),col);
  const at=(s0,s1,period,offset=0)=>{const hit=Math.ceil((s0-offset+1e-5)/period)*period+offset;return hit<s1-1e-5?hit:null;};
  const textWorld=(s,x,y,ww,hh,txt,sub,fill='#174d3a')=>{const a=project(x-ww/2,y+hh/2,s),b=project(x+ww/2,y-hh/2,s);if(!a||!b)return;const left=Math.min(a[0],b[0]),top=Math.min(a[1],b[1]),bw=Math.abs(b[0]-a[0]),bh=Math.abs(b[1]-a[1]);if(bw<4)return;c.fillStyle='#252b2a';c.fillRect(left-1,top-1,bw+2,bh+2);c.fillStyle=fill;c.fillRect(left,top,bw,bh);if(bw>20){c.fillStyle='#f4f5e8';c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.min(88,Math.max(5,bh*.34))+'px system-ui';c.fillText(txt,left+bw/2,top+bh*.31,bw*.92);if(sub){c.font='600 '+Math.min(68,Math.max(4,bh*.23))+'px system-ui';c.fillText(sub,left+bw/2,top+bh*.76,bw*.92);}}};
  const img=this.photo.complete&&this.photo.naturalWidth?this.photo:this.land;
  c.fillStyle='#768b8b';c.fillRect(0,0,w,h);
  const bh=Math.max(h*.90,w*img.height/img.width),bw=bh*img.width/img.height;c.drawImage(img,(w-bw)/2+clamp(cx*5*dir,-18,18),horizon-bh*.52,bw,bh);
  if(night){c.fillStyle='#0c202b72';c.fillRect(0,0,w,h);}
  c.fillStyle=night?'#34443a':'#61745a';c.fillRect(0,horizon+h*.12,w,h);
  const far=renderer.profile?.far||355,near=cs+dir*1.05,farS=cs+dir*far,lo=Math.min(near,farS),hi=Math.max(near,farS);
  const segments=[];for(let s=Math.floor(lo/step)*step;s<hi;s+=step)segments.push([Math.max(s,lo),Math.min(s+step,hi),s]);
  if(dir===1)segments.reverse();
  const wet=g.scenario==='rain';
  for(const [s0,s1,tile] of segments){
   if(s1-s0<.001)continue;
   const mid=(s0+s1)/2,z=Math.abs(mid-cs),inside=mid>=ROAD.portalIn&&mid<ROAD.portalOut,nearTex=z<(renderer.mobile?50:85),close=z<(renderer.mobile?86:115);uv0=(s0-tile)/step;uv1=(s1-tile)/step;
   const portalDist=Math.min(Math.abs(mid-ROAD.portalIn),Math.abs(mid-ROAD.portalOut)),entrance=inside?clamp(1-portalDist/100,0,1):0;
   const light=.5+.5*Math.cos((mid%13-3.2)/13*TAU),power=trafficLightAt(g,mid),illum=inside?(.84+.035*light+.10*entrance)*power:night?.69:1.02;
   if(inside){
    // Smooth elliptical vault, weathered cast concrete, warm-white wall illumination.
    for(let j=0;j<arch.length-1;){const next=Math.min(arch.length-1,j+(z>100?2:1)),a=arch[j],b=arch[next],level=(a[1]+b[1])*.5;
     const v=(level<2.6?121:115-(level-2.6)*8)*illum,col=rgb(v+4,v+5,v+3),q=[project(...a,s0),project(...b,s0),project(...b,s1),project(...a,s1)];
     if(!q.some(p=>!p)){poly(q,col);c.strokeStyle=col;c.lineWidth=.65;c.stroke();if(z<26&&level>3)texQuad(c,this.maps.concrete,q,.09,uv0,uv1);}
     j=next;
    }
    for(const side of [-1,1]){
     const x=side*5.13,xa=side*5.10;
     wall(x,.18,2.22,s0,s1,rgb(158*illum,160*illum,153*illum),nearTex?'wall':null,.45);
     wall(x,.18,.43,s0,s1,rgb(73*illum,76*illum,71*illum));
     wall(xa,1.66,1.87,s0,s1,rgb(47*illum,91*illum,78*illum));wall(xa,1.87,1.90,s0,s1,rgb(110*illum,136*illum,112*illum));
     wall(xa,2.19,2.22,s0,s1,'#575c57');wall(xa,.44,.46,s0,s1,'#545953');
     // Cast panel joints, narrow tile grout, stains at floor height and conduit bracket shadows.
     if(close){const s=tile+.025;if(s>=s0&&s<s1){line(project(xa,.18,s),project(xa,2.19,s),'#626b666e',Math.max(.5,focal/z*.012));}
      for(const y of [.82,1.26])line(project(xa,y,s0),project(xa,y,s1),'#777e7362',.75);
      if(z<55){for(let i=1;i<4;i++){const ss=tile+i*1.25;if(ss>s0&&ss<s1)line(project(xa,.46,ss),project(xa,1.65,ss),'#6e786c47',.6);}}
     }
     // Raised cable trays and continuous cable bundles.
     const tx=side*4.93;
     wall(tx,2.52,2.66,s0,s1,'#303735');ground(side*4.92,side*5.10,2.66,s0,s1,'#767b72');
     wall(tx,2.70,2.745,s0,s1,'#8a8c7d');
     const bracket=at(s0,s1,5,2.5);if(bracket!==null&&close)front(Math.min(tx,x),Math.max(tx,x),2.43,2.71,bracket,'#525a54');
     const refl=at(s0,s1,20,2.5);if(refl!==null){wall(side*5.06,.66,.92,refl,Math.min(s1,refl+.24),'#2a3331');wall(side*5.05,.70,.86,refl,Math.min(s1,refl+.20),'#ffdd91');}
     // Emergency equipment recess and wall sign, world-anchored.
     const box=at(s0,s1,75,2.5);if(box!==null&&z<220){
      wall(side*5.073,.28,2.10,box,Math.min(s1,box+1.35),'#444d48');wall(side*5.055,.40,1.98,box+.07,Math.min(s1,box+1.24),'#9fa69b');
      wall(side*5.04,.76,1.65,box+.25,Math.min(s1,box+.98),'#833c36');wall(side*5.027,1.09,1.51,box+.35,Math.min(s1,box+.88),'#b3b3a2');
      wall(side*5.025,1.77,1.96,box+.27,Math.min(s1,box+.98),'#e3d9a8');
      textWorld(box+.04,side*4.66,2.27,.64,.32,'SOS','緊急電話','#a85737');
     }
     const exit=at(s0,s1,120,1.5);if(exit!==null&&z<260)textWorld(exit,side*4.50,2.13,.82,.36,side===1?'出口 →':'← 出口','EXIT');
    }
    // Tunnel expansion joints follow the vault geometry.
    const joint=at(s0,s1,25,2.5);if(joint!==null&&close)for(let j=0;j<arch.length-1;j++){const a=arch[j],b=arch[j+1];line(project(a[0]*.998,a[1]-.006,joint),project(b[0]*.998,b[1]-.006,joint),'#333b3b66',Math.max(.6,focal/z*.016));}
   }else{
    ground(-6,6,-.04,s0,s1,night?'#354438':'#526c46',z<42?'grass':null,.45);
    for(const side of [-1,1]){
      const xs=[6,8,14,24,40,65,100,155,230,300];
      for(let i=0;i+1<xs.length;i++){
       const a=side*xs[i],d=side*xs[i+1],ya=H(s0,a),yb=H(s0,d),yc=H(s1,d),yd=H(s1,a);
       const slopeShade=clamp((yb-ya)/(Math.abs(d-a)+1),-.7,1),n=(night?55:72)+slopeShade*9;
       const q=[project(a,ya,s0),project(d,yb,s0),project(d,yc,s1),project(a,yd,s1)],color=rgb(n-4,n+11,n-10);
       if(!q.some(p=>!p)){poly(q,color);c.strokeStyle=color;c.lineWidth=.65;c.stroke();if(z<35&&i===1)texQuad(c,this.maps.grass,q,.25,uv0,uv1);}
      }
    }
    for(const side of [-1,1]){
     // Subtropical woodland and brush between rails and the photographic mountain horizon.
     for(let k=0;k<2;k++){const ts=at(s0,s1,11+k*6,3.4+side*.9+k*2.3);if(ts===null||portalDist<12)continue;
      const x=side*(13+k*15+rnd(tile*3+side+k)*9.0),height=4.1+k*2.5+rnd(tile+side*5+k)*4.5,base=H(ts,x),a=project(x,base,ts),b=project(x,base+height,ts);
      if(!a||!b)continue;const ht=a[1]-b[1],tw=ht*.78;
      if(ht>5&&ht<2500){c.save();c.globalAlpha=night?.70:1;const photo=this.treePhoto;if(photo.complete&&photo.naturalWidth>0){const cell=photo.naturalWidth/4,ix=Math.floor(rnd(tile*6+side+k)*4);c.drawImage(photo,ix*cell,0,cell,photo.naturalHeight,a[0]-tw/2,b[1],tw,ht);}else if(ht<150)c.drawImage(this.trees[Math.floor(rnd(tile*6+side+k)*5)],a[0]-tw/2,b[1],tw,ht);c.restore();}
     }
    }
    for(const side of [-1,1]){
     ground(side*5.0,side*6.4,.003,s0,s1,night?'#454e46':'#7b7f69',nearTex?'concrete':null,.38);
     const x=side*5.45;
     // Three-dimensional W-beam rail, posts, bright galvanized top and dark corrugation.
     wall(x,.42,.82,s0,s1,night?'#747e7c':'#a5adab');wall(side*5.40,.77,.82,s0,s1,'#c1c9c6');
     wall(side*5.41,.59,.65,s0,s1,'#5c6867');wall(side*5.40,.43,.48,s0,s1,'#bdc4be');
     const post=at(s0,s1,5,2.5);if(post!==null){front(x-.085,x+.085,.02,.90,post,'#798486');front(x-.075,x+.075,.76,.84,post+dir*.012,'#e3e6d9');front(x-.046,x+.046,.70,.77,post+dir*.022,'#d8b158');}
     const signS=at(s0,s1,65,2.5);if(signS!==null&&side===1&&z<250){const a=project(side*6.08,0,signS),b=project(side*6.08,1.78,signS),rPt=project(side*6.40,1.78,signS);if(a&&b&&rPt){const r=clamp(Math.abs(rPt[0]-b[0]),1.4,38);line(a,b,'#8a9190',Math.max(1,r*.16));c.fillStyle='#a33430';c.beginPath();c.arc(b[0],b[1],r,0,TAU);c.fill();c.fillStyle='#f2f0e5';c.beginPath();c.arc(b[0],b[1],r*.78,0,TAU);c.fill();if(r>4){c.fillStyle='#242c2b';c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.max(5,r*.89)+'px sans-serif';c.fillText('90',b[0],b[1]);}}}
     if(portalDist<35){const xx=side*(6.8+portalDist*.12);wall(xx,0,2.7,s0,s1,'#8b9085',nearTex?'concrete':null,.58);wall(xx,0,.27,s0,s1,'#4d6554');}
    }
   }
   // Asphalt surface: stable world-aligned aggregate, oil stains, repairs, tyre tracks, light pools.
   const asphalt=inside?rgb(55*illum,58*illum,58*illum):night?'#40494a':'#5a6060';
   ground(-4.9,4.9,0,s0,s1,asphalt,nearTex?'asphalt':null,inside?.50:.72);
   if(inside&&nearTex)ground(-3.80,3.80,.004,s0,s1,'#1d262023');
   if(close){
    for(const x of [-2.41,-1.08,1.08,2.41]){
     ground(x-.22,x+.22,.007,s0,s1,wet?'#121a1d2c':'#14191913');
     ground(x-.12,x+.12,.008,s0,s1,'#151a1a0a');
    }
    if(rnd(tile+13)>.78){
      const a=3.4*(rnd(tile+451)-.5),b=Math.min(s1,s0+1.2+rnd(tile+223)*2.4);
      poly([project(a-.43,.010,s0),project(a+.60,.010,s0+.20),project(a+.54,.010,b),project(a-.32,.010,b-.15)],'#282e2e2a');
    }
    if(rnd(tile+323)>.87)line(project(-3.7,.012,s0+.3),project(3.7,.012,Math.min(s0+.40,s1)),'#30383978',Math.max(.6,focal/z*.01));
   }
   if(inside){
    // Pool of light on road changes with luminaire spacing; wet road has gentle specular streaks.
    const p0=project(0,.01,s0),p1=project(0,.01,s1),power=s=>.035+(.5+.5*Math.cos((s%13-3.2)/13*TAU))*.068+entrance*.03;
    if(p0&&p1&&Math.abs(p0[1]-p1[1])>.01){
     const shade=c.createLinearGradient(0,p0[1],0,p1[1]);shade.addColorStop(0,'rgba(226,233,213,'+power(s0)+')');shade.addColorStop(1,'rgba(226,233,213,'+power(s1)+')');ground(-3.72,3.72,.010,s0,s1,shade);
    }
    if(wet||light>.68)for(const x of [-2.22,2.22]){ground(x-.18,x+.18,.011,s0,s1,wet?'#d3e2db20':'#dce7d50b');}
   }
   // Paint edges and real tunnel solid double-white divider. No lane-change dashes indoors.
   const white=inside?rgb(215*illum,218*illum,204*illum):'#e2e3d4';
   ground(-3.56,-3.43,.018,s0,s1,white);ground(3.43,3.56,.018,s0,s1,white);
   if(inside){ground(-.175,-.065,.019,s0,s1,white);ground(.065,.175,.019,s0,s1,white);}
   else for(let k=Math.floor(s0/12)*12;k<s1;k+=12){const a=Math.max(k,s0),b=Math.min(k+5.5,s1);if(b>a)ground(-.065,.065,.019,a,b,white);}
   if(inside){
    for(const side of [-1,1]){
     const inner=side*3.80,outer=side*5.12;
     ground(inner,outer,.15,s0,s1,rgb(119*illum,124*illum,116*illum),nearTex?'walk':null,.57);
     wall(inner,0,.11,s0,s1,rgb(86*illum,91*illum,85*illum));
     Q(project(inner,.11,s0),project(inner+side*.075,.15,s0),project(inner+side*.075,.15,s1),project(inner,.11,s1),rgb(165*illum,169*illum,153*illum));
     ground(side*4.91,side*5.08,.154,s0,s1,'#4e58507d');
     const drain=at(s0,s1,10,2.5);if(drain!==null&&close){
      ground(side*3.86,side*4.15,.153,drain,Math.min(drain+.65,s1),'#303a36');
      for(let k=0;k<7;k++){const q=drain+k*.082;if(q+.025<s1)ground(side*3.88,side*4.13,.155,q,q+.025,'#878d80');}
     }
    }
    // Luminaire rails, housings, diffusers and low-key halo. Fixed in the world.
    for(const x of [-2.64,2.64]){
     ground(x-.062,x+.062,5.44,s0,s1,'#414a47');
     // Find all intersecting lamp intervals, including when partly cut by a joint.
     for(let s=Math.floor((s0-2.5)/13)*13+2.5;s<s1;s+=13){
      const a=Math.max(s,s0),b=Math.min(s+1.85,s1);if(b<=a)continue;
      ground(x-.24,x+.24,5.37,a,b,'#636c64');
      wall(x-.24,5.37,5.45,a,b,'#9b9f91');wall(x+.24,5.37,5.45,a,b,'#9b9f91');
      ground(x-.185,x+.185,5.355,a,b,rgb(214*power,221*power,206*power));ground(x-.135,x+.135,5.348,a,b,rgb(251*power,255*power,239*power));
      if(power>.55&&z<70){const p=project(x,5.355,(a+b)/2);if(p){const radius=clamp(focal/z*.36,3,30),gl=c.createRadialGradient(...p,0,...p,radius);gl.addColorStop(0,'#f3ffdb34');gl.addColorStop(1,'#f3ffdb00');c.fillStyle=gl;c.fillRect(p[0]-radius,p[1]-radius,radius*2,radius*2);}}
     }
    }
    const fans=at(s0,s1,95,2.5);
    if(fans!==null&&z<270){
     for(const x of [-1.25,1.25]){
      const ss=fans+dir*.7,p=project(x,4.98,ss),q=project(x+.48,4.98,ss),p2=project(x,4.98,ss+dir*2.1);
      if(!p||!q||!p2)continue;const r=Math.abs(q[0]-p[0]);if(r<1.2)continue;
      const v=c.createLinearGradient(p[0],p[1]-r,p[0],p[1]+r);v.addColorStop(0,'#d1d5c7');v.addColorStop(.44,'#8d958f');v.addColorStop(1,'#3d4947');
      poly([[p[0]-r,p[1]-r],[p2[0]-r*.82,p2[1]-r*.82],[p2[0]+r*.82,p2[1]-r*.82],[p[0]+r,p[1]+r],[p[0]-r,p[1]+r]],v);
      c.fillStyle='#626c68';c.beginPath();c.ellipse(p[0],p[1],r,r*.95,0,0,TAU);c.fill();c.fillStyle='#242e2d';c.beginPath();c.ellipse(p[0],p[1],r*.79,r*.75,0,0,TAU);c.fill();
      if(r>4){c.strokeStyle='#858d82';c.lineWidth=Math.max(.6,r*.048);for(let i=-3;i<=3;i++){const yy=i*r*.19,xx=Math.sqrt(Math.max(0,(r*.74)**2-yy*yy));line([p[0]-xx,p[1]+yy],[p[0]+xx,p[1]+yy],'#92988e',Math.max(.45,r*.055));}c.fillStyle='#a3a99d';c.beginPath();c.arc(p[0],p[1],r*.13,0,TAU);c.fill();}
     }
    }
    const lane=at(s0,s1,150,2.5);
    if(lane!==null&&z<260){
     front(-3.2,3.2,4.47,4.57,lane,'#686f65');
     for(const x of [-1.75,1.75]){front(x-.28,x+.28,4.04,4.44,lane,'#232d2e');const p=project(x,4.24,lane);if(p){const a=clamp(focal/z*.12,1,18);line([p[0],p[1]-a],[p[0],p[1]+a],'#75eaa2',Math.max(1,a*.32));line([p[0]-a*.65,p[1]+a*.15],[p[0],p[1]+a],'#75eaa2',Math.max(1,a*.32));line([p[0]+a*.65,p[1]+a*.15],[p[0],p[1]+a],'#75eaa2',Math.max(1,a*.32));}}
    }
   }
  }
  // Layered portal facade, concrete ring, weathered retaining blocks and signage.
  for(const portal of [ROAD.portalIn,ROAD.portalOut]){
   const d=(portal-cs)*dir,approach=dir===1?portal===ROAD.portalIn:portal===ROAD.portalOut;
   if(!approach||d<1.3||d>far)continue;
   const ss=portal-dir*.18;
   for(let j=0;j<arch.length-1;j++){
    const a=arch[j],b=arch[j+1],aa=[a[0]*1.22,a[1]*1.16+.28],bb=[b[0]*1.22,b[1]*1.16+.28];
    Q(project(...aa,ss),project(...bb,ss),project(...b,ss),project(...a,ss),rgb(118+j%3*4,124+j%3*4,119+j%3*4));
    const a2=[a[0]*1.047,a[1]*1.04+.06],b2=[b[0]*1.047,b[1]*1.04+.06];Q(project(...a2,ss-dir*.05),project(...b2,ss-dir*.05),project(...b,ss),project(...a,ss),'#959b90');
   }
   for(const sign of [-1,1])for(let k=0;k<4;k++)front(Math.min(sign*6.2,sign*13.0),Math.max(sign*6.2,sign*13.0),k*.80,(k+1)*.80-.018,ss,'#8e988b');
   textWorld(ss,0,7.49,5.4,.75,'雪山隧道','HSUEHSHAN TUNNEL','#566b5b');
  }
  for(const ss of [205,570,1320,2200]){const d=(ss-cs)*dir;if(d>18&&d<270)textWorld(ss,0,4.28,3.8,1.08,ss===2200?'坪林　出口':'國道 5 號　北上',ss===2200?'PINGLIN':'保持安全車距');}
  renderer.sceneInside=cs>=ROAD.portalIn&&cs<ROAD.portalOut;
 }
}
