import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RULES, agreement, bandOf, clean, figure, linesOf, margin, overLines, ownHours, type Band, type Trace } from '../lib/figure.ts'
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
  assert.equal(f.cuts, 7, 'outages a week')
  assert.deepEqual(f.bands.map((b) => [b.band, b.meters, b.light]), [['A', 12, 18]])
  assert.equal(bandOf(f.light), 'B')
  assert.ok(f.profile[3] === 100 && f.profile[14] < 5)
})

test('fewer than five meters give no figure at all', () => {
  assert.equal(of(street(4, daily(12, 6))), null)
  assert.ok(of(street(5, daily(12, 6))))
})

test('one home cannot be read from a figure', () => {
  const some = of([...street(6, daily(12, 6)), ...street(3, daily(2, 12), 'D', 'd')])!
  assert.equal(some.spread, null, 'no spread from few homes: its ends would be single homes')
  assert.deepEqual(some.bands, [], 'Band A would give away the three others by subtraction')
  const more = of([...street(6, daily(12, 6)), ...street(5, daily(2, 12), 'D', 'd')])!
  assert.deepEqual(more.bands.map((b) => b.band), ['A', 'D'])
  const whole = [some.light, some.cuts, some.longest, some.low, ...some.profile]
  assert.ok(whole.every(Number.isInteger), 'rounded')
})

test('a tripped switch or an empty prepaid meter does not count against the line', () => {
  const unlucky = home('unlucky', [...daily(12, 6), [at(20, 20), at(24, 9)]].sort((a, b) => a[0] - b[0]).filter(([a]) => a < at(20, 20) || a === at(20, 20) || a > at(24, 9)) as Span[])
  const { meters } = clean([...street(7, daily(12, 6)), unlucky])
  const mine = meters.find((m) => m.meter === 'unlucky')!
  assert.ok(Math.abs(mine.light - 18) < 0.3, `${mine.light}`)
  // The same home on its own would look worse.
  assert.ok(clean([unlucky]).meters[0].light < 17.7)
})

test('a generator during an outage does not count as light of the area', () => {
  const noisy = home('generator', daily(12, 6).filter((_, d) => d % 4))
  const line = [...street(7, daily(12, 6)), noisy]
  assert.ok(ownHours(line).get(noisy)!.length > 100)
  assert.ok(Math.abs(clean(line).meters.find((m) => m.meter === 'generator')!.light - 18) < 0.3)
  // With too few neighbours to ask, nothing is struck out.
  assert.equal(ownHours([...street(2, daily(12, 6)), noisy]).size, 0)
})

test('a meter that is mostly at odds with its line is left out', () => {
  const odd = home('odd', daily(12, 6).map(([a, b], d): Span => (d % 5 < 3 ? [a, b + 400] : [a, b])))
  const { left } = clean([...street(8, daily(12, 6)), odd])
  assert.ok(left.length === 0 || left[0].why === 'odd')
  const worse = clean([...street(8, daily(12, 6)), home('worse', daily(12, 11.9))])
  assert.ok(worse.left.some((l) => l.meter === 'worse' && l.why === 'odd') || worse.meters.find((m) => m.meter === 'worse')!.line !== worse.meters[0].line)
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
  // Three that are never dark are a good line, not three inverters.
  assert.equal(clean([...street(8, daily(12, 6)), ...street(3, [], 'A', 'good')]).left.length, 0)
  // Where nobody has outages, nothing is wrong with a meter that has none.
  assert.equal(clean(street(8, [])).left.length, 0)
})

test('time without internet is unknown, not dark', () => {
  const offline: Span[] = Array.from({ length: 20 }, (_, d) => [at(d * 3, 6), at(d * 3, 20)])
  const clear = Array.from({ length: 6 }, (_, i) => home(`h${i}`, daily(1, 3), 'A', offline))
  assert.equal(of(clear)!.light, 21)
  assert.ok(clean(clear).meters.every((m) => m.days === 70), 'days that are mostly unknown are left out')
})

test('a meter counts only after two weeks of known days', () => {
  const young = home('young', daily(12, 6), 'A', [[0, at(DAYS - 13, 0)]])
  const ready = home('ready', daily(12, 6), 'A', [[0, at(DAYS - 14, 0)]])
  const { meters, left } = clean([...street(6, daily(12, 6)), young, ready])
  assert.deepEqual(left, [{ meter: 'young', why: 'new' }])
  assert.ok(meters.some((m) => m.meter === 'ready'))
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
  // Five honest lines of six homes, and three inventions that would like the area to look perfect.
  const honest = Array.from({ length: 5 }, (_, l) => street(6, daily(6 + l * 2, 12, l * 9), 'A', `l${l}-`)).flat()
  const liars = Array.from({ length: 3 }, (_, i) => home(`x${i}`, Array.from({ length: 20 }, (_, d): Span => [at(d * 4 + i, 3 + i), at(d * 4 + i, 4 + i)])))
  const [without, withThem] = [of(honest)!, of([...honest, ...liars])!]
  assert.equal(without.light, 12)
  assert.ok(withThem.light - without.light <= 2, `${withThem.light}`)
})

test('it is the number of lines that makes a figure sure, not the number of homes', () => {
  const lines = (n: number, each: number) => clean(Array.from({ length: n }, (_, i) => street(each, daily(i * 1.8, 6, i * 11), 'A', `l${i}-`)).flat()).meters
  const one = figure(lines(1, 60))!
  assert.deepEqual([one.sure, one.margin, one.lines], ['low', null, 1])
  const two = lines(2, 30)
  assert.ok(margin(two)! > 10, 'two lines say little about a third')
  assert.equal(figure(two)!.sure, 'low')
  assert.equal(figure(lines(5, 4))!.sure, 'fair')
  assert.equal(figure(lines(10, 3))!.sure, 'good')
  assert.ok(margin(lines(10, 3))! >= 1, 'lines that happen to agree do not make it certain')
})

test('a promise is called kept or broken only when the margin leaves no doubt', () => {
  const area = (hours: number) => figure(clean(Array.from({ length: 10 }, (_, i) => street(3, daily((i * 5) % 12, hours, i * 11), 'B', `l${i}-`)).flat()).meters)!.bands[0].verdict
  assert.equal(area(4), 'kept', '20 hours, promised 16')
  assert.equal(area(8), 'close', '16 hours, promised 16')
  assert.equal(area(12), 'short')
})

test('the average over lines leaves out the ends when there are many', () => {
  const line = (value: number, weight = 1) => ({ value, weight })
  assert.equal(overLines([line(0), ...Array.from({ length: 8 }, () => line(10)), line(24)]), 10)
  assert.equal(overLines([line(6), line(12)]), 9)
  assert.equal(overLines([line(6), line(12, 1 / 3)]), 7.5, 'a line with a single meter counts for a third')
})

test('bands follow their promises', () => {
  assert.deepEqual([24, 20, 19.9, 12, 7.5, 4, 3.9].map(bandOf), ['A', 'A', 'B', 'C', 'E', 'E', null])
  assert.ok(RULES.fewest >= 5)
})
