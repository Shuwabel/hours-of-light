// Fetches the open place data into .data/source, which is not kept in Git.
//
//   npm run places:fetch            only what is missing
//   npm run places:fetch -- --all   everything again
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const FOLDER = '.data/source'
const OVERPASS = 'https://overpass-api.de/api/interpreter'
const WIKIDATA = 'https://query.wikidata.org/sparql'
/** NERC's and the states' feeder orders, turned into tables by the naija-grid project (CC BY 4.0). */
const GRID = 'https://raw.githubusercontent.com/Godzilla-lab/naija-grid/main/data'
const BOUNDARIES = 'https://www.geoboundaries.org/api/current/gbOpen/NGA/ADM2/'

const inNigeria = (selectors: string[]) => `[out:json][timeout:100];area["ISO3166-1"="NG"][admin_level=2]->.n;
(${selectors.map((s) => `nwr(area.n)${s}["name"];`).join('')});out tags center;`

/** OpenStreetMap in parts, so that no single question is heavy. */
const QUESTIONS = {
  'osm-areas.json': inNigeria(['["place"~"^(city|town|suburb|neighbourhood|quarter|borough)$"]']),
  'osm-estates.json': inNigeria(['["landuse"="residential"]', '["residential"]', '["gated"="yes"]',
    '["name"~"(estate|housing|layout|low ?cost|g\\\\.?r\\\\.?a\\\\.?$)",i]']),
  'osm-roads.json': inNigeria(['["highway"]["name"~"estate",i]']),
  'osm-villages.json': inNigeria(['["place"~"^(village|hamlet)$"]']),
}

/** Neighbourhood, suburb, quarter, city, town, locality, settlement. */
const KINDS = ['Q123705', 'Q188509', 'Q2983893', 'Q515', 'Q3957', 'Q3257686', 'Q486972']
const settlements = (kind: string) => `SELECT ?i ?n ?c WHERE { ?i wdt:P17 wd:Q1033; wdt:P31 wd:${kind}; wdt:P625 ?c; rdfs:label ?n. FILTER(LANG(?n)="en") }`

async function get(url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, { ...init, headers: { 'user-agent': 'hours-of-light-place-list/1.0', ...init?.headers } })
  if (!response.ok) throw new Error(`${response.status} from ${url}`)
  return response
}

const jobs: Record<string, () => Promise<Response>> = {
  'lga.geojson': async () => get(((await (await get(BOUNDARIES)).json()) as { gjDownloadURL: string }).gjDownloadURL),
  ...Object.fromEntries(KINDS.map((kind) => [`wikidata-${kind}.csv`, () =>
    get(WIKIDATA, { method: 'POST', headers: { accept: 'text/csv' }, body: new URLSearchParams({ query: settlements(kind) }) })])),
  'grid-feeders.csv': () => get(`${GRID}/clean/feeders.csv`),
  'grid-areas.csv': () => get(`${GRID}/reference/feeder_areas.csv`),
  'geonames.zip': () => get('https://download.geonames.org/export/dump/NG.zip'),
}

mkdirSync(FOLDER, { recursive: true })
const wanted = (file: string) => process.argv.includes('--all') || !existsSync(`${FOLDER}/${file}`)
async function save(file: string, job: () => Promise<Response>) {
  if (!wanted(file)) return console.log(`${file}: kept`)
  const bytes = Buffer.from(await (await job()).arrayBuffer())
  writeFileSync(`${FOLDER}/${file}`, bytes)
  console.log(`${file}: ${(bytes.length / 1e6).toFixed(1)} MB`)
}

await Promise.all([
  ...Object.entries(jobs).map(([file, job]) => save(file, job)),
  // Overpass is a free public service: one question at a time.
  (async () => {
    for (const [file, question] of Object.entries(QUESTIONS)) {
      await save(file, () => get(OVERPASS, { method: 'POST', body: new URLSearchParams({ data: question }) }))
    }
  })(),
])
