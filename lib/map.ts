/** Turns the packed borders into SVG paths. Coordinates are degrees times the scale of the level, north up. */
import { atlas } from './figures.ts'
import { dataFile, places, type Place } from './places.ts'

interface Level { scale: number; arcs: number[][] }
interface Borders { rank: number[]; shapes: number[][][]; coarse: Level; fine: Level }
type Detail = 'coarse' | 'fine'

const store = globalThis as unknown as { __borders?: Borders & { order: Map<string, number> } }
const borders = () => (store.__borders ??= {
  ...(JSON.parse(dataFile('borders.json')) as Borders),
  // Shapes stand in the order of the LGAs in areas.json.
  order: new Map(places().all.filter((p) => p.kind === 'lga').map((p, i) => [p.id, i])),
})

/** A border as [x, y, dx, dy, dx, dy…], y pointing down; turned round for ~n. */
function walk(level: Level, n: number): number[] {
  const packed = level.arcs[n < 0 ? ~n : n]
  if (n >= 0) return packed.map((v, i) => (i % 2 ? -v : v))
  let [x, y] = [0, 0]
  for (let i = 0; i < packed.length; i += 2) { x += packed[i]; y += packed[i + 1] }
  const back = [x, -y]
  for (let i = packed.length - 2; i >= 2; i -= 2) back.push(-packed[i], packed[i + 1])
  return back
}

/** Numbers as short as SVG allows: a minus sign parts them as well as a space does. */
const pack = (numbers: number[]) => numbers.reduce((text, n, i) => text + (i && n >= 0 ? ' ' : '') + n, '')

function outline(level: Level, rings: number[][]): string {
  return rings.map((ring) => {
    const lines = ring.map((n) => walk(level, n))
    return `M${pack(lines[0].slice(0, 2))}l${pack(lines.flatMap((l) => l.slice(2)))}z`
  }).join('')
}

export interface Box { x: number; y: number; width: number; height: number }

function boxOf(level: Level, shapes: number[][][]): Box {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const n of new Set(shapes.flat(2).map((n) => (n < 0 ? ~n : n)))) {
    let [x, y] = [0, 0]
    walk(level, n).forEach((v, i) => {
      if (i % 2) { y += v; y0 = Math.min(y0, y); y1 = Math.max(y1, y) } else { x += v; x0 = Math.min(x0, x); x1 = Math.max(x1, x) }
    })
  }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
}

export interface Pane { id: string; name: string; d: string; /** Hours of light a day; null without a figure. */ light: number | null; at: [number, number] }
export interface PaneMap { box: Box; panes: Pane[]; /** Borders by rank: between LGAs, between states, of the country. */ lines: [string, string, string]; scale: number }

/** Every LGA as a pane, or those of one state. */
export async function paneMap(state?: string, detail: Detail = state ? 'fine' : 'coarse'): Promise<PaneMap> {
  const { [detail]: level, shapes, rank, order } = borders()
  const { figures } = await atlas()
  const chosen = places().all.filter((p) => p.kind === 'lga' && (!state || p.id.startsWith(`${state}/`)))
  const mine = chosen.map((p) => shapes[order.get(p.id)!])
  const used = [...new Set(mine.flat(2).map((n) => (n < 0 ? ~n : n)))]
  return {
    box: boxOf(level, mine), scale: level.scale,
    panes: chosen.map((p, i) => ({ id: p.id, name: p.name, d: outline(level, mine[i]), light: figures.get(p.id)?.light ?? null, at: point(p, level.scale) })),
    lines: [0, 1, 2].map((r) => used.filter((n) => rank[n] === r).map((n) => { const w = walk(level, n); return `M${pack(w.slice(0, 2))}l${pack(w.slice(2))}` }).join('')) as PaneMap['lines'],
  }
}

export const point = (p: Pick<Place, 'lat' | 'lng'>, scale: number): [number, number] => [Math.round(p.lng * scale), Math.round(-p.lat * scale)]

/** The six shades of glass: from under 4 hours to 20 and more, in the steps of the bands. */
export const SHADES = ['Under 4', '4 to 7', '8 to 11', '12 to 15', '16 to 19', '20 and more']
/** The same shades for the homes with light at one moment. */
export const NOW_SHADES = ['Under 10%', '20%', '40%', '60%', '80%', '90% or more']
export const shadeOf = (light: number | null) => (light === null ? null : Math.min(5, Math.floor(light / 4)))
