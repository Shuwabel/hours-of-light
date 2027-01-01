import type { Metadata } from 'next'
import { Bands } from '@/components/bands.tsx'
import { Explorer } from '@/components/explorer.tsx'
import { Frame } from '@/components/frame.tsx'
import { PlaceRows } from '@/components/place-rows.tsx'
import { atlas } from '@/lib/figures.ts'
import { NOW_SHADES, SHADES, paneMap, point } from '@/lib/map.ts'
import { DAY, dateShort } from '@/lib/time.ts'
import { between, figureFor, homesSaid, under } from '@/lib/view.ts'

export const revalidate = 600
export const metadata: Metadata = { alternates: { canonical: '/' } }

const CITIES: [string, number, number, 'left'?][] = [
  ['Lagos', 6.52, 3.38], ['Abuja', 9.06, 7.49], ['Kano', 12.0, 8.52], ['Port Harcourt', 4.82, 7.01], ['Maiduguri', 11.83, 13.15, 'left'], ['Enugu', 6.45, 7.51], ['Sokoto', 13.06, 5.24], ['Ibadan', 7.38, 3.9], ['Benin City', 6.34, 5.63], ['Yola', 9.21, 12.48, 'left'], ['Jos', 9.9, 8.89],
]

export default async function Home() {
  const [{ box, scale }, country, states, { to }] = await Promise.all([paneMap(), figureFor(''), under(''), atlas()])
  return (
    <Frame at="/" search={false}>
      <main className="home">
        <Explorer box={box} shades={SHADES} nowShades={NOW_SHADES} period={`${dateShort(new Date(to.getTime() - 89 * DAY))} to ${dateShort(to)}`}
          cities={CITIES.map(([name, lat, lng, side]) => { const [x, y] = point({ lat, lng }, scale); return { name, x, y, side } })}
          country={{ light: country?.figure.light ?? null, range: country && between(country.figure) }}>
          <Bands bands={country?.figure.bands ?? []} of={country ? `${homesSaid(country.figure.meters)} homes` : undefined} />
        </Explorer>
        <section className="block states" aria-labelledby="states">
          <div className="head"><h2 id="states">States</h2><span>Most light first</span></div>
          <PlaceRows list={states} />
        </section>
      </main>
    </Frame>
  )
}
