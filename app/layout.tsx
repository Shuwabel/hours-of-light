import type { Metadata, Viewport } from 'next'
import { Figtree } from 'next/font/google'
import './globals.css'

const font = Figtree({ subsets: ['latin', 'latin-ext'], variable: '--font' })

export const metadata: Metadata = { title: 'Up NEPA', description: 'Is there light at home, for how long, and what did it cost?', robots: { index: !process.env.APP_PASSWORD } }
export const viewport: Viewport = { themeColor: '#dbe5da' }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={font.variable}>
      <body>{children}</body>
    </html>
  )
}
