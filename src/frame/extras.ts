/** What the viewer has chosen to have on screen, remembered between pages and visits. */
export type Extra = "guide" | "history";

// Storage throws when the browser blocks it; a choice then lasts only until the page changes.
export function isShown(extra: Extra): boolean {
  try {
    return localStorage.getItem(extra) === "shown";
  } catch {
    return false;
  }
}

export function rememberShown(extra: Extra, shown: boolean) {
  try {
    localStorage.setItem(extra, shown ? "shown" : "hidden");
  } catch {}
}
