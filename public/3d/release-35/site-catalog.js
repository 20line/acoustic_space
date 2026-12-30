import {siteCatalog} from './site-products.js';
export {siteCatalog};
export const siteCatalogRevision=siteCatalog.map(p=>p.id+":"+p.price+":"+p.priceUnit).join("|");
// Matching storefront SKUs only. Other models remain separately available as
// previously specified products; we never equate a Skyline with QRD or PRD.
const map={side:'panel-bazaltovaya',front:'panel-bazaltovaya',rear:'panel-bazaltovaya',ceiling:'panel-bazaltovaya',trap:'bass-trap-corner',tubeMembrane:'tube-trap',diffuser:'skyline-diffuser',siteWoodFrame:'mobile-wood-frame',screen:'shirma-zapisi',sitePremium:'panel-premium-rt60',sitePhoto:'panel-fotopechat',siteQrd:'diffuser-qrd',siteQrd7:'diffuzor-qrd-7',sitePrd:'prd-diffuser'};
const byId=Object.fromEntries(siteCatalog.map(p=>[p.id,p]));
export const siteForModel=k=>byId[map[k]]||null;
export const siteModelName=k=>({side:'Настенные панели · базальт',front:'Настенные панели · базальт',rear:'Настенные панели · базальт',ceiling:'Потолочные панели · базальт',trap:'Угловые басовые ловушки',tubeMembrane:'Tube Trap · герметичный',diffuser:'Диффузор Skyline 3D',siteWoodFrame:'Мобильная панель Wood Frame',screen:'Акустическая ширма для записи',sitePremium:'Панель премиум с замером RT60',sitePhoto:'Акустическая панель с фотопечатью',siteQrd:'Диффузор QRD',siteQrd7:'Рассеивающая панель QRD-7',sitePrd:'Диффузор PRD'})[k]||null;
export const siteModelDims={side:{w:.63,h:1.2,d:.12},front:{w:.63,h:1.2,d:.12},rear:{w:.63,h:1.2,d:.12},ceiling:{w:.63,h:1.2,d:.12},trap:{w:.30,h:1.2,d:.30},tubeMembrane:{w:.30,h:1,d:.30},diffuser:{w:.60,h:.60,d:.12},siteWoodFrame:{w:1.04,h:2.08,d:.12},screen:{w:.63,h:2,d:.06},sitePremium:{w:.63,h:1.2,d:.12},sitePhoto:{w:.63,h:1.2,d:.11},siteQrd:{w:.7,h:.6,d:.12},siteQrd7:{w:.486,h:1.23,d:.16},sitePrd:{w:.4,h:1.2,d:.08}};
export const legacyDims={side:{w:.63,h:1.2,d:.10},front:{w:.63,h:1.2,d:.10},rear:{w:.63,h:1.2,d:.10},ceiling:{w:.63,h:1.2,d:.10},trap:{w:.50,h:1,d:.50},tubeMembrane:{w:.40,h:1,d:.40},diffuser:{w:.60,h:.60,d:.16},gobo:{w:.63,h:1.5,d:.12},screen:{w:.63,h:1.5,d:.12}};
// Bundles and services without a single geometry or absorption profile are
// available in the quote; don't give them fictitious acoustic effect or charge
// both the kit and its constituent 3D models without explicit warning.
const extraDims={'diffuser-qrd':{w:.7,h:.6,d:.12},'diffuzor-qrd-7':{w:.486,h:1.23,d:.16},'panel-premium-rt60':{w:.63,h:1.2,d:.12},'panel-fotopechat':{w:.63,h:1.2,d:.11},'prd-diffuser':{w:.4,h:1.2,d:.08}};
export const siteExtras=siteCatalog.filter(p=>!Object.values(map).includes(p.id)).map(p=>({...p,key:'custom-site-'+p.id,dimensions:extraDims[p.id]||{},unit:p.category==='sets'||p.category==='services'?'компл.':p.priceUnit.includes('м²')?'м²':'шт'}));
export const siteExtra=id=>siteExtras.find(p=>p.key===id)||null;
export const newSiteWallKeys=['sitePremium','sitePhoto','siteQrd','siteQrd7','sitePrd'];
export const slottedSiteKeys=['siteQrd','sitePrd'];
export const isMobilePanel=k=>k==='gobo'||k==='siteWoodFrame';
export const siteDiffuserKeys=['siteQrd','siteQrd7','sitePrd'];
export const siteProduct=id=>siteForModel(id)||siteExtra(id);
export const priceBasis=id=>id==='trap'?'пог. м':id==='siteQrd'||siteExtra(id)?.unit==='м²'?'м²':null;
// Tariff stays per metre / square metre, quote rows show computed per item.
export function pricedItem(id,rate,d,siteVersion=0){if(!(rate>0))return null;if(siteVersion!==3)return rate;const basis=priceBasis(id);if(basis==='пог. м')return d.h>0?Math.round(rate*d.h*100)/100:null;if(basis==='м²')return d.w>0&&d.h>0?Math.round(rate*d.w*d.h*100)/100:null;return rate;}
export function sitePriceText(p){return 'от '+Number(p.price).toLocaleString('ru-RU')+' ₽ '+p.priceUnit.replace(/^от\s*/, '');}
