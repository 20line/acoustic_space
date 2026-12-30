import {materials,reflections,reflectionAbsorption,pressureReflection,acousticLayout} from './model.js';
import {cinemaLayouts,cinemaChannelTarget,cinemaChannelAngles,makeCinemaLayout,cinemaLayoutIssues,cinemaRecommendation,cinemaSources} from './cinema-engine-v36.js';
import {cinemaScreen} from './cinema-layout.js';
import {orientationFrame,fromLocal} from './orientation.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f)=>v!==''&&v!==null&&Number.isFinite(Number(v))?Number(v):f;
const n=(v,d=2)=>Number(v).toFixed(d);
const rad=v=>v*Math.PI/180,deg=v=>v*180/Math.PI;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const c=s=>331.3+.606*finite(s.temp,20);
const ids=cinemaLayouts;
const defs={
 L:['Фронт L',-30,-22,-0],R:['Фронт R',30,22,0],C:['Центр',0,-5,0],
 SL:['Боковой L',-110,-90,0],SR:['Боковой R',110,90,0],
 SBL:['Тыл L',-145,-155,0],SBR:['Тыл R',145,135,0],
 TML:['Потолок слева',-90,-120,70],TMR:['Потолок справа',90,60,70],
 TFL:['Потолок перед L',-45,-60,45],TFR:['Потолок перед R',45,30,45],
 TRL:['Потолок тыл L',-135,-150,45],TRR:['Потолок тыл R',135,120,45]
};
export const surroundLayouts=Object.keys(ids);
const point=(s,v,f)=>({x:clamp(finite(v?.x,f.x),.05,s.W-.05),y:clamp(finite(v?.y,f.y),.05,s.H-.05),z:clamp(finite(v?.z,f.z),.05,s.L-.05)});
const named=(s,v,f)=>({id:f.id,...point(s,v,f),...(['wall','stand','ceiling','floor','under-screen'].includes(v?.mount||f.mount)?{mount:v?.mount||f.mount}:{})});
function getTarget(layout,id){
 if(id==='SL')return layout==='5.1'?[-115,-120,-110,0]:[-100,-110,-90,0];
 if(id==='SR')return layout==='5.1'?[115,110,120,0]:[100,90,110,0];
 if(id==='L')return [-26,-30,-22,0];if(id==='R')return [26,22,30,0];
 if(id==='C')return [0,-5,5,0];
 if(id==='SBL')return [-145,-150,-135,0];if(id==='SBR')return [145,135,150,0];
 const a=defs[id];return [a[1],a[1]-20,a[1]+20,a[3]];
}
function place(s,ear,id,layout){
 const [a,,,e]=getTarget(layout,id),u=Math.sin(rad(a)),v=-Math.cos(rad(a));
 const dx=u>0?(s.W-.25-ear.x)/u:u<0?(.25-ear.x)/u:Infinity;
 const dz=v>0?(s.L-.25-ear.z)/v:v<0?(.25-ear.z)/v:Infinity;
 let r=Math.max(.15,Math.min(dx,dz,Math.max(1.3,s.L*.48)));
 let y=ear.y;
 if(e){y=s.H-.12;r=Math.max(.10,Math.min(r,(y-ear.y)/Math.tan(rad(e))));}
 return named(s,{x:ear.x+r*u,y,z:ear.z+r*v},{id,...ear});
}
export function makeSurroundPreset(s,layout='2.0',subCount,{engineering=true}={}){
 if(!ids[layout]) layout='2.0';
 if(s.type==='cinema'&&engineering&&layout!=='2.0'&&subCount!==0)return makeCinemaLayout(s,layout,subCount);
 const ear=point(s,s.ear,{x:s.W*.5,z:s.L*.57,y:1.15});
 const listeners=[{id:'P1',...ear}];
 const count=clamp(Math.round(finite(subCount,layout==='2.0'?0:1)),0,4);
 const positions=count===1?[[.50,.10]]:count===2?[[.25,.10],[.75,.10]]:count===3?[[.25,.10],[.75,.10],[.50,.90]]:[[.22,.10],[.78,.10],[.22,.90],[.78,.90]];
 return {version:1,layout,channels:ids[layout].map(id=>place(s,ear,id,layout)),
 subs:positions.slice(0,count).map(([x,z],i)=>({id:'SUB'+(i+1),...point(s,{x:x*s.W,z:z*s.L,y:.28},{x:s.W/2,z:.3,y:.28}),gain:0,delay:0,phase:0})),
 listeners,crossover:80,frequency:80,activeListener:'P1',activeSource:'L'};
}
export function normalizeSurroundPro(s,raw=s.surroundPro){
 const r=raw&&typeof raw==='object'?raw:{};
 const layout=ids[r.layout]?r.layout:'2.0';
 const base=makeSurroundPreset(s,layout,Array.isArray(r.subs)?r.subs.length:undefined,{engineering:!Array.isArray(r.channels)});
 const list=(a)=>Array.isArray(a)?a:[];
 const channels=base.channels.map(f=>named(s,list(r.channels).find(v=>v?.id===f.id),f));
 const subs=base.subs.map((f,i)=>{
 const v=list(r.subs).find(v=>v?.id===f.id)||{};
 return {...named(s,v,f),gain:clamp(finite(v.gain,0),-24,12),delay:clamp(finite(v.delay,0),0,100),phase:clamp(finite(v.phase,0),0,360)};
 });
 const listeners=Array.from({length:clamp(list(r.listeners).length||1,1,4)},(_,i)=>{
 const f={id:'P'+(i+1),...base.listeners[0]};f.id='P'+(i+1);f.x=clamp(f.x+(i%2?.55:0),.05,s.W-.05);f.z=clamp(f.z+(i>=2?.65:0),.05,s.L-.05);
 return named(s,list(r.listeners).find(v=>v?.id===f.id),f);
 });
 return {version:r.version===2?2:1,layout,channels,subs,listeners,crossover:clamp(finite(r.crossover,80),40,160),frequency:clamp(finite(r.frequency,80),20,250),activeListener:listeners.some(v=>v.id===r.activeListener)?r.activeListener:'P1',activeSource:[...channels,...subs].some(v=>v.id===r.activeSource)?r.activeSource:'L'};
}
// One shared edit path for direct manipulation in the plan or 3D.
export function moveSurroundObject(s,raw,id,patch={}){
 const p=normalizeSurroundPro(s,raw),key=['channels','subs','listeners'].find(k=>p[k].some(v=>v.id===id));
 if(!key)return p;
 const origin=p[key].find(v=>v.id===id),position=point(s,patch,origin);
 return {...p,[key]:p[key].map(v=>v.id===id?{...v,...position}:v),[key==='listeners'?'activeListener':'activeSource']:id};
}
export function surroundPlanGeometry(s){
 const h=Math.min(460,Math.max(330,Math.round(330+90*(s.L/s.W-1)))),w=Math.max(320,Math.min(540,Math.round(h*s.W/s.L+80))),m=28,scale=Math.min((w-2*m)/s.W,(h-2*m)/s.L),rw=s.W*scale,rh=s.L*scale,ox=(w-rw)/2,oy=(h-rh)/2;
 return {w,h,scale,rw,rh,ox,oy,project:o=>[ox+o.x*scale,oy+o.z*scale],
 world:(x,z)=>({x:clamp((x-ox)/scale,.05,s.W-.05),z:clamp((z-oy)/scale,.05,s.L-.05)})};
}
export function validateSurroundPlacement(s,raw=s.surroundPro){
 const p=normalizeSurroundPro(s,raw),objects=[...p.channels,...p.subs,...p.listeners],checks=[];
 // Test source centres against room bounds and other sources/listeners; actual enclosure sizes are not supplied.
 const original=[...(Array.isArray(raw?.channels)?raw.channels:[]),...(Array.isArray(raw?.subs)?raw.subs:[]),...(Array.isArray(raw?.listeners)?raw.listeners:[])];
 for(const v of original){
  if(v&&['x','y','z'].some(k=>v[k]===null||v[k]===''||!Number.isFinite(+v[k])||+v[k]<.05-1e-8||+v[k]>{x:s.W,y:s.H,z:s.L}[k]-.05+1e-8))checks.push({id:v.id,warning:'Координаты вне допустимых границ (будут ограничены)'});
 }
 for(let i=0;i<objects.length;i++)for(let j=i+1;j<objects.length;j++){
  const a=objects[i],b=objects[j];if(dist(a,b)<.25)checks.push({id:a.id,other:b.id,warning:'Центры объектов ближе 25 см: проверьте реальные габариты'});
 }
 if(s.type==='cinema')for(const v of cinemaLayoutIssues(s,p))checks.push({id:v.id,warning:v.message});
 return checks;
}
export function surroundRenderObjects(s){
 const p=normalizeSurroundPro(s);
 return {channels:p.channels.map(v=>({...v,label:defs[v.id][0],overhead:v.id.startsWith('T')})),subs:p.subs.map(v=>({...v,label:v.id})),listeners:p.listeners.map(v=>({...v,label:v.id}))};
}
export function channelGeometry(s,source,ear,layout='5.1'){
 const {azimuth,elevation,sagittal,distance}=cinemaChannelAngles(s,source,ear),time=distance/c(s)*1000;
 let warning='';
 if(Math.min(source.x,s.W-source.x,source.z,s.L-source.z,source.y,s.H-source.y)<.05-1e-8||distance<.35)warning='Слишком близко к границе или слушателю';
 const target=defs[source.id]?getTarget(layout,source.id):null,t=cinemaChannelTarget(source.id,layout);
 if(t?.sagittal){if(sagittal<t.sagittal[0]-.01||sagittal>t.sagittal[1]+.01||elevation<30)warning=warning||'Проверьте продольный угол возвышения';
 }else if(t?.horizontal){
 if(Math.abs(azimuth)<t.horizontal[0]-.01||Math.abs(azimuth)>t.horizontal[1]+.01||t.sign&&Math.sign(azimuth)!==t.sign)warning=warning||'Вне ориентировочного угла';
 if(source.id!=='C'&&Math.abs(elevation)>15)warning=warning||'Проверьте высоту';
 }
 return {azimuth,elevation,sagittal,distance,time,warning,target};
}
// Image-source estimate: coherent propagation of mono bass through direct and six reflected paths.
// Reflection factors are pressure magnitudes estimated from 125 Hz absorption; no speaker model or full modal solver.
function pressurePaths(s,source,ear){const direct=dist(source,ear),paths=[{r:Math.max(.35,direct),distance:direct,bounce:null}];const layout=acousticLayout(s).placed;for(const b of reflections(s,source,ear))if(b.valid)paths.push({r:Math.max(.35,b.path),distance:b.path,bounce:b,layout});return paths;}

const db=(re,im)=>20*Math.log10(Math.max(1e-6,Math.hypot(re,im)));
function pressure(s,paths,f,source,xo){
 let re=0,im=0;
 const t=(source.delay||0)/1000,phase=rad(source.phase||0);
 const amp=10**((source.gain||0)/20)/(1+(f/xo)**4);
 // LR4 low-pass magnitude and phase (two identical second-order Butterworth sections).
 const q=f/xo,filterPhase=-2*Math.atan2(Math.SQRT2*q,1-q*q);
 for(const p of paths){
 const a=amp*(p.bounce?pressureReflection(reflectionAbsorption(s,p.bounce,f,false,p.layout)):1)/p.r,angle=-2*Math.PI*f*(p.distance/c(s)+t)+phase+filterPhase;
 re+=a*Math.cos(angle);im+=a*Math.sin(angle);
 }
 return {re,im,db:db(re,im)};
}
export function analyzeSubwoofers(s,raw=s.surroundPro,frequencies){
 const p=normalizeSurroundPro(s,raw);
 const fs=frequencies??Array.from({length:90},(_,i)=>20*10**(i/89));
 const curves=p.listeners.map(ear=>{
 const paths=p.subs.map(src=>pressurePaths(s,src,ear));
 return {id:ear.id,points:fs.map(f=>{
 const responses=p.subs.map((src,i)=>pressure(s,paths[i],f,src,p.crossover));
 let re=0,im=0;responses.forEach(v=>{re+=v.re;im+=v.im});
 return {f,db:p.subs.length?db(re,im):null,sources:responses.map((v,i)=>({id:p.subs[i].id,db:v.db}))};
 })};
 });
 const spread=fs.map((f,i)=>{const a=curves.map(v=>v.points[i].db).filter(v=>v!==null);return {f,db:a.length?Math.max(...a)-Math.min(...a):null}});
 return {curves,spread,reference:'Условный уровень давления на 1 м; без калибровки SPL. Монофонический НЧ-сигнал, прямой путь и 6 первых отражений, общий кроссовер LR4.'};
}
export function analyzeSurroundSource(s,raw=s.surroundPro,listenerId,sourceId){
 const p=normalizeSurroundPro(s,raw),ear=p.listeners.find(v=>v.id===(listenerId||p.activeListener))||p.listeners[0],source=[...p.channels,...p.subs].find(v=>v.id===(sourceId||p.activeSource))||p.channels[0];
 const paths=pressurePaths(s,source,ear),xo=source.id.startsWith('SUB')?p.crossover:Infinity;
 const response=pressure(s,paths,p.frequency,source,xo);
 const early=reflections(s,source,ear).filter(v=>v.valid&&Number.isFinite(v.ms)).sort((a,b)=>a.ms-b.ms).map(v=>({id:v.id,point:v.point,extra:v.extra,ms:v.ms,path:v.path}));
 return {source:source.id,listener:ear.id,frequency:p.frequency,relativeDb:response.db,directDistance:paths[0].distance,earlyReflections:early};
}
export function surroundExport(s,raw=s.surroundPro){
 const p=normalizeSurroundPro(s,raw);
 return {type:'acoustic-space-surround',version:1,room:{W:s.W,L:s.L,H:s.H,temp:s.temp},surroundPro:p,
 geometry:p.listeners.map(ear=>({listener:ear.id,channels:[...p.channels,...p.subs].map(src=>({id:src.id,...channelGeometry(s,src,ear,p.layout)}))})),
 placementChecks:validateSurroundPlacement(s,raw),selectedSource:analyzeSurroundSource(s,p),bass:analyzeSubwoofers(s,p),note:'Расчёт ориентировочный; не является сертификацией Dolby/THX. Измерение в реальной комнате необходимо.'};
}
const colors=['#dcb777','#54bdc5','#a49ae8','#e3858a'];
function graph(report,active){
 const W=600,H=205,left=44,right=12,top=14,bottom=28;
 const vals=report.curves.flatMap(v=>v.points.map(p=>p.db).filter(v=>v!==null));
 if(!vals.length)return '<p class="sp-muted">Добавьте сабвуфер для расчёта суммарного отклика.</p>';
 const hi=Math.ceil(Math.max(6,...vals)/10)*10,lo=Math.max(-120,Math.floor(Math.min(-30,...vals)/10)*10);
 const x=f=>left+(W-left-right)*Math.log10(f/20), y=d=>top+(H-top-bottom)*(hi-clamp(d,lo,hi))/(hi-lo);
 let grid='';
 for(let d=Math.ceil(lo/10)*10;d<=hi;d+=10)grid+=`<path d="M${left} ${y(d)}H${W-right}"/><text x="${left-7}" y="${y(d)+4}" text-anchor="end">${d}</text>`;
 for(const f of [20,30,40,60,80,100,150,200])grid+=`<path d="M${x(f)} ${top}V${H-bottom}"/><text x="${x(f)}" y="${H-8}" text-anchor="middle">${f}</text>`;
 return `<svg class="sp-graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="Сумма сабвуферов по местам слушателя"><g class="sp-grid">${grid}</g><text x="5" y="12">дБ*</text><text x="${W-2}" y="${H-8}" text-anchor="end">Гц</text>${report.curves.map((v,i)=>`<polyline fill="none" stroke="${colors[i]}" stroke-width="${v.id===active?2.8:1.3}" points="${v.points.map(p=>`${x(p.f)},${y(p.db)}`).join(' ')}"/>`).join('')}</svg>`;
}
const pick=(label,value,opts,attr)=>`<label class="sp-field">${label}<select ${attr}>${opts.map(([v,t])=>`<option value="${v}" ${v===value?'selected':''}>${t}</option>`).join('')}</select></label>`;
const field=(v,id,k,min,max,step=.05)=>`<input type="number" aria-label="${id}, ${k}" data-sp-id="${id}" data-sp-key="${k}" value="${+n(v,k==='x'||k==='y'||k==='z'?2:1)}" min="${min}" max="${max}" step="${step}">`;
const pointLabel=id=>defs[id]?.[0]||(id.startsWith('SUB')?'Сабвуфер '+id.slice(3):'Место '+id.slice(1));
function plan(s,p){
 const {w,h,rw,rh,ox,oy,project:xy}=surroundPlanGeometry(s);
 const ear=p.listeners.find(x=>x.id===p.activeListener),src=[...p.channels,...p.subs].find(x=>x.id===p.activeSource);
 const [ex,ez]=xy(ear),[sx,sz]=xy(src);
 const q=cinemaScreen(s),a=xy(fromLocal(s,{u:-q.w/2,v:q.v,y:q.y})),b=xy(fromLocal(s,{u:q.w/2,v:q.v,y:q.y})),screen=s.type==='cinema'?`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#966b3a" stroke-width="5"/><text x="${(a[0]+b[0])/2}" y="${(a[1]+b[1])/2-7}" text-anchor="middle">Экран</text>`:`<text x="${w/2}" y="${oy-8}" text-anchor="middle">Передняя стена · ${n(s.W)} м</text>`;
 const dots=(items,cls)=>items.map(o=>{const [x,z]=xy(o);return `<g class="sp-point ${cls} ${o.id===p.activeSource||o.id===p.activeListener?'sp-active':''}" data-sp-pick="${o.id}" transform="translate(${x} ${z})" role="button" tabindex="0" aria-label="${o.id} · ${pointLabel(o.id)}. Перетащить или двигать стрелками" aria-pressed="${o.id===p.activeSource||o.id===p.activeListener}"><title>${o.id} · ${pointLabel(o.id)} · высота ${n(o.y)} м</title><circle class="sp-hit" cx="0" cy="0" r="13"/><circle class="sp-dot" cx="0" cy="0" r="${o.id.startsWith('T')?6:8}"/><text x="0" y="-12" text-anchor="middle">${o.id}</text></g>`;}).join('');
 return `<svg class="sp-plan" viewBox="0 0 ${w} ${h}" role="group" aria-label="Интерактивный план размещения в комнате"><rect x="${ox}" y="${oy}" width="${rw}" height="${rh}" rx="5"/>${screen}<path data-sp-ray d="M${ex} ${ez}L${sx} ${sz}" stroke="#d7bb88" stroke-dasharray="4 4"/>${dots(p.channels.filter(o=>!o.id.startsWith('T')),'sp-speaker')}${dots(p.channels.filter(o=>o.id.startsWith('T')),'sp-top')}${dots(p.subs,'sp-sub')}${dots(p.listeners,'sp-person')}</svg><p class="sp-plan-hint"><b>Перетащите любую точку</b> мышью или пальцем. Стрелки: 5 см, Shift + стрелки: 25 см. Высоту Y можно задать в таблице.</p><div class="sp-plan-legend"><span>● Каналы</span><span>● Потолок</span><span>● Сабвуферы</span><span>● Места</span></div><p data-sp-position class="sp-position" aria-live="polite">${src.id} · ${pointLabel(src.id)} · X ${n(src.x)} м · Y ${n(src.y)} м · Z ${n(src.z)} м</p>`;
}
const download=(data,name)=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};
export function mountSurroundPro(container,{getState,updateState,notify=()=>{}}){
 let drag=null,suppressPickUntil=0;
 function render(){
 if(drag)return;
 const s=getState(),p=normalizeSurroundPro(s),ear=p.listeners.find(v=>v.id===p.activeListener),src=[...p.channels,...p.subs].find(v=>v.id===p.activeSource);
 const rows=[...p.channels,...p.subs].map(v=>({v,geo:channelGeometry(s,v,ear,p.layout)}));
 const maxTime=Math.max(...rows.map(r=>r.geo.time));
 const chosen=rows.find(r=>r.v.id===src.id).geo;const individual=analyzeSurroundSource(s,p);const placementChecks=validateSurroundPlacement(s,p);
 const report=analyzeSubwoofers(s,p),at=analyzeSubwoofers(s,p,[p.frequency]);
 const exact=at.curves.find(v=>v.id===ear.id).points[0];
 container.innerHTML=`<section class="sp-wrap">
 <div class="sp-heading"><div><h2>Многоканальная система</h2><p>Стерео · домашний кинотеатр · потолочные каналы · до 4 сабвуферов</p></div><button data-sp-action="export" class="sp-button">Экспорт JSON</button></div>
 <div class="sp-toolbar">${pick('Формат',p.layout,surroundLayouts.map(v=>[v,v]),'data-sp-option="layout"')}${pick('Сабвуферов',p.subs.length,[0,1,2,3,4].map(v=>[v,String(v)]),'data-sp-option="subs"')}${pick('Места',p.listeners.length,[1,2,3,4].map(v=>[v,String(v)]),'data-sp-option="listeners"')}
 <label class="sp-field">Кроссовер, Гц<input type="number" min="40" max="160" step="5" value="${p.crossover}" data-sp-option="crossover"></label><button data-sp-action="reset" class="sp-button">${s.type==='cinema'?'Подобрать расстановку по комнате':'Расстановка по схеме'}</button></div>
 <p class="sp-muted">Начальная расстановка геометрическая. Ориентиры углов сверены с <a href="${cinemaSources.dolby}" target="_blank" rel="noopener noreferrer">Dolby Home Theater Installation Guidelines</a> (2018, стр. 26–36). Это не сертифицированный проект. X — ширина, Y — высота, Z — глубина от базовой стены.</p>
 <div class="sp-panels"><div>${plan(s,p)}</div><div class="sp-detail">
 ${pick('Место прослушивания',ear.id,p.listeners.map(v=>[v.id,v.id]),'data-sp-option="activeListener"')}${pick('Источник',src.id,[...p.channels,...p.subs].map(v=>[v.id,v.id]),'data-sp-option="activeSource"')}
 <div class="sp-metrics"><span>Расстояние <b>${n(chosen.distance)} м</b></span><span>Азимут <b>${n(chosen.azimuth,1)}°</b></span><span>Возвышение <b>${n(chosen.elevation,1)}°</b></span><span>Время пути <b>${n(chosen.time,2)} мс</b></span><span>Уровень* в ${p.frequency} Гц<b>${n(individual.relativeDb,1)} дБ</b></span><span>Первое отражение<b>${individual.earlyReflections.length?'+'+n(individual.earlyReflections[0].ms,2)+' мс':'—'}</b></span></div>
 ${chosen.warning?`<p class="sp-warn">${chosen.warning}</p>`:'<p class="sp-ok">Геометрия без замечаний по ориентировочным критериям.</p>'}
 </div></div>
 ${placementChecks.length?`<p class="sp-warn">${placementChecks.map(v=>v.id+(v.other?' / '+v.other:'')+': '+v.warning).join(' · ')}</p>`:''}
 <h3>Положение слушателей</h3><div class="sp-scroll"><table><thead><tr><th>Место</th><th>X, м</th><th>Y, м</th><th>Z, м</th></tr></thead><tbody>${p.listeners.map(v=>`<tr><th>${v.id}</th><td>${field(v.x,v.id,'x',.05,s.W-.05)}</td><td>${field(v.y,v.id,'y',.05,s.H-.05)}</td><td>${field(v.z,v.id,'z',.05,s.L-.05)}</td></tr>`).join('')}</tbody></table></div>
 <h3>Каналы · геометрия относительно ${ear.id}</h3><div class="sp-scroll"><table><thead><tr><th>Канал</th><th>X, м</th><th>Y, м</th><th>Z, м</th><th>Азимут</th><th>Вверх</th><th>Продольный угол потолка</th><th>Путь, м</th><th>Трим времени*, мс</th><th>Проверка</th></tr></thead><tbody>${rows.filter(r=>!r.v.id.startsWith('SUB')).map(({v,geo})=>`<tr><th>${v.id} <small>${defs[v.id][0]}</small></th><td>${field(v.x,v.id,'x',.05,s.W-.05)}</td><td>${field(v.y,v.id,'y',.05,s.H-.05)}</td><td>${field(v.z,v.id,'z',.05,s.L-.05)}</td><td>${n(geo.azimuth,0)}°</td><td>${n(geo.elevation,0)}°</td><td>${v.id.startsWith('T')?n(geo.sagittal,0)+'°':'—'}</td><td>${n(geo.distance)}</td><td>${n(maxTime-geo.time,2)}</td><td class="${geo.warning?'sp-warn':'sp-ok'}">${geo.warning||'В пределах ориентира'}</td></tr>`).join('')}</tbody></table></div><p class="sp-muted">*Дополнительная задержка по расстоянию относительно самого дальнего источника; не учитывает внутреннюю задержку электроники и не задаётся автоматически.</p>
 <h3>Сабвуферы · монофоническое сложение</h3>
 ${p.subs.length?`<div class="sp-scroll"><table><thead><tr><th>Саб</th><th>X, м</th><th>Y, м</th><th>Z, м</th><th>Уровень, дБ</th><th>Задержка, мс</th><th>Фаза, °</th><th>Путь, м</th></tr></thead><tbody>${rows.filter(r=>r.v.id.startsWith('SUB')).map(({v,geo})=>`<tr><th>${v.id}</th><td>${field(v.x,v.id,'x',.05,s.W-.05)}</td><td>${field(v.y,v.id,'y',.05,s.H-.05)}</td><td>${field(v.z,v.id,'z',.05,s.L-.05)}</td><td>${field(v.gain,v.id,'gain',-24,12,.5)}</td><td>${field(v.delay,v.id,'delay',0,100,.1)}</td><td>${field(v.phase,v.id,'phase',0,360,5)}</td><td>${n(geo.distance)}</td></tr>`).join('')}</tbody></table></div>`:''}
 ${graph(report,ear.id)}<div class="sp-legend">${p.listeners.map((v,i)=>`<span style="color:${colors[i]}">● ${v.id}</span>`).join('')}</div>
 <div class="sp-toolbar"><label class="sp-field">Частота анализа, Гц<input type="number" min="20" max="250" step="1" value="${p.frequency}" data-sp-option="frequency"></label><div class="sp-metrics"><span>Сумма в ${ear.id}<b>${exact.db===null?'—':n(exact.db,1)+' дБ*'}</b></span><span>Разброс по местам<b>${at.spread[0].db===null?'—':n(at.spread[0].db,1)+' дБ'}</b></span>${exact.sources.map(v=>`<span>${v.id} отдельно<b>${n(v.db,1)} дБ*</b></span>`).join('')}</div></div>
 <p class="sp-muted">* ${report.reference} Отдельные каналы не суммируются: расчёт только сабвуферов, без интеграции с основными АС, без многократных отражений и измеренных импульсных откликов. При настройке проверяйте результат измерительным микрофоном. Фаза задаётся как постоянный сдвиг модели, не эквивалентен любой аппаратной фазовой регулировке.</p></section>`;
 }
 function save(next,focusId){updateState({surroundPro:normalizeSurroundPro(getState(),next)});render();if(focusId)container.querySelector?.(`[data-sp-pick="${focusId}"]`)?.focus?.({preventScroll:true});}
 function action(e){
 const s=getState(),p=normalizeSurroundPro(s),t=e.target.closest('[data-sp-action],[data-sp-pick]');if(!t||!container.contains(t))return;
 if(t.dataset.spAction==='reset'){if(s.type==='cinema'&&p.layout!=='2.0'&&p.subs.length){const result=cinemaRecommendation(s,{layout:p.layout,subCount:p.subs.length});save({...result.raw,crossover:p.crossover,frequency:p.frequency});notify(result.issues.length?'Расстановка обновлена · проверьте замечания.':'Расстановка обновлена по ориентирам Dolby.');}else{save({...p,...makeSurroundPreset({...s,ear:p.listeners[0]},p.layout,p.subs.length),listeners:p.listeners,crossover:p.crossover,frequency:p.frequency});notify('Расстановка обновлена');}}
 if(t.dataset.spAction==='export'){download(surroundExport(s,p),'acoustic-space-surround.json');notify('Экспорт готов');}
 if(t.dataset.spPick){if(Date.now()<suppressPickUntil)return;const key=t.dataset.spPick.startsWith('P')?'activeListener':'activeSource';save({...p,[key]:t.dataset.spPick},t.dataset.spPick);}
 }
 function change(e){
 const t=e.target,s=getState(),p=normalizeSurroundPro(s);
 if(t.dataset.spOption){
 const k=t.dataset.spOption;
 if(k==='layout'){const count=t.value==='2.0'?0:Math.max(1,p.subs.length),next=makeSurroundPreset({...s,ear:p.listeners[0]},t.value,count);save({...next,listeners:p.listeners,crossover:p.crossover,frequency:p.frequency});}
 else if(k==='subs'){const next=makeSurroundPreset(s,p.layout,+t.value);save({...p,subs:next.subs.map(v=>p.subs.find(x=>x.id===v.id)||v)});}
 else if(k==='listeners'){const listeners=Array.from({length:+t.value},(_,i)=>p.listeners[i]||{id:'P'+(i+1),x:s.W/2+(i%2?.55:-.55),y:p.listeners[0].y,z:p.listeners[0].z+(i>=2?.65:0)});save({...p,listeners});}
 else save({...p,[k]:['frequency','crossover'].includes(k)?finite(t.value,p[k]):t.value});
 }else if(t.dataset.spId){
 const {spId:id,spKey:k}=t.dataset;
 const key=id.startsWith('P')?'listeners':id.startsWith('SUB')?'subs':'channels';
 save({...p,[key]:p[key].map(v=>v.id===id?{...v,[k]:finite(t.value,v[k])}:v)});
 }
 }
 // The SVG survives throughout drag; only the marker and path are updated.
 // Commit once on pointer-up so moving remains smooth even with four subwoofers.
 function svgPoint(svg,e){
  const matrix=svg.getScreenCTM?.();
  if(matrix){try{return new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());}catch{}}
  const b=svg.getBoundingClientRect(),g=surroundPlanGeometry(getState()),scale=Math.min(b.width/g.w,b.height/g.h);
  return {x:(e.clientX-b.left-(b.width-g.w*scale)/2)/scale,y:(e.clientY-b.top-(b.height-g.h*scale)/2)/scale};
 }
 function preview(d,event){
  const at=svgPoint(d.svg,event),p=d.geometry.world(at.x+d.offset.x,at.y+d.offset.y);
  d.current=moveSurroundObject(d.state,d.base,d.id,p);
  const marker=[...d.current.channels,...d.current.subs,...d.current.listeners].find(o=>o.id===d.id),[xx,zz]=d.geometry.project(marker);
  d.node.setAttribute('transform',`translate(${xx} ${zz})`);
  for(const el of d.svg.querySelectorAll('[data-sp-pick]')){
   const active=[d.current.activeSource,d.current.activeListener].includes(el.dataset.spPick);el.classList.toggle('sp-active',active);el.setAttribute('aria-pressed',String(active));
  }
  const ear=d.current.listeners.find(p=>p.id===d.current.activeListener),src=[...d.current.channels,...d.current.subs].find(p=>p.id===d.current.activeSource);
  const [ex,ez]=d.geometry.project(ear),[sx,sz]=d.geometry.project(src);
  d.svg.querySelector('[data-sp-ray]').setAttribute('d',`M${ex} ${ez}L${sx} ${sz}`);
  const info=container.querySelector('[data-sp-position]');if(info)info.textContent=`${marker.id} · ${pointLabel(marker.id)} · X ${n(marker.x)} м · Y ${n(marker.y)} м · Z ${n(marker.z)} м`;
  // Numeric coordinate fields display the same preview; acoustic graph and
  // geometrical warnings are recomputed after the committed edit.
  for(const key of ['x','z']){const field=container.querySelector(`[data-sp-id="${marker.id}"][data-sp-key="${key}"]`);if(field)field.value=+n(marker[key]);}
 }
 function down(e){
  const node=e.target.closest?.('[data-sp-pick]'),svg=node?.closest('.sp-plan');if(drag||!node||!svg||e.button!==0||e.isPrimary===false)return;
  const state=getState(),base=normalizeSurroundPro(state),id=node.dataset.spPick,object=[...base.channels,...base.subs,...base.listeners].find(v=>v.id===id);
  if(!object)return;const geometry=surroundPlanGeometry(state),[x,z]=geometry.project(object),p=svgPoint(svg,e);
  drag={svg,node,state,base,current:moveSurroundObject(state,base,id),geometry,id,pointer:e.pointerId,x:e.clientX,y:e.clientY,offset:{x:x-p.x,y:z-p.y},moved:false};node.classList.add('sp-dragging');e.preventDefault();e.stopPropagation();
  try{svg.setPointerCapture?.(e.pointerId);}catch{}
 }
 function move(e){if(!drag||drag.pointer!==e.pointerId)return;const d=drag;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>3)d.moved=true;if(d.moved)preview(d,e);e.preventDefault();e.stopPropagation();}
 function finish(e,cancel=false){
  if(!drag||drag.pointer!==e.pointerId)return;const d=drag;
  if(!cancel&&d.moved&&e.type==='pointerup')preview(d,e);
  drag=null;d.node.classList.remove('sp-dragging');
  try{if(d.svg.hasPointerCapture?.(d.pointer))d.svg.releasePointerCapture(d.pointer);}catch{}
  suppressPickUntil=Date.now()+250;e.preventDefault?.();e.stopPropagation?.();
  if(cancel)render();else save(d.current,d.id);
 }
 function up(e){finish(e);}
 function cancel(e){finish(e,true);}
 container.addEventListener('click',action);container.addEventListener('change',change);
 container.addEventListener('pointerdown',down);container.addEventListener('pointermove',move);container.addEventListener('pointerup',up);container.addEventListener('pointercancel',cancel);container.addEventListener('lostpointercapture',cancel);
 const keydown=e=>{
  if(!e.target.matches('[data-sp-pick]'))return;
  const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},delta=dirs[e.key];
  if(delta){e.preventDefault();e.stopPropagation();const s=getState(),p=normalizeSurroundPro(s),id=e.target.dataset.spPick,o=[...p.channels,...p.subs,...p.listeners].find(v=>v.id===id),step=e.shiftKey?.25:.05;
   if(o)save(moveSurroundObject(s,p,id,{x:o.x+delta[0]*step,z:o.z+delta[1]*step}),id);
  }else if(e.key==='Enter'||e.key===' '){e.preventDefault();action(e);}
 };
 container.addEventListener('keydown',keydown);
 render();
 return {render,refresh:render,destroy(){drag=null;container.removeEventListener('click',action);container.removeEventListener('change',change);container.removeEventListener('keydown',keydown);container.removeEventListener('pointerdown',down);container.removeEventListener('pointermove',move);container.removeEventListener('pointerup',up);container.removeEventListener('pointercancel',cancel);container.removeEventListener('lostpointercapture',cancel);container.innerHTML=''}};
}
