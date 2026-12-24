// What a presenter sees once there is a lot going on.
import { expect, test, type Page } from "@playwright/test";

const diagram = (page: Page) => page.getByRole("region", { name: "Diagram" });
const controls = (page: Page) => page.getByRole("region", { name: "Controls" });
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

async function open(page: Page, path = "") {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.clock.install({ time: 0 });
  await page.goto(`/#/service-bus${path}`);
  await page.clock.pauseAt(60_000);
}

async function times(count: number, act: () => Promise<void>) {
  for (let i = 0; i < count; i++) await act();
}

/** The pairs of drawn Messages that cover one another. */
async function covering(page: Page) {
  const dots = await diagram(page)
    .getByRole("img", { name: /msg-|message/ })
    .evaluateAll((all) =>
      all.map((dot) => {
        const box = dot.querySelector("circle")!.getBoundingClientRect();
        return {
          name: dot.getAttribute("aria-label"),
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
          width: box.width,
        };
      })
    );
  return dots.flatMap((one, i) =>
    dots
      .slice(i + 1)
      .filter(
        (other) =>
          Math.hypot(one.x - other.x, one.y - other.y) < one.width * 0.9
      )
      .map((other) => `${one.name} / ${other.name}`)
  );
}

test("many waiting Messages are each drawn apart from the others", async ({
  page,
}) => {
  await open(page);
  await times(12, () => click(page, "Send message"));
  await page.clock.runFor(500);
  expect(await covering(page)).toEqual([]);

  // All are stored, the first is on its way to the Consumer.
  await page.clock.runFor(600);
  await expect(
    diagram(page).getByRole("img", { name: /waiting in Queue/ })
  ).toHaveCount(11);
  expect(await covering(page)).toEqual([]);
});

test("more Messages than a box can show are counted", async ({ page }) => {
  await open(page);
  await times(20, () => click(page, "Send message"));
  await page.clock.runFor(1100);

  await expect(
    diagram(page).getByRole("img", { name: "5 more messages waiting in Queue" })
  ).toBeVisible();
  expect(await covering(page)).toEqual([]);
});

test("a Subscription shows how many copies it holds beyond those drawn", async ({
  page,
}) => {
  await open(page, "/topic");
  await times(8, () => click(page, "Publish"));
  await page.clock.runFor(2500);

  await expect(
    diagram(page).getByRole("img", { name: "all holds msg-1" })
  ).toBeVisible();
  await expect(
    diagram(page).getByRole("img", { name: "all holds 4 more messages" })
  ).toBeVisible();
});

// A common laptop screen and a common projector.
for (const width of [1366, 1024]) {
  test(`at ${width}x768 with four Consumers, the diagram and every control fit on the screen`, async ({
    page,
  }) => {
    await open(page, "/competing-consumers");
    await page.setViewportSize({ width, height: 768 });
    await click(page, "Add consumer");
    await times(12, () => click(page, "Send message"));
    await page.clock.runFor(2500);

    await expect(diagram(page)).toBeInViewport({ ratio: 1 });
    await expect(controls(page)).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight - innerHeight
      )
    ).toBeLessThanOrEqual(0);
    expect(
      (await diagram(page)
        .getByText("Producer", { exact: true })
        .boundingBox())!.height
    ).toBeGreaterThanOrEqual(18);
    expect(await covering(page)).toEqual([]);
    // Each button keeps to itself.
    const boxes = await diagram(page)
      .getByRole("group")
      .getByRole("button")
      .evaluateAll((all) =>
        all.map((button) => button.getBoundingClientRect().toJSON() as DOMRect)
      );
    expect(
      boxes.filter((a) =>
        boxes.some(
          (b) =>
            a !== b &&
            a.left < b.right &&
            b.left < a.right &&
            a.top < b.bottom &&
            b.top < a.bottom
        )
      )
    ).toEqual([]);
  });
}

test("with four Subscriptions, a Message can be inspected without scrolling", async ({
  page,
}) => {
  await open(page, "/filtered-subscriptions");
  await page
    .getByRole("group", { name: "Create a subscription" })
    .getByLabel("Name")
    .fill("fourth");
  await click(page, "Create subscription");
  await click(page, "Publish");
  await page.clock.runFor(2500);

  await expect(
    page.getByRole("button", { name: "Inspect msg-1" })
  ).toBeInViewport({ ratio: 1 });
});

test("inspecting a Message leaves the diagram on the screen", async ({
  page,
}) => {
  await open(page, "/filtered-subscriptions");
  await click(page, "Publish");
  await page.clock.runFor(2500);
  await click(page, "Inspect msg-1");

  await expect(
    page.getByRole("dialog", { name: "Message msg-1" })
  ).toBeInViewport({ ratio: 1 });
  await expect(diagram(page)).toBeInViewport({ ratio: 1 });
});

test("the event log keeps the newest event in view", async ({ page }) => {
  await open(page);
  await times(12, () => click(page, "Send message"));
  await page.clock.runFor(1100);

  await page.getByRole("tab", { name: /Events/ }).click();
  await expect(
    page
      .getByRole("region", { name: "Event log", includeHidden: true })
      .getByRole("listitem", { includeHidden: true })
      .last()
  ).toBeInViewport();
});

test("a waiting Message that was delivered before shows its delivery count", async ({
  page,
}) => {
  await open(page);
  await click(page, "Send message");
  await page.clock.runFor(2500);
  await click(page, "Crash");
  await page.clock.runFor(8000);

  await expect(
    diagram(page).getByText("msg-1: waiting, delivery count 1")
  ).toBeVisible();
});

test("a property of the viewer's choosing can be published and filtered on", async ({
  page,
}) => {
  await open(page, "/topic");
  const create = page.getByRole("group", { name: "Create a subscription" });
  await create.getByLabel("Name").fill("gold");
  await create.getByLabel("Filter", { exact: true }).selectOption("SQL");
  await create.getByLabel("SQL expression").fill("tier = 'gold'");
  await click(page, "Create subscription");

  const publish = page.getByRole("group", { name: "Publish a message" });
  await click(page, "Add property");
  await publish.getByLabel("Property name").fill("tier");
  await publish.getByLabel("Value of tier").fill("gold");
  await click(page, "Publish");
  await page.clock.runFor(2500);

  await expect(
    diagram(page).getByRole("img", { name: "gold holds msg-1" })
  ).toBeVisible();
});
