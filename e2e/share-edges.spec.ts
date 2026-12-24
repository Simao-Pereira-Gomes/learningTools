import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { morePlayback } from "./helpers";
import {
  encodeShare,
  ENGINE_VERSION,
  shareRun,
  type SharedRun,
} from "../src/engine";
import { rulesFor, type Action } from "../src/visualizers/service-bus/rules";

const eventLog = (page: Page) =>
  page
    .getByRole("region", { name: "Event log", includeHidden: true })
    .getByRole("listitem", { includeHidden: true });
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
const openFile = (page: Page, name: string, text: string) =>
  page
    .getByLabel("Open run file")
    .setInputFiles({ name, mimeType: "text/plain", buffer: Buffer.from(text) });

/** A Run in the queue Sandbox with this many sends, made without clicking through it. */
function sharedRun(sends: number): SharedRun<Action> {
  let at = 0;
  // Uneven gaps, as real clicks have; even ones compress far better.
  const actions = Array.from({ length: sends }, (_, i) => ({
    at: (at += 1000 + ((i * 7919) % 4001)),
    action: { type: "send", body: "New order" } as const,
  }));
  const where = { visualizer: "service-bus", scenario: "" };
  return shareRun(rulesFor({ consumers: 1 }), where, {
    run: { seed: 1, actions },
    moment: at + 5000,
  });
}

const linkFor = async (shared: SharedRun<Action>) =>
  `/#/service-bus?run=${await encodeShare(shared)}`;

test("a Run too long for a link is offered as a file, which opens at the shared Moment", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto(await linkFor(sharedRun(400)));
  await expect(eventLog(page).first()).toBeAttached();
  const history = await eventLog(page).allTextContents();

  await click(page, "Share");
  await expect(page.getByRole("textbox", { name: "Share link" })).toHaveCount(
    0
  );
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download run file" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("service-bus.run");
  const text = await readFile(await file.path(), "utf8");

  // From the front page, as someone who was only sent the file would.
  const recipient = await context.newPage();
  await recipient.goto("/");
  await openFile(recipient, "service-bus.run", text);

  await expect(eventLog(recipient)).toHaveText(history);
  await expect(
    recipient.getByRole("button", { name: "Play", exact: true })
  ).toBeVisible();

  // The same file again starts the Run over.
  await morePlayback(recipient);
  await click(recipient, "Reset");
  await openFile(recipient, "service-bus.run", text);
  await expect(eventLog(recipient)).toHaveText(history);
});

test("a short Run is offered as a link, not a file", async ({ page }) => {
  await page.goto("/#/service-bus");
  await click(page, "Send message");
  await click(page, "Share");

  await expect(page.getByRole("textbox", { name: "Share link" })).toHaveValue(
    /\?run=/
  );
  await expect(
    page.getByRole("link", { name: "Download run file" })
  ).toHaveCount(0);
});

const warning = (page: Page) =>
  page.getByRole("alert").filter({ hasText: "differs from what was shared" });

test("an older link that replays the same opens without a warning", async ({
  page,
}) => {
  await page.goto(
    await linkFor({ ...sharedRun(2), engine: ENGINE_VERSION - 1 })
  );

  await expect(eventLog(page).first()).toBeAttached();
  await expect(warning(page)).toHaveCount(0);
});

test("a link that replays differently warns that it does", async ({ page }) => {
  await page.goto(
    await linkFor({
      ...sharedRun(2),
      engine: ENGINE_VERSION - 1,
      fingerprint: "00000000",
    })
  );

  await expect(warning(page)).toBeVisible();
  await expect(eventLog(page).first()).toBeAttached();
  await morePlayback(page);
  await click(page, "Reset");
  await expect(warning(page)).toHaveCount(0);
});

const damaged = (page: Page) =>
  page.getByRole("alert").filter({ hasText: "damaged" });

for (const [kind, url] of [
  ["cut short", async () => (await linkFor(sharedRun(2))).slice(0, -20)],
  [
    "for a scenario there is not",
    () => linkFor({ ...sharedRun(2), scenario: "gone" }),
  ],
  [
    "for another visualizer",
    () => linkFor({ ...sharedRun(2), visualizer: "gone" }),
  ],
] as const) {
  test(`a link ${kind} says so, and offers a fresh start`, async ({ page }) => {
    await page.goto(await url());

    await expect(damaged(page)).toBeVisible();
    await page.getByRole("link", { name: "Start fresh" }).click();

    await expect(page).toHaveURL(/#\/service-bus$/);
    await expect(damaged(page)).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Send message" })
    ).toBeVisible();
  });
}

test("a damaged file says so, and offers a fresh start", async ({ page }) => {
  await page.goto("/#/service-bus");
  await openFile(page, "broken.run", "not a run");

  await expect(damaged(page)).toBeVisible();
  await page.getByRole("link", { name: "Start fresh" }).click();
  await expect(damaged(page)).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Send message" })
  ).toBeVisible();
});
