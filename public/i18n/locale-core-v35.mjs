export const LANGS=['ru','en','zh','it','de'];
export const normalizeText=s=>String(s??'').replace(/\s+/g,' ').trim();
const CYR=/[А-Яа-яЁё]/;
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function createTranslator(entries={}) {
 const exact=new Map(),templates=[];
 for(const [src,translated] of Object.entries(entries)){
  const s=normalizeText(src),v=normalizeText(translated);
  if(!s||!v||!CYR.test(s))continue;
  if(s.includes('¤')){
   const chunks=s.split('¤');
   if(chunks.length!==v.split('¤').length || chunks.length>7 || chunks.join('').length<2||chunks.slice(1,-1).some(x=>!x))continue;
   try{templates.push({re:new RegExp('^'+chunks.map(escapeRegex).join('(.*?)')+'$','u'),v,weight:chunks.join('').length});}catch{}
  }else exact.set(s,v);
 }
 templates.sort((a,b)=>b.weight-a.weight);
 const cache=new Map();
 function translate(raw,depth=0){
  if(typeof raw!=='string'||!CYR.test(raw)||depth>2)return raw;
  const s=normalizeText(raw);if(!s)return raw;
  if(cache.has(s))return raw.replace(/\S(?:[\s\S]*\S)?/,()=>cache.get(s));
  let out=exact.get(s);
  if(!out)for(const {re,v,weight} of templates){
   const match=re.exec(s);if(!match||weight<5&&match.slice(1).some(x=>!/^[-−+\d.,\s]+$/.test(x)))continue;
   let i=0;out=v.replace(/¤/g,()=>translate(match[++i],depth+1));break;
  }
  // Format numeric readouts without touching identifiers or input values.
  if(!out&&/^[\d\s.,+−-]/.test(s))out=s.replace(/(\d)\s*Гц(?![А-Яа-яЁё])/gu,'$1 Hz').replace(/(\d)\s*кГц(?![А-Яа-яЁё])/gu,'$1 kHz').replace(/(\d)\s*дБ(?![А-Яа-яЁё])/gu,'$1 dB').replace(/(\d)\s*м²/gu,'$1 m²').replace(/(\d)\s*м³/gu,'$1 m³');
  out=out||s;
  if(cache.size>=4096)cache.clear();cache.set(s,out);
  return raw.replace(/\S(?:[\s\S]*\S)?/,()=>out);
 }
 return translate;
}
