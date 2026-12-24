import { describe, expect, test } from 'vitest'
import type { Transit } from '../../engine'
import { travellingDots } from './travel'

const places: Record<string, { x: number; y: number }> = { a: { x: 100, y: 200 }, b: { x: 500, y: 200 }, c: { x: 500, y: 40 } }
const scene = { position: (id: string) => places[id]!, halfWidth: () => 80, actorName: (id: string) => id.toUpperCase() }
const transit = (id: string, to = 'b', sentAt = 0): Transit => ({
  message: { id, body: '' },
  from: 'a',
  to,
  sentAt,
  arrivesAt: sentAt + 1000,
})
const dots = (moment: number, ...transits: Transit[]) => travellingDots(transits, moment, scene)
/** Dots have a radius of 13. */
const apart = (all: { x: number; y: number }[]) =>
  all.every((one, i) => all.slice(i + 1).every((other) => Math.hypot(one.x - other.x, one.y - other.y) >= 26))

describe('Messages on their way', () => {
  test('leave one box and arrive at the side of the next, so none covers what a box holds', () => {
    expect(dots(0, transit('msg-1'))).toMatchObject([{ x: 180, y: 200, label: 'msg-1 moving from A to B' }])
    expect(dots(500, transit('msg-1'))).toMatchObject([{ x: 300, y: 200 }])
    expect(dots(1000, transit('msg-1'))).toMatchObject([{ x: 420, y: 200 }])
  })

  test('sent at the same Moment are drawn apart', () => {
    const all = dots(500, transit('msg-1'), transit('msg-2'), transit('msg-3'))

    expect(all).toHaveLength(3)
    expect(apart(all)).toBe(true)
  })

  test('sent to different Actors at the same Moment are apart from the start', () => {
    expect(apart(dots(0, transit('msg-1', 'b'), transit('msg-1', 'c')))).toBe(true)
  })

  test('every destination keeps its own count when many set off together', () => {
    const routes = ['b', 'c', 'd', 'e']
    const spread = { ...scene, position: (id: string) => (id === 'a' ? { x: 100, y: 210 } : { x: 500, y: 84 * (routes.indexOf(id) + 1) }) }
    const all = travellingDots(
      Array.from({ length: 8 }, (_, i) => routes.map((to) => transit(`msg-${i + 1}`, to))).flat(),
      0,
      spread,
    )

    for (const to of routes) {
      const counted = all
        .filter((dot) => dot.label.endsWith(`to ${to.toUpperCase()}`))
        .reduce((total, dot) => total + (dot.text.startsWith('+') ? Number(dot.text) : 1), 0)
      expect(counted).toBe(8)
    }
    expect(apart(all)).toBe(true)
  })

  test('too many to draw are counted on the last dot', () => {
    const all = dots(500, ...Array.from({ length: 10 }, (_, i) => transit(`msg-${i + 1}`)))

    expect(all.map((d) => d.text)).toEqual(['msg-1', 'msg-2', 'msg-3', 'msg-4', 'msg-5', '+5'])
    expect(all.at(-1)!.label).toBe('5 more messages moving from A to B')
    expect(apart(all)).toBe(true)
  })
})
