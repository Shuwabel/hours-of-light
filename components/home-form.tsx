'use client'
import Link from 'next/link'
import { useActionState, useState } from 'react'
import { renewKey, saveHome, type HomeState } from '@/app/actions.ts'
import { PlaceSearch } from './place-search.tsx'
import { LOST, steady } from './steady.ts'
import { Submit } from './submit.tsx'

const lost = (): HomeState => ({ field: 'form', error: LOST })
const [save, renew] = [steady(saveHome, lost), steady(async () => renewKey(), lost)]

interface Chosen { id: string; name: string; where: string }
interface Props { first: Chosen | null; band: string | null; has: boolean; address: string; bands: { band: string; hours: number }[] }

/** Where the home is and which band its bill says. The first time it ends with the key for the meter. */
export function HomeForm({ first, band, has, address, bands }: Props) {
  const [state, action, busy] = useActionState(save, {})
  const [place, setPlace] = useState(first)
  const [choice, setChoice] = useState(band ?? '')
  const [searching, setSearching] = useState(!first)
  if (state.meter) return <MeterKey device={state.meter.device} secret={state.meter.key} address={address} next="/my" />
  const promised = bands.find((b) => b.band === choice)?.hours ?? 0
  return (
    <>
    {/* The promise of the chosen band: so many of the day's 24 panes are lit. */}
    <div className="login-window day" role="img" aria-label={promised ? `Band ${choice}: ${promised} of 24 hours promised` : 'No band chosen'} style={{ '--lit': promised } as React.CSSProperties}>
      {Array.from({ length: 24 }, (_, i) => <i key={i} data-lit={i < promised || undefined} style={{ '--i': i } as React.CSSProperties} />)}
    </div>
    <form action={action} className="login-side home-form">
      <h1>{has ? 'Move home' : 'Add my home'}</h1>
      <input type="hidden" name="place" value={place?.id ?? ''} />
      <div className="field">
        <h2>Area</h2>
        {place && !searching ? (
          <div className="chosen-place"><div><strong>{place.name}</strong><span>{place.where}</span></div><button type="button" className="button" onClick={() => setSearching(true)}>Change</button></div>
        ) : (
          <PlaceSearch to="pick" label="Town, area or estate" onPick={(p) => { setPlace(p); setSearching(false) }} />
        )}
        {state.field === 'place' && !place && <p className="error" role="alert">{state.error}</p>}
      </div>
      <fieldset className="field">
        <legend>Band on the bill</legend>
        <div className="band-choice">
          {bands.map((b) => (
            <label key={b.band}><input type="radio" name="band" value={b.band} checked={choice === b.band} onChange={() => setChoice(b.band)} /><span className="letter" data-band={b.band}>{b.band}</span><span>{b.hours} h</span></label>
          ))}
          <label><input type="radio" name="band" value="unknown" checked={choice === 'unknown'} onChange={() => setChoice('unknown')} /><span>I do not know</span></label>
        </div>
        {state.field === 'band' && !choice && <p className="error" role="alert">{state.error}</p>}
      </fieldset>
      {state.field === 'form' && <p className="error" role="alert">{state.error}</p>}
      <div className="save"><Submit busy={busy}>{busy ? 'Saving' : has ? 'Save' : 'Continue'}</Submit>{state.saved && !busy && <p role="status">Saved</p>}</div>
    </form>
    </>
  )
}

/** What has to be typed into the meter. The key is not kept, so it is shown this once. */
function MeterKey({ device, secret, address, next }: { device: string; secret: string; address: string; next: string }) {
  return (
    <div className="once" role="status">
      <h1>Connect the meter</h1>
      <p>Put these three into the meter. The key is not shown again; a lost key is replaced in Settings.</p>
      <dl className="facts">
        <div><dt>Address</dt><dd className="code">{address}</dd></div>
        <div><dt>Meter</dt><dd className="code">{device}</dd></div>
        <div><dt>Key</dt><dd className="code">{secret}</dd></div>
      </dl>
      <Link className="button main" href={next}>Go to my home</Link>
    </div>
  )
}

export function KeyForm({ address }: { address: string }) {
  const [state, action, busy] = useActionState(renew, {})
  if (state.meter) return <MeterKey device={state.meter.device} secret={state.meter.key} address={address} next="/my" />
  return (
    <form action={action}>
      <h2>New key</h2>
      <p>For a new meter, or when somebody else has seen the key. The old one stops working at once.</p>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <Submit busy={busy} kind="">{busy ? 'One moment' : 'Make a new key'}</Submit>
    </form>
  )
}
