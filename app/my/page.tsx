import type { Metadata } from 'next'
import Link from 'next/link'
import { AlertsButton } from '@/components/alerts-button.tsx'
import { LightSwitch } from '@/components/light-switch.tsx'
import { MyFrame } from '@/components/my-frame.tsx'
import { PowerBars, watts } from '@/components/power.tsx'
import { MiniWindow } from '@/components/raster.tsx'
import { LouvreWindow } from '@/components/window.tsx'
import { PROMISE, type Band } from '@/lib/figure.ts'
import { isDemo } from '@/lib/mode.ts'
import { source } from '@/lib/source.ts'
import { monthStart, splitByDay, type Day, type Outage, type Span, type Status } from '@/lib/stats.ts'
import { MINUTE, addDays, clock, dateShort, dayKey, dayName, dayStart, longDay, parseDay, span, weekday } from '@/lib/time.ts'
import { Kwh, Naira } from '@/components/figures.tsx'
import { figureFor } from '@/lib/view.ts'

export const metadata: Metadata = { title: 'Light at home | Up NEPA', robots: { index: false } }

export default async function Today({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const now = new Date()
  const data = await source(now)
  const today = dayStart(now)
  const asked = parseDay((await searchParams).day)
  const first = (await data.firstDay()) ?? today
  const day = asked && asked >= first && asked <= today ? asked : today
  const isToday = day.getTime() === today.getTime()
  const weekFrom = addDays(today, -6)
  const month = monthStart(day)

  const [live, settings, week, monthDays, slots, outages, before, area] = await Promise.all([
    data.status(),
    data.settings(),
    data.days(weekFrom, addDays(today, 1)),
    data.days(month, addDays(day, 1)),
    data.halfHours(day),
    data.outagesBetween(addDays(today, -30), addDays(today, 1)),
    data.days(addDays(today, -30), today),
    figureFor(data.home.place),
  ])
  const shown = monthDays.at(-1)!
  const monthWh = monthDays.reduce((sum, d) => sum + d.energyWh, 0)
  const nowMinute = isToday ? (now.getTime() - today.getTime()) / MINUTE : null
  const link = (to: Date) => (to.getTime() === today.getTime() ? '/my' : `/my?day=${dayKey(to)}`)
  const cost = (wh: number) => (settings.tariff === null ? null : (wh / 1000) * settings.tariff)

  return (
    <MyFrame at="/my" home={data.home}>
      <main className="board">
        <div className="col">
        <StatusBlock live={live} now={now} />

        <section className="block week" aria-labelledby="week">
          <div className="head">
            <h2 id="week">Last 7 days</h2>
            <span>{average(week, first, today)}</span>
          </div>
          <ul>
            {week.map((d) => (
              <li key={d.key}>
                <Link href={link(d.start)} aria-current={d.key === shown.key ? 'date' : undefined} aria-label={`${longDay(d.start)}, ${span(d.light * MINUTE)} of light`} scroll={false}>
                  <MiniWindow on={d.on} out={d.out} />
                  <strong>{d.on.length || d.out.length ? Math.round(d.light / 60) : '–'}<small> h</small></strong>
                  <span>{weekday(d.start)}<b> {dayKey(d.start).slice(8)}</b></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="block outages" aria-labelledby="outages">
          <div className="head"><h2 id="outages">Outages</h2><span>30 days</span></div>
          <OutageList outages={outages} now={now} />
        </section>
        </div>
        <section className="block wall" aria-labelledby="light">
          <div className="wall-head">
            <div>
              <h2 id="light">{isToday ? 'Light today' : 'Light'}</h2>
              <p className="wall-figure">{span(shown.light * MINUTE)}</p>
            </div>
            <div className="stepper">
              <Step to={day > first ? link(addDays(day, -1)) : null} label="Previous day" d="M15 6l-6 6 6 6" />
              <span>{longDay(day)}</span>
              <Step to={isToday ? null : link(addDays(day, 1))} label="Next day" d="M9 6l6 6-6 6" />
            </div>
          </div>
          <LouvreWindow key={shown.key} day={shown} nowMinute={nowMinute} />
        </section>
        <div className="col">
        <section className="block power" aria-labelledby="power">
          <div className="head">
            <h2 id="power">Power</h2>
            <span>{isToday ? 'Today' : dateShort(day)}</span>
          </div>
          <p className="figure">
            {isToday && live.state !== 'none' ? (live.state === 'on' ? watts(live.watts) : '0') : watts(Math.max(0, ...slots.map((s) => s ?? 0)))}
            <small> W {isToday ? 'now' : 'highest half hour'}</small>
          </p>
          <PowerBars key={shown.key} slots={slots} current={nowMinute === null ? null : Math.floor(nowMinute / 30)} />
        </section>
        <section className="block energy" aria-labelledby="energy">
          <div className="head"><h2 id="energy">Energy</h2></div>
          <dl className="pair">
            <div>
              <dt>{isToday ? 'Today' : dateShort(day)}</dt>
              <dd><Kwh wh={shown.energyWh} /></dd>
              <dd className="cost"><Naira amount={cost(shown.energyWh)} /></dd>
            </div>
            <div>
              <dt>{isToday ? 'This month' : `1 to ${dateShort(day)}`}</dt>
              <dd><Kwh wh={monthWh} /></dd>
              <dd className="cost"><Naira amount={cost(monthWh)} /></dd>
            </div>
          </dl>
          {settings.tariff === null && <Link className="button" href="/my/settings#tariff">Set tariff</Link>}
        </section>
        <Beside band={data.home.band} mine={usual(before, first)} area={area && { name: area.place.name, light: area.figure.light }} />
        <Voltage live={live} day={shown} isToday={isToday} low={settings.volts_low} high={settings.volts_high} />
        </div>
      </main>
    </MyFrame>
  )
}

/** Hours of light a day over whole days about which something is known; null with fewer than three. */
function usual(list: Day[], first: Date): number | null {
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
    </section>
  )
}

/** Whole days only: today is not over, and the first day began before the meter did. */
function average(week: Day[], first: Date, today: Date) {
  const whole = week.filter((d) => d.start > first && d.start < today)
  if (!whole.length) return null
  return `${span((whole.reduce((sum, d) => sum + d.light, 0) / whole.length) * MINUTE)} a day`
}

function StatusBlock({ live, now }: { live: Status; now: Date }) {
  const key = process.env.VAPID_PUBLIC_KEY ?? ''
  if (live.state === 'none') {
    return (
      <section className="block status" data-state="silent">
        <h1>No meter yet</h1>
        <p>Waiting for its first check-in</p>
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

const SCALE = [160, 280] as const
const place = (v: number) => `${Math.min(100, Math.max(0, ((v - SCALE[0]) / (SCALE[1] - SCALE[0])) * 100))}%`

function Voltage({ live, day, isToday, low, high }: { live: Status; day: Day; isToday: boolean; low: number; high: number }) {
  const now = isToday && live.state === 'on' ? live.volts : null
  // Now when the meter is on; otherwise about the whole day.
  const [under, over] = now === null ? [(day.voltsMin ?? low) < low, (day.voltsMax ?? high) > high] : [now < low, now > high]
  const verdict = now === null && day.voltsMin === null ? null
    : under && over ? 'Low and high at times' : under || over ? `${under ? 'Low' : 'High'}${now === null ? ' at times' : ''}` : 'Normal'
  return (
    <section className="block volts" aria-labelledby="volts">
      <div className="head"><h2 id="volts">Voltage</h2>{verdict && <span data-bad={verdict !== 'Normal' || undefined}>{verdict}</span>}</div>
      <p className="figure">
        {now !== null ? Math.round(now) : day.voltsMin === null ? '–' : `${Math.round(day.voltsMin)} to ${Math.round(day.voltsMax!)}`}
        <small> V</small>
      </p>
      <div className="gauge" aria-hidden="true">
        <i className="safe" style={{ left: place(low), right: `calc(100% - ${place(high)})` }} />
        {day.voltsMin !== null && <i className="seen" style={{ left: place(day.voltsMin), right: `calc(100% - ${place(day.voltsMax!)})` }} />}
        {now !== null && <b style={{ left: place(now) }} />}
        <span style={{ left: place(low) }}>{low}</span>
        <span style={{ left: place(high) }}>{high}</span>
      </div>
      {now !== null && day.voltsMin !== null && <p className="note">Today {Math.round(day.voltsMin)} to {Math.round(day.voltsMax!)} V</p>}
    </section>
  )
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
                  <MiniWindow on={[]} out={mine} only="out" />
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
