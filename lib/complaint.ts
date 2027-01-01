/** What a home's own record says about the promise of its band, and the letter that follows from it. Sources: docs/research/bands-and-tariffs.md */
import { PROMISE, RULES, type Band } from './figure.ts'
import type { Day, Outage } from './stats.ts'
import { DAY, MINUTE, dateShort, span } from './time.ts'

export interface Case {
  band: Band
  from: Date
  to: Date
  /** Whole days about which enough is known. */
  days: number
  /** Hours of light a day. */
  average: number
  /** Days under the promise, and the longest run of them. */
  under: number
  run: number
  outages: number
  longest: { ms: number; at: Date } | null
  kept: boolean
}

const FEWEST_DAYS = 7
export const knownDay = (d: Day) => d.light + d.out.reduce((sum, [a, b]) => sum + b - a, 0) >= RULES.knownDay * 1440

/** Null when too little is known to say anything. `days` are finished days, oldest first. */
export function caseOf(days: Day[], outages: Outage[], band: Band): Case | null {
  const known = days.filter(knownDay)
  if (known.length < FEWEST_DAYS) return null
  const promise = PROMISE[band]
  const average = known.reduce((sum, d) => sum + d.light, 0) / known.length / 60
  let [run, longestRun] = [0, 0]
  for (const d of days) {
    run = knownDay(d) && d.light < promise * 60 ? run + 1 : 0
    longestRun = Math.max(longestRun, run)
  }
  const [from, to] = [known[0].start, known.at(-1)!.start]
  const end = to.getTime() + DAY
  const lengths = outages.filter((o) => o.started_at >= from && o.started_at.getTime() < end)
    .map((o) => ({ at: o.started_at, ms: Math.min(o.ended_at?.getTime() ?? end, end) - o.started_at.getTime() })).filter((o) => o.ms >= RULES.shortest * MINUTE)
  return {
    band, from, to, days: known.length, average, run: longestRun, under: known.filter((d) => d.light < promise * 60).length,
    outages: lengths.length, longest: lengths.reduce<Case['longest']>((best, o) => (!best || o.ms > best.ms ? o : best), null), kept: average >= promise,
  }
}

/** What the orders say should happen. Hours are for a month, runs for days in a row. */
export function dueFor({ band, average, run }: Case): string[] {
  if (band !== 'A') return ['The order of April 2024 (paragraph 10b) provides compensation where the hours of a band are missed over a month.']
  return [
    ...(run >= 7 ? [`A Band A feeder that stays under 20 hours for 7 days in a row has to be moved to the band it delivers. Here it was ${run} days.`] : []),
    average < 18 ? 'For a month under 18 hours the orders move the feeder to a lower band and compensate its customers.' : 'For a month between 18 and 20 hours the orders compensate the customers of the feeder.',
  ]
}

export function letter(c: Case, place: string, company: string, generated: boolean): string {
  const promise = PROMISE[c.band]
  const range = `${dateShort(c.from)} to ${dateShort(c.to)} ${c.to.getFullYear()}`
  return [
    ...(generated ? ['EXAMPLE WITH GENERATED HOURS. NOT A REAL RECORD, DO NOT SEND.', ''] : []),
    `To: ${company}`,
    `Subject: Band ${c.band} hours not delivered in ${place}`,
    '',
    `My home in ${place} is billed as Band ${c.band}, which is promised at least ${promise} hours of light a day. The meter in my home recorded, from ${range}:`,
    '',
    `- ${c.average.toFixed(1)} hours of light a day on average`,
    `- ${c.under} of ${c.days} days under ${promise} hours${c.run > 1 ? `, ${c.run} of them in a row` : ''}`,
    `- ${c.outages} outages${c.longest ? `, the longest ${span(c.longest.ms)} from ${dateShort(c.longest.at)}` : ''}`,
    '',
    ...dueFor(c),
    '',
    'Please',
    '1. tell me the name of my feeder and the hours you recorded for it on these days,',
    `2. deliver the hours of Band ${c.band}, or bill me for the band that was delivered,`,
    '3. apply the compensation that the orders provide.',
    '',
    'Name:',
    'Address:',
    'Account or meter number:',
  ].join('\n')
}
