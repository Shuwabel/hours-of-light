'use client'
import { useState } from 'react'
import { ShareButton } from './share-button.tsx'

/** The letter, to finish by hand. What is typed here goes nowhere. */
export function LetterForm({ text }: { text: string }) {
  const [now, setNow] = useState(text)
  return (
    <section className="block letter-block" aria-labelledby="letter">
      <div className="head"><h2 id="letter">Letter</h2><span>Add your name, address and meter number</span></div>
      <textarea aria-labelledby="letter" value={now} onChange={(e) => setNow(e.target.value)} spellCheck rows={26} />
      <div className="actions"><ShareButton title="Complaint about hours of light" text={now} label="Copy or share" kind="main" /></div>
    </section>
  )
}
