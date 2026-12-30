'use client'

import {useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {ArrowUp,ArrowRight,Search,ShoppingCart} from 'lucide-react'
import {products,productCategories} from '@/data/products'
import {useCart} from '@/context/CartContext'
import styles from './lab-catalog.module.css'

type Localization={language:string;translate:(s:string)=>string}
const fold=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim()
const locales=()=>typeof window==='undefined'?undefined:(window as Window&{acousticLocalization?:Localization}).acousticLocalization

export function LabCatalog(){
 const [category,setCategory]=useState('all')
 const [query,setQuery]=useState('')
 const [sort,setSort]=useState('default')
 const [locale,setLocale]=useState('ru')
 const [adding,setAdding]=useState<string|null>(null)
 const [addError,setAddError]=useState<string|null>(null)
 const {addItem,openDrawer,cart}=useCart()
 useEffect(()=>{
  const sync=()=>setLocale(locales()?.language||document.documentElement.dataset.acousticLanguage||'ru')
  sync();window.addEventListener('acoustic-language-changed',sync)
  return ()=>window.removeEventListener('acoustic-language-changed',sync)
 },[])
 const categories=useMemo(()=>productCategories.filter(c=>products.some(p=>p.category===c.slug)),[])
 const visible=useMemo(()=>{
  const t=locales()?.translate||((s:string)=>s);const terms=fold(query).split(/\s+/).filter(Boolean)
  const rows=products.filter(p=>{
   if(category!=='all'&&p.category!==category)return false
   if(!terms.length)return true
   const c=productCategories.find(x=>x.slug===p.category)
   const labels=[p.name,p.tagline,p.category,c?.label||'',...(p.tags||[])]
   const hay=fold(labels.map(v=>v+' '+t(v)).join(' '))
   return terms.every(x=>hay.includes(x))
  })
  return sort==='price-asc'?rows.sort((a,b)=>a.price-b.price):sort==='price-desc'?rows.sort((a,b)=>b.price-a.price):rows
 },[category,query,sort,locale])
 const add=async(p:typeof products[number])=>{
  if(adding)return;setAdding(p.id);setAddError(null)
  try{if(!await addItem({productId:p.id,productName:p.name,unitPrice:p.price*100,quantity:1}))setAddError(p.id)}catch{setAddError(p.id)}finally{setAdding(null)}
 }
 return <section id="lab-products" className={styles.catalog} aria-labelledby="lab-products-heading">
  <div className={styles.wrap}>
   <div className={styles.top}>
    <div><p className={styles.eyebrow}>ACOUSTIC SPACE · Made in Russia · Moscow</p><h2 id="lab-products-heading">Каталог акустических изделий</h2><p className={styles.subtitle}>Выберите изделия для своего помещения. Все товары и цены из действующего каталога Acoustic Space.</p></div>
    <div className={styles.topActions}>
      <a href="#lab-workspace" className={styles.back}><ArrowUp size={15}/> Вернуться в 3D</a>
      <button type="button" className={styles.cart} onClick={openDrawer}><ShoppingCart size={16}/> <span>Моя заявка</span>{!!cart?.count&&<b data-l10n-ignore>{cart.count}</b>}</button>
    </div>
   </div>
   <div className={styles.filters}>
    <div className={styles.chips} aria-label="Категории товаров">
     <button type="button" aria-pressed={category==='all'} onClick={()=>setCategory('all')}>Все товары <small data-l10n-ignore>{products.length}</small></button>
     {categories.map(c=><button type="button" key={c.slug} aria-pressed={category===c.slug} onClick={()=>setCategory(c.slug)}>{c.label} <small data-l10n-ignore>{products.filter(p=>p.category===c.slug).length}</small></button>)}
    </div>
    <div className={styles.tools}>
     <label className={styles.search}><Search size={17} aria-hidden="true"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Найти изделие" aria-label="Поиск по ассортименту"/></label>
     <label className={styles.sort}><select value={sort} onChange={e=>setSort(e.target.value)} aria-label="Сортировка товаров"><option value="default">По умолчанию</option><option value="price-asc">Сначала дешевле</option><option value="price-desc">Сначала дороже</option></select></label>
    </div>
   </div>
   <p role="status" className={styles.count}>Найдено: <b data-l10n-ignore>{visible.length}</b> <span>товаров</span></p>
   <div className={styles.grid}>
    {visible.map(p=><article key={p.id} data-product-id={p.id} className={styles.card}>
     <Link href={`/catalog/${p.category}/${p.slug}`} className={styles.image}>
      <Image src={p.thumbnail} alt={p.name} fill sizes="(max-width: 500px) 48vw, (max-width: 1024px) 32vw, 22vw" className={styles.photo} loading="lazy"/>
     </Link>
     <div className={styles.cardBody}>
      <small className={styles.category}>{productCategories.find(c=>c.slug===p.category)?.label}</small>
      <Link href={`/catalog/${p.category}/${p.slug}`} className={styles.title}><h3>{p.name}</h3></Link>
      <p className={styles.tagline}>{p.tagline}</p>
      <div className={styles.price}><span>от</span> <strong data-l10n-ignore>{p.price.toLocaleString('ru-RU')} ₽</strong><small>{p.priceUnit}</small></div>
      <div className={styles.cardActions}>
       <Link className={styles.details} href={`/catalog/${p.category}/${p.slug}`}>Подробнее <ArrowRight size={14}/></Link>
       <button className={styles.add} type="button" disabled={adding!==null} onClick={()=>void add(p)} aria-label="Добавить в заявку"><ShoppingCart size={16}/><span>{adding===p.id?'Добавляем…':'В заявку'}</span></button>
      </div>
      {addError===p.id&&<p role="alert" className={styles.error}>Не удалось добавить изделие. Попробуйте ещё раз.</p>}
     </div>
    </article>)}
   </div>
   {!visible.length&&<div className={styles.empty}><p>Ничего не найдено</p><button onClick={()=>{setCategory('all');setQuery('')}}>Сбросить фильтры</button></div>}
   <p className={styles.notice}>Цены указаны «от». Размеры, комплектацию, монтаж и доставку уточняет специалист.</p>
   <div className={styles.bottom}><Link href="/catalog">Открыть полный каталог <ArrowRight size={15}/></Link><a href="#lab-workspace">Вернуться к моделированию <ArrowUp size={15}/></a></div>
  </div>
 </section>
}
