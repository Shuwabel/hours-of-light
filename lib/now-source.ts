import { db } from './db.ts'
import { demoNow } from './demo-now.ts'
import { atlas } from './figures.ts'
import { isDemo } from './mode.ts'
import { heardAt, metersNow, nowOf, type Lit, type Now } from './now.ts'

const KEEP = 30_000
const store = globalThis as unknown as { __now?: { at: number; lit: Promise<Map<string, Lit>> } }

/** Homes with and without light at this moment. With an area, only that one and those inside it are sure to be there. */
export async function litNow(now: Date, area = ''): Promise<Map<string, Lit>> {
  if (isDemo()) return demoNow((await atlas()).figures, now, area)
  // A build may not open the built-in database, see atlas().
  if (!process.env.DATABASE_URL && process.env.NEXT_PHASE === 'phase-production-build') return new Map()
  if (!store.__now || now.getTime() - store.__now.at > KEEP) {
    const lit = db().then((d) => metersNow(d, now))
    store.__now = { at: now.getTime(), lit }
    lit.catch(() => { store.__now = undefined })
  }
  return store.__now.lit
}

export async function lightAt(place: string, now: Date): Promise<Now> {
  const [lit, heard] = await Promise.all([litNow(now, place), isDemo() ? undefined : db().then((d) => heardAt(d, place, now))])
  return nowOf(lit.get(place), heard)
}
