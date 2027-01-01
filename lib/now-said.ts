/** Light at this moment, in words: what the pages and the browser need of it. */
export type Light = 'on' | 'part' | 'out'
export const TAPS = ['on', 'out', 'low'] as const
export type Tap = (typeof TAPS)[number]
export type Heard = Record<Tap, number>
/** Homes with light and without. In the demo these are shares of homes, so they need not be whole. */
export interface Lit { on: number; out: number }
export interface Now {
  light: Light | null
  /** Homes with light, in steps of 20%. Only from meters, and only from 20 homes on. */
  share: number | null
  by: 'meters' | 'reports' | null
  heard: Heard
}

export const shareSaid = (share: number) => (share === 0 ? 'Under 10%' : share === 100 ? '90% or more' : `About ${share}%`)
export const SAID: Record<Light, string> = { on: 'On', part: 'Partly on', out: 'Out' }
