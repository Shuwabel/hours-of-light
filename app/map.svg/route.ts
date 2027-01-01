import { paneMap, shadeOf } from '@/lib/map.ts'

export const dynamic = 'force-static'
export const revalidate = 3600

/** Each shade of glass: top, middle and foot of the pane. */
const GLASS = [['#555134', '#464020', '#3b3414'], ['#7b6b38', '#6c581e', '#614b0e'], ['#a9873f', '#9b731b', '#8e6503'], ['#d7a549', '#c98f1b', '#bc8000'], ['#ffc758', '#f3b027', '#e6a006'], ['#fff59f', '#ffe283', '#f4d374']]

/** The whole country as a window with a pane for every LGA. */
export async function GET() {
  const { box, panes, lines } = await paneMap()
  const around = 14
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x - around} ${box.y - around} ${box.width + 2 * around} ${box.height + 2 * around}">
<defs>${GLASS.map(([a, b, c], i) => `<linearGradient id="g${i}" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}</defs>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
<path d="${lines[2]}" stroke="#0a1f19" stroke-width="26" opacity=".55" transform="translate(5 11)"/>
<path d="${lines[2]}" stroke="#0a1f19" stroke-width="15"/></g>
${panes.map((p) => { const shade = shadeOf(p.light); return `<path fill="${shade === null ? '#12352b' : `url(#g${shade})`}" d="${p.d}"/>` }).join('')}
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
<path d="${lines[0]}" stroke="#fff" stroke-opacity=".2" stroke-width="1.4" transform="translate(.9 1.3)"/>
<path d="${lines[0]}" stroke="#0d2720" stroke-width="2"/>
<path d="${lines[1]}" stroke="#0a1f19" stroke-width="7"/><path d="${lines[1]}" stroke="#93a49c" stroke-width="3.4"/>
<path d="${lines[2]}" stroke="#7f8f87" stroke-width="9"/><path d="${lines[2]}" stroke="#dfe7e2" stroke-width="3.6"/></g></svg>`
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400' } })
}
