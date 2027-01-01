import { companyAt } from './companies.ts'
import { BANDS, type Band } from './figure.ts'
import { makeLine, outagesOf, type Line } from './grid.ts'
import { canLiveIn } from './homes.ts'
import { reading, record } from './house.ts'
import { linesAt } from './neighbourhood.ts'
import { places } from './places.ts'
import type { Settings } from './settings.ts'
import type { AlertRow, Source } from './source.ts'
import type { Day, Outage } from './stats.ts'
import { DAY, HOUR, MINUTE, addDays, clock, dayKey, dayStart, span } from './time.ts'

const HISTORY_DAYS = 35
/** A light switched by hand goes back to the made-up schedule after this. */
const SWITCH_LASTS = 2 * HOUR
const DEFAULTS: Settings = { tariff: 209.5, volts_low: 200, volts_high: 250, alert_out: true, alert_back: true, alert_volts: true }

/** The home a visitor of the demo has put on the map. Like everything a visitor changes, it stays in their own cookie. */
export interface DemoHome { place: string; band: Band }

export interface DemoState {
  home: DemoHome | null
  /** Times the visitor switched the light, oldest first: [milliseconds, on]. */
  light: [number, boolean][]
  settings: Settings
}

/** Reads the cookie, which a visitor can write anything into. */
export function parseDemo(text: string | undefined, now: Date): DemoState {
  let raw: { light?: unknown; settings?: Record<string, unknown>; home?: { place?: unknown; band?: unknown } } = {}
  try { raw = JSON.parse(text ?? '{}') ?? {} } catch {}
  const light = (Array.isArray(raw.light) ? raw.light : [])
    .filter((l): l is [number, boolean] => Array.isArray(l) && Number.isFinite(l[0]) && typeof l[1] === 'boolean'
      && l[0] <= now.getTime() && l[0] > now.getTime() - 3 * DAY)
    .sort((a, b) => a[0] - b[0]).slice(-20)
  const settings: Record<string, unknown> = { ...DEFAULTS }
  for (const key of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    const value = raw.settings?.[key]
    if (typeof value === typeof (DEFAULTS[key] ?? 0) && (typeof value !== 'number' || Number.isFinite(value))) settings[key] = value
    if (key === 'tariff' && value === null) settings.tariff = null
  }
  const { place, band } = raw.home ?? {}
  const home = typeof place === 'string' && canLiveIn(place) && BANDS.includes(band as Band) ? { place, band: band as Band } : null
  return { home, light, settings: settings as unknown as Settings }
}

/** The line a demo home hangs on: one of its place with the band on the bill, so the home shares its neighbours' outages. */
export function lineOf({ place, band }: DemoHome): Line {
  const there = places().get(place)!
  return linesAt(there).find((l) => l.band === band) ?? makeLine(`${place}~${band}`, band, companyAt(place) ?? 'none', place.split('/')[0])
}

type Range = [number, number]

/** All outages from `from` until now: those of the home's line, changed by the visitor's switch. */
export function outageRanges(state: Pick<DemoState, 'light'>, line: Line, from: number, now: number): Range[] {
  const first = Math.floor((from + HOUR) / DAY)
  const midnight = first * DAY - HOUR
  const days = Math.floor((now + HOUR) / DAY) - first + 2
  let ranges = outagesOf(line, first, days).map(([a, b]): Range => [midnight + a * MINUTE, midnight + b * MINUTE])
  state.light.forEach(([start, on], i) => {
    const end = Math.min(state.light[i + 1]?.[0] ?? Infinity, start + SWITCH_LASTS)
    ranges = ranges.flatMap(([a, b]): Range[] => [[a, Math.min(b, start)], [Math.max(a, end), b]])
    if (!on) ranges.push([start, end])
  })
  const merged: Range[] = []
  for (const [a, b] of ranges.filter(([a, b]) => b > a && b > from && a < now).sort((x, y) => x[0] - y[0])) {
    const last = merged.at(-1)
    if (last && a <= last[1]) last[1] = Math.max(last[1], b)
    else merged.push([Math.max(a, from), b])
  }
  return merged
}

export function demoSource(state: Omit<DemoState, 'home'> & { home: DemoHome }, now: Date): Source {
  const at = now.getTime()
  const line = lineOf(state.home)
  const first = addDays(dayStart(now), -HISTORY_DAYS)
  const ranges = outageRanges(state, line, first.getTime(), at)
  const outages: Outage[] = ranges.map(([a, b]) => ({
    started_at: new Date(a), ended_at: b > at ? null : new Date(b), confirmed: b <= at }))
  const lit = (t: number) => !ranges.some(([a, b]) => t + MINUTE > a && t < b)

  function makeDay(start: Date): Day {
    const from = start.getTime()
    const until = Math.min(from + DAY, at)
    const day: Day = { key: dayKey(start), start, light: 0, on: [], out: [], energyWh: 0, voltsMin: null, voltsMax: null }
    const minutes = (t: number) => (t - from) / MINUTE
    let cursor = from
    for (const [a, b] of ranges) {
      if (b <= from || a >= until) continue
      if (a > cursor) day.on.push([minutes(cursor), minutes(a)])
      day.out.push([minutes(Math.max(a, from)), minutes(Math.min(b, until))])
      cursor = b
    }
    if (cursor < until) day.on.push([minutes(cursor), minutes(until)])
    day.light = Math.round(day.on.reduce((sum, [a, b]) => sum + b - a, 0))
    for (let t = from; t + MINUTE <= until; t += MINUTE) {
      if (!lit(t)) continue
      const [, wh, , lo, hi] = record(t / 1000)
      day.energyWh += wh
      day.voltsMin = Math.min(day.voltsMin ?? lo, lo)
      day.voltsMax = Math.max(day.voltsMax ?? hi, hi)
    }
    return day
  }

  return {
    async firstDay() { return first },
    async settings() { return state.settings },
    async status() {
      const last = outages.at(-1)
      const live = { ...reading(Math.floor(at / 1000)), seenAt: last && !last.ended_at ? last.started_at : now }
      return last && !last.ended_at
        ? { state: 'out', since: last.started_at, ...live }
        : { state: 'on', since: last?.ended_at ?? null, ...live }
    },
    async days(from, to) {
      const list: Day[] = []
      for (let d = from; d < to; d = addDays(d, 1)) list.push(d < first ? { ...makeDay(d), light: 0, on: [], energyWh: 0 } : cached(d, makeDay))
      return list
    },
    async halfHours(day) {
      const sums = Array.from({ length: 48 }, () => ({ wh: 0, n: 0, low: Infinity, high: 0 }))
      for (let t = day.getTime(); t + MINUTE <= Math.min(day.getTime() + DAY, at); t += MINUTE) {
        if (!lit(t)) continue
        const slot = sums[Math.floor((t - day.getTime()) / (30 * MINUTE))]
        const [, wh, , lo, hi] = record(t / 1000)
        slot.wh += wh
        slot.n++
        slot.low = Math.min(slot.low, lo)
        slot.high = Math.max(slot.high, hi)
      }
      return sums.map(({ wh, n, low, high }) => (n ? { watts: (wh / n) * 60, low, high } : null))
    },
    async outagesBetween(from, to) {
      return outages.filter((o) => o.started_at < to && (o.ended_at ?? now) > from).reverse()
    },
    async alerts() {
      return outages.flatMap((o): AlertRow[] => [
        { id: `${o.started_at.getTime()}-out`, kind: 'out', at: o.started_at, title: 'Light is out', body: `Since ${clock(o.started_at)}` },
        ...(o.ended_at ? [{
          id: `${o.started_at.getTime()}-back`, kind: 'back', at: o.ended_at, title: 'Light is back',
          body: `Out for ${span(o.ended_at.getTime() - o.started_at.getTime())}, since ${clock(o.started_at)}`,
        }] : []),
      ]).reverse().slice(0, 40)
    },
    async devices() { return 0 },
  }

  /** Finished days that no switch touched are the same for everybody. */
  function cached(start: Date, make: (start: Date) => Day): Day {
    const from = start.getTime()
    if (from + DAY > at || state.light.some(([t]) => t < from + DAY && t + SWITCH_LASTS > from)) return make(start)
    const key = `${line.id} ${from}`
    let day = finished.get(key)
    if (!day) {
      if (finished.size > 400) finished.clear()
      finished.set(key, (day = make(start)))
    }
    return day
  }
}
const finished = new Map<string, Day>()
