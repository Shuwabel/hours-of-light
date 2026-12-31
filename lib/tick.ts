import { noticeSilence } from './checkin.ts'
import { db } from './db.ts'
import { push } from './push.ts'
import { meterId } from './settings.ts'

export async function tick(): Promise<number> {
  const store = await db()
  const alerts = await noticeSilence(store, meterId(), new Date())
  await push(store, alerts)
  return alerts.length
}
