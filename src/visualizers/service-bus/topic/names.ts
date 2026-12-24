import type { ActorId } from '../../../engine'
import { PRODUCER } from '../rules'
import { TOPIC } from './rules'

/** What the viewer calls each Actor. A Subscription goes by its own name. */
export function actorName(id: ActorId): string {
  if (id === PRODUCER) return 'Producer'
  if (id === TOPIC) return 'Topic'
  return id.replace('subscription:', '')
}
