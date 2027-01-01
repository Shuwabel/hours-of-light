import { addHome } from '../lib/homes.ts'
import { openEmbedded, type Db } from '../lib/db.ts'
import { fingerprint } from '../lib/auth.ts'

/** A database with one home, whose meter is called "m". */
export async function withHome(device = 'm', db?: Db): Promise<Db> {
  const store = db ?? (await openEmbedded())
  await plug(store, device)
  return store
}

/** A home without the work of signing up: the password is never used. */
export async function plug(db: Db, device: string, place = 'fct/abuja-municipal/gwarinpa', band: string | null = 'A', placed = new Date('2026-01-01T00:00:00Z'), area = true) {
  const [{ id }] = await db.query<{ id: string }>(`insert into users (email, password, recovery) values ($1, 'x', 'x') returning id`, [`${device}@example.com`])
  await db.query('insert into meters (device, user_id, key, place, band, placed_at) values ($1, $2, $3, $4, $5, $6)', [device, id, fingerprint(`key-${device}`), place, band, placed])
  await db.query(`insert into consents (user_id, kind, given, wording) values ($1, 'area', $2, 'test')`, [id, area])
  return id
}
export { addHome }
