// Generic, explicitly approximate equivalent absorption area estimates for common
// domestic objects. Not product-test data. ISO 354 / DIN EN 12354-6 use equivalent
// absorption areas for free-standing objects, not a single surface coefficient:
// https://publications.rwth-aachen.de/record/1018385/files/1018385.pdf (Appendix C).
// Wood/glazed furniture does not become a bass trap merely because it is large.
// We do not model furniture diffraction, cavity resonances, or modal frequency shifts.
import {furnitureVariant,furnitureColor,FURNITURE_PLACEMENTS} from './furniture-catalog.js';
import {speakerGeometry} from './speaker-geometry.js';
import {orientedFurniture,orientedAabb} from './orientation.js';
import {bounds as treatmentBounds} from './treatment-layout.js';
import {acousticLayout} from './model.js';

export const FURNITURE_TYPES=Object.freeze({
 wardrobe:{name:'Шкаф',w:1.55,d:.60,h:2.08,a:[.17,.23,.25,.28,.29,.30],cover:.95,description:'Закрытый корпус; небольшое поглощение, в основном отражает звук.'},
 bookshelf:{name:'Книжный шкаф',w:1.15,d:.32,h:1.82,a:[.12,.22,.38,.48,.54,.56],cover:.85,description:'Книги и неоднородная поверхность; умеренное поглощение средних и высоких частот. Рассеяние не моделируется.'},
 bed:{name:'Кровать',w:1.60,d:2.05,h:.78,a:[.43,.97,1.93,2.52,2.78,2.86],cover:.18,description:'Матрас и текстиль; поглощение прежде всего средних и высоких частот.'},
 sofa:{name:'Диван',w:2.00,d:.87,h:.85,a:[.34,.66,1.25,1.64,1.78,1.82],cover:.22,description:'Мягкий многоместный диван; поглощает средние и высокие частоты, бас слабее.'},
 cornerSofa:{name:'Угловой диван',w:2.55,d:1.65,h:.92,a:[.55,1.04,1.92,2.55,2.79,2.86],cover:.20,description:'Мягкий диван с шезлонгом; больше площадь обивки. Расчёт приблизительный.'},
 chair:{name:'Стул (мягкое сиденье)',w:.48,d:.54,h:.88,a:[.035,.07,.14,.22,.26,.27],cover:.04,description:'Мягкое сиденье, открытая конструкция; небольшой акустический вклад.'},
 desk:{name:'Столы и тумбочки',w:1.25,d:.65,h:.75,a:[.04,.05,.06,.07,.08,.08],cover:.025,description:'Твёрдая столешница; главным образом отражает звук, поглощение минимально.'}
});
export const FURNITURE_LIMIT=24;
const C=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f)=>v!==''&&v!==null&&Number.isFinite(+v)?+v:f;
const rotation=v=>((finite(v,0)%360)+360)%360;
export function furnitureBounds(item){const a=rotation(item.rotation)*Math.PI/180,c=Math.abs(Math.cos(a)),q=Math.abs(Math.sin(a));return{x:item.x,z:item.z,w:item.w*c+item.d*q,d:item.w*q+item.d*c,h:item.h};}
function validKind(k){return typeof k==='string'&&Object.hasOwn(FURNITURE_TYPES,k);}
function normalizedItem(s,p,id){
 const t=FURNITURE_TYPES[p.kind],model=furnitureVariant(p.kind,p.variant),placement=FURNITURE_PLACEMENTS.some(q=>q.id===p.placement)?p.placement:'free';
 const n={id,kind:p.kind,variant:model?.id||'',color:furnitureColor(p.kind,model?.id,p.color),placement,w:C(finite(p.w,model?.w||t.w),.15,5),d:C(finite(p.d,model?.d||t.d),.15,4),h:C(finite(p.h,model?.h||t.h),.15,4),rotation:rotation(p.rotation),x:finite(p.x,s.W/2),z:finite(p.z,s.L/2)};
 const b=furnitureBounds(n);n.x=b.w<=s.W?C(n.x,b.w/2,s.W-b.w/2):s.W/2;n.z=b.d<=s.L?C(n.z,b.d/2,s.L-b.d/2):s.L/2;
 return n;
}
export function normalizeFurniture(s,raw=s.furniture){const used=new Set(),out=[];if(!Array.isArray(raw))return out;for(const p of raw.slice(0,FURNITURE_LIMIT)){if(!p||!validKind(p.kind))continue;let id=typeof p.id==='string'&&/^furn-[a-zA-Z0-9_-]{1,48}$/.test(p.id)?p.id:'furn-'+(out.length+1),n=0;while(used.has(id))id='furn-'+(out.length+1)+'-'+(++n);used.add(id);out.push(normalizedItem(s,p,id));}return out;}
const overlap=(a,b,gap=.008)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.z-b.z)<(a.d+b.d)/2+gap;
const inRoom=(s,p)=>{const a=furnitureBounds(p);return a.h<=s.H+.001&&a.x-a.w/2>=-.001&&a.z-a.d/2>=-.001&&a.x+a.w/2<=s.W+.001&&a.z+a.d/2<=s.L+.001;};
function equipmentBounds(s){
 const out=[];if(s.type==='office')return out;
 for(const k of ['Ls','Rs']){if(!s[k])continue;const width=speakerGeometry(s,k).radius*2;out.push({...s[k],w:width,d:width});}
 if(s.system==='2.1'&&s.sub)out.push({...s.sub,w:.50,d:.50});
 for(const k of ['seat',s.type==='studio'?'desk':s.type==='hifi'?'rack':null])if(k){
  const n=orientedFurniture(s,k);if(n)out.push(orientedAabb(n));
 }
 return out;
}
function evaluate(s,items){const placed=[],unplaced=[],equipment=equipmentBounds(s);
 for(const p of items){const b=furnitureBounds(p);
  const reason=!inRoom(s,p)?'Не помещается в комнате':equipment.some(q=>overlap(b,q))?'Пересечение с АС или местом прослушивания':placed.some(q=>overlap(b,furnitureBounds(q)))?'Пересечение с мебелью':null;
  if(reason)unplaced.push({...p,reason});else placed.push(p);
 }
 return{placed,unplaced};
}
let cache=new Map();
export function furnitureLayout(s){
 if(!s.furniture?.length)return{placed:[],unplaced:[]};
 const key=JSON.stringify([s.W,s.L,s.H,s.type,s.orientation,s.speakerType,s.speakerDimensions,s.monitorInches,s.seatType,s.system,s.Ls,s.Rs,s.ear,s.sub,s.furniture]);
 if(cache.has(key))return cache.get(key);
 const out=evaluate(s,normalizeFurniture(s));cache.set(key,out);if(cache.size>40)cache.delete(cache.keys().next().value);return out;
}
// Raw valid-room furniture remains a reservation during repositioning/optimizer;
// candidate speaker movement must not "solve" collisions by hiding the furniture.
export function furnitureConflictAt(s,p,r=.25){
 if(!s.furniture?.length)return null;const items=normalizeFurniture(s);return items.find(f=>{if(!inRoom(s,f))return false;const b=furnitureBounds(f);return Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),Math.max(0,Math.abs(p.z-b.z)-b.d/2))<r+.015;})?.id||null;
}
export const furnitureBoxes=s=>furnitureLayout(s).placed.map(furnitureBounds);
export function furnitureIntersectsBounds(s,b,boxes=null){
 return (boxes||furnitureBoxes(s)).some(a=>b[1]>a.x-a.w/2+.002&&b[0]<a.x+a.w/2-.002&&b[3]>.002&&b[2]<a.h-.002&&b[5]>a.z-a.d/2+.002&&b[4]<a.z+a.d/2-.002);
}
function intersectsTreatment(b,arr){return arr.some(a=>a[1]>b.x-b.w/2+.002&&a[0]<b.x+b.w/2-.002&&a[3]>.002&&a[2]<b.h-.002&&a[5]>b.z-b.d/2+.002&&a[4]<b.z+b.d/2-.002);}
function treatmentBoxes(s){return acousticLayout(s).placed.map(p=>treatmentBounds(s,p));}
function reason(s,item,items,treatment){if(!inRoom(s,item))return 'Предмет не помещается по размерам';const b=furnitureBounds(item);if(equipmentBounds(s).some(q=>overlap(b,q)))return 'Место занято оборудованием или креслом';if(items.some(q=>q.id!==item.id&&inRoom(s,q)&&overlap(b,furnitureBounds(q))))return 'Место занято другой мебелью';if(intersectsTreatment(b,treatment))return 'Место занято акустическим изделием';return null;}
// Wall placements remain physically oriented: the wardrobe front faces into the
// room. Never silently place an item on another wall when this choice is explicit.
const wallRot={front:0,left:90,rear:180,right:270};
function locate(s,prototype,items,treatment,requested='auto'){
 const kind=prototype.kind,candidates=[],forced=Object.hasOwn(wallRot,requested);
 const rots=forced?[wallRot[requested]]:[0,90,180,270];
 for(const rot of rots){
  const n=normalizedItem(s,{...prototype,rotation:rot,placement:requested},prototype.id),b=furnitureBounds(n);if(b.w>s.W||b.d>s.L||b.h>s.H)continue;
  const x0=b.w/2+.025,x1=s.W-b.w/2-.025,z0=b.d/2+.025,z1=s.L-b.d/2-.025;if(x1<x0||z1<z0)continue;
  const xs=[x0,x1,s.W/2],zs=[z0,z1,s.L/2];
  for(let x=x0;x<x1;x+=.28)xs.push(x);for(let z=z0;z<z1;z+=.28)zs.push(z);
  const xList=requested==='left'?[x0]:requested==='right'?[x1]:xs,zList=requested==='front'?[z0]:requested==='rear'?[z1]:zs;
  for(const x of xList)for(const z of zList){
   const edge=Math.min(x-x0,x1-x,z-z0,z1-z),back=rot===0?z-z0:rot===180?z1-z:rot===90?x-x0:x1-x;
   const bedOrCabinet=['wardrobe','bookshelf','bed'].includes(kind);
   if(x<x0-1e-8||x>x1+1e-8||z<z0-1e-8||z>z1+1e-8)continue;
   const center=Math.hypot(x-s.W/2,z-s.L/2);
   candidates.push({n:{...n,x,z},score:requested==='free'?center+(rot%180?.003:0):edge*3+(bedOrCabinet?back*1.3:0)+Math.abs((s.ear?.z||s.L/2)-z)*.025+(rot%180?.003:0)});
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const {n} of candidates)if(!reason(s,n,items,treatment))return n;
 return null;
}
export function addFurniture(s,kind,options={}){
 if(!validKind(kind))return{ok:false,reason:'Неизвестный тип мебели'};
 const items=normalizeFurniture(s);if(items.length>=FURNITURE_LIMIT)return{ok:false,reason:'Достигнут лимит 24 предметов мебели'};
 let i=1,id='furn-'+i;while(items.some(f=>f.id===id))id='furn-'+(++i);
 const requested=FURNITURE_PLACEMENTS.some(p=>p.id===options?.placement)?options.placement:'auto';
 const prototype=normalizedItem(s,{...options,kind,placement:requested},id);
 const n=locate(s,prototype,items,treatmentBoxes(s),requested);
 if(n)return{ok:true,state:{...s,furniture:[...items,n]},id};
 return{ok:false,reason:requested!=='auto'&&requested!=='free'?'У выбранной стены нет свободного места для этой модели.':'Нет свободного места для предмета. Уменьшите габариты других предметов или освободите зону.'};
}
// User chooses an exact visible point after double-clicking a catalogue card.
export function addFurnitureAt(s,kind,options={},point={}){
 if(!validKind(kind))return{ok:false,reason:'Неизвестный тип мебели'};
 const items=normalizeFurniture(s);if(items.length>=FURNITURE_LIMIT)return{ok:false,reason:'Достигнут лимит 24 предметов мебели'};
 if(!Number.isFinite(point.x)||!Number.isFinite(point.z))return{ok:false,reason:'Выберите место на полу'};
 let i=1,id='furn-'+i;while(items.some(f=>f.id===id))id='furn-'+(++i);
 const wall=Object.hasOwn(wallRot,point.wall)?point.wall:null,n=normalizedItem(s,{...options,kind,x:point.x,z:point.z,rotation:wall?wallRot[wall]:options.rotation,placement:wall||'free'},id);
 if(wall){const b=furnitureBounds(n);if(wall==='left')n.x=b.w/2+.025;else if(wall==='right')n.x=s.W-b.w/2-.025;else if(wall==='front')n.z=b.d/2+.025;else n.z=s.L-b.d/2-.025;}
 const layout=acousticLayout(s),conflict=reason(s,n,items,layout.placed.map(p=>treatmentBounds(s,p)));
 if(conflict)return{ok:false,reason:conflict,placement:n};
 return{ok:true,state:{...s,furniture:[...items,n],manualPlacements:layout.placed.map(p=>({...p,manual:true})),treatmentPreset:''},id,placement:n};
}
export function editFurniture(s,id,patch={}){
 const items=normalizeFurniture(s),old=items.find(p=>p.id===id);if(!old)return{ok:false,reason:'Предмет не найден'};
 const changes=Object.fromEntries(['x','z','w','d','h','rotation','variant','color','placement'].filter(k=>Object.hasOwn(patch,k)).map(k=>[k,patch[k]]));
 const model=furnitureVariant(old.kind,changes.variant),variantChanged=Object.hasOwn(changes,'variant')&&model&&model.id!==old.variant;
 if(variantChanged){
  if(!patch.preserveDimensions)for(const k of ['w','d','h'])if(!Object.hasOwn(changes,k))changes[k]=model[k];
  if(!Object.hasOwn(changes,'color'))changes.color=model.color;
 }
 const manual=['x','z','rotation'].some(k=>Object.hasOwn(changes,k));if(manual&&!Object.hasOwn(changes,'placement'))changes.placement='free';
 let n=normalizedItem(s,{...old,...changes},old.id),treatment=treatmentBoxes(s);
 // Rotation and resizing at the selected centre are previews, not relocations.
 if(Object.hasOwn(changes,'rotation')&&!Object.hasOwn(changes,'x')&&!Object.hasOwn(changes,'z')){
  n.x=old.x;n.z=old.z;
 }
 const chooseWall=Object.hasOwn(patch,'placement')&&!manual&&n.placement!=='free';
 // Explicit wall choice after model/dimension change re-snaps along the same wall,
 // preserving all other furniture and acoustic panels.
 const resnap=!manual&&Object.hasOwn(wallRot,n.placement)&&(variantChanged||['w','d','h'].some(k=>Object.hasOwn(changes,k)));
 if(chooseWall||resnap){
  const relocated=locate(s,n,items,treatment,n.placement);
  if(!relocated)return{ok:false,reason:'У выбранной стены нет свободного места для этих габаритов.'};
  n=relocated;
 }
 const conflict=reason(s,n,items,treatment);if(conflict)return{ok:false,reason:conflict,placement:n};
 const next={...s,furniture:items.map(p=>p.id===id?n:p)};
 // Preserve every treatment location during a direct edit.
 if(patch.direct){next.manualPlacements=acousticLayout(s).placed.map(p=>({...p,manual:true}));next.treatmentPreset='';}
 return{ok:true,state:next,id,placement:n};
}
// Direct visual movement: keep the current room treatments pinned rather than
// automatically reflowing them when a new furniture position frees an earlier slot.
export function moveFurniture(s,id,point,{preview=false}={}){
 const items=normalizeFurniture(s),old=items.find(p=>p.id===id);
 if(!old)return{ok:false,reason:'Предмет не найден'};
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return{ok:false,reason:'Выберите место на полу'};
 const wall=Object.hasOwn(wallRot,point.wall)?point.wall:null;
 const n=normalizedItem(s,{...old,x:point.x,z:point.z,rotation:wall?wallRot[wall]:old.rotation,placement:wall||'free'},id);
 if(wall){
  const b=furnitureBounds(n);
  if(wall==='left')n.x=b.w/2+.025;else if(wall==='right')n.x=s.W-b.w/2-.025;
  else if(wall==='front')n.z=b.d/2+.025;else n.z=s.L-b.d/2-.025;
 }
 const layout=acousticLayout(s),blocked=reason(s,n,items,layout.placed.map(p=>treatmentBounds(s,p)));
 if(blocked)return{ok:false,reason:blocked,placement:n};
 if(Math.hypot(n.x-old.x,n.z-old.z)<.001&&n.rotation===old.rotation&&n.placement===old.placement)return{ok:true,state:s,id,placement:old,unchanged:true};
 const state={...s,furniture:items.map(p=>p.id===id?n:p)};
 if(!preview){state.manualPlacements=layout.placed.map(p=>({...p,manual:true}));state.treatmentPreset='';}
 return{ok:true,state,id,placement:n};
}
export function removeFurniture(s,id){const items=normalizeFurniture(s);if(!items.some(p=>p.id===id))return{ok:false,reason:'Предмет не найден'};return{ok:true,state:{...s,furniture:items.filter(p=>p.id!==id)},id};}

// Equivalent area relative to reference object, scaled by exposed surfaces,
// then subtract a conservative fraction of covered floor/wall (not duplicated).
// For a carpeted floor hard flat furniture can even slightly reduce absorption.
const surf=p=>p.w*p.d+p.w*p.h+p.d*p.h;
export function furnitureItemAbsorption(s,item,floor=[0,0,0,0,0,0],wall=[0,0,0,0,0,0],rug=[0,0,0,0,0,0]){
 const t=FURNITURE_TYPES[item.kind],b=furnitureBounds(item),scale=C(surf(item)/surf(t),.1,10),model=furnitureVariant(item.kind,item.variant);
 // Small heuristic material adjustment only. No measured model-specific data;
 // upholstery type changes high-frequency absorption more than bass, color never does.
 const materialScale=model?.material==='leather'?[.94,.90,.82,.72,.68,.65]:model?.material==='boucle'?[1,1,1.025,1.05,1.05,1.05]:model?.front==='mirror'?[1,.92,.78,.70,.65,.65]:model?.front==='open'?[1,1.08,1.15,1.18,1.2,1.2]:[1,1,1,1,1,1];
 const area=item.kind==='cornerSofa'?b.w*b.d*.73:b.w*b.d;
 const intersection=(x0,x1,z0,z1)=>Math.max(0,Math.min(x1,b.x+b.w/2)-Math.max(x0,b.x-b.w/2))*Math.max(0,Math.min(z1,b.z+b.d/2)-Math.max(z0,b.z-b.d/2));
 const rugArea=s.soft?intersection(s.W*.18,s.W*.82,s.L*.255,s.L*.805)*(item.kind==='cornerSofa'?.73:1):0;
 let wallArea=0;
 if(['wardrobe','bookshelf'].includes(item.kind)){if(b.x-b.w/2<.065||s.W-b.x-b.w/2<.065)wallArea+=b.d*b.h;if(b.z-b.d/2<.065||s.L-b.z-b.d/2<.065)wallArea+=b.w*b.h;}
 return t.a.map((a,i)=>a*scale*materialScale[i]-t.cover*((area-rugArea)*(floor[i]||0)+rugArea*(rug[i]||0))-wallArea*(wall[i]||0)*.75);
}
export function furnitureAbsorption(s,floor,wall,rug){const sum=[0,0,0,0,0,0];for(const p of furnitureLayout(s).placed){const a=furnitureItemAbsorption(s,p,floor,wall,rug);for(let i=0;i<6;i++)sum[i]+=a[i];}return sum;}
