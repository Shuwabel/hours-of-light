import type { Db } from './db.ts'
import { RULES, clean, figure, type Band, type Figure, type Summary, type Trace } from './figure.ts'
import { company, companyAt } from './companies.ts'
import { places } from './places.ts'
import { splitByDay } from './stats.ts'
import { DAY, HOUR, addDays, dayKey, dayStart, parseDay } from './time.ts'

const YEAR = 365

/**
 * Sums up every finished day of a meter into hours. A minute with neither a reading nor an outage is unknown.
 * A day is closed once the meter's own records reach its end, so a meter that is unplugged for good
 * never turns into an outage, and a long outage is counted when the light is back.
 */
export async function closeDays(db: Db, now: Date): Promise<number> {
  const today = dayStart(now)
  const due = await db.query<{ device: string; covered_to: Date; closed_to: string | null; first: Date | null }>(
    `select m.device, m.covered_to, m.closed_to::text, (select min(minute) from readings r where r.device = m.device) as first
     from meters m where m.covered_to is not null and (m.closed_to is null or m.closed_to < $1::date - 1)`, [dayKey(today)])
  let closed = 0
  for (const meter of due) {
    const from = meter.closed_to ? addDays(parseDay(meter.closed_to)!, 1) : meter.first && dayStart(meter.first)
    const to = new Date(Math.min(today.getTime(), dayStart(meter.covered_to).getTime()))
    if (!from || from >= to) continue
    const range = [meter.device, from, to]
    const lit = await db.query<{ day: string; hour: number; n: number; low: number }>(
      `select to_char(minute at time zone 'Africa/Lagos', 'YYYY-MM-DD') as day, extract(hour from minute at time zone 'Africa/Lagos')::int as hour,
              count(*)::int as n, count(*) filter (where volts < ${RULES.lowVolts})::int as low
       from readings where device = $1 and minute >= $2 and minute < $3 group by 1, 2`, range)
    const outages = await db.query<{ started_at: Date; ended_at: Date | null }>(
      `select started_at, ended_at from outages where device = $1 and started_at < $3 and ended_at > $2 order by 1`, range)

    const rows = new Map<string, { lit: number[]; known: number[]; cuts: number; longest: number; low: number }>()
    for (let d = from; d < to; d = addDays(d, 1)) rows.set(dayKey(d), { lit: Array(24).fill(0), known: Array(24).fill(0), cuts: 0, longest: 0, low: 0 })
    for (const l of lit) {
      const row = rows.get(l.day)!
      row.lit[l.hour] = Math.min(60, l.n)
      row.known[l.hour] = Math.min(60, l.n)
      row.low += l.low
    }
    for (const o of outages) {
      const begun = rows.get(dayKey(o.started_at))
      if (begun && o.ended_at!.getTime() - o.started_at.getTime() >= RULES.shortest * 60_000) begun.cuts++
      splitByDay(new Date(Math.max(o.started_at.getTime(), from.getTime())), new Date(Math.min(o.ended_at!.getTime(), to.getTime())), (key, [a, b]) => {
        const row = rows.get(key)!
        row.longest = Math.max(row.longest, Math.round(b - a))
        for (let h = Math.floor(a / 60); h * 60 < b; h++) row.known[h] = Math.min(60, Math.round(row.known[h] + Math.min(b, h * 60 + 60) - Math.max(a, h * 60)))
      })
    }
    await db.tx(async (query) => {
      for (const [day, r] of rows) {
        await query(
          `insert into meter_days (device, day, lit, known, cuts, longest, low) values ($1, $2, $3, $4, $5, $6, $7) on conflict (device, day) do nothing`,
          [meter.device, day, r.lit, r.known, r.cuts, r.longest, r.low])
      }
      await query('update meters set closed_to = $2 where device = $1', [meter.device, dayKey(addDays(to, -1))])
    })
    closed += rows.size
  }
  return closed
}

/** Groups meters by every place they stand in and by company. `id` of a company is "company:aedc". */
export function tally(meters: { place: string; summary: Summary }[]): Map<string, Summary[]> {
  const groups = new Map<string, Summary[]>()
  const put = (id: string, s: Summary) => { const list = groups.get(id); if (list) list.push(s); else groups.set(id, [s]) }
  for (const { place, summary } of meters) {
    for (const id of [place, ...places().above(place)]) put(id, summary)
    // A company that was split up counts the homes of its parts as well.
    const serving = companyAt(place)
    const over = serving && company(serving)?.parent
    if (serving) put(`company:${serving}`, summary)
    if (over) put(`company:${over}`, summary)
  }
  return groups
}

/** The hours since `start` in which nearly every meter in the country was dark. */
async function nationalBlackouts(db: Db, start: Date, end: Date): Promise<number[]> {
  const rows = await db.query<{ day: string; hour: number }>(
    `select day::text, hour::int - 1 as hour from meter_days, unnest(lit, known) with ordinality as h(lit, known, hour)
     where day >= $1 and day < $2 and h.known >= 30 group by day, hour
     having count(*) >= 50 and count(*) filter (where h.lit * 2 < h.known) >= $3::float8 * count(*)`, [dayKey(start), dayKey(end), RULES.blackout])
  return rows.map((r) => Math.round((parseDay(r.day)!.getTime() - start.getTime()) / DAY) * 24 + r.hour).sort((a, b) => a - b)
}

/** Works out the public figures of every place afresh, from the homes whose owners agreed to it. */
export async function makeFigures(db: Db, now: Date): Promise<number> {
  const end = dayStart(now)
  const start = addDays(end, -YEAR)
  const homes = await db.query<{ device: string; place: string; band: Band | null; placed_at: Date }>(
    `select device, place, band, placed_at from meters m
     where (select given from consents c where c.user_id = m.user_id and c.kind = 'area' order by c.id desc limit 1)
       and exists (select 1 from meter_days d where d.device = m.device and d.day >= $1)`, [dayKey(start)])
  const counted: { place: string; summary: Summary }[] = []
  const down = await nationalBlackouts(db, start, end)
  // Neighbours are the meters of one LGA.
  for (const [lga, mine] of Map.groupBy(homes, (h) => h.place.split('/').slice(0, 2).join('/'))) {
    const traces = new Map<string, Trace>(mine.map((h) => [h.device, {
      meter: h.device, band: h.band, days: YEAR, lit: new Uint8Array(YEAR * 24), known: new Uint8Array(YEAR * 24),
      cuts: new Uint8Array(YEAR), longest: new Uint16Array(YEAR), low: new Uint16Array(YEAR),
    }]))
    const rows = await db.query<{ device: string; day: string; lit: number[]; known: number[]; cuts: number; longest: number; low: number }>(
      `select d.device, d.day::text, d.lit, d.known, d.cuts, d.longest, d.low from meter_days d join meters m using (device)
       where d.device = any($1) and d.day >= $2 and d.day < $3 and d.day > (m.placed_at at time zone 'Africa/Lagos')::date`, [
        mine.map((h) => h.device), dayKey(start), dayKey(end)])
    for (const row of rows) {
      const d = Math.round((parseDay(row.day)!.getTime() - start.getTime()) / DAY)
      const t = traces.get(row.device)!
      t.lit.set(row.lit, d * 24)
      t.known.set(row.known, d * 24)
      t.cuts[d] = row.cuts; t.longest[d] = row.longest; t.low[d] = row.low
    }
    const place = new Map(mine.map((h) => [h.device, h.place]))
    for (const summary of clean([...traces.values()], lga, down).meters) counted.push({ place: place.get(summary.meter)!, summary })
  }
  const made = [...tally(counted)].map(([id, list]): [string, Figure | null] => [id, figure(list)]).filter((f): f is [string, Figure] => f[1] !== null)
  await db.tx(async (query) => {
    for (const [id, f] of made) {
      await query('insert into figures (id, figure, made_at) values ($1, $2, $3) on conflict (id) do update set figure = excluded.figure, made_at = excluded.made_at', [id, JSON.stringify(f), now])
    }
    await query('delete from figures where not id = any($1)', [made.map(([id]) => id)])
  })
  return made.length
}

/** How long things are kept: docs/running.md and the privacy page say the same. */
export const KEEP = { readings: 400 * DAY, attempts: DAY, alerts: 400 * DAY }

export async function tidyUp(db: Db, now: Date): Promise<void> {
  const before = (ms: number) => [new Date(now.getTime() - ms)]
  await db.query('delete from readings where minute < $1', before(KEEP.readings))
  await db.query('delete from outages where ended_at < $1', before(KEEP.readings))
  await db.query('delete from meter_days where day < $1::date', [dayKey(new Date(now.getTime() - KEEP.readings))])
  await db.query('delete from alerts where at < $1', before(KEEP.alerts))
  await db.query('delete from attempts where at < $1', before(KEEP.attempts))
  await db.query('delete from sessions where expires_at < $1', [now])
}

/** The hourly round. Several copies of the app may ask; one of them does it. */
export async function rollUp(db: Db, now: Date): Promise<boolean> {
  const mine = await db.query(
    `insert into jobs (name, ran_at) values ('rollup', $1)
     on conflict (name) do update set ran_at = excluded.ran_at where jobs.ran_at < $2 returning 1`, [now, new Date(now.getTime() - HOUR + 60_000)])
  if (!mine.length) return false
  await closeDays(db, now)
  await makeFigures(db, now)
  await tidyUp(db, now)
  return true
}
