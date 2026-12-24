import type { LoggedEvent } from '../../engine'
import { actorName } from './names'

const verbs: Record<string, string> = {
  sent: 'sent',
  enqueued: 'stored',
  received: 'received',
  processed: 'finished processing',
}

const consumerChanges: Record<string, string> = {
  consumerAdded: 'was added',
  consumerStopping: 'is stopping',
  consumerRemoved: 'was removed',
}

export function describe({ kind, actorId, messageId }: LoggedEvent): string {
  if (kind in consumerChanges) return `${actorName(actorId!)} ${consumerChanges[kind]}`
  return `${actorName(actorId!)} ${verbs[kind]} ${messageId}`
}
