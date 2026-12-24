<!-- What the viewer can do to the Topic: asked for on the diagram, and shown beside what was clicked. -->
<script lang="ts">
  import { onDestroy } from "svelte";
  import { describeFilter } from "./filters";
  import Panel from "./Panel.svelte";
  import { ui } from "./ui.svelte";
  import type { Action, State } from "./rules";

  let {
    state: current,
    perform,
  }: { state: State; perform: (action: Action) => void } = $props();

  onDestroy(() => (ui.panel = null));
  const title = $derived(
    ui.panel === "compose"
      ? "Message"
      : ui.panel === "subscribe"
        ? "New subscription"
        : `Message ${ui.panel?.inspect}`
  );
</script>

<svelte:window
  onkeydown={(event) => event.key === "Escape" && (ui.panel = null)}
/>

<span class="text-[0.85rem] text-muted-foreground">
  Click the Producer to write a message, “+ Subscription” to add one, or an
  envelope to inspect it.
</span>

<!-- The diagram shortens long filters; this has them in full. -->
<ul aria-label="Subscriptions" class="sr-only">
  {#each current.subscriptions as { id, name, filter, queue } (id)}
    <li>{name}: {describeFilter(filter)} (waiting: {queue.waiting.length})</li>
  {/each}
</ul>

{#if ui.panel}
  <!-- On the left for the Producer, on the right for the rest. -->
  <div
    role="dialog"
    aria-label={title}
    class={[
      "fixed top-28 z-40 max-h-[70vh] w-[21rem] overflow-y-auto rounded-2xl border-2 border-primary bg-card p-4 shadow-2xl",
      ui.panel === "compose" ? "left-12" : "right-12",
    ]}
  >
    <Panel state={current} {perform} />
  </div>
{/if}
