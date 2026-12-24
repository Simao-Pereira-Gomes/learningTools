import { expect, test, type Page } from "@playwright/test";
import { moreActions, showGuide, showLifelines, publish } from "./helpers";

const diagram = (page: Page) => page.getByRole("region", { name: "Diagram" });
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

async function open(page: Page, path = "") {
  await page.clock.install({ time: 0 });
  await page.goto(`/#/service-bus${path}`);
  await page.clock.pauseAt(60_000);
}

test("the headline says what just happened", async ({ page }) => {
  await open(page);
  await click(page, "Send message");

  await expect(page.getByTestId("headline")).toHaveText("Producer sent msg-1");
});

test("the lifelines are shown only when asked for, and stay that way", async ({
  page,
}) => {
  await open(page, "/dead-letter");
  const list = page.getByRole("list", { name: "Message lifelines" });
  const rows = list.getByRole("listitem");
  await moreActions(page);
  await click(page, "Send bad message");
  await expect(list).toHaveCount(0);

  await showLifelines(page);
  await page.clock.runFor(10_000);

  await expect(rows).toHaveCount(1);
  await expect(rows).toHaveAccessibleName(
    "msg-1: sending, waiting, Consumer 1, waiting, Consumer 1, waiting, Consumer 1, dead-lettered"
  );

  await page.reload();
  await expect(list).toHaveCount(1);
  await click(page, "Settings");
  await page.getByRole("switch", { name: "Message lifelines" }).uncheck();
  await expect(list).toHaveCount(0);
});

test("the guide is out of the way until asked for", async ({ page }) => {
  await open(page);
  const guide = page.getByRole("region", { name: "Explanation" });
  await expect(guide).toHaveCount(0);

  await showGuide(page);

  await expect(guide).toBeVisible();
});

test("the scenarios can be stepped through in order", async ({ page }) => {
  await open(page);

  await click(page, "Next scenario");

  await expect(page).toHaveURL(/#\/service-bus\/send-and-receive$/);
});

test("a completed Message stays on the diagram as completed", async ({
  page,
}) => {
  await open(page);
  await click(page, "Send message");
  await page.clock.runFor(5000);

  await expect(
    diagram(page).getByRole("img", { name: "msg-1 completed" })
  ).toBeVisible();
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("a Message glides to its next place instead of jumping", async ({
    page,
  }) => {
    await open(page);
    await click(page, "Pause");
    await click(page, "Send message");
    const message = diagram(page).getByRole("img", { name: /msg-1/ });
    const x = async () => (await message.boundingBox())!.x;
    const start = await x();

    await click(page, "Step forward");
    await page.clock.runFor(100);
    const between = await x();
    await page.clock.runFor(2000);
    const end = await x();

    expect(between).toBeGreaterThan(start);
    expect(between).toBeLessThan(end - 5);
  });
});

test("a topic has lifelines too, one for each copy", async ({ page }) => {
  await open(page, "/filtered-subscriptions");
  await showLifelines(page);
  await publish(page);
  await page.clock.runFor(6000);

  await expect(
    page.getByRole("list", { name: "Message lifelines" }).getByRole("listitem")
  ).toHaveText([
    /msg-1 · all-orders\s+completed/,
    /msg-1 · europe\s+completed/,
  ]);
});

test("the header's controls are in one row, at one height", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await open(page);
  const boxes = await Promise.all(
    ["Previous scenario", "Next scenario", "Settings"].map(
      async (name) => (await page.getByRole("button", { name }).boundingBox())!
    )
  );

  expect(new Set(boxes.map((b) => `${b.y} ${b.height}`)).size).toBe(1);
  await expect(page.getByRole("button", { name: "Open run file" })).toHaveCount(
    0
  );
});
