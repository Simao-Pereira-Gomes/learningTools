import type { Setup } from './rules'

export interface Term {
  /** What Service Bus calls it. */
  term: string
  /** The idea it is an example of, in any tool. */
  concept: string
}

export interface Scenario<Start = Setup> {
  /** The URL path: `#/service-bus/<id>`. Share links depend on it, so never rename one. */
  id: string
  /** Short, for the list of links. */
  name: string
  title: string
  setup: Start
  explanation: string
  /** Things for the viewer to do. */
  steps: string[]
  terms: Term[]
  simplification: string
}

const QUEUE: Term = { term: 'Queue', concept: 'point-to-point channel' }
const PRODUCER: Term = { term: 'Producer', concept: 'message sender' }
const CONSUMER: Term = { term: 'Consumer', concept: 'message receiver' }

const DELIVERY =
  "A message leaves the queue as soon as it is handed to a consumer, like Service Bus's receive-and-delete mode. " +
  'The default peek-lock mode is not shown yet. Travel and processing times are made up, to be slow enough to watch.'

const SHARING =
  'Service Bus does not promise which waiting consumer gets the next message; here it is the one that has been idle longest. ' +
  'A removed consumer finishes its message first. There can be at most four consumers.'

/** The mode with no guidance: not a Scenario to the viewer, but shaped like one. */
export const sandbox: Scenario = {
  id: '',
  name: 'Sandbox',
  title: 'Sandbox',
  setup: { consumers: 1 },
  explanation: 'Send messages, and add or remove consumers, to see what happens.',
  steps: [],
  terms: [PRODUCER, QUEUE, CONSUMER],
  simplification: `${DELIVERY} ${SHARING}`,
}

export const scenarios: Scenario[] = [
  {
    id: 'send-and-receive',
    name: 'Send and receive',
    title: 'Sending and receiving through a queue',
    setup: { consumers: 1 },
    explanation:
      'A producer sends a message to a queue. The queue holds it until a consumer takes it, so the two do not have to ' +
      'be working at the same time. Messages are received first in, first out.',
    steps: [
      'Send a message and follow it to the consumer.',
      'Send several quickly, and watch them wait their turn.',
      'Remove the consumer, send a message, then add a consumer.',
    ],
    terms: [PRODUCER, QUEUE, CONSUMER],
    simplification: DELIVERY,
  },
  {
    id: 'competing-consumers',
    name: 'Competing consumers',
    title: 'Competing consumers',
    setup: { consumers: 3 },
    explanation:
      'Several consumers receive from the same queue. Each message is processed by only one of them, so adding ' +
      'consumers shares the work and clears the queue sooner.',
    steps: [
      'Pause, send six messages, then play.',
      'Remove a consumer and send six again: the queue takes longer to clear.',
    ],
    terms: [QUEUE, { term: 'Competing consumers', concept: 'load levelling across parallel workers' }],
    simplification:
      `${DELIVERY} ${SHARING} Here each message is processed exactly once. With peek-lock, a message can be ` +
      'delivered again. Every consumer is equally fast; in reality a later message can finish first.',
  },
]

export function findScenario(id: string): Scenario | undefined {
  return scenarios.find((scenario) => scenario.id === id)
}
