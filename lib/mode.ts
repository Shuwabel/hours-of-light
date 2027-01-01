/**
 * Without settings the app is the demo: generated homes, no accounts, no database, and the visitor's own
 * home kept in a cookie. MODE=live makes it the real app, with accounts in Postgres.
 */
export const isDemo = () => process.env.MODE !== 'live'

/** New accounts need this as well: docs/running.md says what the law asks of whoever opens them. */
export const signupsOpen = () => !isDemo() && process.env.SIGNUPS === 'open'
