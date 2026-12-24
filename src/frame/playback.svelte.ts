import { replay, type Rules, type TimedAction } from '../engine'

// A hidden tab stops animation frames. Without a cap, simulated time would jump on return.
const MAX_FRAME_MS = 100

/**
 * The viewer's position in a Run. The only place where real time drives
 * simulated time. Call it while a component is being set up.
 */
export function createPlayback<State, Action, Task>(rules: Rules<State, Action, Task>, seed = 1) {
  let actions = $state.raw<TimedAction<Action>[]>([])
  let moment = $state(0)
  let playing = $state(true)
  const current = $derived(replay(rules, { seed, actions }, moment))

  $effect(() => {
    if (!playing) return
    let previous: number | undefined
    let frame = requestAnimationFrame(function tick(time) {
      if (previous !== undefined) moment += Math.round(Math.min(Math.max(time - previous, 0), MAX_FRAME_MS))
      previous = time
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  })

  return {
    get current() {
      return current
    },
    get playing() {
      return playing
    },
    play() {
      playing = true
    },
    pause() {
      playing = false
    },
    perform(action: Action) {
      actions = [...actions, { at: moment, action }]
    },
  }
}
