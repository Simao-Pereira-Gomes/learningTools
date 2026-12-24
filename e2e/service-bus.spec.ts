import { expect, test, type Page } from '@playwright/test'

test('the site lists the Visualizers and opens Service Bus', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Azure Service Bus' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Azure Service Bus' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Diagram' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Controls' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Event log' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Explanation' })).toContainText('Simplification')
})

// Takes over the browser's clock, so simulated time only moves when a test says so.
async function openWithFrozenClock(page: Page) {
  await page.clock.install({ time: 0 })
  await page.goto('/#/service-bus')
  await page.clock.pauseAt(60_000)
}

const eventLog = (page: Page) => page.getByRole('region', { name: 'Event log' }).getByRole('listitem')

test('a sent Message moves through the Queue to the Consumer', async ({ page }) => {
  await openWithFrozenClock(page)
  const diagram = page.getByRole('region', { name: 'Diagram' })
  const shows = (name: string) => expect(diagram.getByRole('img', { name })).toBeVisible()

  await page.getByRole('button', { name: 'Send message' }).click()
  await shows('msg-1 moving from Producer to Queue')
  await page.clock.runFor(1500)
  await shows('msg-1 moving from Queue to Consumer 1')
  await page.clock.runFor(1000)
  await shows('Consumer 1 is processing msg-1')
  await page.clock.runFor(1000)

  await expect(eventLog(page)).toHaveText([
    /Producer sent msg-1/,
    /Queue stored msg-1/,
    /Consumer 1 received msg-1/,
    /Consumer 1 finished processing msg-1/,
  ])
})

test('pause stops the simulation and play resumes it', async ({ page }) => {
  await openWithFrozenClock(page)

  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Send message' }).click()
  await page.clock.runFor(10_000)
  await expect(eventLog(page)).toHaveText([/Producer sent msg-1/])

  await page.getByRole('button', { name: 'Play' }).click()
  await page.clock.runFor(10_000)
  await expect(eventLog(page)).toHaveCount(4)
})

const click = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()

test('step forward and step back move exactly one event', async ({ page }) => {
  await openWithFrozenClock(page)
  await click(page, 'Pause')
  await click(page, 'Send message')
  await click(page, 'Send message')
  await expect(eventLog(page)).toHaveCount(2)

  await click(page, 'Step back')
  await expect(eventLog(page)).toHaveText([/Producer sent msg-1/])
  await click(page, 'Step forward')
  await expect(eventLog(page)).toHaveText([/Producer sent msg-1/, /Producer sent msg-2/])

  await click(page, 'Step forward')
  await expect(eventLog(page)).toHaveCount(3)
  await expect(eventLog(page).last()).toContainText('Queue stored msg-1')
})

test('rewinding and replaying gives the same result', async ({ page }) => {
  await openWithFrozenClock(page)
  await click(page, 'Send message')
  await page.clock.runFor(5000)
  await expect(eventLog(page)).toHaveCount(4)
  const first = await eventLog(page).allTextContents()

  await click(page, 'Rewind')
  await expect(eventLog(page)).toHaveCount(0)
  await page.clock.runFor(5000)
  await expect(eventLog(page)).toHaveCount(0)

  await click(page, 'Play')
  await page.clock.runFor(5000)
  await expect(eventLog(page)).toHaveText(first)
})

test('the speed can be changed', async ({ page }) => {
  await openWithFrozenClock(page)
  await page.getByRole('combobox', { name: 'Speed' }).selectOption({ label: '4×' })
  await click(page, 'Send message')
  await page.clock.runFor(1200)

  await expect(eventLog(page)).toHaveCount(4)
})

test('reset returns to the starting setup', async ({ page }) => {
  await openWithFrozenClock(page)
  await click(page, 'Send message')
  await page.clock.runFor(1500)
  await click(page, 'Reset')

  await expect(eventLog(page)).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Diagram' }).getByRole('img', { name: /msg-/ })).toHaveCount(0)

  await click(page, 'Send message')
  await page.clock.runFor(5000)
  await expect(eventLog(page)).toHaveCount(4)
  await expect(eventLog(page).first()).toContainText('Producer sent msg-1')
})
