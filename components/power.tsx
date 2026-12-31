const time = (slot: number) => `${String(Math.floor(slot / 2)).padStart(2, '0')}:${slot % 2 ? '30' : '00'}`
export const watts = (w: number) => Math.round(w).toLocaleString('en-NG')

/** Average power in each half hour. */
export function PowerBars({ slots, current }: { slots: (number | null)[]; current: number | null }) {
  const top = Math.max(200, ...slots.map((s) => s ?? 0))
  const peak = slots.reduce<number>((best, s, i) => ((s ?? 0) > (slots[best] ?? 0) ? i : best), 0)
  return (
    <div className="bars-wrap">
      <div className="bars" role="img" aria-label={slots[peak] ? `Highest half hour ${watts(slots[peak])} W at ${time(peak)}` : 'No readings'}>
        {slots.map((s, i) => (
          <div key={i} className="bar" data-now={i === current || undefined} data-peak={(i === peak && s !== null) || undefined}
            title={s === null ? undefined : `${time(i)}, ${watts(s)} W`} style={{ '--i': i } as React.CSSProperties}>
            {i === peak && s !== null && <em data-side={i < 8 ? 'start' : i > 39 ? 'end' : undefined}>{watts(s)} W</em>}
            <i style={{ height: `${((s ?? 0) / top) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="bars-foot" aria-hidden="true"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
    </div>
  )
}
