<!-- Loads a run file, by turning it back into the Share link it was too long to be. -->
<script lang="ts">
  import { Button } from "$lib/components/ui/button";
  import { decodeShare } from "../engine";
  import { hashFor } from "./shareLink";

  interface Props {
    /** The ids of the Visualizers there are. */
    visualizers: string[];
    ondamaged: (damaged: boolean) => void;
  }

  let { visualizers, ondamaged }: Props = $props();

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

<Button variant="outline" title="Open run file" onclick={() => input.click()}>
  <span aria-hidden="true">Open…</span><span class="sr-only">
    Open run file
  </span>
</Button>
<input
  bind:this={input}
  type="file"
  accept=".run"
  aria-label="Open run file"
  onchange={open}
  hidden
/>
