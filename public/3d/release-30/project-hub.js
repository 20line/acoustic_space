import {normalize,specs,rt60,oct} from './model.js';
import {getBudgetQuote} from './budget-pro.js';

export const STORAGE_KEY='acoustic-space.project-library.v1';
export const LIBRARY_SCHEMA='acoustic-space.project-library';
export const SPEC_SCHEMA='acoustic-space.production-spec';
const MAX_REVISIONS=30, MAX_FILE=10_000_000;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
const string=(v,max=1000)=>typeof v==='string'?v.slice(0,max):'';
const n=(x)=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:0;
const date=()=>new Date().toISOString();
const id=()=>globalThis.crypto?.randomUUID?.()||'as-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);
const idOK=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(x);
const isoOK=x=>typeof x==='string'&&x.length<50&&Number.isFinite(Date.parse(x));
const deep=x=>JSON.parse(JSON.stringify(x));
const currency=x=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2}).format(x);
const esc=x=>String(x??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export const COSTS={manufacture:'Доп. изготовление',install:'Монтаж',delivery:'Доставка',materials:'Доп. материалы',extras:'Прочие работы и услуги'};
export function projectMeta(raw={}){
 raw=plain(raw)?raw:{};
 return {projectId:idOK(raw.projectId)?raw.projectId:null,revisionId:idOK(raw.revisionId)?raw.revisionId:null,
 clientName:string(raw.clientName,200),contact:string(raw.contact,200),address:string(raw.address,300),quoteNumber:string(raw.quoteNumber,100),
 validUntil:/^\d{4}-\d{2}-\d{2}$/.test(raw.validUntil)?raw.validUntil:'',notes:string(raw.notes,2500),costNotes:string(raw.costNotes,600),
 costs:Object.fromEntries(Object.keys(COSTS).map(k=>[k,n(raw.costs?.[k])])),
 fabrics:Object.fromEntries(Object.keys(raw.fabrics||{}).filter(idOK).map(k=>[k,string(raw.fabrics[k],100)])),
 productLinks:Object.fromEntries(Object.keys(raw.productLinks||{}).filter(idOK).map(k=>[k,string(raw.productLinks[k],500)])),
 approved:raw.approved===true,approvalFingerprint:string(raw.approvalFingerprint,200000),includeRender:raw.includeRender!==false,includeAnalysis:raw.includeAnalysis!==false};
}
export function emptyLibrary(){return {schema:LIBRARY_SCHEMA,version:1,projects:[]}}
function ensure(ok,msg){if(!ok)throw new Error(msg)}
// Validate before normalization so malformed data is never silently accepted or damaged.
export function validSnapshot(raw){
 ensure(plain(raw),'Снимок проекта должен быть объектом.');
 ensure(typeof raw.name==='string'&&raw.name.length<=1000,'Некорректное название помещения.');
 for(const k of ['L','W','H'])ensure(typeof raw[k]==='number'&&Number.isFinite(raw[k])&&raw[k]>0,'Некорректные размеры помещения.');
 ensure(plain(raw.qty)&&plain(raw.prices)&&plain(raw.dimensions),'Нет комплектации или размеров изделий.');
 for(const k of Object.keys(specs)){
  ensure(['screen','genvoice','membraneMulti','tubeMembrane','tallPanel'].includes(k)&&!own(raw.qty,k)||Number.isInteger(raw.qty[k])&&raw.qty[k]>=0&&raw.qty[k]<10000,'Некорректное количество изделий.');
  ensure(!own(raw.prices,k)||(typeof raw.prices[k]==='number'&&Number.isFinite(raw.prices[k])&&raw.prices[k]>=0),'Некорректная цена.');
 }
 // Reject hostile JSON keys recursively; own keys such as __proto__ can be dangerous after merge.
 const serialized=JSON.stringify(raw);
 ensure(serialized&&serialized.length<MAX_FILE,'Снимок проекта слишком большой.');
 const parsed=JSON.parse(serialized,(k,v)=>{ensure(!['__proto__','prototype','constructor'].includes(k),'Недопустимый ключ в проекте.');return v;});
 for(const v of Object.values(parsed.dimensions))if(plain(v))for(const k of ['w','h','d'])if(own(v,k))ensure(typeof v[k]==='number'&&Number.isFinite(v[k])&&v[k]>0,'Некорректные размеры изделия.');
 return parsed;
}
export function validateLibrary(value){
 ensure(plain(value)&&value.schema===LIBRARY_SCHEMA&&value.version===1&&Array.isArray(value.projects),'Неизвестный формат или версия библиотеки.');
 const seen=new Set(),revisionIds=new Set(), out=emptyLibrary();
 for(const p of value.projects){
  ensure(plain(p)&&idOK(p.id)&&!seen.has(p.id),'Повторяющийся или повреждённый ID проекта.');
  ensure(typeof p.name==='string'&&p.name.trim()&&p.name.length<=200,'Некорректное название проекта.');
  ensure(isoOK(p.createdAt)&&isoOK(p.updatedAt)&&(p.archivedAt===null||isoOK(p.archivedAt)),'Некорректная дата проекта.');
  ensure(Array.isArray(p.revisions)&&p.revisions.length>0&&p.revisions.length<=MAX_REVISIONS,'Некорректная история версий.');
  seen.add(p.id);let previous=0;
  let revisions=p.revisions.map(r=>{
   ensure(plain(r)&&idOK(r.id)&&!revisionIds.has(r.id)&&Number.isSafeInteger(r.number)&&r.number>previous&&isoOK(r.createdAt)&&typeof r.note==='string'&&r.note.length<=500,'Повреждённая история версий.');
   revisionIds.add(r.id);previous=r.number;
   return {id:r.id,number:r.number,createdAt:r.createdAt,note:r.note,state:validSnapshot(r.state)};
  });
  out.projects.push({id:p.id,name:p.name,createdAt:p.createdAt,updatedAt:p.updatedAt,archivedAt:p.archivedAt,revisions});
 }
 return out;
}
export function readLibrary(storage){
 const raw=storage.getItem(STORAGE_KEY);
 if(raw===null)return emptyLibrary();
 ensure(raw.length<=MAX_FILE,'Локальная библиотека превышает безопасный размер. Сохраните резервную копию.');
 return validateLibrary(JSON.parse(raw));
}
export function writeLibrary(storage,library){
 const v=validateLibrary(library);const text=JSON.stringify(v);
 ensure(text.length<=MAX_FILE,'Библиотека слишком большая. Экспортируйте резервную копию.');
 try{storage.setItem(STORAGE_KEY,text)}catch(e){throw new Error('Не удалось сохранить библиотеку. Возможно, память браузера заполнена или хранилище запрещено. Прежняя библиотека не изменена.',{cause:e})}
 return v;
}
const currentRevision=p=>p.revisions[p.revisions.length-1];
function newRevision(state,projectId,number,note){
 let revId=id();let snapshot=validSnapshot(state);
 snapshot.projectMeta={...projectMeta(snapshot.projectMeta),projectId,revisionId:revId};
 return {id:revId,number,createdAt:date(),note:string(note,500),state:snapshot};
}
export function saveProject(library,state,{name='',projectId=null,note=''}={}){
 const next=validateLibrary(library);
 let p=projectId?next.projects.find(p=>p.id===projectId):null;
 if(projectId)ensure(p&&!p.archivedAt,'Проект не найден или находится в архиве. Сохраните как новый.');
 const pName=string(name,200).trim()||string(state.name,200).trim();
 ensure(pName,'Введите название проекта.');
 if(!p){
  let pid=id(),createdAt=date();
  p={id:pid,name:pName,createdAt,updatedAt:createdAt,archivedAt:null,revisions:[newRevision(state,pid,1,note)]};
  next.projects.push(p);
 }else{
  p.name=pName;p.updatedAt=date();p.revisions.push(newRevision(state,p.id,currentRevision(p).number+1,note));
  p.revisions=p.revisions.slice(-MAX_REVISIONS);
 }
 return {library:next,project:p,revision:currentRevision(p)};
}
export function duplicateProject(library,projectId){
 const source=library.projects.find(p=>p.id===projectId);ensure(source,'Проект не найден.');
 const state=deep(currentRevision(source).state);state.projectMeta={...projectMeta(state.projectMeta),approved:false,quoteNumber:''};
 return saveProject(library,state,{name:(source.name+' — копия').slice(0,200),note:'Создан из проекта '+source.name});
}
export function archiveProject(library,projectId,archive=true){
 const next=validateLibrary(library);const p=next.projects.find(p=>p.id===projectId);ensure(p,'Проект не найден.');
 p.archivedAt=archive?date():null;p.updatedAt=date();return next;
}
export function mergeLibrary(base,incoming){
 const a=validateLibrary(base),b=validateLibrary(incoming);
 for(const p of b.projects){
  const found=a.projects.find(x=>x.id===p.id);
  if(!found){a.projects.push(p);continue}
  // Never overwrite conflicting projects, including divergent archive state.
  ensure(JSON.stringify(found)===JSON.stringify(p),'Совпадение ID с отличающимся содержимым. Импорт отменён: текущие проекты сохранены.');
 }
 return validateLibrary(a);
}
const productId={side:'AS-PANEL-WALL',front:'AS-PANEL-WALL',rear:'AS-PANEL-WALL',ceiling:'AS-PANEL-CEILING',trap:'AS-TRAP-CORNER',tube:'AS-TRAP-TUBE',tubeMembrane:'AS-TRAP-TUBE-MEMBRANE',tallPanel:'AS-PANEL-WALL-TALL',diffuser:'AS-DIFFUSER-SKYLINE',gobo:'AS-GOBO',screen:'AS-SCREEN',genvoice:'AS-GENVOICE',membraneMulti:'AS-MEMBRANE-MULTI'};
function productColor(s,k){return s.colors?.[k==='trap'||k==='tube'||k==='tubeMembrane'?'trap':k==='diffuser'?'diffuser':'panel']||null}
export function quoteData(state){
 const s=normalize(state),meta=projectMeta(s.projectMeta),e=getBudgetQuote(s);
 const lines=e.lines.map(l=>({k:l.id,q:l.qty,p:l.unitPrice,total:l.total,name:l.name,unit:l.unit,productId:productId[l.id]||'AS-'+l.id.toUpperCase(),zone:l.zone,
  dimensionsMm:Object.fromEntries(['w','h','d'].map(k=>[k,l.dimensions[k]===null?null:Math.round(l.dimensions[k]*1000)])),...(l.sections?{sections:l.sections,dimensionsScope:'one-leaf',projectedWidthMm:Math.round(l.projectedWidth*1000),projectedDepthMm:Math.round(l.projectedDepth*1000)}:{}),color:l.color||productColor(s,l.id),fabric:meta.fabrics[l.id]||l.fabric||null,link:meta.productLinks[l.id]||null}));
 const extras=Object.entries(COSTS).map(([k,label])=>({k,label,amount:meta.costs[k]}));
 const extraSum=extras.reduce((sum,x)=>sum+x.amount,0);
 return {meta,lines,itemOverrides:s.itemOverrides,extras,extraSum,budgetExpenses:e.expenses,knownTotal:e.knownTotal+extraSum,complete:e.missing.length===0,missing:e.missing.length,count:lines.reduce((sum,l)=>sum+l.q,0)};
}
export const approvalFingerprint=q=>JSON.stringify([q.itemOverrides||{},q.lines.map(({k,q,dimensionsMm,color,fabric,link,productId,sections})=>({k,q,dimensionsMm,color,fabric,link,productId,...(sections?{sections}:{})}))]);
export function productionSpec(state){
 const s=normalize(state),q=quoteData(s);
 ensure(q.meta.approved&&q.meta.approvalFingerprint===approvalFingerprint(q),'Комплектация изменилась или ещё не согласована. Отметьте согласование повторно.');
 ensure(q.lines.length,'Нет изделий для производства.');
 ensure(q.lines.every(l=>Object.values(l.dimensionsMm).every(x=>Number.isFinite(x)&&x>0)),'Укажите все размеры каждого изделия перед выгрузкой.');
 ensure(q.lines.every(l=>l.k==='diffuser'||l.k.startsWith('custom-')||l.fabric?.trim()),'Для каждого тканевого изделия укажите ткань перед выгрузкой.');
 return {schema:SPEC_SCHEMA,version:1,exportedAt:date(),mode:'manual-export-only',approval:'user-confirmed',projectId:q.meta.projectId||null,revisionId:q.meta.revisionId||null,
  projectName:s.name,room:{lengthMm:Math.round(s.L*1000),widthMm:Math.round(s.W*1000),heightMm:Math.round(s.H*1000)},
  client:{name:q.meta.clientName||null,contact:q.meta.contact||null,address:q.meta.address||null},
  source:'Acoustic Space — Акустический расчёт',note:'Подготовительный файл спецификации. Перед запуском проверить размеры, ткань, крепления, технологию; автоматической передачи и записи в производство нет.',
  pieceOverrides:q.itemOverrides,items:q.lines.map(l=>({lineId:l.k,productId:l.productId,name:l.name,zone:l.zone,quantity:l.q,unit:l.unit,
   dimensionsMm:l.dimensionsMm,...(l.sections?{sections:l.sections,dimensionsScope:l.dimensionsScope,projectedWidthMm:l.projectedWidthMm,projectedDepthMm:l.projectedDepthMm}:{}),fabric:l.fabric,color:l.color,reference:l.link,unitPriceRub:l.p,amountRub:l.total})),notes:q.meta.notes};
}
const localDate=x=>new Date(x).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
const safeFilename=s=>String(s||'project').replace(/[<>:"/\\|?*\x00-\x1f]+/g,'-').slice(0,90)||'project';
function downloadJSON(obj,name){const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function polygonArea(v){if(!Array.isArray(v)||v.length<3)return null;return Math.abs(v.reduce((a,p,i)=>{let q=v[(i+1)%v.length];return a+p.x*q.z-q.x*p.z},0))/20000}
export async function makeQuotePDF(state,getSceneImage){
 const s=normalize(state),q=quoteData(s),{jsPDF}=globalThis.jspdf||{};
 ensure(typeof jsPDF==='function','Модуль PDF недоступен. Перезагрузите страницу.');
 const response=await fetch(new URL('../vendor/DejaVuSans.ttf',import.meta.url));ensure(response.ok,'Не удалось загрузить шрифт PDF.');
 const buf=new Uint8Array(await response.arrayBuffer());let binary='';for(let i=0;i<buf.length;i+=8192)binary+=String.fromCharCode(...buf.subarray(i,i+8192));
 const doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
 doc.addFileToVFS('DejaVuSans.ttf',btoa(binary));doc.addFont('DejaVuSans.ttf','DejaVu','normal');doc.setFont('DejaVu');
 let y=0;
 const set=(size,color='#1f2c30')=>{doc.setFont('DejaVu');doc.setFontSize(size);doc.setTextColor(color)};
 function header(){
  doc.setFillColor('#17262a');doc.rect(0,0,210,29,'F');
  set(16,'#ffffff');doc.text('ACOUSTIC SPACE',14,14);set(9,'#b9d1c9');doc.text('АКУСТИЧЕСКОЕ ПРОЕКТИРОВАНИЕ  /  КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ',14,22);y=38;
 }
 function page(){doc.addPage();header()}
 function fit(h){if(y+h>280)page()}
 function text(t,size=10,color='#1f2c30'){
  if(!t)return;set(size,color);const lines=doc.splitTextToSize(String(t),182);let h=size*0.43;
  for(let l of lines){fit(h+1);set(size,color);doc.text(l,14,y);y+=h+1}y+=2;
 }
 function heading(t){fit(12);y+=3;doc.setDrawColor('#d2dfd8');doc.line(14,y-3,196,y-3);text(t,12,'#325b54')}
 function row(title,value){text(title+': '+value,10)}
 header();
 text('КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ'+(q.meta.quoteNumber?' № '+q.meta.quoteNumber:''),15);
 text(s.name,13);row('Дата',new Date().toLocaleDateString('ru-RU'));if(q.meta.validUntil)row('Действительно до',q.meta.validUntil);
 if(q.meta.clientName)row('Заказчик',q.meta.clientName);if(q.meta.contact)row('Контакты',q.meta.contact);if(q.meta.address)row('Объект',q.meta.address);
 row('Габариты помещения',s.L+' × '+s.W+' × '+s.H+' м');
 if(q.meta.includeRender&&typeof getSceneImage==='function'){
  try{
   const data=await getSceneImage();
   const img=typeof data==='string'?data:data?.dataURL;
   if(img&&/^data:image\/(png|jpeg|jpg);base64,/i.test(img)){
    const prop=doc.getImageProperties(img),w=Math.min(182,116*prop.width/prop.height),h=w*prop.height/prop.width;fit(h+8);doc.addImage(img,prop.fileType,14+(182-w)/2,y,w,h,undefined,'FAST');y+=h+6;text('Концептуальная визуализация, не фотография выполненных работ.',8,'#607776');
   }
  }catch{ text('Визуализация недоступна для включения в PDF.',8,'#607776');}
 }
 heading('Комплектация');
 for(const l of q.lines){
  row(l.name+' / '+l.zone,l.q+' '+l.unit+' × '+(l.p?currency(l.p):'цена уточняется')+' = '+(l.total!==null?currency(l.total):'не рассчитано'));
  text(Object.values(l.dimensionsMm).map(x=>x??'уточнить').join(' × ')+' мм • '+(l.fabric?'Ткань: '+l.fabric:'Ткань: не выбрана')+' • Цвет: '+(l.color||'не выбран'),8,'#607776');
 }
 heading('Дополнительные работы и расходы');
 for(const [k,x] of Object.entries(q.budgetExpenses))if(x)row(({install:'Монтаж (смета)',delivery:'Доставка (смета)',extras:'Доп. расходы (смета)'})[k]||k,currency(x));
 for(const x of q.extras)if(x.amount)row(x.label,currency(x.amount));
 if(!q.extraSum&&!Object.values(q.budgetExpenses).some(Boolean))text('Не учтены или не указаны. Уточнить до согласования.',9,'#607776');
 if(q.meta.costNotes)text(q.meta.costNotes);
 heading(q.complete?'Итог по указанным позициям':'Известная стоимость (не окончательная)');
 text(currency(q.knownTotal),20,'#325b54');
 if(!q.complete)text('Не указаны цены '+q.missing+' групп изделий. Итоговая стоимость будет уточнена.',10,'#947136');
 text('Стоимость рассчитана по введённым данным. Налоги, дополнительные работы, крепёж и условия оплаты требуют отдельного согласования, если не включены в смету.',9,'#607776');
 if(q.meta.includeAnalysis){
  heading('Расчётное акустическое состояние');
  const rt=rt60(s),before=rt60(s,true);text('Оценочное RT60, с (пустая / обработанная):',10);
  text(oct.map((f,i)=>f+' Гц: '+before[i].toFixed(2)+' / '+rt[i].toFixed(2)).join('; '),9);
  text('Модельные значения — не заменяют измерений в реальном помещении.',8,'#607776');
  const p=s.floorplan||s.floorPlan;if(p){heading('План помещения');let area=polygonArea(p.vertices);if(Number.isFinite(area))row('Площадь по контуру',area.toFixed(2)+' м²');if(Array.isArray(p.items))row('Объекты на плане',String(p.items.length));if(p.ceiling?.note)row('Примечание по потолку',p.ceiling.note)}
  const m=s.analysisPro||s.measurements||s.acousticsPro;
  if(m?.impulse?.samples?.length){heading('Импульсный отклик');row('Файл',m.impulse.name||'Импортированный отклик');row('Частота дискретизации',m.impulse.sampleRate+' Гц');row('Отсчёты',String(m.impulse.samples.length));}
  if(Array.isArray(m?.positions)&&m.positions.length)row('Позиции анализа',String(m.positions.filter(p=>p.enabled!==false).length));
  if(m){let datasets=m.measurements||m.datasets||m.curves||m.traces;if(plain(datasets))datasets=Object.values(datasets);if(Array.isArray(datasets)&&datasets.length){heading('Импортированные измерения');row('Количество наборов',String(datasets.length));for(const d of datasets.slice(0,8))text(d.name||d.label||'Набор измерений',9);text('Исходные измерения хранятся в проекте.',8,'#607776')}}
 }
 if(q.meta.notes){heading('Примечания и условия');text(q.meta.notes)}
 const count=doc.getNumberOfPages();for(let i=1;i<=count;i++){doc.setPage(i);set(8,'#607776');doc.text('ACOUSTIC SPACE  ·  '+i+' / '+count,14,290)}
 doc.save(safeFilename('КП-'+(q.meta.quoteNumber||s.name))+'.pdf');return q;
}

export function mountProjectHub(container,{getState,updateState,loadState,notify=()=>{},getSceneImage}={}){
 ensure(container&&typeof getState==='function'&&typeof updateState==='function'&&typeof loadState==='function','Недоступно подключение библиотеки.');
 container.classList.add('project-hub');
 let library=emptyLibrary(),storageError=null,selected=null,showArchived=false,revisionNote='';
 const say=(m,error=false)=>{const a=container.querySelector('[data-ph-status]');if(a){a.textContent=m;a.dataset.error=error?'1':'0'}notify(m)};
 try{library=readLibrary(localStorage)}catch(e){storageError=e.message}
 let state=()=>getState(),meta=()=>projectMeta(state().projectMeta);
 const setMeta=(patch)=>updateState({projectMeta:{...meta(),...patch}});
 const saved=()=>library.projects.find(x=>x.id===meta().projectId);
 const selectedProject=()=>library.projects.find(x=>x.id===selected)||saved();
 function persist(next){ensure(!storageError,'Локальное хранилище недоступно: '+storageError);library=writeLibrary(localStorage,next)}
 const form=(k,label,value,type='text')=>'<label class="ph-field">'+esc(label)+'<input type="'+type+'" data-ph-meta="'+k+'" value="'+esc(value)+'"></label>';
 const button=(action,label,disabled=false,extra='')=>'<button type="button" class="ph-btn '+extra+'" data-ph-action="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 function render(){
  const m=meta(),p=selectedProject(),active=saved(),q=quoteData(state());
  let names=library.projects.filter(x=>showArchived||!x.archivedAt).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));
  container.innerHTML=`<section class="ph-card"><h3>Проекты клиентов</h3><p class="ph-sub">Локальная библиотека этого браузера. До 30 последних версий каждого проекта. Сохраняйте резервную копию JSON отдельно. Данные не отправляются на сервер.</p>
  ${storageError?'<p class="ph-warn">'+esc(storageError)+'</p>':''}
  <label class="ph-field">Название проекта<input data-ph-name maxlength="200" value="${esc(active?.name||state().name||'')}"></label>
  <label class="ph-field">Комментарий к новой версии<input data-ph-note maxlength="500" value="${esc(revisionNote)}"></label>
  <div class="ph-actions">${button('save','Сохранить версию',!!storageError||!active||!!active.archivedAt)}${button('new','Сохранить как новый',!!storageError)}</div>
  <label class="ph-check"><input type="checkbox" data-ph-archived ${showArchived?'checked':''}> Показать архив</label>
  <label class="ph-field">Выбрать проект<select data-ph-select><option value="">Не выбран</option>${names.map(x=>'<option value="'+esc(x.id)+'" '+(p?.id===x.id?'selected':'')+'>'+esc(x.name)+(x.archivedAt?' [архив]':'')+'</option>').join('')}</select></label>
  ${p?`<p class="ph-sub">Обновлён: ${esc(localDate(p.updatedAt))} · версий: ${p.revisions.length}${p.archivedAt?' · Архив':''}</p>
  <label class="ph-field">Версия<select data-ph-version>${[...p.revisions].reverse().map(r=>'<option value="'+esc(r.id)+'">№'+r.number+' · '+esc(localDate(r.createdAt))+(r.note?' · '+esc(r.note):'')+'</option>').join('')}</select></label>
  <div class="ph-actions">${button('open','Открыть выбранную версию')}${button('duplicate','Дублировать',!!storageError)}${button(p.archivedAt?'restore':'archive',p.archivedAt?'Восстановить':'В архив',!!storageError)}</div>`:''}
  <div class="ph-actions">${button('export','Резервная копия JSON',!!storageError)}${button('import','Импорт библиотеки',!!storageError)}<input type="file" accept=".json,application/json" hidden data-ph-file></div>
  </section>
  <section class="ph-card"><h3>Коммерческое предложение</h3><p class="ph-sub">Метаданные относятся только к текущей комнате. Сохраняйте их как версию проекта.</p>
  <div class="ph-grid">${form('clientName','Заказчик',m.clientName)}${form('contact','Контакты',m.contact)}${form('address','Адрес объекта',m.address)}${form('quoteNumber','Номер КП',m.quoteNumber)}${form('validUntil','Действительно до',m.validUntil,'date')}</div>
  <h4>Дополнительные суммы к цене изделий, ₽</h4><p class="ph-sub">Вводите только расходы и работы, ещё не включённые в цену изделий и основную смету. Нулевое значение не означает, что работа бесплатна.</p>
  <div class="ph-grid">${q.extras.map(x=>'<label class="ph-field">'+esc(x.label)+'<input type="number" min="0" max="1000000000" step="0.01" data-ph-cost="'+x.k+'" value="'+x.amount+'"></label>').join('')}</div>
  <label class="ph-field">Что включено в расчёт<textarea data-ph-meta="costNotes" maxlength="600">${esc(m.costNotes)}</textarea></label>
  <label class="ph-field">Примечания / условия<textarea data-ph-meta="notes" maxlength="2500">${esc(m.notes)}</textarea></label>
  <p class="ph-total">${q.complete?'Итого по указанным позициям':'Известная стоимость (не финальная)'}: <strong>${esc(currency(q.knownTotal))}</strong></p>
  ${q.missing?'<p class="ph-warn">Без цены: '+q.missing+' групп изделий.</p>':''}
  <label class="ph-check"><input type="checkbox" data-ph-meta="includeRender" ${m.includeRender?'checked':''}> Включить визуализацию</label><label class="ph-check"><input type="checkbox" data-ph-meta="includeAnalysis" ${m.includeAnalysis?'checked':''}> Включить расчёт и доступное резюме плана/измерений</label>
  <div class="ph-actions">${button('pdf','Скачать КП (PDF)',false,'ph-primary')}</div>
  </section>
  <section class="ph-card"><h3>Спецификация в производство</h3><p class="ph-sub">Экспорт для ручного согласования. Нет отправки на сервер, автоматической синхронизации, создания заказа или списания материалов.</p>
  ${q.lines.length?q.lines.map(l=>'<div class="ph-line"><strong>'+esc(l.name)+' · '+l.q+' '+esc(l.unit)+'</strong><small>'+Object.values(l.dimensionsMm).map(x=>x??'уточнить').join(' × ')+' мм · '+esc(l.productId)+'</small><label class="ph-field">Ткань<input data-ph-fabric="'+l.k+'" maxlength="100" value="'+esc(l.fabric||'')+'" placeholder="Тип, артикул и цвет"></label><label class="ph-field">Ссылка / референс<input data-ph-link="'+l.k+'" maxlength="500" value="'+esc(m.productLinks[l.k]||'')+'"></label></div>').join(''):'<p class="ph-sub">Добавьте изделия в проекте.</p>'}
  <label class="ph-check"><input type="checkbox" data-ph-meta="approved" ${m.approved&&m.approvalFingerprint===approvalFingerprint(q)?'checked':''}> Комплектация проверена и согласована мной для подготовки производства</label>
  <div class="ph-actions">${button('spec','Экспорт спецификации (JSON)',!q.lines.length)}</div></section>
  <p data-ph-status class="ph-status" role="status" aria-live="polite"></p>`;
 }
 const handleChange=e=>{
   let el=e.target,d=el.dataset;
   try{
    if(own(d,'phSelect')){selected=el.value||null;render();return}
    if(own(d,'phNote')){revisionNote=el.value;return}
    if(own(d,'phArchived')){showArchived=el.checked;render();return}
    if(own(d,'phMeta')){if(d.phMeta==='approved')setMeta({approved:el.checked,approvalFingerprint:el.checked?approvalFingerprint(quoteData(state())):''});else setMeta({[d.phMeta]:el.type==='checkbox'?el.checked:el.value});return}
    if(own(d,'phCost')){setMeta({costs:{...meta().costs,[d.phCost]:Math.min(1e9,Math.max(0,Number(el.value)||0))}});let q=quoteData(state());container.querySelector('.ph-total strong').textContent=currency(q.knownTotal);return}
    if(own(d,'phFabric')){setMeta({fabrics:{...meta().fabrics,[d.phFabric]:el.value},approved:false});let check=container.querySelector('[data-ph-meta="approved"]');if(check)check.checked=false;return}
    if(own(d,'phLink')){setMeta({productLinks:{...meta().productLinks,[d.phLink]:el.value},approved:false});let check=container.querySelector('[data-ph-meta="approved"]');if(check)check.checked=false;return}
    if(own(d,'phFile')&&el.files?.[0]){
     const file=el.files[0];el.value='';
     (async()=>{ensure(file.size<=MAX_FILE,'Слишком большой файл библиотеки.');const imported=validateLibrary(JSON.parse(await file.text()));const next=mergeLibrary(library,imported);persist(next);render();say('Импорт выполнен. Всего проектов: '+library.projects.length);})().catch(err=>say(err.message,true));
    }
   }catch(err){say(err.message,true)}
 };
 async function click(e){
  const btn=e.target.closest('[data-ph-action]');if(!btn||btn.disabled)return;
  const action=btn.dataset.phAction,p=selectedProject();
  try{
   if(action==='import'){container.querySelector('[data-ph-file]').click();return}
   if(action==='export'){downloadJSON(library,'acoustic-space-projects-'+date().slice(0,10)+'.json');say('Резервная копия библиотеки выгружена.');return}
   if(action==='pdf'){btn.disabled=true;btn.textContent='Подготовка PDF…';try{await makeQuotePDF(state(),getSceneImage);say('Коммерческое предложение выгружено.')}finally{btn.disabled=false;btn.textContent='Скачать КП (PDF)'}return}
   if(action==='spec'){downloadJSON(productionSpec(state()),safeFilename('Спецификация-'+state().name)+'.json');say('Спецификация выгружена. Передачи в производство не было.');return}
   if(action==='save'||action==='new'){
    const name=container.querySelector('[data-ph-name]').value;const note=container.querySelector('[data-ph-note]').value;
    const r=saveProject(library,state(),{name,note,projectId:action==='save'?saved()?.id:null});persist(r.library);selected=r.project.id;revisionNote='';
    setMeta(r.revision.state.projectMeta);render();say('Сохранена версия №'+r.revision.number);return;
   }
   ensure(p,'Выберите проект.');
   if(action==='open'){
    const r=p.revisions.find(x=>x.id===container.querySelector('[data-ph-version]').value);ensure(r,'Версия не найдена.');
    if(!globalThis.confirm('Открыть выбранную версию? Несохранённые изменения текущей комнаты будут заменены.'))return;
    const snapshot=deep(r.state);snapshot.projectMeta={...projectMeta(snapshot.projectMeta),projectId:p.id,revisionId:r.id};loadState(snapshot);render();say('Открыта версия №'+r.number);return;
   }
   if(action==='duplicate'){const r=duplicateProject(library,p.id);persist(r.library);selected=r.project.id;render();say('Создана отдельная копия. Исходный проект сохранён.');return}
   if(action==='archive'||action==='restore'){persist(archiveProject(library,p.id,action==='archive'));if(action==='archive')showArchived=true;render();say(action==='archive'?'Проект в архиве. Его можно восстановить.':'Проект восстановлен.');return}
  }catch(err){say(err.message,true)}
 }
 container.addEventListener('change',handleChange);container.addEventListener('click',click);render();
 return {refresh:render,destroy(){container.removeEventListener('change',handleChange);container.removeEventListener('click',click)}};
}
