import { createConsumer, dispatch, type Consumer } from '../../blocks/consumer'
import { createQueue, type Queue } from '../../blocks/queue'
import type { Rules, Sim } from '../../engine'

export const PRODUCER = 'producer'

const TRAVEL_MS = 1000
const PROCESSING_MS = 1000

export type Action = { type: 'send'; body: string }

export type Task = { type: 'processed'; consumerId: string }

export interface State {
  queue: Queue
  consumers: Consumer[]
}

function deliver(state: State, sim: Sim<Task>) {
  dispatch(state.queue, state.consumers, sim, TRAVEL_MS)
}

export const rules: Rules<State, Action, Task> = {
  setup: () => ({
    queue: createQueue('queue'),
    consumers: [createConsumer('consumer-1')],
  }),

  act(_state, action, sim) {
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
    sim.record({ kind: 'processed', actorId: consumer.id, messageId: consumer.message!.id })
    consumer.message = null
    consumer.busy = false
    deliver(state, sim)
  },
}
