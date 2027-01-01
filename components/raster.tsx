import type { Span } from '@/lib/stats.ts'

/** The usual day of an area in small: 24 panes, each lit as high as that hour had light. */
export function MiniUsual({ profile }: { profile: number[] }) {
  return (
    <svg className="mini" viewBox="0 0 96 60" preserveAspectRatio="none" aria-hidden="true">
      <path className="mini-out" d="M0 0H96V60H0z" />
      <path className="mini-on" d={`M0 60${profile.map((p, h) => `V${(60 - p * 0.6).toFixed(1)}H${h * 4 + 4}`).join('')}V60z`} />
    </svg>
  )
}

/** When in the day an outage was: midnight to midnight across. */
export function MiniOutage({ out }: { out: Span[] }) {
  return (
    <svg className="mini mini-strip" viewBox="0 0 1440 10" preserveAspectRatio="none" aria-hidden="true">
      <path className="mini-none" d="M0 0H1440V10H0z" />
      <path className="mini-hit" d={out.map(([a, b]) => `M${a.toFixed(0)} 0H${Math.max(b, a + 30).toFixed(0)}V10H${a.toFixed(0)}z`).join('')} />
    </svg>
  )
}
