// What a viewer does to reach the things that are not on screen until asked for.
import type { Page } from "@playwright/test";

async function show(
  page: Page,
  name: "Guide and events" | "Message lifelines"
) {
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("switch", { name }).check();
  await page.keyboard.press("Escape");
}

export const showGuide = (page: Page) => show(page, "Guide and events");
export const showLifelines = (page: Page) => show(page, "Message lifelines");

/** The Queue's less used actions. */
export const moreActions = (page: Page) =>
  page.getByRole("button", { name: "More…" }).click();

/** Speed, rewind and reset. */
export const morePlayback = (page: Page) =>
  page.getByRole("button", { name: "Speed, rewind and reset" }).click();

/** Publishes a Message from the Producer on the diagram, changing the values of `region` and `total` if given. */
export async function publish(
  page: Page,
  values: { region?: string; total?: string } = {}
) {
  await page.getByRole("button", { name: "Write a message" }).click();
  const dialog = page.getByRole("dialog", { name: "Message" });
  const value = dialog.getByRole("textbox", { name: "Property value" });
  if (values.region !== undefined) await value.nth(0).fill(values.region);
  if (values.total !== undefined) await value.nth(1).fill(values.total);
  await dialog.getByRole("button", { name: "Publish", exact: true }).click();
}

/** Opens the form for a new Subscription, and hands it back. */
export async function newSubscription(
  page: Page,
  name: string,
  kind?: "Property equals" | "Condition"
) {
  await page.getByRole("button", { name: "+ Subscription" }).click();
  const dialog = page.getByRole("dialog", { name: "New subscription" });
  await dialog.getByLabel("Name").fill(name);
  if (kind) await dialog.getByRole("radio", { name: kind }).click();
  return dialog;
}

export const inspectMessage = (page: Page, id: string) =>
  page
    .getByRole("button", { name: new RegExp(`^Inspect .*${id}\\b`) })
    .first()
    .click();
