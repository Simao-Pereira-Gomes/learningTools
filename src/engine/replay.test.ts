import { describe, expect, test } from 'vitest'
import { replay, type Rules } from '.'

// A tool-agnostic toy: an Action sends a Message that takes 100 ms to arrive.
const relay: Rules<{ arrived: string[] }, { text: string }> = {
  setup: () => ({ arrived: [] }),
  act(_state, action, sim) {
    sim.send({ id: sim.nextId('m'), body: action.text }, 'left', 'right', 100)
    sim.record({ kind: 'sent' })
  },
  arrive(state, { message }, sim) {
    state.arrived.push(message.body)
    sim.record({ kind: 'arrived', messageId: message.id })
  },
}

describe('replay', () => {
  test('a Message is in flight until it arrives', () => {
    const run = { seed: 1, actions: [{ at: 0, action: { text: 'hi' } }] }

    const before = replay(relay, run, 99)
    expect(before.state.arrived).toEqual([])
    expect(before.inFlight).toEqual([
      { message: { id: 'm-1', body: 'hi' }, from: 'left', to: 'right', sentAt: 0, arrivesAt: 100 },
    ])

    const after = replay(relay, run, 100)
    expect(after.state.arrived).toEqual(['hi'])
    expect(after.inFlight).toEqual([])
  })
})

describe('determinism', () => {
  // A toy with unpredictable timing: how long each Message takes is random.
  const jittery: Rules<{ arrived: string[] }, { text: string }> = {
    ...relay,
    act(_state, action, sim) {
      sim.send({ id: sim.nextId('m'), body: action.text }, 'left', 'right', Math.floor(sim.random() * 1000))
    },
  }
  const actions = ['a', 'b', 'c', 'd', 'e', 'f'].map((text) => ({ at: 0, action: { text } }))

  test('the same seed and timed Actions give the same result', () => {
    expect(replay(jittery, { seed: 7, actions }, 500)).toEqual(replay(jittery, { seed: 7, actions }, 500))
  })

  test('a different seed gives a different result', () => {
    expect(replay(jittery, { seed: 7, actions }, 500)).not.toEqual(replay(jittery, { seed: 8, actions }, 500))
  })

  test('a new Action does not change what already happened at that Moment', () => {
    const first = { at: 0, action: { text: 'first' } }
    const second = { at: 100, action: { text: 'second' } }

    const before = replay(relay, { seed: 1, actions: [first] }, 100)
    const after = replay(relay, { seed: 1, actions: [first, second] }, 100)

    expect(after.events.slice(0, before.events.length)).toEqual(before.events)
    expect(after.events.slice(before.events.length)).toEqual([{ at: 100, kind: 'sent' }])
  })
})
