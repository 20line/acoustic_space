// Home cinema geometric layout. Angular references from Dolby home speaker guide
// (2018, pp. 26–36); packaging/clearance are our conservative sketch assumptions.
// This is not a certified Dolby design or an electroacoustic coverage simulation.
import {orientationFrame,toLocal,fromLocal,orientedFurniture,orientedAabb} from './orientation.js';
import {cinemaScreen} from './cinema-layout.js';
import {acousticLayout} from './model.js';
import {bounds as treatmentBounds} from './treatment-layout.js';
import {furnitureLayout,furnitureBounds} from './furniture.js';
import {planBounds,pointInPolygon,validatePolygon,itemOutline} from './floorplan.js';

const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),radians=v=>v*Math.PI/180,degrees=v=>v*180/Math.PI;
const d3=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const num=(v,d)=>Number.isFinite(+v)&&v!==null&&v!==''?+v:d;
const intersect=(a,b,gap=.015)=>[0,2,4].every(n=>a[n+1]>b[n]+gap&&a[n]<b[n+1]-gap);
const label=id=>id==='C'?'Центр':id.startsWith('T')?'Потолок':id.startsWith('S')?'Окружение':'Фронт';
export const cinemaSources={
 dolby:'https://www.dolby.com/siteassets/technologies/dolby-atmos/atmos-installation-guidelines-121318_r3.1.pdf',
 guide:'https://www.dolby.com/about/support/guide/speaker-setup-guides/7.1.4-overhead-speaker-setup-guide',
 epson:'https://epson.com/projector-guide-how-to-buy-a-projector-throw-distance-and-positioning',
 benq:'https://www.benq.com/en-us/knowledge-center/knowledge/what-is-throw-ratio-for-projectors.html'
};
export const cinemaLayouts={
 '2.0':['L','R'],'2.1':['L','R'],'3.1':['L','C','R'],'5.1':['L','C','R','SL','SR'],
 '7.1':['L','C','R','SL','SR','SBL','SBR'],
 '5.1.2':['L','C','R','SL','SR','TML','TMR'],
 '7.1.2':['L','C','R','SL','SR','SBL','SBR','TML','TMR'],
 '5.1.4':['L','C','R','SL','SR','TFL','TFR','TRL','TRR'],
 '7.1.4':['L','C','R','SL','SR','SBL','SBR','TFL','TFR','TRL','TRR']
};
export function cinemaChannelTarget(id,layout){
 const sign=id.endsWith('L')||id==='L'?-1:1;
 if(id==='L'||id==='R')return {horizontal:[22,30],desired:26,sign};
 if(id==='C')return {horizontal:[0,5],desired:0,sign:0};
 if(id==='SL'||id==='SR')return {horizontal:layout==='5.1'?[110,120]:[90,110],desired:layout==='5.1'?115:100,sign};
 if(id==='SBL'||id==='SBR')return {horizontal:[135,150],desired:145,sign};
 if(id.startsWith('TF'))return {sagittal:[30,55],desired:45,sign};
 if(id.startsWith('TR'))return {sagittal:[125,150],desired:135,sign};
 if(id.startsWith('TM'))return {sagittal:[65,100],desired:80,sign};
 return null;
}
export function cinemaChannelDimensions(id){
 if(id.startsWith('SUB'))return {w:.42,d:.44,h:.42};
 if(id.startsWith('T'))return {w:.26,d:.26,h:.12};
 if(id==='C')return {w:.44,d:.22,h:.18};
 return {w:.235,d:.25,h:.32};
}
export function cinemaChannelAngles(s,source,ear=s.ear){
 const a=toLocal(s,source),b=toLocal(s,ear),dx=a.u-b.u,dz=a.v-b.v,dy=source.y-ear.y;
 // Azimuth about screen center from this listener, even if a side seat was selected.
 const front=toLocal(s,cinemaScreen(s)),heading=Math.atan2(front.u-b.u,b.v-front.v);
 const azimuth=((degrees(Math.atan2(dx,-dz)-heading)+540)%360)-180;
 return {azimuth,elevation:degrees(Math.atan2(dy,Math.hypot(dx,dz))),sagittal:degrees(Math.atan2(dy,-dz)),distance:d3(source,ear)};
}
const sourceBox=p=>{
 const g=cinemaChannelDimensions(p.id);
 const r=Math.hypot(g.w,g.d)/2;
 return [p.x-r,p.x+r,p.mount==='stand'||p.mount==='under-screen'||p.id.startsWith('SUB')?0:p.y-g.h/2,p.y+g.h/2,p.z-r,p.z+r];
};
function customContour(s){
 const p=s.floorplan;if(!p?.vertices||validatePolygon(p.vertices))return null;
 const b=planBounds(p),w=b.w/100,l=b.d/100;
 // Only trust the actual shape if current model dimensions correspond to its bounds.
 if(Math.abs(w-s.W)>.05||Math.abs(l-s.L)>.05)return {stale:true};
 const vertices=p.vertices.map(v=>({x:(v.x-b.minX)/100,z:(v.z-b.minZ)/100}));
 const area=vertices.reduce((a,v,i)=>a+v.x*vertices[(i+1)%vertices.length].z-v.z*vertices[(i+1)%vertices.length].x,0)/2;
 const flat=!p.ceiling||p.ceiling.kind==='flat';
 const low=clamp(num(p.ceiling?.low,s.H*100)/100,1.4,s.H),high=clamp(num(p.ceiling?.high,s.H*100)/100,low,s.H);
 const ceilingAt=x=>flat?Math.min(s.H,low):low+(high-low)*clamp(x/s.W,0,1);
 const boxes=[];
 for(const a of p.items||[]){
  if(!['column','door','window','niche','wardrobe','bookshelf','desk','bed','panel','ceiling','trap','tube','tubeMembrane','gobo','diffuser'].includes(a.type))continue;
  const outline=itemOutline(a); if(!outline.length)continue;
  const xs=outline.map(v=>(v.x-b.minX)/100),zs=outline.map(v=>(v.z-b.minZ)/100);
  boxes.push([Math.min(...xs),Math.max(...xs),num(a.y,0)/100,(num(a.y,0)+num(a.h,0))/100,Math.min(...zs),Math.max(...zs)]);
 }
 return {vertices,boxes,ceilingAt,complex:!flat||Math.abs(Math.abs(area)-s.W*s.L)>.015};
}
export function cinemaContext(s){
 const contour=customContour(s),q=cinemaScreen(s),frame=orientationFrame(s);
 const boxes=acousticLayout(s).placed.map(p=>treatmentBounds(s,p));
 for(const f of furnitureLayout(s).placed){const b=furnitureBounds(f);boxes.push([b.x-b.w/2,b.x+b.w/2,0,b.h,b.z-b.d/2,b.z+b.d/2]);}
 if(contour&&!contour.stale)boxes.push(...contour.boxes);
 // Reserve the generic optical body + installation clearance.
 if(s.projector?.enabled){const p=s.projector;boxes.push([p.x-.23,p.x+.23,p.y-.10,p.y+.10,p.z-.30,p.z+.30]);}
 const ceilingAt=contour?.ceilingAt||(()=>s.H);
 const inside=p=>p.x>=0&&p.x<=s.W&&p.z>=0&&p.z<=s.L&&(!contour?.vertices||pointInPolygon(p,contour.vertices));
 const wallDistance=p=>{const vertices=contour?.vertices;if(!vertices)return Math.min(p.x,s.W-p.x,p.z,s.L-p.z);return Math.min(...vertices.map((a,i)=>{const b=vertices[(i+1)%vertices.length],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);}));};
 const boxInside=b=>b[2]>=-.001&&[b[0],(b[0]+b[1])/2,b[1]].every(x=>[b[4],(b[4]+b[5])/2,b[5]].every(z=>inside({x,z})&&b[3]<=ceilingAt(x)+.001));
 return {q,frame,boxes,inside,boxInside,ceilingAt,wallDistance,contour};
}
function withSeats(s,ctx,listeners){
 const seatBoxes=listeners.map(p=>{
  const single=listeners.length===1,seat=orientedFurniture({...s,ear:p,seatType:single?'sofa':'chair'},'seat');
  if(!single){seat.w=.78;seat.d=.90;}
  const a=orientedAabb(seat),h=single?.98:1.04;
  return [a.x-a.w/2,a.x+a.w/2,0,h,a.z-a.d/2,a.z+a.d/2];
 });
 return {...ctx,boxes:[...ctx.boxes,...seatBoxes],seatBoxes};
}
function inScreen(s,ctx,p,ear){
 if(!['L','R','C'].includes(p.id))return false;
 const a=toLocal(s,p),e=toLocal(s,ear),r=Math.hypot(cinemaChannelDimensions(p.id).w,cinemaChannelDimensions(p.id).d)/2;
 if(a.v<=ctx.q.v-.015||a.v>=e.v-.01)return false;
 const t=(e.v-ctx.q.v)/(e.v-a.v),u=e.u+(a.u-e.u)*t,y=ear.y+(p.y-ear.y)*t;
 return Math.abs(u)<ctx.q.w/2+r*t&&y>ctx.q.bottom-cinemaChannelDimensions(p.id).h/2*t&&y<ctx.q.top+cinemaChannelDimensions(p.id).h/2*t;
}
function clear(ctx,p,placed=[]){
 const b=sourceBox(p);return ctx.boxInside(b)&&!ctx.boxes.some(x=>intersect(x,b))&&!placed.some(q=>d3(p,q)<(p.id.startsWith('SUB')||q.id.startsWith('SUB')?.48:.35)||intersect(sourceBox(q),b));
}
const rangeError=(value,[lo,hi])=>Math.max(0,lo-value,value-hi);
function calcIssues(s,ctx,p,ear,layout,placed=[]){
 const t=cinemaChannelTarget(p.id,layout),a=cinemaChannelAngles(s,p,ear),out=[];
 if(!clear(ctx,p,placed))out.push({id:p.id,kind:'clearance',message:'Корпус может пересечь стену, мебель, акустику или другой канал.'});
 if(a.distance<(p.id.startsWith('SUB')?.55:.70))out.push({id:p.id,kind:'distance',message:'Слишком близко к слушателю для данного эскиза.'});
 if(inScreen(s,ctx,p,ear))out.push({id:p.id,kind:'screen',message:'Корпус перекрывает видимую область экрана.'});
 if(t?.horizontal&&rangeError(Math.abs(a.azimuth),t.horizontal)>1e-5)out.push({id:p.id,kind:'angle',message:'Азимут вне рекомендованного диапазона '+t.horizontal.join('–')+'°.'});
 if(t?.horizontal&&t.sign&&Math.sign(a.azimuth)!==t.sign)out.push({id:p.id,kind:'side',message:'Канал находится не с той стороны от слушателя.'});
 if(t?.horizontal&&p.id!=='C'&&Math.abs(a.elevation)>15)out.push({id:p.id,kind:'height',message:'Проверьте высоту канала относительно уровня ушей.'});
 if(t?.sagittal&&rangeError(a.sagittal,t.sagittal)>1e-5)out.push({id:p.id,kind:'angle',message:'Продольный угол потолочного канала вне диапазона '+t.sagittal.join('–')+'°.'});
 if(t?.sagittal&&a.elevation<30)out.push({id:p.id,kind:'height',message:'Недостаточное разделение потолочного и основного звукового слоя.'});
 if(t?.sagittal&&p.y/Math.max(.5,ear.y)<1.9)out.push({id:p.id,kind:'height',message:'Низкий потолок: проверьте расстояние до ушей и направленность излучателя.'});
 return out;
}
function targetHorizontal(s,ctx,ear,id,layout,placed){
 const t=cinemaChannelTarget(id,layout),e=toLocal(s,ear),g=cinemaChannelDimensions(id),r=Math.hypot(g.w,g.d)/2+.02,choices=[];
 const front=id==='L'||id==='R'||id==='C';
 const screen=toLocal(s,cinemaScreen(s));
 const heading=Math.atan2(screen.u-e.u,e.v-screen.v);
 let y=clamp(ear.y,.35,s.H-.20);
 // Centre speaker goes physically BELOW screen; wall/back-height only if appropriate.
 if(id==='C')y=clamp(ctx.q.bottom-g.h/2-.06,.20,s.H-.20);
 const desired=id==='C'?0:t.desired*t.sign;
 const from=desired-20,to=desired+20;
 const angleList=[desired];for(let a=Math.ceil(from/2)*2;a<=to;a+=2)if(a!==desired)angleList.push(a);
 const maxR=Math.hypot(s.W,s.L),step=Math.max(.08,maxR/180);
 for(const a of angleList){const aa=radians(a)+heading,du=Math.sin(aa),dv=-Math.cos(aa);
  for(let dist=.7;dist<=maxR;dist+=step){
   const p={id,...fromLocal(s,{u:e.u+du*dist,v:e.v+dv*dist,y})};
   const loc=toLocal(s,p);
   p.mount=id==='C'?'under-screen':!front&&ctx.wallDistance(p)<.33?'wall':'stand';
   if(loc.v<ctx.q.v+r&&front)continue;
   if(!ctx.inside(p)||!clear(ctx,p,placed))continue;
   const angleCost=rangeError(Math.abs(a),t.horizontal)*9+Math.abs(a-desired)*.08;
   const screenCost=inScreen(s,ctx,p,ear)?130:0;
   const placementCost=front?Math.abs(loc.v-(ctx.q.v+r+.06))*4:ctx.wallDistance(p)*3.2;
   const targetDistance=front?Math.max(.9,e.v-ctx.q.v):Math.max(.9,Math.min(ctx.frame.width*.42,ctx.frame.length*.34));
   // Side/rear channels near walls preferentially; front channels align with screen.
   const score=angleCost+placementCost+screenCost+Math.abs(dist-targetDistance)*.15;
   choices.push({p,score});
  }
 }
 if(choices.length){
  choices.sort((a,b)=>a.score-b.score);
  const p=choices[0].p,near=ctx.wallDistance(p)<.33;
  return {...p,mount:id==='C'?'under-screen':!front&&near?'wall':'stand'};
 }
 // Keep a visible labelled candidate if there is no fit; don't claim success.
 const v=clamp(e.v+(id==='SL'||id==='SR'||id.startsWith('SB')?.65:-1),.2,ctx.frame.length-.2);
 const p=fromLocal(s,{u:id==='C'?0:e.u+t.sign*.7,v,y});
 return {id,x:clamp(p.x,.20,s.W-.20),z:clamp(p.z,.20,s.L-.20),y,mount:id==='C'?'under-screen':'stand'};
}
function targetCeiling(s,ctx,ear,id,layout,placed){
 const t=cinemaChannelTarget(id,layout),e=toLocal(s,ear),g=cinemaChannelDimensions(id),front=placed.filter(p=>p.id==='L'||p.id==='R');
 const width=front.length===2?Math.abs(toLocal(s,front[0]).u-toLocal(s,front[1]).u):ctx.frame.width*.55;
 const offset=clamp(width/2,.36,ctx.frame.width/2-.20),choices=[];
 for(const factor of [1,.92,1.08,.82,1.18,.72,1.28,.6,1.4]){
  const u=e.u+t.sign*offset*factor;
  for(let angle=t.sagittal[0]-10;angle<=t.sagittal[1]+10;angle+=2){
   const yGuess=ctx.ceilingAt(ear.x)-g.h/2-.035,h=Math.max(.30,yGuess-ear.y);
   const v=e.v-h/Math.tan(radians(angle===90?89.99:angle));
   const p={id,mount:'ceiling',...fromLocal(s,{u,v,y:yGuess})};p.y=ctx.ceilingAt(p.x)-g.h/2-.035;
   if(!ctx.inside(p)||!clear(ctx,p,placed))continue;
   const a=cinemaChannelAngles(s,p,ear),score=rangeError(a.sagittal,t.sagittal)*8+Math.abs(a.sagittal-t.desired)*.13+Math.abs(offset*factor-offset)*3+Math.max(0,35-a.elevation)*4;
   choices.push({p,score});
  }
 }
 if(choices.length)return choices.sort((a,b)=>a.score-b.score)[0].p;
 const dy=Math.max(.35,s.H-.09-ear.y),p=fromLocal(s,{u:e.u+t.sign*offset,v:e.v-dy/Math.tan(radians(t.desired)),y:s.H-.095});
 p.x=clamp(p.x,.18,s.W-.18);p.z=clamp(p.z,.18,s.L-.18);p.y=ctx.ceilingAt(p.x)-.095;return {...p,id,mount:'ceiling'};
}
function subPositions(s,ctx,ear,count,placed){
 const out=[],sites=count===1?[[.25,.12]]:count===2?[[.27,.12],[.73,.12]]:count===3?[[.25,.12],[.75,.12],[.50,.88]]:[[.25,.12],[.75,.12],[.25,.88],[.75,.88]];
 for(let i=0;i<count;i++){
  const [u,v]=sites[i],want=fromLocal(s,{u:(u-.5)*ctx.frame.width,v:v*ctx.frame.length,y:.23});
  const candidates=[],step=Math.max(.14,Math.max(s.W,s.L)/55);
  for(let x=.32;x<=s.W-.32;x+=step)for(let z=.32;z<=s.L-.32;z+=step){
   const p={id:'SUB'+(i+1),x,y:.23,z,mount:'floor',gain:0,delay:0,phase:0};
   if(d3(p,ear)<.85||!clear(ctx,p,[...placed,...out]))continue;
   candidates.push({p,score:Math.hypot(p.x-want.x,p.z-want.z)+.1*ctx.wallDistance(p)});
  }
  out.push(candidates.length?candidates.sort((a,b)=>a.score-b.score)[0].p:{id:'SUB'+(i+1),x:clamp(want.x,.32,s.W-.32),z:clamp(want.z,.32,s.L-.32),y:.23,mount:'floor',gain:0,delay:0,phase:0});
 }
 return out;
}
export function cinemaLayoutIssues(s,raw,ctx=cinemaContext(s)){
 const listeners=raw.listeners?.length?raw.listeners:[s.ear],ear=listeners[0];ctx=withSeats(s,ctx,listeners);
 const all=[...raw.channels,...raw.subs],issues=all.flatMap(p=>calcIssues(s,ctx,p,ear,raw.layout,all.filter(x=>x.id!==p.id)));
 if(ctx.seatBoxes.some(b=>!ctx.boxInside(b)))issues.push({id:'P1',kind:'clearance',message:'Габариты места прослушивания могут пересечь стену.'});
 if(!ctx.inside(ear))issues.push({id:'P1',kind:'clearance',message:'Основное место прослушивания вне реального контура.'});
 for(const [a,b] of [['L','R'],['SL','SR'],['SBL','SBR'],['TFL','TFR'],['TML','TMR'],['TRL','TRR']]){
  const l=all.find(p=>p.id===a),r=all.find(p=>p.id===b);if(!l||!r)continue;
  const dl=d3(l,ear),dr=d3(r,ear);if(Math.abs(dl-dr)>.55&&Math.abs(dl-dr)/Math.max(dl,dr)>.18)issues.push({id:a+'/'+b,kind:'balance',message:'Пара существенно различается по расстояниям до места. Понадобится калибровка задержек и уровня.'});
 }
 if(ctx.contour?.stale)issues.push({id:'PLAN',kind:'plan',message:'Размеры реального плана и расчётной комнаты различаются; сначала обновите контур.'});
 if(ctx.contour?.complex)issues.push({id:'PLAN',kind:'plan',message:'Учтена форма контура для проверки точек; графики и сцена многоканальной системы остаются расчётом прямоугольной комнаты. Проверьте проект с инженером.'});
 if(listeners.length>1){
  for(const p of listeners.slice(1))if(!ctx.inside(p))issues.push({id:p.id,kind:'clearance',message:'Место за пределами контура.'});
  // True per-seat levels and multi-row height need directivity and calibration measurements.
 }
 return issues;
}
export function makeCinemaLayout(s,layout='5.1',count=1,{ear=s.ear,ctx=cinemaContext(s)}={}){
 const ids=cinemaLayouts[layout]||cinemaLayouts['5.1'];if(!cinemaLayouts[layout])layout='5.1';
 const e={id:'P1',x:clamp(ear.x,.35,s.W-.35),y:clamp(ear.y,.55,s.H-.30),z:clamp(ear.z,.35,s.L-.35)};
 ctx=withSeats(s,ctx,[e]);
 const channels=[];
 for(const id of ids){const p=id.startsWith('T')?targetCeiling(s,ctx,e,id,layout,channels):targetHorizontal(s,ctx,e,id,layout,channels);channels.push(p);}
 const subs=subPositions(s,ctx,e,layout==='2.0'?0:clamp(Math.round(num(count,1)),1,4),channels);
 return {version:2,layout,channels,subs,listeners:[e],crossover:80,frequency:80,activeListener:'P1',activeSource:'L'};
}
export function cinemaRecommendation(s,{tier='balanced',layout=null,subCount=null}={}){
 const ctx=cinemaContext(s),area=s.W*s.L,f=ctx.frame;
 // Planning heuristics—not minimum area or seat-distance requirements from Dolby.
 const preferred=layout?[layout]:tier==='budget'?['5.1','3.1','2.1']:tier==='premium'?['7.1.4','5.1.4','7.1','5.1.2','5.1','3.1']:area>=20&&s.H>=2.4?['5.1.4','5.1.2','5.1','3.1']:['5.1.2','5.1','3.1'];
 const maxSubs=subCount??(tier==='premium'&&area>=24?2:1),variants=[];
 const original=toLocal(s,s.ear);
 const ears=[fromLocal(s,{u:0,v:original.v,y:s.ear.y}),...[.47,.54,.60,.66].map(v=>fromLocal(s,{u:0,v:f.length*v,y:s.ear.y})),{...s.ear}].filter(e=>ctx.inside(e)&&ctx.wallDistance(e)>.40&&e.z>=.35&&e.z<=s.L-.35);
 for(const l of preferred){
  let best=null;
  for(const ear of ears){
   if(toLocal(s,ear).v<ctx.q.v+.8)continue;
   const raw=makeCinemaLayout(s,l,maxSubs,{ear,ctx}),issues=cinemaLayoutIssues(s,raw,ctx);
   const score=issues.reduce((n,x)=>n+(x.kind==='plan'?0:['clearance','screen','side'].includes(x.kind)?28:['height','distance'].includes(x.kind)?10:5),0)+.12*Math.hypot(toLocal(s,ear).u-original.u,toLocal(s,ear).v-original.v)+1.5*Math.abs(toLocal(s,ear).u);
   if(!best||score<best.score)best={raw,issues,score};
  }
  if(best){variants.push(best);if(!best.issues.some(x=>x.kind!=='plan'))break;}
 }
 if(!variants.length){const raw=makeCinemaLayout(s,preferred[0],maxSubs,{ctx});return {raw,issues:cinemaLayoutIssues(s,raw,ctx),score:Infinity};}
 return variants.reduce((a,b)=>b.score<a.score-1?b:a);
}
