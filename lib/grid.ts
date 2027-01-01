/**
 * A made-up grid: lines that fail the way real ones are reported to, and the homes that hang on them.
 * Everything follows from names and dates, so the same line has the same outages whenever it is asked.
 * The numbers and where they come from: docs/generated-data.md.
 */
import { PROMISE, type Band, type Trace } from './figure.ts'
import { traceOf } from './trace.ts'
import { MODEL } from './calibration.ts'
import { chance } from './house.ts'
import type { Span } from './stats.ts'

const DAY = 1440

/** A number from a text, to seed chance() with. */
export function seedOf(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h | 0
}
const between = (share: number, low: number, high: number) => low + share * (high - low)
/** A bell curve around 0 from two even chances, mostly between -2 and 2. */
const bell = (a: number, b: number) => Math.sqrt(-2 * Math.log(Math.max(1e-9, a))) * Math.cos(2 * Math.PI * b)
export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))

export interface Line {
  id: string
  band: Band
  company: string
  /** Hours of light on an ordinary day. */
  usual: number
  /** Share of the time with light in which the voltage is low. */
  sag: number
}

/** What a line usually gets: its band, its company, its surroundings, and luck. Some fall far short of their band. */
export function makeLine(id: string, band: Band, company: string, state: string): Line {
  const seed = seedOf(id)
  const [lga] = [id.split('/').slice(0, 2).join('/')]
  const local = bell(chance(seedOf(lga), 1), chance(seedOf(lga), 2)) * MODEL.lgaSpread
  const region = state === 'lagos' ? 1 : MODEL.elsewhere
  const broken = chance(seed, 3) < MODEL.broken[band]
  const hours = broken
    ? PROMISE[band] * between(chance(seed, 4), ...MODEL.brokenShare)
    : MODEL.bands[band] * region + local + bell(chance(seed, 5), chance(seed, 6)) * MODEL.lineSpread
  const usual = clamp(hours, 1, 23.2)
  return { id, band, company, usual, sag: clamp(between(chance(seed, 7) ** 2, 0, 0.55) * (1.5 - usual / 30), 0, 0.6) }
}

/** Joins spans that touch or overlap. They have to come in order of their start. */
export function joined(spans: Span[]): Span[] {
  const list: Span[] = []
  for (const [a, b] of spans) {
    const last = list.at(-1)
    if (last && a <= last[1]) last[1] = Math.max(last[1], b)
    else if (b > a) list.push([a, b])
  }
  return list
}

const DAY_ZERO = Date.UTC(2026, 0, 1) / 86_400_000
/** Month of a day number (days since 1970), 0 to 11. */
const monthOf = (day: number) => new Date(day * 86_400_000).getUTCMonth()

/** An hour of the day, drawn by the weights of the 24 hours. */
function hourBy(weights: number[], share: number): number {
  let left = share * weights.reduce((a, b) => a + b, 0)
  for (let h = 0; h < 24; h++) {
    if (left < weights[h]) return h + left / weights[h]
    left -= weights[h]
  }
  return 23.99
}

/** The rationing of one ordinary day, as minutes without light. */
function rationed(line: Line, seed: number, day: number): Span[] {
  const season = MODEL.months[monthOf(day)]
  const mood = bell(chance(seed, day, 11), chance(seed, day, 12)) * MODEL.daySpread
  const light = clamp(line.usual * season + mood, 0.5, 24)
  if (light >= 23.8) return []

  if (light >= 13) {
    // A good day: a few cuts, most of them when demand is high.
    const dark = (24 - light) * 60
    const count = 1 + Math.floor(chance(seed, day, 13) * (dark > 300 ? 3.6 : 2.6))
    const parts = Array.from({ length: count }, (_, i) => 0.25 + chance(seed, day, 20 + i))
    const all = parts.reduce((a, b) => a + b, 0)
    const cuts = parts.map((part, i): Span => {
      const start = hourBy(MODEL.cutHours, chance(seed, day, 30 + i)) * 60
      return [Math.floor(start), Math.floor(start + (part / all) * dark)]
    })
    return joined(cuts.sort((a, b) => a[0] - b[0]))
  }
  // A poor day: dark, with light in one to three turns. Turns rotate between the lines from day to day.
  const turns = light < 5 ? 1 : 1 + Math.floor(chance(seed, day, 14) * 2.4)
  const lit = Array.from({ length: turns }, (_, i): Span => {
    const start = hourBy(MODEL.turnHours, (chance(seed, day, 40 + i) + ((day + seed) % 3) / 3) % 1) * 60
    return [Math.floor(start), Math.floor(start + (light * 60) / turns)]
  }).sort((a, b) => a[0] - b[0])
  const dark: Span[] = []
  let at = 0
  for (const [a, b] of joined(lit)) { dark.push([at, a]); at = b }
  return [...dark, [at, DAY] as Span].filter(([a, b]) => b > a)
}

/** All outages of a line from one day on, in minutes since that day's midnight. `first` counts days since 1970. */
export function outagesOf(line: Line, first: number, days: number): Span[] {
  const seed = seedOf(line.id)
  const all: Span[] = []
  for (let d = -1; d < days; d++) for (const [a, b] of rationed(line, seed, first + d)) {
    // A turn of light may run past midnight; a cut may too.
    all.push([d * DAY + a, d * DAY + b])
  }
  // Breakdowns: a burnt transformer or a stolen cable takes days.
  const PERIOD = 30
  for (let p = Math.floor((first - 20) / PERIOD); p * PERIOD < first + days; p++) {
    const wet = MODEL.storms[monthOf(p * PERIOD + 15)]
    if (chance(seed, p, 51) >= MODEL.breakdown[line.band] * wet) continue
    const start = (p * PERIOD + chance(seed, p, 52) * PERIOD - first) * DAY
    all.push([Math.floor(start), Math.floor(start + between(chance(seed, p, 53) ** 3, ...MODEL.breakdownHours) * 60)])
  }
  for (const { day, minute, hours } of MODEL.collapses) {
    const start = (day - first) * DAY + minute
    if (start < -2 * DAY || start > days * DAY) continue
    all.push([start, Math.floor(start + hours * 60 * between(chance(seed, day, 61), 0.5, 1.4))])
  }
  return joined(all.sort((a, b) => a[0] - b[0])).map(([a, b]): Span => [Math.max(a, 0), Math.min(b, days * DAY)]).filter(([a, b]) => b > a)
}

export type Nature = 'plain' | 'generator' | 'inverter' | 'made-up'
export interface GridHome { id: string; line: Line; nature: Nature; /** First day with readings, since 1970. */ since: number }

export function makeHome(id: string, line: Line): GridHome {
  const seed = seedOf(id)
  const odd = chance(seed, 1)
  const [g, i, m] = [MODEL.homes.generator, MODEL.homes.inverter, MODEL.homes.madeUp]
  return {
    id, line,
    nature: odd < g ? 'generator' : odd < g + i ? 'inverter' : odd < g + i + m ? 'made-up' : 'plain',
    // The network grew over two years: a third of the homes joined during 2026.
    since: DAY_ZERO - 365 + Math.floor(chance(seed, 2) ** 0.75 * 730 * 0.985),
  }
}

/** What a home's meter shows: its line's outages, its own troubles, and holes where nothing is known. */
export function homeSpans(home: GridHome, line: Span[], first: number, days: number): { out: Span[]; unknown: Span[] } {
  const seed = seedOf(home.id)
  const unknown: Span[] = home.since > first ? [[0, Math.min(days, home.since - first) * DAY]] : []
  const out: Span[] = []
  for (let d = 0; d < days; d++) {
    const day = first + d
    if (chance(seed, day, 71) < MODEL.homes.ownFault) {
      const start = d * DAY + Math.floor(chance(seed, day, 72) * DAY)
      out.push([start, start + Math.floor(between(chance(seed, day, 73) ** 2, 1, 26) * 60)])
    }
    // Most of what a meter misses while the internet is down it sends later. Some is lost.
    if (chance(seed, day, 74) < MODEL.homes.lost) {
      const start = d * DAY + Math.floor(chance(seed, day, 75) * DAY)
      unknown.push([start, start + Math.floor(between(chance(seed, day, 76) ** 2, 0.2, 40) * 60)])
    }
  }
  if (home.nature === 'plain') out.push(...line)
  if (home.nature === 'generator') for (const [i, span] of line.entries()) if (chance(seed, i, 77) > 0.35) out.push(span)
  if (home.nature === 'made-up') {
    out.length = 0
    for (let d = 0; d < days; d += 6) out.push([d * DAY + Math.floor(chance(seed, d, 78) * 6 * DAY), d * DAY + Math.floor(chance(seed, d, 78) * 6 * DAY) + 45])
  }
  if (home.nature === 'inverter') out.length = 0
  const end = days * DAY
  const tidy = (spans: Span[]) => joined(spans.sort((a, b) => a[0] - b[0])).map(([a, b]): Span => [a, Math.min(b, end)]).filter(([a, b]) => b > a)
  const holes = tidy(unknown)
  return { out: without(tidy(out), holes), unknown: holes }
}

/** Takes the second set of spans out of the first. Both are in order and do not overlap themselves. */
export function without(spans: Span[], holes: Span[]): Span[] {
  const list: Span[] = []
  let first = 0
  for (const [a, b] of spans) {
    let at = a
    while (first < holes.length && holes[first][1] <= a) first++
    for (let i = first; i < holes.length && holes[i][0] < b; i++) {
      if (holes[i][0] > at) list.push([at, holes[i][0]])
      at = Math.max(at, holes[i][1])
    }
    if (at < b) list.push([at, b])
  }
  return list
}

export function homeTrace(home: GridHome, line: Span[], first: number, days: number): Trace {
  const { out, unknown } = homeSpans(home, line, first, days)
  const low = new Uint16Array(days)
  const seed = seedOf(home.line.id)
  const trace = traceOf(home.id, home.line.band, days, out, unknown, low)
  for (let d = 0; d < days; d++) {
    let lit = 0
    for (let h = d * 24; h < d * 24 + 24; h++) lit += trace.lit[h]
    low[d] = Math.round(lit * clamp(home.line.sag * between(chance(seed, first + d, 81), 0.4, 1.6), 0, 1))
  }
  return trace
}
