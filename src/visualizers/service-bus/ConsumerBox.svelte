<!-- A Consumer on the diagram: what it is doing, and what the viewer can do to it. -->
<script lang="ts">
  import Icon from "../../frame/Icon.svelte";
  import type { Consumer } from "./consumer";
  import { CONSUMER_BOX, type Point } from "./layout";
  import { actorName } from "./names";
  import type { Action } from "./rules";

  let {
    consumer,
    at,
    perform,
  }: { consumer: Consumer; at: Point; perform: (action: Action) => void } =
    $props();

  const { id, message, slow, crashed, stopping } = $derived(consumer);
  const name = $derived(actorName(id));
  const note = $derived(
    crashed ? "crashed" : stopping ? "stopping" : slow ? "slow" : undefined
  );

  const button =
    "grid h-8 w-10 place-items-center rounded-lg border bg-background text-[17px] hover:bg-accent disabled:opacity-35 disabled:hover:bg-background";
</script>

<foreignObject
  x={at.x - CONSUMER_BOX.width / 2}
  y={at.y - CONSUMER_BOX.height / 2}
  width={CONSUMER_BOX.width}
  height={CONSUMER_BOX.height}
>
  <div
    role="group"
    aria-label={name}
    class={[
      "group box-border flex h-full flex-col items-end justify-center gap-1 rounded-2xl border-2 bg-card py-1 pr-3 text-right transition-colors duration-300",
      crashed
        ? "border-dashed border-destructive"
        : message
          ? "border-warn"
          : "border-border",
    ]}
  >
    <div class="text-[18px] leading-tight font-semibold">
      {name}{note ? ` (${note})` : ""}
    </div>
    <div
      class="text-[14px] leading-tight text-muted-foreground"
      aria-hidden="true"
    >
      {crashed ? "" : message ? "processing…" : "idle"}
    </div>
    <div
      class="flex gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
    >
      <button
        class={button}
        aria-label="Complete"
        title="Complete"
        disabled={!message}
        onclick={() => perform({ type: "complete", consumerId: id })}
      >
        <Icon name="check" />
      </button>
      <button
        class={button}
        aria-label="Abandon"
        title="Abandon"
        disabled={!message}
        onclick={() => perform({ type: "abandon", consumerId: id })}
      >
        <Icon name="undo" />
      </button>
      <button
        class={button}
        aria-label={slow ? "Speed up" : "Slow down"}
        title={slow ? "Speed up" : "Slow down"}
        disabled={crashed}
        onclick={() =>
          perform({ type: slow ? "speedUp" : "slowDown", consumerId: id })}
      >
        <Icon name={slow ? "fast" : "slow"} />
      </button>
      <button
        class={button}
        aria-label="Crash"
        title="Crash"
        disabled={crashed}
        onclick={() => perform({ type: "crash", consumerId: id })}
      >
        <Icon name="crash" />
      </button>
    </div>
  </div>
</foreignObject>
