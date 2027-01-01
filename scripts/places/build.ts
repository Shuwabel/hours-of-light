// Makes the place list and the map borders from the open data in .data/source (npm run places:fetch).
//
//   data/areas.json    states and LGAs
//   data/places.csv    towns, neighbourhoods, estates and villages
//   data/feeders.csv   the regulators' feeder lists: band, and the places each one serves
//   data/borders.json  simplified borders, shared between neighbours
import { readFileSync, writeFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { feederRows } from './feeders.ts'
import { LGA_NAMES, LGA_OTHER_NAMES, STATE_CODES } from './names.ts'
import { inside, simplify, topology, type Point, type Ring, type Shape } from './topology.ts'

type Kind = 'city' | 'town' | 'area' | 'estate' | 'village'
interface Found { name: string; kind: Kind; lat: number; lng: number; source: string }
interface Place extends Found { lga: number; id: string; parent: string }

const SOURCE = '.data/source'
const read = (file: string) => JSON.parse(readFileSync(`${SOURCE}/${file}`, 'utf8'))
const round = (n: number, digits: number) => Number(n.toFixed(digits))

export const slug = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/['’`.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const plain = (name: string) => slug(name).replaceAll('-', '')
const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
  Math.hypot((a.lat - b.lat) * 110.6, (a.lng - b.lng) * 111.3 * Math.cos((a.lat * Math.PI) / 180))

/** The one file a zip archive holds under this name. */
function unzip(path: string, name: string): Buffer {
  const zip = readFileSync(path)
  let at = zip.readUInt32LE(zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])) + 16)
  while (zip.readUInt32LE(at) === 0x02014b50) {
    const [packed, nameSize, extra, comment] = [zip.readUInt32LE(at + 20), zip.readUInt16LE(at + 28), zip.readUInt16LE(at + 30), zip.readUInt16LE(at + 32)]
    if (zip.toString('utf8', at + 46, at + 46 + nameSize) === name) {
      const local = zip.readUInt32LE(at + 42)
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28)
      return inflateRawSync(zip.subarray(start, start + packed))
    }
    at += 46 + nameSize + extra + comment
  }
  throw new Error(`${name} is not in ${path}`)
}

// States and LGAs

interface Feature { properties: { shapeName: string; ADM1_NAME: string }; geometry: { type: string; coordinates: Ring[] | Ring[][] } }
const features: Feature[] = read('lga.geojson').features
const stateName = (f: Feature) => f.properties.ADM1_NAME.replace('Abuja Federal', 'Federal')
const lgaName = (f: Feature) => LGA_NAMES[`${stateName(f)}/${f.properties.shapeName}`] ?? f.properties.shapeName
features.sort((a, b) => stateName(a).localeCompare(stateName(b)) || lgaName(a).localeCompare(lgaName(b)))

function middle(rings: Ring[]): { lat: number; lng: number; km2: number } {
  let [area, x, y] = [0, 0, 0]
  for (const ring of rings) for (let i = 0; i < ring.length - 1; i++) {
    const cross = ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
    area += cross; x += (ring[i][0] + ring[i + 1][0]) * cross; y += (ring[i][1] + ring[i + 1][1]) * cross
  }
  const lat = y / (3 * area)
  return { lat: round(lat, 4), lng: round(x / (3 * area), 4), km2: Math.round((Math.abs(area) / 2) * 110.6 * 111.3 * Math.cos((lat * Math.PI) / 180)) }
}

const shapes: Shape[] = features.map((f, id) => ({
  id, rings: f.geometry.type === 'MultiPolygon' ? (f.geometry.coordinates as Ring[][]).flat() : f.geometry.coordinates as Ring[],
}))
const states = [...new Set(features.map(stateName))].map((name) => {
  const mine = shapes.filter((s) => stateName(features[s.id]) === name)
  return { id: name === 'Federal Capital Territory' ? 'fct' : slug(name), name, code: STATE_CODES[name], ...middle(mine.flatMap((s) => s.rings)) }
})
const lgas = features.map((f, i) => {
  const state = states.find((s) => s.name === stateName(f))!
  const id = `${state.id}/${slug(lgaName(f))}`
  return { id, name: lgaName(f), ...(LGA_OTHER_NAMES[id] && { aka: LGA_OTHER_NAMES[id] }), ...middle(shapes[i].rings) }
})
if (states.length !== 37 || lgas.length !== 774 || new Set(lgas.map((l) => l.id)).size !== 774 || states.some((s) => !s.code)) {
  throw new Error(`expected 37 states and 774 LGAs, got ${states.length} and ${lgas.length}`)
}

// Which LGA a point is in

const boxes = shapes.map(({ rings }) => {
  const [xs, ys] = [0, 1].map((i) => rings.flatMap((r) => r.map((p) => p[i])))
  return [xs, ys].map((v) => [v.reduce((a, b) => Math.min(a, b)), v.reduce((a, b) => Math.max(a, b))])
})
function lgaOf(lng: number, lat: number): number {
  return shapes.findIndex((s, i) => lng >= boxes[i][0][0] && lng <= boxes[i][0][1] && lat >= boxes[i][1][0] && lat <= boxes[i][1][1]
    && inside([lng, lat], s.rings))
}

// Places

const ESTATE = /\b(estates?|housing|low ?cost|phase \w+|gardens|g\.? ?r\.? ?a\.?)\b/i
/** Names that say what a thing is, not where it is. */
const NOT_A_PLACE = /\b(school|college|university|polytechnic|hospital|clinic|church|mosque|ministry|hostel|hall|hotel|household|building|compound|block|flats?|plot|ground|farm|market|station|camp|office|unnamed|unknown|residential|residents?|rehabilitation|secretariat|police|army|barracks?|cemetery|prison|plaza|street|road|close|crescent|avenue|lane|driveway|drive|gate|junction|bus ?stop|idp|complex|centre|corporate|company|ltd|limited|staff|doctors?|officers?|house|mall|faculty|industrial)\b/i
/** One building, or one family's home. Those stay off a public list. */
const ONE_HOME = /['’]s\b|\b(court|villas?|apartments?|towers?|suites|alh|alhaji|chief|colonel|prof|engr|mr|mrs|dr)\b/i
/** What people have put on the map as a neighbourhood and is none. */
const NO_AREA = /\b(residences?|residencial|family|mansion|cottage|laborator\w+|cemetery|dump ?site|splash park|round ?about|junction|mess|school|channel|organi[sz]ation|palace|stadium|reserve|slum|service|council|management|aband\w+|abadoned|studio|games|apartments|homes?|police station|government house|ambassador)\b|_|^polytechnic$|^lakechad$/i
const TOO_PLAIN = /^(the |new |old |my |our )?(estates?|homes?|houses?|villages?|layout|quarters|staff quarters|(\d+ )?housing estate|phase \w+|villa|gardens?|apartments?|town|area|gra|g\.r\.a\.?|flat|court|low ?cost|lowcost housing estate|area \w|zone \w|sector \w|site \w+)$/i

interface Osm { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags: Record<string, string> }
const clean = (name: string) => name.split(/[;/(]/)[0].replace(/,\s*(lagos|abuja|nigeria|lekki|ibeju-lekki|port harcourt).*$/i, '').replace(/\s+/g, ' ').trim()
  .replace(/^[a-z]/, (c) => c.toUpperCase())
  .replace(/\bPhase (I{1,3}|IV|V)\b/i, (_, n: string) => `Phase ${['I', 'II', 'III', 'IV', 'V'].indexOf(n.toUpperCase()) + 1}`)
  .replace(/\b(ESTATES?|GARDENS?|[A-Z]{4,})\b/g, (w) => w[0] + w.slice(1).toLowerCase()).replace(/\b(estates?|gardens?|phase)\b/g, (w) => w[0].toUpperCase() + w.slice(1))
const usable = (name: string) => name.length >= 2 && name.length <= 60 && /\p{Lu}/u.test(name) && !/[?*#@]|\d{5}/.test(name) && /^[\p{L}\d]/u.test(name) && !/^\d+$/.test(name) && /\p{Script=Latin}/u.test(name)

function osm(file: string, kind: (t: Record<string, string>, name: string) => Kind | null): Found[] {
  const list: Found[] = []
  for (const e of read(file).elements as Osm[]) {
    const at = e.center ?? { lat: e.lat!, lon: e.lon! }
    const name = clean(e.tags['name:en'] ?? e.tags.name)
    const is = usable(name) && (/\bestates?\b/i.test(name) || !NO_AREA.test(name)) ? kind(e.tags, name) : null
    if (is) list.push({ name, kind: is, lat: at.lat, lng: at.lon, source: `osm:${e.type[0]}${e.id}` })
  }
  return list
}

const found: Found[] = [
  ...osm('osm-areas.json', (t, name) => ({ city: 'city', town: 'town' } as Record<string, Kind>)[t.place]
    ?? (TOO_PLAIN.test(name) && !/^(old|new) gra$/i.test(name) ? null : /\bestate\b/i.test(name) ? 'estate' : 'area')),
  ...osm('osm-estates.json', (t, name) => {
    if (t.place || TOO_PLAIN.test(name) || NOT_A_PLACE.test(name)) return null
    if (/\bestates?\b/i.test(name) && !/^\W*\w+['’]s/.test(name)) {
      // A house may carry the name of its estate; a shop or an office may too, so those do not count.
      return t.landuse === 'residential' || t.residential || t.gated || t.building || t['addr:street'] ? 'estate' : null
    }
    if (ONE_HOME.test(name) || !(t.landuse === 'residential' || t.residential || t.gated === 'yes')) return null
    return ESTATE.test(name) ? 'estate' : t.highway || t.building ? null : 'area'
  }),
  // "Iponri Estate Road" proves Iponri Estate.
  ...osm('osm-roads.json', () => 'estate').flatMap((r): Found[] => {
    const name = r.name.match(/^([\p{L}][\p{L}\d.'’ -]*? Estate)\b(?! (?:entrance|avenue$))/iu)?.[1]
    return name && !TOO_PLAIN.test(name) && !/\b(road|street|close|avenue|off|opp|beside|de|faculty)\b/i.test(name) && !ONE_HOME.test(name) ? [{ ...r, name }] : []
  }),
  ...['Q123705', 'Q188509', 'Q2983893', 'Q515', 'Q3957', 'Q3257686', 'Q486972'].flatMap((kind): Found[] =>
    readFileSync(`${SOURCE}/wikidata-${kind}.csv`, 'utf8').split(/\r?\n/).slice(1).flatMap((line): Found[] => {
      const m = line.match(/^.*\/(Q\d+),"?(.*?)"?,Point\(([\d.-]+) ([\d.-]+)\)$/)
      const name = m && clean(m[2])
      if (!name || !usable(name) || NO_AREA.test(name) || TOO_PLAIN.test(name) || NOT_A_PLACE.test(name) || /post office/i.test(m[2])) return []
      return [{ name, lat: Number(m[4]), lng: Number(m[3]), source: `wd:${m[1]}`,
        kind: ESTATE.test(name) && !/gra\b/i.test(name) ? 'estate' : ['Q123705', 'Q188509', 'Q2983893'].includes(kind) || /gra\b/i.test(name) ? 'area' : kind === 'Q3957' ? 'town' : 'village' }]
    })),
  ...osm('osm-villages.json', (_, name) => (/\bestate\b/i.test(name) ? 'estate' : 'village')),
  ...unzip(`${SOURCE}/geonames.zip`, 'NG.txt').toString('utf8').split('\n').map((line) => line.split('\t'))
    .filter((c) => c[6] === 'P' && !['PPLQ', 'PPLH', 'PPLW', 'STLMT'].includes(c[7]) && usable(clean(c[1])))
    .map((c): Found => ({
      name: clean(c[1]), lat: Number(c[4]), lng: Number(c[5]), source: `gn:${c[0]}`,
      kind: ESTATE.test(c[1]) ? 'estate' : c[7] === 'PPLX' ? 'area' : ['PPLA', 'PPLA2', 'PPLC'].includes(c[7]) ? 'town' : 'village',
    })),
]

// The same place is often in both sources, and houses repeat the name of their estate. The first one found stays.
const NEAR: Record<Kind, number> = { city: 12, town: 6, area: 3, estate: 1.5, village: 3 }
const byName = new Map<string, Place[]>()
const places: Place[] = []
let outside = 0
for (const f of found) {
  const same = byName.get(plain(f.name)) ?? []
  const twin = same.find((p) => km(p, f) < Math.max(NEAR[p.kind], NEAR[f.kind]))
  if (twin) continue
  const lga = lgaOf(f.lng, f.lat)
  if (lga < 0) { outside++; continue }
  const place: Place = { ...f, lat: round(f.lat, 4), lng: round(f.lng, 4), lga, id: '', parent: '' }
  byName.set(plain(f.name), [...same, place])
  places.push(place)
}

// The sources call most neighbourhoods villages. Inside a large city they are neighbourhoods.
const CITIES: Record<string, number> = { // kilometres from the middle
  Lagos: 24, Ikeja: 14, Kano: 10, Ibadan: 11, Abuja: 17, 'Port Harcourt': 11, 'Benin City': 9, Kaduna: 9, Aba: 6, Onitsha: 6, Enugu: 7, Jos: 7,
  Ilorin: 8, Maiduguri: 8, Warri: 7, Abeokuta: 7, Owerri: 6, Uyo: 6, Calabar: 7, Akure: 6, Osogbo: 5, Sokoto: 6, Zaria: 6, Bauchi: 5, Makurdi: 5, Minna: 6, Yola: 5,
}
const centres = places.filter((p) => p.kind === 'city')
let turned = 0
for (const p of places) if (p.kind === 'village' || p.kind === 'town') {
  const reach = p.kind === 'town' ? 0.8 : 1
  if (p.kind === 'village' && centres.some((c) => km(c, p) < (CITIES[c.name] ?? 2.5) * reach)) { p.kind = 'area'; turned++ }
}

// The regulators' feeder lists name the places a feeder serves. A name counts only where the company works,
// and of several places with one name, the one nearest to the feeder's other places.
const feeders = feederRows()
const named = new Map<string, Place[]>()
const index = (p: Place) => { const k = `${lgas[p.lga].id.split('/')[0]}|${plain(p.name)}`; named.set(k, [...(named.get(k) ?? []), p]) }
places.forEach(index)
const settled = feeders.map((f) => {
  const find = (name: string) => f.states.flatMap((s) => named.get(`${s}|${plain(name)}`) ?? [])
  const found = f.areas.map(find).map((list) => { const urban = list.filter((p) => p.kind !== 'village'); return urban.length ? urban : list })
  const office = f.office ? find(f.office).filter((p) => p.kind !== 'village') : []
  const anchor = (office.length === 1 ? office[0] : undefined) ?? found.find((list) => list.length === 1 && list[0].kind !== 'village')?.[0] ?? found.find((list) => list.length === 1)?.[0]
  const mine = [...new Set(found.flatMap((list) => {
    const near = anchor && list.map((p) => [km(p, anchor), p] as const).sort((a, b) => a[0] - b[0])[0]
    return near && near[0] < 30 ? [near[1]] : []
  }))]
  return { mine, near: mine.find((p) => p.kind !== 'village') ?? mine[0] ?? anchor }
})
const serves = settled.map((s) => s.mine)
// The lists also name estates that no open map has yet. They get the position of the area their feeder serves.
feeders.forEach((f, i) => {
  const at = settled[i].near
  if (!at) return
  for (const text of f.areas) {
    const name = text.match(/^([A-Z][A-Z'’ -]{2,28} ESTATE)S?$/)?.[1]?.replace(/\s+/g, ' ')
    if (!name || TOO_PLAIN.test(name) || NOT_A_PLACE.test(name) || ONE_HOME.test(name) || /\b(off|to|along|by|behind|from|the|opp|via|entire|whole|inside|around|road|rd|str|st)\b/i.test(name)) continue
    const nice = name.toLowerCase().replace(/(^|[\s-])\p{L}/gu, (c) => c.toUpperCase())
    const state = lgas[at.lga].id.split('/')[0]
    const known = (named.get(`${state}|${plain(nice)}`) ?? []).find((p) => km(p, at) < 15)
    if (known) { if (!serves[i].includes(known)) serves[i].push(known); continue }
    const place: Place = { name: nice, kind: 'estate', lat: at.lat, lng: at.lng, lga: at.lga, id: '', parent: '', source: 'nerc' }
    places.push(place); index(place); serves[i].push(place)
  }
})

// An estate belongs to the nearest neighbourhood or town of its LGA.
const inLga = Map.groupBy(places, (p) => p.lga)
for (const list of inLga.values()) {
  const order: Kind[] = ['city', 'town', 'area', 'estate', 'village']
  list.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name) || a.source.localeCompare(b.source))
  const used = new Set<string>()
  for (const p of list) {
    const base = slug(p.name) || 'place'
    let id = base
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`
    used.add(id)
    p.id = `${lgas[p.lga].id}/${id}`
  }
  const parents = list.filter((p) => p.kind === 'area' || p.kind === 'town')
  for (const p of list) if (p.kind === 'estate') {
    const [near] = parents.map((a) => [km(a, p), a] as const).sort((a, b) => a[0] - b[0])
    if (near && near[0] < 3) p.parent = near[1].id.split('/')[2]
  }
}

const cellOf = (text: string) => (/[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text)
const rows = [...inLga].sort(([a], [b]) => a - b).flatMap(([, list]) => list)
writeFileSync('data/places.csv', ['id,name,kind,lat,lng,parent,source',
  ...rows.map((p) => [p.id, cellOf(p.name), p.kind, p.lat, p.lng, p.parent, p.source].join(','))].join('\n') + '\n')
writeFileSync('data/feeders.csv', ['company,lga,name,band,month,places', ...feeders.flatMap((f, i) => {
  const area = settled[i].near ? lgas[settled[i].near!.lga].id : f.states.length === 1 ? f.states[0] : ''
  return area ? [[f.company, area, cellOf(f.name), f.band, f.month, serves[i].map((p) => p.id).join(' ')].join(',')] : []
}).sort()].join('\n') + '\n')
writeFileSync('data/areas.json', `{"states":[\n${states.map((s) => JSON.stringify(s)).join(',\n')}\n],\n"lgas":[\n${lgas.map((l) => JSON.stringify(l)).join(',\n')}\n]}\n`)

// Borders, in two levels of detail: the whole country, and one state on the screen.

const net = topology(shapes)
const stateOf = features.map((f) => states.findIndex((s) => s.name === stateName(f)))
const users = net.arcs.map(() => new Set<number>())
for (const s of net.shapes) for (const ring of s.rings) for (const a of ring) users[a < 0 ? ~a : a].add(s.id)
/** 0 inside a state, 1 between states, 2 the edge of the country. */
const rank = users.map((u) => (u.size < 2 ? 2 : new Set([...u].map((id) => stateOf[id])).size > 1 ? 1 : 0))
const packed = (line: Point[], scale: number) => {
  let [px, py] = [0, 0]
  return line.flatMap(([lng, lat]) => {
    const [x, y] = [Math.round(lng * scale), Math.round(lat * scale)]
    const step = [x - px, y - py]
    px = x; py = y
    return step
  })
}
const detail = (smallest: number, scale: number) => ({ scale, arcs: net.arcs.map((a) => packed(simplify(a, smallest), scale)) })
const borders = { rank, shapes: net.shapes.map((s) => s.rings), coarse: detail(6e-4, 200), fine: detail(1.5e-5, 2000) }
writeFileSync('data/borders.json', JSON.stringify(borders) + '\n')

const count = (by: (p: Place) => string) => Object.fromEntries([...Map.groupBy(places, by)].map(([k, v]) => [k, v.length]))
console.log({ states: states.length, lgas: lgas.length, places: places.length, outside, turned, ...count((p) => p.kind) })
console.log(count((p) => p.source.split(':')[0]), { arcs: net.arcs.length, points: borders.coarse.arcs.flat().length / 2, finePoints: borders.fine.arcs.flat().length / 2 })
const matched = serves.filter((s) => s.length).length
console.log({ feeders: feeders.length, withPlaces: matched, placesWithFeeder: new Set(serves.flat()).size, urbanWithFeeder: new Set(serves.flat().filter((p) => p.kind !== 'village')).size })
