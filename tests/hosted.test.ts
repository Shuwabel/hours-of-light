import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { checkIn, noticeSilence, type CheckIn, type MinuteRecord } from '../lib/checkin.ts'
import { openHosted, type Db } from '../lib/db.ts'
import { createTables, exposedTables, scheduleTick } from '../lib/hosting.ts'
import { readSettings } from '../lib/settings.ts'
import { days, halfHours, status } from '../lib/stats.ts'
import { addDays, parseDay } from '../lib/time.ts'
import { plug } from './helpers.ts'
import { serve } from './wire.ts'

let server: Awaited<ReturnType<typeof serve>>
let db: Db
before(async () => {
  server = await serve()
  db = await openHosted(server.url + '?sslmode=disable')
  await createTables(db)
  await plug(db, 'm')
})
after(async () => {
  await db.close()
  await server.close()
})

test('the tables can be made twice and none is open to the public', async () => {
  await createTables(db)
  assert.deepEqual(await exposedTables(db), [])
  await db.query('create table forgotten (id int)')
  assert.deepEqual(await exposedTables(db), ['forgotten'])
  await db.query('drop table forgotten')
})

test('a day with an outage reads the same through the network driver', async () => {
  const day = parseDay('2026-12-10')!
  const at = (m: number) => new Date(day.getTime() + m * 60_000)
  const record = (m: number): MinuteRecord => [at(m).getTime() / 1000, 5.5, 220, 218, 222, 1.4, 310]
  const beat = (now: number, from: number, minutes: number[], uptime = 86_400): CheckIn => ({
    device: 'm', now: at(now).getTime() / 1000, uptime, live: { volts: 220, amps: 1.4, watts: 300 },
    from: at(from).getTime() / 1000, to: at(now).getTime() / 1000, records: minutes.map(record),
  })
  const range = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i)

  await checkIn(db, beat(60, 0, range(0, 60)), at(60))
  const alerts = []
  for (let m = 60; m <= 90; m += 0.5) alerts.push(...(await noticeSilence(db, at(m))))
  assert.deepEqual(alerts.map((a) => a.alert.title), ['Light is out'])
  assert.equal((await status(db, 'm', at(90))).state, 'out')

  const back = await checkIn(db, beat(120, 60, range(100, 120), 20 * 60), at(120))
  assert.ok(back.ok && back.alerts[0].body === 'Out from 01:00 to 01:40')
  const [d] = await days(db, 'm', day, addDays(day, 1), at(120))
  assert.deepEqual([d.light, d.on, d.out, d.energyWh], [80, [[0, 60], [100, 120]], [[60, 100]], 440])
  assert.deepEqual((await halfHours(db, 'm', day)).slice(0, 4).map((s) => s && s.watts), [330, 330, null, 330])
  assert.deepEqual(await readSettings(db, 'm'), {
    tariff: null, volts_low: 200, volts_high: 250, alert_out: true, alert_back: true, alert_volts: true })
})

test('a failed transaction leaves nothing behind and the connection usable', async () => {
  await assert.rejects(db.tx(async (query) => {
    await query(`insert into attempts (kind, who) values ('x', 'y')`)
    await query('select nonsense')
  }))
  assert.equal((await db.query('select 1 from attempts')).length, 0)
})

test('scheduling again replaces the address and key', async () => {
  // Just enough of Supabase's vault and scheduler to run the statements against.
  await db.query(`
    create schema vault; create schema cron; create schema net;
    create table vault.secrets (id uuid primary key default gen_random_uuid(), name text unique, secret text);
    create function vault.create_secret(s text, n text) returns uuid language sql as
      'insert into vault.secrets (secret, name) values (s, n) returning id';
    create function vault.update_secret(i uuid, s text) returns void language sql as 'update vault.secrets set secret = s where id = i';
    create view vault.decrypted_secrets as select name, secret as decrypted_secret from vault.secrets;
    create table cron.job (jobname text primary key, schedule text, command text);
    create table cron.job_run_details (end_time timestamptz);
    create function cron.schedule(n text, s text, c text) returns void language sql as
      'insert into cron.job values (n, s, c) on conflict (jobname) do update set schedule = s, command = c';
    create table net.sent (url text, headers jsonb);
    create function net.http_post(url text, body jsonb, headers jsonb, timeout_milliseconds int) returns bigint language sql as
      'insert into net.sent values (url, headers) returning 1::bigint'`)
  await scheduleTick(db, 'https://old.example', 'old')
  await scheduleTick(db, 'https://new.example/', 'fresh')
  const jobs = await db.query<{ jobname: string; command: string }>('select * from cron.job order by 1')
  assert.deepEqual(jobs.map((j) => j.jobname), ['light-clean-history', 'light-tick'])
  assert.ok(jobs.every((j) => !j.command.includes('fresh')), 'the key is not written into the job')
  await db.query(jobs[0].command)

  const calls = () => db.query<{ url: string; headers: Record<string, string> }>('select * from net.sent')
  const run = async (seen: string, resumed = '1 hour') => {
    await db.query(`truncate net.sent; truncate outages;
      update meters set seen_at = now() - interval '${seen}';
      insert into jobs values ('rollup', now()) on conflict (name) do update set ran_at = now();
      insert into watch values (1, now(), now() - interval '${resumed}')
        on conflict (id) do update set ticked_at = excluded.ticked_at, resumed_at = excluded.resumed_at`)
    await db.query(jobs[1].command)
    return (await calls()).length
  }
  assert.equal(await run('10 seconds'), 0, 'a meter that reports does not wake the app')
  assert.equal(await run('40 seconds', '5 seconds'), 0, 'nor does one whose check has just resumed')
  assert.equal(await run('40 seconds'), 1)
  const [sent] = await calls()
  assert.equal(sent.url, 'https://new.example/api/tick')
  assert.equal(sent.headers.Authorization, 'Bearer fresh')
  await db.query(`truncate net.sent; insert into outages (device, started_at) values ('m', now())`)
  await db.query(jobs[1].command)
  assert.equal((await calls()).length, 0, 'an outage already known is not reported again')
  await db.query(`update jobs set ran_at = now() - interval '2 hours'`)
  await db.query(jobs[1].command)
  assert.equal((await calls()).length, 1, 'the hourly round wakes the app too')
})
