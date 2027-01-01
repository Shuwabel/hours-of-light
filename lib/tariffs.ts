import { company } from './companies.ts'
import type { Band } from './figure.ts'
import { dataFile } from './places.ts'

export interface Price { company: string; band: Band; class: string; naira: number; vatIncluded: boolean; order: string; from: string; sources: string[] }

const store = globalThis as unknown as { __tariffs?: Price[] }
const all = () => (store.__tariffs ??= (JSON.parse(dataFile('tariffs.json')) as { tariffs: Price[] }).tariffs)

/**
 * The prices a company charges homes, in naira a kWh before VAT. For a company that came out of another one and has
 * no published prices of its own, those of the other: `of` says whose they are.
 */
export function pricesOf(id: string | null): { of: string; list: Price[] } | null {
  if (!id) return null
  const list = all().filter((t) => t.company === id && t.class === 'Non-MD')
  return list.length ? { of: id, list } : pricesOf(company(id)?.parent ?? null)
}
export const priceOf = (id: string | null, band: Band) => pricesOf(id)?.list.find((p) => p.band === band) ?? null
