import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/account-forms.tsx'
import { isDemo, signupsOpen } from '@/lib/mode.ts'
import { currentUser } from '@/lib/session.ts'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Sign in | Up NEPA', robots: { index: false } }

export default async function Login() {
  if (isDemo() || (await currentUser())) redirect('/my')
  return <LoginForm open={signupsOpen()} />
}
