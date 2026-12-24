import { expect, test, type Page } from "@playwright/test";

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

test("the lifelines panel opens to show each Message over time", async ({
  page,
}) => {
  await open(page, "/dead-letter");
  const rows = page
    .getByRole("list", { name: "Message lifelines" })
    .getByRole("listitem");
  await click(page, "Send bad message");
  await expect(rows).toHaveCount(0);

  await page.getByText("Message lifelines").click();
  await page.clock.runFor(10_000);

  await expect(rows).toHaveCount(1);
  await expect(rows).toHaveAccessibleName(
    "msg-1: sending, waiting, Consumer 1, waiting, Consumer 1, waiting, Consumer 1, dead-lettered"
  );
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
