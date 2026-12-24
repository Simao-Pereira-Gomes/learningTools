import { addAction, replay, stepBack, stepForward, type Replay, type Rules, type Run } from '../engine'

// A hidden tab stops animation frames. Without a cap, simulated time would jump on return.
const MAX_FRAME_MS = 100

/**
 * The viewer's position in a Run. The only place where real time drives
 * simulated time. Call it while a component is being set up.
 */
export function createPlayback<State, Action, Task>(rules: Rules<State, Action, Task>, seed = 1) {
  let run = $state.raw<Run<Action>>({ seed, actions: [] })
  let moment = $state(0)
  // Less than Infinity when only some of the events at `moment` have happened, after stepping.
  let maxEvents = $state(Infinity)
  let playing = $state(true)
  let speed = $state(1)
  const current = $derived(replay(rules, run, moment, maxEvents))

  function pauseAt(position: Replay<State>) {
    playing = false
    moment = position.moment
    maxEvents = position.events.length
  }

  $effect(() => {
    if (!playing) return
    let previous: number | undefined
    let frame = requestAnimationFrame(function tick(time) {
      if (previous !== undefined) {
        moment += Math.round(Math.min(Math.max(time - previous, 0), MAX_FRAME_MS) * speed)
      }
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
    get speed() {
      return speed
    },
    set speed(value) {
      speed = value
    },
    play() {
      maxEvents = Infinity
      playing = true
    },
    pause() {
      playing = false
    },
    stepForward() {
      pauseAt(stepForward(rules, run, current))
    },
    stepBack() {
      pauseAt(stepBack(rules, run, current))
    },
    /** To before anything happened, keeping the Run so it can be played again. */
    rewind() {
      pauseAt(replay(rules, run, 0, 0))
    },
    reset() {
      run = { seed, actions: [] }
      moment = 0
      maxEvents = Infinity
    },
    perform(action: Action) {
      run = addAction(run, current, action)
      maxEvents = Infinity
    },
  }
}
