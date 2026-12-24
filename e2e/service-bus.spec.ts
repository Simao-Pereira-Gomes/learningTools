import { expect, test, type Page } from "@playwright/test";
import { moreActions, morePlayback, showGuide } from "./helpers";

/** Opens the menu of Sandboxes and Scenarios, and follows one of its links. */
async function choose(page: Page, name: string) {
  const nav = page.getByRole("navigation");
  await nav.getByRole("button", { name: /^(Queue|Topic):/ }).click();
  await nav.getByRole("link", { name, exact: true }).click();
}

test("the site lists the Visualizers and opens Service Bus", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Azure Service Bus" }).click();
  await showGuide(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Azure Service Bus" })
  ).toBeVisible();
  await expect(page.getByRole("region", { name: "Diagram" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Controls" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Explanation" })).toBeVisible();
  await page.getByRole("tab", { name: /Events/ }).click();
  await expect(page.getByRole("region", { name: "Event log" })).toBeVisible();
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect(page.getByRole("region", { name: "Explanation" })).toContainText(
    "Simplification"
  );
});

// Takes over the browser's clock, so simulated time only moves when a test says so.
async function openWithFrozenClock(page: Page) {
  await page.clock.install({ time: 0 });
  await page.goto("/#/service-bus");
  await page.clock.pauseAt(60_000);
}

const eventLog = (page: Page) =>
  page
    .getByRole("region", { name: "Event log", includeHidden: true })
    .getByRole("listitem", { includeHidden: true });

test("a sent Message moves through the Queue to the Consumer", async ({
  page,
}) => {
  await openWithFrozenClock(page);
  const diagram = page.getByRole("region", { name: "Diagram" });
  const shows = (name: string) =>
    expect(diagram.getByRole("img", { name })).toBeVisible();

  await page.getByRole("button", { name: "Send message" }).click();
  await shows("msg-1 moving from Producer to Queue");
  await page.clock.runFor(1500);
  await shows("msg-1 moving from Queue to Consumer 1");
  await page.clock.runFor(1000);
  await shows("Consumer 1 is processing msg-1");
  await page.clock.runFor(1000);

  await expect(eventLog(page)).toHaveText([
    /Producer sent msg-1/,
    /Queue stored msg-1/,
    /Consumer 1 received msg-1/,
    /Consumer 1 finished processing msg-1/,
  ]);
});

test("pause stops the simulation and play resumes it", async ({ page }) => {
  await openWithFrozenClock(page);

  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "Send message" }).click();
  await page.clock.runFor(10_000);
  await expect(eventLog(page)).toHaveText([/Producer sent msg-1/]);

  await page.getByRole("button", { name: "Play" }).click();
  await page.clock.runFor(10_000);
  await expect(eventLog(page)).toHaveCount(4);
});

const diagramOf = (page: Page) => page.getByRole("region", { name: "Diagram" });
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

test("Consumers can be added and removed, and share the work", async ({
  page,
}) => {
  await openWithFrozenClock(page);
  const diagram = diagramOf(page);
  await moreActions(page);

  await click(page, "Add consumer");
  await expect(diagram.getByText("Consumer 2")).toBeVisible();
  await click(page, "Send message");
  await click(page, "Send message");
  await page.clock.runFor(2500);
  await expect(
    diagram.getByRole("img", { name: "Consumer 1 is processing msg-1" })
  ).toBeVisible();
  await expect(
    diagram.getByRole("img", { name: "Consumer 2 is processing msg-2" })
  ).toBeVisible();

  await click(page, "Remove consumer");
  await expect(diagram.getByText("Consumer 2 (stopping)")).toBeVisible();
  await page.clock.runFor(1000);
  await expect(diagram.getByText("Consumer 2")).toHaveCount(0);
  await expect(eventLog(page).filter({ hasText: "Consumer 2" })).toHaveText([
    /Consumer 2 was added/,
    /Consumer 2 received msg-2/,
    /Consumer 2 is stopping/,
    /Consumer 2 finished processing msg-2/,
    /Consumer 2 was removed/,
  ]);

  await click(page, "Remove consumer");
  await expect(
    page.getByRole("button", { name: "Remove consumer" })
  ).toBeDisabled();
  for (let i = 0; i < 4; i++) await click(page, "Add consumer");
  await expect(
    page.getByRole("button", { name: "Add consumer" })
  ).toBeDisabled();
});

test("each Scenario has its own link, explanation and Simplification note", async ({
  page,
}) => {
  await page.goto("/#/service-bus");
  await showGuide(page);
  const explanation = page.getByRole("region", { name: "Explanation" });
  const opens = async (title: string, path: string, consumers: number) => {
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(
      explanation.getByRole("heading", { level: 2, name: title })
    ).toBeVisible();
    await page.getByRole("tab", { name: "Notes" }).click();
    await expect(explanation).toContainText("Simplification note");
    await expect(explanation).toContainText("point-to-point channel");
    await page.getByRole("tab", { name: "Guide" }).click();
    await expect(diagramOf(page).getByText(/^Consumer \d/)).toHaveCount(
      consumers
    );
  };

  await choose(page, "Competing consumers");
  await opens("Competing consumers", "#/service-bus/competing-consumers", 3);
  await choose(page, "Send and receive");
  await opens(
    "Sending and receiving through a queue",
    "#/service-bus/send-and-receive",
    1
  );

  await page.reload();
  await opens(
    "Sending and receiving through a queue",
    "#/service-bus/send-and-receive",
    1
  );
});

test("changing Scenario starts a new Run", async ({ page }) => {
  await openWithFrozenClock(page);
  await click(page, "Send message");
  await expect(eventLog(page)).toHaveCount(1);

  await choose(page, "Competing consumers");
  await expect(eventLog(page)).toHaveCount(0);
});

test("step forward and step back move exactly one event", async ({ page }) => {
  await openWithFrozenClock(page);
  await click(page, "Pause");
  await click(page, "Send message");
  await click(page, "Send message");
  await expect(eventLog(page)).toHaveCount(2);

  await click(page, "Step back");
  await expect(eventLog(page)).toHaveText([/Producer sent msg-1/]);
  await click(page, "Step forward");
  await expect(eventLog(page)).toHaveText([
    /Producer sent msg-1/,
    /Producer sent msg-2/,
  ]);

  await click(page, "Step forward");
  await expect(eventLog(page)).toHaveCount(3);
  await expect(eventLog(page).last()).toContainText("Queue stored msg-1");
});

test("rewinding and replaying gives the same result", async ({ page }) => {
  await openWithFrozenClock(page);
  await click(page, "Send message");
  await page.clock.runFor(5000);
  await expect(eventLog(page)).toHaveCount(4);
  const first = await eventLog(page).allTextContents();

  await morePlayback(page);
  await click(page, "Rewind");
  await expect(eventLog(page)).toHaveCount(0);
  await page.clock.runFor(5000);
  await expect(eventLog(page)).toHaveCount(0);

  await click(page, "Play");
  await page.clock.runFor(5000);
  await expect(eventLog(page)).toHaveText(first);
});

test("the speed can be changed", async ({ page }) => {
  await openWithFrozenClock(page);
  await morePlayback(page);
  await page
    .getByRole("group", { name: "Speed" })
    .getByRole("button", { name: "4×" })
    .click();
  await click(page, "Send message");
  await page.clock.runFor(1200);

  await expect(eventLog(page)).toHaveCount(4);
});

test("reset returns to the starting setup", async ({ page }) => {
  await openWithFrozenClock(page);
  await click(page, "Send message");
  await page.clock.runFor(1500);
  await morePlayback(page);
  await click(page, "Reset");

  await expect(eventLog(page)).toHaveCount(0);
  await expect(
    page
      .getByRole("region", { name: "Diagram" })
      .getByRole("img", { name: /msg-/ })
  ).toHaveCount(0);

  await click(page, "Send message");
  await page.clock.runFor(5000);
  await expect(eventLog(page)).toHaveCount(4);
  await expect(eventLog(page).first()).toContainText("Producer sent msg-1");
});
