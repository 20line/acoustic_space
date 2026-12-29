/* This adapter belongs to acousticspace.ru (the future embedding page), NOT
   the private calculator. Integration needs the actual website form/backend.
   Choose the contact-form's real controls through component refs. */
import {installConsultationReceiver,LAB_ORIGIN,SITE_ORIGIN} from './lead-handoff.js';
const accepted=(input,file)=>!input.accept||input.accept.split(',').some(t=>{const x=t.trim().toLowerCase();return x===''||x==='*/*'||x===file.type||x===file.type.split('/')[0]+'/*'||x.startsWith('.')&&file.name.toLowerCase().endsWith(x);});
// For an ordinary native form whose existing file input allows multiple PDFs
// and JSON files, this adapter preserves earlier uploads and contact fields.
// A controlled React/Vue upload component should instead supply its documented
// `stageDraft` callback directly to installConsultationReceiver.
export function bindNativeConsultationForm({iframe,fileInput,descriptionInput,onPrepared=()=>{},origin=LAB_ORIGIN,maxFiles=10,maxBytes=20*1024*1024}){
 if(!iframe?.contentWindow||!fileInput||fileInput.type!=='file'||!descriptionInput||typeof descriptionInput.value!=='string')throw Error('Укажите реальные элементы формы.');
 return installConsultationReceiver({frameWindow:iframe.contentWindow,origin,stageDraft:async({draft,files})=>{
  // Refuse rather than partially stage if native input or accepted types would
  // not support both files. The browser then presents the manual fallback.
  const pdf=new File([files.pdf],files.pdfName,{type:files.pdf.type}),json=new File([files.json],files.jsonName,{type:files.json.type});
  if(!fileInput.multiple||![pdf,json].every(f=>accepted(fileInput,f)))return false;
  if((await pdf.slice(0,5).text())!=='%PDF-')return false;
  let data;try{data=JSON.parse(await json.text());}catch{return false;}
  if(data?.format!=='acoustic-space-room'||data.schemaVersion!==1||!data.room||data.consultation?.id!==draft.id)return false;
  const previous=Array.from(fileInput.files||[]),combined=[...previous,pdf,json];
  if(combined.length>maxFiles||combined.reduce((n,f)=>n+f.size,0)>maxBytes)return false;
  if(typeof DataTransfer!=='function')return false;
  const dt=new DataTransfer();for(const f of combined)dt.items.add(f);
  const old=descriptionInput.value,newText=[old.trim(),draft.text].filter(Boolean).join('\n\n');
  if(descriptionInput.maxLength>=0&&newText.length>descriptionInput.maxLength)return false;
  // Appending uses only the description field, never the existing name/phone/
  // email/Telegram fields. No form.submit(), fetch(), or consent changes.
  fileInput.files=dt.files;if(fileInput.files.length!==combined.length)return false;
  descriptionInput.value=newText;fileInput.dispatchEvent(new Event('input',{bubbles:true}));fileInput.dispatchEvent(new Event('change',{bubbles:true}));descriptionInput.dispatchEvent(new Event('input',{bubbles:true}));descriptionInput.dispatchEvent(new Event('change',{bubbles:true}));
  if(fileInput.files.length!==combined.length||descriptionInput.value!==newText)return false;
  onPrepared({draft,filename:pdf.name});return true;
 }});
}
export const OFFICIAL_ACOUSTIC_ORIGIN=SITE_ORIGIN;
