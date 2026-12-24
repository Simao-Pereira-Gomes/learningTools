import type { ActorId, Message } from '../engine'

/** Holds Messages until a Consumer takes them, oldest first. */
export interface Queue {
  id: ActorId
  waiting: Message[]
}

export function createQueue(id: ActorId): Queue {
  return { id, waiting: [] }
}
