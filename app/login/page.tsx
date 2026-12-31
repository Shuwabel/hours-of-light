import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/login-form.tsx'
import { isDemo } from '@/lib/demo.ts'
import { SESSION, validSession } from '@/lib/auth.ts'

export default async function Login() {
  if (isDemo()) redirect('/')
  if (validSession((await cookies()).get(SESSION)?.value)) redirect('/')
  return (
    <main className="login">
      <div className="login-window" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
      <div className="login-side">
        <h1>Up NEPA</h1>
        <LoginForm />
      </div>
    </main>
  )
}
