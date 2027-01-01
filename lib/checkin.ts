import type { Db, Query } from './db.ts'
import { DAY, MINUTE, clock, span } from './time.ts'

/** A meter silent for this long is taken to be without power. It checks in every 10 seconds. */
export const SILENT_AFTER = 25_000
/** A restart after a shorter break is the meter's own doing, such as an update. */
const SHORTEST_RESTART = 15_000

/**
 * Notes that the check for silence is running, and gives the time since when it has run without a pause.
 * `at` is SQL: a parameter here, now() in the database's own scheduler.
 */
export const watchSql = (at: string) => `
  insert into watch as w (id, ticked_at, resumed_at) values (1, ${at}, ${at})
  on conflict (id) do update set
    resumed_at = case when ${at} - w.ticked_at > interval '30 seconds' then ${at} else w.resumed_at end,
    ticked_at = ${at}
  returning resumed_at`

/** Shorter holes in the minute records are recording gaps, not outages. */
const SHORTEST_OUTAGE = 2 * MINUTE
const VOLTS_QUIET = 30 * MINUTE
const MAX_RECORDS = 200
/** Readings from before this are not taken: no meter keeps them for longer, and a false one must not fill the database. */
const OLDEST = 60 * DAY
/** Messages that bring no new minute may not follow each other faster than this. */
const SHORTEST_PAUSE = 2_000

/** [minute (unix s), energy Wh, volts avg, volts min, volts max, amps avg, watts max] */
export type MinuteRecord = [number, number, number, number, number, number, number]

/** What the meter sends every 10 seconds. The format is described in docs/meter-format.md. */
export interface CheckIn {
  device: string
  now: number
  uptime: number
  live: { volts: number; amps: number; watts: number }
  from: number
  to: number
  records: MinuteRecord[]
  lost?: boolean
}

export interface Alert {
  kind: 'out' | 'back' | 'offline' | 'volts'
  title: string
  body: string
}

export type CheckInResult = { ok: true; next: number; alerts: Alert[] } | { ok: false; next: number; /** It came too soon after the last one. */ soon?: boolean }

const isNumber = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max

/** Returns the check-in, or the reason it is refused. */
export function parseCheckIn(input: unknown, now: Date): CheckIn | string {
  const c = input as CheckIn
  if (!c || typeof c !== 'object') return 'not an object'
  if (typeof c.device !== 'string' || !/^[\w-]{1,64}$/.test(c.device)) return 'device'
  const s = now.getTime() / 1000
  if (!isNumber(c.now, s - 300, s + 300)) return 'now: the clock is more than 5 minutes off'
  if (!isNumber(c.uptime, 0, 1e9)) return 'uptime'
  const l = c.live
  if (!l || !isNumber(l.volts, 0, 500) || !isNumber(l.amps, 0, 500) || !isNumber(l.watts, -1e5, 1e5)) return 'live'
  if (!isNumber(c.from, s - OLDEST / 1000 - 3600, s + 60) || c.from % 60) return 'from: at most 60 days back'
  if (!isNumber(c.to, c.from, s + 60) || c.to % 60) return 'to'
  if (!Array.isArray(c.records) || c.records.length > MAX_RECORDS) return `records: at most ${MAX_RECORDS}`
  let last = c.from - 60
  for (const r of c.records) {
    if (!Array.isArray(r) || r.length !== 7 || !isNumber(r[0], last + 60, c.to - 60) || r[0] % 60) return 'record time'
    if (!r.slice(1).every((v) => isNumber(v, 0, 1e5))) return 'record value'
    last = r[0]
  }
  return c
}

/** Spans inside [from, to) that have no minute record. */
export function gaps(from: number, to: number, minutes: number[]): [number, number][] {
  const found: [number, number][] = []
  let cursor = from
  for (const m of [...minutes, to]) {
    if (m - cursor >= SHORTEST_OUTAGE) found.push([cursor, m])
    cursor = m + MINUTE
  }
  return found
}

interface MeterRow {
  seen_at: Date | null
  covered_to: Date | null
  volts_alert: 'low' | 'high' | null
  volts_low: number
  volts_high: number
}

async function save(query: Query, device: string, at: Date, alert: Alert) {
  await query('insert into alerts (device, kind, at, title, body) values ($1,$2,$3,$4,$5)', [
    device, alert.kind, at, alert.title, alert.body,
  ])
}

/**
 * Stores one check-in and settles what happened since the last one.
 * The meter keeps minute records while it has power, so a hole in them is an outage,
 * and records that arrive late prove that only the internet was down.
 */
export async function checkIn(db: Db, c: CheckIn, now: Date): Promise<CheckInResult> {
  return db.tx(async (query) => {
    const [meter] = await query<MeterRow>(
      'select seen_at, covered_to, volts_alert, volts_low, volts_high from meters where device = $1 for update', [c.device])
    if (!meter) throw new Error('unknown meter')
    const oldest = Math.ceil((now.getTime() - OLDEST) / MINUTE) * MINUTE
    const known = meter.covered_to ? Math.max(meter.covered_to.getTime(), oldest) : undefined
    if (known !== undefined && c.to * 1000 <= known && meter.seen_at && now.getTime() - meter.seen_at.getTime() < SHORTEST_PAUSE) return { ok: false, next: known / 1000, soon: true }
    if (known !== undefined && c.from * 1000 > known && !c.lost) return { ok: false, next: known / 1000 }

    if (c.records.length) {
      const column = (i: number) => c.records.map((r) => r[i])
      await query(
        `insert into readings (device, minute, energy_wh, volts, volts_min, volts_max, amps, watts_max)
         select $1, to_timestamp(t), e, v, lo, hi, a, w
         from unnest($2::float8[], $3::real[], $4::real[], $5::real[], $6::real[], $7::real[], $8::real[])
           as r(t, e, v, lo, hi, a, w)
         on conflict do nothing`,
        [c.device, ...[0, 1, 2, 3, 4, 5, 6].map(column)],
      )
    }

    const from = Math.max(known ?? 0, c.from * 1000)
    const to = Math.max(from, c.to * 1000)
    const booted = now.getTime() - c.uptime * 1000
    const seen = meter.seen_at?.getTime() ?? Infinity
    const missing = gaps(from, to, c.records.map((r) => r[0] * 1000).filter((m) => m >= from))
      // The last check-in and the start-up time are more exact than whole minutes.
      .map(([start, end]): [number, number] => [
        start === from && seen > start && seen < end ? seen : start,
        Math.abs(booted - end) <= MINUTE ? Math.max(booted, start) : end,
      ])
    // An outage too short to leave a hole in the minutes still shows as a restart since the last check-in.
    if (booted - seen >= SHORTEST_RESTART && !missing.some(([start, end]) => booted > start && booted <= end)) {
      missing.push([seen, booted])
    }

    const [suspect] = await query<{ started_at: Date }>(
      'select started_at from outages where device = $1 and ended_at is null', [c.device])
    const caughtUp = now.getTime() - to < 2 * MINUTE
    if (suspect && (missing.length || caughtUp)) {
      await query('delete from outages where device = $1 and ended_at is null', [c.device])
    }
    for (const [start, end] of missing) {
      await query(
        `insert into outages (device, started_at, ended_at, confirmed) values ($1, $2, $3, true)
         on conflict (device, started_at) do update set ended_at = excluded.ended_at, confirmed = true`,
        [c.device, new Date(start), new Date(end)],
      )
    }

    const alerts: Alert[] = []
    const last = missing.at(-1)
    if (last && now.getTime() - last[1] < 10 * MINUTE) {
      alerts.push({ kind: 'back', title: 'Light is back', body: `Out for ${span(last[1] - last[0])}, since ${clock(new Date(last[0]))}` })
    } else if (last && suspect) {
      alerts.push({ kind: 'back', title: 'Light is on', body: `Out from ${clock(new Date(last[0]))} to ${clock(new Date(last[1]))}` })
    } else if (suspect && caughtUp) {
      alerts.push({ kind: 'offline', title: 'Light stayed on', body: `Only the internet was down, from ${clock(suspect.started_at)}` })
    }

    const was = meter.volts_alert
    const volts = Math.round(c.live.volts)
    // Five volts of slack before an alert clears, so it does not flap around the limit.
    const state =
      volts < meter.volts_low + (was === 'low' ? 5 : 0) ? 'low'
      : volts > meter.volts_high - (was === 'high' ? 5 : 0) ? 'high'
      : null
    if (state && state !== was) {
      const title = state === 'low' ? 'Low voltage' : 'High voltage'
      const recent = await query('select 1 from alerts where device = $1 and title = $2 and at > $3', [
        c.device, title, new Date(now.getTime() - VOLTS_QUIET)])
      if (!recent.length) {
        alerts.push({
          kind: 'volts',
          title,
          body: `${volts} V, limit ${state === 'low' ? meter.volts_low : meter.volts_high} V`,
        })
      }
    }
    for (const alert of alerts) await save(query, c.device, now, alert)

    await query(
      `update meters set seen_at = $2, booted_at = $3, covered_to = $4, volts = $5, amps = $6, watts = $7, volts_alert = $8 where device = $1`,
      [c.device, now, new Date(booted), new Date(to), c.live.volts, c.live.amps, c.live.watts, state],
    )
    return { ok: true, next: to / 1000, alerts }
  })
}

/**
 * Notices the meters that went quiet. Runs every 5 seconds.
 * If this check itself was not running for a while, silence is counted from when it resumed:
 * a server that was off must not report an outage.
 */
export async function noticeSilence(db: Db, now: Date): Promise<{ device: string; alert: Alert }[]> {
  return db.tx(async (query) => {
    const [{ resumed_at: resumed }] = await query<{ resumed_at: Date }>(watchSql('$1::timestamptz'), [now])
    const limit = new Date(now.getTime() - SILENT_AFTER)
    if (resumed >= limit) return []
    // A meter that is checking in right now is passed over: it is not silent.
    const silent = await query<{ device: string; started_at: Date }>(
      `with quiet as (
         select device, seen_at from meters m
         where seen_at < $1 and not exists (select 1 from outages o where o.device = m.device and o.ended_at is null)
         for update skip locked)
       insert into outages (device, started_at) select device, seen_at from quiet
       on conflict do nothing returning device, started_at`, [limit])
    const found = silent.map(({ device, started_at }) => ({ device, alert: { kind: 'out', title: 'Light is out', body: `Since ${clock(started_at)}` } as Alert }))
    for (const { device, alert } of found) await save(query, device, now, alert)
    return found
  })
}
