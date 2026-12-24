import type { ActorId, Transit } from '../../engine'
import type { Point } from './layout'

/** The least space between the centres of two dots. */
export const DOT_SPACING = 28

/** Where dots that would cover one another go instead, in spacings above or below the path. */
const LANES = [0, 1, -1, 2, -2, 3]

export interface Scene {
  /** The centre of an Actor's box. */
  position: (id: ActorId) => Point
  halfWidth: (id: ActorId) => number
  actorName: (id: ActorId) => string
}

export interface Dot extends Point {
  key: string
  /** The Message's id, or how many are folded into this dot. */
  text: string
  label: string
}

/** A point on the side of a box that faces `other`, a little way towards it. */
function side(at: Point, halfWidth: number, other: Point): Point {
  return { x: at.x + Math.sign(other.x - at.x) * halfWidth, y: at.y + (other.y - at.y) * 0.3 }
}

/** Where to draw the Messages in flight at `moment`, none on top of another. */
export function travellingDots(inFlight: Transit[], moment: number, scene: Scene): Dot[] {
  const dots: Dot[] = []
  /** The dot standing for those that found no free lane, by route. */
  const rest = new Map<string, { dot: Dot; count: number }>()

  for (const { message, from, to, sentAt, arrivesAt } of inFlight) {
    const start = side(scene.position(from), scene.halfWidth(from), scene.position(to))
    const end = side(scene.position(to), scene.halfWidth(to), scene.position(from))
    const done = (moment - sentAt) / (arrivesAt - sentAt)
    const x = start.x + (end.x - start.x) * done
    const y = start.y + (end.y - start.y) * done
    const route = `moving from ${scene.actorName(from)} to ${scene.actorName(to)}`
    const free = LANES.map((lane) => y + lane * DOT_SPACING).find((at) =>
      dots.every((dot) => Math.hypot(dot.x - x, dot.y - at) >= DOT_SPACING - 2),
    )
    if (free !== undefined) {
      dots.push({ key: `${message.id} ${to}`, x, y: free, text: message.id, label: `${message.id} ${route}` })
      continue
    }
    const key = `${from} ${to}`
    // The last dot drawn gives up its place to the count, which then includes it.
    const group = rest.get(key) ?? { dot: dots.at(-1)!, count: 1 }
    rest.set(key, group)
    group.count++
    Object.assign(group.dot, { key: `more ${key}`, text: `+${group.count}`, label: `${group.count} more messages ${route}` })
  }
  return dots
}
