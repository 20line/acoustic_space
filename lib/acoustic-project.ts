export const MAX_PROJECT_PDF = 3 * 1024 * 1024
export const MAX_PROJECT_JSON = 512 * 1024
export const MAX_PROJECT_FILES = MAX_PROJECT_PDF + MAX_PROJECT_JSON
export const LEAD_MESSAGE = 'acoustic-space:lead-draft:v1'
export const LEAD_ACK = 'acoustic-space:lead-ack:v1'

export interface StagedAcousticProject {
  name: string
  summary: string
  roomType: string
  pdf: File
  json: File
}

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object'
const isText = (value: unknown, max: number): value is string => typeof value === 'string' && value.length <= max

export function readProjectMessage(value: unknown): {requestId: string; project: StagedAcousticProject} | null {
  if (!isObject(value) || value.type !== LEAD_MESSAGE || value.consent !== true ||
      !isText(value.requestId, 120) || !/^[a-zA-Z0-9_-]+$/.test(value.requestId)) return null
  const draft = value.draft, files = value.files
  if (!isObject(draft) || !isObject(files) || !isObject(draft.summary) ||
      !isText(draft.name, 80) || !isText(draft.text, 20000) || !isText(draft.summary.type, 80)) return null
  const pdf = files.pdf, json = files.json
  if (!(pdf instanceof Blob) || pdf.type !== 'application/pdf' || pdf.size < 64 || pdf.size > MAX_PROJECT_PDF ||
      !(json instanceof Blob) || json.type !== 'application/json' || json.size < 10 || json.size > MAX_PROJECT_JSON) return null
  const filename = (x: unknown, ext: string) => isText(x, 120) && x.endsWith(ext) && !/[\\/\u0000-\u001f]/.test(x) ? x : 'Acoustic-Space'+ext
  return {requestId: value.requestId, project: {
    name: draft.name,
    summary: draft.text,
    roomType: draft.summary.type,
    pdf: new File([pdf], filename(files.pdfName, '.pdf'), {type: 'application/pdf'}),
    json: new File([json], filename(files.jsonName, '.json'), {type: 'application/json'}),
  }}
}

export async function validateProjectFiles(pdf: unknown, json: unknown) {
  if (!(pdf instanceof File) || pdf.type !== 'application/pdf' || pdf.size < 64 || pdf.size > MAX_PROJECT_PDF ||
      !(json instanceof File) || json.type !== 'application/json' || json.size < 10 || json.size > MAX_PROJECT_JSON) return false
  if (await pdf.slice(0,5).text() !== '%PDF-') return false
  try {
    const data: unknown = JSON.parse(await json.text())
    return isObject(data) && data.format === 'acoustic-space-room' && data.schemaVersion === 1 && isObject(data.room) && isObject(data.consultation)
  } catch { return false }
}
