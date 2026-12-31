import { cuts, reading, record } from './house.ts'
import type { Settings } from './settings.ts'
import type { AlertRow, Source } from './source.ts'
import type { Day, Outage } from './stats.ts'
import { DAY, HOUR, MINUTE, addDays, clock, dayKey, dayStart, span } from './time.ts'

/**
 * Without a password in the environment the app is a demo: a made-up house, no login and no database.
 * What a visitor changes stays in that visitor's own cookie.
 */
export const isDemo = () => !process.env.APP_PASSWORD

const HISTORY_DAYS = 35
/** A light switched by hand goes back to the made-up schedule after this. */
const SWITCH_LASTS = 2 * HOUR
const DEFAULTS: Settings = { tariff: 209.5, volts_low: 200, volts_high: 250, alert_out: true, alert_back: true, alert_volts: true }

export interface DemoState {
  /** Times the visitor switched the light, oldest first: [milliseconds, on]. */
  light: [number, boolean][]
  settings: Settings
}

/** Reads the cookie, which a visitor can write anything into. */
export function parseDemo(text: string | undefined, now: Date): DemoState {
  let raw: { light?: unknown; settings?: Record<string, unknown> } = {}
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
  return { light, settings: settings as unknown as Settings }
}

type Range = [number, number]

/** All outages from `from` until now: the made-up schedule, changed by the visitor's switch. */
export function outageRanges(state: DemoState, from: number, now: number): Range[] {
  let ranges: Range[] = []
  for (let day = Math.floor((from + HOUR) / DAY) - 1; day * DAY - HOUR <= now; day++) {
    ranges.push(...cuts(day).map(([a, b]): Range => [a * 1000, b * 1000]))
  }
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

export function demoSource(state: DemoState, now: Date): Source {
  const at = now.getTime()
  const first = addDays(dayStart(now), -HISTORY_DAYS)
  const ranges = outageRanges(state, first.getTime(), at)
  const outages: Outage[] = ranges.map(([a, b]) => ({
    started_at: new Date(a), ended_at: b > at ? null : new Date(b), confirmed: b <= at }))
  const lit = (t: number) => !ranges.some(([a, b]) => t + MINUTE > a && t < b)

  function makeDay(start: Date): Day {
    const from = start.getTime()
    const until = Math.min(from + DAY, at)
    const day: Day = { key: dayKey(start), start, light: 0, on: [], out: [], energyWh: 0, voltsMin: null, voltsMax: null, wattsPeak: null }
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
      const [, wh, , lo, hi, , peak] = record(t / 1000)
      day.energyWh += wh
      day.voltsMin = Math.min(day.voltsMin ?? lo, lo)
      day.voltsMax = Math.max(day.voltsMax ?? hi, hi)
      day.wattsPeak = Math.max(day.wattsPeak ?? peak, peak)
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
      const sums = Array.from({ length: 48 }, () => [0, 0])
      for (let t = day.getTime(); t + MINUTE <= Math.min(day.getTime() + DAY, at); t += MINUTE) {
        if (!lit(t)) continue
        const slot = sums[Math.floor((t - day.getTime()) / (30 * MINUTE))]
        slot[0] += record(t / 1000)[1] * 60
        slot[1]++
      }
      return sums.map(([sum, n]) => (n ? sum / n : null))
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
    let day = finished.get(from)
    if (!day) {
      if (finished.size > 80) finished.clear()
      finished.set(from, (day = make(start)))
    }
    return day
  }
}
const finished = new Map<number, Day>()
