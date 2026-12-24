import { expect, test, type Page } from "@playwright/test";

const themeSwitch = (page: Page) =>
  page.getByRole("button", { name: "Dark theme" });

/** How bright the page looks behind its content, from 0 (black) to 255 (white). */
const brightness = (page: Page) =>
  page.evaluate(() => {
    const [r, g, b] = getComputedStyle(document.body)
      .backgroundColor.match(/\d+/g)!
      .map(Number);
    return (r! + g! + b!) / 3;
  });

test("the viewer switches between light and dark themes", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  expect(await brightness(page)).toBeGreaterThan(200);

  await themeSwitch(page).click();
  await expect(themeSwitch(page)).toHaveAttribute("aria-pressed", "true");
  expect(await brightness(page)).toBeLessThan(60);

  await themeSwitch(page).click();
  await expect(themeSwitch(page)).toHaveAttribute("aria-pressed", "false");
  expect(await brightness(page)).toBeGreaterThan(200);
});

test("the chosen theme stays after a reload and on a Visualizer page", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await themeSwitch(page).click();

  await page.reload();
  await page.getByRole("link", { name: "Azure Service Bus" }).click();
  // There, the switch is in the settings menu.
  await page.getByRole("button", { name: "Settings" }).click();

  await expect(themeSwitch(page)).toHaveAttribute("aria-pressed", "true");
  expect(await brightness(page)).toBeLessThan(60);
});

test("the theme follows the system until the viewer chooses", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");

  await expect(themeSwitch(page)).toHaveAttribute("aria-pressed", "true");
  expect(await brightness(page)).toBeLessThan(60);

  await page.emulateMedia({ colorScheme: "light" });
  await expect(themeSwitch(page)).toHaveAttribute("aria-pressed", "false");
  expect(await brightness(page)).toBeGreaterThan(200);
});

// A common laptop screen and a common projector.
for (const viewport of [
  { width: 1366, height: 768 },
  { width: 1024, height: 768 },
]) {
  test(`at ${viewport.width}x${viewport.height} the diagram, controls and text are readable`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/#/service-bus");

    const diagram = page.getByRole("region", { name: "Diagram" });
    await expect(diagram).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("region", { name: "Controls" })).toBeInViewport(
      { ratio: 1 }
    );

    // Text as drawn: the diagram scales its text with its own width.
    const drawnHeight = async (text: string) =>
      (await diagram.getByText(text, { exact: true }).boundingBox())!.height;
    expect(await drawnHeight("Producer")).toBeGreaterThanOrEqual(18);
    await expect(page.getByRole("button", { name: "Send message" })).toHaveCSS(
      "font-size",
      /^(1[89]|2\d)px$/
    );
  });
}
