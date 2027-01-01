'use client'
import { useState } from 'react'

/** Hands the page to whatever the phone shares with; on a computer it copies the address, or the text. */
export function ShareButton({ title, text, label = 'Share', kind = '' }: { title: string; text?: string; label?: string; kind?: '' | 'main' }) {
  const [said, setSaid] = useState('')
  async function share() {
    const url = location.href
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share(text ? { title, text } : { title, url })
      await navigator.clipboard.writeText(text ?? url)
      setSaid('Copied')
    } catch (error) {
      if ((error as Error).name === 'AbortError') return
      setSaid('Could not copy')
    }
    setTimeout(() => setSaid(''), 2500)
  }
  return <button type="button" className={`button ${kind}`.trim()} onClick={share}><span aria-live="polite">{said || label}</span></button>
}
