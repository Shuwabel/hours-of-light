import { db } from './db.ts'
import { readDemo } from './demo-cookie.ts'
import { demoSource, isDemo } from './demo.ts'
import { meterId, readSettings, type Settings } from './settings.ts'
import { days, firstDay, halfHours, outagesBetween, status, type Day, type Outage, type Status } from './stats.ts'

export interface AlertRow { id: string | number; kind: string; at: Date; title: string; body: string }

/** Everything the pages show, whether it comes from the database or from the demo's made-up house. */
export interface Source {
  firstDay(): Promise<Date | null>
  status(): Promise<Status>
  settings(): Promise<Settings>
  days(from: Date, to: Date): Promise<Day[]>
  halfHours(day: Date): Promise<(number | null)[]>
  outagesBetween(from: Date, to: Date): Promise<Outage[]>
  alerts(): Promise<AlertRow[]>
  devices(): Promise<number>
}

export async function source(now: Date): Promise<Source> {
  if (isDemo()) return demoSource(await readDemo(now), now)
  const store = await db()
  const meter = meterId()
  return {
    firstDay: () => firstDay(store, meter),
    status: () => status(store, meter, now),
    settings: () => readSettings(store),
    days: (from, to) => days(store, meter, from, to, now),
    halfHours: (day) => halfHours(store, meter, day),
    outagesBetween: (from, to) => outagesBetween(store, meter, from, to),
    alerts: () => store.query<AlertRow>(
      'select id, kind, at, title, body from alerts where device = $1 order by at desc, id desc limit 40', [meter]),
    devices: async () => (await store.query<{ n: number }>('select count(*)::int as n from push_subscriptions'))[0].n,
  }
}
