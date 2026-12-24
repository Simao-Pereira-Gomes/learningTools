import { describe, expect, test } from 'vitest'
import { replay, stepForward, type TimedAction } from '../../engine'
import { rulesFor, type Action } from './rules'
import { findScenario } from './scenarios'

const LEARN = 'https://learn.microsoft.com/en-us'
const LOCKS = `${LEARN}/azure/service-bus-messaging/message-transfers-locks-settlement`
const ABANDON = `${LEARN}/dotnet/api/azure.messaging.servicebus.servicebusreceiver.abandonmessageasync`
const COMPLETE = `${LEARN}/dotnet/api/azure.messaging.servicebus.servicebusreceiver.completemessageasync`
const PROPERTIES = `${LEARN}/azure/service-bus-messaging/service-bus-messages-payloads`
const COUNT = `${LEARN}/dotnet/api/azure.messaging.servicebus.servicebusreceivedmessage.deliverycount`

const rules = rulesFor({ consumers: 1 })
const act = (at: number, action: Action) => ({ at, action })
const send = (at: number, body: string) => act(at, { type: 'send', body })
const addConsumer = (at: number) => act(at, { type: 'addConsumer' })
const abandon = (at: number, consumerId = 'consumer-1') => act(at, { type: 'abandon', consumerId })
const complete = (at: number, consumerId = 'consumer-1') => act(at, { type: 'complete', consumerId })
const slowDown = (at: number, consumerId = 'consumer-1') => act(at, { type: 'slowDown', consumerId })
const speedUp = (at: number, consumerId = 'consumer-1') => act(at, { type: 'speedUp', consumerId })
const at = (moment: number, ...actions: TimedAction<Action>[]) => replay(rules, { seed: 1, actions }, moment)

describe(`peek-lock (${LOCKS})`, () => {
  // The Message is locked, not removed, when it is handed over. The count starts at 1: COUNT
  test(`a received Message stays locked in the Queue, on its first delivery (${COUNT})`, () => {
    const { state } = at(2000, send(0, 'a'))

    expect(state.queue.locked).toMatchObject([
      { holder: 'consumer-1', expiresAt: 9000, message: { id: 'msg-1', deliveryCount: 1 } },
    ])
    expect(state.queue.waiting).toEqual([])
  })

  test('a Consumer completes its Message when it finishes processing, which removes it', () => {
    const { state } = at(3000, send(0, 'a'))

    expect(state.queue.locked).toEqual([])
    expect(state.queue.waiting).toEqual([])
  })

  test('the viewer can make the Consumer complete before it has finished', () => {
    const end = at(20_000, send(0, 'a'), complete(2500))

    expect(end.events.filter((e) => e.kind === 'processed')).toEqual([
      { at: 2500, kind: 'processed', actorId: 'consumer-1', messageId: 'msg-1' },
    ])
    expect(end.state.queue.locked).toEqual([])
  })
})

describe(`abandon (${ABANDON})`, () => {
  test('an abandoned Message is available again at once, and its delivery count goes up', () => {
    const end = at(2500, send(0, 'a'), addConsumer(0), abandon(2500))

    // Consumer 2 has been idle longer, so it gets the Message.
    expect(end.state.queue.locked).toMatchObject([{ holder: 'consumer-2', message: { id: 'msg-1', deliveryCount: 2 } }])
    expect(end.events.at(-1)).toEqual({ at: 2500, kind: 'abandoned', actorId: 'consumer-1', messageId: 'msg-1' })
  })

  // LOCKS: a released Message goes back to the front of the retrieval order.
  test('it goes ahead of Messages still waiting', () => {
    const { state } = at(2500, send(0, 'a'), send(0, 'b'), abandon(2500))

    expect(state.queue.locked).toMatchObject([{ message: { body: 'a', deliveryCount: 2 } }])
    expect(state.queue.waiting.map((m) => m.body)).toEqual(['b'])
  })
})

describe(`lock expiry (${PROPERTIES})`, () => {
  // Consumer 1 is too slow for the lock, taken at 1000 and ending at 9000.
  const slow = [addConsumer(0), slowDown(0), send(0, 'a')]

  test('a slow Consumer keeps the Message until the lock expires', () => {
    expect(at(8999, ...slow).state.queue.locked).toMatchObject([{ holder: 'consumer-1' }])
  })

  test(`then the Message is delivered again, and the delivery count goes up (${COUNT})`, () => {
    const end = at(9000, ...slow)

    expect(end.events.at(-1)).toEqual({ at: 9000, kind: 'lockExpired', actorId: 'queue', messageId: 'msg-1' })
    expect(end.state.queue.locked).toMatchObject([{ holder: 'consumer-2', message: { deliveryCount: 2 } }])
  })

  test(`the slow Consumer's late complete fails with MessageLockLost (${COMPLETE})`, () => {
    const { events, state } = at(30_000, ...slow)

    expect(events.filter((e) => e.kind === 'processed')).toMatchObject([{ actorId: 'consumer-2' }])
    expect(events.at(-1)).toEqual({ at: 14_000, kind: 'lockLost', actorId: 'consumer-1', messageId: 'msg-1' })
    expect(state.consumers[0].message).toBeNull()
  })

  test(`abandoning after the lock expired fails too, and changes nothing (${ABANDON})`, () => {
    const end = at(9500, ...slow, abandon(9500))

    expect(end.events.at(-1)).toMatchObject({ at: 9500, kind: 'lockLost', actorId: 'consumer-1' })
    expect(end.state.queue.locked).toMatchObject([{ holder: 'consumer-2', message: { deliveryCount: 2 } }])
  })

  test('a slow Consumer that is sped up again finishes in time', () => {
    const end = at(5000, slowDown(0), send(0, 'a'), speedUp(5000))

    expect(end.events.at(-1)).toMatchObject({ at: 5000, kind: 'processed', actorId: 'consumer-1' })
  })

  test('a Consumer slowed while processing takes longer over that Message', () => {
    expect(at(3000, send(0, 'a'), slowDown(2500)).state.consumers[0].message).not.toBeNull()
  })
})

// The documentation disagrees on whether a crash raises the delivery count. This follows the
// dead-letter article: the lock is left to expire, and expiry raises the count.
describe(`crashed Consumer (${LEARN}/azure/service-bus-messaging/service-bus-dead-letter-queues)`, () => {
  const crash = (at: number, consumerId = 'consumer-1') => act(at, { type: 'crash', consumerId })
  const crashed = [send(0, 'a'), addConsumer(0), crash(2500)]

  test(`its Message stays locked until the lock expires (${LOCKS})`, () => {
    const { state } = at(8999, ...crashed)

    expect(state.queue.locked).toMatchObject([{ holder: 'consumer-1', message: { deliveryCount: 1 } }])
    expect(state.consumers[0]).toMatchObject({ crashed: true, message: null })
  })

  test('then another Consumer receives it, and the delivery count has gone up', () => {
    const { state, events } = at(20_000, ...crashed)

    expect(events.filter((e) => e.kind === 'processed')).toMatchObject([{ actorId: 'consumer-2', at: 11_000 }])
    expect(state.queue.locked).toEqual([])
  })

  test('a crashed Consumer receives nothing more', () => {
    const { state } = at(20_000, crash(0), send(0, 'a'))

    expect(state.queue.waiting.map((m) => m.body)).toEqual(['a'])
  })

  test('crashing while a Message is on its way still leaves it locked until expiry', () => {
    const run = [send(0, 'a'), crash(1500)]

    expect(at(8999, ...run).events.filter((e) => e.kind === 'received')).toEqual([])
    expect(at(9000, ...run).state.queue.waiting).toMatchObject([{ body: 'a', deliveryCount: 1 }])
  })

  test('a crashed Consumer can be removed at once, and its lock still has to expire', () => {
    const { state } = at(3000, send(0, 'a'), crash(1500), act(1500, { type: 'removeConsumer', consumerId: 'consumer-1' }))

    expect(state.consumers).toEqual([])
    expect(state.queue.locked).toHaveLength(1)
  })

  test('a stopping Consumer that crashes leaves', () => {
    const { state } = at(2500, send(0, 'a'), act(2500, { type: 'removeConsumer', consumerId: 'consumer-1' }), crash(2500))

    expect(state.consumers).toEqual([])
  })
})

describe('stepping through', () => {
  test('every step is a single event, including a crashed or slow Consumer leaving', () => {
    const remove = act(2500, { type: 'removeConsumer', consumerId: 'consumer-1' })
    const paths = [
      [send(0, 'a'), remove, act(2500, { type: 'crash' as const, consumerId: 'consumer-1' })],
      [send(0, 'a'), remove, abandon(2500)],
      [slowDown(0), send(0, 'a'), addConsumer(0)],
    ]
    for (const actions of paths) {
      const run = { seed: 1, actions }
      const total = replay(rules, run, 30_000).events.length
      let position = replay(rules, run, 0, 0)
      while (position.events.length < total) {
        const next = stepForward(rules, run, position)
        expect(next.events).toHaveLength(position.events.length + 1)
        position = next
      }
    }
  })
})

describe('the lock expiry Scenario', () => {
  test('starts with two Consumers, so one can take over, and says how a crash is simplified', () => {
    const scenario = findScenario('lock-expiry')!

    expect(replay(rulesFor(scenario.setup), { seed: 1, actions: [] }, 0).state.consumers).toHaveLength(2)
    expect(scenario.simplification).toMatch(/crash.*lock.*expire.*delivery count/i)
  })
})
