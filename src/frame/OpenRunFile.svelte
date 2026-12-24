<!-- Loads a run file, by turning it back into the Share link it was too long to be. -->
<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { decodeShare } from "../engine";
  import { hashFor } from "./shareLink";

  interface Props {
    /** The ids of the Visualizers there are. */
    visualizers: string[];
    ondamaged: (damaged: boolean) => void;
    /** Drawn as a line of the settings menu. */
    row?: boolean;
  }

  let { visualizers, ondamaged, row = false }: Props = $props();

  let input: HTMLInputElement;

  async function open() {
    const file = input.files?.[0];
    if (!file) return;
    const code = (await file.text()).trim();
    // So that choosing the same file again opens it again.
    input.value = "";
    const shared = await decodeShare(code).catch(() => undefined);
    const known =
      shared !== undefined && visualizers.includes(shared.visualizer);
    ondamaged(!known);
    if (!known) return;
    const hash = hashFor(shared, code);
    // Setting the hash it already has would tell nobody.
    if (location.hash === hash)
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = hash;
  }
</script>

{#if row}
  <button
    type="button"
    class="flex h-9 w-full items-center rounded-md px-2 hover:bg-accent"
    onclick={() => input.click()}
  >
    Open run file…
  </button>
{:else}
  <Button variant="outline" onclick={() => input.click()}>Open run file</Button>
{/if}
<input
  bind:this={input}
  type="file"
  accept=".run"
  aria-label="Open run file"
  onchange={open}
  hidden
/>
