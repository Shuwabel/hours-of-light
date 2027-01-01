import { exportAccount, tooMany } from '@/lib/accounts.ts'
import { db } from '@/lib/db.ts'
import { isDemo } from '@/lib/mode.ts'
import { currentUser } from '@/lib/session.ts'
import { HOUR, dayKey } from '@/lib/time.ts'

/** Everything the app holds about whoever is signed in, as a file. */
export async function GET() {
  if (isDemo()) return new Response('Not found', { status: 404 })
  const user = await currentUser()
  if (!user) return new Response('Sign in first', { status: 401 })
  const store = await db()
  const now = new Date()
  if (await tooMany(store.query, 'export', user.id, 10, now, HOUR)) return new Response('Too many downloads. Wait an hour', { status: 429 })
  const parts = exportAccount(store, user.id)
  const body = new ReadableStream<Uint8Array>({
    async pull(out) { const { value, done } = await parts.next(); if (done) out.close(); else out.enqueue(new TextEncoder().encode(value)) },
  })
  return new Response(body, {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="hours-of-light-${dayKey(now)}.json"`, 'Cache-Control': 'private, no-store' } })
}
