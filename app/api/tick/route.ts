import { cronMatches } from '@/lib/auth.ts'
import { isDemo } from '@/lib/mode.ts'
import { tick } from '@/lib/tick.ts'

/** For hosts that stop the app between requests: called by the database's scheduler. */
export async function POST(request: Request) {
  if (isDemo()) return new Response('Not found', { status: 404 })
  if (!cronMatches(request.headers.get('authorization'))) return new Response('Unauthorized', { status: 401 })
  return Response.json({ alerts: await tick() })
}
