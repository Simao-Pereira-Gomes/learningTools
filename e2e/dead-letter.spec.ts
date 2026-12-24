import { expect, test, type Page } from "@playwright/test";
import { moreActions, showGuide } from "./helpers";

// Takes over the browser's clock, so simulated time only moves when a test says so.
async function openDeadLetter(page: Page) {
  await page.clock.install({ time: 0 });
  await page.goto("/#/service-bus/dead-letter");
  await page.clock.pauseAt(60_000);
}

const diagram = (page: Page) => page.getByRole("region", { name: "Diagram" });
const eventLog = (page: Page) =>
  page
    .getByRole("region", { name: "Event log", includeHidden: true })
    .getByRole("listitem", { includeHidden: true });
const inspect = (page: Page) =>
  page.getByRole("button", { name: /Inspect dead-letter queue/ });
const inspector = (page: Page) =>
  page.getByRole("dialog", { name: "Dead-letter queue" });

/** Opens the menu of Sandboxes and Scenarios, and follows one of its links. */
async function choose(page: Page, name: string) {
  const nav = page.getByRole("navigation");
  await nav.getByRole("button", { name: /^(Queue|Topic):/ }).click();
  await nav.getByRole("link", { name, exact: true }).click();
}

test("the dead-letter Scenario has its own link, explanation and Simplification note", async ({
  page,
}) => {
  await page.goto("/#/service-bus");
  await showGuide(page);
  const explanation = page.getByRole("region", { name: "Explanation" });
  await choose(page, "Dead-letter queue");

  await expect(page).toHaveURL(/#\/service-bus\/dead-letter$/);
  await expect(
    explanation.getByRole("heading", {
      level: 2,
      name: "A bad message and the dead-letter queue",
    })
  ).toBeVisible();
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect(explanation).toContainText("Max delivery count");
  await expect(explanation).toContainText("Simplification note");
});

test("a bad message reaches the dead-letter queue, where it and the reason can be inspected", async ({
  page,
}) => {
  await openDeadLetter(page);
  await inspect(page).click();
  await expect(inspector(page)).toContainText("No dead-lettered messages.");
  await inspector(page).getByRole("button", { name: "Close" }).click();

  await moreActions(page);
  await page.getByRole("button", { name: "Send bad message" }).click();
  await page.clock.runFor(4500);
  await expect(
    diagram(page).getByText(/msg-1: lock \ds, delivery 2/)
  ).toBeVisible();
  await page.clock.runFor(5000);

  await expect(
    diagram(page).getByRole("img", { name: "msg-1 in the dead-letter queue" })
  ).toBeVisible();
  await expect(eventLog(page).last()).toContainText(
    "Queue moved msg-1 to the dead-letter queue"
  );

  await inspect(page).click();
  for (const text of [
    "msg-1",
    "Unreadable order",
    "MaxDeliveryCountExceeded",
    "Delivered 3 times",
  ]) {
    await expect(inspector(page)).toContainText(text);
  }
});

test("at 1366x768 the diagram and controls still fit with a dead-lettered Message", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await openDeadLetter(page);
  await moreActions(page);
  await page.getByRole("button", { name: "Send bad message" }).click();
  await page.clock.runFor(10_000);
  await expect(inspect(page)).toHaveAccessibleName(
    "Inspect dead-letter queue (1)"
  );

  await expect(diagram(page)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("region", { name: "Controls" })).toBeInViewport({
    ratio: 1,
  });
});
