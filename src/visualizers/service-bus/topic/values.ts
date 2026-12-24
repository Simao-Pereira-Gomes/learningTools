import type { Value } from './filters'

/** What the viewer typed, as the type it looks like. */
export function parseValue(text: string): Value {
  if (text === 'true' || text === 'false') return text === 'true'
  return /^-?\d+(\.\d+)?$/.test(text) ? Number(text) : text
}
