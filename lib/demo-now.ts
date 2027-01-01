/** The demo's homes at this moment, from the same made-up lines as its figures. */
import type { Figure } from './figure.ts'
import { outagesOf } from './grid.ts'
import { linesAt, takesPart } from './neighbourhood.ts'
import { sumUp, type Lit } from './now.ts'
import { places, type Place } from './places.ts'
import type { Span } from './stats.ts'
import { DAY, HOUR, MINUTE } from './time.ts'

/** Homes of a place too small for a figure of its own: they still count for the area around it. */
const FEW = 3
/** The outages of each line on one day, by place. A day's are the same whenever they are asked for. */
const store = globalThis as unknown as { __today?: { day: number; lines: Map<string, Span[][]> } }

function linesOn(day: number, place: Place): Span[][] {
  if (store.__today?.day !== day) store.__today = { day, lines: new Map() }
  let lines = store.__today.lines.get(place.id)
  if (!lines) store.__today.lines.set(place.id, (lines = linesAt(place).map((l) => outagesOf(l, day, 1))))
  return lines
}

/** Light in one area and everything inside it, or in the whole country for "". */
export function demoNow(figures: Map<string, Figure>, now: Date, area = ''): Map<string, Lit> {
  const day = Math.floor((now.getTime() + HOUR) / DAY)
  const minute = (now.getTime() + HOUR - day * DAY) / MINUTE
  const dark = (spans: Span[]) => spans.some(([a, b]) => minute >= a && minute < b)
  const inside = places().all.filter((p) => p.kind !== 'state' && p.kind !== 'lga' && (!area || p.id === area || p.id.startsWith(`${area}/`) || p.within === area))
  return sumUp(inside.filter((p) => figures.has(p.id) || takesPart(p, 1)).flatMap((p): [string, Lit][] => {
    const lines = linesOn(day, p)
    const homes = figures.get(p.id)?.meters ?? FEW
    const out = lines.length ? (homes * lines.filter(dark).length) / lines.length : 0
    return lines.length ? [[p.id, { on: homes - out, out }]] : []
  }))
}
