import { randomBytes } from 'node:crypto'
import { generateVAPIDKeys } from 'web-push'

const key = () => randomBytes(24).toString('base64url')

/** Fills the empty settings in the text of an env file: live mode, and fresh secrets. */
export function withFreshKeys(example: string): string {
  const vapid = generateVAPIDKeys()
  const values: Record<string, string> = {
    MODE: 'live',
    SIGNUPS: 'open',
    CRON_SECRET: key(),
    VAPID_PUBLIC_KEY: vapid.publicKey,
    VAPID_PRIVATE_KEY: vapid.privateKey,
  }
  return example.replace(/^(\w+)=$/gm, (line, name) => (values[name] ? `${name}=${values[name]}` : line))
}
