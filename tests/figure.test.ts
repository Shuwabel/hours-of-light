import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RULES, agreement, bandOf, clean, figure, linesOf, margin, middleMean, type Band, type Trace } from '../lib/figure.ts'
import { traceOf } from '../lib/trace.ts'
import type { Span } from '../lib/stats.ts'

const DAYS = 90
const at = (day: number, hour: number) => day * 1440 + hour * 60
/** The same outage every day, a little moved so that no two days are alike. */
const daily = (from: number, hours: number, shift = 0): Span[] =>
  Array.from({ length: DAYS }, (_, d) => [at(d, from) + ((d * 7 + shift) % 50), at(d, from + hours) + ((d * 7 + shift) % 50)])
const home = (name: string, out: Span[], band: Band | null = 'A', unknown: Span[] = []) => traceOf(name, band, DAYS, out, unknown)
const street = (n: number, out: Span[], band: Band | null = 'A', name = 'h') => Array.from({ length: n }, (_, i) => home(`${name}${i}`, out, band))
const of = (traces: Trace[]) => figure(clean(traces).meters)

test('a trace counts minutes, outages and the longest one', () => {
  const t = traceOf('m', null, 2, [[30, 150], [1400, 1500]], [[600, 630]])
  assert.deepEqual([...t.lit.slice(0, 4)], [30, 0, 30, 60])
  assert.equal(t.known[10], 30)
  assert.equal(t.lit[10], 30)
  assert.deepEqual([...t.cuts], [2, 0], 'an outage over midnight began once')
  assert.deepEqual([...t.longest], [120, 60])
})

test('six hours dark a day is eighteen hours of light', () => {
  const f = of(street(12, daily(12, 6)))!
  assert.equal(f.light, 18)
  assert.equal(f.longest, 360)
  assert.equal(f.cuts, 1)
  assert.deepEqual(f.bands, [{ band: 'A', meters: 12, light: 18, kept: 0 }])
  assert.equal(bandOf(f.light), 'B')
  assert.ok(f.profile[3] === 100 && f.profile[14] < 5)
})

test('fewer than five meters give no figure at all', () => {
  assert.equal(of(street(4, daily(12, 6))), null)
  assert.ok(of(street(5, daily(12, 6))))
})

test('one home cannot be read from a figure: no spread below ten meters, no band below five', () => {
  const f = of([...street(6, daily(12, 6)), ...street(3, daily(2, 12), 'D', 'd')])!
  assert.equal(f.spread, null)
  assert.deepEqual(f.bands.map((b) => b.band), ['A'])
  for (const n of [f.light, f.cuts]) assert.equal(n * 2, Math.round(n * 2), 'rounded to the half')
})

test('a tripped switch or an empty prepaid meter does not count against the line', () => {
  const unlucky = home('unlucky', [...daily(12, 6), [at(20, 20), at(24, 9)]].sort((a, b) => a[0] - b[0]).filter(([a]) => a < at(20, 20) || a === at(20, 20) || a > at(24, 9)) as Span[])
  const { meters } = clean([...street(7, daily(12, 6)), unlucky])
  const mine = meters.find((m) => m.meter === 'unlucky')!
  assert.ok(Math.abs(mine.light - 18) < 0.3, `${mine.light}`)
  // The same home on its own would look worse.
  assert.ok(clean([unlucky]).meters[0].light < 17.7)
})

test('when the whole line is dark it is an outage, not a house fault', () => {
  const long: Span[] = [[at(20, 20), at(24, 9)]]
  const { meters } = clean(street(8, long))
  assert.ok(meters.every((m) => m.light < 23.2))
})

test('a house that is never dark while the street is has a backup, and is left out', () => {
  const { meters, left } = clean([...street(8, daily(12, 6)), home('inverter', [])])
  assert.equal(meters.length, 8)
  assert.deepEqual(left, [{ meter: 'inverter', why: 'backup' }])
  // Where nobody has outages, nothing is wrong with a meter that has none.
  assert.equal(clean(street(8, [])).left.length, 0)
})

test('time without internet is unknown, not dark', () => {
  const offline: Span[] = Array.from({ length: 20 }, (_, d) => [at(d * 3, 6), at(d * 3, 20)])
  const clear = Array.from({ length: 6 }, (_, i) => home(`h${i}`, daily(1, 3), 'A', offline))
  assert.equal(of(clear)!.light, 21)
  assert.ok(clean(clear).meters.every((m) => m.days === 70), 'days that are mostly unknown are left out')
})

test('a meter counts only after a week of whole days', () => {
  const young = home('young', daily(12, 6), 'A', [[0, at(DAYS - 6, 0)]])
  const week = home('week', daily(12, 6), 'A', [[0, at(DAYS - 7, 0)]])
  const { meters, left } = clean([...street(6, daily(12, 6)), young, week])
  assert.deepEqual(left, [{ meter: 'young', why: 'new' }])
  assert.ok(meters.some((m) => m.meter === 'week'))
})

test('homes that lose light together are put on one line', () => {
  const [a, b] = [daily(12, 6), daily(0, 9, 13)]
  const lines = linesOf([...street(5, a, 'A', 'a'), ...street(4, b, 'D', 'b')])
  assert.deepEqual(lines.map((l) => l.length).sort(), [4, 5])
  assert.ok(lines.every((l) => new Set(l.map((t) => t.meter[0])).size === 1))
})

test('agreement is 1 for the same outages and near 0 for unrelated ones', () => {
  const pack = (t: Trace) => {
    const lit = new Uint32Array(Math.ceil(t.lit.length / 32)), known = new Uint32Array(lit.length).fill(-1)
    t.lit.forEach((m, h) => { if (m >= 30) lit[h >> 5] |= 1 << (h & 31) })
    return { lit, known }
  }
  let seed = 1
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const noise = () => home('n', Array.from({ length: DAYS }, (_, d): Span => { const h = random() * 16; return [at(d, h), at(d, h + 7)] }))
  const one = pack(noise())
  assert.equal(agreement(one, one), 1)
  assert.ok(Math.abs(agreement(one, pack(noise()))) < 0.35)
})

test('a few made-up meters hardly move the figure', () => {
  const honest = Array.from({ length: 30 }, (_, i) => home(`h${i}`, daily(12, 12, i % 3)))
  const liars = Array.from({ length: 3 }, (_, i) => home(`x${i}`, [[at(i, 2), at(i, 3)]]))
  assert.equal(of([...honest, ...liars])!.light, of(honest)!.light)
})

test('many meters on one line do not make an area figure sure, several lines do', () => {
  const oneEach = [daily(12, 6), daily(0, 9, 3), daily(6, 2, 9), daily(15, 4, 21)]
  const two = clean([...street(20, oneEach[0], 'A', 'a'), ...street(20, oneEach[1], 'B', 'b')]).meters
  assert.ok(margin(two) > 5, 'two lines that differ say little about a third')
  const alike = clean(oneEach.flatMap((_, i) => street(10, daily(6 + i * 3, 6, i * 11), 'A', `l${i}-`))).meters
  assert.ok(margin(alike) < 0.5)
  assert.equal(figure(alike)!.sure, 'good')
  assert.notEqual(figure(two)!.sure, 'good')
})

test('the average leaves out the ends, and bands follow their promises', () => {
  assert.equal(middleMean([0, 10, 10, 10, 10, 10, 10, 10, 10, 24]), 10)
  assert.deepEqual([24, 20, 19.9, 12, 7.5, 4, 3.9].map(bandOf), ['A', 'A', 'B', 'C', 'E', 'E', null])
  assert.ok(RULES.fewest >= 5)
})
