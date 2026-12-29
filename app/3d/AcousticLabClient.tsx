'use client'

import { useEffect, useRef, useState } from 'react'
import { ConsentCheckbox } from '@/components/ui/ConsentCheckbox'
import { Button } from '@/components/ui/Button'
import { LEAD_ACK, LEAD_MESSAGE, readProjectMessage, type StagedAcousticProject } from '@/lib/acoustic-project'

export default function AcousticLabClient() {
  const iframe = useRef<HTMLIFrameElement>(null)
  const formSection = useRef<HTMLElement>(null)
  const pendingRef = useRef(false)
  const [project,setProject] = useState<StagedAcousticProject|null>(null)
  const [consent,setConsent] = useState(false)
  const [status,setStatus] = useState<'idle'|'loading'|'error'|'success'>('idle')
  const [error,setError] = useState('')

  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if(e.origin !== window.location.origin || e.source !== iframe.current?.contentWindow || e.data?.type !== LEAD_MESSAGE) return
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
      iframe.current?.contentWindow?.postMessage({type: LEAD_ACK, requestId, ok: true}, window.location.origin)
      setTimeout(() => formSection.current?.scrollIntoView({behavior: 'smooth', block: 'start'}), 100)
    }
    window.addEventListener('message',receive)
    return () => window.removeEventListener('message',receive)
  }, [])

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
  return <>
    <div className="wrap py-5"><a href="/" className="text-sm text-muted hover:text-accent">← Главная</a>
      <h1 className="mt-3 text-[clamp(28px,4vw,48px)] font-semibold" style={{fontFamily:'var(--font-cormorant)'}}>3D-калькулятор акустики</h1>
      <p className="mt-2 text-sm text-muted">Создайте комнату, расставьте изделия, сравните расчётный эффект и отправьте проект специалисту.</p>
    </div>
    <div className="mx-auto max-w-[1900px] px-2 sm:px-4">
      <iframe ref={iframe} src="/3d/index.html" title="Интерактивная акустическая лаборатория" className="block w-full rounded-xl border-0 bg-[#F7F2EA]" style={{height:'max(720px, 85dvh)'}} />
      <p className="mt-2 px-2 text-xs text-muted">Расчёты предварительные. Для точного проекта необходимы измерения и консультация специалиста.</p>
    </div>
    <section ref={formSection} className="wrap py-12 scroll-mt-24">
      <div className="mx-auto max-w-2xl rounded-2xl border border-[var(--line)] bg-[var(--cream-2)] p-6 sm:p-8">
        <h2 className="text-3xl font-semibold" style={{fontFamily:'var(--font-cormorant)'}}>Обсудить проект со специалистом</h2>
        {status==='success' ? <p role="status" className="mt-4 text-green-700">Проект и контакты отправлены. Специалист свяжется с вами.</p> : <>
          <p className="mt-2 text-sm text-muted">{project?'Проверьте подготовленные вложения, заполните контакты и подтвердите отправку.':'В калькуляторе нажмите «Уточнить проект и стоимость у специалиста» и передайте подготовленный PDF и JSON.'}</p>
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
    </section>
  </>
}
