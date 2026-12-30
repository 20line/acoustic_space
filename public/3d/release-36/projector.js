import {cinemaScreen} from './cinema-layout.js';
import {orientationFrame,toLocal,fromLocal,lateralLimit} from './orientation.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,d)=>v!==null&&v!==''&&Number.isFinite(+v)?+v:d;
const rad=Math.PI/180;
export const projectorServiceId='custom-projector-install';
export const projectorServiceName='Установка и настройка проектора';
export const projectorBody={w:.36,h:.14,d:.30};
export const projectorMounts={
 ceiling:{label:'Потолок',note:'Обычный подвес сверху. Нужен запас для крепления и оптического смещения.'},
 wall:{label:'Настенный кронштейн',note:'Короткофокусная оптика у фронтальной стены; проверьте вылет кронштейна.'},
 rear:{label:'Задняя полка / стена',note:'Фронтальная проекция с задней полки, не обратная проекция.'},
 floor:{label:'Напольный / UST',note:'Эскиз установки на низкой тумбе. Короткофокусная и UST оптика требует таблицы конкретной модели.'}
};
const mountOf=v=>Object.hasOwn(projectorMounts,v)?v:'ceiling';
// Projector position is the optical centre in room metres, independent of sound.
// Positive tilt is downward; positive yaw turns to the listening frame's right.
export function normalizeProjector(raw,s){
 if(!raw||typeof raw!=='object'||!raw.enabled)return {enabled:false};
 const q=cinemaScreen(s),f=orientationFrame(s),dist=Math.max(.35,Math.min(f.length-q.v-.40,1.35*q.w)),pos=fromLocal(s,{u:0,v:q.v+dist,y:s.H-.32});
 const mount=mountOf(raw.mount);
 return {enabled:true,mount,x:clamp(finite(raw.x,pos.x),.25,s.W-.25),z:clamp(finite(raw.z,pos.z),.25,s.L-.25),y:clamp(finite(raw.y,pos.y),mount==='floor'?.18:.65,s.H-.13),
  pitch:clamp(finite(raw.pitch,0),-35,65),yaw:clamp(finite(raw.yaw,0),-55,55),throwRatio:clamp(finite(raw.throwRatio,1.35),.10,4),
  shiftX:clamp(finite(raw.shiftX,0),-1,1),shiftY:clamp(finite(raw.shiftY,0),-1.6,1.6),showBeam:raw.showBeam!==false,install:raw.install===true,
  installPrice:finite(raw.installPrice,0)>0?clamp(+raw.installPrice,1,1e7):null};
}
export function projectorFit(s,raw=s.projector){
 const p=normalizeProjector(raw,s);if(!p.enabled)return null;
 const q=cinemaScreen(s),o=toLocal(s,p),yaw=p.yaw*rad,pitch=p.pitch*rad;
 const direction={u:Math.sin(yaw)*Math.cos(pitch),v:-Math.cos(yaw)*Math.cos(pitch),y:-Math.sin(pitch)};
 const rt={u:Math.cos(yaw),v:Math.sin(yaw),y:0},up={u:Math.sin(yaw)*Math.sin(pitch),v:-Math.cos(yaw)*Math.sin(pitch),y:Math.cos(pitch)};
 const half=1/(2*p.throwRatio),h=half*9/16;
 const ray=(x,y)=>{const a=x*half+p.shiftX*half*2,b=y*h+p.shiftY*h*2;
  const d={u:direction.u+rt.u*a+up.u*b,v:direction.v+rt.v*a+up.v*b,y:direction.y+up.y*b};
  if(d.v>=-.00001||o.v<=q.v+.06)return null;const t=(q.v+.025-o.v)/d.v;if(t<=0)return null;return {u:o.u+t*d.u,v:q.v+.025,y:o.y+t*d.y};};
 const local=[ray(-1,-1),ray(1,-1),ray(1,1),ray(-1,1)],centre=ray(0,0);
 const warnings=[];
 if(!local.every(Boolean)){warnings.push('Проектор не направлен на экран. Переместите его за экран и измените углы.');return {p,q,ok:false,warnings,corners:[],centre:null,throwDistance:o.v-q.v};}
 const minU=Math.min(...local.map(c=>c.u)),maxU=Math.max(...local.map(c=>c.u)),minY=Math.min(...local.map(c=>c.y)),maxY=Math.max(...local.map(c=>c.y));
 const edge=Math.max(Math.abs(minU+q.w/2),Math.abs(maxU-q.w/2),Math.abs(minY-q.bottom),Math.abs(maxY-q.top)),distortion=Math.abs((local[1].u-local[0].u)-(local[2].u-local[3].u))/q.w;
 if(edge>Math.max(.06,q.w*.035))warnings.push('Границы изображения не совпадают с экраном. Уточните оптическое смещение, угол и throw ratio.');
 if(distortion>.035||Math.abs(p.yaw)>4)warnings.push('Вероятна трапецеидальная деформация. Предпочтительна установка без наклона и поворота, если оптика позволяет.');
 if(Math.abs(p.shiftX)>.5||Math.abs(p.shiftY)>.6)warnings.push('Требуется заметный lens shift. Сверьте его диапазон с конкретной моделью.');
 if(p.mount!=='floor'&&p.y<1.85)warnings.push('Низкое расположение: проверьте свободный проход, высоту зрителей и отсутствие препятствий.');
 if(p.mount==='floor'){
  if(p.y>.85)warnings.push('Для напольного варианта проверьте высоту тумбы и оптики.');
  if(p.throwRatio>.55)warnings.push('Для столь короткого расстояния нужна соответствующая оптика; проверьте размер и offset модели.');
  warnings.push('UST: схема лучей условная. Реальная зеркальная оптика, расстояние от корпуса и вертикальный offset зависят от модели.');
 }
 if(p.mount==='wall'&&p.throwRatio>.9)warnings.push('Вылет настенного кронштейна и короткофокусную оптику нужно проверить по модели.');
 if(p.mount==='rear'&&o.v<orientationFrame(s).length-.9)warnings.push('Для задней полки проверьте положение крепления относительно задней стены.');

 return {p,q,ok:!warnings.length,warnings,corners:local.map(c=>fromLocal(s,c)),centre:centre&&fromLocal(s,centre),throwDistance:o.v-q.v,width:maxU-minU,height:maxY-minY,edge,distortion};
}
export function autoProjector(s,prior={},blocked=[]){
 const q=cinemaScreen(s),f=orientationFrame(s),mount=mountOf(prior.mount);
 const min=q.v+(mount==='floor'?.28:.45),max=Math.max(min,f.length-.40);
 const ratio=mount==='floor'?.30:mount==='wall'?.65:1.35;
 const target=mount==='rear'?max:clamp(q.v+q.w*ratio,min,max);
 const lensY=mount==='floor'?clamp(q.bottom-.13,.26,.56):mount==='wall'?Math.min(s.H-.26,q.top+.12):mount==='rear'?Math.min(s.H-.30,Math.max(1.95,q.y+.12)):Math.min(s.H-.26,Math.max(1.95,q.y+q.h*.48));
 const candidates=[target];for(let v=min;v<=max;v+=.12)candidates.push(v);
 candidates.sort((a,b)=>Math.abs(a-target)-Math.abs(b-target));
 let chosen=null;for(const v of candidates){if(lateralLimit(s,v,.27)<.005)continue;const pos=fromLocal(s,{u:0,v,y:lensY});
  if(pos.x<.25||pos.x>s.W-.25||pos.z<.25||pos.z>s.L-.25)continue;
  if(blocked.some(b=>Math.abs(pos.x-b.x)<b.w/2+.24&&Math.abs(pos.z-b.z)<b.d/2+.24&&(Number.isFinite(b.minY)&&Number.isFinite(b.maxY)?pos.y+.16>b.minY&&pos.y-.16<b.maxY:mount==='ceiling'||mount==='wall')))continue;
  chosen={v,pos};break;}
 if(!chosen){const v=target;chosen={v,pos:fromLocal(s,{u:0,v,y:lensY})};}
 const p=normalizeProjector({...prior,...chosen.pos,mount,enabled:true,pitch:0,yaw:0,throwRatio:(chosen.v-q.v-.025)/q.w,shiftX:0,shiftY:(q.y-chosen.pos.y)/q.h},s);
 return p;
}

// Segment vs axis-aligned box, testing the centre, edges and corners of the
// projection. A sampled check is intentionally a warning, not full ray tracing.
export function projectionObstructed(f,boxes){
 if(!f||f.corners.length!==4)return false;
 const a=f.p,[bl,br,tr,tl]=f.corners,lerp=(p,q,t)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t});
 const intersects=(b,end)=>{let lo=.015,hi=.985;for(const [axis,i] of [['x',0],['y',2],['z',4]]){const delta=end[axis]-a[axis];if(Math.abs(delta)<1e-8){if(a[axis]<b[i]||a[axis]>b[i+1])return false;continue;}const l=(b[i]-a[axis])/delta,r=(b[i+1]-a[axis])/delta;lo=Math.max(lo,Math.min(l,r));hi=Math.min(hi,Math.max(l,r));if(lo>hi)return false;}return true;};
 for(let x=0;x<=4;x++)for(let y=0;y<=4;y++){const end=lerp(lerp(bl,br,x/4),lerp(tl,tr,x/4),y/4);if(boxes.some(b=>intersects(b,end)))return true;}
 return false;
}
