import type { Metadata } from 'next'
import Link from 'next/link'
import { Frame } from '@/components/frame.tsx'
import { Info } from '@/components/info.tsx'
import { PlaceSearch } from '@/components/place-search.tsx'
import { MiniUsual } from '@/components/raster.tsx'
import { company, companyAt } from '@/lib/companies.ts'
import { BANDS, type Figure } from '@/lib/figure.ts'
import { places, whereabouts, type Place } from '@/lib/places.ts'
import { MINUTE, span } from '@/lib/time.ts'
import { SURE, between, evening, figureFor, homesSaid, verdictSaid } from '@/lib/view.ts'

export const metadata: Metadata = { title: 'Compare places | Up NEPA', description: 'Two to four places side by side: hours of light, evenings, outages and bands.', robots: { index: false } }

const MOST = 4
const START = ['lagos/ikeja', 'fct/abuja-municipal', 'oyo/ibadan-north']

interface Column { place: Place; figure: Figure | null; /** Whose figure it is, when the place has none of its own. */ of: string | null }

/** What the first two places come to, in one sentence. Nothing is claimed that the margins do not carry. */
function inShort(list: Column[]): string | null {
  const own = list.filter((c): c is Column & { figure: Figure } => c.figure !== null && !c.of).sort((a, b) => b.figure.light - a.figure.light)
  if (own.length < 2) return null
  const [best, last] = [own[0], own.at(-1)!]
  const off = best.figure.light - last.figure.light
  if (best.figure.margin === null || last.figure.margin === null || off <= Math.hypot(best.figure.margin, last.figure.margin)) return 'Too close to call'
  return `${best.place.name} gets ${off} h a day more than ${last.place.name}`
}

export default async function Compare({ searchParams }: { searchParams: Promise<{ p?: string | string[] }> }) {
  const asked = [(await searchParams).p ?? []].flat()
  const ids = [...new Set(asked.length ? asked : START)].filter((id) => id && places().get(id)).slice(0, MOST)
  const list = await Promise.all(ids.map(async (id): Promise<Column> => {
    const found = await figureFor(id)
    return { place: places().get(id)!, figure: found?.figure ?? null, of: found && found.place.id !== id ? found.place.name : null }
  }))
  const link = (without: string) => { const rest = ids.filter((id) => id !== without); return `/compare?${rest.length ? rest.map((p) => `p=${p}`).join('&') : 'p='}` }
  const row = (name: string, value: (c: Column & { figure: Figure }) => React.ReactNode, about?: string) => (
    <tr role="row">
      <th scope="row" role="rowheader">{name}{about && <Info about={name.toLowerCase()}>{about}</Info>}</th>
      {list.map((c) => <td role="cell" key={c.place.id}>{c.figure ? value(c as Column & { figure: Figure }) : '–'}</td>)}
    </tr>
  )
  const bands = BANDS.filter((band) => list.some((c) => c.figure?.bands.some((b) => b.band === band)))
  const sentence = inShort(list)
  return (
    <Frame at="/compare" search={false}>
      <main className="compare">
        <section className="block status compare-head">
          <h1>{sentence ?? 'Compare places'}</h1>
          {ids.length < MOST && <PlaceSearch to="compare" beside={ids} label={ids.length ? 'Add a place' : 'Search a place'} />}
        </section>
        {list.length > 0 && (
          <section className="block compare-block" aria-label="Places side by side">
            <table role="table" style={{ '--n': list.length } as React.CSSProperties}>
              <thead role="rowgroup">
                <tr role="row" className="names">
                  <td role="cell" />
                  {list.map(({ place, of }) => (
                    <th scope="col" role="columnheader" key={place.id}>
                      <Link href={`/${place.id}`}>{place.name}</Link><span>{whereabouts(place)}</span>{of && <em>Too few homes, showing {of}</em>}
                      <Link className="away" href={link(place.id)} aria-label={`Take out ${place.name}`}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg></Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr role="row" className="windows">
                  <th scope="row" role="rowheader">Usual day<Info about="the usual day">Midnight at the top. Each pane is an hour, lit as far across as that hour had light over the last 90 days.</Info></th>
                  {list.map((c) => <td role="cell" key={c.place.id}>{c.figure && <div className="framed"><MiniUsual profile={c.figure.profile} /></div>}</td>)}
                </tr>
                <tr role="row" className="keys">
                  <th scope="row" role="rowheader">Light a day</th>
                  {list.map((c) => <td role="cell" key={c.place.id}>{c.figure ? <><p className="key">{c.figure.light}<small> h</small></p><span>{between(c.figure)}</span></> : 'Too few homes'}</td>)}
                </tr>
                {row('Evening', ({ figure }) => `${evening(figure).toFixed(1)} of 5 h`, 'Between 18:00 and 23:00.')}
                {row('Outages a week', ({ figure }) => figure.cuts)}
                {row('Longest, usual day', ({ figure }) => span(figure.longest * MINUTE))}
                {row('Low voltage', ({ figure }) => `${figure.low}% of the time`, 'Below 207 volts while there is light.')}
                {bands.map((band) => (
                  <tr role="row" key={band}>
                    <th scope="row" role="rowheader"><span className="letter" data-band={band}>{band}</span></th>
                    {list.map((c) => {
                      const b = c.figure?.bands.find((b) => b.band === band)
                      return <td role="cell" key={c.place.id}>{b ? <>{b.light} h <span className="verdict" data-verdict={b.verdict}>{verdictSaid(b)}</span></> : '–'}</td>
                    })}
                  </tr>
                ))}
                {row('Certainty', ({ figure }) => `${SURE[figure.sure]}, ${homesSaid(figure.meters)} homes`)}
                <tr role="row">
                  <th scope="row" role="rowheader">Company</th>
                  {list.map(({ place }) => { const id = companyAt(place.id); return <td role="cell" key={place.id}>{id ? <Link href={`/companies/${id}`}>{company(id)!.short}</Link> : 'Several'}</td> })}
                </tr>
              </tbody>
            </table>
          </section>
        )}
      </main>
    </Frame>
  )
}
