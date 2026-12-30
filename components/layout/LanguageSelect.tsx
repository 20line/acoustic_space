'use client'

import { useEffect, useRef } from 'react'

export function LanguageSelect({ light=false, className='' }: { light?:boolean; className?:string }) {
 const ref=useRef<HTMLSelectElement>(null)
 useEffect(()=>{
  const sync=()=>{if(ref.current)ref.current.value=document.documentElement.dataset.acousticLanguage||'ru'}
  sync();window.addEventListener('acoustic-language-changed',sync)
  window.dispatchEvent(new Event('acoustic-language-sync'))
  return ()=>window.removeEventListener('acoustic-language-changed',sync)
 },[])
 return <label className={`as-language-select ${light?'as-language-light':''} ${className}`} data-l10n-ignore>
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>
  <select ref={ref} data-acoustic-language aria-label="Language / Язык" defaultValue="ru">
   <option value="ru" title="Русский">RU</option><option value="en" title="English">EN</option><option value="zh" title="简体中文">中文</option><option value="it" title="Italiano">IT</option><option value="de" title="Deutsch">DE</option>
  </select>
 </label>
}
