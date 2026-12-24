import type { Snippet } from "svelte";

/** What the site puts in the settings menu of a page that has one, instead of showing it on its own. */
export interface SiteMenu {
  readonly items: Snippet;
  /** Says a menu is showing the items. Returns how to say it has gone. */
  claim(): () => void;
}

export const SITE_MENU = Symbol("site menu");
