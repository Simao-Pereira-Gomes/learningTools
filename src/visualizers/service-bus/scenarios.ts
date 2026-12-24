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
  'Consumers use peek-lock mode only, not receive-and-delete. The lock lasts 8 seconds (in Service Bus the default ' +
  'is 1 minute and the most is 5) and is never renewed. Travel and processing times are made up, to be slow enough to watch.'

// The documentation disagrees with itself about the delivery count after a crash.
const CRASH =
  'A crash is modelled as the lock being left to expire, which raises the delivery count. The documentation is not ' +
  'consistent on this: it also says a lost connection does not raise the count. Locks lost for other reasons, such as ' +
  'service updates, are not shown.'

const SHARING =
  'Service Bus does not promise which waiting consumer gets the next message; here it is the one that has been idle longest. ' +
  'A removed consumer finishes its message first. There can be at most four consumers.'

/** The mode with no guidance: not a Scenario to the viewer, but shaped like one. */
export const sandbox: Scenario = {
  id: '',
  name: 'Sandbox',
  title: 'Sandbox',
  setup: { consumers: 1 },
  explanation: 'Send messages, add or remove consumers, and make them complete, abandon, slow down or crash.',
  steps: [],
  terms: [PRODUCER, QUEUE, CONSUMER],
  simplification: `${DELIVERY} ${SHARING} ${CRASH}`,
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
    simplification: `${DELIVERY} ${CRASH}`,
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
      `${DELIVERY} ${SHARING} ${CRASH} A message can be delivered again if it is abandoned or its lock expires. ` +
      'Unless slowed down, every consumer is equally fast; in reality a later message can finish first.',
  },
  {
    id: 'lock-expiry',
    name: 'Lock expiry',
    title: 'Lock expiry and redelivery',
    setup: { consumers: 2 },
    explanation:
      'A consumer does not take a message away: the queue locks it and waits. Completing removes it, and abandoning ' +
      'makes it available again. A consumer that is too slow or has crashed does neither, so the lock expires and the ' +
      'message is delivered again with a higher delivery count. A message can therefore be processed more than once.',
    steps: [
      'Send a message, pause once a consumer has it, then select Abandon.',
      'Slow down Consumer 1, send a message, and watch the lock run out.',
      'Send a message and crash the consumer that receives it.',
    ],
    terms: [
      { term: 'Peek-lock', concept: 'acknowledged, at-least-once delivery' },
      { term: 'Lock duration', concept: 'lease or visibility timeout' },
      { term: 'Complete', concept: 'acknowledgement' },
      { term: 'Abandon', concept: 'negative acknowledgement' },
      { term: 'Delivery count', concept: 'retry counter' },
    ],
    simplification: `${CRASH} ${DELIVERY} ${SHARING}`,
  },
]

export function findScenario(id: string): Scenario | undefined {
  return scenarios.find((scenario) => scenario.id === id)
}
