import { decodeShare, encodeShare, type SharedRun } from '../engine'

/** A Share link is `#/<visualizer>/<scenario>?run=<code>`. The path routes; the code holds everything. */
export async function linkTo(shared: SharedRun<unknown>): Promise<string> {
  const path = [shared.visualizer, shared.scenario].filter(Boolean).join('/')
  return `${location.href.split('#')[0]}#/${path}?run=${await encodeShare(shared)}`
}

/** The Run in the current URL, or `undefined` if there is none. One that cannot be read counts as none. */
export function sharedRunInUrl<Action>(): Promise<SharedRun<Action> | undefined> | undefined {
  const code = new URLSearchParams(location.hash.split('?')[1]).get('run')
  if (code === null) return undefined
  return decodeShare<Action>(code).catch(() => undefined)
}
