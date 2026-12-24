const KEY = "history";

// Storage throws when the browser blocks it; the choice then lasts only until reload.
export function historyChosen(): boolean {
  try {
    return localStorage.getItem(KEY) === "shown";
  } catch {
    return false;
  }
}

export function chooseHistory(shown: boolean) {
  try {
    localStorage.setItem(KEY, shown ? "shown" : "hidden");
  } catch {}
}
