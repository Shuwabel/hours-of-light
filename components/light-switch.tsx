'use client'
import { useActionState } from 'react'
import { switchLight } from '@/app/actions.ts'
import { steady } from './steady.ts'
import { Submit } from './submit.tsx'

const change = steady(switchLight, () => ({ title: 'Not sent', body: 'Check the internet and try again', at: Date.now() }))

/** The demo's own switch. It also shows the alert that a phone would get. */
export function LightSwitch({ on }: { on: boolean }) {
  const [alert, action, busy] = useActionState(change, null)
  return (
    <form action={action}>
      <input type="hidden" name="on" value={on ? '' : 'yes'} />
      <Submit busy={busy}>{on ? 'Cut the light' : 'Restore the light'}</Submit>
      <div role="status">
        {alert && !busy && <div className="toast" key={alert.at}><strong>{alert.title}</strong><span>{alert.body}</span></div>}
      </div>
    </form>
  )
}
