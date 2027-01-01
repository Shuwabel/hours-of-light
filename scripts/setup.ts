// Writes .env.local with fresh random keys. Leaves an existing file alone.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { withFreshKeys } from '../lib/keys.ts'

if (existsSync('.env.local')) {
  console.log('.env.local already exists, nothing changed')
} else {
  writeFileSync('.env.local', withFreshKeys(readFileSync('.env.example', 'utf8')))
  console.log('Wrote .env.local: live mode with open sign-up, for this computer. Now: npm run dev')
}
