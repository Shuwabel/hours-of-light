import type { Band, Figure, Sure, Verdict } from './figure.ts'
import { cells, dataFile } from './places.ts'
import { db } from './db.ts'
import { isDemo } from './mode.ts'
import { figuresUpTo } from './rollup.ts'

/** One figure a line, open to read and to take along: data/README.md explains the columns. */
export const FIGURE_HEAD = 'id,homes,lines,light,margin,sure,spread,cuts,longest,low,bands,months,profile'
export const figureLine = (id: string, f: Figure) => [
  id, f.meters, f.lines, f.light, f.margin ?? '', f.sure, f.spread?.join('-') ?? '', f.cuts, f.longest, f.low,
  f.bands.map((b) => `${b.band}:${b.meters}:${b.light}:${b.verdict}`).join(' '), f.months.map((m) => m ?? '').join(' '), f.profile.join(' '),
].join(',')

export function parseFigure(line: string): [string, Figure] {
  const [id, meters, lines, light, margin, sure, spread, cuts, longest, low, bands, months, profile] = cells(line)
  return [id, {
    meters: Number(meters), lines: Number(lines), light: Number(light), margin: margin ? Number(margin) : null, sure: sure as Sure,
    spread: spread ? spread.split('-').map(Number) as [number, number] : null, cuts: Number(cuts), longest: Number(longest), low: Number(low),
    bands: bands ? bands.split(' ').map((b) => { const [band, n, l, v] = b.split(':'); return { band: band as Band, meters: Number(n), light: Number(l), verdict: v as Verdict } }) : [],
    months: months.split(' ').map((m) => (m === '' ? null : Number(m))), profile: profile.split(' ').map(Number),
  }]
}

export interface Atlas {
  figures: Map<string, Figure>
  /** The last day in them. */
  to: Date
  /** True for the demo: the homes are generated. */
  generated: boolean
  homes: number
}

function loadDemo(): Atlas {
  const about = JSON.parse(dataFile('figures.json')) as { to: string; homes: number }
  return { figures: new Map(dataFile('figures.csv').split('\n').slice(1).filter(Boolean).map(parseFigure)), to: new Date(`${about.to}T12:00:00+01:00`), generated: true, homes: about.homes }
}

const KEEP = 10 * 60_000
const store = globalThis as unknown as { __atlas?: { at: number; atlas: Promise<Atlas> } }

/** The public figures: from the file in the demo, from the database in the real app, where homes join and leave every hour and the days move on once a week. */
export function atlas(): Promise<Atlas> {
  if (store.__atlas && (isDemo() || Date.now() - store.__atlas.at < KEEP)) return store.__atlas.atlas
  // A build runs in many processes, and only one may open the built-in database. Its pages fill up within minutes.
  if (!isDemo() && !process.env.DATABASE_URL && process.env.NEXT_PHASE === 'phase-production-build') {
    return Promise.resolve({ figures: new Map(), to: new Date(), generated: false, homes: 0 })
  }
  const atlas = isDemo() ? Promise.resolve().then(loadDemo) : (async (): Promise<Atlas> => {
    const query = (await db()).query
    const rows = await query<{ id: string; figure: Figure; made_at: Date }>('select id, figure, made_at from figures')
    const [{ n }] = await query<{ n: number }>('select count(*)::int as n from meters')
    return { figures: new Map(rows.map((r) => [r.id, r.figure])), to: new Date(figuresUpTo(rows[0]?.made_at ?? new Date()).getTime() - 12 * 3_600_000), generated: false, homes: n }
  })()
  store.__atlas = { at: Date.now(), atlas }
  atlas.catch(() => { store.__atlas = undefined })
  return atlas
}
