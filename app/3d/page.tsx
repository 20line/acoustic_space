import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/metadata'
import AcousticLabClient from './AcousticLabClient'
import { LabCatalog } from './LabCatalog'

export const metadata: Metadata = buildMetadata({
  title: '3D-калькулятор акустики — спроектируйте свою комнату',
  description: 'Интерактивная расстановка акустических изделий, прогноз мод, отражений и RT60, смета и PDF-проект.',
  path: '/3d',
})

// The calculator is a dedicated workspace. The standard marketing header,
// expanded hero would push the interactive room below the fold. The product catalog follows the full-height workspace.
export default function AcousticLabPage() {
  return <><AcousticLabClient /><LabCatalog /></>
}
