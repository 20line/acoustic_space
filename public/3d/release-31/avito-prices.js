import {siteCatalogRevision,siteForModel,siteExtras,siteModelDims,legacyDims,siteModelName,sitePriceText} from './site-catalog.js';
// Listing prices supplied by Acoustic Space, 28.12.2026; not a verified size-specific tariff.
export const avitoBasePrices={side:3333,front:3333,rear:3333,ceiling:6500,trap:6900,tube:10000,tubeMembrane:20000,tallPanel:6500};
export const avitoExtras={
 tall:{name:'Высокая панель 200×63×10 см',price:6500,w:.63,h:2,d:.1,note:'Длинные акустические панели — цена объявления'},
 'custom-avito-wall3500':{name:'Акустическая панель (другое объявление)',price:3500,note:'Акустические панели — отдельное объявление, размеры уточнить'},
 'custom-avito-thick':{name:'Толстая акустическая панель',price:5000},
 'custom-avito-elite':{name:'Акустическая панель Elite',price:7500},
 'custom-avito-print1':{name:'Панель с индивидуальным принтом',price:9000},
 'custom-avito-print2':{name:'Акустическая панель с принтом',price:9500},
 'custom-avito-8':{name:'Комплект акустических панелей — 8 шт.',price:22000,note:'Цена за комплект из 8 шт., не за одну панель',unit:'компл.'},
 'custom-avito-tube9000':{name:'Цилиндрическая бас-ловушка (другое объявление)',price:9000},
 'custom-avito-qrd':{name:'Акустическая панель QRD',price:15000,note:'QRD, не Skyline'},
 'custom-avito-helmholtz':{name:'Резонатор Гельмгольца / бас-ловушка',price:20000,note:'Отдельная от мембранной ловушки позиция'},
 'custom-avito-screen18000':{name:'Акустическая ширма',price:18000,note:'Цена за изделие, не за отдельную GOBO-панель'},
 'custom-avito-screen21000':{name:'Акустическая ширма Acoustic Space',price:21000,note:'Цена за изделие, не за отдельную GOBO-панель'},
 'custom-avito-hifi':{name:'Тумба Hi-Fi 19″ наклонная 10–12U',price:12000},
 'custom-avito-rack':{name:'Деревянная рэковая стойка 19″',price:7000},
 'custom-avito-headphones':{name:'Подставка для студийных наушников',price:2200}
};
const source='Авито Acoustic Space, 28.12.2026. Цена объявления; размер и комплектацию уточнить.';
export function withAvitoPrices(s){
 if(s.avitoPricesVersion===3&&s.siteCatalogRevision===siteCatalogRevision)return s;
 const legacy=s.avitoPricesVersion===2;
 let prices={...s.prices},b={...s.budgetPro,catalog:{...s.budgetPro?.catalog},customQty:{...s.budgetPro?.customQty}};
 for(const [id,p] of Object.entries(avitoBasePrices)){
  const old=b.catalog[id]||{},chosen=+old.unitPrice>0?+old.unitPrice:+prices[id]>0?+prices[id]:p;
  prices[id]=chosen;b.catalog[id]={...old,unitPrice:chosen,notes:old.notes||(id==='tubeMembrane'?'Цена производителя: 20 000 ₽ за модуль.':source)+(id==='tube'?' Другое объявление — 9 000 ₽.':id==='trap'?' Уточнить цену за модуль.':'')};
 }
 for(const [id,p] of Object.entries(avitoExtras)){
  const old=b.catalog[id]||{};b.catalog[id]={...old,name:old.name||p.name,unitPrice:+old.unitPrice>0?+old.unitPrice:p.price,dimensions:old.dimensions||{w:p.w??null,h:p.h??null,d:p.d??null},unit:p.unit||old.unit||'шт',notes:old.notes||source+(p.note?' '+p.note:'.')};
  b.customQty[id]=b.customQty[id]??0;
 }
 // The owner designated the public website as the price source. Preserve
 // geometry of an already saved project, and migrate published rates exactly.
 const dimensions={...s.dimensions};
 for(const id of Object.keys(siteModelDims)){
  const product=siteForModel(id),old=b.catalog[id]||{};
  if(legacy&&s.qty[id]>0&&legacyDims[id]&&!dimensions[id])dimensions[id]={...legacyDims[id]};
  const value=id==='screen'&&s.screenSections!==3?0:product.price;
  prices[id]=value;b.catalog[id]={...old,name:siteModelName(id),unitPrice:value||null,dimensions:{...(dimensions[id]||siteModelDims[id])},notes:'Каталог acousticspace.ru: '+sitePriceText(product)+'. Ориентировочная цена; фактический размер согласуется.'};
 }
 b.screenPrices={2:b.screenPrices?.[2]??null,3:siteForModel('screen').price,4:b.screenPrices?.[4]??null};
 // Actual published additional products, exact distinct SKU and billing basis.
 for(const p of siteExtras){b.catalog[p.key]={...b.catalog[p.key],name:p.name,unitPrice:p.price,dimensions:p.dimensions,unit:p.unit,notes:'Каталог acousticspace.ru: '+sitePriceText(p)+'. Только смета; без самостоятельной симуляции акустики.'};b.customQty[p.key]=b.customQty[p.key]??0;}
 return {...s,dimensions,prices,budgetPro:b,avitoPricesVersion:3,siteCatalogRevision};
}
