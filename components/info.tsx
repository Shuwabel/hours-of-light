/** A small (i) that explains a term when somebody asks. */
export function Info({ about, children }: { about: string; children: React.ReactNode }) {
  return (
    <details className="info">
      <summary aria-label={`About ${about}`}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 9v5M10 6v.01" /></svg></summary>
      <div>{children}</div>
    </details>
  )
}
