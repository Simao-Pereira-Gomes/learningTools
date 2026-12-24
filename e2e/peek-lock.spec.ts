import { expect, test, type Page } from "@playwright/test";
import { showGuide } from "./helpers";

// Takes over the browser's clock, so simulated time only moves when a test says so.
async function openLockExpiry(page: Page) {
  await page.clock.install({ time: 0 });
  await page.goto("/#/service-bus/lock-expiry");
  await page.clock.pauseAt(60_000);
}

const diagram = (page: Page) => page.getByRole("region", { name: "Diagram" });
const eventLog = (page: Page) =>
  page
    .getByRole("region", { name: "Event log", includeHidden: true })
    .getByRole("listitem", { includeHidden: true });
const send = (page: Page) =>
  page.getByRole("button", { name: "Send message" }).click();
const control = (page: Page, consumer: string, name: string) =>
  page.getByRole("group", { name: consumer }).getByRole("button", { name });

/** Opens the menu of Sandboxes and Scenarios, and follows one of its links. */
async function choose(page: Page, name: string) {
  const nav = page.getByRole("navigation");
  await nav.getByRole("button", { name: /^(Queue|Topic):/ }).click();
  await nav.getByRole("link", { name, exact: true }).click();
}

test("the lock expiry Scenario has its own link, explanation and Simplification note", async ({
  page,
}) => {
  await page.goto("/#/service-bus");
  await showGuide(page);
  const explanation = page.getByRole("region", { name: "Explanation" });
  await choose(page, "Lock expiry");

  await expect(page).toHaveURL(/#\/service-bus\/lock-expiry$/);
  await expect(
    explanation.getByRole("heading", {
      level: 2,
      name: "Lock expiry and redelivery",
    })
  ).toBeVisible();
  await page.getByRole("tab", { name: "Notes" }).click();
  await expect(explanation).toContainText("Peek-lock");
  await expect(explanation).toContainText("Simplification note");
  await expect(diagram(page).getByText(/^Consumer \d/)).toHaveCount(2);
});

test("a locked Message shows its lock and delivery count, and Complete removes it", async ({
  page,
}) => {
  await openLockExpiry(page);
  await expect(control(page, "Consumer 1", "Complete")).toBeDisabled();

  await send(page);
  await page.clock.runFor(2500);
  await expect(
    diagram(page).getByText("msg-1: lock 7s, delivery 1")
  ).toBeVisible();

  await control(page, "Consumer 1", "Complete").click();
  await expect(diagram(page).getByText(/msg-1/)).toHaveCount(0);
  await expect(eventLog(page).last()).toContainText(
    "Consumer 1 finished processing msg-1 and completed it"
  );
});

test("Abandon makes the Message available again", async ({ page }) => {
  await openLockExpiry(page);
  await send(page);
  await page.clock.runFor(2500);

  await control(page, "Consumer 1", "Abandon").click();

  await expect(
    diagram(page).getByText(/msg-1: lock \ds, delivery 2/)
  ).toBeVisible();
  await expect(
    diagram(page).getByRole("img", {
      name: "msg-1 moving from Queue to Consumer 2",
    })
  ).toBeVisible();
  await expect(eventLog(page).last()).toContainText(
    "Consumer 1 abandoned msg-1"
  );
});

test("a slow Consumer loses the lock, the Message is redelivered and its own complete fails", async ({
  page,
}) => {
  await openLockExpiry(page);
  await control(page, "Consumer 1", "Slow down").click();
  await expect(diagram(page).getByText("(slow)")).toBeVisible();

  await send(page);
  await page.clock.runFor(16_000);

  await expect(eventLog(page)).toContainText([
    /Consumer 1 is now slow/,
    /Consumer 1 received msg-1/,
    /Lock on msg-1 expired/,
    /Consumer 2 received msg-1/,
    /Consumer 2 finished processing msg-1/,
    /Consumer 1 could not settle msg-1: lock lost/,
  ]);

  await control(page, "Consumer 1", "Speed up").click();
  await expect(diagram(page).getByText("(slow)")).toHaveCount(0);
});

test("a crashed Consumer leaves its Message locked until another receives it", async ({
  page,
}) => {
  await openLockExpiry(page);
  await send(page);
  await page.clock.runFor(2500);

  await control(page, "Consumer 1", "Crash").click();
  await expect(diagram(page).getByText("(crashed)")).toBeVisible();
  await expect(control(page, "Consumer 1", "Crash")).toBeDisabled();
  await expect(
    diagram(page).getByText("msg-1: lock 7s, delivery 1")
  ).toBeVisible();

  await page.clock.runFor(7500);
  await expect(
    diagram(page).getByText(/msg-1: lock \ds, delivery 2/)
  ).toBeVisible();
  await page.clock.runFor(2000);
  await expect(eventLog(page).last()).toContainText(
    "Consumer 2 finished processing msg-1"
  );
});
