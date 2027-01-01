import { mapPicture } from '@/lib/map-picture.ts'
import { shadeOf } from '@/lib/map.ts'

export const dynamic = 'force-static'
export const revalidate = 600

/** Hours of light a day. */
export const GET = async () => new Response(await mapPicture((p) => shadeOf(p.light)), {
  headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=600, stale-while-revalidate=86400' } })
