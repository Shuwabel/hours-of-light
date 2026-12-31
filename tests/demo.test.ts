import assert from 'node:assert/strict'
import { test } from 'node:test'
import { demoSource, outageRanges, parseDemo } from '../lib/demo.ts'
import { scheduledLight } from '../lib/house.ts'
import { addDays, dayStart } from '../lib/time.ts'

const now = new Date('2026-12-20T15:30:20Z')
const t = now.getTime()
const fresh = parseDemo(undefined, now)

test('outages match the made-up schedule minute by minute', () => {
  const from = dayStart(now).getTime() - 5 * 86_400_000
  const ranges = outageRanges(fresh, from, t)
  for (let m = from; m < t; m += 60_000) {
    assert.equal(!ranges.some(([a, b]) => m >= a && m < b), scheduledLight(m / 1000))
  }
})

test('a visitor can cut the light and restore it', async () => {
  const cut = { ...fresh, light: [[t - 40_000, false]] as [number, boolean][] }
  const out = await demoSource(cut, now).status()
  assert.ok(out.state === 'out' && out.since!.getTime() <= t - 40_000)
  const back = await demoSource({ ...cut, light: [...cut.light, [t - 5_000, true]] }, now).status()
  assert.ok(back.state === 'on' && back.since!.getTime() === t - 5_000)
})

test('a switch left alone goes back to the schedule after two hours', () => {
  const at = t - 5 * 3_600_000
  const ranges = outageRanges({ ...fresh, light: [[at, false]] }, at - 1, t)
  for (let m = at + 2 * 3_600_000 + 60_000; m < t; m += 60_000) {
    assert.equal(!ranges.some(([a, b]) => m >= a && m < b), scheduledLight(Math.floor(m / 60_000) * 60))
  }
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
    '{"settings":{"tariff":"<b>","volts_low":null}}', `{"light":[[${t + 1e6},false]]}`]) {
    assert.deepEqual(parseDemo(text, now), fresh, text)
  }
  assert.equal(parseDemo(JSON.stringify({ light: Array(500).fill([t - 1, false]) }), now).light.length, 20)
})
