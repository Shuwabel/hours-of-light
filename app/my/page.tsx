import type { Metadata } from 'next'
import Link from 'next/link'
import { AlertsButton } from '@/components/alerts-button.tsx'
import { DayChart } from '@/components/day-chart.tsx'
import { Kwh, Naira } from '@/components/figures.tsx'
import { LightSwitch } from '@/components/light-switch.tsx'
import { MyFrame } from '@/components/my-frame.tsx'
import { MiniOutage } from '@/components/raster.tsx'
import { DaysWindow } from '@/components/window.tsx'
import { PROMISE, type Band } from '@/lib/figure.ts'
import { isDemo } from '@/lib/mode.ts'
import { lightAt } from '@/lib/now-source.ts'
import { SAID, type Now } from '@/lib/now-said.ts'
import { places } from '@/lib/places.ts'
import { source } from '@/lib/source.ts'
import { monthStart, splitByDay, usualHours, usualOutage, type Day, type Outage, type Span, type Status } from '@/lib/stats.ts'
import { MINUTE, addDays, clock, dateShort, dayKey, dayName, dayStart, longDay, parseDay, span } from '@/lib/time.ts'
import { bestHours, figureFor, hoursSaid } from '@/lib/view.ts'

export const metadata: Metadata = { title: 'Light at home', robots: { index: false } }
const PANES = 14

export default async function Today({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const now = new Date()
  const data = await source(now)
  const today = dayStart(now)
  const asked = parseDay((await searchParams).day)
  const first = (await data.firstDay()) ?? today
  const day = asked && asked >= first && asked <= today ? asked : today
  const isToday = day.getTime() === today.getTime()
  const month = monthStart(day)

  const [live, settings, recent, monthDays, slots, outages, area, around] = await Promise.all([
    data.status(),
    data.settings(),
    data.days(addDays(today, -30), addDays(today, 1)),
    data.days(month, addDays(day, 1)),
    data.halfHours(day),
    data.outagesBetween(addDays(today, -30), addDays(today, 1)),
    figureFor(data.home.place),
    lightAt(data.home.place, now),
  ])
  const shown = monthDays.at(-1)!
  const monthWh = monthDays.reduce((sum, d) => sum + d.energyWh, 0)
  const nowMinute = isToday ? (now.getTime() - today.getTime()) / MINUTE : null
  const link = (to: Date) => (to.getTime() === today.getTime() ? '/my' : `/my?day=${dayKey(to)}`)
  const cost = (wh: number) => (settings.tariff === null ? null : (wh / 1000) * settings.tariff)
  const before = recent.slice(0, -1).filter((d) => d.start >= first)
  const usual = usualHours(before)
  const mine = usualLight(before, first)
  const window = recent.slice(-PANES).toReversed()
  const longest = shown.out.reduce((most, [a, b]) => Math.max(most, b - a), 0)
  const { band } = data.home

  return (
    <MyFrame at="/my" home={data.home}>
      <main className="board">
        <div className="col">
          <StatusBlock live={live} now={now} limits={[settings.volts_low, settings.volts_high]} usual={usualOutage(outages)} area={places().get(data.home.place)?.name ?? 'Area'} around={around} />
          <section className="block outages" aria-labelledby="outages">
            <div className="head"><h2 id="outages">Outages</h2><span>{outages.length} in 30 days</span></div>
            <OutageList outages={outages} now={now} />
          </section>
        </div>

        <section className="block day" aria-labelledby="light">
          <div className="day-head">
            <div>
              <h2 id="light">{isToday ? 'Light today' : 'Light'}</h2>
              <p className="figure">{span(shown.light * MINUTE)}</p>
            </div>
            <dl>
              <div><dt>Outages</dt><dd>{shown.out.length}</dd></div>
              <div><dt>Longest</dt><dd>{longest ? span(longest * MINUTE) : '–'}</dd></div>
              <div><dt>Energy</dt><dd><Kwh wh={shown.energyWh} /></dd></div>
              {settings.tariff !== null && <div><dt>Cost</dt><dd><Naira amount={cost(shown.energyWh)} /></dd></div>}
              <Volts day={shown} low={settings.volts_low} high={settings.volts_high} />
            </dl>
            <div className="stepper">
              <Step to={day > first ? link(addDays(day, -1)) : null} label="Previous day" d="M15 6l-6 6 6 6" />
              <span>{longDay(day)}</span>
              <Step to={isToday ? null : link(addDays(day, 1))} label="Next day" d="M9 6l6 6-6 6" />
            </div>
          </div>
          <DayChart key={shown.key} on={shown.on} out={shown.out} slots={slots} usual={usual} nowMinute={nowMinute} limits={[settings.volts_low, settings.volts_high]} />
        </section>

        <section className="block wall days" aria-labelledby="days">
          <div className="wall-head">
            <h2 id="days">Last {PANES} days</h2>
            {usual && <p>Most light {hoursSaid(bestHours(usual).most[0])}, least {hoursSaid(bestHours(usual).least[0])}</p>}
          </div>
          <DaysWindow days={window} shown={shown.key} now={now} linkTo={link} />
        </section>

        <div className="col">
          <Beside band={band} mine={mine} area={area && { name: area.place.name, light: area.figure.light }} />
          <section className="block energy" aria-labelledby="energy">
            <div className="head"><h2 id="energy">{isToday ? 'This month' : `1 to ${dateShort(day)}`}</h2></div>
            <dl className="pair">
              <div><dt>Energy</dt><dd><Kwh wh={monthWh} /></dd></div>
              <div><dt>Cost</dt><dd>{settings.tariff === null ? '–' : <Naira amount={cost(monthWh)} />}</dd></div>
            </dl>
            {settings.tariff === null && <Link className="button" href="/my/settings#tariff">Set tariff</Link>}
          </section>
        </div>
      </main>
    </MyFrame>
  )
}

/** Hours of light a day over whole days about which something is known; null with fewer than three. */
function usualLight(list: Day[], first: Date): number | null {
  const whole = list.filter((d) => d.start > first && d.light + d.out.reduce((s, [a, b]) => s + b - a, 0) >= 1152)
  return whole.length < 3 ? null : whole.reduce((sum, d) => sum + d.light, 0) / whole.length / 60
}

/** This home next to its area and to what its band is promised. */
function Beside({ band, mine, area }: { band: Band | null; mine: number | null; area: { name: string; light: number } | null }) {
  const rows = [['My home', mine], ...(area ? [[area.name, area.light]] : []), ...(band ? [[`Band ${band} promise`, PROMISE[band]]] : [])] as [string, number | null][]
  return (
    <section className="block beside" aria-labelledby="beside">
      <div className="head"><h2 id="beside">Hours a day</h2><span>30 days</span></div>
      <dl>
        {rows.map(([name, hours], i) => (
          <div key={name} data-row={i === 0 ? 'mine' : name.startsWith('Band') ? 'promise' : 'area'}>
            <dt>{name}</dt><dd>{hours === null ? '–' : Number(hours.toFixed(i ? 0 : 1))}<small> h</small></dd><i><b style={{ width: `${(hours ?? 0) / 0.24}%` }} /></i>
          </div>
        ))}
      </dl>
      {band && mine !== null && mine < PROMISE[band] && <Link className="button" href="/my/complaint">Complaint letter</Link>}
    </section>
  )
}

interface StatusProps { live: Status; now: Date; limits: [number, number]; usual: number | null; area: string; around: Now }
function StatusBlock({ live, now, limits: [low, high], usual, area, around }: StatusProps) {
  const key = process.env.VAPID_PUBLIC_KEY ?? ''
  const near = around.light && <div><dt>{area}</dt><dd>{SAID[around.light]}</dd></div>
  if (live.state === 'none') {
    return (
      <section className="block status" data-state="silent">
        <h1>No meter yet</h1>
        <p>Waiting for its first check-in</p>
        {near && <dl className="at-once">{near}</dl>}
        <div className="actions"><Link className="button main" href="/my/home">Connect it</Link><AlertsButton publicKey={key} /></div>
      </section>
    )
  }
  const { state, since } = live
  const name = { on: 'Light on', out: 'Light out', silent: 'No signal' }[state]
  return (
    <section className="block status" data-state={state} aria-live="polite">
      <h1>{name}</h1>
      <p className="key">{since ? <Duration ms={now.getTime() - since.getTime()} /> : 'No outage yet'}</p>
      <p>
        {since && `Since ${clock(since)}${dayKey(since) === dayKey(now) ? '' : `, ${dateShort(since)}`}`}
        {state === 'silent' && '. Light or internet is down'}
      </p>
      <dl className="at-once">
        {state === 'on' && <div><dt>Power</dt><dd>{Math.round(live.watts).toLocaleString('en-NG')}<small> W</small></dd></div>}
        {state === 'on' && <div><dt>Voltage</dt><dd>{Math.round(live.volts)}<small> V{live.volts < low ? ', low' : live.volts > high ? ', high' : ''}</small></dd></div>}
        {state !== 'on' && usual !== null && <div><dt>Usual outage</dt><dd>{span(usual)}</dd></div>}
        {near}
      </dl>
      <div className="actions">
        {isDemo() ? <LightSwitch on={state === 'on'} /> : <AlertsButton publicKey={key} />}
        <Link className="button" href="/my/history">History</Link>
      </div>
    </section>
  )
}

function Duration({ ms }: { ms: number }) {
  const minutes = Math.floor(ms / MINUTE)
  const [d, h, m] = [Math.floor(minutes / 1440), Math.floor((minutes % 1440) / 60), minutes % 60]
  const parts = d ? [[d, 'd'], [h, 'h']] : h ? [[h, 'h'], [m, 'min']] : [[m, 'min']]
  return parts.map(([n, unit]) => <span key={unit}>{n}<small> {unit}</small> </span>)
}

function Step({ to, label, d }: { to: string | null; label: string; d: string }) {
  const icon = <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
  return to
    ? <Link href={to} aria-label={label} scroll={false}>{icon}</Link>
    : <span className="step-off" role="link" aria-disabled="true" aria-label={label}>{icon}</span>
}

/** What the voltage did in the day, against the home's own limits. */
function Volts({ day, low, high }: { day: Day; low: number; high: number }) {
  if (day.voltsMin === null) return null
  const [under, over] = [day.voltsMin < low, day.voltsMax! > high]
  return <div data-bad={under || over || undefined}><dt>Voltage</dt><dd>{under && over ? 'Low and high' : under ? 'Low at times' : over ? 'High at times' : 'Normal'}</dd></div>
}

function OutageList({ outages, now }: { outages: Outage[]; now: Date }) {
  if (!outages.length) return <p className="empty">None in the last 30 days</p>
  const groups = new Map<string, Outage[]>()
  for (const o of outages) {
    const key = dayKey(o.started_at)
    groups.set(key, [...(groups.get(key) ?? []), o])
  }
  return (
    <div className="rows" tabIndex={0} role="group" aria-labelledby="outages">
      {[...groups.values()].map((list) => (
        <div key={list[0].started_at.getTime()}>
          <h3>{dayName(list[0].started_at, now)}</h3>
          <ul>
            {list.map((o) => {
              const end = o.ended_at ?? now
              const mine: Span[] = []
              splitByDay(o.started_at, end, (key, s) => { if (key === dayKey(o.started_at)) mine.push(s) })
              return (
                <li key={o.started_at.getTime()}>
                  <MiniOutage out={mine} />
                  <div>
                    <strong>{clock(o.started_at)} to {o.ended_at ? clock(o.ended_at) : 'now'}</strong>
                    {!o.confirmed && <span>Not confirmed</span>}
                  </div>
                  <b>{span(end.getTime() - o.started_at.getTime())}</b>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
