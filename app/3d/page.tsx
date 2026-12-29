import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/metadata'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import AcousticLabClient from './AcousticLabClient'

export const metadata: Metadata = buildMetadata({
  title: '3D-калькулятор акустики — спроектируйте свою комнату',
  description: 'Интерактивная расстановка акустических изделий, прогноз мод, отражений и RT60, смета и PDF-проект.',
  path: '/3d',
})

export default function AcousticLabPage() {
  return <><Header /><main className="pt-24"><AcousticLabClient /></main><Footer /></>
}
