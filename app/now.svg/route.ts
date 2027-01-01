import { mapPicture } from '@/lib/map-picture.ts'
import { litNow } from '@/lib/now-source.ts'
import { nowOf } from '@/lib/now.ts'

export const dynamic = 'force-static'
export const revalidate = 120

/** The same window, each pane as bright as the share of its homes with light at this moment. */
export async function GET() {
  const lit = await litNow(new Date())
  const shade = (id: string) => { const { share } = nowOf(lit.get(id)); return share === null ? null : share / 20 }
  return new Response(await mapPicture((p) => (p.light === null ? null : shade(p.id))), { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=60' } })
}
