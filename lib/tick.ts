import { noticeSilence } from './checkin.ts'
import { db } from './db.ts'
import { push } from './push.ts'
import { rollUp } from './rollup.ts'

export async function tick(): Promise<number> {
  const store = await db()
  const now = new Date()
  const silent = await noticeSilence(store, now)
  for (const { device, alert } of silent) await push(store, device, [alert])
  await rollUp(store, now)
  return silent.length
}
