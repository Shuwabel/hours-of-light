import type { Db } from './db.ts'
import { DAY, HOUR, MINUTE, addDays, dayKey, dayStart } from './time.ts'
import { SILENT_AFTER } from './checkin.ts'

/** Minutes of the day, [from, to). */
export type Span = [number, number]

export interface Day {
  key: string
  start: Date
  /** Minutes with light. */
  light: number
  on: Span[]
  out: Span[]
  energyWh: number
  voltsMin: number | null
  voltsMax: number | null
}

/** Half an hour: average watts, and the lowest and highest volts. */
export interface Slot { watts: number; low: number; high: number }

export interface Outage {
  started_at: Date
  ended_at: Date | null
  confirmed: boolean
}

export type Status =
  | { state: 'none' }
  | { state: 'on' | 'out' | 'silent'; since: Date | null; seenAt: Date; volts: number; amps: number; watts: number }

export async function status(db: Db, device: string, now: Date): Promise<Status> {
  const [meter] = await db.query<{ seen_at: Date; volts: number; amps: number; watts: number }>(
    'select seen_at, volts, amps, watts from meters where device = $1', [device])
  if (!meter?.seen_at) return { state: 'none' }
  const [last] = await db.query<Outage>(
    'select * from outages where device = $1 order by started_at desc limit 1', [device])
  const live = { seenAt: meter.seen_at, volts: meter.volts, amps: meter.amps, watts: meter.watts }
  if (last && !last.ended_at) return { state: 'out', since: last.started_at, ...live }
  if (now.getTime() - meter.seen_at.getTime() > SILENT_AFTER) return { state: 'silent', since: meter.seen_at, ...live }
  return { state: 'on', since: last?.ended_at ?? null, ...live }
}

export function outagesBetween(db: Db, device: string, from: Date, to: Date): Promise<Outage[]> {
  return db.query<Outage>(
    `select started_at, ended_at, confirmed from outages
     where device = $1 and started_at < $3 and coalesce(ended_at, 'infinity') > $2 order by started_at desc`,
    [device, from, to])
}

/** Cuts [from, to) at every midnight and hands each piece to its day. */
export function splitByDay(from: Date, to: Date, put: (key: string, span: Span) => void) {
  let cursor = from.getTime()
  while (cursor < to.getTime()) {
    const start = dayStart(new Date(cursor)).getTime()
    const end = Math.min(start + DAY, to.getTime())
    put(dayKey(new Date(cursor)), [(cursor - start) / MINUTE, (end - start) / MINUTE])
    cursor = end
  }
}

/** Every day from `from` up to but not including `to`, oldest first. */
export async function days(db: Db, device: string, from: Date, to: Date, now: Date): Promise<Day[]> {
  const list: Day[] = []
  for (let d = from; d < to; d = addDays(d, 1)) {
    list.push({ key: dayKey(d), start: d, light: 0, on: [], out: [], energyWh: 0, voltsMin: null, voltsMax: null })
  }
  const byKey = new Map(list.map((d) => [d.key, d]))
  const range = [device, from, to]

  const [totals, runs, outages] = await Promise.all([
    db.query<{ key: string; light: number; energy: number; lo: number; hi: number }>(
      `select to_char(minute at time zone 'Africa/Lagos', 'YYYY-MM-DD') as key, count(*)::int as light,
              sum(energy_wh)::float8 as energy, min(volts_min) as lo, max(volts_max) as hi
       from readings where device = $1 and minute >= $2 and minute < $3 group by 1`, range),
    // Consecutive minutes share the same (minute - position), which turns them into runs.
    db.query<{ a: Date; b: Date }>(
      `select min(minute) as a, max(minute) + interval '1 minute' as b from (
         select minute, minute - row_number() over (order by minute) * interval '1 minute' as run
         from readings where device = $1 and minute >= $2 and minute < $3) r
       group by run order by 1`, range),
    outagesBetween(db, device, from, to),
  ])
  for (const t of totals) {
    const day = byKey.get(t.key)
    if (day) Object.assign(day, { light: t.light, energyWh: t.energy, voltsMin: t.lo, voltsMax: t.hi })
  }
  for (const r of runs) splitByDay(r.a, r.b, (key, span) => byKey.get(key)?.on.push(span))
  for (const o of [...outages].reverse()) {
    splitByDay(o.started_at, o.ended_at ?? now, (key, span) => byKey.get(key)?.out.push(span))
  }
  return list
}

/** Power and voltage for each half hour of a day; null where there was no light. */
export async function halfHours(db: Db, device: string, day: Date): Promise<(Slot | null)[]> {
  const rows = await db.query<Slot & { slot: number }>(
    `select floor(extract(epoch from minute - $2::timestamptz) / 1800)::int as slot, avg(energy_wh)::float8 * 60 as watts, min(volts_min) as low, max(volts_max) as high
     from readings where device = $1 and minute >= $2 and minute < $3 group by 1`, [device, day, addDays(day, 1)])
  const slots: (Slot | null)[] = Array(48).fill(null)
  for (const { slot, ...rest } of rows) slots[slot] = rest
  return slots
}

/** For each hour of the day, the share of days on which it had light, in percent; null with fewer than three days. */
export function usualHours(list: Day[]): number[] | null {
  if (list.length < 3) return null
  const [lit, known] = [Array<number>(24).fill(0), Array<number>(24).fill(0)]
  const add = (spans: Span[], to: number[][]) => {
    for (const [a, b] of spans) for (let h = Math.floor(a / 60); h * 60 < b; h++) for (const sum of to) sum[h] += Math.min(b, h * 60 + 60) - Math.max(a, h * 60)
  }
  for (const d of list) { add(d.on, [lit, known]); add(d.out, [known]) }
  return lit.map((n, h) => (known[h] ? Math.round((n / known[h]) * 100) : 0))
}

/** How long half of the finished outages took at most, in milliseconds. */
export function usualOutage(outages: Outage[]): number | null {
  const lengths = outages.filter((o) => o.ended_at).map((o) => o.ended_at!.getTime() - o.started_at.getTime()).sort((a, b) => a - b)
  return lengths.length < 5 ? null : lengths[Math.floor(lengths.length / 2)]
}

export async function firstDay(db: Db, device: string): Promise<Date | null> {
  const [row] = await db.query<{ first: Date | null }>('select min(minute) as first from readings where device = $1', [device])
  return row.first && dayStart(row.first)
}

export function monthStart(at: Date): Date {
  return new Date(`${dayKey(at).slice(0, 7)}-01T00:00:00+01:00`)
}
export function nextMonth(start: Date): Date {
  return monthStart(new Date(start.getTime() + 32 * DAY + HOUR))
}
