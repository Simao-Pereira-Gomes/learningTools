<script lang="ts">
  import type { LoggedEvent } from '../engine'

  let { events, describe }: { events: LoggedEvent[]; describe: (event: LoggedEvent) => string } = $props()
</script>

<section aria-label="Event log">
  <h2>Event log</h2>
  {#if events.length === 0}
    <p>Nothing has happened yet.</p>
  {/if}
  <ol>
    {#each events as event, index (index)}
      <li><time>{(event.at / 1000).toFixed(1)}s</time> {describe(event)}</li>
    {/each}
  </ol>
</section>

<style>
  ol {
    max-height: 40vh;
    overflow-y: auto;
    padding-left: 1.5rem;
  }

  time {
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
</style>
