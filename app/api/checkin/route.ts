import { bearer } from '@/lib/auth.ts'
import { checkIn, parseCheckIn } from '@/lib/checkin.ts'
import { db } from '@/lib/db.ts'
import { meterOfKey } from '@/lib/homes.ts'
import { isDemo } from '@/lib/mode.ts'
import { push } from '@/lib/push.ts'

const MAX_BYTES = 64_000

export async function POST(request: Request) {
  if (isDemo()) return new Response('Not found', { status: 404 })
  const store = await db()
  // The key alone says which meter this is.
  const device = await meterOfKey(store, bearer(request.headers.get('authorization')))
  if (!device) return new Response('Unauthorized', { status: 401 })
  if (Number(request.headers.get('content-length') ?? MAX_BYTES + 1) > MAX_BYTES) return new Response('Too large', { status: 413 })

  const now = new Date()
  const input = parseCheckIn(await request.json().catch(() => null), now)
  if (typeof input === 'string') return Response.json({ error: input }, { status: 400 })
  if (input.device !== device) return Response.json({ error: 'this key belongs to another meter' }, { status: 403 })

  const result = await checkIn(store, input, now)
  if (!result.ok) return Response.json({ next: result.next }, { status: result.soon ? 429 : 409 })
  await push(store, device, result.alerts)
  return Response.json({ next: result.next })
}
