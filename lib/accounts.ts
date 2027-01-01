import type { Db, Query } from './db.ts'
import { SESSION_DAYS, fingerprint, hashPassword, newRecoveryCode, passwordMatches, randomKey, recoveryPrint } from './auth.ts'
import { DAY, MINUTE } from './time.ts'

/** The wording people agree to. A change of meaning needs a new version and a new question. */
export const WORDING = '2027-01-b'
export const CONSENTS = {
  adult: 'I am 18 or older',
  area: 'Use my hours of light, and whether it is on now, in the figures of my area',
  abroad: 'Store my data in Germany, outside Nigeria',
} as const
export type Consent = keyof typeof CONSENTS

export interface User { id: string; email: string }
export type Outcome<T> = ({ ok: true } & T) | { ok: false; field: 'email' | 'password' | 'code' | 'adult' | 'abroad' | 'form'; error: string }
const no = (field: 'email' | 'password' | 'code' | 'adult' | 'abroad' | 'form', error: string) => ({ ok: false, field, error }) as const

const TOO_MANY = no('form', 'Too many tries. Wait 15 minutes')
const tidy = (email: string) => email.trim().toLowerCase()
const isEmail = (email: string) => email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)

/**
 * Counts a try and says whether it is one too many. The try is written down before it is judged,
 * so that many at once cannot slip through together.
 */
export async function tooMany(query: Query, kind: string, who: string, most: number, now: Date, within = 15 * MINUTE): Promise<boolean> {
  const since = new Date(now.getTime() - within)
  const counted = '(select count(*) from attempts where kind = $1 and who = $2 and at > $3)'
  // Nothing more is written once the limit is passed, or refused tries would fill the table.
  await query(`insert into attempts (kind, who, at) select $1, $2, $4::timestamptz where ${counted} <= $5`, [kind, who, since, now, most])
  const [{ n }] = await query<{ n: number }>(`select ${counted}::int as n`, [kind, who, since])
  return n > most
}

export function passwordFault(password: string, email = ''): string | null {
  if (password.length < 10) return 'At least 10 characters'
  if (password.length > 200) return 'At most 200 characters'
  if (new Set(password.toLowerCase()).size < 5) return 'Too easy to guess'
  const name = tidy(email).split('@')[0]
  if (/^(password|qwerty|12345|hoursoflight|nigeria)/i.test(password) || (name.length > 3 && password.toLowerCase().includes(name))) return 'Too easy to guess'
  return null
}

export async function signUp(db: Db, form: { email: string; password: string; adult: boolean; area: boolean; abroad: boolean }, source: string, now: Date):
Promise<Outcome<{ user: User; recovery: string }>> {
  if (await tooMany(db.query, 'signup', `ip:${source}`, 10, now, DAY)) return no('form', 'Too many new accounts from here today')
  const email = tidy(form.email)
  if (!isEmail(email)) return no('email', 'Enter an email address, like name@example.com')
  const fault = passwordFault(form.password, email)
  if (fault) return no('password', fault)
  if (!form.adult) return no('adult', 'Only for people of 18 and older')
  if (!form.abroad) return no('abroad', 'Without this an account cannot be kept')
  const recovery = newRecoveryCode()
  const password = await hashPassword(form.password)
  return db.tx(async (query) => {
    const [user] = await query<User>(
      `insert into users (email, password, recovery, created_at) values ($1, $2, $3, $4)
       on conflict (email) do nothing returning id, email`, [email, password, recoveryPrint(recovery), now])
    if (!user) return no('email', 'This address already has an account')
    for (const kind of ['adult', 'area', 'abroad'] as const) await consent(query, user.id, kind, form[kind], now)
    return { ok: true, user, recovery }
  })
}

export const consent = (query: Query, user: string, kind: Consent, given: boolean, now: Date) =>
  query('insert into consents (user_id, kind, given, wording, at) values ($1, $2, $3, $4, $5)', [user, kind, given, `${WORDING}: ${CONSENTS[kind]}`, now])

/** Starts or stops counting a home in the figures of its area. Stopping deletes the hours that were summed up for them. */
export async function share(db: Db, user: string, given: boolean, now: Date): Promise<void> {
  await db.tx(async (query) => {
    await consent(query, user, 'area', given, now)
    if (!given) await query('delete from meter_days where device = (select device from meters where user_id = $1)', [user])
    await query('update meters set closed_to = null where user_id = $1', [user])
  })
}

export async function consented(query: Query, user: string, kind: Consent): Promise<boolean> {
  const [row] = await query<{ given: boolean }>('select given from consents where user_id = $1 and kind = $2 order by id desc limit 1', [user, kind])
  return row?.given ?? false
}

export async function logIn(db: Db, form: { email: string; password: string }, source: string, now: Date): Promise<Outcome<{ user: User }>> {
  const email = tidy(form.email)
  const wrong = no('password', 'Wrong email or password')
  // Neither one address trying many accounts, nor many addresses trying one. A try that is refused for its own address
  // does not count against the account: otherwise one stranger could lock somebody out.
  if (await tooMany(db.query, 'login', `ip:${source}`, 30, now)) return TOO_MANY
  if (!isEmail(email)) return wrong
  if (await tooMany(db.query, 'login', `pair:${source} ${email}`, 8, now)) return TOO_MANY
  if (await tooMany(db.query, 'login', `mail:${email}`, 100, now)) return TOO_MANY
  const [user] = await db.query<User & { password: string }>('select id, email, password from users where email = $1', [email])
  if (!(await passwordMatches(form.password.slice(0, 200), user?.password))) return wrong
  await db.query(`delete from attempts where kind = 'login' and who = $1`, [`pair:${source} ${email}`])
  return { ok: true, user: { id: user.id, email: user.email } }
}

/** A new password with the recovery code. The code is used up and replaced, and every device is signed out and gets no more alerts. */
export async function recover(db: Db, form: { email: string; code: string; password: string }, source: string, now: Date): Promise<Outcome<{ user: User; recovery: string }>> {
  const email = tidy(form.email)
  // The code is too long to guess, so tries are counted by address only: nobody can block another's way back in.
  if (await tooMany(db.query, 'recover', `ip:${source}`, 8, now)) return TOO_MANY
  const fault = passwordFault(form.password, email)
  if (fault) return no('password', fault)
  const [known] = await db.query('select 1 from users where email = $1 and recovery = $2', [email, recoveryPrint(form.code)])
  if (!known) return no('code', 'Wrong email or code')
  const password = await hashPassword(form.password)
  const recovery = newRecoveryCode()
  return db.tx(async (query) => {
    const [user] = await query<User>('update users set password = $3, recovery = $4 where email = $1 and recovery = $2 returning id, email', [
      email, recoveryPrint(form.code), password, recoveryPrint(recovery)])
    if (!user) return no('code', 'Wrong email or code')
    await query('delete from sessions where user_id = $1', [user.id])
    await query('delete from push_subscriptions where user_id = $1', [user.id])
    return { ok: true, user, recovery }
  })
}

export async function newSession(db: Db, user: string, now: Date): Promise<string> {
  const token = randomKey(32)
  await db.query('insert into sessions (token, user_id, created_at, expires_at) values ($1, $2, $3, $4)', [
    fingerprint(token), user, now, new Date(now.getTime() + SESSION_DAYS * DAY)])
  return token
}

export async function sessionUser(db: Db, token: string | undefined, now: Date): Promise<User | null> {
  if (!token || token.length > 100) return null
  const [user] = await db.query<User>(
    'select u.id, u.email from sessions s join users u on u.id = s.user_id where s.token = $1 and s.expires_at > $2', [fingerprint(token), now])
  return user ?? null
}

export const endSession = (db: Db, token: string) => db.query('delete from sessions where token = $1', [fingerprint(token)])

const PAGE = 20_000
/** Everything the app holds about one person, for them to keep or take elsewhere: one JSON object, in pieces, because a year of minutes is large. */
export async function* exportAccount(db: Db, user: string): AsyncGenerator<string> {
  const one = async (sql: string) => db.query(sql, [user])
  const mine = 'device = (select device from meters where user_id = $1)'
  const about = {
    account: (await one('select email, created_at from users where id = $1'))[0],
    consents: await one('select kind, given, wording, at from consents where user_id = $1 order by id'),
    home: (await one(`select device, place, band, placed_at, tariff, volts_low, volts_high, alert_out, alert_back, alert_volts
      from meters where user_id = $1`))[0] ?? null,
    signedInSince: await one('select created_at, expires_at from sessions where user_id = $1 order by created_at'),
    phonesWithAlerts: await one('select endpoint, created_at from push_subscriptions where user_id = $1'),
    outages: await one(`select started_at, ended_at, confirmed from outages where ${mine} order by started_at`),
    alerts: await one(`select kind, at, title, body from alerts where ${mine} order by at`),
    days: await one(`select day::text, lit, known, cuts, longest, low from meter_days where ${mine} order by day`),
  }
  yield `${JSON.stringify(about).slice(0, -1)},"readings":[`
  for (let after = new Date(0), first = true; ;) {
    const page = await db.query<{ minute: Date }>(
      `select minute, volts, volts_min, volts_max, amps, watts_max, energy_wh from readings where ${mine} and minute > $2 order by minute limit ${PAGE}`, [user, after])
    if (page.length) yield (first ? '' : ',') + JSON.stringify(page).slice(1, -1)
    if (page.length < PAGE) break
    after = page.at(-1)!.minute
    first = false
  }
  yield ']}'
}

/** Removes the account and, with it, its home, readings, consents, sessions and phones. */
export async function deleteAccount(db: Db, user: string, password: string, now: Date): Promise<Outcome<object>> {
  if (await tooMany(db.query, 'delete', user, 8, now)) return TOO_MANY
  const [row] = await db.query<{ password: string; email: string }>('select password, email from users where id = $1', [user])
  if (!row || !(await passwordMatches(password.slice(0, 200), row.password))) return no('password', 'Wrong password')
  await db.query('delete from users where id = $1', [user])
  await db.query(`delete from attempts where who = $1 or who = 'mail:' || $2 or (who like 'pair:%' and right(who, length($2) + 1) = ' ' || $2)`, [user, row.email])
  return { ok: true }
}
