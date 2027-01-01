import { db } from './db.ts'
import type { Band } from './figure.ts'
import { readDemo } from './demo-cookie.ts'
import { demoSource } from './demo.ts'
import { redirect } from 'next/navigation'
import { isDemo } from './mode.ts'
import { requireHome } from './session.ts'
import { readSettings, type Settings } from './settings.ts'
import { days, firstDay, halfHours, outagesBetween, status, type Day, type Outage, type Slot, type Status } from './stats.ts'

export interface AlertRow { id: string | number; kind: string; at: Date; title: string; body: string }

/** Everything the pages of one home show, whether it comes from the database or from the demo. */
export interface Source {
  firstDay(): Promise<Date | null>
  status(): Promise<Status>
  settings(): Promise<Settings>
  days(from: Date, to: Date): Promise<Day[]>
  halfHours(day: Date): Promise<(Slot | null)[]>
  outagesBetween(from: Date, to: Date): Promise<Outage[]>
  alerts(): Promise<AlertRow[]>
  devices(): Promise<number>
}

/** The home of whoever is looking. Without one, on to choosing it; without a login, on to that. */
export async function source(now: Date): Promise<Source & { home: { place: string; band: Band | null; device: string | null } }> {
  if (isDemo()) {
    const state = await readDemo(now)
    if (!state.home) redirect('/my/home')
    return { ...demoSource({ ...state, home: state.home }, now), home: { ...state.home, device: null } }
  }
  const { user, home } = await requireHome()
  const store = await db()
  const meter = home.device
  return {
    home,
    firstDay: () => firstDay(store, meter),
    status: () => status(store, meter, now),
    settings: () => readSettings(store, meter),
    days: (from, to) => days(store, meter, from, to, now),
    halfHours: (day) => halfHours(store, meter, day),
    outagesBetween: (from, to) => outagesBetween(store, meter, from, to),
    alerts: () => store.query<AlertRow>(
      'select id, kind, at, title, body from alerts where device = $1 order by at desc, id desc limit 40', [meter]),
    devices: async () => (await store.query<{ n: number }>('select count(*)::int as n from push_subscriptions where user_id = $1', [user.id]))[0].n,
  }
}
