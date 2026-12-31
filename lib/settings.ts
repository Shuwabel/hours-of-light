import type { Db } from './db.ts'

export interface Settings {
  tariff: number | null
  volts_low: number
  volts_high: number
  alert_out: boolean
  alert_back: boolean
  alert_volts: boolean
}

export async function readSettings(db: Db): Promise<Settings> {
  const [row] = await db.query<Settings & { tariff: string | null }>(
    'select tariff, volts_low, volts_high, alert_out, alert_back, alert_volts from settings')
  return { ...row, tariff: row.tariff === null ? null : Number(row.tariff) }
}

export const meterId = () => process.env.METER_ID || 'sim-01'
