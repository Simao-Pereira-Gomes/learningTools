import { expect, test, type Page } from "@playwright/test";
import {
  moreActions,
  morePlayback,
  newSubscription,
  publish,
  showGuide,
} from "./helpers";

// Takes over the browser's clock, so simulated time only moves when a test says so.
async function openWithFrozenClock(page: Page, url: string) {
  await page.clock.install({ time: 0 });
  await page.goto(url);
  await page.clock.pauseAt(60_000);
}

const eventLog = (page: Page) =>
  page
    .getByRole("region", { name: "Event log", includeHidden: true })
    .getByRole("listitem", { includeHidden: true });
const diagramOf = (page: Page) => page.getByRole("region", { name: "Diagram" });
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

async function share(page: Page) {
  await click(page, "Share");
  const link = page.getByRole("textbox", { name: "Share link" });
  await expect(link).toHaveValue(/#\/service-bus.*\?run=/);
  return link.inputValue();
}

test("a Share link opens paused at the shared Moment, with its history", async ({
  page,
  context,
}) => {
  await openWithFrozenClock(page, "/#/service-bus/competing-consumers");
  await click(page, "Send message");
  await click(page, "Send message");
  await page.clock.runFor(1500);
  await expect(eventLog(page)).toHaveCount(4);
  const history = await eventLog(page).allTextContents();
  const link = await share(page);

  const recipient = await context.newPage();
  await openWithFrozenClock(recipient, link);

  await showGuide(recipient);
  await expect(
    recipient.getByRole("heading", { level: 2, name: "Competing consumers" })
  ).toBeVisible();
  await expect(eventLog(recipient)).toHaveText(history);
  await expect(
    diagramOf(recipient).getByRole("img", {
      name: "msg-1 moving from Queue to Consumer 1",
    })
  ).toBeVisible();
  await recipient.clock.runFor(10_000);
  await expect(eventLog(recipient)).toHaveText(history);

  await click(recipient, "Play");
  await recipient.clock.runFor(5000);
  await expect(eventLog(recipient)).toHaveCount(8);
});

test("a Share link keeps the position between events of one Moment", async ({
  page,
  context,
}) => {
  await openWithFrozenClock(page, "/#/service-bus");
  await click(page, "Pause");
  await click(page, "Send message");
  await click(page, "Send message");
  await click(page, "Step back");
  await expect(eventLog(page)).toHaveCount(1);
  const link = await share(page);

  const recipient = await context.newPage();
  await openWithFrozenClock(recipient, link);

  await expect(eventLog(recipient)).toHaveText([/Producer sent msg-1/]);
  await click(recipient, "Step forward");
  await expect(eventLog(recipient)).toHaveText([
    /Producer sent msg-1/,
    /Producer sent msg-2/,
  ]);
});

test("the recipient can rewind and branch without changing the link", async ({
  page,
}) => {
  await openWithFrozenClock(page, "/#/service-bus");
  await click(page, "Send message");
  await page.clock.runFor(5000);
  await expect(eventLog(page)).toHaveCount(4);
  const link = await share(page);

  // In the same tab, as when a link is pasted over the current page.
  await page.goto("/#/service-bus");
  await morePlayback(page);
  await click(page, "Reset");
  await page.goto(link);
  await expect(eventLog(page)).toHaveCount(4);

  await morePlayback(page);
  await click(page, "Rewind");
  await expect(eventLog(page)).toHaveCount(0);
  await moreActions(page);
  await click(page, "Add consumer");
  await expect(eventLog(page)).toHaveText([/Consumer 2 was added/]);
  await expect(page).toHaveURL(link);

  await page.reload();
  await expect(eventLog(page)).toHaveCount(4);
  await expect(eventLog(page).filter({ hasText: "Consumer 2" })).toHaveCount(0);
});

test("a Share link reproduces a topic Run, with the Subscriptions the presenter created", async ({
  page,
  context,
}) => {
  await openWithFrozenClock(page, "/#/service-bus/topic");
  await (
    await newSubscription(page, "audit")
  )
    .getByRole("button", { name: "Create" })
    .click();
  await publish(page);
  await page.clock.runFor(5000);
  await expect(
    diagramOf(page).getByRole("img", { name: "msg-1 completed by audit" })
  ).toBeVisible();
  const history = await eventLog(page).allTextContents();
  const link = await share(page);

  const recipient = await context.newPage();
  await openWithFrozenClock(recipient, link);

  await showGuide(recipient);
  await expect(
    recipient.getByRole("heading", { level: 2, name: "Topic sandbox" })
  ).toBeVisible();
  await expect(
    diagramOf(recipient).getByRole("img", { name: "msg-1 completed by audit" })
  ).toBeVisible();
  await expect(eventLog(recipient)).toHaveText(history);
});
