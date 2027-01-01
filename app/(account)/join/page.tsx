import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { JoinForm } from '@/components/account-forms.tsx'
import { CONSENTS } from '@/lib/accounts.ts'
import { isDemo, signupsOpen } from '@/lib/mode.ts'
import { currentUser } from '@/lib/session.ts'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'New account | Up NEPA', robots: { index: false } }

export default async function Join() {
  if (isDemo()) redirect('/my/home')
  if (!signupsOpen()) return <><h1>New accounts are closed</h1><Link className="button main" href="/">Open the map</Link></>
  return <JoinForm wording={CONSENTS} signedIn={(await currentUser()) !== null} />
}
