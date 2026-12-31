import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { isDemo } from './demo.ts'
import { SESSION, validSession } from './auth.ts'

/** Every page and action calls this itself; the proxy in front is only the first check. */
export async function requireLogin(): Promise<void> {
  if (isDemo()) return
  if (!validSession((await cookies()).get(SESSION)?.value)) redirect('/login')
}
