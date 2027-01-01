import { atlas } from '@/lib/figures.ts'
import { KIND_NAMES, whereabouts } from '@/lib/places.ts'
import { search } from '@/lib/search.ts'

export interface Result { id: string; name: string; where: string; kind: string; light: number | null }

export async function GET(request: Request) {
  const text = new URL(request.url).searchParams.get('q') ?? ''
  return Response.json(await results(text), { headers: { 'Cache-Control': 'public, max-age=600, s-maxage=86400' } })
}

async function results(text: string): Promise<Result[]> {
  const { figures } = await atlas()
  return search(text, 8, (p) => Math.min(12, Math.log2(1 + (figures.get(p.id)?.meters ?? 0)))).map(({ place }) => ({
    id: place.id, name: place.name, where: whereabouts(place), kind: KIND_NAMES[place.kind], light: figures.get(place.id)?.light ?? null }))
}
