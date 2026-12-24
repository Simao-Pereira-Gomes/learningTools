import {
  addAction,
  replay,
  replaysAsShared,
  shareRun,
  stepBack,
  stepForward,
  type Replay,
  type Rules,
  type Run,
  type SharedRun,
} from '../engine'

// A hidden tab stops animation frames. Without a cap, simulated time would jump on return.
const MAX_FRAME_MS = 100

/**
 * The viewer's position in a Run. The only place where real time drives
 * simulated time. Call it while a component is being set up.
 *
 * With `shared`, it starts paused at that position in that Run.
 */
export function createPlayback<State, Action, Task>(rules: Rules<State, Action, Task>, shared?: SharedRun<Action>) {
  const seed = shared?.run.seed ?? 1
  let run = $state.raw<Run<Action>>(shared?.run ?? { seed, actions: [] })
  let moment = $state(shared?.moment ?? 0)
  // Less than Infinity when only some of the events at `moment` have happened, after stepping.
  let maxEvents = $state(shared?.maxEvents ?? Infinity)
  let playing = $state(!shared)
  let speed = $state(1)
  let differsFromShared = $state(shared ? !replaysAsShared(rules, shared) : false)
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
    /** Whether what was opened from a Share link is not what its sender saw. */
    get differsFromShared() {
      return differsFromShared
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
      differsFromShared = false
    },
    /** What a Share link needs to bring a recipient to this position. */
    share(visualizer: string, scenario: string) {
      const position = { run, moment, maxEvents: maxEvents === Infinity ? undefined : maxEvents }
      return shareRun(rules, { visualizer, scenario }, position)
    },
    perform(action: Action) {
      run = addAction(run, current, action)
      maxEvents = Infinity
    },
  }
}
