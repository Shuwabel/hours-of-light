import type { Metadata } from 'next'
import { Frame } from '@/components/frame.tsx'
import { RULES } from '@/lib/figure.ts'
import { isDemo } from '@/lib/mode.ts'
import { KEEP } from '@/lib/rollup.ts'
import { SESSION_DAYS } from '@/lib/auth.ts'
import { DAY } from '@/lib/time.ts'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Privacy' }

export default function Privacy() {
  const [name, contact] = [process.env.OPERATOR_NAME, process.env.OPERATOR_CONTACT]
  return (
    <Frame at={null}>
      <main className="text">
        <article className="block prose">
          <h1>Privacy</h1>
          {isDemo() ? (
            <>
              <p>This site has no accounts and keeps nothing about you. The home you add, its settings and the light you switch stay in one cookie in your browser, for three days. A report of light stays in the page until you close it. There are no statistics, adverts or other trackers.</p>
              <p>What follows holds for the real app, which anybody can run from the same code.</p>
            </>
          ) : (
            <p>Responsible: {name || 'not named yet'}{contact && <>, <a href={contact.includes('@') ? `mailto:${contact}` : contact}>{contact}</a></>}.</p>
          )}
          <h2>What is kept</h2>
          <div className="scroll"><table>
            <thead><tr><th scope="col">What</th><th scope="col">Why</th><th scope="col">On what ground</th><th scope="col">How long</th></tr></thead>
            <tbody>
              <tr><th scope="row">Email, password (scrambled), recovery code (scrambled)</th><td>To sign you in</td><td>Your account</td><td>Until you delete the account</td></tr>
              <tr><th scope="row">Area and band of the home</th><td>To compare it with its neighbours</td><td>Your account</td><td>Until you change or delete it</td></tr>
              <tr><th scope="row">Readings of the meter: volts, amps, watts, outages</th><td>Your own pages and alerts</td><td>Your account</td><td>{Math.round(KEEP.readings / DAY)} days</td></tr>
              <tr><th scope="row">Hours of light of each day, and whether it is on now</th><td>The figure of your area</td><td>Your consent, apart from the rest</td><td>{Math.round(KEEP.readings / DAY)} days, or until you stop sharing</td></tr>
              <tr><th scope="row">A report that the light is on or out: the area, the time and a random number</th><td>“Light now”, each person once</td><td>You sent it</td><td>One day</td></tr>
              <tr><th scope="row">Address your browser gives for alerts</th><td>Phone alerts</td><td>You turned them on</td><td>Until you turn them off</td></tr>
              <tr><th scope="row">Internet address of a sign-in or a report, email of a sign-in</th><td>To stop people guessing passwords or sending reports in bulk</td><td>Keeping the site safe</td><td>One day</td></tr>
            </tbody>
          </table></div>
          <p>“Places around me” asks your browser for your position. It is rounded to about 100 metres, used once to find the closest places, and not kept.</p>
          <h2>What others see</h2>
          <p>Areas with {RULES.fewest} homes or more, in whole hours, moved on once a week, and whether their light is on, partly on or out at this moment. Never one home, its readings, its use of electricity or its position.</p>
          <h2>Where it is</h2>
          <p>In a database in Germany, run for this site by a hosting company. That is outside Nigeria, so it needs your consent at sign-up. Alerts pass through the service of your browser’s maker. Nobody else gets anything, and nothing is sold.</p>
          <h2>Cookies</h2>
          <p>One keeps you signed in for {SESSION_DAYS} days. If you report the light, another holds a random number for a day.</p>
          <h2>Your rights</h2>
          <p>In Settings you can download everything, stop sharing with your area, and delete the account with all its readings. You can also ask for a correction, object, or ask for a limit on use. You may complain to the <a href="https://ndpc.gov.ng">Nigeria Data Protection Commission</a>. Accounts are for people aged 18 and over. No decision about you is made by a machine alone.</p>
        </article>
      </main>
    </Frame>
  )
}
