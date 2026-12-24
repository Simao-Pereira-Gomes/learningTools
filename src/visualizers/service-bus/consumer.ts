import type { ActorId, Message, Moment, Sim } from '../../engine'
import { lockNext, type Lock, type Queue } from './queue'

export interface Consumer {
  id: ActorId
  /** A Message is on its way or being processed. */
  busy: boolean
  /** The Message being processed, once it has arrived. */
  message: Message | null
  /** The token of the lock on that Message. */
  lockToken: string | null
  /** When processing will be done. */
  finishesAt: Moment | null
  /** When the Message arrived. */
  receivedAt: Moment
  /** Takes longer over each Message. */
  slow: boolean
  /** When it last became idle. */
  idleSince: Moment
  /** Has stopped for good: it neither settles its Message nor takes another. */
  crashed: boolean
  /** Takes no more Messages, and leaves once it is idle. */
  stopping: boolean
}

export function createConsumer(id: ActorId, now: Moment = 0): Consumer {
  return { id, busy: false, message: null, lockToken: null, finishesAt: null, receivedAt: now, idleSince: now, slow: false, crashed: false, stopping: false }
}

export function release(consumer: Consumer, now: Moment): void {
  consumer.busy = false
  consumer.message = null
  consumer.lockToken = null
  consumer.finishesAt = null
  consumer.idleSince = now
}

/** Locks waiting Messages for idle Consumers, one each, longest idle first, and sends them. */
export function dispatch<Task>(
  queue: Queue,
  consumers: Consumer[],
  sim: Sim<Task>,
  duration: number,
  lockDuration: number,
): Lock[] {
  const idle = consumers.filter((c) => !c.busy && !c.stopping && !c.crashed).sort((a, b) => a.idleSince - b.idleSince)
  const locks: Lock[] = []
  for (const consumer of idle) {
    const lock = lockNext(queue, consumer.id, sim.nextId('lock'), sim.now + lockDuration)
    if (!lock) break
    consumer.busy = true
    consumer.lockToken = lock.token
    sim.send(lock.message, queue.id, consumer.id, duration)
    locks.push(lock)
  }
  return locks
}
