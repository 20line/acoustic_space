import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import '@/styles/fonts-local.css'
import { buildMetadata, defaultStructuredData } from '@/lib/metadata'
import { CartProvider } from '@/context/CartContext'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { NextAuthProvider } from '@/providers/NextAuthProvider'
import { LocalizationRuntime } from '@/components/layout/LocalizationRuntime'
import { CookieBanner } from '@/components/ui/CookieBanner'
import { YandexMetrika } from '@/components/analytics/YandexMetrika'
import '@/styles/globals.css'

export const metadata: Metadata = {
  ...buildMetadata(),
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  alternates: {
    types: {
      'application/rss+xml': [
        { url: '/blog/rss.xml', title: 'ACOUSTIC SPACE — Блог об акустике' },
      ],
    },
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F7F2EA',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ru"
      suppressHydrationWarning
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(defaultStructuredData) }}
        />
      </head>
      <body className="bg-cream text-ink antialiased">
          <Suspense>
            <YandexMetrika />
          </Suspense>
          <NextAuthProvider>
            <CartProvider>
              {children}
              <CartDrawer />
              <LocalizationRuntime />
              <CookieBanner />
            </CartProvider>
          </NextAuthProvider>
        </body>
    </html>
  )
}
