import type { Day } from '@/lib/stats.ts'
import { span } from '@/lib/time.ts'
import { byHour } from './raster.tsx'

const two = (n: number) => String(n).padStart(2, '0')

/**
 * A louvre window with a glass slat for every hour, midnight at the top.
 * A slat is lit for exactly the minutes that had light. Hours still to come stand open.
 */
export function LouvreWindow({ day, nowMinute }: { day: Day; nowMinute: number | null }) {
  const lit = byHour(day.on)
  const dark = byHour(day.out)
  const nowHour = nowMinute === null ? 24 : Math.floor(nowMinute / 60)
  return (
    <div className="louvre" role="img" aria-label={`${span(day.light * 60_000)} of light, by hour`}>
      <div className="louvre-scale" aria-hidden="true">{[0, 15, 30, 45, 60].map((m) => <span key={m}>{m}</span>)}</div>
      <div className="louvre-hours" aria-hidden="true">
        {Array.from({ length: 24 }, (_, h) => <span key={h}>{h % 3 === 0 ? `${two(h)}:00` : ''}</span>)}
      </div>
      <div className="louvre-frame">
        {Array.from({ length: 24 }, (_, h) => {
          const minutes = lit.filter((p) => p[0] === h).reduce((sum, [, a, b]) => sum + b - a, 0)
          return (
            <div key={h} className="slat" data-open={h > nowHour || undefined} style={{ '--i': h } as React.CSSProperties}
              title={h > nowHour ? undefined : `${two(h)}:00 to ${two(h + 1)}:00, ${Math.round(minutes)} min of light`}>
              <div className="glass">
                {[...dark.map((p) => ['dark', ...p] as const), ...lit.map((p) => ['lit', ...p] as const)]
                  .filter((p) => p[1] === h)
                  .map(([kind, , a, b]) => (
                    <i key={kind + a} className={kind} style={{ left: `${a / 0.6}%`, width: `${(b - a) / 0.6}%` }} />
                  ))}
                {h === nowHour && nowMinute !== null && <b style={{ left: `${(nowMinute % 60) / 0.6}%` }} />}
              </div>
            </div>
          )
        })}
      </div>
      <div className="louvre-sill" />
    </div>
  )
}
