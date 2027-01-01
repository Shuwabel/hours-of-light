import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Bands } from '@/components/bands.tsx'
import { Frame } from '@/components/frame.tsx'
import { Info } from '@/components/info.tsx'
import { PlaceRows } from '@/components/place-rows.tsx'
import { UsualWindow } from '@/components/window.tsx'
import { companies, company, marketOf, statesOf } from '@/lib/companies.ts'
import { atlas } from '@/lib/figures.ts'
import { isDemo } from '@/lib/mode.ts'
import { pricesOf } from '@/lib/tariffs.ts'
import { between, evening, homesSaid, SURE } from '@/lib/view.ts'

export const revalidate = 3600
export const generateStaticParams = () => companies().map(({ id }) => ({ id }))
type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = company((await params).id)
  return c ? { title: `${c.short} | Up NEPA`, description: `The light ${c.name} delivers, by band, and what it charges.`, robots: { index: !isDemo() } } : {}
}

export default async function CompanyPage({ params }: Props) {
  const c = company((await params).id)
  if (!c) notFound()
  const { figures } = await atlas()
  const f = figures.get(`company:${c.id}`)
  const states = statesOf(c.id)
  const over = c.parent ? company(c.parent) : undefined
  const parts = companies().filter((s) => s.parent === c.id)
  const prices = pricesOf(c.id)
  const phone = c.phone ?? over?.phone
  const site = c.site ?? over?.site
  const regulators = [...new Map(states.map((s) => marketOf(s.id)!).filter((m) => m.regulator).map((m) => [m.regulator!, m.regulatorName ?? ''])).entries()]
  return (
    <Frame at={null}>
      <main className="place">
        <div className="col">
          <section className="block status" data-state={f ? undefined : 'silent'}>
            <nav className="trail" aria-label="Where this is"><Link href="/companies">Companies</Link>{over && <> / <Link href={`/companies/${over.id}`}>{over.short}</Link></>}</nav>
            <h1>{c.name}</h1>
            {f ? <><p className="key">{f.light}<small> h of light a day</small></p><p>{between(f)}</p></> : <p className="key none">Too few homes</p>}
          </section>
          <Bands bands={f?.bands ?? []} company={c.id} of={f && `${homesSaid(f.meters)} homes`} />
        </div>
        {f && (
          <section className="block wall" aria-labelledby="usual">
            <div className="wall-head">
              <div><h2 id="usual">Usual day</h2><p className="wall-figure">{evening(f).toFixed(1)}<small> of 5 h in the evening</small></p></div>
              <Info about="the usual day">Each pane is an hour. It is lit as far across as that hour had light over the last 90 days. Evening is 18:00 to 23:00.</Info>
            </div>
            <UsualWindow profile={f.profile} />
          </section>
        )}
        <div className="col">
          <section className="block" aria-labelledby="contact">
            <div className="head"><h2 id="contact">Contact</h2></div>
            <dl className="facts">
              {phone && <div><dt>Phone</dt><dd><a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a></dd></div>}
              {site && <div><dt>Site</dt><dd><a href={site}>{new URL(site).hostname.replace('www.', '')}</a></dd></div>}
              {!c.phone && over && <div><dt>Through</dt><dd>{over.short}</dd></div>}
              {regulators.map(([short, name]) => <div key={short}><dt>Regulator</dt><dd>{short}{name && <span>{name}</span>}</dd></div>)}
              {f && <div><dt>Certainty</dt><dd>{SURE[f.sure]}, {f.lines.toLocaleString('en-NG')} lines</dd></div>}
            </dl>
          </section>
          {prices && (
            <section className="block" aria-labelledby="prices">
              <div className="head"><h2 id="prices">Prices a kWh</h2><span>Homes, before VAT</span></div>
              <dl className="facts">{prices.list.map((p) => <div key={p.band}><dt>Band {p.band}</dt><dd><small>₦</small>{p.naira.toFixed(2)}</dd></div>)}</dl>
              <p className="note">Order {prices.list[0].order}{prices.of !== c.id && `, for ${company(prices.of)!.short}. The state may have set others`}</p>
            </section>
          )}
          {parts.length > 0 && (
            <section className="block" aria-labelledby="parts">
              <div className="head"><h2 id="parts">State companies</h2><span>{parts.length}</span></div>
              <dl className="facts">{parts.map((p) => <div key={p.id}><dt><Link href={`/companies/${p.id}`}>{p.short}</Link></dt><dd>{statesOf(p.id).map((s) => s.name).join(', ')}</dd></div>)}</dl>
            </section>
          )}
        </div>
        <section className="block wide" aria-labelledby="states">
          <div className="head"><h2 id="states">States</h2></div>
          <PlaceRows list={states.flatMap((place) => { const figure = figures.get(place.id); return figure ? [{ place, figure }] : [] })} />
        </section>
      </main>
    </Frame>
  )
}
