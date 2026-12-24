import type { ActorId, Message, Sim } from '../engine'
import type { Queue } from './queue'

export interface Consumer {
  id: ActorId
  /** A Message is on its way or being processed. */
  busy: boolean
  /** The Message being processed, once it has arrived. */
  message: Message | null
}

export function createConsumer(id: ActorId): Consumer {
  return { id, busy: false, message: null }
}

/** Sends waiting Messages to idle Consumers, one each. */
export function dispatch<Task>(queue: Queue, consumers: Consumer[], sim: Sim<Task>, duration: number): void {
  for (const consumer of consumers) {
    if (consumer.busy) continue
    const message = queue.waiting.shift()
    if (!message) return
    consumer.busy = true
    sim.send(message, queue.id, consumer.id, duration)
  }
}
