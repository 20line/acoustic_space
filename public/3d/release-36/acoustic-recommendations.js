import {officeTarget,officeSources} from './office.js';
/*
 * Planning diagnostics, not acoustic certification.
 * BBC: parallel-axis reflection loops can survive a treated ceiling or one
 * treated opposite wall pair; consider both wall directions and floor/ceiling.
 * EBU / ITU: reference listening rooms specify measured decay and reflections,
 * not product counts or a universal percentage of absorption.
 */
import {clamp,dim,mountedDim,rt60,volume,surface,speed,materials,reflections,reflectionAbsorption,alphaAt,acousticLayout} from './model.js';
import {orientationFrame,fromLocal,toLocal,wallRoles} from './orientation.js';
import {screenGeometry} from './screen-geometry.js';

export const recommendationSources=[
 {title:'ITU‑R BS.1116‑3 (2015), §8.2.3.1 и §8.3.3',url:'https://www.itu.int/dms_pubrec/itu-r/rec/bs/R-REC-BS.1116-3-201502-I%21%21PDF-E.pdf',detail:'Эталонные помещения критического прослушивания: номинальное время затухания зависит от объёма; в первые 15 мс отражения в диапазоне 1–8 кГц должны быть не менее чем на 10 дБ тише прямого сигнала. Нужны измерения; требования нельзя автоматически переносить на любую жилую комнату.'},
 {title:'EBU Tech 3276 (1998), §2.2–2.3',url:'https://tech.ebu.ch/files/live/sites/tech/files/shared/tech/tech3276.pdf',detail:'Разделяет ранние отражения и позднее поле, рекомендует номинальный Tm 0,2–0,4 с для своих контрольных помещений и объёмный ориентир Tm=0,25·(V/100)^(1/3) с. Flutter echo — самостоятельная проблема, не вывод из среднего RT.'},
 {title:'BBC Guide to Acoustic Practice (1990), раздел Flutter echoes',url:'https://downloads.bbc.co.uk/rd/pubs/archive/pdffiles/architectural-acoustics/bbc_guideacousticpractice.pdf#page=93',detail:'Не ограничиваться поглощением между единственной парой противоположных стен: уделять внимание смежным стенам (двум направлениям) и полу либо потолку. Рекомендация направлена на разрыв повторных отражений, а не задаёт универсальный процент площади.'},
 {title:'P. D’Antonio, T. J. Cox — Diffusor application in rooms (2000)',url:'https://doi.org/10.1016/S0003-682X(99)00054-7',detail:'Поглощение, рассеивание и геометрическое управление ранними отражениями решают разные задачи; диффузоры могут уменьшать выраженность эха, не требуя чрезмерного поглощения.'},
 {title:'Influence of Sound-Absorbing Material Placement on Room Acoustical Parameters (Acoustics, 2019)',url:'https://www.mdpi.com/2624-599X/1/3/38',detail:'Экспериментально исследована роль места размещения поглощающих материалов и диффузоров; результат зависит от распределения, не только от площади.'}
];
export const recommendationLimitations=[
 'Это предварительная модель прямоугольного помещения; покрытие — геометрический расчёт по размещённым изделиям. Не учитываются полные многоходовые отражения, реальная направленность колонок, неровности и звукоизоляция.',
 'Среднее RT оценивается по имеющимся октавам 250–4000 Гц, не является измеренным Tm по третьоктавным полосам 200–4000 Гц. Низкие моды анализируются отдельно.',
 'Ориентиры риска и дополнительной площади являются инженерным стартом для пробного монтажа, а не нормой и не гарантией исчезновения flutter echo. Рассеивание Skyline отмечено геометрически, без присвоения неподтверждённого коэффициента рассеивания.',
 'Финишное решение проверяется хлопком/импульсом в нескольких местах, ETC и спектрограммой REW. При близости к нижней границе времени затухания предпочтительнее рассеиватели, изменение геометрии и выборочное размещение, а не очередные поглотители.'
];
const labels={left:'левая стена',right:'правая стена',front:'исходная стена',rear:'противоположная стена',floor:'пол',ceiling:'потолок'};
const avg=a=>a.reduce((n,x)=>n+x,0)/Math.max(1,a.length);
export const referenceRt=s=>.25*Math.cbrt(volume(s)/100);
export function practicalTarget(s){
 const reference=referenceRt(s);
 if(s.type==='office')return {...officeTarget(s),reference:null};
 // Practical design centre: respect room volume and intended use while
 // keeping an achievable, non-overdamped range in domestic/compact rooms.
 // These offsets are app-specific planning choices, not ITU requirements.
 const goal=s.type==='studio'?clamp(reference+.06,.28,.42):s.type==='cinema'?clamp(reference+.12,.33,.50):clamp(reference+.16,.35,.55);
 return {reference,goal,low:Math.max(.22,goal-.055),high:goal+.065,
  standardNote:'ITU/EBU — ориентир для эталонной контрольной комнаты; рабочий диапазон приложения шире, зависит от назначения и объёма.'};
}
const surfaceUV=(s,id)=>id==='left'||id==='right'?{u:s.L,v:s.H}:id==='front'||id==='rear'?{u:s.W,v:s.H}:{u:s.W,v:s.L};
const uv=(id,p)=>id==='left'||id==='right'?{u:p.z,v:p.y}:id==='front'||id==='rear'?{u:p.x,v:p.y}:{u:p.x,v:p.z};
const box=(u,v,w,h)=>[u-w/2,v-h/2,u+w/2,v+h/2];
function clip(r,u,v){const q=[clamp(r[0],0,u),clamp(r[1],0,v),clamp(r[2],0,u),clamp(r[3],0,v)];return q[2]>q[0]&&q[3]>q[1]?q:null;}
const hit=(rect,p)=>rect[0]<=p.u&&rect[2]>=p.u&&rect[1]<=p.v&&rect[3]>=p.v;
// Exact union of axis-aligned projected rectangles on one surface. It counts
// shared patches once, including aligned treatments on opposite walls.
export function rectangleUnionArea(rects,u,v){
 const rs=rects.map(r=>clip(r,u,v)).filter(Boolean);if(!rs.length)return 0;
 const xs=[...new Set(rs.flatMap(r=>[r[0],r[2]]))].sort((a,b)=>a-b);let area=0;
 for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=xs[i],mid=(a+b)/2,intervals=rs.filter(r=>r[0]<=mid&&r[2]>=mid).map(r=>[r[1],r[3]]).sort((a,b)=>a[0]-b[0]);let length=0,end=-Infinity;
  for(const [lo,hi] of intervals){length+=Math.max(0,hi-Math.max(lo,end));end=Math.max(end,hi);}
  area+=(b-a)*length;
 }return clamp(area,0,u*v);
}
export function surfaceCoverage(s,placed=acousticLayout(s).placed){
 const map={};
 for(const id of Object.keys(labels)){const {u,v}=surfaceUV(s,id),base=id==='floor'?materials[s.floor][3]:id==='ceiling'?materials.plaster[3]:materials[s.wall==='gypsum'?'gypsum':s.finish][3];map[id]={id,label:labels[id],u,v,areaM2:u*v,baseAlpha1k:base,mounted:[],absorbers:[],scatter:[]};if(base>=.5)map[id].absorbers.push([0,0,u,v]);}
 for(const p of placed){
  const entry=map[p.zone];if(!entry||p.zone==='floor')continue; // standing objects have no boundary patch
  const d=mountedDim(s,p.k,p.id),c=uv(p.zone,p),r=box(c.u,c.v,d.w,d.h);entry.mounted.push(r);
  if(p.k==='diffuser')entry.scatter.push(r);
  else if(avg([1000,2000,4000].map(f=>alphaAt(s,p.k,f,dim(s,p.k,p.id))))>=.5)entry.absorbers.push(r);
 }
 // Existing full carpet is already included by its material. Do not double
 // count rug. Curtain strips approximate only the visible geometry, not an
 // assumed entire wall or window surface.
 if(s.soft){
  if(s.floor!=='carpet')map.floor.absorbers.push(box(s.W/2,s.L*.53,s.W*.64,s.L*.55));
  const ww=Math.min(1.48,s.L*.29),hh=Math.min(1.36,s.H*.48),wy=Math.min(s.H-hh/2-.2,s.H*.59),wz=s.L*.73,h=Math.min(s.H-.12,wy+hh/2+.05);
  for(const sign of [-1,1])map.left.absorbers.push(box(wz+sign*(ww/2+.17),.055+h/2,.29,h));
 }
 for(const row of Object.values(map)){row.mountedM2=rectangleUnionArea(row.mounted,row.u,row.v);row.absorberM2=rectangleUnionArea(row.absorbers,row.u,row.v);row.scatterM2=rectangleUnionArea(row.scatter,row.u,row.v);}
 return map;
}
const pairDefs=[
 {id:'x',name:'Поперечная пара X (левая ↔ правая)',walls:['left','right'],distance:'W'},
 {id:'z',name:'Продольная пара Z (две торцевые стены)',walls:['front','rear'],distance:'L'},
 {id:'y',name:'Вертикальная пара (пол ↔ потолок)',walls:['floor','ceiling'],distance:'H'}
];
const r2=n=>+n.toFixed(2);
export function parallelCoverage(s,placed=acousticLayout(s).placed,map=null,target=null){
 const surfaces=map||surfaceCoverage(s,placed),p=target||practicalTarget(s),currentRt=target?.midActual;
 const pairs=pairDefs.map(def=>{
  const [a,b]=def.walls.map(id=>surfaces[id]),area=a.areaM2,ar=[...a.absorbers,...b.absorbers],scatter=[...a.scatter,...b.scatter],boundary=rectangleUnionArea([...ar,...scatter],a.u,a.v),absorb=rectangleUnionArea(ar,a.u,a.v);
  // Free-standing screens can intersect a normal in-room path but do not
  // constitute wall coverage. Account for separately as possible intercepts.
  const mobile=[];
  if(def.id!=='y')for(const p of placed){
   if(p.zone!=='floor'||!['gobo','screen'].includes(p.k))continue;
   const d=dim(s,p.k,p.id),angle=p.rot||0,normal=def.id==='x'?Math.abs(Math.sin(angle)):Math.abs(Math.cos(angle));
   if(normal<.70||avg([1000,2000,4000].map(f=>alphaAt(s,p.k,f,dim(s,p.k,p.id))))<.5)continue;
   const w=p.k==='screen'?screenGeometry(d,s.screenSections).width:d.w,c=uv(def.walls[0],p);
   mobile.push(box(c.u,c.v,w*normal,d.h));
  }
  const covered=rectangleUnionArea([...ar,...scatter,...mobile],a.u,a.v),mobileM2=Math.max(0,covered-boundary);
  const uncovered=Math.max(0,area-covered),frac=area?uncovered/area:0,roundTripLoss=10*Math.log10(Math.max(.0001,(1-a.baseAlpha1k)*(1-b.baseAlpha1k)));
  // A risk flag, NOT a modeled or measured flutter echo. The remaining area
  // is a projection common to both surfaces; real angled paths are not simulated.
  const risk=frac<.35?'low':frac<.70?'medium':'high';
  const low=Math.max(0,.30*area-covered),high=Math.max(0,.45*area-covered);
  const canAbsorb=currentRt===undefined||currentRt>p.low+.02,kind=def.id==='y'?'ceiling':'side',d=dim(s,kind),unitArea=d.w*d.h;
  const panels=canAbsorb&&unitArea>0?[Math.ceil(low/unitArea),Math.ceil(high/unitArea)]:[0,0];
  const advice=risk==='low'?'Большая часть прямого проецируемого пути прерывается. Всё равно проверьте хлопком и ETC.':
   !canAbsorb?'Есть открытый путь; RT уже близок к нижней границе. Рассмотрите рассеивание, изменение геометрии и перенос имеющихся изделий вместо нового поглощения.':
   def.id==='y'?'Распределите обработку потолка / ковёр по зоне возврата; не ограничивайтесь маленьким облаком только над креслом.':
   'Обработайте часть отражающего пути на одной или обеих стенах; распределите поглотители или расчётное рассеивание. Проверьте два направления, включая смежную стену.';
  return {...def,periodMs:2000*s[def.distance]/speed(s),areaM2:area,coveredM2:covered,absorberCoveredM2:absorb,scatterCoveredM2:Math.max(0,boundary-absorb),wallCoveredM2:boundary,mobileInterceptM2:mobileM2,uncoveredM2:uncovered,uncoveredFraction:frac,risk,untreatedRoundTripLossDb:roundTripLoss,
   additionalAreaRange:canAbsorb?[low,high]:[0,0],additionalPanelsRange:panels,advice};
 });
 return {pairs,uncoveredMean:avg(pairs.map(p=>p.uncoveredFraction)),high:pairs.filter(p=>p.risk==='high').length,note:'Доли и площади — проекционный скрининг на возможность повторного прохода; мобильные панели учитываются отдельно как возможная преграда пути, не как покрытие стены. Не измеренный flutter echo. 30–45% — пробный диапазон проекта, не норматив и не требование закрыть всю стену.'};
}
export function earlyCoverage(s,placed=acousticLayout(s).placed,map=null){
 const surfaces=map||surfaceCoverage(s,placed),rows=[];
 for(const [source,coord] of [['L',s.Ls],['R',s.Rs]])for(const ray of reflections(s,coord,s.ear)){
  if(!ray.valid)continue;
  const entry=surfaces[ray.id],p=uv(ray.id,ray.point),covered=entry.absorbers.some(r=>hit(r,p)),scatter=entry.scatter.some(r=>hit(r,p));
  const a=avg([1000,2000,4000].map(f=>reflectionAbsorption(s,ray,f,false,placed))),db=20*Math.log10(Math.max(.0001,Math.sqrt(Math.max(0,1-a))*ray.direct/Math.max(.05,ray.path))),within15=ray.ms<=15;
  rows.push({source,wall:ray.id,wallName:labels[ray.id],point:ray.point,delayMs:ray.ms,estimatedDb:db,within15,covered,scatter,atRisk:within15&&db>-10});
 }
 const critical=rows.filter(x=>x.within15),byWall=[];
 // An RFZ patch must cover some listening movement, not only one mathematical
 // ray. Sample +/- 20 cm lateral seats. The margin is an explicit design allowance.
 const frame=orientationFrame(s),listen=toLocal(s,s.ear);
 for(const id of Object.keys(surfaces)){
  const lines=critical.filter(r=>r.wall===id),entry=surfaces[id],points=[];
  for(const offset of [-.20,0,.20]){
   const ear=fromLocal(s,{u:listen.u+offset,v:listen.v,y:s.ear.y});if(ear.x<.1||ear.x>s.W-.1||ear.z<.1||ear.z>s.L-.1)continue;
   for(const source of [s.Ls,s.Rs]){const r=reflections(s,source,ear).find(x=>x.id===id);if(!r?.valid||r.ms>15)continue;points.push(uv(id,r.point));}
  }
  if(!lines.length&&!points.length)continue;
  const patch=points.map(p=>box(p.u,p.v,.50,.50)),need=rectangleUnionArea(patch,entry.u,entry.v),uncoveredPoints=points.filter(p=>!entry.absorbers.some(r=>hit(r,p))&&!entry.scatter.some(r=>hit(r,p)));
  const neededUncovered=rectangleUnionArea(uncoveredPoints.map(p=>box(p.u,p.v,.50,.50)),entry.u,entry.v),unit=id==='ceiling'?dim(s,'ceiling'):dim(s,'side');
  byWall.push({wall:id,name:labels[id],count:lines.length,covered:lines.filter(x=>x.covered).length,uncovered:lines.filter(x=>!x.covered&&!x.scatter).length,atRisk:lines.filter(x=>x.atRisk).length,patchM2:need,additionalPatchM2:neededUncovered,additionalPanels:Math.ceil(neededUncovered/Math.max(.05,unit.w*unit.h)),mounting:id==='floor'?'Ковёр / выбор позиции':'Проверить при смещении слушателя'});
 }
 return {total:critical.length,covered:critical.filter(r=>r.covered).length,uncovered:critical.filter(r=>!r.covered&&!r.scatter).length,atRisk:critical.filter(r=>r.atRisk).length,rows,byWall,note:'Оценка отдельных отражений от границ по геометрической модели в условных 1–4 кГц: это не измеренный критерий 1–8 кГц и не полный ETC. Полезно контролировать зоны для обоих каналов.'};
}
function equivalentArea(s,t){return surface(s)*(1-Math.exp(-(24*Math.LN10/speed(s))*volume(s)/(surface(s)*Math.max(.05,t))));}
export function acousticRecommendations(s){
 const placed=acousticLayout(s).placed,rt=rt60(s),bare=rt60(s,true),p=practicalTarget(s);
 const target={...p,midActual:avg(rt.slice(1)),bareMid:avg(bare.slice(1)),mid500:rt[2],mid1000:rt[3]},surfaces=surfaceCoverage(s,placed),flutter=parallelCoverage(s,placed,surfaces,target),early=s.type==='office'?{total:0,covered:0,uncovered:0,atRisk:0,rows:[],byWall:{},note:'Для офиса необходимо исследовать распространение речи между рабочими местами; стереопути не рассчитываются.'}:earlyCoverage(s,placed,surfaces);
 const now=avg([rt[2],rt[3]]),A=equivalentArea(s,now),deficit=Math.max(0,equivalentArea(s,target.goal)-A),d=dim(s,'side'),wall=s.wall==='gypsum'?'gypsum':s.finish,perUnit=d.w*d.h*Math.max(0,avg([alphaAt(s,'side',500,d)-materials[wall][2],alphaAt(s,'side',1000,d)-materials[wall][3]]));
 const panelEq=perUnit>.025?Math.ceil(deficit/perUnit):null;
 const absorption={deficitM2:deficit,additionalPanelsEq:panelEq,perPanelEquivalentM2:perUnit,additionalPanelsRange:perUnit>.025?[Math.ceil(Math.max(0,equivalentArea(s,target.high)-A)/(perUnit*1.15)),Math.ceil(Math.max(0,equivalentArea(s,target.low)-A)/(perUnit*.85))]:null,note:'Эквивалентная площадь поглощения по обратной формуле Эйринга для 500–1000 Гц; условный эквивалент выбранной настенной панели, а не точная ведомость и не сумма с отдельными зонами.'};
 const actions=[];
 const add=(priority,title,detail)=>actions.push({priority,title,detail});
 if(s.type==='office'){
   add(1,'Работа с речевым шумом',officeTarget(s).detail);
   add(1,'Реверберация в диапазоне речи','RT 500–1000 Гц: '+r2(now)+' с; проектный ориентир '+r2(target.low)+'–'+r2(target.high)+' с. '+(deficit>.1?'Расчётный дефицит около '+r2(deficit)+' м² эквивалентного поглощения.':'Дополнительное поглощение требуется только после проверки.'));
   add(2,'Потолок и стены','Поглощение распределяйте по рабочим группам. Между группами — экраны; оставьте проходы свободными.');
   add(3,'Проверка распространения речи','ISO 3382-3: пространственный спад речи, дистанция отвлечения и фоновый шум измеряются в реальном офисе. Приложение их не прогнозирует.');
   return {target,early,flutter,absorption,surfaces:Object.values(surfaces).map(({mounted,absorbers,scatter,...rest})=>rest),actions,sources:officeSources,limitations:['Расчёт RT по Эйрингу предполагает диффузное поле, геометрия открытого офиса может существенно изменить результат.','Ориентировочная реверберация не является оценкой приватности или соответствия ISO 22955. Нужны измерения ISO 3382-3 и проверка планировки, проходов и вентиляции.']};
 }

 if(target.midActual>target.high)add(1,'Недостаточно общего поглощения','Середина расчётной полосы '+r2(target.midActual)+' с при ориентире '+r2(target.low)+'–'+r2(target.high)+' с. '+(panelEq!==null?'До центра диапазона ориентировочно '+r2(deficit)+' м² эквивалентного поглощения, около '+panelEq+' дополнительных панелей выбранного размера (в комбинации со стенами/потолком и НЧ-изделиями).':'Проверьте характеристики и размер поглотителя. Не выбирайте количество только по площади пола.'));
 else if(target.midActual<target.low)add(1,'Не пересушивать комнату','Среднее расчетное затухание уже ниже рабочего диапазона; не добавляйте автоматически широкополосное поглощение. Проверьте направленность, рассеивание, перенос изделий и реальную импульсную характеристику.');
 else add(2,'Общее затухание в рабочем диапазоне','Ориентир достигнут для среднего RT, но это не означает отсутствия отдельных отражений, flutter echo и низкочастотных мод.');
 if(early.atRisk)add(1,'Первые отражения после прямого звука',early.atRisk+' расчётных сильных ранних путей L/R из '+early.total+' в пределах 15 мс. Размещайте панели и проверяйте отражения в указанных зонах; один комплект около кресла не лечит всю комнату.');
 for(const pair of flutter.pairs.filter(x=>x.risk!=='low'))add(pair.risk==='high'?1:2,pair.name,Math.round(pair.uncoveredFraction*100)+'% общего проецируемого пути остаётся открытым ('+r2(pair.uncoveredM2)+' м²), период возврата ≈'+r2(pair.periodMs)+' мс. '+pair.advice+((pair.additionalPanelsRange[1]>0)?' Пробная площадь '+r2(pair.additionalAreaRange[0])+'–'+r2(pair.additionalAreaRange[1])+' м² (около '+pair.additionalPanelsRange.join('–')+' панелей по текущему габариту); это не гарантированный объём монтажа.':''));
 if(!placed.some(p=>['trap','tube','tubeMembrane','genvoice','membraneMulti'].includes(p.k)))add(2,'Низкочастотные моды отдельно','Настенные и потолочные панели для средних/высоких частот не заменяют НЧ-изделия. Выбирайте басовые ловушки по модам и фактическому затуханию, желательно после REW.');
 add(3,'Проверка результата','После монтажа проверьте импульс несколькими позициями, хлопок, ETC и октавное затухание. При обнаружении flutter echo найдите его направление, а не увеличивайте поглощение вслепую.');
 return {target,early,flutter,absorption,surfaces:Object.values(surfaces).map(({mounted,absorbers,scatter,...rest})=>rest),actions:actions.sort((a,b)=>a.priority-b.priority),sources:recommendationSources,limitations:recommendationLimitations};
}
