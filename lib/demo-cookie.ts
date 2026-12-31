import { cookies } from 'next/headers'
import { parseDemo, type DemoState } from './demo.ts'

const COOKIE = 'demo'

export const readDemo = async (now: Date) => parseDemo((await cookies()).get(COOKIE)?.value, now)

export async function writeDemo(state: DemoState) {
  const store = await cookies()
  store.set(COOKIE, JSON.stringify(state), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 3 * 86_400 })
}
