/**
 * Simplifies borders without opening gaps between neighbours: every stretch of border is cut out once,
 * simplified once, and used by the areas on both sides.
 */
export type Point = [number, number]
export type Ring = Point[]
export interface Shape { id: number; rings: Ring[] }

/** Borders by number. A ring lists its borders; ~n means border n walked backwards. */
export interface Topology { arcs: Point[][]; shapes: { id: number; rings: number[][] }[] }

const key = ([x, y]: Point) => `${x.toFixed(6)},${y.toFixed(6)}`

export function topology(shapes: Shape[]): Topology {
  // A point is a corner where the borders that meet there are not simply the two sides of one line.
  const around = new Map<string, Set<string>>()
  for (const { rings } of shapes) for (const ring of rings) {
    for (let i = 0; i < ring.length - 1; i++) {
      const here = key(ring[i])
      const near = around.get(here) ?? new Set()
      near.add(key(ring[(i + 1) % (ring.length - 1)])).add(key(ring[(i - 1 + ring.length - 1) % (ring.length - 1)]))
      around.set(here, near)
    }
  }
  const corner = (p: Point) => around.get(key(p))!.size !== 2

  const arcs: Point[][] = []
  const known = new Map<string, number>()
  const number = (line: Point[]) => {
    const [forward, backward] = [line, line.toReversed()].map((l) => l.map(key).join(' '))
    const same = known.get(forward)
    if (same !== undefined) return same
    const turned = known.get(backward)
    if (turned !== undefined) return ~turned
    known.set(forward, arcs.length)
    return arcs.push(line) - 1
  }

  return {
    arcs,
    shapes: shapes.map(({ id, rings }) => ({
      id,
      rings: rings.map((closed) => {
        const ring = closed.slice(0, -1)
        let first = ring.findIndex(corner)
        // An island has no corner. Begin at its smallest point, so that both sides of a lake border agree.
        if (first < 0) first = ring.reduce((best, p, i) => (key(p) < key(ring[best]) ? i : best), 0)
        const turned = [...ring.slice(first), ...ring.slice(0, first), ring[first]]
        const parts: number[] = []
        let line: Point[] = [turned[0]]
        for (const p of turned.slice(1)) {
          line.push(p)
          if (corner(p)) { parts.push(number(line)); line = [p] }
        }
        if (line.length > 1) parts.push(number(line))
        return parts
      }),
    })),
  }
}

/** Drops the points that matter least (Visvalingam): those that make the smallest triangle with their neighbours. */
export function simplify(line: Point[], smallest: number): Point[] {
  const points = line.slice()
  const closed = key(points[0]) === key(points.at(-1)!)
  const area = (i: number) => {
    const [[ax, ay], [bx, by], [cx, cy]] = [points[i - 1], points[i], points[i + 1]]
    return Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2
  }
  while (points.length > (closed ? 4 : 2)) {
    let least = 1
    for (let i = 2; i < points.length - 1; i++) if (area(i) < area(least)) least = i
    if (area(least) >= smallest) break
    points.splice(least, 1)
  }
  return points
}

/** Whether a point lies inside rings (holes included, even-odd). */
export function inside([x, y]: Point, rings: Ring[]): boolean {
  let odd = false
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) odd = !odd
    }
  }
  return odd
}
