import { places, type Kind, type Place } from './places.ts'

/** Lower case, without accents, spaces or signs. */
export const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '')
const words = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’`.]/g, '').split(/[^a-z0-9]+/).filter(Boolean)
  // Phase I and Phase 1 are the same place.
  .map((w, i, all) => (['phase', 'area', 'zone'].includes(all[i - 1]) ? ({ i: '1', ii: '2', iii: '3', iv: '4', v: '5', one: '1', two: '2', three: '3' }[w] ?? w) : w))

/** How likely somebody means this kind of place. */
const WEIGHT: Record<Kind, number> = { country: 0, state: 34, lga: 26, city: 32, town: 22, area: 24, estate: 20, village: 0 }

interface Entry { key: string; place: Place; /** The key begins at the first word of the name. */ whole: boolean; length: number }
interface Index { sorted: Entry[]; main: Entry[]; villages: Map<string, Entry[]>; context: Map<string, string[]> }

function build(): Index {
  const sorted: Entry[] = []
  const main: Entry[] = []
  const villages = new Map<string, Entry[]>()
  const context = new Map<string, string[]>()
  for (const place of places().all) {
    if (place.kind === 'country') continue
    if (place.kind === 'state' || place.kind === 'lga') context.set(place.id, [place.name, ...(place.aka ?? [])].flatMap((n) => [plain(n), ...words(n)]))
    for (const name of [place.name, ...(place.aka ?? [])]) {
      const parts = words(name)
      const length = parts.join('').length
      parts.forEach((_, i) => {
        const entry = { key: parts.slice(i).join(''), place, whole: i === 0, length }
        sorted.push(entry)
        if (i) return
        if (place.kind !== 'village') main.push(entry)
        else if (villages.has(entry.key[0])) villages.get(entry.key[0])!.push(entry)
        else villages.set(entry.key[0], [entry])
      })
    }
  }
  sorted.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
  return { sorted, main, villages, context }
}

const store = globalThis as unknown as { __search?: Index }
const index = () => (store.__search ??= build())

/** Edits that turn a into b, two swapped letters counting as one; gives up above `most`. */
export function edits(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1
  let before: number[] = []
  let last = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let least = i
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (same ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1)
      least = Math.min(least, row[j])
    }
    if (least > most) return most + 1
    ;[before, last] = [last, row]
  }
  return last[b.length]
}

export interface Hit { place: Place; score: number; /** Found by a near spelling. */ near: boolean }

/** How well the rest of what was typed ("… abuja") fits where the place is; null when it does not. */
function fits(place: Place, rest: string[], context: Index['context']): number | null {
  if (!rest.length) return 0
  const [state, lga] = place.id.split('/')
  const around = [...(context.get(state) ?? []), ...(lga ? context.get(`${state}/${lga}`) ?? [] : []), ...(place.within ? words(places().get(place.within)?.name ?? '') : [])]
  const joined = rest.join('')
  if (around.includes(joined)) return 12
  return rest.every((w) => ['state', 'lga', 'nigeria', 'in', 'area'].includes(w) || around.some((a) => a.startsWith(w) || (w.length > 4 && edits(a, w, 1) <= 1))) ? 10 : null
}

/**
 * Places by name, best first. It forgives spelling ("gwarimpa", "edu" for Idu) and takes a place with
 * its surroundings in either order ("idu abuja", "lagos, ikeja").
 * `more` adds to the score of a place, such as for the meters it has.
 */
export function search(text: string, limit = 8, more: (place: Place) => number = () => 0): Hit[] {
  const typed = words(text.slice(0, 80)).slice(0, 8)
  if (!typed.length || typed.join('').length < 2) return []
  const { sorted, main, villages, context } = index()
  const hits = new Map<string, Hit>()
  const add = (place: Place, score: number, near: boolean) => {
    const known = hits.get(place.id)
    const total = score + WEIGHT[place.kind] + more(place)
    if (!known || known.score < total) hits.set(place.id, { place, score: total, near })
  }

  const splits: [string, string[]][] = [[typed.join(''), []]]
  for (let i = 1; i < typed.length; i++) splits.push([typed.slice(0, i).join(''), typed.slice(i)], [typed.slice(i).join(''), typed.slice(0, i)])
  for (const [name, rest] of splits) {
    if (name.length < 2) continue
    let low = 0, high = sorted.length
    while (low < high) { const mid = (low + high) >> 1; if (sorted[mid].key < name) low = mid + 1; else high = mid }
    for (let i = low, seen = 0; i < sorted.length && sorted[i].key.startsWith(name) && seen < 4000; i++, seen++) {
      const { key, place, whole, length } = sorted[i]
      const fit = fits(place, rest, context)
      if (fit === null) continue
      const exact = key.length === name.length
      add(place, (whole ? (exact ? 100 : 62 - Math.min(20, length - name.length)) : (exact ? 52 : 34) - Math.min(20, length - name.length)) + fit, false)
    }
  }

  // Near spellings, when the letters as typed did not settle it.
  for (const [name, rest] of splits) {
    if (name.length < 3 || (rest.length && hits.size > 4)) continue
    for (const list of [main, villages.get(name[0]) ?? []]) for (const { key, place } of list) {
      const most = list === main && name.length > 6 ? 2 : 1
      if (Math.abs(key.length - name.length) > most || hits.has(place.id)) continue
      const off = edits(name, key, most)
      if (off > most || !off) continue
      const fit = fits(place, rest, context)
      if (fit !== null) add(place, 50 - off * 12 - (name.length < 5 ? 6 : 0) + fit, true)
    }
  }
  const all = [...hits.values()].sort((a, b) => b.score - a.score || a.place.id.length - b.place.id.length || (a.place.id < b.place.id ? -1 : 1))
  const best = all.slice(0, limit)
  // Keep room for the best near spelling: a name typed right may still be another place heard wrong.
  const near = all.find((h) => h.near && h.place.kind !== 'village')
  if (limit > 3 && near && !best.includes(near)) best[best.length - 1] = near
  return best
}
