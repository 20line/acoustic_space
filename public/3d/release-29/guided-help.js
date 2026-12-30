/** Optional, non-blocking guidance. No room values or project contents are modified. */
const helpSeenKey='acoustic-lab-help-offer-v1';
const readSeen=()=>{try{return localStorage.getItem(helpSeenKey)==='1';}catch{return false;}};
const markSeen=()=>{try{localStorage.setItem(helpSeenKey,'1');}catch{}};
const steps=[
 {title:'Задайте размеры и назначение',body:'Начните с длины, ширины и высоты комнаты. Выберите студию, Hi-Fi или кинозал. После каждого изменения вы увидите новый расчёт.',selector:'#stepControls .field-row',step:0},
 {title:'Управляйте комнатой в 3D',body:'Потяните пол или свободную стену, чтобы повернуть вид. Нажмите колонку, мебель или акустическое изделие, чтобы выделить его. Перемещайте выбранный объект; колесо и кнопки +/− меняют масштаб.',selector:'#stage',step:1},
 {title:'Добавляйте акустические изделия',body:'Откройте каталог в разделе «Обработка» либо воспользуйтесь быстрыми действиями у 3D. Выберите изделие и место установки. Комплектацию и цены можно корректировать.',selector:'#stepControls [data-acoustic-drawer]',step:2},
 {title:'Проверяйте эффект',body:'Сравните акустические графики до и после. Карта баса показывает распределение по комнате, а RT60 — оценку времени затухания. Это модель, не измерение.',selector:'.analysis',step:3},
 {title:'Сохраните проект и получите совет',body:'«Сохранить» скачивает редактируемый JSON. PDF-отчёт можно показать специалисту. Чтобы начать с чистого листа, используйте отдельную кнопку «Начать проект заново»: она сначала попросит подтверждение.',selector:'#save',step:3}
];
export function installGuidedHelp({getModule,switchModule,setStep,onReset,onSetup,onExport,fresh}){
  const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href=new URL('../guided-help.css?v=29',import.meta.url).href;document.head.append(sheet);
  const actions=document.querySelector('body>header .actions'),help=document.createElement('button');help.type='button';help.id='guideHelp';help.textContent='? Подсказки';help.setAttribute('aria-controls','guidedHelp');actions.append(help);
  const reset=document.getElementById('newProject');reset.textContent='Начать проект заново';reset.classList.add('new-project-action');
  // One clearly labeled global reset. Remove the ambiguous icon in the sidebar.
  const sidebarReset=document.getElementById('reset');sidebarReset.hidden=true;
  const setupCancel=document.getElementById('setupExample');setupCancel.textContent='Отмена';
  const diameter=document.querySelector('#setupForm [name=monitorInches]');
  for(const n of [3,4,5,5.25,6,6.5,7,8,10,12,15]){
    if(!Array.from(diameter.options).some(o=>+o.value===n))diameter.add(new Option(String(n).replace('.',',')+'″',String(n)));
  }
  Array.from(diameter.options).forEach(o=>{o.value=String(Number(o.value));o.textContent=o.value.replace('.',',')+'″';});
  Array.from(diameter.options).sort((a,b)=>+a.value-+b.value).forEach(o=>diameter.append(o));
  const resetDialog=document.createElement('dialog');resetDialog.id='restartDialog';resetDialog.className='setup-dialog';resetDialog.setAttribute('aria-labelledby','restartTitle');
  resetDialog.innerHTML='<div class="setup-body"><div class="setup-eyebrow">НОВЫЙ ПРОЕКТ</div><h2 id="restartTitle">Начать проект заново?</h2><p class="setup-desc">Текущий локальный проект, его расстановка и настройки будут заменены новым. При необходимости скачайте JSON перед продолжением.</p><button id="restartDownload" type="button">Скачать текущий проект JSON</button><button id="restartCustom" type="button">Задать размеры новой комнаты</button><div class="setup-actions"><button id="restartCancel" type="button">Отмена</button><button id="restartConfirm" type="button" class="primary">Начать заново</button></div></div>';
  document.body.append(resetDialog);
  function openRestart(){if(!resetDialog.open)resetDialog.showModal();}
  reset.onclick=openRestart;sidebarReset.onclick=openRestart;
  resetDialog.querySelector('#restartCancel').onclick=()=>resetDialog.close();
  resetDialog.querySelector('#restartDownload').onclick=onExport;
  resetDialog.querySelector('#restartCustom').onclick=()=>{resetDialog.close();onSetup();};
  resetDialog.querySelector('#restartConfirm').onclick=()=>{resetDialog.close();close();onReset();};
  const card=document.createElement('section');card.id='guidedHelp';card.className='guided-help';card.hidden=true;card.setAttribute('aria-label','Подсказки по работе с калькулятором');document.body.append(card);
  let current=-1,highlight=null;
  function clearHighlight(){if(highlight)highlight.classList.remove('guided-highlight');highlight=null;}
  function close(){card.hidden=true;clearHighlight();markSeen();help.setAttribute('aria-expanded','false');help.textContent='? Подсказки';}
  function showWelcome(){current=-1;card.hidden=false;card.innerHTML='<div class="guided-head"><span>БЫСТРЫЙ СТАРТ</span><button data-guide="close" aria-label="Закрыть подсказку">×</button></div><b>Включить подсказки?</b><p>Комната уже готова к работе. Короткая экскурсия покажет основные возможности, а ваши данные останутся неизменными.</p><div class="guided-actions"><button data-guide="close">Не сейчас</button><button class="primary" data-guide="start">Показать как</button></div>';help.setAttribute('aria-expanded','true');}
  function go(n){
    if(n>=steps.length){close();return;}
    current=Math.max(0,n);const s=steps[current];markSeen();clearHighlight();
    if(getModule()!=='lab')switchModule('lab');
    setStep(s.step,false);
    card.hidden=false;help.textContent='? Скрыть подсказки';help.setAttribute('aria-expanded','true');
    card.innerHTML='<div class="guided-head"><span>ПОДСКАЗКА '+(current+1)+' ИЗ '+steps.length+'</span><button data-guide="close" aria-label="Выйти из обучения">×</button></div><div class="guided-progress" role="progressbar" aria-valuenow="'+(current+1)+'" aria-valuemin="0" aria-valuemax="'+steps.length+'"><i style="width:'+((current+1)/steps.length*100)+'%"></i></div><b>'+s.title+'</b><p>'+s.body+'</p><div class="guided-actions">'+(current?'<button data-guide="back">Назад</button>':'<button data-guide="close">Выйти</button>')+'<button class="primary" data-guide="next">'+(current===steps.length-1?'Готово':'Далее')+'</button></div>';
    requestAnimationFrame(()=>{if(card.hidden||current!==n)return;highlight=document.querySelector(s.selector);if(highlight){highlight.classList.add('guided-highlight');highlight.scrollIntoView({block:'start',behavior:'smooth'});}});
  }
  card.addEventListener('click',e=>{switch(e.target.closest('[data-guide]')?.dataset.guide){case 'close':close();break;case 'start':go(0);break;case 'next':go(current+1);break;case 'back':go(current-1);break;}});
  help.setAttribute('aria-expanded','false');help.onclick=()=>{if(!card.hidden&&current>=0){close();return;}go(0);};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!card.hidden&&!document.querySelector('dialog[open]'))close();});
  if(!readSeen())showWelcome();
  return {close};
}
