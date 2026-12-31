'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/** Fetches new figures now and then, and at once when the page comes back into view. */
export function Refresh({ every }: { every: number }) {
  const router = useRouter()
  useEffect(() => {
    const update = () => { if (document.visibilityState === 'visible') router.refresh() }
    const timer = setInterval(update, every)
    document.addEventListener('visibilitychange', update)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update) }
  }, [router, every])
  return null
}
