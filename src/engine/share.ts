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
 * Whether replaying a shared Run here shows what its sender saw. It can differ
 * once the Engine or a Visualizer's rules have changed.
 */
export function replaysAsShared<State, Action, Task>(rules: Rules<State, Action, Task>, shared: SharedRun<Action>): boolean {
  return fingerprint(replay(rules, shared.run, shared.moment, shared.maxEvents)) === shared.fingerprint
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

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Only the outline. What an Action holds is for the Visualizer's rules. */
function isSharedRun(value: unknown): value is SharedRun<unknown> {
  if (!isObject(value) || !isObject(value.run)) return false
  const { visualizer, scenario, engine, moment, maxEvents, fingerprint, run } = value
  return (
    typeof visualizer === 'string' &&
    typeof scenario === 'string' &&
    typeof engine === 'number' &&
    typeof moment === 'number' &&
    (maxEvents === undefined || typeof maxEvents === 'number') &&
    typeof fingerprint === 'string' &&
    typeof run.seed === 'number' &&
    Array.isArray(run.actions) &&
    run.actions.every((timed) => isObject(timed) && typeof timed.at === 'number' && isObject(timed.action))
  )
}

/** Compressed, in characters that a URL fragment takes unescaped (base64url). */
export async function encodeShare<Action>(shared: SharedRun<Action>): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(shared))
  const bytes = await pipe(json, new CompressionStream('gzip'))
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}

/** Rejects if the code is damaged: gzip carries a checksum of what it holds. */
export async function decodeShare<Action>(code: string): Promise<SharedRun<Action>> {
  const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  const json = await pipe(bytes, new DecompressionStream('gzip'))
  const shared: unknown = JSON.parse(new TextDecoder().decode(json))
  if (!isSharedRun(shared)) throw new Error('Not a shared Run')
  return shared as SharedRun<Action>
}
