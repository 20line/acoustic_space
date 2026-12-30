'use client'
import {useEffect} from 'react'
export function LocalizationRuntime(){
 useEffect(()=>{
  const id='acoustic-localization-runtime'
  if(!document.getElementById(id)){
    const script=document.createElement('script');script.id=id;script.type='module';script.src='/i18n/locale-v35.mjs?rev=3';document.body.appendChild(script)
  }else window.dispatchEvent(new Event('acoustic-language-sync'))
 },[])
 return null
}
