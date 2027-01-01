import type { Band } from './figure.ts'

const each = (a: number, b: number, c: number, d: number, e: number): Record<Band, number> => ({ A: a, B: b, C: c, D: d, E: e })

/** What the made-up grid is set to. Each number's source, or that it is our own guess, is in docs/generated-data.md. */
export const MODEL = {
  /** Hours a day an ordinary line of each band gets. */
  bands: each(21.9, 15.2, 11.8, 9.2, 7.4),
  /** Share of lines that fall far short, and the part of the promise those still get. */
  broken: each(0.14, 0.16, 0.16, 0.18, 0.2),
  brokenShare: [0.15, 0.6] as [number, number],
  /** Hours by which lines of one band differ, LGAs differ, and days of one line differ. */
  lineSpread: 1.9, lgaSpread: 1.3, daySpread: 1.8,
  /** The published hours are all from Lagos. Everywhere else gets this part of them. */
  elsewhere: 0.92,
  /** January to December; 1 is the yearly average. */
  months: [1.092, 1.014, 0.943, 1.0, 1.02, 0.962, 0.989, 1.021, 1.01, 1.0, 0.949, 1.0],
  storms: [0.6, 0.7, 1, 1.3, 1.4, 1.3, 1.2, 1.1, 1.3, 1.2, 0.7, 0.6],
  /** How often a cut begins in each hour, and how often a turn of light does. */
  cutHours: [2, 2, 2, 2, 2, 3, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 9, 11, 11, 10, 8, 5, 3],
  turnHours: [6, 5, 4, 4, 5, 6, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 3, 4, 6, 8, 8],
  /** Chance of a breakdown in any thirty days, and how many hours it lasts. */
  breakdown: each(0.03, 0.05, 0.08, 0.1, 0.13),
  breakdownHours: [10, 190] as [number, number],
  /** National grid collapses: day number, minute of the day, hours until most lines are back. */
  collapses: [
    { day: 20476, minute: 760, hours: 9 }, // 2026-01-23, total
    { day: 20480, minute: 648, hours: 4 }, // 2026-01-27, partial
    { day: 20745, minute: 760, hours: 4 }, // 2026-10-19, partial
    { day: 20803, minute: 785, hours: 9 }, // 2026-12-16, total
    { day: 20804, minute: 806, hours: 9 }, // 2026-12-17, total
  ] as { day: number; minute: number; hours: number }[],
  homes: { ownFault: 0.012, lost: 0.03, generator: 0.02, inverter: 0.012, madeUp: 0.008 },
}
