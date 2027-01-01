import Link from 'next/link'
import { Frame } from '@/components/frame.tsx'

export default function NotFound() {
  return (
    <Frame at={null}>
      <main className="text"><section className="block"><h1>No such page</h1><p>Search for a place above, or <Link href="/">open the map</Link>.</p></section></main>
    </Frame>
  )
}
