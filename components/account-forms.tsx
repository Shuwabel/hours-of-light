'use client'
import Link from 'next/link'
import { useActionState, useEffect, useRef } from 'react'
import { join, login, removeAccount, resetPassword, type AccountState } from '@/app/actions.ts'
import { LOST, steady, typedIn } from './steady.ts'
import { Submit } from './submit.tsx'

const lost = (form: FormData): AccountState => ({ field: 'form', error: LOST, typed: typedIn(form, 'password', 'code') })
const [joinSteady, loginSteady, resetSteady, removeSteady] = [join, login, resetPassword, removeAccount].map((action) => steady(action, lost))

/** Puts the cursor where something has to be corrected. */
function useFirstFault(state: AccountState) {
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => { if (state.error) form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus() }, [state])
  return form
}

function Field({ name, label, type = 'text', state, auto, note, focus }: { name: string; label: string; type?: string; state: AccountState; auto: string; note?: string; focus?: boolean }) {
  const wrong = state.field === name
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="input">
        <input id={name} name={name} type={type} autoComplete={auto} defaultValue={state.typed?.[name]} required autoFocus={focus} maxLength={200}
          autoCapitalize={name === 'code' ? 'characters' : 'none'} aria-invalid={wrong || undefined} aria-describedby={wrong ? `${name}-error` : note ? `${name}-note` : undefined} />
      </div>
      {wrong ? <p id={`${name}-error`} className="error" role="alert">{state.error}</p> : note && <p id={`${name}-note`} className="note">{note}</p>}
    </div>
  )
}

function Tick({ name, children, state, required }: { name: string; children: React.ReactNode; state: AccountState; required?: boolean }) {
  const wrong = state.field === name
  return (
    <div className="tick">
      <label><input type="checkbox" name={name} defaultChecked={Boolean(state.typed?.[name])} required={required} aria-invalid={wrong || undefined} /><span>{children}</span></label>
      {wrong && <p className="error" role="alert">{state.error}</p>}
    </div>
  )
}

/** The only way back in without the password, so it is shown until somebody says they have it. */
function Recovery({ code, next, label, children }: { code: string; next: string; label: string; children?: React.ReactNode }) {
  return (
    <div className="once" role="status">
      <h1>Recovery code</h1>
      <p>Write this down. It is the only way back in when the password is lost, and it is not shown again.</p>
      <p className="code">{code}</p>
      <Link className="button main" href={next}>{label}</Link>
      {children}
    </div>
  )
}

export function JoinForm({ wording, signedIn }: { wording: { adult: string; area: string; abroad: string }; signedIn: boolean }) {
  const [state, action, busy] = useActionState(joinSteady, {})
  const form = useFirstFault(state)
  if (state.recovery) return <Recovery code={state.recovery} next="/my/home" label="Saved, add my home" />
  if (signedIn) return <><h1>You are signed in</h1><Link className="button main" href="/my">My home</Link></>
  return (
    <form action={action} ref={form}>
      <h1>New account</h1>
      <Field name="email" label="Email" type="email" auto="email" state={state} focus />
      <Field name="password" label="Password" type="password" auto="new-password" state={state} note="At least 10 characters" />
      <Tick name="adult" state={state} required>{wording.adult}</Tick>
      <Tick name="abroad" state={state} required>{wording.abroad}</Tick>
      <Tick name="area" state={state}>{wording.area}. Optional, and you can stop any time</Tick>
      {state.field === 'form' && <p className="error" role="alert">{state.error}</p>}
      <Submit busy={busy}>{busy ? 'One moment' : 'Create account'}</Submit>
      <p className="note"><Link href="/privacy">What is kept, and why</Link></p>
      <p className="note">Have an account? <Link href="/login">Sign in</Link></p>
    </form>
  )
}

export function LoginForm({ open }: { open: boolean }) {
  const [state, action, busy] = useActionState(loginSteady, {})
  const form = useFirstFault(state)
  return (
    <form action={action} ref={form}>
      <h1>Sign in</h1>
      <Field name="email" label="Email" type="email" auto="username" state={state} focus />
      <Field name="password" label="Password" type="password" auto="current-password" state={state} />
      {state.field === 'form' && <p className="error" role="alert">{state.error}</p>}
      <Submit busy={busy}>{busy ? 'Signing in' : 'Sign in'}</Submit>
      <p className="note"><Link href="/recover">Lost the password?</Link></p>
      {open && <p className="note">New here? <Link href="/join">Create an account</Link></p>}
    </form>
  )
}

export function RecoverForm() {
  const [state, action, busy] = useActionState(resetSteady, {})
  const form = useFirstFault(state)
  if (state.recovery) return <Recovery code={state.recovery} next="/my" label="Saved, go to my home"><p className="note">Was somebody else in your account? Make a <Link href="/my/home">new meter key</Link> too</p></Recovery>
  return (
    <form action={action} ref={form}>
      <h1>New password</h1>
      <Field name="email" label="Email" type="email" auto="username" state={state} focus />
      <Field name="code" label="Recovery code" auto="off" state={state} />
      <Field name="password" label="New password" type="password" auto="new-password" state={state} note="At least 10 characters" />
      {state.field === 'form' && <p className="error" role="alert">{state.error}</p>}
      <Submit busy={busy}>{busy ? 'One moment' : 'Set password'}</Submit>
      <p className="note"><Link href="/login">Sign in</Link></p>
    </form>
  )
}

export function DeleteForm() {
  const [state, action, busy] = useActionState(removeSteady, {})
  const form = useFirstFault(state)
  return (
    <details className="danger" open={state.error ? true : undefined}>
      <summary className="button">Delete account</summary>
      <form action={action} ref={form}>
        <p>The account, the home and all its readings are deleted at once and cannot be brought back.</p>
        <Field name="password" label="Password" type="password" auto="current-password" state={state} />
        {state.field === 'form' && <p className="error" role="alert">{state.error}</p>}
        <Submit busy={busy} kind="red">{busy ? 'Deleting' : 'Delete everything'}</Submit>
      </form>
    </details>
  )
}
