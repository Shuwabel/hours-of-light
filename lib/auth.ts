import { createHmac, timingSafeEqual } from 'node:crypto'

export const SESSION = 'session'
export const SESSION_DAYS = 60

function secret(name: string): string {
  const value = process.env[name]
  if (!value || value.length < 12) throw new Error(`${name} is missing. Run: npm run setup`)
  return value
}

const mac = (text: string) => createHmac('sha256', secret('SESSION_SECRET')).update(text).digest()

/** Compares without giving away, through timing, how much of the value was right. */
const same = (given: string, expected: string) => timingSafeEqual(mac(given), mac(expected))

// The password is part of the signature, so changing it signs every device out.
const signature = (expires: string) => mac(`${expires}.${secret('APP_PASSWORD')}`).toString('base64url')

export function newSession(now = Date.now()): string {
  const expires = String(now + SESSION_DAYS * 86_400_000)
  return `${expires}.${signature(expires)}`
}

export function validSession(token: string | undefined, now = Date.now()): boolean {
  const [expires, sig, extra] = token?.split('.') ?? []
  if (!expires || !sig || extra !== undefined || !(Number(expires) > now)) return false
  return same(sig, signature(expires))
}

export const passwordMatches = (given: string) => same(given, secret('APP_PASSWORD'))

export const bearerMatches = (header: string | null, name: 'METER_KEY' | 'CRON_SECRET') =>
  header?.startsWith('Bearer ') === true && same(header.slice(7), secret(name))
