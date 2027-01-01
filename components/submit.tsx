'use client'

/** The button of a form. While busy it stays in place and keeps the keyboard's focus, but does nothing. */
export function Submit({ busy, kind = 'main', children }: { busy: boolean; kind?: 'main' | 'red' | ''; children: React.ReactNode }) {
  return <button className={`button ${kind}`.trim()} aria-disabled={busy || undefined} onClick={(e) => { if (busy) e.preventDefault() }}>{children}</button>
}
