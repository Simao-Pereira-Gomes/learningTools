<script lang="ts">
  import type { LoggedEvent } from '../engine'

  let { events, describe }: { events: LoggedEvent[]; describe: (event: LoggedEvent) => string } = $props()

  let list: HTMLOListElement
  // A replay makes a new list every frame; only its length says whether anything happened.
  const count = $derived(events.length)

  $effect(() => {
    if (count > 0) list.scrollTop = list.scrollHeight
  })
</script>

<section aria-label="Event log">
  <h2>Event log</h2>
  {#if events.length === 0}
    <p>Nothing has happened yet.</p>
  {/if}
  <ol bind:this={list}>
    {#each events as event, index (index)}
      <li><time>{(event.at / 1000).toFixed(1)}s</time> {describe(event)}</li>
    {/each}
  </ol>
</section>

<style>
  ol {
    max-height: 40vh;
    overflow-y: auto;
    /* Room for two-digit numbers. */
    padding-left: 2.5rem;
  }

  time {
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
</style>
