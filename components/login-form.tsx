'use client'
import { useActionState } from 'react'
import { login } from '@/app/actions.ts'

export function LoginForm() {
  const [state, action, busy] = useActionState(login, {})
  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="password">Password</label>
        <div className="input">
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus
            aria-invalid={state.error ? true : undefined} aria-describedby={state.error ? 'login-error' : undefined} />
        </div>
        {state.error && <p id="login-error" className="error" role="alert">{state.error}</p>}
      </div>
      <button className="button main" disabled={busy}>{busy ? 'Signing in' : 'Sign in'}</button>
    </form>
  )
}
