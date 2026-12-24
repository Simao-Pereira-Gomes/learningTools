<!-- What the diagram has no room for: filters in full, and the properties of a Message. -->
<script lang="ts">
  import { describeFilter } from "./filters";
  import Inspector from "./Inspector.svelte";
  import type { State } from "./rules";

  let { state: current }: { state: State } = $props();
</script>

<div>
  <ul aria-label="Subscriptions">
    {#each current.subscriptions as { id, name, filter, queue } (id)}
      <li>
        <strong class="font-semibold">{name}</strong>:
        <code>{describeFilter(filter)}</code>
        (copies: {queue.waiting.length})
      </li>
    {/each}
  </ul>

  <Inspector state={current} />
</div>

<style>
  div {
    flex: 1 1 100%;
    font-size: 0.85rem;
  }

  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
    gap: 0 2rem;
    margin: 0 0 0.25rem;
  }

  li {
    overflow-wrap: anywhere;
  }
</style>
