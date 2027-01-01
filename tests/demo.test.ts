import assert from 'node:assert/strict'
import { test } from 'node:test'
import { demoSource, lineOf, outageRanges, parseDemo } from '../lib/demo.ts'
import { addDays, dayStart } from '../lib/time.ts'

const now = new Date('2026-12-20T15:30:20Z')
const t = now.getTime()
const home = { place: 'fct/abuja-municipal/gwarinpa', band: 'B' as const }
const line = lineOf(home)
const plain = parseDemo(undefined, now)
const fresh = { ...plain, home }

test('a home has the outages of its line, whenever they are asked for', () => {
  const from = dayStart(now).getTime() - 5 * 86_400_000
  const long = outageRanges(fresh, line, from - 20 * 86_400_000, t).filter(([, b]) => b > from).map(([a, b]) => [Math.max(a, from), b])
  assert.deepEqual(outageRanges(fresh, line, from, t), long)
  assert.ok(long.length > 3)
  assert.equal(lineOf(home).band, 'B')
  assert.equal(lineOf({ place: 'fct/abuja-municipal/gwarinpa', band: 'E' }).band, 'E', 'also for a band that no line there has')
})

test('a visitor can cut the light and restore it', async () => {
  const cut = { ...fresh, light: [[t - 40_000, false]] as [number, boolean][] }
  const out = await demoSource(cut, now).status()
  assert.ok(out.state === 'out' && out.since!.getTime() <= t - 40_000)
  const back = await demoSource({ ...cut, light: [...cut.light, [t - 5_000, true]] }, now).status()
  assert.ok(back.state === 'on' && back.since!.getTime() === t - 5_000)
})

test('a switch left alone goes back to the line after two hours', () => {
  const at = t - 5 * 3_600_000
  const [with_, without] = [[[at, false]] as [number, boolean][], []].map((light) => outageRanges({ ...fresh, light }, line, at - 1, t))
  const dark = (ranges: [number, number][], m: number) => ranges.some(([a, b]) => m >= a && m < b)
  for (let m = at; m < t; m += 60_000) assert.equal(dark(with_, m), m < at + 2 * 3_600_000 || dark(without, m))
})

test('every finished day adds up to 24 hours', async () => {
  const today = dayStart(now)
  const list = await demoSource(fresh, now).days(addDays(today, -35), today)
  for (const d of list) {
    const total = [...d.on, ...d.out].reduce((sum, [a, b]) => sum + b - a, 0)
    assert.ok(Math.abs(total - 1440) < 0.01, `${d.key}: ${total}`)
    assert.ok(d.energyWh > 0 && d.voltsMin! > 150 && d.voltsMax! < 270)
  }
})

test('a cookie full of nonsense gives the plain demo', () => {
  for (const text of ['', 'x', 'null', '[]', '{"light":5}', '{"light":[[1e99,true],["a",false],null]}',
    '{"settings":{"tariff":"<b>","volts_low":null}}', `{"light":[[${t + 1e6},false]]}`,
    '{"home":{"place":"atlantis","band":"A"}}', '{"home":{"place":"fct/abuja-municipal/gwarinpa","band":"Z"}}', '{"home":{"place":["x"],"band":"A"}}', '{"home":7}', '{"home":{"place":"lagos","band":"A"}}']) {
    assert.deepEqual(parseDemo(text, now), plain, text)
  }
  assert.deepEqual(parseDemo(JSON.stringify({ home }), now).home, home)
  assert.equal(parseDemo(JSON.stringify({ light: Array(500).fill([t - 1, false]) }), now).light.length, 20)
})
