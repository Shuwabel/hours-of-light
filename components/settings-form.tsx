'use client'
import { useActionState } from 'react'
import { saveSettings } from '@/app/actions.ts'
import type { Settings } from '@/lib/settings.ts'

export function SettingsForm({ settings }: { settings: Settings }) {
  const [state, action, busy] = useActionState(saveSettings, {})
  const field = (name: 'tariff' | 'volts_low' | 'volts_high', label: string, unit: string, mode: 'decimal' | 'numeric') => {
    const wrong = state.field === name
    return (
      <div className="field">
        <label htmlFor={name}>{label}</label>
        <div className="input">
          {unit === '₦' && <span>₦</span>}
          <input id={name} name={name} inputMode={mode} defaultValue={state.typed?.[name] ?? settings[name] ?? ''} autoComplete="off"
            aria-invalid={wrong || undefined} aria-describedby={wrong ? `${name}-error` : undefined} />
          {unit !== '₦' && <span>{unit}</span>}
        </div>
        {wrong && <p id={`${name}-error`} className="error" role="alert">{state.error}</p>}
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
    <form className="block form" action={action}>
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
        <button className="button main" disabled={busy}>{busy ? 'Saving' : 'Save'}</button>
        <p role="status">{state.saved && !busy ? 'Saved' : ''}</p>
      </div>
    </form>
  )
}
