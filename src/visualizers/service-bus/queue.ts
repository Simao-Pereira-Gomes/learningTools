import type { ActorId, Message, Moment } from '../../engine'

export interface QueuedMessage extends Message {
  /** How many times it has been handed to a Consumer. */
  deliveryCount: number
}

/** A Message handed to a Consumer but not yet settled. No other Consumer can take it. */
export interface Lock {
  token: string
  holder: ActorId
  message: QueuedMessage
  expiresAt: Moment
}

/** A Message set aside because it could not be processed. */
export interface DeadLetter extends QueuedMessage {
  reason: string
  description: string
}

/** Holds Messages until they are settled, and hands them out oldest first. */
export interface Queue {
  id: ActorId
  waiting: QueuedMessage[]
  locked: Lock[]
  /** The dead-letter queue. They stay until received from it. */
  deadLetters: DeadLetter[]
}

export function createQueue(id: ActorId): Queue {
  return { id, waiting: [], locked: [], deadLetters: [] }
}

export function enqueue(queue: Queue, message: Message): void {
  queue.waiting.push({ ...message, deliveryCount: 0 })
}

/** Locks the next waiting Message for a Consumer, which counts as a delivery. */
export function lockNext(queue: Queue, holder: ActorId, token: string, expiresAt: Moment): Lock | undefined {
  const message = queue.waiting.shift()
  if (!message) return
  message.deliveryCount++
  const lock = { token, holder, message, expiresAt }
  queue.locked.push(lock)
  return lock
}

/** Ends a lock and hands back its Message, or nothing if the lock is already gone. */
export function takeLock(queue: Queue, token: string): QueuedMessage | undefined {
  const index = queue.locked.findIndex((lock) => lock.token === token)
  if (index !== -1) return queue.locked.splice(index, 1)[0].message
}

/** Makes a Message available again, ahead of those still waiting. */
export function putBack(queue: Queue, message: QueuedMessage): void {
  queue.waiting.unshift(message)
}

/** Sets aside a Message that is no longer waiting or locked. */
export function deadLetter(queue: Queue, message: QueuedMessage, reason: string, description: string): void {
  queue.deadLetters.push({ ...message, reason, description })
}
