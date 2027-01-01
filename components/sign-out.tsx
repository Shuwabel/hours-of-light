'use client'
import { logout, removeDevice } from '@/app/actions.ts'

/** Ends the session, and with it the alerts on this phone: the next person who holds it may be somebody else. */
export function SignOut() {
  async function leave() {
    try {
      const worker = await navigator.serviceWorker?.getRegistration()
      const subscription = await worker?.pushManager?.getSubscription()
      if (subscription) {
        await removeDevice(subscription.endpoint)
        await subscription.unsubscribe()
      }
    } catch {}
    await logout()
  }
  return <form action={leave}><button className="button">Sign out</button></form>
}
