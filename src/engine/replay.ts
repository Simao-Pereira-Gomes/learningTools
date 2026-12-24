import { seededRandom } from './random'
import type { LoggedEvent, Moment, Replay, Rules, Run, Sim, Transit } from './types'

interface Scheduled {
  due: Moment
  transit?: Transit
  execute(): void
}

/**
 * The state of a Run at a Moment. A pure function of its arguments.
 *
 * At any Moment, work already scheduled for it happens before the Actions taken
 * at it, so a new Action never changes what happened before it.
 *
 * With `maxEvents`, the replay stops partway through, as soon as that many
 * events are logged, and its `moment` is that of the last thing that happened.
 */
export function replay<State, Action, Task>(
  rules: Rules<State, Action, Task>,
  run: Run<Action>,
  moment: Moment,
  maxEvents = Infinity,
): Replay<State> {
  const state = rules.setup()
  const events: LoggedEvent[] = []
  const agenda: Scheduled[] = []
  const ids = new Map<string, number>()
  let now = 0

  // Kept sorted by due time. Equal times stay in the order they were scheduled.
  function schedule(item: Scheduled) {
    const later = agenda.findIndex((other) => other.due > item.due)
    agenda.splice(later === -1 ? agenda.length : later, 0, item)
  }

  const sim: Sim<Task> = {
    get now() {
      return now
    },
    random: seededRandom(run.seed),
    nextId(prefix) {
      const n = (ids.get(prefix) ?? 0) + 1
      ids.set(prefix, n)
      return `${prefix}-${n}`
    },
    record(occurrence) {
      events.push({ ...occurrence, at: now })
    },
    send(message, from, to, duration) {
      const transit = { message, from, to, sentAt: now, arrivesAt: now + duration }
      schedule({ due: transit.arrivesAt, transit, execute: () => rules.arrive?.(state, transit, sim) })
    },
    after(duration, task) {
      schedule({ due: now + duration, execute: () => rules.wake?.(state, task, sim) })
    },
  }

  const actions = run.actions.filter((a) => a.at <= moment).sort((a, b) => a.at - b.at)
  let next = 0

  while (events.length < maxEvents) {
    const actionAt = actions[next]?.at ?? Infinity
    const workAt = agenda[0]?.due ?? Infinity
    if (agenda.length > 0 && workAt <= actionAt && workAt <= moment) {
      now = workAt
      agenda.shift()!.execute()
    } else if (next < actions.length) {
      now = actionAt
      rules.act(state, actions[next++].action, sim)
    } else {
      break
    }
  }

  const inFlight = agenda.flatMap((item) => item.transit ?? [])
  const reached = events.length < maxEvents ? moment : now
  return { moment: reached, state, events, inFlight, actionsApplied: next }
}
