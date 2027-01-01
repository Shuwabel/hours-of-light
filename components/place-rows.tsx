import Link from 'next/link'
import { KIND_NAMES } from '@/lib/places.ts'
import { SURE, homesSaid, type Found } from '@/lib/view.ts'
import { MiniUsual } from './raster.tsx'

type Row = Found & { km?: number }
const FIRST = 24

/** Places with their usual day in small, a long list folded after the first ones. `beside` shows the difference to the place somebody is looking at. */
export function PlaceRows({ list, beside }: { list: Row[]; beside?: number }) {
  if (list.length <= 40) return <Rows list={list} beside={beside} />
  return (
    <>
      <Rows list={list.slice(0, FIRST)} beside={beside} />
      <details className="rest more"><summary><strong>{list.length - FIRST} more</strong><span /></summary><Rows list={list.slice(FIRST)} beside={beside} /></details>
    </>
  )
}

function Rows({ list, beside }: { list: Row[]; beside?: number }) {
  return (
    <ul className="places">
      {list.map(({ place, figure, km }) => {
        const more = beside === undefined ? 0 : figure.light - beside
        return (
          <li key={place.id}>
            <Link href={`/${place.id}`} prefetch={false}>
              <MiniUsual profile={figure.profile} />
              <div>
                <strong>{place.name}</strong>
                <span>{km === undefined ? `${homesSaid(figure.meters)} homes${figure.sure === 'good' ? '' : `, certainty ${SURE[figure.sure].toLowerCase()}`}` : `${KIND_NAMES[place.kind]}, ${Math.max(1, Math.round(km))} km`}</span>
              </div>
              <b>{figure.light}<small> h</small>{beside !== undefined && <span data-more={Math.sign(more)}>{more > 0 ? `+${more}` : more < 0 ? `−${-more}` : 'same'}</span>}</b>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
