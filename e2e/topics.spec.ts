import { expect, test, type Page } from "@playwright/test";
import { inspectMessage, newSubscription, publish, showGuide } from "./helpers";

const diagram = (page: Page) => page.getByRole("region", { name: "Diagram" });
const controls = (page: Page) => page.getByRole("region", { name: "Controls" });
const explanation = (page: Page) =>
  page.getByRole("region", { name: "Explanation" });
const eventLog = (page: Page) =>
  page
    .getByRole("region", { name: "Event log", includeHidden: true })
    .getByRole("listitem", { includeHidden: true });
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const shows = (page: Page, name: string) =>
  expect(diagram(page).getByRole("img", { name })).toBeVisible();

// Takes over the browser's clock, so simulated time only moves when a test says so.
async function openWithFrozenClock(page: Page, scenario: string) {
  await page.clock.install({ time: 0 });
  await page.goto(`/#/service-bus/${scenario}`);
  await page.clock.pauseAt(60_000);
}

/** Opens the menu of Sandboxes and Scenarios, and follows one of its links. */
async function choose(page: Page, name: string) {
  const nav = page.getByRole("navigation");
  await nav.getByRole("button", { name: /^(Queue|Topic):/ }).click();
  await nav.getByRole("link", { name, exact: true }).click();
}

test("the Scenario on filtered Subscriptions has its own link, explanation and Simplification note", async ({
  page,
}) => {
  await page.goto("/#/service-bus");
  await showGuide(page);
  await choose(page, "Filtered subscriptions");

  await expect(page).toHaveURL(/#\/service-bus\/filtered-subscriptions$/);
  await expect(explanation(page).getByRole("heading", { level: 2 })).toHaveText(
    "A topic with filtered subscriptions"
  );
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect(explanation(page)).toContainText("publish-subscribe channel");
  await expect(explanation(page)).toContainText("Simplification note");

  await page.reload();
  await expect(
    controls(page).getByRole("list", { name: "Subscriptions" })
  ).toContainText("europe");
  await expect(
    page.getByRole("navigation").getByRole("button", { name: /^Topic:/ })
  ).toBeVisible();
});

/** Keeps each Subscription's copies where they can be seen. */
async function pause(page: Page, ...names: string[]) {
  for (const name of names) await click(page, `Pause ${name} consumer`);
}

test("each matching Subscription receives its own copy", async ({ page }) => {
  await openWithFrozenClock(page, "filtered-subscriptions");
  await pause(page, "all-orders", "europe", "big-orders");

  await publish(page, { region: "EU", total: "50" });
  await shows(page, "msg-1 moving from Producer to Topic");
  await page.clock.runFor(1500);
  await shows(page, "msg-1 moving from Topic to all-orders");
  await shows(page, "msg-1 moving from Topic to europe");
  await page.clock.runFor(1000);
  await shows(page, "all-orders holds msg-1");
  await shows(page, "europe holds msg-1");
  await expect(
    diagram(page).getByRole("img", { name: "big-orders holds msg-1" })
  ).toHaveCount(0);

  await expect(eventLog(page).filter({ hasNotText: "paused" })).toHaveText([
    /Producer published msg-1/,
    /msg-1 matched all-orders/,
    /msg-1 matched europe/,
    /msg-1 did not match big-orders/,
    /all-orders stored msg-1/,
    /europe stored msg-1/,
  ]);
});

test("each Consumer takes its own copy, and a paused one lets them gather", async ({
  page,
}) => {
  await openWithFrozenClock(page, "filtered-subscriptions");
  await pause(page, "europe");

  await publish(page);
  await page.clock.runFor(6000);

  await shows(page, "msg-1 completed by all-orders");
  await shows(page, "europe holds msg-1");
  await click(page, "Resume europe consumer");
  await page.clock.runFor(4000);
  await shows(page, "msg-1 completed by europe");
});

test("a Subscription can be created with a correlation or SQL filter", async ({
  page,
}) => {
  await openWithFrozenClock(page, "topic");

  const uk = await newSubscription(page, "uk", "Property equals");
  await uk.getByLabel("Property", { exact: true }).fill("region");
  await uk.getByLabel("Equals").fill("UK");
  await uk.getByRole("button", { name: "Create" }).click();

  const large = await newSubscription(page, "large", "Condition");
  await large.getByLabel("SQL expression").fill("total >");
  await large.getByRole("button", { name: "Create" }).click();
  await expect(large.getByRole("alert")).toContainText("Filter not understood");
  await large.getByLabel("SQL expression").fill("total > 100");
  await large.getByRole("button", { name: "Create" }).click();
  await expect(large).toHaveCount(0);

  const list = controls(page)
    .getByRole("list", { name: "Subscriptions" })
    .getByRole("listitem");
  await expect(list).toHaveText([
    /all.*Everything/,
    /uk.*region is UK/,
    /large.*total > 100/,
  ]);

  await pause(page, "all", "uk", "large");
  await publish(page, { region: "UK", total: "500" });
  await publish(page, { region: "EU", total: "5" });
  await page.clock.runFor(2500);
  await shows(page, "uk holds msg-1");
  await shows(page, "large holds msg-1");
  await shows(page, "all holds msg-2");
  await expect(
    diagram(page).getByRole("img", { name: /^(uk|large) holds msg-2$/ })
  ).toHaveCount(0);
});

test("a Message and its properties can be inspected", async ({ page }) => {
  await openWithFrozenClock(page, "filtered-subscriptions");
  await publish(page, { region: "US", total: "250" });
  await page.clock.runFor(2500);

  await inspectMessage(page, "msg-1");
  const inspector = page.getByRole("dialog", { name: "Message msg-1" });
  const field = (name: string) =>
    inspector.getByRole("term").filter({ hasText: name }).locator("+ dd");

  await expect(field("MessageId")).toHaveText("msg-1");
  await expect(field("Subject")).toHaveText("order");
  await expect(field("SequenceNumber")).toHaveText("1");
  await expect(field("region")).toHaveText('"US"');
  await expect(field("total")).toHaveText("250");
  await expect(inspector.getByRole("listitem")).toHaveText([
    /✓\s+all-orders/,
    /✕\s+europe/,
    /✓\s+big-orders/,
  ]);
  await page.keyboard.press("Escape");
  await expect(inspector).toHaveCount(0);
});

test("at 1366x768 a presenter can publish without scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/#/service-bus/filtered-subscriptions");

  await expect(diagram(page)).toBeInViewport({ ratio: 1 });
  await page.getByRole("button", { name: "Write a message" }).click();
  await expect(
    page.getByRole("button", { name: "Publish", exact: true })
  ).toBeInViewport({ ratio: 1 });
});
