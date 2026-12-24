<!-- One row for each Message, over simulated time, so that redelivery stays on screen after it has happened. -->
<script lang="ts">
  import type { LoggedEvent, Moment } from "../../engine";
  import { lifelines } from "./lifelines";

  let { events, moment }: { events: LoggedEvent[]; moment: Moment } = $props();

  let open = $state(false);

  /** The time the panel is wide enough for, and the rows it shows. */
  const WINDOW_MS = 20_000;
  const ROWS = 5;

  const from = $derived(Math.max(0, moment - WINDOW_MS * 0.85));
  const percent = (at: Moment) =>
    ((Math.min(Math.max(at, from), from + WINDOW_MS) - from) / WINDOW_MS) * 100;
  const rows = $derived(
    open
      ? lifelines(events, moment)
          .filter((line) => line.spans.at(-1)!.to >= from)
          .slice(-ROWS)
      : []
  );

  const COLOUR = {
    sending: "bg-primary/40",
    waiting: "bg-primary/25",
    processing: "bg-warn/40",
    completed: "bg-ok/40",
    dead: "bg-destructive/40",
  };
</script>

<details bind:open class="shrink-0 rounded-xl border bg-card px-4 py-1.5">
  <summary class="cursor-pointer font-semibold">Message lifelines</summary>
  {#if rows.length === 0}
    <p class="text-muted-foreground">
      No messages yet. Each one gets a row, with time running left to right.
    </p>
  {/if}
  <ul aria-label="Message lifelines" class="mt-1 space-y-1">
    {#each rows as { messageId, spans } (messageId)}
      <li
        class="flex items-center gap-2"
        aria-label="{messageId}: {spans.map((s) => s.label).join(', ')}"
      >
        <span class="w-16 shrink-0 text-[0.8rem] font-semibold">
          {messageId}
        </span>
        <span class="relative h-6 flex-1 overflow-hidden rounded bg-muted">
          {#each spans.filter((s) => s.to > from) as span (`${span.from} ${span.stage}`)}
            <span
              class="absolute inset-y-0 overflow-hidden border-r-2 border-card px-1 text-[0.72rem] leading-6 whitespace-nowrap {COLOUR[
                span.stage
              ]}"
              title={span.label}
              style="left:{percent(span.from)}%;width:{percent(span.to) -
                percent(span.from)}%"
            >
              {span.label}
            </span>
          {/each}
        </span>
      </li>
    {/each}
  </ul>
</details>
