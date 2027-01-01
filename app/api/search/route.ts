import { atlas } from '@/lib/figures.ts'
import { search } from '@/lib/search.ts'
import { toResult, type Result } from '@/lib/view.ts'

export async function GET(request: Request) {
  const text = new URL(request.url).searchParams.get('q') ?? ''
  return Response.json(await results(text), { headers: { 'Cache-Control': 'public, max-age=600, s-maxage=600' } })
}

async function results(text: string): Promise<Result[]> {
  const { figures } = await atlas()
  return search(text, 8, (p) => Math.min(12, Math.log2(1 + (figures.get(p.id)?.meters ?? 0)))).map(({ place }) => toResult(place, figures))
}
