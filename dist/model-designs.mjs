// Six original model-specific geometry sources. Each module contains individually
// authored surface stations, roof/pillars and front/rear light and grille assemblies.
import cross from './models/corolla-cross.mjs';
import crv from './models/cr-v.mjs';
import glc from './models/glc.mjs';
import x1 from './models/x1.mjs';
import modelY from './models/model-y.mjs';
import cx5 from './models/cx-5.mjs';
export const MODEL_DESIGNS=Object.freeze(Object.fromEntries([cross,crv,glc,x1,modelY,cx5].map(d=>[d.brand+' '+d.model,Object.freeze({...d,profile:'suv'})])));
export function designKey(v){return (v.brand||'')+' '+(v.model||'');}
export function designFor(v){return MODEL_DESIGNS[designKey(v)]||null;}
export function vehicleMeshKey(v,detail){return [designKey(v),v.profile||'sedan',v.kind,v.width,v.height,v.length,v.trim||0,v.emergency||'',detail].join(':');}
