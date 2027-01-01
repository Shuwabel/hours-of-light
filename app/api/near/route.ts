import { atlas } from '@/lib/figures.ts'
import { places } from '@/lib/places.ts'
import { closest, toResult } from '@/lib/view.ts'

/** The places around a position. It comes in the body, so that it stands in no address and no log, and is not kept. */
export async function POST(request: Request) {
  const at = await request.json().catch(() => null) as { lat?: unknown; lng?: unknown } | null
  const [lat, lng] = [Number(at?.lat ?? NaN), Number(at?.lng ?? NaN)]
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return Response.json({ error: 'No position' }, { status: 400 })
  const { figures } = await atlas()
  return Response.json(closest(places().all, { lat, lng }).map((p) => toResult(p, figures)), { headers: { 'Cache-Control': 'no-store' } })
}
