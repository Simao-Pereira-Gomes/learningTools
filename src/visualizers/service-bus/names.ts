import type { ActorId } from '../../engine'
import { PRODUCER } from './rules'

/** What the viewer calls each Actor. */
export function actorName(id: ActorId): string {
  if (id === PRODUCER) return 'Producer'
  if (id === 'queue') return 'Queue'
  return id.replace('consumer-', 'Consumer ')
}
