import type { ActorId, Message, Moment, Sim } from '../engine'
import type { Queue } from './queue'

export interface Consumer {
  id: ActorId
  /** A Message is on its way or being processed. */
  busy: boolean
  /** The Message being processed, once it has arrived. */
  message: Message | null
  /** When it last became idle. */
  idleSince: Moment
  /** Takes no more Messages, and leaves once it is idle. */
  stopping: boolean
}

export function createConsumer(id: ActorId, now: Moment = 0): Consumer {
  return { id, busy: false, message: null, idleSince: now, stopping: false }
}

export function release(consumer: Consumer, now: Moment): void {
  consumer.busy = false
  consumer.message = null
  consumer.idleSince = now
}

/** Sends waiting Messages to idle Consumers, one each, longest idle first. */
export function dispatch<Task>(queue: Queue, consumers: Consumer[], sim: Sim<Task>, duration: number): void {
  const idle = consumers.filter((c) => !c.busy && !c.stopping).sort((a, b) => a.idleSince - b.idleSince)
  for (const consumer of idle) {
    const message = queue.waiting.shift()
    if (!message) return
    consumer.busy = true
    sim.send(message, queue.id, consumer.id, duration)
  }
}
