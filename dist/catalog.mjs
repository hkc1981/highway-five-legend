import {designFor} from './model-designs.mjs';
// Real-world vehicle names; original reference-informed, model-specific geometry.
// Colors are game approximations, not manufacturer paint-code matches.
export const COLORS=[
 ['珍珠白','#ecece5'],['冰川銀','#b6c1cb'],['石墨灰','#626c74'],['曜石黑','#262c32'],
 ['深海藍','#304e73'],['鋼鐵藍','#54798e'],['珊瑚紅','#a63b3a'],['酒紅','#702f43'],
 ['森林綠','#4d6b54'],['卡其棕','#9d886c'],['鈦金銅','#96724e'],['奶油米','#d8ceb5'],
 ['翠青','#527a79'],['霧灰紫','#777589'],['焦糖橙','#cb783e'],['檸檬黃','#e7ba39'],
 ['亮白','#f5f4ee'],['深紫','#484756']
];
const B=(brand,model,trim=0,colors=[0,1,2,3,4,6])=>({brand,model,trim,colors});
export const BRAND_CATALOG={
 sedan:[B('TOYOTA','COROLLA ALTIS',0),B('HONDA','CIVIC',1,[0,1,3,4,6]),B('NISSAN','SENTRA',2),B('MAZDA','MAZDA3',3,[0,2,4,6,7]),B('BMW','3 SERIES',1,[0,1,2,3,4,8]),B('MERCEDES','C-CLASS',2,[0,1,2,3,4]),B('LEXUS','ES',3,[0,1,2,3,7]),B('TESLA','MODEL 3',4,[0,1,2,3,4,6]),B('HYUNDAI','ELANTRA',5,[0,1,2,3,4])],
 suv:[B('TOYOTA','RAV4',0,[0,1,2,3,5,8]),B('HONDA','CR-V',1,[0,1,2,3,5,6]),B('NISSAN','X-TRAIL',2,[0,2,3,5,9]),B('MAZDA','CX-5',3,[0,2,4,6,7,12]),B('VOLKSWAGEN','TIGUAN',5,[0,1,2,3,4,9]),B('LEXUS','NX',3,[0,1,2,3,6,8]),B('TESLA','MODEL Y',4,[0,1,2,3,4,6]),B('BMW','X3',1,[0,1,2,3,4,8]),B('HYUNDAI','TUCSON',5,[0,1,2,3,5,9]),B('TOYOTA','COROLLA CROSS',0,[0,1,2,3,5,6])],
 hatch:[B('HONDA','FIT',1,[0,1,2,4,14,15]),B('MAZDA','MAZDA3',3,[0,2,4,6,7]),B('VOLKSWAGEN','GOLF',5,[0,1,2,3,4,6]),B('SUZUKI','SWIFT',2,[0,1,2,3,4,6,14,15]),B('TOYOTA','YARIS',0,[0,1,2,4,6,14])],
 swift:[B('SUZUKI','SWIFT',2,[0,1,2,3,4,6,14,15])],
 wagon:[B('FORD','FOCUS WAGON',1,[0,1,2,3,4,6]),B('VOLVO','V60',5,[0,1,2,3,4,9]),B('SKODA','OCTAVIA',2,[0,1,2,4,8]),B('SUBARU','LEVORG',0,[0,1,2,4,5,6])],
 van:[B('TOYOTA','SIENTA',0,[0,1,2,3,8,11]),B('TOYOTA','ALPHARD',3,[0,1,2,3]),B('MERCEDES','V-CLASS',2,[0,1,2,3,4]),B('MITSUBISHI','DELICA',5,[0,1,2,3,5,8]),B('VOLKSWAGEN','CADDY',1,[0,1,2,4,9])],
 coupe:[B('TOYOTA','GR86',1,[0,1,2,3,6,14]),B('BMW','2 SERIES',1,[0,1,2,3,4,6]),B('MAZDA','MX-5',3,[0,2,4,6,7]),B('FORD','MUSTANG',5,[0,3,4,6,14,15]),B('NISSAN','Z',2,[0,1,3,4,6,15])],
 taxi:[B('TOYOTA','COROLLA ALTIS',0,[15]),B('TOYOTA','COROLLA CROSS',0,[15]),B('NISSAN','SENTRA',2,[15])],
 pickup:[B('FORD','RANGER',5,[0,1,2,3,4,8,14]),B('TOYOTA','HILUX',0,[0,1,2,3,5,9]),B('ISUZU','D-MAX',2,[0,1,2,4,5,9])],
 delivery:[B('TOYOTA','TOWN ACE',0,[0,1,2,16]),B('ISUZU','N-SERIES',2,[0,1,4,16]),B('HINO','300',1,[0,1,4,16])],
 truck:[B('HINO','500',0,[0,1,4,16]),B('ISUZU','F-SERIES',2,[0,1,4,16]),B('FUSO','FIGHTER',1,[0,1,4,16])],
 coach:[B('VOLVO','COACH',5,[0,1,5,12]),B('SCANIA','COACH',3,[0,4,6,12]),B('HINO','RM',0,[0,1,5,12])],
 tank:[B('G5','履帶原型',0,[8,9,2])]
};
export function catalogFor(profile){return BRAND_CATALOG[profile]||BRAND_CATALOG.sedan;}
export function branded(profile,index,colorIndex){
 const list=catalogFor(profile),b=list[((index%list.length)+list.length)%list.length];
 const i=Number.isInteger(colorIndex)?colorIndex:b.colors[Math.abs(index*7+3)%b.colors.length];
 const variant=[...b.brand+b.model].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0)%9,design=designFor({...b,profile});
 const dimensions=design?{length:design.length,width:design.width,height:design.height,wheelbase:design.wheelbase,...(profile==='taxi'?{}:{profile:design.profile})}:{};
 return {...b,...dimensions,variant,color:COLORS[i]?.[1]||COLORS[b.colors[0]][1],colorIndex:i};
}
