import type { MinuteRecord } from './checkin.ts'

/** A made-up house. The same minute always gives the same reading, so its past can be asked for again. */

const DAY = 86_400
const LAGOS = 3_600

export function chance(...parts: number[]): number {
  let h = 2166136261
  for (const p of parts) {
    h = Math.imul(h ^ (p | 0), 16777619)
    h ^= h >>> 13
    h = Math.imul(h, 0x5bd1e995)
    h ^= h >>> 15
  }
  return (h >>> 0) / 4294967296
}

/** Outages that begin on a given day, as [start, end) in unix seconds. */
export function cuts(day: number): [number, number][] {
  const start = day * DAY - LAGOS
  const count = Math.floor(chance(day, 1) * 4) + (chance(day, 2) < 0.15 ? 2 : 0)
  return Array.from({ length: count }, (_, i) => {
    const from = start + Math.floor(chance(day, 10 + i) * 1440) * 60
    const long = chance(day, 30 + i) < 0.35
    const minutes = long ? 150 + chance(day, 50 + i) * 330 : 12 + chance(day, 50 + i) * 95
    return [from, from + Math.floor(minutes) * 60]
  })
}

export function scheduledLight(at: number): boolean {
  const day = Math.floor((at + LAGOS) / DAY)
  return ![...cuts(day - 1), ...cuts(day)].some(([from, to]) => at >= from && at < to)
}

export function reading(at: number): { volts: number; amps: number; watts: number } {
  const minute = Math.floor(at / 60)
  const local = at + LAGOS
  const day = Math.floor(local / DAY)
  const hour = (local % DAY) / 3600
  const between = (a: number, b: number) => (a < b ? hour >= a && hour < b : hour >= a || hour < b)

  let watts = 28 // router, chargers, standby
  if (minute % 48 < 19) watts += 135 // fridge
  if (between(21.5, 6.5)) watts += 130 // bedroom fans
  if (between(18.4, 23.2)) watts += 74 // lights
  if (between(17, 22.6)) watts += 105 // television
  if (between(12, 17)) watts += 65 // sitting-room fan
  if (chance(day, 70) < 0.55 && between(20 + chance(day, 71) * 2, 1 + chance(day, 72) * 3)) watts += minute % 26 < 17 ? 920 : 60 // air conditioner
  if (between(6.2 + chance(day, 73), 6.6 + chance(day, 73))) watts += 760 // water pump
  if (chance(day, 74) < 0.4 && between(7.1, 7.35)) watts += 1050 // iron
  if (chance(day, 75) < 0.3 && between(14, 15.2)) watts += 420 // washing machine
  watts *= 0.96 + chance(minute, 3) * 0.08

  const sag = between(18.5, 22.5) ? 14 : 0
  const slow = Math.sin(minute / 37) * 5 + Math.sin(minute / 211 + day) * 6
  const dip = chance(day, 80) < 0.12 && between(19, 21) ? 22 : 0
  const volts = 226 - sag - dip + slow + (chance(minute, 4) - 0.5) * 4
  const round = (n: number, d: number) => Number(n.toFixed(d))
  return { volts: round(volts, 1), amps: round(watts / volts / 0.92, 2), watts: round(watts, 1) }
}

export function record(minute: number): MinuteRecord {
  const { volts, amps, watts } = reading(minute)
  const round = (n: number) => Number(n.toFixed(2))
  return [
    minute, round(watts / 60), volts,
    round(volts - 1 - chance(minute, 5) * 4), round(volts + 1 + chance(minute, 6) * 4),
    amps, round(watts * (1.02 + chance(minute, 7) * 0.1)),
  ]
}
