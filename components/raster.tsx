import type { Span } from '@/lib/stats.ts'

/** Cuts spans of the day into pieces of one hour each: [hour, from minute, to minute]. */
export function byHour(spans: Span[]): [number, number, number][] {
  const pieces: [number, number, number][] = []
  for (const [from, to] of spans) {
    for (let h = Math.floor(from / 60); h * 60 < to && h < 24; h++) {
      pieces.push([h, Math.max(from - h * 60, 0), Math.min(to - h * 60, 60)])
    }
  }
  return pieces
}

const path = (spans: Span[]) => byHour(spans).map(([h, a, b]) => `M${a.toFixed(1)} ${h * 4}h${(b - a).toFixed(1)}v3h-${(b - a).toFixed(1)}z`).join('')

/** The day window in small: 24 slats, an hour each. */
export function MiniWindow({ on, out, only }: { on: Span[]; out: Span[]; only?: 'out' }) {
  return (
    <svg className="mini" viewBox="0 0 60 95" preserveAspectRatio="none" aria-hidden="true">
      <path className="mini-none" d={path([[0, 1440]])} />
      <path className={only ? 'mini-hit' : 'mini-out'} d={path(out)} />
      {!only && <path className="mini-on" d={path(on)} />}
    </svg>
  )
}

/** The usual day of an area in small: each slat lit as far across as that hour had light. */
export function MiniUsual({ profile }: { profile: number[] }) {
  const lit = profile.flatMap((p, h): Span[] => (p ? [[h * 60, h * 60 + p * 0.6]] : []))
  return (
    <svg className="mini" viewBox="0 0 60 95" preserveAspectRatio="none" aria-hidden="true">
      <path className="mini-out" d={path([[0, 1440]])} /><path className="mini-on" d={path(lit)} />
    </svg>
  )
}
