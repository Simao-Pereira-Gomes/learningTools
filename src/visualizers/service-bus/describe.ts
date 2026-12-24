import type { LoggedEvent } from '../../engine'
import { actorName } from './names'

const verbs: Record<string, string> = {
  sent: 'sent',
  enqueued: 'stored',
  received: 'received',
  processed: 'finished processing',
}

export function describe({ kind, actorId, messageId }: LoggedEvent): string {
  return `${actorName(actorId!)} ${verbs[kind]} ${messageId}`
}
