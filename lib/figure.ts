/**
 * From meters to the figure of an area. The same rules serve the generated homes and the real ones.
 * They are explained for residents on the page /method.
 */
export type Band = 'A' | 'B' | 'C' | 'D' | 'E'
export const BANDS: Band[] = ['A', 'B', 'C', 'D', 'E']
/** Hours of light a day each band is promised, at least. */
export const PROMISE: Record<Band, number> = { A: 20, B: 16, C: 12, D: 8, E: 4 }
/** The band whose promise this much light would keep; null below Band E. */
export const bandOf = (hours: number): Band | null => BANDS.find((b) => hours >= PROMISE[b]) ?? null

export const RULES = {
  /** Fewer meters than this are never shown, so that no figure is one home's. */
  fewest: 5,
  /** The figure looks back over this many days. */
  recent: 90,
  /** A new meter counts once it has this many whole days. */
  newcomer: 7,
  /** A day counts when this share of it is known: light or no light, not "no internet". */
  knownDay: 0.9,
  /** Meters that go dark together this closely (Cohen's kappa) hang on the same line. */
  sameLine: 0.6,
  /** A dark hour is the house's own when this share of its line had light… */
  lineLit: 0.75,
  /** …and at least this many of its neighbours can say so. */
  witnesses: 3,
  /** Share of meters left out at each end before the average is taken. */
  trim: 0.1,
  /** The spread between homes is shown from this many meters on. */
  spreadFrom: 10,
  /** Volts under which the light counts as low: 230 V less ten percent. */
  lowVolts: 207,
  evening: [18, 23] as const,
}

/** One meter over a run of whole days, oldest first. Hours are counted day by day: index = day * 24 + hour. */
export interface Trace {
  meter: string
  band: Band | null
  days: number
  /** Minutes with light in every hour. */
  lit: Uint8Array
  /** Minutes the app knows about, with or without light, in every hour. */
  known: Uint8Array
  /** Outages that began on each day. */
  cuts: Uint8Array
  /** Minutes of the longest outage that touched each day, as far as it lay in that day. */
  longest: Uint16Array
  /** Minutes with light but low voltage on each day. */
  low: Uint16Array
}

/** What is left of a meter once its own faults are taken out. */
export interface Summary {
  meter: string
  band: Band | null
  line: string
  days: number
  light: number
  profile: number[]
  cuts: number
  longest: number
  low: number
  /** Share of days on which the band's promise was kept. */
  kept: number | null
  /** Hours a day for each stretch of 1/12 of the run, when the run is a year. */
  months: (number | null)[]
}

export type Reason = 'new' | 'backup'
export interface Cleaned { meters: Summary[]; left: { meter: string; why: Reason }[] }

const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length

const bits = (n: number) => {
  n -= (n >>> 1) & 0x55555555
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333)
  return Math.imul((n + (n >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24
}

/** Hours as bits, which makes comparing two meters over a year a matter of microseconds. */
interface Hours { lit: Uint32Array; known: Uint32Array }
function hoursOf(t: Trace): Hours {
  const size = Math.ceil(t.lit.length / 32)
  const [lit, known] = [new Uint32Array(size), new Uint32Array(size)]
  for (let h = 0; h < t.lit.length; h++) {
    if (t.known[h] < 30) continue
    known[h >> 5] |= 1 << (h & 31)
    if (t.lit[h] * 2 >= t.known[h]) lit[h >> 5] |= 1 << (h & 31)
  }
  return { lit, known }
}

/** Cohen's kappa: how far two meters agree beyond what chance would give. 1 when they always do. */
export function agreement(a: Hours, b: Hours): number {
  let [both, same, litA, litB] = [0, 0, 0, 0]
  for (let i = 0; i < a.lit.length; i++) {
    const known = a.known[i] & b.known[i]
    if (!known) continue
    both += bits(known)
    same += bits(~(a.lit[i] ^ b.lit[i]) & known)
    litA += bits(a.lit[i] & known)
    litB += bits(b.lit[i] & known)
  }
  // Less than a week together says nothing.
  if (both < 168) return 0
  const [pa, pb] = [litA / both, litB / both]
  const chance = pa * pb + (1 - pa) * (1 - pb)
  return chance > 0.995 ? 1 : (same / both - chance) / (1 - chance)
}

/** Sorts meters into lines: those that lose and get their light together. */
export function linesOf(traces: Trace[]): Trace[][] {
  const lines: { first: Hours; members: Trace[] }[] = []
  const seen = (t: Trace) => t.known.reduce((a, b) => a + b, 0)
  for (const [t] of traces.map((t) => [t, seen(t)] as const).sort((a, b) => b[1] - a[1] || (a[0].meter < b[0].meter ? -1 : 1))) {
    const hours = hoursOf(t)
    let best: (typeof lines)[number] | undefined
    let closest = RULES.sameLine
    for (const line of lines) {
      const k = agreement(line.first, hours)
      if (k >= closest) { closest = k; best = line }
    }
    if (best) best.members.push(t)
    else lines.push({ first: hours, members: [t] })
  }
  return lines.map((l) => l.members)
}

/** The hours in which a house was dark although its line had light: a tripped switch or an empty prepaid meter. */
export function ownFaults(line: Trace[]): Map<Trace, number[]> {
  const faults = new Map<Trace, number[]>()
  if (line.length <= RULES.witnesses) return faults
  for (let h = 0; h < line[0].lit.length; h++) {
    let [known, lit] = [0, 0]
    for (const t of line) if (t.known[h] >= 30) { known++; if (t.lit[h] * 2 >= t.known[h]) lit++ }
    if (lit === known || lit < RULES.witnesses) continue
    for (const t of line) {
      if (t.known[h] < 30 || t.lit[h] * 2 >= t.known[h]) continue
      if (lit >= RULES.witnesses && lit / (known - 1) >= RULES.lineLit) faults.set(t, [...(faults.get(t) ?? []), h])
    }
  }
  return faults
}

/** Takes out what is not about the light of the area, and sums up what remains of each meter. */
export function clean(traces: Trace[], place = ''): Cleaned {
  const left: Cleaned['left'] = []
  const counted = traces.filter((t) => {
    let whole = 0
    for (let d = 0; d < t.days && whole < RULES.newcomer; d++) if (sum(t.known, d * 24, 24) >= RULES.knownDay * 1440) whole++
    if (whole < RULES.newcomer) left.push({ meter: t.meter, why: 'new' })
    return whole >= RULES.newcomer
  })

  // A meter that never goes dark while its neighbours do is fed by an inverter, or made up.
  const dark = (t: Trace) => 1 - sum(t.lit, 0, t.lit.length) / Math.max(1, sum(t.known, 0, t.known.length))
  const shares = new Map(counted.map((t) => [t, dark(t)]))
  const real = counted.filter((t) => {
    const others = counted.filter((o) => o !== t).map((o) => shares.get(o)!)
    const backup = shares.get(t)! < 0.002 && others.length >= 4 && median(others) > 0.05
    if (backup) left.push({ meter: t.meter, why: 'backup' })
    return !backup
  })

  const meters: Summary[] = []
  linesOf(real).forEach((line, n) => {
    const faults = ownFaults(line)
    for (const t of line) {
      const summary = summarise(t, faults.get(t) ?? [], `${place}#${n}`)
      if (summary) meters.push(summary)
      else left.push({ meter: t.meter, why: 'new' })
    }
  })
  return { meters, left }
}

const sum = (values: Uint8Array | Uint16Array, from: number, count: number) => {
  let total = 0
  for (let i = from; i < from + count; i++) total += values[i]
  return total
}

function summarise(t: Trace, faults: number[], line: string): Summary | null {
  const mine = new Set(faults)
  const first = Math.max(0, t.days - RULES.recent)
  const [litAt, knownAt] = [new Float64Array(24), new Float64Array(24)]
  const longest: number[] = []
  let [days, cuts, low, lit, kept] = [0, 0, 0, 0, 0]
  const months = Array.from({ length: 12 }, () => [0, 0])
  const year = t.days >= 360

  for (let d = year ? 0 : first; d < t.days; d++) {
    let [dayLit, dayKnown, faulty] = [0, 0, false]
    for (let h = d * 24; h < d * 24 + 24; h++) {
      if (mine.has(h)) { faulty = true; continue }
      dayLit += t.lit[h]
      dayKnown += t.known[h]
    }
    if (dayKnown < RULES.knownDay * 1440) continue
    const light = (dayLit / dayKnown) * 24
    const month = months[Math.min(11, Math.floor((d * 12) / t.days))]
    month[0] += light
    month[1]++
    if (d < first) continue
    days++
    lit += dayLit
    low += t.low[d]
    // The outages of a faulty day are partly the house's own.
    if (!faulty) { cuts += t.cuts[d]; longest.push(t.longest[d]) }
    if (t.band && light >= PROMISE[t.band]) kept++
    for (let h = 0; h < 24; h++) if (!mine.has(d * 24 + h)) { litAt[h] += t.lit[d * 24 + h]; knownAt[h] += t.known[d * 24 + h] }
  }
  if (days < RULES.newcomer) return null
  const profile = Array.from(litAt, (v, h) => (knownAt[h] ? v / knownAt[h] : 0))
  return {
    meter: t.meter, band: t.band, line, days, profile,
    light: profile.reduce((a, b) => a + b, 0),
    cuts: longest.length ? cuts / longest.length : 0,
    longest: longest.length ? median(longest) : 0,
    low: lit ? low / lit : 0,
    kept: t.band ? kept / days : null,
    months: months.map(([total, n]) => (year && n >= 5 ? total / n : null)),
  }
}

export type Sure = 'low' | 'fair' | 'good'

/** What the public sees of an area. Everything in it is rounded, and about no fewer than RULES.fewest homes. */
export interface Figure {
  meters: number
  lines: number
  /** Hours of light a day. */
  light: number
  /** Between these hours lies the light of most homes; null with few meters. */
  spread: [number, number] | null
  sure: Sure
  /** Share of each hour of the day that had light, in percent. */
  profile: number[]
  /** Outages a day, and minutes of a usual day's longest one. */
  cuts: number
  longest: number
  /** Percent of the time with light in which the voltage was low. */
  low: number
  bands: { band: Band; meters: number; light: number; kept: number }[]
  months: (number | null)[]
}

const half = (n: number) => Math.round(n * 2) / 2

/** The average of the middle: the ends are left out, so that a few odd meters cannot move it. */
export function middleMean(values: number[], trim = RULES.trim): number {
  const sorted = values.toSorted((a, b) => a - b)
  const cut = Math.floor(sorted.length * trim)
  return mean(sorted.slice(cut, sorted.length - cut))
}

/** 95% points of Student's t, for 1, 2, 3… degrees of freedom. */
const T = [12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13]

/** How far the average may be off, in hours. Homes on one line share their outages, so lines count, not meters. */
export function margin(meters: Summary[]): number {
  const all = mean(meters.map((m) => m.light))
  const lines = [...Map.groupBy(meters, (m) => m.line).values()]
  const within = meters.reduce((s, m) => s + (m.light - mean(lines.find((l) => l.includes(m))!.map((x) => x.light))) ** 2, 0) / Math.max(1, meters.length - lines.length)
  if (lines.length < 2) return 1.96 * Math.sqrt(within / meters.length)
  const between = lines.reduce((s, l) => s + ((l.length / meters.length) * (mean(l.map((m) => m.light)) - all)) ** 2, 0) * (lines.length / (lines.length - 1))
  return (T[lines.length - 2] ?? 1.96) * Math.sqrt(between + within / meters.length)
}

/** The figure of an area, or null when too few meters back it. */
export function figure(meters: Summary[]): Figure | null {
  if (meters.length < RULES.fewest) return null
  const light = middleMean(meters.map((m) => m.light))
  const lines = new Set(meters.map((m) => m.line)).size
  const off = margin(meters)
  const sorted = meters.map((m) => m.light).sort((a, b) => a - b)
  const at = (share: number) => sorted[Math.round(share * (sorted.length - 1))]
  const average = (pick: (m: Summary) => number) => middleMean(meters.map(pick))
  const shape = Array.from({ length: 24 }, (_, h) => mean(meters.map((m) => m.profile[h])))
  const scale = light / Math.max(0.01, shape.reduce((a, b) => a + b, 0))
  return {
    meters: meters.length,
    lines,
    light: half(light),
    spread: meters.length >= RULES.spreadFrom ? [half(at(0.1)), half(at(0.9))] : null,
    sure: meters.length >= 30 && off <= 1.5 ? 'good' : meters.length >= 10 && off <= 3 ? 'fair' : 'low',
    profile: shape.map((s) => Math.min(100, Math.round(s * scale * 100))),
    cuts: half(average((m) => m.cuts)),
    longest: Math.round(median(meters.map((m) => m.longest)) / 15) * 15,
    low: Math.round(average((m) => m.low) * 100),
    bands: BANDS.flatMap((band) => {
      const mine = meters.filter((m) => m.band === band)
      if (mine.length < RULES.fewest) return []
      return [{ band, meters: mine.length, light: half(middleMean(mine.map((m) => m.light))), kept: Math.round(mean(mine.map((m) => m.kept!)) * 100) }]
    }),
    months: Array.from({ length: 12 }, (_, i) => {
      const values = meters.map((m) => m.months[i]).filter((v) => v !== null)
      return values.length >= RULES.fewest ? half(middleMean(values)) : null
    }),
  }
}
