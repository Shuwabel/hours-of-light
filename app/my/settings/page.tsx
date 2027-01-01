import type { Metadata } from 'next'
import Link from 'next/link'
import { AlertsButton } from '@/components/alerts-button.tsx'
import { DeleteForm } from '@/components/account-forms.tsx'
import { MyFrame } from '@/components/my-frame.tsx'
import { SettingsForm } from '@/components/settings-form.tsx'
import { SignOut } from '@/components/sign-out.tsx'
import { shareWithArea } from '@/app/actions.ts'
import { consented } from '@/lib/accounts.ts'
import { db } from '@/lib/db.ts'
import { isDemo } from '@/lib/mode.ts'
import { places } from '@/lib/places.ts'
import { currentUser } from '@/lib/session.ts'
import { source } from '@/lib/source.ts'
import { clock, dateShort, dayKey, dayName } from '@/lib/time.ts'

export const metadata: Metadata = { title: 'Settings | Up NEPA', robots: { index: false } }

export default async function SettingsPage() {
  const now = new Date()
  const data = await source(now)
  const user = await currentUser()
  const [settings, live, alerts, devices, shares] = await Promise.all([
    data.settings(), data.status(), data.alerts(), data.devices(), user ? consented((await db()).query, user.id, 'area') : false])
  const { home } = data
  return (
    <MyFrame at="/my/settings" home={home}>
      <main className="settings">
        <h1 className="sr">Settings</h1>
        <SettingsForm settings={settings} />
        <div className="col">
          <section className="block devices" aria-labelledby="home">
            <div className="head"><h2 id="home">Home and meter</h2></div>
            <dl className="facts">
              <div><dt>Place</dt><dd>{places().get(home.place)?.name}</dd></div>
              <div><dt>Band</dt><dd>{home.band ?? 'Not known'}</dd></div>
              <div><dt>Meter</dt><dd>{home.device ?? 'Simulated'}</dd></div>
              <div><dt>Last check-in</dt><dd>{live.state === 'none' ? 'None' : `${clock(live.seenAt)}, ${dateShort(live.seenAt)}`}</dd></div>
            </dl>
            <Link className="button" href="/my/home">{home.device ? 'Move, or a new key' : 'Change home'}</Link>
          </section>
          {user && (
            <>
              <section className="block devices" aria-labelledby="devices">
                <div className="head"><h2 id="devices">Phone alerts</h2><span>{devices} {devices === 1 ? 'device' : 'devices'}</span></div>
                <AlertsButton publicKey={process.env.VAPID_PUBLIC_KEY ?? ''} explain />
              </section>
              <section className="block devices" aria-labelledby="account">
                <div className="head"><h2 id="account">Account</h2><span>{user.email}</span></div>
                <form action={shareWithArea}>
                  <input type="hidden" name="given" value={shares ? 'no' : 'yes'} />
                  <p>{shares ? 'My hours of light count in the figures of my area' : 'My hours of light do not count in the figures of my area'}</p>
                  <button className="button">{shares ? 'Stop sharing' : 'Share my hours'}</button>
                </form>
                <a className="button" href="/my/export" download>Download my data</a>
                <SignOut />
                <DeleteForm />
              </section>
            </>
          )}
        </div>
        <section className="block log" aria-labelledby="log">
          <div className="head"><h2 id="log">Alert log</h2></div>
          {alerts.length ? (
            <div className="rows" tabIndex={0} role="group" aria-labelledby="log">
              {[...Map.groupBy(alerts, (a) => dayKey(a.at))].map(([day, list]) => (
                <div key={day}>
                  <h3>{dayName(list[0].at, now)}</h3>
                  <ul>
                    {list.map((a) => (
                      <li key={a.id} data-kind={a.kind}>
                        <i aria-hidden="true" />
                        <div><strong>{a.title}</strong><span>{a.body}</span></div>
                        <time dateTime={a.at.toISOString()}>{clock(a.at)}</time>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : <p className="empty">None yet</p>}
        </section>
      </main>
    </MyFrame>
  )
}
