import { readFileSync } from 'node:fs'
import { cells } from '../../lib/places.ts'

/** The states a company's feeders can be in, by the names the orders use. */
const STATES: Record<string, string[]> = {
  AEDC: ['fct', 'kogi', 'niger', 'nasarawa'], BEDC: ['edo', 'delta', 'ondo', 'ekiti'], EKEDC: ['lagos', 'ogun'], IKEDC: ['lagos', 'ogun'],
  IBEDC: ['oyo', 'ogun', 'osun', 'kwara', 'niger', 'ekiti', 'kogi'], EEDC: ['enugu', 'anambra', 'imo', 'abia', 'ebonyi'],
  PHED: ['rivers', 'bayelsa', 'akwa-ibom', 'cross-river'], KAEDC: ['kaduna', 'kebbi', 'sokoto', 'zamfara'], KEDCO: ['kano', 'katsina', 'jigawa'],
  JEDC: ['plateau', 'bauchi', 'benue', 'gombe'], YEDC: ['adamawa', 'borno', 'taraba', 'yobe'],
}
export const COMPANY: Record<string, string> = {
  AEDC: 'aedc', BEDC: 'bedc', EKEDC: 'eko', IKEDC: 'ikeja', IBEDC: 'ibadan', EEDC: 'enugu', PHED: 'phed', KAEDC: 'kaduna', KEDCO: 'kano', JEDC: 'jos', YEDC: 'yola',
}

export interface Row { company: string; states: string[]; name: string; band: string; areas: string[]; /** The company's office it belongs to: near, but not the area it serves. */ office: string; month: string }

const table = (file: string): Record<string, string>[] => {
  // A cell in quotes may run over several lines: a line with an odd number of quotes goes on in the next.
  const lines: string[] = []
  let open = ''
  for (const part of readFileSync(`.data/source/${file}`, 'utf8').split(/\r?\n/)) {
    open = open ? `${open} ${part}` : part
    if ((open.split('"').length - 1) % 2) continue
    if (open) lines.push(open)
    open = ''
  }
  const [names, ...rows] = lines.map(cells)
  return rows.map((row) => Object.fromEntries(row.map((c, i) => [names[i], c])))
}
const slugState = (name: string) => name.toLowerCase().replace(/\s+/g, '-')

/** "GWARINPA 1ST AVENUE AND ENVIRONS" says Gwarinpa: takes off what is not part of a name. */
const bare = (text: string) => text
  .replace(/\b(1[13]2?|33|415|0\.415) ?kv\b|\b\d+ ?x ?\d+(\.\d+)? ?mva\b|\b\d+ ?mva\b/gi, ' ')
  .replace(/\b(injection|transmission)? ?(sub-? ?station|s\/s|iss|ts|t\/s)\b|\b(feeder|fdr|environs?|its|axis|part of|parts of|and its|general|area|town|community|village|suburbs?|express(way)?|lga)\b/gi, ' ')
  .replace(/[()_.]/g, ' ').replace(/\s+/g, ' ').trim()

export function feederRows(): Row[] {
  const known = new Map(table('grid-feeders.csv').map((f) => [f.feeder_id, f]))
  const flat = (text: string) => bare(text).toLowerCase().replace(/[^a-z]/g, '').replace(/bu$/, '')
  const offices = new Set([...known.values()].map((f) => `${f.disco}|${flat(f.business_unit)}`))
  const rows: Row[] = []
  const seen = new Set<string>()
  const add = (r: Row) => {
    const key = `${r.company}|${r.name}|${r.states.join()}`.toLowerCase()
    if (!seen.has(key) && /^[A-E]$/.test(r.band)) { seen.add(key); rows.push(r) }
  }
  for (const a of table('grid-areas.csv')) {
    const feeder = known.get(a.feeder_id)
    const atOffice = offices.has(`${a.disco}|${flat(a.location)}`)
    // "11-EJIGBOINJ-T2-IDIMU" ends in the place it goes to.
    const end = a.disco === 'IKEDC' ? a.source_feeder_name.split('-').at(-1)! : feeder?.feeder_name ?? ''
    const text = [atOffice ? '' : a.location, ...a.streets.split(/[,;&/\n]|\band\b/i), end]
    add({
      company: COMPANY[a.disco], states: feeder && feeder.state !== 'UNKNOWN' ? [slugState(feeder.state)] : STATES[a.disco],
      name: a.source_feeder_name.replace(/\s+/g, ' ').trim(), band: a.band_in_source || (feeder?.latest_band ?? ''), month: a.source_month,
      office: bare(atOffice ? a.location : feeder?.business_unit ?? '').replace(/ BU$/i, ''),
      areas: text.map(bare).filter((t) => t.length > 2),
    })
    if (feeder) seen.add(`${COMPANY[a.disco]}|${feeder.feeder_name}|${slugState(feeder.state)}`.toLowerCase())
  }
  // Feeders without a list of streets still carry a name and the office they belong to. Older ones may be gone.
  for (const f of known.values()) {
    if (f.last_seen < '2026-06' || f.state === 'UNKNOWN' || f.feeder_name.length > 60) continue
    add({ company: COMPANY[f.disco], states: [slugState(f.state)], name: f.feeder_name, band: f.latest_band, month: f.last_seen, areas: [bare(f.feeder_name)].filter((t) => t.length > 2), office: bare(f.business_unit).replace(/ BU$/i, '') })
  }
  return rows
}
