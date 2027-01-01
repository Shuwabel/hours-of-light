import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { deleteAccount, share } from '../lib/accounts.ts'
import { checkIn, type MinuteRecord } from '../lib/checkin.ts'
import { hashPassword } from '../lib/auth.ts'
import { openEmbedded, type Db } from '../lib/db.ts'
import type { Figure, Summary } from '../lib/figure.ts'
import { moveHome } from '../lib/homes.ts'
import { closeDays, figuresUpTo, makeFigures, publish, rollUp, tally, tidyUp, KEEP } from '../lib/rollup.ts'
import { DAY, HOUR, MINUTE, addDays, dayStart } from '../lib/time.ts'
import { places } from '../lib/places.ts'
import { plug } from './helpers.ts'

let db: Db
before(async () => { db = await openEmbedded() })
after(() => db.close())
beforeEach(() => db.query('truncate users, figures, jobs cascade'))

// A Monday: figures go up to the start of the week.
const NOW = new Date('2026-12-21T09:00:00Z')
const TODAY = dayStart(NOW)
const GWARINPA = 'fct/abuja-municipal/gwarinpa'

/** Whole days of readings up to yesterday, dark between two hours of every day. */
async function lived(device: string, days: number, [from, to]: [number, number], volts = 225) {
  const start = addDays(TODAY, -days)
  await db.query(
    `insert into readings select $1, m, $5, $5, $5, 1, 200, 3 from generate_series($2::timestamptz, $3::timestamptz - interval '1 minute', interval '1 minute') m
     where not (extract(hour from m at time zone 'Africa/Lagos') >= $4 and extract(hour from m at time zone 'Africa/Lagos') < $6)`, [device, start, TODAY, from, volts, to])
  await db.query(
    `insert into outages select $1, d + $4 * interval '1 hour', d + $5 * interval '1 hour', true from generate_series($2::timestamptz, $3::timestamptz - interval '1 day', interval '1 day') d`, [device, start, TODAY, from, to])
  await db.query('update meters set seen_at = $2, covered_to = $3 where device = $1', [device, NOW, TODAY])
}
const figures = async () => new Map((await db.query<{ id: string; figure: Figure }>('select id, figure from figures')).map((r) => [r.id, r.figure]))

test('check-ins become the hours of a day: light, no light, and not known', async () => {
  await plug(db, 'm')
  const first = addDays(TODAY, -1)
  const send = async (from: number, to: number, minutes: number[], more = {}) => {
    const sec = (minute: number) => first.getTime() / 1000 + minute * 60
    const r = await checkIn(db, { device: 'm', now: sec(to) + 5, uptime: 90_000, live: { volts: 220, amps: 1, watts: 200 }, from: sec(from), to: sec(to), records: minutes.map((m): MinuteRecord => [sec(m), 3, m < 60 ? 190 : 220, 189, 221, 1, 210]), ...more }, new Date((sec(to) + 5) * 1000))
    assert.ok(r.ok)
  }
  const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i)
  await send(0, 0, [])
  for (let m = 0; m < 600; m += 150) await send(m, m + 150, range(m, m + 150))
  // Dark from 10:00 to 12:30, then light until 20:00, then records are lost until 21:00.
  await send(600, 751, [750], { uptime: 90 })
  for (let m = 751; m < 1200; m += 150) await send(m, Math.min(1200, m + 150), range(m, Math.min(1200, m + 150)))
  await send(1260, 1260, [], { lost: true })
  for (let m = 1260; m < 1500; m += 120) await send(m, m + 120, range(m, m + 120))

  assert.equal(await closeDays(db, NOW), 1)
  const [day] = await db.query<{ lit: number[]; known: number[]; cuts: number; longest: number; low: number }>('select lit, known, cuts, longest, low from meter_days')
  assert.deepEqual(day.lit.slice(9, 14), [60, 0, 0, 30, 60])
  assert.deepEqual(day.known.slice(9, 14), [60, 60, 60, 60, 60])
  assert.deepEqual([day.lit[20], day.known[20], day.lit[21]], [0, 0, 60])
  assert.deepEqual([day.cuts, day.longest, day.low], [1, 150, 60])
  assert.equal(await closeDays(db, NOW), 0, 'a closed day stays closed')
})

test('homes of an area become its figure, and that of everything above it', async () => {
  // Two lines: one dark for 4 hours a day, one for 10.
  for (const [i, dark] of ([[8, 12], [8, 12], [8, 12], [6, 16], [6, 16], [6, 16]] as [number, number][]).entries()) {
    await plug(db, `h${i}`, GWARINPA, 'A', addDays(TODAY, -40))
    await lived(`h${i}`, 20, dark)
  }
  // Left out: too new, no consent, and another state.
  await plug(db, 'new', GWARINPA, 'A', addDays(TODAY, -40)); await lived('new', 6, [0, 23])
  await plug(db, 'quiet', GWARINPA, 'A', addDays(TODAY, -40), false); await lived('quiet', 20, [0, 23])
  await plug(db, 'kano', 'kano/dala', 'B', addDays(TODAY, -40)); await lived('kano', 20, [0, 12])
  await closeDays(db, NOW)
  await makeFigures(db, NOW)
  assert.equal(await makeFigures(db, NOW), null, 'nothing changed, nothing is done')
  const made = await figures()
  // Nothing for the whole country: less the FCT, it would be the one home in Kano.
  assert.deepEqual([...made.keys()].sort(), ['company:aedc', 'fct', 'fct/abuja-municipal', GWARINPA])
  const here = made.get(GWARINPA)!
  assert.deepEqual([here.meters, here.lines, here.light, here.cuts], [6, 2, 17, 7])
  assert.equal(here.profile[3], 100)
  assert.ok(here.profile.every((p) => p % 10 === 0), 'coarse, with so few homes')
  assert.equal(here.profile[7], 50)
  assert.deepEqual(here.bands.map((b) => [b.band, b.light]), [['A', 17]])
})

test('taking consent back, moving away or leaving takes a home out of the figure', async () => {
  const users: string[] = []
  for (let i = 0; i < 5; i++) { users.push(await plug(db, `h${i}`, GWARINPA, 'A', addDays(TODAY, -40))); await lived(`h${i}`, 20, [8, 12]) }
  await closeDays(db, NOW)
  const shown = async () => { await makeFigures(db, NOW); return (await figures()).has(GWARINPA) }
  assert.ok(await shown())

  await share(db, users[0], false, NOW)
  assert.ok(!(await shown()), 'four are too few')
  await share(db, users[0], true, NOW)
  await closeDays(db, NOW)
  assert.ok(await shown())

  await moveHome(db, users[1], 'kano/dala', 'B', NOW)
  assert.ok(!(await shown()))
  await db.query('update meters set place = $2, placed_at = $3 where user_id = $1', [users[1], GWARINPA, addDays(TODAY, -40)])
  assert.ok(await shown())

  await db.query('update users set password = $2 where id = $1', [users[2], await hashPassword('louvre-glass-and-rain')])
  assert.ok((await deleteAccount(db, users[2], 'louvre-glass-and-rain', NOW)).ok)
  assert.ok(!(await shown()))
  assert.equal((await db.query('select 1 from readings where device = $1 limit 1', ['h2'])).length, 0)
})

test('the round runs once an hour, and old readings go', async () => {
  await plug(db, 'm')
  await db.query(`insert into readings values ('m', $1, 220, 220, 220, 1, 200, 3), ('m', $2, 220, 220, 220, 1, 200, 3)`, [new Date(NOW.getTime() - KEEP.readings - DAY), new Date(NOW.getTime() - HOUR)])
  assert.ok(await rollUp(db, NOW))
  assert.ok(!(await rollUp(db, new Date(NOW.getTime() + 20 * MINUTE))))
  assert.ok(await rollUp(db, new Date(NOW.getTime() + HOUR)))
  await tidyUp(db, NOW)
  assert.equal((await db.query('select 1 from readings')).length, 1)
})

test('figures move on once a week, so no day can be read off', () => {
  const at = (day: string) => figuresUpTo(new Date(`${day}T09:00:00Z`)).toISOString()
  assert.equal(at('2026-12-21'), '2026-12-20T23:00:00.000Z')
  assert.equal(at('2026-12-27'), '2026-12-20T23:00:00.000Z')
  assert.equal(at('2026-12-28'), '2026-12-27T23:00:00.000Z')
})

const home = (place: string, n: number): { place: string; summary: Summary }[] => Array.from({ length: n }, (_, i) => ({
  place, summary: { meter: `${place}-${i}`, band: 'A', line: `${place}#${i % 3}`, days: 90, light: 12, profile: Array(24).fill(0.5), cuts: 1, longest: 60, low: 0, months: Array(12).fill(null) } }))

test('no figure can be taken from another to find a few homes', () => {
  // Six homes in the local government, one of them outside Gwarinpa: Gwarinpa is held back.
  const close = publish([...home(GWARINPA, 6), ...home('fct/abuja-municipal/kado', 2), ...home('fct/gwagwalada', 9)])
  assert.ok(!close.has(GWARINPA) && close.has('fct/abuja-municipal') && close.has('fct/gwagwalada'))
  const wide = publish([...home(GWARINPA, 6), ...home('fct/abuja-municipal/kado', 5), ...home('fct/gwagwalada', 9)])
  assert.ok(wide.has(GWARINPA) && wide.has('fct/abuja-municipal/kado'))
  // A first street and one home far off: the street is shown, what is wider is not.
  assert.deepEqual([...publish([...home(GWARINPA, 6), ...home('fct/gwagwalada', 1)]).keys()].sort(), ['fct/abuja-municipal', GWARINPA])
  // Everybody in one place: nobody is left over, and the same figure stands on each level.
  assert.ok(publish(home(GWARINPA, 6)).has(GWARINPA))
})

test('a company and a state do not give away the homes between them', () => {
  // AEDC serves the FCT and Niger; three homes in Niger are too few for a figure, but the company less the FCT would show them.
  const made = publish([...home('fct/gwagwalada', 9), ...home('niger/suleja', 3)])
  assert.ok(made.has('fct'))
  assert.ok(!made.has('company:aedc') && !made.has('niger'))
})

test('one dark neighbourhood is not taken for the national grid', async () => {
  for (let i = 0; i < 55; i++) { await plug(db, `n${i}`, GWARINPA, 'A', addDays(TODAY, -40)); await lived(`n${i}`, 16, [8, 12]) }
  // A home elsewhere that has light in those hours would otherwise be dropped as one with a generator.
  for (let i = 0; i < 5; i++) { await plug(db, `k${i}`, 'kano/dala', 'B', addDays(TODAY, -40)); await lived(`k${i}`, 16, [0, 6]) }
  await closeDays(db, NOW)
  await makeFigures(db, NOW)
  assert.equal((await figures()).get('kano/dala')?.meters, 5)
})

test('whatever homes there are, no published group less the published groups inside it is one to four homes', () => {
  const states = ['fct', 'niger', 'kogi', 'lagos', 'ogun']
  const spots = states.flatMap((s) => places().children(s).slice(0, 4).flatMap((lga) => places().children(lga.id).filter((p) => p.kind !== 'village').slice(0, 5))).map((p) => p.id)
  let seed = 7
  const random = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n }
  let shown = 0
  for (let round = 0; round < 60; round++) {
    const meters = spots.filter(() => random(3) === 0).flatMap((place) => home(place, 1 + random(9)))
    const groups = new Map([...tally(meters)].map(([id, list]) => [id, new Set(list)]))
    const made = [...publish(meters).keys()]
    shown += made.length
    for (const whole of made) {
      const all = groups.get(whole)!
      const inside = made.filter((id) => id !== whole && groups.get(id)!.size < all.size && [...groups.get(id)!].every((m) => all.has(m)))
      const left = (ids: string[]) => { const rest = new Set(all); for (const id of ids) for (const m of groups.get(id)!) rest.delete(m); return rest.size }
      const named = (id: string) => id.startsWith('company:')
      for (const taken of [...inside.map((id) => [id]), inside.filter((id) => !named(id)), inside.filter(named)]) {
        const rest = left(taken)
        assert.ok(!taken.length || rest === 0 || rest >= 5, `${whole || 'the country'} less ${taken} leaves ${rest}`)
      }
    }
  }
  assert.ok(shown > 300, `and still shows something: ${shown}`)
})
