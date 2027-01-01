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
  /** Fewer homes than this are never shown, so that no figure is one home's. */
  fewest: 5,
  /** The figure looks back over this many days. */
  recent: 90,
  /** A new meter counts once it has this many known days. */
  newcomer: 14,
  /** A day counts when this share of it is known: light or no light, not "no internet". */
  knownDay: 0.8,
  /** Meters that go dark together this closely (Cohen's kappa) hang on the same line. */
  sameLine: 0.75,
  /** An hour is the house's own doing when this share of its line says otherwise… */
  lineAgrees: 0.75,
  /** …and at least this many neighbours can say so. */
  witnesses: 3,
  /** A meter with more than this share of its hours struck out is left out altogether. */
  odd: 0.2,
  /** The whole country counts as dark in an hour when this share of all meters is: a collapse of the national grid. */
  blackout: 0.85,
  /** …in at least this many states, so that one dark neighbourhood is not taken for the country. */
  blackoutStates: 5,
  /** A meter whose dark hours fall this completely into those of a line hangs on that line, with a generator behind it. */
  within: 0.95,
  /** A line counts in full from this many meters on, so that single made-up meters cannot outvote a street. */
  fullLine: 3,
  /** From this many lines on, a tenth is left out at each end before the average is taken. */
  trimFrom: 10,
  trim: 0.1,
  /** Lines are never taken to differ by less than this many hours: a small sample that happens to agree proves little. */
  leastSpread: 1.5,
  /** The spread between homes is shown from this many on. */
  spreadFrom: 20,
  /** What a grade needs: homes, lines, days, and a margin of at most so many hours. */
  good: { homes: 20, lines: 8, days: 30, margin: 2 },
  fair: { homes: 10, lines: 3, days: 30, margin: 4 },
  /** Volts under which the light counts as low: 230 V less ten percent. */
  lowVolts: 207,
  /** Outages shorter than this many minutes are not counted, as in IEEE 1366. */
  shortest: 5,
  evening: [18, 23] as const,
  /** The usual day is shown in steps of so many percent: a coarser one below spreadFrom homes, where one home weighs more. */
  step: { few: 10, many: 5 },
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
  /** Outages of five minutes and more that began on each day. */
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
  /** Hours a day for each stretch of 1/12 of the run, when the run is a year. */
  months: (number | null)[]
}

/** Too new, never dark, or too often at odds with its line. */
export type Reason = 'new' | 'backup' | 'odd'
export interface Cleaned { meters: Summary[]; left: { meter: string; why: Reason }[] }

const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b)
  const mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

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

/**
 * The hours in which the national grid was down: nearly every meter of a wide sample was dark.
 * Whoever had light then did not have it from the grid.
 */
export function blackouts(traces: Trace[]): number[] {
  if (traces.length < 50) return []
  const hours: number[] = []
  for (let h = 0; h < traces[0].lit.length; h++) {
    let [known, dark] = [0, 0]
    for (const t of traces) if (t.known[h] >= 30) { known++; if (t.lit[h] * 2 < t.known[h]) dark++ }
    if (known >= 50 && dark / known >= RULES.blackout) hours.push(h)
  }
  return hours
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

/**
 * The hours that are a house's own doing. Dark although its line had light: a tripped switch or an empty
 * prepaid meter. Lit although its line was dark: a generator or an inverter.
 */
export function ownHours(line: Trace[]): Map<Trace, number[]> {
  const own = new Map<Trace, number[]>()
  if (line.length <= RULES.witnesses) return own
  for (let h = 0; h < line[0].lit.length; h++) {
    let [known, lit] = [0, 0]
    for (const t of line) if (t.known[h] >= 30) { known++; if (t.lit[h] * 2 >= t.known[h]) lit++ }
    if (lit === known || !lit || known - 1 < RULES.witnesses) continue
    for (const t of line) {
      if (t.known[h] < 30) continue
      const on = t.lit[h] * 2 >= t.known[h]
      const against = on ? known - lit : lit
      if (against >= RULES.witnesses && against / (known - 1) >= RULES.lineAgrees) own.set(t, [...(own.get(t) ?? []), h])
    }
  }
  return own
}

/** Whether a meter is dark only when this line is, yet often has light when the line has none. */
function behind(a: Hours, line: Hours): boolean {
  let [dark, both] = [0, 0]
  for (let i = 0; i < a.lit.length; i++) {
    const mine = a.known[i] & ~a.lit[i] & line.known[i]
    dark += bits(mine)
    both += bits(mine & ~line.lit[i])
  }
  return dark >= 48 && both / dark >= RULES.within
}

/**
 * Takes out what is not about the light of the area, and sums up what remains of each meter.
 * `down` holds the hours in which the national grid was down.
 */
export function clean(traces: Trace[], place = '', down: number[] = []): Cleaned {
  const left: Cleaned['left'] = []
  const leave = (t: Trace, why: Reason) => { left.push({ meter: t.meter, why }); return false }
  const counted = traces.filter((t) => {
    let whole = 0
    for (let d = Math.max(0, t.days - RULES.recent); d < t.days && whole < RULES.newcomer; d++) if (sum(t.known, d * 24, 24) >= RULES.knownDay * 1440) whole++
    return whole >= RULES.newcomer || leave(t, 'new')
  }).filter((t) => {
    // Light while the whole country was dark came from an inverter, or from somebody's imagination.
    const known = down.filter((h) => t.known[h] >= 30)
    return known.length < 3 || known.filter((h) => t.lit[h] * 2 >= t.known[h]).length <= known.length / 2 || leave(t, 'backup')
  })

  // Without such an hour to go by: a meter that never goes dark while its neighbours do.
  // Three of them together may be a line that is simply good.
  const dark = (t: Trace) => 1 - sum(t.lit, 0, t.lit.length) / Math.max(1, sum(t.known, 0, t.known.length))
  const shares = new Map(counted.map((t) => [t, dark(t)]))
  const never = new Set(counted.filter((t) => shares.get(t)! < 0.002))
  const others = counted.filter((t) => !never.has(t)).map((t) => shares.get(t)!)
  const real = never.size && never.size < RULES.witnesses && others.length >= 4 && median(others) > 0.05
    ? counted.filter((t) => !never.has(t) || leave(t, 'backup')) : counted

  const lines = linesOf(real)
  const large = lines.filter((l) => l.length > RULES.witnesses).map((l) => hoursOf(l[0]))
  const meters: Summary[] = []
  lines.forEach((line, n) => {
    if (line.length < RULES.witnesses && large.length) {
      const hours = line.map(hoursOf)
      if (hours.every((h) => large.some((l) => behind(h, l)))) { for (const t of line) leave(t, 'backup'); return }
    }
    const own = ownHours(line)
    const recent = Math.max(0, line[0].days - RULES.recent) * 24
    for (const t of line) {
      const struck = own.get(t) ?? []
      const compared = t.known.subarray(recent).reduce((n, k) => n + (k >= 30 ? 1 : 0), 0)
      if (struck.filter((h) => h >= recent).length > RULES.odd * compared) { leave(t, 'odd'); continue }
      const summary = summarise(t, struck, `${place}#${n}`)
      if (summary) meters.push(summary)
      else leave(t, 'new')
    }
  })
  return { meters, left }
}

const sum = (values: Uint8Array | Uint16Array, from: number, count: number) => {
  let total = 0
  for (let i = from; i < from + count; i++) total += values[i]
  return total
}

function summarise(t: Trace, own: number[], line: string): Summary | null {
  const mine = new Set(own)
  const first = Math.max(0, t.days - RULES.recent)
  const [litAt, knownAt] = [new Float64Array(24), new Float64Array(24)]
  const longest: number[] = []
  let [days, cuts, low, lit] = [0, 0, 0, 0]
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
    months: months.map(([total, n]) => (year && n >= 5 ? total / n : null)),
  }
}

export type Sure = 'low' | 'fair' | 'good'
/** Whether a promise is kept, broken, or too close to say with the meters there are. */
export type Verdict = 'kept' | 'short' | 'close'

/** What the public sees of an area. Everything in it is rounded, and about no fewer than RULES.fewest homes. */
export interface Figure {
  /** Homes, and the lines they hang on. */
  meters: number
  lines: number
  /** Hours of light a day, and how far that may be off; null when a single line is all there is. */
  light: number
  margin: number | null
  sure: Sure
  /** Between these hours lies the light of most homes; null with few homes. */
  spread: [number, number] | null
  /** Percent of each hour of the day that had light. */
  profile: number[]
  /** Outages a week, and minutes of a usual day's longest one. */
  cuts: number
  longest: number
  /** Percent of the time with light in which the voltage was low. */
  low: number
  bands: { band: Band; meters: number; light: number; verdict: Verdict }[]
  months: (number | null)[]
}

/** 95% points of Student's t, for 1, 2, 3… degrees of freedom. */
const T = [12.71, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23, 2.2, 2.18, 2.16, 2.14, 2.13, 2.12, 2.11, 2.1, 2.09, 2.09]

/** One value for each line: the middle of its meters, with the weight the line has earned. */
function lineValues(meters: Summary[], pick: (m: Summary) => number | null): { value: number; weight: number }[] {
  return [...Map.groupBy(meters, (m) => m.line).values()].flatMap((line) => {
    const values = line.map(pick).filter((v) => v !== null)
    return values.length ? [{ value: median(values), weight: Math.min(values.length, RULES.fullLine) / RULES.fullLine }] : []
  })
}

/** The average over lines; with many lines, without the tenth at each end. */
export function overLines(values: { value: number; weight: number }[]): number {
  const all = values.reduce((s, v) => s + v.weight, 0)
  const cut = values.length >= RULES.trimFrom ? all * RULES.trim : 0
  let [passed, total, counted] = [0, 0, 0]
  for (const { value, weight } of values.toSorted((a, b) => a.value - b.value)) {
    const part = Math.max(0, Math.min(passed + weight, all - cut) - Math.max(passed, cut))
    total += value * part
    counted += part
    passed += weight
  }
  return total / counted
}

/**
 * How far the average may be off, in hours, with 95% confidence; null for a single line.
 * Homes on one line share their outages, so it is the number of lines that counts, not of homes.
 */
export function margin(meters: Summary[]): number | null {
  const lines = lineValues(meters, (m) => m.light)
  const all = lines.reduce((s, l) => s + l.weight, 0)
  // So many full lines would be worth as much as these.
  const worth = all ** 2 / lines.reduce((s, l) => s + l.weight ** 2, 0)
  if (worth < 1.5) return null
  const middle = lines.reduce((s, l) => s + l.value * l.weight, 0) / all
  const spread = Math.sqrt((lines.reduce((s, l) => s + l.weight * (l.value - middle) ** 2, 0) / all) * (worth / (worth - 1)))
  return ((T[Math.max(0, Math.floor(worth) - 2)] ?? 1.96) * Math.max(spread, RULES.leastSpread)) / Math.sqrt(worth)
}

const verdict = (light: number, off: number | null, promise: number): Verdict =>
  off === null ? (light >= promise ? 'kept' : light < promise - 2 ? 'short' : 'close') : light - off >= promise ? 'kept' : light + off < promise ? 'short' : 'close'

/** The figure of an area, or null when too few homes back it. */
export function figure(meters: Summary[]): Figure | null {
  if (meters.length < RULES.fewest) return null
  const average = (pick: (m: Summary) => number, of = meters) => overLines(lineValues(of, pick))
  const light = average((m) => m.light)
  const lines = new Set(meters.map((m) => m.line)).size
  const off = margin(meters)
  const sorted = meters.map((m) => m.light).sort((a, b) => a - b)
  const at = (share: number) => Math.round(sorted[Math.round(share * (sorted.length - 1))])
  const days = median(meters.map((m) => m.days))
  const earns = (g: typeof RULES.good) => meters.length >= g.homes && lines >= g.lines && days >= g.days && off !== null && off <= g.margin
  const shape = Array.from({ length: 24 }, (_, h) => average((m) => m.profile[h]))
  const scale = light / Math.max(0.01, shape.reduce((a, b) => a + b, 0))
  const step = meters.length < RULES.spreadFrom ? RULES.step.few : RULES.step.many
  return {
    meters: meters.length,
    lines,
    light: Math.round(light),
    margin: off === null ? null : Math.ceil(off),
    sure: earns(RULES.good) ? 'good' : earns(RULES.fair) ? 'fair' : 'low',
    spread: meters.length >= RULES.spreadFrom ? [at(0.1), at(0.9)] : null,
    profile: shape.map((s) => Math.min(100, Math.round((s * scale * 100) / step) * step)),
    cuts: Math.round(average((m) => m.cuts) * 7),
    longest: Math.round(average((m) => m.longest) / 30) * 30,
    low: Math.round(average((m) => m.low) * 20) * 5,
    bands: byBand(meters),
    months: Array.from({ length: 12 }, (_, i) => {
      const there = meters.filter((m) => m.months[i] !== null)
      return there.length >= RULES.fewest ? Math.round(average((m) => m.months[i]!, there)) : null
    }),
  }
}

/** The light in each billed band. A band is held back when it, or what is left after showing it, would be a few homes only. */
function byBand(meters: Summary[]): Figure['bands'] {
  const groups = BANDS.map((band) => ({ band, mine: meters.filter((m) => m.band === band) })).filter((g) => g.mine.length >= RULES.fewest)
  let rest = meters.length - groups.reduce((n, g) => n + g.mine.length, 0)
  while (rest > 0 && rest < RULES.fewest && groups.length) {
    const smallest = groups.reduce((a, b) => (b.mine.length < a.mine.length ? b : a))
    groups.splice(groups.indexOf(smallest), 1)
    rest += smallest.mine.length
  }
  return groups.map(({ band, mine }) => {
    const light = overLines(lineValues(mine, (m) => m.light))
    return { band, meters: mine.length, light: Math.round(light), verdict: verdict(light, margin(mine), PROMISE[band]) }
  })
}
