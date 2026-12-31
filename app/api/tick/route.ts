import { bearerMatches } from '@/lib/auth.ts'
import { tick } from '@/lib/tick.ts'

/** For hosts that stop the app between requests: call this every minute from a scheduler. */
export async function POST(request: Request) {
  if (!process.env.APP_PASSWORD) return new Response('Not found', { status: 404 })
  if (!bearerMatches(request.headers.get('authorization'), 'CRON_SECRET')) return new Response('Unauthorized', { status: 401 })
  return Response.json({ alerts: await tick() })
}
