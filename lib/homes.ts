import type { Db } from './db.ts'
import { fingerprint, randomKey } from './auth.ts'
import type { Band } from './figure.ts'
import { places } from './places.ts'

export interface Home { device: string; place: string; band: Band | null; placed_at: Date; seen_at: Date | null }

/** Homes are put where neighbours are: in a town, an area or an estate, or in an LGA when nothing smaller is listed. */
export const canLiveIn = (id: string) => {
  const kind = places().get(id)?.kind
  return kind !== undefined && kind !== 'country' && kind !== 'state'
}

export async function homeOf(db: Db, user: string): Promise<Home | null> {
  const [home] = await db.query<Home>('select device, place, band, placed_at, seen_at from meters where user_id = $1', [user])
  return home ?? null
}

/** Gives a home its meter and key. The key is shown once; only its fingerprint is kept. */
export async function addHome(db: Db, user: string, place: string, band: Band | null, now: Date): Promise<{ device: string; key: string } | null> {
  if (!canLiveIn(place)) throw new Error('unknown place')
  const [device, key] = [`home-${randomKey(9).replace(/[^\w]/g, '0')}`, randomKey()]
  const made = await db.query('insert into meters (device, user_id, key, place, band, placed_at) values ($1, $2, $3, $4, $5, $6) on conflict (user_id) do nothing returning 1', [
    device, user, fingerprint(key), place, band, now])
  return made.length ? { device, key } : null
}

/** A new key; the old one stops working at once. */
export async function newKey(db: Db, user: string): Promise<string | null> {
  const key = randomKey()
  return (await db.query('update meters set key = $2 where user_id = $1 returning 1', [user, fingerprint(key)])).length ? key : null
}

/** Another place, or another band on the bill. After a move, only days at the new place count for it. */
export async function moveHome(db: Db, user: string, place: string, band: Band | null, now: Date): Promise<void> {
  if (!canLiveIn(place)) throw new Error('unknown place')
  await db.query('update meters set placed_at = case when place = $2 then placed_at else $4 end, place = $2, band = $3 where user_id = $1', [user, place, band, now])
}

export async function meterOfKey(db: Db, key: string | null): Promise<string | null> {
  if (!key || key.length > 100) return null
  return (await db.query<{ device: string }>('select device from meters where key = $1', [fingerprint(key)]))[0]?.device ?? null
}
