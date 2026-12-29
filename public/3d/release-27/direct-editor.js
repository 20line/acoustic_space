// Direct inspector uses a nonmodal overlay so the selected piece remains visible.
// All preview changes are tentative and never persist until the user confirms.
export function installDirectEditor({stage,onRead,onValidate,onPreview,onClear,onCommit,onApplyAll}){
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('../direct-editor.css?v=27',import.meta.url).href;document.head.append(style);
 const box=document.createElement('section');box.id='directEditor';box.className='direct-editor';box.hidden=true;
 box.innerHTML='<header><strong id="directName"></strong><button type="button" class="direct-close" aria-label="Закрыть настройки">×</button></header>'+
 '<p class="direct-note">Предпросмотр. Изменения вступят в силу после подтверждения.</p>'+
 '<div class="direct-fields"><label>Ширина, м<input data-direct="w" type="number" step=".01" min=".05" max="5" aria-label="Ширина"></label><label>Высота, м<input data-direct="h" type="number" step=".01" min=".05" max="4" aria-label="Высота"></label><label>Глубина, м<input data-direct="d" type="number" step=".01" min=".025" max="4" aria-label="Глубина"></label><label>Цвет<input data-direct="color" type="color" aria-label="Цвет изделия"></label></div>'+
 '<div class="direct-rotation"><label>Угол поворота, °<input data-direct="rotation" type="number" min="0" max="359" step="1"></label><div><button type="button" data-rotate="-90">−90°</button><button type="button" data-rotate="-15">−15°</button><button type="button" data-rotate="15">+15°</button><button type="button" data-rotate="90">+90°</button></div><input class="direct-range" type="range" min="0" max="359" step="1" value="0" aria-label="Предпросмотр угла"></div>'+
 '<div class="direct-panel-turn" hidden><label>Ориентация панели</label><div><button type="button" data-panel-turn="0">Вертикально</button><button type="button" data-panel-turn="90">Горизонтально</button></div><small>Поворот в плоскости поверхности на 90°</small></div>'+
 '<div class="direct-apply-all" hidden><button type="button" data-direct-all>Применить ко всем</button><small id="directGroupCount"></small><small>Только размеры. Цвета, повороты и расположение сохраняются.</small></div>'+
 '<p id="directStatus" role="status"></p><footer><button type="button" data-direct-cancel>Отмена</button><button type="button" class="primary" data-direct-confirm>Применить</button></footer>';
 stage.append(box);const field=k=>box.querySelector('[data-direct="'+k+'"]'),rot=box.querySelector('.direct-rotation'),panel=box.querySelector('.direct-panel-turn'),range=box.querySelector('.direct-range'),error=box.querySelector('#directStatus'),all=box.querySelector('.direct-apply-all'),allButton=box.querySelector('[data-direct-all]'),ok=box.querySelector('[data-direct-confirm]');
 let selected=null,last=null,raf=0,panelTurn=0;
 const angle=v=>{const a=((Number(v)%360)+360)%360;return selected?.kind==='treatment'?Math.round(a/15)*15%360:Math.round(a)%360;};
 function patch(){return {...(selected?.panelRotate?{panelTurn}:{}),...Object.fromEntries(['w','h','d','color',...(selected?.rotate?['rotation']:[])].map(k=>[k,k==='color'?field(k).value:field(k).value===''?NaN:k==='rotation'?angle(field(k).value):+field(k).value]))};}
 function validate(){
  if(!selected)return null;
  const v=patch(),limits=selected.kind==='furniture'?{w:[.15,5],h:[.15,4],d:[.15,4]}:{w:[.05,selected.diameter?1:3],h:[.05,3],d:[.05,1]},invalid=['w','h','d'].some(k=>!Number.isFinite(v[k])||v[k]<limits[k][0]||v[k]>limits[k][1]);
  if(selected.panelRotate){for(const b of panel.querySelectorAll('[data-panel-turn]')){const turn=+b.dataset.panelTurn,horizontal=(v.w>=v.h)!==(turn===90);b.textContent=selected.ceiling?(turn?'90° поперёк':'0° исходно'):horizontal?'Горизонтально':'Вертикально';b.classList.toggle('active',turn===panelTurn);b.setAttribute('aria-pressed',String(turn===panelTurn));}}
  last=invalid?{ok:false,reason:'Введите размеры в допустимых пределах.'}:onValidate(selected,v);
  allButton.disabled=invalid;ok.disabled=!last?.ok;error.textContent=last?.ok?'Габариты и положение допустимы.':last?.reason||'Это положение недоступно.';error.classList.toggle('warn',!last?.ok);
  if(!invalid)onPreview(selected,v,last);else onClear();
  return last;
 }
 function queue(){cancelAnimationFrame(raf);raf=requestAnimationFrame(validate);}
 function open(id,kind,delta=0){
  const data=onRead(id,kind);if(!data)return;
  if(selected?.id!==id||selected?.kind!==kind){selected={...data,id,kind};box.hidden=false;box.querySelector('#directName').textContent=data.title;for(const k of ['w','h','d','color'])field(k).value=data[k];rot.hidden=!data.rotate;panel.hidden=!data.panelRotate;all.hidden=!data.applyAll;box.querySelector('#directGroupCount').textContent='Одно изменение для всех панелей этого типа: '+(data.groupCount||1);panelTurn=data.panelTurn===90?90:0;field('rotation').step=kind==='treatment'?'15':'1';range.step=field('rotation').step;field('rotation').max=kind==='treatment'?'345':'359';range.max=field('rotation').max;field('rotation').value=Math.round(angle(data.rotation));range.value=field('rotation').value;field('d').disabled=data.diameter===true;field('w').closest('label').firstChild.textContent=data.diameter?'Диаметр, м':'Ширина, м';field('d').closest('label').firstChild.textContent=data.diameter?'Глубина = ⌀':'Глубина / толщина, м';}
  if(delta&&selected.panelRotate)panelTurn=panelTurn===90?0:90;
  if(delta&&selected.rotate){field('rotation').value=Math.round(angle(+field('rotation').value+delta));range.value=field('rotation').value;}
  validate();
 }
 function close(){cancelAnimationFrame(raf);box.hidden=true;selected=null;last=null;onClear();}
 box.addEventListener('input',e=>{if(e.target===range)field('rotation').value=range.value;else if(e.target===field('rotation'))range.value=angle(field('rotation').value);if(selected?.diameter&&e.target===field('w'))field('d').value=field('w').value;queue();});
 box.addEventListener('change',e=>{if(e.target===field('rotation')){field('rotation').value=range.value=angle(field('rotation').value);validate();}});
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.panelTurn!==undefined){panelTurn=+b.dataset.panelTurn;validate();}else if(b.dataset.rotate!==undefined){field('rotation').value=Math.round(angle(+field('rotation').value+ +b.dataset.rotate));range.value=field('rotation').value;validate();}else if(b.hasAttribute('data-direct-all')){if(!selected?.applyAll||!onApplyAll)return;const {w,h,d}=patch(),v=onApplyAll(selected,{w,h,d});if(v?.ok){const sel=selected;close();onCommit(sel,v);}else{error.textContent=v?.reason||'Не удалось изменить панели.';error.classList.add('warn');}}else if(b.matches('[data-direct-cancel],.direct-close'))close();else if(b.hasAttribute('data-direct-confirm')){const v=validate();if(v?.ok){const sel=selected;close();onCommit(sel,v);}}});
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});
 return {open,close,selected:()=>selected};
}
