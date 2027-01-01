import { atlas } from '@/lib/figures.ts'
import { paneMap } from '@/lib/map.ts'
import { places } from '@/lib/places.ts'
import { between } from '@/lib/view.ts'

export const dynamic = 'force-static'
export const revalidate = 3600

/** The panes of the map for the browser, to find the one under the finger: [id, name, state, hours, range, outline]. */
export async function GET() {
  const { figures } = await atlas()
  const { panes } = await paneMap()
  return Response.json(panes.map((p) => { const f = figures.get(p.id); return [p.id, p.name, places().get(p.id.split('/')[0])!.name, p.light, f ? between(f) : null, p.d] }))
}
