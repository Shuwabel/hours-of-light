'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { startTransition } from 'react'
import { NAME } from '@/lib/site.ts'

export default function Failed({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter()
  const again = () => startTransition(() => { router.refresh(); reset() })
  return (
    <div className="frame">
      <header className="top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/" className="mark"><img src="/icon.svg" alt="" width={32} height={32} /><span>{NAME}</span></Link>
      </header>
      <main className="text">
        <section className="block"><h1>This page did not load</h1><p>Check the internet, then try again.</p><button className="button main" onClick={again}>Try again</button></section>
      </main>
    </div>
  )
}
