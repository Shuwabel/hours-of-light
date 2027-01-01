import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { RecoverForm } from '@/components/account-forms.tsx'
import { isDemo } from '@/lib/mode.ts'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'New password | Up NEPA', robots: { index: false } }

export default function Recover() {
  if (isDemo()) redirect('/my')
  return <RecoverForm />
}
