// Prepares the hosted version. Run it again after each step; it does what has become possible and says what is next.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { openHosted } from '../lib/db.ts'
import { createTables, exposedTables, scheduleTick } from '../lib/hosting.ts'
import { withFreshKeys } from '../lib/keys.ts'

const FILE = '.env.hosted'
const CERTIFICATE = 'supabase-ca.crt'

function stop(message: string): never {
  console.log(message)
  process.exit(0)
}

if (!existsSync(FILE)) {
  const example = readFileSync('.env.example', 'utf8').replace(/^# The demo needs .*$/m, '# Keys of the hosted version. Never commit this file.')
  writeFileSync(FILE, `${withFreshKeys(example)}
# Where the app is reached, like https://name.vercel.app. Fill in after the first deployment.
APP_URL=
`)
  console.log(`Wrote ${FILE} with new keys, separate from the ones on this computer.`)
}

let text = readFileSync(FILE, 'utf8')
if (/^DATABASE_CA=\s*$/m.test(text) && existsSync(CERTIFICATE)) {
  text = text.replace(/^DATABASE_CA=\s*$/m, `DATABASE_CA="${readFileSync(CERTIFICATE, 'utf8').trim().replaceAll('\r', '')}"\n`)
  writeFileSync(FILE, text)
  console.log(`Put the certificate from ${CERTIFICATE} into ${FILE}.`)
}
process.loadEnvFile(FILE)
const { DATABASE_URL, DATABASE_CA, APP_URL, CRON_SECRET, METER_ID = 'sim-01' } = process.env

if (!DATABASE_URL) stop(`Next: in ${FILE}, set DATABASE_URL to the "Transaction pooler" address from Supabase (Connect).`)
if (DATABASE_URL.includes('[YOUR-PASSWORD]')) stop('Next: in DATABASE_URL, replace [YOUR-PASSWORD] with the database password.')
if (!DATABASE_CA && DATABASE_URL.includes('supabase')) {
  stop(`Next: download the certificate in Supabase (Database settings, SSL configuration) and save it here as ${CERTIFICATE}.`)
}

const db = await openHosted(DATABASE_URL, DATABASE_CA)
try {
  await createTables(db)
  const open = await exposedTables(db)
  if (open.length) throw new Error(`these tables have no row level security: ${open.join(', ')}`)
  console.log('Tables are ready and closed to public access.')

  if (!APP_URL) {
    console.log(`Next: put everything in ${FILE} except APP_URL into Vercel, deploy, then set APP_URL.`)
  } else if (!APP_URL.startsWith('https://')) {
    throw new Error('APP_URL has to start with https://')
  } else {
    await scheduleTick(db, APP_URL, CRON_SECRET!, METER_ID)
    console.log('The database now looks for a silent meter every 5 seconds.')
  }
} catch (error) {
  console.error('Failed:', (error as Error).message)
  process.exitCode = 1
} finally {
  await db.close()
}
