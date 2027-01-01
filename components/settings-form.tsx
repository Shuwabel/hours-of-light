'use client'
import { useActionState, useEffect, useRef, useState } from 'react'
import { saveSettings, type SettingsState } from '@/app/actions.ts'
import type { Settings } from '@/lib/settings.ts'
import { LOST, steady, typedIn } from './steady.ts'
import { Submit } from './submit.tsx'

const save = steady(saveSettings, (form) => ({ errors: { form: LOST }, typed: typedIn(form) }))

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action, busy] = useActionState(save, {})
  // The answer that was on screen when something was changed: it no longer holds.
  const [old, setOld] = useState<SettingsState>()
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => { if (state.errors) form.current?.querySelector<HTMLElement>('[aria-invalid]')?.focus() }, [state])
  const field = (name: 'tariff' | 'volts_low' | 'volts_high', label: string, unit: string, mode: 'decimal' | 'numeric') => {
    const wrong = state.errors?.[name]
    return (
      <div className="field">
        <label htmlFor={name}>{label}</label>
        <div className="input">
          {unit === '₦' && <span>₦</span>}
          <input id={name} name={name} inputMode={mode} defaultValue={state.typed?.[name] ?? settings[name] ?? ''} autoComplete="off"
            aria-invalid={wrong ? true : undefined} aria-describedby={wrong ? `${name}-error` : undefined} />
          {unit !== '₦' && <span>{unit}</span>}
        </div>
        {wrong && <p id={`${name}-error`} className="error" role="alert">{wrong}</p>}
      </div>
    )
  }
  const toggle = (name: 'alert_out' | 'alert_back' | 'alert_volts', label: string) => (
    <label className="toggle">
      <span>{label}</span>
      <input type="checkbox" role="switch" name={name} defaultChecked={state.typed ? name in state.typed : settings[name]} />
    </label>
  )
  return (
    <form className="block form" action={action} ref={form} onChange={() => setOld(state)}>
      <h2>Tariff</h2>
      {field('tariff', 'Price per kWh', '₦', 'decimal')}
      <h2>Voltage limits</h2>
      <div className="two">
        {field('volts_low', 'Lowest', 'V', 'numeric')}
        {field('volts_high', 'Highest', 'V', 'numeric')}
      </div>
      <h2>Alerts</h2>
      {toggle('alert_out', 'Light out')}
      {toggle('alert_back', 'Light back')}
      {toggle('alert_volts', 'Voltage outside limits')}
      <div className="save">
        <Submit busy={busy}>{busy ? 'Saving' : 'Save'}</Submit>
        <p role="status">{state.saved && !busy && state !== old ? 'Saved' : ''}</p>
      </div>
      {state.errors?.form && !busy && <p className="error" role="alert">{state.errors.form}</p>}
    </form>
  )
}
