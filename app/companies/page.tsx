import type { Metadata } from 'next'
import Link from 'next/link'
import { Frame } from '@/components/frame.tsx'
import { Info } from '@/components/info.tsx'
import { MiniUsual } from '@/components/raster.tsx'
import { companies, company, statesOf } from '@/lib/companies.ts'
import { atlas } from '@/lib/figures.ts'
import { isDemo } from '@/lib/mode.ts'
import { homesSaid, keptShare, verdictSaid } from '@/lib/view.ts'

export const revalidate = 600
export const metadata: Metadata = { title: 'Electricity companies', description: 'Every distribution company in Nigeria by how much of the promised light it delivers, with its states and phone number.' }

export default async function Companies() {
  const { figures, to } = await atlas()
  const rows = companies().map((c) => {
    const f = figures.get(`company:${c.id}`)
    const [last, now] = f ? f.months.filter((m) => m !== null).slice(-2) : []
    return { c, f, kept: f ? keptShare(f) : null, more: last === undefined || now === undefined ? null : now - last }
  }).sort((a, b) => (b.kept ?? -1) - (a.kept ?? -1) || (b.f?.light ?? 0) - (a.f?.light ?? 0) || (a.c.short < b.c.short ? -1 : 1))
  const monthBefore = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(to.getFullYear(), to.getMonth() - 1, 1)))
  return (
    <Frame at={null}>
      <main className="companies">
        <section className="block">
          <div className="head"><h1>Electricity companies</h1><span>{isDemo() ? 'From generated homes, not a real ranking' : 'Most of the promise kept first'}</span></div>
          <table>
            <thead><tr>
              <th scope="col"><span className="sr">Place</span></th><th scope="col">Company</th><th scope="col">States</th>
              <th scope="col">Promise kept<Info about="promise kept">How much of the hours promised to its bands a company delivered over the last 90 days. Every home counts once. More light than promised in one band does not make up for less in another.</Info></th>
              <th scope="col">Light a day</th><th scope="col">Since {monthBefore}</th><th scope="col">Band A</th><th scope="col">Homes</th><th scope="col">Phone</th>
            </tr></thead>
            <tbody>
              {rows.map(({ c, f, kept, more }, i) => {
                const a = f?.bands.find((b) => b.band === 'A')
                const over = c.parent ? company(c.parent) : undefined
                const phone = c.phone ?? over?.phone
                return (
                  <tr key={c.id}>
                    <td className="rank">{kept === null ? '–' : i + 1}</td>
                    <th scope="row"><Link href={`/companies/${c.id}`}>{f ? <MiniUsual profile={f.profile} /> : <i className="mini" />}<span><strong>{c.short}</strong><span>{over ? `${c.name}, formerly ${over.short}` : c.name}</span></span></Link></th>
                    <td>{statesOf(c.id).map((s) => (s.id === 'fct' ? 'FCT' : s.name)).join(', ')}</td>
                    <td>{kept === null ? 'Too few homes' : <div className="kept"><b>{kept}<small>%</small></b><i><u style={{ width: `${kept}%` }} /></i></div>}</td>
                    <td>{f ? <b>{f.light}<small> h</small></b> : '–'}</td>
                    <td data-more={more === null ? undefined : Math.sign(more)}>{more === null ? '–' : more > 0 ? `+${more} h` : more < 0 ? `−${-more} h` : 'Same'}</td>
                    <td>{a ? <>{a.light} of 20 h <span className="verdict" data-verdict={a.verdict}>{verdictSaid(a)}</span></> : '–'}</td>
                    <td>{f ? homesSaid(f.meters) : '–'}</td>
                    <td>{phone ? <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a> : '–'}</td>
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
