import { createConsumer, dispatch, release, type Consumer } from '../../blocks/consumer'
import { createQueue, type Queue } from '../../blocks/queue'
import type { Rules, Sim } from '../../engine'

export const PRODUCER = 'producer'

const TRAVEL_MS = 1000
const PROCESSING_MS = 1000
export const MAX_CONSUMERS = 4

export type Action =
  | { type: 'send'; body: string }
  | { type: 'addConsumer' }
  | { type: 'removeConsumer'; consumerId: string }

export type Task = { type: 'processed' | 'leave'; consumerId: string }

export interface State {
  queue: Queue
  consumers: Consumer[]
  /** How many Consumers have ever existed, so a number is never reused. */
  consumersCreated: number
}

function deliver(state: State, sim: Sim<Task>) {
  dispatch(state.queue, state.consumers, sim, TRAVEL_MS)
}

function remove(state: State, consumer: Consumer, sim: Sim<Task>) {
  state.consumers.splice(state.consumers.indexOf(consumer), 1)
  sim.record({ kind: 'consumerRemoved', actorId: consumer.id })
}

/** What differs between the starting points of Runs. */
export interface Setup {
  consumers: number
}

const behaviour: Omit<Rules<State, Action, Task>, 'setup'> = {
  act(state, action, sim) {
    if (action.type === 'removeConsumer') {
      const consumer = state.consumers.find((c) => c.id === action.consumerId)
      if (!consumer || consumer.stopping) return
      if (!consumer.busy) return remove(state, consumer, sim)
      consumer.stopping = true
      sim.record({ kind: 'consumerStopping', actorId: consumer.id })
      return
    }
    if (action.type === 'addConsumer') {
      if (state.consumers.length >= MAX_CONSUMERS) return
      const consumer = createConsumer(`consumer-${++state.consumersCreated}`, sim.now)
      state.consumers.push(consumer)
      sim.record({ kind: 'consumerAdded', actorId: consumer.id })
      deliver(state, sim)
      return
    }
    const message = { id: sim.nextId('msg'), body: action.body }
    sim.record({ kind: 'sent', actorId: PRODUCER, messageId: message.id })
    sim.send(message, PRODUCER, 'queue', TRAVEL_MS)
  },

  arrive(state, { message, to }, sim) {
    if (to === state.queue.id) {
      state.queue.waiting.push(message)
      sim.record({ kind: 'enqueued', actorId: to, messageId: message.id })
      deliver(state, sim)
      return
    }
    const consumer = state.consumers.find((c) => c.id === to)!
    consumer.message = message
    sim.record({ kind: 'received', actorId: to, messageId: message.id })
    sim.after(PROCESSING_MS, { type: 'processed', consumerId: to })
  },

  wake(state, task, sim) {
    const consumer = state.consumers.find((c) => c.id === task.consumerId)!
    if (task.type === 'leave') return remove(state, consumer, sim)
    sim.record({ kind: 'processed', actorId: consumer.id, messageId: consumer.message!.id })
    release(consumer, sim.now)
    // Leaving is a task of its own, so that a viewer can step to it.
    if (consumer.stopping) sim.after(0, { type: 'leave', consumerId: consumer.id })
    deliver(state, sim)
  },
}

export function rulesFor({ consumers }: Setup): Rules<State, Action, Task> {
  return {
    ...behaviour,
    setup: () => ({
      queue: createQueue('queue'),
      consumers: Array.from({ length: consumers }, (_, i) => createConsumer(`consumer-${i + 1}`)),
      consumersCreated: consumers,
    }),
  }
}
