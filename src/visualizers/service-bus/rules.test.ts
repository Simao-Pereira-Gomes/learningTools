import { describe, expect, test } from 'vitest'
import { replay } from '../../engine'
import { rules, type Action } from './rules'

const send = (at: number, body: string) => ({ at, action: { type: 'send', body } satisfies Action })
const at = (moment: number, ...actions: ReturnType<typeof send>[]) =>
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
