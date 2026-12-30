import {cinemaLayouts,cinemaRecommendation,cinemaLayoutIssues,cinemaSources} from './cinema-engine-v36.js';
import {normalizeSurroundPro} from './surround-pro.js';
import {cinemaScreen} from './cinema-layout.js';
import {toLocal} from './orientation.js';
const n=(x,d=1)=>Number(x).toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d});
const h=(s)=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const tiers=[
 ['budget','Базовый кинозал','Фронт + окружение','До 5.1 · без потолочного монтажа'],
 ['balanced','Объёмный звук','Dolby Atmos','До 5.1.4 · два или четыре потолочных канала при наличии места'],
 ['premium','Отдельный кинозал','Полная система','До 7.1.4 · тыловые каналы и несколько сабвуферов']
];
export function cinemaPlannerHTML(s,{simple=true}={}){
 if(s.type!=='cinema')return '';
 const p=s.surroundPro?normalizeSurroundPro(s):null,applied=!!p&&s.visualMode==='surround',q=cinemaScreen(s);
 const ear=applied?p.listeners[0]:s.ear,view=toLocal(s,ear),distance=view.v-q.v,angle=distance>0?Math.atan(q.w/2/distance)*360/Math.PI:0;
 const issues=applied?cinemaLayoutIssues(s,p):[],physical=issues.filter(x=>x.kind!=='plan'),callout=physical.length?'<p class="cp-alert" role="status">'+h(physical.length+' замечаний к размещению · можно проверить в профессиональном режиме')+'</p>':applied?'<p class="cp-pass" role="status">Геометрические ориентиры соблюдены. Нужна проверка выбранного оборудования.</p>':'';
 const status=applied?p.layout+' · '+p.channels.length+' каналов · '+p.subs.length+' сабвуфера':'Схема ещё не выбрана';
 return '<section class="cinema-planner" aria-label="Планирование кинозала"><div class="cp-kicker">КИНОТЕАТР / AUDIO + VIDEO</div><h3>Звук вокруг зрителя</h3><div class="cp-status">'+h(status)+'</div><div class="cp-metrics"><span><small>Площадь</small><b>'+n(s.W*s.L)+' м²</b></span><span><small>Диагональ экрана</small><b>'+Math.round(Math.hypot(q.w,q.h)/.0254)+'″</b></span><span><small>Угол обзора</small><b>'+Math.round(angle)+'°</b></span></div>'+
 (simple?'<div class="cp-tiers">'+tiers.map(([id,title,sub,desc])=>'<button type="button" class="cp-tier" data-cinema-tier="'+id+'"><b>'+title+'</b><strong>'+sub+'</strong><small>'+desc+'</small></button>').join('')+'</div>':
 '<div class="cp-tier cp-custom"><b>Расстановка по размеру и форме комнаты</b><div class="cp-selects"><label>Схема<select data-cinema-choice>'+Object.keys(cinemaLayouts).filter(k=>k!=='2.0').map(k=>'<option value="'+k+'" '+((p?.layout||'5.1.4')===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label><label>Сабвуферов<select data-cinema-subs>'+[1,2,3,4].map(v=>'<option value="'+v+'" '+((p?.subs.length||1)===v?'selected':'')+'>'+v+'</option>').join('')+'</select></label></div><button class="primary next" type="button" data-cinema-action="custom">Найти расположение каналов</button></div>')+
 callout+(applied&&physical.length&&!simple?'<ul class="cp-issues">'+physical.slice(0,8).map(x=>'<li>'+h(x.id+' · '+x.message)+'</li>').join('')+'</ul>':'')+
 '<div class="cp-actions"><button type="button" data-cinema-action="surround">Каналы и схема</button><button type="button" data-cinema-action="projector">Проектор и монтаж</button></div>'+
 (applied?'<button type="button" class="cp-text-button" data-cinema-action="stereo">Вернуться к обычной 3D-расстановке</button>':'')+
 '<p class="cp-note">Расчёт проверяет расстояния, углы, свободные места, экран, мебель и монтаж. Фронт и окружение остаются на уровне слушателя; центр — под экраном, высотные каналы — на потолке. Для монтажа за звукопрозрачным экраном нужна отдельная техническая ниша.</p>'+
 (issues.some(x=>x.kind==='plan')?'<p class="cp-alert">'+h(issues.filter(x=>x.kind==='plan').map(x=>x.message).join(' '))+'</p>':'')+
 '<details class="cp-sources"><summary>Инженерные основания и ограничения</summary><p>Геометрические рекомендации для кинотеатров: <a href="'+cinemaSources.dolby+'" target="_blank" rel="noopener noreferrer">Dolby Home Theater Installation Guidelines, 2018</a> (стр. 26–36). Угол возвышения Atmos проверяется в продольной плоскости. <a href="'+cinemaSources.guide+'" target="_blank" rel="noopener noreferrer">Dolby 7.1.4</a>. Проекция: <a href="'+cinemaSources.epson+'" target="_blank" rel="noopener noreferrer">Epson</a>, <a href="'+cinemaSources.benq+'" target="_blank" rel="noopener noreferrer">BenQ</a>. AVR должен поддерживать выбранное число каналов. Количество сабвуферов и задержки окончательно выбираются после замеров. Габариты корпусов условные; рендер не подтверждает монтаж. Графики лаборатории — расчёт исходной стереосистемы, многоканальный анализ отдельно в «Каналы и схема». Это не сертифицированный Dolby проект.</p><p>Специалист проверит акустическое затухание, прямые лучи, реальные характеристики колонок, посадочные места, кабельные трассы, крепёж и совместимость оптики. <a href="/contacts" target="_blank" rel="noopener noreferrer">Заказать проект кинотеатра</a>.</p></details></section>';
}
export function handleCinemaPlannerAction(event,{getState,update,notify=()=>{},openSurround=()=>{},openProjector=()=>{}}){
 const b=event.target.closest?.('[data-cinema-action],[data-cinema-tier]');if(!b)return false;
 const s=getState();if(s.type!=='cinema')return true;
 const action=b.dataset.cinemaAction,section=b.closest('.cinema-planner');
 if(action==='surround'){openSurround();return true;}
 if(action==='projector'){openProjector();return true;}
 if(action==='stereo'){update({visualMode:'model',view:'room'},{controls:true});return true;}
 const result=cinemaRecommendation(s,b.dataset.cinemaTier?{tier:b.dataset.cinemaTier}:{layout:section?.querySelector('[data-cinema-choice]')?.value||'5.1.4',subCount:+(section?.querySelector('[data-cinema-subs]')?.value||1)});
 const p=result.raw;
 // Do not write these positions into stereo state: they describe all channels and
 // make a separate calculation (with a real caveat shown in the UI).
 update({surroundPro:p,visualMode:'surround',view:'room',camera:'orbit'},{controls:true,reset:true});
 notify(p.layout+' · '+(result.issues.some(x=>x.kind!=='plan')?'проверьте замечания к расстановке.':'расстановка рассчитана.'));
 return true;
}
