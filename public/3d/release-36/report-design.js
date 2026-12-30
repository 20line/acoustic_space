import {officeActivity,officeTarget,officeFurnitureCount} from './office.js';
import {projectorFit,projectorMounts} from './projector.js';
import {normalizeSurroundPro} from './surround-pro.js';
import {cinemaLayoutIssues,cinemaChannelAngles,cinemaSources} from './cinema-engine-v36.js';
import {cinemaScreen} from './cinema-layout.js';
import {improvementSummary,smoothResponse} from './improvement-summary.js';
import {acousticRecommendations,practicalTarget} from './acoustic-recommendations.js';
import {furnitureLayout,furnitureBounds,FURNITURE_TYPES} from './furniture.js';
import {orientationLabel,orientationFrame,fromLocal} from './orientation.js';
/* A self-contained, vector-first report. The laboratory supplies only the state
   and an optional raster view; graph and plan data are generated from the same
   calculations as the live application, without mutating that state. */
import {screenGeometry} from './screen-geometry.js';
import * as M from './model.js';
import {getBudgetQuote} from './budget-pro.js';

const C={ink:[22,32,36],dark:[15,24,27],panel:[30,44,47],green:[188,243,107],forest:[24,97,76],
  teal:[23,127,116],soft:[232,246,225],paper:[248,250,247],white:[255,255,255],muted:[91,110,113],
  line:[214,225,222],orange:[167,86,35],sand:[253,242,220],gray:[122,143,145]};
const typeNames={hifi:'Комната Hi-Fi',studio:'Студия',cinema:'Кинозал',office:'Офис'};
const objectNames={Ls:'Левый монитор L',Rs:'Правый монитор R',ear:'Точка прослушивания',sub:'Сабвуфер'};
const finishNames={plaster:'штукатурка',concrete:'бетон',wood:'дерево',gypsum:'ГКЛ'};
const floors={laminate:'ламинат',carpet:'ковролин',tile:'плитка',wood:'дерево'};
const fmt=(v,d=1)=>Number.isFinite(v)?v.toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d}).replace(/[\u00a0\u202f]/g,' '):'—';
const money=v=>Number.isFinite(v)?fmt(v,0)+' ₽':'Уточняется';
const textClean=t=>String(t??'').replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim();
const dims=(d)=>d&&[d.w,d.h,d.d].every(Number.isFinite)?[d.w,d.h,d.d].map(x=>fmt(x*100,0)).join(' × '):'По проекту';
const target=s=>practicalTarget(s).goal;
const zoneNames={left:'слева',right:'справа',front:'фронт',rear:'тыл',ceiling:'потолок',corner:'угол',floor:'пол'};
const base64=bytes=>{
 if(typeof bytes==='string')return bytes;
 const ar=new Uint8Array(bytes.buffer||bytes,bytes.byteOffset||0,bytes.byteLength??undefined);let bin='';
 for(let i=0;i<ar.length;i+=8192)bin+=String.fromCharCode(...ar.subarray(i,i+8192));
 return btoa(bin);
};
async function fonts(doc,fontBytes,boldBytes){
 const fetchFont=async name=>{const res=await fetch(new URL('../vendor/'+name,import.meta.url));if(!res.ok)throw Error('Не загружен шрифт отчёта');return res.arrayBuffer();};
 const regular=fontBytes||await fetchFont('DejaVuSans.ttf');
 doc.addFileToVFS('DejaVuSans.ttf',base64(regular));doc.addFont('DejaVuSans.ttf','DejaVu','normal');
 let bold=boldBytes;
 if(!bold&&!fontBytes)try{bold=await fetchFont('DejaVuSans-Bold.ttf');}catch{}
 if(bold){doc.addFileToVFS('DejaVuSans-Bold.ttf',base64(bold));doc.addFont('DejaVuSans-Bold.ttf','DejaVu','bold');}
 doc.setFont('DejaVu','normal');return !!bold;
}
export function collectReportData(raw){
 const s=M.normalize(raw),layout=M.acousticLayout(s),est=M.estimate(s),rt=M.rt60(s),bare=M.rt60(s,true),
  geometry=s.type==='office'?null:M.stereoGeometry(s),schroeder=M.schroeder(s,rt),sbir=s.type==='office'?null:M.sbir(s,s.Ls),
  modeRows=s.type==='office'?[]:M.nearestModes(s),response=s.type==='office'?[]:M.curve(s,false,false),bareResponse=s.type==='office'?[]:M.curve(s,false,true);
 const cinema=s.type==='cinema'&&s.visualMode==='surround'&&s.surroundPro?normalizeSurroundPro(s):null;
 const improvement=s.type==='office'?null:improvementSummary(s,{before:bareResponse,after:response,rtBefore:bare,rtAfter:rt}),coordinates=s.type==='office'?furnitureLayout(s).placed.filter(p=>p.kind==='desk').map((p,i)=>({key:p.id,name:'Рабочий стол '+(i+1),x:p.x,z:p.z,y:p.h})):cinema?[...cinema.channels,...cinema.subs,...cinema.listeners].map(p=>({...p,key:p.id,name:p.id+({stand:' · стойка',wall:' · стена',ceiling:' · потолок','under-screen':' · под экраном',floor:' · пол'}[p.mount]||'')})):['Ls','Rs','ear',...(s.system==='2.1'?['sub']:[])].map(k=>({key:k,name:objectNames[k],...s[k]}));
 const installed=Object.fromEntries(Object.keys(s.qty).map(k=>[k,layout.placed.filter(p=>p.k===k).length]));
 // The same itemized quote feeds the on-screen estimate and the report.
 const quote=getBudgetQuote(s),lines=quote.lines.filter(l=>l.modeled).map(l=>({...l,k:l.id,q:l.qty,p:l.unitPrice,dim:l.dimensions,installed:layout.placed.filter(p=>l.itemIds.includes(p.id)).length,known:l.unitPrice!==null})),extras=quote.lines.filter(l=>!l.modeled).map(l=>({...l,known:l.unitPrice!==null})),expenses=Object.entries(quote.expenses).filter(([,v])=>v>0),missing=quote.missing.length,knownTotal=quote.knownTotal;
 const recommendations=acousticRecommendations(s),rtTarget=target(s),delta=geometry?geometry.l-geometry.r:0,diagnostics=[];
 if(s.type==='office')diagnostics.push(...recommendations.actions);
 else if(cinema){const issues=cinemaLayoutIssues(s,cinema);diagnostics.push({title:'Настроить многоканальную систему '+cinema.layout,detail:'График АЧХ ниже относится к исходному стерео, не сумме каналов. Проверьте угол, уровни, задержки и размещение сабвуферов в многоканальной системе. '+(issues.length?'Геометрия: '+issues.length+' замечаний, см. отдельный лист.':'Геометрические ориентиры соблюдены; нужна калибровка.'),warn:!!issues.length});}
 else if(Math.abs(delta)>.12||geometry.angle<50||geometry.angle>70||geometry.behind<.55){
   diagnostics.push({title:'Настроить стереобазу',detail:'Угол '+fmt(geometry.angle,0)+'°, разница L/R '+fmt(Math.abs(delta)*100,0)+' см. Проверьте симметрию, расстояние и положение кресла; сравните варианты реальными измерениями.',warn:true});
 }else diagnostics.push({title:'Сохранить симметрию стереопары',detail:'Угол '+fmt(geometry.angle,0)+'°, разница L/R '+fmt(Math.abs(delta)*100,0)+' см — геометрия близка к исходному ориентиру. Уточните положение на слух и замерами.'});
 if(rt[2]>rtTarget+.15)diagnostics.push({title:'Сократить реверберацию',detail:'RT60 в полосе 500 Гц: '+fmt(rt[2],2)+' с при ориентире '+fmt(rtTarget,2)+' с. Проверьте площадь поглощения стен и потолка.',warn:true});
 else if(rt[2]<Math.max(.15,rtTarget-.15))diagnostics.push({title:'Проверить риск избыточного поглощения',detail:'RT60 в полосе 500 Гц: '+fmt(rt[2],2)+' с. Сравните с назначением помещения и измеренным временем затухания.',warn:true});
 else diagnostics.push({title:'Проверить рассчитанный RT60',detail:'500 Гц: '+fmt(rt[2],2)+' с, ориентир '+fmt(rtTarget,2)+' с. Подтвердите результат после монтажа.'});
 if(s.type!=='office'&&!cinema)diagnostics.push({title:'Контролировать ранние отражения и низкие частоты',detail:'Начните с симметричных зон первых отражений и углов. Фронтальный SBIR L около '+fmt(sbir.frontExact??sbir.front,0)+' Гц. Сравните расстояния АС до стен и проверьте бас измерениями REW.'});
 if(s.system==='2.1'&&!cinema)diagnostics.push({title:'Настроить согласование с сабвуфером',detail:'Текущая частота раздела '+s.xo+' Гц, полярность '+s.phase+'°. Проверьте положение, задержку и уровень сабвуфера, затем измерьте суммарную АЧХ.'});
 if(layout.unplaced.length)diagnostics.push({title:'Уточнить неразмещённые позиции',detail:'В смете есть '+layout.unplaced.length+' изделий без места в текущем плане. Они не входят в расчёт поглощения; скорректируйте план до производства.',warn:true});
 if(missing)diagnostics.push({title:'Уточнить коммерческую часть',detail:'Цены '+missing+' групп не указаны. Известная сумма не является окончательной стоимостью заказа.',warn:true});
 return {s,cinema,recommendations,improvement,referenceSubtotal:quote.referenceSubtotal||0,layout,est,rt,bare,geometry,schroeder,sbir,modeRows,response,bareResponse,coordinates,installed,lines,extras,expenses,knownTotal,missing,rtTarget,diagnostics};
}

export async function createAcousticReport({state,image=null,jsPDF=globalThis.jspdf?.jsPDF,fontBytes=null,boldBytes=null,date=new Date()}={}){
 if(typeof jsPDF!=='function')throw Error('Библиотека PDF недоступна');
 const d=collectReportData(state),s=d.s,doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
 const bold=await fonts(doc,fontBytes,boldBytes);
 const pageW=210,pageH=297,MARGIN=14,CONTENT=182,stop=277;
 const dateLabel=(date instanceof Date?date:new Date(date)).toLocaleDateString('ru-RU');
 const T=(value,x,y,{size=10,col=C.ink,weight='normal',align='left',maxWidth}={})=>{
   doc.setFont('DejaVu',weight==='bold'&&bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...col);
   doc.text(String(value??''),x,y,{align,...(maxWidth?{maxWidth}:{})});
 };
 const wrap=(value,x,y,w,{size=10,col=C.ink,weight='normal',leading=size*.43}={})=>{
   doc.setFont('DejaVu',weight==='bold'&&bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...col);
   const lines=doc.splitTextToSize(textClean(value),w);
   for(let i=0;i<lines.length;i++)doc.text(lines[i],x,y+i*leading);
   return y+Math.max(1,lines.length)*leading;
 };
 const shape=(x,y,w,h,fill,round=2,stroke=null)=>{
   if(fill)doc.setFillColor(...fill);if(stroke){doc.setDrawColor(...stroke);doc.setLineWidth(.25);}
   doc.roundedRect(x,y,w,h,round,round,stroke?(fill?'FD':'S'):'F');
 };
 const line=(x,y,x2,y2,col=C.line,width=.25)=>{doc.setDrawColor(...col);doc.setLineWidth(width);doc.line(x,y,x2,y2);};
 const circle=(x,y,r,fill,stroke=null)=>{doc.setFillColor(...fill);if(stroke){doc.setDrawColor(...stroke);doc.setLineWidth(.3);}doc.circle(x,y,r,stroke?'FD':'F');};
 const badge=(msg,x,y,w,col=C.soft,ink=C.forest)=>{shape(x,y,w,8,col,2);T(msg,x+w/2,y+5.4,{size:8,col:ink,weight:'bold',align:'center'});};
 const section=(title,sub,y)=>{T(title,MARGIN,y,{size:15,weight:'bold'});if(sub)return wrap(sub,MARGIN,y+5.7,CONTENT,{size:8.6,col:C.muted})+1;return y+5;};
 const ruleHead=(n,kicker,title)=>{
   doc.setFillColor(...C.dark);doc.rect(0,0,pageW,39,'F');doc.setFillColor(...C.green);doc.rect(0,0,4,39,'F');
   T('ACOUSTIC SPACE',MARGIN,11,{size:11,col:C.green,weight:'bold'});
   T(kicker.toUpperCase(),pageW-MARGIN,11,{size:8,col:[174,199,192],align:'right'});
   T(title,MARGIN,27,{size:20,col:C.white,weight:'bold'});
   T(dateLabel,pageW-MARGIN,35,{size:8,col:[174,199,192],align:'right'});
   return 49;
 };
 const newPage=(k,t)=>{doc.addPage();return ruleHead(0,k,t);};
 const footer=(n,total)=>{
   line(MARGIN,282,pageW-MARGIN,282,C.line,.3);
   T('ACOUSTIC SPACE  /  ENGINEERING LAB',MARGIN,288,{size:8,col:C.forest,weight:'bold'});
   T('Расчётная модель  •  '+dateLabel,107,288,{size:7,col:C.muted,align:'center'});
   T(n+' / '+total,pageW-MARGIN,288,{size:8,col:C.muted,align:'right'});
 };
 const metric=(x,y,w,h,label,value,sub)=>{
   shape(x,y,w,h,C.paper,3,C.line);
   T(label,x+5,y+7,{size:8,col:C.muted,weight:'bold'});
   T(value,x+5,y+17,{size:19,col:C.forest,weight:'bold',maxWidth:w-9});
   if(sub)T(sub,x+5,y+24,{size:7.8,col:C.muted,maxWidth:w-9});
 };
 const chartLegend=(x,y,series)=>{
   let cur=x;for(const [label,col] of series){line(cur,y-1.1,cur+7,y-1.1,col,.8);T(label,cur+9,y,{size:8,col:C.muted});doc.setFontSize(8);cur+=doc.getTextWidth(label)+17;}
 };
 const chart=(series,config)=>{
   const {y,h=54,minF,maxF,minV,maxV,xt,yt,axisLabel}=config,x=MARGIN+10,w=CONTENT-14,b=y+h;
   shape(MARGIN,y-6,CONTENT,h+15,C.paper,2,C.line);
   const X=f=>x+Math.log(f/minF)/Math.log(maxF/minF)*w,Y=v=>y+(maxV-v)/(maxV-minV)*h;
   for(const v of yt){const yy=Y(v);line(x,yy,x+w,yy,v===0?C.gray:C.line,v===0?.34:.22);T(fmt(v,config.prec??0),x-2,yy+1.2,{size:7,col:C.muted,align:'right'});}
   for(const f of xt){const xx=X(f);line(xx,y,xx,b,C.line,.22);T(f>=1000?fmt(f/1000,0)+'к':String(f),xx,b+5,{size:7,col:C.muted,align:'center'});}
   T(axisLabel,MARGIN+3,y-2,{size:7,col:C.muted});
   for(const sr of series){const arr=sr.data.filter(p=>Number.isFinite(p.f)&&p.f>=minF&&p.f<=maxF&&Number.isFinite(p.db));for(let i=1;i<arr.length;i++){
     line(X(arr[i-1].f),Y(M.clamp(arr[i-1].db,minV,maxV)),X(arr[i].f),Y(M.clamp(arr[i].db,minV,maxV)),sr.col,sr.width??.45);
   }}
   return b+12;
 };
 const table=(headers,rows,opts={})=>{
   let y=opts.y??60,widths=opts.widths,style=opts.style??'normal';
   const header=()=>{
     shape(MARGIN,y,CONTENT,9,C.panel,1.3);
     let x=MARGIN;
     headers.forEach((v,i)=>{T(v,x+2,y+5.7,{size:7.8,col:C.white,weight:'bold',maxWidth:widths[i]-4});x+=widths[i];});y+=9;
   };
   if(y+18>stop)y=newPage(opts.kicker||'Спецификация',opts.contTitle||'Продолжение');
   header();
   rows.forEach((row,i)=>{
     doc.setFont('DejaVu','normal');doc.setFontSize(8.7);
     const cells=row.map((v,j)=>doc.splitTextToSize(textClean(v),widths[j]-4));
     const h=Math.max(9,Math.max(...cells.map(a=>a.length))*3.8+3);
     if(y+h>stop){y=newPage(opts.kicker||'Спецификация',opts.contTitle||'Продолжение');header();}
     shape(MARGIN,y,CONTENT,h,i%2?C.white:C.paper,0);
     let x=MARGIN;
     cells.forEach((ar,j)=>{ar.forEach((a,k)=>T(a,x+2,y+5.2+k*3.8,{size:8.7,col:j===0?C.ink:(a==='Уточняется'?C.orange:C.muted),weight:j===0?'bold':'normal'}));x+=widths[j];});
     line(MARGIN,y+h,pageW-MARGIN,y+h,C.line,.19);y+=h;
   });return y;
 };

 // 01 / Cover — tailored visual, key values, transparent calculation status.
 doc.setFillColor(...C.dark);doc.rect(0,0,pageW,116,'F');doc.setFillColor(...C.green);doc.rect(0,0,4,116,'F');
 T('ACOUSTIC SPACE',MARGIN,15,{size:15,col:C.green,weight:'bold'});
 T('ENGINEERING  LAB  /  DESIGN',pageW-MARGIN,15,{size:8,col:[174,199,192],align:'right'});
 line(MARGIN,22,pageW-MARGIN,22,[64,91,88],.3);
 badge('ПРЕДВАРИТЕЛЬНЫЙ РАСЧЁТ',MARGIN,28,69,[46,66,61],C.green);
 T('Паспорт',MARGIN,51,{size:34,col:C.white,weight:'bold'});
 T('акустического проекта',MARGIN,66,{size:23,col:C.white,weight:'bold'});
 const titleBottom=wrap(s.name,MARGIN,78,174,{size:12,col:[185,207,200],leading:5});
 T(typeNames[s.type]+'  /  '+(s.type==='office'?officeActivity(s).name:d.cinema?d.cinema.layout:s.system),MARGIN,Math.min(96,titleBottom+5),{size:10,col:C.green,weight:'bold'});
 T(dateLabel,pageW-MARGIN,Math.min(96,titleBottom+5),{size:9,col:[174,199,192],align:'right'});
 shape(MARGIN,105,CONTENT,96,C.panel,3);
 let hasImage=false;
 if(image){try{
    const p=doc.getImageProperties(image),aspect=p.width/p.height;
    if(Number.isFinite(aspect)&&aspect>0){let w=CONTENT-6,h=w/aspect;if(h>90){h=90;w=h*aspect;}doc.addImage(image,p.fileType==='JPEG'?'JPEG':'PNG',MARGIN+(CONTENT-w)/2,105+(96-h)/2,w,h,undefined,'FAST');hasImage=true;}
 }catch{}}
 if(!hasImage){T('ACOUSTIC SPACE  /  3D',105,147,{size:18,col:C.green,weight:'bold',align:'center'});T('Визуализация недоступна — см. план на следующей странице',105,158,{size:9,col:C.white,align:'center'});}
 T('01  ·  Визуализация выбранной конфигурации',MARGIN,207,{size:8,col:C.muted});
 const gap=4,w=(CONTENT-gap*2)/3;
 metric(MARGIN,212,w,29,'ПЛОЩАДЬ',fmt(s.L*s.W,1)+' м²',fmt(s.L,2)+' × '+fmt(s.W,2)+' м');
 metric(MARGIN+w+gap,212,w,29,'ОБЪЁМ',fmt(M.volume(s),1)+' м³','Высота '+fmt(s.H,2)+' м');
 metric(MARGIN+2*(w+gap),212,w,29,'RT60 / 500 Гц',fmt(d.rt[2],2)+' с','Без изделий '+fmt(d.bare[2],2)+' с');
 shape(MARGIN,248,CONTENT,24,C.soft,3);
 T('Инженерный отчёт, а не протокол измерений',MARGIN+5,255,{size:10,col:C.forest,weight:'bold'});
 wrap('Погрешность может быть существенной, особенно на басе. Перед закупкой и монтажом обязательна платная консультация специалиста; ориентир в Москве 15–20 тыс. ₽, точная стоимость согласуется.',MARGIN+5,261,CONTENT-10,{size:8.2,col:C.forest,leading:3.4});

 // 02 / Geometry and mounting schematic. Top view from actual mounted objects.
 let y=newPage('02  /  План и геометрия','Схема расстановки');
 const planX=14,planY=51,planW=111,planH=105,scale=Math.min((planW-14)/s.W,(planH-15)/s.L),
   ox=planX+(planW-s.W*scale)/2,oz=planY+(planH-s.L*scale)/2,
   px=x=>ox+x*scale,pz=z=>oz+z*scale;
 shape(planX,planY,planW,planH,C.paper,3,C.line);
 doc.setFillColor(...C.white);doc.setDrawColor(...C.ink);doc.setLineWidth(.5);doc.rect(ox,oz,s.W*scale,s.L*scale,'FD');
 doc.setDrawColor(...C.line);doc.setLineWidth(.15);
 for(let i=1;i<s.W;i++)line(px(i),oz,px(i),pz(s.L),C.line,.14);
 for(let i=1;i<s.L;i++)line(ox,pz(i),px(s.W),pz(i),C.line,.14);
 T(orientationFrame(s).id==='front'?'ФРОНТ':'ИСХОДНАЯ СТЕНА',ox+s.W*scale/2,oz-2,{size:7,col:C.muted,weight:'bold',align:'center'});
 const pcolors={wall:C.teal,ceiling:[180,212,177],bass:C.orange,mobile:[105,130,165],diffuser:[155,114,64]};
 function footprint(p){
   const o=M.mountedDim(s,p.k,p.id),col=p.k==='tube'||p.k==='tubeMembrane'||p.k==='trap'?pcolors.bass:p.k==='diffuser'?pcolors.diffuser:p.zone==='floor'?pcolors.mobile:p.zone==='ceiling'?pcolors.ceiling:pcolors.wall;
   if(p.zone==='corner'){
     const sx=p.sx??(p.x<s.W/2?1:-1),sz=p.sz??(p.z<s.L/2?1:-1),ww=o.w*scale,dd=(M.isTube(p.k)?o.w:o.d)*scale;
     if(M.isTube(p.k)){circle(px(p.x)+sx*ww/2,pz(p.z)+sz*dd/2,ww/2,col);}
     else {doc.setFillColor(...col);doc.triangle(px(p.x),pz(p.z),px(p.x)+sx*ww,pz(p.z),px(p.x),pz(p.z)+sz*dd,'F');}
   }else if(M.isTube(p.k)&&p.zone==='floor'){circle(px(p.x),pz(p.z),o.w*scale/2,col);}
   else if(p.k==='screen'){const g=screenGeometry(o,s.screenSections),co=Math.cos(p.rot||0),si=Math.sin(p.rot||0);for(const leaf of g.leaves){const cx=p.x+co*leaf.x+si*leaf.z,cz=p.z-si*leaf.x+co*leaf.z,a=(p.rot||0)+leaf.yaw;line(px(cx-Math.cos(a)*o.w/2),pz(cz+Math.sin(a)*o.w/2),px(cx+Math.cos(a)*o.w/2),pz(cz-Math.sin(a)*o.w/2),col,Math.max(.7,o.d*scale));}}
   else{
     let w=o.w,dep=p.zone==='ceiling'?o.h:o.d;
     if(p.zone==='left'||p.zone==='right'||(p.zone==='floor'&&Math.abs(Math.sin(p.rot||0))>.5))[w,dep]=[dep,w];
     doc.setFillColor(...col);doc.rect(px(p.x-w/2),pz(p.z-dep/2),w*scale,Math.max(.7,dep*scale),'F');
   }
 }
 // Ceiling layer beneath floor objects for a readable overhead schematic.
 for(const p of d.layout.placed.filter(p=>p.zone==='ceiling'))footprint(p);
 for(const p of d.layout.placed.filter(p=>p.zone!=='ceiling'))footprint(p);
 for(const p of furnitureLayout(s).placed){const a=furnitureBounds(p),c=[201,190,170];shape(px(a.x-a.w/2),pz(a.z-a.d/2),a.w*scale,a.d*scale,c,.65,[161,150,129]);if(a.w*scale>12&&a.d*scale>8)T(FURNITURE_TYPES[p.kind].name.slice(0,12),px(a.x),pz(a.z)+1,{size:5.7,col:C.ink,align:'center',maxWidth:a.w*scale-1});}
 doc.setLineDashPattern([1.2,1.3],0);
 if(d.cinema){const a=d.cinema.listeners[0];for(const k of d.cinema.channels)line(px(k.x),pz(k.z),px(a.x),pz(a.z),k.id.startsWith('T')?C.teal:C.forest,.27);}
 else if(s.type!=='office')for(const k of ['Ls','Rs'])line(px(s[k].x),pz(s[k].z),px(s.ear.x),pz(s.ear.z),C.forest,.35);
 if(s.system==='2.1'&&!d.cinema)line(px(s.sub.x),pz(s.sub.z),px(s.ear.x),pz(s.ear.z),C.gray,.25);
 doc.setLineDashPattern([],0);
 if(s.type==='cinema'){const q=cinemaScreen(s),a=fromLocal(s,{u:-q.w/2,v:q.v,y:q.y}),b=fromLocal(s,{u:q.w/2,v:q.v,y:q.y});line(px(a.x),pz(a.z),px(b.x),pz(b.z),C.ink,1.3);}
 for(const o of (s.type==='office'?[]:d.coordinates)){
   const person=d.cinema?o.key.startsWith('P'):o.key==='ear',r=person?3.0:2.6,k=d.cinema?o.key:o.key==='ear'?'P':o.key==='Ls'?'L':o.key==='Rs'?'R':'S',col=person?C.green:d.cinema&&o.key.startsWith('T')?C.teal:C.panel;
   circle(px(o.x),pz(o.z),r,col,C.ink);
   T(k,px(o.x),pz(o.z)+1.2,{size:d.cinema&&k.length>2?4.7:7,col:person?C.ink:C.white,align:'center',weight:'bold'});
 }
 if(s.type==='cinema'&&s.projector?.enabled){const p=s.projector,fit=projectorFit(s,p);circle(px(p.x),pz(p.z),2.6,C.orange,C.ink);T('PR',px(p.x),pz(p.z)+1,{size:5.7,col:C.white,align:'center',weight:'bold'});if(fit.centre)line(px(p.x),pz(p.z),px(fit.centre.x),pz(fit.centre.z),C.orange,.3);}
 let x=131;
 T('УСЛОВНЫЕ ОБОЗНАЧЕНИЯ',x,57,{size:8,col:C.muted,weight:'bold'});
 const marks=s.type==='office'?[]:d.cinema?[['L/R/C','Фронт'],['SL/SR','Боковые'],['T…','Потолок'],['P','Места'],['SUB','Сабвуфер']]:[['L / R','Мониторы'],['P','Слушатель'],...(s.system==='2.1'?[['S','Сабвуфер']]:[])];
 let my=65;for(const [k,v] of marks){shape(x,my-4,9,6,C.panel,1);T(k,x+4.5,my+.1,{size:7,col:C.white,align:'center'});T(v,x+12,my,{size:8.2});my+=8;}
 const legendItems=[['Панели',pcolors.wall],['Потолок',pcolors.ceiling],['Бас-ловушки',pcolors.bass],['Диффузоры',pcolors.diffuser],['Напольные изделия',pcolors.mobile],...(s.furniture?.length?[['Мебель',[201,190,170]]]:[])];
 for(const [a,c] of legendItems){shape(x,my-4,5,5,c,0);T(a,x+8,my,{size:8.2});my+=7;}
 line(x,my+1,pageW-MARGIN,my+1);
 if(s.type==='office'){T('РАБОЧИЕ МЕСТА',x,my+8,{size:8,col:C.muted,weight:'bold'});T(String(officeFurnitureCount(furnitureLayout(s).placed)),x,my+20,{size:20,col:C.forest,weight:'bold'});T('Столы в модели',x,my+26,{size:8.4,col:C.muted,maxWidth:65});}else if(d.cinema){T('КИНОТЕАТР',x,my+8,{size:8,col:C.muted,weight:'bold'});T(d.cinema.layout,x,my+20,{size:16,col:C.forest,weight:'bold'});T('Каналы и места',x,my+26,{size:8.4,col:C.muted,maxWidth:65});}else{T('СТЕРЕОГЕОМЕТРИЯ',x,my+8,{size:8,col:C.muted,weight:'bold'});T(fmt(d.geometry.angle,0)+'°',x,my+20,{size:20,col:C.forest,weight:'bold'});T('Разница L/R '+fmt(Math.abs(d.geometry.l-d.geometry.r)*100,0)+' см',x,my+26,{size:8.4,col:C.muted,maxWidth:65});}
 T((s.type==='office'?'Офис':'Ориентация: '+orientationLabel(s))+' · схематический вид, не монтажный чертёж',MARGIN,162,{size:7.7,col:C.muted});
 y=section(s.type==='office'?'Координаты рабочих столов':'Координаты контрольных позиций',s.type==='office'?'Отсчёт X/Z от физических исходных стен; высота столешницы.':'Отсчёт X/Z от физических исходных стен; высота акустической оси над полом.',174);
 y=table(['Объект','Слева, м','От баз. стены, м','Высота, м'],[...d.coordinates,...(s.type==='cinema'&&s.projector?.enabled?[{...s.projector,name:'Проектор (линза)'}]:[])].map(o=>[o.name,fmt(o.x,2),fmt(o.z,2),fmt(o.y,2)]),{y:y+1,widths:[74,36,36,36],kicker:'02 / План',contTitle:'Координаты (продолжение)'});
 y+=9;
 if(y+25>stop)y=newPage('02 / План','Конструкция и отделка');
 T('Конструкция и отделка',MARGIN,y,{size:11,weight:'bold'});y+=6;
 const pj=s.type==='cinema'&&s.projector?.enabled?s.projector:null;
 const wall=s.wall==='gypsum'?'гипсокартон':'кирпич / бетон';
 wrap('Стены: '+wall+', отделка — '+(finishNames[s.finish]||s.finish)+'. Пол — '+(floors[s.floor]||s.floor)+'. '+(s.soft?'Мягкие элементы включены.':'Ковёр и шторы не учтены.')+(pj?' Проектор: '+(projectorMounts[pj.mount]?.label||'Потолок')+'; наклон '+fmt(pj.pitch,0)+'°, поворот '+fmt(pj.yaw,0)+'°, throw ratio '+fmt(pj.throwRatio,2)+'. Параметры оптики уточнить.':'')+' Температура воздуха '+fmt(s.temp,0)+' °C. '+(s.speakerModel?'АС: '+s.speakerModel+'. ':'')+(s.system==='2.1'&&!d.cinema?'Раздел '+s.xo+' Гц; полярность '+s.phase+'°.':''),MARGIN,y,CONTENT,{size:9,col:C.muted});

 // 03 / Acoustics — vector charts and compact per-octave numbers.
 y=newPage('03  /  Акустический анализ','Прогноз до и после');
 if(s.type==='office'){const t=officeTarget(s),r=(d.rt[2]+d.rt[3])/2,b=(d.bare[2]+d.bare[3])/2;T('Речевое затухание · 500–1000 Гц',MARGIN,52,{size:13,weight:'bold'});metric(MARGIN,62,CONTENT/2-2,28,'БЕЗ ИЗДЕЛИЙ',fmt(b,2)+' с','Реверберация Эйринга');metric(MARGIN+CONTENT/2+2,62,CONTENT/2-2,28,'ТЕКУЩАЯ МОДЕЛЬ',fmt(r,2)+' с','Ориентир '+fmt(t.low,2)+'–'+fmt(t.high,2)+' с');wrap(t.detail+' Не прогнозируем конфиденциальность речи, пространственное затухание и фоновый шум. Они требуют измерения.',MARGIN,101,CONTENT,{size:9,col:C.muted,leading:4});}else{T(d.cinema?'АЧХ исходного стерео · 20–250 Гц':'АЧХ в точке прослушивания · 20–250 Гц',MARGIN,52,{size:13,weight:'bold'});
 chartLegend(MARGIN,59,[['Без изделий',C.gray],['Текущая модель',C.teal]]);
 chart([{data:smoothResponse(d.bareResponse,6),col:C.gray,width:.45},{data:smoothResponse(d.response,6),col:C.teal,width:.67}],
   {y:67,h:49,minF:20,maxF:250,minV:-36,maxV:36,xt:[20,30,40,60,80,100,150,200,250],yt:[-30,-15,0,15,30],axisLabel:'дБ'});
 wrap('Общая опора 0 дБ, сглаживание 1/6 октавы. Не абсолютный SPL. '+(d.improvement.bass?'Пик '+fmt(d.improvement.bass.peak.beforeHz,0)+' Гц: '+fmt(d.improvement.bass.peak.beforeDb,1)+' → '+fmt(d.improvement.bass.peak.afterAtBeforeHzDb,1)+' дБ; провал '+fmt(d.improvement.bass.null.beforeHz,0)+' Гц: '+fmt(d.improvement.bass.null.beforeDb,1)+' → '+fmt(d.improvement.bass.null.afterAtBeforeHzDb,1)+' дБ.':'')+' Результат требует замеров.',MARGIN,130,CONTENT,{size:8,col:C.muted,leading:3.3});}
 T('RT60 по октавным полосам · секунды',MARGIN,145,{size:13,weight:'bold'});
 chartLegend(MARGIN,152,[['Без изделий',C.gray],['С изделиями',C.teal],['Ориентир*',C.orange]]);
 const max=Math.max(...d.rt,...d.bare,d.rtTarget),step=max<=1.5?.25:max<=3?.5:max<=6?1:2,top=Math.ceil(max/step)*step,rtPts=arr=>M.oct.map((f,i)=>({f,db:arr[i]}));
 chart([{data:rtPts(d.bare),col:C.gray,width:.35},{data:rtPts(d.rt),col:C.teal,width:.6},{data:s.type==='office'?[{f:500,db:d.rtTarget},{f:1000,db:d.rtTarget}]:rtPts(M.oct.map(()=>d.rtTarget)),col:C.orange,width:.35}],
  {y:160,h:47,minF:125,maxF:4000,minV:0,maxV:top,xt:M.oct,yt:Array.from({length:Math.min(6,Math.ceil(top/step)+1)},(_,i)=>Math.round(i*top/(Math.min(6,Math.ceil(top/step)+1)-1)*100)/100),axisLabel:'с',prec:1});
 y=table(['Полоса, Гц',...M.oct.map(String)],
   [['До',...d.bare.map(v=>fmt(v,2))],['После',...d.rt.map(v=>fmt(v,2))]],
   {y:219,widths:[38,24,24,24,24,24,24],kicker:'03 / Анализ',contTitle:'Время реверберации'});
 shape(MARGIN,251,CONTENT,23,C.soft,3);
 T(s.type==='office'?'Прогноз, не оценка приватности':'Шрёдер ≈ '+fmt(d.schroeder,0)+' Гц',MARGIN+5,259,{size:11,col:C.forest,weight:'bold'});
 wrap(s.type==='office'?'RT не заменяет пространственные измерения речи по ISO 3382-3. Проверьте шум, речь и рабочие зоны после монтажа.':'Оценка затухания ниже 125 Гц: 31,5 Гц '+fmt(M.decayEstimate(s,31.5),2)+' с; 63 Гц '+fmt(M.decayEstimate(s,63),2)+' с. Ниже Шрёдера диффузный расчёт ограничен; см. моды.',MARGIN+5,265,CONTENT-10,{size:8.1,col:C.forest});

 // 04 / Resonant frequencies and project-specific recommendations.
 y=newPage('04  /  Инженерные выводы',s.type==='office'?'Приоритеты офиса':'Моды и приоритеты');
 if(s.type!=='office'){T('Первые осевые моды помещения',MARGIN,52,{size:13,weight:'bold'});
 T('Индексы X/Y/Z · оценка затухания моды без изделий → с изделиями.',MARGIN,58,{size:8.4,col:C.muted});
 const first=d.modeRows.slice(0,9),cells=3,cellW=(CONTENT-8)/3;
 first.forEach((m,i)=>{
   const x=MARGIN+(i%cells)*(cellW+4),z=63+Math.floor(i/cells)*19;
   shape(x,z,cellW,16,C.paper,2,C.line);
   T(fmt(m.f,1)+' Гц',x+4,z+8,{size:12,col:C.forest,weight:'bold'});
   T(m.x+'/'+m.y+'/'+m.z+' · '+fmt(M.modalDecay(s,m,true),1)+' → '+fmt(M.modalDecay(s,m),1)+' с',x+4,z+13,{size:7.1,col:C.muted});
 });}
 y=s.type==='office'?52:126;T('Рекомендации к следующему шагу',MARGIN,y,{size:14,weight:'bold'});y+=7;
 for(const entry of d.diagnostics){
   doc.setFont('DejaVu','normal');doc.setFontSize(9);
   const n=doc.splitTextToSize(textClean(entry.detail),CONTENT-13).length;
   const h=Math.max(19,11+n*3.9);
   if(y+h>stop){y=newPage('04  /  Инженерные выводы','Рекомендации (продолжение)');}
   shape(MARGIN,y,CONTENT,h,entry.warn?C.sand:C.paper,2);
   doc.setFillColor(...(entry.warn?C.orange:C.teal));doc.rect(MARGIN,y+3,1.4,h-6,'F');
   T(entry.title,MARGIN+6,y+6.6,{size:10.1,col:entry.warn?C.orange:C.forest,weight:'bold'});
   wrap(entry.detail,MARGIN+6,y+11.5,CONTENT-12,{size:9,col:C.ink,leading:3.9});
   y+=h+3;
 }
 if(y+22<=stop){shape(MARGIN,y,CONTENT,22,C.panel,3);T('Ограничения модели',MARGIN+5,y+7,{size:10,col:C.green,weight:'bold'});
 wrap('Прямоугольная комната, оценочные коэффициенты материалов. Расчёт не заменяет измерения REW, проект креплений или обследование основания.',MARGIN+5,y+13,CONTENT-10,{size:8.4,col:C.white});}

 if(d.cinema){
   y=newPage('Кинотеатр / Каналы','Система '+d.cinema.layout);
   const p=d.cinema,ear=p.listeners[0],angles=p.channels.map(c=>({id:c.id,...cinemaChannelAngles(s,c,ear),mount:c.mount}));
   y=wrap('Система прослушивания '+p.layout+' · '+p.channels.length+' основных и потолочных каналов, '+p.subs.length+' сабвуфера, '+p.listeners.length+' мест. Координаты — на плане. Суммарная многоканальная АЧХ не рассчитана; требуется замер. Углы от основного места P1. Высотные каналы проверены в продольной плоскости.',MARGIN,y,CONTENT,{size:9,col:C.muted})+7;
   y=table(['Канал','Азимут','Возвышение','Угол Atmos*','Дистанция, м'],angles.map(a=>[a.id,fmt(a.azimuth,0)+'°',fmt(a.elevation,0)+'°',a.id.startsWith('T')?fmt(a.sagittal,0)+'°':'—',fmt(a.distance,2)]),{y,widths:[28,33,38,38,45],kicker:'Кинотеатр / Каналы',contTitle:'Каналы (продолжение)'});
   y+=6;const issues=cinemaLayoutIssues(s,p);
   if(y+18>stop)y=newPage('Кинотеатр / Контроль','Проверка размещения');
   T('Проверка геометрии',MARGIN,y,{size:11,weight:'bold'});y+=6;
   if(!issues.length)y=wrap('Ориентиры соблюдены. Это не сертификат Dolby; окончательное решение принимается после проверки технических характеристик и замеров.',MARGIN,y,CONTENT,{size:8.9,col:C.forest});
   else for(const issue of issues){if(y+16>stop)y=newPage('Кинотеатр / Контроль','Проверка размещения');y=wrap(issue.id+' · '+issue.message,MARGIN,y,CONTENT,{size:8.4,col:C.orange,leading:3.7})+4;}
   if(y+22>stop)y=newPage('Кинотеатр / Литература','Основания проекта');
   T('Dolby Home Theater Installation Guidelines (2018), стр. 26–36',MARGIN,y+5,{size:8.4,col:C.forest,weight:'bold'});doc.link?.(MARGIN,y+1,CONTENT,6,{url:cinemaSources.dolby});y+=11;
   wrap('* Продольный угол возвышения. Габариты корпусов условные; проверка и крепление согласуются с инженером. AVR должен поддерживать выбранное количество каналов.',MARGIN,y,CONTENT,{size:8.2,col:C.muted});
 }
 // V21 / Coverage, early reflections and traceable engineering references.
 y=newPage('05 / Контроль отражений','Эхо и методика');
 const rec=d.recommendations;
 y=wrap('Оценка среднего затухания: '+fmt(rec.target.midActual,2)+' с при ориентире '+fmt(rec.target.low,2)+'–'+fmt(rec.target.high,2)+' с. '+(s.type==='office'?'Нужны пространственные измерения речи по ISO 3382-3.':'Сильные ранние пути: '+rec.early.atRisk+' из '+rec.early.total+'. Отдельная проверка звона обязательна.'),MARGIN,y,CONTENT,{size:9.2,col:C.ink,weight:'bold'})+4;
 for(const p of rec.flutter.pairs){
   doc.setFont('DejaVu','normal');doc.setFontSize(7);const h=Math.max(22,18+3*doc.splitTextToSize(textClean(p.advice),CONTENT-8).length);if(y+h>stop)y=newPage('05 / Контроль отражений','Эхо (продолжение)');shape(MARGIN,y,CONTENT,h,p.risk==='high'?C.sand:C.paper,2);T(p.name,MARGIN+4,y+6,{size:9.2,weight:'bold',col:p.risk==='high'?C.orange:C.forest});T('Открытая проекция: '+fmt(p.uncoveredFraction*100,0)+'% · '+fmt(p.uncoveredM2,1)+' м² · '+fmt(p.periodMs,1)+' мс',MARGIN+4,y+12,{size:8.6,col:C.muted});wrap(p.advice,MARGIN+4,y+17,CONTENT-8,{size:7,col:C.ink,leading:3});y+=h+3;
 }
 y=section('Литература и ограничения','Число изделий не является требованием этих документов.',y+3);
 for(const x of rec.sources){if(y+19>stop)y=newPage('05 / Контроль отражений','Литература (продолжение)');T(x.title,MARGIN,y,{size:8.7,col:C.forest,weight:'bold'});if(typeof doc.link==='function')doc.link(MARGIN,y-3,CONTENT,4,{url:x.url});y=wrap(x.detail,MARGIN,y+5,CONTENT,{size:7.6,col:C.muted,leading:3.3})+4;}
 if(y+12<=stop)wrap(s.type==='office'?'ISO 22955 и ISO 3382-3 не предусматривают соответствие стандартам по одному прогнозу RT.':'Эхо проверяется хлопком, ETC и импульсной характеристикой REW. Проценты покрытия — стартовый геометрический ориентир, не измерение.',MARGIN,y+2,CONTENT,{size:8.2,col:C.orange,weight:'bold'});
 // 05 / Commercial bill of materials with known and unknown totals.
 y=newPage('06  /  Комплектация','Спецификация и смета');
 const card=(x,w,label,val,sub)=>{
   shape(x,51,w,35,C.paper,3,C.line);T(label,x+5,59,{size:8,col:C.muted,weight:'bold'});
   T(val,x+5,71,{size:15,col:C.forest,weight:'bold',maxWidth:w-10});wrap(sub,x+5,78,w-10,{size:7.6,col:C.muted,leading:3.1});
 };
 card(MARGIN,88,'ИЗВЕСТНАЯ СТОИМОСТЬ',money(d.knownTotal),d.missing?'Не окончательная сумма':'По текущей комплектации');
 card(MARGIN+94,88,'АКУСТИЧЕСКИЕ ИЗДЕЛИЯ',d.layout.placed.length+' / '+d.est.count,'Размещено / выбрано');
 y=93;
 const rows=d.lines.map(l=>[l.name,dims(l.dim),l.q+' '+l.unit,String(l.installed),l.known?money(l.p):l.referencePrice?'от '+money(l.referencePrice):'Уточняется',l.known?money(l.total):l.referencePrice?'от '+money(l.referencePrice*l.q)+'*':'Уточняется']);
 if(rows.length)y=table(['Изделие','Габариты, см','Выбрано','В 3D','За ед.','Сумма'],rows,{y,widths:[55,29,21,15,29,33],kicker:'06 / Комплектация',contTitle:'Спецификация (продолжение)'});
 else {T('Акустические изделия не выбраны.',MARGIN,y+5,{size:10,col:C.muted});y+=14;}
 y+=7;
 const extraRows=[...d.extras.map(l=>[l.name,l.qty+' '+l.unit,l.known?money(l.unitPrice):'Уточняется',l.known?money(l.total):'Уточняется']),...d.expenses.map(([id,v])=>[{install:'Монтаж',delivery:'Доставка',extras:'Прочие расходы'}[id]||id,'1',money(v),money(v)])];
 if(extraRows.length){
   if(y+26>stop)y=newPage('06 / Комплектация','Дополнительные позиции');
   y=section('Дополнительные позиции и услуги','В смете; не входят в расчёт акустики 3D.',y+3);
   y=table(['Наименование','Кол-во','Цена','Сумма'],extraRows,{y,widths:[91,24,33,34],kicker:'06 / Комплектация',contTitle:'Дополнительные позиции'});
   y+=7;
 }
 if(y+42>stop)y=newPage('06 / Комплектация','Итоги сметы');
 shape(MARGIN,y,CONTENT,24,C.panel,3);
 T(d.missing?'Известная стоимость':'Стоимость по выбранным позициям',MARGIN+5,y+8,{size:10,col:C.white,weight:'bold'});
 T(money(d.knownTotal),pageW-MARGIN-5,y+17,{size:18,col:C.green,weight:'bold',align:'right'});
 if(d.missing)T('Не указана цена '+d.missing+' групп.',MARGIN+5,y+17,{size:8.3,col:C.white});
 y+=30;
 y=wrap((d.missing?'Окончательный итог требует уточнения отсутствующих цен. ':'')+(d.referenceSubtotal?'Дополнительные ориентиры «от»: '+money(d.referenceSubtotal)+' (* опубликованные стартовые расценки сайта; размеры/комплектация уточняются). ':'')+
 'Основные расценки взяты из каталога сайта (цены «от»). Смета включает все выбранные изделия, даже если некоторые ещё не размещены; прогноз учитывает только размещённые. '+
 (!d.expenses.some(([k])=>k==='install')?'Монтаж не включён. ':'')+
 (!d.expenses.some(([k])=>k==='delivery')?'Доставка не включена. ':'')+'Размеры, ткани, крепления и наличие уточняются перед заказом.',
 MARGIN,y,CONTENT,{size:8.8,col:C.muted});
 if(d.layout.unplaced.length){
   if(y+15>stop)y=newPage('06 / Комплектация','Уточнение размещения');
   y=wrap('Внимание: '+d.layout.unplaced.length+' изделий не размещено. Проверьте план до изготовления.',MARGIN,y+3,CONTENT,{size:9,col:C.orange,weight:'bold'});
 }
 if(y+12<=stop){T('Связаться со специалистом Acoustic Space',MARGIN,y+5,{size:9.5,col:C.forest,weight:'bold'});doc.link?.(MARGIN,y+1,CONTENT,6,{url:'https://acousticspace.ru/contacts'});}const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);footer(i,pages);}
 doc.setProperties({title:'Acoustic Space — Паспорт акустического проекта',subject:'Расчётная акустическая модель и предварительная смета',author:'ACOUSTIC SPACE',keywords:'акустика, RT60, АЧХ, смета'});
 return doc;
}
