import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createTranslator,LANGS} from '../public/i18n/locale-core-v36.mjs';
test('exact visible text and whitespace, preserving unknown text',()=>{
 const t=createTranslator({'Начать заново':'Start over','Комната':'Room'});
 assert.equal(t('  Начать заново\n'),'  Start over\n');
 assert.equal(t('Комната'),'Room');
 assert.equal(t('Личная пользовательская запись'),'Личная пользовательская запись');
 assert.equal(t('1.25'),'1.25');
});
test('dynamic measurements preserve numeric values and recursively translate captures',()=>{
 const t=createTranslator({'Угол ¤° · база ¤ м':'Angle ¤° · spacing ¤ m','Выбрано: ¤':'Selected: ¤','Панель':'Panel'});
 assert.equal(t('Угол 60° · база 2,05 м'),'Angle 60° · spacing 2,05 m');
 assert.equal(t('Выбрано: Панель'),'Selected: Panel');
 assert.equal(t('60 Гц · +3 дБ'),'60 Hz · +3 dB');
});
test('all locale catalogs contain core application and studio signature',()=>{
 for(const lang of LANGS.filter(x=>x!=='ru')){
  const dict=JSON.parse(fs.readFileSync(new URL('../public/i18n/'+lang+'-v36.json',import.meta.url)));
  const t=createTranslator(dict);
  for(const name of ['Студия Георгия Шхунянца','Лаборатория комнаты','Интерьер','Моя комната','Карта баса','Каталог изделий','Проект'])assert.notEqual(t(name),name,lang+' '+name);
  for(const [src,v] of Object.entries(dict))assert.equal(src.split('¤').length,v.split('¤').length,lang+' '+src);
 }
});
test('four dictionaries share identical keys and localize dynamic quote rows',()=>{
 const keys=lang=>Object.keys(JSON.parse(fs.readFileSync(new URL('../public/i18n/'+lang+'-v36.json',import.meta.url)))).sort();
 const reference=keys('en');assert.ok(reference.length>3000);
 for(const lang of LANGS.filter(x=>x!=='ru')){
  assert.deepEqual(keys(lang),reference,lang+' catalog parity');
  const t=createTranslator(JSON.parse(fs.readFileSync(new URL('../public/i18n/'+lang+'-v36.json',import.meta.url))));
  for(const s of ['20 шт.','414 416 ₽ + уточнить','Настенные панели · базальт × 10 шт','Установка и настройка проектора × 1 усл. · только смета','Затухание: 1,83 → 0,50 с (500 Гц)']){
   const localized=t(s);assert.notEqual(localized,s,lang+' '+s);assert.deepEqual(localized.match(/\d[\d ,]*/g)?.map(v=>v.trim()),s.match(/\d[\d ,]*/g)?.map(v=>v.trim()));
  }
 }
});
test('brand logos link to the home page even inside the embedded calculator',()=>{
 const html=fs.readFileSync(new URL('../public/3d/index.html',import.meta.url),'utf8');
 const header=fs.readFileSync(new URL('../components/layout/Header.tsx',import.meta.url),'utf8');
 assert.match(html,/<a class="brand brand-home" href="\/" target="_top" aria-label="На главную"[^>]*>[^]*?<strong>ACOUSTIC SPACE<\/strong>[^]*?<\/a>/);
 assert.equal((header.match(/href="\/"\s+aria-label="На главную"/g)||[]).length,2);
 for(const lang of LANGS.filter(x=>x!=='ru')){
  const dict=JSON.parse(fs.readFileSync(new URL('../public/i18n/'+lang+'-v36.json',import.meta.url)));
  assert.ok(dict['На главную']);
 }
});
