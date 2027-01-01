import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export type Kind = 'country' | 'state' | 'lga' | 'city' | 'town' | 'area' | 'estate' | 'village'

/** A place by its path: "lagos", "lagos/eti-osa", "lagos/eti-osa/ikoyi". The country is "". */
export interface Place {
  id: string
  name: string
  kind: Kind
  lat: number
  lng: number
  /** The neighbourhood an estate stands in, by its path. */
  within?: string
  /** Other names people use. */
  aka?: string[]
  /** Where the entry comes from: osm:, gn: (GeoNames), wd: (Wikidata). */
  source?: string
}

export const KIND_NAMES: Record<Kind, string> = {
  country: 'Country', state: 'State', lga: 'Local government', city: 'City', town: 'Town', area: 'Area', estate: 'Estate', village: 'Village',
}

/** What people call places, next to the names in the sources. */
const ALSO: Record<string, string[]> = {
  fct: ['Abuja', 'FCT'],
  lagos: ['Eko', 'Lasgidi'],
  'lagos/eti-osa/victoria-island': ['VI'],
  'rivers/port-harcourt/port-harcourt': ['PH', 'Pitakwa'],
  'lagos/amuwo-odofin/festac-town': ['Festac'],
  'oyo/ibadan-south-east/ibadan': ['Ib'],
  // The two are mixed up when spoken. Edu itself is an LGA in Kwara.
  'fct/abuja-municipal/idu': ['Edu'],
}

/** One line of a CSV file, quotes included. */
export function cells(line: string): string[] {
  if (!line.includes('"')) return line.split(',')
  const found = ['']
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '"' && quoted && line[i + 1] === '"') { found[found.length - 1] += '"'; i++ }
    else if (c === '"') quoted = !quoted
    else if (c === ',' && !quoted) found.push('')
    else found[found.length - 1] += c
  }
  return found
}

export const dataFile = (name: string) => readFileSync(join(process.cwd(), 'data', name), 'utf8')

export interface Places {
  get(id: string): Place | undefined
  all: Place[]
  /** One level down: states, LGAs, or the places of an LGA. */
  children(id: string): Place[]
  /** From the state down to the place above this one. */
  parents(place: Place): Place[]
  /** An estate's neighbourhood first, then the LGA, the state and the country. */
  above(id: string): string[]
}

function load(): Places {
  const areas = JSON.parse(dataFile('areas.json')) as { states: Place[]; lgas: Place[] }
  const country: Place = { id: '', name: 'Nigeria', kind: 'country', lat: 9.08, lng: 8.68 }
  const all: Place[] = [country, ...areas.states.map((s): Place => ({ ...s, kind: 'state' })), ...areas.lgas.map((l): Place => ({ ...l, kind: 'lga' }))]
  for (const line of dataFile('places.csv').split('\n').slice(1)) {
    if (!line) continue
    const [id, name, kind, lat, lng, parent, source] = cells(line)
    all.push({ id, name, kind: kind as Kind, lat: Number(lat), lng: Number(lng), source, ...(parent && { within: `${id.slice(0, id.lastIndexOf('/'))}/${parent}` }) })
  }
  const byId = new Map(all.map((p) => [p.id, p]))
  for (const [id, names] of Object.entries(ALSO)) {
    const place = byId.get(id)
    if (place) place.aka = [...(place.aka ?? []), ...names]
  }
  const up = (id: string) => id.slice(0, Math.max(0, id.lastIndexOf('/')))
  const byParent = Map.groupBy(all.slice(1), (p) => up(p.id))
  const above = (id: string): string[] => {
    if (!id) return []
    const within = byId.get(id)?.within
    return [...(within ? [within] : []), ...(up(id) ? [up(id), ...above(up(id))] : [''])]
  }
  return {
    all,
    get: (id) => byId.get(id),
    children: (id) => byParent.get(id) ?? [],
    above,
    parents: (place) => above(place.id).filter(Boolean).reverse().map((id) => byId.get(id)!),
  }
}

const store = globalThis as unknown as { __places?: Places }
export const places = (): Places => (store.__places ??= load())

/** Kilometres between two places. */
export const distance = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot((a.lat - b.lat) * 110.6, (a.lng - b.lng) * 111.3 * Math.cos((a.lat * Math.PI) / 180))

/** "Gwarinpa, Abuja Municipal, FCT" without the place itself. */
export function whereabouts(place: Place): string {
  return places().parents(place).reverse().map((p) => (p.id === 'fct' ? 'FCT' : p.name)).join(', ') || (place.kind === 'state' ? 'Nigeria' : '')
}
