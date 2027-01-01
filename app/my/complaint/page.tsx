import type { Metadata } from 'next'
import Link from 'next/link'
import { LetterForm } from '@/components/letter-form.tsx'
import { MyFrame } from '@/components/my-frame.tsx'
import { Info } from '@/components/info.tsx'
import { company, companyAt, marketOf } from '@/lib/companies.ts'
import { caseOf, letter } from '@/lib/complaint.ts'
import { PROMISE } from '@/lib/figure.ts'
import { isDemo } from '@/lib/mode.ts'
import { places } from '@/lib/places.ts'
import { source } from '@/lib/source.ts'
import { addDays, dateShort, dayStart, span } from '@/lib/time.ts'

export const metadata: Metadata = { title: 'Complaint letter', robots: { index: false } }

export default async function Complaint() {
  const now = new Date()
  const data = await source(now)
  const today = dayStart(now)
  const { band, place } = data.home
  const first = (await data.firstDay()) ?? today
  const from = new Date(Math.max(addDays(today, -30).getTime(), addDays(first, 1).getTime()))
  const [days, outages] = from < today ? await Promise.all([data.days(from, today), data.outagesBetween(from, today)]) : [[], []]
  const found = band && caseOf(days, outages, band)
  const at = places().get(place)!
  const own = company(companyAt(place) ?? '')
  const over = own?.parent ? company(own.parent) : undefined
  const phone = own?.phone ?? over?.phone
  const site = own?.site ?? over?.site
  const market = marketOf(place)
  return (
    <MyFrame at="/my/complaint" home={data.home}>
      <main className="complaint">
        <div className="col">
          <section className="block status" data-state={found && !found.kept ? 'out' : 'silent'}>
            <h1>{!band ? 'No band chosen' : !found ? 'Too few days' : found.kept ? `Band ${band} kept` : `Band ${band} not kept`}</h1>
            {found ? <><p className="key">{found.average.toFixed(1)}<small> of {PROMISE[found.band]} h a day</small></p><p>{dateShort(found.from)} to {dateShort(found.to)}</p></>
              : <p>{band ? 'A letter needs 7 whole days of readings' : 'The band stands on the bill'}</p>}
            {!band && <div className="actions"><Link className="button main" href="/my/home">Choose the band</Link></div>}
          </section>
          {found && (
            <section className="block" aria-labelledby="record">
              <div className="head"><h2 id="record">Record</h2><span>{found.days} days</span></div>
              <dl className="facts">
                <div><dt>Days under {PROMISE[found.band]} h</dt><dd>{found.under}</dd></div>
                <div><dt>Longest run of them</dt><dd>{found.run ? `${found.run} ${found.run === 1 ? 'day' : 'days'}` : '–'}</dd></div>
                <div><dt>Outages</dt><dd>{found.outages}</dd></div>
                <div><dt>Longest outage</dt><dd>{found.longest ? <>{span(found.longest.ms)}<span>from {dateShort(found.longest.at)}</span></> : '–'}</dd></div>
              </dl>
            </section>
          )}
          <section className="block" aria-labelledby="send">
            <div className="head"><h2 id="send">Send to<Info about="where to send it">First to the company. Keep its complaint number. If it does not settle the matter, take the letter and the number to the regulator.</Info></h2></div>
            <dl className="facts">
              <div><dt>{own ? <Link href={`/companies/${own.id}`}>{own.short}</Link> : 'Company'}</dt><dd>{phone ? <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{phone}</a> : own ? '–' : 'On your bill'}</dd></div>
              {site && <div><dt>Site</dt><dd><a href={site}>{new URL(site).hostname.replace('www.', '')}</a></dd></div>}
              {market?.regulator && <div><dt>Regulator</dt><dd>{market.regulator}{market.regulatorName && <span>{market.regulatorName}</span>}</dd></div>}
            </dl>
          </section>
        </div>
        {found && !found.kept && <LetterForm text={letter(found, at.name, own ? `${own.name} (${own.short})` : 'my electricity company', isDemo())} />}
      </main>
    </MyFrame>
  )
}
