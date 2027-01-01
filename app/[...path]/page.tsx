import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Frame } from '@/components/frame.tsx'
import { PlaceView } from '@/components/place-view.tsx'
import { atlas } from '@/lib/figures.ts'
import { isDemo } from '@/lib/mode.ts'
import { places, whereabouts, type Place } from '@/lib/places.ts'

// Each page is made when somebody first asks for it, and again after ten minutes.
export const revalidate = 600
export const generateStaticParams = () => []

type Props = { params: Promise<{ path: string[] }> }
async function placeOf({ params }: Props): Promise<Place | undefined> {
  const { path } = await params
  return path.length <= 3 ? places().get(path.join('/')) : undefined
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const place = await placeOf(props)
  if (!place) return {}
  const figure = (await atlas()).figures.get(place.id)
  const name = [place.name, whereabouts(place)].filter(Boolean).join(', ')
  return {
    title: `${place.name} | Up NEPA`,
    description: `Hours of light in ${name}, against the band it is billed for.`,
    alternates: { canonical: `/${place.id}` },
    // Generated hours under the name of a real place do not belong in search engines.
    robots: { index: !isDemo() && figure !== undefined },
  }
}

export default async function PlacePage(props: Props) {
  const place = await placeOf(props)
  if (!place) notFound()
  return <Frame at={null}><PlaceView place={place} /></Frame>
}
