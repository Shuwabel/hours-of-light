import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { Frame } from '@/components/frame.tsx'
import { HomeForm, KeyForm } from '@/components/home-form.tsx'
import { db } from '@/lib/db.ts'
import { readDemo } from '@/lib/demo-cookie.ts'
import { BANDS, PROMISE } from '@/lib/figure.ts'
import { canLiveIn, homeOf } from '@/lib/homes.ts'
import { isDemo } from '@/lib/mode.ts'
import { places, whereabouts } from '@/lib/places.ts'
import { requireUser } from '@/lib/session.ts'

export const metadata: Metadata = { title: 'My home | Up NEPA', robots: { index: false } }

export default async function HomePage({ searchParams }: { searchParams: Promise<{ place?: string }> }) {
  const demo = isDemo()
  const user = demo ? null : await requireUser()
  const home = user ? await homeOf(await db(), user.id) : (await readDemo(new Date())).home
  const asked = (await searchParams).place
  const place = places().get(typeof asked === 'string' && canLiveIn(asked) ? asked : home?.place ?? '')
  const head = await headers()
  const host = head.get('host') ?? 'localhost:3000'
  const address = `${/^(localhost|127\.)/.test(host) ? 'http' : 'https'}://${host}/api/checkin`
  return (
    <Frame at="/my" search={false}>
      <main className="login add-home">
        <HomeForm first={place && place.id ? { id: place.id, name: place.name, where: whereabouts(place) } : null} band={home?.band ?? null} has={home !== null} address={address}
          bands={BANDS.map((band) => ({ band, hours: PROMISE[band] }))} />
        {user && home && <section className="block new-key"><KeyForm address={address} /></section>}
      </main>
    </Frame>
  )
}
