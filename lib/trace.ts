import { RULES, type Band, type Trace } from './figure.ts'
import type { Span } from './stats.ts'

const DAY = 1440

/** Takes the minutes [from, to) out of the hours they fall in. */
function take(hours: Uint8Array, from: number, to: number) {
  for (let h = Math.floor(from / 60); h * 60 < to && h < hours.length; h++) {
    const gone = Math.min(to, h * 60 + 60) - Math.max(from, h * 60)
    hours[h] = Math.max(0, hours[h] - Math.round(gone))
  }
}

/**
 * A meter's trace from its outages and from the times nothing is known about, both in minutes since
 * the first midnight, in order and apart from each other.
 */
export function traceOf(meter: string, band: Band | null, days: number, out: Span[], unknown: Span[] = [], low?: Uint16Array): Trace {
  const end = days * DAY
  const [lit, known] = [new Uint8Array(days * 24).fill(60), new Uint8Array(days * 24).fill(60)]
  const [cuts, longest] = [new Uint8Array(days), new Uint16Array(days)]
  for (const [a, b] of unknown) {
    const [from, to] = [Math.max(0, a), Math.min(end, b)]
    if (to <= from) continue
    take(known, from, to)
    take(lit, from, to)
  }
  for (const [a, b] of out) {
    const [from, to] = [Math.max(0, a), Math.min(end, b)]
    if (to <= from) continue
    take(lit, from, to)
    if (a >= 0 && b - a >= RULES.shortest) cuts[Math.floor(a / DAY)]++
    for (let d = Math.floor(from / DAY); d * DAY < to; d++) {
      longest[d] = Math.max(longest[d], Math.round(Math.min(to, (d + 1) * DAY) - Math.max(from, d * DAY)))
    }
  }
  return { meter, band, days, lit, known, cuts, longest, low: low ?? new Uint16Array(days) }
}
