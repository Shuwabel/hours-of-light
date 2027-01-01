import Link from 'next/link'
import type { Day } from '@/lib/stats.ts'
import { MINUTE, addDays, longDay, shortDay, span } from '@/lib/time.ts'
import { bestHours, evening, hoursSaid } from '@/lib/view.ts'
import type { Figure } from '@/lib/figure.ts'

const at = (minute: number) => `${(minute / 1440) * 100}%`

/** A window with a pane of glass for every day, midnight to midnight across. A pane opens its day. */
export function DaysWindow({ days, shown, now, linkTo }: { days: Day[]; shown: string; now: Date; linkTo: (day: Date) => string }) {
  return (
    <div className="window" style={{ '--n': days.length } as React.CSSProperties}>
      <div className="window-scale" aria-hidden="true">{[0, 6, 12, 18, 24].map((h) => <span key={h}>{String(h).padStart(2, '0')}:00</span>)}</div>
      <div className="window-frame" aria-hidden="true" />
      <ul>
        {days.map((d, i) => {
          const empty = !d.on.length && !d.out.length
          return (
            <li key={d.key}>
              <Link href={linkTo(d.start)} scroll={false} aria-current={d.key === shown ? 'date' : undefined} aria-label={`${longDay(d.start)}, ${empty ? 'nothing known' : `${span(d.light * MINUTE)} of light`}`} style={{ '--i': i } as React.CSSProperties}>
                <span>{shortDay(d.start)}</span>
                <span className="glass">
                  {now < addDays(d.start, 1) && <i className="ahead" style={{ width: at((addDays(d.start, 1).getTime() - now.getTime()) / MINUTE) }} />}
                  {d.out.map(([a, b]) => <i key={a} className="dark" style={{ left: at(a), width: at(b - a) }} />)}
                  {d.on.map(([a, b]) => <i key={a} className="lit" style={{ left: at(a), width: at(b - a) }} />)}
                </span>
                <b>{empty ? '–' : Math.round(d.light / 60)}<small> h</small></b>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** The usual day of an area: 24 panes side by side, each lit as high as that hour had light. */
export function UsualPanes({ profile }: { profile: number[] }) {
  return (
    <div className="usual" role="img" aria-label={`Share of each hour with light: ${profile.map((p, h) => `${String(h).padStart(2, '0')}:00 ${p}%`).join(', ')}`}>
      <div className="sash">{profile.map((p, h) => <i key={h} title={`${hoursSaid(h, 1)}, light ${p}% of the time`} style={{ '--p': p, '--i': h } as React.CSSProperties} />)}</div>
      <div className="clock">{[0, 3, 6, 9, 12, 15, 18, 21, 24].map((h) => <span key={h}>{String(h).padStart(2, '0')}:00</span>)}</div>
    </div>
  )
}

export function UsualDay({ figure, of, info }: { figure: Figure; of?: string; info: React.ReactNode }) {
  const { most, least } = bestHours(figure.profile)
  return (
    <section className="block wall usual-day" aria-labelledby="usual">
      <div className="wall-head">
        <h2 id="usual">Usual day{of && `, ${of}`}</h2>
        {info}
      </div>
      <UsualPanes profile={figure.profile} />
      <dl className="trio">
        <div><dt>Evening</dt><dd>{evening(figure).toFixed(1)}<small> of 5 h</small></dd></div>
        <div><dt>Most light</dt><dd>{hoursSaid(most[0])}<small> {most[1]}%</small></dd></div>
        <div><dt>Least light</dt><dd>{hoursSaid(least[0])}<small> {least[1]}%</small></dd></div>
      </dl>
    </section>
  )
}
