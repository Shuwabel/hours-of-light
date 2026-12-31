import { AlertsButton } from '@/components/alerts-button.tsx'
import { Frame } from '@/components/frame.tsx'
import { SettingsForm } from '@/components/settings-form.tsx'
import { logout } from '@/app/actions.ts'
import { isDemo } from '@/lib/demo.ts'
import { requireLogin } from '@/lib/session.ts'
import { meterId } from '@/lib/settings.ts'
import { source } from '@/lib/source.ts'
import { clock, dateShort } from '@/lib/time.ts'

export default async function SettingsPage() {
  await requireLogin()
  const data = await source(new Date())
  const demo = isDemo()
  const [settings, live, alerts, devices] = await Promise.all([data.settings(), data.status(), data.alerts(), data.devices()])
  return (
    <Frame at="/settings">
      <main className="settings">
        <h1 className="sr">Settings</h1>
        <SettingsForm settings={settings} />
        <section className="block devices" aria-labelledby="devices">
          {demo ? <div className="head"><h2 id="devices">Meter</h2></div> : (
            <>
              <div className="head"><h2 id="devices">Phone alerts</h2><span>{devices} {devices === 1 ? 'device' : 'devices'}</span></div>
              <AlertsButton publicKey={process.env.VAPID_PUBLIC_KEY ?? ''} explain />
            </>
          )}
          <dl className="facts">
            <div><dt>Name</dt><dd>{demo ? 'Simulated' : meterId()}</dd></div>
            <div><dt>Last check-in</dt><dd>{live.state === 'none' ? 'None' : `${clock(live.seenAt)}, ${dateShort(live.seenAt)}`}</dd></div>
          </dl>
          {!demo && <form action={logout}><button className="button">Sign out</button></form>}
        </section>
        <section className="block log" aria-labelledby="log">
          <div className="head"><h2 id="log">Alert log</h2></div>
          {alerts.length ? (
            <ul>
              {alerts.map((a) => (
                <li key={a.id} data-kind={a.kind}>
                  <i aria-hidden="true" />
                  <div><strong>{a.title}</strong><span>{a.body}</span></div>
                  <time dateTime={a.at.toISOString()}>{dateShort(a.at)}, {clock(a.at)}</time>
                </li>
              ))}
            </ul>
          ) : <p className="empty">None yet</p>}
        </section>
      </main>
    </Frame>
  )
}
