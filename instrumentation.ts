export async function register() {
  // Vercel stops the app between requests; there the database's scheduler calls /api/tick instead.
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.VERCEL || process.env.MODE !== 'live') return
  const { tick } = await import('./lib/tick.ts')
  const store = globalThis as unknown as { __tick?: NodeJS.Timeout }
  clearInterval(store.__tick)
  store.__tick = setInterval(() => tick().catch((error) => console.error('tick failed', error)), 5_000)
}
