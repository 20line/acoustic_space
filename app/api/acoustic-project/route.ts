import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getClientIp, rateLimit } from '@/lib/rate-limit'
import { MAX_PROJECT_FILES, validateProjectFiles } from '@/lib/acoustic-project'

const schema=z.object({
  name:z.string().trim().min(2).max(100),
  phone:z.string().trim().min(10).max(30).regex(/^[\d+ ()-]+$/),
  email:z.string().max(120).email().or(z.literal('')),
  telegram:z.string().max(80),
  comment:z.string().max(250),
  projectName:z.string().max(80),
  roomType:z.string().max(80),
  consent:z.literal('true'),
})

export async function POST(req:NextRequest) {
  if(!rateLimit('acoustic-project:'+getClientIp(req),3,60_000)) return NextResponse.json({error:'Слишком много заявок. Попробуйте через минуту.'},{status:429})
  const origin=req.headers.get('origin')
  // NextRequest.nextUrl may use the internal server hostname rather than
  // the public Host behind Vercel. Compare the browser's Origin to Host.
  let sameOrigin=false
  try {
    const url=new URL(origin??'')
    sameOrigin=url.origin===origin && url.host.toLowerCase()===req.headers.get('host')?.toLowerCase() &&
      (url.protocol==='https:' || (process.env.NODE_ENV!=='production' && url.protocol==='http:')) &&
      req.headers.get('sec-fetch-site')!=='cross-site'
  } catch { /* malformed Origin */ }
  if(!sameOrigin) return NextResponse.json({error:'Недопустимый источник заявки.'},{status:403})
  const size=Number(req.headers.get('content-length'))
  if(Number.isFinite(size)&&size>MAX_PROJECT_FILES+65536) return NextResponse.json({error:'Вложения слишком большие.'},{status:413})
  if(!(req.headers.get('content-type')||'').includes('multipart/form-data')) return NextResponse.json({error:'Неверный формат заявки.'},{status:400})
  try {
    const fd=await req.formData()
    const result=schema.safeParse(Object.fromEntries(['name','phone','email','telegram','comment','projectName','roomType','consent'].map(k=>[k,fd.get(k)??''])))
    const pdf=fd.get('pdf'), json=fd.get('json')
    if(!result.success || !(pdf instanceof File) || !(json instanceof File) || !(await validateProjectFiles(pdf,json))) return NextResponse.json({error:'Проверьте контакты и файлы проекта.'},{status:400})
    const token=process.env.TELEGRAM_BOT_TOKEN, chatId=process.env.TELEGRAM_CHAT_ID
    if(!token||!chatId) return NextResponse.json({error:'Приём проектов временно недоступен. Скачайте проект или свяжитесь с нами.'},{status:503})
    const v=result.data
    // Use existing notification destination, but send both project files atomically as one media group.
    // Plain-text caption: no HTML interpretation of user input.
    const caption=['Новая заявка — 3D Acoustic Lab', 'Проект: '+v.projectName, 'Имя: '+v.name, 'Телефон: '+v.phone, v.email&&'Email: '+v.email, v.telegram&&'Telegram: '+v.telegram, 'Помещение: '+v.roomType, v.comment&&'Комментарий: '+v.comment].filter(Boolean).join('\n')
    const payload=new FormData()
    payload.set('chat_id',chatId)
    payload.set('media',JSON.stringify([{type:'document',media:'attach://pdf',caption},{type:'document',media:'attach://project'}]))
    payload.set('pdf',pdf,'Acoustic-Space-project.pdf')
    payload.set('project',json,'Acoustic-Space-project.json')
    const res=await fetch('https://api.telegram.org/bot'+token+'/sendMediaGroup',{method:'POST',body:payload,signal:AbortSignal.timeout(20000)})
    const body=await res.json().catch(()=>null)
    if(!res.ok||body?.ok!==true||!Array.isArray(body.result)||body.result.length!==2) return NextResponse.json({error:'Проект не принят специалистом. Сохраните файлы и повторите позже.'},{status:502})
    return NextResponse.json({success:true})
  } catch {
    // Do not log personal data, bots' tokens, or the document contents.
    return NextResponse.json({error:'Не удалось передать проект. Скачайте файлы и повторите позже.'},{status:500})
  }
}
