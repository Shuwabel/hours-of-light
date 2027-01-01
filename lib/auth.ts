import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

export const SESSION = 'session'
export const SESSION_DAYS = 60

/** A secret as it is stored: good for long random values only, never for passwords. */
export const fingerprint = (secret: string) => createHash('sha256').update(secret).digest('base64url')
export const randomKey = (bytes = 24) => randomBytes(bytes).toString('base64url')

// About a tenth of a second and 32 MB for each try, as OWASP advises for scrypt.
const COST = { N: 2 ** 15, r: 8, p: 3 }
const derive = (password: string, salt: Buffer, options: ScryptOptions) => new Promise<Buffer>((done, fail) =>
  scrypt(password.normalize('NFKC'), salt, 32, { ...options, maxmem: 96 * 1024 * 1024 }, (error, key) => (error ? fail(error) : done(key))))

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt, COST)
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64url'), key.toString('base64url')].join('$')
}

const NOBODY = `scrypt$${COST.N}$${COST.r}$${COST.p}$${Buffer.alloc(16).toString('base64url')}$${Buffer.alloc(32).toString('base64url')}`

/** Without a stored password it takes as long and fails, so that the time does not tell who has an account. */
export async function passwordMatches(given: string, stored: string | undefined): Promise<boolean> {
  const [, N, r, p, salt, key] = (stored ?? NOBODY).split('$')
  const expected = Buffer.from(key, 'base64url')
  const same = timingSafeEqual(await derive(given, Buffer.from(salt, 'base64url'), { N: Number(N), r: Number(r), p: Number(p) }), expected)
  return same && stored !== undefined
}

const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
/** "K7QF-2MWD-…": 100 random bits that can be written on paper, without letters that look like digits. */
export function newRecoveryCode(): string {
  return [...randomBytes(20)].map((b) => LETTERS[b % 32]).join('').match(/.{5}/g)!.join('-')
}
export const recoveryPrint = (code: string) => fingerprint(code.toUpperCase().replace(/[^A-Z0-9]/g, ''))

export const bearer = (header: string | null) => (header?.startsWith('Bearer ') ? header.slice(7) : null)

/** Compares without giving away, through timing, how much of the value was right. */
export function cronMatches(header: string | null): boolean {
  const expected = process.env.CRON_SECRET
  const given = bearer(header)
  if (!expected || expected.length < 12 || !given) return false
  return timingSafeEqual(Buffer.from(fingerprint(given)), Buffer.from(fingerprint(expected)))
}
