'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

/** A pane that fills at the top of the page from the press on a link until the next page is there. */
export function Going() {
  const at = `${usePathname()}?${useSearchParams()}`
  const [from, setFrom] = useState<string | null>(null)
  useEffect(() => {
    const press = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a')
      if (!link || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target || link.hasAttribute('download') || link.origin !== location.origin) return
      if (link.pathname + link.search !== location.pathname + location.search) setFrom(at)
    }
    document.addEventListener('click', press, true)
    return () => document.removeEventListener('click', press, true)
  }, [at])
  return from === at && <div className="going" role="progressbar" aria-label="Opening"><i /></div>
}
