import { createConsumer, dispatch, release, type Consumer } from './consumer'
import { createQueue, deadLetter, enqueue, putBack, takeLock, type Queue, type QueuedMessage } from './queue'
import type { Rules, Sim } from '../../engine'

export const PRODUCER = 'producer'
export const QUEUE = 'queue'
export const CONSUMER_PREFIX = 'consumer-'

const consumerId = (number: number) => `${CONSUMER_PREFIX}${number}`

const TRAVEL_MS = 1000
const PROCESSING_MS = 1000
/** Longer than the lock, so a slow Consumer loses it. */
const SLOW_PROCESSING_MS = 12_000
/** Far shorter than the real default of one minute, to be watchable. */
export const LOCK_MS = 8000
export const MAX_CONSUMERS = 4
/** Lower than the real default of 10, to be watchable. */
export const MAX_DELIVERY_COUNT = 3
/** A Message with this body is one no Consumer can process. */
export const BAD_BODY = 'Unreadable order'

export type Action =
  | { type: 'send'; body: string }
  | { type: 'addConsumer' }
  | { type: 'removeConsumer'; consumerId: string }
  | { type: 'complete'; consumerId: string }
  | { type: 'abandon'; consumerId: string }
  | { type: 'crash'; consumerId: string }
  | { type: 'slowDown'; consumerId: string }
  | { type: 'speedUp'; consumerId: string }

export type Task = { type: 'processed' | 'leave'; consumerId: string } | { type: 'lockExpired'; token: string }
  | { type: 'deadLetter'; message: QueuedMessage }

export interface State {
  queue: Queue
  consumers: Consumer[]
  /** How many Consumers have ever existed, so a number is never reused. */
  consumersCreated: number
}

const consumerOf = (state: State, id: string) => state.consumers.find((c) => c.id === id)

function deliver(state: State, sim: Sim<Task>) {
  for (const { token } of dispatch(state.queue, state.consumers, sim, TRAVEL_MS, LOCK_MS)) {
    sim.after(LOCK_MS, { type: 'lockExpired', token })
  }
}

function remove(state: State, consumer: Consumer, sim: Sim<Task>) {
  state.consumers.splice(state.consumers.indexOf(consumer), 1)
  sim.record({ kind: 'consumerRemoved', actorId: consumer.id })
}

/** Leaving is a task of its own, so that a viewer can step to it. */
function leaveNext(consumer: Consumer, sim: Sim<Task>) {
  sim.after(0, { type: 'leave', consumerId: consumer.id })
}

/** The Consumer is done with its Message and free for another. */
function finish(state: State, consumer: Consumer, sim: Sim<Task>) {
  release(consumer, sim.now)
  if (consumer.stopping) leaveNext(consumer, sim)
  deliver(state, sim)
}

/**
 * A Message that was abandoned, or whose lock expired, is available again,
 * unless that was its last delivery.
 */
function makeAvailable(state: State, message: QueuedMessage, sim: Sim<Task>) {
  if (message.deliveryCount < MAX_DELIVERY_COUNT) return putBack(state.queue, message)
  // A task of its own, so that a viewer can step to it.
  sim.after(0, { type: 'deadLetter', message })
}

/**
 * The Consumer completes or abandons its Message. Either fails once the lock has
 * gone. `processed` in the event log means processed and completed.
 */
function settle(state: State, consumer: Consumer, how: 'processed' | 'abandoned' | 'failed', sim: Sim<Task>) {
  const messageId = consumer.message!.id
  const message = takeLock(state.queue, consumer.lockToken!)
  sim.record({ kind: message ? how : 'lockLost', actorId: consumer.id, messageId })
  if (message && how !== 'processed') makeAvailable(state, message, sim)
  finish(state, consumer, sim)
}

/** Schedules the end of processing, replacing any earlier schedule. */
function work(consumer: Consumer, sim: Sim<Task>) {
  const duration = consumer.slow ? SLOW_PROCESSING_MS : PROCESSING_MS
  consumer.finishesAt = Math.max(sim.now, consumer.receivedAt + duration)
  sim.after(consumer.finishesAt - sim.now, { type: 'processed', consumerId: consumer.id })
}

/** What differs between the starting points of Runs. */
export interface QueueSetup {
  consumers: number
}

const behaviour: Omit<Rules<State, Action, Task>, 'setup'> = {
  act(state, action, sim) {
    if (action.type === 'removeConsumer') {
      const consumer = consumerOf(state, action.consumerId)
      if (!consumer || consumer.stopping) return
      if (!consumer.busy || consumer.crashed) return remove(state, consumer, sim)
      consumer.stopping = true
      sim.record({ kind: 'consumerStopping', actorId: consumer.id })
      return
    }
    if (action.type === 'complete' || action.type === 'abandon') {
      const consumer = consumerOf(state, action.consumerId)
      if (consumer?.message) settle(state, consumer, action.type === 'complete' ? 'processed' : 'abandoned', sim)
      return
    }
    if (action.type === 'crash') {
      const consumer = consumerOf(state, action.consumerId)
      if (!consumer || consumer.crashed) return
      // Nothing is settled, so its lock is left to expire.
      release(consumer, sim.now)
      consumer.crashed = true
      sim.record({ kind: 'consumerCrashed', actorId: consumer.id })
      if (consumer.stopping) leaveNext(consumer, sim)
      return
    }
    if (action.type === 'slowDown' || action.type === 'speedUp') {
      const consumer = consumerOf(state, action.consumerId)
      const slow = action.type === 'slowDown'
      if (!consumer || consumer.crashed || consumer.slow === slow) return
      consumer.slow = slow
      sim.record({ kind: slow ? 'consumerSlowed' : 'consumerSpedUp', actorId: consumer.id })
      if (consumer.message) work(consumer, sim)
      return
    }
    if (action.type === 'addConsumer') {
      if (state.consumers.length >= MAX_CONSUMERS) return
      const consumer = createConsumer(consumerId(++state.consumersCreated), sim.now)
      state.consumers.push(consumer)
      sim.record({ kind: 'consumerAdded', actorId: consumer.id })
      deliver(state, sim)
      return
    }
    const message = { id: sim.nextId('msg'), body: action.body }
    sim.record({ kind: 'sent', actorId: PRODUCER, messageId: message.id })
    sim.send(message, PRODUCER, QUEUE, TRAVEL_MS)
  },

  arrive(state, { message, to }, sim) {
    if (to === state.queue.id) {
      enqueue(state.queue, message)
      sim.record({ kind: 'enqueued', actorId: to, messageId: message.id })
      deliver(state, sim)
      return
    }
    const consumer = consumerOf(state, to)
    // A Consumer that crashed never gets it, and the lock expires.
    if (!consumer || consumer.crashed) return
    consumer.message = message
    sim.record({ kind: 'received', actorId: to, messageId: message.id })
    consumer.receivedAt = sim.now
    work(consumer, sim)
  },

  wake(state, task, sim) {
    if (task.type === 'lockExpired') {
      // Nothing to do if the Message was settled in time.
      const message = takeLock(state.queue, task.token)
      if (!message) return
      sim.record({ kind: 'lockExpired', actorId: state.queue.id, messageId: message.id })
      makeAvailable(state, message, sim)
      deliver(state, sim)
      return
    }
    if (task.type === 'deadLetter') {
      const { message } = task
      const description = `Delivered ${message.deliveryCount} times without being completed.`
      deadLetter(state.queue, message, 'MaxDeliveryCountExceeded', description)
      sim.record({ kind: 'deadLettered', actorId: state.queue.id, messageId: message.id })
      return
    }
    const consumer = consumerOf(state, task.consumerId)
    if (task.type === 'leave') {
      // It may already have left, by crashing.
      if (consumer) remove(state, consumer, sim)
      return
    }
    // Out of date if the Consumer has since settled that Message, changed speed or left.
    if (consumer?.finishesAt !== sim.now) return
    settle(state, consumer, consumer.message!.body === BAD_BODY ? 'failed' : 'processed', sim)
  },
}

export function rulesFor({ consumers }: QueueSetup): Rules<State, Action, Task> {
  return {
    ...behaviour,
    setup: () => ({
      queue: createQueue(QUEUE),
      consumers: Array.from({ length: consumers }, (_, i) => createConsumer(consumerId(i + 1))),
      consumersCreated: consumers,
    }),
  }
}
