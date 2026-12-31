// Original low-poly reconstructions of representative production generations.
// Dimensions (L/W/H/WB) in metres; representative trim/market values, not a licensed CAD model.
// The silhouette parameters are independently modelled, rather than derived from shared trim hashes.
// rear deck, rear roof, front roof, windscreen foot, roof width, belt height, bonnet, tyre radius,
// grille, front lamps, rear lamps, body styling. Source list: VEHICLE_REFERENCES.md.
const D=(profile,dim,shape,grille,front,rear,style='smooth')=>{
 const [length,width,height,wheelbase]=dim;
 const [back,roofBack,roofFront,fore,roofWidth,belt,hood,wheel]=shape;
 return Object.freeze({profile,length,width,height,wheelbase,shape:{back,roofBack,roofFront,fore,roofWidth,belt,hood,wheel},grille,front,rear,style});
};
const C=(profile,dim,grille,front,rear,style)=>D(profile,dim,[],grille,front,rear,style);
export const MODEL_DESIGNS=Object.freeze({
 'TOYOTA COROLLA ALTIS':D('sedan',[4.630,1.780,1.435,2.700],[.175,.355,.565,.765,.73,.565,.90,.221],'lowerTrap','sweep','sweep','creased'),
 'HONDA CIVIC':D('sedan',[4.555,1.802,1.415,2.735],[.105,.327,.571,.745,.75,.54,.90,.231],'honeycomb','thin','civic','fastback'),
 'NISSAN SENTRA':D('sedan',[4.648,1.815,1.447,2.712],[.16,.35,.575,.77,.72,.56,.92,.226],'vMotion','sweep','angular','creased'),
 'MAZDA MAZDA3':D('sedan',[4.660,1.795,1.440,2.725],[.20,.347,.535,.72,.71,.555,.92,.239],'shield','narrow','circles','smooth'),
 'BMW 3 SERIES':D('sedan',[4.713,1.827,1.440,2.851],[.155,.325,.52,.695,.73,.56,.95,.237],'kidney','double','lshape','creased'),
 'MERCEDES C-CLASS':D('sedan',[4.751,1.820,1.438,2.865],[.17,.325,.530,.700,.72,.550,.90,.231],'diamond','sweep','triangular','smooth'),
 'LEXUS ES':D('sedan',[4.975,1.865,1.445,2.870],[.155,.36,.567,.745,.71,.562,.95,.239],'spindle','arrow','arrow','creased'),
 'TESLA MODEL 3':D('sedan',[4.720,1.850,1.440,2.875],[.12,.315,.57,.795,.76,.53,.79,.239],'closed','narrow','cshape','fastback'),
 'HYUNDAI ELANTRA':D('sedan',[4.710,1.825,1.430,2.720],[.135,.345,.566,.77,.72,.565,.91,.231],'parametric','angular','bar','creased'),
 'TOYOTA RAV4':D('suv',[4.600,1.855,1.680,2.690],[.065,.16,.565,.758,.83,.635,.965,.22],'rugged','split','angular','rugged'),
 'HONDA CR-V':D('suv',[4.690,1.866,1.681,2.700],[.045,.16,.57,.77,.80,.645,.96,.229],'honeycomb','thin','pillar','rugged'),
 'NISSAN X-TRAIL':D('suv',[4.690,1.840,1.730,2.705],[.058,.145,.57,.76,.84,.61,.965,.224],'vMotion','split','angular','rugged'),
 'MAZDA CX-5':D('suv',[4.690,1.860,1.690,2.815],[.085,.2,.535,.725,.80,.60,.94,.235],'shield','narrow','circles','smooth'),
 'VOLKSWAGEN TIGUAN':D('suv',[4.539,1.842,1.658,2.680],[.052,.15,.59,.78,.83,.60,.93,.222],'vw','bar','bar','smooth'),
 'LEXUS NX':D('suv',[4.660,1.865,1.660,2.690],[.09,.20,.55,.765,.78,.62,.94,.231],'spindle','arrow','bar','creased'),
 'TESLA MODEL Y':D('suv',[4.790,1.920,1.624,2.890],[.045,.31,.565,.79,.79,.55,.79,.247],'closed','bar','glowbar','fastback'),
 'BMW X3':D('suv',[4.755,1.920,1.660,2.865],[.058,.16,.54,.715,.81,.62,.99,.241],'kidneyTall','double','lshape','creased'),
 'HYUNDAI TUCSON':D('suv',[4.640,1.865,1.665,2.755],[.06,.18,.58,.775,.81,.615,.955,.234],'parametric','pixels','fang','creased'),
 'TOYOTA COROLLA CROSS':D('suv',[4.460,1.825,1.620,2.640],[.055,.15,.59,.79,.79,.61,.935,.223],'rugged','arrow','sweep','rugged'),
 'HONDA FIT':D('hatch',[4.090,1.695,1.525,2.530],[.035,.13,.64,.84,.80,.57,.86,.203],'small','round','cshape','mono'),
 'MAZDA MAZDA3/HATCH':D('hatch',[4.460,1.795,1.435,2.725],[.08,.29,.535,.725,.71,.56,.94,.242],'shield','narrow','circles','fastback'),
 'VOLKSWAGEN GOLF':D('hatch',[4.282,1.789,1.483,2.619],[.035,.115,.58,.79,.83,.57,.91,.224],'vw','bar','lshape','creased'),
 'SUZUKI SWIFT':D('swift',[3.860,1.735,1.500,2.450],[.035,.145,.605,.80,.76,.61,.92,.215],'smallHex','angular','vertical','floatingRoof'),
 'TOYOTA YARIS':D('hatch',[4.140,1.730,1.500,2.550],[.056,.16,.6,.82,.76,.55,.88,.214],'lowerTrap','sweep','vertical','smooth'),
 'FORD FOCUS WAGON':D('wagon',[4.693,1.844,1.504,2.700],[.032,.12,.57,.76,.77,.55,.93,.23],'honeycomb','sweep','sweep','creased'),
 'VOLVO V60':D('wagon',[4.778,1.850,1.432,2.872],[.025,.10,.535,.715,.80,.58,.965,.235],'volvo','hammer','pillar','creased'),
 'SKODA OCTAVIA':D('wagon',[4.698,1.829,1.468,2.686],[.04,.13,.57,.76,.79,.56,.96,.224],'upright','angular','arrow','creased'),
 'SUBARU LEVORG':D('wagon',[4.755,1.795,1.500,2.670],[.04,.135,.535,.715,.81,.565,.97,.233],'upright','arrow','cshape','scoop'),
 'TOYOTA SIENTA':D('van',[4.260,1.695,1.695,2.750],[.027,.075,.69,.865,.88,.56,.85,.19],'small','round','vertical','mono'),
 'TOYOTA ALPHARD':D('van',[4.995,1.850,1.935,3.000],[.018,.07,.70,.85,.89,.675,.96,.183],'luxury','split','bar','boxy'),
 'MERCEDES V-CLASS':D('van',[5.140,1.928,1.901,3.200],[.018,.065,.68,.87,.89,.655,.92,.183],'diamond','sweep','pillar','boxy'),
 'MITSUBISHI DELICA':D('van',[4.800,1.795,1.960,2.895],[.014,.065,.76,.935,.94,.65,.93,.19],'rugged','vertical','vertical','boxy'),
 'VOLKSWAGEN CADDY':D('van',[4.500,1.855,1.832,2.755],[.018,.065,.64,.82,.88,.61,.88,.189],'vw','thin','pillar','boxy'),
 'TOYOTA GR86':D('coupe',[4.265,1.775,1.310,2.575],[.21,.39,.545,.735,.70,.57,.89,.255],'lowerTrap','sweep','cshape','smooth'),
 'BMW 2 SERIES':D('coupe',[4.537,1.838,1.390,2.741],[.19,.375,.52,.695,.69,.58,.96,.25],'kidney','double','angular','creased'),
 'MAZDA MX-5':D('coupe',[3.915,1.735,1.230,2.310],[.23,.39,.525,.685,.65,.57,.82,.244],'small','narrow','circles','roadster'),
 'FORD MUSTANG':D('coupe',[4.810,1.916,1.400,2.720],[.085,.32,.505,.685,.72,.60,.975,.25],'honeycomb','triple','triple','muscle'),
 'NISSAN Z':D('coupe',[4.380,1.845,1.315,2.550],[.12,.31,.485,.68,.73,.575,.93,.26],'rectangle','round','doubleBar','fastback'),
 'FORD RANGER':D('pickup',[5.370,1.918,1.884,3.270],[.45,.475,.685,.815,.83,.63,.985,.215],'rugged','cshape','vertical','rugged'),
 'TOYOTA HILUX':D('pickup',[5.325,1.855,1.815,3.085],[.445,.475,.67,.82,.81,.615,.97,.222],'upright','sweep','vertical','rugged'),
 'ISUZU D-MAX':D('pickup',[5.265,1.870,1.790,3.125],[.45,.48,.67,.815,.82,.61,.96,.225],'vMotion','arrow','vertical','rugged'),
 'TOYOTA TOWN ACE':C('delivery',[4.275,1.675,2.100,2.650],'small','round','vertical','minicab'),
 'ISUZU N-SERIES':C('delivery',[6.200,2.04,2.72,3.365],'vMotion','vertical','rectangle','narrowcab'),
 'HINO 300':C('delivery',[6.160,1.995,2.740,3.430],'upright','angular','rectangle','widecab'),
 'HINO 500':C('truck',[9.900,2.49,3.4,5.80],'upright','angular','rectangle','highcab'),
 'ISUZU F-SERIES':C('truck',[9.600,2.49,3.36,5.50],'vMotion','vertical','rectangle','highcab'),
 'FUSO FIGHTER':C('truck',[10.50,2.49,3.45,6.05],'rectangle','double','rectangle','highcab'),
 'VOLVO COACH':C('coach',[12.40,2.55,3.65,6.90],'volvo','hammer','pillar','coachCurve'),
 'SCANIA COACH':C('coach',[12.10,2.55,3.65,6.00],'upright','angular','vertical','coachSlope'),
 'HINO RM':C('coach',[11.90,2.49,3.50,6.00],'lowerTrap','rectangle','rectangle','coachSquare')
});
export function designKey(v){
 const key=(v.brand||'')+' '+(v.model||'');
 return key==='MAZDA MAZDA3'&&(v.profile==='hatch'||v.profile==='swift')?key+'/HATCH':key;
}
export function designFor(v){return MODEL_DESIGNS[designKey(v)]||null;}
export function vehicleMeshKey(v,detail){
 return [designKey(v),v.profile||'sedan',v.kind,v.width,v.height,v.length,v.trim||0,v.variant||0,v.emergency||'',detail].join(':');
}
