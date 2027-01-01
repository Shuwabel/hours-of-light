import Link from 'next/link'
import { PlaceSearch } from '@/components/place-search.tsx'
import { isDemo } from '@/lib/mode.ts'

const PAGES = [['/', 'Map'], ['/compare', 'Compare'], ['/method', 'Method'], ['/my', 'My home']] as const
type Page = (typeof PAGES)[number][0]
export const REPO = 'https://github.com/Shuwabel/up-nepa'

/** Real companies and places stand next to these hours, so every page says where the hours come from. */
const Made = () => <p className="made">Generated hours, real places and bands</p>

export function Frame({ at, search = true, children }: { at: Page | null; search?: boolean; children: React.ReactNode }) {
  return (
    <div className="frame">
      <header className="top">
        <Link href="/" className="mark">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={32} height={32} />
          <span>Up NEPA</span>
        </Link>
        {isDemo() && <Made />}
        {search && <PlaceSearch to="place" small />}
        <nav aria-label="Pages">
          {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={href === at ? 'page' : undefined}>{name}</Link>)}
        </nav>
      </header>
      {children}
      <footer className="foot">
        <nav aria-label="More pages">
          <Link href="/companies">Companies</Link><Link href="/method#sources">Sources</Link><Link href="/privacy">Privacy</Link><a href={REPO}>GitHub</a>
        </nav>
        <p>Places © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, GeoNames, Wikidata. Borders GRID3</p>
      </footer>
    </div>
  )
}
