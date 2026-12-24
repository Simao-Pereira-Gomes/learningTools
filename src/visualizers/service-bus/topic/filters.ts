import { parseSql } from './sql'

export type Value = string | number | boolean
export type Properties = Record<string, Value>

export type Filter =
  /** The default rule of a new Subscription. */
  | { type: 'true' }
  | { type: 'correlation'; subject?: string; properties?: Properties }
  | { type: 'sql'; expression: string }

/** What a filter can see of a Message: its properties, never its body. */
export interface Filterable {
  messageId: string
  subject: string
  contentType: string
  properties: Properties
}

/** Property names are matched whatever their case. */
export function property(properties: Properties, name: string): Value | undefined {
  const wanted = name.toLowerCase()
  return Object.entries(properties).find(([key]) => key.toLowerCase() === wanted)?.[1]
}

export function matches(filter: Filter, message: Filterable): boolean {
  if (filter.type === 'true') return true
  if (filter.type === 'sql') return parseSql(filter.expression)(message) === true
  if (filter.subject !== undefined && filter.subject !== message.subject) return false
  return Object.entries(filter.properties ?? {}).every(([name, value]) => property(message.properties, name) === value)
}

export function describeFilter(filter: Filter): string {
  if (filter.type === 'true') return 'Everything'
  if (filter.type === 'sql') return filter.expression
  const conditions = Object.entries(filter.properties ?? {}).map(([name, value]) => `${name} is ${value}`)
  if (filter.subject !== undefined) conditions.unshift(`Subject is ${filter.subject}`)
  return conditions.join(' and ')
}
