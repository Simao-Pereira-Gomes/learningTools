<script lang="ts">
  import type { LoggedEvent } from "../engine";

  interface Props {
    events: LoggedEvent[];
    describe: (event: LoggedEvent) => string;
    /** A hidden list cannot be scrolled, so it is done again when shown. */
    shown: boolean;
  }

  let { events, describe, shown }: Props = $props();

  let list: HTMLOListElement;
  // A replay makes a new list every frame; only its length says whether anything happened.
  const count = $derived(events.length);

  $effect(() => {
    if (shown && count > 0) list.scrollTop = list.scrollHeight;
  });
</script>

<section class="flex min-h-0 flex-col" aria-label="Event log">
  {#if events.length === 0}
    <p class="text-muted-foreground">Nothing has happened yet.</p>
  {/if}
  <ol class="min-h-0 list-none overflow-y-auto" bind:this={list}>
    {#each events as event, index (index)}
      <li class="border-b py-1 last:border-0">
        <time class="mr-1 text-muted-foreground tabular-nums">
          {(event.at / 1000).toFixed(1)}s
        </time>
        {describe(event)}
      </li>
    {/each}
  </ol>
</section>
