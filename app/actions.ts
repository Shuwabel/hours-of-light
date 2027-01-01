'use server'
import { revalidatePath } from 'next/cache'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { deleteAccount, endSession, logIn, newSession, recover, share, signUp, tooMany, type Outcome } from '@/lib/accounts.ts'
import { SESSION, SESSION_DAYS, randomKey } from '@/lib/auth.ts'
import { db } from '@/lib/db.ts'
import { readDemo, writeDemo } from '@/lib/demo-cookie.ts'
import { demoSource } from '@/lib/demo.ts'
import { BANDS, type Band } from '@/lib/figure.ts'
import { TAPS, heardAt, report, type Heard, type Tap } from '@/lib/now.ts'
import { addHome, canLiveIn, homeOf, moveHome, newKey } from '@/lib/homes.ts'
import { isDemo, signupsOpen } from '@/lib/mode.ts'
import { linesAt } from '@/lib/neighbourhood.ts'
import { places } from '@/lib/places.ts'
import { isPushAddress } from '@/lib/push.ts'
import { requireHome, requireUser } from '@/lib/session.ts'
import { priceOf } from '@/lib/tariffs.ts'
import { companyAt } from '@/lib/companies.ts'
import { HOUR, clock, span } from '@/lib/time.ts'

export type AccountState = { field?: string; error?: string; typed?: Record<string, string>; /** Shown once. */ recovery?: string }
export type SettingsState = { errors?: Partial<Record<'tariff' | 'volts_low' | 'volts_high' | 'form', string>>; saved?: boolean; typed?: Record<string, string> }
export type HomeState = { error?: string; field?: string; /** Shown once. */ meter?: { device: string; key: string }; saved?: boolean }

const text = (form: FormData, name: string) => String(form.get(name) ?? '').slice(0, 1000)
const typed = (form: FormData, ...secret: string[]) => Object.fromEntries([...form].filter(([k]) => !k.startsWith('$') && !secret.includes(k)).map(([k, v]) => [k, String(v)]))
/** Where a request came from, for counting tries: the last address is the one the nearest proxy saw itself. docs/running.md */
const from = async () => (await headers()).get('x-forwarded-for')?.split(',').at(-1)!.trim().slice(0, 60) || 'direct'

async function startSession(user: string) {
  const head = await headers()
  ;(await cookies()).set(SESSION, await newSession(await db(), user, new Date()), {
    httpOnly: true, sameSite: 'lax', path: '/', maxAge: SESSION_DAYS * 86_400,
    secure: process.env.NODE_ENV === 'production' && !/^(localhost|127\.0\.0\.1)(:|$)/.test(head.get('host') ?? ''),
  })
}
const refused = (outcome: Extract<Outcome<object>, { ok: false }>, form: FormData): AccountState =>
  ({ field: outcome.field, error: outcome.error, typed: typed(form, 'password', 'code') })

export async function join(_: AccountState, form: FormData): Promise<AccountState> {
  if (isDemo()) redirect('/my/home')
  if (!signupsOpen()) return { field: 'form', error: 'New accounts are closed' }
  const outcome = await signUp(await db(), {
    email: text(form, 'email'), password: text(form, 'password'), adult: form.has('adult'), area: form.has('area'), abroad: form.has('abroad'),
  }, await from(), new Date())
  if (!outcome.ok) return refused(outcome, form)
  await startSession(outcome.user.id)
  return { recovery: outcome.recovery }
}

export async function login(_: AccountState, form: FormData): Promise<AccountState> {
  if (isDemo()) redirect('/my')
  const outcome = await logIn(await db(), { email: text(form, 'email'), password: text(form, 'password') }, await from(), new Date())
  if (!outcome.ok) return refused(outcome, form)
  await startSession(outcome.user.id)
  redirect('/my')
}

export async function resetPassword(_: AccountState, form: FormData): Promise<AccountState> {
  if (isDemo()) redirect('/my')
  const outcome = await recover(await db(), { email: text(form, 'email'), code: text(form, 'code'), password: text(form, 'password') }, await from(), new Date())
  if (!outcome.ok) return refused(outcome, form)
  await startSession(outcome.user.id)
  return { recovery: outcome.recovery }
}

export async function logout() {
  const jar = await cookies()
  const token = jar.get(SESSION)?.value
  if (token && !isDemo()) await endSession(await db(), token)
  jar.delete(SESSION)
  redirect('/')
}

/** Puts the home on the map, or moves it. The first time, the answer holds the meter's key. */
export async function saveHome(_: HomeState, form: FormData): Promise<HomeState> {
  const place = text(form, 'place')
  const choice = text(form, 'band')
  const band = BANDS.find((b) => b === choice) ?? null
  if (!canLiveIn(place)) return { field: 'place', error: 'Choose your area from the list' }
  if (!band && choice !== 'unknown') return { field: 'band', error: 'Choose your band, or that you do not know it' }
  const now = new Date()
  if (isDemo()) {
    const state = await readDemo(now)
    const price = band && priceOf(companyAt(place), band)
    await writeDemo({ ...state, home: { place, band: band ?? linesAt(places().get(place)!)[0]?.band ?? 'C' }, settings: { ...state.settings, tariff: price?.naira ?? state.settings.tariff } })
    redirect('/my')
  }
  const user = await requireUser()
  const store = await db()
  if (await homeOf(store, user.id)) {
    await moveHome(store, user.id, place, band, now)
    revalidatePath('/my', 'layout')
    return { saved: true }
  }
  const made = await addHome(store, user.id, place, band, now)
  const price = band && priceOf(companyAt(place), band)
  if (made && price) await store.query('update meters set tariff = $2 where device = $1', [made.device, price.naira])
  return made ? { meter: made } : { error: 'This account already has a home', field: 'form' }
}

/** Another key for the meter; the old one stops working. */
export async function renewKey(): Promise<HomeState> {
  if (isDemo()) return {}
  const { user, home } = await requireHome()
  const store = await db()
  if (await tooMany(store.query, 'key', user.id, 10, new Date(), HOUR)) return { error: 'Too many new keys. Wait an hour', field: 'form' }
  const key = await newKey(store, user.id)
  return key ? { meter: { device: home.device!, key } } : {}
}

export async function shareWithArea(form: FormData) {
  if (isDemo()) return
  const user = await requireUser()
  await share(await db(), user.id, form.get('given') === 'yes', new Date())
  revalidatePath('/my/settings')
}

export async function removeAccount(_: AccountState, form: FormData): Promise<AccountState> {
  if (isDemo()) return {}
  const user = await requireUser()
  const outcome = await deleteAccount(await db(), user.id, text(form, 'password'), new Date())
  if (!outcome.ok) return refused(outcome, form)
  ;(await cookies()).delete(SESSION)
  redirect('/')
}

export async function saveSettings(_: SettingsState, form: FormData): Promise<SettingsState> {
  const naira = text(form, 'tariff').replace(/[₦,\s]/g, '')
  const tariff = naira === '' ? null : Number(naira)
  const low = Number(form.get('volts_low'))
  const high = Number(form.get('volts_high'))
  const errors: SettingsState['errors'] = {
    ...(tariff !== null && !(tariff > 0 && tariff < 100_000) && { tariff: 'Enter an amount above 0, or leave it empty' }),
    ...((!Number.isInteger(low) || low < 100 || low > 230) && { volts_low: 'Between 100 and 230' }),
    ...((!Number.isInteger(high) || high < 230 || high > 300) && { volts_high: 'Between 230 and 300' }),
  }
  // A refused form comes back as it was typed.
  if (Object.keys(errors).length) return { errors, typed: typed(form) }
  const flags = { alert_out: form.has('alert_out'), alert_back: form.has('alert_back'), alert_volts: form.has('alert_volts') }
  if (isDemo()) {
    await writeDemo({ ...(await readDemo(new Date())), settings: { tariff, volts_low: low, volts_high: high, ...flags } })
  } else {
    const { home } = await requireHome()
    await (await db()).query(
      'update meters set tariff = $2, volts_low = $3, volts_high = $4, alert_out = $5, alert_back = $6, alert_volts = $7 where device = $1',
      [home.device, tariff, low, high, flags.alert_out, flags.alert_back, flags.alert_volts])
  }
  revalidatePath('/my', 'layout')
  return { saved: true }
}

const MOST_PHONES = 10
export async function addDevice(input: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }) {
  if (isDemo()) return
  const user = await requireUser()
  const { endpoint, keys } = input ?? {}
  const short = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 200
  if (!isPushAddress(endpoint) || !short(keys?.p256dh) || !short(keys?.auth)) throw new Error('Invalid subscription')
  await (await db()).tx(async (query) => {
    await query(
      `insert into push_subscriptions (endpoint, user_id, p256dh, auth) values ($1, $2, $3, $4)
       on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now()`, [endpoint, user.id, keys!.p256dh, keys!.auth])
    await query(`delete from push_subscriptions where user_id = $1 and endpoint not in (select endpoint from push_subscriptions where user_id = $1 order by created_at desc limit ${MOST_PHONES})`, [user.id])
  })
}

export async function removeDevice(endpoint: string) {
  if (isDemo()) return
  const user = await requireUser()
  await (await db()).query('delete from push_subscriptions where endpoint = $1 and user_id = $2', [String(endpoint), user.id])
}

const REPORTER = 'reporter'
/** "The light is on here", from anybody. Returns what has been heard there; the demo keeps nothing. */
export async function reportLight(place: string, kind: Tap): Promise<{ heard?: Heard; error?: string }> {
  if (isDemo()) return {}
  if (typeof place !== 'string' || !canLiveIn(place) || !TAPS.includes(kind)) return { error: 'Not a place' }
  const store = await db()
  const now = new Date()
  if (await tooMany(store.query, 'report', `ip:${await from()}`, 30, now, HOUR)) return { error: 'Too many reports from here. Try again in an hour' }
  const jar = await cookies()
  // A number that says nothing about the person, so that somebody who taps twice counts once.
  let who = jar.get(REPORTER)?.value
  if (!who || !/^[\w-]{16}$/.test(who)) jar.set(REPORTER, (who = randomKey(12)), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 86_400 })
  await report(store, place, who, kind, now)
  return { heard: await heardAt(store, place, now) }
}

/** Demo only: cuts or restores the light for this visitor, and returns the alert a phone would get. */
export async function switchLight(_: { title: string; body: string; at: number } | null, form: FormData) {
  if (!isDemo()) return null
  const now = new Date()
  const state = await readDemo(now)
  const home = state.home
  if (!home) return null
  const on = form.get('on') === 'yes'
  const before = await demoSource({ ...state, home }, now).status()
  await writeDemo({ ...state, light: [...state.light, [now.getTime(), on]] })
  revalidatePath('/my', 'layout')
  const since = before.state === 'out' ? before.since : null
  return on
    ? { title: 'Light is back', body: since ? `Out for ${span(now.getTime() - since.getTime())}, since ${clock(since)}` : `Since ${clock(now)}`, at: now.getTime() }
    : { title: 'Light is out', body: `Since ${clock(now)}`, at: now.getTime() }
}
