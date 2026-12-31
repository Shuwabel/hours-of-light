'use client'
import { useEffect, useState } from 'react'
import { addDevice, removeDevice } from '@/app/actions.ts'

type State = 'checking' | 'unsupported' | 'blocked' | 'off' | 'on' | 'busy' | 'failed'

const labels: Record<State, string> = {
  checking: 'Turn on alerts', off: 'Turn on alerts', busy: 'One moment', on: 'Alerts on',
  failed: 'Try alerts again', blocked: 'Alerts blocked', unsupported: 'No alerts here',
}

/** Push alerts for this phone or browser. */
export function AlertsButton({ publicKey, explain }: { publicKey: string; explain?: boolean }) {
  const [state, setState] = useState<State>('checking')

  useEffect(() => {
    if (!publicKey || !('serviceWorker' in navigator) || !('PushManager' in window)) return setState('unsupported')
    navigator.serviceWorker.register('/sw.js')
      .then((r) => r.pushManager.getSubscription())
      .then((s) => setState(s ? 'on' : Notification.permission === 'denied' ? 'blocked' : 'off'))
      .catch(() => setState('unsupported'))
  }, [publicKey])

  async function toggle() {
    const was = state
    setState('busy')
    try {
      const worker = await navigator.serviceWorker.ready
      if (was === 'on') {
        const subscription = await worker.pushManager.getSubscription()
        if (subscription) {
          await removeDevice(subscription.endpoint)
          await subscription.unsubscribe()
        }
        return setState('off')
      }
      if ((await Notification.requestPermission()) !== 'granted') return setState(Notification.permission === 'denied' ? 'blocked' : 'off')
      const subscription = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey })
      await addDevice(subscription.toJSON())
      setState('on')
    } catch {
      setState('failed')
    }
  }

  const help = state === 'blocked' ? 'Allow notifications for this site in the browser settings'
    : state === 'unsupported' ? 'This browser has no alerts. On an iPhone, add the page to the Home Screen and open it there' : undefined
  return (
    <>
    <button type="button" className="button main" onClick={toggle} aria-pressed={state === 'on'}
      disabled={['checking', 'unsupported', 'blocked', 'busy'].includes(state)}>
      {labels[state]}
    </button>
    {explain && help && <p className="note">{help}</p>}
    </>
  )
}
