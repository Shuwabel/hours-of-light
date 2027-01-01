'use client'
import { useState } from 'react'
import type { Slot, Span } from '@/lib/stats.ts'

interface Props {
  on: Span[]
  out: Span[]
  slots: (Slot | null)[]
  /** For each hour the share of the last 30 days with light, in percent: shown for the hours still to come. */
  usual: number[] | null
  nowMinute: number | null
  /** The home's own limits for the voltage. */
  limits: [low: number, high: number]
}
const two = (n: number) => String(n).padStart(2, '0')
const time = (slot: number) => `${two(Math.floor(slot / 2))}:${slot % 2 ? '30' : '00'}`
const whole = (n: number) => Math.round(n).toLocaleString('en-NG')
const overlap = (spans: Span[], from: number, to: number) => spans.reduce((sum, [a, b]) => sum + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0)
const at = (minute: number) => `${(minute / 1440) * 100}%`

/** One day under one clock: light, power and voltage, and what was measured in the half hour under the finger. */
export function DayChart({ on, out, slots, usual, nowMinute, limits: [low, high] }: Props) {
  const until = nowMinute ?? 1440
  const top = Math.max(200, ...slots.map((s) => s?.watts ?? 0))
  const peak = slots.reduce((best, s, i) => ((s?.watts ?? 0) > (slots[best]?.watts ?? 0) ? i : best), 0)
  const [picked, setPicked] = useState<number | null>(null)
  const slot = picked ?? (nowMinute === null ? peak : Math.floor(nowMinute / 30))

  const volts = slots.filter((s) => s !== null)
  const [bottom, ceiling] = [Math.min(low, ...volts.map((s) => s.low)) - 6, Math.max(high, ...volts.map((s) => s.high)) + 6]
  const up = (v: number) => `${((v - bottom) / (ceiling - bottom)) * 100}%`

  function say(i: number): string {
    const [from, to] = [i * 30, Math.min(i * 30 + 30, until)]
    if (from >= until) return usual ? `Light ${usual[Math.floor(i / 2)]}% of the time in the last 30 days` : 'Still to come'
    const [lit, dark] = [overlap(on, from, to), overlap(out, from, to)]
    const long = Math.round(to - from)
    const light = lit >= long - 0.5 ? 'Light on' : lit > 0.5 ? `Light ${Math.round(lit)} of ${long} min` : dark > 0 ? 'Light out' : 'Nothing known'
    const s = slots[i]
    return s ? `${light}, ${whole(s.watts)} W, ${Math.round((s.low + s.high) / 2)} V` : light
  }
  const said = say(slot)

  return (
    <div className="day-chart">
      <p className="readout"><strong>{time(slot)} to {time(slot + 1)}</strong> {said}</p>
      <div className="lanes">
        <span>Light</span>
        <div className="lane strip-lane" aria-hidden="true">
          <div className="glass">
            {[...out.map((s) => ['dark', ...s] as const), ...on.map((s) => ['lit', ...s] as const)].map(([kind, a, b]) => <i key={kind + a} className={kind} style={{ left: at(a), width: at(b - a) }} />)}
            {nowMinute !== null && (
              <div className="to-come" style={{ left: at(until) }}>
                {usual && until < 1260 && <span>Usual</span>}
                {usual?.map((share, h) => (h + 1) * 60 > until && <u key={h} style={{ width: `${(Math.min(60, (h + 1) * 60 - until) / (1440 - until)) * 100}%`, '--p': share } as React.CSSProperties} />)}
              </div>
            )}
          </div>
        </div>
        <small aria-hidden="true" />

        <span>Power</span>
        <div className="lane bars" aria-hidden="true">
          {slots.map((s, i) => <div key={i} className="bar" data-now={(nowMinute !== null && i === Math.floor(nowMinute / 30)) || undefined} style={{ '--i': i } as React.CSSProperties}><i style={{ height: `${((s?.watts ?? 0) / top) * 100}%` }} /></div>)}
        </div>
        <small aria-hidden="true">{whole(top)} W</small>

        <span>Voltage</span>
        <div className="lane volts" aria-hidden="true">
          <b style={{ bottom: up(low), top: `calc(100% - ${up(high)})` }} />
          {slots.map((s, i) => s && <i key={i} data-bad={s.low < low || s.high > high || undefined} style={{ left: `${(i / 48) * 100}%`, bottom: up(s.low), height: `calc(${up(s.high)} - ${up(s.low)})` }} />)}
        </div>
        <small className="limits" aria-hidden="true"><i style={{ bottom: up(high) }}>{high} V</i><i style={{ bottom: up(low) }}>{low} V</i></small>

        <div className="clock" aria-hidden="true">{[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => <span key={h}>{two(h)}:00</span>)}</div>
        <div className="touch">
          <em aria-hidden="true" style={{ left: `${((slot + 0.5) / 48) * 100}%` }} />
          <input type="range" min={0} max={47} value={slot} aria-label="Half hour of the day" aria-valuetext={`${time(slot)}. ${said}`} onChange={(e) => setPicked(Number(e.target.value))}
            onPointerMove={(e) => {
              if (e.pointerType !== 'mouse') return
              const box = e.currentTarget.getBoundingClientRect()
              setPicked(Math.min(47, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * 48))))
            }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setPicked(null) }} />
        </div>
      </div>
    </div>
  )
}
