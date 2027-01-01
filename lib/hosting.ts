import { SILENT_AFTER, watchSql } from './checkin.ts'
import type { Db } from './db.ts'
import { schema } from './schema.ts'

/** Makes the tables. Running it again changes nothing. */
export async function createTables(db: Db): Promise<void> {
  await db.query(schema)
}

/** Tables that Supabase's public web access could read. Has to be empty. */
export async function exposedTables(db: Db): Promise<string[]> {
  const rows = await db.query<{ name: string }>(
    `select c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity order by 1`)
  return rows.map((r) => r.name)
}

/**
 * Has Supabase look for silent meters every 5 seconds, and call the app only when it finds one,
 * or when the hourly round is due. That keeps the app's host almost idle. Running it again replaces the jobs.
 * The address and key are kept in Supabase's vault, so the job itself does not show them.
 */
export async function scheduleTick(db: Db, appUrl: string, secret: string): Promise<void> {
  const [has] = await db.query<{ cron: boolean; net: boolean }>(
    `select to_regnamespace('cron') is not null as cron, to_regnamespace('net') is not null as net`)
  if (!has.cron) await db.query('create extension if not exists pg_cron')
  if (!has.net) await db.query('create extension if not exists pg_net')

  for (const [name, value] of [['upnepa_tick_url', new URL('/api/tick', appUrl).href], ['upnepa_tick_secret', secret]]) {
    const [known] = await db.query<{ id: string }>('select id from vault.secrets where name = $1', [name])
    if (known) await db.query('select vault.update_secret($1::uuid, $2)', [known.id, value])
    else await db.query('select vault.create_secret($1, $2)', [value, name])
  }
  await db.query('select cron.schedule($1, $2, $3)', ['upnepa-tick', '5 seconds', `
    with watching as (${watchSql('now()')})
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'upnepa_tick_url'),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'upnepa_tick_secret')),
      body := '{}'::jsonb,
      timeout_milliseconds := 55000)
    from watching
    where exists (select 1 from public.meters m
        where m.seen_at < now() - interval '${SILENT_AFTER} milliseconds'
          and watching.resumed_at < now() - interval '${SILENT_AFTER} milliseconds'
          and not exists (select 1 from public.outages o where o.device = m.device and o.ended_at is null))
      or not exists (select 1 from public.jobs j where j.name = 'rollup' and j.ran_at > now() - interval '61 minutes')`])
  // The scheduler never clears its own history, which at this pace would outgrow the readings.
  await db.query('select cron.schedule($1, $2, $3)', ['upnepa-clean-history', '7 * * * *',
    `delete from cron.job_run_details where end_time < now() - interval '6 hours'`])
}
