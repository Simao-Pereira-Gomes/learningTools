import { describe, expect, test } from 'vitest'
import { addAction, replay, stepBack, stepForward, type Rules } from '.'

// A tool-agnostic toy: a note is logged at once, and again when its echo is due.
const echo: Rules<{ heard: string[] }, string, string> = {
  setup: () => ({ heard: [] }),
  act(state, note, sim) {
    state.heard.push(note)
    sim.record({ kind: `said ${note}` })
    sim.after(100, note)
  },
  wake(state, note, sim) {
    state.heard.push(note)
    sim.record({ kind: `echoed ${note}` })
  },
}

const run = { seed: 1, actions: [{ at: 0, action: 'a' }, { at: 0, action: 'b' }] }
const kinds = (r: { events: { kind: string }[] }) => r.events.map((e) => e.kind)

describe('stepping forward', () => {
  test('moves exactly one event, even when several share a Moment', () => {
    const first = stepForward(echo, run, replay(echo, run, 0, 0))
    expect(kinds(first)).toEqual(['said a'])
    expect(first.state.heard).toEqual(['a'])

    const second = stepForward(echo, run, first)
    expect(kinds(second)).toEqual(['said a', 'said b'])
    expect(second.moment).toBe(0)

    const third = stepForward(echo, run, second)
    expect(kinds(third)).toEqual(['said a', 'said b', 'echoed a'])
    expect(third.moment).toBe(100)
  })

  test('stays put when nothing more will happen', () => {
    const end = replay(echo, run, 500)
    expect(stepForward(echo, run, end)).toEqual(end)
  })
})

describe('stepping back', () => {
  test('removes exactly one event, down to before anything happened', () => {
    let position = replay(echo, run, 500)
    const seen = [kinds(position)]
    while (position.events.length > 0) {
      position = stepBack(echo, run, position)
      seen.push(kinds(position))
    }

    expect(seen).toEqual([
      ['said a', 'said b', 'echoed a', 'echoed b'],
      ['said a', 'said b', 'echoed a'],
      ['said a', 'said b'],
      ['said a'],
      [],
    ])
    expect(position.moment).toBe(0)
    expect(position.state.heard).toEqual([])
  })

  test('stepping forward again gives the same result', () => {
    const end = replay(echo, run, 100)
    const again = stepForward(echo, run, stepBack(echo, run, end))
    expect(again).toEqual(end)
  })
})

describe('acting from an earlier point', () => {
  test('keeps what had happened and discards the Actions that had not', () => {
    const afterFirst = stepForward(echo, run, replay(echo, run, 0, 0))

    const branched = addAction(run, afterFirst, 'c')

    expect(branched).toEqual({ seed: 1, actions: [{ at: 0, action: 'a' }, { at: 0, action: 'c' }] })
    expect(kinds(replay(echo, branched, 0))).toEqual(['said a', 'said c'])
  })

  test('keeps Actions that logged nothing', () => {
    const quiet: Rules<null, string> = { setup: () => null, act: () => {} }
    const one = addAction({ seed: 1, actions: [] }, replay(quiet, { seed: 1, actions: [] }, 0), 'x')
    const two = addAction(one, replay(quiet, one, 0), 'y')

    expect(two.actions.map((a) => a.action)).toEqual(['x', 'y'])
  })
})
