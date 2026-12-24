import { replay } from './replay'
import type { Moment, Replay, Rules, Run } from './types'

/** Raise it when a change to the Engine can make an existing Run replay differently. */
export const ENGINE_VERSION = 1

/** Where a viewer is in a Run: the arguments of `replay` that reproduce what they see. */
export interface Position<Action> {
  run: Run<Action>
  moment: Moment
  /** Set when only some of the events at `moment` have happened. */
  maxEvents?: number
}

/** Everything a Share link holds. */
export interface SharedRun<Action> extends Position<Action> {
  visualizer: string
  scenario: string
  engine: number
  /** Of the state at the shared position, to tell whether a later replay differs. */
  fingerprint: string
}

export function shareRun<State, Action, Task>(
  rules: Rules<State, Action, Task>,
  where: { visualizer: string; scenario: string },
  { run, moment, maxEvents }: Position<Action>,
): SharedRun<Action> {
  const seen = replay(rules, run, moment, maxEvents)
  return { ...where, engine: ENGINE_VERSION, run, moment, maxEvents, fingerprint: fingerprint(seen) }
}

/**
 * A short hash of what there is to see: the state and the Messages in flight.
 * The state must be plain data, as JSON would hold it. Key order does not matter.
 */
export function fingerprint({ state, inFlight }: Replay<unknown>): string {
  const text = JSON.stringify({ state, inFlight }, (_key, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
      : value,
  )
  // 32-bit FNV-1a. It only has to notice accidental differences.
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  return (hash >>> 0).toString(16).padStart(8, '0')
}

async function pipe(bytes: BufferSource, through: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(through)).arrayBuffer())
}

/** Compressed, in characters that a URL fragment takes unescaped (base64url). */
export async function encodeShare<Action>(shared: SharedRun<Action>): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(shared))
  const bytes = await pipe(json, new CompressionStream('deflate-raw'))
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}

/** Rejects if the code cannot be read. */
export async function decodeShare<Action>(code: string): Promise<SharedRun<Action>> {
  const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  const json = await pipe(bytes, new DecompressionStream('deflate-raw'))
  return JSON.parse(new TextDecoder().decode(json))
}
