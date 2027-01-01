import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openEmbedded } from '../lib/db.ts'
import { demoNow } from '../lib/demo-now.ts'
import { atlas } from '../lib/figures.ts'
import { heardAt, metersNow, nowOf, report, sumUp } from '../lib/now.ts'
import { places } from '../lib/places.ts'
import { tidyUp } from '../lib/rollup.ts'
import { bestHours, closest, hoursSaid, keptShare } from '../lib/view.ts'
import { plug } from './helpers.ts'

const now = new Date('2026-12-20T15:30:00Z')
const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000)
const HERE = 'fct/abuja-municipal/gwarinpa'

test('meters decide, in words and in steps of 20%; below five homes only reports can', () => {
  const said = (on: number, out: number) => { const n = nowOf({ on, out }); return [n.light, n.share, n.by] }
  assert.deepEqual(said(18, 2), ['on', 100, 'meters'])
  assert.deepEqual(said(16, 4), ['on', 80, 'meters'])
  assert.deepEqual(said(10, 11), ['part', 40, 'meters'])
  assert.deepEqual(said(2, 18), ['out', 20, 'meters'])
  assert.deepEqual([said(5, 0), said(4, 1), said(3, 2)], [['on', null, 'meters'], ['on', null, 'meters'], ['part', null, 'meters']], 'one dark home among five does not show')
  assert.deepEqual(said(3, 1), [null, null, null], 'four homes are never told')
  const heard = (on: number, out: number, low = 0) => nowOf({ on: 2, out: 0 }, { on, out, low })
  assert.equal(heard(1, 1).light, null, 'two people are too few')
  assert.deepEqual([heard(0, 3).light, heard(1, 0, 2).light, heard(2, 2).light], ['out', 'on', 'part'])
  assert.equal(heard(0, 3).share, null)
  assert.equal(nowOf({ on: 5, out: 0 }, { on: 0, out: 50, low: 0 }).light, 'on', 'reports never outvote meters')
})

test('homes now: only those who agreed, not the silent ones, and no meter that was unplugged long ago', async () => {
  const db = await openEmbedded()
  const home = async (name: string, place: string, seen: Date | null, out?: Date, agreed = true) => {
    await plug(db, name, place, 'A', undefined, agreed)
    await db.query('update meters set seen_at = $2 where device = $1', [name, seen])
    if (out) await db.query('insert into outages (device, started_at) values ($1, $2)', [name, out])
  }
  await home('on', HERE, ago(1))
  await home('out', HERE, ago(40), ago(40))
  await home('private', HERE, ago(1), undefined, false)
  await home('just-silent', HERE, ago(20))
  await home('unplugged', HERE, ago(9000), ago(9000))
  await home('never', HERE, null)
  await home('elsewhere', 'lagos/eti-osa/ikoyi', ago(1))
  const lit = await metersNow(db, now)
  assert.deepEqual(lit.get(HERE), { on: 1, out: 1 })
  assert.deepEqual(lit.get('fct'), { on: 1, out: 1 })
  assert.deepEqual(lit.get(''), { on: 2, out: 1 })
})

test('a report counts once a person, for two hours, also for the area around; it is gone after a day', async () => {
  const db = await openEmbedded()
  await report(db, HERE, 'ada', 'on', ago(30))
  await report(db, HERE, 'ada', 'out', ago(10))
  await report(db, 'fct/abuja-municipal', 'ada', 'on', ago(20))
  await report(db, HERE, 'obi', 'low', ago(5))
  await report(db, HERE, 'old', 'on', ago(130))
  await report(db, 'lagos/eti-osa/ikoyi', 'uche', 'on', ago(5))
  assert.deepEqual(await heardAt(db, HERE, now), { on: 0, out: 1, low: 1 })
  assert.deepEqual(await heardAt(db, 'fct/abuja-municipal', now), { on: 0, out: 1, low: 1 })
  assert.deepEqual(await heardAt(db, 'fct/abuja', now), { on: 0, out: 0, low: 0 }, 'half a name is not an area')
  await tidyUp(db, new Date(now.getTime() + 86_400_000))
  assert.equal((await db.query('select 1 from reports')).length, 0)
})

test('the demo knows each area the same way alone and with the whole country', async () => {
  const { figures } = await atlas()
  const all = demoNow(figures, now)
  for (const id of [HERE, 'fct/abuja-municipal', 'lagos']) {
    const [alone, among] = [demoNow(figures, now, id).get(id)!, all.get(id)!]
    assert.ok(Math.abs(alone.on - among.on) < 0.01 && Math.abs(alone.out - among.out) < 0.01, id)
  }
  const { on, out } = all.get('')!
  assert.ok(on / (on + out) > 0.2 && on / (on + out) < 0.7, 'somewhere around 9 of 24 hours')
  assert.deepEqual(sumUp([['lagos/eti-osa', { on: 1, out: 2 }]]).get('lagos'), { on: 1, out: 2 })
})

test('the places around a position, closest first, and none in the sea', () => {
  const there = places().get(HERE)!
  const near = closest(places().all, { lat: there.lat, lng: there.lng })
  assert.equal(near[0].id, HERE)
  assert.equal(near.length, 6)
  assert.ok(near.every((p) => p.kind !== 'state' && p.kind !== 'lga'))
  assert.deepEqual(closest(places().all, { lat: 1, lng: 3 }), [])
})

test('best hours go round midnight, and the promise kept counts no band for another', async () => {
  const profile = Array(24).fill(50)
  ;[profile[23], profile[0], profile[1], profile[12]] = [90, 90, 90, 0]
  const { most, least } = bestHours(profile)
  assert.deepEqual(most, [23, 90])
  assert.equal(hoursSaid(23), '23:00 to 02:00')
  assert.equal(hoursSaid(21), '21:00 to 24:00')
  assert.ok(least[0] >= 10 && least[0] <= 12)
  const { figures } = await atlas()
  const some = figures.get(HERE)!
  const bands = [{ band: 'A' as const, meters: 10, light: 10, verdict: 'short' as const }, { band: 'E' as const, meters: 10, light: 20, verdict: 'kept' as const }]
  assert.equal(keptShare({ ...some, bands }), 58, '(10 + 4) of (20 + 4)')
  assert.equal(keptShare({ ...some, bands: [] }), null)
})
