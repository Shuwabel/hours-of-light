import Link from 'next/link'
import { isDemo } from '@/lib/demo.ts'
import { Refresh } from './refresh.tsx'

const pages = [['/', 'Today'], ['/history', 'History'], ['/settings', 'Settings']] as const

export function Frame({ at, children }: { at: (typeof pages)[number][0]; children: React.ReactNode }) {
  return (
    <div className="frame">
      <header className="top">
        <Link href="/" className="mark">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={32} height={32} />
          Up NEPA
        </Link>
        <nav aria-label="Pages">
          {pages.map(([href, name]) => (
            <Link key={href} href={href} aria-current={href === at ? 'page' : undefined}>{name}</Link>
          ))}
        </nav>
      </header>
      {children}
      {at !== '/settings' && <Refresh every={isDemo() ? 30_000 : 10_000} />}
    </div>
  )
}
