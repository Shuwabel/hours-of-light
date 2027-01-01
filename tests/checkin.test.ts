import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { checkIn, noticeSilence, parseCheckIn, type CheckIn, type MinuteRecord } from '../lib/checkin.ts'
import type { Db } from '../lib/db.ts'
import { plug, withHome } from './helpers.ts'

let db: Db
before(async () => { db = await withHome() })
after(() => db.close())
beforeEach(async () => {
  await db.query('truncate readings, outages, alerts, watch')
  await db.query(`delete from users where email <> 'm@example.com'`)
  await db.query('update meters set seen_at = null, booted_at = null, covered_to = null, volts_alert = null')
})

const T0 = Date.parse('2026-12-01T12:00:00Z') / 1000
const at = (minutes: number) => new Date((T0 + minutes * 60) * 1000)
const rec = (minute: number): MinuteRecord => [T0 + minute * 60, 5, 220, 218, 222, 1.4, 310]

/** A check-in at `now` minutes with records for the given minutes. */
function beat(now: number, from: number, minutes: number[], more: Partial<CheckIn> = {}): CheckIn {
  return {
    device: 'm', now: T0 + now * 60, uptime: 86_400, live: { volts: 220, amps: 1.4, watts: 300 },
    from: T0 + from * 60, to: T0 + Math.floor(now) * 60, records: minutes.map(rec), ...more,
  }
}
const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i)
const outages = () => db.query<{ started_at: Date; ended_at: Date | null; confirmed: boolean }>('select * from outages order by started_at')

/** Checks for silence every half minute, as the running app does. */
async function watch(from: number, to: number) {
  const alerts = []
  for (let m = from; m <= to; m += 0.5) alerts.push(...(await noticeSilence(db, at(m))))
  return alerts
}
const send = async (c: CheckIn) => {
  const r = await checkIn(db, c, new Date(c.now * 1000))
  assert.ok(r.ok)
  return r
}

test('a long outage is noticed and gets exact times when the light returns', async () => {
  await send(beat(0, 0, []))
  await send(beat(10, 0, range(0, 10)))
  const out = await watch(10, 40)
  assert.deepEqual(out.map((a) => a.alert.kind), ['out'])
  assert.equal((await outages())[0].confirmed, false)

  // Starts up at minute 40.5, checks in 30 seconds later.
  const back = await send(beat(41, 10, [], { uptime: 30 }))
  assert.deepEqual(back.alerts.map((a) => a.title), ['Light is back'])
  const [only, ...rest] = await outages()
  assert.equal(rest.length, 0)
  assert.deepEqual([only.started_at, only.ended_at, only.confirmed], [at(10), at(40.5), true])

  await send(beat(42, 41, [41]))
  assert.equal((await outages()).length, 1)
})

test('the alarm comes within half a minute, and a one-minute outage is not taken for an internet drop', async () => {
  const s = (seconds: number) => 10 + seconds / 60
  await send(beat(10, 0, range(0, 10)))
  await noticeSilence(db, at(10))
  let out: number | undefined
  for (let t = 5; t <= 50; t += 5) if ((await noticeSilence(db, at(s(t)))).length) out ??= t
  assert.equal(out, 30)
  const back = await send({ ...beat(s(65), 10, []), uptime: 5 })
  assert.deepEqual(back.alerts.map((a) => [a.title, a.body]), [['Light is back', 'Out for 1 min, since 13:10']])
  await send(beat(12, 11, []))
  assert.deepEqual((await outages()).map((o) => [o.started_at, o.ended_at]), [[at(10), at(s(60))]])
})

test('a few lost heartbeats do not raise an alarm', async () => {
  await send(beat(10, 0, range(0, 10)))
  await noticeSilence(db, at(10))
  for (let t = 5; t <= 25; t += 5) assert.equal((await noticeSilence(db, at(10 + t / 60))).length, 0)
  const back = await send(beat(10 + 26 / 60, 10, []))
  assert.equal(back.alerts.length, 0)
  assert.equal((await outages()).length, 0)
})

test('a lost internet connection is not counted as an outage', async () => {
  await send(beat(10, 0, range(0, 10)))
  assert.equal((await watch(10, 60)).length, 1)
  const back = await send(beat(60, 10, range(10, 60)))
  assert.deepEqual(back.alerts.map((a) => a.kind), ['offline'])
  assert.equal((await outages()).length, 0)
  assert.equal((await db.query('select 1 from readings')).length, 60)
})

test('an outage that happened while the internet was down is found afterwards', async () => {
  await send(beat(10, 0, range(0, 10)))
  await watch(10, 60)
  const back = await send(beat(60, 10, [...range(10, 20), ...range(35, 60)], { uptime: 25 * 60 }))
  assert.deepEqual(back.alerts.map((a) => a.title), ['Light is on'])
  assert.deepEqual((await outages()).map((o) => [o.started_at, o.ended_at]), [[at(20), at(35)]])
})

test('readings that arrive in several parts keep the outage whole', async () => {
  await send(beat(0, 0, []))
  await watch(0, 200)
  await send(beat(200, 0, range(0, 50), { to: T0 + 50 * 60 }))
  assert.equal((await outages()).length, 1, 'still open until everything has arrived')
  await send(beat(200, 50, range(120, 200)))
  assert.deepEqual((await outages()).map((o) => [o.started_at, o.ended_at]), [[at(50), at(120)]])
})

test('a check-in that skips minutes is refused, unless the meter no longer has them', async () => {
  await send(beat(10, 0, range(0, 10)))
  const skipped = beat(30, 20, range(20, 30))
  assert.deepEqual(await checkIn(db, skipped, at(30)), { ok: false, next: T0 + 600 })
  await send({ ...skipped, lost: true })
  assert.equal((await outages()).length, 0, 'unknown time is not an outage')
})

test('sending the same check-in twice changes nothing', async () => {
  const first = beat(10, 0, range(0, 10))
  await send(first)
  assert.ok((await checkIn(db, first, new Date((first.now + 3) * 1000))).ok)
  assert.equal((await db.query('select 1 from readings')).length, 10)
  assert.equal((await outages()).length, 0)
})

test('a server that was switched off does not report an outage', async () => {
  await send(beat(10, 0, range(0, 10)))
  await noticeSilence(db, at(10))
  // The first look after a break only starts the clock: the meter gets time to report.
  assert.equal((await noticeSilence(db, at(500))).length, 0)
  assert.equal((await noticeSilence(db, at(500 + 20 / 60))).length, 0)
  assert.equal((await watch(500.5, 505)).length, 1, 'but real silence after that still counts')
})

test('voltage alerts once, not on every reading around the limit', async () => {
  const kinds = []
  for (const [i, volts] of [220, 195, 201, 198, 210, 190, 262].entries()) {
    const r = await send(beat(i, Math.max(0, i - 1), i ? [i - 1] : [], { live: { volts, amps: 1, watts: 200 } }))
    kinds.push(...r.alerts.map((a) => a.title))
  }
  assert.deepEqual(kinds, ['Low voltage', 'High voltage'])
})

test('malformed check-ins are refused', () => {
  const good = beat(10, 0, range(0, 10))
  assert.equal(typeof parseCheckIn(good, at(10)), 'object')
  for (const bad of [
    null, 'x', { ...good, device: '../x' }, { ...good, now: good.now - 4000 }, { ...good, uptime: -1 },
    { ...good, live: { volts: 'a', amps: 1, watts: 1 } }, { ...good, from: good.from + 1 },
    { ...good, records: [rec(3), rec(3)] }, { ...good, records: [rec(10)] },
    { ...good, records: [[rec(1)[0], NaN, 1, 1, 1, 1, 1]] }, { ...good, to: good.to + 600 },
  ]) assert.equal(typeof parseCheckIn(bad, at(10)), 'string')
})

test('of many meters only the silent ones are noticed, each once', async () => {
  for (const name of ['n', 'o', 'p']) await plug(db, name)
  for (const device of ['m', 'n', 'o']) await send({ ...beat(10, 0, range(0, 10)), device })
  await noticeSilence(db, at(10))
  for (let s = 5; s <= 25; s += 5) assert.equal((await noticeSilence(db, at(10 + s / 60))).length, 0)
  await send({ ...beat(10 + 25 / 60, 10, []), device: 'n' })
  const found = await noticeSilence(db, at(10 + 30 / 60))
  assert.deepEqual(found.map((f) => f.device).sort(), ['m', 'o'], 'n has just reported, p never has')
  assert.equal((await noticeSilence(db, at(10 + 35 / 60))).length, 0)
  assert.equal((await db.query(`select 1 from alerts where kind = 'out'`)).length, 2)
})

test('a meter the app does not know is refused', async () => {
  await assert.rejects(checkIn(db, { ...beat(10, 0, []), device: 'stranger' }, at(10)), /unknown meter/)
})

test('readings older than any meter keeps them are not taken, and a meter that was away for longer goes on from there', async () => {
  const old = beat(0, -61 * 1440, [])
  assert.match(String(parseCheckIn(old, at(0))), /^from/)
  await send(beat(0, 0, []))
  const later = 70 * 1440
  const held = await checkIn(db, beat(later, later - 10, range(later - 10, later)), at(later))
  assert.ok(!held.ok && held.next === T0 + 10 * 1440 * 60)
  assert.equal(typeof parseCheckIn(beat(later, 10 * 1440, []), at(later)), 'object')
})

test('messages without a new minute cannot pour in', async () => {
  await send(beat(10, 0, range(0, 10)))
  const again = await checkIn(db, beat(10, 10, []), new Date(at(10).getTime() + 1000))
  assert.ok(!again.ok && again.soon)
  assert.ok((await checkIn(db, beat(10, 10, []), new Date(at(10).getTime() + 10_000))).ok)
})
