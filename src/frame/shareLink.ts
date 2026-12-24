import { decodeShare, encodeShare, type SharedRun } from '../engine'

/** Beyond this, some tools cut a link short, so the Run is offered as a file instead. */
export const MAX_LINK_LENGTH = 2000

/** A Share link is `#/<visualizer>/<scenario>?run=<code>`. The path routes; the code holds everything. */
export function hashFor({ visualizer, scenario }: SharedRun<unknown>, code: string): string {
  const path = [visualizer, scenario].filter(Boolean).join('/')
  return `#/${path}?run=${code}`
}

export async function linkTo(shared: SharedRun<unknown>): Promise<string> {
  return `${location.href.split('#')[0]}${hashFor(shared, await encodeShare(shared))}`
}

/** The parts of a link made by `linkTo` that a run file is made from. */
export function fileFor(link: string): { name: string; contents: string } {
  const [path, contents] = link.split('#/')[1]!.split('?run=')
  return { name: `${path!.replaceAll('/', '-')}.run`, contents: contents! }
}

/** The Run in the current URL, or `undefined` if there is none. */
export function sharedRunInUrl<Action>(): Promise<SharedRun<Action> | 'damaged'> | undefined {
  const code = new URLSearchParams(location.hash.split('?')[1]).get('run')
  if (code === null) return undefined
  return decodeShare<Action>(code).catch(() => 'damaged' as const)
}
