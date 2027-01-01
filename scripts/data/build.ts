// Generates the demo's homes for a year and works out the figure of every area from them,
// with the same rules that serve real meters (lib/figure.ts). docs/generated-data.md explains the model.
//
//   npm run data                    writes data/figures.csv
//   npm run data -- --homes 200     also writes that many homes with their hours to .data/homes.csv
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { blackouts, clean, figure, type Reason, type Summary, type Trace } from '../../lib/figure.ts'
import { figureLine, FIGURE_HEAD } from '../../lib/figures.ts'
import { homeTrace, outagesOf } from '../../lib/grid.ts'
import { homesAt, linesAt, takesPart } from '../../lib/neighbourhood.ts'
import { places } from '../../lib/places.ts'
import { tally } from '../../lib/rollup.ts'

export const YEAR = 2026
const FIRST = Date.UTC(YEAR, 0, 1) / 86_400_000
const DAYS = Date.UTC(YEAR + 1, 0, 1) / 86_400_000 - FIRST

interface Counted { place: string; summary: Summary }
interface Part { counted: Counted[]; left: Record<Reason, number>; homes: number; lines: number; known: number; sample: string[] }

/** All homes of one LGA: they are each other's neighbours. */
function homesOf(id: string, share: number): { traces: Trace[]; at: Map<string, string>; lines: number } {
  const at = new Map<string, string>()
  let count = 0
  const traces = places().children(id).filter((p) => takesPart(p, share)).flatMap((place) => {
    const lines = linesAt(place)
    const outages = new Map(lines.map((l) => [l.id, outagesOf(l, FIRST, DAYS)]))
    count += lines.length
    return homesAt(place, lines, share).map((home) => {
      at.set(home.id, place.id)
      return homeTrace(home, outages.get(home.line.id)!, FIRST, DAYS)
    })
  })
  return { traces, at, lines: count }
}

const SAMPLE_DAYS = 30
function work(ids: string[], shares: Record<string, number>, sample: number): Part {
  const part: Part = { counted: [], left: { new: 0, backup: 0, odd: 0 }, homes: 0, lines: 0, known: 0, sample: [] }
  const share = (id: string) => shares[id.split('/')[0]]
  // A few homes from every tenth LGA are sample enough to see when the national grid was down.
  const down = blackouts(ids.filter((_, i) => i % 10 === 0).flatMap((id) => homesOf(id, Math.min(0.2, share(id))).traces).slice(0, 400))
  for (const id of ids) {
    const { traces, at, lines } = homesOf(id, share(id))
    part.lines += lines
    part.homes += traces.length
    if (!traces.length) continue
    for (const t of traces) {
      for (const k of t.known) part.known += k
      for (let d = DAYS - SAMPLE_DAYS; d < DAYS && part.sample.length < sample; d++) {
        part.sample.push([t.meter, at.get(t.meter), t.band, new Date((FIRST + d) * 86_400_000).toISOString().slice(0, 10), t.cuts[d], t.longest[d], t.low[d],
          ...Array.from({ length: 24 }, (_, h) => (t.known[d * 24 + h] ? t.lit[d * 24 + h] : ''))].join(','))
      }
    }
    const { meters, left } = clean(traces, id, down)
    for (const { why } of left) part.left[why]++
    for (const summary of meters) part.counted.push({ place: at.get(summary.meter)!, summary })
  }
  return part
}

/** The homes of a state follow the number of people there who have electricity. */
const WANTED = 150_000
function spread(): Record<string, number> {
  const { states } = JSON.parse(readFileSync('data/calibration.json', 'utf8')) as { states: { state: string; population: number; householdsWithElectricity: number }[] }
  const people = new Map(states.map((s) => [s.state, s.population * s.householdsWithElectricity]))
  const all = [...people.values()].reduce((a, b) => a + b, 0)
  return Object.fromEntries(places().children('').map((state) => {
    const wanted = (people.get(state.name)! / all) * WANTED
    let had = 0
    for (const lga of places().children(state.id)) for (const p of places().children(lga.id)) if (takesPart(p, 1)) had += homesAt(p, linesAt(p), 1).length
    return [state.id, Math.min(6, wanted / had)]
  }))
}

if (!isMainThread) {
  parentPort!.postMessage(work(workerData.ids, workerData.shares, workerData.sample))
} else {
  const started = Date.now()
  const at = process.argv.indexOf('--homes')
  const sample = at > 0 ? Number(process.argv[at + 1]) * 30 : 0
  const ids = places().all.filter((p) => p.kind === 'lga').map((p) => p.id)
  // Half the processors, so that the computer stays usable.
  const shares = spread()
  const workers = Math.max(1, Math.min(8, Math.floor(availableParallelism() / 2)))
  const parts = await Promise.all(Array.from({ length: workers }, (_, n) => new Promise<Part>((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { ids: ids.filter((_, i) => i % workers === n), shares, sample: Math.ceil(sample / workers) } })
    worker.once('message', done)
    worker.once('error', fail)
  })))
  const sum = (pick: (p: Part) => number) => parts.reduce((n, p) => n + pick(p), 0)
  const groups = tally(parts.flatMap((p) => p.counted))
  const figures = [...groups].map(([id, list]) => [id, figure(list)] as const).filter((f) => f[1] !== null).sort((a, b) => (a[0] < b[0] ? -1 : 1))
  writeFileSync('data/figures.csv', [FIGURE_HEAD, ...figures.map(([id, f]) => figureLine(id, f!))].join('\n') + '\n')
  writeFileSync('data/figures.json', JSON.stringify({
    generated: true, from: `${YEAR}-01-01`, to: `${YEAR}-12-31`, homes: sum((p) => p.homes), lines: sum((p) => p.lines), counted: sum((p) => p.counted.length),
    left: { new: sum((p) => p.left.new), backup: sum((p) => p.left.backup), odd: sum((p) => p.left.odd) }, minutes: sum((p) => p.known), figures: figures.length,
  }, null, 2) + '\n')
  if (sample) {
    mkdirSync('.data', { recursive: true })
    writeFileSync('.data/homes.csv', ['home,place,band,day,cuts,longest,low_voltage,' + Array.from({ length: 24 }, (_, h) => `h${String(h).padStart(2, '0')}`).join(','), ...parts.flatMap((p) => p.sample)].join('\n') + '\n')
  }
  console.log(`${sum((p) => p.homes)} homes on ${sum((p) => p.lines)} lines, ${figures.length} figures, ${((Date.now() - started) / 1000).toFixed(1)} s with ${workers} workers`)
}
