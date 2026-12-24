import { describe, expect, test } from 'vitest'
import { replay, stepForward, type TimedAction } from '../../engine'
import { describe as sentence } from './describe'
import { BAD_BODY, rulesFor, type Action } from './rules'
import { findScenario } from './scenarios'

const LEARN = 'https://learn.microsoft.com/en-us'
const DLQ = `${LEARN}/azure/service-bus-messaging/service-bus-dead-letter-queues`
const MAX_COUNT = `${LEARN}/dotnet/api/azure.messaging.servicebus.administration.queueproperties.maxdeliverycount`
const ABANDON = `${LEARN}/dotnet/api/azure.messaging.servicebus.servicebusreceiver.abandonmessageasync`
const PROPERTIES = `${LEARN}/azure/service-bus-messaging/service-bus-messages-payloads`
const PEEK = `${LEARN}/azure/service-bus-messaging/message-browsing`

const rules = rulesFor({ consumers: 1 })
const act = (at: number, action: Action) => ({ at, action })
const send = (at: number, body: string) => act(at, { type: 'send', body })
const at = (moment: number, ...actions: TimedAction<Action>[]) => replay(rules, { seed: 1, actions }, moment)

describe(`maximum delivery count (${DLQ})`, () => {
  test('a bad Message is delivered three times, then moves to the dead-letter queue with the reason', () => {
    const { state, events } = at(30_000, send(0, BAD_BODY))

    expect(events.filter((e) => e.kind === 'received')).toHaveLength(3)
    expect(state.queue.deadLetters).toMatchObject([
      { id: 'msg-1', body: BAD_BODY, deliveryCount: 3, reason: 'MaxDeliveryCountExceeded' },
    ])
    expect(state.queue.waiting).toEqual([])
    expect(state.queue.locked).toEqual([])
    expect(events.at(-1)).toEqual({ at: 7000, kind: 'deadLettered', actorId: 'queue', messageId: 'msg-1' })
  })
})

describe(`what counts towards the maximum (${MAX_COUNT})`, () => {
  const abandon = (at: number) => act(at, { type: 'abandon', consumerId: 'consumer-1' })

  test(`abandoning on the last delivery dead-letters a good Message too (${ABANDON})`, () => {
    const { state } = at(30_000, send(0, 'a'), abandon(2500), abandon(3500), abandon(4500))

    expect(state.queue.deadLetters).toMatchObject([{ body: 'a', deliveryCount: 3 }])
    expect(state.queue.locked).toEqual([])
  })

  test('before the last delivery the Message is made available again', () => {
    const { state } = at(30_000, send(0, 'a'), abandon(2500), abandon(3500))

    expect(state.queue.deadLetters).toEqual([])
  })

  test(`so does the lock expiring on the last delivery (${PROPERTIES})`, () => {
    const slow = act(0, { type: 'slowDown', consumerId: 'consumer-1' })
    const { state, events } = at(60_000, slow, send(0, 'a'))

    expect(state.queue.deadLetters).toMatchObject([{ body: 'a', deliveryCount: 3 }])
    expect(events.filter((e) => e.kind === 'lockExpired')).toHaveLength(3)
  })
})

describe(`the dead-letter queue (${DLQ})`, () => {
  test('the Message stays there, and the Queue carries on with others', () => {
    const { state, events } = at(600_000, send(0, BAD_BODY), send(0, 'b'))

    expect(state.queue.deadLetters.map((m) => m.body)).toEqual([BAD_BODY])
    expect(events.filter((e) => e.kind === 'processed')).toMatchObject([{ messageId: 'msg-2' }])
  })

  test(`each dead-lettered Message has a reason and a description, which can be read (${PEEK})`, () => {
    const [deadLettered] = at(30_000, send(0, BAD_BODY)).state.queue.deadLetters

    expect(deadLettered).toMatchObject({
      reason: 'MaxDeliveryCountExceeded',
      description: 'Delivered 3 times without being completed.',
    })
  })

  test('the event log says the bad Message could not be processed, and where it went', () => {
    const lines = at(30_000, send(0, BAD_BODY)).events.map(sentence)

    expect(lines).toContain('Consumer 1 could not process msg-1 and abandoned it')
    expect(lines.at(-1)).toBe('Queue moved msg-1 to the dead-letter queue: MaxDeliveryCountExceeded')
  })

  test('a viewer can step to the move on its own', () => {
    const run = { seed: 1, actions: [send(0, BAD_BODY)] }
    let position = replay(rules, run, 0, 0)
    for (let count = 1; count <= replay(rules, run, 30_000).events.length; count++) {
      position = stepForward(rules, run, position)
      expect(position.events).toHaveLength(count)
    }
    expect(position.state.queue.deadLetters).toHaveLength(1)
  })
})

describe('the dead-letter Scenario', () => {
  test('starts with one Consumer and says what is simplified', () => {
    const scenario = findScenario('dead-letter')!

    expect(replay(rulesFor(scenario.setup), { seed: 1, actions: [] }, 0).state.consumers).toHaveLength(1)
    expect(scenario.simplification).toMatch(/3 deliveries.*default is 10/)
  })
})
