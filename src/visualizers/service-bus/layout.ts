import type { ActorId } from '../../engine'
import { PRODUCER, QUEUE } from './rules'

export const WIDTH = 720
export const HEIGHT = 420
export const BOX = { width: 160, height: 80 }
/** A Queue is larger, to hold rows of waiting Messages. */
export const QUEUE_BOX = { width: 176, height: 120 }

/** The dead-letter queue sits above its Queue. */
export const DEAD_LETTER_AT = { x: WIDTH / 2, y: 60 }

export interface Point {
  x: number
  y: number
}

/** The centre of each Actor. Consumers share the right-hand column. */
export function position(id: ActorId, consumerIds: ActorId[]): Point {
  if (id === PRODUCER) return { x: 100, y: HEIGHT / 2 }
  if (id === QUEUE) return { x: WIDTH / 2, y: HEIGHT / 2 }
  const index = consumerIds.indexOf(id)
  return { x: WIDTH - 100, y: (HEIGHT * (index + 1)) / (consumerIds.length + 1) }
}
