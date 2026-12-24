<!-- One bar for each Message, over simulated time, so that redelivery stays on screen after it has happened. -->
<script lang="ts">
  import type { LoggedEvent, Moment } from "../../engine";
  import { lifelines, type Stage } from "./lifelines";

  let { events, moment }: { events: LoggedEvent[]; moment: Moment } = $props();

  /** The time the panel is wide enough for, and the rows it shows. */
  const WINDOW_MS = 16_000;
  const TICK_MS = 2_000;
  const ROWS = 3;

  const from = $derived(Math.max(0, moment - WINDOW_MS * 0.85));
  const percent = (at: Moment) =>
    ((Math.min(Math.max(at, from), from + WINDOW_MS) - from) / WINDOW_MS) * 100;
  const ticks = $derived(
    Array.from(
      { length: WINDOW_MS / TICK_MS + 1 },
      (_, i) => Math.ceil(from / TICK_MS) * TICK_MS + i * TICK_MS
    ).filter((tick) => tick <= from + WINDOW_MS)
  );
  const rows = $derived(
    lifelines(events, moment)
      .filter((line) => line.spans.at(-1)!.to >= from)
      .slice(-ROWS)
  );

  /** Each stage is told apart by its icon as well as its colour. */
  const STAGES: Record<
    Stage,
    { icon: string; name: string; outcome: string; fill: string }
  > = {
    sending: {
      icon: "➤",
      name: "sending",
      outcome: "on its way",
      fill: "bg-primary/35",
    },
    waiting: {
      icon: "⏳",
      name: "waiting",
      outcome: "waiting",
      fill: "bg-secondary",
    },
    processing: {
      icon: "⚙",
      name: "processing",
      outcome: "processing",
      fill: "bg-warn/45",
    },
    completed: {
      icon: "✓",
      name: "completed",
      outcome: "✓ completed",
      fill: "bg-ok/45",
    },
    dead: {
      icon: "✕",
      name: "dead-lettered",
      outcome: "✕ dead-lettered",
      fill: "bg-destructive/45",
    },
  };
</script>

<section
  class="h-36 shrink-0 overflow-y-auto rounded-xl border bg-card px-4 py-2 text-[0.8rem]"
>
  <div class="mb-1 flex flex-wrap gap-x-3 text-muted-foreground">
    {#each Object.values(STAGES) as { icon, name, fill } (name)}
      <span class="flex items-center gap-1">
        <span class="size-3 rounded {fill}"></span>
        {icon}
        {name}
      </span>
    {/each}
  </div>

  {#if rows.length === 0}
    <p class="text-muted-foreground">
      No messages yet. Each one gets a row, with time running left to right.
    </p>
  {:else}
    <div
      class="relative mr-28 ml-16 h-4 text-muted-foreground"
      aria-hidden="true"
    >
      {#each ticks as tick (tick)}
        <span class="absolute -translate-x-1/2" style="left:{percent(tick)}%">
          {tick / 1000}s
        </span>
      {/each}
    </div>
  {/if}

  <ul aria-label="Message lifelines" class="space-y-1">
    {#each rows as { messageId, spans } (messageId)}
      <li
        class="flex items-center"
        aria-label="{messageId}: {spans.map((s) => s.label).join(', ')}"
      >
        <strong class="w-16 shrink-0">{messageId}</strong>
        <span class="relative h-5 flex-1 rounded bg-muted">
          {#each spans.filter((s) => s.to > from) as span (`${span.from} ${span.stage}`)}
            <span
              class="absolute inset-y-0 overflow-hidden border-r-2 border-card text-center leading-5 {STAGES[
                span.stage
              ].fill}"
              title="{span.label} from {(span.from / 1000).toFixed(1)}s"
              style="left:{percent(span.from)}%;width:{percent(span.to) -
                percent(span.from)}%"
            >
              {STAGES[span.stage].icon}
            </span>
          {/each}
          <!-- Where the Run is now. -->
          <span
            class="absolute -inset-y-0.5 w-0.5 bg-foreground"
            style="left:{percent(moment)}%"
          ></span>
        </span>
        <span class="w-28 shrink-0 pl-2 whitespace-nowrap">
          {STAGES[spans.at(-1)!.stage].outcome}
        </span>
      </li>
    {/each}
  </ul>
</section>
