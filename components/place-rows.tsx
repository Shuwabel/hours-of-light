import Link from 'next/link'
import { KIND_NAMES } from '@/lib/places.ts'
import { SURE, homesSaid, type Found } from '@/lib/view.ts'
import { MiniUsual } from './raster.tsx'

/** Places with their usual day in small. `beside` shows the difference to the place somebody is looking at. */
export function PlaceRows({ list, beside }: { list: (Found & { km?: number })[]; beside?: number }) {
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
