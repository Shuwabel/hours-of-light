import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import { consent, consented, deleteAccount, endSession, exportAccount, logIn, newSession, passwordFault, recover, sessionUser, share, signUp, tooMany } from '../lib/accounts.ts'
import { cronMatches, hashPassword, newRecoveryCode, passwordMatches } from '../lib/auth.ts'
import { openEmbedded, type Db } from '../lib/db.ts'
import { addHome, homeOf, meterOfKey, moveHome, newKey } from '../lib/homes.ts'
import { isPushAddress } from '../lib/push.ts'
import { DAY, MINUTE } from '../lib/time.ts'

let db: Db
before(async () => { db = await openEmbedded() })
after(() => db.close())
beforeEach(async () => {
  await db.query('truncate users cascade')
  await db.query('truncate attempts')
})

const now = new Date('2027-01-01T12:00:00Z')
const later = (ms: number) => new Date(now.getTime() + ms)
// Made up for these tests only.
const [FIRST, SECOND] = ['louvre-glass-and-rain', 'generator-off-at-nine']
const form = { email: 'Ada@Example.com ', password: FIRST, adult: true, area: true, abroad: true }
const exported = async (user: string) => JSON.parse((await Array.fromAsync(exportAccount(db, user))).join(''))
const join = async (more: Partial<typeof form> = {}) => {
  const r = await signUp(db, { ...form, ...more }, '1.1.1.1', now)
  assert.ok(r.ok, JSON.stringify(r))
  return r
}

test('a password is kept as a slow, salted hash', async () => {
  const [a, b] = await Promise.all([hashPassword(FIRST), hashPassword(FIRST)])
  assert.notEqual(a, b)
  assert.ok(!a.includes(FIRST) && a.startsWith('scrypt$32768$8$3$'))
  assert.ok(await passwordMatches(FIRST, a))
  assert.ok(!(await passwordMatches(SECOND, a)))
  assert.ok(!(await passwordMatches('', undefined)))
})

test('signing up keeps the address in lower case and what was agreed to', async () => {
  const { user, recovery } = await join({ area: false })
  assert.equal(user.email, 'ada@example.com')
  assert.match(recovery, /^(\w{5}-){3}\w{5}$/)
  assert.equal(await consented(db.query, user.id, 'area'), false)
  assert.equal(await consented(db.query, user.id, 'abroad'), true)
  const stored = JSON.stringify(await db.query('select * from users'))
  assert.ok(!stored.includes(FIRST) && !stored.includes(recovery))
  const again = await signUp(db, form, '2.2.2.2', now)
  assert.ok(!again.ok && again.field === 'email')
})

test('sign-up refuses what it should, and says which field', async () => {
  const tries: [Partial<typeof form>, string][] = [
    [{ email: 'ada' }, 'email'], [{ email: `${'a'.repeat(200)}@x.ng` }, 'email'], [{ password: 'short' }, 'password'],
    [{ password: 'aaaaaaaaaaaa' }, 'password'], [{ password: 'ada-password-ada' , email: 'adaobi@x.ng' }, 'none'], [{ password: 'adaobi-12345', email: 'adaobi@x.ng' }, 'password'],
    [{ adult: false }, 'adult'], [{ abroad: false }, 'abroad'],
  ]
  for (const [more, field] of tries) {
    const r = await signUp(db, { ...form, ...more }, `${Math.random()}`, now)
    assert.equal(r.ok ? 'none' : r.field, field, JSON.stringify(more).slice(0, 60))
  }
  assert.ok(passwordFault('password1234'))
})

test('logging in works, and a wrong address and a wrong password look the same', async () => {
  await join()
  const good = await logIn(db, { email: 'ADA@example.com', password: FIRST }, '1.1.1.1', now)
  assert.ok(good.ok)
  const [wrong, nobody] = [await logIn(db, { email: form.email, password: SECOND }, '1.1.1.1', now), await logIn(db, { email: 'x@y.ng', password: SECOND }, '1.1.1.1', now)]
  assert.deepEqual(wrong, nobody)
})

test('guessing is stopped for the guesser, also when all tries come at once', async () => {
  await join()
  const tries = await Promise.all(Array.from({ length: 12 }, () => logIn(db, { email: form.email, password: SECOND }, '6.6.6.6', now)))
  assert.ok(tries.filter((t) => !t.ok && t.field === 'password').length <= 8)
  const right = await logIn(db, { email: form.email, password: FIRST }, '6.6.6.6', now)
  assert.ok(!right.ok && right.field === 'form')
  assert.ok((await logIn(db, { email: form.email, password: FIRST }, '1.1.1.1', now)).ok, 'the owner, elsewhere, still gets in')
  assert.ok((await logIn(db, { email: form.email, password: FIRST }, '6.6.6.6', later(16 * MINUTE))).ok)
  assert.equal(await tooMany(db.query, 'x', 'y', 1, now), false)
  assert.equal(await tooMany(db.query, 'x', 'y', 1, now), true)
})

test('a session ends by itself, by signing out, and is not stored in the open', async () => {
  const { user } = await join()
  const token = await newSession(db, user.id, now)
  assert.equal((await sessionUser(db, token, now))?.id, user.id)
  assert.equal(await sessionUser(db, token, later(61 * DAY)), null)
  assert.equal((await db.query('select 1 from sessions where token = $1', [token])).length, 0)
  for (const bad of [undefined, '', 'x', token + 'x', 'y'.repeat(500)]) assert.equal(await sessionUser(db, bad, now), null)
  await endSession(db, token)
  assert.equal(await sessionUser(db, token, now), null)
})

test('the recovery code works once and signs every device out', async () => {
  const { user, recovery } = await join()
  const token = await newSession(db, user.id, now)
  const wrong = await recover(db, { email: form.email, code: newRecoveryCode(), password: SECOND }, 's', now)
  assert.ok(!wrong.ok && wrong.field === 'code')
  const typed = recovery.toLowerCase().replaceAll('-', ' ')
  const done = await recover(db, { email: form.email, code: typed, password: SECOND }, 's', now)
  assert.ok(done.ok && done.recovery !== recovery)
  assert.equal(await sessionUser(db, token, now), null)
  assert.ok((await logIn(db, { email: form.email, password: SECOND }, 's', now)).ok)
  assert.ok(!(await recover(db, { email: form.email, code: recovery, password: FIRST }, 's', now)).ok)
})

test('each home has its own key, and a new key ends the old one', async () => {
  const [a, b] = [await join(), await join({ email: 'bola@example.com' })]
  const place = 'fct/abuja-municipal/gwarinpa'
  const [one, two] = [(await addHome(db, a.user.id, place, 'A', now))!, (await addHome(db, b.user.id, place, null, now))!]
  assert.equal(await addHome(db, a.user.id, place, 'A', now), null, 'one home per account')
  assert.equal(await meterOfKey(db, one.key), one.device)
  assert.equal(await meterOfKey(db, two.key), two.device)
  for (const bad of [null, '', 'x', one.device, 'z'.repeat(1000)]) assert.equal(await meterOfKey(db, bad), null)
  const fresh = await newKey(db, a.user.id)
  assert.equal(await meterOfKey(db, one.key), null)
  assert.equal(await meterOfKey(db, fresh), one.device)
  assert.ok(!JSON.stringify(await db.query('select * from meters')).includes(fresh!))
  await assert.rejects(addHome(db, a.user.id, 'atlantis', 'A', now))
  await assert.rejects(addHome(db, a.user.id, 'lagos', 'A', now), 'a whole state is no place to live')
})

test('moving starts the count for the new place, a new band does not', async () => {
  const { user } = await join()
  await addHome(db, user.id, 'lagos/eti-osa/ikoyi', 'A', now)
  await moveHome(db, user.id, 'lagos/eti-osa/ikoyi', 'B', later(DAY))
  assert.equal((await homeOf(db, user.id))!.placed_at.getTime(), now.getTime())
  await moveHome(db, user.id, 'fct/abuja-municipal/wuse', 'B', later(2 * DAY))
  assert.equal((await homeOf(db, user.id))!.placed_at.getTime(), later(2 * DAY).getTime())
})

test('people can take their data with them and delete everything', async () => {
  const { user } = await join()
  const other = await join({ email: 'bola@example.com' })
  await addHome(db, user.id, 'lagos/eti-osa/ikoyi', 'A', now)
  await addHome(db, other.user.id, 'lagos/eti-osa/ikoyi', 'A', now)
  const { device } = (await homeOf(db, user.id))!
  await db.query(`insert into readings values ($1, $2, 220, 218, 222, 1, 200, 3)`, [device, now])
  await db.query(`insert into outages values ($1, $2, $2, true)`, [device, now])
  await consent(db.query, user.id, 'area', false, later(MINUTE))
  const mine = await exported(user.id)
  assert.equal((mine.readings as unknown[]).length, 1)
  assert.equal(mine.consents.length, 4)
  assert.ok(!JSON.stringify(mine).includes('bola') && !/scrypt|recovery/.test(JSON.stringify(mine)))

  const refused = await deleteAccount(db, user.id, SECOND, now)
  assert.ok(!refused.ok)
  await logIn(db, { email: form.email, password: SECOND }, '9.9.9.9', now)
  assert.ok((await deleteAccount(db, user.id, FIRST, now)).ok)
  for (const table of ['consents', 'sessions', 'meters', 'push_subscriptions']) {
    assert.equal((await db.query(`select 1 from ${table} where user_id = $1`, [user.id])).length, 0, table)
  }
  for (const table of ['readings', 'outages', 'alerts', 'meter_days']) assert.equal((await db.query(`select 1 from ${table}`)).length, 0, table)
  assert.ok(!JSON.stringify(await db.query('select * from attempts')).includes('ada@'))
  assert.ok(await homeOf(db, other.user.id), 'nobody else is touched')
})

test('alerts go to the push services of browsers only', () => {
  for (const ok of ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) assert.ok(isPushAddress(ok), ok)
  for (const bad of ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://169.254.169.254/latest', 'https://fcm.googleapis.com.evil.ng/', 'https://evilfcm.googleapis.com.ng', 'https://a@fcm.googleapis.com/', 'https://fcm.googleapis.com:8443/', 5, null]) assert.ok(!isPushAddress(bad), String(bad))
})

test('the scheduler needs its key', () => {
  delete process.env.CRON_SECRET
  assert.equal(cronMatches('Bearer undefined'), false)
  process.env.CRON_SECRET = 'only-for-this-test'
  assert.equal(cronMatches('Bearer only-for-this-test'), true)
  for (const bad of [null, '', 'Bearer ', 'Bearer only-for-this-tesT', 'only-for-this-test']) assert.equal(cronMatches(bad), false)
  delete process.env.CRON_SECRET
})

test('a stranger cannot lock somebody out', async () => {
  await join()
  const email = 'ada@example.com'
  for (let i = 0; i < 200; i++) await logIn(db, { email, password: SECOND }, '6.6.6.6', now)
  assert.ok((await logIn(db, { email, password: FIRST }, '1.1.1.1', now)).ok, 'the owner, from another address')
  // An address typed as an email counts against nobody's address.
  for (let i = 0; i < 40; i++) await logIn(db, { email: '1.1.1.1', password: SECOND }, `7.7.7.${i}`, now)
  assert.ok((await logIn(db, { email, password: FIRST }, '1.1.1.1', now)).ok)
  const [{ n }] = await db.query<{ n: number }>('select count(*)::int as n from attempts')
  assert.ok(n < 100, `refused tries are not written down: ${n}`)
})

test('nobody can block the way back in, and it ends the alerts of whoever was inside', async () => {
  const { user, recovery } = await join()
  for (let i = 0; i < 100; i++) await recover(db, { email: user.email, code: newRecoveryCode(), password: SECOND }, `8.8.8.${i % 20}`, now)
  await db.query(`insert into push_subscriptions (endpoint, user_id, p256dh, auth) values ('https://fcm.googleapis.com/x', $1, 'k', 'a')`, [user.id])
  assert.ok((await recover(db, { email: user.email, code: recovery, password: SECOND }, '1.1.1.1', now)).ok)
  assert.equal((await db.query('select 1 from push_subscriptions')).length, 0)
})

test('no longer sharing deletes the hours summed up for the area', async () => {
  const { user } = await join()
  const made = await addHome(db, user.id, 'kano/dala', 'B', now)
  await db.query(`insert into meter_days values ($1, '2026-12-30', $2, $2, 0, 0, 0)`, [made!.device, Array(24).fill(60)])
  await share(db, user.id, false, now)
  assert.equal((await db.query('select 1 from meter_days')).length, 0)
  assert.equal(await consented(db.query, user.id, 'area'), false)
})

test('a large export comes whole', async () => {
  const { user } = await join()
  const made = await addHome(db, user.id, 'kano/dala', 'B', now)
  await db.query(`insert into readings select $1, m, 220, 220, 220, 1, 200, 3 from generate_series($2::timestamptz - interval '45000 minutes', $2::timestamptz, interval '1 minute') m`, [made!.device, now])
  const mine = await exported(user.id)
  assert.equal(mine.readings.length, 45_001)
  assert.equal(new Set(mine.readings.map((r: { minute: string }) => r.minute)).size, 45_001)
  assert.equal(mine.account.email, user.email)
})
