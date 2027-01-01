import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { sessionUser, type User } from './accounts.ts'
import { SESSION } from './auth.ts'
import { db } from './db.ts'
import { homeOf, type Home } from './homes.ts'
import { isDemo } from './mode.ts'

export const currentUser = cache(async (): Promise<User | null> => {
  if (isDemo()) return null
  const token = (await cookies()).get(SESSION)?.value
  return token ? sessionUser(await db(), token, new Date()) : null
})

/** Every page and action behind the login calls this itself; the proxy in front is only the first check. */
export async function requireUser(): Promise<User> {
  return (await currentUser()) ?? redirect('/login')
}

/** The signed-in person and their home; without a home, on to choosing one. */
export async function requireHome(): Promise<{ user: User; home: Home }> {
  const user = await requireUser()
  const home = await homeOf(await db(), user.id)
  return home ? { user, home } : redirect('/my/home')
}
