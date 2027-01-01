import type { Metadata } from 'next'
import Link from 'next/link'
import { Frame } from '@/components/frame.tsx'
import { REPO } from '@/lib/site.ts'
import { BANDS, PROMISE, RULES } from '@/lib/figure.ts'
import { dataFile } from '@/lib/places.ts'
import { isDemo } from '@/lib/mode.ts'
import { NOW } from '@/lib/now.ts'

export const metadata: Metadata = { title: 'How the hours are worked out', description: 'From a meter in a socket to the hours of light of an area: what counts, how few homes are too few, and how bad meters are kept out.' }

interface About { homes: number; counted: number; lines: number; left: { new: number; backup: number; odd: number } }
const n = (value: number) => value.toLocaleString('en-NG')

/** Four homes on one day, for the drawing: hours without light. */
const DAY: { name: string; out: [number, number][]; mine?: 'off' | 'on' }[] = [
  { name: 'Home 1', out: [[5, 9], [17, 22]] },
  { name: 'Home 2', out: [[5, 9], [17, 22]] },
  { name: 'Home 3', out: [[5, 9], [12, 14], [17, 22]], mine: 'off' },
  { name: 'Home 4', out: [[5, 9]], mine: 'on' },
  { name: 'The line', out: [[5, 9], [17, 22]] },
]
const OWN: Record<string, [number, number]> = { off: [12, 14], on: [17, 22] }

function LineDrawing() {
  return (
    <figure className="line-drawing">
      <ul>
        {DAY.map(({ name, out, mine }) => (
          <li key={name} data-sum={name === 'The line' || undefined}>
            <span>{name}</span>
            <svg viewBox="0 0 240 16" preserveAspectRatio="none" aria-hidden="true">
              <rect className="mini-on" width="240" height="16" />
              {out.map(([a, b]) => <rect key={a} className="mini-out" x={a * 10} width={(b - a) * 10} height="16" />)}
              {mine && <rect className="struck" x={OWN[mine][0] * 10} width={(OWN[mine][1] - OWN[mine][0]) * 10} height="16" />}
            </svg>
          </li>
        ))}
      </ul>
      <figcaption>Home 3 ran out of units at noon and Home 4 ran a generator in the evening. Both stretches (red) are struck out.</figcaption>
    </figure>
  )
}

export default function Method() {
  const about = isDemo() ? (JSON.parse(dataFile('figures.json')) as About) : null
  const check = about && (JSON.parse(dataFile('check.json')) as { lgas: number; typical: number; worst: number })
  const share = (x: number) => `${((x / about!.homes) * 100).toFixed(1)}%`
  return (
    <Frame at="/method">
      <main className="method">
        <nav className="block contents" aria-label="On this page">
          <ul>
            {[['hours', 'The hours'], ['lines', 'Lines, not homes'], ['few', 'How few is too few'], ['out', 'Meters left out'], ['band', 'Against the band'], ['now', 'Light now'], ['home', 'Your home stays private'], ...(about ? [['generated', 'Real and generated']] : []), ['sources', 'Sources']].map(([id, name]) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}
          </ul>
        </nav>
        <article className="block prose">
          <h1>How the hours are worked out</h1>

          <section id="hours">
            <h2>The hours</h2>
            <p>A small meter in the house reports every ten seconds and keeps a record of every minute. A minute with a record had light. A minute missing from the meter’s own memory had none. When only the internet was down, the meter sends the minutes later; if they are lost, they count as unknown, not as dark.</p>
            <p>The figure of an area is its hours of light a day over the last {RULES.recent} days. A day counts when at least {RULES.knownDay * 100}% of it is known, and a new home counts after {RULES.newcomer} such days. Outages shorter than {RULES.shortest} minutes are not counted as outages, as in the common standard (IEEE 1366).</p>
          </section>

          <section id="lines">
            <h2>Lines, not homes</h2>
            <p>Homes on one line lose their light together. Ten of them tell you about one line, not ten. So meters that go dark at the same times are put together, the middle home speaks for each line, and the area’s figure is the average over its lines. With {RULES.trimFrom} lines or more, the tenth with the most light and the tenth with the least are left out.</p>
            <LineDrawing />
          </section>

          <section id="few">
            <h2>How few is too few</h2>
            <p>With fewer than {RULES.fewest} homes there is no figure. The page then shows the next larger area that has one, and says so.</p>
            <div className="scroll"><table>
              <thead><tr><th scope="col">Certainty</th><th scope="col">Homes</th><th scope="col">Lines</th><th scope="col">Right to within</th></tr></thead>
              <tbody>
                <tr><th scope="row">Good</th><td>{RULES.good.homes} or more</td><td>{RULES.good.lines} or more</td><td>{RULES.good.margin} hours</td></tr>
                <tr><th scope="row">Fair</th><td>{RULES.fair.homes} or more</td><td>{RULES.fair.lines} or more</td><td>{RULES.fair.margin} hours</td></tr>
                <tr><th scope="row">Low</th><td>{RULES.fewest} or more</td><td>Any</td><td>More than {RULES.fair.margin} hours, or not known</td></tr>
              </tbody>
            </table></div>
            <p>“Between 13 and 17 h” means: if other homes of the area had been measured, the figure would have landed in there 95 times out of 100. Homes that join are not a random pick of the area, and no margin can show that.</p>
          </section>

          <section id="out">
            <h2>Meters left out</h2>
            <ul>
              <li><strong>A tripped switch or an empty prepaid meter.</strong> The house is dark and its line is not. When three of four neighbours on the line say otherwise, the hour is struck out for that house.</li>
              <li><strong>A generator or an inverter.</strong> The house has light while its line has none, or while the whole country is dark after the national grid failed. Its hours are struck out, or the meter is left out.</li>
              <li><strong>An invented meter.</strong> It agrees with nobody. It makes a line of its own, which weighs a third of a full one until two more homes agree with it. A meter at odds with its line for more than {RULES.odd * 100}% of the time is left out.</li>
              <li><strong>More than one meter in a home.</strong> An account has one home and one key.</li>
            </ul>
            <p>What this cannot stop: three or more people who invent the same outages in the same area. They would count as one line.</p>
          </section>

          <section id="band">
            <h2>Against the band</h2>
            <p>The electricity company bills every feeder by a band with a promise of hours a day, averaged over a month.</p>
            <ul className="promises">{BANDS.map((b) => <li key={b}><span className="letter" data-band={b}>{b}</span>{PROMISE[b]} h</li>)}</ul>
            <p>“Kept” and “short” are only said when the whole range of the figure lies on one side of the promise. Otherwise it says “unclear”. The band is the one on the resident’s bill, and a house is compared with its neighbours before anything counts against the company.</p>
          </section>

          <section id="now">
            <h2>Light now</h2>
            <p>Whether an area has light at this moment comes from its meters: on when four of five homes have light, out when four of five have none, otherwise partly on. From {RULES.spreadFrom} homes on, the share is shown in steps of 20%.</p>
            <p>Where there are fewer than {RULES.fewest} homes, people can say it. At least {NOW.reporters} have to report within two hours and {NOW.agree * 100}% of them have to agree. Each person counts once. A report is easy to invent, so it never changes the hours of light.</p>
          </section>

          <section id="home">
            <h2>Your home stays private</h2>
            <p>Outage times can show when a house is empty. No page shows one home, its use of electricity or where it stands. An area needs {RULES.fewest} homes, hours are whole numbers, the usual day is shown in steps of {RULES.step.few}% below {RULES.spreadFrom} homes and {RULES.step.many}% above, and small numbers of homes read “{RULES.fewest} to 9”.</p>
            <p>An area is also held back when its neighbours or the place around it would give away the few homes between them. Figures of real homes move on once a week, so nobody can read off one day. Hours count towards an area only with the owner’s consent, which can be taken back in Settings. More in <Link href="/privacy">Privacy</Link>.</p>
          </section>

          {about && (
            <section id="generated">
              <h2>Real and generated</h2>
              <div className="scroll"><table>
                <thead><tr><th scope="col">Real</th><th scope="col">Generated</th></tr></thead>
                <tbody><tr>
                  <td>States, local governments, towns, areas and estates<br />Companies, regulators and the states they serve<br />Feeders and their bands, where the regulator lists them<br />Promises and prices<br />The days the national grid failed in 2026</td>
                  <td>Every home and meter<br />All hours, outages and voltages<br />Which band a home is on, where no feeder is listed<br />So every figure of an area or a company</td>
                </tr></tbody>
              </table></div>
              <p>There are {n(about.homes)} generated homes on {n(about.lines)} lines, each with a year of hours. Their level follows published numbers: hours by band from the Lagos regulator, outages from the national household survey. Some lines fall far short of their band on purpose, and some homes have generators, inverters, lost records or invented data, so that the rules have something to catch.</p>
              <p>Caught in that year: {n(about.left.backup)} homes with their own power or invented hours ({share(about.left.backup)}), and {n(about.left.new)} too new to count ({share(about.left.new)}). For {check!.lgas} local governments the figures were held against the known truth: usually {check!.typical} hours off, and {check!.worst} at worst. Real homes will be less tidy.</p>
              <p><a href={`${REPO}/blob/main/docs/generated-data.md`}>How the homes are generated</a></p>
            </section>
          )}

          <section id="sources">
            <h2>Sources</h2>
            <dl className="sources">
              <div><dt>Borders</dt><dd><a href="https://www.geoboundaries.org">geoBoundaries</a>, from GRID3 Nigeria. CC BY 4.0</dd></div>
              <div><dt>Towns, areas, estates</dt><dd><a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, ODbL. <a href="https://www.geonames.org">GeoNames</a>, CC BY 4.0. <a href="https://www.wikidata.org">Wikidata</a>, CC0</dd></div>
              <div><dt>Feeders and bands</dt><dd>Orders of <a href="https://nerc.gov.ng">NERC</a>, collected in <a href="https://doi.org/10.5281/zenodo.23675284">naija-grid</a> by Olamilekan Busari. CC BY 4.0</dd></div>
              <div><dt>Prices</dt><dd>Orders of NERC and of the Enugu regulator, each named in the <a href={`${REPO}/blob/main/data/tariffs.json`}>price list</a></dd></div>
              <div><dt>Hours of supply</dt><dd>Lagos State Electricity Regulatory Commission, National Bureau of Statistics and others, in the <a href={`${REPO}/tree/main/docs/research`}>research notes</a></dd></div>
            </dl>
            <p>Estates are thin: open sources name about 350 in the whole country. A missing one can be added to OpenStreetMap.</p>
          </section>
        </article>
      </main>
    </Frame>
  )
}
