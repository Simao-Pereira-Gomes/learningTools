<!-- One bar for each Message, or each copy of one, over simulated time, so that redelivery stays on screen after it has happened. -->
<script lang="ts">
  import type { Moment } from "../../engine";
  import Icon, { type IconName } from "../../frame/Icon.svelte";
  import type { Lifeline, Stage } from "./lifelines";

  let {
    lines,
    moment,
    max = 3,
  }: { lines: Lifeline[]; moment: Moment; max?: number } = $props();

  /** The time the panel is wide enough for. */
  const WINDOW_MS = 16_000;
  const TICK_MS = 2_000;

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
    lines.filter((line) => line.spans.at(-1)!.to >= from).slice(-max)
  );

  /** Each stage is told apart by its icon as well as its colour. */
  const STAGES: Record<
    Stage,
    { icon: IconName; name: string; outcome: string; fill: string }
  > = {
    sending: {
      icon: "send",
      name: "sending",
      outcome: "on its way",
      fill: "bg-primary/35",
    },
    waiting: {
      icon: "wait",
      name: "waiting",
      outcome: "waiting",
      fill: "bg-secondary",
    },
    processing: {
      icon: "work",
      name: "processing",
      outcome: "processing",
      fill: "bg-warn/45",
    },
    completed: {
      icon: "check",
      name: "completed",
      outcome: "completed",
      fill: "bg-ok/45",
    },
    dead: {
      icon: "cross",
      name: "dead-lettered",
      outcome: "dead-lettered",
      fill: "bg-destructive/45",
    },
  };
</script>

<section
  class="h-40 shrink-0 overflow-y-auto rounded-xl border bg-card px-4 py-2 text-[0.8rem]"
>
  <div class="mb-1 flex flex-wrap gap-x-3 text-muted-foreground">
    {#each Object.values(STAGES) as { icon, name, fill } (name)}
      <span class="flex items-center gap-1">
        <span class="size-3 rounded {fill}"></span>
        <Icon name={icon} class="size-3.5" />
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
      class="relative mr-28 ml-40 h-4 text-muted-foreground"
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
        <strong class="w-40 shrink-0 truncate">{messageId}</strong>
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
              <Icon
                name={STAGES[span.stage].icon}
                class="size-3 align-middle"
              />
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
