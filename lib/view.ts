/** What the pages say about a figure, in one place, so that every page says it the same way. */
import { PROMISE, RULES, type Figure } from './figure.ts'
import { atlas } from './figures.ts'
import { KIND_NAMES, distance, places, whereabouts, type Place } from './places.ts'

/** Small numbers of homes are not told exactly. */
export const homesSaid = (n: number) => (n < 10 ? `${RULES.fewest} to 9` : n.toLocaleString('en-NG'))
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-NG')} ${n === 1 ? one : many}`
/** How far the figure may be off. When the lines of a place differ too much for that, what its homes get instead. */
export function between({ light, margin, spread, lines }: Figure): string {
  if (margin !== null && margin <= RULES.fair.margin) return `Between ${Math.max(0, light - margin)} and ${Math.min(24, light + margin)} h`
  if (spread && spread[1] - spread[0] >= 4) return `From ${spread[0]} to ${spread[1]} h, by line`
  return lines === 1 ? 'From a single line' : `From ${lines} lines only`
}
export const SURE = { good: 'Good', fair: 'Fair', low: 'Low' } as const
/** Hours of light between six and eleven in the evening. */
export const evening = (f: Figure) => f.profile.slice(...RULES.evening).reduce((a, b) => a + b, 0) / 100

export function verdictSaid({ light, verdict, band }: Figure['bands'][number]): string {
  const off = PROMISE[band] - light
  return verdict === 'kept' ? 'Kept' : verdict === 'short' ? (off > 0 ? `${off} h short` : 'Just short') : 'Unclear'
}

export interface Found { place: Place; figure: Figure }

/** The figure of a place, or of the smallest area around it that has one. */
export async function figureFor(id: string): Promise<Found | null> {
  const { figures } = await atlas()
  for (const at of [id, ...places().above(id)]) {
    const figure = figures.get(at)
    if (figure) return { place: places().get(at)!, figure }
  }
  return null
}

/** Places one level down that have a figure, most light first. */
export async function under(id: string): Promise<Found[]> {
  const { figures } = await atlas()
  return places().children(id).flatMap((place) => { const figure = figures.get(place.id); return figure ? [{ place, figure }] : [] })
    .sort((a, b) => b.figure.light - a.figure.light || b.figure.meters - a.figure.meters)
}

const SETTLED = new Set(['city', 'town', 'area', 'estate'])
/** Places around this one that have a figure, closest first. For an LGA those are the LGAs next to it. */
export async function nearby(place: Place, most = 8): Promise<(Found & { km: number })[]> {
  const { figures } = await atlas()
  const same = place.kind === 'lga' || place.kind === 'state' ? (p: Place) => p.kind === place.kind : (p: Place) => SETTLED.has(p.kind)
  const reach = place.kind === 'state' ? 400 : place.kind === 'lga' ? 80 : 15
  const found: (Found & { km: number })[] = []
  for (const p of places().all) {
    if (!same(p) || p.id === place.id || p.id === place.within || Math.abs(p.lat - place.lat) > reach / 100) continue
    const figure = figures.get(p.id)
    const km = figure ? distance(p, place) : Infinity
    if (figure && km <= reach) found.push({ place: p, figure, km })
  }
  return found.sort((a, b) => a.km - b.km).slice(0, most)
}

/** A place as the search shows it. */
export interface Result { id: string; name: string; where: string; kind: string; light: number | null }
export const toResult = (place: Place, figures: Map<string, Figure>): Result =>
  ({ id: place.id, name: place.name, where: whereabouts(place), kind: KIND_NAMES[place.kind], light: figures.get(place.id)?.light ?? null })

/** The places people live in around a position, closest first. None when it is far from all of them. */
export function closest(all: Place[], at: { lat: number; lng: number }, most = 6, reach = 30): Place[] {
  return all.filter((p) => (SETTLED.has(p.kind) || p.kind === 'village') && Math.abs(p.lat - at.lat) < reach / 100)
    .map((place) => ({ place, km: distance(place, at) })).filter((p) => p.km <= reach).sort((a, b) => a.km - b.km).slice(0, most).map((p) => p.place)
}

/** The hours in a row, of a usual day, with the most and the least light: [first hour, share]. The day goes round. */
export function bestHours(profile: number[], long = 3): { most: [number, number]; least: [number, number] } {
  const runs = profile.map((_, h): [number, number] => [h, Math.round(Array.from({ length: long }, (_, i) => profile[(h + i) % 24]).reduce((a, b) => a + b, 0) / long)])
  return { most: runs.reduce((a, b) => (b[1] > a[1] ? b : a)), least: runs.reduce((a, b) => (b[1] < a[1] ? b : a)) }
}
export const hoursSaid = (from: number, long = 3) => [from, (from + long) % 24 || 24].map((h) => `${String(h).padStart(2, '0')}:00`).join(' to ')

/** How much of what its bands are promised was delivered, in percent: each home counts once, more than promised does not make up for less elsewhere. */
export function keptShare({ bands }: Figure): number | null {
  const promised = bands.reduce((sum, b) => sum + b.meters * PROMISE[b.band], 0)
  return promised ? Math.round((bands.reduce((sum, b) => sum + b.meters * Math.min(b.light, PROMISE[b.band]), 0) / promised) * 100) : null
}

/** "AJAH TS_NTDA 1_NTDA_LAURA STEPHEN 11KV FEEDER" as people would write it: "Ajah, NTDA 1, Laura Stephen, 11 kV". */
export function feederSaid(name: string): string {
  const volts = name.match(/(?<!\d)(11|33)\s*kv/i)?.[1]
  const parts = name.split(/[_|]/)
    .map((p) => p.replace(/(?<!\d)(11|33|132)\s*kv\b/gi, ' ').replace(/\b(feeder|t\/?s|fdr)\b/gi, ' ').replace(/\s+/g, ' ').replace(/^[\s,-]+|[\s,-]+$/g, '')).filter(Boolean)
    // Each part repeats the one before it: "NTDA 1", then "NTDA".
    .filter((p, i, all) => !all.some((other, n) => n !== i && other.toLowerCase().startsWith(p.toLowerCase()) && (other.length > p.length || n < i)))
  const word = (w: string) => (/^[A-Z]{3,}$/.test(w) && /[AEIOUY]/.test(w) && !SHORT.has(w) ? w[0] + w.slice(1).toLowerCase() : w)
  return [...parts.map((p) => p.replace(/[A-Za-z]+/g, word)), ...(volts ? [`${volts} kV`] : [])].join(', ') || name
}
const SHORT = new Set(['GRA', 'NTDA', 'NEPA', 'NAF', 'UPDC', 'CIG', 'RMU', 'BUA', 'AFN', 'UCH', 'UNN', 'IITA', 'NITEL', 'NIPOST', 'UAC', 'FHA', 'NIPP'])
