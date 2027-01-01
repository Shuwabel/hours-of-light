/** Whether an area has light at this moment: from its meters, or from what people there report. Reports never touch the hours. */
import type { Db } from './db.ts'
import { RULES } from './figure.ts'
import { AGREED } from './rollup.ts'
import { places } from './places.ts'
import { DAY, HOUR, MINUTE } from './time.ts'

import { type Heard, type Light, type Lit, type Now, type Tap } from './now-said.ts'
export * from './now-said.ts'

export const NOW = {
  /** All but this share of the homes has to agree before it is simply on or out. */
  mixed: 0.2,
  /** Without enough meters, this many people have to report… */
  reporters: 3,
  /** …and this share of them has to agree. */
  agree: 0.6,
  /** A report counts for this long. */
  lasts: 2 * HOUR,
  /** A meter that has been without light for longer is more likely unplugged. */
  forgotten: 3 * DAY,
}

const judge = (on: number, out: number, clear: number): Light => (on / (on + out) >= clear ? 'on' : out / (on + out) >= clear ? 'out' : 'part')

export function nowOf(lit: Lit | undefined, heard: Heard = { on: 0, out: 0, low: 0 }): Now {
  if (lit && lit.on + lit.out >= RULES.fewest) {
    const homes = lit.on + lit.out
    // With few homes a share would tell of a single one; a word needs two of them to change.
    return { light: judge(lit.on, lit.out, 1 - NOW.mixed), share: homes < RULES.spreadFrom ? null : Math.round((lit.on / homes) * 5) * 20, by: 'meters', heard }
  }
  const on = heard.on + heard.low
  if (on + heard.out >= NOW.reporters) return { light: judge(on, heard.out, NOW.agree), share: null, by: 'reports', heard }
  return { light: null, share: null, by: null, heard }
}

/** Adds what each place has to every area around it. */
export function sumUp(list: Iterable<[place: string, Lit]>): Map<string, Lit> {
  const all = new Map<string, Lit>()
  for (const [place, { on, out }] of list) for (const id of [place, ...places().above(place)]) {
    const sum = all.get(id) ?? { on: 0, out: 0 }
    all.set(id, { on: sum.on + on, out: sum.out + out })
  }
  return all
}

/** The homes of every place at this moment, of owners who agreed to being counted. */
export async function metersNow(db: Db, now: Date): Promise<Map<string, Lit>> {
  const rows = await db.query<Lit & { place: string }>(
    `select m.place, count(*) filter (where o.device is null)::int as on, count(o.device)::int as out
     from meters m left join outages o on o.device = m.device and o.ended_at is null
     where ${AGREED} and m.seen_at is not null
       and case when o.device is null then m.seen_at > $1 else o.started_at > $2 end
     group by 1`, [new Date(now.getTime() - 5 * MINUTE), new Date(now.getTime() - NOW.forgotten)])
  return sumUp(rows.map((r) => [r.place, r]))
}

/** One person counts once for a place: a new report takes the place of the last one. */
export const report = (db: Db, place: string, who: string, kind: Tap, now: Date) => db.query(
  `insert into reports (place, who, kind, at) values ($1, $2, $3, $4)
   on conflict (place, who) do update set kind = excluded.kind, at = excluded.at`, [place, who, kind, now])

/** What was reported lately in a place and everywhere inside it, each person once. */
export async function heardAt(db: Db, place: string, now: Date): Promise<Heard> {
  const rows = await db.query<{ kind: Tap; n: number }>(
    `select kind, count(*)::int as n from (
       select distinct on (who) who, kind from reports where (place = $1 or left(place, length($1) + 1) = $1 || '/') and at > $2 order by who, at desc) r
     group by 1`, [place, new Date(now.getTime() - NOW.lasts)])
  return { on: 0, out: 0, low: 0, ...Object.fromEntries(rows.map((r) => [r.kind, r.n])) }
}
