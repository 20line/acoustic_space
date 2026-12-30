import {makeOfficeFurniture} from './office.js';
import {roomOpeningsAsPlan} from './room-openings.js';
// Independent, centimetre-based plan. No acoustic coefficients are inferred from geometry.
const N=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const limit=(v,min,max)=>Math.min(max,Math.max(min,v));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=v=>JSON.parse(JSON.stringify(v));
export const itemTypes={door:['Дверь',90,12,210,'#e1ba7a'],window:['Окно',120,14,120,'#8bd2ef'],niche:['Ниша',100,40,220,'#7096ae'],column:['Колонна',40,40,250,'#a4a8b4'],desk:['Стол',160,70,75,'#bd946e'],chair:['Кресло',65,70,100,'#b3a5cc'],sofa:['Диван',190,85,90,'#b3a5cc'],speaker:['Монитор',30,35,40,'#8f93aa'],subwoofer:['Сабвуфер',40,45,45,'#8f93aa'],panel:['Панель',63,10,120,'#79b9ae'],ceiling:['Потолочная панель',63,120,10,'#b6d6c6'],trap:['Угловая бас-ловушка',50,50,100,'#809e81'],tube:['Tube Trap',40,40,100,'#ce9e80'],diffuser:['Skyline',60,16,60,'#d7ad71'],gobo:['GOBO',63,12,150,'#8ea6a2'],wardrobe:['Шкаф',120,55,210,'#a89175'],bookshelf:['Книжный шкаф',100,36,180,'#c7a781'],bed:['Кровать',150,200,75,'#b3a5cc'],rack:['Стойка аппаратуры',100,45,65,'#bd946e'],screen:['Киноэкран',240,6,135,'#20282b'],tubeMembrane:['Мембранный Tube Trap',40,40,100,'#b58166'],genvoice:['Мембранная панель',63,15,120,'#689c93']};
export function defaultPlan(s={}){const W=Math.round(N(s.W,4.1)*100),L=Math.round(N(s.L,5.4)*100),H=Math.round(N(s.H,2.85)*100);return {version:1,vertices:[{x:0,z:0},{x:W,z:0},{x:W,z:L},{x:0,z:L}],items:roomOpeningsAsPlan(s),background:null,ceiling:{kind:'flat',low:H,high:H,note:''}}}
export function polygonArea(v){return Math.abs(v.reduce((a,p,i)=>{const q=v[(i+1)%v.length];return a+p.x*q.z-q.x*p.z},0))/2;}
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const on=(a,b,c)=>Math.abs(cross(a,b,c))<1e-8&&c.x>=Math.min(a.x,b.x)-1e-8&&c.x<=Math.max(a.x,b.x)+1e-8&&c.z>=Math.min(a.z,b.z)-1e-8&&c.z<=Math.max(a.z,b.z)+1e-8;
export function intersects(a,b,c,d){const p=cross(a,b,c),q=cross(a,b,d),r=cross(c,d,a),s=cross(c,d,b);return (p*q<0&&r*s<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)}
export function validatePolygon(v){if(!Array.isArray(v)||v.length<3||v.length>40)return 'Нужно от 3 до 40 вершин.';if(v.some(p=>!p||![p.x,p.z].every(Number.isFinite)||Math.max(Math.abs(p.x),Math.abs(p.z))>3000))return 'Координаты должны быть числом от −3000 до 3000 см.';for(let i=0;i<v.length;i++){const p=v[i],q=v[(i+1)%v.length];if(Math.hypot(p.x-q.x,p.z-q.z)<1)return 'Соседние вершины должны быть разнесены минимум на 1 см.';const r=v[(i+2)%v.length];if(Math.abs(cross(p,q,r))<1e-8&&((q.x-p.x)*(r.x-q.x)+(q.z-p.z)*(r.z-q.z))<0)return 'Стены не должны накладываться друг на друга.';for(let j=i+2;j<v.length;j++){if(i===0&&j===v.length-1)continue;if(intersects(p,q,v[j],v[(j+1)%v.length]))return 'Стены не должны пересекаться.';}}if(polygonArea(v)<10000)return 'Площадь должна быть не менее 1 м².';return ''}
export function pointInPolygon(p,v){let inside=false;for(let i=0,j=v.length-1;i<v.length;j=i++){const a=v[i],b=v[j];if(on(a,b,p))return true;if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)inside=!inside}return inside}
export function itemOutline(i){const r=i.angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r);if(['tube','tubeMembrane'].includes(i.type))return Array.from({length:24},(_,j)=>{const a=j*Math.PI/12;return {x:i.x+i.w/2*Math.cos(a)*c-i.d/2*Math.sin(a)*s,z:i.z+i.w/2*Math.cos(a)*s+i.d/2*Math.sin(a)*c}});const corners=i.type==='trap'?[[-1,-1],[1,-1],[-1,1]]:[[-1,-1],[1,-1],[1,1],[-1,1]];return corners.map(([u,v])=>({x:i.x+u*i.w/2*c-v*i.d/2*s,z:i.z+u*i.w/2*s+v*i.d/2*c}))}
export const OPENING_TYPES=new Set(['door','window','niche']);
const round2=v=>Math.round(v*100)/100;
export function planBounds(p){const v=p.vertices;const minX=Math.min(...v.map(q=>q.x)),minZ=Math.min(...v.map(q=>q.z)),maxX=Math.max(...v.map(q=>q.x)),maxZ=Math.max(...v.map(q=>q.z));return {minX,minZ,maxX,maxZ,w:maxX-minX,d:maxZ-minZ}}
export function wallProjection(vertices,point,wall){
 const a=vertices[wall],b=vertices[(wall+1)%vertices.length];if(!a||!b)return null;
 const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<1)return null;
 const raw=((point.x-a.x)*dx+(point.z-a.z)*dz)/len,t=limit(raw,0,len);
 const x=a.x+dx*t/len,z=a.z+dz*t/len;
 return {wall,a,b,len,t,x,z,distance:Math.hypot(point.x-x,point.z-z),angle:((Math.atan2(dz,dx)*180/Math.PI)%360+360)%360};
}
export function nearestWall(vertices,point){return vertices.map((_,n)=>wallProjection(vertices,point,n)).filter(Boolean).sort((a,b)=>a.distance-b.distance||a.wall-b.wall)[0]||null;}
const EDGE_GAP=3,OPENING_GAP=3;
// Find a legal opening centre on one or several physical wall segments.
// Opening depth is wall/recess depth, not floor-space width.
export function snapOpening(i,vertices,items=[],preferredWall=null){
 if(!OPENING_TYPES.has(i.type))return null;
 const projections=vertices.map((_,n)=>wallProjection(vertices,i,n)).filter(p=>p&&(preferredWall===null||p.wall===preferredWall)).sort((a,b)=>a.distance-b.distance||a.wall-b.wall);
 for(const p of projections){
  const half=i.w/2,min=half+EDGE_GAP,max=p.len-half-EDGE_GAP;if(max<min)continue;
  const blockers=[];
  for(const other of items){if(other.id===i.id||!OPENING_TYPES.has(other.type))continue;
   const o=nearestWall(vertices,other);if(!o||o.wall!==p.wall||o.distance>.25)continue;
   blockers.push([o.t-other.w/2-half-OPENING_GAP,o.t+other.w/2+half+OPENING_GAP]);
  }
  const candidates=[limit(p.t,min,max),min,max,...blockers.flatMap(b=>b)].filter(t=>t>=min-1e-8&&t<=max+1e-8&&!blockers.some(b=>t>b[0]+1e-7&&t<b[1]-1e-7));
  if(!candidates.length)continue;
  candidates.sort((a,b)=>Math.abs(a-p.t)-Math.abs(b-p.t));const t=candidates[0];
  return {...i,x:round2(p.a.x+(p.b.x-p.a.x)*t/p.len),z:round2(p.a.z+(p.b.z-p.a.z)*t/p.len),angle:round2(p.angle),wall:p.wall,y:i.type==='door'?0:i.y||0};
 }
 return null;
}
export function openingWarning(i,vertices,items=[],ceiling){
 const p=nearestWall(vertices,i);if(!p||p.distance>.25)return 'Проём не привязан к стене';
 if(p.t-i.w/2<EDGE_GAP-.1||p.t+i.w/2>p.len-EDGE_GAP+.1)return 'Проём слишком широкий для этой стены';
 for(const other of items){if(other.id===i.id||!OPENING_TYPES.has(other.type))continue;const q=nearestWall(vertices,other);if(q&&q.wall===p.wall&&q.distance<.25&&Math.abs(q.t-p.t)<(i.w+other.w)/2+OPENING_GAP-.1)return 'Проёмы пересекаются или стоят слишком близко';}
 if(ceiling&&i.y+i.h>wallCeilingHeight(ceiling,vertices,p,i.w)+.1)return 'Проём выше потолка на выбранной стене';
 return '';
}
function wallCeilingHeight(ceiling,vertices,p,width){
 if(ceiling.kind==='flat')return ceiling.low;
 const b=planBounds({vertices}),f=x=>ceiling.low+(ceiling.high-ceiling.low)*limit((x-b.minX)/Math.max(1,b.w),0,1),dx=(p.b.x-p.a.x)/p.len;
 return Math.min(f(p.x-dx*width/2),f(p.x+dx*width/2));
}
export function placementWarning(i,v,items=[],ceiling){if(OPENING_TYPES.has(i.type))return openingWarning(i,v,items,ceiling);if(!pointInPolygon(i,v))return 'Центр вне комнаты';const points=itemOutline(i);if(points.some(p=>!pointInPolygon(p,v)))return 'Габариты выходят за границы';for(let j=0;j<points.length;j++){const a=points[j],b=points[(j+1)%points.length];if(!pointInPolygon({x:(a.x+b.x)/2,z:(a.z+b.z)/2},v))return 'Габариты пересекают стену';for(let k=0;k<v.length;k++){const c=v[k],d=v[(k+1)%v.length];if(cross(a,b,c)*cross(a,b,d)<-1e-8&&cross(c,d,a)*cross(c,d,b)<-1e-8)return 'Габариты пересекают стену';}}
 if(ceiling){const b=planBounds({vertices:v}),h=ceiling.kind==='flat'?ceiling.low:Math.min(...points.map(p=>ceiling.low+(ceiling.high-ceiling.low)*limit((p.x-b.minX)/Math.max(1,b.w),0,1)));if((i.y||0)+(i.h||0)>h+.1)return 'Объект выше потолка в этой точке';}
 return '';
}
const WALL_MOUNTED=new Set(['panel','diffuser','genvoice','screen']);
export function isWallMounted(type){return WALL_MOUNTED.has(type);}
export function contextAtPoint(p,point,preferredWall=null){
 const near=nearestWall(p.vertices,point),wall=Number.isInteger(preferredWall)?wallProjection(p.vertices,point,preferredWall):near;
 const threshold=Math.max(13,Math.min(30,Math.max(planBounds(p).w,planBounds(p).d)*.025));
 if(wall&&(preferredWall!==null||wall.distance<=threshold))return {wall:wall.wall,point:{x:wall.x,z:wall.z},types:['window','door','niche','panel','genvoice','diffuser','screen']};
 if(pointInPolygon(point,p.vertices))return {wall:null,point:{...point},types:['desk','chair','sofa','wardrobe','bookshelf','bed','rack','speaker','subwoofer','column','trap','tube','tubeMembrane','gobo','ceiling']};
 return null;
}
export function makePlanItem(type,id,p,overrides={}){
 const spec=itemTypes[type];if(!spec)throw Error('Неизвестный тип объекта.');
 const h=type==='column'?p.ceiling.low:Math.min(spec[3],p.ceiling.low);
 const y=type==='ceiling'?Math.max(0,p.ceiling.low-h):type==='window'?Math.min(90,Math.max(0,p.ceiling.low-h)):isWallMounted(type)?Math.min(75,Math.max(0,p.ceiling.low-h)):0;
 return {id,type,label:spec[0],x:0,z:0,w:spec[1],d:spec[2],h,y,angle:0,note:'',...overrides};
}
function convexOverlap(a,b){
 for(const polygon of [a,b])for(let n=0;n<polygon.length;n++){
  const p=polygon[n],q=polygon[(n+1)%polygon.length],dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz);if(len<.001)continue;
  const project=r=>(r.x*dz-r.z*dx)/len,ap=a.map(project),bp=b.map(project);
  if(Math.max(...ap)<=Math.min(...bp)+.15||Math.max(...bp)<=Math.min(...ap)+.15)return false;
 }
 return true;
}
export function objectConflict(i,items=[]){
 const poly=itemOutline(i);
 return items.some(o=>o.id!==i.id&&(i.y||0)+(i.h||0)>(o.y||0)+.15&&(o.y||0)+(o.h||0)>(i.y||0)+.15&&convexOverlap(poly,itemOutline(o.type==='door'?{...o,d:Math.max(o.d,115)}:o)));
}
const signedArea=v=>v.reduce((sum,p,i)=>sum+p.x*v[(i+1)%v.length].z-v[(i+1)%v.length].x*p.z,0);
export function mountOnWall(template,p,wallIndex,point=null){
 const segment=wallProjection(p.vertices,point||template,wallIndex);if(!segment)return null;
 const {a,b,len}=segment,dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,sign=signedArea(p.vertices)>=0?1:-1,nx=-dz*sign,nz=dx*sign;
 const margin=template.w/2+1.5;if(len<2*margin)return null;
 const t0=limit(segment.t,margin,len-margin);
 const candidates=[t0];for(let dt=10;dt<=len;dt+=10){if(t0-dt>=margin)candidates.push(t0-dt);if(t0+dt<=len-margin)candidates.push(t0+dt);}
 for(const t of candidates){const q={...template,x:round2(a.x+dx*t+nx*(template.d/2+.5)),z:round2(a.z+dz*t+nz*(template.d/2+.5)),angle:(segment.angle+(sign<0?180:0))%360,wall:wallIndex};
  if(!placementWarning(q,p.vertices,p.items,p.ceiling)&&!objectConflict(q,p.items))return q;}
 return null;
}
function physicalPlacement(q,p,items=p.items){return !placementWarning(q,p.vertices,items,p.ceiling)&&!objectConflict(q,items);}
export function populatePlanForPurpose(raw,s={}){
 const p=normalizePlan(raw,s),type=['studio','cinema','hifi','office'].includes(s.type)?s.type:'hifi';
 const autoKey=JSON.stringify([type,s.orientation||'short',s.system||'2.0',s.speakerType||'auto',s.seatType||'chair',s.officeCount||0,s.officeActivity||'',p.vertices,p.ceiling.kind,p.ceiling.low,p.ceiling.high]);
 if(p.autoKey===autoKey)return p;
 p.autoKey=autoKey;
 // Keep manually created / edited objects. Recompute only the automatically generated arrangement.
 p.items=p.items.filter(i=>!i.generated);
 const b=planBounds(p),center={x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2},sgn=signedArea(p.vertices)>=0?1:-1;
 const walls=p.vertices.map((a,i)=>wallProjection(p.vertices,center,i)).filter(Boolean);
 const candidate=wall=>{
  const ux=(wall.b.x-wall.a.x)/wall.len,uz=(wall.b.z-wall.a.z)/wall.len,nx=-uz*sgn,nz=ux*sgn;
  const span=Math.min(105,wall.len*.32),center={x:(wall.a.x+wall.b.x)/2,z:(wall.a.z+wall.b.z)/2};
  let usable=0;for(let d=15;d<=Math.max(b.w,b.d)*1.5;d+=15){
   if([-span,0,span].every(u=>pointInPolygon({x:center.x+nx*d+ux*u,z:center.z+nz*d+uz*u},p.vertices)))usable=d;else break;
  }
  return {...wall,usable};
 };
 const viable=walls.filter(w=>w.len>=180).map(candidate).sort((a,b)=>{
  const quality=w=>w.usable>=300&&w.len>=240?2:w.usable>=190?1:0;
  const q=quality(b)-quality(a);if(q)return q;
  return s.orientation==='long'?b.len-a.len:a.len-b.len;
 });const front=(viable.length?viable:walls.map(candidate))[0];if(!front)return p;
 const {a,b:bb,len}=front,ux=(bb.x-a.x)/len,uz=(bb.z-a.z)/len,nx=-uz*sgn,nz=ux*sgn;
 const world=(u,d)=>({x:round2(a.x+ux*(len/2+u)+nx*d),z:round2(a.z+uz*(len/2+u)+nz*d)});
 const fAngle=front.angle+(sgn<0?180:0),dep=Math.max(120,front.usable);
 let seq=0;const spec=(kind,props={})=>makePlanItem(kind,'auto-plan-'+type+'-'+(++seq),p,{generated:true,note:'Автоматический ориентир; можно изменить вручную.',...props});
 const has=k=>p.items.some(o=>!o.generated&&o.type===k);
 const append=q=>{if(q&&p.items.length<200){p.items.push(q);return q;}return null;};
 const tryAt=(q,pos)=>{const v={...q,...pos};return physicalPlacement(v,p)?v:null;};
 const fit=(q,u,d,span=110)=>{for(let r=0;r<=span;r+=20){for(const [du,dv] of r===0?[[0,0]]:[[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,r],[r,-r],[-r,-r]]){const v=tryAt(q,world(u+du,d+dv));if(v)return append(v);}}return null;};
 const wall=(kind,wallIdx,u,props={})=>{const w=wallProjection(p.vertices,world(0,0),wallIdx),point={x:w.a.x+(w.b.x-w.a.x)*u,z:w.a.z+(w.b.z-w.a.z)*u},q=mountOnWall(spec(kind,props),p,wallIdx,point);return append(q);};
 if(type==='office'){
  const layout=makeOfficeFurniture({W:b.w/100,L:b.d/100,officeCount:s.officeCount,furniture:[]});
  for(const item of layout.items){const q=spec(item.kind,{w:item.w*100,d:item.d*100,h:item.h*100,angle:item.rotation,label:item.kind==='desk'?'Рабочий стол':'Офисное кресло'}),at={x:b.minX+item.x*100,z:b.minZ+item.z*100};const v=tryAt(q,at);if(v)append(v);}
  for(const w of walls.sort((a,b)=>b.len-a.len).slice(0,5))if(w.len>=95)for(const u of w.len>=230?[.32,.68]:[.5])wall('panel',w.wall,u,{y:Math.min(85,Math.max(0,p.ceiling.low-120))});
  for(const item of p.items.filter(q=>q.type==='desk').slice(0,10)){const q=spec('ceiling',{angle:0,w:63,d:120,h:10,y:p.ceiling.low-10});const v=tryAt(q,{x:item.x,z:item.z});if(v)append(v);}
  return p;
 }
 const seatType=type==='cinema'||s.seatType==='sofa'?'sofa':'chair';
 const userSeat=p.items.find(o=>!o.generated&&['sofa','chair'].includes(o.type));
 const chair=userSeat||fit(spec(seatType,{angle:fAngle,w:seatType==='sofa'?Math.min(190,len*.55):65}),0,dep*(type==='studio'?.57:.65),Math.min(180,dep*.45));
 const targetD=type==='studio'?Math.min(95,dep*.24):Math.min(95,dep*.22);
 if(type==='studio'&&!has('desk'))fit(spec('desk',{angle:fAngle,w:Math.min(160,len*.48)}),0,targetD,80);
 if(type==='hifi'&&!has('rack'))fit(spec('rack',{angle:fAngle,w:Math.min(100,len*.40)}),0,Math.min(targetD,55),60);
 if(type==='cinema'&&!has('screen'))wall('screen',front.wall,.5,{w:Math.min(240,len*.52),h:Math.min(135,p.ceiling.low-65),y:Math.min(70,Math.max(5,p.ceiling.low-140))});
 const pairs=p.items.filter(o=>!o.generated&&o.type==='speaker').length;
 if(pairs===0){
  const h=type==='hifi'&&s.speakerType!=='bookshelf'?100:40,sw=h===100?27:30,d=type==='studio'?Math.min(100,targetD+5):targetD, y=h===100?0:75;
  let found=false;
  for(let base=Math.min(len*.40,type==='cinema'?150:110);base>=(type==='cinema'?Math.max(35,Math.min(240,len*.52)/2+sw/2+5):35)&&!found;base-=10)for(let deeper=0;deeper<=100&&!found;deeper+=20){
   const q1=spec('speaker',{label:'Левая АС',w:sw,d:32,h,y,angle:fAngle}),q2=spec('speaker',{label:'Правая АС',w:sw,d:32,h,y,angle:fAngle});
   const l={...q1,...world(-base,d+deeper)},r={...q2,...world(base,d+deeper)};
   if(physicalPlacement(l,p)&&physicalPlacement(r,p,[...p.items,l])){append(l);append(r);found=true;}
  }
 }
 if(s.system==='2.1'&&!has('subwoofer'))fit(spec('subwoofer',{angle:fAngle}),Math.min(135,len*.30),Math.min(135,dep*.27),100);
 if(type==='cinema'){
  if(!has('speaker')){for(const u of [-1,1])fit(spec('speaker',{label:u<0?'Тыловая левая АС':'Тыловая правая АС',w:24,d:24,h:30,y:100,angle:fAngle+180}),u*Math.min(140,len*.35),dep*.82,60);}
 }
 // A visible starting treatment proposal, not a promise of exact room performance.
 const ordered=walls.filter(w=>w.wall!==front.wall).sort((u,v)=>v.len-u.len);
 for(const w of ordered.slice(0,4)){if(w.len<95)continue;for(const u of w.len>=230?[.32,.68]:[.5])wall('panel',w.wall,u,{y:Math.min(85,Math.max(0,p.ceiling.low-120))});}
 if(type!=='cinema'&&front.len>=200)for(const u of [.25,.75])wall('panel',front.wall,u,{y:Math.min(90,Math.max(0,p.ceiling.low-120))});
 // Ceiling panel footprints avoid overlapping other overhead products.
 if(chair)for(const offset of [-42,42]){
  const q=spec('ceiling',{angle:fAngle,w:63,d:120,h:10,y:p.ceiling.low-10});const pos={x:chair.x+ux*offset,z:chair.z+uz*offset};
  const fixed=tryAt(q,pos);if(fixed)append(fixed);
 }
 return p;
}
export function insertContourPoint(vertices,point,preferredWall=null){
 if(vertices.length>=40)return {error:'Достигнут лимит 40 точек контура.'};
 const v=point&&Number.isFinite(point.x)&&Number.isFinite(point.z)?{x:Math.round(point.x),z:Math.round(point.z)}:null;
 if(!v)return {error:'Не удалось определить место новой точки.'};
 const wall=Number.isInteger(preferredWall)&&preferredWall>=0&&preferredWall<vertices.length?preferredWall:nearestWall(vertices,v)?.wall;
 if(wall===undefined)return {error:'Сначала выберите стену.'};
 const next=vertices.map(p=>({...p}));next.splice(wall+1,0,v);const error=validatePolygon(next);
 return error?{error}:{vertices:next,index:wall+1};
}
export const MAX_BLUEPRINT_FILE=30*1024*1024,MAX_BLUEPRINT_DATA=1400000;
export function targetImageSize(w,h,max=2200){const k=Math.min(1,max/Math.max(1,w,h));return {w:Math.max(1,Math.round(w*k)),h:Math.max(1,Math.round(h*k))};}
export function fitBackground(vertices,width,height){const b=planBounds({vertices}),scale=Math.min(b.w/Math.max(1,width),b.d/Math.max(1,height)),w=Math.max(1,Math.round(width*scale)),d=Math.max(1,Math.round(height*scale));return {x:Math.round(b.minX+(b.w-w)/2),z:Math.round(b.minZ+(b.d-d)/2),w,d,opacity:.6};}
function fileURL(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('Не удалось прочитать файл.'));reader.onload=()=>resolve(reader.result);reader.readAsDataURL(file);});}
export async function compressBlueprint(file){
 if(!file||file.size>MAX_BLUEPRINT_FILE||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Выберите JPG, PNG или WebP не более 30 МБ.');
 const url=URL.createObjectURL(file);let image;
 try{
  image=new Image();await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Изображение повреждено или не поддерживается браузером.'));image.src=url;});
  const w=image.naturalWidth,h=image.naturalHeight;if(!w||!h||w*h>85000000)throw Error('Слишком большое разрешение чертежа. Уменьшите до 85 мегапикселей.');
  if(file.size<1000000&&Math.max(w,h)<=2200){const dataURL=await fileURL(file);if(typeof dataURL==='string'&&dataURL.length<=MAX_BLUEPRINT_DATA)return {dataURL,width:w,height:h};}
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Браузер не смог подготовить изображение.');
  for(let max=2200;max>=700;max=Math.floor(max*.78)){
   const size=targetImageSize(w,h,max);canvas.width=size.w;canvas.height=size.h;ctx.fillStyle='#fff';ctx.fillRect(0,0,size.w,size.h);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,size.w,size.h);
   for(const quality of [.91,.84,.74,.62]){
    let dataURL=canvas.toDataURL('image/webp',quality);if(!dataURL.startsWith('data:image/webp'))dataURL=canvas.toDataURL('image/jpeg',quality);
    if(dataURL.length<=MAX_BLUEPRINT_DATA&&/^data:image\/(jpeg|webp);base64,/.test(dataURL))return {dataURL,width:size.w,height:size.h};
   }
  }
  throw Error('Не удалось сжать чертёж. Выберите изображение с меньшим разрешением.');
 }finally{URL.revokeObjectURL(url);}
}
export function normalizePlan(raw,s){const def=defaultPlan(s);if(!raw||typeof raw!=='object')return def;let vertices=Array.isArray(raw.vertices)?raw.vertices.map(p=>({x:N(p?.x,NaN),z:N(p?.z,NaN)})):def.vertices;if(validatePolygon(vertices))vertices=def.vertices;
 const ids=new Set(),items=(Array.isArray(raw.items)?raw.items:[]).slice(0,200).filter(i=>i&&Object.hasOwn(itemTypes,i.type)).map((i,n)=>{let id=String(i.id||`item-${n}`).slice(0,60);while(ids.has(id))id+='-';ids.add(id);const spec=itemTypes[i.type];return {id,type:i.type,label:String(i.label??spec[0]).slice(0,100),x:limit(N(i.x),-3000,3000),z:limit(N(i.z),-3000,3000),w:limit(N(i.w,spec[1]),1,1500),d:limit(N(i.d,spec[2]),1,1500),h:limit(N(i.h,spec[3]),1,600),y:limit(N(i.y),0,600),angle:((N(i.angle)%360)+360)%360,...(Number.isInteger(i.wall)?{wall:i.wall}:{}),note:String(i.note??'').slice(0,500),...(i.generated===true?{generated:true}:{})}});
 const bg=raw.background;const background=bg&&typeof bg.dataURL==='string'&&bg.dataURL.length<=MAX_BLUEPRINT_DATA&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(bg.dataURL)?{dataURL:bg.dataURL,x:limit(N(bg.x),-3000,3000),z:limit(N(bg.z),-3000,3000),w:limit(N(bg.w,400),1,6000),d:limit(N(bg.d,500),1,6000),opacity:limit(N(bg.opacity,.45),.05,1)}:null;
 const c=raw.ceiling||{},ceiling={kind:['flat','slope','mixed'].includes(c.kind)?c.kind:'flat',low:limit(N(c.low,def.ceiling.low),100,600),high:Math.max(limit(N(c.low,def.ceiling.low),100,600),limit(N(c.high,def.ceiling.high),100,600)),note:String(c.note??'').slice(0,500)};
 // Legacy projects had free-floating doors/windows. Migrate by snapping them
 // onto the nearest wall with an available slot. Unplaceable items remain in
 // the saved list with a visible warning instead of being silently dropped.
 const repaired=[];
 for(const i of items){if(!OPENING_TYPES.has(i.type)){repaired.push(i);continue;}const original={...i,y:i.type==='door'?0:i.y};
  const nearest=nearestWall(vertices,original),preferred=nearest?.wall;
  let fixed=snapOpening(original,vertices,repaired,preferred??null);
  if(!fixed)fixed=snapOpening(original,vertices,repaired);
  repaired.push(fixed||original);
 }
 return {version:1,vertices,items:repaired,background,ceiling,...(typeof raw.autoKey==='string'&&raw.autoKey.length<5000?{autoKey:raw.autoKey}:{})};
}
const pts=v=>v.map(q=>`${q.x},${q.z}`).join(' ');
export function planSVG(p,{interactive=false,selected='',selectedVertex=-1,selectedWall=-1,addMode=false,placeMode=false,viewBox=null}={}){const b=planBounds(p),pad=Math.max(65,(Math.max(b.w,b.d))*0.13),vx=viewBox?.[0]??b.minX-pad,vz=viewBox?.[1]??b.minZ-pad,vw=viewBox?.[2]??b.w+2*pad,vd=viewBox?.[3]??b.d+2*pad,fs=Math.max(10,Math.min(22,Math.max(b.w,b.d)/40));let html=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vz} ${vw} ${vd}" role="img" aria-label="Монтажный план, вид сверху" ${interactive?'data-fp-svg':''} class="${addMode||placeMode?'fp-placement-mode':''}"><defs><pattern id="fp-grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#bfc8d0" stroke-opacity=".35" stroke-width=".7"/></pattern><pattern id="fp-column" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#9ea7b0"/><path d="M0 0V8" stroke="#68747f" stroke-width="1"/></pattern></defs><rect x="${vx}" y="${vz}" width="${vw}" height="${vd}" fill="#f5f6f7"/><polygon points="${pts(p.vertices)}" fill="#e6e9eb"/>`;
 if(p.background){let g=p.background;html+=`<image href="${esc(g.dataURL)}" x="${g.x}" y="${g.z}" width="${g.w}" height="${g.d}" preserveAspectRatio="none" opacity="${g.opacity}"/>`;}
 html+=`<polygon points="${pts(p.vertices)}" fill="url(#fp-grid)" stroke="#24323d" stroke-width="2.5" stroke-linejoin="round"/>`;
 p.vertices.forEach((v,i)=>{const q=p.vertices[(i+1)%p.vertices.length],dx=q.x-v.x,dz=q.z-v.z,len=Math.hypot(dx,dz),mx=(v.x+q.x)/2,mz=(v.z+q.z)/2;html+=`<g ${interactive?`data-fp-wall="${i}" tabindex="0" role="button" aria-label="Стена ${i+1}, ${Math.round(len)} сантиметров"`:''}><line x1="${v.x}" y1="${v.z}" x2="${q.x}" y2="${q.z}" stroke="${i===selectedWall?'#d99239':'transparent'}" stroke-width="${i===selectedWall?5:fs}"/><text x="${mx}" y="${mz-fs*.4}" font-size="${fs*.8}" text-anchor="middle" pointer-events="none" style="paint-order:stroke;stroke:#f5f6f7;stroke-width:3px;fill:#253743">${Math.round(len)} см</text></g>`;});
 const sign=p.vertices.reduce((a,v,i)=>a+v.x*p.vertices[(i+1)%p.vertices.length].z-v.z*p.vertices[(i+1)%p.vertices.length].x,0)>=0?1:-1;
 p.items.forEach((i,n)=>{const spec=itemTypes[i.type],warn=placementWarning(i,p.vertices,p.items,p.ceiling),stroke=warn?'#b74836':i.id===selected?'#bf7100':'#48535c';let shape=itemOutline(i);
  if(i.type==='niche'&&!warn){const w=nearestWall(p.vertices,i),dx=(w.b.x-w.a.x)/w.len,dz=(w.b.z-w.a.z)/w.len,ox=sign*dz,oz=-sign*dx;shape=[{x:i.x-dx*i.w/2,z:i.z-dz*i.w/2},{x:i.x+dx*i.w/2,z:i.z+dz*i.w/2},{x:i.x+dx*i.w/2+ox*i.d,z:i.z+dz*i.w/2+oz*i.d},{x:i.x-dx*i.w/2+ox*i.d,z:i.z-dz*i.w/2+oz*i.d}];}
  html+=`<g ${interactive?`data-fp-item="${esc(i.id)}" tabindex="0" role="button" aria-label="${esc(i.label)}"`:''}><title>${esc(i.label)} — ${i.w}×${i.d}×${i.h} см, ${esc(i.note)}${warn?' · '+esc(warn):''}</title><polygon points="${pts(shape)}" fill="${i.type==='column'?'url(#fp-column)':spec[4]}" fill-opacity="${i.type==='ceiling'?.35:.85}" stroke="${stroke}" stroke-width="${i.id===selected?3:1.6}" ${i.type==='ceiling'||i.type==='niche'?'stroke-dasharray="5 3"':''}/>`;
  if(OPENING_TYPES.has(i.type)&&!warn){const w=nearestWall(p.vertices,i),dx=(w.b.x-w.a.x)/w.len,dz=(w.b.z-w.a.z)/w.len,ox=sign*dz,oz=-sign*dx,ax=i.x-dx*i.w/2,az=i.z-dz*i.w/2,bx=i.x+dx*i.w/2,bz=i.z+dz*i.w/2;
   html+=`<line x1="${ax}" y1="${az}" x2="${bx}" y2="${bz}" stroke="#f5f6f7" stroke-width="3"/>`;
   if(i.type==='window')html+=`<line x1="${ax}" y1="${az}" x2="${bx}" y2="${bz}" stroke="#439fcd" stroke-width="1.5"/><line x1="${i.x-ox*i.d/2}" y1="${i.z-oz*i.d/2}" x2="${i.x+ox*i.d/2}" y2="${i.z+oz*i.d/2}" stroke="#397b9a" stroke-width="1"/>`;
   if(i.type==='door')html+=`<path d="M${ax} ${az} L${ax-ox*i.w} ${az-oz*i.w} M${bx} ${bz} Q${bx-ox*i.w*.7} ${bz-oz*i.w*.7} ${ax-ox*i.w} ${az-oz*i.w}" stroke="#a57c40" stroke-width="1" stroke-dasharray="3 2" fill="none" pointer-events="none"/>`;
  }
  html+=`<circle cx="${i.x}" cy="${i.z}" r="2" fill="#32404a"/><text x="${i.x}" y="${i.z-fs*.7}" font-size="${fs*.85}" text-anchor="middle" pointer-events="none" style="paint-order:stroke;stroke:#fff;stroke-width:2px;fill:#21313b">${n+1}. ${esc(i.label.slice(0,30))}</text></g>`;
 });
 p.vertices.forEach((v,i)=>{html+=`<circle ${interactive?`data-fp-vertex="${i}" tabindex="0" role="button" aria-label="Точка контура ${i+1}"`:''} cx="${v.x}" cy="${v.z}" r="${fs*.45}" fill="${i===selectedVertex?'#d99239':'#325b74'}" stroke="white" stroke-width="1.5"/><text x="${v.x+fs*.75}" y="${v.z+fs*.7}" font-size="${fs*.8}" fill="#253743" pointer-events="none">${i+1}</text>`;});html+=`<text x="${vx+12}" y="${vz+fs}" font-size="${fs*.85}" fill="#253743">Контур ${(polygonArea(p.vertices)/10000).toFixed(2)} м² · схема, см</text></svg>`;return html;
}
export function planCSV(p){const cell=v=>'"'+(typeof v==='string'?v.replace(/^[\s]*[=+@-]/,"'$&"):String(v??'')).replace(/"/g,'""')+'"';let rows=[['№','Тип','Наименование','Положение по ширине, см','Положение по длине, см','Ширина, см','Глубина, см','Высота, см','От пола, см','Поворот, °','Стена (для проёма)','Комментарий','Проверка']];p.items.forEach((i,n)=>rows.push([n+1,itemTypes[i.type][0],i.label,i.x,i.z,i.w,i.d,i.h,i.y,i.angle,OPENING_TYPES.has(i.type)&&nearestWall(p.vertices,i)?nearestWall(p.vertices,i).wall+1:'',i.note,placementWarning(i,p.vertices,p.items,p.ceiling)]));rows.push([],['Геометрия','№ точки','По ширине, см','По длине, см']);p.vertices.forEach((q,n)=>rows.push(['Точка контура',n+1,q.x,q.z]));rows.push(['Потолок',p.ceiling.kind,'Мин. высота',p.ceiling.low,'Макс. высота',p.ceiling.high,p.ceiling.note]);return '\ufeff'+rows.map(r=>r.map(cell).join(';')).join('\r\n')}
const download=(file,mime,contents)=>{const url=URL.createObjectURL(new Blob([contents],{type:mime}));const a=document.createElement('a');a.href=url;a.download=file;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
export function mountFloorplan(container,{getState,updateState,notify=()=>{},openCustomPlan,openLab}){
 let p=normalizePlan(getState().floorplan,getState()),selected='',vertex=-1,selectedWall=-1,drag=null,mode='',addMode=false,placeMode=false,context=null,error='',destroyed=false,bgLoading=false;
 const disclosure={contour:false,blueprint:false,ceiling:false,limits:false};
 const save=()=>updateState({floorplan:clone(p)});
 const refresh=()=>{if(!destroyed)draw()};
 const fail=msg=>{error=msg;refresh();return false;};
 const commit=next=>{const e=validatePolygon(next.vertices);if(e)return fail(e);p=normalizePlan(next,getState());error='';save();refresh();return true;};
 const field=(label,key,value,{min,max,step=1,type='number',group='item'}={})=>`<label class="fp-field"><span>${label}</span><input type="${type}" data-fp-group="${group}" data-fp-key="${key}" value="${esc(value)}" ${min!==undefined?`min="${min}"`:''} ${max!==undefined?`max="${max}"`:''} ${type==='number'?`step="${step}"`:'maxlength="500"'}></label>`;
 const wallOptions=i=>p.vertices.map((a,n)=>{const b=p.vertices[(n+1)%p.vertices.length];return `<option value="${n}" ${n===nearestWall(p.vertices,i)?.wall?'selected':''}>Стена ${n+1} · ${Math.round(Math.hypot(b.x-a.x,b.z-a.z))} см</option>`;}).join('');
 const itemDetail=()=>{const i=p.items.find(i=>i.id===selected);if(!i)return '<p class="fp-hint">Нажмите на объект на плане или в списке, чтобы изменить размеры и положение.</p>';const opening=OPENING_TYPES.has(i.type),warn=placementWarning(i,p.vertices,p.items,p.ceiling);return `<h4>${esc(itemTypes[i.type][0])}</h4>${field('Название','label',i.label,{type:'text'})}${opening?`<label class="fp-field"><span>На какой стене</span><select data-fp-item-wall>${wallOptions(i)}</select></label><p class="fp-hint">Перетащите проём к другой стене — он автоматически выровняется по ней. Несколько проёмов могут стоять на одной стене, если есть место.</p>`:''}<div class="fp-fields">${field('По ширине, см','x',i.x,{min:-3000,max:3000,step:.01})}${field('По длине, см','z',i.z,{min:-3000,max:3000,step:.01})}${field('Ширина, см','w',i.w,{min:1,max:1500})}${field(i.type==='niche'?'Глубина ниши, см':'Глубина, см','d',i.d,{min:1,max:1500})}${field('Высота, см','h',i.h,{min:1,max:600})}${i.type==='door'?'':field('Нижний край от пола, см','y',i.y,{min:0,max:600})}${opening?'':field('Поворот, °','angle',i.angle,{min:0,max:359,step:.01})}</div>${field('Комментарий к монтажу','note',i.note,{type:'text'})}${warn?`<p class="fp-error">${esc(warn)}</p>`:''}<div class="fp-actions"><button data-fp-action="duplicate">Дублировать</button><button data-fp-action="remove">Удалить объект</button></div>`;};
 const selectedWallText=()=>selectedWall>=0&&selectedWall<p.vertices.length?`Выбрана стена ${selectedWall+1}. Новая точка будет добавлена между её концами.`:'Выберите стену или нажмите рядом с нужным участком контура.';
 const draw=()=>{const b=planBounds(p),old=container.querySelector('.fp-root'),scroller=old?.querySelector('.fp-itemlist'),scroll=scroller?.scrollTop||0,tableScroll=old?.querySelector('.fp-table')?.scrollTop||0;
  if(old)old.querySelectorAll('details[data-fp-detail]').forEach(x=>disclosure[x.dataset.fpDetail]=x.open);
  container.innerHTML=`<section class="fp-root"><header class="fp-head"><div><h2>План реального помещения</h2><p>План в сантиметрах. Перетаскивайте объекты и точки, затем примените контур к 3D. В расчётах сохраняется прямоугольная акустическая модель.</p></div><div class="fp-actions"><button class="fp-primary" data-fp-action="apply">Применить контур и открыть 3D</button><button data-fp-action="svg">Скачать SVG</button><button data-fp-action="csv">Спецификация CSV</button></div></header><details class="fp-notice" data-fp-detail="limits" ${disclosure.limits?"open":""}><summary>Ограничения расчёта</summary>Расчёты мод, отражений и RT60 используют прямоугольную модель из лаборатории. Произвольный контур, ниши, колонны и проёмы здесь предназначены для планировки и 3D-визуализации, а не для точного акустического расчёта.</details><div class="fp-layout"><div class="fp-main"><div class="fp-tooltray"><button class="${addMode?'active':''}" aria-pressed="${addMode}" data-fp-action="point-mode">${addMode?'✓ Режим добавления точки':'＋ Точка контура'}</button><button class="${placeMode?'active':''}" aria-pressed="${placeMode}" data-fp-action="place-mode">${placeMode?'✓ Выберите место':'＋ Добавить объект на плане'}</button><button data-fp-action="clear-selection">Снять выбор</button></div><p class="fp-toolhelp" id="fp-toolhelp">${addMode?'Нажмите на плане в том месте, где нужна новая точка. '+selectedWallText():placeMode?'Нажмите на стену или свободное место внутри комнаты. Выберите подходящий объект в открывшемся меню.':'Потяните точку или объект. Двойной щелчок рядом со стеной добавляет точку контура. '+selectedWallText()}</p><div class="fp-canvas">${planSVG(p,{interactive:true,selected,selectedVertex:vertex,selectedWall,addMode,placeMode})}</div>${context?`<section class="fp-context" role="group" aria-label="Что добавить в выбранное место"><h4>${context.wall!==null?`Стена ${context.wall+1}`:"Свободное место комнаты"} · что добавить?</h4><div class="fp-context-options">${context.types.map(k=>`<button data-fp-context="${k}">${esc(itemTypes[k][0])}</button>`).join("")}</div><button data-fp-action="cancel-context">Отмена</button></section>`:""}<div class="fp-status"><span>Площадь ${(polygonArea(p.vertices)/10000).toFixed(2)} м² · ширина ${round2(b.w/100)} м × длина ${round2(b.d/100)} м</span><span>${p.items.length} объектов</span></div>${error?`<p role="alert" class="fp-error">${esc(error)}</p>`:''}<details data-fp-detail="contour" ${disclosure.contour?'open':''}><summary>Точки контура для изменения геометрии</summary><p class="fp-hint">Точки соединены по порядку. Координаты отсчитываются по ширине (горизонталь) и длине (вертикаль) в см от начала плана. «＋» вставляет точку посередине следующей стены, «−» удаляет выбранную точку.</p><div class="fp-table"><table><thead><tr><th>Точка №</th><th>По ширине, см</th><th>По длине, см</th><th>Изменить контур</th></tr></thead><tbody>${p.vertices.map((q,n)=>`<tr ${vertex===n?'class="fp-current"':''}><td><button data-fp-vertex-select="${n}">${n+1}</button></td><td><input aria-label="Точка ${n+1}, положение по ширине" type="number" step="1" min="-3000" max="3000" data-fp-vertex-field="${n}" data-fp-key="x" value="${q.x}"></td><td><input aria-label="Точка ${n+1}, положение по длине" type="number" step="1" min="-3000" max="3000" data-fp-vertex-field="${n}" data-fp-key="z" value="${q.z}"></td><td><button data-fp-insert="${n}" ${p.vertices.length>=40?'disabled':''} title="Добавить точку на стене ${n+1}" aria-label="Добавить точку на стене ${n+1}">＋</button> <button data-fp-delete="${n}" ${p.vertices.length<=3?'disabled':''} aria-label="Удалить точку ${n+1}">−</button></td></tr>`).join('')}</tbody></table></div><div class="fp-actions"><button data-fp-action="rectangle">Сбросить контур до размеров комнаты</button>${selectedWall>=0||vertex>=0?`<button data-fp-insert="${selectedWall>=0?selectedWall:vertex}">Вставить точку на выбранной стене</button>`:''}</div></details><details data-fp-detail="blueprint" ${disclosure.blueprint?'open':''}><summary>Чертёж помещения в качестве подложки</summary><p class="fp-hint">Загрузите скан или снимок плана JPG, PNG или WebP до 30 МБ. Большие изображения сжимаются локально. Укажите реальные размеры и обведите контур точками; весь чертёж остаётся в браузере.</p><input aria-label="Загрузить подложку" data-fp-upload type="file" accept="image/jpeg,image/png,image/webp" ${bgLoading?'disabled':''}>${bgLoading?'<p role="status">Подготавливаю изображение…</p>':''}${p.background?`<div class="fp-fields">${field('Сдвиг по ширине, см','x',p.background.x,{group:'background',min:-3000,max:3000})}${field('Сдвиг по длине, см','z',p.background.z,{group:'background',min:-3000,max:3000})}${field('Ширина чертежа, см','w',p.background.w,{group:'background',min:1,max:6000})}${field('Длина чертежа, см','d',p.background.d,{group:'background',min:1,max:6000})}${field('Прозрачность (0,05–1)','opacity',p.background.opacity,{group:'background',min:.05,max:1,step:.05})}</div><button data-fp-action="fit-bg">Вместить подложку в контур</button> <button data-fp-action="remove-bg">Убрать подложку</button>`:''}</details></div><aside class="fp-sidebar"><h3>Элементы помещения</h3><p class="fp-hint">Выберите место на плане или добавьте объект автоматически.</p><div class="fp-add"><label class="fp-field"><span>Тип объекта</span><select data-fp-mode aria-label="Тип нового объекта"><option value="" ${!mode?'selected':''}>Выберите…</option>${Object.entries(itemTypes).map(([k,v])=>`<option value="${k}" ${mode===k?'selected':''}>${v[0]}</option>`).join('')}</select></label><button data-fp-action="add" ${p.items.length>=200||!mode?'disabled':''}>Добавить автоматически</button><button data-fp-action="place-mode" ${p.items.length>=200?'disabled':''}>Выбрать место на плане</button></div><div class="fp-itemlist">${p.items.map((o,n)=>`<button data-fp-item-select="${esc(o.id)}" class="${selected===o.id?'active':''}"><span>${n+1}. ${esc(o.label)}</span><small>${OPENING_TYPES.has(o.type)?'Стена '+((nearestWall(p.vertices,o)?.wall??-1)+1)+' · ':''}${o.w} × ${o.h} см ${placementWarning(o,p.vertices,p.items,p.ceiling)?'⚠':''}</small></button>`).join('')||'<span class="fp-hint">Пока нет объектов. Добавьте окно, дверь, нишу, колонну или мебель. Окон может быть несколько.</span>'}</div><div class="fp-editor">${itemDetail()}</div><details data-fp-detail="ceiling" ${disclosure.ceiling?'open':''}><summary>Форма потолка</summary><label class="fp-field"><span>Форма</span><select data-fp-group="ceiling" data-fp-key="kind"><option value="flat" ${p.ceiling.kind==='flat'?'selected':''}>Ровный</option><option value="slope" ${p.ceiling.kind==='slope'?'selected':''}>Скошенный</option><option value="mixed" ${p.ceiling.kind==='mixed'?'selected':''}>Перепады / смешанный</option></select></label><div class="fp-fields">${field('Мин. высота, см','low',p.ceiling.low,{group:'ceiling',min:100,max:600})}${field('Макс. высота, см','high',p.ceiling.high,{group:'ceiling',min:100,max:600})}</div>${field('Описание скоса','note',p.ceiling.note,{group:'ceiling',type:'text'})}<p class="fp-hint">Скат отражается в визуальной модели, но не меняет акустический расчёт.</p></details></aside></div></section>`;
  const nextScroll=container.querySelector('.fp-itemlist'),nextTable=container.querySelector('.fp-table');if(nextScroll)nextScroll.scrollTop=scroll;if(nextTable)nextTable.scrollTop=tableScroll;
 };
 const nextId=()=> 'fp-'+(globalThis.crypto?.randomUUID?.()||Date.now()+Math.random().toString(36));
 const placeItem=(template,point=null,preferred=null)=>{const b=planBounds(p),start=point||{x:Math.round((b.minX+b.maxX)/2),z:Math.round((b.minZ+b.maxZ)/2)},i={...template,...start};
  if(OPENING_TYPES.has(i.type)){
   const near=nearestWall(p.vertices,i),wall=preferred!==null?preferred:point?near?.wall:null;
   const snapped=snapOpening(i,p.vertices,p.items,wall??null);if(!snapped)return {error:'На выбранной стене нет места для проёма такой ширины.'};
   const warn=openingWarning(snapped,p.vertices,p.items,p.ceiling);return warn?{error:warn}:{item:snapped};
  }
  if(isWallMounted(i.type)){const targets=(preferred!==null?[preferred]:p.vertices.map((_,n)=>n));for(const target of targets){const result=mountOnWall(i,p,target,preferred!==null?point:null);if(result)return {item:result};}return {error:'На стенах не осталось свободного места для изделия.'};} const check=q=>placementWarning(q,p.vertices,p.items,p.ceiling)||objectConflict(q,p.items)?'Габариты выходят за границы или пересекают другой объект.':'';
  if(point){const warn=check(i);return warn?{error:warn}:{item:i};}
  if(!check(i))return {item:i};
  const step=Math.max(10,Math.ceil(Math.max(b.w,b.d)/40));
  for(let z=b.minZ;z<=b.maxZ;z+=step)for(let x=b.minX;x<=b.maxX;x+=step){const q={...i,x,z};if(!check(q))return {item:q};}
  return {error:'Нет свободной позиции для таких размеров. Уменьшите габариты или выберите другое место.'};
 };
 const createObject=(point=null,source=null,preferred=null)=>{
  if(p.items.length>=200)return fail('Достигнут лимит 200 объектов.');
  if(!source&&!itemTypes[mode])return fail('Сначала выберите тип объекта.'); const id=nextId(),template=source?{...source,id,generated:false}:makePlanItem(mode,id,p);
  const result=placeItem(template,point,preferred);if(result.error)return fail(result.error);
  const next=clone(p);next.items.push(result.item);if(OPENING_TYPES.has(result.item.type)||result.item.type==='column')delete next.autoKey;selected=id;vertex=-1;selectedWall=-1;placeMode=false;context=null;return commit(next);
 };
 const addPoint=(point,wall=null)=>{const result=insertContourPoint(p.vertices,point,wall);if(result.error)return fail(result.error);const next=clone(p);next.vertices=result.vertices;vertex=result.index;selected='';selectedWall=-1;return commit(next);};
 const svgPoint=e=>{const svg=e.target.closest('svg[data-fp-svg]');if(!svg||!container.contains(svg))return null;const matrix=svg.getScreenCTM()?.inverse();if(!matrix)return null;const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix);return {x:Math.round(pos.x),z:Math.round(pos.y)};};
 let suppressClick=false;
 const act=e=>{
  if(suppressClick){suppressClick=false;return;}
  const point=svgPoint(e);if(point&&(addMode||placeMode)){const hit=e.target.closest('[data-fp-wall]');if(addMode){addPoint(point,hit?Number(hit.dataset.fpWall):selectedWall>=0?selectedWall:null);}else {const choice=contextAtPoint(p,point,hit?Number(hit.dataset.fpWall):null);if(!choice)return fail('Нажмите на стену или свободную область внутри помещения.');context=choice;error='';refresh();container.querySelector('.fp-context')?.scrollIntoView?.({block:'nearest'});}return;}
  const el=e.target.closest('button,[data-fp-item],[data-fp-vertex],[data-fp-wall]');if(!el||!container.contains(el))return;const d=el.dataset;let next=clone(p);
  if(d.fpContext!==undefined&&context){mode=d.fpContext;createObject(context.point,null,context.wall);return;}
  if(d.fpItemSelect!==undefined||d.fpItem!==undefined){selected=d.fpItemSelect??d.fpItem;vertex=-1;selectedWall=-1;refresh();return;}
  if(d.fpVertexSelect!==undefined||d.fpVertex!==undefined){vertex=Number(d.fpVertexSelect??d.fpVertex);selected='';selectedWall=-1;refresh();return;}
  if(d.fpWall!==undefined){selectedWall=Number(d.fpWall);container.querySelectorAll('[data-fp-wall] line').forEach(line=>{const current=Number(line.parentElement.dataset.fpWall)===selectedWall;line.setAttribute('stroke',current?'#d99239':'transparent');line.setAttribute('stroke-width',current?'5':'16');});const help=container.querySelector('#fp-toolhelp');if(help)help.textContent=selectedWallText();return;}
  if(d.fpInsert!==undefined){const i=Number(d.fpInsert),a=p.vertices[i],b=p.vertices[(i+1)%p.vertices.length];if(a&&b)addPoint({x:(a.x+b.x)/2,z:(a.z+b.z)/2},i);return;}
  if(d.fpDelete!==undefined){if(p.vertices.length<=3)return;next.vertices.splice(Number(d.fpDelete),1);vertex=-1;selectedWall=-1;commit(next);return;}
  switch(d.fpAction){
   case 'point-mode':addMode=!addMode;placeMode=false;context=null;error='';refresh();break;
   case 'place-mode':placeMode=!placeMode;addMode=false;context=null;error='';refresh();break;
   case 'cancel-context':context=null;error='';refresh();break;
   case 'apply':{const applied=populatePlanForPurpose(p,getState());if(openCustomPlan)openCustomPlan(applied);else{updateState({floorplan:applied,visualMode:'custom',view:'room',camera:'orbit'});openLab?.();}notify('Контур применён к 3D.');break;}
   case 'clear-selection':context=null;selected='';vertex=-1;selectedWall=-1;addMode=false;placeMode=false;error='';refresh();break;
   case 'add':createObject();break;
   case 'duplicate':{const i=p.items.find(x=>x.id===selected);if(!i)return;const pos={x:i.x+Math.max(15,i.w),z:i.z+Math.max(15,i.d)};if(OPENING_TYPES.has(i.type)){createObject(pos,i,nearestWall(p.vertices,i)?.wall??null);}else createObject(pos,i);break;}
   case 'remove':next.items=next.items.filter(i=>i.id!==selected);selected='';commit(next);break;
   case 'rectangle':if(!confirm('Сбросить только контур до прямоугольной комнаты? Объекты и чертёж останутся; после сброса проверьте размещение.'))return;next.vertices=defaultPlan(getState()).vertices;vertex=-1;selectedWall=-1;commit(next);break;
   case 'remove-bg':next.background=null;commit(next);break;
   case 'fit-bg':if(next.background)next.background={...next.background,...fitBackground(p.vertices,next.background.w,next.background.d),opacity:next.background.opacity};commit(next);break;
   case 'svg':download('acoustic-montage-plan.svg','image/svg+xml;charset=utf-8',planSVG(p));notify('SVG монтажного плана готов');break;
   case 'csv':download('acoustic-montage-plan.csv','text/csv;charset=utf-8',planCSV(p));notify('CSV спецификации готов');break;
  }
 };
 const dblclick=e=>{if(addMode||placeMode||e.target.closest('[data-fp-item],[data-fp-vertex]'))return;const point=svgPoint(e);if(!point)return;const wall=nearestWall(p.vertices,point);if(wall&&wall.distance<=Math.max(20,Math.max(planBounds(p).w,planBounds(p).d)*.03)){e.preventDefault();addPoint(point,wall.wall);}};
 const change=async e=>{const el=e.target,d=el.dataset;let next=clone(p);
  if('fpMode' in d){mode=el.value;refresh();return;}
  if('fpUpload' in d){const f=el.files?.[0];if(!f||bgLoading)return;bgLoading=true;error='';refresh();try{const prepared=await compressBlueprint(f);if(destroyed)return;next=clone(p);next.background={dataURL:prepared.dataURL,...fitBackground(p.vertices,prepared.width,prepared.height)};bgLoading=false;commit(next);notify('Чертёж загружен и подогнан по размеру.');}catch(err){bgLoading=false;if(!destroyed)fail(err.message||'Не удалось загрузить чертёж.')}return;}
  if('fpItemWall' in d){const i=next.items.find(x=>x.id===selected),wall=Number(el.value);if(!i||!OPENING_TYPES.has(i.type))return;const a=p.vertices[wall],b=p.vertices[(wall+1)%p.vertices.length],snapped=snapOpening({...i,x:(a.x+b.x)/2,z:(a.z+b.z)/2},p.vertices,p.items,wall);if(!snapped)return fail('На этой стене недостаточно места для проёма.');const warn=openingWarning(snapped,p.vertices,p.items,p.ceiling);if(warn)return fail(warn);Object.assign(i,snapped);delete next.autoKey;commit(next);return;}
  const key=d.fpKey;if(!key)return;if(el.type==='number'&&(el.value.trim()===''||!el.checkValidity()))return fail('Введите число в допустимом диапазоне.');
  const value=el.type==='number'?Number(el.value):el.value;
  if(d.fpVertexField!==undefined)next.vertices[Number(d.fpVertexField)][key]=value;
  else if(d.fpGroup==='item'){const i=next.items.find(x=>x.id===selected);if(!i)return;i[key]=value;delete i.generated;if(!['label','note'].includes(key)&&(OPENING_TYPES.has(i.type)||i.type==='column'))delete next.autoKey;
   if(!['label','note'].includes(key)){if(OPENING_TYPES.has(i.type)){const target=nearestWall(p.vertices,i),snapped=snapOpening(i,p.vertices,p.items,target?.wall??null);if(!snapped)return fail('Проём не помещается на выбранной стене.');Object.assign(i,snapped);}
    const warn=placementWarning(i,p.vertices,p.items,p.ceiling);if(warn)return fail(warn);if(!OPENING_TYPES.has(i.type)&&objectConflict(i,p.items))return fail('Габариты пересекают другой объект.');}
  }else if(d.fpGroup==='ceiling'){next.ceiling[key]=value;if(next.ceiling.high<next.ceiling.low)return fail('Максимальная высота не может быть меньше минимальной.');}
  else if(d.fpGroup==='background'&&next.background)next.background[key]=value;
  else return;commit(next);
 };
 const keydown=e=>{const el=e.target;if(e.key==='Escape'){context=null;addMode=false;placeMode=false;selected='';vertex=-1;selectedWall=-1;refresh();return;}if((e.key==='Enter'||e.key===' ')&&el.matches('[data-fp-item],[data-fp-vertex],[data-fp-wall]')){e.preventDefault();act(e);}};
 let moved=false;const pointerdown=e=>{if(e.button!==0||addMode||placeMode)return;const target=e.target.closest('[data-fp-item],[data-fp-vertex]');if(!target)return;const svg=target.closest('svg'),matrix=svg.getScreenCTM()?.inverse();if(!matrix)return;const v=target.dataset.fpVertex!==undefined?Number(target.dataset.fpVertex):-1,id=target.dataset.fpItem;const start=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix),orig=v>=0?p.vertices[v]:p.items.find(i=>i.id===id);if(!orig)return;drag={pointer:e.pointerId,v,id,matrix,start,orig:{...orig},preview:clone(p),viewBox:svg.getAttribute('viewBox').split(/[\s,]+/).map(Number),valid:true};moved=false;svg.setPointerCapture?.(e.pointerId);e.preventDefault();};
 const pointermove=e=>{if(!drag||drag.pointer!==e.pointerId)return;const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(drag.matrix),dx=Math.round(pos.x-drag.start.x),dz=Math.round(pos.y-drag.start.y);if(!moved&&Math.hypot(dx,dz)<2)return;moved=true;
  const x=limit(Math.round(drag.orig.x+dx),-3000,3000),z=limit(Math.round(drag.orig.z+dz),-3000,3000);drag.preview=clone(p);const q=drag.v>=0?drag.preview.vertices[drag.v]:drag.preview.items.find(i=>i.id===drag.id);q.x=x;q.z=z;if(drag.v<0){delete q.generated;if(OPENING_TYPES.has(q.type)||q.type==='column')delete drag.preview.autoKey;}
  if(drag.v<0&&OPENING_TYPES.has(q.type)){const wall=nearestWall(p.vertices,q);const snapped=snapOpening(q,p.vertices,p.items,wall?.wall??null);if(snapped)Object.assign(q,snapped);drag.valid=!!snapped&&!placementWarning(q,p.vertices,p.items,p.ceiling);}
  else drag.valid=drag.v>=0?!validatePolygon(drag.preview.vertices):!placementWarning(q,p.vertices,p.items,p.ceiling)&&!objectConflict(q,p.items);
  const svg=container.querySelector('.fp-canvas svg');if(svg){const temp=document.createElement('template');temp.innerHTML=planSVG(drag.preview,{interactive:true,selected:drag.id||'',selectedVertex:drag.v,viewBox:drag.viewBox});const fresh=temp.content.firstElementChild;if(fresh)svg.innerHTML=fresh.innerHTML;svg.classList.toggle('fp-invalid-drag',!drag.valid);}
 };
 const pointerup=e=>{if(!drag||drag.pointer!==e.pointerId)return;const old=drag;drag=null;if(old.v>=0){vertex=old.v;selected=''}else{selected=old.id;vertex=-1}selectedWall=-1;if(moved){suppressClick=true;setTimeout(()=>suppressClick=false,250);if(old.valid)commit(old.preview);else fail('Положение недопустимо: проверьте границы, высоту, свободное место между проёмами и форму контура.');}else refresh();};
 const cancel=()=>{if(drag){drag=null;refresh()}};
 const listeners=[['click',act],['dblclick',dblclick],['change',change],['keydown',keydown],['pointerdown',pointerdown],['pointermove',pointermove],['pointerup',pointerup],['pointercancel',cancel]];
 listeners.forEach(([type,fn])=>container.addEventListener(type,fn));draw();
 return ()=>{destroyed=true;listeners.forEach(([type,fn])=>container.removeEventListener(type,fn));};
}
