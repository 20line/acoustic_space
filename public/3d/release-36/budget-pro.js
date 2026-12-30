import {officeTarget} from './office.js';
import {projectorServiceId,projectorServiceName} from './projector.js';
import {siteProduct,siteForModel,siteExtra,siteModelName,priceBasis,pricedItem,sitePriceText,isMobilePanel} from './site-catalog.js';
import {specs,oct,normalize,dim,rt60,clone,acousticLayout,rearClearance,responseKey} from './model.js';
import {screenGeometry} from './screen-geometry.js';
import {wallRoles} from './orientation.js';
const keys=Object.keys(specs), customDefaults={ 'custom-avito-headphones':{name:'Подставка для студийных наушников',dimensions:{w:null,h:null,d:null},zone:'Рабочий стол'},tall:{name:'Высокая панель 200×63×10 см',dimensions:{w:.63,h:2,d:.1},zone:'По проекту'},membrane:{name:'Мембранная бас-ловушка (отдельная позиция прежней сметы)',dimensions:{w:null,h:null,d:null},zone:'По проекту'}};
const amt=x=>x!==null&&x!==''&&Number.isFinite(+x)&&+x>=0?Math.min(+x,1e10):null;
const positive=x=>amt(x)>0?amt(x):null;
const money=x=>x===null?'не указано':new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:2}).format(x);
const safe=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const number=(x,def)=>Number.isFinite(+x)?+x:def;
const cleanText=(x,d='')=>String(x??d).slice(0,200);
const quantity=x=>Math.min(10000,Math.max(0,Math.floor(number(x,0))));
const isModeled=id=>keys.includes(id);
const walls=['side','front','rear'];
const isTube=id=>id==='tube'||id==='tubeMembrane';
const headphoneId='custom-avito-headphones';
const clampRate=(v,d)=>Math.min(50,Math.max(0,Number.isFinite(+v)&&v!==null&&v!==''?+v:d));
// These are expressly editable budgeting reserves, not carrier or supplier tariffs.
export function budgetExpenses(b,subtotal){
 const val=(k,rate)=>b[k]>0||b.expenseMode[k]==='manual'||!b.budget?b[k]:Math.ceil(Math.max(0,subtotal)*b[rate]/100);
 return {install:b.install,delivery:val('delivery','deliveryRate'),extras:val('extras','extrasRate')};
}
function expenseTotal(b,subtotal){return Object.values(budgetExpenses(b,subtotal)).reduce((a,v)=>a+v,0)}
const catalogName=id=>walls.includes(id)?siteModelName('side'):specs[id]?.name||customDefaults[id]?.name||'Дополнительное изделие';

const referenceTariff=(id,sections)=>{const p=siteForModel(id);return p&&(id==='diffuser'||id==='screen'&&sections===3)?{price:p.price,label:sitePriceText(p)+'; комплектацию уточнить',url:'https://acousticspace.ru'+p.url}:null;};

export function normalizeBudgetPro(state){
 const s=normalize(state),raw=s.budgetPro&&typeof s.budgetPro==='object'?s.budgetPro:{},catalog={};
 const screenPrices=Object.fromEntries([2,3,4].map(n=>[n,positive(raw.screenPrices?.[n])]));
 if(!raw.screenPrices)screenPrices[s.screenSections]=positive(raw.catalog?.screen?.unitPrice??s.prices.screen);
 for(const id of new Set([...keys,...Object.keys(customDefaults).filter(k=>k!=='tall'||!keys.includes('tallPanel')||quantity(raw.customQty?.tall)>0),...Object.keys(raw.catalog||{}).filter(x=>/^custom-[a-zA-Z0-9_-]{1,60}$/.test(x))])){
  const old=raw.catalog?.[id]||(id==='tallPanel'?raw.catalog?.tall:null)||{},d=isModeled(id)?dim(s,id):customDefaults[id]?.dimensions||{};
  const modeled=isModeled(id),dimensions={};for(const k of ['w','h','d'])dimensions[k]=positive(old.dimensions?.[k]??d[k]);
  let alpha=Array.isArray(old.alpha)&&old.alpha.length===6&&old.alpha.every(x=>x!==null&&x!==''&&Number.isFinite(+x)&&+x>=0&&+x<=.99)?old.alpha.map(Number):null;
  if(!Object.hasOwn(old,'alpha')&&modeled&&Array.isArray(s.absorption[id])&&s.absorption[id].every(x=>Number.isFinite(x)))alpha=s.absorption[id].slice();
  catalog[id]={id,modeled,name:walls.includes(id)?siteModelName('side'):id==='tall'&&keys.includes('tallPanel')?'Высокая панель (прежняя сметная позиция)':cleanText(old.name,catalogName(id)),zone:cleanText(old.zone,specs[id]?.zone||customDefaults[id]?.zone||'По проекту'),dimensions,unitPrice:id==='screen'?screenPrices[s.screenSections]:Object.hasOwn(old,'unitPrice')?positive(old.unitPrice):positive(s.prices?.[id]),fabric:cleanText(old.fabric),color:cleanText(old.color),notes:cleanText(old.notes),reference:referenceTariff(id,s.screenSections),alpha:modeled?alpha:null,enabled:old.enabled!==false,unit:specs[id]?.units||(old.unit==='компл.'?'компл.':siteExtra(id)?.unit==='м²'?'мод.':'шт'),billingUnit:s.avitoPricesVersion===3?priceBasis(id):null,source:siteProduct(id)?.url||null};
 }
 // Front/rear are placement roles, not separate products. Preserve historical
 // role-specific tariffs on imported rooms until the user edits the common
 // wall-panel catalog tariff; setBudgetUnitPrice applies that edit to all.
 for(const id of walls.slice(1)){catalog[id].name=catalog.side.name;catalog[id].enabled=catalog.side.enabled;}
 let customQty={};for(const id in catalog)if(!isModeled(id))customQty[id]=quantity(raw.customQty?.[id]);
 if(s.type==='cinema'&&s.projector?.enabled&&s.projector.install){catalog[projectorServiceId]={id:projectorServiceId,modeled:false,name:projectorServiceName,zone:'Кинозал · потолок',dimensions:{w:null,h:null,d:null},unitPrice:s.projector.installPrice,fabric:'',color:'',notes:'Отдельная услуга; стоимость и несущая способность уточняются.',reference:null,alpha:null,enabled:false,unit:'усл.',billingUnit:null,source:null};customQty[projectorServiceId]=1;}else{delete catalog[projectorServiceId];delete customQty[projectorServiceId];}
 return {budget:amt(raw.budget)||0,targetRt:Math.max(.15,Math.min(1.5,positive(raw.targetRt)|| (s.type==='office'?officeTarget(s).goal:s.type==='studio'?.30:s.type==='cinema'?.35:.45))),install:amt(raw.install)||0,delivery:amt(raw.delivery)||0,extras:amt(raw.extras)||0,expenseMode:{delivery:raw.expenseMode?.delivery==='manual'||amt(raw.delivery)>0?'manual':'auto',extras:raw.expenseMode?.extras==='manual'||amt(raw.extras)>0?'manual':'auto'},deliveryRate:clampRate(raw.deliveryRate,3),extrasRate:clampRate(raw.extrasRate,2),catalog,customQty,screenPrices,baseline:raw.baseline&&typeof raw.baseline==='object'?clone(raw.baseline):null};
}
export function setBudgetUnitPrice(state,id,value,sections=state.screenSections){
 const b=normalizeBudgetPro(state),p=b.catalog[id];if(!p)throw Error('Неизвестная позиция.');
 if(id==='screen'){const n=[2,3,4].includes(+sections)?+sections:normalize(state).screenSections;b.screenPrices[n]=positive(value);p.unitPrice=b.screenPrices[normalize(state).screenSections];}
 else if(walls.includes(id))for(const w of walls)b.catalog[w].unitPrice=positive(value);
 else p.unitPrice=positive(value);
 return {budgetPro:b,prices:{...state.prices,...(walls.includes(id)?Object.fromEntries(walls.map(w=>[w,b.catalog[w].unitPrice||0])):p.modeled?{[id]:p.unitPrice||0}:{})}};
}
function costRows(lines,b){
 const knownSubtotal=lines.reduce((n,r)=>n+(r.total??0),0),missing=lines.filter(r=>r.total===null).map(r=>r.id),referenceSubtotal=lines.reduce((n,r)=>n+(r.total===null?(r.referencePrice??0)*r.qty:0),0);
 const expenses=budgetExpenses(b,knownSubtotal),fixed=expenseTotal(b,knownSubtotal),indicativeExpenses=budgetExpenses(b,knownSubtotal+referenceSubtotal);
 return {currency:'RUB',lines,knownSubtotal,missing,total:missing.length?null:knownSubtotal+fixed,expenses,fixed,knownTotal:knownSubtotal+fixed,referenceSubtotal,indicativeExpenses,indicativeTotal:knownSubtotal+referenceSubtotal+expenseTotal(b,knownSubtotal+referenceSubtotal),expenseMode:{...b.expenseMode},deliveryRate:b.deliveryRate,extrasRate:b.extrasRate};
}
function quoteLines(state,data){
 const s=normalize(state),lines=[],layout=s.qty.diffuser?acousticLayout(s):null;
 const diffuserZones=layout?Object.fromEntries(layout.placed.filter(p=>p.k==='diffuser').map(p=>[p.id,p.zone])):{};
 for(const p of Object.values(data.catalog)){const qty=p.modeled?s.qty[p.id]:data.customQty[p.id];if(!qty)continue;
  const items=p.modeled?Array.from({length:qty},(_,i)=>p.id+':'+i):[null];
  for(const itemId of items){
   const override=s.itemOverrides?.[itemId],d=p.modeled?dim(s,p.id,itemId):p.dimensions,screen=p.id==='screen'?screenGeometry(d,s.screenSections):null,qtyHere=itemId?1:qty;
   const mount=diffuserZones[itemId]==='ceiling'?'ceiling':p.id==='diffuser'?'wall':null;
   const zone=p.id==='diffuser'&&mount==='ceiling'?'Потолок':p.zone;
   const rate=p.unitPrice,unitPrice=pricedItem(p.id,rate,d,s.avitoPricesVersion),basis=s.avitoPricesVersion===3?priceBasis(p.id):null;
   const customSize=!!override&&['w','h','d'].some(k=>Number.isFinite(override[k])&&Math.abs(override[k]-dim(s,p.id)[k])>1e-8);
   lines.push({id:p.id,itemIds:itemId?[itemId]:[],name:screen?p.name+' · '+screen.sections+' створки':p.name,zone,mount,customSize,qty:qtyHere,unit:p.unit,unitPrice,rate,billingUnit:basis,source:p.source,referencePrice:unitPrice===null?p.reference?.price??null:null,referenceSource:unitPrice===null?p.reference?.url??null:null,total:unitPrice===null?null:Math.round(qtyHere*unitPrice*100)/100,dimensions:{w:d.w??null,h:d.h??null,d:d.d??null},fabric:p.fabric,color:override?.color||p.color,modeled:p.modeled,...(screen?{sections:screen.sections,projectedWidth:screen.width,projectedDepth:screen.depth,unfoldedWidth:screen.unfoldedWidth}:{})});
  }
 }
 const grouped=[];for(const l of lines){
  const match=grouped.find(x=>(x.id===l.id||walls.includes(x.id)&&walls.includes(l.id))&&x.unitPrice===l.unitPrice&&JSON.stringify(x.dimensions)===JSON.stringify(l.dimensions)&&x.color===l.color&&x.fabric===l.fabric&&x.mount===l.mount&&x.customSize===l.customSize);
  if(match){if(match.zone!==l.zone&&!match.zone.split(' / ').includes(l.zone))match.zone+=' / '+l.zone;match.qty+=l.qty;match.itemIds.push(...l.itemIds);match.total=match.unitPrice===null?null:Math.round(match.qty*match.unitPrice*100)/100;}
  else grouped.push({...l});
 }
 return grouped;
}
export function getBudgetQuote(state){
 const data=normalizeBudgetPro(state),lines=quoteLines(state,data);
 return {...costRows(lines,data),mounting:lines.map(({id,name,zone,qty,unit,dimensions,modeled,itemIds,mount,customSize})=>({id,name,zone,qty,unit,dimensions,modeled,itemIds,customSize,method:id==='diffuser'&&mount==='ceiling'?'Потолочное крепление диффузора: проверить нагрузку и безопасность':id==='ceiling'?'Подвес: по проекту и основанию':id==='trap'?'Установка модулей в углах':isTube(id)?'Напольные модули (угол / пол)':id===projectorServiceId?'Монтаж и настройка по проекту; проверить основание':id===headphoneId?'Поставить на рабочий стол':isMobilePanel(id)||id==='screen'?'Напольная установка':modeled?'Крепление к стене: по проекту и основанию':'Способ установки уточнить'}))};
}
function catalogModelState(s,b){
 const dimensions={...s.dimensions},absorption={...s.absorption},prices={...s.prices};
 for(const id of keys){let p=b.catalog[id];prices[id]=p.unitPrice||0;
 dimensions[id]={w:p.dimensions.w??specs[id].w,h:p.dimensions.h??specs[id].h,d:p.dimensions.d??specs[id].d};
 if(p.alpha)absorption[id]=p.alpha.slice();else delete absorption[id];
 }return normalize({...s,dimensions,absorption,prices});
}
function fitsGeometry(s,b,key){
 const d=dim(s,key),p=b.catalog[key].dimensions;
 if(['w','h','d'].some(k=>!p[k]||Math.abs(d[k]-p[k])>.000001))return false;
 // Every unit must fit without changing the catalog dimensions. Orientation
 // changes the listening-wall roles, not the physical room axes or dimensions.
 const role=wallRoles(s),spans=zone=>zone==='left'||zone==='right'?s.L:s.W;
 const zones=key==='side'?role.side:key==='front'?role.front:key==='rear'||key==='diffuser'?role.rear:['left','right','front','rear'];
 const wallSpan=Math.max(...zones.map(spans));
 if(key==='ceiling'?(d.w>s.W||d.h>s.L||d.d+.06>s.H):key==='trap'||isTube(key)?(d.w>s.W/2||d.d>s.L/2||d.h>s.H-.04):isMobilePanel(key)?(d.w+.15>Math.min(s.W,s.L)||d.h+.1>s.H):(d.w>wallSpan||d.h>s.H))return false;

 if(s.type==='office'&&!['side','front','rear','ceiling','gobo','screen','tallPanel','siteWoodFrame','sitePremium','sitePhoto'].includes(key))return false;
 if(s.type==='cinema'&&key==='front')return false;
 if(isTube(key)&&Math.abs(d.w-d.d)>1e-6)return false;
 if(key==='screen'){const g=screenGeometry(d,s.screenSections);if(g.width>s.L||g.depth>s.W||d.h>s.H)return false;}
 return true;
}
function physicallyFits(s){return acousticLayout(s).unplaced.length===0;}
const mean=(a)=>a.reduce((p,n)=>p+n,0)/a.length;
const count=q=>Object.values(q).reduce((a,b)=>a+b,0);
const coverage=(s)=>{
 const area=k=>s.qty[k]*dim(s,k).w*dim(s,k).h;
 const scale=Math.max(1,Math.sqrt(s.W*s.L/22)),target=2*.63*1.2*scale;
 return {side:Math.min(1,area('side')/target),front:s.type==='cinema'?1:Math.min(1,area('front')/target),ceiling:Math.min(1,area('ceiling')/target),rear:Math.min(1,(area('rear')+area('diffuser'))/target),corner:Math.min(1,(s.qty.trap+s.qty.tube+(s.qty.tubeMembrane||0)+.7*(s.qty.genvoice+s.qty.membraneMulti))/(4*scale))};
};
function scoreRoom(s,b,baseRt){
 const bands=rt60(s),targets=[b.targetRt*1.5,b.targetRt*1.15,b.targetRt,b.targetRt,b.targetRt,b.targetRt];
 const error=(x,t)=>Math.abs(Math.log(Math.max(.01,x)/t));
 const errs=bands.map((v,i)=>error(v,targets[i])),baseErr=baseRt.map((v,i)=>error(v,targets[i]));
 const weights=s.type==='office'?[.025,.075,.32,.32,.18,.08]:[.16,.19,.2,.2,.14,.11],dist=weights.reduce((a,w,i)=>a+w*errs[i],0),baseDist=weights.reduce((a,w,i)=>a+w*baseErr[i],0);
 const c=coverage(s);const cover=s.type==='office'?(.55*c.ceiling+.15*c.side+.15*c.front+.15*c.rear):mean(Object.values(c)),targetMatch=Math.exp(-1.6*dist);
 return {bands:bands.map(x=>+x.toFixed(3)),score:Math.round(100*(.75*targetMatch+.25*cover)),targetMatch,cover,improvement:baseDist-dist,coverage:c};
}
export function budgetFingerprint(state){
 const s=normalize(state),b=normalizeBudgetPro(s);
 // Current quantities, manual placement, geometry, furniture, room surfaces, tariffs and all expenses.
 return JSON.stringify([responseKey(s,false,false),b.budget,b.targetRt,b.install,b.delivery,b.extras,b.expenseMode,b.deliveryRate,b.extrasRate,b.catalog,b.customQty,b.screenPrices,s.studioStandPreference,s.itemOverrides]);
}
export function optimizeBudget(state,{onProgress=()=>{}}={}){
 const s=normalize(state),b=normalizeBudgetPro(s),base={...catalogModelState(s,b),manualPlacements:[],itemOverrides:{}},zero=Object.fromEntries(keys.map(k=>[k,0])),bare=rt60(s,true);
 const fixedQuote=getBudgetQuote({...s,qty:zero}),fixed=fixedQuote.knownTotal,available=b.budget-fixed;
 const reasons=[];
 if(!b.budget)reasons.push('Укажите лимит бюджета.');
 if(fixedQuote.missing.length)reasons.push('Укажите цены дополнительных изделий: их неизвестная стоимость не может считаться нулевой.');
 if(fixed>b.budget)reasons.push('Доставка, монтаж и дополнительные изделия уже превышают бюджет.');
 const fits=keys.filter(k=>b.catalog[k].enabled&&fitsGeometry(base,b,k)),priced=fits.filter(k=>b.catalog[k].unitPrice!==null),unpriced=fits.filter(k=>!priced.includes(k));
 const excluded=keys.filter(k=>!fits.includes(k)).map(k=>({id:k,name:b.catalog[k].name,reason:!b.catalog[k].enabled?'отключено':'размеры не проходят геометрическую проверку'}));
 if(!priced.length)reasons.push('Введите цену хотя бы одного подходящего моделируемого изделия.');
 if(reasons.length)return {plans:[],reasons,excluded,unpriced,bare};
 const fp=budgetFingerprint(s),sig=q=>keys.map(k=>q[k]||0).join(','), cache=new Map();
 // Bounded search: use physical quantities in distinct functional packages first.
 // Every accepted configuration is checked against the exact layout solver and scored using its RT60.
 let checks=0;const maxChecks=b.budget>=400000?280:180;
 function evaluate(q,extra=0){
  const key=sig(q)+'|'+extra;if(cache.has(key))return cache.get(key);
  if(checks++>=maxChecks)return null;
  let candidate={...base,qty:q};if(!physicallyFits(candidate)){cache.set(key,null);return null;}
  const score=scoreRoom(candidate,b,bare),cost=keys.reduce((sum,k)=>sum+q[k]*(pricedItem(k,b.catalog[k].unitPrice,dim(candidate,k),s.avitoPricesVersion)??0),0),referenceCost=keys.reduce((sum,k)=>sum+q[k]*(!b.catalog[k].unitPrice?(b.catalog[k].reference?.price??0):0),0);
  const customQty={...b.customQty,[headphoneId]:Math.max(b.customQty[headphoneId]||0,extra)};
  const customDelta=customQty[headphoneId]-(b.customQty[headphoneId]||0);
  const customCost=customDelta*(b.catalog[headphoneId]?.unitPrice||0);
  const quote=getBudgetQuote({...candidate,budgetPro:{...b,customQty}});
  const row={qty:{...q},customQty,cost:cost+customCost,total:quote.total,knownTotal:quote.knownTotal,referenceCost:quote.referenceSubtotal,indicativeTotal:quote.indicativeTotal,expenses:quote.expenses,indicativeExpenses:quote.indicativeExpenses,missing:quote.missing,...score,fingerprint:fp};
  cache.set(key,row);return row;
 }
 const start=evaluate(zero),scale=Math.max(1,Math.min(2.6,Math.sqrt(s.W*s.L/22))),areaScale=Math.max(1,Math.min(4,s.W*s.L/22));
 const nearRear=rearClearance(s)<1.5;
 const roundEven=n=>Math.min(16,Math.max(2,2*Math.round(n/2)));
 const levels=k=>Math.min(4,Math.max(1,Math.floor((s.H-.04)/dim(base,k).h)));
 const premium=available>=400000, fullTube=4*levels('tube'),fullMembrane=keys.includes('tubeMembrane')?4*levels('tubeMembrane'):0;
 const quotas={
  minimal:{side:2,trap:4,ceiling:2,front:2,rear:2,tube:0,genvoice:0,membraneMulti:0,diffuser:0,gobo:0,screen:0},
  optimal:{side:roundEven(Math.max(4*scale,4*areaScale)),trap:4,ceiling:roundEven(3.5*areaScale),front:roundEven(3*scale),rear:roundEven(3*scale),tube:2,genvoice:2,membraneMulti:2,diffuser:nearRear?0:2,gobo:1,screen:1},
  extended:{side:roundEven(Math.max(6*scale,6*areaScale)),trap:premium?0:4,ceiling:roundEven((premium?8:5.5)*areaScale),front:roundEven(4*scale),rear:roundEven(4*scale),tube:premium?fullTube:4,tubeMembrane:premium?fullMembrane:0,genvoice:premium?roundEven(3*scale):2,membraneMulti:premium?roundEven(3*scale):2,diffuser:nearRear?0:roundEven((premium?6:2)*scale),tallPanel:premium?roundEven(4*scale):0,gobo:premium?4:2,screen:premium?2:1}
 };
 const sequences={minimal:['side','trap','ceiling','front','rear','tube','genvoice','membraneMulti','gobo','screen'],
 optimal:['trap','ceiling','tube','side','front','rear','genvoice','membraneMulti','diffuser','gobo','screen'],
 extended:premium?['tubeMembrane','diffuser','genvoice','membraneMulti','ceiling','tallPanel','gobo','screen','tube','side','rear','front']:['tube','genvoice','membraneMulti','diffuser','ceiling','side','trap','rear','front','gobo','screen']};
 const addLimit=(id,q)=>id==='screen'||id==='gobo'?1:Math.min(2,16-q[id]);
 function pack(tier,cap,seed=start,allowUnknown=false){
  let current=seed;const goals=quotas[tier],order=sequences[tier],limit=Math.max(0,cap);
  const usable=allowUnknown?fits:priced,blocked=new Set();
  if(premium&&tier==='extended'){
   // Fill all feasible corner stacks before the remaining wall panels. The
   // membrane type is distinct and remains priced at its own catalog tariff.
   for(const id of ['tubeMembrane','tube']){
    if(!usable.includes(id))continue;
    let desired=Math.min(goals[id]||0,Math.max(fullTube,fullMembrane)-(current.qty.tube||0)-(current.qty.tubeMembrane||0));
    // Keep four corners symmetric. Preserve installable standard module height.
    desired=4*Math.floor(desired/4);
    for(let n=desired;n>=4;n-=4){
     const q={...current.qty,[id]:current.qty[id]+n},row=evaluate(q);
     if(!row||row.indicativeTotal>limit+1e-6||mean(row.bands.slice(2,5))<b.targetRt*.80)continue;
     current=row;break;
    }
   }
   // Whole-room ceiling coverage remains essential even in an expensive
   // package. Install an initial broad array before maximizing diffusion.
   if(usable.includes('ceiling')){
    const cap=Math.min(goals.ceiling||0,roundEven(Math.max(4,s.L*s.W/5)));
    for(let n=cap;n>=2;n-=2){const row=evaluate({...current.qty,ceiling:n});if(row&&row.indicativeTotal<=limit+1e-6&&mean(row.bands.slice(2,5))>=b.targetRt*.80){current=row;break;}}
   }
   // Diffusion is a separate acoustic function. Reserve a meaningful array
   // before the remaining wall absorbers consume the available geometry.
   if(!nearRear&&usable.includes('diffuser')){
    const cap=Math.min(goals.diffuser||0,Math.max(4,roundEven(s.W*s.L/7)));
    for(let n=cap;n>=2;n-=2){const row=evaluate({...current.qty,diffuser:n});if(row&&row.indicativeTotal<=limit+1e-6){current=row;break;}}
   }
  }
  for(let pass=0;pass<12;pass++){
   let changed=false;
   for(const id of order){if(!usable.includes(id)||blocked.has(id)||current.qty[id]>=(goals[id]||0))continue;
    if(!premium||tier!=='extended'){if(id==='screen'&&current.qty.gobo>0||id==='gobo'&&current.qty.screen>0)continue;}
    if((isMobilePanel(id)||id==='screen')&&s.type==='cinema')continue;
    // Prefer a complete stack of membrane tube modules in the premium package,
    // and use ordinary tubes to fill leftover corner height—not duplicate a full stack.
    if(tier==='extended'&&premium&&isTube(id)&&current.qty.tube+ (current.qty.tubeMembrane||0)>=Math.max(fullTube,fullMembrane))continue;
    let accepted=null;const step=Math.min(goals[id]-current.qty[id],addLimit(id,current.qty));
    for(let n=step;n>=1;n--){
     const q={...current.qty,[id]:current.qty[id]+n},row=evaluate(q);
     if(!row||row.indicativeTotal>limit+1e-6)continue;
     // Keep the entire mid-band from becoming unnecessarily dead, but allow
     // diffusion and resonant LF treatment even after broadband target is met.
     const tooDry=mean(row.bands.slice(2,5))<b.targetRt*.80;
     if(tooDry&&row.improvement<current.improvement-.015)continue;
     if(row.cover+1e-8<current.cover||row.score+4<current.score)continue;
     accepted=row;break;
    }
    if(accepted){current=accepted;changed=true;}else blocked.add(id);
   }
   if(!changed||checks>=maxChecks)break;
  }return current;
 }
 onProgress(.1);
 const cheapest=Math.min(...priced.map(k=>pricedItem(k,b.catalog[k].unitPrice,dim(base,k),s.avitoPricesVersion)));
 if(available+1e-8<cheapest)return {plans:[],reasons:['В заданный бюджет не помещается ни одного подходящего изделия.'],excluded,unpriced,bare};
 // Reserve enough difference in spend and treatment goals to create a
 // recognizable entry, balanced, and whole-room package where possible.
 const minimalCap=Math.min(b.budget,fixed+Math.max(cheapest*1.05,available*.32));
 let minimal=pack('minimal',minimalCap);
 if(!count(minimal.qty))minimal=pack('minimal',b.budget);
 onProgress(.38);
 const optCap=Math.min(b.budget,Math.max(minimal.indicativeTotal+cheapest*1.05,fixed+available*.67));
 let optimal=pack('optimal',optCap,minimal);
 if(sig(optimal.qty)===sig(minimal.qty))optimal=pack('optimal',b.budget,minimal);
 onProgress(.64);
 // For a substantial budget, design from scratch rather than inherit every
 // inexpensive corner trap. Reserve room for premium diffusion and tall panels.
 const premiumSeed=premium?start:optimal;
 const headphoneEligible=s.type!=='office'&&s.studioStandPreference!=='manual'&&premium&&(s.type==='studio'||s.furniture?.some(f=>f.kind==='desk'||f.type==='desk'))&&b.catalog[headphoneId]?.unitPrice>0;
 const accessoryReserve=headphoneEligible?Math.ceil(Math.max(0,2-(b.customQty[headphoneId]||0))*b.catalog[headphoneId].unitPrice*(1+b.deliveryRate/100+b.extrasRate/100))+2:0;
 const premiumCap=b.budget-accessoryReserve;
 let expandedPriced=pack('extended',premiumCap,premiumSeed);
 let expanded=expandedPriced;
 // Unpriced items are considered in a distinct provisional design only.
 // Keep meaningful headroom and explicitly suppress a complete total.
 const missingSpecial=unpriced.filter(k=>['genvoice','membraneMulti','diffuser','gobo','screen','tube','tubeMembrane'].includes(k));
 if(missingSpecial.length&&available>=Math.max(90000,cheapest*12)){
  const provisional=pack('extended',premium?Math.max(fixed,premiumCap-Math.round(available*.15)):Math.max(optimal.indicativeTotal,fixed+available*.90),premiumSeed,true);
  if(provisional.missing.length&&sig(provisional.qty)!==sig(optimal.qty))expanded=provisional;
 }
 // Small practical add-on, using the existing Acoustic Space listing tariff.
 // Only propose it if the project actually has a workstation (not cinema/Hi-Fi).
 if(headphoneEligible){
  const a=evaluate(expanded.qty,2);if(a&&a.indicativeTotal<=b.budget)expanded=a;
  const p=evaluate(expandedPriced.qty,2);if(p&&p.indicativeTotal<=b.budget)expandedPriced=p;
 }
 onProgress(.90);
 const used=new Set();
 const plans=[['minimal','Минимальный','Базовая обработка основных отражений и доступных НЧ-зон',minimal],['optimal','Оптимальный','Сбалансированная обработка помещения и расширение охвата',optimal],['extended','Расширенный','Дополнительные НЧ-механизмы, потолок и тыл; рассеивание по дистанции',expanded]].map(([id,label,description,r])=>{
  if(!r||!count(r.qty)||used.has(sig(r.qty)))return {id,label,description,unavailable:true};
  used.add(sig(r.qty));return {id,label,description,...r,dimensions:clone(base.dimensions),absorption:clone(base.absorption),prices:clone(base.prices),screenSections:base.screenSections,estimated:keys.filter(k=>r.qty[k]&&!b.catalog[k].alpha)};
 });
 if(plans.some(p=>p.unavailable))reasons.push('При текущих ценах, геометрии и цели RT60 нет трёх существенно отличающихся решений. Не дублируем одинаковые комплектации.');
 if(expanded.missing?.length)reasons.push('Расширенный вариант предварительный: цена части изделий не задана. Он не подтверждён как укладывающийся в бюджет. Оставшийся лимит после известных цен, ориентиров и резервов: '+money(Math.max(0,b.budget-expanded.indicativeTotal))+'.');
 onProgress(1);
 const pricedAlternative=expanded.missing?.length&&expandedPriced&&!expandedPriced.missing.length&&count(expandedPriced.qty)>0&&sig(expandedPriced.qty)!==sig(optimal.qty)?{id:'extended-priced',label:'Расширенный с подтверждёнными ценами',description:'Вариант с подтверждёнными тарифами и расчётным резервом расходов',...expandedPriced,dimensions:clone(base.dimensions),absorption:clone(base.absorption),prices:clone(base.prices),screenSections:base.screenSections,estimated:keys.filter(k=>expandedPriced.qty[k]&&!b.catalog[k].alpha)}:null;
 return {plans,pricedAlternative,reasons,excluded,unpriced,bare,baselineScore:start.score,checks};
}
export function applyBudgetPlan(state,plan){
 if(!plan||plan.unavailable||!plan.qty)throw new Error('Вариант недоступен.');
 const s=normalize(state),b=normalizeBudgetPro(s);
 if(plan.fingerprint!==budgetFingerprint(s))throw new Error('Данные изменились. Пересчитайте варианты.');
 const candidate={...catalogModelState(s,b),qty:plan.qty,manualPlacements:[],itemOverrides:{}};
 if(keys.some(k=>!Number.isInteger(plan.qty[k])||plan.qty[k]<0||plan.qty[k]>16||plan.qty[k]&&!fitsGeometry(candidate,b,k)||plan.qty[k]&&!b.catalog[k].enabled)||!physicallyFits(candidate))throw new Error('Комплектация не проходит проверку размещения.');
 const nextQty={...b.customQty};
 if(plan.customQty){for(const [id,n] of Object.entries(plan.customQty)){if(!Object.hasOwn(b.customQty,id)||!Number.isInteger(n)||n<0||n>10000||id!==headphoneId&&n!==b.customQty[id]||id===headphoneId&&n!==b.customQty[id]&&n!==2)throw new Error('Комплектация не проходит проверку дополнительных изделий.');nextQty[id]=n;}}
 const q=getBudgetQuote({...candidate,budgetPro:{...b,customQty:nextQty}});
 if(q.total!==plan.total||q.knownTotal!==plan.knownTotal||q.indicativeTotal!==plan.indicativeTotal||q.indicativeTotal>b.budget+1e-6)throw new Error('Смета изменилась. Пересчитайте варианты.');
 if(!b.baseline)b.baseline={qty:clone(s.qty),prices:clone(s.prices),dimensions:clone(s.dimensions),absorption:clone(s.absorption),manualPlacements:clone(s.manualPlacements||[]),itemOverrides:clone(s.itemOverrides||{}),catalogPrices:Object.fromEntries(keys.map(k=>[k,b.catalog[k].unitPrice])),customQty:clone(b.customQty)};
 b.customQty=nextQty;
 return {manualPlacements:[],itemOverrides:{},qty:clone(candidate.qty),prices:clone(candidate.prices),dimensions:clone(candidate.dimensions),absorption:clone(candidate.absorption),budgetPro:b};
}
export function restoreBudgetBaseline(state){
 const b=normalizeBudgetPro(state);if(!b.baseline)return {budgetPro:b};const {catalogPrices,customQty,...saved}=b.baseline;b.baseline=null;if(customQty)b.customQty=customQty;for(const k of keys)if(b.catalog[k]&&saved.prices)b.catalog[k].unitPrice=catalogPrices?catalogPrices[k]:positive(saved.prices[k]);
 return {...saved,budgetPro:b};
}
const csvCell=v=>'"'+String(v??'').replaceAll('"','""').replace(/^[=+@-]/,"'$&")+'"';
export function budgetQuoteCSV(state){
 const q=getBudgetQuote(state),rows=[['Код','Изделие','Зона','Количество','Ед.','Цена, руб.','Сумма, руб.','Ширина, м','Высота/длина, м','Глубина, м','Ткань','Цвет','Учитывается в акустике','Число створок','Ширина сложенной зигзагом ширмы, м','Глубина ширмы, м','Ориентир от, руб.','Источник ориентира','Изменённый индивидуальный размер','Идентификаторы изделий','Тариф сайта, руб.','Единица тарифа','Карточка товара']];
 for(const r of q.lines)rows.push([r.id,r.name,r.zone,r.qty,r.unit,r.unitPrice,r.total,r.dimensions.w,r.dimensions.h,r.dimensions.d,r.fabric,r.color,r.modeled?'да':'нет',r.sections??'',r.projectedWidth??'',r.projectedDepth??'',r.referencePrice??'',r.referenceSource??'',r.customSize?'да; цена по каталогу, уточнить':'нет',r.itemIds?.join(', ')??'',r.billingUnit?r.rate:'',r.billingUnit??'',r.source?'https://acousticspace.ru'+r.source:'']);
 for(const [k,v] of Object.entries(q.expenses))rows.push([k,{install:'Монтаж',delivery:'Доставка',extras:'Доп. расходы'}[k]+(q.expenseMode[k]==='auto'?' (расчётный резерв)':''),'',1,'услуга',v,v]);
 rows.push(['','Известная стоимость','','','','',q.knownTotal],['','Итог','','','','',q.total??'неполный']);
 return '\uFEFF'+rows.map(r=>r.map(csvCell).join(';')).join('\r\n');
}
export const budgetQuoteJSON=state=>JSON.stringify({version:1,project:state.name,quote:getBudgetQuote(state),note:'Моделирование не заменяет акустические замеры; изделия вне модели учтены только в смете.'},null,2);
function quoteExpenseSnapshot(s,k){return getBudgetQuote(s).expenses[k]}
function download(name,content,type){
 const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export function mountBudgetPro(container,{getState,updateState,notify=()=>{}}){
 if(!container)return;
 let result=null,opened=new Set(),lastFingerprint='',worker=null,pending=false,progress=0,dead=false,job=0,pointerButton=null,dirty=false;
 const fingerprint=budgetFingerprint;
 const stop=()=>{if(worker){worker.terminate();worker=null;}pending=false;job++;};
 const update=(patch)=>{updateState(patch);if(pointerButton&&container.contains(pointerButton)){dirty=true;return;}render()};
 container.onpointerdown=e=>{pointerButton=e.target.closest('button')};
 container.onpointerup=()=>setTimeout(()=>{pointerButton=null;if(dirty&&!dead){dirty=false;render()}},0);
 container.onpointercancel=()=>{pointerButton=null;if(dirty&&!dead){dirty=false;render()}};
 function render(){
  const s=getState(),b=normalizeBudgetPro(s),quote=getBudgetQuote(s),fp=fingerprint(s);if(fp!==lastFingerprint){stop();result=null;lastFingerprint=fp}
  const input=(key,label,value,step=1)=>'<label>'+label+'<input data-bp-setting="'+key+'" type="number" min="0" step="'+step+'" value="'+safe(value??'')+'"></label>';
  const expenseControl=(k,label)=>'<label>'+label+', ₽ <input data-bp-setting="'+k+'" type="number" min="0" step="1" value="'+safe(quote.expenses[k])+'" '+(b.expenseMode[k]==='auto'?'disabled':'')+'></label><label class="bp-check"><input type="checkbox" data-bp-expense-auto="'+k+'" '+(b.expenseMode[k]==='auto'?'checked':'')+'> Резерв автоматически</label>'+(b.expenseMode[k]==='auto'?input(k==='delivery'?'deliveryRate':'extrasRate','Резерв '+label.toLowerCase()+', %',b[k==='delivery'?'deliveryRate':'extrasRate'],.5):'');
  const planItems=p=>{const q={...p.qty};q.side=(q.side||0)+(q.front||0)+(q.rear||0);delete q.front;delete q.rear;return [...Object.entries(q).filter(([,n])=>n),...Object.entries(p.customQty||{}).filter(([,n])=>n)].map(([k,n])=>safe(b.catalog[k].name)+' × '+n+(k===headphoneId?' (аксессуар, вне расчёта акустики)':'')).join('<br>')};
  const planExpenses=p=>'<p class="bp-note">Монтаж: '+money(p.expenses.install)+' · доставка: '+money(p.expenses.delivery)+' · доп. расходы: '+money(p.expenses.extras)+(b.expenseMode.delivery==='auto'||b.expenseMode.extras==='auto'?' (расчётные резервы, не тарифы)':'')+'</p>';
  const productCard=p=>{
   if(p.id===projectorServiceId)return '<div class="bp-product"><b>'+safe(p.name)+'</b><p class="bp-note">1 усл. · '+money(p.unitPrice)+' · изменение в редакторе проектора на сцене.</p></div>';
   const d=p.dimensions,alpha=p.alpha||[],legacyTariffs=p.id==='side'&&walls.some(k=>b.catalog[k].unitPrice!==p.unitPrice);
   return '<details class="bp-product" data-bp-details="'+safe(p.id)+'" '+(opened.has(p.id)?'open':'')+'><summary><span>'+safe(p.name)+' <small>'+(p.modeled?'Модель':p.id===headphoneId?'В интерьере · аксессуар':'Только смета')+'</small></span><strong>'+(p.unitPrice===null&&p.reference?'от '+money(p.reference.price)+' · ориентир':money(p.unitPrice)+(p.billingUnit?' / '+p.billingUnit:''))+'</strong></summary>'+(legacyTariffs?'<p class="bp-note">В старом проекте сохранились разные тарифы стен. Измените общую цену настенных панелей, чтобы применить её ко всем стенам.</p>':'')+'<div class="bp-fields"><label>Название<input data-bp-item="'+safe(p.id)+'" data-bp-field="name" value="'+safe(p.name)+'"></label><label>Цена за '+(p.billingUnit||p.unit)+', ₽<input data-bp-item="'+safe(p.id)+'" data-bp-field="unitPrice" type="number" min="0" step=".01" value="'+safe(p.unitPrice??'')+'" placeholder="Не указана"></label>'+(p.id==='screen'?'<div class="bp-fields bp-screen-prices">'+[2,3,4].map(n=>'<label>Ширма '+n+' створки, ₽<input data-bp-screen-price="'+n+'" type="number" min="0" step=".01" value="'+safe(b.screenPrices[n]??'')+'" placeholder="Цена не подтверждена"></label>').join('')+'</div>':'')+['w','h','d'].map((k,i)=>'<label>'+[(p.id==='screen'?'Ширина створки, м':'Ширина, м'),'Высота / длина, м','Глубина, м'][i]+'<input data-bp-item="'+safe(p.id)+'" data-bp-field="'+k+'" type="number" step=".01" min=".05" value="'+safe(d[k]??'')+'"></label>').join('')+'<label>Ткань<input data-bp-item="'+safe(p.id)+'" data-bp-field="fabric" value="'+safe(p.fabric)+'" placeholder="Например, велюр"></label><label>Цвет<input data-bp-item="'+safe(p.id)+'" data-bp-field="color" value="'+safe(p.color)+'"></label>'+(p.modeled?'<label class="bp-check"><input data-bp-item="'+safe(p.id)+'" data-bp-field="enabled" type="checkbox" '+(p.enabled?'checked':'')+'> Участвует в подборе</label>':'<label>Количество в смете<input data-bp-qty="'+safe(p.id)+'" type="number" min="0" step="1" value="'+b.customQty[p.id]+'"></label>')+'</div>'+(p.reference?'<p class="bp-note">Ориентир: '+safe(p.reference.label)+'. <a href="'+safe(p.reference.url)+'" target="_blank" rel="noopener noreferrer">Каталог производителя</a>. Не считается подтверждённой ценой.</p>':'')+'<label>Примечание / источник данных<input data-bp-item="'+safe(p.id)+'" data-bp-field="notes" value="'+safe(p.notes)+'" placeholder="Например, протокол измерений"></label>'+(p.modeled?'<p class="bp-note">'+(p.id==='screen'?'Цена за ширму из '+s.screenSections+' створок. Тарифы вводятся отдельно для каждого числа створок. Размеры одной створки. Настройте число створок в основной вкладке. ':'')+'Коэффициенты α (0–0,99). '+(p.alpha?'Введены пользователем, лабораторно не проверены.':'Сейчас используются оценочные коэффициенты модели, не измерения.')+' Заполните все 6 для замены модели.</p><div class="bp-alpha">'+oct.map((f,i)=>'<label>'+f+' Гц<input data-bp-item="'+safe(p.id)+'" data-bp-field="alpha" data-bp-band="'+i+'" type="number" step=".01" min="0" max=".99" value="'+safe(alpha[i]??'')+'" placeholder="—"></label>').join('')+'</div><button data-bp-alpha="'+safe(p.id)+'">Сохранить коэффициенты</button> <button data-bp-alpha-clear="'+safe(p.id)+'">Сбросить к оценке</button>':'<p class="bp-note">Акустический вклад этого изделия не моделируется. Дополнительная позиция может быть включена в смету независимо от расчёта акустики.</p>')+(p.id.startsWith('custom-')&&p.id!==headphoneId&&p.id!==projectorServiceId?'<button data-bp-delete="'+safe(p.id)+'">Удалить дополнительную позицию</button>':'')+'</details>';
  };
  container.innerHTML='<section class="bp-wrap"><div class="bp-head"><h2>Комплектация и бюджет</h2><p>Каталог acousticspace.ru: опубликованные цены «от», с учётом единиц (погонный метр, м², штука, комплект). Отдельные модели вне каталога сохраняют прежние расценки либо требуют уточнения. Размеры и комплектацию уточняйте перед КП. Смета и оценочный расчёт RT60.</p></div><div class="bp-fields bp-settings">'+input('budget','Бюджет, ₽',b.budget)+input('targetRt','Целевое RT60, с',b.targetRt,.01)+input('install','Монтаж, ₽',b.install,.01)+expenseControl('delivery','Доставка')+expenseControl('extras','Доп. расходы')+'</div><p class="bp-note">Автоматические резервы доставки и доп. расходов — редактируемые проценты от изделий, а не утверждённые тарифы. Фактическая сумма зависит от адреса, объёма и условий монтажа.</p><div class="bp-actions"><button class="bp-primary" data-bp-action="optimize" '+(pending?'disabled':'')+'>'+(pending?'Подбираю…':'Подобрать 3 варианта')+'</button>'+(pending?'<button data-bp-action="cancel">Отменить</button>':'')+''+(b.baseline?'<button data-bp-action="restore">Вернуть исходную комплектацию</button>':'')+'</div><div class="bp-results">'+(pending?'<p class="bp-note" role="status">Подбор выполняется в фоне. '+Math.round(progress*100)+'%</p>':'')+(result?result.reasons.map(x=>'<p class="bp-warning">'+safe(x)+'</p>').join('')+'<div class="bp-plans">'+result.plans.map(p=>p.unavailable?'<article><h3>'+safe(p.label)+'</h3><p>Нет отдельной подходящей комбинации.</p></article>':'<article><h3>'+safe(p.label)+'</h3><p class="bp-note">'+safe(p.description)+'</p><strong class="bp-money">'+(p.total===null?'Неполная смета · '+money(p.knownTotal):money(p.total))+'</strong>'+planExpenses(p)+(p.total===null?'<p class="bp-warning">Не подтверждено в бюджете. '+(p.referenceCost?'С учётом ориентиров «от»: '+money(p.indicativeTotal)+' (не полный итог). ':'')+'Неизвестны цены: '+p.missing.map(k=>safe(b.catalog[k].name)).join(', ')+'.</p>':'')+ '<p>Оценка цели '+p.score+'/100 · RT60 500–1000 Гц: '+mean(p.bands.slice(2,4)).toFixed(2)+' с</p><p>'+planItems(p)+'</p><p>Охват условных зон: '+Math.round(p.cover*100)+'%. '+(mean(p.bands.slice(2,4))>b.targetRt*1.2?'Целевое RT60 не достигнуто; требуется дальнейшая обработка / уточнение расчёта. ':'')+(p.qty.ceiling===16?'Достигнут лимит модели 16 потолочных панелей. ':'')+(p.estimated.length?'Есть оценочные α.':'Все α введены пользователем.')+'</p>'+(p.qty.trap>0?'<p class="bp-note">После применения можно сравнить вариант с Tube Trap в лаборатории; стоимость и эффективность проверяются отдельно.</p>':'')+'<button class="bp-primary" data-bp-plan="'+p.id+'">Применить к комнате</button>'+(p.id==='extended'&&result.pricedAlternative?'<div class="bp-priced-alternative"><b>Альтернатива с известными ценами: '+money(result.pricedAlternative.total)+'</b><p>'+planItems(result.pricedAlternative)+'</p>'+planExpenses(result.pricedAlternative)+'<button data-bp-plan="extended-priced">Применить вариант в бюджете</button></div>':'')+'</article>').join('')+'</div>'+(result.excluded.length?'<p class="bp-note">Не участвуют: '+result.excluded.map(x=>safe(x.name+' ('+x.reason+')')).join('; ')+'</p>':'')+(result.unpriced?.length?'<p class="bp-note">Позиции без подтверждённых цен доступны только как предварительные: '+result.unpriced.map(k=>safe(b.catalog[k].name)).join(', ')+'.</p>':''):'<p class="bp-note">Введите цены изделий и бюджет. Монтаж, доставка и дополнительные позиции учитываются в лимите. Для доставки и дополнительных расходов предусмотрен редактируемый расчётный резерв; проверьте перед заказом.</p>')+'<p class="bp-note">Расчёт RT60 и покрытия — предварительная модель, не гарантия АЧХ, устранения мод или фактической установки. Учитываются габариты, углы и доступные стены; требуется проверка реальных препятствий и замеров. Skyline моделируется с поглощением, рассеивание не входит в оценку RT60.</p></div><div class="bp-head"><h3>Каталог изделий</h3><p>Размеры, ткань, цвет и цена редактируются. Цена 0 означает неизвестную цену. Настенные панели объединены, независимо от расположения. Прежняя отдельная позиция «Мембранная бас-ловушка» и собственные позиции учитываются в смете без акустических обещаний.</p></div><div class="bp-catalog">'+Object.values(b.catalog).filter(p=>!['front','rear'].includes(p.id)).map(productCard).join('')+'</div><button data-bp-action="add">+ Своя позиция</button><div class="bp-head"><h3>Текущая смета и монтажные количества</h3><p>Расчёт по текущим количествам в комнате и дополнительным позициям. Для моделируемых изделий учтены размеры в активной комнате.</p></div><div class="bp-scroll"><table class="bp-table"><thead><tr><th>Изделие / зона</th><th>Кол-во</th><th>Размеры, м</th><th>Цена</th><th>Сумма</th><th>Способ установки</th></tr></thead><tbody>'+quote.lines.map((l,i)=>'<tr><td>'+safe(l.name)+'<small>'+safe(l.zone)+(l.modeled?'':' · только смета')+(l.customSize?' · индивидуальный размер; цена предварительная':'')+(l.color?' · '+safe(l.color):'')+'</small></td><td>'+l.qty+' '+l.unit+'</td><td>'+Object.values(l.dimensions).map(x=>x??'—').join(' × ')+'</td><td>'+(l.unitPrice===null&&l.referencePrice?'от '+money(l.referencePrice)+' (ориентир)':money(l.unitPrice))+'</td><td>'+money(l.total)+'</td><td>'+safe(quote.mounting[i].method)+'</td></tr>').join('')+'</tbody></table></div><p>Изделия (известные цены): '+money(quote.knownSubtotal)+' · монтаж: '+money(quote.expenses.install)+' · доставка: '+money(quote.expenses.delivery)+' · дополнительные расходы: '+money(quote.expenses.extras)+'</p><strong class="bp-money">Итого: '+(quote.total===null?'неполная смета, известных затрат '+money(quote.knownTotal):money(quote.total))+'</strong>'+(quote.missing.length?'<p class="bp-warning">Не указаны цены '+quote.missing.length+' позиций. Итог нельзя считать полным.</p>':'')+'<div class="bp-actions"><button data-bp-action="csv">Скачать смету CSV</button><button data-bp-action="json">Скачать спецификацию JSON</button></div><p class="bp-note">Количество крепежей, несущая способность и технология монтажа требуют отдельной проверки. Выгрузка содержит количество изделий по зонам, а не утверждённые крепёжные нормы.</p></section>';
  for(const el of container.querySelectorAll('details[data-bp-details]'))el.ontoggle=()=>el.open?opened.add(el.dataset.bpDetails):opened.delete(el.dataset.bpDetails);
 }
 container.onchange=e=>{
  const el=e.target,d=el.dataset,s=getState(),b=normalizeBudgetPro(s);
  if(d.bpField==='alpha')return;
  if(d.bpScreenPrice){update(setBudgetUnitPrice(s,'screen',el.value,+d.bpScreenPrice));return;}
  if(d.bpExpenseAuto){const k=d.bpExpenseAuto;b.expenseMode[k]=el.checked?'auto':'manual';b[k]=el.checked?0:quoteExpenseSnapshot(s,k);update({budgetPro:normalizeBudgetPro({...s,budgetPro:b})});return;}
  if(d.bpSetting){const k=d.bpSetting;if(el.valueAsNumber<0){notify('Не допускается отрицательное значение.');render();return}b[k]=amt(el.value)||0;if(k==='delivery'||k==='extras')b.expenseMode[k]='manual';update({budgetPro:normalizeBudgetPro({...s,budgetPro:b})});}
  else if(d.bpQty){if(d.bpQty===projectorServiceId)return;b.customQty[d.bpQty]=quantity(el.value);update({budgetPro:b});}
  else if(d.bpItem&&b.catalog[d.bpItem]){const p=b.catalog[d.bpItem],k=d.bpField;if(['w','h','d'].includes(k))p.dimensions[k]=positive(el.value);else if(k==='unitPrice'){update(setBudgetUnitPrice(s,p.id,el.value));return}else if(k==='enabled')p.enabled=el.checked;else p[k]=cleanText(el.value);if(walls.includes(p.id))for(const id of walls.filter(w=>w!==p.id)){const a=b.catalog[id];if(['w','h','d'].includes(k))a.dimensions[k]=p.dimensions[k];else if(k!=='name')a[k]=p[k];}update({budgetPro:b});}
 };
 container.onclick=e=>{
  const btn=e.target.closest('button');if(!btn)return;pointerButton=null;const d=btn.dataset,s=getState(),b=normalizeBudgetPro(s);
  try{
   if(d.bpAction==='cancel'){stop();render();return}
   if(d.bpAction==='optimize'){
    stop();const token=job;result=null;lastFingerprint=fingerprint(s);pending=true;progress=0;render();
    const accept=r=>{if(dead||token!==job||lastFingerprint!==fingerprint(getState()))return;stop();result=r;render()};
    const fail=err=>{if(dead||token!==job)return;stop();notify('Не удалось подобрать варианты: '+err);render()};
    try{worker=new Worker(new URL('./budget-worker.js',import.meta.url),{type:'module'});worker.onmessage=({data})=>{if(dead||token!==job)return;if(data.error)fail(data.error);else if(data.result)accept(data.result);else if(Number.isFinite(data.progress)){progress=data.progress;const status=container.querySelector('[role=status]');if(status)status.textContent='Подбор выполняется в фоне. '+Math.round(progress*100)+'%'}};worker.onerror=e=>{fail(e.message||'ошибка фонового расчёта')};worker.postMessage({state:s})}
    catch(e){setTimeout(()=>{if(dead||token!==job)return;try{accept(optimizeBudget(s))}catch(err){fail(err.message)}},0)}
    return;
   }
   if(d.bpPlan){update(applyBudgetPlan(s,d.bpPlan==='extended-priced'?result?.pricedAlternative:result?.plans.find(p=>p.id===d.bpPlan)));notify('Комплектация применена. Исходная сохранена.');return}
   if(d.bpAction==='restore'){update(restoreBudgetBaseline(s));notify('Исходная комплектация восстановлена.');return}
   if(d.bpAction==='csv'){download('acoustic-space-smeta.csv',budgetQuoteCSV(s),'text/csv;charset=utf-8');return}
   if(d.bpAction==='json'){download('acoustic-space-specification.json',budgetQuoteJSON(s),'application/json');return}
   if(d.bpAction==='add'){let id='custom-'+Date.now().toString(36);while(b.catalog[id])id+='x';b.catalog[id]={name:'Дополнительное изделие',zone:'По проекту',dimensions:{},unitPrice:null};b.customQty[id]=0;opened.add(id);update({budgetPro:b});return}
   if(d.bpDelete){delete b.catalog[d.bpDelete];delete b.customQty[d.bpDelete];update({budgetPro:b});return}
   if(d.bpAlpha){const cards=btn.closest('details'),values=[...cards.querySelectorAll('[data-bp-field="alpha"]')].map(i=>i.value);if(values.length!==6||!values.every(x=>x!==''&&Number.isFinite(+x)&&+x>=0&&+x<=.99))throw Error('Введите все 6 коэффициентов в диапазоне от 0 до 0,99.');for(const id of walls.includes(d.bpAlpha)?walls:[d.bpAlpha])b.catalog[id].alpha=values.map(Number);update({budgetPro:b});notify('Пользовательские коэффициенты сохранены.');return}
   if(d.bpAlphaClear){for(const id of walls.includes(d.bpAlphaClear)?walls:[d.bpAlphaClear])b.catalog[id].alpha=null;update({budgetPro:b});return}
  }catch(err){notify(err.message);render()}
 };
 render();
 return ()=>{dead=true;stop();container.onclick=null;container.onchange=null;container.onpointerdown=null;container.onpointerup=null;container.onpointercancel=null};
}
