import { atlas } from '@/lib/figures.ts'
import { litNow } from '@/lib/now-source.ts'
import { nowOf } from '@/lib/now.ts'
import { places } from '@/lib/places.ts'

export const dynamic = 'force-static'
export const revalidate = 120

export interface NowMap { at: string; /** Homes with light in the whole country, in percent. */ country: number | null; /** The same for each LGA that has a figure. */ lgas: Record<string, number> }

export async function GET() {
  const now = new Date()
  const [{ figures }, lit] = await Promise.all([atlas(), litNow(now)])
  const lgas = places().all.filter((p) => p.kind === 'lga' && figures.has(p.id)).flatMap((p): [string, number][] => {
    const { share } = nowOf(lit.get(p.id))
    return share === null ? [] : [[p.id, share]]
  })
  return Response.json({ at: now.toISOString(), country: nowOf(lit.get('')).share, lgas: Object.fromEntries(lgas) } satisfies NowMap, { headers: { 'Cache-Control': 'public, max-age=60' } })
}
