'use client'
import { useActionState } from 'react'
import { switchLight } from '@/app/actions.ts'

/** The demo's own switch. It also shows the alert that a phone would get. */
export function LightSwitch({ on }: { on: boolean }) {
  const [alert, action, busy] = useActionState(switchLight, null)
  return (
    <form action={action}>
      <input type="hidden" name="on" value={on ? '' : 'yes'} />
      <button className="button main" disabled={busy}>{on ? 'Cut the light' : 'Restore the light'}</button>
      <div role="status">
        {alert && !busy && <div className="toast" key={alert.at}><strong>{alert.title}</strong><span>{alert.body}</span></div>}
      </div>
    </form>
  )
}
