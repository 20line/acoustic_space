import {LANGS,createTranslator} from './locale-core-v36.mjs?rev=1';
const KEY='acoustic-space-language-v1';
const ATTR=['title','aria-label','placeholder','alt'];
const SKIP='script,style,noscript,textarea,[contenteditable=true],[data-l10n-ignore],pre,code';
const valid=x=>LANGS.includes(x)?x:'ru';
const read=()=>{try{return valid(new URL(location.href).searchParams.get('lang')||localStorage.getItem(KEY));}catch{return 'ru';}};
let requested=read(),language='ru',version=0,tr=s=>s;
let observer=null,roots=new Set(),pending=false;
const original=new WeakMap(),attrs=new WeakMap(),dictionary=new Map();
const excluded=e=>!e||!!e.closest?.(SKIP);
function updateText(n){
 const parent=n.parentElement;if(excluded(parent)||parent.tagName==='OPTION'&&!parent.hasAttribute('value'))return;
 const prev=original.get(n),current=n.nodeValue;
 const src=prev&&prev.last===current?prev.src:current;
 const last=tr(src);
 if(last!==current)n.nodeValue=last;
 if(last!==src||prev)original.set(n,{src,last});
}
function updateAttrs(e){
 if(excluded(e))return;
 let records=attrs.get(e);
 for(const a of ATTR){
  if(!e.hasAttribute(a))continue;
  const current=e.getAttribute(a),prev=records?.[a],src=prev&&prev.last===current?prev.src:current,last=tr(src);
  if(last!==current)e.setAttribute(a,last);
  if(last!==src||prev){if(!records){records={};attrs.set(e,records);}records[a]={src,last};}
 }
}
function walk(root){
 if(root.nodeType===3){updateText(root);return;}
 if(root.nodeType!==1||excluded(root))return;
 updateAttrs(root);
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
  acceptNode(n){return n.nodeType===1&&excluded(n)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}
 });
 for(let n=walker.nextNode();n;n=walker.nextNode()){
  if(n.nodeType===3)updateText(n);else updateAttrs(n);
 }
}
function flush(){pending=false;const work=[...roots];roots.clear();if(language==='ru')return;const selected=new Set(work);for(const n of work)if(n.isConnected){let par=n.parentNode,covered=false;while(par){if(selected.has(par)){covered=true;break;}par=par.parentNode;}if(!covered)walk(n);}}
function queue(n){roots.add(n);if(!pending){pending=true;queueMicrotask(flush);}}
function syncSelectors(){
 document.querySelectorAll('select[data-acoustic-language]').forEach(s=>{if(s.value!==language)s.value=language;});
 document.documentElement.lang=language==='zh'?'zh-CN':language;
 document.documentElement.dataset.acousticLanguage=language;
}
function watch(){
 observer?.disconnect();
 if(language==='ru')return;
 observer=new MutationObserver(records=>{
  for(const r of records){
   if(r.type==='childList')for(const n of r.addedNodes){if(n.nodeType===1&&(n.matches('select[data-acoustic-language]')||n.querySelector('select[data-acoustic-language]')))syncSelectors();queue(n);}
   else queue(r.target);
  }
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});
 if(document.head)observer.observe(document.head,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});
}
async function setLanguage(next,{persist=true,url=true}={}){
 next=valid(next);requested=next;const id=++version;
 let t=s=>s;
 if(next!=='ru'){
  try{
   if(!dictionary.has(next)){
    const r=await fetch('/i18n/'+next+'-v36.json?rev=1',{cache:'force-cache'});
    if(!r.ok)throw Error('Missing language dictionary');
    dictionary.set(next,createTranslator(await r.json()));
   } t=dictionary.get(next);
  }catch(e){if(id===version){requested=language;syncSelectors();console.error('Acoustic Space localization',e);}return false;}
 }
 if(id!==version)return false;
 observer?.disconnect();roots.clear();tr=t;language=next;syncSelectors();walk(document.body);updateText(document.querySelector('title')?.firstChild||document.createTextNode(''));watch();
 if(persist)try{localStorage.setItem(KEY,next);}catch{}
 if(url){const u=new URL(location.href);if(next==='ru')u.searchParams.delete('lang');else u.searchParams.set('lang',next);history.replaceState(history.state,'',u.href);}
 window.dispatchEvent(new CustomEvent('acoustic-language-changed',{detail:next}));return true;
}
window.acousticLocalization={get language(){return language;},setLanguage,translate:s=>tr(s)};
document.addEventListener('change',e=>{if(e.target instanceof HTMLSelectElement&&e.target.matches('[data-acoustic-language]'))setLanguage(e.target.value);});
window.addEventListener('storage',e=>{if(e.key===KEY&&valid(e.newValue)!==requested)setLanguage(e.newValue,{persist:false,url:false});});
window.addEventListener('acoustic-language-sync',()=>{const l=read();if(l!==requested)setLanguage(l,{persist:false,url:false});else syncSelectors();});
function start(){const query=new URL(location.href).searchParams.get('lang');setLanguage(requested,{persist:LANGS.includes(query),url:false});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
