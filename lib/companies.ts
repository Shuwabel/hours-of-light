import { dataFile, places } from './places.ts'

export interface Company { id: string; name: string; short: string; site: string | null; phone?: string | null; kind: 'disco' | 'subco' | 'ringfence'; parent: string | null }
export interface StateMarket { state: string; companies: string[]; regulator: string | null; regulatorName: string | null; regulatorSince: string | null }
interface File { companies: Company[]; states: StateMarket[]; splits: { state: string; company: string; lgas: string[]; confidence: 'confirmed' | 'likely' }[] }

const plain = (name: string) => name.normalize('NFD').toLowerCase().replace(/[^a-z]/g, '')

function load() {
  const file = JSON.parse(dataFile('discos.json')) as File
  const states = new Map(places().children('').map((s) => [s.name, s.id]))
  const byArea = new Map<string, { company: string; sure: boolean }>()
  const markets = new Map<string, StateMarket>()
  for (const market of file.states) {
    const id = states.get(market.state)
    if (!id) throw new Error(`no such state: ${market.state}`)
    markets.set(id, market)
    if (market.companies.length === 1) byArea.set(id, { company: market.companies[0], sure: true })
  }
  for (const split of file.splits) {
    const state = states.get(split.state)!
    const lgas = new Map(places().children(state).flatMap((l) => [l.name, ...(l.aka ?? [])].map((n) => [plain(n), l.id])))
    for (const name of split.lgas) {
      const id = lgas.get(plain(name))
      if (!id) throw new Error(`no such LGA in ${split.state}: ${name}`)
      byArea.set(id, { company: split.company, sure: split.confidence === 'confirmed' })
    }
  }
  return { companies: file.companies, markets, byArea }
}

const store = globalThis as unknown as { __companies?: ReturnType<typeof load> }
const data = () => (store.__companies ??= load())

export const companies = () => data().companies
export const company = (id: string) => data().companies.find((c) => c.id === id)
export const marketOf = (place: string) => data().markets.get(place.split('/')[0])

/** The company that serves a place; null where a state has several and the place is the whole state. */
export function companyAt(place: string): string | null {
  const [state, lga] = place.split('/')
  return (data().byArea.get(`${state}/${lga}`) ?? data().byArea.get(state))?.company ?? null
}
/** Whether that is confirmed by a source, or only likely. */
export const companySure = (place: string) => {
  const [state, lga] = place.split('/')
  return (data().byArea.get(`${state}/${lga}`) ?? data().byArea.get(state))?.sure ?? false
}
/** The states a company serves, in whole or in part; for one that was split up, those of its parts as well. */
export function statesOf(id: string) {
  const mine = new Set([id, ...data().companies.filter((c) => c.parent === id).map((c) => c.id)])
  return places().children('').filter((s) => data().markets.get(s.id)?.companies.some((c) => mine.has(c)))
}
