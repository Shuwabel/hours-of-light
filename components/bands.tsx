import { PROMISE, type Figure } from '@/lib/figure.ts'
import { priceOf } from '@/lib/tariffs.ts'
import { homesSaid, verdictSaid } from '@/lib/view.ts'
import { Info } from './info.tsx'

/** What each band is promised and what it got. The mark on the bar is the promise. */
export function Bands({ of, bands, company = null, title = 'Bands' }: { of?: string; bands: Figure['bands']; company?: string | null; title?: string }) {
  return (
    <section className="block bands" aria-labelledby="bands">
      <div className="head">
        <h2 id="bands">{title}<Info about="bands">
          The electricity company puts every feeder in a band and bills by it. Band A is promised 20 hours of light a day, B 16, C 12, D 8 and E 4. Your band is on your bill.
        </Info></h2>
        {of && <span>{of}</span>}
      </div>
      {bands.length ? (
        <ul>
          {bands.map((b) => {
            const price = priceOf(company, b.band)
            return (
              <li key={b.band} title={`${homesSaid(b.meters)} homes`}>
                <span className="letter" data-band={b.band}>{b.band}</span>
                <div className="promise" role="img" aria-label={`Band ${b.band}: ${b.light} hours, promised ${PROMISE[b.band]}`}>
                  <i style={{ width: `${b.light / 0.24}%` }} /><b style={{ left: `${PROMISE[b.band] / 0.24}%` }} />
                </div>
                <p><strong>{b.light}</strong> of {PROMISE[b.band]} h</p>
                <p className="verdict" data-verdict={b.verdict}>{verdictSaid(b)}</p>
                {price && <p className="price">₦{price.naira.toFixed(2)} a kWh</p>}
              </li>
            )
          })}
        </ul>
      ) : <p className="empty">Too few homes in any one band</p>}
    </section>
  )
}
