export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR
export const ZONE = 'Africa/Lagos'

// Lagos is UTC+1 all year, so a day boundary is a fixed offset.
const OFFSET = HOUR

export const dayStart = (at: Date) => new Date(Math.floor((at.getTime() + OFFSET) / DAY) * DAY - OFFSET)
export const addDays = (day: Date, n: number) => new Date(day.getTime() + n * DAY)
export const dayKey = (at: Date) => new Date(at.getTime() + OFFSET).toISOString().slice(0, 10)

/** Midnight in Lagos for "2026-12-31", or null if that is not a real date. */
export function parseDay(key: string | undefined): Date | null {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null
  const at = new Date(`${key}T00:00:00+01:00`)
  return !Number.isNaN(at.getTime()) && dayKey(at) === key ? at : null
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, ...options })
  return (at: Date) => f.format(at)
}
export const clock = format({ hour: '2-digit', minute: '2-digit' })
export const longDay = format({ weekday: 'long', day: 'numeric', month: 'long' })
export const stepDay = format({ weekday: 'short', day: 'numeric', month: 'long' })
export const shortDay = format({ weekday: 'short', day: 'numeric' })
export const weekday = format({ weekday: 'short' })
export const dateShort = format({ day: 'numeric', month: 'short' })
export const monthName = format({ month: 'long', year: 'numeric' })

/** "Today", "Yesterday" or the day in full. */
export const dayName = (at: Date, now: Date) =>
  dayKey(at) === dayKey(now) ? 'Today' : dayKey(at) === dayKey(addDays(now, -1)) ? 'Yesterday' : longDay(at)

/** "3 h 12 min", "45 min", "40 s" */
export function span(ms: number): string {
  if (ms > 0 && ms < MINUTE) return `${Math.max(1, Math.round(ms / 1000))} s`
  const total = Math.max(0, Math.round(ms / MINUTE))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}
