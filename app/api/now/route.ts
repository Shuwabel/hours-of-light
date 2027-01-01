import { lightAt } from '@/lib/now-source.ts'
import { places } from '@/lib/places.ts'

export async function GET(request: Request) {
  const place = new URL(request.url).searchParams.get('p') ?? ''
  if (!places().get(place)) return Response.json({ error: 'No such place' }, { status: 404 })
  const now = new Date()
  return Response.json({ at: now.toISOString(), ...(await lightAt(place, now)) }, { headers: { 'Cache-Control': 'public, max-age=20, s-maxage=30' } })
}
