// The part of the Service Bus SQL filter language that the Visualizer supports:
// https://learn.microsoft.com/en-us/azure/service-bus-messaging/service-bus-messaging-sql-filter
// Comparisons, AND, OR, NOT, parentheses, IS NULL, IN, LIKE and EXISTS.

import { property, type Filterable, type Value } from './filters'

/** `undefined` is SQL's "unknown". */
type Truth = boolean | undefined
export type Condition = (message: Filterable) => Truth
type Operand = (message: Filterable) => Value | undefined

interface Token {
  kind: 'string' | 'number' | 'name' | 'word' | 'symbol'
  text: string
}

const TOKEN =
  /\s*(?:'((?:[^']|'')*)'|\[([^\]]+)\]|"([^"]+)"|(-?\d+(?:\.\d+)?)|([A-Za-z_][\w.]*)|(<>|!=|>=|<=|[=<>(),])|(\S))/y

function tokenise(text: string): Token[] {
  const tokens: Token[] = []
  TOKEN.lastIndex = 0
  const source = text.trimEnd()
  while (TOKEN.lastIndex < source.length) {
    const [, string, bracketed, quoted, number, word, symbol, other] = TOKEN.exec(source)!
    if (other !== undefined) throw new Error(`Unexpected ${other}`)
    if (string !== undefined) tokens.push({ kind: 'string', text: string.replaceAll("''", "'") })
    else if (number !== undefined) tokens.push({ kind: 'number', text: number })
    else if (word !== undefined) tokens.push({ kind: 'word', text: word })
    else if (symbol !== undefined) tokens.push({ kind: 'symbol', text: symbol })
    else tokens.push({ kind: 'name', text: (bracketed ?? quoted)! })
  }
  return tokens
}

const SYSTEM: Record<string, Operand> = {
  'sys.label': (m) => m.subject,
  'sys.messageid': (m) => m.messageId,
  'sys.contenttype': (m) => m.contentType,
}

const KEYWORDS = new Set(['AND', 'OR', 'NOT', 'IS', 'NULL', 'IN', 'LIKE', 'EXISTS', 'TRUE', 'FALSE'])

const COMPARISONS: Record<string, (a: Value, b: Value) => boolean> = {
  '=': (a, b) => a === b,
  '<>': (a, b) => a !== b,
  '!=': (a, b) => a !== b,
  '>': (a, b) => a > b,
  '>=': (a, b) => a >= b,
  '<': (a, b) => a < b,
  '<=': (a, b) => a <= b,
}

const negate = (truth: Truth): Truth => (truth === undefined ? undefined : !truth)

function likePattern(pattern: string): RegExp {
  const source = [...pattern]
    .map((c) => (c === '%' ? '.*' : c === '_' ? '.' : c.replace(/[.*+?^${}()|[\]\\]/, '\\$&')))
    .join('')
  return new RegExp(`^${source}$`, 's')
}

/** Throws an `Error` with a message for the viewer if the expression cannot be used. */
export function parseSql(expression: string): Condition {
  const tokens = tokenise(expression)
  let next = 0

  const peek = () => tokens[next]
  const is = (text: string) => {
    const token = peek()
    return (token?.kind === 'word' && token.text.toUpperCase() === text) || (token?.kind === 'symbol' && token.text === text)
  }
  const accept = (text: string) => is(text) && ++next > 0
  const expect = (text: string) => {
    if (!accept(text)) throw new Error(`Expected ${text}`)
  }
  const take = () => {
    const token = tokens[next++]
    if (!token) throw new Error('The expression is not finished')
    return token
  }

  function literal(token: Token): Value | undefined {
    if (token.kind === 'string') return token.text
    if (token.kind === 'number') return Number(token.text)
    const word = token.kind === 'word' ? token.text.toUpperCase() : ''
    if (word === 'TRUE') return true
    if (word === 'FALSE') return false
    return undefined
  }

  function propertyNamed(token: Token): Operand {
    if (token.kind !== 'name' && (token.kind !== 'word' || KEYWORDS.has(token.text.toUpperCase()))) {
      throw new Error(`Expected a property name, not ${token.text}`)
    }
    let name = token.text
    if (token.kind === 'word' && /^sys\./i.test(name)) {
      const system = SYSTEM[name.toLowerCase()]
      if (!system) throw new Error(`Only sys.Label, sys.MessageId and sys.ContentType are supported, not ${name}`)
      return system
    }
    if (token.kind === 'word') name = name.replace(/^user\./i, '')
    return (m) => property(m.properties, name)
  }

  function operand(): Operand {
    const token = take()
    const value = literal(token)
    return value === undefined ? propertyNamed(token) : () => value
  }

  function value(): Value {
    const token = take()
    const result = literal(token)
    if (result === undefined) throw new Error(`Expected a value, not ${token.text}`)
    return result
  }

  function predicate(): Condition {
    if (accept('(')) {
      const inner = either()
      expect(')')
      return inner
    }
    if (accept('EXISTS')) {
      expect('(')
      const exists = propertyNamed(take())
      expect(')')
      return (m) => exists(m) !== undefined
    }
    const left = operand()
    if (accept('IS')) {
      const not = accept('NOT')
      expect('NULL')
      return (m) => (left(m) === undefined) !== not
    }
    const not = accept('NOT')
    if (accept('IN')) {
      expect('(')
      const values = [value()]
      while (accept(',')) values.push(value())
      expect(')')
      const condition: Condition = (m) => {
        const actual = left(m)
        return actual === undefined ? undefined : values.includes(actual)
      }
      return not ? (m) => negate(condition(m)) : condition
    }
    if (accept('LIKE')) {
      const token = take()
      if (token.kind !== 'string') throw new Error('LIKE needs text in single quotes')
      const pattern = likePattern(token.text)
      const condition: Condition = (m) => {
        const actual = left(m)
        return typeof actual === 'string' ? pattern.test(actual) : undefined
      }
      return not ? (m) => negate(condition(m)) : condition
    }
    if (not) throw new Error('Expected IN or LIKE after NOT')
    const symbol = take()
    const compare = symbol.kind === 'symbol' ? COMPARISONS[symbol.text] : undefined
    if (!compare) throw new Error(`Expected a comparison, not ${symbol.text}`)
    const right = operand()
    return (m) => {
      const a = left(m)
      const b = right(m)
      return a === undefined || b === undefined || typeof a !== typeof b ? undefined : compare(a, b)
    }
  }

  function negation(): Condition {
    if (!accept('NOT')) return predicate()
    const inner = negation()
    return (m) => negate(inner(m))
  }

  // AND: false wins over unknown. OR: true wins over unknown.
  function combine(word: 'AND' | 'OR', part: () => Condition): Condition {
    const wins = word === 'OR'
    let result = part()
    while (accept(word)) {
      const left = result
      const right = part()
      result = (m) => {
        const a = left(m)
        const b = right(m)
        if (a === wins || b === wins) return wins
        return a === undefined || b === undefined ? undefined : !wins
      }
    }
    return result
  }

  const both = () => combine('AND', negation)
  const either = (): Condition => combine('OR', both)

  const condition = either()
  if (next < tokens.length) throw new Error(`Unexpected ${peek()!.text}`)
  return condition
}
