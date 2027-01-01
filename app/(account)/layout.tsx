import { Frame } from '@/components/frame.tsx'

/** The same window for everybody who stands at the door. */
export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <Frame at="/my" search={false}>
      <main className="login">
        <div className="login-window" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
        <div className="login-side">{children}</div>
      </main>
    </Frame>
  )
}
