import type { Day, Span } from '@/lib/stats.ts'
import { span } from '@/lib/time.ts'
import { byHour } from './raster.tsx'

export const two = (n: number) => String(n).padStart(2, '0')

interface Slat { lit: Span[]; dark: Span[]; open?: boolean; title?: string; now?: number }

/** A louvre window with a glass slat for every hour, midnight at the top. */
function Louvre({ label, slats, unit = 'min' }: { label: string; slats: Slat[]; unit?: 'min' | '%' }) {
  const marks = unit === 'min' ? [0, 15, 30, 45, 60] : ['0%', '25%', '50%', '75%', '100%']
  return (
    <div className="louvre" role="img" aria-label={label}>
      <div className="louvre-scale" aria-hidden="true">{marks.map((m) => <span key={m}>{m}</span>)}</div>
      <div className="louvre-hours" aria-hidden="true">{slats.map((_, h) => <span key={h}>{h % 3 === 0 ? `${two(h)}:00` : ''}</span>)}</div>
      <div className="louvre-frame">
        {slats.map(({ lit, dark, open, title, now }, h) => (
          <div key={h} className="slat" data-open={open || undefined} style={{ '--i': h } as React.CSSProperties} title={title}>
            <div className="glass">
              {[...dark.map((s) => ['dark', ...s] as const), ...lit.map((s) => ['lit', ...s] as const)].map(([kind, a, b]) => (
                <i key={kind + a} className={kind} style={{ left: `${a / 0.6}%`, width: `${(b - a) / 0.6}%` }} />
              ))}
              {now !== undefined && <b style={{ left: `${now / 0.6}%` }} />}
            </div>
          </div>
        ))}
      </div>
      <div className="louvre-sill" />
    </div>
  )
}

/** One day of one home: a slat is lit for exactly the minutes that had light. Hours still to come stand open. */
export function LouvreWindow({ day, nowMinute }: { day: Day; nowMinute: number | null }) {
  const [lit, dark] = [byHour(day.on), byHour(day.out)]
  const nowHour = nowMinute === null ? 24 : Math.floor(nowMinute / 60)
  const of = (pieces: ReturnType<typeof byHour>, h: number) => pieces.filter((p) => p[0] === h).map(([, a, b]): Span => [a, b])
  return (
    <Louvre label={`${span(day.light * 60_000)} of light, by hour`} slats={Array.from({ length: 24 }, (_, h): Slat => {
      const mine = of(lit, h)
      return {
        lit: mine, dark: of(dark, h), open: h > nowHour,
        title: h > nowHour ? undefined : `${two(h)}:00 to ${two(h + 1)}:00, ${Math.round(mine.reduce((sum, [a, b]) => sum + b - a, 0))} min of light`,
        now: h === nowHour && nowMinute !== null ? nowMinute % 60 : undefined,
      }
    })} />
  )
}

/** The usual day of an area: a slat is lit as far across as that hour had light. */
export function UsualWindow({ profile }: { profile: number[] }) {
  return (
    <Louvre unit="%" label={`Share of each hour with light: ${profile.map((p, h) => `${two(h)}:00 ${p}%`).join(', ')}`}
      slats={profile.map((p, h): Slat => ({ lit: p ? [[0, p * 0.6]] : [], dark: p < 100 ? [[p * 0.6, 60]] : [], title: `${two(h)}:00 to ${two((h + 1) % 24)}:00, light ${p}% of the time` }))} />
  )
}
