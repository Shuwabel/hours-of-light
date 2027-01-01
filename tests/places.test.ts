import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cells, places, whereabouts } from '../lib/places.ts'
import { edits, search } from '../lib/search.ts'
import { simplify, topology, inside, type Point } from '../scripts/places/topology.ts'

const top = (text: string, n = 1) => search(text, n).map((h) => h.place.id)

test('every state and LGA is there, and every place lies in one', () => {
  const all = places()
  assert.equal(all.children('').length, 37)
  assert.equal(all.all.filter((p) => p.kind === 'lga').length, 774)
  for (const [state, n] of [['lagos', 20], ['kano', 44], ['oyo', 33], ['fct', 6], ['abia', 17], ['bayelsa', 8]] as const) assert.equal(all.children(state).length, n, state)
  const lost = all.all.filter((p) => p.id && !['state', 'lga'].includes(p.kind) && !all.get(p.id.split('/').slice(0, 2).join('/')))
  assert.equal(lost.length, 0)
  assert.equal(new Set(all.all.map((p) => p.id)).size, all.all.length, 'every path is used once')
  for (const p of all.all) if (p.within) assert.ok(all.get(p.within), p.id)
  for (const p of all.all) assert.ok(p.lat > 4 && p.lat < 14 && p.lng > 2.6 && p.lng < 14.8, p.id)
})

test('a place knows what is above it', () => {
  const ikoyi = places().get('lagos/eti-osa/ikoyi')!
  assert.deepEqual(places().above(ikoyi.id), ['lagos/eti-osa', 'lagos', ''])
  assert.equal(whereabouts(ikoyi), 'Eti-Osa, Lagos')
  const estate = places().all.find((p) => p.kind === 'estate' && p.within)!
  assert.equal(places().above(estate.id)[0], estate.within)
})

test('search finds places as people type them', () => {
  assert.deepEqual(top('gwarinpa'), ['fct/abuja-municipal/gwarinpa'])
  assert.deepEqual(top('Gwarimpa'), ['fct/abuja-municipal/gwarinpa'], 'a near spelling')
  assert.deepEqual(top('lekki phase 1'), top('Lekki Phase I'))
  assert.match(top('lekki phase 1')[0], /^lagos\/eti-osa\/lekki-phase-1/)
  assert.deepEqual(top('VI'), ['lagos/eti-osa/victoria-island'])
  assert.deepEqual(top('amac'), ['fct/abuja-municipal'])
  assert.deepEqual(top('lagos'), ['lagos'])
  assert.match(top('bodija')[0], /bodija/)
  assert.match(top('trans amadi')[0], /trans-amadi/)
})

test('Edu is in Kwara, and Idu in Abuja is offered too', () => {
  const found = top('edu', 6)
  assert.equal(found[0], 'kwara/edu')
  assert.ok(found.includes('fct/abuja-municipal/idu'), found.join(' '))
  assert.deepEqual(top('edu abuja'), ['fct/abuja-municipal/idu'])
  assert.deepEqual(top('idu, abuja'), ['fct/abuja-municipal/idu'])
  assert.deepEqual(top('abuja idu'), ['fct/abuja-municipal/idu'])
})

test('search stands up to odd input', () => {
  for (const odd of ['', ' ', 'a', '%%%', '<script>', '"', '\u0000', 'x'.repeat(5000), 'a b c d e f g h i j k']) assert.ok(Array.isArray(search(odd)))
  assert.deepEqual(search('zzqqxxyy'), [])
})

test('edits counts a swap of two letters as one', () => {
  assert.equal(edits('ikeja', 'ikeja', 2), 0)
  assert.equal(edits('ikjea', 'ikeja', 2), 1)
  assert.equal(edits('edu', 'idu', 1), 1)
  assert.equal(edits('abuja', 'kano', 2), 3)
})

test('a CSV line with quotes and commas keeps its cells', () => {
  assert.deepEqual(cells('a,"b, ""c""",,d'), ['a', 'b, "c"', '', 'd'])
  assert.deepEqual(cells(',x,"y, z",'), ['', 'x', 'y, z', ''])
})

test('neighbours keep one shared border after simplifying', () => {
  // Two squares side by side with a wavy border between them.
  const wave: Point[] = Array.from({ length: 21 }, (_, i) => [1 + (i % 2) * 0.01, i / 20])
  const left: Point[] = [[0, 0], ...wave, [0, 1], [0, 0]]
  const right: Point[] = [[2, 0], [2, 1], ...wave.toReversed(), [2, 0]]
  const net = topology([{ id: 0, rings: [left] }, { id: 1, rings: [right] }])
  assert.equal(net.arcs.length, 3)
  const shared = net.shapes[0].rings[0].filter((a) => net.shapes[1].rings[0].some((b) => (a < 0 ? ~a : a) === (b < 0 ? ~b : b)))
  assert.equal(shared.length, 1)
  const border = net.arcs[shared[0] < 0 ? ~shared[0] : shared[0]]
  const simple = simplify(border, 0.01)
  assert.equal(border.length, 21)
  assert.ok(simple.length < 5)
  assert.deepEqual([simple[0], simple.at(-1)], [border[0], border.at(-1)], 'the ends stay')
  assert.ok(inside([0.5, 0.5], [left]))
  assert.ok(!inside([1.5, 0.5], [left]))
})
