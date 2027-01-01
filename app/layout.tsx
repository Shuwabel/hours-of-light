import type { Metadata, Viewport } from 'next'
import { Figtree } from 'next/font/google'
import { Suspense } from 'react'
import { Going } from '@/components/going.tsx'
import './globals.css'

const font = Figtree({ subsets: ['latin', 'latin-ext'], variable: '--font' })

export const metadata: Metadata = {
  title: 'Up NEPA | Hours of light in every part of Nigeria',
  description: 'How many hours of light an area gets a day, against the band it is billed for: every state, local government, town and estate.',
  ...(process.env.SITE_URL && { metadataBase: new URL(process.env.SITE_URL) }),
}
export const viewport: Viewport = { themeColor: '#dbe5da' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={font.variable}>
      <body><Suspense><Going /></Suspense>{children}</body>
    </html>
  )
}
