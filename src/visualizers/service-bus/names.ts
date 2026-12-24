import type { ActorId } from '../../engine'
import { CONSUMER_PREFIX, PRODUCER, QUEUE } from './rules'

/** What the viewer calls each Actor. */
export function actorName(id: ActorId): string {
  if (id === PRODUCER) return 'Producer'
  if (id === QUEUE) return 'Queue'
  return id.replace(CONSUMER_PREFIX, 'Consumer ')
}
