'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import type { Result } from '@/lib/view.ts'

interface Props {
  /** Open the place, add it to the comparison, or only choose it. */
  to: 'place' | 'compare' | 'pick'
  small?: boolean
  label?: string
  /** For "compare": the places already there. */
  beside?: string[]
  onPick?: (place: Result) => void
}

const SearchForm = (props: { className: string; children: React.ReactNode }) => <form action="/search" role="search" {...props} />

/** Finds a place while somebody types. Without scripts the form opens the page of results. */
export function PlaceSearch({ to, small, label = 'Search a place', beside = [], onPick }: Props) {
  const router = useRouter()
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const [text, setText] = useState('')
  const [found, setFound] = useState<{ for: string; list: Result[] }>({ for: '', list: [] })
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const [failed, setFailed] = useState(false)
  const [around, setAround] = useState<'' | 'looking' | 'refused' | 'nowhere' | 'found'>('')
  const typed = text.trim()
  const waiting = (typed.length > 1 && found.for !== typed && !failed) || around === 'looking'

  useEffect(() => {
    if (typed.length < 2) return
    const stop = new AbortController()
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(typed)}`, { signal: stop.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((list: Result[]) => { setFound({ for: typed, list }); setAt(0); setFailed(false) })
        .catch(() => { if (!stop.signal.aborted) setFailed(true) })
    }, 120)
    return () => { clearTimeout(timer); stop.abort() }
  }, [typed])

  useEffect(() => {
    const close = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  /** Asks the browser where it is. The position goes to the server once, in steps of about 100 metres, and is not kept. */
  function locate() {
    if (around === 'looking') return
    setText('')
    setFailed(false)
    setAround('looking')
    if (!navigator.geolocation) return setAround('refused')
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      try {
        const answer = await fetch('/api/near', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lat: Number(coords.latitude.toFixed(3)), lng: Number(coords.longitude.toFixed(3)) }) })
        if (!answer.ok) throw new Error(String(answer.status))
        const list = await answer.json() as Result[]
        setFound({ for: '', list })
        setAt(0)
        setAround(list.length ? 'found' : 'nowhere')
        setOpen(true)
        box.current?.querySelector<HTMLInputElement>('[role=combobox]')?.focus()
      } catch { setAround(''); setFailed(true); setOpen(true) }
    }, () => { setAround('refused'); setOpen(true) }, { timeout: 15_000, maximumAge: 300_000 })
  }

  const href = (place: Result) => to === 'compare' ? `/compare?${[...beside, place.id].map((p) => `p=${p}`).join('&')}` : `/${place.id}`
  function pick(place: Result | undefined) {
    if (!place) return
    setOpen(false)
    setText('')
    setAround('')
    if (to === 'pick') onPick?.(place)
    else router.push(href(place))
  }
  function keys(e: React.KeyboardEvent) {
    const last = found.list.length - 1
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setAt(at >= last ? 0 : at + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt(at <= 0 ? last : at - 1) }
    else if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'Enter' && (to === 'pick' || (show && !waiting && found.list.length))) { e.preventDefault(); if (found.for === typed) pick(found.list[at]) }
  }
  // Inside another form it is a field of that form.
  const Field = to === 'pick' ? 'div' : SearchForm
  const nearby = !typed && around !== '' && around !== 'looking'
  const show = open && (typed.length > 1 ? found.for !== '' || failed : nearby || failed)

  return (
    <div ref={box} className="find" data-small={small || undefined}>
      <Field className="input">
        {to === 'compare' && beside.map((p) => <input key={p} type="hidden" name="p" value={p} />)}
        <svg viewBox="0 0 24 24" aria-hidden="true" data-waiting={waiting || undefined}>{waiting ? <path d="M12 4a8 8 0 1 1-8 8" /> : <path d="M10.5 4.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5" />}</svg>
        <input name={to === 'pick' ? undefined : 'q'} type="text" inputMode="search" enterKeyHint="search" value={text} placeholder={label} aria-label={label} autoComplete="off" autoCorrect="off" spellCheck={false} maxLength={80}
          role="combobox" aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={show && found.list[at] ? `${id}-${at}` : undefined}
          onChange={(e) => { setText(e.target.value); setOpen(true); setFailed(false); setAround('') }} onFocus={() => setOpen(true)} onKeyDown={keys} />
        <button type="button" className="locate" onClick={locate} aria-label="Places around me" title="Places around me"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4M12 6.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z" /></svg></button>
      </Field>
      {show && (
        <ul id={`${id}-list`} role="listbox" aria-label="Places" data-old={waiting || undefined}>
          {(!nearby || around === 'found') && !failed && found.list.map((place, i) => (
            <li key={place.id} id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerMove={() => setAt(i)} onClick={() => pick(place)}>
              <div><strong>{place.name}</strong><span>{[place.kind, place.where].filter(Boolean).join(', ')}</span></div>
              {place.light === null ? <em>No figure</em> : <b>{place.light}<small> h</small></b>}
            </li>
          ))}
          {failed ? <li className="none">Search is not answering. Try again</li>
            : nearby && around !== 'found' ? <li className="none">{around === 'refused' ? 'The browser did not give your position' : 'No place within 30 km'}</li>
            : !found.list.length && <li className="none">No place called “{found.for}”</li>}
        </ul>
      )}
    </div>
  )
}
