// Vehicle-contact audio is deliberately independent of the cannon/target-destruction sounds.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function collisionAudioCue(event,player,rearView=false){
 const speed=Math.max(0,Number(event.speed)||0),dx=event.x-player.x,dz=event.s-player.s;
 const distance=Math.hypot(dx,dz),side=event.kind==='side'||event.kind==='wall';
 const sample=speed>=13&&event.kind!=='wall'?'crash-heavy':side?'crash-scrape':'crash-light';
 const vol=clamp(.25+speed*.027,.25,.86)/(1+Math.max(0,distance-4)*.053);
 const pan=clamp(dx*.14*(rearView?-1:1),-.86,.86);
 const pitch=sample==='crash-heavy'?clamp(1.04-(speed-13)*.005,.88,1.04):sample==='crash-light'?clamp(1.1-speed*.012,.93,1.1):clamp(.89+speed*.012,.91,1.10);
 return {sample,vol,pan,pitch,distance,secondaryScrape:sample==='crash-heavy'&&event.kind==='side'};
}
