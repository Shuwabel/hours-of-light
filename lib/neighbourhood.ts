/** Which made-up lines and homes stand in a place. The generator and the demo's own home both ask here. */
import { companyAt } from './companies.ts'
import { BANDS, type Band } from './figure.ts'
import { makeHome, makeLine, seedOf, type GridHome, type Line } from './grid.ts'
import { chance } from './house.ts'
import { cells, dataFile, places, type Kind, type Place } from './places.ts'

export interface Feeder { company: string; area: string; name: string; band: Band; month: string; places: string[] }

function load() {
  const feeders = dataFile('feeders.csv').split('\n').slice(1).filter(Boolean).map((line): Feeder => {
    const [company, area, name, band, month, at] = cells(line)
    return { company, area, name, band: band as Band, month, places: at ? at.split(' ') : [] }
  })
  const byPlace = new Map<string, Feeder[]>()
  const byArea = new Map<string, Feeder[]>()
  const put = (map: Map<string, Feeder[]>, id: string, f: Feeder) => { const list = map.get(id); if (list) list.push(f); else map.set(id, [f]) }
  for (const f of feeders) {
    for (const id of f.places) put(byPlace, id, f)
    for (const id of new Set([f.area, f.area.split('/')[0]])) put(byArea, id, f)
  }
  return { byPlace, byArea }
}
const store = globalThis as unknown as { __feeders?: ReturnType<typeof load> }
const data = () => (store.__feeders ??= load())

/** The real feeders that the regulators' orders name for a place. */
export const feedersAt = (id: string): Feeder[] => data().byPlace.get(id) ?? []
export const feedersIn = (area: string): Feeder[] => data().byArea.get(area) ?? []

/** How many lines and homes a place gets by its kind. */
const SIZE: Partial<Record<Kind, { lines: [number, number]; homes: [number, number] }>> = {
  city: { lines: [8, 16], homes: [60, 150] }, town: { lines: [2, 6], homes: [10, 60] }, area: { lines: [2, 6], homes: [8, 55] },
  estate: { lines: [1, 2], homes: [3, 24] }, village: { lines: [1, 1], homes: [2, 14] },
}

/** The lines that end in a place. */
export function linesAt(place: Place): Line[] {
  const size = SIZE[place.kind]
  if (!size) return []
  const seed = seedOf(place.id)
  const [state, lga] = place.id.split('/')
  const company = companyAt(place.id) ?? 'none'
  const real = feedersAt(place.id)
  // The feeders that the orders name come first, with their bands. The bands of the rest are drawn from the feeders around.
  const around = [feedersIn(`${state}/${lga}`), feedersIn(state)].find((list) => list.length >= 5) ?? []
  const count = size.lines[0] + Math.floor(chance(seed, 1) * (size.lines[1] - size.lines[0] + 1))
  const bands: Band[] = [
    ...real.map((f) => f.band).slice(0, 16),
    ...Array.from({ length: Math.max(0, count - real.length) }, (_, i) => {
      const drawn = around.length ? around[Math.floor(chance(seed, 10 + i) * around.length)].band : BANDS[1 + Math.floor(chance(seed, 10 + i) * 4)]
      // Large users hang on most Band A feeders; homes in villages rarely do.
      return place.kind === 'village' && (drawn === 'A' || drawn === 'B') ? BANDS[2 + Math.floor(chance(seed, 30 + i) * 3)] : drawn
    }),
  ]
  return bands.map((band, i) => makeLine(`${place.id}~${i + 1}`, band, company, state))
}

/** `share` is how widely the network has spread here: 1 on average, 0 where nobody takes part. */
export function homesAt(place: Place, lines: Line[], share: number): GridHome[] {
  const size = SIZE[place.kind]
  if (!size || !lines.length) return []
  const seed = seedOf(place.id)
  const wanted = (size.homes[0] + chance(seed, 2) ** 1.6 * (size.homes[1] - size.homes[0])) * share
  const count = Math.floor(wanted + chance(seed, 3))
  // Lines do not have equally many homes.
  const weights = lines.map((_, i) => 0.3 + chance(seed, 50 + i))
  const all = weights.reduce((a, b) => a + b, 0)
  return Array.from({ length: count }, (_, n) => {
    let left = chance(seed, 1000 + n) * all
    const line = lines.find((_, i) => (left -= weights[i]) < 0) ?? lines[0]
    return makeHome(`${place.id}~home${n + 1}`, line)
  })
}

/** Whether a village takes part at all: most have no grid, or nobody with a meter. */
export const takesPart = (place: Place, share: number) => place.kind !== 'village' || chance(seedOf(place.id), 4) < 0.075 * share
export const allPlaces = () => places().all
