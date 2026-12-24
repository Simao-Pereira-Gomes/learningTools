/** A point in simulated time, in milliseconds from the start of a Run. */
export type Moment = number

export type ActorId = string

export interface Message {
  id: string
  body: string
}

export interface TimedAction<Action> {
  at: Moment
  action: Action
}

export interface Run<Action> {
  seed: number
  actions: readonly TimedAction<Action>[]
}

/** What a rule reports to the event log. */
export interface Occurrence {
  kind: string
  actorId?: ActorId
  messageId?: string
}

export interface LoggedEvent extends Occurrence {
  at: Moment
}

export interface Transit {
  message: Message
  from: ActorId
  to: ActorId
  sentAt: Moment
  arrivesAt: Moment
}

/** Everything a rule may use. It is the only source of time, randomness and ids. */
export interface Sim<Task> {
  readonly now: Moment
  /** Seeded, in [0, 1). */
  random(): number
  nextId(prefix: string): string
  record(occurrence: Occurrence): void
  /** The Message reaches `to` after `duration`, and is handed to `Rules.arrive`. */
  send(message: Message, from: ActorId, to: ActorId, duration: number): void
  /** `task` is handed to `Rules.wake` after `duration`. */
  after(duration: number, task: Task): void
}

/**
 * The behaviour of one Visualizer. Rules may mutate the state they are given,
 * because every replay starts from a fresh `setup()`.
 */
export interface Rules<State, Action, Task = never> {
  setup(): State
  act(state: State, action: Action, sim: Sim<Task>): void
  arrive?(state: State, transit: Transit, sim: Sim<Task>): void
  wake?(state: State, task: Task, sim: Sim<Task>): void
}

export interface Replay<State> {
  moment: Moment
  state: State
  events: LoggedEvent[]
  inFlight: Transit[]
  /** How many of the Run's Actions, in time order, have been applied. */
  actionsApplied: number
}
