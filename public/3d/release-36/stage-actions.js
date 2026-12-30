// The stage owns its own catalog shortcuts: no need to find sidebar controls.
export function installStageActions({stage,onPanel,onFurniture,onSpeaker,onOpening,onProjector}){
 const wrap=document.createElement('div');wrap.className='stage-add';wrap.innerHTML=
 '<button type="button" class="stage-add-trigger" aria-expanded="false" aria-controls="stageAddMenu"><span aria-hidden="true">＋</span> Добавить</button>'+
 '<div id="stageAddMenu" class="stage-add-menu" hidden role="group" aria-label="Добавить в комнату">'+
 '<button type="button" data-stage-add="panel"><span aria-hidden="true">▥</span><span>Акустические изделия<small>Панели, ловушки и ширмы</small></span></button>'+
 '<button type="button" data-stage-add="furniture"><span aria-hidden="true">▣</span><span>Мебель<small>Диваны, шкафы и столы</small></span></button>'+
 '<button type="button" data-stage-add="speaker"><span aria-hidden="true">◉</span><span>Колонки<small>Выбрать акустическую систему</small></span></button>'+
 '<button type="button" data-stage-add="opening"><span aria-hidden="true">⊞</span><span>Окно / дверь<small>Выбрать стену и размеры</small></span></button>'+
 '<button type="button" data-stage-add="projector" hidden><span aria-hidden="true">▰</span><span>Проектор<small>Монтаж и настройка изображения</small></span></button></div>';
 const trigger=wrap.querySelector('.stage-add-trigger'),menu=wrap.querySelector('.stage-add-menu');
 const close=()=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');};
 trigger.onclick=()=>{const show=menu.hidden;menu.hidden=!show;trigger.setAttribute('aria-expanded',String(show));};
 const actions={panel:onPanel,furniture:onFurniture,speaker:onSpeaker,opening:onOpening,projector:onProjector};
 menu.addEventListener('click',async e=>{const btn=e.target.closest('[data-stage-add]');if(!btn)return;close();
  // Native fullscreen otherwise hides catalogs which are outside the stage.
  actions[btn.dataset.stageAdd]?.();
 });
 document.addEventListener('pointerdown',e=>{if(!wrap.contains(e.target))close();});
 wrap.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();trigger.focus();}});
 stage.append(wrap);
 return {close,setCinema:enabled=>{menu.querySelector('[data-stage-add=projector]').hidden=!enabled;}};
}
