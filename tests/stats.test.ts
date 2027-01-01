import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import type { Db } from '../lib/db.ts'
import { record, scheduledLight } from '../lib/house.ts'
import { days, firstDay, halfHours, monthStart, nextMonth, status, usualHours, usualOutage, type Day } from '../lib/stats.ts'
import { withHome } from './helpers.ts'
import { addDays, dayKey, parseDay, span } from '../lib/time.ts'

let db: Db
const day = parseDay('2026-12-10')!
const at = (minute: number) => new Date(day.getTime() + minute * 60_000)

before(async () => {
  db = await withHome()
  // Light 22:00 to 02:00 over midnight, out 02:00 to 05:30, light 05:30 to 06:00.
  await db.query(
    `insert into readings select 'm', t, 220, 215, 225, 1, 130, 2 from generate_series($1::timestamptz, $2, '1 minute') t
     where t < $3 or t >= $4`, [at(-120), at(359), at(120), at(330)])
  await db.query(`insert into outages values ('m', $1, $2, true)`, [at(120), at(330)])
})
after(() => db.close())

test('days are cut at midnight in Lagos', async () => {
  const [before, today] = await days(db, 'm', addDays(day, -1), addDays(day, 1), at(360))
  assert.equal(before.light, 120)
  assert.deepEqual(before.on, [[1320, 1440]])
  assert.equal(today.light, 150)
  assert.deepEqual(today.on, [[0, 120], [330, 360]])
  assert.deepEqual(today.out, [[120, 330]])
  assert.equal(today.energyWh, 300)
  assert.deepEqual([today.voltsMin, today.voltsMax], [215, 225])
})

test('half hours without light are empty, not zero', async () => {
  const slots = await halfHours(db, 'm', day)
  assert.deepEqual(slots[0], { watts: 120, low: 215, high: 225 })
  assert.equal(slots[4], null)
  assert.equal(slots[11]!.watts, 120)
})

test('the usual day is the share of days with light, hour by hour, over the minutes that are known', () => {
  const made = (on: [number, number][], out: [number, number][]) => ({ on, out }) as unknown as Day
  const usual = usualHours([made([[0, 90]], [[90, 1440]]), made([[0, 60]], [[60, 1440]]), made([], []), made([[0, 30]], [[30, 1440]])])!
  assert.deepEqual(usual.slice(0, 3), [83, 17, 0])
  assert.equal(usualHours([made([], [])]), null, 'too few days')
  const out = (minutes: number) => ({ started_at: new Date(0), ended_at: minutes ? new Date(minutes * 60_000) : null, confirmed: true })
  assert.equal(usualOutage([10, 50, 30, 20, 400, 0].map(out)), 30 * 60_000, 'one that is not over does not count')
  assert.equal(usualOutage([10, 20].map(out)), null)
})

test('status says since when', async () => {
  await db.query(`update meters set seen_at = $1, booted_at = $2, covered_to = $1, volts = 220, amps = 1, watts = 120`, [at(360), at(330)])
  const on = await status(db, 'm', at(360))
  assert.ok(on.state === 'on' && on.since?.getTime() === at(330).getTime())
  assert.equal((await status(db, 'm', at(370))).state, 'silent')
  assert.equal((await status(db, 'other', at(370))).state, 'none')
})

test('calendar helpers', async () => {
  assert.equal(dayKey((await firstDay(db, 'm'))!), '2026-12-09')
  assert.equal(parseDay('2026-02-30'), null)
  assert.equal(parseDay("1' or 1=1"), null)
  assert.equal(dayKey(monthStart(day)), '2026-12-01')
  assert.equal(dayKey(nextMonth(monthStart(day))), '2027-01-01')
  assert.equal(span(192 * 60_000), '3 h 12 min')
})

test('the made-up house repeats itself exactly', () => {
  const t = 1_798_000_020
  assert.deepEqual(record(t), record(t))
  const lit = Array.from({ length: 30 * 1440 }, (_, i) => scheduledLight(t + i * 60)).filter(Boolean).length / (30 * 1440)
  assert.ok(lit > 0.5 && lit < 0.95, `light ${Math.round(lit * 100)}% of the time`)
})
