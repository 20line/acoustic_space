'use client'

import { useEffect, useRef, useState } from 'react'
import { ConsentCheckbox } from '@/components/ui/ConsentCheckbox'
import { LanguageSelect } from '@/components/layout/LanguageSelect'
import { Button } from '@/components/ui/Button'
import styles from './lab-shell.module.css'
import { LEAD_ACK, LEAD_MESSAGE, readProjectMessage, type StagedAcousticProject } from '@/lib/acoustic-project'

export default function AcousticLabClient() {
  const iframe = useRef<HTMLIFrameElement>(null)
  const formDialog = useRef<HTMLDialogElement>(null)
  const [formOpen,setFormOpen] = useState(false)
  const pendingRef = useRef(false)
  const [project,setProject] = useState<StagedAcousticProject|null>(null)
  const [consent,setConsent] = useState(false)
  const [status,setStatus] = useState<'idle'|'loading'|'error'|'success'>('idle')
  const [error,setError] = useState('')

  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if(e.origin !== window.location.origin || e.source !== iframe.current?.contentWindow) return
      if(e.data?.type==='acoustic-space:catalog'){document.getElementById('lab-products')?.scrollIntoView({behavior:'smooth'});return}
      if(e.data?.type !== LEAD_MESSAGE) return
      const result = readProjectMessage(e.data)
      const requestId = e.data?.requestId
      if(typeof requestId !== 'string' || requestId.length > 120) return
      if(!result || pendingRef.current) {
        iframe.current?.contentWindow?.postMessage({type: LEAD_ACK, requestId, ok: false, reason: 'Формат проекта или размер файла не поддерживаются. Повторите после завершения отправки.'}, window.location.origin)
        return
      }
      setProject(result.project)
      setConsent(false)
      setStatus('idle')
      setError('')
      setFormOpen(true)
      iframe.current?.contentWindow?.postMessage({type: LEAD_ACK, requestId, ok: true}, window.location.origin)
    }
    window.addEventListener('message',receive)
    return () => window.removeEventListener('message',receive)
  }, [])

  useEffect(() => {
    const dialog = formDialog.current
    if (!dialog) return
    if (formOpen && !dialog.open) dialog.showModal()
    else if (!formOpen && dialog.open) dialog.close()
  }, [formOpen])

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(!project || !consent || pendingRef.current) return
    const fd = new FormData(e.currentTarget)
    fd.set('consent','true')
    fd.set('projectName',project.name)
    fd.set('roomType',project.roomType)
    fd.set('pdf',project.pdf,project.pdf.name)
    fd.set('json',project.json,project.json.name)
    pendingRef.current=true
    setStatus('loading')
    try {
      const response=await fetch('/api/acoustic-project',{method:'POST',body:fd})
      if(!response.ok) {
        const err=await response.json().catch(()=>({}))
        throw new Error(typeof err.error==='string'?err.error:'Не удалось отправить проект.')
      }
      setStatus('success')
      setProject(null)
      setConsent(false)
      e.currentTarget?.reset()
    } catch (e) {
      setError(e instanceof Error?e.message:'Не удалось отправить проект.')
      setStatus('error')
    } finally {pendingRef.current=false}
  }

  const field='w-full rounded-xl border border-[var(--line)] bg-white/70 px-4 py-3 text-[15px] outline-none focus:border-accent'
  return <main id="lab-workspace" className={styles.shell}>
    <nav className={styles.bar} aria-label="Навигация по сайту">
      <a href="/" className={styles.back}>← На сайт</a>
      <h1 className={styles.title}>3D-калькулятор акустики</h1>
      <LanguageSelect className="as-lab-language" />
      <a href="#lab-products" className={styles.catalogLink}>Каталог ↓</a>
      {project && !formOpen && <button type="button" className={styles.resume} onClick={()=>setFormOpen(true)}>Продолжить заявку</button>}
    </nav>
    <iframe ref={iframe} src="/3d/index.html" title="Интерактивная акустическая лаборатория" className={styles.frame} />
    <dialog ref={formDialog} className={styles.dialog} aria-labelledby="acoustic-form-title" onCancel={e=>{e.preventDefault();if(!pendingRef.current)setFormOpen(false)}} onClose={()=>setFormOpen(false)}>
      <div className={styles.dialogBody}>
        <div className={styles.dialogHead}><h2 id="acoustic-form-title" className="text-3xl font-semibold" style={{fontFamily:'var(--font-cormorant)'}}>Обсудить проект со специалистом</h2><button className={styles.close} type="button" aria-label="Закрыть заявку" disabled={status==='loading'} onClick={()=>setFormOpen(false)}>×</button></div>
        {status==='success' ? <p role="status" className="mt-4 text-green-700">Проект и контакты отправлены. Специалист свяжется с вами.</p> : <>
          <p className="mt-2 text-sm text-muted">{project?'Проверьте подготовленные вложения, заполните контакты и подтвердите отправку.':'В калькуляторе нажмите «Обсудить со специалистом» и передайте подготовленный PDF и JSON.'}</p>
          {project && <div className="my-4 rounded-xl border border-[var(--line)] bg-white/70 p-4">
            <strong>{project.name}</strong><p className="mt-1 whitespace-pre-line text-xs text-muted">{project.summary.slice(0,3000)}</p>
            <p className="mt-2 text-sm">✓ PDF-отчёт · ✓ редактируемый JSON</p>
            <button type="button" disabled={status==='loading'} className="mt-2 text-sm underline" onClick={()=>{setProject(null);setConsent(false)}}>Удалить вложения</button>
          </div>}
          <form onSubmit={submit} className="mt-5 grid gap-3">
            <input name="name" required minLength={2} maxLength={100} placeholder="Имя *" aria-label="Имя" className={field}/>
            <input name="phone" type="tel" required minLength={10} maxLength={30} placeholder="Телефон *" aria-label="Телефон" className={field}/>
            <input name="email" type="email" maxLength={120} placeholder="Email" aria-label="Email" className={field}/>
            <input name="telegram" maxLength={80} placeholder="Telegram (необязательно)" aria-label="Telegram" className={field}/>
            <textarea name="comment" maxLength={250} placeholder="Дополнительный комментарий" aria-label="Дополнительный комментарий" rows={3} className={field}/>
            <ConsentCheckbox id="lab-consent" checked={consent} onChange={setConsent}/>
            {status==='error' && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <Button type="submit" variant="dark" loading={status==='loading'} disabled={!project||!consent||status==='loading'}>Отправить проект специалисту</Button>
          </form>
        </>}
      </div>
    </dialog>
  </main>
}
