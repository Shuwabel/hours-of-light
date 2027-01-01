'use client'
import { useEffect, useState } from 'react'
import { reportLight } from '@/app/actions.ts'
import { SAID, shareSaid, type Now, type Tap } from '@/lib/now-said.ts'
import { clock } from '@/lib/time.ts'
import { Info } from './info.tsx'
import { LOST } from './steady.ts'

const TAPS: [Tap, string][] = [['on', 'On'], ['out', 'Out'], ['low', 'Low voltage']]
type Answer = Now & { at: string }
interface Said { kind: Tap; at: number }
const LASTS = 2 * 3_600_000

/** Whether there is light in a place at this moment, and a way to say so. */
export function LightNow({ place, name, canTell }: { place: string; name: string; canTell: boolean }) {
  const [now, setNow] = useState<Answer | null>(null)
  const [failed, setFailed] = useState(false)
  const [mine, setMine] = useState<Said | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let gone = false
    const load = () => {
      fetch(`/api/now?p=${place}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((a: Answer) => { if (!gone) { setNow(a); setFailed(false) } }).catch(() => { if (!gone) setFailed(true) })
    }
    load()
    try {
      const said = JSON.parse(sessionStorage.getItem(`said ${place}`) ?? 'null') as Said | null
      if (said && Date.now() - said.at < LASTS) setMine(said)
    } catch {}
    const again = () => { if (!document.hidden) load() }
    const timer = setInterval(again, 60_000)
    document.addEventListener('visibilitychange', again)
    return () => { gone = true; clearInterval(timer); document.removeEventListener('visibilitychange', again) }
  }, [place])

  async function tell(kind: Tap) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const { heard, error } = await reportLight(place, kind)
      if (error) setError(error)
      else {
        const said = { kind, at: Date.now() }
        setMine(said)
        try { sessionStorage.setItem(`said ${place}`, JSON.stringify(said)) } catch {}
        if (heard && now) setNow({ ...now, heard })
      }
    } catch { setError(LOST) } finally { setBusy(false) }
  }

  const heard = now?.heard ?? { on: 0, out: 0, low: 0 }
  const told = [heard.on && `${heard.on} on`, heard.out && `${heard.out} out`, heard.low && `${heard.low} low voltage`].filter(Boolean).join(', ')
  return (
    <section className="block light-now" aria-labelledby="now" data-light={now?.light ?? undefined}>
      <div className="head">
        <h2 id="now">Light now<Info about="light now">
          From the homes with a meter. Where there are too few, from what at least three people reported in the last two hours. Reports never change the hours of light.
        </Info></h2>
        <span>{now && clock(new Date(now.at))}</span>
      </div>
      <p className="figure" aria-live="polite">
        <i aria-hidden="true" />{now ? (now.light ? SAID[now.light] : 'Not known') : failed ? 'No answer' : '…'}
        {now?.share != null && <small> {shareSaid(now.share).toLowerCase()} of homes</small>}
      </p>
      {told && <p className="note">Reports in the last 2 hours: {told}</p>}
      {canTell && (
        <div className="taps" role="group" aria-label={`Report the light in ${name}`}>
          <span>{mine ? `You reported at ${clock(new Date(mine.at))}` : 'Report the light here'}</span>
          <div>{TAPS.map(([kind, word]) => <button key={kind} type="button" className="button" aria-pressed={mine?.kind === kind} aria-disabled={busy || undefined} onClick={() => tell(kind)}>{word}</button>)}</div>
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      )}
    </section>
  )
}
