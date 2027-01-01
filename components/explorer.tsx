'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { NowMap } from '@/app/now.json/route.ts'
import { shareSaid } from '@/lib/now-said.ts'
import { clock } from '@/lib/time.ts'
import { PlaceSearch } from './place-search.tsx'

type Row = [id: string, name: string, state: string, light: number | null, range: string | null, d: string]
interface Props {
  country: { light: number | null; range: string | null }
  box: { x: number; y: number; width: number; height: number }
  cities: { name: string; x: number; y: number; side?: 'left' }[]
  shades: string[]
  nowShades: string[]
  period: string
  children: React.ReactNode
}
const AROUND = 14

/** The map of the whole country, the search, and the figure of the pane that was chosen. */
export function Explorer({ country, box, cities, shades, nowShades, period, children }: Props) {
  const view = { x: box.x - AROUND, y: box.y - AROUND, width: box.width + 2 * AROUND, height: box.height + 2 * AROUND }
  const [rows, setRows] = useState<Row[]>([])
  const [over, setOver] = useState<Row | null>(null)
  const [chosen, setChosen] = useState<Row | null>(null)
  const map = useRef<HTMLDivElement>(null)
  /** Set while the map shows this moment instead of the last 90 days. */
  const [live, setLive] = useState<NowMap | null>(null)
  const [asked, setAsked] = useState(false)
  const [failed, setFailed] = useState(false)
  const paths = useMemo(() => rows.map((r) => new Path2D(r[5])), [rows])

  useEffect(() => {
    const load = () => fetch('/panes.json').then((r) => r.json()).then(setRows).catch(() => {})
    // The map is read long before anybody touches it.
    const timer = setTimeout(load, 250)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!asked) return
    const load = (again = true) => { if (!again || !document.hidden) fetch('/now.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((m) => { setLive(m); setFailed(false) }).catch(() => setFailed(true)) }
    load(false)
    const timer = setInterval(load, 120_000)
    return () => clearInterval(timer)
  }, [asked])
  const now = asked ? live : null
  const said = (share: number | null | undefined) => (share == null ? 'Too few homes' : shareSaid(share))

  /** The pane under the pointer; on a phone the closest one, because many are smaller than a fingertip. */
  function paneAt(e: React.PointerEvent | React.MouseEvent, reach: number): Row | null {
    const at = map.current!.getBoundingClientRect()
    const scale = view.width / at.width
    const [x, y] = [view.x + (e.clientX - at.left) * scale, view.y + (e.clientY - at.top) * scale]
    const pen = document.createElement('canvas').getContext('2d')
    if (!pen) return null
    const hit = (dx: number, dy: number) => paths.findIndex((p) => pen.isPointInPath(p, x + dx, y + dy))
    for (const r of [0, reach / 2, reach]) for (let i = 0; i < (r ? 8 : 1); i++) {
      const found = hit(r * scale * Math.cos((i * Math.PI) / 4), r * scale * Math.sin((i * Math.PI) / 4))
      if (found >= 0) return rows[found]
    }
    return null
  }

  const [id, name, state, light, range] = chosen ?? ['', 'Nigeria', '', country.light, country.range]
  const stateId = id.split('/')[0]
  return (
    <>
      <section className="block status home-status" aria-live="polite">
        <PlaceSearch to="place" label="State, town, area or estate" />
        <div className="chosen" key={id}>
          <h1>{name}{state && <span>, {state}</span>}</h1>
          {light === null ? <p className="key none">Too few homes</p>
            : now ? <p className="key none">{said(id ? now.lgas[id] : now.country)}{(id ? now.lgas[id] : now.country) != null && <small> of homes with light</small>}</p>
            : <p className="key">{light}<small> h of light a day</small></p>}
          <p>{now ? `At ${clock(new Date(now.at))}` : range ?? ' '}</p>
        </div>
        <div className="actions">
          {chosen ? (
            <><Link className="button main" href={`/${id}`}>Open {name.length > 16 ? 'area' : name}</Link><Link className="button" href={`/${stateId}`}>{state === 'Federal Capital Territory' ? 'FCT' : state.length > 12 ? 'State' : state}</Link></>
          ) : (
            <><Link className="button main" href="/compare">Compare places</Link><Link className="button" href="/my">Add my home</Link></>
          )}
        </div>
      </section>
      {children}
      <section className="block wall map" aria-labelledby="map">
        <div className="head">
          <h2 id="map">{now ? 'Homes with light now' : 'Hours of light a day'}</h2><span>{failed && asked ? 'No answer. Trying again' : asked && !now ? 'Loading' : now ? clock(new Date(now.at)) : period}</span>
          <div className="switch" role="group" aria-label="Show on the map">
            <button type="button" aria-pressed={!asked} onClick={() => setAsked(false)}>90 days</button><button type="button" aria-pressed={asked} onClick={() => setAsked(true)}>Now</button>
          </div>
        </div>
        <div className="map-pane" ref={map} style={{ aspectRatio: `${view.width} / ${view.height}` }} data-ready={rows.length > 0 || undefined}
          onPointerMove={(e) => { if (e.pointerType === 'mouse' && rows.length) setOver(paneAt(e, 0)) }} onPointerLeave={() => setOver(null)}
          onClick={(e) => { const pane = paneAt(e, matchMedia('(pointer: coarse)').matches ? 14 : 3); setChosen(pane === chosen ? null : pane) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={now ? `/now.svg?${now.at.slice(0, 16)}` : '/map.svg'} alt="Map of Nigeria, each local government lit by its hours of light. The list of states below has the same figures" fetchPriority="high" />
          <svg viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} aria-hidden="true">
            {over && over !== chosen && <path className="over" d={over[5]} />}
            {chosen && <path className="picked" d={chosen[5]} />}
            {cities.map((c) => (
              <g key={c.name} transform={`translate(${c.x} ${c.y})`}><circle r="8" /><text x={c.side ? -20 : 20} y="12" textAnchor={c.side ? 'end' : 'start'}>{c.name}</text></g>
            ))}
          </svg>
          {over && <p className="map-tip">{over[1]}, {over[2]}<b>{over[3] === null ? 'No figure' : now ? said(now.lgas[over[0]]) : `${over[3]} h`}</b></p>}
        </div>
        <ul className="shades" aria-label="Colours">
          {(now ? nowShades : shades).map((s, i) => <li key={s} data-shade={i}><i />{s}</li>)}
          <li data-shade="none"><i />Too few homes</li>
        </ul>
      </section>
    </>
  )
}
