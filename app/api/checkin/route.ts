import { bearerMatches } from '@/lib/auth.ts'
import { checkIn, parseCheckIn } from '@/lib/checkin.ts'
import { db } from '@/lib/db.ts'
import { push } from '@/lib/push.ts'
import { meterId } from '@/lib/settings.ts'

const MAX_BYTES = 64_000

export async function POST(request: Request) {
  if (!process.env.APP_PASSWORD) return new Response('Not found', { status: 404 })
  if (!bearerMatches(request.headers.get('authorization'), 'METER_KEY')) return new Response('Unauthorized', { status: 401 })
  if (Number(request.headers.get('content-length') ?? MAX_BYTES + 1) > MAX_BYTES) return new Response('Too large', { status: 413 })

  const now = new Date()
  const input = parseCheckIn(await request.json().catch(() => null), now)
  if (typeof input === 'string') return Response.json({ error: input }, { status: 400 })
  if (input.device !== meterId()) return Response.json({ error: 'unknown meter' }, { status: 403 })

  const store = await db()
  const result = await checkIn(store, input, now)
  if (!result.ok) return Response.json({ next: result.next }, { status: 409 })
  await push(store, result.alerts)
  return Response.json({ next: result.next })
}
