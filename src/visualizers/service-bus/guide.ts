export interface Term {
  /** What Service Bus calls it. */
  term: string
  /** The idea it is an example of, in any tool. */
  concept: string
}

/** What the site says beside a Run, whether it is a Sandbox or a Scenario. */
export interface Guide<Setup> {
  /** The URL path: `#/service-bus/<id>`. Share links depend on it, so never rename one. */
  id: string
  /** Short, for the list of links. */
  name: string
  title: string
  setup: Setup
  explanation: string
  /** Things for the viewer to do. */
  steps: string[]
  terms: Term[]
  simplification: string
}

export type Scenario<Setup> = Guide<Setup>
