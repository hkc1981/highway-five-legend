// Independent keyboard and pointer sources: releasing one finger never releases another control.
export class InputState {
 constructor(actions){this.value=Object.fromEntries(actions.map(k=>[k,false]));this.sources=new Map();}
 set(source,key){const previous=this.sources.get(source);if(previous===key)return;if(key&&Object.hasOwn(this.value,key))this.sources.set(source,key);else this.sources.delete(source);this.refresh(previous);this.refresh(key);}
 release(source){this.set(source,null);}
 refresh(key){if(!key||!Object.hasOwn(this.value,key))return;this.value[key]=[...this.sources.values()].includes(key);}
 clear(){this.sources.clear();for(const k in this.value)this.value[k]=false;}
}
export function mobileLayout(width,height,coarse=false){return coarse||width<=700||(height<=500&&width>height);}
export function renderProfile(mobile,mode='auto',scale=1){
 const smooth=mode==='smooth'||mode==='compat';return {scale:smooth?.75:mode==='high'?1.5:mobile?Math.max(.72,Math.min(1.1,scale)):1.6,
  far:smooth?205:mobile?260:360,detail:smooth?20:mobile?32:48,interval:mobile||smooth?1000/30:1000/60};
}
