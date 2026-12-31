import { mkdirSync } from 'node:fs'
import { schema } from './schema.ts'

export type Query = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>

export interface Db {
  query: Query
  /** Runs fn in one transaction. */
  tx<T>(fn: (query: Query) => Promise<T>): Promise<T>
  close(): Promise<void>
}

/** An embedded Postgres. Without a folder it lives in memory, which the tests use. */
export async function openEmbedded(folder?: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite')
  if (folder) mkdirSync(folder, { recursive: true })
  const pg = folder ? new PGlite(folder) : new PGlite()
  await pg.exec(schema)
  return {
    query: async <T>(sql: string, params?: unknown[]) => (await pg.query<T>(sql, params)).rows,
    tx: (fn) =>
      pg.transaction((t) => fn(async <T>(sql: string, params?: unknown[]) => (await t.query<T>(sql, params)).rows)),
    close: () => pg.close(),
  }
}

/**
 * A Postgres reached over the network. Its tables are made once, by scripts/hosted.ts, not here.
 * `ca` is the provider's own certificate authority: with it the server has to prove who it is.
 */
export async function openHosted(url: string, ca?: string): Promise<Db> {
  const { default: pg } = await import('pg')
  const address = new URL(url)
  // sslmode in the address would replace the settings below, and with them the check of the certificate.
  address.searchParams.delete('sslmode')
  const local = ['localhost', '127.0.0.1'].includes(address.hostname)
  const pool = new pg.Pool({
    connectionString: address.href,
    ssl: local && !ca ? false : { ca: ca || undefined, rejectUnauthorized: true },
    // Hosts run many copies of the app, and the provider's pooler shares the connections between them.
    max: 1,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  })
  // Without a listener, a connection dropped while idle would end the process.
  pool.on('error', (error) => console.error('database connection lost', error.message))
  return {
    query: async <T>(sql: string, params?: unknown[]) => (await pool.query(sql, params)).rows as T[],
    async tx(fn) {
      const client = await pool.connect()
      let broken: Error | undefined
      try {
        await client.query('begin')
        const result = await fn(async <T>(sql: string, params?: unknown[]) => (await client.query(sql, params)).rows as T[])
        await client.query('commit')
        return result
      } catch (error) {
        await client.query('rollback').catch((e: Error) => { broken = e })
        throw error
      } finally {
        client.release(broken)
      }
    },
    close: () => pool.end(),
  }
}

function open(): Promise<Db> {
  const { DATABASE_URL, DATABASE_CA, VERCEL } = process.env
  if (DATABASE_URL) return openHosted(DATABASE_URL, DATABASE_CA)
  if (VERCEL) throw new Error('DATABASE_URL is missing: files written on this host do not last')
  return openEmbedded('.data/db')
}

// Kept on globalThis: only one process may hold the embedded database, and hot reload must not open it twice.
const store = globalThis as unknown as { __db?: Promise<Db> }

export function db(): Promise<Db> {
  store.__db ??= Promise.resolve().then(open).catch((error) => {
    store.__db = undefined
    throw error
  })
  return store.__db
}
