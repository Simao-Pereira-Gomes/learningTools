import type { LoggedEvent } from '../../engine'
import { actorName } from './names'

const verbs: Record<string, string> = {
  sent: 'sent',
  enqueued: 'stored',
  received: 'received',
  abandoned: 'abandoned',
}

const consumerChanges: Record<string, string> = {
  consumerAdded: 'was added',
  consumerStopping: 'is stopping',
  consumerRemoved: 'was removed',
  consumerSlowed: 'is now slow',
  consumerSpedUp: 'is back to normal speed',
  consumerCrashed: 'crashed',
}

export function describe({ kind, actorId, messageId }: LoggedEvent): string {
  if (kind in consumerChanges) return `${actorName(actorId!)} ${consumerChanges[kind]}`
  const name = actorName(actorId!)
  if (kind === 'processed') return `${name} finished processing ${messageId} and completed it`
  if (kind === 'failed') return `${name} could not process ${messageId} and abandoned it`
  if (kind === 'deadLettered') return `${name} moved ${messageId} to the dead-letter queue: MaxDeliveryCountExceeded`
  if (kind === 'lockExpired') return `Lock on ${messageId} expired, so it is available again`
  if (kind === 'lockLost') return `${name} could not settle ${messageId}: lock lost (MessageLockLost)`
  return `${name} ${verbs[kind]} ${messageId}`
}
