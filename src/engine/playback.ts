import { replay } from './replay'
import type { Replay, Rules, Run } from './types'

/** The Run up to and including its next event, or `from` if nothing more will happen. */
export function stepForward<State, Action, Task>(
  rules: Rules<State, Action, Task>,
  run: Run<Action>,
  from: Replay<State>,
): Replay<State> {
  const next = replay(rules, run, Infinity, from.events.length + 1)
  return next.events.length > from.events.length ? next : from
}

/** The Run with its latest event at `from` not yet happened. */
export function stepBack<State, Action, Task>(
  rules: Rules<State, Action, Task>,
  run: Run<Action>,
  from: Replay<State>,
): Replay<State> {
  // Usually one try. One rule call can log several events, which cannot be split.
  for (let count = from.events.length - 1; count > 0; count--) {
    const previous = replay(rules, run, Infinity, count)
    if (previous.events.length < from.events.length) return previous
  }
  return replay(rules, run, 0, 0)
}

/**
 * The Run with a new Action taken at `from`. Actions that had not been applied
 * by then are discarded.
 */
export function addAction<State, Action>(run: Run<Action>, from: Replay<State>, action: Action): Run<Action> {
  const applied = [...run.actions].sort((a, b) => a.at - b.at).slice(0, from.actionsApplied)
  return { seed: run.seed, actions: [...applied, { at: from.moment, action }] }
}
