import { describe, expect, test } from 'vitest'
import { replay, stepForward, type TimedAction } from '../../engine'
import { rulesFor, type Action } from './rules'
import { findScenario, queuePages, scenarios } from './scenarios'

const rules = rulesFor({ consumers: 1 })
const act = (at: number, action: Action) => ({ at, action })
const send = (at: number, body: string) => act(at, { type: 'send', body })
const addConsumer = (at: number) => act(at, { type: 'addConsumer' })
const removeConsumer = (at: number, consumerId: string) => act(at, { type: 'removeConsumer', consumerId })
const at = (moment: number, ...actions: TimedAction<Action>[]) =>
  replay(rules, { seed: 1, actions }, moment)

describe('sending and receiving through a queue', () => {
  // https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-queues-topics-subscriptions#queues
  test('a sent Message goes to the Queue and then to the Consumer', () => {
    const run = [send(0, 'Order 1')]

    expect(at(0, ...run).inFlight).toMatchObject([{ from: 'producer', to: 'queue' }])
    expect(at(1000, ...run).inFlight).toMatchObject([{ from: 'queue', to: 'consumer-1' }])
    expect(at(2000, ...run).state.consumers[0].message?.body).toBe('Order 1')
    expect(at(3000, ...run).state.consumers[0].message).toBeNull()
  })

  test('the event log records each step in order', () => {
    expect(at(3000, send(0, 'Order 1')).events).toEqual([
      { at: 0, kind: 'sent', actorId: 'producer', messageId: 'msg-1' },
      { at: 1000, kind: 'enqueued', actorId: 'queue', messageId: 'msg-1' },
      { at: 2000, kind: 'received', actorId: 'consumer-1', messageId: 'msg-1' },
      { at: 3000, kind: 'processed', actorId: 'consumer-1', messageId: 'msg-1' },
    ])
  })

  // https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-queues-topics-subscriptions#queues
  test('Messages wait in the Queue while the Consumer is busy, and are processed first in, first out', () => {
    const run = [send(0, 'first'), send(100, 'second'), send(200, 'third')]

    expect(at(2500, ...run).state.queue.waiting.map((m) => m.body)).toEqual(['second', 'third'])

    const processed = at(10_000, ...run).events.filter((e) => e.kind === 'processed')
    expect(processed.map((e) => e.messageId)).toEqual(['msg-1', 'msg-2', 'msg-3'])
  })
})

const QUEUES = 'https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-queues-topics-subscriptions#queues'

describe(`competing consumers (${QUEUES})`, () => {
  const sixSends = ['a', 'b', 'c', 'd', 'e', 'f'].map((body) => send(0, body))

  test('each Message is processed by only one Consumer', () => {
    const { events } = at(20_000, addConsumer(0), addConsumer(0), ...sixSends)
    const processed = events.filter((e) => e.kind === 'processed')

    expect(processed.map((e) => e.messageId).sort()).toEqual(['msg-1', 'msg-2', 'msg-3', 'msg-4', 'msg-5', 'msg-6'])
    expect(new Set(processed.map((e) => e.actorId))).toEqual(new Set(['consumer-1', 'consumer-2', 'consumer-3']))
  })

  test('an added Consumer takes Messages that are already waiting', () => {
    const run = [send(0, 'a'), send(0, 'b'), addConsumer(1500)]

    expect(at(1500, ...run).inFlight).toContainEqual(
      expect.objectContaining({ from: 'queue', to: 'consumer-2' }),
    )
    expect(at(1500, ...run).state.queue.waiting).toEqual([])
    expect(at(1500, ...run).events.at(-1)).toEqual({ at: 1500, kind: 'consumerAdded', actorId: 'consumer-2' })
  })
})

describe('which Consumer gets the next Message', () => {
  // Service Bus makes no promise here. This is the model's own choice, stated in the simplification note.
  test('the Consumer that has been idle longest, so work is shared even when Messages arrive one at a time', () => {
    const { events } = at(20_000, addConsumer(0), send(0, 'a'), send(5000, 'b'), send(10_000, 'c'))

    expect(events.filter((e) => e.kind === 'received').map((e) => e.actorId)).toEqual([
      'consumer-1',
      'consumer-2',
      'consumer-1',
    ])
  })
})

// Service Bus has no notion of removing a Consumer: except where a page is cited, these are the model's own choices.
describe('removing a Consumer', () => {
  const ids = (moment: number, ...actions: TimedAction<Action>[]) =>
    at(moment, ...actions).state.consumers.map((c) => c.id)

  test('an idle Consumer leaves at once', () => {
    expect(ids(0, addConsumer(0), removeConsumer(0, 'consumer-2'))).toEqual(['consumer-1'])
  })

  // Senders and Consumers do not have to be online at the same time.
  // https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-queues-topics-subscriptions#queues
  test('with no Consumers, Messages wait in the Queue until one is added', () => {
    const run = [removeConsumer(0, 'consumer-1'), send(0, 'a'), addConsumer(5000)]

    expect(at(4000, ...run).state.queue.waiting.map((m) => m.body)).toEqual(['a'])
    expect(at(10_000, ...run).events.at(-1)).toMatchObject({ kind: 'processed', actorId: 'consumer-2' })
  })

  // A simplification: a graceful shutdown. A crash is a different thing.
  test('a busy Consumer finishes its Message, takes no more, then leaves', () => {
    const run = [send(0, 'a'), send(0, 'b'), removeConsumer(1500, 'consumer-1')]

    expect(at(1500, ...run).state.consumers).toMatchObject([{ id: 'consumer-1', stopping: true }])
    const end = at(10_000, ...run)
    expect(end.state.consumers).toEqual([])
    expect(end.state.queue.waiting.map((m) => m.body)).toEqual(['b'])
    expect(end.events.filter((e) => e.actorId === 'consumer-1').map((e) => e.kind)).toEqual([
      'consumerStopping',
      'received',
      'processed',
      'consumerRemoved',
    ])
  })

  test('a busy Consumer finishing and leaving are two steps', () => {
    const run = { seed: 1, actions: [send(0, 'a'), removeConsumer(1500, 'consumer-1')] }
    let position = replay(rules, run, 0, 0)
    while (position.events.at(-1)?.kind !== 'consumerRemoved') {
      const next = stepForward(rules, run, position)
      expect(next.events).toHaveLength(position.events.length + 1)
      position = next
    }
  })

  test('a number is never given to a second Consumer', () => {
    expect(ids(0, addConsumer(0), removeConsumer(0, 'consumer-2'), addConsumer(0))).toEqual([
      'consumer-1',
      'consumer-3',
    ])
  })

  test('there can be no more than four Consumers, so they fit on screen', () => {
    expect(ids(0, addConsumer(0), addConsumer(0), addConsumer(0), addConsumer(0))).toHaveLength(4)
  })
})

describe('Scenarios', () => {
  const consumersIn = (id: string) =>
    replay(rulesFor(findScenario(id)!.setup), { seed: 1, actions: [] }, 0).state.consumers.length

  test('send and receive starts with one Consumer', () => {
    expect(consumersIn('send-and-receive')).toBe(1)
  })

  test('competing consumers starts with three Consumers', () => {
    expect(consumersIn('competing-consumers')).toBe(3)
  })

  test.each(queuePages.map((page) => [page.name, page]))('%s says what is simplified, whatever the viewer then does', (_, page) => {
    // Any queue page can add Consumers and send bad Messages.
    expect(page.simplification).toContain('idle longest')
    expect(page.simplification).toContain('dead-letter queue can only be looked at')
    expect(page.simplification).toContain('peek-lock')
    expect(page.simplification).toContain('lost connection')
  })

  test('each has its own link and a Simplification note', () => {
    expect(new Set(scenarios.map((s) => s.id)).size).toBe(scenarios.length)
    for (const scenario of scenarios) expect(scenario.simplification).not.toBe('')
  })
})
