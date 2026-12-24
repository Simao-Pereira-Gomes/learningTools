<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { MediaQuery } from "svelte/reactivity";
  import MenuRow from "../frame/MenuRow.svelte";
  import { chooseTheme, chosenTheme } from "./theme";

  let { row = false }: { row?: boolean } = $props();

  // Follows the system's preference until the viewer chooses.
  const system = new MediaQuery("prefers-color-scheme: dark");
  let chosen = $state(chosenTheme());
  const dark = $derived(chosen ? chosen === "dark" : system.current);

  function toggle() {
    chosen = dark ? "light" : "dark";
    chooseTheme(chosen);
  }
</script>

{#if row}
  <MenuRow label="Dark theme" on={dark} aria-pressed={dark} onclick={toggle} />
{:else}
  <Button
    variant="outline"
    class={dark ? "border-primary" : ""}
    aria-pressed={dark}
    aria-label="Dark theme"
    title="Dark theme"
    onclick={toggle}
  >
    <!-- Our own icon: a half-filled circle. -->
    <svg viewBox="0 0 16 16" width="1em" height="1em" aria-hidden="true">
      <circle
        cx="8"
        cy="8"
        r="6.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      />
      <path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor" />
    </svg>
  </Button>
{/if}
