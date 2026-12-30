import {initial,normalize,rt60,acousticLayout} from './model.js';
import {normalizeBudgetPro,getBudgetQuote} from './budget-pro.js';
import {normalizePlan} from './floorplan.js';
import {normalizeSurroundPro} from './surround-pro.js';
export const CONTACT_URL=new URL('/contacts',location.origin).href;
export const SITE_ORIGIN=location.origin;
export const LAB_ORIGIN='https://acoustic-space-3d-lab.adeptcord512.chatgpt.site';
export const MESSAGE_TYPE='acoustic-space:lead-draft:v1';
export const ACK_TYPE='acoustic-space:lead-ack:v1';
const MAX_PDF=3*1024*1024,MAX_JSON=512*1024;
const PURPOSE={studio:'Студия звукозаписи',hifi:'Hi-Fi комната',cinema:'Кинозал'};
const clean=(value,max=300)=>String(value??'').replace(/[\x00-\x09\x0b-\x1f\x7f]/g,' ').trim().slice(0,max);
const deep=o=>JSON.parse(JSON.stringify(o));
const fmt=v=>Number(v).toLocaleString('ru-RU',{maximumFractionDigits:2});
const money=v=>fmt(v)+' ₽';
const id=()=>globalThis.crypto?.randomUUID?.()||'as-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);

// A consultation snapshot is deliberately narrower than a full backup: no client
// directory, contacts, addresses, internal project notes, uploaded REW files,
// floorplan background image, previous projects or cached design renders.
export function consultationSnapshot(raw){
 const s=normalize(raw),room={};
 for(const k of Object.keys(initial()))room[k]=deep(s[k]);
 // A normalized v2 catalog may deliberately omit a price. Keep the migration
 // marker so reopening the editable estimate does not restore default prices.
 if([2,3].includes(s.avitoPricesVersion))room.avitoPricesVersion=s.avitoPricesVersion;
 if(s.avitoPricesVersion===3&&typeof s.siteCatalogRevision==='string')room.siteCatalogRevision=s.siteCatalogRevision;
 room.name=clean(room.name,80)||'Акустический проект';
 const b=normalizeBudgetPro(s);b.baseline=null;
 for(const p of Object.values(b.catalog)){delete p.notes;delete p.reference;}
 room.budgetPro=b;
 // Blueprint photos can contain personal details. The editable geometry is kept.
 if(s.floorplan){const p=normalizePlan(s.floorplan,s);p.background=null;delete p.autoKey;p.ceiling.note='';for(const item of p.items)item.note='';room.floorplan=p;}
 if(s.surroundPro)room.surroundPro=normalizeSurroundPro(s,s.surroundPro);
 room.visualMode=['model','custom','surround'].includes(s.visualMode)?s.visualMode:'model';
 room.view='room';room.camera='orbit';
 return room;
}
export function makeConsultation(raw,{name,comment=''}={}){
 const room=consultationSnapshot(raw);if(name!==undefined)room.name=clean(name,80)||'Акустический проект';
 const q=getBudgetQuote(room),layout=acousticLayout(room),type=PURPOSE[room.type]||'Акустический проект';
 const estimate=q.total!==null?money(q.total):money(q.knownTotal)+' (без цен '+q.missing.length+' поз.)';
 return {id:id(),createdAt:new Date().toISOString(),room,name:room.name,comment:clean(comment,1500),summary:{type,L:room.L,W:room.W,H:room.H,area:room.L*room.W,system:room.system,speaker:clean(room.speakerModel||'',100),seatType:room.seatType,placementCount:layout.placed.length,unplacedCount:layout.unplaced.length,rt500:rt60(room)[2],knownTotal:q.knownTotal,total:q.total,missing:q.missing.length,estimate,lines:q.lines.filter(x=>x.qty>0).map(x=>({name:clean(x.name,120),qty:x.qty,unit:x.unit,total:x.total})),customGeometry:room.visualMode==='custom',surround:room.visualMode==='surround'?room.surroundPro?.layout:null}};
}
export function consultationText(d){const s=d.summary;return [
 'Акустический проект Acoustic Space: '+d.name,
 s.type+' · '+fmt(s.L)+' × '+fmt(s.W)+' × '+fmt(s.H)+' м; '+fmt(s.area)+' м²',
 'Звуковая система: '+(s.surround||s.system)+(s.speaker?' · '+s.speaker:''),
 'Размещено акустических изделий: '+s.placementCount+(s.unplacedCount?' (не размещено: '+s.unplacedCount+')':''),
 'Прогноз RT60 (500 Гц): '+fmt(s.rt500)+' с',
 'Смета: '+s.estimate,
 ...(s.customGeometry?['Непрямоугольная геометрия: схема проекта, акустический расчёт приближённый.']:[]),
 'Комплектация: '+(s.lines.length?s.lines.map(x=>x.name+' × '+x.qty+' '+x.unit).join('; '):'без изделий'),
 d.comment?'Комментарий: '+d.comment:'',
 'Расчёт предварительный. Итоговые цены и эффект уточняются специалистом.'
 ].filter(Boolean).join('\n');}
const safeFilename=(name)=>clean(name,80).replace(/[\\/:*?"<>|.\s]+/g,'-').replace(/^-+|-+$/g,'')||'project';
export function consultationJSON(d){return JSON.stringify({format:'acoustic-space-room',schemaVersion:1,room:d.room,consultation:{id:d.id,createdAt:d.createdAt,comment:d.comment,summary:d.summary}},null,2);}
export async function makeLeadFiles(d,{capture,createReport}){
 let image=null;try{image=await capture?.(d.room)||null;}catch(e){console.warn('3D-превью консультации недоступно',e);}
 const report=await createReport({state:d.room,image});
 const pdf=new Blob([report.output('arraybuffer')],{type:'application/pdf'}),json=new Blob([consultationJSON(d)],{type:'application/json'});
 if(pdf.size<64||pdf.size>MAX_PDF||json.size>MAX_JSON)throw Error('Файлы проекта превышают допустимый размер.');
 const base='Acoustic-Space-'+safeFilename(d.name);return {pdf,json,pdfName:base+'.pdf',jsonName:base+'.json',hasRender:!!image};
}
// Do not leak data to an arbitrary parent frame. Only the exact official origin
// is eligible; if referrer policy hides it, use the manual PDF fallback.
export function eligibleLeadParent(win=window,referrer=document.referrer){try{return win.parent!==win&&new URL(referrer).origin===SITE_ORIGIN;}catch{return false;}}
export function makeLeadMessage(d,f){return {type:MESSAGE_TYPE,requestId:id(),consent:true,draft:{id:d.id,createdAt:d.createdAt,name:d.name,comment:d.comment,summary:d.summary,text:consultationText(d)},files:{pdf:f.pdf,pdfName:f.pdfName,json:f.json,jsonName:f.jsonName}};}
export function isValidLeadMessage(m){if(!m||m.type!==MESSAGE_TYPE||m.consent!==true||typeof m.requestId!=='string'||!/^[a-zA-Z0-9_-]{1,120}$/.test(m.requestId))return false;
 const f=m.files,d=m.draft,blob=(x,type,min,max)=>x instanceof Blob&&x.type===type&&x.size>=min&&x.size<=max;
 return !!d&&typeof d.id==='string'&&d.id.length<=120&&typeof d.name==='string'&&d.name.length<=80&&typeof d.comment==='string'&&d.comment.length<=1500&&typeof d.text==='string'&&d.text.length<=20000&&!!d.summary&&Number.isFinite(d.summary.L)&&Number.isFinite(d.summary.W)&&Number.isFinite(d.summary.H)&&!!f&&blob(f.pdf,'application/pdf',64,MAX_PDF)&&blob(f.json,'application/json',2,MAX_JSON)&&typeof f.pdfName==='string'&&/^Acoustic-Space-[^\\/:*?"<>|\x00-\x1f]{1,100}\.pdf$/.test(f.pdfName)&&typeof f.jsonName==='string'&&/^Acoustic-Space-[^\\/:*?"<>|\x00-\x1f]{1,100}\.json$/.test(f.jsonName);
}
export function sendLeadDraft(d,f,{win=window,referrer=document.referrer,timeout=5000}={}){
 if(!eligibleLeadParent(win,referrer))return Promise.resolve({ok:false,reason:'Встроенная форма сайта не подключена.'});
 const msg=makeLeadMessage(d,f);if(!isValidLeadMessage(msg))return Promise.resolve({ok:false,reason:'Некорректный файл проекта.'});
 return new Promise(resolve=>{let settled=false,timer;const stop=result=>{if(settled)return;settled=true;clearTimeout(timer);win.removeEventListener('message',onMessage);resolve(result);};const onMessage=e=>{if(e.origin!==SITE_ORIGIN||e.source!==win.parent||e.data?.type!==ACK_TYPE||e.data.requestId!==msg.requestId)return;stop(e.data.ok===true?{ok:true,reason:''}:{ok:false,reason:clean(e.data.reason,200)||'Не удалось подготовить форму.'});};win.addEventListener('message',onMessage);timer=setTimeout(()=>stop({ok:false,reason:'Сайт не подтвердил получение проекта.'}),timeout);try{win.parent.postMessage(msg,SITE_ORIGIN);}catch{stop({ok:false,reason:'Не удалось передать файлы.'});}});
}
// Receiver for the future website's own JavaScript. Only register with the
// exact configured frame and origin. stageDraft MUST populate/confirm the form,
// not submit it; the visitor will explicitly consent and submit there.
export function installConsultationReceiver({win=window,frameWindow,origin=LAB_ORIGIN,stageDraft}){
 if(!frameWindow||typeof stageDraft!=='function'||![LAB_ORIGIN,SITE_ORIGIN].includes(origin))throw Error('Укажите доверенный источник и обработчик формы.');
 const seen=new Set();let busy=false;
 const onMessage=async e=>{if(e.origin!==origin||e.source!==frameWindow||e.data?.type!==MESSAGE_TYPE||!isValidLeadMessage(e.data))return;const m=e.data;if(seen.has(m.requestId)||busy)return;busy=true;seen.add(m.requestId);if(seen.size>100)seen.delete(seen.values().next().value);let ok=false,reason='';try{ok=(await stageDraft({draft:m.draft,files:m.files}))===true;if(!ok)reason='Форма не подтвердила добавление файлов.';}catch{reason='Не удалось подготовить форму сайта.';}finally{busy=false;try{frameWindow.postMessage({type:ACK_TYPE,requestId:m.requestId,ok,reason},origin);}catch{}}};win.addEventListener('message',onMessage);return ()=>win.removeEventListener('message',onMessage);
}
function objectURL(blob){return URL.createObjectURL(blob);}
export function installConsultationDialog({getState,capture,createReport,notify=()=>{}}){
 // The viewer remains private; no remote requests are made during PDF creation.
 const dlg=document.createElement('dialog');dlg.id='consultationDialog';dlg.className='setup-dialog consultation-dialog';dlg.setAttribute('aria-labelledby','consultTitle');
 dlg.innerHTML=`<div class="consult-shell"><header class="consult-head"><div><small>ACOUSTIC SPACE / КОНСУЛЬТАЦИЯ</small><h2 id="consultTitle">Ваш проект для специалиста</h2></div><button type="button" class="ghost" data-close aria-label="Закрыть окно">×</button></header><p>Сформируем PDF с 3D-визуализацией, акустикой и составом изделий, а также редактируемый проект JSON.</p><div data-project-summary class="consult-summary" aria-label="Параметры проекта"></div><label class="field"><span>Комментарий к проекту (необязательно)</span><textarea rows="3" data-comment maxlength="1500" placeholder="Например: сохранить цвет стен, уточнить стоимость монтажа"></textarea></label><div class="consult-status" data-status role="status" aria-live="polite"></div><div class="consult-files"><a data-file="pdf" class="ghost" hidden>Скачать PDF</a><a data-file="json" class="ghost" hidden>Скачать JSON</a><a data-file="preview" class="ghost" target="_blank" rel="noopener" hidden>Посмотреть PDF</a><button type="button" class="ghost" data-copy>Копировать описание проекта</button></div><div data-bridge hidden><label class="consult-check"><input type="checkbox" data-consent><span>Передать данные этого проекта и вложения в форму заявки на сайте Acoustic Space. Отправка заявки произойдёт только при моём подтверждении на сайте.</span></label><button class="primary" type="button" data-stage disabled>Передать в форму сайта</button></div><div class="consult-manual"><strong>Форма заявки Acoustic Space</strong><p data-fallback>Пока калькулятор работает на отдельном сайте: скачайте PDF (и JSON по желанию), откройте форму и прикрепите файлы. Имя, телефон, согласие и отправка заполняются на сайте вручную.</p><a class="primary consult-contact" href="${CONTACT_URL}" target="_blank" rel="noopener noreferrer">Открыть форму заявки</a></div><p class="consult-privacy">Отчёт не включает сохранённые контакты, внутренние заметки, загруженные замеры REW и фото-чертёж подложки. Название проекта и ваш комментарий включаются в пакет; проверьте их перед передачей. Никакая заявка не отправляется автоматически. Расчёт предварительный.</p></div>`;
 document.body.append(dlg);const $=q=>dlg.querySelector(q),status=$('[data-status]'),summary=$('[data-project-summary]'),comment=$('[data-comment]'),consent=$('[data-consent]'),stage=$('[data-stage]');
 let active=null,files=null,urls=[],gen=0,busy=false,bridge=false;
 const reportStatus=(t,kind='info')=>{status.textContent=t;status.dataset.kind=kind;};
 const cleanURLs=()=>{for(const url of urls)URL.revokeObjectURL(url);urls=[];for(const link of dlg.querySelectorAll('[data-file]')){link.hidden=true;link.removeAttribute('href');}};
 const setLink=(key,blob,name)=>{const a=$('[data-file="'+key+'"]'),previous=a.href;if(previous.startsWith('blob:')){URL.revokeObjectURL(previous);urls=urls.filter(x=>x!==previous);}const url=objectURL(blob);urls.push(url);a.href=url;if(name)a.download=name;else a.removeAttribute('download');a.hidden=false;};
 const setStage=()=>{stage.disabled=!(bridge&&files?.pdf&&files?.json&&consent.checked&&!busy);};
 const updateJSON=()=>{if(!active)return;active.comment=clean(comment.value,1500);const blob=new Blob([consultationJSON(active)],{type:'application/json'});if(blob.size>MAX_JSON){reportStatus('Файл проекта слишком большой.','error');if(files)delete files.json;setStage();return;}const base='Acoustic-Space-'+safeFilename(active.name);files={...files,json:blob,jsonName:base+'.json'};setLink('json',blob,files.jsonName);setStage();};
 const paintSummary=()=>{summary.textContent='';for(const line of [['Проект',active.name],['Назначение',active.summary.type],['Помещение',fmt(active.summary.L)+' × '+fmt(active.summary.W)+' × '+fmt(active.summary.H)+' м'],['Система',active.summary.surround||active.summary.system],['Изделия',String(active.summary.placementCount)+(active.summary.unplacedCount?' / '+active.summary.unplacedCount+' не размещено':'')],['Смета',active.summary.estimate]]){const row=document.createElement('div'),label=document.createElement('small'),val=document.createElement('b');label.textContent=line[0];val.textContent=line[1];row.append(label,val);summary.append(row);}};
 async function open(){
  if(dlg.open)return;const task=++gen;cleanURLs();active=null;files=null;busy=false;comment.value='';consent.checked=false;bridge=eligibleLeadParent();$('[data-bridge]').hidden=!bridge;$('[data-fallback]').textContent=bridge?'Если автоматическая передача недоступна, скачайте файлы и прикрепите их на сайте вручную.':'Пока калькулятор работает на отдельном сайте: скачайте PDF (и JSON по желанию), откройте форму и прикрепите файлы. Имя, телефон, согласие и отправка заполняются на сайте вручную.';setStage();summary.textContent='';reportStatus('Подготавливаем проект…');dlg.showModal();
  try{active=makeConsultation(getState());paintSummary();updateJSON();const f=await makeLeadFiles(active,{capture,createReport});if(task!==gen||!dlg.open)return;files={...f};updateJSON();setLink('pdf',files.pdf,files.pdfName);setLink('preview',files.pdf);reportStatus(f.hasRender?'PDF с 3D-визуализацией и JSON готовы.':'PDF со схемой и расчётами, JSON готовы. 3D-изображение недоступно.','success');setStage();}catch(e){if(task!==gen||!dlg.open)return;console.error(e);reportStatus('Не удалось создать PDF. Можно скачать проект JSON и перейти в форму заявки.','error');setStage();}
 }
 dlg.addEventListener('close',()=>{gen++;cleanURLs();active=null;files=null;busy=false;});$('[data-close]').onclick=()=>dlg.close();comment.addEventListener('input',updateJSON);consent.onchange=setStage;
 $('[data-copy]').onclick=async()=>{if(!active)return;const text=consultationText(active);try{await navigator.clipboard.writeText(text);notify('Описание проекта скопировано.');reportStatus('Описание проекта скопировано. Его можно вставить в заявку.','success');}catch{const t=document.createElement('textarea');t.value=text;t.readOnly=true;t.setAttribute('aria-label','Описание проекта для копирования');summary.after(t);t.select();notify('Скопируйте выделенный текст.');}};
 stage.onclick=async()=>{if(!active||!files?.pdf||!files?.json||!consent.checked||busy||!bridge)return;const task=gen;busy=true;setStage();reportStatus('Передаём проект в форму сайта…');const result=await sendLeadDraft(active,files);if(gen!==task||!dlg.open)return;busy=false;setStage();if(result.ok){reportStatus('Проект добавлен в форму сайта. Проверьте вложения, заполните контакты и подтвердите отправку на сайте.','success');stage.disabled=true;}else reportStatus(result.reason+' Скачайте вложения и добавьте их вручную.','error');};
 // Preserve ordinary link behavior as progressive enhancement if this module
 // fails before initialization (e.g. unsupported old browser).
 document.addEventListener('click',e=>{const link=e.target.closest?.('a.notice-contact,a.contact-cta,[data-consultation]');if(!link||link.href&&link.href!==CONTACT_URL||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();open();});
 return {open,close:()=>dlg.close()};
}
