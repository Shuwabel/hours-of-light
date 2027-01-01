import * as webpush from 'web-push'
import type { Alert } from './checkin.ts'
import type { Db } from './db.ts'
import { readSettings } from './settings.ts'

/** The push services of the browsers. An address anywhere else would let an account send the server to any machine. */
const SERVICES = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/
export function isPushAddress(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 2000) return false
  try {
    const { protocol, hostname, port, username } = new URL(endpoint)
    return protocol === 'https:' && !port && !username && SERVICES.test(hostname)
  } catch { return false }
}

/** Sends a home's alerts to every phone and browser of its owner. Never throws: a check-in must not fail over it. */
export async function push(db: Db, device: string, alerts: Alert[]): Promise<void> {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env
  if (!alerts.length || !VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) return
  try {
    const s = await readSettings(db, device)
    const wanted = { out: s.alert_out, back: s.alert_back, offline: s.alert_out, volts: s.alert_volts }
    const targets = await db.query<{ endpoint: string; p256dh: string; auth: string }>(
      'select endpoint, p256dh, auth from push_subscriptions where user_id = (select user_id from meters where device = $1)', [device])
    webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
    for (const alert of alerts.filter((a) => wanted[a.kind])) {
      await Promise.all(targets.map(async (t) => {
        try {
          await webpush.sendNotification(
            { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } }, JSON.stringify(alert), { TTL: 6 * 3600 })
        } catch (error) {
          const code = (error as { statusCode?: number }).statusCode
          // The phone withdrew its permission.
          if (code === 404 || code === 410) await db.query('delete from push_subscriptions where endpoint = $1', [t.endpoint])
          else console.error('push failed', code ?? error)
        }
      }))
    }
  } catch (error) {
    console.error('push failed', error)
  }
}
