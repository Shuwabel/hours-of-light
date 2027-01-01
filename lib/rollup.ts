import { createHash } from 'node:crypto'
import type { Db } from './db.ts'
import { RULES, clean, figure, type Band, type Figure, type Summary, type Trace } from './figure.ts'
import { company, companyAt } from './companies.ts'
import { places } from './places.ts'
import { splitByDay } from './stats.ts'
import { DAY, HOUR, addDays, dayKey, dayStart, parseDay } from './time.ts'

const YEAR = 365
/** Whose owner agreed to being counted, for a table of meters called m. */
export const AGREED = `(select given from consents c where c.user_id = m.user_id and c.kind = 'area' order by c.id desc limit 1)`

/**
 * The day up to which figures are made, itself left out: the start of this week. They move on once a week,
 * so that nobody can read from one day to the next what happened in a home.
 */
export function figuresUpTo(now: Date): Date {
  const today = dayStart(now)
  return addDays(today, -((new Date(today.getTime() + 12 * HOUR).getUTCDay() + 6) % 7))
}

/**
 * Sums up every finished day of a meter into hours, for the homes whose owners agreed to being counted. A minute with neither a reading nor an outage is unknown.
 * A day is closed once the meter's own records reach its end, so a meter that is unplugged for good
 * never turns into an outage, and a long outage is counted when the light is back.
 */
export async function closeDays(db: Db, now: Date): Promise<number> {
  const today = dayStart(now)
  await db.query(`delete from meter_days d using meters m where m.device = d.device and not coalesce(${AGREED}, false)`)
  const due = await db.query<{ device: string; covered_to: Date; closed_to: string | null; first: Date | null }>(
    `select m.device, m.covered_to, m.closed_to::text, (select min(minute) from readings r where r.device = m.device) as first
     from meters m where ${AGREED} and m.covered_to is not null and (m.closed_to is null or m.closed_to < $1::date - 1)`, [dayKey(today)])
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

/**
 * The figures that can stand side by side. Whoever takes one from another must not be left with a few homes:
 * an area less its estates, a state less its local governments, a company less the places it serves.
 * Where that would happen, the smallest part is held back; or the whole, when all but those few stand in one part of it
 * and nothing larger has more to show.
 */
export function publish(meters: { place: string; summary: Summary }[]): Map<string, Figure> {
  const groups = tally(meters)
  const made = new Map<string, Figure>()
  for (const [id, list] of groups) { const f = figure(list); if (f) made.set(id, f) }
  const size = (id: string) => groups.get(id)!.length
  const few = (n: number) => n > 0 && n < RULES.fewest
  const settle = (whole: string, partsOf: (whole: string) => string[], alone = false) => {
    for (let parts = partsOf(whole); parts.length && few(size(whole) - parts.reduce((n, id) => n + size(id), 0)); parts = partsOf(whole)) {
      if (alone && parts.length === 1) { made.delete(whole); return }
      made.delete(parts.reduce((a, b) => (size(b) < size(a) ? b : a)))
    }
  }

  const isPlace = (id: string) => !id.startsWith('company:')
  const inside = new Map<string, string[]>()
  const ids = [...groups.keys()].filter(isPlace)
  for (const id of ids) if (id) { const over = places().above(id)[0]; inside.set(over, [...(inside.get(over) ?? []), id]) }
  // The largest places with a figure inside another.
  const partsOf = (id: string): string[] => (inside.get(id) ?? []).flatMap((part) => (made.has(part) ? [part] : partsOf(part)))
  for (const [id] of ids.map((id) => [id, id ? places().above(id).length : 0] as const).sort((a, b) => b[1] - a[1])) {
    if (made.has(id)) settle(id, partsOf, !id || places().above(id).every((over) => !made.has(over) || partsOf(over).length === 1))
  }

  // Companies cut across places. One whose homes are all in places with a figure, but for a few, is held back.
  const at = Map.groupBy(meters, (m) => m.place)
  const serving = new Map<string, Set<string | null>>()
  for (const place of at.keys()) for (const id of [place, ...places().above(place)]) serving.set(id, (serving.get(id) ?? new Set()).add(companyAt(place)))
  const parentOf = (id: string) => { const over = company(id)?.parent; return over ? `company:${over}` : null }
  const served = (c: string, place: string) => { const own = companyAt(place); return own !== null && (`company:${own}` === c || parentOf(own) === c) }
  for (const c of [...made.keys()].filter((id) => !isPlace(id))) {
    const whole = (id: string) => made.has(id) && [...serving.get(id)!].every((s) => s !== null && (`company:${s}` === c || parentOf(s) === c))
    let rest = 0
    for (const [place, homes] of at) if (served(c, place) && ![place, ...places().above(place)].some(whole)) rest += homes.length
    if (few(rest)) made.delete(c)
  }
  const companiesMade = () => [...made.keys()].filter((id) => !isPlace(id))
  for (const c of companiesMade()) if (made.has(c)) settle(c, () => companiesMade().filter((id) => parentOf(id.slice(8)) === c))
  const states = new Map<string, Set<string>>()
  for (const place of at.keys()) {
    const own = companyAt(place)
    for (const c of own ? [`company:${own}`, parentOf(own)] : []) if (c) states.set(c, (states.get(c) ?? new Set()).add(place.split('/')[0]))
  }
  for (const wide of ['', ...places().children('').map((s) => s.id)]) {
    if (!made.has(wide)) continue
    const all = new Set(companiesMade().filter((c) => !wide || (states.get(c)!.size === 1 && states.get(c)!.has(wide))))
    settle(wide, () => [...all].filter((c) => made.has(c) && !(all.has(parentOf(c.slice(8)) ?? '') && made.has(parentOf(c.slice(8))!))))
  }
  return made
}

/** The hours since `start` in which nearly every meter in the country was dark. */
async function nationalBlackouts(db: Db, start: Date, end: Date): Promise<number[]> {
  const rows = await db.query<{ day: string; hour: number }>(
    `select day::text, hour::int - 1 as hour from meter_days join meters m using (device), unnest(lit, known) with ordinality as h(lit, known, hour)
     where ${AGREED} and day >= $1 and day < $2 and h.known >= 30 group by day, hour
     having count(*) >= 50 and count(distinct split_part(m.place, '/', 1)) >= ${RULES.blackoutStates} and count(*) filter (where h.lit * 2 < h.known) >= $3::float8 * count(*)`, [dayKey(start), dayKey(end), RULES.blackout])
  return rows.map((r) => Math.round((parseDay(r.day)!.getTime() - start.getTime()) / DAY) * 24 + r.hour).sort((a, b) => a - b)
}

/** Works out the public figures of every place afresh, from the homes whose owners agreed to it. Null when nothing changed since the last time. */
export async function makeFigures(db: Db, now: Date): Promise<number | null> {
  const end = figuresUpTo(now)
  const start = addDays(end, -YEAR)
  const homes = await db.query<{ device: string; place: string; band: Band | null; placed_at: Date; closed: string }>(
    `select device, place, band, placed_at, least(closed_to, $2::date)::text as closed from meters m
     where ${AGREED}
       and exists (select 1 from meter_days d where d.device = m.device and d.day >= $1) order by device`, [dayKey(start), dayKey(end)])
  const stamp = `figures ${createHash('sha256').update(JSON.stringify([end, RULES, homes])).digest('hex')}`
  if ((await db.query('select 1 from jobs where name = $1', [stamp])).length) return null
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
  const made = [...publish(counted)]
  await db.tx(async (query) => {
    for (const [id, f] of made) {
      await query('insert into figures (id, figure, made_at) values ($1, $2, $3) on conflict (id) do update set figure = excluded.figure, made_at = excluded.made_at', [id, JSON.stringify(f), now])
    }
    await query('delete from figures where not id = any($1)', [made.map(([id]) => id)])
    await query(`delete from jobs where name like 'figures %'`)
    await query('insert into jobs (name, ran_at) values ($1, $2) on conflict (name) do nothing', [stamp, now])
  })
  return made.length
}

/** How long things are kept: docs/running.md and the privacy page say the same. */
export const KEEP = { readings: 400 * DAY, attempts: DAY, reports: DAY, alerts: 400 * DAY }

export async function tidyUp(db: Db, now: Date): Promise<void> {
  const before = (ms: number) => [new Date(now.getTime() - ms)]
  await db.query('delete from readings where minute < $1', before(KEEP.readings))
  await db.query('delete from outages where ended_at < $1', before(KEEP.readings))
  await db.query('delete from meter_days where day < $1::date', [dayKey(new Date(now.getTime() - KEEP.readings))])
  await db.query('delete from alerts where at < $1', before(KEEP.alerts))
  await db.query('delete from attempts where at < $1', before(KEEP.attempts))
  await db.query('delete from reports where at < $1', before(KEEP.reports))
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
