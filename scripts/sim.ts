// A stand-in for the meter. It talks to the app only the way the real one will: POST /api/checkin.
//
//   npm run sim -- connect <meter> <key>   the two lines the app shows when a home is added
//   npm run sim                    run it (the first run also sends 35 days of past readings)
//   npm run sim -- light off       cut the light at home      (on, auto = back to the made-up schedule)
//   npm run sim -- internet off    cut the internet at home   (on)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { reading, record, scheduledLight } from '../lib/house.ts'
import type { CheckIn } from '../lib/checkin.ts'

const url = (process.env.APP_URL ?? 'http://localhost:3000') + '/api/checkin'
const HISTORY_DAYS = 35
const STORE = '.data/sim.json'

type Light = 'on' | 'off' | 'auto'
interface State {
  /** Newest last; each holds from its time until the next one. */
  light: { from: number; set: Light }[]
  internet: boolean
  meter?: string
  key?: string
}

const load = (): State => (existsSync(STORE) ? JSON.parse(readFileSync(STORE, 'utf8')) : { light: [], internet: true })
const seconds = () => Math.floor(Date.now() / 1000)

function hasLight(state: State, at: number): boolean {
  const set = state.light.findLast((l) => l.from <= at)?.set ?? 'auto'
  return set === 'auto' ? scheduledLight(at) : set === 'on'
}

function uptime(state: State, now: number): number {
  let since = now
  while (now - since < 7 * 86_400 && hasLight(state, since - 60)) since -= 60
  const switched = state.light.findLast((l) => l.from <= now && l.set !== 'off')?.from ?? 0
  return now - (switched > since - 60 && !hasLight(state, switched - 1) ? switched : since)
}

const [what, value, more] = process.argv.slice(2)
if (what) {
  const state = load()
  if (what === 'light' && ['on', 'off', 'auto'].includes(value)) state.light.push({ from: seconds(), set: value as Light })
  else if (what === 'connect' && value && more) Object.assign(state, { meter: value, key: more })
  else if (what === 'internet' && ['on', 'off'].includes(value)) state.internet = value === 'on'
  else {
    console.error('Use: connect <meter> <key>, light on|off|auto, or internet on|off')
    process.exit(1)
  }
  mkdirSync('.data', { recursive: true })
  writeFileSync(STORE, JSON.stringify(state, null, 2))
  console.log(`${what} ${value}`)
  process.exit(0)
}

const { meter: METER, key: KEY } = load()
if (!METER || !KEY) {
  console.error('First: npm run sim -- connect <meter> <key>. The app shows both when you add your home.')
  process.exit(1)
}

async function send(body: CheckIn): Promise<{ next: number }> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
    body: JSON.stringify(body),
  })
  if (response.status !== 200 && response.status !== 409) throw new Error(`${response.status} ${await response.text()}`)
  return response.json()
}

/** The minute the app needs next. Unknown until the app has been asked. */
let next: number | undefined

async function checkIn() {
  for (;;) {
    const state = load()
    const now = seconds()
    if (!hasLight(state, now)) return 'no light, meter is off'
    if (!state.internet) return 'no internet, readings kept'

    const meter = { device: METER!, now, uptime: uptime(state, now), live: reading(now) }
    const end = Math.floor(now / 60) * 60
    if (next === undefined) {
      // After a start: offer nothing from the oldest reading held. The app answers with the minute it needs.
      const oldest = end - HISTORY_DAYS * 86_400
      next = (await send({ ...meter, from: oldest, to: oldest, records: [] })).next
      if (end - next > 3600) console.log(`Sending the readings since ${new Date(next * 1000).toLocaleString()}`)
    }
    const records = []
    let to = next
    while (to < end && records.length < 150) {
      if (hasLight(state, to) && hasLight(state, to + 59)) records.push(record(to))
      to += 60
    }
    next = (await send({ ...meter, from: next, to, records })).next
    if (to >= end) return `${Math.round(meter.live.watts)} W, ${Math.round(meter.live.volts)} V`
  }
}

const BEAT = 10
let sent = 0
let lit = false
let said = ''

// Looks at the switches every second, so that it starts and stops as promptly as a real meter.
for (;;) {
  const state = load()
  const now = seconds()
  const light = hasLight(state, now)
  if (light !== lit || now - sent >= BEAT) {
    lit = light
    sent = now
    let line: string
    try {
      line = await checkIn()
    } catch (error) {
      next = undefined
      line = `not sent: ${(error as Error).message}`
    }
    // Once a minute is enough to read; changes show at once.
    const kind = line.replace(/\d+/g, '')
    if (kind !== said || now % 60 < BEAT) console.log(new Date().toLocaleTimeString(), line)
    said = kind
  }
  await new Promise((r) => setTimeout(r, 1000))
}
