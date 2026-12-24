import { describe, expect, test } from 'vitest'
import { decodeShare, encodeShare, ENGINE_VERSION, replay, shareRun, type Rules } from '.'

// A tool-agnostic toy where one Moment holds several events.
const tally: Rules<{ total: number }, { add: number }> = {
  setup: () => ({ total: 0 }),
  act(state, action, sim) {
    state.total += action.add
    sim.record({ kind: 'added' })
  },
}
const where = { visualizer: 'toy', scenario: 'tally' }
const run = { seed: 7, actions: [1, 2, 4].map((add) => ({ at: 500, action: { add } })) }

/** As a recipient would see it. */
async function open(code: string) {
  const shared = await decodeShare<{ add: number }>(code)
  return { shared, replay: replay(tally, shared.run, shared.moment, shared.maxEvents) }
}

describe('a Share link', () => {
  test('reproduces the Run at the shared Moment', async () => {
    const code = await encodeShare(shareRun(tally, where, { run, moment: 900 }))
    const opened = await open(code)

    expect(opened.shared).toMatchObject({ ...where, run, engine: ENGINE_VERSION })
    expect(opened.replay).toEqual(replay(tally, run, 900))
  })

  test('keeps the position among the events of one Moment', async () => {
    const code = await encodeShare(shareRun(tally, where, { run, moment: 500, maxEvents: 2 }))

    expect((await open(code)).replay.state).toEqual({ total: 3 })
  })

  test('can be put in a URL fragment as it is, and is compressed', async () => {
    const actions = Array.from({ length: 100 }, (_, i) => ({ at: i * 100, action: { add: 1 } }))
    const code = await encodeShare(shareRun(tally, where, { run: { seed: 1, actions }, moment: 10_000 }))

    expect(code).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(code.length).toBeLessThan(JSON.stringify(actions).length / 3)
  })

  test('carries a fingerprint of the state at the shared Moment', () => {
    const at = (moment: number, seed = 7) => shareRun(tally, where, { run: { ...run, seed }, moment }).fingerprint

    expect(at(900)).toBe(at(500))
    expect(at(900)).not.toBe(at(0))
  })
})
