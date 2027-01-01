import Link from 'next/link'
import { isDemo } from '@/lib/mode.ts'
import { places } from '@/lib/places.ts'
import { Frame } from './frame.tsx'
import { Refresh } from './refresh.tsx'

const TABS = [['/my', 'Today'], ['/my/history', 'History'], ['/my/settings', 'Settings']] as const

/** The frame of the three pages of one home. */
export function MyFrame({ at, home, children }: { at: (typeof TABS)[number][0] | '/my/complaint'; home: { place: string; band: string | null }; children: React.ReactNode }) {
  return (
    <Frame at="/my">
      <div className="mine">
        <p><Link href={`/${home.place}`}>{places().get(home.place)?.name ?? 'Home'}</Link>{home.band && <span>Band {home.band}</span>}</p>
        <nav aria-label="My home">
          {TABS.map(([href, name]) => <Link key={href} href={href} aria-current={href === at ? 'page' : undefined}>{name}</Link>)}
        </nav>
      </div>
      {children}
      {(at === '/my' || at === '/my/history') && <Refresh every={isDemo() ? 30_000 : 10_000} />}
    </Frame>
  )
}
