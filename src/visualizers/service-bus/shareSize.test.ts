// Holds the figures recorded in docs/adr/0002 to what a Share link really takes.
import { describe, expect, test } from 'vitest'
import { encodeShare, shareRun, type Rules, type TimedAction } from '../../engine'
import { seededRandom } from '../../engine/random'
import { MAX_LINK_LENGTH } from '../../frame/shareLink'
import { rulesFor, type Action } from './rules'
import { topicRulesFor, type Action as TopicAction } from './topic/rules'

/** For the address of the site and the path before the code. */
const ADDRESS = 100

const random = seededRandom(1)
const pick = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!

const send = (): Action => ({ type: 'send', body: 'New order' })

function anyQueueAction(): Action {
  const x = random()
  if (x < 0.5) return send()
  if (x >= 0.9) return { type: 'addConsumer' }
  const type = pick(['complete', 'abandon', 'crash', 'slowDown', 'speedUp', 'removeConsumer'] as const)
  return { type, consumerId: `consumer-${pick([1, 2, 3, 4])}` }
}

const publish = (): TopicAction => ({
  type: 'publish',
  subject: 'order',
  properties: { region: pick(['EU', 'US']), total: Math.floor(random() * 500) },
})

async function linkLength<State, A, Task>(rules: Rules<State, A, Task>, next: () => A, count: number) {
  let at = 0
  // Up to a few seconds apart, as a viewer clicks.
  const actions: TimedAction<A>[] = Array.from({ length: count }, () => ({
    at: (at += 200 + Math.floor(random() * 5000)),
    action: next(),
  }))
  const where = { visualizer: 'service-bus', scenario: 'competing-consumers' }
  return ADDRESS + (await encodeShare(shareRun(rules, where, { run: { seed: 1, actions }, moment: at }))).length
}

describe.each([
  { kind: 'sends to a queue', fits: 270, tooMany: 320, length: (n: number) => linkLength(rulesFor({ consumers: 1 }), send, n) },
  {
    kind: 'mixed queue actions',
    fits: 180,
    tooMany: 220,
    length: (n: number) => linkLength(rulesFor({ consumers: 2 }), anyQueueAction, n),
  },
  {
    kind: 'publishes to a topic',
    fits: 140,
    tooMany: 180,
    length: (n: number) => linkLength(topicRulesFor({ subscriptions: [] }), publish, n),
  },
])('a link for $kind', ({ fits, tooMany, length }) => {
  test(`holds ${fits} of them, but not ${tooMany}`, async () => {
    expect(await length(fits)).toBeLessThanOrEqual(MAX_LINK_LENGTH)
    expect(await length(tooMany)).toBeGreaterThan(MAX_LINK_LENGTH)
  })
})
