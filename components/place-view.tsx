import Link from 'next/link'
import { Fragment } from 'react'
import { company, companyAt, companySure, marketOf } from '@/lib/companies.ts'
import { BANDS, type Figure } from '@/lib/figure.ts'
import { atlas } from '@/lib/figures.ts'
import { paneMap, shadeOf, type PaneMap } from '@/lib/map.ts'
import { feedersAt, feedersIn } from '@/lib/neighbourhood.ts'
import { KIND_NAMES, places, type Place } from '@/lib/places.ts'
import { pricesOf } from '@/lib/tariffs.ts'
import { MINUTE, span } from '@/lib/time.ts'
import { SURE, between, feederSaid, figureFor, homesSaid, nearby, plural, under } from '@/lib/view.ts'
import { Bands } from './bands.tsx'
import { Info } from './info.tsx'
import { PlaceRows } from './place-rows.tsx'
import { LightNow } from './light-now.tsx'
import { ShareButton } from './share-button.tsx'
import { UsualDay } from './window.tsx'

export const USUAL = 'Each pane is an hour, lit as high as that hour had light over the last 90 days. Evening is 18:00 to 23:00. Most and least light are the three hours in a row with the most and the least of it.'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const monthYear = (key: string) => { const [y, m] = key.split('-'); return m ? `${MONTHS[Number(m) - 1]} ${y}` : y }
const shortName = (p: Place) => (p.id === 'fct' ? 'FCT' : p.name)

/** The page of a state, an LGA, or a town, area, estate or village in one. */
export async function PlaceView({ place }: { place: Place }) {
  const state = place.kind === 'state'
  const [found, { to }, inside, near] = await Promise.all([figureFor(place.id), atlas(), under(place.id), nearby(place, state ? 6 : 8)])
  const own = found?.place.id === place.id ? found.figure : null
  const shown = found?.figure
  const serving = companyAt(place.id)
  const prices = pricesOf(serving)
  const of = own || !found ? undefined : shortName(found.place)
  const parents = places().parents(place)
  const map = state ? await paneMap(place.id) : null
  return (
    <main className="place" data-wide={(map && isWide(map)) || undefined} data-few={(!map && !shown) || undefined}>
      <div className="col">
        <section className="block status" data-state={own ? undefined : 'silent'}>
          <nav className="trail" aria-label="Where this is">
            <Link href="/">Nigeria</Link>{parents.map((p) => <Fragment key={p.id}> / <Link href={`/${p.id}`}>{shortName(p)}</Link></Fragment>)}
          </nav>
          <h1>{place.name}</h1>
          {own ? (
            <><p className="key">{own.light}<small> h of light a day</small></p><p>{between(own)}</p></>
          ) : (
            <><p className="key none">Too few homes</p>{found && <p>{shortName(found.place)}: {found.figure.light} h of light a day</p>}</>
          )}
          <div className="actions">
            <Link className="button main" href={`/compare?p=${place.id}`} prefetch={false}>Compare</Link>
            {!state && <Link className="button" href={`/my/home?place=${place.id}`} prefetch={false}>My home is here</Link>}
            <ShareButton title={`Light in ${place.name}`} />
          </div>
        </section>
        {shown && <Bands bands={shown.bands} of={of} company={serving} />}
        {shown && <Certainty figure={shown} of={of} />}
      </div>

      {map ? <StateMap map={map} /> : shown && (
        <div className="col">
          <UsualDay figure={shown} of={of} info={<Info about="the usual day">{USUAL}</Info>} />
          <Year figure={shown} of={of} year={to.getFullYear()} />
        </div>
      )}

      <div className="col">
        <LightNow key={place.id} place={place.id} name={place.name} canTell={!state} />
        {map && shown && <Year figure={shown} of={of} year={to.getFullYear()} />}
        {shown && <Outages figure={shown} of={of} />}
        <Serving place={place} />
      </div>

      {inside.length > 0 && (
        <section className="block wide" aria-labelledby="inside">
          <div className="head"><h2 id="inside">{state ? 'Local governments' : `In ${place.name}`}</h2><span>Most light first</span></div>
          <PlaceRows list={inside} />
        </section>
      )}
      {near.length > 0 && (
        <section className="block wide" aria-labelledby="near">
          <div className="head"><h2 id="near">Nearby</h2>{own && <span>Compared with {place.name}</span>}</div>
          <PlaceRows list={near} beside={own?.light} />
        </section>
      )}
      <Feeders place={place} />
      <Rest place={place} shown={new Set(inside.map((f) => f.place.id))} />
      {prices && <p className="note wide">Prices a kWh before VAT: {company(prices.of)!.short}, {monthYear(prices.list[0].from)}{prices.of !== serving && `. ${marketOf(place.id)?.regulator} may have set others for ${company(serving!)!.short}`}</p>}
    </main>
  )
}

function Certainty({ figure, of }: { figure: Figure; of?: string }) {
  return (
    <section className="block" aria-labelledby="sure">
      <div className="head"><h2 id="sure">Certainty<Info about="certainty">
        Homes on one line lose their light together, so what counts is how many lines were measured. Good: 20 homes on 8 lines or more, and right to within 2 hours. Fair: 10 homes on 3 lines, within 4 hours.
      </Info></h2>{of && <span>{of}</span>}</div>
      <dl className="trio">
        <div><dt>Level</dt><dd>{SURE[figure.sure]}</dd></div>
        <div><dt>Homes</dt><dd>{homesSaid(figure.meters)}</dd></div>
        <div><dt>Lines</dt><dd>{figure.lines.toLocaleString('en-NG')}</dd></div>
      </dl>
    </section>
  )
}

function Year({ figure, of, year }: { figure: Figure; of?: string; year: number }) {
  const known = figure.months.filter((m) => m !== null)
  if (known.length < 3) return null
  const top = Math.max(...known)
  return (
    <section className="block months" aria-labelledby="year">
      <div className="head"><h2 id="year">{year}</h2><span>{of ?? 'Hours a day'}</span></div>
      <div className="bars-wrap">
        <div className="bars" role="img" aria-label={figure.months.map((m, i) => `${MONTHS[i]} ${m === null ? 'unknown' : `${m} h`}`).join(', ')}>
          {figure.months.map((m, i) => (
            <div key={i} className="bar" title={m === null ? undefined : `${MONTHS[i]}, ${m} h`} style={{ '--i': i * 3 } as React.CSSProperties}>
              <i style={{ height: `${((m ?? 0) / Math.max(12, top)) * 100}%` }}>{m !== null && <em>{m}</em>}</i>
            </div>
          ))}
        </div>
        <div className="bars-foot" aria-hidden="true">{MONTHS.map((m) => <span key={m}>{m[0]}</span>)}</div>
      </div>
    </section>
  )
}

function Outages({ figure, of }: { figure: Figure; of?: string }) {
  return (
    <section className="block" aria-labelledby="cuts">
      <div className="head"><h2 id="cuts">Outages</h2>{of && <span>{of}</span>}</div>
      <dl className="trio">
        <div><dt>A week</dt><dd>{figure.cuts}</dd></div>
        <div><dt>Longest, usual day</dt><dd>{span(figure.longest * MINUTE)}</dd></div>
        <div><dt>Low voltage</dt><dd>{figure.low}<small>%</small></dd></div>
      </dl>
    </section>
  )
}

function Serving({ place }: { place: Place }) {
  const market = marketOf(place.id)
  const ids = companyAt(place.id) ? [companyAt(place.id)!] : market?.companies ?? []
  const list = ids.map((id) => company(id)!)
  return (
    <section className="block" aria-labelledby="company">
      <div className="head"><h2 id="company">{list.length > 1 ? 'Companies' : 'Company'}</h2>{place.kind !== 'state' && !companySure(place.id) && <span>Likely, not confirmed</span>}</div>
      <dl className="facts">
        {list.map((c) => {
          const over = c.parent ? company(c.parent) : undefined
          const phone = c.phone ?? over?.phone
          return <div key={c.id}><dt><Link href={`/companies/${c.id}`}>{c.name}</Link>{over && <span>Formerly {over.short}</span>}</dt><dd>{phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a>}</dd></div>
        })}
        {market?.regulator && <div><dt>Regulator</dt><dd>{market.regulator}</dd></div>}
      </dl>
    </section>
  )
}

const isWide = ({ box }: PaneMap) => box.width > box.height * 1.8

/** The map of one state, every pane with its hours. */
function StateMap({ map }: { map: PaneMap }) {
  const { box, panes, lines, scale } = map
  const pad = Math.max(box.width, box.height) * 0.025
  const [width, height] = [box.width + 2 * pad, box.height + 2 * pad]
  // Map units in a pixel, for the width the map gets on a computer and on a phone.
  const px = Math.max(width / (isWide(map) ? 900 : 480), height / 620)
  const small = Math.max(width / 340, height / 620)
  return (
    <section className="block wall map" aria-labelledby="map" style={{ '--large': px, '--small': small } as React.CSSProperties}>
      <div className="head"><h2 id="map">Hours of light a day</h2><span>{plural(panes.length, 'local government')}</span></div>
      <svg className="state-map" viewBox={[box.x - pad, box.y - pad, width, height].join(' ')} aria-hidden="true">
        <path className="ground" d={lines[1] + lines[2]} />
        {panes.map((p) => (
          <a key={p.id} href={`/${p.id}`} tabIndex={-1} data-shade={shadeOf(p.light) ?? 'none'}><path d={p.d}><title>{`${p.name}, ${p.light === null ? 'too few homes' : `${p.light} h`}`}</title></path></a>
        ))}
        <path className="leads" d={lines[0]} /><path className="edge" d={lines[1] + lines[2]} /><path className="edge-light" d={lines[1] + lines[2]} />
        {panes.filter((p) => p.light !== null && roomFor(p.d, px)).map((p) => (
          <text key={p.id} x={p.at[0]} y={p.at[1]} dy=".34em" data-shade={shadeOf(p.light)} data-room={roomFor(p.d, small) || undefined}>{p.light}</text>
        ))}
      </svg>
      <StateScale scale={scale} px={px} />
    </section>
  )
}
/** Whether a pane is wide and high enough for its number. */
function roomFor(d: string, px: number): boolean {
  const ring = d.split('M').reduce((a, b) => (b.length > a.length ? b : a), '').split('l')[1] ?? ''
  const steps = (ring.match(/-?\d+/g) ?? []).map(Number)
  let [x, y, x0, x1, y0, y1] = [0, 0, 0, 0, 0, 0]
  steps.forEach((v, i) => { if (i % 2) { y += v; y0 = Math.min(y0, y); y1 = Math.max(y1, y) } else { x += v; x0 = Math.min(x0, x); x1 = Math.max(x1, x) } })
  return x1 - x0 > 26 * px && y1 - y0 > 22 * px
}
function StateScale({ scale, px }: { scale: number; px: number }) {
  // A degree is about 110 km.
  const km = [1, 2, 5, 10, 20, 50, 100].find((k) => (k / 110.6) * scale > 56 * px) ?? 100
  return <p className="km"><i style={{ '--long': (km / 110.6) * scale } as React.CSSProperties} />{km} km</p>
}

function Feeders({ place }: { place: Place }) {
  const exact = place.kind !== 'state' && place.kind !== 'lga'
  const list = exact ? feedersAt(place.id) : feedersIn(place.id)
  if (!list.length) return null
  const sorted = list.toSorted((a, b) => (a.band < b.band ? -1 : a.band > b.band ? 1 : 0))
  return (
    <section className="block wide" aria-labelledby="feeders">
      <div className="head"><h2 id="feeders">Feeders<Info about="feeders">
        The power lines the regulator names {exact ? 'for this place' : 'here'} in its orders, and the band each is billed at. Ask the landlord which one the house is on.
      </Info></h2><span>Regulator’s list, {monthYear(list[0].month)}</span></div>
      <ul className="by-band">{BANDS.map((band) => { const n = list.filter((f) => f.band === band).length; return n > 0 && <li key={band}><span className="letter">{band}</span>{plural(n, 'feeder')}</li> })}</ul>
      <details className="rest" open={list.length <= 24}>
        <summary><strong>Names</strong><span>{list.length > 24 ? plural(list.length, 'feeder') : ''}</span></summary>
        <ul>{sorted.map((f, i) => <li key={i}><b>{f.band}</b> {feederSaid(f.name)}</li>)}</ul>
      </details>
    </section>
  )
}

/** The places without a figure, so that every name can be reached. */
function Rest({ place, shown }: { place: Place; shown: Set<string> }) {
  const rest = places().children(place.id).filter((p) => !shown.has(p.id))
  const within = place.kind === 'state' || place.kind === 'lga' ? [] : places().children(place.id.slice(0, place.id.lastIndexOf('/'))).filter((p) => p.within === place.id)
  const list = [...within, ...rest]
  if (!list.length) return null
  const rows = list.sort((a, b) => Number(a.kind === 'village') - Number(b.kind === 'village') || (a.name < b.name ? -1 : 1))
  return (
    <section className="block wide" aria-labelledby="rest">
      <details className="rest" open={rows.length <= 40}>
        <summary><h2 id="rest">{within.length ? 'Estates here' : 'Too few homes so far'}</h2><span>{plural(rows.length, 'place')}</span></summary>
        <ul>{rows.slice(0, 400).map((p) => <li key={p.id}><Link href={`/${p.id}`} prefetch={false}>{p.name}</Link>{p.kind !== 'village' && <span>{KIND_NAMES[p.kind]}</span>}</li>)}</ul>
        {rows.length > 400 && <p className="note">And {rows.length - 400} more: search by name</p>}
      </details>
    </section>
  )
}
