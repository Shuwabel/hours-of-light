import type { Metadata } from 'next'
import Link from 'next/link'
import { Frame } from '@/components/frame.tsx'
import { atlas } from '@/lib/figures.ts'
import { KIND_NAMES, whereabouts } from '@/lib/places.ts'
import { search } from '@/lib/search.ts'

export const metadata: Metadata = { title: 'Search | Up NEPA', robots: { index: false } }

/** The results as a page, for a browser without scripts and for everything that did not fit under the field. */
export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; p?: string | string[] }> }) {
  const { q, p } = await searchParams
  const text = String([q ?? ''].flat()[0] ?? '').slice(0, 80)
  const beside = [p ?? []].flat()
  const { figures } = await atlas()
  const hits = search(text, 40, (place) => Math.min(12, Math.log2(1 + (figures.get(place.id)?.meters ?? 0))))
  return (
    <Frame at={null}>
      <main className="text">
        <section className="block">
          <h1>{hits.length ? `Places like “${text}”` : text ? `No place called “${text}”` : 'Search a place'}</h1>
          <ul className="hits">
            {hits.map(({ place }) => {
              const light = figures.get(place.id)?.light
              return (
                <li key={place.id}>
                  <Link prefetch={false} href={beside.length ? `/compare?${[...beside, place.id].map((id) => `p=${encodeURIComponent(id).replaceAll('%2F', '/')}`).join('&')}` : `/${place.id}`}>
                    <div><strong>{place.name}</strong><span>{[KIND_NAMES[place.kind], whereabouts(place)].filter(Boolean).join(', ')}</span></div>
                    {light === undefined ? <em>No figure</em> : <b>{light}<small> h</small></b>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </main>
    </Frame>
  )
}
