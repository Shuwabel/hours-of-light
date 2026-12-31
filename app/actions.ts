'use server'
import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { SESSION, SESSION_DAYS, newSession, passwordMatches } from '@/lib/auth.ts'
import { db } from '@/lib/db.ts'
import { readDemo, writeDemo } from '@/lib/demo-cookie.ts'
import { demoSource, isDemo } from '@/lib/demo.ts'
import { requireLogin } from '@/lib/session.ts'
import { clock, span } from '@/lib/time.ts'

export type FormState = { error?: string }
export type SettingsState = { error?: string; field?: string; saved?: boolean; typed?: Record<string, string> }

export async function login(_: FormState, form: FormData): Promise<FormState> {
  if (isDemo()) redirect('/')
  const store = await db()
  const source = (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'direct'
  await store.query(`delete from login_attempts where at < now() - interval '15 minutes'`)
  const [{ tries }] = await store.query<{ tries: number }>(
    'select count(*)::int as tries from login_attempts where source = $1', [source])
  if (tries >= 10) return { error: 'Too many attempts. Try again in 15 minutes.' }

  if (!passwordMatches(String(form.get('password') ?? ''))) {
    await store.query('insert into login_attempts (source) values ($1)', [source])
    return { error: 'Wrong password' }
  }
  await store.query('delete from login_attempts where source = $1', [source])
  ;(await cookies()).set(SESSION, newSession(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && !(await headers()).get('host')?.startsWith('localhost'),
    path: '/',
    maxAge: SESSION_DAYS * 86_400,
  })
  redirect('/')
}

export async function logout() {
  ;(await cookies()).delete(SESSION)
  redirect('/login')
}

export async function saveSettings(_: SettingsState, form: FormData): Promise<SettingsState> {
  await requireLogin()
  // A refused form comes back as it was typed.
  const refuse = (field: string, error: string): SettingsState => ({
    field, error, typed: Object.fromEntries([...form].map(([k, v]) => [k, String(v)])),
  })
  const text = String(form.get('tariff') ?? '').replace(/[₦,\s]/g, '')
  const tariff = text === '' ? null : Number(text)
  if (tariff !== null && !(tariff > 0 && tariff < 100_000)) return refuse('tariff', 'Enter an amount above 0, or leave it empty')
  const low = Number(form.get('volts_low'))
  const high = Number(form.get('volts_high'))
  if (!Number.isInteger(low) || low < 100 || low > 230) return refuse('volts_low', 'Between 100 and 230')
  if (!Number.isInteger(high) || high < 230 || high > 300) return refuse('volts_high', 'Between 230 and 300')
  const flags = { alert_out: form.has('alert_out'), alert_back: form.has('alert_back'), alert_volts: form.has('alert_volts') }
  if (isDemo()) {
    await writeDemo({ ...(await readDemo(new Date())), settings: { tariff, volts_low: low, volts_high: high, ...flags } })
    revalidatePath('/', 'layout')
    return { saved: true }
  }
  await (await db()).query(
    'update settings set tariff = $1, volts_low = $2, volts_high = $3, alert_out = $4, alert_back = $5, alert_volts = $6',
    [tariff, low, high, flags.alert_out, flags.alert_back, flags.alert_volts])
  revalidatePath('/', 'layout')
  return { saved: true }
}

export async function addDevice(input: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }) {
  if (isDemo()) return
  await requireLogin()
  const { endpoint, keys } = input
  if (!endpoint?.startsWith('https://') || endpoint.length > 2000 || !keys?.p256dh || !keys.auth) throw new Error('Invalid subscription')
  await (await db()).query(
    `insert into push_subscriptions (endpoint, p256dh, auth) values ($1, $2, $3)
     on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth`, [endpoint, keys.p256dh, keys.auth])
}

export async function removeDevice(endpoint: string) {
  if (isDemo()) return
  await requireLogin()
  await (await db()).query('delete from push_subscriptions where endpoint = $1', [String(endpoint)])
}

/** Demo only: cuts or restores the light for this visitor, and returns the alert a phone would get. */
export async function switchLight(_: { title: string; body: string; at: number } | null, form: FormData) {
  if (!isDemo()) return null
  const now = new Date()
  const state = await readDemo(now)
  const on = form.get('on') === 'yes'
  const before = await demoSource(state, now).status()
  await writeDemo({ ...state, light: [...state.light, [now.getTime(), on]] })
  revalidatePath('/', 'layout')
  const since = before.state === 'out' ? before.since : null
  return on
    ? { title: 'Light is back', body: since ? `Out for ${span(now.getTime() - since.getTime())}, since ${clock(since)}` : `Since ${clock(now)}`, at: now.getTime() }
    : { title: 'Light is out', body: `Since ${clock(now)}`, at: now.getTime() }
}
