import type { Metadata } from 'next'
import Link from 'next/link'
import { Kwh, Naira } from '@/components/figures.tsx'
import { MyFrame } from '@/components/my-frame.tsx'
import { source } from '@/lib/source.ts'
import { monthStart, nextMonth, type Span } from '@/lib/stats.ts'
import { DAY, MINUTE, clock, dateShort, dayKey, dayStart, longDay, monthName, parseDay, shortDay, span } from '@/lib/time.ts'

export const metadata: Metadata = { title: 'History | Up NEPA', robots: { index: false } }

export default async function History({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const now = new Date()
  const data = await source(now)
  const today = dayStart(now)
  const first = (await data.firstDay()) ?? today
  const asked = parseDay(`${(await searchParams).month}-01`)
  const month = asked && asked >= monthStart(first) && asked <= today ? asked : monthStart(now)
  const end = nextMonth(month)
  const until = new Date(Math.min(end.getTime(), today.getTime() + DAY))
  const from = new Date(Math.max(month.getTime(), first.getTime()))

  const [list, outages, settings] = await Promise.all([
    data.days(from, until), data.outagesBetween(from, until), data.settings(),
  ])
  const light = list.reduce((sum, d) => sum + d.light, 0)
  const dark = list.reduce((sum, d) => sum + d.out.reduce((s, [a, b]) => s + b - a, 0), 0)
  const energy = list.reduce((sum, d) => sum + d.energyWh, 0)
  const length = (o: (typeof outages)[number]) => (o.ended_at ?? now).getTime() - o.started_at.getTime()
  const longest = outages.toSorted((a, b) => length(b) - length(a))[0]
  const cost = (wh: number) => (settings.tariff === null ? null : (wh / 1000) * settings.tariff)
  const link = (m: Date) => `/my/history?month=${dayKey(m).slice(0, 7)}`

  return (
    <MyFrame at="/my/history" home={data.home}>
      <main className="history">
        <section className="block month">
          <div className="stepper">
            {month > first ? <Link href={link(monthStart(new Date(month.getTime() - DAY)))} aria-label="Previous month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></Link>
              : <span className="step-off" role="link" aria-disabled="true" aria-label="Previous month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></span>}
            <h1>{monthName(month)}</h1>
            {end <= today ? <Link href={link(end)} aria-label="Next month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></Link>
              : <span className="step-off" role="link" aria-disabled="true" aria-label="Next month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></span>}
          </div>
          <div className="share">
            <p className="key">{light + dark ? Math.round((light / (light + dark)) * 100) : 0}<small>%</small></p>
            <p>of the time with light</p>
          </div>
          <dl className="facts">
            <div><dt>Light</dt><dd>{span(light * MINUTE)}</dd></div>
            <div><dt>Out</dt><dd>{span(dark * MINUTE)}</dd></div>
            <div><dt>Outages</dt><dd>{outages.length}</dd></div>
            <div><dt>Longest outage</dt><dd>{longest ? <>{span(length(longest))}<span>{dateShort(longest.started_at)}, {clock(longest.started_at)}</span></> : '–'}</dd></div>
            <div><dt>Energy</dt><dd><Kwh wh={energy} /></dd></div>
            {settings.tariff !== null && <div><dt>Cost</dt><dd><Naira amount={cost(energy)} /></dd></div>}
          </dl>
        </section>

        <section className="block strips" aria-label="Days">
          <div className="strip-head" aria-hidden="true">
            <span />
            <div className="ruler">{[0, 6, 12, 18, 24].map((h) => <span key={h}>{h}:00</span>)}</div>
            <span>Light</span><span>Outages</span><span>Energy</span>{settings.tariff !== null && <span>Cost</span>}
          </div>
          <ul data-cost={settings.tariff !== null || undefined}>
            {list.toReversed().map((d) => (
              <li key={d.key}>
                <Link href={d.key === dayKey(today) ? '/my' : `/my?day=${d.key}`}
                  aria-label={`${longDay(d.start)}: ${span(d.light * MINUTE)} of light, ${d.out.length} outages, ${(d.energyWh / 1000).toFixed(1)} kWh`}>
                  <span>{shortDay(d.start)}</span>
                  <Strip on={d.on} out={d.out} />
                  <strong>{span(d.light * MINUTE)}</strong>
                  <span className="n">{d.out.length}</span>
                  <span className="n"><Kwh wh={d.energyWh} /></span>
                  {settings.tariff !== null && <span className="n"><Naira amount={cost(d.energyWh)} /></span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </MyFrame>
  )
}

function Strip({ on, out }: { on: Span[]; out: Span[] }) {
  const d = (spans: Span[]) => spans.map(([a, b]) => `M${a.toFixed(1)} 0H${b.toFixed(1)}V10H${a.toFixed(1)}z`).join('')
  return (
    <svg className="strip" viewBox="0 0 1440 10" preserveAspectRatio="none" aria-hidden="true">
      <path className="mini-out" d={d(out)} /><path className="mini-on" d={d(on)} />
    </svg>
  )
}
