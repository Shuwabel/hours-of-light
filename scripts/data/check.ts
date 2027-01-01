// How close do the rules come to the truth? For generated homes the truth is known: each line's own outages.
//   npm run data:check     prints the result and writes data/check.json for the method page
import { writeFileSync } from 'node:fs'
import { RULES, blackouts, clean, linesOf, overLines, type Summary } from '../../lib/figure.ts'
import { homeTrace, outagesOf, type GridHome } from '../../lib/grid.ts'
import { homesAt, linesAt, takesPart } from '../../lib/neighbourhood.ts'
import { places } from '../../lib/places.ts'
import type { Span } from '../../lib/stats.ts'

const DAYS = 90
const FIRST = Date.UTC(2027, 0, 1) / 86_400_000 - DAYS
const light = (out: Span[]) => 24 - out.reduce((s, [a, b]) => s + b - a, 0) / 60 / DAYS
const lgas = places().all.filter((p) => p.kind === 'lga').filter((_, i) => i % 9 === 0)
const build = (id: string) => {
  const truth = new Map<string, number>()
  const homes: GridHome[] = []
  const traces = places().children(id).filter((p) => takesPart(p, 1)).flatMap((place) => {
    const lines = linesAt(place)
    const outages = new Map(lines.map((l) => [l.id, outagesOf(l, FIRST, DAYS)]))
    for (const l of lines) truth.set(l.id, light(outages.get(l.id)!))
    return homesAt(place, lines, 1).map((h) => { homes.push(h); return homeTrace(h, outages.get(h.line.id)!, FIRST, DAYS) })
  })
  return { truth, homes: new Map(homes.map((h) => [h.id, h])), traces }
}
const all = lgas.map((l) => build(l.id)).filter((l) => l.traces.length >= RULES.fewest)
const down = blackouts(all.flatMap((l) => l.traces.slice(0, 8)))

const errors = { raw: [] as number[], cleaned: [] as number[] }
const caught: Record<string, [number, number]> = {}
let [split, mixed, groups] = [0, 0, 0]
for (const { truth, homes, traces } of all) {
  const { meters, left } = clean(traces, '', down)
  const gone = new Set(left.filter((l) => l.why !== 'new').map((l) => l.meter))
  for (const t of traces) {
    const nature = homes.get(t.meter)!.nature
    const c = (caught[nature] ??= [0, 0])
    c[0] += gone.has(t.meter) ? 1 : 0
    c[1]++
  }
  // The truth: every line with a home on it, as large as the rules would weigh it.
  const per = Map.groupBy([...homes.values()], (h) => h.line.id)
  const real = overLines([...per].map(([id, list]) => ({ value: truth.get(id)!, weight: Math.min(list.length, RULES.fullLine) / RULES.fullLine })))
  errors.raw.push(traces.reduce((s, t) => s + (t.lit.reduce((a, b) => a + b, 0) / Math.max(1, t.known.reduce((a, b) => a + b, 0))) * 24, 0) / traces.length - [...homes.values()].reduce((s, h) => s + truth.get(h.line.id)!, 0) / homes.size)
  errors.cleaned.push(overLines([...Map.groupBy(meters, (m: Summary) => m.line).values()].map((l) => ({ value: l.map((m) => m.light).sort((a, b) => a - b)[l.length >> 1], weight: Math.min(l.length, RULES.fullLine) / RULES.fullLine }))) - real)
  for (const line of linesOf(traces.filter((t) => homes.get(t.meter)!.nature === 'plain'))) {
    groups++
    if (new Set(line.map((t) => homes.get(t.meter)!.line.id)).size > 1) mixed++
  }
  split += new Set([...homes.values()].filter((h) => h.nature === 'plain').map((h) => h.line.id)).size
}
const off = (list: number[]) => ({ mean: +(list.reduce((a, b) => a + b, 0) / list.length).toFixed(2), worst: +Math.max(...list.map(Math.abs)).toFixed(1), typical: +list.map(Math.abs).sort((a, b) => a - b)[list.length >> 1].toFixed(2) })
console.log(`${all.length} LGAs, ${all.reduce((n, l) => n + l.traces.length, 0)} homes, ${down.length} hours with the national grid down`)
console.log('hours off the truth, all meters averaged:', off(errors.raw))
console.log('hours off the truth, after the rules:    ', off(errors.cleaned))
console.log('left out by nature:', Object.fromEntries(Object.entries(caught).map(([k, [a, b]]) => [k, `${a} of ${b}`])))
console.log(`lines: ${split} real, ${groups} found, ${mixed} found lines hold homes of more than one real line`)
const { worst, typical } = off(errors.cleaned)
writeFileSync('data/check.json', JSON.stringify({ lgas: all.length, homes: all.reduce((n, l) => n + l.traces.length, 0), typical, worst }) + '\n')
