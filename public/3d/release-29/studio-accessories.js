import {normalizeBudgetPro} from './budget-pro.js';
export const headphoneStandId='custom-avito-headphones';
export const headphoneStandDefaultPrice=2200;
export function headphoneQuantity(s){return Math.max(0,Math.floor(+s?.budgetPro?.customQty?.[headphoneStandId]||0));}
// Auto defaults only for studio purpose; explicit user removal/quantity is
// respected and persists even when reopening or switching between purposes.
export function studioAccessoryDefaults(s){
 const b=normalizeBudgetPro(s),prior=headphoneQuantity(s);
 const valid=['auto','manual'].includes(s.studioStandPreference);
 const preference=valid?s.studioStandPreference:(prior>0?'manual':'auto');
 if(!s.budgetPro?.catalog?.[headphoneStandId]){
  b.catalog[headphoneStandId]={...b.catalog[headphoneStandId],name:'Подставка для студийных наушников',zone:'Рабочий стол',unitPrice:headphoneStandDefaultPrice,notes:'Цена объявления Acoustic Space; уточнить при заказе.'};
 }
 b.customQty[headphoneStandId]=preference==='auto'?(s.type==='studio'?2:0):prior;
 return {...s,studioStandPreference:preference,budgetPro:b};
}
export function changeStandCount(s,n){
 const b=studioAccessoryDefaults(s).budgetPro;
 b.customQty[headphoneStandId]=Math.max(0,Math.min(10000,Math.floor(+n||0)));
 return {...s,studioStandPreference:'manual',budgetPro:b};
}
