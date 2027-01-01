import assert from 'node:assert/strict'
import { test } from 'node:test'
import { caseOf, dueFor, letter } from '../lib/complaint.ts'
import type { Day, Outage } from '../lib/stats.ts'
import { DAY, addDays } from '../lib/time.ts'

const first = new Date('2026-11-30T23:00:00Z')
/** Days with so many hours of light; null is a day about which nothing is known. */
const made = (hours: (number | null)[]) => hours.map((h, i): Day => ({
  key: String(i), start: addDays(first, i), light: (h ?? 0) * 60, on: h ? [[0, h * 60]] : [], out: h === null ? [] : [[h * 60, 1440]], energyWh: 0, voltsMin: null, voltsMax: null }))
const outage = (day: number, hours: number | null): Outage => {
  const at = new Date(first.getTime() + day * DAY)
  return { started_at: at, ended_at: hours === null ? null : new Date(at.getTime() + hours * 3_600_000), confirmed: true }
}

test('the record of a home: average, days under the promise, and the longest run of them', () => {
  const c = caseOf(made([22, 19, 18, null, 10, 10, 10, 21]), [outage(1, 5), outage(2, 0.05), outage(4, 14)], 'A')!
  assert.equal(c.days, 7, 'a day without readings is left out')
  assert.ok(Math.abs(c.average - 110 / 7) < 0.001)
  assert.deepEqual([c.under, c.run], [5, 3], 'and it breaks a run')
  assert.deepEqual([c.outages, c.longest!.ms], [2, 14 * 3_600_000], 'three minutes are no outage')
  assert.equal(c.kept, false)
  assert.equal(caseOf(made([10, 10, 10]), [], 'A'), null, 'three days prove nothing')
  assert.equal(caseOf(made(Array(10).fill(21)), [], 'A')!.kept, true)
})

test('the letter claims only what the orders say for that band and that average', () => {
  const of = (hours: number, band: 'A' | 'C', days = 10) => caseOf(made(Array(days).fill(hours)), [], band)!
  assert.equal(dueFor(of(19, 'A')).length, 2)
  assert.match(dueFor(of(19, 'A'))[1], /between 18 and 20 hours/)
  assert.match(dueFor(of(15, 'A'))[1], /under 18 hours/)
  assert.deepEqual(dueFor(of(9, 'C')).length, 1)
  assert.doesNotMatch(dueFor(of(9, 'C'))[0], /7 days/)
  const text = letter(of(9, 'C'), 'Gwarinpa', 'Abuja Electricity Distribution Plc', false)
  assert.match(text, /promised at least 12 hours/)
  assert.match(text, /9\.0 hours of light a day on average/)
  assert.doesNotMatch(text, /EXAMPLE/)
  assert.match(letter(of(9, 'C'), 'Gwarinpa', 'x', true), /^EXAMPLE WITH GENERATED HOURS/)
})
