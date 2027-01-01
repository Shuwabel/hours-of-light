import type { Metadata } from 'next'
import Link from 'next/link'
import { Frame } from '@/components/frame.tsx'
import { MiniUsual } from '@/components/raster.tsx'
import { companies, statesOf } from '@/lib/companies.ts'
import { atlas } from '@/lib/figures.ts'
import { homesSaid, verdictSaid } from '@/lib/view.ts'

export const revalidate = 600
export const metadata: Metadata = { title: 'Electricity companies | Up NEPA', description: 'Every distribution company in Nigeria, the states it serves and the light it delivers.' }

export default async function Companies() {
  const { figures } = await atlas()
  const all = companies()
  // The companies that the market began with, each followed by those that came out of it.
  const rows = all.filter((c) => !c.parent).flatMap((c) => [c, ...all.filter((s) => s.parent === c.id)])
  return (
    <Frame at={null}>
      <main className="companies">
        <section className="block">
          <div className="head"><h1>Electricity companies</h1><span>{rows.length}</span></div>
          <table>
            <thead><tr><th scope="col">Company</th><th scope="col">States</th><th scope="col">Light a day</th><th scope="col">Band A</th><th scope="col">Homes</th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const f = figures.get(`company:${c.id}`)
                const a = f?.bands.find((b) => b.band === 'A')
                return (
                  <tr key={c.id} data-part={c.parent ? true : undefined}>
                    <th scope="row"><Link href={`/companies/${c.id}`}>{f ? <MiniUsual profile={f.profile} /> : <i className="mini" />}<span><strong>{c.short}</strong><span>{c.name}</span></span></Link></th>
                    <td>{statesOf(c.id).map((s) => (s.id === 'fct' ? 'FCT' : s.name)).join(', ')}</td>
                    <td>{f ? <b>{f.light}<small> h</small></b> : '–'}</td>
                    <td>{a ? <>{a.light} of 20 h <span className="verdict" data-verdict={a.verdict}>{verdictSaid(a)}</span></> : '–'}</td>
                    <td>{f ? homesSaid(f.meters) : '–'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      </main>
    </Frame>
  )
}
