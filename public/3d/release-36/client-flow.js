import {acousticLayout,rt60,specs,normalize,dim,responseKey} from './model.js';
import {presetTreatment} from './treatment-presets.js';
import {getBudgetQuote,normalizeBudgetPro} from './budget-pro.js';
import {tubeUpgrade,productTrial} from './commercial-upgrades.js';

// Three customer steps; the complete engineering workspace remains available.
export const customerSteps=[0,2,3];
export const customerStep=v=>customerSteps.includes(Number(v))?Number(v):0;
export const money=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(n)+' ₽';
export const number=(n,d=2)=>Number(n).toLocaleString('ru-RU',{minimumFractionDigits:d,maximumFractionDigits:d});
export function quoteLabel(q){return q.missing.length?(q.knownTotal?money(q.knownTotal)+' + уточнить':'Цена уточняется'):money(q.knownTotal);}
export function roomSummary(s){const q=getBudgetQuote(s),l=acousticLayout(s),before=rt60(s,true)[2],after=rt60(s)[2];return {q,l,before,after,price:quoteLabel(q),count:l.placed.length,unplaced:l.unplaced.length,total:l.placed.length+l.unplaced.length};}
const tiers=[{id:'basic',title:'Базовый',text:'Первые отражения и бас в углах'},{id:'opt',title:'Оптимальный',text:'Больше зон поглощения и контроль отражений',recommended:true},{id:'max',title:'Расширенный',text:'Комплексная обработка, Tube Trap и диффузия по возможности'}];
// Only inputs that affect a newly sized adaptive kit or its price participate.
// A changed selection/color/placement of the previous kit does not invalidate it.
export function clientPresetKey(s){const core={...s,qty:{},dimensions:{},presetSizing:{},manualPlacements:[],itemOverrides:{}};const b=normalizeBudgetPro(s);return JSON.stringify([responseKey(core,false,false),s.prices,b.screenPrices,b.customQty,b.expenseMode,b.deliveryRate,b.extrasRate,b.install,b.delivery,b.extras,Object.values(b.catalog).map(p=>[p.id,p.unitPrice,p.modeled?null:p.dimensions])]);}
export function configureClientPreset(s,key,explicit=true){const result=presetTreatment(s,key,{resetDimensions:explicit}),n=normalize({...s,...result,...(explicit?{itemOverrides:{}}:{}),treatmentPreset:key}),b=normalizeBudgetPro(n);for(const k of Object.keys(specs))if(b.catalog[k]){const d=dim(n,k);b.catalog[k].dimensions={w:d.w,h:d.h,d:d.d};}n.budgetPro=b;return n;}
const officeTiers=[{id:'basic',title:'Базовый',text:'Начальная обработка потолка и стен'},{id:'opt',title:'Оптимальный',text:'Распределённое поглощение в рабочих зонах',recommended:true},{id:'max',title:'Расширенный',text:'Больше поглощения и разделение рабочих групп'}];
const tiersFor=s=>s?.type==='office'?officeTiers:tiers;
export const presetSkeleton=s=>tiersFor(s).map(t=>({...t,summary:null}));
// Compute estimates from the actual preset and the same quote used when applied.
export function comparePresets(s,configure){return tiersFor(s).map(t=>{const target=configure(s,t.id,true),summary=roomSummary(target);return {...t,summary};});}
// Do not fabricate savings or effectiveness: use the actual alternative model.
// Return at most two compact, feasible suggestions rather than a wall of cards.
export function recommendAdditions(s){const base=roomSummary(s),options=[];
 const add=(t,title,description,kind,action)=>{if(!t)return;const next=roomSummary(t.state);const delta=base.q.total!==null&&next.q.total!==null?next.q.total-base.q.total:null;options.push({title,description,kind,action,count:t.count,delta,price:delta===null?'Цена уточняется':delta>0?'+'+money(delta):delta<0?'−'+money(-delta):'Без изменения сметы',band:t.bands[0]});};
 // Offer one upgrade and one genuinely different product; no duplicate tiles.
 if(s.type==='office'){for(const [kind,title,desc] of [['gobo','Мобильная двусторонняя панель','Разделяет рабочие зоны и добавляет поглощение. Приватность речи уточняется измерениями.'],['sitePhoto','Акустические панели с фотопечатью','Поглощение на отражающих стенах и оформление интерьера.']])if(!s.qty[kind])add(productTrial(s,kind,2),title,desc,kind,'trial');return options;}
 let tube=tubeUpgrade(s,'tube');if(tube)add(tube,'Tube Trap','Цилиндрические ловушки вместо угловых: сравните вариант в 3D.','tube','tube');
 else {tube=tubeUpgrade(s,'tubeMembrane');if(tube)add(tube,'Мембранный Tube Trap','Дополнительная работа с низкочастотными резонансами; настройку уточняет специалист.','tubeMembrane','tube');}
 for(const [kind,title,desc] of [['genvoice','Мембранные панели','Дополнительная обработка низких частот; подбор по резонансам.'],['diffuser','Skyline','Рассеивание отражений при достаточном расстоянии.'],['membraneMulti','Многослойные мембранные панели','Дополнительная обработка сложных резонансов.']]){if(options.length>=2)break;if(s.qty[kind])continue;add(productTrial(s,kind,2),title,desc,kind,'trial');}
 return options.slice(0,2);
}
